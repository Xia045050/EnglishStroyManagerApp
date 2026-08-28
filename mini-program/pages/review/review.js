const service = require('../../utils/service');
const util = require('../../utils/util');

Page({
  data: {
    queue: [],
    qi: 0,
    flipped: false,
    cur: null,
    total: 0,
    finished: false,
    reviewTotal: 0,
    stages: service.REVIEW_STAGES,
    stageDesc: ''
  },

  onShow() {
    const queue = util.shuffle(service.dueWords());
    this.setData({
      queue: queue,
      total: queue.length,
      qi: 0,
      flipped: false,
      finished: queue.length === 0,
      cur: queue[0] || null,
      reviewTotal: service.reviewTotal()
    });
    if (queue.length) this.updateStageDesc(queue[0]);
  },

  updateStageDesc(w) {
    this.setData({
      stageDesc: '记忆阶段 ' + (w.stage + 1) + '/' + w.total + ' · 下次间隔 ' +
        service.REVIEW_STAGES[Math.min(w.stage, service.REVIEW_STAGES.length - 1)] + ' 天'
    });
  },

  onFlip() {
    if (!this.data.flipped) {
      util.speak(this.data.cur.en);
    }
    this.setData({ flipped: !this.data.flipped });
  },

  onSpeak() { if (this.data.cur) util.speak(this.data.cur.en); },

  onGrade(e) {
    const grade = e.currentTarget.dataset.g;
    service.gradeWord(this.data.cur.en, grade);
    const qi = this.data.qi + 1;
    if (qi >= this.data.total) {
      this.setData({ finished: true, flipped: false });
      return;
    }
    const cur = this.data.queue[qi];
    this.setData({ qi: qi, cur: cur, flipped: false });
    this.updateStageDesc(cur);
  },

  onRemind() {
    service.requestDailyReminder((ok) => {
      wx.showToast({ title: ok ? '提醒订阅成功' : '演示环境：正式版可订阅每日提醒', icon: 'none' });
    });
  },

  goChallenge() { wx.navigateTo({ url: '/pages/challenge/challenge' }); },
  goBooks() { wx.switchTab({ url: '/pages/books/books' }); }
});
