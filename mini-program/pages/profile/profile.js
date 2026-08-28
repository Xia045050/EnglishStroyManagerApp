const service = require('../../utils/service');
const util = require('../../utils/util');

const ROLES = [
  { key: 'trial', label: '试用用户' },
  { key: 'monthly', label: '月订阅' },
  { key: 'lifetime', label: '永久订阅' },
  { key: 'admin', label: '管理员' }
];

Page({
  data: {
    user: null,
    roleText: '',
    validText: '',
    fullAccess: false,
    favCount: 0,
    wordCount: 0,
    dueCount: 0,
    reviewTotal: 0,
    isAdmin: false,
    roles: ROLES,
    roleIndex: 0
  },

  onShow() { this.refresh(); },

  refresh() {
    const user = service.getUser();
    const role = user.role;
    let validText = '';
    if (role === 'trial') {
      validText = '试用期至 ' + (user.trialEnd || '无限');
    } else if (role === 'monthly') {
      validText = user.subscribeEnd && user.subscribeEnd >= util.todayStr()
        ? '有效期至 ' + user.subscribeEnd
        : '已过期，请续费';
    } else if (role === 'lifetime') {
      validText = '永久有效';
    } else {
      validText = '管理员权限';
    }
    if (service.bonusValid() && role !== 'lifetime' && role !== 'admin') {
      validText += ' · 🎁 打卡体验加成至 ' + user.bonusUntil;
    }
    const favCount = service.getFavs().length;
    this.setData({
      user: user,
      roleText: service.roleName(role),
      validText: validText,
      fullAccess: service.hasFullAccess(),
      favCount: favCount,
      wordCount: service.getWordCards().length,
      dueCount: service.dueCount(),
      reviewTotal: service.reviewTotal(),
      isAdmin: role === 'admin',
      roleIndex: ROLES.findIndex(r => r.key === role)
    });
  },

  goFavorites() { wx.navigateTo({ url: '/pages/favorites/favorites' }); },
  goReview() { wx.navigateTo({ url: '/pages/review/review' }); },
  goChallenge() { wx.navigateTo({ url: '/pages/challenge/challenge' }); },
  goVocabTest() { wx.navigateTo({ url: '/pages/vocab-test/vocab-test' }); },
  goSubscription() { wx.navigateTo({ url: '/pages/subscription/subscription' }); },
  goAdmin() { wx.navigateTo({ url: '/pages/admin/admin' }); },
  goInvite() { wx.navigateTo({ url: '/pages/invite/invite' }); },
  goTimeCtrl() { wx.navigateTo({ url: '/pages/time-ctrl/time-ctrl' }); },

  onShareAppMessage() {
    return {
      title: '🐳 乐鲸英语 · 带娃快乐学英语，来领 3 天体验卡！',
      path: '/pages/invite-landing/invite-landing?code=' + service.getInviteCode() +
        '&nick=' + encodeURIComponent(service.getUser().nickname)
    };
  },

  onReminder() {
    service.requestDailyReminder((ok) => {
      wx.showToast({ title: ok ? '提醒订阅成功' : '演示环境：正式版可订阅每日提醒', icon: 'none' });
    });
  },

  // 订阅用户：新内容发布提醒
  onNewRemind() {
    if (!service.isSubscribedUser()) {
      wx.showModal({
        title: '订阅用户专享',
        content: '订阅会员可在新内容上线时收到学习提醒，去查看订阅方案？',
        confirmText: '去看看',
        confirmColor: '#FF7043',
        success: (res) => { if (res.confirm) this.goSubscription(); }
      });
      return;
    }
    service.requestNewContentReminder((ok) => {
      wx.showToast({ title: ok ? '上新提醒已开启' : '演示环境：正式版可接收上新推送', icon: 'none' });
    });
  },

  // 演示：切换角色体验不同权限（正式版由支付/后台控制）
  onRoleChange(e) {
    const idx = Number(e.detail.value);
    const role = ROLES[idx].key;
    service.setRoleDev(role);
    this.refresh();
    wx.showToast({ title: '已切换为「' + ROLES[idx].label + '」（演示）', icon: 'none' });
  },

  onClearCache() {
    wx.showModal({
      title: '清空本地数据',
      content: '将清空学习记录、收藏等本地数据（演示数据），确定吗？',
      confirmColor: '#FF7043',
      success: (res) => {
        if (res.confirm) {
          try { wx.clearStorageSync(); } catch (e) { /* 忽略 */ }
          service.init();
          this.refresh();
          wx.showToast({ title: '已重置', icon: 'success' });
        }
      }
    });
  }
});
