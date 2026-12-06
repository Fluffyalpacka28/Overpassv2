// ---------- Screen layout editor: move and resize the HUD and the touch controls ----------
// Settings › Screen layout › "Move & resize". Every control gets a dashed frame: drag it where you want it, pinch (or use
// − / +, or the mouse wheel) to resize it. Positions are kept as a fraction of the screen, separately for landscape and
// portrait (so the Fold's two screens and turning the phone both keep sensible layouts). Applied with the CSS `translate`
// and `scale` properties, so the stylesheet's own placement and transforms are untouched underneath.

const KEY = 'overpass.uiLayout.v1';
// [id, selector, label, group] · group: hud (always) · car / foot (touch controls, phones and tablets only)
export const UI_ITEMS = [
  ['tl', '#hud .hud-tl', 'Race info', 'hud'],
  ['tc', '#hud .hud-tc', 'Radio · GPS', 'hud'],
  ['wpn', '#wpnHud', 'Weapon', 'hud'],
  ['times', '#hTimes', 'Lap times', 'hud'],
  ['phone', '#phoneBtn', 'Phone', 'hud'],
  ['menu', '#pauseBtn', 'Menu', 'hud'],
  ['mini', '#hud .hud-bl', 'Minimap', 'hud'],
  ['speedo', '#hud .hud-br', 'Speedo · bars', 'hud'],
  ['bridge', '#bridgeBtn', 'Bridge', 'hud'],
  ['steer', '#touch .tl', 'Steering', 'car'],
  ['tricks', '#touch .tup', 'Tricks', 'car'],
  ['carbtns', '#touch .tcol3', 'Car buttons', 'car'],
  ['brake', '#touch [data-k=brake]', 'Brake', 'car'],
  ['gas', '#touch [data-k=gas]', 'Gas', 'car'],
  ['fly', '#tFly', 'Nose up / down', 'car'],
  ['joy', '#fJoy', 'Joystick', 'foot'],
  ['fin', '#fIn', 'Get in', 'foot'],
  ['fhand', '#fHand', 'Hold hands', 'foot'],
  ['feat', '#fEat', 'Eat / drink', 'foot'],
  ['fbuy', '#fBuy', 'Buy', 'foot'],
  ['fjump', '#fJump', 'Jump', 'foot'],
  ['frun', '#fRun', 'Sprint', 'foot'],
  ['fatk', '#fAtk', 'Attack', 'foot'],
];

export class UiLayout {
  constructor({ toast, touch, onFoot } = {}) {
    this.toast = toast || (() => { }); this.touch = touch || (() => matchMedia('(pointer:coarse)').matches); this.onFoot = onFoot || (() => false);
    try { this.data = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { this.data = {}; }
    this.on = false; this.sel = null; this.ptrs = new Map(); this.drag = null;
    addEventListener('resize', () => { try { this.apply(); } catch { } });
    addEventListener('orientationchange', () => setTimeout(() => { try { this.apply(); } catch { } }, 300));
  }
  get orient() { return innerWidth >= innerHeight ? 'land' : 'port'; }
  get L() { return this.data[this.orient] || (this.data[this.orient] = {}); }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch { } }
  has(id) { return !!(this.data[this.orient] && this.data[this.orient][id]); }
  el(it) { return document.querySelector(it[1]); }
  // put every control where it was saved for this screen shape
  apply() {
    const W = innerWidth, H = innerHeight, L = this.data[this.orient] || {};
    for (const it of UI_ITEMS) {
      const e = this.el(it); if (!e) continue; const v = L[it[0]];
      if (v) {
        const t = `${Math.round(v[0] * W)}px ${Math.round(v[1] * H)}px`; if (e.style.translate !== t) e.style.translate = t;
        const s = v[2] && Math.abs(v[2] - 1) > 0.01 ? String(+v[2].toFixed(3)) : ''; if (e.style.scale !== s) e.style.scale = s;
        e.dataset.uxy = '1';
      } else if (e.dataset.uxy) { e.style.translate = ''; e.style.scale = ''; delete e.dataset.uxy; }
    }
  }
  resetAll() { delete this.data.land; delete this.data.port; this.save(); this.apply(); }
  count() { return Object.keys(this.data.land || {}).length + Object.keys(this.data.port || {}).length; }

  // ---------- the editor ----------
  edit(onDone) {
    if (this.on) return; this.on = true; this.onDone = onDone; this.sel = null;
    const B = document.body; B.classList.add('uiedit');
    this.group = this.touch() ? (this.onFoot() ? 'foot' : 'car') : 'hud'; this.setGroup(this.group);
    const o = document.createElement('div'); o.id = 'uiEdit'; o.className = 'ue';
    o.innerHTML = `<div class="ue-frames"></div><div class="ue-bar" role="toolbar" aria-label="Screen layout">
      <div class="ue-top"><b class="ue-sel">Drag a control to move it</b><small class="ue-or"></small></div>
      <div class="ue-row"><button data-ue="smaller" aria-label="Smaller">−</button><button data-ue="bigger" aria-label="Bigger">+</button><button data-ue="reset">Reset this</button>
      ${this.touch() ? `<span class="ue-seg"><button data-ue="car">🚗 Driving</button><button data-ue="foot">🚶 On foot</button></span>` : ''}
      <button data-ue="all">Reset all</button><button data-ue="done" class="ue-done">Done</button></div></div>`;
    document.body.appendChild(o); this.o = o; this.frames = o.querySelector('.ue-frames'); this.bar = o.querySelector('.ue-bar');
    o.querySelectorAll('[data-ue]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); this.cmd(b.dataset.ue, b); }));
    this.bar.addEventListener('pointerdown', e => e.stopPropagation());
    o.addEventListener('pointerdown', e => this.down(e)); o.addEventListener('pointermove', e => this.move(e));
    const up = e => this.up(e); o.addEventListener('pointerup', up); o.addEventListener('pointercancel', up);
    o.addEventListener('wheel', e => { e.preventDefault(); const it = this.sel || this.pick(e.clientX, e.clientY); if (it) { this.select(it); this.resize(e.deltaY < 0 ? 1.06 : 1 / 1.06); } }, { passive: false });
    this.key = e => { if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); this.done(); } };
    addEventListener('keydown', this.key, true);
    this.syncBar(); const loop = () => { if (!this.on) return; this.drawFrames(); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  }
  setGroup(g) {
    this.group = g; const B = document.body; B.classList.toggle('ue-car', g === 'car'); B.classList.toggle('ue-foot', g === 'foot');
    if (this.sel && this.sel[3] !== 'hud' && this.sel[3] !== g) this.sel = null;
    if (this.o) this.syncBar();
  }
  items() { // the controls being edited right now, that are actually on screen
    return UI_ITEMS.filter(it => it[3] === 'hud' || (this.touch() && it[3] === this.group)).map(it => [it, this.el(it)]).filter(([, e]) => {
      if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4;
    });
  }
  pick(x, y) {
    let best = null, ba = 1e9;
    for (const [it, e] of this.items()) { const r = e.getBoundingClientRect(); if (x >= r.left - 6 && x <= r.right + 6 && y >= r.top - 6 && y <= r.bottom + 6) { const a = r.width * r.height; if (a < ba) { ba = a; best = it; } } }
    return best;
  }
  select(it) { if (this.sel !== it) { this.sel = it; this.syncBar(); } }
  cur(it) { const v = this.L[it[0]]; if (v) return [v[0] * innerWidth, v[1] * innerHeight, v[2] || 1];
    const e = this.el(it), m = e && /^(-?[\d.]+)px(?: (-?[\d.]+)px)?/.exec(e.style.translate || ''); return [m ? +m[1] : 0, m ? +(m[2] || 0) : 0, 1]; }
  set(it, x, y, s) { this.L[it[0]] = [+(x / innerWidth).toFixed(4), +(y / innerHeight).toFixed(4), +(+s).toFixed(3)]; this.apply(); }
  down(e) {
    e.preventDefault(); try { this.o.setPointerCapture(e.pointerId); } catch { }
    this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.ptrs.size === 2 && this.sel) { // pinch: resize the selected control
      const [a, b] = [...this.ptrs.values()]; this.pinch = { d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, s0: this.cur(this.sel)[2] }; this.drag = null; return;
    }
    if (this.ptrs.size > 1) return;
    const it = this.pick(e.clientX, e.clientY); if (!it) { this.sel = null; this.bar.classList.toggle('low'); this.syncBar(); return; } // (a tap on empty space moves the toolbar out of the way)
    this.select(it); const e2 = this.el(it), r = e2.getBoundingClientRect(), [x, y, s] = this.cur(it);
    this.drag = { id: e.pointerId, it, x0: e.clientX, y0: e.clientY, tx: x, ty: y, s, r };
  }
  move(e) {
    if (!this.ptrs.has(e.pointerId)) return; this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.pinch && this.ptrs.size >= 2 && this.sel) { const [a, b] = [...this.ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y); const [x, y] = this.cur(this.sel); this.set(this.sel, x, y, Math.max(0.5, Math.min(2.2, this.pinch.s0 * d / this.pinch.d0))); this.syncBar(); return; }
    const D = this.drag; if (!D || D.id !== e.pointerId) return;
    let dx = e.clientX - D.x0, dy = e.clientY - D.y0; const r = D.r, W = innerWidth, H = innerHeight;
    // keep it on screen
    if (r.width < W) dx = Math.max(-r.left, Math.min(W - r.right, dx)); if (r.height < H) dy = Math.max(-r.top, Math.min(H - r.bottom, dy));
    this.set(D.it, D.tx + dx, D.ty + dy, D.s);
  }
  up(e) { this.ptrs.delete(e.pointerId); if (this.ptrs.size < 2) this.pinch = null; if (this.drag && this.drag.id === e.pointerId) { this.drag = null; this.save(); this.syncBar(); } if (!this.ptrs.size) this.save(); }
  resize(f) { const it = this.sel; if (!it) return; const [x, y, s] = this.cur(it); this.set(it, x, y, Math.max(0.5, Math.min(2.2, s * f))); this.save(); this.syncBar(); }
  cmd(c) {
    if (c === 'smaller') this.resize(1 / 1.1);
    else if (c === 'bigger') this.resize(1.1);
    else if (c === 'reset') { if (this.sel) { delete this.L[this.sel[0]]; this.save(); this.apply(); this.syncBar(); } }
    else if (c === 'all') {
      const b = this.o.querySelector('[data-ue=all]');
      if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Tap again'; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = 'Reset all'; } }, 2500); return; }
      delete b.dataset.sure; b.textContent = 'Reset all'; delete this.data[this.orient]; this.save(); this.apply(); this.sel = null; this.syncBar();
    }
    else if (c === 'car' || c === 'foot') this.setGroup(c);
    else if (c === 'done') this.done();
  }
  syncBar() {
    if (!this.o) return; const it = this.sel, s = it ? this.cur(it)[2] : 1;
    this.o.querySelector('.ue-sel').textContent = it ? `${it[2]} · ${Math.round(s * 100)}%` : (this.touch() ? 'Drag a control to move it · pinch to resize' : 'Drag a control to move it · scroll to resize');
    this.o.querySelector('.ue-or').textContent = this.orient === 'land' ? 'Landscape layout' : 'Portrait layout';
    for (const k of ['smaller', 'bigger', 'reset']) { const b = this.o.querySelector(`[data-ue=${k}]`); if (b) b.disabled = !it || (k === 'reset' && !this.L[it[0]]); }
    this.o.querySelectorAll('.ue-seg button').forEach(b => b.classList.toggle('on', b.dataset.ue === this.group));
  }
  drawFrames() {
    const list = this.items(), fr = this.frames; while (fr.children.length < list.length) { const d = document.createElement('div'); d.className = 'ue-f'; d.appendChild(document.createElement('span')); fr.appendChild(d); }
    [...fr.children].forEach((d, i) => {
      const x = list[i]; if (!x) { d.hidden = true; return; } d.hidden = false;
      const [it, e] = x, r = e.getBoundingClientRect();
      d.style.cssText = `left:${r.left - 3}px;top:${r.top - 3}px;width:${r.width + 6}px;height:${r.height + 6}px`;
      d.classList.toggle('sel', it === this.sel); d.classList.toggle('moved', !!this.L[it[0]]);
      if (d.firstChild.textContent !== it[2]) d.firstChild.textContent = it[2];
    });
    // keep the toolbar off the control being moved
    if (this.sel) { const e = this.el(this.sel); if (e) { const r = e.getBoundingClientRect(), b = this.bar.getBoundingClientRect(), low = this.bar.classList.contains('low');
      const hit = r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top, now = performance.now(); if (hit && now - (this.flipT || 0) > 700) { this.flipT = now; this.bar.classList.toggle('low', !low); } } }
  }
  done() {
    if (!this.on) return; this.on = false; this.save();
    removeEventListener('keydown', this.key, true); this.o.remove(); this.o = null; this.ptrs.clear(); this.drag = this.pinch = null;
    document.body.classList.remove('uiedit', 'ue-car', 'ue-foot');
    this.apply(); this.toast('📐 Layout saved', 1600);
    try { this.onDone && this.onDone(); } catch { }
  }
}
