const service = require('../../utils/service');
const util = require('../../utils/util');

const REASON_MAP = {
  session: { emoji: '😌', title: '休息时间到啦', desc: '已经连续学习一段时间了，让眼睛休息一下吧！' },
  daily: { emoji: '⏰', title: '今天的时长用完啦', desc: '休息也很重要哦，明天再来继续学习吧！' },
  bedtime: { emoji: '🌙', title: '到睡觉时间啦', desc: '晚安，做个好梦，明天见！' }
};

Page({
  data: {
    reason: 'session',
    emoji: '😌',
    title: '',
    desc: ''
  },

  onLoad(options) {
    const r = REASON_MAP[options.reason] ? options.reason : 'session';
    const m = REASON_MAP[r];
    this.setData({ reason: r, emoji: m.emoji, title: m.title, desc: m.desc });
  },

  // 单次时长到：休息后继续
  onRestDone() {
    service.resetSession();
    wx.navigateBack();
  },

  // 每日/睡觉时间到：家长验证可延长 15 分钟
  onParentExtend() {
    const q = service.makeVerifyQuestion();
    wx.showModal({
      title: '家长验证',
      content: '请回答：' + q.text,
      editable: true,
      placeholderText: '输入答案',
      success: (res) => {
        if (!res.confirm) return;
        if (Number(res.content) !== q.answer) {
          wx.showToast({ title: '答案不对哦', icon: 'none' });
          return;
        }
        service.setTimeCtrl({ graceUntil: Date.now() + 15 * 60000 });
        service.resetSession();
        wx.showToast({ title: '已延长 15 分钟', icon: 'success' });
        setTimeout(() => wx.navigateBack(), 600);
      }
    });
  }
});
