const service = require('../../utils/service');

const SPEEDS = ['0.75x', '1.0x', '1.25x', '1.5x', '2.0x'];
const SPEED_VALUES = [0.75, 1.0, 1.25, 1.5, 2.0];
const MODES = [
  { k: 'single', n: '单曲循环' },
  { k: 'loop', n: '顺序循环' },
  { k: 'random', n: '随机播放' }
];

Page({
  data: {
    album: null,
    items: [],
    speeds: SPEEDS,
    speedIndex: 1,
    modes: MODES,
    modeIndex: 1
  },

  onLoad(options) {
    this.id = options.id;
  },

  onShow() { this.load(); },

  load() {
    const a = service.getAlbum(this.id);
    if (!a) { wx.navigateBack(); return; }
    const items = a.items.map(id => service.getAudio(id)).filter(Boolean);
    this.setData({
      album: a,
      items: items,
      speedIndex: Math.max(0, SPEED_VALUES.indexOf(a.speed)),
      modeIndex: Math.max(0, MODES.findIndex(m => m.k === a.mode))
    });
    wx.setNavigationBarTitle({ title: a.name });
  },

  onSpeed(e) {
    service.updateAlbum(this.id, { speed: SPEED_VALUES[Number(e.detail.value)] });
    this.load();
    wx.showToast({ title: '倍速已更新', icon: 'none' });
  },

  onMode(e) {
    service.updateAlbum(this.id, { mode: MODES[Number(e.detail.value)].k });
    this.load();
    wx.showToast({ title: MODES[Number(e.detail.value)].n, icon: 'none' });
  },

  onPlayItem(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: '/pages/audio-player/audio-player?id=' + id + '&album=' + this.id });
  },

  onPlayAll() {
    if (!this.data.items.length) {
      wx.showToast({ title: '专辑还是空的', icon: 'none' });
      return;
    }
    this.onPlayItem({ currentTarget: { dataset: { id: this.data.items[0].id } } });
  },

  onRemove(e) {
    service.albumRemoveItem(this.id, e.currentTarget.dataset.id);
    this.load();
    wx.showToast({ title: '已移出专辑', icon: 'none' });
  },

  onGoPick() {
    wx.showToast({ title: '长按音频即可加入本专辑', icon: 'none' });
    wx.switchTab({ url: '/pages/listening/listening' });
  },

  onDelete() {
    wx.showModal({
      title: '删除专辑',
      content: '删除后需重新创建并添加音频，确定？',
      confirmColor: '#FF7043',
      success: (r) => {
        if (r.confirm) {
          service.deleteAlbum(this.id);
          wx.navigateBack();
        }
      }
    });
  }
});
