const service = require('../../utils/service');
const mock = require('../../utils/mock-data');

Page({
  data: {
    categories: ['全部'].concat(mock.AUDIO_CATEGORIES),
    current: 0,
    list: [],
    albumCount: 0,
    paywallShow: false
  },

  onShow() {
    this.setData({ albumCount: service.getAlbums().length });
    this.applyFilter();
  },

  onTab(e) {
    this.setData({ current: Number(e.currentTarget.dataset.i) });
    this.applyFilter();
  },

  applyFilter() {
    const cat = this.data.categories[this.data.current];
    let list = service.getAudios();
    if (cat !== '全部') list = list.filter(a => a.category === cat);
    list = list.map(a => Object.assign({}, a, { canPlay: service.canPlay(a) }));
    this.setData({ list: list });
  },

  onTap(e) {
    const id = e.currentTarget.dataset.id;
    const a = service.getAudio(id);
    if (!service.canPlay(a)) {
      this.setData({ paywallShow: true });
      return;
    }
    wx.navigateTo({ url: '/pages/audio-player/audio-player?id=' + id });
  },

  onClosePaywall() { this.setData({ paywallShow: false }); },

  goAlbums() { wx.navigateTo({ url: '/pages/albums/albums' }); },

  // 长按音频：加入/移出专辑
  onItemLongPress(e) {
    const id = e.currentTarget.dataset.id;
    const albums = service.getAlbums();
    const names = albums.slice(0, 5).map(a => (a.items.indexOf(id) >= 0 ? '✓ ' : '') + a.name + '（' + a.items.length + '首）');
    wx.showActionSheet({
      itemList: names.concat(['＋ 新建专辑']),
      success: (res) => {
        if (res.tapIndex >= names.length) {
          wx.showModal({
            title: '新建专辑',
            editable: true,
            placeholderText: '专辑名称',
            success: (r) => {
              if (r.confirm && r.content && r.content.trim()) {
                const a = service.createAlbum(r.content.trim());
                service.albumToggleItem(a.id, id);
                wx.showToast({ title: '已加入「' + a.name + '」', icon: 'none' });
              }
            }
          });
        } else {
          const a = albums[res.tapIndex];
          const added = service.albumToggleItem(a.id, id);
          wx.showToast({ title: (added ? '已加入「' : '已移出「') + a.name + '」', icon: 'none' });
        }
      }
    });
  }
});
