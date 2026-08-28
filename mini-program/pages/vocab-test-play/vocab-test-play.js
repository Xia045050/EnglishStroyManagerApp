const service = require('../../utils/service');
const util = require('../../utils/util');
const mock = require('../../utils/mock-data');

// 每个层级代表的词汇量区间（用于估算总词汇量）
const LEVEL_WEIGHTS = { 1: 40, 2: 60, 3: 90, 4: 130, 5: 180, 6: 250 };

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
    mode: 'stage',          // stage 阶段成果 | size 词汇量
    typeLabel: '',
    q: null,
    selected: -1,
    correctIdx: -1,
    feedback: '',
    percent: 0,
    progressText: '',
    level: 1,
    finished: false,
    // 报告
    score: 0,
    correct: 0,
    total: 0,
    wrongWords: [],
    wrongAdded: false,
    reached: 1,
    diffText: '',
    comment: ''
  },

  onLoad(options) {
    this.mode = options.type === 'size' ? 'size' : 'stage';
    this.qi = 0;
    this.answered = 0;
    this.rightCount = 0;
    this.wrongList = [];
    this.sizeResults = [];
    this.sizeLevel = 1;
    if (this.mode === 'stage') {
      this.questions = this.buildStageQuestions();
      this.setData({ mode: 'stage', typeLabel: '🧪 阶段成果测验' });
      this.showQuestion();
    } else {
      this.setData({ mode: 'size', typeLabel: '📏 词汇量测评' });
      this.startLevel();
    }
  },

  // ---------- 出题 ----------
  buildStageQuestions() {
    // 优先抽已学过的词（复习词库），不足 10 个用绘本词库补齐
    const learned = util.shuffle(service.getLearnedWords())
      .map(en => service.lookupWord(en))
      .filter(Boolean);
    const have = {};
    learned.forEach(w => { have[w.en] = 1; });
    util.shuffle(mock.allWords).forEach(w => {
      if (learned.length < 10 && !have[w.en]) { learned.push(w); have[w.en] = 1; }
    });
    return learned.slice(0, 10).map(w => this.makeQuestion(w));
  },

  makeQuestion(w) {
    const type = Math.random() < 0.5 ? 'sel' : 'listen';
    const ds = util.distractors(pool, w.en, 3);
    if (type === 'sel') {
      return {
        type: type, word: w,
        options: util.shuffle([w.zh].concat(ds.map(d => d.zh))),
        answer: w.zh
      };
    }
    return {
      type: type, word: w,
      options: util.shuffle([w.en].concat(ds.map(d => d.en))),
      answer: w.en
    };
  },

  showQuestion() {
    const q = this.questions[this.qi];
    const total = this.questions.length;
    this.setData({
      q: q,
      selected: -1,
      correctIdx: q.options.indexOf(q.answer),
      feedback: '',
      percent: Math.round(this.qi / total * 100),
      progressText: '第 ' + (this.qi + 1) + ' / ' + total + ' 题'
    });
    if (q.type === 'listen') setTimeout(() => util.speak(q.word.en), 300);
  },

  // ---------- 词汇量测评：自适应分级 ----------
  startLevel() {
    const bank = util.shuffle(mock.testWordBank.filter(w => w.level === this.sizeLevel));
    this.levelWords = bank.slice(0, 3);
    this.levelIdx = 0;
    this.levelCorrect = 0;
    this.pushSizeQuestion();
  },

  pushSizeQuestion() {
    const q = this.makeQuestion(this.levelWords[this.levelIdx]);
    this.setData({
      q: q,
      selected: -1,
      correctIdx: q.options.indexOf(q.answer),
      feedback: '',
      level: this.sizeLevel,
      percent: Math.round(this.answered / 18 * 100),
      progressText: '第 ' + this.sizeLevel + ' / 6 级 · 本级第 ' + (this.levelIdx + 1) + ' 题'
    });
    if (q.type === 'listen') setTimeout(() => util.speak(q.word.en), 300);
  },

  // ---------- 答题 ----------
  onSelect(e) {
    if (this.data.feedback) return;
    const idx = Number(e.currentTarget.dataset.i);
    const q = this.data.q;
    const ok = q.options[idx] === q.answer;
    this.answered++;
    if (ok) { this.rightCount++; this.levelCorrect++; }
    else { this.wrongList.push(q.word); }
    this.setData({ selected: idx, feedback: ok ? 'ok' : 'bad' });
    setTimeout(() => this.afterAnswer(), ok ? 550 : 950);
  },

  afterAnswer() {
    if (this.mode === 'stage') {
      this.qi++;
      if (this.qi >= this.questions.length) { this.finishStage(); return; }
      this.showQuestion();
    } else {
      this.levelIdx++;
      if (this.levelIdx >= this.levelWords.length) {
        this.sizeResults.push({ level: this.sizeLevel, correct: this.levelCorrect });
        // 本级答对 ≥2 进入下一级，否则提前结束（自适应）
        if (this.levelCorrect >= 2 && this.sizeLevel < 6) {
          this.sizeLevel++;
          this.startLevel();
        } else {
          this.finishSize();
        }
        return;
      }
      this.pushSizeQuestion();
    }
  },

  onReplay() { if (this.data.q) util.speak(this.data.q.word.en); },
  onSpeakWord() { if (this.data.q) util.speak(this.data.q.word.en); },

  // ---------- 结算 ----------
  finishStage() {
    const total = this.questions.length;
    const score = Math.round(this.rightCount / total * 100);
    let comment;
    if (score >= 90) comment = '记得非常牢，太棒啦！🎉';
    else if (score >= 70) comment = '总体不错，少数词再巩固一下～';
    else if (score >= 40) comment = '有些词开始模糊了，记得多做复习';
    else comment = '别灰心，多看多听就会进步！';
    service.saveTestResult({ type: 'stage', score: score, correct: this.rightCount, total: total });
    this.setData({
      finished: true,
      percent: 100,
      score: score,
      correct: this.rightCount,
      total: total,
      wrongWords: this.wrongList.map(w => ({ en: w.en, zh: w.zh })),
      comment: comment
    });
  },

  finishSize() {
    let est = 0;
    this.sizeResults.forEach(r => { est += LEVEL_WEIGHTS[r.level] * r.correct / 3; });
    est = Math.round(Math.max(20, est));
    const reached = Math.max.apply(null, this.sizeResults.map(r => r.level));
    const prev = service.getTests().filter(t => t.type === 'size');
    let diffText = '首次测评';
    if (prev.length) {
      const d = est - prev[0].score;
      diffText = d === 0 ? '与上次持平' : (d > 0 ? '↑ +' + d : '↓ ' + d) + ' 词';
    }
    let comment;
    if (est < 100) comment = '启蒙起步，继续多磨耳朵多看动画～';
    else if (est < 250) comment = '启蒙进阶，绘本读起来吧！';
    else if (est < 450) comment = '基础扎实，可以挑战更长的绘本了！';
    else if (est < 600) comment = '词汇小达人，冲击更高层级吧！';
    else comment = '词汇超丰富，离小小学霸不远啦！';
    service.saveTestResult({ type: 'size', score: est, reached: reached });
    this.setData({
      finished: true,
      percent: 100,
      score: est,
      reached: reached,
      diffText: diffText,
      comment: comment,
      correct: this.rightCount
    });
  },

  // 错词回炉：已在复习计划的词重置到第 1 阶段，否则新加入
  onAddWrong() {
    if (this.data.wrongAdded) return;
    const map = service.getReviewMap();
    const toEnroll = [];
    this.wrongList.forEach(w => {
      if (map[w.en]) service.gradeWord(w.en, 'forgot');
      else toEnroll.push(w.en);
    });
    service.enrollWords(toEnroll);
    this.setData({ wrongAdded: true });
    wx.showToast({ title: '已加入复习计划', icon: 'success' });
  },

  onRetry() {
    this.qi = 0;
    this.answered = 0;
    this.rightCount = 0;
    this.wrongList = [];
    this.sizeResults = [];
    this.sizeLevel = 1;
    this.setData({ finished: false, wrongAdded: false });
    if (this.mode === 'stage') {
      this.questions = this.buildStageQuestions();
      this.showQuestion();
    } else {
      this.startLevel();
    }
  },

  onDone() { wx.navigateBack(); },

  onExit() {
    wx.showModal({
      title: '退出测试',
      content: '本次作答不会保存，确定退出吗？',
      confirmColor: '#FF7043',
      success: (res) => { if (res.confirm) wx.navigateBack(); }
    });
  }
});
