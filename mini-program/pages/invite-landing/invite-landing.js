const service = require('../../utils/service');

Page({
  data: {
    nick: '好友',
    code: '',
    cardDays: 3,
    done: false
  },

  onLoad(options) {
    let nick = '好友';
    try { nick = decodeURIComponent(options.nick || '') || '好友'; } catch (e) { /* 忽略 */ }
    this.setData({
      nick: nick,
      code: options.code || '',
      cardDays: service.INVITE_CARD_DAYS
    });
    wx.setNavigationBarTitle({ title: '好友邀请' });
  },

  // 领取体验卡并绑定邀请关系
  onGet() {
    if (this.data.done) return;
    const r = service.bindInvite(this.data.code, this.data.nick);
    if (!r.ok) {
      const msg = r.reason === 'self' ? '这是你自己的邀请链接哦 😝' : '你已经领取过体验卡啦';
      wx.showToast({ title: msg, icon: 'none' });
      setTimeout(() => wx.switchTab({ url: '/pages/home/home' }), 1000);
      return;
    }
    this.setData({ done: true });
  },

  goHome() { wx.switchTab({ url: '/pages/home/home' }); },

  onShareAppMessage() {
    return {
      title: '🐳 乐鲸英语 · 带娃快乐学英语，来领 ' + this.data.cardDays + ' 天体验卡！',
      path: '/pages/invite-landing/invite-landing?code=' + service.getInviteCode() +
        '&nick=' + encodeURIComponent(service.getUser().nickname)
    };
  }
});
