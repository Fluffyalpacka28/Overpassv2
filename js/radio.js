// Car radio: real internet radio stations from the free, open Radio Browser directory (radio-browser.info), picked by where you
// are on the map. Stations that have a location are "broadcast" from it: full signal within ~55 km, then crackling into static
// as you drive away, until you lose them. Stations from your state/country without a location come in everywhere in that region.
// Only https streams are used (the game is served over https, so http streams would be blocked by the browser).
const MIRRORS = ['https://de1.api.radio-browser.info', 'https://nl1.api.radio-browser.info', 'https://at1.api.radio-browser.info', 'https://de2.api.radio-browser.info'];
const RANGE = 55, FADE = 50; // km: full signal inside RANGE, gone by RANGE + FADE
const km = (la1, lo1, la2, lo2) => { const r = Math.PI / 180, a = Math.sin((la2 - la1) * r / 2) ** 2 + Math.cos(la1 * r) * Math.cos(la2 * r) * Math.sin((lo2 - lo1) * r / 2) ** 2; return 12742 * Math.asin(Math.min(1, Math.sqrt(a))); };
const OK_CODEC = /^(mp3|aac|aac\+|ogg|opus|mpeg|)$/i;

export class Radio {
  constructor() {
    this.audio = new Audio(); this.audio.preload = 'none';
    this.list = []; this.cur = null; this.vol = 0.7; this.status = ''; this.scanning = false; this.scanAt = null; this.lostT = 0;
    this.sig = 1; this.onChange = null; this.onLost = null; this.mirror = 0;
    this.audio.addEventListener('playing', () => { this.status = 'playing'; this.changed(); });
    this.audio.addEventListener('waiting', () => { this.status = 'buffering'; this.changed(); });
    this.audio.addEventListener('error', () => { if (this.cur) { this.status = 'error'; this.changed(); } });
  }
  changed() { try { this.onChange && this.onChange(); } catch { } }
  async api(path) {
    let err;
    for (let k = 0; k < MIRRORS.length; k++) {
      const m = MIRRORS[(this.mirror + k) % MIRRORS.length];
      try {
        const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 9000);
        const r = await fetch(m + path, { signal: ctl.signal }); clearTimeout(to);
        if (r.ok) { this.mirror = (this.mirror + k) % MIRRORS.length; return await r.json(); }
        err = new Error('HTTP ' + r.status);
      } catch (e) { err = e; }
    }
    throw err || new Error('radio directory unreachable');
  }
  clean(arr, geo) {
    const out = [];
    for (const s of arr || []) {
      const url = s.url_resolved || s.url || '';
      if (!/^https:\/\//i.test(url) || !s.lastcheckok || !OK_CODEC.test(s.codec || '') || s.hls === 1) continue;
      const la = +s.geo_lat, lo = +s.geo_long, hasGeo = geo && isFinite(la) && isFinite(lo) && (la || lo);
      out.push({ id: s.stationuuid, name: String(s.name || 'Unnamed').trim().slice(0, 60), url, lat: hasGeo ? la : null, lon: hasGeo ? lo : null, geo: !!hasGeo, place: [s.state, s.countrycode].filter(Boolean).join(', '), tags: String(s.tags || '').split(',').filter(Boolean).slice(0, 3), bitrate: +s.bitrate || 0, votes: +s.votes || 0, home: s.homepage || '' });
    }
    return out;
  }
  // find what's on the air around (lat, lon); region/cc (state name + country code) fill in local stations with no map location
  scan(lat, lon, region, cc) { if (this.scanning) return this.scanP; return (this.scanP = this.scan0(lat, lon, region, cc)); }
  async scan0(lat, lon, region, cc) {
    this.scanning = true; this.status = 'scanning'; this.changed();
    try {
      const near = await this.api(`/json/stations/search?geo_lat=${lat.toFixed(4)}&geo_long=${lon.toFixed(4)}&geo_distance=${(RANGE + FADE) * 1000}&has_geo_info=true&is_https=true&hidebroken=true&order=clickcount&reverse=true&limit=80`);
      let list = this.clean(near, true);
      if (list.length < 8 && cc) {
        const q = `countrycode=${encodeURIComponent(cc.toUpperCase())}${region ? `&state=${encodeURIComponent(region)}` : ''}&is_https=true&hidebroken=true&order=clickcount&reverse=true&limit=40`;
        try { list = list.concat(this.clean(await this.api('/json/stations/search?' + q), false)); } catch { }
        if (list.length < 5) try { list = list.concat(this.clean(await this.api(`/json/stations/search?countrycode=${encodeURIComponent(cc.toUpperCase())}&is_https=true&hidebroken=true&order=clickcount&reverse=true&limit=25`), false)); } catch { }
      }
      const seen = new Set(); list = list.filter(s => { const k = s.name.toLowerCase().replace(/\s+/g, ''); if (seen.has(k) || seen.has(s.id)) return false; seen.add(k); seen.add(s.id); return true; });
      for (const s of list) s.km = s.geo ? km(lat, lon, s.lat, s.lon) : null;
      list.sort((a, b) => (a.geo === b.geo ? 0 : a.geo ? -1 : 1) || ((a.km ?? 0) - (b.km ?? 0)) || b.votes - a.votes);
      // keep the station you're on if it's still in there
      if (this.cur) { const k = list.findIndex(s => s.id === this.cur.id); if (k < 0) list.unshift(this.cur); }
      this.list = list.slice(0, 40); this.scanAt = { lat, lon, region, cc, t: Date.now() }; this.status = this.cur ? this.status : 'ready';
    } catch (e) { this.status = 'offline'; console.warn('[overpass] radio scan', e); }
    this.scanning = false; this.changed();
  }
  needScan(lat, lon, region) { const a = this.scanAt; return !a || km(lat, lon, a.lat, a.lon) > 25 || (region && region !== a.region) || Date.now() - a.t > 20 * 60e3; }
  signal(s, lat, lon) { if (!s) return 0; if (!s.geo) return 0.9; const d = km(lat, lon, s.lat, s.lon); s.km = d; return Math.max(0, Math.min(1, 1 - (d - RANGE) / FADE)); }
  play(s) {
    if (!s) return; this.cur = s; this.lostT = 0; this.status = 'tuning';
    try { this.audio.src = s.url; this.audio.volume = this.vol; const p = this.audio.play(); if (p && p.catch) p.catch(() => { this.status = 'error'; this.changed(); }); } catch { this.status = 'error'; }
    this.staticOn(); this.changed();
    // count the listen in the directory, as it asks apps to (helps stations rank)
    try { const m = MIRRORS[this.mirror]; fetch(`${m}/json/url/${encodeURIComponent(s.id)}`).catch(() => { }); } catch { }
  }
  stop() { this.cur = null; this.status = this.list.length ? 'ready' : ''; try { this.audio.pause(); this.audio.removeAttribute('src'); this.audio.load(); } catch { } if (this.st) this.st.g.gain.value = 0; this.changed(); }
  step(dir) { if (!this.list.length) return; const i = this.cur ? this.list.findIndex(s => s.id === this.cur.id) : -1; this.play(this.list[(i + dir + this.list.length) % this.list.length]); }
  // radio static between stations / at the edge of a station's range (made on the fly, no files)
  staticOn() {
    if (this.st) return;
    try {
      const C = new (window.AudioContext || window.webkitAudioContext)(), len = C.sampleRate * 2, b = C.createBuffer(1, len, C.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (0.6 + 0.4 * Math.sin(i / 900));
      const src = C.createBufferSource(); src.buffer = b; src.loop = true; const f = C.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 0.6;
      const g = C.createGain(); g.gain.value = 0; src.connect(f).connect(g).connect(C.destination); src.start(); this.st = { C, g };
    } catch { }
  }
  // every frame: signal strength from where you are; volume and static follow it; lose the station when it's gone for a while
  // near: 0..1, how close you are to the car the radio's in (on foot it fades as you walk away)
  update(dt, lat, lon, muted, near = 1) {
    if (!this.cur) return;
    const s = this.signal(this.cur, lat, lon), crackle = s < 1 ? (Math.random() < dt * 6 ? Math.random() * 0.4 : 0) : 0;
    this.sig += (s - this.sig) * Math.min(1, dt * 2);
    this.near = (this.near ?? near) + (near - (this.near ?? near)) * Math.min(1, dt * 4); const v = muted ? 0 : this.vol * this.near;
    try { this.audio.volume = Math.max(0, Math.min(1, v * Math.max(0, Math.min(1, this.sig * 1.3 - crackle)))); } catch { }
    if (this.st) { try { if (this.st.C.state === 'suspended') this.st.C.resume(); this.st.g.gain.value = v * 0.22 * Math.pow(1 - this.sig, 1.4) + (s < 1 ? crackle * v * 0.08 : 0); } catch { } }
    if (s <= 0.01) { this.lostT += dt; if (this.lostT > 4) { const lost = this.cur; this.stop(); try { this.onLost && this.onLost(lost); } catch { } } } else this.lostT = 0;
  }
}

// a short name for the tuner display: call letters (WIZN, CBC), an all-caps short word, or the initials; plus the frequency if the name has one
export function stationAbbr(name) {
  const n = String(name || '').replace(/[^\p{L}\p{N}\s.&+-]/gu, ' ').trim();
  const freq = (n.match(/\b(\d{2,3}[.,]\d)\b/) || [])[1] || '';
  const call = n.match(/\b[KWC][A-Z]{2,3}\b/); if (call) return { ab: call[0], freq };
  const caps = (n.match(/\b[A-Z][A-Z0-9]{1,4}\b/g) || []).find(w => !/^(FM|AM|HD|THE)$/.test(w)); if (caps) return { ab: caps, freq };
  const words = n.split(/\s+/).filter((w, i) => w && !/^(the|fm|am|of|and|&|-|\d+([.,]\d)?)$/i.test(w) && !(i === 0 && /^radio$/i.test(w)));
  if (!words.length) return { ab: 'FM', freq };
  const ini = words.slice(0, 4).map(w => w[0]).join('').toUpperCase();
  if (words.length === 1 || ini.length < 3) return { ab: words[0].slice(0, 7).toUpperCase(), freq };
  return { ab: ini, freq };
}
