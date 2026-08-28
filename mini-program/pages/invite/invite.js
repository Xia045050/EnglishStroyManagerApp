const service = require('../../utils/service');

Page({
  data: {
    code: '',
    cardDays: 3,
    vouchers: [],
    friends: []
  },

  onShow() {
    this.setData({
      code: service.getInviteCode(),
      cardDays: service.INVITE_CARD_DAYS,
      vouchers: service.getVouchers(),
      friends: service.inviteFriends()
    });
  },

  onCopy() {
    wx.setClipboardData({
      data: this.data.code,
      success: () => wx.showToast({ title: '邀请码已复制', icon: 'success' })
    });
  },

  // 演示：模拟好友通过邀请注册（好友端得体验卡）
  onSimJoin() {
    const nick = service.simulateFriendJoin();
    this.onShow();
    wx.showToast({ title: nick + ' 已领取体验卡', icon: 'none' });
  },

  // 演示：模拟好友充值（邀请人得抵用券）
  onSimPay() {
    const n = service.simulateFriendPay();
    this.onShow();
    wx.showToast({
      title: n ? '已获得 ' + n + ' 张抵用券 🎫' : '还没有待充值的好友，先模拟注册一个吧',
      icon: 'none'
    });
  },

  onShareAppMessage() {
    return {
      title: '🐳 乐鲸英语 · 带娃快乐学英语，来领 ' + this.data.cardDays + ' 天体验卡！',
      path: '/pages/invite-landing/invite-landing?code=' + this.data.code +
        '&nick=' + encodeURIComponent(service.getUser().nickname)
    };
  }
});
