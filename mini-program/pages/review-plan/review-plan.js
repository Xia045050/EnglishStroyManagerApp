const service = require('../../utils/service');

Page({
  data: {
    words: [],
    videos: [],
    books: [],
    path: '',           // 'video' | 'book' 用户二选一
    pathDone: 0,
    quizzed: false
  },

  onShow() {
    const p = service.getReviewPlan();
    if (!p) {
      wx.navigateBack();
      return;
    }
    this.setData({
      words: p.words.map(w => {
        const d = service.lookupWord(w.en) || {};
        return { en: w.en, zh: w.zh, emoji: d.emoji || '📝' };
      }),
      videos: p.videos.map(id => {
        const v = service.getVideo(id);
        return v ? { id: id, title: v.title, titleZh: v.titleZh, emoji: v.emoji, color: v.color, done: p.doneVideos.indexOf(id) >= 0 } : null;
      }).filter(Boolean),
      books: p.books.map(id => {
        const b = service.getBook(id);
        return b ? { id: id, title: b.title, titleZh: b.titleZh, emoji: b.emoji, color: b.color, done: p.doneBooks.indexOf(id) >= 0 } : null;
      }).filter(Boolean),
      quizzed: p.quizzed
    });
    this.refreshPathDone();
  },

  // 选择学习路径：看视频 或 读绘本（两边内容对应同样的单词）
  onPickPath(e) {
    this.setData({ path: e.currentTarget.dataset.p });
    this.refreshPathDone();
  },

  refreshPathDone() {
    const path = this.data.path;
    if (!path) { this.setData({ pathDone: 0 }); return; }
    const list = path === 'video' ? this.data.videos : this.data.books;
    this.setData({ pathDone: list.filter(x => x.done).length });
  },

  openVideo(e) {
    wx.navigateTo({ url: '/pages/video-player/video-player?id=' + e.currentTarget.dataset.id });
  },

  openBook(e) {
    wx.navigateTo({ url: '/pages/reader/reader?id=' + e.currentTarget.dataset.id });
  },

  // 全部看完 → 用这些单词来一场闯关
  goQuiz() {
    wx.navigateTo({ url: '/pages/challenge-play/challenge-play?plan=1' });
  },

  // 直接翻卡复习（原复习模式）
  goFlashcards() {
    wx.navigateTo({ url: '/pages/review/review' });
  },

  goHome() {
    wx.switchTab({ url: '/pages/home/home' });
  }
});
