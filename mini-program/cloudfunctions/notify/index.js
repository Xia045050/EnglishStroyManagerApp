// 云函数 notify：新内容发布后，给「订阅用户 + 开启上新提醒」的人发订阅消息
// 触发时机：管理后台发布内容成功后调用（也可配定时任务做每日学习提醒）
// 入参：{ title, body, page }
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

// 小程序 mp 平台申请的订阅消息模板 ID（字段按所选模板调整）
const TEMPLATE_ID = 'REPLACE_WITH_NEW_CONTENT_TEMPLATE_ID';

exports.main = async (event) => {
  const hit = await db.collection('users')
    .where({
      role: _.in(['monthly', 'lifetime', 'admin']),
      remindNew: true
    })
    .limit(1000)
    .get();

  let sent = 0;
  for (const u of hit.data) {
    try {
      await cloud.openapi.subscribeMessage.send({
        touser: u.openid,
        templateId: TEMPLATE_ID,
        page: event.page || 'pages/home/home',
        data: {
          thing1: { value: event.title || '新内容上线' },
          thing2: { value: event.body || '快来继续学习吧！' }
        }
      });
      sent++;
    } catch (e) {
      // 用户未订阅 / 一次性订阅额度用尽 / 模板字段不匹配时跳过
    }
  }
  return { ok: true, target: hit.data.length, sent: sent };
};
