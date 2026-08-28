// 云函数 entitlement：校验内容权限（播放/下载），供服务层替换本地判断
// 入参：{ openid, type: 'video'|'audio'|'book', contentId, action: 'play'|'download' }
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext();
  const hit = await db.collection('users').where({ openid: OPENID }).limit(1).get();
  const user = hit.data[0];
  if (!user) return { ok: false, reason: 'no_user' };

  const role = user.role;
  const full = role === 'admin' ||
    role === 'lifetime' ||
    (role === 'monthly' && user.subscribeEnd && user.subscribeEnd >= todayStr());

  // 下载权限：仅付费用户与管理员
  if (event.action === 'download') {
    return { ok: full, role: role };
  }

  // 播放权限：免费内容对所有人开放
  const col = db.collection(event.type === 'video' ? 'videos' : event.type === 'audio' ? 'audios' : 'books');
  const c = await col.doc(event.contentId).get().catch(() => null);
  const isFree = c && c.data && c.data.free;
  return { ok: isFree || full, role: role };
};
