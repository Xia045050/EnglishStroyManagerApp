const service = require('../../utils/service');
const util = require('../../utils/util');

const PLANS = [
  { id: 'monthly', name: '月度订阅', price: '¥18', unit: '/月', desc: '按月订阅 · 随时取消', badge: '' },
  { id: 'quarter', name: '季度订阅', price: '¥45', unit: '/季', desc: '约合 ¥15/月', badge: '省 17%' },
  { id: 'lifetime', name: '永久会员', price: '¥198', unit: '', desc: '一次购买 · 永久畅享', badge: '超值' }
];

// 权益对比表
const MATRIX = [
  { label: '免费内容（试看）', trial: '✓', monthly: '✓', lifetime: '✓' },
  { label: '全部视频 / 熏听 / 绘本', trial: '✗', monthly: '✓', lifetime: '✓' },
  { label: 'PDF 绘本 / 音频下载', trial: '✗', monthly: '✓', lifetime: '✓' },
  { label: '闯关三档等级自由选择', trial: '✓', monthly: '✓', lifetime: '✓' },
  { label: '新内容抢先看', trial: '✗', monthly: '✓', lifetime: '✓' }
];

Page({
  data: {
    plans: PLANS,
    matrix: MATRIX,
    selected: 'monthly',
    role: '',
    roleText: '',
    validText: '',
    vouchers: [],
    selectedVoucherId: ''
  },

  onShow() {
    const user = service.getUser();
    const role = user.role;
    let validText = '';
    if (role === 'trial') validText = '试用期至 ' + (user.trialEnd || '—');
    else if (role === 'monthly') validText = user.subscribeEnd && user.subscribeEnd >= util.todayStr() ? '有效期至 ' + user.subscribeEnd : '已过期';
    else if (role === 'lifetime') validText = '永久有效';
    else validText = '管理员账号';
    if (service.bonusValid() && role !== 'lifetime' && role !== 'admin') {
      validText += ' · 🎁 体验加成至 ' + user.bonusUntil;
    }
    this.setData({
      role: role,
      roleText: service.roleName(role),
      validText: validText,
      vouchers: service.getVouchers().filter(v => v.status === 'available')
    });
  },

  onSelect(e) {
    this.setData({ selected: e.currentTarget.dataset.id });
  },

  // 选择抵用券（正式版在支付下单时传给后端核销）
  onPickVoucher() {
    const vs = this.data.vouchers;
    if (!vs.length) {
      wx.navigateTo({ url: '/pages/invite/invite' });
      return;
    }
    const names = vs.slice(0, 6).map(v => '¥' + v.amount + ' 抵用券 · 好友「' + v.from + '」充值获得');
    wx.showActionSheet({
      itemList: names,
      success: (res) => {
        this.setData({ selectedVoucherId: vs[res.tapIndex].id });
      }
    });
  },

  // 支付留桩：正式版在此调用 wx.requestVirtualPayment / 微信支付下单
  // 支付成功回调中：为被邀请关系发放抵用券（service.addVoucher）并核销所选券（service.useVoucher）
  onPay() {
    const plan = PLANS.find(p => p.id === this.data.selected);
    const voucher = this.data.vouchers.find(v => v.id === this.data.selectedVoucherId);
    wx.showModal({
      title: '支付通道筹备中',
      content: '「' + plan.name + ' ' + plan.price + plan.unit + '」的微信支付将在正式版开放' +
        (voucher ? '，已选好友抵用券将在支付时自动抵扣。' : '。') +
        '当前可在「我的 → 演示工具」中切换角色体验全部功能。',
      showCancel: false,
      confirmText: '知道了',
      confirmColor: '#FF7043'
    });
  },

  goInvite() { wx.navigateTo({ url: '/pages/invite/invite' }); },

  onShareAppMessage() {
    return {
      title: '🐳 乐鲸英语 · 带娃快乐学英语，来领 3 天体验卡！',
      path: '/pages/invite-landing/invite-landing?code=' + service.getInviteCode() +
        '&nick=' + encodeURIComponent(service.getUser().nickname)
    };
  }
});
