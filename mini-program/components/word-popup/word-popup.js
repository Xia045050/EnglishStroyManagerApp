const util = require('../../utils/util');
const service = require('../../utils/service');

Component({
  properties: {
    // { en, zh, ph }；为 null 时隐藏
    word: { type: Object, value: null }
  },
  methods: {
    onClose() { this.triggerEvent('close'); },
    onSpeak() {
      if (this.data.word) util.speak(this.data.word.en);
    },
    onAddCard() {
      const w = this.data.word;
      if (!w) return;
      service.addWordCard(w);
      wx.showToast({ title: '已加入卡片夹', icon: 'success' });
      this.triggerEvent('added', { word: w });
    },
    stop() { /* 阻止冒泡 */ }
  }
});
