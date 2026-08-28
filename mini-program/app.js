const service = require('./utils/service');

App({
  globalData: {
    statusBarHeight: 20,
    user: null
  },

  onLaunch() {
    service.init();
    this.globalData.user = service.getUser();
    try {
      const sys = wx.getSystemInfoSync();
      this.globalData.statusBarHeight = sys.statusBarHeight || 20;
      this.globalData.platform = sys.platform || 'devtools';
    } catch (e) {
      // 保持默认值
    }
  },

  onShow() {
    // 时间管控：前台开始计时 + 周期检查
    service.setForeground(true);
    this.startTimeTicker();
  },

  onHide() {
    service.setForeground(false);
    this.stopTicker();
  },

  startTimeTicker() {
    this.stopTicker();
    this._ticker = setInterval(() => this.tickTimeCtrl(), 30000);
  },

  stopTicker() {
    if (this._ticker) {
      clearInterval(this._ticker);
      this._ticker = null;
    }
  },

  tickTimeCtrl() {
    const r = service.checkTimeCtrl();
    if (r.status !== 'ok') {
      // 已在休息页则不重复跳转
      const pages = getCurrentPages();
      const cur = pages[pages.length - 1];
      if (!cur || cur.route.indexOf('pages/rest/rest') < 0) {
        wx.navigateTo({ url: '/pages/rest/rest?reason=' + r.status });
      }
      return;
    }
    if (r.eyes) {
      wx.showToast({
        title: '👀 已连续学习 ' + r.sessionMinutes + ' 分钟，让眼睛休息一下吧',
        icon: 'none',
        duration: 3000
      });
    }
  }
});
