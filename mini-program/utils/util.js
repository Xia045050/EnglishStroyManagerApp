// 通用工具函数

function pad(n) { return n < 10 ? '0' + n : '' + n; }

// 日期 → 'YYYY-MM-DD'
function todayStr(d) {
  d = d || new Date();
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}

// 从某日期起加 N 天，返回 'YYYY-MM-DD'
function addDaysStr(d, days) {
  const t = new Date(d.getTime() + days * 86400000);
  return todayStr(t);
}

// 字符串日期比较（YYYY-MM-DD 可直接字符串比较）
function daysBetween(aStr, bStr) {
  const a = new Date(aStr + 'T00:00:00');
  const b = new Date(bStr + 'T00:00:00');
  return Math.round((b - a) / 86400000);
}

// 秒 → mm:ss
function fmtTime(sec) {
  sec = Math.max(0, Math.floor(sec || 0));
  return pad(Math.floor(sec / 60)) + ':' + pad(sec % 60);
}

// 洗牌（返回新数组）
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// 把英文句子拆成 token：{ t: '原文', w: '查询用小写单词', isWord: bool }
function splitWords(en) {
  const parts = String(en).split(/\s+/).filter(Boolean);
  return parts.map(p => {
    const w = p.toLowerCase().replace(/[^a-z']/g, '');
    return { t: p, w: w, isWord: !!w };
  });
}

// 取干扰项：从词库中随机取 n 个与 exclude 不同的释义
function distractors(pool, excludeEn, n) {
  const cands = pool.filter(x => x.en !== excludeEn);
  return shuffle(cands).slice(0, n);
}

// 单词发音：优先走 TTS 在线合成（正式环境建议接入微信同声传译插件或自有 TTS 服务）
let _speakCtx = null;
function speak(text) {
  if (!text) return;
  try {
    if (_speakCtx) { _speakCtx.destroy(); }
    _speakCtx = wx.createInnerAudioContext();
    // 演示用公共 TTS 源；上线请替换为已备案的自有服务
    _speakCtx.src = 'https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=en&q=' +
      encodeURIComponent(text);
    _speakCtx.play();
  } catch (e) { /* 忽略 */ }
}

module.exports = {
  todayStr, addDaysStr, daysBetween, fmtTime,
  shuffle, splitWords, distractors, speak, pad
};
