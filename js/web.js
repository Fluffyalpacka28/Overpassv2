// The phone's web browser: a home page of site thumbnails and a handful of made-up websites you can tap into and scroll.
// Everything is drawn on the phone's canvas (540 × 1046), so it works the same on screens and on the VR phone.
const IMG = id => new URL(`../icons/web/${id}.jpg`, import.meta.url).href;
const SW = 540, SH = 1046, TOP = 148, BOT = SH - 72, VIEW = BOT - TOP;
const FONT = "Inter, 'Segoe UI', system-ui, sans-serif";

// ---- the sites ----
export const SITES = [
  { id: 'biny', name: 'Biny', url: 'biny.help', bg: '#f3f5f9', ink: '#141a3a', sub: '#4a5270', acc: '#3a3fbf', card: '#ffffff' },
  { id: 'miarrhea', name: 'miarrhea', url: 'miarrhea.com', bg: '#f5f8fd', ink: '#0d2b5e', sub: '#3e4c66', acc: '#e7b434', card: '#ffffff' },
  { id: 'bungle', name: 'Bungle', url: 'bungle.shop', bg: '#fbf2e8', ink: '#0e1f4d', sub: '#55524c', acc: '#f25c45', card: '#ffffff' },
  { id: 'carvapes', name: 'Car Vapes', url: 'carvapes.gg', bg: '#e6effb', ink: '#0c2c5c', sub: '#3d5679', acc: '#1565d8', card: '#ffffff' },
  { id: 'bbb', name: 'BBB Auto Insurance', url: 'bbb-auto.ins', bg: '#eef3fa', ink: '#0c2557', sub: '#45526b', acc: '#1a5fc0', card: '#ffffff' },
  { id: 'music', name: 'Music Streamed', url: 'musicstreamed.fm', bg: '#f7f9fc', ink: '#111827', sub: '#4b5563', acc: '#1e8fd8', card: '#ffffff' },
  { id: 'blicks', name: "Blick's Shooting Goods", url: 'blicks.shop', bg: '#141416', ink: '#f4f4f5', sub: '#b4b4bb', acc: '#d4282d', card: '#1f1f23' },
  { id: 'carcohol', name: 'Carcohol', url: 'carcohol.bar', bg: '#141a26', ink: '#f6f1ea', sub: '#c8b8a2', acc: '#f39a2b', card: '#1f2738' },
  { id: 'carsino', name: 'Carsino', url: 'carsino.bet', bg: '#120a24', ink: '#fbf3ff', sub: '#c7a9ec', acc: '#ffcf3a', card: '#231343' },
  { id: 'bespoke', name: 'Bespoke Watches', url: 'bespoke.watch', bg: '#0e1424', ink: '#f4ead6', sub: '#b9b2a2', acc: '#d9b77a', card: '#18203a' },
  { id: 'tvmobile', name: 'TV Mobile', url: 'tvmobile.tv', bg: '#0b1d3a', ink: '#f2f8ff', sub: '#9ec9e6', acc: '#22d3d8', card: '#13294d' },
];
const site = id => SITES.find(s => s.id === id);
const pick = (arr, n, not = []) => { const a = arr.filter(x => !not.includes(x)); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n); };

const TRACKS = [
  ['Highway Hum', 'The Overpasses', 214], ['Pothole Blues', 'Lil Suspension', 187], ['Merge Left', 'DJ Blinker', 201],
  ['Cruise Control (Slowed)', 'Auto Pilot', 263], ['Red Light Romance', 'The Brake Lights', 176], ['Ten Over', 'Speed Trap', 158],
];
// Carsino's reels: [symbol, weight, pays for three, colour]. Two cherries pays 2×. Mostly you lose (about 2/3 back on average).
const REEL = [['🍒', 30, 3, '#e8384f'], ['🎲', 25, 5, '#ffffff'], ['🏁', 20, 8, '#ffffff'], ['🪙', 14, 15, '#ffcf3a'], ['🚗', 8, 40, '#ff4d4d'], ['7', 3, 100, '#ff2d55']];
const REEL_W = REEL.reduce((a, r) => a + r[1], 0);
const spinSym = () => { let x = Math.random() * REEL_W; for (let i = 0; i < REEL.length; i++) { x -= REEL[i][1]; if (x < 0) return i; } return 0; };
const VIDEO_TITLES = ['Blob Feelings', 'Square Has A Day', 'Circles, Probably', 'The Wiggle', 'Shapes At Night', 'Dots Doing Dots', 'Very Important Lines', 'Mostly Purple', 'Bounce (Extended Cut)', 'A Triangle Remembers'];

export class PhoneWeb {
  constructor(os) {
    this.os = os; this.page = null; this.scroll = 0; this.vel = 0; this.hist = []; this.imgs = {};
    this.home4 = pick(SITES.map(s => s.id), 4); this.recos = [];
    this.cart = 0; this.breathe = true; this.track = 0; this.playing = false; this.trackT = 0;
    this.vid = { seed: Math.random() * 1e4, t: 0, play: true, n: (Math.random() * 9000 + 1000) | 0, title: VIDEO_TITLES[0] };
    this.slot = { bet: 10, reels: [4, 3, 2], spin: 0, stopAt: [0, 0, 0], target: [4, 3, 2], msg: 'Pull the lever or tap SPIN', win: 0, flash: 0, roll: [0, 0, 0] };
    this.quote = null; this.toastT = 0; this.toastMsg = ''; this.lastT = 0; this.hits = [];
  }
  img(id) { if (this.imgs[id]) return this.imgs[id]; const im = new Image(); im.siteId = id; im.onload = () => { this.os.dirty = true; }; im.onerror = () => { im.failed = true; this.os.dirty = true; }; im.src = IMG(id); return this.imgs[id] = im; }
  // should the phone redraw every frame (animations, a scroll still gliding, a toast fading)?
  live() { return (this.page === 'carsino' && (this.slot.spin > 0 || this.slot.flash > 0)) || (this.page === 'tvmobile' && this.vid.play) || (this.page === 'carcohol' && this.os.api.soberIn && this.os.api.soberIn() > 0) || Math.abs(this.vel) > 2 || this.toastT > 0 || (this.wConfirm && this.os.t < this.wConfirm.until + 0.2) || (this.page === 'biny' && this.breathe) || (this.page === 'music' && this.os.api.songs && this.os.api.songs.playing) || (this.page === 'tvmobile' && this.vid.play); }
  toast(m) { this.toastMsg = m; this.toastT = 2.2; this.os.dirty = true; }
  open(id, push = true) {
    if (push && this.page !== id) this.hist.push(this.page);
    this.page = id; this.scroll = 0; this.vel = 0;
    if (id) this.recos = pick(SITES.map(s => s.id), 2, [id]);
    if (id === 'tvmobile') this.newVideo();
    this.os.dirty = true;
  }
  back() { if (this.hist.length) this.open(this.hist.pop(), false); else if (this.page) this.open(null, false); else this.os.home(); }
  // Carsino: take the bet, pick the result now, let the reels stop one by one, then pay out
  spin() {
    const T = this.slot, A = this.os.api, sc = A.score ? A.score() : 0; if (T.spin) return;
    if (sc < T.bet) { T.msg = `Not enough points for a ${T.bet} bet`; T.win = 0; this.os.dirty = true; return; }
    A.addPoints(-T.bet); T.target = [spinSym(), spinSym(), spinSym()]; T.spin = 1; T.win = 0; T.msg = 'Good luck…'; T.spinAt = this.os.t;
    T.stopAt = [this.os.t + 0.9, this.os.t + 1.4, this.os.t + 1.9]; T.stopped = 0; try { A.sound && A.sound('click'); } catch { }
  }
  slotStep() {
    const T = this.slot, A = this.os.api; if (!T.spin) { if (T.flash > 0) T.flash -= 1 / 60; return; }
    for (let r = T.stopped; r < 3; r++) if (this.os.t >= T.stopAt[r]) { T.reels[r] = T.target[r]; T.stopped = r + 1; try { A.sound && A.sound('click'); } catch { } }
    if (T.stopped >= 3) {
      T.spin = 0; const [a, b, c] = T.reels; let mult = 0;
      if (a === b && b === c) mult = REEL[a][2]; else if ([a, b, c].filter(x => x === 0).length === 2) mult = 2;
      if (mult) { const won = T.bet * mult; A.addPoints(won); T.win = won; T.flash = mult >= 15 ? 4 : 2; T.msg = mult >= 40 ? `JACKPOT! +${won.toLocaleString()}` : `You win ${won.toLocaleString()}!`; try { A.sound && A.sound('win'); } catch { } }
      else { T.msg = ['Nope.', 'So close. Not really.', 'The house thanks you.', 'Mostly lose, remember?', 'Try again?'][(Math.random() * 5) | 0]; }
    }
  }
  newVideo() { const v = this.vid; v.seed = Math.random() * 1e4; v.t = 0; v.n = (Math.random() * 9000 + 1000) | 0; v.title = VIDEO_TITLES[(Math.random() * VIDEO_TITLES.length) | 0]; }

  // ---- text helpers (measure-then-draw so the page can lay itself out) ----
  lines(s, maxW, size, weight = 500) {
    const g = this.os.g; g.font = `${weight} ${size}px ${FONT}`; const out = []; let line = '';
    for (const w of String(s).split(/\s+/)) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }
    if (line) out.push(line); return out;
  }
  para(s, x, y, maxW, size, col, weight = 500, lh = 1.3, align = 'left') {
    const g = this.os.g, L = this.lines(s, maxW, size, weight); g.font = `${weight} ${size}px ${FONT}`; g.fillStyle = col; g.textAlign = align; g.textBaseline = 'alphabetic';
    L.forEach((l, i) => g.fillText(l, x, y + size + i * size * lh)); return L.length * size * lh + size * 0.3;
  }
  paraH(s, maxW, size, weight = 500, lh = 1.3) { return this.lines(s, maxW, size, weight).length * size * lh + size * 0.3; }
  rr(x, y, w, h, r, fill) { const g = this.os.g; this.os.rr(x, y, w, h, r); g.fillStyle = fill; g.fill(); }
  t(s, x, y, size, col, w = 500, align = 'left', weight = 600) { this.os.txt(s, x, y, size, col, w, align, weight); }
  cover(im, x, y, w, h, r = 18) {
    const g = this.os.g; g.save(); this.os.rr(x, y, w, h, r); g.clip();
    if (im.complete && im.naturalWidth) { const s = Math.max(w / im.naturalWidth, h / im.naturalHeight), iw = im.naturalWidth * s, ih = im.naturalHeight * s; g.drawImage(im, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih); }
    else if (im.failed && im.siteId) { // the picture file is missing (not uploaded?): draw the site's own banner instead of a grey box
      const S = site(im.siteId), gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, S.card || S.bg); gr.addColorStop(1, S.bg); g.fillStyle = gr; g.fillRect(x, y, w, h);
      g.fillStyle = S.acc; g.globalAlpha = 0.25; g.beginPath(); g.arc(x + w * 0.82, y + h * 0.3, h * 0.55, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
      const fs = Math.max(16, Math.min(64, w / 7)); this.t(S.name, x + w / 2, y + h / 2 + fs * 0.3, fs, S.ink, w - 24, 'center', 900);
      if (h > 120) this.t(S.url, x + w / 2, y + h / 2 + fs * 1.3, Math.max(12, fs * 0.42), S.sub, w - 24, 'center', 600);
    }
    else { g.fillStyle = '#d5dbe6'; g.fillRect(x, y, w, h); }
    g.restore();
  }

  // ---- page building blocks: each is { h, draw(y), hits: [[x, y, w, h, fn]] } with y relative to the block ----
  bHero(id) { const im = this.img(id), a = im.naturalWidth ? im.naturalHeight / im.naturalWidth : 0.667, h = Math.round(SW * a); return { h, draw: y => this.cover(im, 0, y, SW, h, 0) }; }
  bH(s, S, size = 40) { const h = this.paraH(s, 480, size, 800, 1.12) + 6; return { h, draw: y => this.para(s, 30, y + 2, 480, size, S.ink, 800, 1.12) }; }
  bP(s, S, size = 24, col) { const h = this.paraH(s, 480, size) + 6; return { h, draw: y => this.para(s, 30, y, 480, size, col || S.sub, 500) }; }
  bGap(h) { return { h, draw: () => { } }; }
  // a case outline for the frames list
  framePic(cx, cy, id, col) {
    const g = this.os.g, r = 44; g.beginPath();
    if (id === 'round') g.arc(cx, cy, r, 0, Math.PI * 2);
    else if (id === 'octagon' || id === 'hexagon') { const n = id === 'octagon' ? 8 : 6; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2 + Math.PI / n; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } }
    else if (id === 'square') g.rect(cx - r * 0.9, cy - r * 0.9, r * 1.8, r * 1.8);
    else if (id === 'cushion') { const a = r * 0.92, q = r * 0.42; g.moveTo(cx - a + q, cy - a); g.lineTo(cx + a - q, cy - a); g.quadraticCurveTo(cx + a, cy - a, cx + a, cy - a + q); g.lineTo(cx + a, cy + a - q); g.quadraticCurveTo(cx + a, cy + a, cx + a - q, cy + a); g.lineTo(cx - a + q, cy + a); g.quadraticCurveTo(cx - a, cy + a, cx - a, cy + a - q); g.lineTo(cx - a, cy - a + q); g.quadraticCurveTo(cx - a, cy - a, cx - a + q, cy - a); }
    else { const a = r * 0.75, b = r * 1.05; g.moveTo(cx - a * 0.8, cy - b); g.quadraticCurveTo(cx, cy - b * 1.12, cx + a * 0.8, cy - b); g.quadraticCurveTo(cx + a * 1.3, cy, cx + a * 0.8, cy + b); g.quadraticCurveTo(cx, cy + b * 1.12, cx - a * 0.8, cy + b); g.quadraticCurveTo(cx - a * 1.3, cy, cx - a * 0.8, cy - b); }
    g.closePath(); const gr = g.createLinearGradient(cx - r, cy - r, cx + r, cy + r); gr.addColorStop(0, '#d8dbe0'); gr.addColorStop(1, '#6b7078'); g.fillStyle = gr; g.fill(); g.lineWidth = 3; g.strokeStyle = col; g.stroke();
    g.fillStyle = '#10141f'; g.beginPath(); if (id === 'square' || id === 'cushion') g.rect(cx - r * 0.66, cy - r * 0.66, r * 1.32, r * 1.32); else if (id === 'tonneau') g.ellipse(cx, cy, r * 0.5, r * 0.78, 0, 0, Math.PI * 2); else g.arc(cx, cy, r * 0.72, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#e8f0f0'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx - 14, cy - 10); g.moveTo(cx, cy); g.lineTo(cx + 18, cy - 14); g.stroke(); g.lineCap = 'butt';
  }
  // a little drawing of a watch for the shop: strap, case and a dial showing 10:08
  watchPic(cx, cy, w) {
    const g = this.os.g, [cs, st, dl, ac] = w.c, r = w.style === 'rugged' ? 46 : w.style === 'dress' ? 36 : 40;
    g.fillStyle = st; g.beginPath(); g.roundRect ? g.roundRect(cx - 24, cy - 84, 48, 168, 14) : g.rect(cx - 24, cy - 84, 48, 168); g.fill();
    g.fillStyle = 'rgba(0,0,0,.18)'; for (let i = -70; i < 84; i += 18) g.fillRect(cx - 24, cy + i, 48, 4);
    g.fillStyle = cs; g.beginPath();
    const fr = w.fr || 'round';
    if (fr === 'octagon' || fr === 'hexagon') { const n = fr === 'octagon' ? 8 : 6; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + Math.PI / n; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } }
    else if (fr === 'square') g.rect(cx - r * 0.9, cy - r * 0.9, r * 1.8, r * 1.8);
    else if (fr === 'cushion') { g.roundRect ? g.roundRect(cx - r * 0.92, cy - r * 0.92, r * 1.84, r * 1.84, r * 0.4) : g.rect(cx - r * 0.9, cy - r * 0.9, r * 1.8, r * 1.8); }
    else if (fr === 'tonneau') g.ellipse(cx, cy, r * 0.82, r * 1.08, 0, 0, Math.PI * 2);
    else g.arc(cx, cy, r, 0, Math.PI * 2);
    g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.25)'; g.stroke();
    if (w.style === 'smart') { g.fillStyle = '#000'; g.fillRect(cx - r * 0.62, cy - r * 0.62, r * 1.24, r * 1.24); g.fillStyle = ac; g.font = '800 20px system-ui, Arial'; g.textAlign = 'center'; g.fillText('10:08', cx, cy + 7); return; }
    const dr = r * (w.style === 'rugged' ? 0.7 : 0.82); g.fillStyle = dl; g.beginPath(); g.arc(cx, cy, dr, 0, Math.PI * 2); g.fill();
    if (w.style === 'diver') { g.strokeStyle = ac; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, r * 0.9, 0, Math.PI * 2); g.stroke(); }
    g.strokeStyle = w.style === 'dress' ? '#333' : '#e8f0f0'; g.lineCap = 'round';
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.lineWidth = i % 3 ? 2 : 4; g.beginPath(); g.moveTo(cx + Math.sin(a) * dr * 0.78, cy - Math.cos(a) * dr * 0.78); g.lineTo(cx + Math.sin(a) * dr * 0.94, cy - Math.cos(a) * dr * 0.94); g.stroke(); }
    const hd = (a, l, wd, c) => { g.strokeStyle = c; g.lineWidth = wd; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(a) * l, cy - Math.cos(a) * l); g.stroke(); };
    hd((10 + 8 / 60) / 12 * Math.PI * 2, dr * 0.5, 5, w.style === 'dress' ? '#222' : '#eaffea'); hd(8 / 60 * Math.PI * 2, dr * 0.75, 4, w.style === 'dress' ? '#222' : '#eaffea'); hd(0.6 * Math.PI * 2, dr * 0.8, 2, ac);
    g.lineCap = 'butt';
  }
  bBtn(label, col, fn, ink = '#fff') { return { h: 100, draw: y => { this.rr(30, y + 12, 480, 76, 20, col); this.t(label, SW / 2, y + 61, 28, ink, 440, 'center', 800); }, hits: [[30, 12, 480, 76, fn]] }; }
  // a grid of tiles: items { icon, name, sub, fn, col }
  bTiles(items, S, cols = 2, th = 150) {
    const gap = 16, w = (480 - gap * (cols - 1)) / cols, rows = Math.ceil(items.length / cols), h = rows * (th + gap);
    const hits = items.map((it, i) => [30 + (i % cols) * (w + gap), ((i / cols) | 0) * (th + gap), w, th, it.fn]);
    return { h, hits, draw: y => items.forEach((it, i) => {
      const x = 30 + (i % cols) * (w + gap), yy = y + ((i / cols) | 0) * (th + gap);
      this.rr(x, yy, w, th, 18, it.bg || S.card); if (it.col) this.rr(x + 14, yy + 14, 64, 64, 16, it.col);
      this.t(it.icon || '', it.col ? x + 46 : x + 18, yy + 64, 38, '#fff', 60, it.col ? 'center' : 'left', 400);
      this.t(it.name, x + 18, yy + th - (it.sub ? 46 : 22), cols > 2 ? 20 : 23, it.ink || S.ink, w - 30, 'left', 800);
      if (it.sub) this.t(it.sub, x + 18, yy + th - 18, cols > 2 ? 17 : 20, it.subCol || S.sub, w - 30, 'left', 600);
    }) };
  }
  // "Recommended for you": two other sites at the bottom of every page
  bRecos(S) {
    const w = 232, th = 150, ids = this.recos;
    return { h: 300, hits: ids.map((id, i) => [30 + i * (w + 16), 60, w, th + 70, () => this.open(id)]), draw: y => {
      this.rr(0, y, SW, 300, 0, 'rgba(0,0,0,.06)');
      this.t('Recommended for you', 30, y + 44, 26, S.ink, 480, 'left', 800);
      ids.forEach((id, i) => { const s = site(id), x = 30 + i * (w + 16); this.rr(x, y + 60, w, th + 70, 18, S.card); this.cover(this.img(id), x, y + 60, w, th, 18);
        this.t(s.name, x + 14, y + 60 + th + 32, 22, S.ink, w - 24, 'left', 800); this.t(s.url, x + 14, y + 60 + th + 58, 18, S.sub, w - 24, 'left', 500); });
    } };
  }

  // ---- the pages ----
  blocks(id) {
    const S = site(id), A = this.os.api, B = [this.bHero(id), this.bGap(24)];
    const tip = m => () => this.toast(m);
    if (id === 'biny') {
      B.push(this.bH("Feeling small today? You're not alone.", S), this.bP('Tiny moments, big support. Here are a few little things that can help right now.', S), this.bGap(10));
      B.push({ h: 330, hits: [[30, 0, 480, 310, () => { this.breathe = !this.breathe; }]], draw: y => { // breathing buddy: 4 s in, 4 s out
        this.rr(30, y, 480, 310, 24, S.card); const ph = (this.os.t % 8) / 8, k = this.breathe ? (ph < 0.5 ? ph * 2 : 2 - ph * 2) : 0.5, e = 0.5 - Math.cos(k * Math.PI) / 2;
        const g = this.os.g, r = 52 + e * 70; g.beginPath(); g.arc(SW / 2, y + 140, r + 18, 0, Math.PI * 2); g.fillStyle = 'rgba(90,140,255,.15)'; g.fill();
        g.beginPath(); g.arc(SW / 2, y + 140, r, 0, Math.PI * 2); g.fillStyle = '#7ea6ff'; g.fill();
        this.t(this.breathe ? (ph < 0.5 ? 'Breathe in…' : 'Breathe out…') : 'Tap to breathe along', SW / 2, y + 284, 26, S.ink, 440, 'center', 700);
      } });
      B.push(this.bTiles([
        { icon: '💧', col: '#5aa9ff', name: 'Drink some water', sub: 'Small sips count', fn: tip('Water break! Your future self says thanks.') },
        { icon: '🚗', col: '#7c6cff', name: 'Slow drive', sub: 'Windows down', fn: tip('Find a quiet road and just cruise for a bit.') },
        { icon: '🎵', col: '#ff8fb1', name: 'A song you love', sub: 'Volume up', fn: tip('Put on the one that always helps.') },
        { icon: '💬', col: '#3cc68a', name: 'Text a friend', sub: 'Even just "hi"', fn: () => { this.os.app = 'msg'; this.os.dirty = true; } },
      ], S), this.bGap(6));
      B.push(this.bP("Biny is a pretend website in a game. If things feel heavy for real, talking to someone you trust or a local helpline can really help.", S, 20));
    } else if (id === 'miarrhea') {
      B.push(this.bH('Fast Relief — When You Need It Most', S), this.bP('Clinically tested* and doctor-recommended* for when the road gets bumpy and so do you.', S), this.bGap(8));
      B.push(this.bTiles([{ icon: '💊', col: '#0d2b5e', name: 'Fast', sub: 'relief' }, { icon: '🛡️', col: '#0d2b5e', name: 'Safe &', sub: 'effective' }, { icon: '⏱️', col: '#0d2b5e', name: '24 hr', sub: 'relief' }], S, 3, 150), this.bGap(8));
      B.push(this.bH('What people are saying', S, 30));
      for (const [st, q, who] of [['★★★★★', '"Finally made it through the whole road trip."', 'Gary, long-haul trucker'], ['★★★★☆', '"Works great. Tastes like a penny."', 'Deb'], ['★★★★★', '"I was skeptical. I am no longer skeptical."', 'Anonymous']]) {
        const h = this.paraH(q, 440, 23, 600) + 74; B.push({ h: h + 14, draw: y => { this.rr(30, y, 480, h, 18, S.card); this.t(st, 50, y + 38, 24, '#e7a614', 300, 'left', 700); this.para(q, 50, y + 46, 440, 23, S.ink, 600); this.t('— ' + who, 50, y + h - 18, 19, S.sub, 440, 'left', 500); } });
      }
      B.push(this.bBtn('Get Relief Now →', S.acc, tip('Added to cart · ships in 3–5 business hours'), '#0d2b5e'));
      B.push(this.bP('*Not real medicine. Not a real website. Ask your mechanic if miarrhea is right for you.', S, 19));
    } else if (id === 'bungle') {
      B.push(this.bH('Find Stuff. & Things. Whatever.', S), this.bP("we got stuff an things for you to buy maybe if you want I don't know", S), this.bGap(6));
      // the real stuff: mirror hangers for your car (paid in points, hung in Garage › Interior)
      const HG = A.hangers ? A.hangers() : [];
      if (HG.length) {
        B.push(this.bH('FOR YOUR CAR · MIRROR HANGERS', S, 28), this.bP(`Paid in points (you have ${Math.floor(A.score ? A.score() : 0).toLocaleString()}). Tap Buy, then again to confirm: it goes straight onto your rear-view mirror and swings while you drive.`, S, 19));
        const IC = { dice: '🎲', bigdice: '🎲', tree: '🌲', disco: '🪩' };
        for (const h of HG) {
          const conf = this.wConfirm && this.wConfirm.id === 'h:' + h.id && this.os.t < this.wConfirm.until;
          const fn = () => { if (h.on) { this.toast(`${h.name} is on your mirror. Change it in Garage › Interior.`); return; }
            if (!h.own && !conf) { this.wConfirm = { id: 'h:' + h.id, until: this.os.t + 3 }; this.os.dirty = true; return; }
            this.wConfirm = null; const r = A.buyHanger ? A.buyHanger(h.id) : { msg: '' }; this.toast(r.msg || 'Done'); this.os.dirty = true; };
          B.push({ h: 128, hits: [[30, 0, 480, 116, fn]], draw: y => {
            this.rr(30, y, 480, 116, 18, S.card); this.rr(46, y + 18, 80, 80, 18, '#fde3d6'); this.t(IC[h.id] || '•', 86, y + 72, h.id === 'bigdice' ? 50 : 38, S.ink, 76, 'center', 400);
            this.t(h.name, 144, y + 42, 23, S.ink, 350, 'left', 800); this.t(h.desc, 144, y + 68, 17, S.sub, 350, 'left', 500);
            const lab = h.on ? 'On your mirror ✓' : h.own ? 'Owned · tap to hang' : conf ? 'Tap again to buy' : `Buy · ${h.price} pts`;
            this.rr(144, y + 80, 350, 28, 14, h.on || h.own ? '#efe6dc' : conf ? '#ffb02e' : S.acc); this.t(lab, 319, y + 100, 16, h.on || h.own ? S.ink : '#fff', 330, 'center', 800);
          } });
        }
        B.push(this.bH('Other stuff', S, 28));
      }
      const P = [['🎧', 'Headphones', 59], ['☕', 'Mug', 14], ['👟', 'Sneakers', 64], ['🪴', 'Succulent', 9], ['🕶️', 'Sunglasses', 22], ['🧢', 'Beanie', 18], ['🥤', 'Water bottle', 26], ['📓', 'Notebook', 7]];
      B.push(this.bTiles(P.map(([i, n, p]) => ({ icon: i, col: '#f9d8c9', name: n, sub: `$${p}.99 · tap to add`, fn: () => { this.cart++; this.toast(`${n} added. Maybe.`); } })), S, 2, 160));
      B.push(this.bBtn(this.cart ? `Checkout (${this.cart})` : 'Cart (0)', this.cart ? S.acc : '#c9c2b8', () => { if (!this.cart) { this.toast('Your cart is empty. Probably.'); return; } this.cart = 0; this.toast("Order placed! It'll show up. We'll see."); }));
      B.push(this.bP("Free shipping on maybe-orders • Returns? We'll see.", S, 20));
    } else if (id === 'carvapes') {
      B.push(this.bH('CAR VAPES — BLOW CLOUDS', S), this.bP('Exhaust smoke flavors for your ride. Custom builds • Cloud Boosts • Turbo Puff Races • Online multiplayer.', S), this.bGap(6));
      B.push({ h: 86, draw: y => { this.rr(30, y, 480, 66, 33, '#5b4fd6'); this.t('NEW: TURBO PUFF MODE LIVE', SW / 2, y + 43, 24, '#fff', 440, 'center', 800); } });
      B.push(this.bH('Shop exhaust smoke flavors', S, 28));
      const F = [['🫐', 'Blueberry Smoke', 'Sweet', '#3f6fe0'], ['🌿', 'Mint Frost', 'Cool', '#2fb98a'], ['🍇', 'Grape Gas', 'Fruity', '#8b4fd6'], ['🍬', 'Candy Clouds', 'Fluffy', '#ff7ab8'], ['🍋', 'Lemon Diesel', 'Zesty', '#e8b417'], ['🍉', 'Melon Burnout', 'Juicy', '#e8484f']];
      B.push(this.bTiles(F.map(([i, n, s, c]) => ({ icon: i, col: c, name: n, sub: `$4.99 · ${s}`, fn: tip(`${n} added. Your exhaust smells amazing (not really).`) })), S, 2, 160));
    } else if (id === 'bbb') {
      B.push(this.bH('Protect Your Drive with Trusted Coverage', S), this.bP('Affordable rates • 24/7 roadside assistance • Fast claims', S), this.bGap(6));
      const car = (A.carName && A.carName()) || 'your car', q = this.quote;
      const lines = q ? [['Base rate', q.base], ['Driving like that', q.style], ['Hidden fee', q.f1], ['Another hidden fee', q.f2], ['Fee for the fees', q.f3]] : [];
      const h = q ? 150 + lines.length * 40 + 110 : 200;
      B.push({ h: h + 16, hits: [[50, h - 86, 440, 66, () => { const r = n => Math.round(n * (0.7 + Math.random() * 0.6)); this.quote = { base: r(420), style: r(180), f1: r(35), f2: r(22), f3: r(9) }; }]], draw: y => {
        this.rr(30, y, 480, h, 20, S.card); this.t('Your vehicle', 50, y + 44, 21, S.sub, 440, 'left', 600); this.t(car, 50, y + 82, 30, S.ink, 440, 'left', 800);
        if (q) { let yy = y + 128, tot = 0; for (const [n, v] of lines) { this.t(n, 50, yy, 22, S.sub, 300, 'left', 600); this.t(v + ' pts', 490, yy, 22, S.ink, 160, 'right', 700); tot += v; yy += 40; }
          this.t('Total / yr', 50, yy + 6, 24, S.ink, 300, 'left', 800); this.t(tot + ' pts', 490, yy + 6, 26, S.acc, 180, 'right', 900); }
        this.rr(50, y + h - 86, 440, 66, 18, S.acc); this.t(q ? 'Get another quote →' : 'Get Your Free Quote →', SW / 2, y + h - 43, 26, '#fff', 400, 'center', 800);
      } });
      B.push(this.bBtn('📞 Call Roadside Assistance', '#0c2557', () => { if (A.roadside) this.os.dial('BBB Roadside', () => A.roadside()); }));
      B.push(this.bP('Hurt car? A BBB crew drives out to wherever you are and fixes it on the spot. 150 point deductible.', S, 20));
      B.push(this.bTiles([{ icon: '🛡️', col: '#f2c230', name: 'A+ Rated', sub: 'by us' }, { icon: '🚗', col: '#1a5fc0', name: 'Save up to 30%', sub: 'on your policy' }, { icon: '🕐', col: '#0c2557', name: '24/7 support', sub: 'Always here' }, { icon: '⭐', col: '#e7a614', name: '4.8 / 5', sub: 'from 2,000+ reviews' }], S, 2, 150));
      B.push(this.bP('Licensed everywhere • Universal coverage • Secure • Some hidden fees • Instant online quotes', S, 20));
    } else if (id === 'music') {
      const P = A.songs, L = P ? P.list : [], cur = P && P.cur, mm = s => `${(s / 60) | 0}:${String((s | 0) % 60).padStart(2, '0')}`;
      B.push(this.bH(cur ? 'Now playing' : 'Your music, on the road', S));
      // the player: your song, a seek bar (tap it), back / play / next
      B.push({ h: 320, hits: [[50, 176, 440, 40, (px) => P && P.seek((px - 50) / 440)], [150, 236, 80, 70, () => P && P.prev()], [230, 226, 80, 80, () => { if (!P) return; if (!L.length) P.pick(); else P.toggle(); }], [310, 236, 80, 70, () => P && P.next()]], draw: y => {
        const g = this.os.g, k = cur ? (L.indexOf(cur) + 1) : 0; this.rr(30, y, 480, 304, 24, '#10213a');
        const gr = g.createLinearGradient(50, y + 20, 190, y + 160); gr.addColorStop(0, `hsl(${k * 57 % 360},80%,60%)`); gr.addColorStop(1, `hsl(${(k * 57 + 120) % 360},70%,40%)`); this.rr(50, y + 22, 140, 140, 16, gr);
        // a little visualiser on the cover while it plays
        if (P && P.playing) for (let i = 0; i < 5; i++) { const h = 16 + 34 * Math.abs(Math.sin(this.os.t * (3 + i) + i)); this.rr(68 + i * 22, y + 140 - h, 14, h, 4, 'rgba(255,255,255,.8)'); }
        else this.t('♪', 120, y + 112, 64, 'rgba(255,255,255,.85)', 100, 'center', 700);
        this.t(cur ? cur.name : 'No songs yet', 212, y + 72, 26, '#fff', 280, 'left', 800);
        this.t(cur ? `Your song ${k} of ${L.length}` : 'Upload some below ↓', 212, y + 106, 21, '#9fb4d6', 280, 'left', 600);
        if (P && P.err) this.t(P.err, 212, y + 138, 18, '#ffb4a8', 280, 'left', 600);
        const d = P ? P.dur : 0, p = d ? Math.min(1, P.time / d) : 0; this.rr(50, y + 188, 440, 10, 5, 'rgba(255,255,255,.2)'); this.rr(50, y + 188, Math.max(10, 440 * p), 10, 5, S.acc);
        this.t(mm(P ? P.time : 0), 50, y + 224, 18, '#9fb4d6', 100, 'left', 600); this.t(d ? mm(d) : '--:--', 490, y + 224, 18, '#9fb4d6', 100, 'right', 600);
        this.t('⏮', 190, y + 284, 40, '#fff', 60, 'center', 400); g.beginPath(); g.arc(270, y + 266, 36, 0, Math.PI * 2); g.fillStyle = S.acc; g.fill();
        this.t(P && P.playing ? '❚❚' : '▶', 272, y + 280, 34, '#fff', 60, 'center', 800); this.t('⏭', 350, y + 284, 40, '#fff', 60, 'center', 400);
      } });
      // the game's music volume (the same slider as Settings › Music volume): tap the bar or use − / +
      const vol = A.musicVol ? A.musicVol() : 0.55, setV = v => { A.setMusicVol && A.setMusicVol(v); this.os.dirty = true; };
      B.push({ h: 120, hits: [[30, 34, 70, 70, () => setV(vol - 0.05)], [440, 34, 70, 70, () => setV(vol + 0.05)], [112, 34, 316, 70, px => setV((px - 122) / 296)]], draw: y => {
        this.rr(30, y, 480, 108, 20, S.card); this.t('Music volume', 50, y + 30, 21, S.sub, 300, 'left', 700); this.t(Math.round(vol * 100) + '%', 490, y + 30, 21, S.ink, 100, 'right', 800);
        this.rr(40, y + 44, 56, 52, 14, '#e3f1fc'); this.t('−', 68, y + 82, 36, S.acc, 40, 'center', 800); this.rr(444, y + 44, 56, 52, 14, '#e3f1fc'); this.t('+', 472, y + 82, 34, S.acc, 40, 'center', 800);
        this.rr(122, y + 64, 296, 12, 6, '#dbe4ee'); this.rr(122, y + 64, Math.max(12, 296 * vol), 12, 6, S.acc);
        const g = this.os.g; g.beginPath(); g.arc(122 + 296 * vol, y + 70, 16, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 4; g.strokeStyle = S.acc; g.stroke();
      } });
      B.push(this.bBtn('＋ Upload songs', S.acc, () => { if (P) P.pick(); else this.toast('Songs need a newer browser'); }));
      B.push(this.bP(L.length ? 'Tap a song to play it. They keep playing while you drive, and they\'re saved for next time.' : 'Pick one or more songs from your device. They play in the background while you drive and are saved in the game for next time.', S, 20));
      B.push(this.bH(`Your songs${L.length ? ` (${L.length})` : ''}`, S, 28));
      if (P && P.list.length > 1) B.push({ h: 70, hits: [[30, 0, 230, 56, () => { P.shuffle = !P.shuffle; P.changed(); }]], draw: y => { this.rr(30, y, 230, 56, 28, P.shuffle ? S.acc : S.card); this.t('🔀 Shuffle ' + (P.shuffle ? 'on' : 'off'), 145, y + 37, 21, P.shuffle ? '#fff' : S.ink, 210, 'center', 700); } });
      L.forEach((sg, i) => B.push({ h: 84, hits: [[30, 0, 400, 76, () => { P.play(i); }], [430, 0, 80, 76, () => { if (this.delConf === sg.id) { this.delConf = null; P.remove(i); this.toast(`Removed "${sg.name}"`); } else { this.delConf = sg.id; this.toast('Tap ✕ again to remove it'); } }]], draw: y => {
        const on = P.cur === sg; this.rr(30, y, 480, 76, 16, on ? '#e3f1fc' : S.card); this.t(on && P.playing ? '♪' : String(i + 1), 58, y + 48, 24, on ? S.acc : S.sub, 30, 'center', 800);
        this.t(sg.name, 90, y + 36, 23, S.ink, 320, 'left', 700); this.t(sg.size ? (sg.size >= 1048576 ? (sg.size / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(sg.size / 1024)) + ' KB') : '', 90, y + 62, 18, S.sub, 300, 'left', 500);
        this.t('✕', 470, y + 50, 28, this.delConf === sg.id ? '#e0453a' : S.sub, 40, 'center', 700);
      } }));
      if (!L.length) B.push(this.bP('No songs yet.', S, 22));
      B.push(this.bP('Plays through the game\'s music volume. Uploading needs a phone, tablet or computer (not inside VR), but your songs play in VR too.', S, 18));
    } else if (id === 'blicks') {
      B.push(this.bH('PRECISION GEAR FOR YOUR RIDE', S), this.bP("Car-mounted guns since 1998. Order online below, or pull up to any Blick's store.", S), this.bGap(6));
      // order online: bought weapons wait in your garage (Garage › Weapons) to be fitted
      B.push(this.bH('SHOP ONLINE', S, 30), this.bP(`You have ${Math.floor(A.score ? A.score() : 0).toLocaleString()} points. Tap Buy, then tap again to confirm. Online orders go to your garage, ready to fit.`, S, 21));
      const ICON = { mg: '⋮⋮', shot: '∴', rocket: '➶', rail: '⟿', mine: '◉' };
      for (const w of (A.weapons ? A.weapons() : [])) {
        const conf = this.wConfirm && this.wConfirm.id === w.id && this.os.t < this.wConfirm.until;
        const h = 150, fn = w.own ? tip(`You own the ${w.name}. Fit it in your garage under Weapons.`) : () => {
          if (!conf) { this.wConfirm = { id: w.id, until: this.os.t + 3 }; this.os.dirty = true; return; }
          this.wConfirm = null; const r = A.buyWeapon ? A.buyWeapon(w.id) : { msg: '' }; this.toast(r.msg || 'Done');
        };
        B.push({ h: h + 14, hits: [[30, 0, 480, h, fn]], draw: y => {
          this.rr(30, y, 480, h, 18, S.card); this.rr(46, y + 16, 66, 66, 14, '#d4282d'); this.t(ICON[w.id] || '•', 79, y + 61, 30, '#fff', 60, 'center', 800);
          this.t(w.name, 128, y + 44, 25, S.ink, 360, 'left', 800); this.t(w.desc, 128, y + 74, 19, S.sub, 360, 'left', 500); this.t(w.stats, 128, y + 100, 18, '#ff8a80', 360, 'left', 600);
          const lab = w.own ? (w.on ? 'Fitted ✓' : 'Owned · fit in garage') : conf ? 'Tap again to buy' : `Buy · ${w.price.toLocaleString()} pts`;
          this.rr(128, y + 112, 366, 28, 14, w.own ? '#2a2a30' : conf ? '#ffb02e' : '#d4282d'); this.t(lab, 311, y + 133, 18, w.own ? '#b4b4bb' : conf ? '#1a1a1a' : '#fff', 340, 'center', 800);
        } });
      }
      // weapons to carry on foot: delivered to your mailbox (Garage › Building › Mailbox)
      B.push(this.bH('TO CARRY · DELIVERED TO YOUR MAILBOX', S, 28), this.bP(A.hasMailbox && A.hasMailbox() ? 'Order below: it arrives in your mailbox in about a minute (the red flag goes up). Walk over and open it to collect.' : 'Put up a mailbox at your garage (Garage › Building) and we deliver these to your door. Or buy them at the counter in any store.', S, 20));
      for (const w of (A.handWeapons ? A.handWeapons() : [])) {
        const conf = this.wConfirm && this.wConfirm.id === 'h:' + w.id && this.os.t < this.wConfirm.until, h = 118;
        const fn = w.own || w.coming ? tip(w.own ? `You already have the ${w.name}.` : `Your ${w.name} is on its way to your mailbox.`) : () => {
          if (!conf) { this.wConfirm = { id: 'h:' + w.id, until: this.os.t + 3 }; this.os.dirty = true; return; }
          this.wConfirm = null; const r = A.orderHand ? A.orderHand(w.id) : ''; this.toast(r || 'Done'); this.os.dirty = true;
        };
        B.push({ h: h + 12, hits: [[30, 0, 480, h, fn]], draw: y => {
          this.rr(30, y, 480, h, 18, S.card); this.rr(46, y + 16, 60, 60, 14, '#2a2a30'); this.t(w.icon, 76, y + 58, 30, '#fff', 56, 'center', 400);
          this.t(w.name, 122, y + 40, 24, S.ink, 370, 'left', 800); this.t(w.desc, 122, y + 66, 17, S.sub, 370, 'left', 500);
          const lab = w.own ? 'Yours ✓' : w.coming ? 'On its way to your mailbox 📬' : conf ? 'Tap again to order' : `Order · ${w.price.toLocaleString()}`;
          this.rr(122, y + 80, 372, 28, 14, w.own || w.coming ? '#2a2a30' : conf ? '#ffb02e' : '#d4282d'); this.t(lab, 308, y + 101, 17, w.own || w.coming ? '#b4b4bb' : conf ? '#1a1a1a' : '#fff', 350, 'center', 800);
        } });
      }
      B.push(this.bBtn('Find the nearest store →', S.acc, () => { const m = A.blicks ? A.blicks() : ''; this.toast(m || "Looking for a Blick's…"); }));
      B.push(this.bP('Open every day • Est. 1998 • Gear • Ammo • Optics • Supplies', S, 20));
    } else if (id === 'bespoke') {
      B.push(this.bH('kinda good watches, you can wear on your wrist', S, 34));
      B.push({ h: 64, draw: y => { [['⏱ Handcrafted', 30, 160], ['🔧 Custom Made', 200, 160], ['✦ Limited Runs', 370, 140]].forEach(([t, x, w]) => { this.rr(x, y + 6, w, 46, 23, S.card); this.t(t, x + w / 2, y + 36, 18, S.ink, w - 16, 'center', 700); }); } });
      B.push(this.bP(`You have ${Math.floor(A.score ? A.score() : 0).toLocaleString()} points. Tap Buy, then tap again to confirm: it goes straight on your wrist. Style it (colours, strap, wrist, placement) in Garage › Driver.`, S, 20));
      const L = A.watches ? A.watches() : [];
      for (const w of L) {
        const conf = this.wConfirm && this.wConfirm.id === 'w:' + w.id && this.os.t < this.wConfirm.until, h = 172;
        const fn = w.own ? () => { if (w.on) { this.toast(`You're wearing the ${w.name}. Style it in Garage › Driver.`); return; } const r = A.buyWatch(w.id); this.toast(r.msg); this.os.dirty = true; } : () => {
          if (!conf) { this.wConfirm = { id: 'w:' + w.id, until: this.os.t + 3 }; this.os.dirty = true; return; }
          this.wConfirm = null; const r = A.buyWatch ? A.buyWatch(w.id) : { msg: '' }; this.toast(r.msg || 'Done'); this.os.dirty = true;
        };
        B.push({ h: h + 14, hits: [[30, 0, 480, h, fn]], draw: y => {
          this.rr(30, y, 480, h, 20, S.card); this.watchPic(100, y + 86, w);
          this.t(w.name, 180, y + 42, 25, S.ink, 320, 'left', 800); this.t(w.desc, 180, y + 72, 18, S.sub, 320, 'left', 500);
          const lab = w.on ? 'On your wrist ✓' : w.own ? 'Owned · tap to wear' : conf ? 'Tap again to buy' : `Buy · ${w.price.toLocaleString()} pts`;
          this.rr(180, y + 110, 310, 42, 21, w.on ? '#2a3354' : w.own ? '#2a3354' : conf ? '#ffb02e' : S.acc); this.t(lab, 335, y + 138, 19, w.on || w.own ? S.ink : '#1a1408', 290, 'center', 800);
        } });
      }
      // frames: the case shape, bought once and wearable on any watch
      const F = A.frames ? A.frames() : [];
      if (F.length) {
        const wearing = (F[0] || {}).wearing;
        B.push(this.bH('FRAMES', S, 30), this.bP(wearing ? `Swap the case shape on your ${wearing}. Buy a frame once and any of your watches can wear it.` : 'Case shapes for your watches. Buy a frame once and any of your watches can wear it (put a watch on to see it).', S, 19));
        for (let i = 0; i < F.length; i += 2) {
          const pair = F.slice(i, i + 2);
          B.push({ h: 236, hits: pair.map((f, k) => [30 + k * 245, 0, 235, 226, () => {
            const conf = this.wConfirm && this.wConfirm.id === 'f:' + f.id && this.os.t < this.wConfirm.until;
            if (!f.own && !conf) { this.wConfirm = { id: 'f:' + f.id, until: this.os.t + 3 }; this.os.dirty = true; return; }
            this.wConfirm = null; const r = A.buyFrame ? A.buyFrame(f.id) : { msg: '' }; this.toast(r.msg || 'Done'); this.os.dirty = true; }]),
            draw: y => pair.forEach((f, k) => {
              const x = 30 + k * 245, conf = this.wConfirm && this.wConfirm.id === 'f:' + f.id && this.os.t < this.wConfirm.until;
              this.rr(x, y, 235, 226, 20, f.on ? '#24305a' : S.card); this.framePic(x + 117, y + 70, f.id, S.acc);
              this.t(f.name, x + 117, y + 140, 23, S.ink, 210, 'center', 800); this.t(f.desc, x + 117, y + 166, 15, S.sub, 215, 'center', 500);
              const lab = f.on ? 'On your watch ✓' : f.own ? 'Owned · tap to fit' : conf ? 'Tap again to buy' : `Buy · ${f.price} pts`;
              this.rr(x + 16, y + 180, 203, 34, 17, f.on || f.own ? '#2a3354' : conf ? '#ffb02e' : S.acc); this.t(lab, x + 117, y + 203, 16, f.on || f.own ? S.ink : '#1a1408', 195, 'center', 800);
            }) });
        }
      }
      if (L.some(w => w.on)) B.push(this.bBtn('Take it off', '#2a3354', () => { A.takeOffWatch && A.takeOffWatch(); this.toast('Bare wrist'); this.os.dirty = true; }, S.ink));
      B.push(this.bP('Every watch keeps real time. You see it on your arm from the cockpit, on your own wrist in VR, and other drivers see it on yours. Got your own 3D watch? Upload it in Garage › Driver.', S, 18));
    } else if (id === 'carcohol') {
      B.push(this.bH('FUEL • GEAR • SPIRITS', S), this.bP('Fueling cars • mixing cocktails • driving culture. Pick a drink: 50 points each, and the road gets… interesting.', S), this.bGap(6));
      const sob = A.soberIn ? A.soberIn() : 0;
      if (sob > 0) B.push({ h: 86, draw: y => { this.rr(30, y, 480, 70, 18, '#3a2410'); this.t(`🥴 Feeling it… ${A.soberIn()} s until you sober up`, SW / 2, y + 44, 22, '#ffcf8a', 450, 'center', 700); } });
      const D = [['🥃', 'Octane Old Fashioned', 'Smoky, strong, unleaded'], ['🍹', 'Nitro Negroni', 'Bitter, red, goes fast'], ['🍋', 'Unleaded Mule', 'Ginger, lime, copper mug'], ['🍓', 'Diesel Daiquiri', 'Sweet, slushy, sticky'], ['🍸', 'Turbo Martini', 'Shaken, not idling'], ['🍺', 'Pit Stop Pilsner', 'Cold, crisp, quick']];
      B.push(this.bTiles(D.map(([i, n, d]) => ({ icon: i, col: '#f39a2b', name: n, sub: d, fn: () => { const m = A.drink ? A.drink(n, 50) : ''; this.toast(m); } })), S, 2, 160));
      B.push(this.bP('Each drink makes your screen sway for about 45 seconds, and they stack. It doesn\'t work in VR (to keep your stomach happy). In real life: never drink and drive.', S, 19));
    } else if (id === 'carsino') {
      const T = this.slot, sc = Math.floor(A.score ? A.score() : 0);
      B.push(this.bH('sometimes ya win, you mostly lose though', S, 30), this.bGap(4));
      B.push({ h: 470, hits: [[44, 20, 452, 230, () => this.spin()], [452, 80, 70, 200, () => this.spin()], [30, 290, 480, 80, null], [40, 386, 460, 72, () => this.spin()]].concat([10, 50, 100, 500].map((b, i) => [40 + i * 118, 296, 108, 64, () => { if (!T.spin) { T.bet = b; this.os.dirty = true; } }])), draw: y => {
        const g = this.os.g, now = this.os.t;
        // cabinet
        const cab = g.createLinearGradient(0, y, 0, y + 270); cab.addColorStop(0, '#3b1d6e'); cab.addColorStop(1, '#1a0b33'); this.rr(30, y, 480, 270, 26, cab);
        const lit = T.flash > 0 && ((now * 8) | 0) % 2; this.os.rr(30, y, 480, 270, 26); g.lineWidth = 5; g.strokeStyle = lit ? '#ffe66d' : '#b66cff'; g.stroke();
        // reels
        for (let r = 0; r < 3; r++) {
          const x = 52 + r * 136, w = 124, top = y + 24, h = 196; this.rr(x, top, w, h, 14, '#f4f1ff');
          g.save(); this.os.rr(x, top, w, h, 14); g.clip();
          const spinning = T.spin > 0 && now < T.stopAt[r], off = spinning ? (now * 9 + r * 0.37) % 1 : 0;
          for (let k = -1; k <= 1; k++) {
            const idx = spinning ? (((now * 9 + r * 3.1) | 0) + k + 60) % REEL.length : (T.reels[r] + k + REEL.length) % REEL.length, sy = top + h / 2 + (k + off) * 92;
            const [sym, , , col] = REEL[idx]; g.globalAlpha = k === 0 ? 1 : 0.45;
            if (sym === '7') this.t('7', x + w / 2, sy + 30, 84, col, 120, 'center', 900); else this.t(sym, x + w / 2, sy + 24, 64, '#000', 120, 'center', 400);
          }
          g.globalAlpha = 1; const sh = g.createLinearGradient(0, top, 0, top + h); sh.addColorStop(0, 'rgba(0,0,0,.35)'); sh.addColorStop(0.25, 'rgba(0,0,0,0)'); sh.addColorStop(0.75, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = sh; g.fillRect(x, top, w, h);
          g.restore();
        }
        this.rr(44, y + 118, 452, 4, 2, 'rgba(255,60,90,.7)'); // payline
        // lever
        const pull = T.spin > 0 ? Math.max(0, 1 - (now - T.spinAt) * 3) : 0;
        this.rr(494, y + 110, 14, 130, 7, '#9aa0aa'); g.beginPath(); g.arc(501, y + 104 + pull * 120, 18, 0, Math.PI * 2); g.fillStyle = '#e8384f'; g.fill();
        this.t(T.msg, SW / 2, y + 258, 22, T.win ? '#ffe66d' : '#e9dcff', 460, 'center', 800);
        // bet chips
        [10, 50, 100, 500].forEach((b, i) => { const on = T.bet === b; this.rr(40 + i * 118, y + 296, 108, 64, 32, on ? S.acc : S.card); this.t(`${b}`, 94 + i * 118, y + 338, 26, on ? '#1a0b33' : '#fff', 100, 'center', 900); });
        const can = sc >= T.bet && !T.spin; this.rr(40, y + 386, 460, 72, 22, can ? '#ff3d7f' : '#4a3a66'); this.t(T.spin ? 'SPINNING…' : `SPIN · ${T.bet} pts`, SW / 2, y + 433, 28, '#fff', 440, 'center', 900);
      } });
      B.push(this.bP(`You have ${sc.toLocaleString()} points.`, S, 22, '#ffe66d'));
      B.push(this.bH('Pays (for 3 in a row)', S, 26));
      B.push(this.bTiles(REEL.slice().reverse().map(([sym, , pay, col]) => ({ icon: sym === '7' ? '7' : sym, col: sym === '7' ? col : '#3b1d6e', name: `${pay}× your bet`, sub: sym === '🍒' ? 'two 🍒 pays 2×' : '' })), S, 3, 130));
      B.push(this.bP('Play for fun with game points. Real gambling is a whole different thing: the house always wins there too.', S, 19));
    } else if (id === 'tvmobile') {
      B.push(this.bH('Stream videos or whatever', S), this.bP('Watch abstract random 10 second videos. All AI, all the time, just for you.', S), this.bGap(6));
      B.push({ h: 400, hits: [[30, 0, 480, 300, () => { this.vid.play = !this.vid.play; }], [30, 316, 232, 66, () => { this.vid.play = !this.vid.play; }], [278, 316, 232, 66, () => { this.newVideo(); this.vid.play = true; }]], draw: y => {
        const g = this.os.g, v = this.vid; g.save(); this.os.rr(30, y, 480, 270, 18); g.clip(); this.drawVideo(g, 30, y, 480, 270, v); g.restore();
        this.t('240p', 496, y + 30, 17, 'rgba(255,255,255,.75)', 80, 'right', 700);
        this.rr(30, y + 278, 480, 6, 3, 'rgba(255,255,255,.2)'); this.rr(30, y + 278, Math.max(6, 480 * Math.min(1, v.t / 10)), 6, 3, S.acc);
        this.t(`Video #${v.n}: "${v.title}"`, 30, y + 306, 20, S.sub, 480, 'left', 600);
        this.rr(30, y + 316, 232, 66, 18, S.card); this.t(v.play ? '❚❚ Pause' : '▶ Play', 146, y + 358, 24, '#fff', 200, 'center', 800);
        this.rr(278, y + 316, 232, 66, 18, S.acc); this.t('Next video ▶▶', 394, y + 358, 24, '#06213a', 200, 'center', 800);
      } });
      B.push(this.bP('Free to try • all AI all the time, just for you • 240p', S, 20));
    }
    B.push(this.bGap(30), this.bRecos(S));
    return B;
  }
  // TV Mobile's "videos": shapes from a seed, ten seconds each
  drawVideo(g, x, y, w, h, v) {
    let s = v.seed; const R = () => (s = (s * 9301 + 49297) % 233280) / 233280, t = v.t;
    const hue = R() * 360; const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, `hsl(${hue},60%,${18 + 10 * Math.sin(t)}%)`); gr.addColorStop(1, `hsl(${(hue + 80) % 360},70%,30%)`); g.fillStyle = gr; g.fillRect(x, y, w, h);
    const n = 5 + (R() * 7 | 0);
    for (let i = 0; i < n; i++) {
      const kind = R() * 3 | 0, cx = x + w * (0.5 + 0.4 * Math.sin(t * (0.3 + R()) + R() * 6)), cy = y + h * (0.5 + 0.38 * Math.cos(t * (0.4 + R()) + R() * 6)), sz = 20 + R() * 60 * (1 + 0.3 * Math.sin(t * 2 + i));
      g.fillStyle = `hsla(${(hue + R() * 200) % 360},85%,${55 + R() * 20}%,.8)`; g.save(); g.translate(cx, cy); g.rotate(t * (R() - 0.5) * 2);
      if (kind === 0) { g.beginPath(); g.arc(0, 0, sz / 2, 0, Math.PI * 2); g.fill(); } else if (kind === 1) g.fillRect(-sz / 2, -sz / 2, sz, sz); else { g.beginPath(); g.moveTo(0, -sz / 2); g.lineTo(sz / 2, sz / 2); g.lineTo(-sz / 2, sz / 2); g.closePath(); g.fill(); }
      g.restore();
    }
    // a bit of "240p" blockiness
    g.fillStyle = 'rgba(0,0,0,.08)'; for (let yy = y; yy < y + h; yy += 6) g.fillRect(x, yy, w, 2);
  }

  // ---- drawing the browser ----
  draw() {
    const os = this.os, g = os.g, now = os.t, dt = Math.min(0.1, Math.max(0, now - this.lastT)); this.lastT = now;
    if (this.toastT > 0) this.toastT -= dt;
    this.slotStep(); // (finishes a spin even if you left the page mid-spin)
    if (this.page === 'tvmobile' && this.vid.play) { this.vid.t += dt; if (this.vid.t >= 10) this.newVideo(); }
    const S = this.page ? site(this.page) : { bg: '#f4f6fa', ink: '#18203a', sub: '#5a6478', card: '#fff', acc: '#3d7bff' };
    g.fillStyle = S.bg; g.fillRect(0, 56, SW, SH - 56);
    // the page (scrolls under the toolbar)
    const B = this.page ? this.blocks(this.page) : this.homeBlocks(S);
    const total = B.reduce((a, b) => a + b.h, 0), max = Math.max(0, total - VIEW);
    if (!os.drag && Math.abs(this.vel) > 2) { this.scroll += this.vel * dt; this.vel *= Math.pow(0.04, dt); } else if (!os.drag) this.vel = 0;
    this.scroll = Math.max(0, Math.min(max, this.scroll));
    g.save(); g.beginPath(); g.rect(0, TOP, SW, VIEW); g.clip();
    let y = TOP - this.scroll; this.hits = [];
    for (const b of B) { if (y + b.h > TOP - 20 && y < BOT + 20) b.draw(y); if (b.hits) for (const [hx, hy, hw, hh, fn] of b.hits) if (fn) this.hits.push([hx, y + hy, hw, hh, fn]); y += b.h; }
    g.restore();
    if (max > 0) { const bh = Math.max(60, VIEW * VIEW / total), by = TOP + (VIEW - bh) * (this.scroll / max); this.rr(SW - 10, by, 5, bh, 3, 'rgba(0,0,0,.25)'); }
    // drag to scroll, tap to follow a link
    let lastMove = performance.now();
    os.dragArea(0, TOP, SW, VIEW, (px, py) => { for (let i = this.hits.length - 1; i >= 0; i--) { const [hx, hy, hw, hh, fn] = this.hits[i]; if (px >= hx && px <= hx + hw && py >= hy && py <= hy + hh && py >= TOP && py <= BOT) { fn(px, py); os.dirty = true; return; } } },
      (dx, dy) => { const t = performance.now(), d = Math.max(8, t - lastMove) / 1000; lastMove = t; this.scroll -= dy; this.vel = -dy / d * 0.9; });
    // toolbar: back, address, home
    g.fillStyle = this.page ? (S.bg === '#141416' || S.bg === '#0b1d3a' ? '#202024' : '#e3e7ef') : '#e3e7ef'; g.fillRect(0, 56, SW, 92);
    const dark = this.page && (S.bg === '#141416' || S.bg === '#0b1d3a'), ic = dark ? '#c9cdd6' : '#5a6478';
    this.t('‹', 26, 122, 50, ic, 50, 'left', 400); os.hit(0, 60, 70, 84, () => this.back());
    this.rr(70, 74, 380, 56, 28, dark ? '#2e2e34' : '#fff'); this.t('🔒', 92, 111, 20, ic, 30, 'left', 400);
    this.t(this.page ? site(this.page).url : 'overpass.web', 122, 111, 24, dark ? '#eef' : '#2b3445', 310, 'left', 600);
    this.t('⌂', 490, 118, 40, ic, 50, 'center', 400); os.hit(456, 60, 84, 84, () => { if (this.page) { this.hist = []; this.open(null, false); } else os.home(); });
    // toast
    if (this.toastT > 0) { const a = Math.min(1, this.toastT * 3); g.globalAlpha = a; const h = this.paraH(this.toastMsg, 420, 22, 600) + 30; this.rr(40, BOT - h - 20, 460, h, 18, 'rgba(15,20,35,.92)'); this.para(this.toastMsg, SW / 2, BOT - h - 6, 420, 22, '#fff', 600, 1.3, 'center'); g.globalAlpha = 1; }
  }
  homeBlocks(S) {
    const B = [this.bGap(20)];
    B.push({ h: 140, draw: y => { this.t('Discover', 30, y + 50, 44, S.ink, 480, 'left', 900); this.t('Sites picked for you today', 30, y + 88, 22, S.sub, 480, 'left', 500);
      this.rr(30, y + 104, 480, 0, 0, '#000'); } });
    const w = 232, th = 150, ids = this.home4;
    B.push({ h: 2 * (th + 96), hits: ids.map((id, i) => [30 + (i % 2) * (w + 16), ((i / 2) | 0) * (th + 96), w, th + 80, () => this.open(id)]), draw: y => ids.forEach((id, i) => {
      const s = site(id), x = 30 + (i % 2) * (w + 16), yy = y + ((i / 2) | 0) * (th + 96);
      this.rr(x, yy, w, th + 80, 18, '#fff'); this.cover(this.img(id), x, yy, w, th, 18);
      this.t(s.name, x + 14, yy + th + 34, 22, S.ink, w - 24, 'left', 800); this.t(s.url, x + 14, yy + th + 62, 18, S.sub, w - 24, 'left', 500);
    }) });
    B.push(this.bBtn('Show me different sites ↻', '#3d7bff', () => { this.home4 = pick(SITES.map(s => s.id), 4, this.home4.length + 4 > SITES.length ? [] : this.home4); if (this.home4.length < 4) this.home4 = pick(SITES.map(s => s.id), 4); }));
    return B;
  }
}
