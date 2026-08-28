// 云函数 setrole：管理员修改用户角色（仅 admin 可调用）
// 入参：{ targetOpenid, role: 'trial'|'monthly'|'lifetime'|'admin' }
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext();
  const admins = await db.collection('users').where({ openid: OPENID, role: 'admin' }).count();
  if (admins.total === 0) return { ok: false, reason: 'forbidden' };

  const patch = { role: event.role };
  const today = new Date();
  const d = (n) => new Date(today.getTime() + n * 86400000).toISOString().slice(0, 10);
  if (event.role === 'trial') patch.trialEnd = d(7);
  if (event.role === 'monthly') patch.subscribeEnd = d(30);

  await db.collection('users').where({ openid: event.targetOpenid }).update({ data: patch });
  return { ok: true };
};
