// Your own music (the Music Streamed website on the phone): upload songs, they play in the background while you drive,
// through the game's music volume. The files are copied into the browser's own storage (IndexedDB), so they're still
// there next time you open the game.
const DB = 'overpass-songs', STORE = 'songs', STATE = 'osm.songs.state.v1';

function idb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore(STORE, { keyPath: 'id' }); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
const tx = async (mode, fn) => { const db = await idb(); return new Promise((res, rej) => { const t = db.transaction(STORE, mode), st = t.objectStore(STORE); const out = fn(st); t.oncomplete = () => res(out && 'result' in out ? out.result : out); t.onerror = () => rej(t.error); }); };

export class SongPlayer {
  // audio: the game's Audio (for connectSong / volume); hooks: { onChange(), duck(on) }
  constructor(audio, hooks = {}) {
    this.A = audio; this.h = hooks; this.list = []; this.idx = -1; this.playing = false; this.url = null; this.ready = false; this.err = '';
    this.el = new Audio(); this.el.preload = 'auto'; this.el.crossOrigin = 'anonymous';
    this.el.addEventListener('ended', () => this.next(true));
    this.el.addEventListener('error', () => { if (this.idx >= 0) { this.err = "Couldn't play that file"; this.changed(); setTimeout(() => this.next(true), 800); } });
    this.el.addEventListener('timeupdate', () => { if (this.h.onTick) this.h.onTick(); });
    let st = {}; try { st = JSON.parse(localStorage.getItem(STATE) || '{}'); } catch { }
    this.resumeIdx = st.id || null; this.wasPlaying = !!st.playing; this.shuffle = !!st.shuffle;
    this.load();
  }
  async load() {
    try { const all = await tx('readonly', st => st.getAll()); this.list = (all || []).sort((a, b) => a.added - b.added).map(s => ({ id: s.id, name: s.name, size: s.size })); }
    catch (e) { console.warn('[songs] storage:', e); this.err = 'Song storage is unavailable in this browser'; }
    this.ready = true; if (this.resumeIdx) this.idx = this.list.findIndex(s => s.id === this.resumeIdx); this.changed();
  }
  save() { try { localStorage.setItem(STATE, JSON.stringify({ id: this.list[this.idx]?.id || null, playing: this.playing || this.wasPlaying, shuffle: this.shuffle })); } catch { } }
  changed() { this.save(); try { this.h.onChange && this.h.onChange(); } catch { } }
  // after the first tap/click of a session: carry on with the song you were listening to last time
  resume() { if (this.wasPlaying && !this.playing && this.list.length) { this.wasPlaying = false; this.play(Math.max(0, this.idx)); } }
  // pick files from the device: they're copied into storage and added to the end of the list
  pick() {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'audio/*,.mp3,.m4a,.aac,.wav,.ogg,.oga,.flac,.opus,.webm'; inp.multiple = true;
    inp.onchange = () => this.add([...inp.files]); inp.click();
  }
  async add(files) {
    files = files.filter(f => f && (/^audio\//.test(f.type) || /\.(mp3|m4a|aac|wav|ogg|oga|flac|opus|webm)$/i.test(f.name)));
    if (!files.length) return 0;
    try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch { }
    let n = 0;
    for (const f of files) {
      const id = 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), name = f.name.replace(/\.[a-z0-9]+$/i, '').replace(/[_]+/g, ' ').trim() || 'Song';
      try { await tx('readwrite', st => st.put({ id, name, type: f.type, size: f.size, added: Date.now() + n, blob: f })); this.list.push({ id, name, size: f.size }); n++; }
      catch (e) { console.warn('[songs] save:', e); this.err = 'Out of storage space for more songs'; break; }
    }
    this.changed(); if (n && !this.playing) this.play(this.list.length - n);
    return n;
  }
  async remove(i) {
    const s = this.list[i]; if (!s) return;
    if (i === this.idx) { this.stop(); }
    try { await tx('readwrite', st => st.delete(s.id)); } catch { }
    this.list.splice(i, 1); if (this.idx > i) this.idx--; else if (this.idx >= this.list.length) this.idx = this.list.length - 1;
    this.changed();
  }
  async play(i = this.idx) {
    if (!this.list.length) return;
    i = ((i % this.list.length) + this.list.length) % this.list.length; const s = this.list[i]; this.err = '';
    if (i !== this.idx || !this.url) {
      let rec = null; try { rec = await tx('readonly', st => st.get(s.id)); } catch { }
      if (!rec || !rec.blob) { this.err = 'That song is missing'; this.changed(); return; }
      if (this.url) URL.revokeObjectURL(this.url); this.url = URL.createObjectURL(rec.blob); this.el.src = this.url; this.idx = i;
    }
    try { this.A.init && this.A.init(); } catch { } const routed = this.A.connectSong ? this.A.connectSong(this.el) : false;
    if (!routed) this.el.volume = this.h.vol ? this.h.vol() : 0.55;
    try { await this.el.play(); this.playing = true; this.h.duck && this.h.duck(true); } catch (e) { this.playing = false; this.err = 'Tap play to start'; }
    this.changed();
  }
  pause() { this.el.pause(); this.playing = false; this.h.duck && this.h.duck(false); this.changed(); }
  stop() { this.el.pause(); try { this.el.removeAttribute('src'); this.el.load(); } catch { } if (this.url) URL.revokeObjectURL(this.url); this.url = null; this.playing = false; this.h.duck && this.h.duck(false); }
  toggle() { if (this.playing) this.pause(); else this.play(Math.max(0, this.idx)); }
  next(auto) { if (!this.list.length) return; const n = this.list.length; let j = this.shuffle && n > 1 ? (this.idx + 1 + ((Math.random() * (n - 1)) | 0)) % n : this.idx + 1; if (auto && !this.shuffle && j >= n) j = 0; this.play(j); }
  prev() { if (this.el.currentTime > 4) { this.el.currentTime = 0; return; } this.play(this.idx - 1); }
  seek(k) { if (this.el.duration) this.el.currentTime = Math.max(0, Math.min(this.el.duration - 0.2, k * this.el.duration)); }
  get cur() { return this.list[this.idx] || null; }
  get time() { return this.el.currentTime || 0; }
  get dur() { return isFinite(this.el.duration) ? this.el.duration : 0; }
  // no Web Audio (fallback path): keep the element's own volume in step with the music volume
  syncVol(v) { if (!this.A.connectSong || !this.A.ready) this.el.volume = Math.max(0, Math.min(1, v)); }
}
