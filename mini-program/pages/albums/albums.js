const service = require('../../utils/service');

const MODE_TEXTS = { single: '单曲循环', loop: '顺序循环', random: '随机播放' };

Page({
  data: {
    list: []
  },

  onShow() { this.load(); },

  load() {
    const list = service.getAlbums().map(a => Object.assign({}, a, {
      count: a.items.length,
      modeText: MODE_TEXTS[a.mode] || '顺序循环',
      speedText: a.speed + 'x',
      covers: a.items.slice(0, 3).map(id => {
        const x = service.getAudio(id);
        return x ? x.emoji : '🎵';
      })
    }));
    this.setData({ list: list });
  },

  onCreate() {
    wx.showModal({
      title: '新建专辑',
      editable: true,
      placeholderText: '给专辑起个名字（如：睡前磨耳朵）',
      success: (r) => {
        if (r.confirm && r.content && r.content.trim()) {
          service.createAlbum(r.content.trim());
          this.load();
          wx.showToast({ title: '已创建', icon: 'success' });
        }
      }
    });
  },

  onOpen(e) {
    wx.navigateTo({ url: '/pages/album-detail/album-detail?id=' + e.currentTarget.dataset.id });
  },

  onPlay(e) {
    const id = e.currentTarget.dataset.id;
    const a = service.getAlbum(id);
    if (!a || !a.items.length) {
      wx.showToast({ title: '专辑还是空的，先去添加音频', icon: 'none' });
      return;
    }
    wx.navigateTo({ url: '/pages/audio-player/audio-player?id=' + a.items[0] + '&album=' + a.id });
  },

  onDelete(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '删除专辑',
      content: '删除后需重新创建并添加音频，确定？',
      confirmColor: '#FF7043',
      success: (r) => {
        if (r.confirm) {
          service.deleteAlbum(id);
          this.load();
        }
      }
    });
  }
});
