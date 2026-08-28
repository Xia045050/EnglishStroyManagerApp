const service = require('../../utils/service');

Page({
  data: {
    verified: false,
    sessionPresets: service.TC_SESSION_PRESETS,
    dailyPresets: service.TC_DAILY_PRESETS,
    restPresets: service.TC_REST_PRESETS,
    bedtimePresets: service.TC_BEDTIME_PRESETS,
    sessionIndex: 2,
    dailyIndex: 2,
    restIndex: 2,
    bedtimeIndex: 0,
    usedText: '',
    limitText: '',
    percent: 0,
    gameMode: true
  },

  onLoad() {
    this.verify();
  },

  onShow() {
    if (this.data.verified) this.load();
  },

  // 进入设置需家长验证（随机加法），防止孩子自行修改
  verify() {
    const q = service.makeVerifyQuestion();
    wx.showModal({
      title: '家长验证',
      content: '请回答：' + q.text,
      editable: true,
      placeholderText: '输入答案',
      success: (res) => {
        if (res.confirm && Number(res.content) === q.answer) {
          this.setData({ verified: true });
          this.load();
        } else {
          wx.showToast({ title: '验证未通过', icon: 'none' });
          setTimeout(() => wx.navigateBack(), 800);
        }
      }
    });
  },

  load() {
    const c = service.getTimeCtrl();
    const used = Math.round(service.usedToday());
    const limit = c.dailyLimit;
    this.setData({
      sessionIndex: Math.max(0, service.TC_SESSION_PRESETS.findIndex(p => p.v === c.sessionLimit)),
      dailyIndex: Math.max(0, service.TC_DAILY_PRESETS.findIndex(p => p.v === c.dailyLimit)),
      restIndex: Math.max(0, service.TC_REST_PRESETS.findIndex(p => p.v === c.restInterval)),
      bedtimeIndex: Math.max(0, service.TC_BEDTIME_PRESETS.findIndex(p => p.v === c.bedtime)),
      usedText: '今日已学习 ' + used + ' 分钟',
      limitText: limit > 0 ? '每日限额 ' + limit + ' 分钟' : '未设置每日限额',
      percent: limit > 0 ? Math.min(100, Math.round(used / limit * 100)) : 0,
      gameMode: service.isChallengeGameMode()
    });
  },

  // 单词闯关模式：游戏模式 / 学习模式
  onGameMode(e) {
    service.setTimeCtrl({ challengeGameMode: !!e.detail.value });
    this.setData({ gameMode: !!e.detail.value });
    wx.showToast({ title: e.detail.value ? '已切换为游戏模式 🎮' : '已切换为学习模式 📖', icon: 'none' });
  },

  onSession(e) {
    service.setTimeCtrl({ sessionLimit: service.TC_SESSION_PRESETS[Number(e.detail.value)].v });
    this.load();
  },

  onDaily(e) {
    service.setTimeCtrl({ dailyLimit: service.TC_DAILY_PRESETS[Number(e.detail.value)].v });
    this.load();
  },

  onRest(e) {
    service.setTimeCtrl({ restInterval: service.TC_REST_PRESETS[Number(e.detail.value)].v });
    this.load();
  },

  onBedtime(e) {
    service.setTimeCtrl({ bedtime: service.TC_BEDTIME_PRESETS[Number(e.detail.value)].v });
    this.load();
  },

  onResetToday() {
    wx.showModal({
      title: '清零今日时长',
      content: '确定把今天的学习时长清零吗？（家长操作）',
      confirmColor: '#FF7043',
      success: (r) => {
        if (r.confirm) {
          service.resetUsageToday();
          this.load();
          wx.showToast({ title: '已清零', icon: 'success' });
        }
      }
    });
  }
});
