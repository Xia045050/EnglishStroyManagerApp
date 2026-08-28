const service = require('../../utils/service');
const util = require('../../utils/util');
const mock = require('../../utils/mock-data');

const TYPE_LABELS = {
  pic2word: '看图选词',
  sel: '看词选义',
  listen2zh: '听音选义',
  listen: '听音选词',
  spell: '字母拼写'
};

// 干扰项词池：绘本词库 + 分级测试词库（按 en 去重）
const pool = (function () {
  const seen = {};
  const out = [];
  mock.allWords.concat(mock.testWordBank).forEach(w => {
    if (!seen[w.en]) { seen[w.en] = 1; out.push(w); }
  });
  return out;
})();

Page({
  data: {
    levelNo: 1,
    tierLabel: '',
    tierColor: '',
    tierBg: '',
    roundLabel: '',
    percent: 0,
    progressText: '',
    q: null,
    selected: -1,
    correctIdx: -1,
    feedback: '',
    built: '',
    builtArr: undefined,
    finished: false,
    stars: 0,
    wrong: 0,
    learned: [],
    // 游戏模式
    gameMode: false,
    score: 0,
    combo: 0,
    maxCombo: 0,
    timeLeft: 15,
    mascotPos: 0,
    mascotJump: false,
    trackDots: [],
    // 开口说环节
    stage: 'quiz',
    speakWords: [],
    speakIdx: 0,
    speakWord: null,
    recording: false,
    speakScored: false,
    speakScore: 0,
    speakLikes: 0,
    speakPraise: '',
    speakTotal: 0
  },

  onLoad(options) {
    this.planMode = options.plan === '1';
    this.wordResults = {};
    this.levelIdx = Number(options.level || 0);
    this.tier = this.planMode ? 1 : service.tierOfLevel(this.levelIdx);
    this.tierInfo = service.TIERS[this.tier];
    if (this.planMode) {
      // 复习计划闯关：只考计划里的单词（中级混合题型）
      const p = service.getReviewPlan();
      this.words = ((p && p.words) || [])
        .map(w => service.lookupWord(w.en))
        .filter(Boolean);
      if (!this.words.length) {
        wx.showToast({ title: '复习计划为空', icon: 'none' });
        setTimeout(() => wx.navigateBack(), 600);
        return;
      }
    } else {
      this.words = service.getLevels()[this.levelIdx].words;
    }
    this.questions = this.buildQuestions();
    this.qi = 0;
    this.wrong = 0;
    this.correctCount = 0;
    this.speakLikesMap = {};
    this.gameMode = service.isChallengeGameMode();
    this.setData({ levelNo: this.levelIdx + 1, learned: this.words, gameMode: this.gameMode });
    this.initRecorder();
    this.buildTrack();
    this.showQuestion();
  },

  onUnload() {
    this.clearTimer();
    if (this.recorder && this.data.recording) {
      try { this.recorder.stop(); } catch (e) { /* 忽略 */ }
    }
  },

  // ---------- 开口说环节 ----------
  initRecorder() {
    this.recorder = wx.getRecorderManager();
    this.recorder.onStart(() => this.setData({ recording: true }));
    this.recorder.onStop((res) => this.onSpeakRecorded(res));
    this.recorder.onError(() => {
      this.setData({ recording: false });
      wx.showToast({ title: '录音失败，请检查麦克风权限', icon: 'none' });
    });
  },

  enterSpeak() {
    this.clearTimer();
    this.setData({
      stage: 'speak',
      speakWords: this.words,
      speakIdx: 0,
      speakWord: this.words[0],
      recording: false,
      speakScored: false,
      speakScore: 0,
      speakLikes: 0,
      speakPraise: ''
    });
  },

  onSpeakDemo() {
    if (this.data.speakWord) util.speak(this.data.speakWord.en);
  },

  onRecordToggle() {
    if (this.data.recording) {
      this.recorder.stop();
    } else {
      this.recorder.start({ duration: 8000, format: 'mp3', sampleRate: 16000, encodeBitRate: 48000 });
    }
  },

  onSpeakRecorded(res) {
    this.setData({ recording: false });
    const word = this.data.speakWord;
    if (!word) return;
    const dur = (res.duration || 0) / 1000;
    let score;
    let note = '';
    if (dur < 0.3) {
      score = 0;
      note = '没听到声音哦';
    } else {
      // 真实评分路径：接入「微信同声传译」插件识别后与目标词比对相似度（见设计文档）。
      // 当前演示环境：按录音时长是否合理透明评分（非真实发音评测）。
      const ideal = Math.min(2.5, 0.35 + word.en.length * 0.18);
      const ratio = Math.min(dur, ideal) / ideal;
      score = Math.min(100, Math.round(58 + ratio * 38 + Math.random() * 4));
    }
    const likes = score >= 90 ? 3 : score >= 70 ? 2 : score >= 40 ? 1 : 0;
    const praise = likes === 3 ? '发音超棒，Perfect！'
      : likes === 2 ? '说得真不错，Good job！'
        : likes === 1 ? '勇敢开口就是胜利！'
          : (note || '再大声读一次试试');
    this.speakLikesMap[word.en] = likes;
    const total = Object.keys(this.speakLikesMap).reduce((s, k) => s + this.speakLikesMap[k], 0);
    const upd = {
      speakScored: true,
      speakScore: score,
      speakLikes: likes,
      speakPraise: praise,
      speakTotal: total
    };
    if (this.gameMode && likes > 0) {
      upd.score = this.data.score + likes * 5;
      try { wx.vibrateShort({ type: 'light' }); } catch (e) { /* 忽略 */ }
    }
    this.setData(upd);
  },

  onSpeakRetry() {
    this.setData({ speakScored: false, speakScore: 0, speakLikes: 0, speakPraise: '' });
    delete this.speakLikesMap[this.data.speakWord.en];
    const total = Object.keys(this.speakLikesMap).reduce((s, k) => s + this.speakLikesMap[k], 0);
    this.setData({ speakTotal: total });
  },

  onSpeakNext() {
    if (this.data.speakIdx >= this.data.speakWords.length - 1) {
      this.finish();
      return;
    }
    const idx = this.data.speakIdx + 1;
    this.setData({
      speakIdx: idx,
      speakWord: this.data.speakWords[idx],
      speakScored: false,
      speakScore: 0,
      speakLikes: 0,
      speakPraise: ''
    });
  },

  onSpeakSkip() {
    this.speakLikesMap[this.data.speakWord.en] = 0;
    this.onSpeakNext();
  },

  // 按难度出题：
  // 初级：看图选词；中级：看图选词/看词选义/听音选义轮换；高级：听音选词/字母拼写轮换
  buildQuestions() {
    const order = util.shuffle(this.words);
    const qs = [];
    order.forEach((w, i) => {
      let type;
      if (this.tier === 0) type = 'pic2word';
      else if (this.tier === 1) type = ['pic2word', 'sel', 'listen2zh'][i % 3];
      else type = ['listen', 'spell'][i % 2];
      qs.push(this.makeQuestion(w, type));
    });
    return qs;
  },

  makeQuestion(w, type) {
    const q = { type: type, word: w, options: null, answer: null };
    if (type === 'pic2word' || type === 'listen') {
      // 选英文单词
      const ds = util.distractors(pool, w.en, 3).map(x => x.en);
      q.options = util.shuffle([w.en].concat(ds));
      q.answer = w.en;
    } else if (type === 'sel' || type === 'listen2zh') {
      // 选中文释义
      const ds = util.distractors(pool, w.en, 3).map(x => x.zh);
      q.options = util.shuffle([w.zh].concat(ds));
      q.answer = w.zh;
    } else {
      // 拼写
      q.answer = w.en;
      q.letters = util.shuffle(w.en.split('')).map(ch => ({ ch: ch, used: false }));
    }
    return q;
  },

  showQuestion() {
    const q = this.questions[this.qi];
    const total = this.questions.length;
    const upd = {
      q: q,
      selected: -1,
      correctIdx: q.options ? q.options.indexOf(q.answer) : -1,
      feedback: '',
      roundLabel: TYPE_LABELS[q.type],
      tierLabel: this.tierInfo.emoji + ' ' + this.tierInfo.name,
      tierColor: this.tierInfo.color,
      tierBg: this.tierInfo.bg,
      percent: Math.round(this.qi / total * 100),
      progressText: '第 ' + (this.qi + 1) + ' / ' + total + ' 题（本关 ' + this.words.length + ' 词）'
    };
    if (q.type === 'spell') {
      upd.built = '';
      upd.builtArr = [];
    }
    this.setData(upd);
    this.buildTrack();
    this.startTimer();
    if (q.type === 'listen' || q.type === 'listen2zh') {
      setTimeout(() => util.speak(q.word.en), 300);
    }
  },

  // ---------- 游戏模式 ----------
  buildTrack() {
    if (!this.gameMode) return;
    const total = this.questions.length;
    const dots = [];
    for (let i = 0; i < total; i++) {
      dots.push({
        x: Math.round((i + 1) / (total + 1) * 100),
        passed: (this.correctCount || 0) > i
      });
    }
    this.setData({ trackDots: dots });
  },

  startTimer() {
    this.clearTimer();
    if (!this.gameMode) return;
    this.setData({ timeLeft: 15 });
    this._timer = setInterval(() => {
      const t = this.data.timeLeft - 1;
      if (t <= 0) {
        this.onTimeout();
      } else {
        this.setData({ timeLeft: t });
      }
    }, 1000);
  },

  clearTimer() {
    if (this._timer) {
      clearInterval(this._timer);
      this._timer = null;
    }
  },

  // 倒计时结束视为答错
  onTimeout() {
    this.clearTimer();
    if (this.data.feedback) return;
    const q = this.data.q;
    this.wrong++;
    this.wordResults[q.word.en] = false;
    this.onAnswerResult(false);
    this.setData({
      feedback: 'bad',
      selected: -1,
      correctIdx: q.options ? q.options.indexOf(q.answer) : -1
    });
    setTimeout(() => this.next(), 1100);
  },

  // 答题结果 → 连击/得分/小狐狸前进/震动
  onAnswerResult(ok) {
    if (!this.gameMode) return;
    this.clearTimer();
    if (ok) {
      const combo = this.data.combo + 1;
      const gain = 10 + Math.min(combo - 1, 5) * 2;
      this.correctCount = (this.correctCount || 0) + 1;
      const total = this.questions.length;
      this.setData({
        combo: combo,
        maxCombo: Math.max(this.data.maxCombo, combo),
        score: this.data.score + gain,
        correctCount: this.correctCount,
        mascotPos: Math.round(this.correctCount / (total + 1) * 100),
        mascotJump: true
      });
      this.buildTrack();
      setTimeout(() => this.setData({ mascotJump: false }), 450);
      try { wx.vibrateShort({ type: 'light' }); } catch (e) { /* 忽略 */ }
    } else {
      this.setData({ combo: 0 });
      try { wx.vibrateShort({ type: 'heavy' }); } catch (e) { /* 忽略 */ }
    }
  },

  onSelect(e) {
    if (this.data.feedback) return;
    const idx = Number(e.currentTarget.dataset.idx);
    const q = this.data.q;
    const ok = q.options[idx] === q.answer;
    if (!ok) this.wrong++;
    this.wordResults[q.word.en] = ok;
    this.onAnswerResult(ok);
    this.setData({ selected: idx, feedback: ok ? 'ok' : 'bad' });
    setTimeout(() => this.next(), ok ? 550 : 950);
  },

  onReplay() {
    if (this.data.q) util.speak(this.data.q.word.en);
  },

  onSpeakWord() {
    if (this.data.q) util.speak(this.data.q.word.en);
  },

  // 拼写：点字母块
  onTile(e) {
    if (this.data.feedback) return;
    const i = Number(e.currentTarget.dataset.i);
    const q = this.data.q;
    if (q.letters[i].used) return;
    q.letters[i].used = true;
    const built = this.data.built + q.letters[i].ch;
    this.setData({ q: q, built: built, builtArr: built.split('') });
    if (built.length >= q.answer.length) {
      const ok = built.toLowerCase() === q.answer.toLowerCase();
      this.wordResults[q.word.en] = ok;
      this.onAnswerResult(ok);
      this.setData({ feedback: ok ? 'ok' : 'bad' });
      if (!ok) this.wrong++;
      setTimeout(() => this.next(), ok ? 550 : 1100);
    }
  },

  onSpellUndo() {
    if (this.data.feedback || !this.data.built) return;
    const q = this.data.q;
    const usedIdx = [];
    q.letters.forEach((l, i) => { if (l.used) usedIdx.push(i); });
    if (!usedIdx.length) return;
    const lastIdx = usedIdx[usedIdx.length - 1];
    q.letters[lastIdx].used = false;
    const built = this.data.built.slice(0, -1);
    this.setData({ q: q, built: built, builtArr: built.split('') });
  },

  onSpellHint() {
    if (this.data.feedback) return;
    const q = this.data.q;
    const pos = this.data.built.length;
    if (pos >= q.answer.length) return;
    const ch = q.answer[pos];
    const i = q.letters.findIndex(l => !l.used && l.ch.toLowerCase() === ch.toLowerCase());
    if (i < 0) return;
    q.letters[i].used = true;
    this.wrong += 0.5; // 提示消耗一半
    const built = this.data.built + ch;
    this.setData({ q: q, built: built, builtArr: built.split('') });
    if (built.length >= q.answer.length) {
      this.wordResults[q.word.en] = true;
      this.clearTimer();
      this.setData({ feedback: 'ok' });
      setTimeout(() => this.next(), 600);
    }
  },

  next() {
    this.qi++;
    if (this.qi >= this.questions.length) {
      this.clearTimer();
      // 题目答完 → 进入开口说环节
      this.enterSpeak();
      return;
    }
    this.showQuestion();
  },

  finish() {
    this.clearTimer();
    const w = Math.ceil(this.wrong);
    const speakTotal = Object.keys(this.speakLikesMap || {})
      .reduce((s, k) => s + this.speakLikesMap[k], 0);
    const stars = w === 0 ? 3 : (w <= 3 ? 2 : 1);
    if (this.planMode) {
      // 复习计划闯关：按单词记录掌握情况并写回遗忘曲线（开口拿到赞可 rescue 为模糊）
      const rows = this.words.map(word => {
        const ok = this.wordResults[word.en] !== false;
        const rescued = !ok && (this.speakLikesMap[word.en] || 0) >= 2;
        service.gradeWord(word.en, ok ? 'good' : (rescued ? 'fuzzy' : 'forgot'));
        return { en: word.en, zh: word.zh, emoji: word.emoji || '📝', ok: ok };
      });
      service.markPlanQuizzed();
      this.setData({
        finished: true,
        percent: 100,
        stars: stars,
        wrong: w,
        planDone: true,
        planResult: rows,
        speakTotal: speakTotal
      });
      return;
    }
    service.saveLevelResult(this.levelIdx, stars, this.words);
    this.setData({
      finished: true,
      percent: 100,
      stars: stars,
      wrong: w,
      speakTotal: speakTotal
    });
  },

  onRetry() {
    this.qi = 0;
    this.wrong = 0;
    this.wordResults = {};
    this.correctCount = 0;
    this.questions = this.buildQuestions();
    this.setData({
      finished: false,
      wrong: 0,
      planDone: false,
      score: 0,
      combo: 0,
      maxCombo: 0,
      mascotPos: 0
    });
    this.buildTrack();
    this.showQuestion();
  },

  goHome() {
    wx.switchTab({ url: '/pages/home/home' });
  },

  onNextLevel() {
    const nextIdx = this.levelIdx + 1;
    if (nextIdx >= service.getLevels().length) {
      wx.showToast({ title: '已经是最后一关啦 🎉', icon: 'none' });
      return;
    }
    wx.redirectTo({ url: '/pages/challenge-play/challenge-play?level=' + nextIdx });
  },

  onBack() { wx.navigateBack(); }
});
