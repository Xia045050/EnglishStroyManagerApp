// 云函数 login：获取 openid 并维护用户档案
// 部署：开通云开发后，右键 cloudfunctions/login → 上传并部署
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext();
  const users = db.collection('users');
  const now = new Date();
  const trialEnd = new Date(now.getTime() + 7 * 86400000)
    .toISOString().slice(0, 10);

  let user = null;
  const hit = await users.where({ openid: OPENID }).limit(1).get();
  if (hit.data.length) {
    user = hit.data[0];
  } else {
    // 新用户：默认 7 天试用
    const add = await users.add({
      data: {
        openid: OPENID,
        nickname: '小朋友',
        avatar: '🐣',
        role: 'trial',            // trial | monthly | lifetime | admin
        trialEnd: trialEnd,
        subscribeEnd: '',
        createdAt: now.toISOString().slice(0, 10)
      }
    });
    user = { _id: add._id, openid: OPENID, role: 'trial', trialEnd: trialEnd, subscribeEnd: '' };
  }
  return { ok: true, user: user };
};
