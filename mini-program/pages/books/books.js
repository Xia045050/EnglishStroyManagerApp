const service = require('../../utils/service');

Page({
  data: {
    filters: ['全部'],
    current: 0,
    list: [],
    paywallShow: false
  },

  onShow() {
    // 组装书架：补充 BL 缺省值，按 BL 从易到难排序
    const all = service.getBooks().map(b => {
      const bl = typeof b.bl === 'number' ? b.bl : (b.level || 1);
      return Object.assign({}, b, {
        bl: bl,
        canPlay: service.canPlay(b),
        sentenceCount: b.sentences.length,
        wordCount: b.words.length
      });
    }).sort((a, b) => a.bl - b.bl);
    this._all = all;
    // 由当前书库的实际 BL 值动态生成筛选项
    const bls = [];
    all.forEach(b => { if (bls.indexOf(b.bl) < 0) bls.push(b.bl); });
    bls.sort((a, b) => a - b);
    this.setData({
      filters: ['全部'].concat(bls.map(b => 'BL ' + b.toFixed(1))),
      current: 0
    });
    this.applyFilter();
  },

  onFilter(e) {
    this.setData({ current: Number(e.currentTarget.dataset.i) });
    this.applyFilter();
  },

  applyFilter() {
    const f = this.data.filters[this.data.current];
    let list = this._all;
    if (f !== '全部') {
      const bl = parseFloat(f.replace('BL ', ''));
      list = list.filter(b => Math.abs(b.bl - bl) < 0.001);
    }
    this.setData({ list: list });
  },

  onTap(e) {
    const id = e.currentTarget.dataset.id;
    const b = service.getBook(id);
    if (!service.canPlay(b)) {
      this.setData({ paywallShow: true });
      return;
    }
    wx.navigateTo({ url: '/pages/reader/reader?id=' + id });
  },

  onClosePaywall() { this.setData({ paywallShow: false }); }
});
