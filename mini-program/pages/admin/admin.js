const service = require('../../utils/service');
const mock = require('../../utils/mock-data');

const TYPE_LABELS = { video: '视频', audio: '熏听' };
const ROLE_KEYS = ['trial', 'monthly', 'lifetime', 'admin'];
const ROLE_LABELS = ['试用用户', '月订阅', '永久订阅', '管理员'];

Page({
  data: {
    allowed: false,
    tab: 'content',
    ctype: 'video',
    typeLabels: TYPE_LABELS,
    contents: [],
    users: [],
    roleKeys: ROLE_KEYS,
    roleLabels: ROLE_LABELS,
    categories: mock.VIDEO_CATEGORIES,
    catIndex: 0,
    form: { title: '', url: '', emoji: '🎬', free: false, notify: true }
  },

  onShow() {
    const allowed = service.getRole() === 'admin';
    this.setData({ allowed: allowed });
    if (!allowed) return;
    this.loadContents();
    this.loadUsers();
    this.loadNotices();
  },

  onTab(e) {
    this.setData({ tab: e.currentTarget.dataset.tab });
  },

  // ---------- 内容管理 ----------
  onCtype(e) {
    this.setData({ ctype: e.currentTarget.dataset.t });
    this.loadContents();
  },

  loadContents() {
    const t = this.data.ctype;
    const list = (t === 'video' ? service.getVideos() : service.getAudios())
      .map(x => Object.assign({}, x, { isCustom: x.id.indexOf('_c') > 0 }));
    this.setData({ contents: list });
  },

  onFormInput(e) {
    const field = e.currentTarget.dataset.field;
    const form = this.data.form;
    form[field] = e.detail.value;
    this.setData({ form: form });
  },

  onFormFree(e) {
    const form = this.data.form;
    form.free = e.detail.value;
    this.setData({ form: form });
  },

  onFormNotify(e) {
    const form = this.data.form;
    form.notify = e.detail.value;
    this.setData({ form: form });
  },

  onFormCat(e) {
    this.setData({ catIndex: Number(e.detail.value) });
  },

  onAddContent() {
    const f = this.data.form;
    if (!f.title || !f.url) {
      wx.showToast({ title: '请填写标题和地址', icon: 'none' });
      return;
    }
    if (!/^https?:\/\//.test(f.url)) {
      wx.showToast({ title: '地址需以 http(s):// 开头', icon: 'none' });
      return;
    }
    const item = service.addContent(this.data.ctype, {
      title: f.title,
      titleZh: f.title,
      emoji: f.emoji || '🎬',
      color: '#B0BEC5',
      category: this.data.categories[this.data.catIndex],
      duration: '--:--',
      url: f.url,
      free: f.free
    });
    // 发布并通知：订阅用户首页会收到「新内容上线」提醒
    if (f.notify) {
      service.addNotification('🎉 新内容上线', '《' + f.title + '》已上架，快来学习吧！', item.id);
    }
    this.setData({ form: { title: '', url: '', emoji: '🎬', free: false, notify: true } });
    this.loadContents();
    wx.showToast({ title: '已上架', icon: 'success' });
  },

  onDelContent(e) {
    const id = e.currentTarget.dataset.id;
    service.removeContent(this.data.ctype, id);
    this.loadContents();
    wx.showToast({ title: '已下架', icon: 'none' });
  },

  // ---------- 用户管理 ----------
  loadUsers() {
    const me = service.getUser();
    const users = service.getUsers().map(u => Object.assign({}, u, { isMe: u.id === me.id, roleLabel: service.roleName(u.role) }));
    this.setData({ users: users });
  },

  onUserRole(e) {
    const idx = Number(e.currentTarget.dataset.idx);
    const ri = Number(e.detail.value);
    service.setUserRole(this.data.users[idx].id, ROLE_KEYS[ri]);
    this.loadUsers();
    wx.showToast({ title: '已设为' + ROLE_LABELS[ri], icon: 'none' });
  },

  // ---------- 更新公告 ----------
  loadNotices() {
    this.setData({ notices: service.getAnnouncements() });
  },

  onNoticeInput(e) {
    const p = {};
    p[e.currentTarget.dataset.field] = e.detail.value;
    this.setData(p);
  },

  onPublishNotice() {
    const t = (this.data.nTitle || '').trim();
    const c = (this.data.nContent || '').trim();
    if (!t || !c) {
      wx.showToast({ title: '标题和内容都要填哦', icon: 'none' });
      return;
    }
    service.addAnnouncement(t, c);
    this.setData({ nTitle: '', nContent: '' });
    this.loadNotices();
    wx.showToast({ title: '已发布，用户首页可见', icon: 'none' });
  },

  onDelNotice(e) {
    wx.showModal({
      title: '删除公告',
      content: '删除后用户首页不再提示，确定？',
      confirmColor: '#FF7043',
      success: (res) => {
        if (res.confirm) {
          service.deleteAnnouncement(e.currentTarget.dataset.id);
          this.loadNotices();
        }
      }
    });
  },

  goBack() { wx.navigateBack(); }
});
