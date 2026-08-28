const service = require('../../utils/service');

const TYPE_META = {
  stage: { label: '阶段成果测验', ico: '🧪', unit: '%' },
  size: { label: '词汇量测评', ico: '📏', unit: '词' }
};

Page({
  data: {
    learnedCount: 0,
    tests: [],
    chartType: 'stage',
    chart: { bars: [], latestText: '', diffText: '', hasDiff: false },
    typeMeta: TYPE_META
  },

  onShow() {
    this.setData({ learnedCount: service.reviewTotal(), tests: service.getTests() });
    this.buildChart();
  },

  onChartTab(e) {
    this.setData({ chartType: e.currentTarget.dataset.t });
    this.buildChart();
  },

  buildChart() {
    const type = this.data.chartType;
    const unit = TYPE_META[type].unit;
    const list = this.data.tests.filter(t => t.type === type).slice(0, 8).reverse();
    if (!list.length) {
      this.setData({ chart: { bars: [], latestText: '', diffText: '', hasDiff: false } });
      return;
    }
    const max = Math.max.apply(null, list.map(t => t.score)) || 1;
    const bars = list.map(t => ({
      h: Math.max(6, Math.round(t.score / max * 100)),
      valueText: type === 'size' ? t.score : t.score + '%',
      label: t.date.slice(5).replace('-', '/')
    }));
    const latest = list[list.length - 1].score;
    const prev = list.length > 1 ? list[list.length - 2].score : null;
    let diffText = '首次测试';
    let hasDiff = false;
    if (prev !== null && prev !== latest) {
      const d = latest - prev;
      diffText = (d > 0 ? '↑ +' : '↓ ') + d + unit;
      hasDiff = true;
    } else if (prev === latest) {
      diffText = '与上次持平';
      hasDiff = true;
    }
    this.setData({
      chart: {
        bars: bars,
        latestText: (type === 'size' ? '≈ ' : '') + latest + unit,
        diffText: diffText,
        hasDiff: hasDiff
      }
    });
  },

  goStage() {
    wx.navigateTo({ url: '/pages/vocab-test-play/vocab-test-play?type=stage' });
  },

  goSize() {
    wx.navigateTo({ url: '/pages/vocab-test-play/vocab-test-play?type=size' });
  },

  goChallenge() { wx.navigateTo({ url: '/pages/challenge/challenge' }); },
  goBooks() { wx.switchTab({ url: '/pages/books/books' }); }
});
