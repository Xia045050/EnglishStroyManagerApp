Component({
  properties: {
    show: { type: Boolean, value: false },
    // 触发升级的功能描述
    feature: { type: String, value: '该内容' }
  },
  methods: {
    onClose() { this.triggerEvent('close'); },
    onGo() {
      this.triggerEvent('close');
      wx.navigateTo({ url: '/pages/subscription/subscription' });
    },
    stop() { /* 阻止冒泡 */ }
  }
});
