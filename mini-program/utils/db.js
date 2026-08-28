// 本地存储封装（键名统一前缀，数据结构可无缝迁移到云数据库）
const PREFIX = 'cem_';

function get(key, def) {
  try {
    const v = wx.getStorageSync(PREFIX + key);
    return v === '' || v === null || v === undefined ? def : v;
  } catch (e) {
    return def;
  }
}

function set(key, val) {
  try { wx.setStorageSync(PREFIX + key, val); } catch (e) { /* 存储满等异常忽略 */ }
}

function remove(key) {
  try { wx.removeStorageSync(PREFIX + key); } catch (e) { /* 忽略 */ }
}

module.exports = { get, set, remove };
