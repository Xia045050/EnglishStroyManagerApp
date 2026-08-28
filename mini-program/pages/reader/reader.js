const service = require('../../utils/service');
const util = require('../../utils/util');

const MODES = [
  { key: 'read', label: '📖 自主阅读' },
  { key: 'listen', label: '🎧 听读' },
  { key: 'follow', label: '🎤 跟读' }
];

Page({
  data: {
    book: null,
    locked: false,
    paywallShow: false,
    paywallFeature: '',
    modes: MODES,
    mode: 'read',
    sentences: [],
    cur: 0,
    playing: false,
    recording: false,
    popupWord: null,
    fav: false,
    words: [],
    followMsg: '',
    pageMode: false,
    showWordsPanel: false
  },

  onLoad(options) {
    const book = service.getBook(options.id);
    if (!book) {
      wx.showToast({ title: '绘本不存在', icon: 'none' });
      return;
    }
    const locked = !service.canPlay(book);
    // 组装句子 token，用于逐词高亮与点词查义
    const sentences = book.sentences.map((s) => {
      const tokens = util.splitWords(s.en);
      let wc = 0;
      tokens.forEach(t => { if (t.isWord) { t.order = wc++; } });
      return {
        en: s.en, zh: s.zh, start: s.start, end: s.end,
        tokens: tokens, wordCount: wc
      };
    });
    const prog = service.getProgress()['book_last'];
    const cur = prog && prog.id === book.id ? Math.min(prog.sentence, sentences.length - 1) : 0;
    if (locked) {
      // 会员内容：不加载音频，仅展示锁定占位
      this.setData({
        book: book, locked: true, sentences: sentences, cur: cur,
        words: book.words, fav: service.isFav('book', book.id)
      });
      return;
    }
    this.setData({
      book: book,
      locked: false,
      sentences: sentences,
      cur: cur,
      words: book.words,
      fav: service.isFav('book', book.id)
    });
    this.initAudio();
    this.initRecorder();
  },

  goSubscription() { wx.navigateTo({ url: '/pages/subscription/subscription' }); },

  // ---------- 翻页模式 ----------
  onToggleView() {
    this.setData({ pageMode: !this.data.pageMode });
  },

  onTouchStart(e) {
    this._touch = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  },

  onTouchEnd(e) {
    if (!this._touch) return;
    const dx = e.changedTouches[0].clientX - this._touch.x;
    const dy = e.changedTouches[0].clientY - this._touch.y;
    this._touch = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if (dx < 0) this.onNext(); else this.onPrev();
    }
  },

  onToggleWords() {
    this.setData({ showWordsPanel: !this.data.showWordsPanel });
  },

  noop() { /* 阻止冒泡 */ },

  onUnload() {
    if (this.audio) { this.audio.destroy(); this.audio = null; }
    if (this.recorder && this.data.recording) {
      try { this.recorder.stop(); } catch (e) { /* 忽略 */ }
    }
    this.saveProgress();
  },

  onHide() { this.saveProgress(); },

  saveProgress() {
    if (!this.data.book) return;
    service.setProgress('book_last', { id: this.data.book.id, sentence: this.data.cur });
    // 读到最后一句 → 标记完成（复习计划自动打勾）
    if (this.data.sentences.length && this.data.cur >= this.data.sentences.length - 1) {
      service.markPlanContent('book', this.data.book.id);
    }
  },

  // ---------- 音频（听读模式） ----------
  initAudio() {
    this.audio = wx.createInnerAudioContext();
    this.audio.src = this.data.book.audioUrl;
    this.audio.onTimeUpdate(() => this.onAudioTime(this.audio.currentTime));
    this.audio.onEnded(() => this.setData({ playing: false }));
    this.audio.onError(() => {
      this.setData({ playing: false });
      wx.showToast({ title: '音频加载失败（请检查网络/域名配置）', icon: 'none' });
    });
  },

  onAudioTime(t) {
    if (this.data.mode !== 'listen') return;
    const sents = this.data.sentences;
    let idx = this.data.cur;
    for (let i = 0; i < sents.length; i++) {
      if (t >= sents[i].start && t < sents[i].end) { idx = i; break; }
      if (t >= sents[sents.length - 1].end) { idx = sents.length - 1; }
    }
    const s = sents[idx];
    const ratio = Math.min(1, Math.max(0, (t - s.start) / Math.max(0.1, s.end - s.start)));
    const shown = Math.ceil(ratio * s.wordCount);
    if (idx !== this.data.cur || shown !== this.data._shown) {
      this.setData({ cur: idx, sentences: this.applyHighlight(sents, idx, shown) });
      this.data._shown = shown;
      this.saveProgress();
    }
  },

  // 给句子 token 打高亮 class
  applyHighlight(sents, curIdx, shownWords, okSet) {
    return sents.map((s, i) => {
      const tokens = s.tokens.map(tk => {
        let cls = '';
        if (tk.isWord) {
          if (i === curIdx && tk.order < shownWords) cls = 'tok-spoke';
          if (i < curIdx && shownWords === undefined) cls = 'tok-spoke';
          if (okSet && okSet.has(tk.w)) cls = 'tok-ok';
        }
        return Object.assign({}, tk, { cls: cls });
      });
      return Object.assign({}, s, { tokens: tokens });
    });
  },

  onPlayPause() {
    if (this.data.playing) {
      this.audio.pause();
      this.setData({ playing: false });
    } else {
      const s = this.data.sentences[this.data.cur];
      const t = this.audio.currentTime || 0;
      if (t < s.start || t >= s.end) { this.audio.seek(s.start + 0.01); }
      this.audio.play();
      this.setData({ playing: true });
    }
  },

  onPrev() { this.jumpSentence(this.data.cur - 1); },
  onNext() { this.jumpSentence(this.data.cur + 1); },

  jumpSentence(i) {
    const sents = this.data.sentences;
    if (i < 0 || i >= sents.length) return;
    this.setData({ cur: i, sentences: this.applyHighlight(sents, i, 0), followMsg: '' });
    this.data._shown = 0;
    if (this.data.mode === 'listen' && this.data.playing) {
      this.audio.seek(sents[i].start + 0.01);
    }
    this.saveProgress();
  },

  onSentenceTap(e) {
    const i = Number(e.currentTarget.dataset.i);
    if (this.data.mode === 'listen') {
      this.setData({ cur: i, sentences: this.applyHighlight(this.data.sentences, i, 0) });
      this.data._shown = 0;
      this.audio.seek(this.data.sentences[i].start + 0.01);
      if (!this.data.playing) { this.audio.play(); this.setData({ playing: true }); }
    } else {
      this.jumpSentence(i);
    }
  },

  // ---------- 模式切换 ----------
  onMode(e) {
    const mode = e.currentTarget.dataset.mode;
    if (mode === this.data.mode) return;
    if (this.data.locked) { this.setData({ paywallShow: true, paywallFeature: '绘本跟读/听读' }); return; }
    if (this.audio) { this.audio.pause(); }
    if (this.data.recording) { try { this.recorder.stop(); } catch (err) { /* 忽略 */ } }
    this.setData({
      mode: mode,
      playing: false,
      recording: false,
      followMsg: '',
      sentences: this.applyHighlight(this.data.sentences, this.data.cur, mode === 'listen' ? 0 : undefined)
    });
    this.data._shown = 0;
  },

  // ---------- 跟读 ----------
  initRecorder() {
    this.recorder = wx.getRecorderManager();
    this.recorder.onStart(() => this.setData({ recording: true, followMsg: '录音中……读完点击停止' }));
    this.recorder.onStop((res) => {
      this.setData({ recording: false });
      this.handleFollowRecorded(res);
    });
    this.recorder.onError(() => {
      this.setData({ recording: false, followMsg: '录音失败，请检查麦克风权限' });
    });
  },

  onRecordToggle() {
    if (this.data.locked) { this.setData({ paywallShow: true, paywallFeature: '跟读模式' }); return; }
    if (this.data.recording) {
      this.recorder.stop();
    } else {
      this.recorder.start({ duration: 15000, format: 'mp3', sampleRate: 16000, encodeBitRate: 48000 });
    }
  },

  handleFollowRecorded(res) {
    const sec = Math.round((res.duration || 0) / 1000);
    // 正式环境：在此接入「微信同声传译插件」语音识别，将识别文本与句子
    // matchWords 比对后高亮命中的单词。插件未配置时提供手动跟读流程。
    this.setData({
      followMsg: '已录音 ' + sec + ' 秒。当前为演示环境（未配置语音评测插件），' +
        '请先听示范跟读，再点击「读得棒」标记本句。',
      followDoneBtn: true
    });
  },

  onSentenceSpeak(e) {
    const i = Number(e.currentTarget.dataset.i);
    const s = this.data.sentences[i];
    if (this.data.mode === 'listen') return;
    util.speak(s.en);
  },

  onMarkPracticed() {
    const i = this.data.cur;
    const s = this.data.sentences[i];
    const okSet = new Set(s.tokens.filter(t => t.isWord).map(t => t.w));
    this.setData({
      sentences: this.applyHighlight(this.data.sentences, i, undefined, okSet),
      followMsg: '👍 棒极了！本句单词已加入复习计划',
      followDoneBtn: false
    });
    service.enrollWords(s.tokens.filter(t => t.isWord).map(t => t.w));
  },

  // ---------- 点词查义 ----------
  onWordTap(e) {
    const w = e.currentTarget.dataset.w;
    const isWord = e.currentTarget.dataset.isword;
    if (!isWord) return;
    const hit = service.lookupWord(w);
    this.setData({
      popupWord: hit || { en: w, zh: '暂未收录，仍可加入卡片夹', ph: '' }
    });
  },

  onClosePopup() { this.setData({ popupWord: null }); },

  // ---------- 本书单词 ----------
  onWordChip(e) {
    const en = e.currentTarget.dataset.en;
    const w = this.data.words.find(x => x.en === en);
    this.setData({ popupWord: { en: w.en, zh: w.zh, ph: w.ph } });
  },

  onEnrollAll() {
    service.enrollWords(this.data.words.map(w => w.en));
    wx.showToast({ title: '已加入复习计划', icon: 'success' });
  },

  // ---------- 收藏 / PDF ----------
  onFav() {
    const b = this.data.book;
    const on = service.toggleFav('book', b.id, null);
    this.setData({ fav: on });
    wx.showToast({ title: on ? '已收藏' : '已取消收藏', icon: 'none' });
  },

  onPdf() {
    if (!service.canDownload()) {
      this.setData({ paywallShow: true, paywallFeature: 'PDF 下载' });
      return;
    }
    wx.showLoading({ title: '下载中…' });
    wx.downloadFile({
      url: this.data.book.pdfUrl,
      success: (res) => {
        wx.hideLoading();
        wx.openDocument({
          filePath: res.tempFilePath,
          fileType: 'pdf',
          showMenu: true,
          fail: (err) => wx.showToast({ title: '打开失败：' + (err.errMsg || ''), icon: 'none' })
        });
      },
      fail: () => {
        wx.hideLoading();
        wx.showToast({ title: '下载失败，请检查网络与域名白名单', icon: 'none' });
      }
    });
  },

  onClosePaywall() { this.setData({ paywallShow: false }); }
});
