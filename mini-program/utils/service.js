// ===== 业务服务层 =====
// 当前为「本地演示模式」：数据存本地缓存、用户角色本地模拟。
// 接入微信云开发时，仅需将本文件中的 db 读写替换为云函数/云数据库调用（见 docs/产品设计文档.md）。

const db = require('./db');
const mock = require('./mock-data');
const util = require('./util');

const ROLE_NAMES = { admin: '管理员', lifetime: '永久订阅', monthly: '月订阅', trial: '试用用户' };

// 艾宾浩斯遗忘曲线复习间隔（天）
const REVIEW_STAGES = [1, 2, 4, 7, 15, 30];

// 每关单词数
const WORDS_PER_LEVEL = 5;

// 闯关三档难度（按关卡序号均分三组）
// 初级：看图选词；中级：看图选词/看词选义/听音选义混合；高级：听音选词+字母拼写
const TIERS = [
  { name: '初级', desc: '看图选词', emoji: '🟢', color: '#2E7D32', bg: '#E8F6E9' },
  { name: '中级', desc: '看图 · 看词 · 听音 混合', emoji: '🔵', color: '#1565C0', bg: '#E3F5FF' },
  { name: '高级', desc: '听音选词 · 字母拼写', emoji: '🔴', color: '#C62828', bg: '#FFEBEE' }
];

function tierOfLevel(idx) {
  const total = getLevels().length;
  const per = Math.ceil(total / 3);
  return Math.min(2, Math.floor(idx / per));
}

// ---------- 初始化 ----------
const GUEST_AVATARS = ['🐳', '🐣', '🐰', '🐻', '🦊', '🐼', '🐨', '🐸', '🐵', '🐥', '🐯'];

function init() {
  let u = db.get('user', null);
  if (!u) {
    // 游客默认昵称 + 随机头像
    u = {
      id: 'u_self',
      openid: 'mock_openid_self',
      nickname: '游客' + (1000 + Math.floor(Math.random() * 9000)),
      avatar: GUEST_AVATARS[Math.floor(Math.random() * GUEST_AVATARS.length)],
      role: 'trial',
      trialEnd: util.addDaysStr(new Date(), 7),
      subscribeEnd: '',
      createdAt: util.todayStr()
    };
    db.set('user', u);
  }
  if (!db.get('users_list', null)) {
    db.set('users_list', mock.sampleUsers.concat());
  }
  // 首次初始化：内置示例专辑
  if (!db.get('albums', null)) {
    const a1 = createAlbum('睡前磨耳朵');
    updateAlbum(a1.id, { items: ['a1', 'a3', 'a5'], mode: 'loop' });
    const a2 = createAlbum('快乐童谣');
    updateAlbum(a2.id, { items: ['a2', 'a4'], mode: 'random' });
  }
  // 首次初始化：欢迎公告
  if (!db.get('announcements', null)) {
    addAnnouncement('v1.0 大版本上线', '本次更新：\n1. 熏听支持自建专辑，可设倍速/单曲/循环/随机\n2. 绘本新增一页一页翻页模式\n3. 单词闯关分为初级/中级/高级三档难度\n4. 新增词汇测试与连续打卡有礼');
  }
}

// ---------- 用户与权限 ----------
function getUser() { return db.get('user', null); }
function updateUser(patch) {
  const u = getUser() || {};
  Object.assign(u, patch);
  db.set('user', u);
  return u;
}

function getRole() { return (getUser() || {}).role || 'trial'; }
function roleName(role) { return ROLE_NAMES[role] || '未知'; }

// 月订阅是否在有效期内
function monthlyValid() {
  const u = getUser();
  return !!(u && u.role === 'monthly' && u.subscribeEnd && u.subscribeEnd >= util.todayStr());
}

// 拥有完整内容权限（月订阅在期/永久/管理员/打卡奖励体验期）
function hasFullAccess() {
  const role = getRole();
  return role === 'admin' || role === 'lifetime' || monthlyValid() || bonusValid();
}

// 打卡奖励体验期是否有效
function bonusValid() {
  const u = getUser();
  return !!(u && u.bonusUntil && u.bonusUntil >= util.todayStr());
}

// 试用是否在期
function trialValid() {
  const u = getUser();
  if (!u || u.role !== 'trial') return false;
  return !u.trialEnd || u.trialEnd >= util.todayStr();
}

// 能否播放/阅读该内容
function canPlay(item) {
  if (!item) return false;
  if (item.free) return true;
  return hasFullAccess();
}

// 能否下载 PDF / 音频（仅付费用户与管理员）
function canDownload() { return hasFullAccess(); }

// 演示用：切换自己的角色（正式版由支付回调/管理后台设置）
function setRoleDev(role) {
  const patch = { role: role };
  const today = new Date();
  if (role === 'trial') {
    patch.trialEnd = util.addDaysStr(today, 7);
    patch.subscribeEnd = '';
  } else if (role === 'monthly') {
    patch.trialEnd = '';
    patch.subscribeEnd = util.addDaysStr(today, 30);
  } else {
    patch.trialEnd = '';
    patch.subscribeEnd = '';
  }
  updateUser(patch);
}

// 每日复习提醒（订阅消息）：正式环境需在 mp 平台申请模板ID
function requestDailyReminder(cb) {
  const tplId = 'REPLACE_WITH_SUBSCRIBE_MESSAGE_TEMPLATE_ID';
  if (!wx.requestSubscribeMessage) { cb && cb(false); return; }
  wx.requestSubscribeMessage({
    tmplIds: [tplId],
    complete: (res) => { cb && cb(res && res[tplId] === 'accept'); }
  });
}

// ---------- 内容（本地演示 + 管理后台新增合并） ----------
function customContent() { return db.get('custom_content', { videos: [], audios: [], books: [] }); }

function getVideos() { return customContent().videos.concat(mock.videos); }
function getAudios() { return customContent().audios.concat(mock.audios); }
function getBooks() { return customContent().books.concat(mock.books); }

function getVideo(id) { return getVideos().find(v => v.id === id); }
function getAudio(id) { return getAudios().find(a => a.id === id); }
function getBook(id) { return getBooks().find(b => b.id === id); }

function addContent(type, item) {
  const cc = customContent();
  item.id = type.slice(0, 1) + '_c' + Date.now();
  item.free = !!item.free;
  cc[type] = [item].concat(cc[type]);
  db.set('custom_content', cc);
  return item;
}

function removeContent(type, id) {
  const cc = customContent();
  cc[type] = cc[type].filter(x => x.id !== id);
  db.set('custom_content', cc);
}

// ---------- 查词 ----------
function lookupWord(en) {
  const key = String(en || '').toLowerCase().replace(/[^a-z']/g, '');
  if (!key) return null;
  const hit = mock.dictionary[key];
  return hit ? { en: key, zh: hit.zh, ph: hit.ph } : null;
}

// ---------- 收藏（视频/熏听/绘本/单词卡片） ----------
function getFavs() { return db.get('favs', []); }

function isFav(type, id) {
  return getFavs().some(f => f.type === type && f.id === id);
}

function toggleFav(type, id, snapshot) {
  let favs = getFavs();
  const exist = favs.find(f => f.type === type && f.id === id);
  if (exist) {
    favs = favs.filter(f => f !== exist);
    db.set('favs', favs);
    return false;
  }
  favs.unshift({ type: type, id: id, snapshot: snapshot || null, at: Date.now() });
  db.set('favs', favs);
  return true;
}

// 收藏列表解析为完整内容对象
function resolveFavs(type) {
  return getFavs()
    .filter(f => f.type === type)
    .map(f => {
      let item = null;
      if (type === 'video') item = getVideo(f.id);
      else if (type === 'audio') item = getAudio(f.id);
      else if (type === 'book') item = getBook(f.id);
      else if (type === 'word') item = f.snapshot || lookupWord(f.id);
      return item ? Object.assign({ favAt: f.at }, item) : null;
    })
    .filter(Boolean);
}

// 单词卡片：加入即收藏 + 纳入遗忘曲线复习
function addWordCard(word) {
  if (!word || !word.en) return false;
  toggleFav('word', word.en, word);
  enrollWords([word.en]);
  return true;
}
function removeWordCard(en) {
  toggleFav('word', en, null);
}
function getWordCards() { return resolveFavs('word'); }

// ---------- 遗忘曲线复习 ----------
// 结构：{ [word]: { stage, next:'YYYY-MM-DD', addedAt } }
function getReviewMap() { return db.get('review', {}); }

function enrollWords(words) {
  if (!words || !words.length) return;
  const map = getReviewMap();
  const today = util.todayStr();
  let changed = false;
  words.forEach(w => {
    const key = String(w).toLowerCase().replace(/[^a-z']/g, '');
    if (!key || map[key]) return;
    map[key] = { stage: 0, next: util.addDaysStr(new Date(), REVIEW_STAGES[0]), addedAt: today };
    changed = true;
  });
  if (changed) db.set('review', map);
}

function dueWords() {
  const today = util.todayStr();
  const map = getReviewMap();
  return Object.keys(map)
    .filter(k => map[k].next <= today)
    .map(k => {
      const hit = mock.dictionary[k];
      return {
        en: k,
        zh: hit ? hit.zh : '（自定义生词）',
        ph: hit ? hit.ph : '',
        stage: map[k].stage,
        next: map[k].next,
        total: REVIEW_STAGES.length
      };
    });
}

function dueCount() { return dueWords().length; }

// grade: 'good' 认识 | 'fuzzy' 模糊 | 'forgot' 忘记
function gradeWord(en, grade) {
  const map = getReviewMap();
  const key = String(en).toLowerCase();
  const rec = map[key];
  if (!rec) return;
  const today = new Date();
  if (grade === 'good') {
    rec.stage = Math.min(rec.stage + 1, REVIEW_STAGES.length - 1);
    rec.next = util.addDaysStr(today, REVIEW_STAGES[rec.stage]);
  } else if (grade === 'fuzzy') {
    rec.next = util.addDaysStr(today, REVIEW_STAGES[rec.stage]);
  } else {
    rec.stage = 0;
    rec.next = util.addDaysStr(today, REVIEW_STAGES[0]);
  }
  db.set('review', map);
}

function reviewTotal() { return Object.keys(getReviewMap()).length; }

// ---------- 词汇测试（阶段性成果检验） ----------
// 已学词（在复习计划中的词）
function getLearnedWords() {
  return Object.keys(getReviewMap());
}

// 历史成绩：[{ type:'stage'|'size', score, date, at, extra }]
function getTests() { return db.get('vocab_tests', []); }

function saveTestResult(rec) {
  const t = getTests();
  rec.date = util.todayStr();
  rec.at = Date.now();
  t.unshift(rec);
  db.set('vocab_tests', t.slice(0, 50));
  return rec;
}

// ---------- 单词闯关 ----------
// 由词库生成关卡：每关 WORDS_PER_LEVEL 个单词
function getLevels() {
  const words = mock.allWords;
  const levels = [];
  for (let i = 0; i < words.length; i += WORDS_PER_LEVEL) {
    levels.push({
      index: levels.length + 1,
      words: words.slice(i, i + WORDS_PER_LEVEL)
    });
  }
  return levels;
}

function getChallengeRecord() { return db.get('challenge', {}); }

// 关卡状态：三档等级自由选择，不锁定；记录星级与通关
function levelState(idx) {
  const rec = getChallengeRecord();
  const r = rec['L' + idx];
  return { unlocked: true, stars: r ? r.stars : 0, done: !!r };
}

// 通关：保存星级 + 该关单词进入复习计划
function saveLevelResult(idx, stars, words) {
  const rec = getChallengeRecord();
  const old = rec['L' + idx];
  rec['L' + idx] = { stars: Math.max(stars, old ? old.stars : 0), done: true, at: Date.now() };
  db.set('challenge', rec);
  enrollWords(words.map(w => w.en));
}

// ---------- 学习进度 ----------
function getProgress() { return db.get('progress', {}); }
function setProgress(key, val) {
  const p = getProgress();
  p[key] = val;
  db.set('progress', p);
}

// 首页「继续学习」
function getResume() {
  const p = getProgress();
  const out = [];
  if (p['video_last']) {
    const v = getVideo(p['video_last'].id);
    if (v) out.push({ type: 'video', item: v, posText: '看到 ' + util.fmtTime(p['video_last'].pos) });
  }
  if (p['book_last']) {
    const b = getBook(p['book_last'].id);
    if (b) out.push({ type: 'book', item: b, posText: '读到第 ' + (p['book_last'].sentence + 1) + ' 句' });
  }
  if (p['audio_last']) {
    const a = getAudio(p['audio_last'].id);
    if (a) out.push({ type: 'audio', item: a, posText: '听到 ' + util.fmtTime(p['audio_last'].pos) });
  }
  return out.slice(0, 3);
}

// ---------- 管理后台：用户 ----------
function getUsers() { return db.get('users_list', []); }
function setUserRole(id, role) {
  const list = getUsers();
  const u = list.find(x => x.id === id);
  if (u) {
    u.role = role;
    const today = new Date();
    if (role === 'trial') u.trialEnd = util.addDaysStr(today, 7);
    if (role === 'monthly') u.subscribeEnd = util.addDaysStr(today, 30);
    db.set('users_list', list);
  }
  return u;
}

// ---------- 每日打卡（打开即打卡，连续打卡有礼） ----------
// 里程碑奖励：badge 勋章 / bonusDays 赠送全部内容体验天数
const CHECKIN_MILESTONES = [
  { days: 3, badge: '🔥', name: '坚持不懈', reward: '解锁「坚持不懈」勋章', bonusDays: 0 },
  { days: 7, badge: '🎁', name: '一周全勤', reward: '全部内容 + 下载 体验 1 天', bonusDays: 1 },
  { days: 21, badge: '🏅', name: '学习之星', reward: '全部内容 + 下载 体验 2 天', bonusDays: 2 },
  { days: 30, badge: '👑', name: '坚持之王', reward: '全部内容 + 下载 体验 3 天', bonusDays: 3 }
];

function getCheckin() {
  return db.get('checkin', { lastDate: '', streak: 0, best: 0, total: 0, days: {}, claimed: [] });
}

// 打开即打卡（幂等：每天只记一次）。跨天中断则连击清零重来。
// 命中里程碑（且未领过）时发放奖励，返回 { isNew, streak, milestone }
function dailyCheckIn() {
  const today = util.todayStr();
  const c = getCheckin();
  if (c.lastDate === today) {
    return { isNew: false, checkedToday: true, streak: c.streak, milestone: null };
  }
  const yesterday = util.addDaysStr(new Date(), -1);
  c.streak = c.lastDate === yesterday ? c.streak + 1 : 1;
  c.lastDate = today;
  c.total++;
  c.best = Math.max(c.best, c.streak);
  c.days[today] = true;
  // days 只保留最近 60 天，防止无限膨胀
  const keys = Object.keys(c.days);
  if (keys.length > 60) {
    keys.sort().slice(0, keys.length - 60).forEach(k => { delete c.days[k]; });
  }
  let milestone = null;
  const m = CHECKIN_MILESTONES.find(x => x.days === c.streak && c.claimed.indexOf(x.days) < 0);
  if (m) {
    c.claimed.push(m.days);
    milestone = m;
    if (m.bonusDays > 0) {
      const u = getUser();
      // 已有体验期则在原到期日上顺延
      const base = u.bonusUntil && u.bonusUntil >= today
        ? new Date(u.bonusUntil + 'T00:00:00')
        : new Date();
      u.bonusUntil = util.addDaysStr(base, m.bonusDays);
      updateUser(u);
    }
  }
  db.set('checkin', c);
  return { isNew: true, checkedToday: true, streak: c.streak, milestone: milestone };
}

// ---------- 上新提醒（订阅用户 · 新内容发布通知） ----------
function getNotifications() { return db.get('notifications', []); }

// 管理后台发布内容时调用
function addNotification(title, body, contentId) {
  const list = getNotifications();
  list.unshift({ id: 'n' + Date.now(), title: title, body: body, contentId: contentId || '', at: Date.now(), date: util.todayStr() });
  db.set('notifications', list.slice(0, 30));
}

function notifReadAt() { return db.get('notif_read_at', 0); }

// 最新一条未读通知（无则 null）
function latestUnread() {
  const t = notifReadAt();
  const list = getNotifications().filter(n => n.at > t);
  return list.length ? list[0] : null;
}

function markNotificationsRead() { db.set('notif_read_at', Date.now()); }

// 是否订阅用户（月订阅在期/永久/管理员）——上新提醒只发给订阅用户
function isSubscribedUser() {
  const role = getRole();
  return role === 'admin' || role === 'lifetime' || monthlyValid();
}

// 用户是否愿意接上新推送（正式版配合订阅消息额度）
function getNewRemind() { return !!db.get('remind_new', false); }
function setNewRemind(v) { db.set('remind_new', !!v); }

function requestNewContentReminder(cb) {
  const tplId = 'REPLACE_WITH_NEW_CONTENT_TEMPLATE_ID';
  if (!wx.requestSubscribeMessage) { cb && cb(false); return; }
  wx.requestSubscribeMessage({
    tmplIds: [tplId],
    complete: (res) => {
      const ok = !!(res && res[tplId] === 'accept');
      setNewRemind(ok);
      cb && cb(ok);
    }
  });
}

// ---------- 邀请有礼（分享裂变） ----------
// 好友通过邀请注册 → 得体验卡；好友充值 → 邀请人得抵用券（金额待定）
const INVITE_CARD_DAYS = 3;
const VOUCHER_PLACEHOLDER_AMOUNT = 5; // 金额待定，先按 ¥5 占位

// 给当前用户发放 N 天全部内容体验（打卡/邀请共用）
function grantBonusDays(days) {
  if (!days) return;
  const u = getUser();
  const today = util.todayStr();
  const base = u.bonusUntil && u.bonusUntil >= today
    ? new Date(u.bonusUntil + 'T00:00:00')
    : new Date();
  u.bonusUntil = util.addDaysStr(base, days);
  updateUser(u);
}

function getInviteCode() {
  const u = getUser();
  if (!u.inviteCode) {
    u.inviteCode = 'C' + Math.random().toString(36).slice(2, 6).toUpperCase() +
      Date.now().toString(36).slice(-4).toUpperCase();
    updateUser(u);
  }
  return u.inviteCode;
}

// 好友端绑定邀请关系（落地页调用）。规则：不能填自己、一人只能被绑一次
function bindInvite(code, friendNick) {
  if (!code || code === getInviteCode()) return { ok: false, reason: 'self' };
  const u = getUser();
  if (u.invitedBy) return { ok: false, reason: 'already' };
  u.invitedBy = code;
  u.invitedAt = util.todayStr();
  updateUser(u);
  grantBonusDays(INVITE_CARD_DAYS);
  // 演示模式：邀请关系与邀请人列表存同机；云端版由 openid 关联两张表
  const list = db.get('invited_friends', []);
  list.unshift({ id: 'f' + Date.now(), nick: friendNick || '好友', date: util.todayStr(), rewarded: false });
  db.set('invited_friends', list);
  return { ok: true, cardDays: INVITE_CARD_DAYS };
}

function inviteFriends() { return db.get('invited_friends', []); }

// ---------- 抵用券 ----------
function getVouchers() { return db.get('vouchers', []); }

function addVoucher(fromNick) {
  const v = {
    id: 'cv' + Date.now(),
    amount: VOUCHER_PLACEHOLDER_AMOUNT,
    amountTbd: true,
    from: fromNick || '好友',
    status: 'available',        // available | used
    date: util.todayStr()
  };
  const list = getVouchers();
  list.unshift(v);
  db.set('vouchers', list);
  return v;
}

// 正式版在支付回调中调用（订阅成功抵扣）
function useVoucher(id) {
  const list = getVouchers();
  const v = list.find(x => x.id === id);
  if (v) { v.status = 'used'; db.set('vouchers', list); }
  return v;
}

// ---------- 邀请演示（同设备模拟好友行为，正式版移除） ----------
function simulateFriendJoin() {
  const nicks = ['糖糖', '淘淘', '米米', '豆豆', '乐乐', '妞妞'];
  const nick = nicks[Math.floor(Math.random() * nicks.length)] +
    (Math.floor(Math.random() * 90) + 10);
  const list = db.get('invited_friends', []);
  list.unshift({ id: 'f' + Date.now(), nick: nick, date: util.todayStr(), rewarded: false });
  db.set('invited_friends', list);
  return nick;
}

// 模拟好友充值：给每位未发券的被邀好友发一张抵用券，返回发券数
function simulateFriendPay() {
  const list = db.get('invited_friends', []);
  let granted = 0;
  list.forEach(f => {
    if (!f.rewarded) { f.rewarded = true; addVoucher(f.nick); granted++; }
  });
  if (granted) db.set('invited_friends', list);
  return granted;
}

// ---------- 熏听专辑 ----------
// speed: 倍速；mode: single 单曲循环 | loop 顺序循环 | random 随机
function getAlbums() { return db.get('albums', []); }
function getAlbum(id) { return getAlbums().find(x => x.id === id); }

function createAlbum(name) {
  const list = getAlbums();
  const a = {
    id: 'al' + Date.now(),
    name: name || ('我的专辑' + (list.length + 1)),
    speed: 1,
    mode: 'loop',
    items: [],
    createdAt: Date.now()
  };
  list.unshift(a);
  db.set('albums', list);
  return a;
}

function updateAlbum(id, patch) {
  const list = getAlbums();
  const a = list.find(x => x.id === id);
  if (a) { Object.assign(a, patch); db.set('albums', list); }
  return a;
}

function deleteAlbum(id) {
  db.set('albums', getAlbums().filter(x => x.id !== id));
}

// 加入/移出专辑，返回是否为加入
function albumToggleItem(id, audioId) {
  const list = getAlbums();
  const a = list.find(x => x.id === id);
  if (!a) return false;
  const i = a.items.indexOf(audioId);
  let added;
  if (i >= 0) { a.items.splice(i, 1); added = false; }
  else { a.items.unshift(audioId); added = true; }
  db.set('albums', list);
  return added;
}

function albumRemoveItem(id, audioId) {
  const list = getAlbums();
  const a = list.find(x => x.id === id);
  if (!a) return;
  a.items = a.items.filter(x => x !== audioId);
  db.set('albums', list);
}

// ---------- 更新公告 ----------
function getAnnouncements() { return db.get('announcements', []); }

function addAnnouncement(title, content) {
  const list = getAnnouncements();
  list.unshift({
    id: 'an' + Date.now(),
    title: title,
    content: content,
    date: util.todayStr(),
    at: Date.now()
  });
  db.set('announcements', list.slice(0, 20));
}

function deleteAnnouncement(id) {
  db.set('announcements', getAnnouncements().filter(x => x.id !== id));
}

// 最新一条未读公告（无则 null）
function latestUnreadAnnouncement() {
  const t = db.get('ann_read_at', 0);
  const list = getAnnouncements().filter(n => n.at > t);
  return list.length ? list[0] : null;
}

function markAnnouncementRead() { db.set('ann_read_at', Date.now()); }

// ---------- 时间管控（家长控制） ----------
const TC_SESSION_PRESETS = [
  { v: 0, n: '不限制' }, { v: 15, n: '15 分钟' }, { v: 20, n: '20 分钟' }, { v: 30, n: '30 分钟' }
];
const TC_DAILY_PRESETS = [
  { v: 0, n: '不限制' }, { v: 30, n: '30 分钟' }, { v: 60, n: '60 分钟' }, { v: 90, n: '90 分钟' }, { v: 120, n: '120 分钟' }
];
const TC_REST_PRESETS = [
  { v: 0, n: '不提醒' }, { v: 10, n: '每 10 分钟' }, { v: 15, n: '每 15 分钟' }, { v: 20, n: '每 20 分钟' }
];
const TC_BEDTIME_PRESETS = [
  { v: 0, n: '不开启' }, { v: 21, n: '21:00' }, { v: 21.5, n: '21:30' }, { v: 22, n: '22:00' }
];

function getTimeCtrl() {
  return db.get('timectrl', {
    sessionLimit: 20,     // 单次时长（分钟），0 不限制
    dailyLimit: 60,       // 每日总时长，0 不限制
    restInterval: 15,     // 休息提醒间隔，0 不提醒
    bedtime: 0,           // 睡觉时间（小时数，21.5 = 21:30），0 不开启
    extendDate: '',
    extendMin: 0,
    graceUntil: 0,        // 家长验证后的宽限截止时间戳
    challengeGameMode: true // 单词闯关：true 游戏模式 | false 学习模式
  });
}

// 单词闯关是否为游戏模式（家长设置）
function isChallengeGameMode() {
  return getTimeCtrl().challengeGameMode !== false;
}

function setTimeCtrl(patch) {
  const c = getTimeCtrl();
  Object.assign(c, patch);
  db.set('timectrl', c);
  return c;
}

function getUsage() {
  const u = db.get('usage', { date: '', minutes: 0 });
  const today = util.todayStr();
  if (u.date !== today) { u.date = today; u.minutes = 0; db.set('usage', u); }
  return u;
}

function resetUsageToday() {
  const u = getUsage();
  u.minutes = 0;
  db.set('usage', u);
}

// 前台计时
let _fgStart = 0;
let _lastEyes = -1;

function setForeground(on) {
  if (on) {
    _fgStart = Date.now();
    _lastEyes = -1;
  } else {
    bankUsage();
    _fgStart = 0;
  }
}

// 把当前前台时长存入今日累计
function bankUsage() {
  if (!_fgStart) return;
  const add = (Date.now() - _fgStart) / 60000;
  _fgStart = Date.now();
  if (add < 0.02) return;
  const u = getUsage();
  u.minutes = Math.round((u.minutes + add) * 10) / 10;
  db.set('usage', u);
}

// 本次连续使用分钟数
function fgMinutes() {
  return _fgStart ? Math.floor((Date.now() - _fgStart) / 60000) : 0;
}

// 今日已用分钟数（含当前前台时长）
function usedToday() {
  const extra = _fgStart ? (Date.now() - _fgStart) / 60000 : 0;
  return Math.round((getUsage().minutes + extra) * 10) / 10;
}

// 休息后重置单次计时
function resetSession() {
  _fgStart = Date.now();
  _lastEyes = -1;
}

// 检查时间管控：status = ok | session | daily | bedtime；eyes 为护眼提醒
function checkTimeCtrl() {
  const c = getTimeCtrl();
  const now = new Date();
  const hour = now.getHours() + now.getMinutes() / 60;
  const grace = !!(c.graceUntil && Date.now() < c.graceUntil);
  if (!grace && c.bedtime > 0 && hour >= c.bedtime) {
    return { status: 'bedtime', bedtime: c.bedtime };
  }
  const used = usedToday();
  const dailyLimit = c.dailyLimit > 0 ? c.dailyLimit : 0;
  if (!grace && dailyLimit > 0 && used >= dailyLimit) {
    return { status: 'daily', used: Math.round(used), dailyLimit: dailyLimit };
  }
  const sm = fgMinutes();
  if (c.sessionLimit > 0 && sm >= c.sessionLimit) {
    return { status: 'session', sessionMinutes: sm, sessionLimit: c.sessionLimit };
  }
  let eyes = false;
  if (c.restInterval > 0 && sm > 0 && sm % c.restInterval === 0 && _lastEyes !== sm) {
    _lastEyes = sm;
    eyes = true;
  }
  return { status: 'ok', eyes: eyes, sessionMinutes: sm, used: Math.round(used), dailyLimit: dailyLimit };
}

// 家长验证：繁体大写数字的乘法题（孩子不易读懂、也不易心算）
function numToTradCn(n) {
  const D = ['零', '壹', '貳', '參', '肆', '伍', '陸', '柒', '捌', '玖'];
  if (n < 10) return D[n];
  if (n < 20) return '拾' + (n % 10 ? D[n % 10] : '');
  if (n < 100) {
    const t = Math.floor(n / 10);
    const o = n % 10;
    return D[t] + '拾' + (o ? D[o] : '');
  }
  const h = Math.floor(n / 100);
  const r = n % 100;
  return D[h] + '佰' + (r === 0 ? '' : (r < 10 ? '零' + D[r] : numToTradCn(r)));
}

function makeVerifyQuestion() {
  const a = 12 + Math.floor(Math.random() * 18); // 12 ~ 29
  const b = 3 + Math.floor(Math.random() * 7);   // 3 ~ 9
  return {
    text: '請計算：' + numToTradCn(a) + ' 乘 ' + numToTradCn(b) + ' = ?',
    answer: a * b
  };
}

// ---------- 复习计划（艾宾浩斯 → 相关内容 → 单词闯关） ----------
// 结构：{ date, words[{en,zh}], videos[], books[], doneVideos[], doneBooks[], quizzed }
function getReviewPlan() { return db.get('review_plan', null); }

// 点击「去复习」时调用：生成/复用当日复习计划
// 最需要复习 = 复习日期最早（逾期最久）的词优先；视频/绘本按与这些词的重合度挑选，且视频与绘本一一对应
function ensureReviewPlan() {
  const today = util.todayStr();
  const old = getReviewPlan();
  if (old && old.date === today && !old.quizzed) return old;
  const due = dueWords();
  if (!due.length) return null;

  const urgent = due.slice().sort((a, b) => (a.next < b.next ? -1 : 1)).slice(0, 6);
  const urgentSet = {};
  urgent.forEach(w => { urgentSet[w.en] = 1; });

  // 与待复习单词的重合度
  const rel = (item) => ((item.words || [])
    .map(w => (typeof w === 'string' ? w : w.en))
    .filter(w => urgentSet[w])).length;

  const videos = getVideos().slice().sort((a, b) => rel(b) - rel(a)).slice(0, 3);
  // 绘本：优先取所选视频的对应绘本，再按相关度补齐
  const books = [];
  videos.forEach(v => {
    const b = v.relatedBook ? getBook(v.relatedBook) : null;
    if (b && books.indexOf(b) < 0) books.push(b);
  });
  getBooks().slice().sort((a, b) => rel(b) - rel(a)).forEach(b => {
    if (books.length < 3 && books.indexOf(b) < 0) books.push(b);
  });

  const p = {
    date: today,
    createdAt: Date.now(),
    words: urgent.map(w => ({ en: w.en, zh: w.zh })),
    videos: videos.map(v => v.id),
    books: books.map(b => b.id),
    doneVideos: [],
    doneBooks: [],
    quizzed: false
  };
  db.set('review_plan', p);
  return p;
}

// 学完一条内容（视频看完 / 绘本读到最后一句）自动打勾
function markPlanContent(type, id) {
  const p = getReviewPlan();
  if (!p) return;
  const key = type === 'video' ? 'doneVideos' : 'doneBooks';
  if (p[key].indexOf(id) < 0) {
    p[key].push(id);
    db.set('review_plan', p);
  }
}

function markPlanQuizzed() {
  const p = getReviewPlan();
  if (p && !p.quizzed) {
    p.quizzed = true;
    db.set('review_plan', p);
  }
}

module.exports = {
  ROLE_NAMES,
  init,
  getUser, updateUser, getRole, roleName, setRoleDev,
  hasFullAccess, trialValid, canPlay, canDownload,
  requestDailyReminder,
  getVideos, getAudios, getBooks, getVideo, getAudio, getBook,
  addContent, removeContent,
  lookupWord,
  isFav, toggleFav, resolveFavs,
  addWordCard, removeWordCard, getWordCards,
  getReviewMap, enrollWords, dueWords, dueCount, gradeWord, reviewTotal,
  getLearnedWords, getTests, saveTestResult,
  CHECKIN_MILESTONES, getCheckin, dailyCheckIn, bonusValid,
  TIERS, tierOfLevel,
  getNotifications, addNotification, latestUnread, markNotificationsRead,
  isSubscribedUser, getNewRemind, setNewRemind, requestNewContentReminder,
  INVITE_CARD_DAYS, grantBonusDays, getInviteCode, bindInvite, inviteFriends,
  getVouchers, addVoucher, useVoucher, simulateFriendJoin, simulateFriendPay,
  getAlbums, getAlbum, createAlbum, updateAlbum, deleteAlbum,
  albumToggleItem, albumRemoveItem,
  getAnnouncements, addAnnouncement, deleteAnnouncement,
  latestUnreadAnnouncement, markAnnouncementRead,
  TC_SESSION_PRESETS, TC_DAILY_PRESETS, TC_REST_PRESETS, TC_BEDTIME_PRESETS,
  getTimeCtrl, setTimeCtrl, setForeground, usedToday, checkTimeCtrl,
  resetSession, resetUsageToday, makeVerifyQuestion, isChallengeGameMode,
  getReviewPlan, ensureReviewPlan, markPlanContent, markPlanQuizzed,
  getLevels, levelState, saveLevelResult,
  getProgress, setProgress, getResume,
  getUsers, setUserRole,
  REVIEW_STAGES
};
