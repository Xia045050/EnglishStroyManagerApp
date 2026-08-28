const service = require('../../utils/service');
const util = require('../../utils/util');

const TABS = [
  { key: 'video', label: '视频' },
  { key: 'book', label: '绘本' },
  { key: 'audio', label: '熏听' },
  { key: 'word', label: '单词卡' }
];

Page({
  data: {
    tabs: TABS,
    current: 0,
    list: []
  },

  onShow() { this.load(); },

  onTab(e) {
    this.setData({ current: Number(e.currentTarget.dataset.i) });
    this.load();
  },

  load() {
    const key = TABS[this.data.current].key;
    this.setData({ list: service.resolveFavs(key) });
  },

  onTapItem(e) {
    const id = e.currentTarget.dataset.id;
    const key = TABS[this.data.current].key;
    if (key === 'video') wx.navigateTo({ url: '/pages/video-player/video-player?id=' + id });
    else if (key === 'book') wx.navigateTo({ url: '/pages/reader/reader?id=' + id });
    else if (key === 'audio') wx.navigateTo({ url: '/pages/audio-player/audio-player?id=' + id });
  },

  onSpeak(e) {
    const en = e.currentTarget.dataset.en;
    util.speak(en);
  },

  onRemoveWord(e) {
    const en = e.currentTarget.dataset.en;
    wx.showModal({
      title: '移除卡片',
      content: '把「' + en + '」从卡片夹移除？（复习计划中的记录保留）',
      confirmColor: '#FF7043',
      success: (res) => {
        if (res.confirm) {
          service.removeWordCard(en);
          this.load();
        }
      }
    });
  },

  goVideos() { wx.switchTab({ url: '/pages/videos/videos' }); },
  goBooks() { wx.switchTab({ url: '/pages/books/books' }); },
  goListening() { wx.switchTab({ url: '/pages/listening/listening' }); },
  goChallenge() { wx.navigateTo({ url: '/pages/challenge/challenge' }); }
});
