const service = require('../../utils/service');
const mock = require('../../utils/mock-data');

Page({
  data: {
    categories: ['全部'].concat(mock.VIDEO_CATEGORIES),
    current: 0,
    list: [],
    paywallShow: false
  },

  onShow() { this.applyFilter(); },

  onTab(e) {
    this.setData({ current: Number(e.currentTarget.dataset.i) });
    this.applyFilter();
  },

  applyFilter() {
    const cat = this.data.categories[this.data.current];
    let list = service.getVideos();
    if (cat !== '全部') list = list.filter(v => v.category === cat);
    list = list.map(v => Object.assign({}, v, { canPlay: service.canPlay(v) }));
    this.setData({ list: list });
  },

  onTap(e) {
    const id = e.currentTarget.dataset.id;
    const v = service.getVideo(id);
    if (!service.canPlay(v)) {
      this.setData({ paywallShow: true });
      return;
    }
    wx.navigateTo({ url: '/pages/video-player/video-player?id=' + id });
  },

  onClosePaywall() { this.setData({ paywallShow: false }); }
});
