const service = require('../../utils/service');
const util = require('../../utils/util');

Page({
  data: {
    video: null,
    locked: false,
    paywallShow: false,
    initialTime: 0,
    fav: false,
    related: []
  },

  onLoad(options) {
    const video = service.getVideo(options.id);
    if (!video) {
      wx.showToast({ title: '视频不存在', icon: 'none' });
      return;
    }
    const locked = !service.canPlay(video);
    const prog = service.getProgress()['video_' + video.id];
    this.setData({
      video: video,
      locked: locked,
      paywallShow: locked,
      initialTime: prog ? prog.pos || 0 : 0,
      fav: service.isFav('video', video.id),
      related: service.getVideos()
        .filter(v => v.category === video.category && v.id !== video.id)
        .slice(0, 4)
        .map(v => Object.assign({}, v, { canPlay: service.canPlay(v) }))
    });
    wx.setNavigationBarTitle({ title: video.titleZh || video.title });
  },

  onReady() {
    this.videoCtx = wx.createVideoContext('theVideo', this);
  },

  onTimeUpdate(e) {
    if (this.data.locked) return;
    const pos = e.detail.currentTime;
    const now = Date.now();
    // 3 秒节流保存进度
    if (!this._lastSave || now - this._lastSave > 3000) {
      this._lastSave = now;
      service.setProgress('video_' + this.data.video.id, { pos: pos });
      service.setProgress('video_last', { id: this.data.video.id, pos: pos });
    }
  },

  onEnded() {
    service.setProgress('video_' + this.data.video.id, { pos: 0, done: true });
    service.markPlanContent('video', this.data.video.id);
    wx.showToast({ title: '看完啦！去闯关巩固单词吧 🎮', icon: 'none' });
  },

  onFav() {
    const v = this.data.video;
    const on = service.toggleFav('video', v.id, null);
    this.setData({ fav: on });
    wx.showToast({ title: on ? '已收藏' : '已取消收藏', icon: 'none' });
  },

  onGoChallenge() { wx.navigateTo({ url: '/pages/challenge/challenge' }); },

  onRelated(e) {
    const id = e.currentTarget.dataset.id;
    const v = service.getVideo(id);
    if (!service.canPlay(v)) {
      this.setData({ paywallShow: true });
      return;
    }
    wx.redirectTo({ url: '/pages/video-player/video-player?id=' + id });
  },

  onClosePaywall() {
    this.setData({ paywallShow: false });
    if (this.data.locked) wx.navigateBack();
  }
});
