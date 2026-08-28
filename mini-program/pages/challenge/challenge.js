const service = require('../../utils/service');

Page({
  data: {
    tiers: [],
    gameMode: true
  },

  onShow() {
    const total = service.getLevels().length;
    const allWords = service.getLevels();
    const tiers = service.TIERS.map((t, ti) => {
      const levels = [];
      for (let i = 0; i < total; i++) {
        if (service.tierOfLevel(i) !== ti) continue;
        const st = service.levelState(i);
        levels.push({
          index: i,
          no: i + 1,
          stars: st.stars,
          done: st.done,
          wordCount: allWords[i].words.length
        });
      }
      return {
        name: t.name, desc: t.desc, emoji: t.emoji,
        color: t.color, bg: t.bg, levels: levels
      };
    });
    this.setData({ tiers: tiers, gameMode: service.isChallengeGameMode() });
  },

  onTap(e) {
    const idx = Number(e.currentTarget.dataset.idx);
    wx.navigateTo({ url: '/pages/challenge-play/challenge-play?level=' + idx });
  },

  goStageTest() {
    wx.navigateTo({ url: '/pages/vocab-test-play/vocab-test-play?type=stage' });
  }
});
