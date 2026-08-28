const service = require('../../utils/service');
const util = require('../../utils/util');

// 全局单例：离开页面后继续播放（熏听核心体验）
const bgm = wx.getBackgroundAudioManager();
const SPEEDS = ['0.75x', '1.0x', '1.25x', '1.5x', '2.0x'];
const SPEED_VALUES = [0.75, 1.0, 1.25, 1.5, 2.0];
const TIMERS = ['不开启', '10 分钟', '20 分钟', '30 分钟'];
const MODE_TEXTS = { single: '单曲循环', loop: '顺序循环', random: '随机播放' };
const MODE_ORDER = ['loop', 'single', 'random'];

Page({
  data: {
    audio: null,
    locked: false,
    paywallShow: false,
    playing: false,
    cur: 0,
    duration: 0,
    curText: '00:00',
    durText: '00:00',
    fav: false,
    speedIndex: 1,
    speeds: SPEEDS,
    timerIndex: 0,
    timers: TIMERS,
    loop: false,
    modeText: '顺序播放',
    albumName: '',
    showPicker: false,
    pickerRows: [],
    nextTitle: ''
  },

  onLoad(options) {
    this._timerId = null;
    this.albumId = options.album || null;
    const audio = service.getAudio(options.id);
    if (!audio) {
      wx.showToast({ title: '音频不存在', icon: 'none' });
      return;
    }
    const locked = !service.canPlay(audio);
    let speedIndex = 1;
    if (this.albumId) {
      const alb = service.getAlbum(this.albumId);
      if (alb) {
        speedIndex = Math.max(0, SPEED_VALUES.indexOf(alb.speed));
        this.setData({ albumName: alb.name });
      }
    }
    this.setData({
      audio: audio,
      locked: locked,
      paywallShow: locked,
      fav: service.isFav('audio', audio.id),
      speedIndex: speedIndex
    });
    if (locked) return;

    this.bindEvents();
    this.refreshMode();
    this.loadAndPlay(audio, true);
  },

  onUnload() {
    // 熏听：离开页面不停止播放，仅解除本页监听
    this.unbindEvents();
    if (this._timerId) { clearTimeout(this._timerId); this._timerId = null; }
  },

  bindEvents() {
    if (this._bound) return;
    this._bound = true;
    this._onTime = (res) => {
      if (!this.data.audio || bgm.src !== this.data.audio.url) return;
      const cur = res.currentTime || 0;
      const dur = res.duration || 0;
      this.setData({
        cur: cur,
        duration: dur,
        curText: util.fmtTime(cur),
        durText: util.fmtTime(dur)
      });
      const now = Date.now();
      if (!this._lastSave || now - this._lastSave > 3000) {
        this._lastSave = now;
        service.setProgress('audio_last', { id: this.data.audio.id, pos: cur });
      }
    };
    this._onPlay = () => { if (this.matchSrc()) this.setData({ playing: true }); };
    this._onPause = () => { if (this.matchSrc()) this.setData({ playing: false }); };
    this._onStop = () => { if (this.matchSrc()) this.setData({ playing: false }); };
    this._onEnded = () => { if (this.matchSrc()) this.onNext(); };
    bgm.onTimeUpdate(this._onTime);
    bgm.onPlay(this._onPlay);
    bgm.onPause(this._onPause);
    bgm.onStop(this._onStop);
    bgm.onEnded(this._onEnded);
  },

  unbindEvents() {
    if (!this._bound) return;
    this._bound = false;
    // 低版本基础库可能无 off* 方法
    if (bgm.offTimeUpdate) bgm.offTimeUpdate(this._onTime);
    if (bgm.offPlay) bgm.offPlay(this._onPlay);
    if (bgm.offPause) bgm.offPause(this._onPause);
    if (bgm.offStop) bgm.offStop(this._onStop);
    if (bgm.offEnded) bgm.offEnded(this._onEnded);
  },

  matchSrc() {
    return this.data.audio && (bgm.src || '').indexOf(this.data.audio.url) === 0;
  },

  // 当前生效倍速：专辑内播放跟随专辑设置
  currentSpeed() {
    if (this.albumId) {
      const a = service.getAlbum(this.albumId);
      if (a) return a.speed;
    }
    return SPEED_VALUES[this.data.speedIndex];
  },

  refreshMode() {
    if (this.albumId) {
      const a = service.getAlbum(this.albumId);
      if (a) {
        this.setData({ modeText: MODE_TEXTS[a.mode] || '顺序循环' });
        return;
      }
    }
    this.setData({ modeText: this.data.loop ? '单曲循环' : '顺序播放' });
  },

  loadAndPlay(audio, resume) {
    const same = this.matchSrc();
    if (!same) {
      bgm.title = audio.title;
      bgm.epname = this.data.albumName || '乐鲸英语';
      bgm.singer = this.data.albumName ? '专辑 · ' + this.data.albumName : '熏听 · 磨耳朵';
      bgm.coverImgUrl = '';
      bgm.src = audio.url;
      if (resume) {
        const prog = service.getProgress()['audio_last'];
        if (prog && prog.id === audio.id && prog.pos > 5) {
          setTimeout(() => { try { bgm.seek(prog.pos); } catch (e) { /* 忽略 */ } }, 600);
        }
      }
    }
    try { bgm.playbackRate = this.currentSpeed(); } catch (e) { /* 部分端不支持 */ }
    this.setData({ playing: true });
    this.updateNextTitle();
  },

  updateNextTitle() {
    if (this.albumId) {
      const a = service.getAlbum(this.albumId);
      if (a) {
        if (a.mode === 'random') {
          this.setData({ nextTitle: '随机一首 🎲' });
          return;
        }
        const list = a.items.map(id => service.getAudio(id)).filter(x => x && service.canPlay(x));
        const idx = list.findIndex(x => x.id === this.data.audio.id);
        const next = list[(idx + 1) % list.length];
        this.setData({ nextTitle: next ? next.title : '' });
        return;
      }
    }
    const list = service.getAudios().filter(a => a.category === this.data.audio.category);
    const idx = list.findIndex(a => a.id === this.data.audio.id);
    const next = list[(idx + 1) % list.length];
    this.setData({ nextTitle: next ? next.title : '' });
  },

  onToggle() {
    if (this.data.playing) {
      bgm.pause();
      this.setData({ playing: false });
    } else {
      bgm.play();
      this.setData({ playing: true });
    }
  },

  onSeek(e) {
    const v = Number(e.detail.value);
    try { bgm.seek(v); } catch (err) { /* 忽略 */ }
  },

  onSpeed(e) {
    const idx = Number(e.detail.value);
    this.setData({ speedIndex: idx });
    // 专辑内播放：倍速修改回写到专辑设置
    if (this.albumId) service.updateAlbum(this.albumId, { speed: SPEED_VALUES[idx] });
    try { bgm.playbackRate = SPEED_VALUES[idx]; } catch (err) {
      wx.showToast({ title: '当前环境不支持倍速', icon: 'none' });
    }
  },

  onTimer(e) {
    const idx = Number(e.detail.value);
    this.setData({ timerIndex: idx });
    if (this._timerId) { clearTimeout(this._timerId); this._timerId = null; }
    if (idx > 0) {
      const ms = [0, 10, 20, 30][idx] * 60000;
      this._timerId = setTimeout(() => {
        bgm.pause();
        this.setData({ playing: false });
        wx.showToast({ title: '定时时间到，已暂停熏听 ⏰', icon: 'none' });
      }, ms);
      wx.showToast({ title: '将在 ' + TIMERS[idx] + '后自动暂停', icon: 'none' });
    }
  },

  // 播放模式：专辑内循环切换单曲/顺序/随机并回写专辑，散播保持原逻辑
  onLoop() {
    if (this.albumId) {
      const a = service.getAlbum(this.albumId);
      if (a) {
        const next = MODE_ORDER[(MODE_ORDER.indexOf(a.mode) + 1) % MODE_ORDER.length];
        service.updateAlbum(this.albumId, { mode: next });
        wx.showToast({ title: MODE_TEXTS[next], icon: 'none' });
        this.refreshMode();
        this.updateNextTitle();
        return;
      }
    }
    const loop = !this.data.loop;
    this.setData({ loop: loop });
    this.refreshMode();
    wx.showToast({ title: loop ? '已开启单曲循环' : '已切换顺序播放', icon: 'none' });
  },

  switchTo(next) {
    this.setData({
      audio: next,
      cur: 0,
      duration: 0,
      curText: '00:00',
      durText: '00:00',
      fav: service.isFav('audio', next.id)
    });
    this.loadAndPlay(next, false);
  },

  onNext() {
    const alb = this.albumId ? service.getAlbum(this.albumId) : null;
    if (alb) {
      if (alb.mode === 'single') {
        try { bgm.seek(0); } catch (e) { /* 忽略 */ }
        bgm.play();
        return;
      }
      const list = alb.items.map(id => service.getAudio(id)).filter(x => x && service.canPlay(x));
      if (!list.length) return;
      let next;
      if (alb.mode === 'random') {
        const others = list.filter(x => x.id !== this.data.audio.id);
        next = others.length ? others[Math.floor(Math.random() * others.length)] : list[0];
      } else {
        const idx = list.findIndex(x => x.id === this.data.audio.id);
        next = list[(idx + 1) % list.length];
      }
      if (next) this.switchTo(next);
      return;
    }
    // 非专辑：同分类连播
    if (this.data.loop) {
      try { bgm.seek(0); } catch (e) { /* 忽略 */ }
      bgm.play();
      return;
    }
    const list = service.getAudios().filter(a => service.canPlay(a) && a.category === this.data.audio.category);
    const idx = list.findIndex(a => a.id === this.data.audio.id);
    const next = list[(idx + 1) % list.length];
    if (next) this.switchTo(next);
  },

  // ---------- 收藏 → 选择专辑 ----------
  openPicker() {
    if (!this.data.audio) return;
    const cur = this.data.audio.id;
    const rows = [{ id: '__fav__', name: '默认收藏（收藏页可见）', count: -1, in: service.isFav('audio', cur) }];
    service.getAlbums().forEach(a => {
      rows.push({ id: a.id, name: a.name, count: a.items.length, in: a.items.indexOf(cur) >= 0 });
    });
    this.setData({ showPicker: true, pickerRows: rows });
  },

  onPickerToggle(e) {
    const id = e.currentTarget.dataset.id;
    const cur = this.data.audio.id;
    if (id === '__fav__') {
      const on = service.toggleFav('audio', cur, null);
      this.setData({
        fav: on,
        pickerRows: this.data.pickerRows.map(r => r.id === id ? Object.assign({}, r, { in: on }) : r)
      });
      return;
    }
    const added = service.albumToggleItem(id, cur);
    this.setData({
      pickerRows: this.data.pickerRows.map(r => r.id === id
        ? Object.assign({}, r, { in: added, count: r.count + (added ? 1 : -1) })
        : r)
    });
  },

  onPickerCreate() {
    wx.showModal({
      title: '新建专辑',
      editable: true,
      placeholderText: '给专辑起个名字',
      success: (r) => {
        if (r.confirm && r.content && r.content.trim()) {
          const a = service.createAlbum(r.content.trim());
          service.albumToggleItem(a.id, this.data.audio.id);
          wx.showToast({ title: '已创建并加入', icon: 'none' });
          this.openPicker();
        }
      }
    });
  },

  onPickerClose() {
    this.setData({ showPicker: false });
  },

  noop() { /* 阻止冒泡 */ },

  onClosePaywall() {
    this.setData({ paywallShow: false });
    if (this.data.locked) wx.navigateBack();
  }
});
