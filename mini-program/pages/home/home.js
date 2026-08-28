const service = require('../../utils/service');
const util = require('../../utils/util');

const WEEK_LABELS = ['日', '一', '二', '三', '四', '五', '六'];

Page({
  data: {
    user: null,
    roleText: '',
    dueCount: 0,
    reviewTotal: 0,
    resume: [],
    books: [],
    levelsDone: 0,
    levelsTotal: 0,
    // 每日打卡
    checkin: { streak: 0, total: 0, checkedToday: false, week: [], milestones: [] },
    // 打卡里程碑奖励弹窗
    showReward: null,
    // 上新提醒横幅（订阅用户）
    notif: null,
    // 更新公告
    ann: null
  },

  onShow() {
    const user = service.getUser();
    const levels = service.getLevels();
    const rec = service.getChallengeRecord();
    const done = Object.keys(rec).filter(k => rec[k].done).length;

    // 打开即打卡（幂等）；命中里程碑弹奖励
    const ckRes = service.dailyCheckIn();
    const ck = service.getCheckin();
    const today = util.todayStr();
    const week = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const key = util.todayStr(d);
      week.push({
        label: WEEK_LABELS[d.getDay()],
        checked: !!ck.days[key],
        isToday: i === 0
      });
    }

    this.setData({
      user: user,
      roleText: service.roleName(user.role),
      dueCount: service.dueCount(),
      reviewTotal: service.reviewTotal(),
      resume: service.getResume(),
      books: service.getBooks().slice(0, 6),
      levelsDone: done,
      levelsTotal: levels.length,
      timeText: this.timeText(),
      checkin: {
        streak: ck.streak,
        total: ck.total,
        best: ck.best,
        checkedToday: ck.lastDate === today,
        week: week,
        milestones: service.CHECKIN_MILESTONES.map(m => ({
          days: m.days, badge: m.badge, name: m.name,
          earned: ck.claimed.indexOf(m.days) >= 0
        }))
      },
      showReward: (ckRes.isNew && ckRes.milestone) ? ckRes.milestone : null,
      notif: service.isSubscribedUser() ? service.latestUnread() : null,
      ann: service.latestUnreadAnnouncement()
    });
  },

  // 今日剩余可用时长（设置了每日限额时显示）
  timeText() {
    const c = service.getTimeCtrl();
    if (!(c.dailyLimit > 0)) return '';
    const left = Math.max(0, Math.ceil(c.dailyLimit - service.usedToday()));
    if (left <= 0) return '⏰ 今日时长已用完';
    return '⏰ 今日还可学 ' + left + ' 分钟';
  },

  // 查看公告详情
  onAnnView() {
    const a = this.data.ann;
    if (!a) return;
    wx.showModal({
      title: '📢 ' + a.title,
      content: a.content,
      confirmText: '知道了',
      showCancel: false,
      confirmColor: '#FF7043'
    });
    service.markAnnouncementRead();
    this.setData({ ann: null });
  },

  onAnnClose() {
    service.markAnnouncementRead();
    this.setData({ ann: null });
  },

  onRewardOk() { this.setData({ showReward: null }); },

  noop() { /* 阻止冒泡 */ },

  onNotifGo() {
    const n = this.data.notif;
    service.markNotificationsRead();
    this.setData({ notif: null });
    if (n && n.contentId) {
      if (n.contentId.indexOf('v') === 0) {
        wx.navigateTo({ url: '/pages/video-player/video-player?id=' + n.contentId });
      } else if (n.contentId.indexOf('a') === 0) {
        wx.navigateTo({ url: '/pages/audio-player/audio-player?id=' + n.contentId });
      }
    }
  },

  onNotifClose() {
    service.markNotificationsRead();
    this.setData({ notif: null });
  },

  // 去复习：生成当日复习计划（最急需单词 → 配套视频/绘本 → 单词闯关）
  goReview() {
    const plan = service.ensureReviewPlan();
    if (!plan) {
      wx.navigateTo({ url: '/pages/review/review' });
      return;
    }
    wx.navigateTo({ url: '/pages/review-plan/review-plan' });
  },
  goChallenge() { wx.navigateTo({ url: '/pages/challenge/challenge' }); },
  goFavorites() { wx.navigateTo({ url: '/pages/favorites/favorites' }); },
  goSubscription() { wx.navigateTo({ url: '/pages/subscription/subscription' }); },
  goVocabTest() { wx.navigateTo({ url: '/pages/vocab-test/vocab-test' }); },
  goVideos() { wx.switchTab({ url: '/pages/videos/videos' }); },
  goBooks() { wx.switchTab({ url: '/pages/books/books' }); },

  onTapResume(e) {
    const { type, id } = e.currentTarget.dataset;
    if (type === 'video') {
      wx.navigateTo({ url: '/pages/video-player/video-player?id=' + id });
    } else if (type === 'book') {
      wx.navigateTo({ url: '/pages/reader/reader?id=' + id });
    } else if (type === 'audio') {
      wx.navigateTo({ url: '/pages/audio-player/audio-player?id=' + id });
    }
  },

  onTapBook(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: '/pages/reader/reader?id=' + id });
  },

  onEnableReminder() {
    service.requestDailyReminder((ok) => {
      wx.showToast({ title: ok ? '提醒订阅成功' : '演示环境：正式版可订阅每日提醒', icon: 'none' });
    });
  },

  onShareAppMessage() {
    return {
      title: '🐳 乐鲸英语 · 带娃快乐学英语，来领 3 天体验卡！',
      path: '/pages/invite-landing/invite-landing?code=' + service.getInviteCode() +
        '&nick=' + encodeURIComponent(service.getUser().nickname)
    };
  }
});
