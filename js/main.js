import * as THREE from 'three';
const BS = s => { if (window.__bootOk) return; if (s === 'ok') window.__bootOk = true; try { window.__bootStage = s; localStorage.setItem('osm.bootStage', s); } catch { } }; BS('0 modules loaded'); // boot progress, shown on the loading screen (and remembered, in case the page freezes)
import { Audio } from './audio.js';
import { createRide, seatEye, capacity } from './ride.js';
import { GarageSystem, GARAGE_COST } from './garage.js';
import { LIGHT_COLORS, loadLights, saveLights, syncCarLights, defaultLights, cleanLights, anyOn, setGlowSurface } from './carlights.js';
import { FlyClouds } from './flycloud.js';
import { SongPlayer } from './songs.js';
import { Car, PAINTS, MODELS, modelById, isBike, setPaint, nameTag, setCarEnv, setCarEnvLevel, trackCarMat, FRAMES, MPG_MAX, CUSTOM_LEVELS, CUSTOM_UPGRADES, CUSTOM_KITS, setCustomBuild, setFloaties, setDamage, buildCarMesh } from './car.js';
import { updateWater, waterAmbient, setWaterIce, setDryCabin, waveAt, setWaveScale } from './water.js';
import { THEMES, LEVELS, RIVAL_COLORS, trackPoints, trackInfo, DIFFICULTY, Track, Race } from './story.js';
import * as STORY from './story.js';
const MICHIGAN_START = STORY.MICHIGAN_START || { lat: 42.7337, lon: -84.5555, name: 'Lansing, Michigan' }; // fallback keeps an older story.js from breaking the boot
import { updateLava } from './storyland.js';
import { World } from './world.js';
import { UiLayout } from './uilayout.js';
import { Seasons, seasonsNeutral } from './season.js';
import { Post, STYLES } from './post.js';
import { TyreFX } from './skids.js';
import { EnvProbe } from './envprobe.js';
import { setSubKit, animSubKit, Underwater } from './sub.js';
import { SEA_T } from './terrainmat.js';
import { MapEditor, loadMaps, upsertMap, deleteMap, newMap, cleanMap, mapLevel, exportMap, importFiles, smoothLoop, selfCrossing } from './editor.js';
import { setAnisotropy } from './textures.js';
import { Net, getIce, relaySettings, saveRelay } from './net.js';
import { Lobby } from './lobby.js';
// Visual extras (water spray, nitro flames, clouds, day/night, headlights, lit windows, street lamps / signals). They load defensively: if one of these files is
// missing, out of date or broken, that one effect switches itself off (see the browser console) and the game itself keeps running.
const optional = async f => { try { return await import(f); } catch (e) { console.warn('[overpass] optional module', f, 'not loaded:', e); return {}; } };
BS('0 optional modules');
const [SPRAY, FX, DNM, BLD, CLD, LTS, PPL] = await Promise.all([optional('./spray.js'), optional('./fx.js'), optional('./daynight.js'), optional('./buildings.js'), optional('./clouds.js'), optional('./lights.js'), optional('./people.js?v=direct-hit-audio-1')]);
const [GRS, RNG, BTS, WPN, POL, BUOY, SBK, PLN, BAL, WNG, WTH, DEER] = await Promise.all([optional('./grass.js'), optional('./rings.js'), optional('./boats.js'), optional('./weapons.js'), optional('./police.js'), optional('./buoys.js'), optional('./scrapbook.js'), optional('./planes.js'), optional('./balloons.js'), optional('./wings.js'), optional('./weather.js'), optional('./deer.js')]); // grass tufts, sky rings, boats, car weapons
const WMS = await optional('./windmills.js'); // wind turbines + windmills to crash into / shoot down
const RDO = await optional('./radio.js'); // real internet radio stations near where you are
const SKP = await optional('./skyplanes.js'); // billboard light aircraft when the 747s are switched off
const NULLFX = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => {}), set: (t, k, v) => { t[k] = v; return true; } }); // does nothing, accepts everything
const safeNew = (C, ...a) => { try { return C ? new C(...a) : NULLFX; } catch (e) { console.warn('[overpass] effect failed to start:', e); return NULLFX; } };
const clockText = DNM.clockText || (() => '--:--'), setWindowGlow = BLD.setWindowGlow || (() => {}), setTrafficLamps = FX.setTrafficLamps || (() => {});
const addLampGlows = car => { try { return FX.addLampGlows ? FX.addLampGlows(car) : { visible: false }; } catch (e) { return { visible: false }; } };
import { VRRig, setHandLook, HAND_LOOKS } from './vr.js';
import { Gps, stepText, stepArrow } from './gps.js';
import { buildCockpit, drawGauges, updateSwitches, COCKPITS, cockpitFor, maxRot, drawSpeedPanel, INT_SLOTS, INT_FINISHES, INT_NATURAL, finishThumb, applyInterior, applySeatModel, applyPanel } from './cockpit.js';
import { FACE_SLIDERS, FACE_GROUPS, ZERO_ONE, EYE_COLORS, LIP_TINTS, randomFace, BODY_SLIDERS, BODY_GROUPS } from './face.js';
import { SeaMines } from './mines.js';
import { Pad, glyph } from './gamepad.js';
import { LensFx } from './lensfx.js';
import { PhoneOS, PhoneScreen, PhoneVR } from './phone.js';
import { Federation, KILL_PTS } from './federation.js';
import { IceCutter, setLaserPod } from './icecut.js';
import { Birds, Squirrels } from './critters.js';
import { Mailboxes } from './mailboxes.js';
import { WaterFoam } from './foam.js';
import { MirrorHang, HANGERS, DICE_COLORS, TREE_COLORS, hangerById } from './hang.js';
import { WATCHES, WATCH_COLORS, STRAP_PATTERNS, FRAMES as WFRAMES, frameById, stockFrame, watchById, cleanWatchLook, buildWatch, buildCustomWatch } from './watch.js';
import { SeaLife } from './sealife.js';
import { ModelWorld, MAP_EXTS, MAX_MAP_BYTES } from './modelworld.js';
import { Companion, DOG_COATS, CAT_COATS } from './companion.js';
import { ScratchShop, VrShop, tierOf, newTicket, TIERS } from './scratch.js';
import { SKINS, HAIRS, HAIR_COLORS, BEARDS, HATS, TOP_COLORS, PANTS_COLORS, defaultDriver, cleanDriver, buildDriver, wheelGrips, PART_SLOTS, PART_EXTS, MAX_PART_BYTES, cleanPart, cleanSeat } from './avatar.js';
import { ORN_SLOTS, MAX_ORN_BYTES, ORN_EXTS, cleanPlace, carBox, SPOTS, spot, syncOrnaments } from './ornaments.js';
import { MAX_LIBRARY, libIndex, libGet, libSave, libUpdate, libRemove, MAX_MODEL_BYTES, SKIN_SCALES, idbGet, idbSet, bufToB64, hashStr, modelTemplate, testModel, applyModel, clearModel, applyWheels, clearWheels, keepWheelsShown, skinTexture, applySkin, clearSkin, imageToSkin } from './custom.js';

// Billboards (every THREE.Sprite: the people, deer, birds, sky planes, glows...) normally turn with the screen, so in VR they
// tilt when you tilt your head. Keep them upright instead: they still face you, but their "up" follows the world's up, not the
// view's. (Looking straight up or down, where there is no sensible upright, it eases back to plain screen-facing.)
try {
  const SL = THREE.ShaderLib.sprite, from = 'mvPosition.xy += rotatedPosition;';
  if (SL && SL.vertexShader.includes(from)) SL.vertexShader = SL.vertexShader.replace(from, `{
    vec3 upW = ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz;
    vec3 rgt = cross( upW, vec3( 0.0, 0.0, 1.0 ) ); float rl = length( rgt );
    float k = smoothstep( 0.05, 0.3, rl );
    rgt = normalize( mix( vec3( 1.0, 0.0, 0.0 ), rgt / max( rl, 1e-4 ), k ) );
    vec3 upv = normalize( cross( vec3( 0.0, 0.0, 1.0 ), rgt ) );
    mvPosition.xyz += rgt * rotatedPosition.x + upv * rotatedPosition.y;
  }`);
} catch (e) { console.warn('[overpass] upright sprites', e); }

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt = t => { if (!isFinite(t) || t <= 0) return '—'; const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s.toFixed(2).padStart(5, '0')}`; };
// shown at the bottom of Settings, so you can tell whether the newest upload has loaded (or an old copy is cached)
const GAME_VER = '2026.12.07i';
const touchDevice = matchMedia('(pointer:coarse)').matches;

BS('1 settings & progress');
// ---------- settings & progress (in-memory only) ----------
const S = { storyMp: true, paint: 0, music: true, master: 0.8, musicVol: 0.55, sfx: 0.8, units: 'kmh', cam: 0, quality: touchDevice ? 'low' : 'high', unlockAll: false, infNitro: false, autoCruise: false, steerUi: 'buttons', trees: 'all', winds: 'all', style: 'normal', viewDist: 620, viewAuto: true, infGas: false, infHealth: false, flyCars: false, waterDrive: false, police: true, policePenalty: true, teleport: false, livePlanes: true, npcPlanes: true, clouds: true, timeMode: 'game', headlights: 'auto', handling3: 'weighty', assist: true, flyClouds: true, gfxAuto: true, gfxLvl: -1, fpsCap: touchDevice ? 60 : 0, name: '', model: 'coupe', avatar: null, avatarNet: null };
// every setting is remembered on this device: loaded here (before anything reads them), saved whenever one changes
const SETTINGS_KEY = 'osm.settings.v1', SETTINGS_SKIP = new Set(['name', 'model', 'paint', 'avatar', 'avatarNet']); // those live in the driver profile
try {
  const v = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
  if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) {
    if (SETTINGS_SKIP.has(k) || x == null || typeof x === 'object' || typeof x === 'function') continue;
    if (k in S && typeof S[k] !== typeof x) continue; // a saved value of the wrong kind is ignored
    if (typeof x === 'number' && !isFinite(x)) continue;
    S[k] = x;
  }
} catch { }
let settingsSaved = '';
function saveSettings() {
  const o = {}; for (const [k, x] of Object.entries(S)) if (!SETTINGS_SKIP.has(k) && x != null && (typeof x === 'number' || typeof x === 'string' || typeof x === 'boolean')) o[k] = x;
  const j = JSON.stringify(o); if (j === settingsSaved) return; settingsSaved = j; try { localStorage.setItem(SETTINGS_KEY, j); } catch { }
}
setInterval(saveSettings, 1500); addEventListener('pagehide', saveSettings); addEventListener('visibilitychange', () => { if (document.hidden) saveSettings(); });
let avatarImg = null; // decoded image for name tags
const progress = { unlocked: 1, best: {} };
// story progress lives on this device (Settings has a reset)
try { const j = JSON.parse(localStorage.getItem('osm.story.v1') || 'null'); if (j && typeof j === 'object') { progress.unlocked = Math.max(1, Math.min(99, Math.floor(+j.unlocked) || 1)); if (j.best && typeof j.best === 'object') for (const [k, v] of Object.entries(j.best)) if (v && Number.isFinite(+v.place)) progress.best[k] = { place: +v.place, time: +v.time || 0 }; } } catch { }
function saveProgress() { try { localStorage.setItem('osm.story.v1', JSON.stringify(progress)); } catch { } }
const WORLD_ENV = { sky: ['#3a5fae', '#ffcf9e'], fog: '#f0cfae', ground: '#8fae78', sun: '#fff0d8', hemi: ['#fff3e0', '#5d6b4a'], light: 1.75 };
const PRESETS = [
  { name: 'Burlington, VT', lat: 44.4776, lon: -73.2121 }, { name: 'New York', lat: 40.7580, lon: -73.9855 },
  { name: 'Paris', lat: 48.8606, lon: 2.3376 }, { name: 'Tokyo', lat: 35.6595, lon: 139.7005 },
  { name: 'London', lat: 51.5079, lon: -0.1281 }, { name: 'San Francisco', lat: 37.7946, lon: -122.3999 },
  { name: 'Rome', lat: 41.8986, lon: 12.4769 }, { name: 'Sydney', lat: -33.8688, lon: 151.2093 },
];
let chosenLoc = { ...PRESETS[0] };

BS('2 renderer / scene');
// ---------- renderer / scene ----------
const canvas = $('#gl');
// logarithmic depth keeps roads from flickering into the terrain far away (z-fighting)
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', logarithmicDepthBuffer: true });
setAnisotropy(renderer.capabilities.getMaxAnisotropy());
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
// reflection map for car paint / glass / chrome: a simple sky + road + softbox studio, baked once (live reflections replace it on Pretty)
let staticEnv = null;
try {
  const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene();
  es.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'varying vec3 vP; void main(){ float h = vP.y; vec3 sky = mix(vec3(.60,.74,.92), vec3(.22,.40,.78), smoothstep(0.,1.,h)); vec3 gr = mix(vec3(.26,.27,.27), vec3(.08,.09,.09), smoothstep(0.,-1.,h)); vec3 c = h > 0. ? sky : gr; c += vec3(1.,.85,.6) * pow(max(0.,1.-abs(h)*5.),3.) * .45; gl_FragColor = vec4(c,1.); }' })));
  const panel = (w, h, x, y, z, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); es.add(m); };
  panel(30, 14, 0, 40, 0, 5); panel(8, 22, 38, 10, 10, 3); panel(8, 22, -38, 10, -10, 3);
  staticEnv = pm.fromScene(es, 0.03).texture; setCarEnv(staticEnv); pm.dispose();
} catch (e) { console.warn('car env map', e); }
const camera = new THREE.PerspectiveCamera(62, 1, 0.3, 3000);
const vr = new VRRig(renderer, camera); vr.scene = scene;
let xrState = 'checking'; vr.supported.then(ok => { xrState = ok ? 'yes' : (window.top !== window ? 'iframe' : 'no'); renderSettings(); });
const hemi = new THREE.HemisphereLight('#fff', '#444', 0.9); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff', 1.6); sun.castShadow = true; scene.add(sun, sun.target);
const _shF = new THREE.Vector3();
const sc = sun.shadow.camera; sc.left = -70; sc.right = 70; sc.top = 70; sc.bottom = -70; sc.near = 10; sc.far = 300; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04;
// The sky dome: a deep zenith fading through a thin bright haze line at the horizon; a soft glow round the sun (forward scattering),
// a warm orange band along the horizon under a low sun, the pink "Belt of Venus" opposite it at dusk, a faint Milky Way at night,
// and a touch of dithering so the gradient never bands. Colours come from the day/night theme (top, horizon) and the weather greys them.
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color() }, bottom: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0.4, 0.8, 0.3).normalize() }, sunCol: { value: new THREE.Color('#fff4e0') }, dark: { value: 0 }, clear: { value: 1 } },
  vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `uniform vec3 top; uniform vec3 bottom; uniform vec3 sunDir; uniform vec3 sunCol; uniform float dark; uniform float clear; varying vec3 vP;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    float hash3(vec3 p){ return fract(sin(dot(p, vec3(17.1, 113.7, 51.3))) * 43758.5453); }
    float vnoise(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
      return mix(mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
                 mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z); }
    void main(){
      vec3 v = normalize(vP); float h = v.y, t = clamp(h, 0., 1.), day = 1. - dark;
      vec3 sd = normalize(sunDir); float sunUp = smoothstep(-0.22, 0.04, sd.y), low = 1. - smoothstep(0.02, 0.5, sd.y);
      // body of the sky: the horizon colour hugs the horizon, the zenith colour takes over quickly above it
      // with a low sun the warm horizon belongs to the sun's side; the far side stays cooler (dusky blue / mauve)
      vec2 hv = normalize(v.xz + 1e-5), hs = normalize(sd.xz + 1e-5); float toward = dot(hv, hs) * 0.5 + 0.5;
      float lum = dot(bottom, vec3(0.3, 0.5, 0.2)); vec3 coolH = mix(top, vec3(lum) * vec3(0.92, 0.8, 1.05), 0.55);
      vec3 hor = mix(bottom, coolH, (1. - pow(toward, 1.4)) * low * sunUp * 0.85 * clear);
      vec3 zen = mix(top, hor, 0.16 * day);
      vec3 c = mix(zen, hor, pow(1. - t, 2.4));
      c += (hor * 0.16 + vec3(0.02)) * pow(1. - t, 9.) * day;                      // bright haze line right at the horizon
      if (h < 0.) c = mix(hor, bottom * 0.94, clamp(-h * 5., 0., 1.));                // under the horizon: into the haze
      // the sun's glow (the disc itself is a sprite)
      float mu = max(dot(v, sd), 0.);
      c += sunCol * (pow(mu, 5.) * 0.16 + pow(mu, 40.) * 0.3 + pow(mu, 400.) * 0.9) * sunUp * clear * (1. - 0.7 * dark);
      // sunrise / sunset: warm band along the horizon, strongest towards the sun
      vec3 warm = vec3(1.0, 0.36, 0.12);
      c += warm * (0.07 + 0.93 * pow(mu, 2.5)) * low * sunUp * pow(1. - t, 4.) * 0.5 * clear;
      // the Belt of Venus: a pink band just above the horizon opposite a low sun, with the blue-grey earth shadow under it
      float anti = max(dot(normalize(vec3(v.x, 0., v.z) + 1e-5), -normalize(vec3(sd.x, 0., sd.z) + 1e-5)), 0.);
      float belt = anti * low * sunUp * clear * smoothstep(0.02, 0.1, h) * (1. - smoothstep(0.1, 0.32, h));
      c = mix(c, c * vec3(1.05, 0.8, 0.95) + vec3(0.09, 0.03, 0.06), belt * 0.8);
      // a faint Milky Way at night: a soft noisy band tilted across the sky
      vec3 gal = normalize(vec3(0.42, 0.25, 0.87)); float band = exp(-pow(dot(v, gal) * 5.5, 2.));
      float n = vnoise(v * 7.) * 0.6 + vnoise(v * 19.) * 0.4;
      c += vec3(0.07, 0.075, 0.1) * band * smoothstep(0.3, 0.9, n) * dark * clear * smoothstep(0., 0.15, h);
      c += (hash(gl_FragCoord.xy) - 0.5) / 255.;                                       // dither: no banding
      gl_FragColor = vec4(max(c, 0.), 1.);
    }`,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(2000, 48, 24), skyMat); sky.renderOrder = -1; scene.add(sky);
scene.fog = new THREE.Fog('#fff', 150, 900);
const clouds = safeNew(CLD.Clouds, scene); // real-altitude clouds (js/clouds.js)
const flyClouds = (() => { try { return new FlyClouds(scene); } catch (e) { console.warn('[overpass] low clouds off:', e); return null; } })(); // 1,000 ft clouds you can fly through
const daynight = DNM.DayNight ? safeNew(DNM.DayNight) : null, skyFx = safeNew(DNM.SkyFx, scene), headlights = safeNew(FX.Headlights); // day/night cycle, stars/sun/moon, car headlights
const sunOff = new THREE.Vector3(60, 110, 40); let envT = 0;
const groundMat = new THREE.MeshStandardMaterial({ color: '#5f8a4e', roughness: 1 });
const ground = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000), groundMat); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; ground.receiveShadow = true; scene.add(ground);

const fogBase = { n: 100, f: 1000, c: new THREE.Color() }, _cloudFog = new THREE.Color(), _cloudV = new THREE.Vector3();
function applyEnv(th, fogNear, fogFar) {
  setCarEnvLevel(th.dark != null ? 1 - 0.85 * th.dark : th.night ? 0.2 : 1);
  skyMat.uniforms.top.value.set(th.sky[0]); skyMat.uniforms.bottom.value.set(th.fog);
  { const U = skyMat.uniforms; if (th.sunDir) U.sunDir.value.copy(th.sunDir); else U.sunDir.value.set(0.4, 0.8, 0.3).normalize(); if (th.sun) U.sunCol.value.set(th.sun);
    U.dark.value = th.dark != null ? th.dark : th.night ? 1 : 0; try { U.clear.value = weather && mode === 'world' && S.weather !== 'off' ? 1 - Math.min(1, (weather.gloom || 0) * 1.15) : 1; } catch { U.clear.value = 1; } }
  scene.fog.color.set(th.fog); scene.fog.near = fogNear; scene.fog.far = fogFar; fogBase.n = fogNear; fogBase.f = fogFar; fogBase.c.set(th.fog);
  clouds.setTheme(th); groundMat.color.set(th.ground); hemi.color.set(th.hemi[0]); hemi.groundColor.set(th.hemi[1]); hemi.intensity = th.hemiI != null ? th.hemiI : (th.night ? 0.75 : 0.95);
  sun.color.set(th.sun); sun.intensity = th.light; renderer.setClearColor(th.fog);
}
let dynRes = 1; // dynamic resolution (0.66..1), nudged by the graphics governor
function applyQuality() {
  const hi = S.quality === 'high'; clouds.setQuality(!hi);
  renderer.setPixelRatio(Math.max(0.45, Math.min(devicePixelRatio, hi ? 2 : 1.25) * (S.res || 1) * (dynRes)));
  const ms = hi ? 2048 : 1024, msChanged = sun.shadow.mapSize.x !== ms; renderer.shadowMap.enabled = true; sun.shadow.mapSize.set(ms, ms);
  // smaller shadow box on the lighter levels: fewer things drawn into the shadow map each frame
  { const R = hi ? 70 : (S.gfxLvl >= 4 ? 42 : 55); sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.updateProjectionMatrix(); }
  if (msChanged && sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } // (only rebuilt when its size changes)
  resize();
}
BS('3 auto graphics');
// ---------- auto graphics: guess what this device can handle, then keep it smooth as it warms up ----------
// Ladder of looks, best first. Detection picks where to start (and the ceiling); while you drive, if frames stay slow for a few
// seconds (a phone heating up on a long session) it steps down one rung, and after a long smooth stretch it steps back up.
const GFX = [
  { n: 'Ultra', q: 'high', r: 1, fx: 'cinematic' }, { n: 'High', q: 'high', r: 0.85, fx: 'cinematic' }, { n: 'Balanced', q: 'low', r: 0.9, fx: 'cinematic' },
  { n: 'Fast', q: 'low', r: 0.75, fx: 'cinematic' }, { n: 'Faster', q: 'low', r: 0.65, fx: 'off' }, { n: 'Battery saver', q: 'low', r: 0.55, fx: 'off' },
];
function detectDevice() {
  let gpu = ''; try { const gl = renderer.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); gpu = String(e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) || ''); } catch { }
  const g = gpu.toLowerCase(), cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 4, px = window.screen.width * window.screen.height * Math.min(3, devicePixelRatio || 1) ** 2;
  let score = 2; // 0 = phone-class weak … 4 = gaming PC
  const ad = /adreno[^0-9]*(\d{3})/.exec(g), mali = /mali-?g(\d+)/.exec(g);
  if (/nvidia|geforce|rtx|gtx|radeon (rx|pro)|\bamd\b|apple m\d/.test(g)) score = 4;
  else if (/apple gpu|apple/.test(g)) score = touchDevice ? 3 : 4;
  else if (/iris|intel.*(xe|arc)/.test(g)) score = 3;
  else if (/intel|uhd|hd graphics/.test(g)) score = 2;
  else if (ad) { const n = +ad[1]; score = n >= 740 ? 3 : n >= 650 ? 2 : n >= 600 ? 1 : 0; }
  else if (mali) { const n = +mali[1]; score = n >= 710 ? 2 : n >= 76 ? 1 : 0; }
  else if (/powervr|mali|swiftshader|llvmpipe|software/.test(g)) score = 0;
  if (mem <= 3 || cores <= 4) score = Math.min(score, 1); else if (mem <= 4) score = Math.min(score, 2);
  if (touchDevice) score = Math.min(score, 2) - (px > 6e6 ? 1 : 0); // phones: they get hot, and big foldable screens are a lot of pixels
  score = Math.max(0, Math.min(4, score));
  const lvl = [4, 3, 2, 1, 0][score];
  let name = gpu; const an = /^ANGLE \((.*)\)$/.exec(gpu); if (an) { const parts = an[1].split(', '); name = parts[1] || parts[0]; }
  name = name.replace(/\s*(Direct3D|vs_\d|OpenGL|Vulkan|SwiftShader driver).*$/i, '').replace(/\(0x[0-9a-f]+\)/ig, '').replace(/\(TM\)|\(R\)/g, '').replace(/\s+/g, ' ').trim();
  return { gpu: name.slice(0, 60) || 'unknown', lvl, score, cores, mem };
}
let gfxDev = null; try { gfxDev = JSON.parse(localStorage.getItem('osm.gfx.v1') || 'null'); } catch { }
function setGfx(i, quiet) {
  i = Math.max(0, Math.min(GFX.length - 1, i)); const L = GFX[i], was = S.gfxLvl; S.gfxLvl = i;
  S.quality = L.q; S.res = L.r; S.fx = L.fx; try { localStorage.setItem("osm.fx", S.fx); } catch { } try { saveRes(); applyQuality(); } catch { }
  if (!quiet && was >= 0 && was !== i) toast(i > was ? `Graphics eased to ${L.n} to keep it smooth` : `Graphics back up to ${L.n}`, 2200);
  try { saveSettings(); } catch { }
}
function gfxDetect(force) {
  if (!gfxDev || force) { gfxDev = detectDevice(); try { localStorage.setItem('osm.gfx.v1', JSON.stringify(gfxDev)); } catch { } }
  if (S.gfxAuto && (force || S.gfxLvl < 0)) setGfx(gfxDev.lvl, true);
}
// called once a second while playing
function gfxGovern() {
  const G = W.gfx || (W.gfx = { slow: 0, fast: 0, cool: 0 });
  if (!S.gfxAuto || vr.presenting || paused || W.spawning || document.visibilityState !== 'visible' || (mode !== 'world' && mode !== 'story')) { G.slow = G.fast = 0; return; }
  if (G.cool > 0) { G.cool--; return; }
  const fps = W.realFps || 60, cap = S.fpsCap || 60, top = gfxDev ? gfxDev.lvl : 2;
  // first line of defence, every second: nudge the render resolution down a little when frames run slow and creep it back up
  // when there's headroom, so a phone warming up stays smooth without a visible jump in quality
  const dr = dynRes;
  if (fps < cap * 0.86 && dr > 0.66) { dynRes = Math.max(0.66, dr - 0.06); G.dynUp = 0; applyQuality(); return; }
  if (fps > cap * 0.96 && dr < 1) { G.dynUp = (G.dynUp || 0) + 1; if (G.dynUp >= 4) { dynRes = Math.min(1, dr + 0.03); G.dynUp = 0; applyQuality(); } }
  if (fps < cap * 0.78) { G.slow++; G.fast = 0; } else { G.slow = Math.max(0, G.slow - 1); G.fast = fps > cap * 0.95 ? G.fast + 1 : 0; }
  if (G.slow >= 6 && S.gfxLvl < GFX.length - 1) { dynRes = 0.9; setGfx(S.gfxLvl + 1); G.slow = 0; G.cool = 12; }
  else if (G.fast >= 120 && S.gfxLvl > top) { setGfx(S.gfxLvl - 1); G.fast = 0; G.cool = 20; }
}
let houseT = 0;
function housekeeping(now) {
  if (now - houseT < 60000) return; houseT = now;
  try { if (world.sinkCache && world.sinkCache.size > 40000) world.sinkCache.clear(); } catch { }
}
function resize() { if (vr.presenting) return; const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize);

BS('4 game objects');
// ---------- game objects ----------
// your driver profile (name, picture, paint and car) is remembered on this device
const PROFILE_KEY = 'osm.profile.v1', AVATAR_KEY = 'osm.avatar.v1';
const savedProfile = (() => { try { return JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null') || {}; } catch { return {}; } })();
if (typeof savedProfile.name === 'string') S.name = savedProfile.name.slice(0, 16);
if (Number.isInteger(savedProfile.paint) && PAINTS[savedProfile.paint]) S.paint = savedProfile.paint;
const player = new Car(PAINTS[S.paint].color); scene.add(player.mesh);
player.mesh.traverse(o => { if (o.isMesh) o.castShadow = true; });
const AVATAR_FALLBACK = name => (name || 'D').trim().charAt(0).toUpperCase() || 'D';
function avatarHtml(src, name, color, size = 28) { return src ? `<img class="av" src="${src}" alt="" width="${size}" height="${size}" style="width:${size}px;height:${size}px">` : `<span class="av av-txt" style="width:${size}px;height:${size}px;background:${color}">${escapeHtml(AVATAR_FALLBACK(name))}</span>`; }
function updateDriverChips() {
  const nm = S.name || 'Driver', col = PAINTS[S.paint].color;
  $$('[data-driver]').forEach(el => el.innerHTML = avatarHtml(S.avatar, nm, col, +(el.dataset.size || 26)) + `<span>${escapeHtml(nm)}</span>`);
}
const world = new World(scene, renderer); world.setVisible(false);
try { const v = JSON.parse(localStorage.getItem('osm.viewDist') || 'null'); if (v) { S.viewDist = clamp(+v.d || 620, 200, 1400); S.viewAuto = v.a !== false; } } catch { }
try { const r = JSON.parse(localStorage.getItem('osm.res') || 'null'); if (r) { S.res = clamp(+r.s || 1, 0.5, 1); S.vrRes = clamp(+r.v || 1, 0.5, 1.2); S.vrDist = clamp(+r.d || 700, 200, 1400); } } catch { }
S.res ??= 1; S.vrRes ??= 1; S.vrDist ??= 700;
const saveRes = () => { try { localStorage.setItem('osm.res', JSON.stringify({ s: S.res, v: S.vrRes, d: S.vrDist })); } catch { } };
const smoothK = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const viewCap = () => vr.presenting ? Math.min(S.viewDist, S.vrDist) : S.viewDist; // VR draws two eyes at 72+ fps: it gets its own (shorter) draw distance
world.setViewDist(S.viewDist);
try { const v = JSON.parse(localStorage.getItem('osm.police') || 'null'); if (v) { S.police = v.on !== false; S.policePenalty = v.pen !== false; } } catch { }
try { const v = localStorage.getItem('osm.season'); S.season = ['real', 'off', 'spring', 'summer', 'autumn', 'winter'].includes(v) ? v : 'real'; } catch { S.season = 'real'; }
const seasons = new Seasons();
try { const v = localStorage.getItem('osm.fx'); S.fx = ['cinematic', 'vivid', 'off'].includes(v) ? v : 'cinematic'; } catch { S.fx = 'cinematic'; }
try { gfxDetect(false); } catch (e) { console.warn('[overpass] gfx detect:', e); }
try { const v = localStorage.getItem('osm.storyDiff'); S.storyDiff = ['easy', 'normal', 'hard'].includes(v) ? v : 'normal'; } catch { S.storyDiff = 'normal'; }
try { const w = localStorage.getItem('osm.weather'); S.weather = ['real', 'off', 'clear', 'rain', 'storm', 'snow', 'fog'].includes(w) ? w : 'real'; } catch { S.weather = 'real'; }
{ let v = {}; try { v = JSON.parse(localStorage.getItem('osm.amb2') || 'null') || {}; } catch { } const old = parseFloat((() => { try { return localStorage.getItem('osm.amb'); } catch { return null; } })()), c = (x, d) => isFinite(+x) && x !== null && x !== '' ? Math.max(0, Math.min(1, +x)) : d, d0 = isFinite(old) ? old : 0.6;
  S.windVol = c(v.wind, d0); S.waterVol = c(v.water, d0); S.rainVol = c(v.rain, d0); }
try { const v = localStorage.getItem('osm.handlook'); S.handLook = HAND_LOOKS.some(l => l[0] === v) ? v : 'glove'; } catch { S.handLook = 'glove'; }
try { S.mirror = localStorage.getItem('osm.mirror') !== '0'; } catch { S.mirror = true; }
try { setHandLook(S.handLook); } catch { }
try { S.teleportCost = localStorage.getItem('osm.tpcost') !== '0'; } catch { S.teleportCost = true; } // teleporting is always on; this decides whether it costs points
try { S.livePlanes = localStorage.getItem('osm.planes') !== '0'; S.npcPlanes = localStorage.getItem('osm.npcplanes') !== '0'; } catch { }
const TELEPORT_COST = 2500; // points per teleport
const grass = safeNew(GRS.GrassField, scene, world), skyRings = safeNew(RNG.SkyRings, scene), waterRings = safeNew(RNG.WaterRings, scene, world), boats = safeNew(BTS.Boats, scene, world);
// travel scrapbook (scrapbook.js): a page for every city you drive through, opened from Settings
// World Drive's objective (federation.js): a Federation carrier over every town's city hall
const fed = (() => { try { return new Federation(scene, world, {
  me: () => (mode === 'world' && !W.spawning ? { x: player.x, y: player.y || 0, z: player.z, vx: player.vx || 0, vz: player.vz || 0, yaw: player.yaw } : null),
  shoot: (o, dir, kind, k, under) => { if (!wfx || ride?.riding || (W.dive && !under)) return; wfx.copFire(kind, o, dir, 0, 0, k ?? (kind === 'rocket' ? 0.45 : 0.5)); },
  bubble: (x, y, z) => { try { underwater && underwater.bubble(x, y, z, world.heightAt(x, z) - 0.3, 0.5); } catch { } },
  onUnitDown: u => { W.score += 750; hudMsg(`FEDERATION ${u.kind === 'jet' ? 'JET' : u.kind === 'car' ? 'JET CAR' : 'SUB'} ${u.kind === 'car' ? 'DESTROYED' : 'DOWN'} · +750`, 1800); try { Audio.chime(4); } catch { } },
  boom: (x, y, z, size, big) => { try { wfx && wfx.boom(new THREE.Vector3(x, y, z), size); } catch { } blast(x, y, z, big ? 14 : size * 0.5); },
  onSpawn: c => { if (mode === 'world') { /* (news of the carrier is in the Fed Tracker app now, not on screen) */ try { Audio.ping && Audio.ping(0.6); } catch { } } },
  onDestroyed: (c, e) => { W.score += KILL_PTS; hudMsg(`FEDERATION CARRIER DOWN · +${KILL_PTS}`, 3200); try { Audio.chime(12); } catch { } camShake = Math.max(camShake, 0.5); syncFedUi(); },
  onGenDown: (g, left, n) => { W.score += 750; hudMsg(left ? `SHIELD GENERATOR DOWN · ${n - left}/${n} · +750` : 'LAST GENERATOR DOWN · +750', 2600); try { Audio.chime(8); } catch { } camShake = Math.max(camShake, 0.25); },
  onShieldDown: c => { hudMsg(`${String(c.town.name).toUpperCase()} CARRIER SHIELD DOWN · TAKE IT OUT`, 3600); try { Audio.chime(12); Audio.boom && Audio.boom(1.2, 0.6); } catch { } },
  onShieldHit: () => { if ((W.shieldMsgT || 0) < performance.now()) { W.shieldMsgT = performance.now() + 6000; hudMsg('SHIELDED · DESTROY THE GENERATORS FIRST', 1800); } },
  onWeakHit: c => { W.score += 2500; hudMsg('REACTOR CORE HIT · CARRIER −50% · +2500', 3200); try { Audio.chime(10); Audio.boom && Audio.boom(1.6, 0.8); } catch { } camShake = Math.max(camShake, 0.35); },
  onImpact: c => { camShake = Math.max(camShake, 0.9); },
  onSink: (c, x, wy, z) => { if (Math.hypot(x - player.x, z - player.z) > 2500) return; try { for (let i = 0; i < 5; i++) { const a = i * 1.26, r = i ? 45 : 0; spray.bigSplash({ x: x + Math.cos(a) * r, z: z + Math.sin(a) * r, vx: 0, vz: 0 }, wy, 2.2); } } catch { } try { Audio.splash(false, 1); } catch { } },
  onCount: () => syncFedUi(),
  onClose: () => syncFedUi(),
}); } catch (e) { console.warn('[overpass] federation off:', e); return null; } })();
function syncFedUi() { const el = $('#fedCount'); if (el && fed) el.textContent = fed.count ? `${fed.count} ${fed.count === 1 ? 'town' : 'towns'} liberated` : 'Free towns from the Federation'; }
BS('5 Federation over open water');
// ---- Federation over open water: the Great Lakes, the oceans and Europe's seas and big lakes ----
// Named by rough boxes (first match wins, so small lakes and seas come before the oceans); anything unnamed is "the waters off <town>".
const SEAS = [ // [lat0, lat1, lon0, lon1, name]
  [44.0, 45.1, -73.45, -73.2, 'Lake Champlain'], [40.6, 41.7, -113.1, -111.8, 'the Great Salt Lake'], [38.9, 39.3, -120.2, -119.9, 'Lake Tahoe'],
  [46.4, 49.1, -92.3, -84.3, 'Lake Superior'], [41.6, 46.1, -88.1, -84.75, 'Lake Michigan'], [43.0, 46.4, -84.75, -79.6, 'Lake Huron'],
  [41.3, 42.95, -83.5, -78.8, 'Lake Erie'], [43.15, 44.3, -79.95, -76.0, 'Lake Ontario'], [42.2, 42.7, -83.0, -82.4, 'Lake St. Clair'],
  [40.75, 41.35, -73.8, -71.85, 'Long Island Sound'], [36.9, 39.6, -77.4, -75.9, 'Chesapeake Bay'], [47.0, 48.45, -123.2, -122.2, 'Puget Sound'],
  [37.4, 38.2, -122.6, -122.0, 'San Francisco Bay'], [26.6, 27.3, -81.1, -80.6, 'Lake Okeechobee'],
  [18.0, 30.7, -98.0, -80.6, 'the Gulf of Mexico'], [9.0, 22.0, -88.0, -60.0, 'the Caribbean Sea'],
  // Europe
  [46.2, 46.55, 6.1, 6.95, 'Lake Geneva'], [47.45, 47.85, 8.9, 9.8, 'Lake Constance'], [45.4, 45.9, 10.5, 10.9, 'Lake Garda'], [45.75, 46.2, 9.0, 9.45, 'Lake Como'],
  [45.75, 46.2, 8.5, 8.8, 'Lake Maggiore'], [46.7, 47.1, 17.2, 18.2, 'Lake Balaton'], [52.4, 53.1, 5.0, 5.95, 'the IJsselmeer'], [53.0, 53.6, 4.6, 7.2, 'the Wadden Sea'],
  [58.4, 59.4, 12.4, 14.2, 'Lake Vänern'], [57.7, 58.9, 14.0, 14.9, 'Lake Vättern'], [59.9, 61.8, 29.4, 33.0, 'Lake Ladoga'], [56.9, 59.0, 26.8, 28.3, 'Lake Peipus'],
  [54.3, 54.8, -6.7, -6.3, 'Lough Neagh'], [56.0, 57.2, -4.8, -4.3, 'Loch Lomond'], [49.2, 51.15, -5.5, 1.9, 'the English Channel'], [51.9, 55.0, -6.4, -2.9, 'the Irish Sea'],
  [51.0, 61.0, -4.0, 9.0, 'the North Sea'], [53.5, 66.0, 9.5, 30.5, 'the Baltic Sea'], [43.3, 48.0, -9.5, -1.0, 'the Bay of Biscay'], [40.0, 45.9, 12.0, 20.0, 'the Adriatic Sea'],
  [43.0, 44.5, 7.4, 10.0, 'the Ligurian Sea'], [37.5, 43.0, 9.0, 16.2, 'the Tyrrhenian Sea'], [35.0, 41.0, 22.5, 28.8, 'the Aegean Sea'], [36.0, 40.5, 16.0, 22.5, 'the Ionian Sea'],
  [40.5, 47.0, 27.5, 42.0, 'the Black Sea'], [30.0, 46.0, -6.0, 36.5, 'the Mediterranean'], [61.0, 72.0, -5.0, 20.0, 'the Norwegian Sea'],
  // oceans last
  [0, 70, -82, -5, 'the Atlantic'], [0, 66, -180, -105, 'the Pacific'], [-60, 0, -70, 20, 'the South Atlantic'], [-60, 30, 20, 120, 'the Indian Ocean'], [-60, 66, 120, 180, 'the Pacific'], [-60, 0, -180, -70, 'the Pacific'],
];
function seaName(lat, lon) { for (const [a, b, c, d, n] of SEAS) if (lat >= a && lat <= b && lon >= c && lon <= d) return n; return null; }
// open water: wet here and in every direction for a few hundred metres (so not a river, a pond or a harbour)
function openWater(x, z) {
  if (!world.inWater(x, z)) return false;
  for (const r of [120, 260, 420]) for (let a = 0; a < 10; a++) { const an = a * Math.PI / 5 + r * 0.01; if (!world.inWater(x + Math.cos(an) * r, z + Math.sin(an) * r)) return false; }
  return true;
}
let seaT = 4;
function seaScan(dt) {
  if (S.noFed) return;
  if (!fed || !fed.enabled || mode !== 'world' || modelWorld || W.spawning) return;
  if ((seaT -= dt) > 0) return; seaT = 6;
  if (fed.carriers.some(c => c.sea && c.state === 'alive' && fed.distTo(c) < 6000)) return;
  for (const r of [0, 600, 1200, 1900, 2600]) for (let a = 0; a < (r ? 12 : 1); a++) {
    const an = a * Math.PI / 6 + r * 0.003, x = player.x + Math.cos(an) * r, z = player.z + Math.sin(an) * r;
    if (!openWater(x, z)) continue;
    const [lat, lon] = world.unproj(x, z), cell = `${Math.floor(lat / 0.25)}:${Math.floor(lon / 0.35)}`;
    const nm = seaName(lat, lon) || `the waters off ${fed.town ? fed.town.name : 'the coast'}`, key = `sea|${nm}|${cell}`.toLowerCase();
    if (fed.carriers.some(c => c.key === key)) return;
    fed.setSea({ name: nm.replace(/^the /, (m) => m), key, lat, lon, region: fed.town ? fed.town.region : '', cc: fed.town ? fed.town.cc : '' });
    return;
  }
}
const scrapbook = (() => { try { return SBK.Scrapbook ? new SBK.Scrapbook({ onHere: h => { try { if (mode === 'world' && !modelWorld && fed && !S.noFed) fed.setTown(h); } catch { } }, onNew: e => { hudMsg(`NEW SCRAPBOOK PAGE · ${String(e.name).toUpperCase()}`, 2600); Audio.chime(7); syncScrapbookUi(); } }) : null; } catch { return null; } })();
// live 747s (planes.js): real Boeing 747s in the air right now fly over your part of World Drive; shoot one to tag it for +747
const planes = (() => { try { return PLN.LivePlanes ? new PLN.LivePlanes(scene, {
  npc: () => !!S.npcPlanes, live: () => !!S.livePlanes,
  onNear: p => hudMsg(`${p.desc.toUpperCase()} OVERHEAD · TAG IT FOR +747`, 2400),
  onFail: () => { if (!W.planeWarn) { W.planeWarn = 1; toast(S.npcPlanes ? "Couldn't reach the live flight feeds, so NPC 747s are flying instead." : "Couldn't reach the live flight feeds, so no 747s for now. Trying again in a couple of minutes.", 4200); } },
  onData: n => { if (!n && !W.planeNone) { W.planeNone = 1; toast(S.npcPlanes ? 'No real 747s in the air right now, so NPC ones are flying instead' : 'No 747s in the air right now', 2600); } },
}) : null; } catch { return null; } })();
// with Live and NPC 747s both off: little billboard prop planes and biplanes to shoot down instead (skyplanes.js)
const skyPlanes = (() => { try { return SKP.SkyPlanes ? new SKP.SkyPlanes(scene, {
  ground: (x, z) => world.heightAt(x, z),
  onKill: p => { try { wfx.boom(new THREE.Vector3(p.x, p.y, p.z), 3); } catch { } },
  trail: p => { try { const R = Math.random; wfx.smoke.add({ x: p.x, y: p.y, z: p.z, vx: (R() - 0.5) * 2, vy: 1.5, vz: (R() - 0.5) * 2, life: 2.6 + R(), s0: 2.5, s1: 9 + R() * 5, c0: [0.16, 0.15, 0.14, 0.75], c1: [0.3, 0.3, 0.3, 0], tile: 1 }); wfx.glow.add({ x: p.x, y: p.y, z: p.z, vx: 0, vy: 2, vz: 0, life: 0.35, s0: 3.5, s1: 1, c0: [1, 0.55, 0.15, 0.9], c1: [1, 0.2, 0.05, 0], tile: 3 }); } catch { } },
  onCrash: (p, gy) => { const wet = world.inWater(p.x, p.z); if (wet) { try { spray.bigSplash({ x: p.x, z: p.z, vx: 0, vz: 0 }, gy, 1.2); Audio.splash(false, 0.9); } catch { } } else { try { wfx.boom(new THREE.Vector3(p.x, gy + 1, p.z), 7); } catch { } } const d = Math.hypot(p.x - player.x, p.z - player.z); if (d < 300) camShake = Math.max(camShake, 0.4 * (1 - d / 300)); },
}) : null; } catch (e) { console.warn('[overpass] sky planes off:', e); return null; } })();
// balloons to pop (balloons.js), kept out of the boost rings
const balloons = (() => { try { return BAL.Balloons ? new BAL.Balloons(scene, world) : null; } catch { return null; } })();
if (balloons) {
  balloons.blocked = (x, y, z, r) => { for (const F of [skyRings, waterRings]) { const L = F && F.rings; if (!Array.isArray(L)) continue; for (const q of L) if (q.live && Math.hypot(q.x - x, q.y - y, q.z - z) < r) return true; } return false; };
  balloons.onPop = (b, pts, combo, by) => { W.score += pts; Audio.pop && Audio.pop(by === 'car' ? 1 : 0.8); hudMsg(b.gold ? `GOLD BALLOON · +${pts}` : combo > 1 ? `POP x${combo} · +${pts}` : `POP · +${pts}`, 900); if (b.gold) Audio.chime(9); };
}
const wings = (() => { try { return WNG.Wings ? new WNG.Wings() : null; } catch { return null; } })(); // fold-out flight wings (wings.js)
const weather = (() => { try { return WTH.Weather ? new WTH.Weather(scene, { onChange: d => { if (mode === 'world' && S.weather === 'real') toast(d, 3200); }, onThunder: v => { try { Audio.thunder(v); } catch { } } }) : null; } catch (e) { console.warn('[overpass] weather off:', e); return null; } })();
const buoys = safeNew(BUOY.Buoys, scene, world); // buoys on the water: drive into them for points
const deer = (() => { try { return DEER.Deer ? new DEER.Deer(scene, world) : null; } catch (e) { console.warn('[overpass] deer off:', e); return null; } })();
// billboard birds (flocks that sometimes swoop across the road) and squirrels (they dart across, and get flattened)
const birds = (() => { try { return new Birds(scene, world); } catch (e) { console.warn('[overpass] birds off:', e); return null; } })();
const squirrels = (() => { try { return new Squirrels(scene, world); } catch (e) { console.warn('[overpass] squirrels off:', e); return null; } })();
// sharks, whales, dolphins, squid, seals and penguins (sealife.js)
const seaLife = (() => { try { return new SeaLife(scene, world); } catch (e) { console.warn('[overpass] sea life off:', e); return null; } })(); // billboard deer in the countryside
try { buoys.onHit = (b, pts, combo, wy) => { hudMsg(combo > 1 ? `BUOY x${combo}` : 'BUOY', 900); Audio.chime(3 + Math.min(combo, 5) * 2); Audio.splash && Audio.splash(true); try { spray.burst({ x: b.x, z: b.z, vx: (player.vx || 0) * 0.4, vz: (player.vz || 0) * 0.4, speed: player.speed * 0.6 }, wy); } catch { } }; } catch { }
const net = new Net();
// Street lamps, traffic signals, stop/yield signs (lights.js). World calls lights.addTile / removeTile when map tiles load.
const lights = safeNew(LTS.LightSystem, world);
world.lights = lights;
// mailboxes at the kerb in front of houses: smash them for a burst of fluttering mail (mailboxes.js)
const mail = (() => { try { const m = new Mailboxes(scene, world); world.mail = m; return m; } catch (e) { console.warn('[overpass] mailboxes off:', e); return null; } })();
if (mail) mail.onSmash = (s, sp, by) => {
  const now = performance.now(); W.mailCombo = now - (W.mailT || 0) < 4000 ? (W.mailCombo || 0) + 1 : 1; W.mailT = now;
  hudMsg(W.mailCombo > 1 ? `MAILBOX x${W.mailCombo}` : 'MAILBOX', 900);
  try { Audio.bonk ? Audio.bonk(0.7 + Math.min(0.8, sp / 30)) : Audio.thud(0.4); Audio.pop && Audio.pop(0.5); } catch { }
  if (by === 'car') { camShake = Math.max(camShake, Math.min(0.18, 0.05 + sp * 0.004)); player.vx *= 0.97; player.vz *= 0.97; }
};
// wind turbines and old windmills (windmills.js): real mapped ones plus a few out in open country. 100 HP: crash or shoot them down
const winds = (() => { try { if (!WMS.Windmills) return null; const m = new WMS.Windmills(scene, world); m.mode = S.winds || 'all'; world.winds = m; return m; } catch (e) { console.warn('[overpass] windmills off:', e); return null; } })();
if (winds) {
  winds.onHit = (m, dmg, by) => { if (by === 'car') { try { Audio.thud(Math.min(1, dmg / 40)); } catch { } } };
  winds.onDown = (m, by) => { const pts = m.kind === 'turbine' ? 500 : 300; W.score += pts; hudMsg(`${m.kind === 'turbine' ? 'WIND TURBINE' : 'WINDMILL'} DOWN · +${pts}`, 2400); try { Audio.chime(9); } catch { } };
  winds.onLand = (m, x, y, z) => {
    const d = Math.hypot(x - player.x, z - player.z), k = m.kind === 'turbine' ? 1 : 0.6;
    try { Audio.boom(1.6 * k, Math.max(0.15, 1 - d / 900)); } catch { }
    if (d < 400) camShake = Math.max(camShake, 0.7 * k * (1 - d / 400));
    try { const R = Math.random, len = m.kind === 'turbine' ? m.hub : 14; for (let i = 0; i < 34; i++) { const u = R() * len, px = m.x + Math.sin(m.fallYaw) * u + (R() - 0.5) * 6, pz = m.z + Math.cos(m.fallYaw) * u + (R() - 0.5) * 6, gy = world.heightAt(px, pz); wfx.smoke.add({ x: px, y: gy + 1, z: pz, vx: (R() - 0.5) * 6, vy: 2 + R() * 4, vz: (R() - 0.5) * 6, life: 2.5 + R() * 2, s0: 3, s1: 10 + R() * 8, c0: [0.55, 0.5, 0.44, 0.7], c1: [0.6, 0.57, 0.52, 0], tile: 1, drag: 1.2 }); } } catch { }
  };
}
// Impact audio is handled directly in people.js, before puddle creation.
const pedestrians = safeNew(PPL.PedestrianSystem, scene, world, {
  getSoundVolume: () => clamp(Number(S.master) || 0, 0, 1) * clamp(Number(S.sfx) || 0, 0, 1)
});
try { pedestrians.onHit = (x, z) => { try { dropCash(x, z, 8 + Math.floor(Math.random() * 78)); } catch { } police.crime('ped'); hurt(3 + Math.min(4, Math.hypot(player.vx || 0, player.vz || 0) * 0.1)); }; } catch { } // a person dents the car a little
try { pedestrians.voice = (g, v) => Audio.scream ? Audio.scream(g, Math.max(0.4, v || 1)) : false; } catch { } // a man's or a woman's scream // running people over (or shooting them) is a crime
let pedestriansFailed = false;
function clearPedestrians() {
  try { pedestrians.clear(); }
  catch (e) { console.warn('[overpass] pedestrian cleanup failed:', e); }
}
function updatePedestrians(dt) {
  if (pedestriansFailed || mode !== 'world' || paused || W.spawning || W.sink || player.fly || ride?.riding) return;
  if (!tileReadyAt(player.x, player.z)) return;
  try { pedestrians.update(dt, player); }
  catch (e) {
    pedestriansFailed = true; clearPedestrians();
    console.error('[overpass] pedestrians disabled:', e);
  }
}

const spray = safeNew(SPRAY.WaterSpray, scene), wake = safeNew(SPRAY.WaterWake, scene);
const foam = (() => { try { return new WaterFoam(scene); } catch (e) { console.warn('[overpass] foam off:', e); return null; } })(); // hull foam, prop wash and white-water trail (foam.js)
try { // boats: smoke when hurt, blow up and sink, splash when rammed (boats.js)
  boats.fx = {
    smoke: (x, y, z, dark) => smokePuff(x, y, z, (Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.8, dark ? '#1d1d1d' : '#6f6f6f'),
    boom: (x, y, z, size) => { blast(x, y, z, size); try { wfx && wfx.boom(new THREE.Vector3(x, y, z), size); } catch { } },
    splash: (x, z, wy, k) => { try { spray.burst({ x, z, speed: 8 + 30 * k, vx: 0, vz: 0 }, wy); } catch { } },
    onSink: (b, pts) => { W.score += pts; police.crime('killCar'); hudMsg(`${b.type.name.toUpperCase()} SUNK · +${pts}`, 2200); Audio.chime(8); },
  };
} catch { }
spray.onLand = (x, y, z) => wake.drop(x, y, z); // droplets falling back leave little rings
const lens = (() => { try { return new LensFx(); } catch { return null; } })();
// a big splash: rings racing out across the water, and water on the lens if the camera's close
spray.onBig = (x, wy, z, k) => {
  try { wake.ring(x, wy, z, k); } catch { }
  try { if (lens && !vr.presenting && !(W.camUnderD > 0)) { const d = Math.hypot(camera.position.x - x, camera.position.y - wy, camera.position.z - z); if (d < 24) lens.splash(Math.min(1, k * (1.1 - d / 24) + 0.1)); } } catch { }
};
const nitroFx = safeNew(FX.NitroFlames), speedFx = safeNew(FX.SpeedLines, document.getElementById('hud'));
BS('6 ambient traffic');
// ---------- ambient traffic ----------
// AI cars drive along the real mapped roads, but only exist around the players:
//  - they appear out of sight: never close to any player, never in front of one, and they fade in so nothing pops
//  - once every player is far away they fade out and are removed
//  - they carry on through junctions, keep a gap to the car in front, brake for players, and are solid
const TRAFFIC_MAX = 14, TRAFFIC_MAX_LOW = 8;
const TRAFFIC_NEAR = 140;       // never appear closer than this to any player
const TRAFFIC_FRONT = 300;      // ...nor in front of a player (front half) closer than this
const TRAFFIC_CONE = 460;       // ...nor straight ahead of a player (within ~53 degrees) closer than this
const TRAFFIC_SPAWN_MAX = 480;  // appear no farther than this from you
const TRAFFIC_FAR = 560;        // farther than this from every player and a car fades out
const TRAFFIC_FADE_IN = 1.8, TRAFFIC_FADE_OUT = 1.4;
const TRAFFIC_COLORS = ['#d64b42', '#3c83bd', '#d6d0c3', '#d1a33e', '#4c8b63', '#77717e', '#e07b39', '#2d3a4a'];
const TRAFFIC_MODELS = ['coupe', 'hatch', 'pickup', 'van', 'muscle', 'rally', 'roadster'];
const TRAFFIC_FAST = new Set(['motorway', 'trunk', 'primary', 'motorway_link', 'trunk_link']);
const TRAFFIC_MID = new Set(['secondary', 'tertiary', 'primary_link', 'secondary_link', 'tertiary_link']);
function trafficCruise(seg) {
  const r = Math.random();
  return TRAFFIC_FAST.has(seg.type) ? 14 + r * 8 : TRAFFIC_MID.has(seg.type) ? 10 + r * 6 : 6 + r * 5;
}
function trafficRoad(s) { return s && !s.walk && s.type !== 'track'; }
function setTrafficSeg(a, seg, dir) {
  const dx = seg.x1 - seg.x0, dz = seg.z1 - seg.z0, len = Math.hypot(dx, dz) || 1;
  a.seg = seg; a.dir = dir; a.len = len; a.dx = dx / len * dir; a.dz = dz / len * dir; a.lane = Math.min(1.7, seg.hw * 0.32);
}
// you and every other player in the session
function trafficPlayers() {
  const a = [{ x: player.x, z: player.z, yaw: player.yaw, vx: player.vx || 0, vz: player.vz || 0, y: player.y || 0 }];
  for (const [id, r] of W.remotes) { if (net.players.get(id)?.rd) continue; a.push({ x: r.x, z: r.z, yaw: r.yaw || 0, vx: 0, vz: 0, y: r.car.y || 0 }); } // passengers ride inside someone's car
  return a;
}
// could a car appear at (x, z) without any player watching it arrive, or driving into it?
function trafficSafeSpot(x, z, pl) {
  for (const p of pl) {
    const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d < TRAFFIC_NEAR) return false;
    let f = (dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw)) / d;       // ahead of where the car points...
    const sp = Math.hypot(p.vx, p.vz); if (sp > 4) f = Math.max(f, (dx * p.vx + dz * p.vz) / (d * sp)); // ...or where it is actually going (reversing, sliding)
    if (d < TRAFFIC_FRONT && f > 0) return false;
    if (d < TRAFFIC_CONE && f > 0.6) return false;
  }
  return true;
}
// every traffic car gets its own copy of the materials so it can fade by itself
function trafficFadePrep(car) {
  const map = new Map();
  car.mesh.traverse(o => {
    if (!o.isMesh) return; o.castShadow = false;
    const swap = m => { let c = map.get(m); if (!c) { c = m.clone(); trackCarMat(c); c.userData.opq = m.opacity; c.userData.tr = m.transparent; c.transparent = true; c.opacity = 0; map.set(m, c); } return c; };
    o.material = Array.isArray(o.material) ? o.material.map(swap) : swap(o.material);
  });
  car.fadeMats = [...map.values()]; car.fadeAlpha = 0;
}
function trafficSetAlpha(car, al) {
  if (Math.abs(al - car.fadeAlpha) < 0.004 && al > 0 && al < 1) return; car.fadeAlpha = al;
  for (const m of car.fadeMats) {
    m.opacity = m.userData.opq * al;
    const tr = al >= 0.999 ? m.userData.tr : true; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; }
  }
  car.mesh.visible = al > 0.01;
}
// a 2D billboard person (the same crowd people as the grandstands and boats) sitting in each traffic car's driver seat
function trafficDriver(car) {
  try {
    const A = PPL.crowdAtlas && PPL.crowdAtlas(); if (!A) return;
    const cfg = cockpitFor(car.mesh.userData.model), n = PPL.CROWD_POSES || 8, k = ((Math.random() * A.designs.length) | 0) * n + 3;
    const map = A.tex.clone(); map.repeat.set(1 / A.cols, 1 / A.rows); map.offset.set((k % A.cols) / A.cols, 1 - (Math.floor(k / A.cols) + 1) / A.rows); map.needsUpdate = true;
    const m = new THREE.SpriteMaterial({ map, alphaTest: 0.5, transparent: true, opacity: 0, fog: true }); m.userData.opq = 1; m.userData.tr = false;
    const sp = new THREE.Sprite(m), H = 2.0; sp.name = 'npc-driver'; sp.center.set(0.5, 0.06); sp.scale.set(H, H, 1); sp.position.set(cfg.eye[0], cfg.eye[1] - 0.61 * H, cfg.eye[2]); car.mesh.add(sp);
    car.fadeMats.push(m); car.drvMap = map;
  } catch { }
}
function removeTraffic(i) {
  const a = W.traffic[i]; scene.remove(a.car.mesh); if (a.car.drvMap) a.car.drvMap.dispose();
  a.car.mesh.traverse(o => { if (o.isMesh && o.geometry) o.geometry.dispose(); }); for (const m of a.car.fadeMats || []) m.dispose();
  W.traffic.splice(i, 1);
}
function clearTraffic() { while (W.traffic.length) removeTraffic(W.traffic.length - 1); W.trafficSpawn = 0; }
function spawnTraffic(pl) {
  if (W.traffic.length >= (S.quality === 'high' ? TRAFFIC_MAX : TRAFFIC_MAX_LOW)) return;
  const ci = Math.floor(player.x / 24), cj = Math.floor(player.z / 24), n = Math.ceil(TRAFFIC_SPAWN_MAX / 24) + 1, seen = new Set(), cand = [];
  for (let i = ci - n; i <= ci + n; i++) for (let j = cj - n; j <= cj + n; j++) for (const s of (world.roadCells.get(i + ',' + j) || [])) {
    if (seen.has(s)) continue; seen.add(s);
    if (!trafficRoad(s) || Math.hypot(s.x1 - s.x0, s.z1 - s.z0) < 4) continue;
    const mx = (s.x0 + s.x1) / 2, mz = (s.z0 + s.z1) / 2, d = Math.hypot(mx - player.x, mz - player.z);
    if (d < TRAFFIC_NEAR - 30 || d > TRAFFIC_SPAWN_MAX + 30) continue;
    if (!s.bridge && world.water.inside(mx, mz)) continue;
    cand.push(s);
  }
  for (let tries = 0; tries < 14 && cand.length; tries++) {
    const seg = cand[Math.floor(Math.random() * cand.length)], len = Math.hypot(seg.x1 - seg.x0, seg.z1 - seg.z0); let d0 = len * (0.1 + Math.random() * 0.8);
    let dir = Math.random() < 0.5 ? 1 : -1;
    const k = dir > 0 ? d0 / len : 1 - d0 / len, x = seg.x0 + (seg.x1 - seg.x0) * k, z = seg.z0 + (seg.z1 - seg.z0) * k;
    const dp = Math.hypot(x - player.x, z - player.z); if (dp > TRAFFIC_SPAWN_MAX || !tileReadyAt(x, z)) continue;
    if (!trafficSafeSpot(x, z, pl)) continue;                                           // out of sight of everybody, nowhere near anybody's path
    if (W.traffic.some(t => Math.hypot(t.car.x - x, t.car.z - z) < 28)) continue;       // don't stack cars on top of each other
    if (dp < 260) { const tx = (seg.x1 - seg.x0) / len * dir, tz = (seg.z1 - seg.z0) / len * dir; if (tx * (player.x - x) + tz * (player.z - z) > 0.7 * dp) { dir = -dir; d0 = len - d0; } } // flip direction but stay on the very same spot // not driving straight at you
    // now and then, a plain white van with cocaine in the back (only those are white: other vans never are)
    const drug = W.traffic.filter(t => t.drug).length < DRUG_VAN_MAX && (W.forceDrug || Math.random() < DRUG_VAN_P), model = drug ? 'van' : TRAFFIC_MODELS[Math.floor(Math.random() * TRAFFIC_MODELS.length)];
    const cols = model === 'van' ? TRAFFIC_COLORS.filter(c => c !== '#d6d0c3') : TRAFFIC_COLORS;
    const car = new Car(drug ? '#f4f4f2' : cols[Math.floor(Math.random() * cols.length)], model);
    const cargo = drug ? vanCargo(car.mesh, 4 + Math.floor(Math.random() * 4)) : null;
    trafficFadePrep(car); trafficDriver(car); car.lamps = addLampGlows(car);
    const a = { car, d: d0, speed: 0, cruise: trafficCruise(seg), laneCur: 0, py: null, alpha: 0, fade: 1, stuck: 0 }; setTrafficSeg(a, seg, dir); if (cargo) { a.drug = cargo; cargo.a = a; a.hp = VAN_HP; }
    a.speed = a.cruise * 0.8; a.laneCur = a.lane; car.yaw = Math.atan2(a.dx, a.dz); car.pitch = 0; car.roll = 0; car.y = seg.bridge ? seg.y0 : world.heightAt(x, z);
    car.x = x; car.z = z; car.sync(0); trafficSetAlpha(car, 0); scene.add(car.mesh); W.traffic.push(a); return;
  }
}
// pick the road to continue onto at the end of the current segment (null = dead end / unloaded map)
function trafficNext(a) {
  const s = a.seg, ex = a.dir > 0 ? s.x1 : s.x0, ez = a.dir > 0 ? s.z1 : s.z0, opts = [];
  for (const o of world.nearbySegs(ex, ez)) {
    if (o === s || !trafficRoad(o)) continue;
    let nd;
    if (Math.hypot(o.x0 - ex, o.z0 - ez) < 1.5) nd = 1; else if (Math.hypot(o.x1 - ex, o.z1 - ez) < 1.5) nd = -1; else continue;
    const dx = (o.x1 - o.x0) * nd, dz = (o.z1 - o.z0) * nd, l = Math.hypot(dx, dz); if (l < 0.5) continue;
    const dot = (dx * a.dx + dz * a.dz) / l; if (dot < -0.3) continue; // no hairpins
    opts.push({ o, nd, dot, w: 0.15 + dot + 0.3 });
  }
  if (!opts.length) return null;
  let tot = 0; for (const p of opts) tot += p.w; let r = Math.random() * tot;
  for (const p of opts) { r -= p.w; if (r <= 0) return p; }
  return opts[opts.length - 1];
}
BS('7 hitting traffic');
// ---- hitting traffic: the car takes damage, pulls over onto the shoulder, stops and flashes its hazards ----
const NPC_HP = 60;
// a driver shrugs off a knock or two and carries on; the third hit (or one really big one) and they pull over
function npcHit(a, closing) {
  const now = performance.now(); if (a.hitAt && now - a.hitAt < 700) { a.hp = (a.hp ?? NPC_HP) - Math.max(0, Math.min(20, (closing - 3) * 0.5)); if (a.drug) vanHurt(a); return; } // the same scrape still going
  a.hitAt = now; a.hits = (a.hits || 0) + 1;
  a.hp = (a.hp ?? NPC_HP) - Math.max(2, Math.min(50, (closing - 3) * 1.6));
  if (a.drug) { vanHurt(a); return; } // (a cocaine van only stops when it's wrecked)
  if (!a.pull && a.hits < 3 && a.hp > NPC_HP * 0.35) { a.shaken = 1.2; return; } // a wobble and a brake-tap, then on their way
  if (!a.pull) { a.pull = true; a.hazT = 0; a.hazMats = a.car.fadeMats.filter(m => m.emissive && m.emissive.r > 0.5 && m.emissive.g < 0.3 && m.emissive.b < 0.3); }
}
function updateTraffic(dt) {
  if (mode !== 'world' || paused || W.spawning || player.fly) return;
  dt = Math.min(dt, 0.05);
  const pl = trafficPlayers();
  W.trafficSpawn -= dt;
  if (W.trafficSpawn <= 0 && world.roadCells.size && tileReadyAt(player.x, player.z)) { W.trafficSpawn = 0.7; spawnTraffic(pl); }
  for (let i = W.traffic.length - 1; i >= 0; i--) {
    const a = W.traffic[i], car = a.car;
    // the closest player decides whether this car is still wanted: nobody around, it fades out; somebody back in range, it fades back in
    let near = 1e9; for (const p of pl) near = Math.min(near, Math.hypot(car.x - p.x, car.z - p.z));
    if (a.stuck > 30 && near > 200) a.doomed = true;                  // jammed for good: let it go
    if (a.fade > 0 && (near > TRAFFIC_FAR || a.doomed) && !a.hold) a.fade = -1;
    else if (a.fade < 0 && !a.doomed && near < TRAFFIC_FAR * 0.9) a.fade = 1;
    a.alpha = Math.max(0, Math.min(1, a.alpha + a.fade * dt / (a.fade > 0 ? TRAFFIC_FADE_IN : TRAFFIC_FADE_OUT)));
    if (a.fade < 0 && a.alpha <= 0) { removeTraffic(i); continue; }
    trafficSetAlpha(car, a.alpha); car.lamps.visible = (W.lamp || 0) > 0.05 && a.alpha > 0.6;
    // brake for whatever is in front: other cars heading the same way, any player, or a red / stoppable yellow signal
    let target = a.cruise;
    const reach = 10 + a.speed * 0.9;
    const look = (ox, oz, oy, latMax = 2.4) => {
      const rx = ox - car.x, rz = oz - car.z, f = rx * a.dx + rz * a.dz, lat = Math.abs(rx * a.dz - rz * a.dx);
      if (f > 0.3 && f < reach && lat < latMax && Math.abs(oy - car.y) < 3) target = Math.min(target, f < 6.5 ? 0 : (f - 6.5) / (reach - 6.5) * a.cruise);
    };
    for (const p of pl) look(p.x, p.z, p.y);
    // people on foot (you, and friends walking about): drivers give them a wider berth and stop well short
    if (foot) look(foot.x, foot.z, foot.y, 3.4);
    if (ownCar) look(ownCar.x, ownCar.z, ownCar.y); for (const d of dumped) look(d.x, d.z, d.y);
    for (const [, r] of W.remotes) if (r.walker) look(r.walker.x, r.walker.z, r.walker.y, 3.4);
    for (const b of W.traffic) if (b !== a && b.dx * a.dx + b.dz * a.dz > 0.3) look(b.car.x, b.car.z, b.car.y, b.pull ? 1.3 : 2.4);
    try {
      const stopD = a.drug ? null : lights.signalStop && lights.signalStop(car.x, car.z, a.dx, a.dz, reach + 8, a.speed);
      if (stopD != null) target = Math.min(target, stopD < 6.5 ? 0 : (stopD - 6.5) / Math.max(0.01, reach - 6.5) * a.cruise);
    } catch (_) { /* lights optional */ }
    if (a.pull) { // hit: ease to a stop, no matter what
      target = 0; a.speed += (0 - a.speed) * Math.min(1, dt * 2.2); if (a.speed < 0.25) a.speed = 0;
      a.hazT += dt; const on = (a.hazT * 2.6) % 1 < 0.5; for (const m of a.hazMats || []) m.emissiveIntensity = on ? 2.8 : 0.15;
      if ((a.hp ?? NPC_HP) < (a.drug ? VAN_STOP_HP + 5 : NPC_HP * 0.4) && (a.smokeT = (a.smokeT || 0) - dt) <= 0) { a.smokeT = 0.14; smokePuff(car.x + Math.sin(car.yaw) * 1.7, (car.y || 0) + 1.1, car.z + Math.cos(car.yaw) * 1.7, (Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.8, (a.hp ?? NPC_HP) < NPC_HP * 0.15 ? '#222' : '#777'); }
    } else if (a.shaken > 0) { a.shaken -= dt; a.speed += (Math.min(target, a.cruise * 0.5) - a.speed) * Math.min(1, dt * 3); // shaken after a knock: slows, then carries on
    } else if (a.yieldT > 0) { a.yieldT -= dt; a.speed += (0 - a.speed) * Math.min(1, dt * 3); } // pulling over for a police car
    else a.speed += (target - a.speed) * Math.min(1, dt * (target < a.speed ? 4 : 1.2));
    if (a.hold) { a.speed = 0; target = 0; } // (being robbed)
    a.stuck = a.speed < 0.4 && !a.hold ? a.stuck + dt : 0;
    a.d += a.speed * dt;
    while (a.d >= a.len) {
      const over = a.d - a.len, nx = trafficNext(a);
      if (nx) { a.speed *= 0.65 + 0.35 * Math.max(0, nx.dot); setTrafficSeg(a, nx.o, nx.nd); a.cruise = trafficCruise(nx.o); a.d = over; }
      else if (near > 90) { a.doomed = true; a.fade = -1; a.d = a.len - 0.01; a.speed = Math.min(a.speed, 3); break; } // end of the mapped road out of sight: fade away
      else { setTrafficSeg(a, a.seg, -a.dir); a.d = Math.min(over, a.len - 0.01); a.speed *= 0.5; } // dead end right next to you: turn around
    }
    const s = a.seg, sx = a.dir > 0 ? s.x0 : s.x1, sz = a.dir > 0 ? s.z0 : s.z1;
    const laneT = a.pull || a.yieldT > 0 ? Math.min(a.lane + 6, Math.max(a.lane + 2.2, a.seg.hw + 0.8)) : a.lane;
    a.laneCur += (laneT - a.laneCur) * Math.min(1, dt * (a.pull ? 1.2 : 3));
    // laneCur > 0 = the near-side lane: the driver's right-hand side, or the left in countries that drive on the left
    const sd = W.lht ? -1 : 1, lc = a.laneCur * sd;
    const x = sx + a.dx * a.d - a.dz * lc, z = sz + a.dz * a.d + a.dx * lc, q = a.d / a.len, k = a.dir > 0 ? q : 1 - q;
    const y = s.bridge ? s.y0 + (s.y1 - s.y0) * k : world.heightAt(x, z);
    const ty = Math.atan2(a.dx, a.dz) - sd * (a.pull ? Math.max(-0.3, Math.min(0.3, (laneT - a.laneCur) * 0.18)) * Math.min(1, a.speed / 4) : 0); let diff = ty - car.yaw; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    car.yaw += diff * Math.min(1, dt * 6); car.steer += (Math.max(-0.6, Math.min(0.6, diff * 2)) - car.steer) * Math.min(1, dt * 8);
    if (a.py != null) { const step = a.speed * dt; if (step > 0.02) car.pitch += (Math.max(-0.5, Math.min(0.5, -Math.atan2(y - a.py, step))) - car.pitch) * Math.min(1, dt * 6); }
    a.py = y; car.x = x; car.z = z; car.y = y; car.vx = Math.sin(car.yaw) * a.speed; car.vz = Math.cos(car.yaw) * a.speed;
    car.sync(dt, a.speed, 0);
    // solid for you
    const px = player.x - x, pz = player.z - z, pd = Math.hypot(px, pz);
    if (!ride?.riding && pd < 3.2 && pd > 0.01 && (player.y || 0) - y < 1.55 && (player.y || 0) - y > -2.5) { // above its roof (a stunt jump) you sail over
      const nx = px / pd, nz = pz / pd, closing = -((player.vx - car.vx) * nx + (player.vz - car.vz) * nz); player.x += nx * (3.2 - pd); player.z += nz * (3.2 - pd);
      const hit = player.bump(nx, nz, 0.3); if (hit > 3) { Audio.thud(hit / 8); camShake = Math.max(camShake, Math.min(0.5, hit * 0.03)); } crashDamage(Math.max(0, closing), 0.8);
      if (closing > 1.5) npcHit(a, closing);
      if (closing > 6 && !a.crimed) { a.crimed = true; police.crime('ram'); }
      a.speed *= 0.6; player.sync(0);
    }
    // you on foot: a car that does catch you knocks you flying
    if (foot) footCarHit(x, z, y, car.yaw, a.speed, 1.15, 2.45, () => { a.speed *= 0.3; a.shaken = 2; });
    // other players ramming a traffic car stop it too (traffic is simulated on each player's own screen)
    for (const [rid, r] of W.remotes) {
      if (net.players.get(rid)?.rd) continue; // a passenger: their hidden car sits inside the driver's
      const rx = r.x - x, rz = r.z - z, rd = Math.hypot(rx, rz); if (rd >= 3.4 || rd < 0.01 || Math.abs((r.car.y || 0) - y) > 2.5) continue;
      const rsp = net.players.get(rid)?.speed || 0, rcx = Math.sin(r.yaw) * rsp, rcz = Math.cos(r.yaw) * rsp;
      const rc = -((rcx - car.vx) * (rx / rd) + (rcz - car.vz) * (rz / rd)); if (rc > 1.5) npcHit(a, rc);
    }
  }
}

let mode = 'menu', paused = false, track = null, race = null, level = null, attract = null;
// your own screen layout (Settings › Screen layout; the editor is editLayout() further down)
const uiLay = new UiLayout({ toast: (m, ms) => toast(m, ms), touch: () => matchMedia('(pointer:coarse)').matches && !document.body.classList.contains('pad'), onFoot: () => !!foot });
try { uiLay.apply(); } catch { }
let vdEff = S.viewDist; // draw distance in use right now (the Auto setting can pull it in below S.viewDist)
let camShake = 0, camAngle = 0, finishTimer = 0, lastCount = -1, goTimer = 0;
const W = { lamp: 0, spawning: false, spawnT: 0, score: 0, dist: 0, orbs: [], streetT: 0, street: '', remotes: new Map(), traffic: [], trafficSpawn: 0, combo: 0, comboT: 0 };

BS('8 screens');
// ---------- screens ----------
function show(id) {
  if (id === 'levels' && W.hubBrief) { W.hubBrief = false; paused = false; id = 'none'; } // (back out of a race you drove up to)
  else if (id === 'levels') { try { Audio.init(); Audio.setMusic(S.music); } catch { } startMichigan(); return; } // Story Mode: straight into Michigan
  $$('[data-screen]').forEach(s => s.hidden = s.id !== 's-' + id);
  if (id === 'levels') buildLevels();
  if (id === 'mp') { $('#mpName').value = S.name; fillMpMaps(); fillRelay(); }
  if ((id === 'mp') !== (screen === 'mp')) { if (id === 'mp') lobby.start(); else lobby.stop(); }
  if (id === 'maps') renderMaps();
  screen = id;
}
let screen = 'menu';
$$('[data-go]').forEach(b => b.addEventListener('click', () => { Audio.click(); show(b.dataset.go); }));

BS('9 toasts / messages');
// ---------- toasts / messages ----------
function toast(msg, ms = 2600, cls = '') {
  try { if (phoneOS && !/^💬/.test(msg)) phoneOS.notify(msg, false); } catch { } if (vr.presenting && performance.now() > vrMsg.until) { vrMsg.text = msg.toUpperCase().slice(0, 40); vrMsg.until = performance.now() + Math.min(ms, 2500); } const t = document.createElement('div'); t.className = 'toast' + (cls ? ' ' + cls : ''); t.textContent = msg; $('#toasts').append(t); setTimeout(() => t.remove(), ms); }
let msgTimer = 0;
const vrMsg = { text: '', until: 0 };
function hudMsg(text, ms = 1600) { vrMsg.text = text; vrMsg.until = performance.now() + ms; const m = $('#hMsg'); m.textContent = text; m.classList.add('show'); clearTimeout(msgTimer); msgTimer = setTimeout(() => m.classList.remove('show'), ms); }

BS('10 garage / settings / controls');
// ---------- garage / settings / controls (rendered in menu + pause) ----------
BS('11 custom looks');
// ---------- custom looks: your own 3D model + picture paint (kept for this visit, shared in multiplayer) ----------
const looks = { glb: null, skin: null, wheel: null };
// custom wheels: your own wheel model on all four (free; set up in Garage > Custom)
idbGet('wheel').then(a => { if (a && a.data) { looks.wheel = a; net.setAsset('wh', a); renderGarage(); } }).catch(() => { });
const cleanWheelM = m => ({ ...m, sz: Math.max(0.5, Math.min(1.8, +m.sz || 1)), wd: Math.max(0.4, Math.min(2.5, +m.wd || 1)), axle: ['auto', 'x', 'y', 'z'].includes(m.axle) ? m.axle : 'auto', flip: !!m.flip });
Promise.all([idbGet('glb'), idbGet('skin')]).then(([g, k]) => { if (g && g.data) looks.glb = g; if (k && k.data) looks.skin = k; net.mine.glb = looks.glb; net.mine.skin = looks.skin; renderGarage(); });
const fmtBytes = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
BS('12 car lights editor');
// ---------- car lights editor (headlights, taillights, underglow) ----------
// the underglow's ground pool sits on whatever the car is on: the road's raised surface, a bridge deck or the water
setGlowSurface((x, z, y) => {
  if (mode !== 'world' || modelWorld) return null;
  const h = world.heightAt(x, z);
  if (y > h + 1) return y + 0.12; // a bridge deck (or just above one)
  if (!world.frozen && world.water.inside(x, z)) return Math.max(y, world.elev.at(x, z) - 0.25) + 0.3;
  if (world.onRoad(x, z, 1)) return Math.max(y, h) + 0.24;
  return null;
});
let myLights = loadLights(); // headlights / taillights / underglow, edited in the garage workshop
net.setLights(myLights);
document.head.appendChild(Object.assign(document.createElement('style'), { textContent: '.ltsw{width:34px;height:34px;border-radius:50%;border:2px solid rgba(255,255,255,.25);padding:0;cursor:pointer;touch-action:manipulation}.ltsw.on{border-color:#fff;box-shadow:0 0 0 3px rgba(255,255,255,.3)}.lt-row{display:flex;align-items:center;gap:8px;margin-top:8px}.lt-row>span{flex:1;opacity:.85}.lt-row>em{min-width:3.4em;text-align:center;font-style:normal;opacity:.7;font-variant-numeric:tabular-nums}.lt-row button{width:44px;height:40px;border:0;border-radius:10px;background:rgba(255,255,255,.12);color:inherit;font:inherit;font-weight:800;font-size:18px;cursor:pointer;touch-action:manipulation}.lt-sws{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}' }));
const LT_ROWS = {
  h: [['dx', 'Spacing', 0.04, -1, 1, v => (v >= 0 ? '+' : '') + v.toFixed(2)], ['dy', 'Height', 0.04, -1, 1, v => (v >= 0 ? '+' : '') + v.toFixed(2)], ['dz', 'Forward / back', 0.04, -1, 1, v => (v >= 0 ? '+' : '') + v.toFixed(2)], ['s', 'Size', 0.1, 0.4, 2.5, v => v.toFixed(1) + '×']],
  t: [['dx', 'Spacing', 0.04, -1, 1, v => (v >= 0 ? '+' : '') + v.toFixed(2)], ['dy', 'Height', 0.04, -1, 1, v => (v >= 0 ? '+' : '') + v.toFixed(2)], ['dz', 'Forward / back', 0.04, -1, 1, v => (v >= 0 ? '+' : '') + v.toFixed(2)], ['s', 'Size', 0.1, 0.4, 2.5, v => v.toFixed(1) + '×']],
  u: [['a', 'Brightness', 0.1, 0.2, 2, v => v.toFixed(1) + '×'], ['s', 'Size', 0.1, 0.5, 1.6, v => v.toFixed(1) + '×']],
};
const LT_NAMES = { h: ['Headlights', 'H'], t: ['Taillights', 'T'], u: ['Underglow', 'U'] };
BS('13 nitrous');
// ---------- nitrous: flame colour + power upgrades, bought in your garage workshop ----------
const NITRO_KEY = 'osm.nitro.v1', NITRO_MAX = 5, nitroCost = l => 2500 * (l + 1);
const nitroTopOf = l => 1.28 + 0.07 * l, nitroPushOf = l => 1.6 + 0.15 * l;
// the second booster: a big thruster on the back that doubles what nitrous adds (and burns it 1.5x as fast). Placement is yours.
const B2_COST = 6000, B2_RANGE = { dx: [-0.9, 0.9, 0.05, 'Side to side'], dy: [-0.6, 1.2, 0.05, 'Height'], dz: [-1.2, 1.6, 0.05, 'Forward / back'], s: [0.6, 1.6, 0.05, 'Size'], tilt: [-20, 20, 1, 'Tilt'] };
function cleanB2(v) { v = v && typeof v === 'object' ? v : {}; const o = { own: !!v.own, on: v.on !== false }; for (const k in B2_RANGE) { const [a, b] = B2_RANGE[k], d = k === 's' ? 1 : 0; o[k] = Math.max(a, Math.min(b, isFinite(+v[k]) ? +v[k] : d)); } return o; }
const b2Active = () => myNitro.b2.own && myNitro.b2.on;
const b2Cfg = () => b2Active() ? { dx: myNitro.b2.dx, dy: myNitro.b2.dy, dz: myNitro.b2.dz, s: myNitro.b2.s, tilt: myNitro.b2.tilt } : null;
let myNitro = (() => { try { const v = JSON.parse(localStorage.getItem(NITRO_KEY) || 'null') || {}; return { c: FX.nitroColor ? FX.nitroColor(v.c).id : 'blue', lvl: Math.max(0, Math.min(NITRO_MAX, v.lvl | 0)), b2: cleanB2(v.b2) }; } catch { return { c: 'blue', lvl: 0, b2: cleanB2(null) }; } })();
const saveNitro = () => { try { localStorage.setItem(NITRO_KEY, JSON.stringify(myNitro)); } catch { } };
try { nitroFx.setColor && nitroFx.setColor(myNitro.c); } catch { }
function nitroHtml() {
  const b = myNitro.b2, cols = FX.NITRO_COLORS || [], l = myNitro.lvl, full = l >= NITRO_MAX, cost = nitroCost(l), pct = v => Math.round((v - 1) * 100);
  const sw = cols.map(c => `<button class="nsw ${c.id === myNitro.c ? 'on' : ''}" data-nitro-color="${c.id}" aria-label="${c.name} flames" style="background:${c.rainbow ? 'linear-gradient(90deg,#ff4d4d,#ffd84d,#4dff88,#4dc3ff,#b04dff)' : `radial-gradient(ellipse at 20% 50%, ${c.core} 0 14%, ${c.mid} 38%, ${c.outer} 72%, #0c0d12 100%)`}"><span>${c.name}</span></button>`).join('');
  const pips = Array.from({ length: NITRO_MAX }, (_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('');
  return `<div class="gsec"><h4>Flame colour</h4><div class="nsws">${sw}</div><p class="note">Tap a colour to light up the flames and see it on your car.</p></div>
    <div class="gsec"><h4>Nitrous power <small>Level ${l} of ${NITRO_MAX}</small></h4><div class="npips">${pips}</div>
    <p class="note">Boost: +${pct(nitroTopOf(l))}% top speed, ${nitroPushOf(l).toFixed(2)}× acceleration${full ? '' : `. Next level: +${pct(nitroTopOf(l + 1))}%, ${nitroPushOf(l + 1).toFixed(2)}×`}</p>
    <div class="av-actions"><button class="ghost" data-nitro-up ${full ? 'disabled' : ''}>${full ? 'Fully upgraded' : `Upgrade · ${cost.toLocaleString()} pts`}</button></div>
    <p class="note">You have ${(wallet() | 0).toLocaleString()} points. Upgrades work in World Drive and multiplayer.</p></div>
    <div class="gsec"><h4>Second booster <small>${b.own ? (b.on ? 'fitted' : 'switched off') : 'not fitted'}</small></h4>
    <p class="note">A big thruster on the back of your car. With it, nitrous gives twice the extra speed and twice the extra kick (now +${pct(1 + (nitroTopOf(l) - 1) * 2)}% top speed, ${(1 + (nitroPushOf(l) - 1) * 2).toFixed(2)}× acceleration), but burns through it 1.5× as fast.</p>
    ${b.own ? `<div class="av-actions"><button class="ghost sm" data-b2-on aria-pressed="${b.on}">${b.on ? 'Booster on · turn off' : 'Booster off · turn on'}</button><button class="ghost sm" data-b2-fire>Fire it</button><button class="ghost sm" data-b2-reset>Reset position</button></div>
      ${Object.entries(B2_RANGE).map(([k, [a, z, st, name]]) => `<div class="lt-row"><span>${name}</span><input type="range" min="${a}" max="${z}" step="${st}" value="${b[k]}" data-b2="${k}" aria-label="${name}" style="flex:2"><b data-b2l="${k}">${k === 'tilt' ? b[k] + '°' : k === 's' ? b[k].toFixed(2) + '×' : (b[k] >= 0 ? '+' : '') + b[k].toFixed(2) + ' m'}</b></div>`).join('')}
      <p class="note">Drag the sliders to move it around; the flame fires so you can see where it points.</p>`
      : `<div class="av-actions"><button class="ghost" data-b2-buy>Fit second booster · ${B2_COST.toLocaleString()} pts</button></div>`}</div>`;
}
function bindNitro(el) {
  el.querySelectorAll('[data-nitro-color]').forEach(b => b.onclick = () => { myNitro.c = b.dataset.nitroColor; saveNitro(); try { nitroFx.setColor(myNitro.c); nitroFx.showOff(1.8); } catch { } Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-nitro-up]').forEach(b => b.onclick = () => {
    if (!(garage && garage.shop)) { toast('Upgrades are done inside your garage'); return; }
    const l = myNitro.lvl; if (l >= NITRO_MAX) return; const cost = nitroCost(l);
    if (wallet() < cost) { toast(`This upgrade costs ${cost.toLocaleString()} points. You have ${(wallet() | 0).toLocaleString()}.`, 3000); return; }
    pay(cost); myNitro.lvl = l + 1; saveNitro(); Audio.chime(5); hudMsg(`NITROUS LEVEL ${myNitro.lvl} · −${cost.toLocaleString()}`, 1800); try { nitroFx.showOff(1.8); } catch { } renderGarage();
  });
  const fire = () => { try { nitroFx.setBooster(b2Cfg()); nitroFx.showOff(1.8); } catch { } };
  el.querySelectorAll('[data-b2-buy]').forEach(b => b.onclick = () => {
    if (!(garage && garage.shop)) { toast('The booster is fitted inside your garage'); return; }
    if (wallet() < B2_COST) { toast(`The second booster costs ${B2_COST.toLocaleString()} points. You have ${(wallet() | 0).toLocaleString()}.`, 3000); return; }
    pay(B2_COST); myNitro.b2.own = true; myNitro.b2.on = true; saveNitro(); Audio.chime(7); hudMsg(`SECOND BOOSTER FITTED · −${B2_COST.toLocaleString()}`, 2000); fire(); renderGarage();
  });
  el.querySelectorAll('[data-b2-on]').forEach(b => b.onclick = () => { myNitro.b2.on = !myNitro.b2.on; saveNitro(); Audio.click(); fire(); renderGarage(); });
  el.querySelectorAll('[data-b2-fire]').forEach(b => b.onclick = () => { Audio.click(); fire(); });
  el.querySelectorAll('[data-b2-reset]').forEach(b => b.onclick = () => { const o = myNitro.b2; o.dx = o.dy = o.dz = o.tilt = 0; o.s = 1; saveNitro(); Audio.click(); fire(); renderGarage(); });
  el.querySelectorAll('[data-b2]').forEach(r => {
    r.addEventListener('keydown', e => e.stopPropagation());
    r.oninput = () => { const k = r.dataset.b2, v = +r.value; myNitro.b2[k] = v; saveNitro(); const lb = el.querySelector(`[data-b2l="${k}"]`); if (lb) lb.textContent = k === 'tilt' ? v + '°' : k === 's' ? v.toFixed(2) + '×' : (v >= 0 ? '+' : '') + v.toFixed(2) + ' m'; fire(); };
  });
}
BS('14 fold-out wings');
// ---------- fold-out wings: bought in your garage, they swing out when you switch flight mode on ----------
const WINGS_KEY = 'osm.wings.v1', WINGS_COST = 8000, WING_MAX = 3, wingLiftCost = l => 2000 * (l + 1), wingAirCost = l => 2500 * (l + 1);
function cleanWings(v) { v = v && typeof v === 'object' ? v : {}; const styles = (WNG.WING_STYLES || [['jet']]).map(s => s[0]), cols = (WNG.WING_COLORS || [['paint']]).map(c => c[0]); return { own: !!v.own, on: v.on !== false, style: styles.includes(v.style) ? v.style : 'jet', color: cols.includes(v.color) ? v.color : 'paint', lift: Math.max(0, Math.min(WING_MAX, v.lift | 0)), air: Math.max(0, Math.min(WING_MAX, v.air | 0)), hover: !!v.hover, custom: cleanWingModel(v.custom) }; }
function cleanWingModel(c) { if (!c || typeof c !== 'object' || !c.h) return null; const n = (x, lo, hi, d) => Number.isFinite(+x) ? Math.max(lo, Math.min(hi, +x)) : d;
  return { h: String(c.h).slice(0, 40), ext: PART_EXTS.includes(c.ext) ? c.ext : 'glb', name: String(c.name || 'Wing').slice(0, 24), size: +c.size || 0, rot: (c.rot | 0) & 3, flip: !!c.flip, s: n(c.s, 0.4, 2, 1), y: n(c.y, -1, 1, 0), z: n(c.z, -1.5, 1.5, 0) }; }
let myWings = (() => { try { return cleanWings(JSON.parse(localStorage.getItem(WINGS_KEY) || 'null')); } catch { return cleanWings(null); } })();
const saveWings = () => { try { localStorage.setItem(WINGS_KEY, JSON.stringify(myWings)); } catch { } };
const wingsActive = () => !!WNG.Wings && myWings.own && myWings.on;
const HOVER_COST = 6000, hoverOwned = () => wingsActive() && myWings.hover; // hover jets: fold the wings in mid-air and you hang there instead of dropping
const canFly = () => S.flyCars || (wingsActive() && !stolenRide());
const flightMode = () => W.flightMode ?? !!S.flyCars; // the cheat starts with flight mode on (as before); wings start folded until you flick the switch
const wingLift = () => wingsActive() ? 1 + 0.12 * myWings.lift : 1, wingAir = () => wingsActive() ? 1 + 0.08 * myWings.air : 1;
const takeoffSpeed = () => 18 - (wingsActive() ? 2.5 * myWings.lift : 0);
// the WINGS button: extend or retract by hand ('out' / 'in'); null = automatic (out while flight mode is on)
const wingsOpenWant = () => W.wingsManual === 'out' || (W.wingsManual !== 'in' && (flyOn() || W.wingShow > 0)); // (no longer held open just because you're airborne: fold them and you drop)
const wingsTucked = () => wingsActive() && !S.flyCars && W.wingsManual === 'in';
function toggleWingsOut(who) {
  if (!wingsActive()) { toast('No wings fitted: buy fold-out wings in the Wings tab of your garage workshop', 2800); return false; }
  W.wingsManual = wingsOpenWant() ? 'in' : 'out'; Audio.click();
  hudMsg((who ? 'PASSENGER · ' : '') + (W.wingsManual === 'out' ? 'WINGS OUT' : player.fly && !S.flyCars ? (hoverOwned() ? 'WINGS IN · HOVERING' : 'WINGS IN · FREE FALL!') : 'WINGS IN'), 1300); return true;
}
function setFlight(on, who) {
  if (on && !canFly()) { toast('Flying needs wings: buy fold-out wings in the Wings tab of your garage workshop, or switch on the flying cars cheat in Settings', 4200); Audio.beep(false); return false; }
  if (on && mode !== 'world') { toast('Flight mode works in World Drive', 2000); return false; }
  W.flightMode = !!on; W.wingsManual = null; Audio.click();
  hudMsg(on ? (wingsActive() ? 'FLIGHT MODE · WINGS OUT' : 'FLIGHT MODE ON') : (player.fly ? (hoverOwned() ? 'FLIGHT MODE OFF · HOVERING' : 'FLIGHT MODE OFF · FREE FALL!') : (wingsActive() ? 'FLIGHT MODE OFF · WINGS FOLDED' : 'FLIGHT MODE OFF')), 1600);
  if (on && who !== 'quiet' && !W.flightTip) { W.flightTip = 1; toast('Get up to speed, then pull up (K, Num 2, ⇧ or tilt the wheel back in VR) to take off', 3600); }
  return true;
}
BS('15 your own wing model');
// ---- your own wing model: upload ONE wing (the right-hand one); it's mirrored for the left and folds like the built-in ones ----
let wingTpl = null;
(async () => { try { const c = myWings.custom; if (c && c.h) { const d = await idbGet('wingm:' + c.h); if (d) wingTpl = await modelTemplate({ h: 'wing' + c.h, ext: c.ext, data: d }); } } catch (e) { console.warn('[overpass] wing model:', e); } })();
const wingFile = document.createElement('input'); wingFile.type = 'file'; wingFile.accept = '.glb,.gltf,.obj,.stl'; wingFile.hidden = true; document.body.appendChild(wingFile);
wingFile.addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; const ext = (f.name.split('.').pop() || '').toLowerCase();
  if (!PART_EXTS.includes(ext)) { toast('Use a .glb, .gltf, .obj or .stl file'); return; }
  if (f.size > MAX_PART_BYTES) { toast(`That model is ${fmtBytes(f.size)}. Wing models can be up to ${fmtBytes(MAX_PART_BYTES)}.`, 4000); return; }
  toast('Loading your wing…', 1500);
  try {
    const buf = await f.arrayBuffer(); await testModel(ext, buf); const data = bufToB64(buf), h = hashStr(data), old = myWings.custom;
    await idbSet('wingm:' + h, data); if (old && old.h && old.h !== h) idbSet('wingm:' + old.h, null);
    wingTpl = await modelTemplate({ h: 'wing' + h, ext, data });
    myWings.custom = cleanWingModel({ h, ext, name: f.name.replace(/\.[^.]+$/, '') || 'Wing', size: f.size }); myWings.style = 'custom'; saveWings();
    Audio.chime(4); W.wingShow = 3; toast('Wings swapped! Turn, flip or resize them below if they sit wrong', 3200); renderGarage();
  } catch (err) { console.warn(err); toast('Could not read that model: ' + (err && err.message || err), 4000); }
});
function wingModelHtml() {
  const c = myWings.custom;
  if (!c) return `<div class="gsec"><h4>Your own wing model</h4><p class="note">Upload a 3D model of <b>one wing</b> (the right-hand one, as if you're sitting in the car). It's sized to the car, mirrored for the left side, and folds out like the others. GLB, GLTF, OBJ or STL, up to ${fmtBytes(MAX_PART_BYTES)}.</p>
    <div class="av-actions"><button class="ghost" data-wing-upload>Upload a wing model</button></div></div>`;
  return `<div class="gsec"><h4>Your own wing model <small>${myWings.style === 'custom' ? 'on the car' : 'saved'}</small></h4>
    <div class="cl-card"><div class="ic">3D</div><div class="tx"><b>${escapeHtml(c.name)}</b><small>${escapeHtml(c.ext.toUpperCase())} · ${fmtBytes(c.size || 0)}${wingTpl ? '' : ' · loading…'}</small></div></div>
    <p class="note">Doesn't sit right? Turn it until the wing points out sideways, flip it if it's upside down, then size and nudge it.</p>
    <div class="dseg"><button data-wing-m="rot">↻ Turn 90°</button><button data-wing-m="flip">⇅ Flip over</button><button data-wing-m="s:-0.1">Smaller</button><button data-wing-m="s:0.1">Bigger</button></div>
    <div class="dseg"><button data-wing-m="y:0.05">▲ Up</button><button data-wing-m="y:-0.05">▼ Down</button><button data-wing-m="z:0.1">Forward</button><button data-wing-m="z:-0.1">Back</button></div>
    <div class="av-actions">${myWings.style !== 'custom' ? '<button class="ghost sm" data-wing-style="custom">Use my model</button>' : ''}<button class="ghost sm" data-wing-upload>Replace model</button><button class="ghost sm" data-wing-mdel>Remove model</button></div></div>`;
}
function wingsHtml() {
  const w = myWings, styles = WNG.WING_STYLES || [], cols = WNG.WING_COLORS || [], pips = l => Array.from({ length: WING_MAX }, (_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('');
  if (!WNG.Wings) return '<div class="gsec"><h4>Wings</h4><p class="note">Wings could not load on this device.</p></div>';
  if (!w.own) return `<div class="gsec"><h4>Fold-out wings <small>not fitted</small></h4>
    <p class="note">Wings fold flat along your car's sides and swing out when you switch flight mode on (press T, tap ✈, or flick a FLIGHT switch in the VR cockpit). Then get up to speed and pull up to take off. Nav lights on the tips, and you can upgrade lift and air speed.</p>
    <div class="av-actions"><button class="ghost" data-wing-buy>Fit wings · ${WINGS_COST.toLocaleString()} pts</button></div>
    <p class="note">You have ${(wallet() | 0).toLocaleString()} points.${S.flyCars ? ' The flying cars cheat is on, so you can already fly without wings.' : ''}</p></div>`;
  const ll = w.lift, al = w.air;
  return `<div class="gsec"><h4>Fold-out wings <small>${w.on ? 'fitted' : 'taken off'}</small></h4>
    <div class="av-actions"><button class="ghost sm" data-wing-on aria-pressed="${w.on}">${w.on ? 'Wings on · take them off' : 'Wings off · put them on'}</button><button class="ghost sm" data-wing-show>Unfold them</button></div></div>
    <div class="gsec"><h4>Style</h4><div class="seg">${styles.map(([id, n]) => `<button class="${id === w.style ? 'on' : ''}" data-wing-style="${id}">${n}</button>`).join('')}</div>${w.style === 'custom' ? '<p class="note">Your model keeps its own colours (the colour below is for the built-in wings).</p>' : ''}</div>
    ${wingModelHtml()}
    <div class="gsec"><h4>Colour</h4><div class="swatches">${cols.map(([id, n, c]) => `<button class="swatch ${id === w.color ? 'on' : ''}" data-wing-color="${id}"><i style="background:${c || PAINTS[S.paint].color}"></i>${n}</button>`).join('')}</div></div>
    <div class="gsec"><h4>Lift <small>Level ${ll} of ${WING_MAX}</small></h4><div class="npips">${pips(ll)}</div>
    <p class="note">+${Math.round((wingLift() - 1) * 100)}% lift, takes off from ${Math.round(takeoffSpeed() * 3.6)} km/h. More lift climbs harder and flies slower without stalling.</p>
    <div class="av-actions"><button class="ghost" data-wing-up="lift" ${ll >= WING_MAX ? 'disabled' : ''}>${ll >= WING_MAX ? 'Fully upgraded' : `Upgrade lift · ${wingLiftCost(ll).toLocaleString()} pts`}</button></div></div>
    <div class="gsec"><h4>Air speed <small>Level ${al} of ${WING_MAX}</small></h4><div class="npips">${pips(al)}</div>
    <p class="note">+${Math.round((wingAir() - 1) * 100)}% top speed in the air.</p>
    <div class="av-actions"><button class="ghost" data-wing-up="air" ${al >= WING_MAX ? 'disabled' : ''}>${al >= WING_MAX ? 'Fully upgraded' : `Upgrade air speed · ${wingAirCost(al).toLocaleString()} pts`}</button></div>
    <div class="gsec"><h4>Hover jets <small>${w.hover ? 'fitted' : 'not fitted'}</small></h4>
    <p class="note">${w.hover ? 'Fold your wings in mid-air (or switch flight mode off) and the jets hold you up: ⇧ ⇩ (I / K) to rise and sink, gas to creep forward, steer to turn.' : 'Without them, folding your wings in mid-air means you drop like a stone (flip and spin on the way down with the arrows for points). Hover jets let you hang in the air instead.'}</p>
    <div class="av-actions"><button class="ghost" data-wing-hover ${w.hover ? 'disabled' : ''}>${w.hover ? 'Hover jets fitted' : `Fit hover jets · ${HOVER_COST.toLocaleString()} pts`}</button></div></div>
    <p class="note">You have ${(wallet() | 0).toLocaleString()} points. Wings work in World Drive and multiplayer.</p></div>`;
}
function bindWings(el) {
  const shop = what => { if (garage && garage.shop) return true; toast(what + ' inside your garage'); return false; };
  el.querySelectorAll('[data-wing-buy]').forEach(b => b.onclick = () => {
    if (!shop('Wings are fitted')) return;
    if (wallet() < WINGS_COST) { toast(`Wings cost ${WINGS_COST.toLocaleString()} points. You have ${(wallet() | 0).toLocaleString()}.`, 3000); return; }
    pay(WINGS_COST); myWings.own = true; myWings.on = true; saveWings(); Audio.chime(7); hudMsg(`WINGS FITTED · −${WINGS_COST.toLocaleString()}`, 2000); W.wingShow = 2.5; renderGarage();
  });
  el.querySelectorAll('[data-wing-hover]').forEach(b => b.onclick = () => {
    if (myWings.hover || !shop('Hover jets are fitted')) return;
    if (wallet() < HOVER_COST) { toast(`Hover jets cost ${HOVER_COST.toLocaleString()} points. You have ${(wallet() | 0).toLocaleString()}.`, 3000); return; }
    pay(HOVER_COST); myWings.hover = true; saveWings(); Audio.chime(7); hudMsg(`HOVER JETS FITTED · −${HOVER_COST.toLocaleString()}`, 2000); renderGarage();
  });
  el.querySelectorAll('[data-wing-on]').forEach(b => b.onclick = () => { myWings.on = !myWings.on; saveWings(); if (!canFly()) W.flightMode = false; Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-wing-show]').forEach(b => b.onclick = () => { W.wingShow = 2.5; Audio.click(); });
  el.querySelectorAll('[data-wing-style]').forEach(b => b.onclick = () => { if (b.dataset.wingStyle === 'custom' && !myWings.custom) { wingFile.click(); return; } myWings.style = b.dataset.wingStyle; saveWings(); W.wingShow = 2.5; Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-wing-upload]').forEach(b => b.onclick = () => wingFile.click());
  el.querySelectorAll('[data-wing-m]').forEach(b => b.onclick = () => { const c = myWings.custom; if (!c) return; const [k, d] = b.dataset.wingM.split(':');
    if (k === 'rot') c.rot = (c.rot + 1) & 3; else if (k === 'flip') c.flip = !c.flip; else c[k] = +(c[k] + +d).toFixed(2);
    myWings.custom = cleanWingModel(c); saveWings(); W.wingShow = 3; Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-wing-mdel]').forEach(b => b.onclick = () => { if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Tap again to remove'; return; }
    const c = myWings.custom; if (c && c.h) idbSet('wingm:' + c.h, null); myWings.custom = null; wingTpl = null; if (myWings.style === 'custom') myWings.style = 'jet'; saveWings(); Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-wing-color]').forEach(b => b.onclick = () => { myWings.color = b.dataset.wingColor; saveWings(); W.wingShow = 2.5; Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-wing-up]').forEach(b => b.onclick = () => {
    if (!shop('Upgrades are done')) return;
    const k = b.dataset.wingUp, l = myWings[k]; if (l >= WING_MAX) return; const cost = k === 'lift' ? wingLiftCost(l) : wingAirCost(l);
    if (wallet() < cost) { toast(`This upgrade costs ${cost.toLocaleString()} points. You have ${(wallet() | 0).toLocaleString()}.`, 3000); return; }
    pay(cost); myWings[k] = l + 1; saveWings(); Audio.chime(5); hudMsg(`${k === 'lift' ? 'LIFT' : 'AIR SPEED'} LEVEL ${myWings[k]} · −${cost.toLocaleString()}`, 1800); renderGarage();
  });
}
BS('16 stunts');
// ---------- stunts: the barrel roll (bought in the garage). On the ground the car hops and flips right over sideways; in the air it rolls ----------
// jump height levels: [metres, price of that level] (level 0 comes with the jump kit)
const JUMP_LV = [[2.5, 0], [4, 1500], [6, 2500], [9, 4000], [13, 6000]];
const STUNT_KEY = 'osm.stunts.v1', ROLL_COST = 4000, FLIP_COST = 2500;
let myStunt = (() => { try { const v = JSON.parse(localStorage.getItem(STUNT_KEY) || 'null') || {}; return { roll: !!v.roll, flip: !!v.flip, bflip: !!v.bflip, side: !!v.side, jump: !!v.jump, jumpLv: Math.max(0, Math.min(JUMP_LV.length - 1, v.jumpLv | 0)), jumpPaid: Math.max(0, Math.min(JUMP_LV.length - 1, v.jumpPaid | 0)) }; } catch { return { roll: false, flip: false, side: false, jump: false, jumpLv: 0 }; } })();
const saveStunt = () => { try { localStorage.setItem(STUNT_KEY, JSON.stringify(myStunt)); } catch { } };
const STUNTS = { roll: { name: 'Barrel roll', cost: ROLL_COST, msg: 'BARREL ROLL' }, flip: { name: 'Front flip', cost: FLIP_COST, msg: 'FRONT FLIP' }, bflip: { name: 'Back flip', cost: 3000, msg: 'BACK FLIP' }, side: { name: 'Two-wheeler', cost: 3000, msg: 'TWO WHEELS' }, jump: { name: 'Jump', cost: 1500, msg: 'JUMP' } };
// barrel roll (sideways, about the car's length) or front flip (nose over tail, about its width): on the ground the car hops ~3 m and
// spins once in the air; flying, it just spins
function doStunt(kind, who) {
  const T = STUNTS[kind];
  if (!myStunt[kind]) { toast(`${T.name} is an upgrade: Stunts tab in your garage workshop (${T.cost.toLocaleString()} pts)`, 3000); return false; }
  if (mode !== 'world' || W.spawning || paused || W.wreck > 0 || W.sink || garage?.busy) return false;
  if (W.roll || W.side || (W.rollCool || 0) > 0) return false;
  const pitchy = kind === 'flip' || kind === 'bflip';
  const dir = kind === 'flip' ? 1 : kind === 'bflip' ? -1 : player.input && Math.abs(player.input.steer) > 0.2 ? -Math.sign(player.input.steer) : (Math.random() < 0.5 ? 1 : -1);
  if (player.fly) W.roll = { t: 0, dur: pitchy ? 1.05 : 0.95, dir, air: true, kind };
  else {
    const vy = pitchy ? 11.1 : 10.7;
    player.air = true; player.vy = Math.max(player.vy || 0, vy); W.roll = { t: 0, dur: 2 * vy / CAR_G * 0.92, dir, air: false, kind };
    try { if (W.onWater) Audio.wash && Audio.wash(1.2); else Audio.thud(0.6); } catch { }
  }
  try { Audio.nitroHiss && Audio.air && Audio.air(true); } catch { }
  hudMsg((who ? 'PASSENGER · ' : '') + T.msg + '!', 1000); return true;
}
const doRoll = who => doStunt('roll', who), doFlip = who => doStunt('flip', who), doBackFlip = who => doStunt('bflip', who);
// Two-wheeler: tip up onto one side's wheels and drive along like that for a few seconds (the car handles exactly the same; it's all
// looks), then drop back onto all four with a thump. Lean on the steering to choose the side (it lifts the side you steer away from).
// Jump: a straight hop off all four wheels (about 2.5 m), for clearing a car, a kerb or a gap. No spin, no points, just air.
function doJump(who) {
  const T = STUNTS.jump;
  if (!myStunt.jump) { toast(`${T.name} is an upgrade: Stunts tab in your garage workshop (${T.cost.toLocaleString()} pts)`, 3000); return false; }
  if (mode !== 'world' || W.spawning || paused || W.wreck > 0 || W.sink || garage?.busy || player.air || player.fly || W.roll || (W.jumpCool || 0) > 0) return false;
  if (W.side) { W.side.ph = 2; W.side.t = 0; }
  const h = JUMP_LV[myStunt.jumpLv || 0][0]; W.jumpSafe = true; player.air = true; player.vy = Math.max(player.vy || 0, Math.sqrt(2 * CAR_G * h)); W.jumpCool = 0.45;
  try { if (W.onWater) Audio.splash && Audio.splash(true); else Audio.thud(0.45); } catch { } try { Audio.air && Audio.air(true); } catch { }
  if (who) hudMsg('PASSENGER · JUMP!', 800); return true;
}
const SIDE_ANG = 0.62, SIDE_HOLD = 4;
function doSide(who) {
  const T = STUNTS.side;
  if (!myStunt.side) { toast(`${T.name} is an upgrade: Stunts tab in your garage workshop (${T.cost.toLocaleString()} pts)`, 3000); return false; }
  if (W.side) { if (W.side.ph < 2) { W.side.ph = 2; W.side.t = 0; } return true; } // already up: drop back down now
  if (mode !== 'world' || W.spawning || paused || W.wreck > 0 || W.sink || garage?.busy || W.roll || player.air || player.fly || W.onWater) return false;
  const st = player.input ? player.input.steer : 0, dir = Math.abs(st) > 0.2 ? Math.sign(st) : (Math.random() < 0.5 ? 1 : -1);
  W.side = { t: 0, ph: 0, dir, hold: SIDE_HOLD, a: 0 };
  try { Audio.thud(0.3); } catch { } hudMsg((who ? 'PASSENGER · ' : '') + T.msg + '!', 1000); return true;
}
function sideStep(dt) {
  const S2 = W.side; if (!S2) { player.side = 0; return; }
  // the down side's wheels (car-space x); a positive steer lifts the left (+x) side, so the right wheels stay down
  const hw = 0.82, px = -S2.dir * hw, up = -Math.sign(px) * SIDE_ANG;
  if (player.air || player.fly || W.wreck > 0 || W.sink || W.onWater || W.roll) { if (S2.ph < 2) { S2.ph = 2; S2.t = 0; } }
  S2.t += dt;
  if (S2.ph === 0) { const k = Math.min(1, S2.t / 0.35); S2.a = up * (1 - Math.pow(1 - k, 3)); if (k >= 1) { S2.ph = 1; S2.t = 0; } }
  else if (S2.ph === 1) { S2.a = up * (1 + Math.sin(S2.t * 6.5) * 0.04 + Math.sin(S2.t * 2.3) * 0.03); if (S2.t >= S2.hold) { S2.ph = 2; S2.t = 0; } }
  else {
    const from = S2.from ?? (S2.from = S2.a), k = Math.min(1, S2.t / 0.22); S2.a = from * (1 - k * k);
    if (k >= 1) {
      // thump back onto all four: a heavy landing, a little bounce of the camera, and the points
      try { Audio.thud(0.75); Audio.bonk && Audio.bonk(0.6); } catch { } camShake = Math.max(camShake, 0.22); try { if (vr.presenting) vr.pulse(0.7, 90); } catch { }
      W.side = null; player.side = 0; hudMsg('TWO WHEELS', 900); return;
    }
  }
  player.side = S2.a; player.sideX = px;
}
// a crash rollover (weighty handling): slide sideways fast, the tyres bite, and over you go, once or twice, then back on your wheels
function tumble(dir, speed) {
  if (W.roll || W.side || player.fly || W.dive || player.air || (W.tumbleCool || 0) > 0) return;
  const turns = speed > 17 ? 2 : 1, vy = 6.5 + Math.min(4, speed * 0.15) + (turns > 1 ? 2 : 0);
  player.air = true; player.vy = Math.max(player.vy || 0, vy); W.roll = { t: 0, dur: 2 * vy / CAR_G * 0.95, dir, air: false, kind: 'tumble', turns };
  // the roll eats most of the sideways speed
  const fx = Math.sin(player.yaw), fz = Math.cos(player.yaw), vF = player.vx * fx + player.vz * fz, vR = player.vx * fz - player.vz * fx;
  player.vx = fx * vF * 0.8 + fz * vR * 0.45; player.vz = fz * vF * 0.8 - fx * vR * 0.45; player.yawRate = (player.yawRate || 0) * 0.3;
  W.tumbleCool = 4; camShake = Math.max(camShake, 0.45); try { Audio.thud(0.9); crashDamage(6 + speed * 0.5); } catch { }
  hudMsg(turns > 1 ? 'ROLLED IT · TWICE!' : 'ROLLED IT!', 1300);
}
function rollStep(dt) {
  if ((W.tumbleCool || 0) > 0) W.tumbleCool -= dt;
  if ((W.rollCool || 0) > 0) W.rollCool -= dt; if ((W.jumpCool || 0) > 0) W.jumpCool -= dt;
  const R = W.roll; if (!R) { player.stunt = 0; player.stuntP = 0; return; }
  R.t += dt; let k = Math.min(1, R.t / R.dur);
  if (!R.air && !player.air && k < 1) k = 1;
  const e = R.kind === 'tumble' ? k : k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, a = R.dir * Math.PI * 2 * (R.turns || 1) * e;
  if (R.kind === 'flip' || R.kind === 'bflip') { player.stuntP = a; player.stunt = 0; } else { player.stunt = a; player.stuntP = 0; }
  if (k >= 1 && R.kind === 'tumble') { player.stunt = 0; player.stuntP = 0; W.roll = null; W.rollCool = 0.6; try { Audio.thud(0.7); } catch { } return; }
  if (k >= 1) { player.stunt = 0; player.stuntP = 0; W.roll = null; W.rollCool = 0.6; hudMsg(STUNTS[R.kind || 'roll'].msg, 900); try { if (vr.presenting) vr.pulse(0.6, 80); } catch { } }
}
function stuntHtml() {
  const card = (kind, how, what) => {
    const T = STUNTS[kind];
    if (myStunt[kind]) return `<div class="gsec"><h4>${T.name} <small>fitted</small></h4><p class="note">${how}${kind === 'jump' ? '' : ' +50 points for each one.'}</p>${kind === 'jump' ? jumpUpHtml() : ''}</div>`;
    return `<div class="gsec"><h4>${T.name} <small>not fitted</small></h4><p class="note">${what} Each one is worth +50 points.</p>
      <div class="av-actions"><button class="ghost" data-stunt-buy="${kind}">Fit ${T.name.toLowerCase()} · ${T.cost.toLocaleString()} pts</button></div></div>`;
  };
  return card('roll', 'Press J, tap the barrel-roll button, or hit the purple ROLL button in the VR cockpit. On the ground the car hops and flips right over sideways (lean on the steering to pick a side); flying, it does a proper barrel roll.',
      'A stunt kit: on the ground your car springs up and flips right over sideways, landing back on its wheels. In the air (flight mode) it does a full barrel roll.')
    + card('side', 'Press Q, tap the two-wheeler button, or hit the teal SIDE button in the VR cockpit. The car tips up onto one side\'s wheels for a few seconds, then drops back down (press again to drop early). Steer while you press it to pick the side.',
      'A stunt kit: tip the car up onto two wheels and drive along on its side for a few seconds before it thumps back down onto all four. It handles just the same.')
    + card('jump', `Press H, tap the jump button, or hit the white JUMP button in the VR cockpit. The car springs about ${JUMP_LV[myStunt.jumpLv || 0][0]} m straight up.`,
      'A stunt kit: a straight hop off all four wheels, about 2.5 m up. Clear traffic, kerbs and gaps.')
    + card('flip', 'Press Z, tap the front-flip button, or hit the orange FLIP button in the VR cockpit. On the ground the car hops and flips nose over tail; flying, it loops forward.',
      'A stunt kit: on the ground your car springs up and flips forward, nose over tail, landing back on its wheels. In the air (flight mode) it does a forward loop.')
    + card('bflip', 'Press K, tap the back-flip button, hit the red BACK button in the VR cockpit, or on a controller pull the left stick back and press RB. On the ground the car hops and flips tail over nose; flying, it loops backwards.',
      'A stunt kit: on the ground your car springs up and flips backwards, tail over nose, landing back on its wheels. In the air (flight mode) it does a backward loop.')
    + `<p class="note">You have ${(wallet() | 0).toLocaleString()} points.</p>`;
}
function jumpUpHtml() {
  const lv = myStunt.jumpLv || 0, nx = JUMP_LV[lv + 1];
  const bars = JUMP_LV.map((l, i) => `<span class="jlv ${i <= lv ? 'on' : ''}">${l[0]} m</span>`).join('');
  return `<h5 class="orn-h">Jump height <small>level ${lv + 1} of ${JUMP_LV.length}</small></h5><div class="jlvs">${bars}</div>
    <div class="av-actions">${nx ? `<button class="ghost" data-jump-up>Higher jump: ${nx[0]} m · ${nx[1].toLocaleString()} pts</button>` : '<span class="note">Maxed out: 13 m, enough to hop onto a house</span>'}${lv > 0 ? '<button class="ghost sm" data-jump-down>Use a lower jump</button>' : ''}</div>`;
}
function bindStunt(el) {
  el.querySelectorAll('[data-jump-up]').forEach(b => b.onclick = () => {
    const lv = myStunt.jumpLv || 0, nx = JUMP_LV[lv + 1]; if (!nx) return;
    if (!(garage && garage.shop)) { toast('Upgrades are fitted inside your garage'); return; }
    // levels you've already paid for (then lowered) are free to go back up to
    if ((myStunt.jumpPaid || 0) > lv) { myStunt.jumpLv = lv + 1; saveStunt(); Audio.click(); renderGarage(); return; }
    if (wallet() < nx[1]) { toast(`A ${nx[0]} m jump costs ${nx[1].toLocaleString()} points. You have ${(wallet() | 0).toLocaleString()}.`, 3000); return; }
    pay(nx[1]); myStunt.jumpLv = lv + 1; myStunt.jumpPaid = Math.max(myStunt.jumpPaid || 0, lv + 1); saveStunt(); Audio.chime(6); hudMsg(`JUMP HEIGHT ${nx[0]} M · −${nx[1].toLocaleString()}`, 2000); renderGarage();
  });
  el.querySelectorAll('[data-jump-down]').forEach(b => b.onclick = () => { myStunt.jumpPaid = Math.max(myStunt.jumpPaid || 0, myStunt.jumpLv || 0); myStunt.jumpLv = Math.max(0, (myStunt.jumpLv || 0) - 1); saveStunt(); Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-stunt-buy]').forEach(b => b.onclick = () => {
    const kind = b.dataset.stuntBuy, T = STUNTS[kind]; if (!T) return;
    if (!(garage && garage.shop)) { toast('Stunt kits are fitted inside your garage'); return; }
    if (wallet() < T.cost) { toast(`${T.name} costs ${T.cost.toLocaleString()} points. You have ${(wallet() | 0).toLocaleString()}.`, 3000); return; }
    pay(T.cost); myStunt[kind] = true; saveStunt(); Audio.chime(6); hudMsg(`${T.msg} FITTED · −${T.cost.toLocaleString()}`, 2000); renderGarage();
  });
}
BS('17 the points bank');
// ---------- the points bank (a cash machine on the side of each of your garages) ----------
// Points you're carrying are lost when you close the game; points in the bank stay on this device for next time.
const BANK_KEY = 'osm.bank.v1';
let bankPts = (() => { try { const v = +localStorage.getItem(BANK_KEY); return isFinite(v) && v > 0 ? Math.floor(v) : 0; } catch { return 0; } })();
const saveBank = () => { try { localStorage.setItem(BANK_KEY, String(bankPts)); } catch { } };
// Money, GTA Online style: cash on you (what you earn; the HUD shows it; lost if you quit without banking it) and CashYou (the bank:
// deposit from the phone app anywhere, withdraw at a CashYou ATM). Paying takes your cash first and the rest from CashYou.
const wallet = () => Math.max(0, Math.floor(W.score || 0)) + bankPts;
function pay(n) { n = Math.max(0, Math.round(+n || 0)); const c = Math.min(Math.max(0, W.score || 0), n); W.score -= c; const r = n - c; if (r > 0) { bankPts = Math.max(0, bankPts - r); saveBank(); bankSig = ''; } return true; }
// deposit / withdraw: the same from the garage cash machine and the phone's Bank app (op 'in' or 'out', amt a number or 'all')
function bankOp(op, amt) {
  const have = Math.floor(W.score);
  if (op === 'in') { const n = amt === 'all' ? have : Math.min(have, +amt); if (n <= 0) { toast('No cash on you to deposit'); return 0; } W.score -= n; bankPts += n; saveBank(); Audio.chime && Audio.chime(5); hudMsg(`DEPOSITED ${n.toLocaleString()} · BANK ${bankPts.toLocaleString()}`, 1600); bankSig = ''; return n; }
  const n = amt === 'all' ? bankPts : Math.min(bankPts, +amt); if (n <= 0) { toast('Your bank is empty'); return 0; } bankPts -= n; W.score += n; saveBank(); Audio.chime && Audio.chime(3); hudMsg(`WITHDREW ${n.toLocaleString()}`, 1400); bankSig = ''; return n;
}
let bankEl = null, bankSig = '';
function bankUi() {
  const show = mode === 'world' && !paused && !!garage && !!garage.bankNear && !garage.busy && !W.spawning && Math.hypot(player.vx || 0, player.vz || 0) < 4;
  if (!bankEl) {
    if (!show) return;
    bankEl = document.createElement('div'); bankEl.id = 'bankUI'; bankEl.className = 'bank-ui'; document.body.appendChild(bankEl);
    bankEl.addEventListener('pointerdown', e => e.stopPropagation());
    bankEl.addEventListener('click', e => {
      const b = e.target.closest('[data-bank]'); if (!b) return; const [op, amt] = b.dataset.bank.split(':'); bankOp(op, amt);
    });
  }
  if (bankEl.hidden === show) bankEl.hidden = !show;
  if (!show) return;
  const sig = Math.floor(W.score) + '|' + bankPts; if (sig === bankSig) return; bankSig = sig;
  bankEl.innerHTML = `<div class="bk-h"><b>CashYou</b><small>Cash machine · banked money is kept for next time</small></div>
    <div class="bk-row"><span>Cash on you</span><b>$${Math.floor(W.score).toLocaleString()}</b></div><div class="bk-row"><span>CashYou balance</span><b>$${bankPts.toLocaleString()}</b></div>
    <div class="bk-btns"><button data-bank="in:all">Deposit all</button><button data-bank="in:1000">Deposit 1,000</button><button data-bank="out:1000">Withdraw 1,000</button><button data-bank="out:all">Withdraw all</button></div>`;
}
BS('18 your driver');
// ---------- your driver: the person in your seat (Garage > Workshop > Driver) ----------
// Passengers riding with you and other players see the whole person; from your own seat you see your body and arms on the wheel
// (in VR your real hands take over from the arms). The formula car and the bike keep their own helmeted rider.
// You can also wear your own 3D models as the head (a face scan), the top and the trousers, and move the driver around inside
// a custom uploaded car body.
const DRIVER_KEY = 'osm.driver.v1', NO_DRIVER = new Set(['formula']);
let myDriver = (() => { try { const v = JSON.parse(localStorage.getItem(DRIVER_KEY) || 'null'); return { look: cleanDriver(v && v.look) || defaultDriver('m'), on: !(v && v.on === 0), seat: cleanSeat(v && v.seat), pseat: [0, 1, 2].map(i => cleanSeat(v && Array.isArray(v.pseat) ? v.pseat[i] : null)) }; } catch { return { look: defaultDriver('m'), on: true, seat: cleanSeat(null), pseat: [0, 1, 2].map(() => cleanSeat(null)) }; } })();
delete myDriver.look.seat; delete myDriver.look.pseat; delete myDriver.look.hide;
const driverNet = () => ({ ...myDriver.look, ...(watchNet() ? { watch: watchNet() } : {}), seat: myDriver.seat, pseat: myDriver.pseat, ...(myDriver.on ? {} : { hide: 1 }), ...(petNet() ? { pet: petNet() } : {}) }); // passenger seats travel even when your driver is hidden
let drvSeatT = 0;
const saveDriver = (quiet) => { try { localStorage.setItem(DRIVER_KEY, JSON.stringify({ look: myDriver.look, on: myDriver.on ? 1 : 0, seat: myDriver.seat, pseat: myDriver.pseat })); } catch { } clearTimeout(drvSeatT); drvSeatT = setTimeout(() => { try { net.setDriver(driverNet()); } catch { } }, quiet ? 250 : 0); };
// uploaded part models: placements in localStorage, the files in IndexedDB ('drvp:<hash>'), shared with friends like ornaments
const PARTS_KEY = 'osm.drvparts.v1', PART_ASSET = { head: 'dh', top: 'dt', pants: 'dp' };
let myParts = (() => { const out = { head: null, top: null, pants: null }; try { const v = JSON.parse(localStorage.getItem(PARTS_KEY) || '{}') || {}; for (const [id] of PART_SLOTS) if (v[id] && v[id].h) out[id] = { h: String(v[id].h), m: cleanPart(v[id].m), data: null }; } catch { } return out; })();
let drvSlot = 'head', drvPick = 'head', drvDel = '', partNetT = 0;
const saveParts = () => { try { const o = {}; for (const [id] of PART_SLOTS) o[id] = myParts[id] ? { h: myParts[id].h, m: myParts[id].m } : null; localStorage.setItem(PARTS_KEY, JSON.stringify(o)); } catch { } };
const partShare = (id, metaOnly) => { const a = myParts[id], k = PART_ASSET[id]; if (!a || !a.data) { net.setAsset(k, null); return; } if (!metaOnly) { net.setAsset(k, a); return; } clearTimeout(partNetT); partNetT = setTimeout(() => { if (myParts[id]) net.setAssetMeta(k, myParts[id].m); }, 200); };
for (const [id] of PART_SLOTS) { const a = myParts[id]; if (a) idbGet('drvp:' + a.h).then(d => { if (myParts[id] !== a) return; if (typeof d === 'string') { a.data = d; partShare(id); } else { myParts[id] = null; saveParts(); } renderGarage(); }).catch(() => { }); }
const validPart = a => a && typeof a.data === 'string' && a.data.length < MAX_PART_BYTES * 1.4 && a.h ? { h: a.h, m: cleanPart(a.m), data: a.data } : null;
const partsFor = id => { const o = {}; for (const [p] of PART_SLOTS) o[p] = validPart(net.assets.get(id + '|' + PART_ASSET[p])); return o; };
// keep one car's driver in step with a look (null = nobody); returns the driver or null
function syncDriver(mesh, model, look) {
  const ud = mesh.userData, base = String(model || '').split('+')[0], cfg = cockpitFor(base); // the custom frame borrows the coupe's seat
  let sig = '';
  if (look && !look.hide && cfg && !NO_DRIVER.has(base)) { const { seat, pseat, pet, watch, ...rest } = look; sig = base + JSON.stringify(rest); }
  if (ud.drvSig !== sig || (ud.drv && ud.drv.g.parent !== mesh)) {
    if (ud.drv) { if (ud.drv.g.parent) ud.drv.g.parent.remove(ud.drv.g); try { ud.drv.dispose(); } catch { } }
    ud.drv = null; ud.drvSig = sig;
    if (sig) { try { const d = buildDriver(look, { bike: isBike(base) }); d.g.position.set(...cfg.eye); d.g.rotation.x = cfg.lean || 0; d.cfg = cfg; d.steer = null; mesh.add(d.g); ud.drv = d; } catch (e) { console.warn('[overpass] driver', e); } }
    // the motorbike's built-in rider makes way for your own driver
    if (isBike(base)) mesh.traverse(o => { if (o.userData.rider) o.visible = !ud.drv && !ud.ckHide; });
  }
  return ud.drv || null;
}
// in a custom car body the driver sits where you put them (your own cockpit view stays at the normal seat)
function placeDriver(d, mesh, seat, own) {
  const e = d.cfg.eye, c = !own && (!!mesh.userData.customKey || String(mesh.userData.model || '').split('+')[0] === 'custom') && seat ? seat : null;
  d.g.position.set(e[0] + (c ? c.x : 0), e[1] + (c ? c.y : 0), e[2] + (c ? c.z : 0)); d.g.scale.setScalar(c ? c.s : 1);
}
const _gripA = [], _eyeV = new THREE.Vector3(), _xAx = new THREE.Vector3(1, 0, 0);
function driverArms(d, steer) { // hands at ten and two on the wheel, turning with it
  if (d.steer !== null && Math.abs(d.steer - steer) < 0.004) return; d.steer = steer;
  _eyeV.set(...d.cfg.eye); const gr = wheelGrips(d.cfg, steer); _gripA.length = 0; for (const v of gr) { v.sub(_eyeV); if (d.cfg.lean) v.applyAxisAngle(_xAx, -d.cfg.lean); _gripA.push(v); } d.setArms(_gripA);
}
BS('19 the front passenger');
// ---------- the front passenger: a dog (billboard) or your own model (companion.js) ----------
const PET_KEY = 'osm.pet.v1';
const cleanPetM = m => { const n = (v, lo, hi, d) => (Number.isFinite(+v) ? Math.max(lo, Math.min(hi, +v)) : d); m = m || {}; return { name: String(m.name || 'Model').slice(0, 24), ext: PART_EXTS.includes(m.ext) ? m.ext : 'glb', size: +m.size || 0, x: n(m.x, -1, 1, 0), y: n(m.y, -1, 1, 0), z: n(m.z, -1, 1, 0), s: n(m.s, 0.2, 3, 1), yaw: n(m.yaw, -180, 180, 0) }; };
let myPet = (() => { try { const v = JSON.parse(localStorage.getItem(PET_KEY) || 'null') || {}; return { kind: ['none', 'dog', 'cat', 'model'].includes(v.kind) ? v.kind : 'dog', coat: DOG_COATS.some(c => c[0] === v.coat) ? v.coat : 'golden', catCoat: CAT_COATS.some(c => c[0] === v.catCoat) ? v.catCoat : 'orange', h: v.h ? String(v.h) : '', m: cleanPetM(v.m), data: null }; } catch { return { kind: 'dog', coat: 'golden', catCoat: 'orange', h: '', m: cleanPetM(null), data: null }; } })();
const savePet = () => { try { localStorage.setItem(PET_KEY, JSON.stringify({ kind: myPet.kind, coat: myPet.coat, catCoat: myPet.catCoat, h: myPet.h, m: myPet.m })); } catch { } saveDriver(true); };
BS('20 Store32 scratch-offs');
// ---------- Store32 scratch-offs (scratch.js) ----------
const TICKET_KEY = 'osm.tickets.v1';
let myTickets = (() => { try { const a = JSON.parse(localStorage.getItem(TICKET_KEY) || '[]'); return Array.isArray(a) ? a.filter(t => t && t.id && Array.isArray(t.cells) && t.cells.length === 6).slice(0, 60) : []; } catch { return []; } })();
const saveTickets = () => { try { localStorage.setItem(TICKET_KEY, JSON.stringify(myTickets)); } catch { } };
const s32 = new ScratchShop({
  score: () => wallet(), spend: n => { pay(n); },
  win: (n, T) => { W.score += n; Audio.chime(10); hudMsg(`${T.name.toUpperCase()} WIN · +${n.toLocaleString()}`, 2200); },
  save: tk => { myTickets.push(tk); saveTickets(); }, tickets: () => myTickets, remove: id => { myTickets = myTickets.filter(t => t.id !== id); saveTickets(); if (garage && garage.shop) renderGarage(); },
  goods: () => SHOP_MENU.map(m => ({ id: m.id, name: m.name, price: m.price, icon: m.icon, desc: m.desc })), buyGood: id => shopBuy(id),
  cases: () => CASES.map(([id, name, col]) => ({ id, name, col, own: myCase.own.includes(id), on: myCase.on === id })), get caseCost() { return CASE_COST; }, caseOp: id => caseOp(id),
  sound: k => { try { if (k === 'scratch') Audio.scratch(); else if (k === 'buy') Audio.chime(4); else Audio.click(); } catch { } }, toast: (m, ms) => toast(m, ms),
});
const vrShop = (() => { try { return new VrShop(); } catch { return null; } })();
BS('21 your own songs');
// ---- your own songs (Music Streamed on the phone): play in the background through the music volume; the game's own music
// steps aside while one is playing ----
const songs = (() => { try { return new SongPlayer(Audio, { onChange: () => { try { if (phoneOS) phoneOS.dirty = true; } catch { } }, duck: on => { try { Audio.setMusic(S.music); } catch { } }, vol: () => S.master * S.musicVol }); } catch (e) { console.warn('[songs]', e); return null; } })();
{ const setM = Audio.setMusic.bind(Audio); Audio.setMusic = on => setM(!!on && !(songs && songs.playing)); }
function setMusicVol(v) { S.musicVol = Math.round(Math.max(0, Math.min(1, v)) * 100) / 100; try { Audio.setVolume('music', S.musicVol); } catch { } try { songs && songs.syncVol(S.master * S.musicVol); } catch { } try { saveSettings(); } catch { } }
BS('22 phone cases');
// ---- phone cases (Store32, 30 points each): tint the phone's body, on screen and in VR ----
const CASE_KEY = 'osm.phone.case.v1', CASE_COST = 30;
const CASES = [
  ['midnight', 'Midnight', '#1c2233'], ['crimson', 'Crimson', '#c8253a'], ['sunset', 'Sunset', '#ff7a2a'], ['lemon', 'Lemon', '#f4d03a'],
  ['mint', 'Mint', '#3fd6a0'], ['sky', 'Sky', '#3aa6ff'], ['lavender', 'Lavender', '#a98bff'], ['bubblegum', 'Bubblegum', '#ff7ab8'],
  ['forest', 'Forest', '#2f7a46'], ['gold', 'Gold', '#d8a84a'], ['snow', 'Snow', '#eef1f5'], ['clear', 'Clear', '#bfe6ff'],
];
let myCase = (() => { try { const v = JSON.parse(localStorage.getItem(CASE_KEY) || 'null') || {}; return { own: Array.isArray(v.own) ? v.own.filter(k => CASES.some(c => c[0] === k)) : [], on: v.on || '' }; } catch { return { own: [], on: '' }; } })();
const saveCase = () => { try { localStorage.setItem(CASE_KEY, JSON.stringify(myCase)); } catch { } };
function applyPhoneCase() {
  const c = CASES.find(k => k[0] === myCase.on), col = c ? c[2] : '';
  try { const b = document.querySelector('.ph-body'); if (b) { if (col) { b.style.setProperty('--case', col); b.classList.add('cased'); b.classList.toggle('clear', c[0] === 'clear'); } else { b.classList.remove('cased', 'clear'); b.style.removeProperty('--case'); } } } catch { }
  try { if (phoneVR && phoneVR.setCase) phoneVR.setCase(col, c && c[0] === 'clear'); } catch { }
}
function caseOp(id) { // buy it (30 points) or put it on; tapping the one you're using takes it off
  const c = CASES.find(k => k[0] === id); if (!c && id) return;
  if (!id || myCase.on === id) { myCase.on = ''; saveCase(); applyPhoneCase(); Audio.click(); return 'off'; }
  if (!myCase.own.includes(id)) {
    if (wallet() < CASE_COST) { toast(`A phone case costs ${CASE_COST} points`); return; }
    pay(CASE_COST); myCase.own.push(id); Audio.chime(4); hudMsg(`${c[1].toUpperCase()} CASE · −${CASE_COST}`, 1400);
  } else Audio.click();
  myCase.on = id; saveCase(); applyPhoneCase(); return 'on';
}
function openStore32() {
  if (vr.presenting && vrShop) { if (vrShop.open) return; const e = vr.rig.position; vrShop.show(player.mesh, new THREE.Vector3(e.x, e.y - 0.14, e.z + 0.5), W.score, myTickets.length); Audio.chime(3); hudMsg('STORE32 · POKE A TICKET TO BUY', 1800); return; }
  if (s32.open) return; // already up: don't rebuild it under your finger
  s32.shop(); Audio.chime(3);
}
const _vrTips = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
function vrShopStep(dt) {
  if (!vrShop || !vrShop.open) return;
  if (!vr.presenting || Math.abs(player.speed) > 6) { vrShop.hide(); return; }
  const tips = []; for (const h of vr.hands || []) { if (!h.src) continue; const n = vr.tips ? vr.tips(h, _vrTips.slice(tips.length)) : 0; for (let i = 0; i < n; i++) tips.push(_vrTips[tips.length]); }
  const i = vrShop.poke(tips, dt); if (i < 0) return;
  if (i === 3) { vrShop.hide(); Audio.click(); return; }
  const T = TIERS[i]; try { vr.pulse(0.5, 40); } catch { }
  if (wallet() < T.cost) { vrShop.flash(`${T.name} costs ${T.cost.toLocaleString()} points`, W.score, myTickets.length); Audio.click(); return; }
  pay(T.cost); myTickets.push(newTicket(T.id)); saveTickets(); Audio.chime(4);
  vrShop.flash(`${T.name} saved in your garage: scratch it on a screen later!`, W.score, myTickets.length);
}
function ticketsHtml() {
  const by = {}; for (const t of myTickets) (by[t.tier] = by[t.tier] || []).push(t);
  return `<div class="gsec"><h4>Scratch-offs <small>${myTickets.length ? myTickets.length + ' saved' : 'none saved'}</small></h4>
    <p class="note">Tickets you bought at a Store32 and haven't scratched yet (tickets bought in VR wait here). Scratch them with your finger or the mouse.</p>
    ${myTickets.length ? `<div class="s32-saved">${myTickets.map(t => { const T = tierOf(t.tier); return `<button class="s32-stub" style="--a:${T.bg[0]};--b:${T.bg[1]};--ink:${T.ink}" data-s32-scratch="${t.id}"><b>${T.name}</b><small>${new Date(t.t).toLocaleDateString()} · tap to scratch</small></button>`; }).join('')}</div>`
      : '<p class="note">Pull up at a Store32 (the orange 3 on the map) to buy some.</p>'}</div>`;
}
function bindTickets(el) { el.querySelectorAll('[data-s32-scratch]').forEach(b => b.onclick = () => { const t = myTickets.find(k => k.id === b.dataset.s32Scratch); if (t) { Audio.click(); s32.scratch(t); } }); }
function iceWanted() {
  if (mode !== 'world') return false;
  if (S.season === 'winter') return true;
  if (S.season !== 'real') return false;
  const lat = Math.abs(seasons.lat || 0), T = seasons.temp, cal = seasons.cal || {};
  if (T != null && T <= -4) return true;
  if (lat >= 70 && (cal.dormant || 0) > 0.3) return true;
  return lat >= 42 && (cal.dormant || 0) > 0.6 && (T == null ? lat >= 50 : T <= 0);
}
function petNet() { return myPet.kind === 'dog' ? 'dog:' + myPet.coat : myPet.kind === 'cat' ? 'cat:' + myPet.catCoat : myPet.kind === 'model' && myPet.h ? 'model' : ''; }
const petShare = metaOnly => { try { if (myPet.kind !== 'model' || !myPet.data) { net.setAsset('pm', null); return; } if (metaOnly) net.setAssetMeta('pm', myPet.m); else net.setAsset('pm', { h: myPet.h, m: myPet.m, data: myPet.data }); } catch { } };
if (myPet.h) idbGet('pet:' + myPet.h).then(d => { if (typeof d === 'string') { myPet.data = d; petShare(); } else { myPet.h = ''; if (myPet.kind === 'model') myPet.kind = 'dog'; savePet(); } }).catch(() => { });
const myCompanion = (() => { try { return new Companion(); } catch (e) { console.warn('[overpass] passenger off:', e); return null; } })();
let petBlockT = 0, petAirT = 0;
// people on foot standing in the road just ahead of you (seconds)
function pedsBlocking(dt) {
  let blocked = false;
  try {
    if (pedestrians && Math.abs(player.speed) < 4) {
      const fx = Math.sin(player.yaw), fz = Math.cos(player.yaw), dir = player.speed < -0.3 ? -1 : 1;
      for (const p of pedestrians.people || []) { const dx = p.x - player.x, dz = p.z - player.z, ahead = (dx * fx + dz * fz) * dir, lat = Math.abs(dx * fz - dz * fx); if (ahead > 0.5 && ahead < 9 && lat < 1.9 && !p.dead && !p.splat) { blocked = true; break; } }
    }
  } catch { }
  petBlockT = blocked ? petBlockT + dt : 0; return petBlockT;
}
function petStep(dt) {
  if (!myCompanion) return;
  const playing = mode === 'world' || mode === 'story', base = carBase();
  // (no dog on the motorbike: the pillion seat is right behind the rider)
  const seats = playing && !NO_DRIVER.has(base) && !isBike(base) ? capacity(base) : 0, riderFront = net.riders ? [...(net.riders.values?.() || [])].some(r => r && r.seat === 0) : false;
  if (!seats || myPet.kind === 'none' || riderFront) { myCompanion.update(dt, { kind: 'none' }); return; }
  petAirT = player.air ? petAirT + dt : 0;
  const ev = myCompanion.update(dt, { mesh: player.mesh, eye: seatEye(base, 0, myDriver.pseat[0]), kind: myPet.kind === 'model' && !myPet.data ? 'dog' : myPet.kind, coat: myPet.kind === 'cat' ? myPet.catCoat : myPet.coat, model: myPet.kind === 'model' ? { h: myPet.h, data: myPet.data, m: myPet.m } : null,
    speed: player.speed, under: !!W.dive, air: !!player.fly || petAirT > 0.6, blocked: pedsBlocking(dt), cam: camera, ckpt: cockpitView() });
  if (ev === 'bark') { try { Audio.woof(); } catch { } }
  if (ev === 'meow') { try { Audio.meow && Audio.meow(); } catch { } }
}
// friends' passengers: their dog (or model) rides in their car too
function petRemote(r, dl, id, dt) {
  const pet = dl && dl.pet, base = String(r.car.model || '').split('+')[0];
  if (!pet || NO_DRIVER.has(base) || isBike(base) || !capacity(base)) { if (r.pet) r.pet.update(dt, { kind: 'none' }); return; }
  if (!r.pet) { try { r.pet = new Companion(); } catch { return; } }
  const sp = r._petP ? Math.hypot(r.x - r._petP[0], r.z - r._petP[1]) / Math.max(dt, 1e-3) : 0; r._petP = [r.x, r.z];
  r._petSp = (r._petSp || 0) + (sp - (r._petSp || 0)) * Math.min(1, dt * 3);
  const a = pet === 'model' ? validPart(net.assets.get(id + '|pm')) : null;
  r.pet.update(dt, { mesh: r.car.mesh, eye: seatEye(base, 0, dl.pseat && dl.pseat[0]), kind: pet === 'model' ? (a ? 'model' : 'none') : pet.startsWith('cat:') ? 'cat' : 'dog', coat: pet.slice(4), model: a, speed: r._petSp, under: false, air: (r.alt || 0) > 3, blocked: 0, cam: camera, ckpt: false });
}
let drvNetSent = false;
BS('23 wristwatches');
// ---- wristwatches (watch.js): bought on the Bespoke Watches site, worn and styled in Garage › Driver ----
const WATCH_KEY = 'osm.watch.v1';
function cleanMyWatch(v) {
  v = v && typeof v === 'object' ? v : {}; const n = (x, lo, hi, d) => Number.isFinite(+x) ? Math.max(lo, Math.min(hi, +x)) : d;
  const own = Array.isArray(v.own) ? [...new Set(v.own.filter(id => watchById(id)))] : [], cols = {};
  for (const w of WATCHES) { const c = v.cols && v.cols[w.id]; const L = cleanWatchLook({ id: w.id, ...(c || {}) }); cols[w.id] = { cs: L.cs, st: L.st, dl: L.dl, ac: L.ac, pat: L.pat, fr: L.fr }; }
  const frames = Array.isArray(v.frames) ? [...new Set(v.frames.filter(id => frameById(id)))] : [];
  for (const w of WATCHES) if (cols[w.id].fr !== 'stock' && !frames.includes(cols[w.id].fr)) cols[w.id].fr = 'stock';
  const cu = v.custom && v.custom.h ? { h: String(v.custom.h).slice(0, 40), ext: PART_EXTS.includes(v.custom.ext) ? v.custom.ext : 'glb', name: String(v.custom.name || 'Watch').slice(0, 24), size: +v.custom.size || 0, rot: (v.custom.rot | 0) & 3, tilt: (v.custom.tilt | 0) & 3, flip: !!v.custom.flip, sz: n(v.custom.sz, 0.02, 0.12, 0.055) } : null;
  const wear = v.wear === 'custom' ? (cu ? 'custom' : null) : own.includes(v.wear) ? v.wear : null;
  return { own, wear, cols, frames, custom: cu, wr: v.wr === 'right' ? 'right' : 'left', x: n(v.x, -0.08, 0.08, 0), y: n(v.y, -0.03, 0.03, 0), tw: n(v.tw, -180, 180, 0), s: n(v.s, 0.6, 1.8, 1), sel: watchById(v.sel) ? v.sel : (own[0] || 'brute') };
}
let myWatch = (() => { try { return cleanMyWatch(JSON.parse(localStorage.getItem(WATCH_KEY) || 'null')); } catch { return cleanMyWatch(null); } })();
const saveWatch = () => { try { localStorage.setItem(WATCH_KEY, JSON.stringify(myWatch)); } catch { } try { saveDriver(true); } catch { } };
// what's on your wrist right now (null = bare wrist); the custom model goes as 'custom' + its adjustments
function watchLook() { const w = myWatch; if (!w.wear) return null; if (w.wear === 'custom') return { id: 'custom', wr: w.wr, x: w.x, y: w.y, tw: w.tw, s: w.s }; return cleanWatchLook({ id: w.wear, ...w.cols[w.wear], wr: w.wr, x: w.x, y: w.y, tw: w.tw, s: w.s }); }
const watchNet = () => { const L = watchLook(); return L && L.id !== 'custom' ? L : null; }; // other players see the built-in watches (not uploaded models)
let watchTpl = null;
(async () => { try { const c = myWatch.custom; if (c && c.h) { const d = await idbGet('watchm:' + c.h); if (d) watchTpl = await modelTemplate({ h: 'watch' + c.h, ext: c.ext, data: d }); } } catch (e) { console.warn('[overpass] watch model:', e); } })();
const watchFile = document.createElement('input'); watchFile.type = 'file'; watchFile.accept = '.glb,.gltf,.obj,.stl'; watchFile.hidden = true; document.body.appendChild(watchFile);
watchFile.addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; const ext = (f.name.split('.').pop() || '').toLowerCase();
  if (!PART_EXTS.includes(ext)) { toast('Use a .glb, .gltf, .obj or .stl file'); return; }
  if (f.size > MAX_PART_BYTES) { toast(`That model is ${fmtBytes(f.size)}. Watch models can be up to ${fmtBytes(MAX_PART_BYTES)}.`, 4000); return; }
  toast('Loading your watch…', 1500);
  try {
    const buf = await f.arrayBuffer(); await testModel(ext, buf); const data = bufToB64(buf), h = hashStr(data), old = myWatch.custom;
    await idbSet('watchm:' + h, data); if (old && old.h && old.h !== h) idbSet('watchm:' + old.h, null);
    watchTpl = await modelTemplate({ h: 'watch' + h, ext, data });
    myWatch.custom = { h, ext, name: f.name.replace(/\.[^.]+$/, '') || 'Watch', size: f.size, rot: 0, tilt: 0, flip: false, sz: 0.055 }; myWatch.wear = 'custom'; saveWatch();
    Audio.chime(4); toast('On your wrist! Turn, flip or size it below if it sits wrong', 3200); renderGarage();
  } catch (err) { console.warn(err); toast('Could not read that model: ' + (err && err.message || err), 4000); }
});
// keep one watch (slot) on a parent at the right spot; base: where on that parent (pos + strap size + whether +Z there points at the elbow)
function wearWatch(slot, parent, look, base) {
  const custom = look && look.id === 'custom', key = !look || !parent ? '' : custom ? (watchTpl ? 'c' + watchTpl.uuid + JSON.stringify(myWatch.custom) : '') : JSON.stringify([look.id, look.fr, look.cs, look.st, look.dl, look.ac, look.pat, base.rx, base.ry]);
  if (slot.key !== key) {
    if (slot.w) { if (slot.w.g.parent) slot.w.g.parent.remove(slot.w.g); try { slot.w.dispose(); } catch { } }
    slot.w = null; slot.key = key;
    if (key) slot.w = custom ? buildCustomWatch(watchTpl, myWatch.custom, { size: myWatch.custom.sz, sink: base.ry * 0.3 }) : buildWatch(look, { rx: base.rx, ry: base.ry });
  }
  const w = slot.w; if (!w) return null;
  if (w.g.parent !== parent) parent.add(w.g);
  const g = w.g, D = Math.PI / 180, tw = look.tw * D + (base.twist || 0);
  g.rotation.set(0, base.flip ? Math.PI : 0, 0); g.rotateZ(tw);
  if (base.up) { const up = base.up + look.y; g.position.set(base.p[0] - Math.sin(tw) * up, base.p[1] + Math.cos(tw) * up, base.p[2] + look.x); } // round the middle of the wrist
  else g.position.set(base.p[0], base.p[1] + look.y, base.p[2] + (base.flip ? -look.x : look.x));
  g.scale.setScalar(look.s); return w;
}
// a driver's arms (avatar.js): the hand group's +Z runs down the forearm toward the hand, +Y out of the back of the hand
function watchOnDriver(slot, d, look, extra) {
  if (!d || !look) { wearWatch(slot, null, null); return; }
  const A = d.arms && d.arms.find(a => a.s === (look.wr === 'right' ? -1 : 1)); if (!A) { wearWatch(slot, null, null); return; }
  const r = d.look && d.look.b === 'f' ? 0.034 : 0.04;
  // turn it round the forearm so the dial faces the driver's eyes (the driver group's origin), like you'd glance at it
  let tw = 0; try { d.g.updateMatrixWorld(true); _wEye.set(0, 0, 0); d.g.localToWorld(_wEye); A.hand.worldToLocal(_wEye); tw = Math.atan2(-_wEye.x, _wEye.y); } catch { }
  const w = wearWatch(slot, A.hand, look, { p: [0, 0, -0.075], rx: r + 0.005, ry: r + 0.002, twist: tw, up: r + 0.002 }); if (w) w.tick(extra);
}
const _wEye = new THREE.Vector3();
const watchSlots = { drv: {}, vr: {} };
function watchStep() {
  const look = watchLook(), d = player.mesh.userData.drv;
  const extra = look && look.id === 'pulse' ? { a: `${Math.round(Math.abs(toUnits(player.speed || 0)))} ${S.units === 'kmh' ? 'km/h' : 'mph'}`, b: `${(W.score | 0).toLocaleString()} pts` } : null;
  watchOnDriver(watchSlots.drv, d && d.g.visible ? d : null, look, extra);
  // VR: on your real glove (controllers) or the tracked hand's wrist joint
  let tgt = null, base = null;
  if (vr.presenting && look) for (const h of vr.hands) {
    if (!h.src || (h.src.handedness || 'left') !== look.wr) continue;
    if (h.tracked) { const j = h.hand && h.hand.joints && h.hand.joints['wrist']; if (j) { tgt = j; base = { p: [0, 0.028, 0.035], rx: 0.034, ry: 0.028, flip: true }; } }
    else if (h.model) { tgt = h.model; base = { p: [0, 0.014, 0.075], rx: 0.036, ry: 0.029, flip: true }; }
  }
  const w = wearWatch(watchSlots.vr, tgt, tgt ? look : null, base || {}); if (w) w.tick(extra);
}
function driverStep() {
  try { watchStep(); } catch (e) { if (!W.watchFail) { W.watchFail = 1; console.warn('[overpass] watch:', e); } }
  if (!drvNetSent) { drvNetSent = true; try { net.setDriver(driverNet()); } catch { } }
  const playing = mode === 'world' || mode === 'story';
  const d = syncDriver(player.mesh, player.model, playing && myDriver.on && !foot ? myDriver.look : null); if (!d) return;
  const inCk = cockpitView() && !!cockpit && cockpit.group.visible;
  d.g.visible = true; d.setParts(myParts); d.view(inCk, vr.presenting); placeDriver(d, player.mesh, myDriver.seat, inCk);
  // in VR your driver's arms reach to wherever your real hands are
  if (inCk && vr.presenting && vr.hands) {
    const T = [null, null]; d.g.updateMatrixWorld(true);
    for (const h of vr.hands) { if (!h.src) continue; const p = vr.palmPos ? vr.palmPos(h, new THREE.Vector3()) : h.grip.getWorldPosition(new THREE.Vector3()); T[h.src.handedness === 'right' ? 0 : 1] = d.g.worldToLocal(p); }
    if (T[0] || T[1]) { d.steer = null; d.setArms(T); return; }
  }
  driverArms(d, inCk ? cockpit.wheel.rotation.z : (player.steer || 0) * maxRot(d.cfg));
}
// a little turntable preview in the Driver tab
let drvPrev = null, drvEdit = null, drvZoom = false, drvFaceTab = 'Head', drvEditT = 0, drvBodyTab = 'Body';
function driverPreview(el) {
  const host = el.querySelector('#drvPrev'); if (!host) return;
  try {
    if (!drvPrev) {
      const r = new THREE.WebGLRenderer({ antialias: true, alpha: true }); r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); r.setSize(220, 240); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping;
      const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight('#e8eeff', '#4a3f36', 1.3)); const sun = new THREE.DirectionalLight('#ffffff', 2.2); sun.position.set(1.5, 2, 2.5); sc.add(sun);
      const cam = new THREE.PerspectiveCamera(32, 220 / 240, 0.05, 20); cam.position.set(1.05, -0.02, 1.3); cam.lookAt(0, -0.3, 0.08);
      const whl = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.022, 10, 32), new THREE.MeshStandardMaterial({ color: '#1c1d22', roughness: 0.5 })); whl.position.set(0, -0.3, 0.4); whl.rotation.x = -0.42;
      drvPrev = { r, sc, cam, whl, d: null, sig: '', t: 0, raf: 0 };
    }
    const P = drvPrev, whl = P.whl;
    const rebuild = () => { const lk = drvEdit || myDriver.look, fast = !!drvEdit, sig = JSON.stringify(lk) + fast; if (P.sig === sig) return; const now = performance.now(); if (fast && now - (P.bt || 0) < 90) return; P.bt = now; if (P.d) { P.sc.remove(P.d.g); P.d.g.remove(whl); try { P.d.dispose(); } catch { } } P.d = buildDriver(lk, { fast }); P.d.setArms([new THREE.Vector3(-0.149, -0.226, 0.367), new THREE.Vector3(0.149, -0.226, 0.367)]); P.d.g.add(whl); P.sc.add(P.d.g); P.sig = sig; };
    // phones: the garage panel is a short sheet at the bottom, so the preview floats over the top-left of the screen instead
    const ws = host.closest('#workshop'), float = !!ws && window.innerWidth <= 760;
    let fl = document.getElementById('drvFloat');
    if (float && !fl) { fl = document.createElement('div'); fl.id = 'drvFloat'; fl.className = 'drv-float'; document.body.appendChild(fl); }
    if (fl) fl.hidden = !float;
    rebuild(); (float ? fl : host).appendChild(P.r.domElement);
    cancelAnimationFrame(P.raf); let last = performance.now(), zk = drvZoom ? 1 : 0;
    const loop = now => {
      if (!host.isConnected || (ws && ws.hidden)) { if (fl) fl.hidden = true; return; } const dt = Math.min(0.1, (now - last) / 1000); P.t += dt; last = now; rebuild(); P.d.setParts(myParts);
      zk += ((drvZoom ? 1 : 0) - zk) * Math.min(1, dt * 6); P.d.g.rotation.y = Math.sin(P.t * 0.5) * (0.45 - 0.2 * zk);
      P.cam.position.set(1.05 - 0.83 * zk, -0.02 + 0.05 * zk, 1.3 - 0.72 * zk); P.cam.lookAt(0, -0.3 + 0.32 * zk, 0.08 - 0.05 * zk);
      P.r.render(P.sc, P.cam); P.raf = requestAnimationFrame(loop);
    };
    P.raf = requestAnimationFrame(loop);
  } catch (e) { host.hidden = true; }
}
// [field, label, step, min, max, format]
const cmF = v => `${Math.round(v * 100)} cm`, degF = v => `${Math.round(v)}°`, pctF = v => `${Math.round(v * 100)}%`;
const PART_ROWS = [['x', 'Side to side', 0.01, -1, 1, cmF], ['y', 'Down · up', 0.01, -1, 1, cmF], ['z', 'Back · forward', 0.01, -1, 1, cmF], ['s', 'Size', 0.05, 0.1, 4, pctF], ['yaw', 'Turn', 15, -180, 180, degF], ['pitch', 'Tilt', 15, -180, 180, degF], ['roll', 'Roll', 15, -180, 180, degF]];
const PSEAT_ROWS = [['x', 'Side to side', 0.05, -2, 2, cmF], ['y', 'Down · up', 0.05, -2, 3, cmF], ['z', 'Back · forward', 0.05, -3, 3, cmF]];
let drvSeatSel = 0, drvSeatShow = false;
const carBase = () => String(player.model || '').split('+')[0];
const seatNames = () => { const n = capacity(carBase()); return ['Driver', ...(n >= 1 ? ['Front passenger'] : []), ...(n >= 2 ? ['Rear, behind driver'] : []), ...(n >= 3 ? ['Rear, other side'] : [])]; };
const rhd = () => myDriver.seat.x < -0.1;
// glowing stand-ins in every seat of your car while you set them up (orange = the one you're moving)
let seatGhostG = null;
const ghostMat = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.55, depthTest: false, depthWrite: false });
const GHOST_ON = ghostMat('#ff9a2a'), GHOST_OFF = ghostMat('#4fd8ff');
function seatGhosts() {
  const want = drvSeatShow && garage && garage.shop && garage.shop.tab === 'driver' && (mode === 'world' || mode === 'story');
  if (!want) { if (seatGhostG) { seatGhostG.parent && seatGhostG.parent.remove(seatGhostG); seatGhostG = null; } return; }
  const base = carBase(), cfg = cockpitFor(base), n = 1 + capacity(base), key = base + n;
  if (!seatGhostG || seatGhostG.parent !== player.mesh || seatGhostG.userData.key !== key) {
    if (seatGhostG && seatGhostG.parent) seatGhostG.parent.remove(seatGhostG);
    seatGhostG = new THREE.Group(); seatGhostG.name = 'seat-ghosts'; seatGhostG.userData.cockpit = true; seatGhostG.userData.key = key; seatGhostG.userData.list = [];
    for (let i = 0; i < n; i++) {
      const d = buildDriver(defaultDriver(i % 2 ? 'f' : 'm')); if (i === 0) { const e = new THREE.Vector3(...cfg.eye); d.setArms(wheelGrips(cfg, 0).map(v => v.sub(e))); }
      d.g.traverse(o => { if (o.isMesh) { o.renderOrder = 20; o.castShadow = false; } }); seatGhostG.add(d.g); seatGhostG.userData.list.push(d.g);
    }
    player.mesh.add(seatGhostG);
  }
  seatGhostG.userData.list.forEach((g, i) => {
    const sel = i === drvSeatSel, m = sel ? GHOST_ON : GHOST_OFF; g.traverse(o => { if (o.isMesh && o.material !== m) o.material = m; });
    if (i === 0) { const e = cfg.eye, st = myDriver.seat; g.position.set(e[0] + st.x, e[1] + st.y, e[2] + st.z); g.scale.setScalar(st.s); }
    else { const p = seatEye(base, i - 1, myDriver.pseat[i - 1]); g.position.set(p[0], p[1], p[2]); g.scale.setScalar(1); }
  });
}
const SEAT_ROWS = [['x', 'Side to side', 0.05, -2, 2, cmF], ['y', 'Down · up', 0.05, -2, 3, cmF], ['z', 'Back · forward', 0.05, -3, 3, cmF], ['s', 'Size', 0.05, 0.3, 3, pctF]];
const adjRows = (kind, rows, obj) => rows.map(([f, label, , , , fmt]) => `<div class="lt-row"><span>${label}</span><button data-dadj="${kind}:${f}:-1" aria-label="${label} less">−</button><em data-dval="${kind}:${f}">${fmt(obj[f])}</em><button data-dadj="${kind}:${f}:1" aria-label="${label} more">+</button></div>`).join('');
function watchHtml() {
  const w = myWatch, cur = w.wear === 'custom' ? (w.custom ? w.custom.name : 'your model') : w.wear ? watchById(w.wear).name : 'bare wrist';
  const shopNote = `<p class="note">Buy watches on <b>Bespoke Watches</b>: open your phone, then the browser. Every watch you buy shows up here to wear and style. You see it on your arm in the cockpit (and on your real wrist in VR), and other players see it on your driver.</p>`;
  const list = [['', 'None'], ...w.own.map(id => [id, watchById(id).name]), ...(w.custom ? [['custom', 'My model']] : [])];
  let body = `<div class="dseg">${list.map(([id, n]) => `<button class="${(w.wear || '') === id ? 'on' : ''}" data-wwear="${id}">${escapeHtml(n)}</button>`).join('')}</div>`;
  const sw = (k, cur) => `<div class="swatches dsw">${WATCH_COLORS.map(c => `<button class="swatch ${c === cur ? 'on' : ''}" data-wcol="${k}:${c}" aria-label="colour ${c}"><i style="background:${c}"></i></button>`).join('')}</div>`;
  if (w.wear && w.wear !== 'custom') {
    const c = w.cols[w.wear];
    body += `<h5 class="orn-h">Case</h5>${sw('cs', c.cs)}<h5 class="orn-h">Strap</h5>${sw('st', c.st)}
      <div class="dseg">${STRAP_PATTERNS.map(([id, n]) => `<button class="${c.pat === id ? 'on' : ''}" data-wpat="${id}">${n}</button>`).join('')}</div>
      <h5 class="orn-h">Frame <small>case shape${w.frames.length ? '' : ': buy more on Bespoke Watches'}</small></h5><div class="dseg"><button class="${c.fr === 'stock' ? 'on' : ''}" data-wfr="stock">Its own (${frameById(stockFrame(watchById(w.wear).style)).name})</button>${w.frames.map(f => `<button class="${c.fr === f ? 'on' : ''}" data-wfr="${f}">${frameById(f).name}</button>`).join('')}</div>
      <h5 class="orn-h">Dial</h5>${sw('dl', c.dl)}<h5 class="orn-h">Hands &amp; markers</h5>${sw('ac', c.ac)}
      <div class="av-actions"><button class="ghost sm" data-wreset>Back to its own colours</button></div>`;
  }
  if (w.wear) {
    const row = (k, label, val) => `<div class="lt-row"><span>${label}</span><button data-wadj="${k}:-1" aria-label="${label} less">−</button><em>${val}</em><button data-wadj="${k}:1" aria-label="${label} more">+</button></div>`;
    body += `<h5 class="orn-h">Wrist</h5><div class="dseg"><button class="${w.wr === 'left' ? 'on' : ''}" data-wwr="left">Left wrist</button><button class="${w.wr === 'right' ? 'on' : ''}" data-wwr="right">Right wrist</button></div>
      <h5 class="orn-h">Placement</h5>${row('x', 'Toward elbow · hand', Math.round(w.x * 1000) + ' mm')}${row('y', 'Down · up', Math.round(w.y * 1000) + ' mm')}${row('tw', 'Turn round the wrist', Math.round(w.tw) + '°')}${row('s', 'Size', Math.round(w.s * 100) + '%')}
      <div class="av-actions"><button class="ghost sm" data-wplace-reset>Reset placement</button></div>`;
  }
  const c = w.custom;
  body += c ? `<h5 class="orn-h">Your own watch model</h5><div class="cl-card"><div class="ic">3D</div><div class="tx"><b>${escapeHtml(c.name)}</b><small>${escapeHtml(c.ext.toUpperCase())} · ${fmtBytes(c.size || 0)}${watchTpl ? '' : ' · loading…'}</small></div></div>
      <p class="note">Doesn't sit right? Turn and tilt it until the face looks up off the wrist, flip it if it's upside down, then size it. Placement above nudges it along the arm.</p>
      <div class="dseg"><button data-wm="rot">↻ Turn 90°</button><button data-wm="tilt">⤾ Tilt 90°</button><button data-wm="flip">⇅ Flip over</button><button data-wm="sz:-0.005">Smaller</button><button data-wm="sz:0.005">Bigger</button></div>
      <div class="av-actions">${w.wear !== 'custom' ? '<button class="ghost sm" data-wwear="custom">Wear my model</button>' : ''}<button class="ghost sm" data-wup>Replace model</button><button class="ghost sm danger" data-wmdel>Remove model</button></div>`
    : `<div class="av-actions"><button class="ghost sm" data-wup>Upload your own watch model</button></div><p class="note">GLB, GLTF, OBJ or STL, up to ${fmtBytes(MAX_PART_BYTES)}. It's sized to a watch and put on your wrist; then turn, tilt, flip and nudge it.</p>`;
  return `<div class="gsec"><h4>Wristwatch <small>${escapeHtml(cur)}</small></h4>${w.own.length || w.custom ? '' : shopNote}${body}${w.own.length || w.custom ? shopNote : ''}</div>`;
}
function bindWatch(el) {
  const W2 = myWatch, done = () => { saveWatch(); Audio.click(); renderGarage(); };
  el.querySelectorAll('[data-wwear]').forEach(b => b.onclick = () => { const id = b.dataset.wwear; W2.wear = id === 'custom' ? (W2.custom ? 'custom' : null) : W2.own.includes(id) ? id : null; done(); });
  el.querySelectorAll('[data-wcol]').forEach(b => b.onclick = () => { const [k, c] = b.dataset.wcol.split(':'); if (W2.wear && W2.cols[W2.wear]) W2.cols[W2.wear][k] = c; done(); });
  el.querySelectorAll('[data-wpat]').forEach(b => b.onclick = () => { if (W2.wear && W2.cols[W2.wear]) W2.cols[W2.wear].pat = b.dataset.wpat; done(); });
  el.querySelectorAll('[data-wreset]').forEach(b => b.onclick = () => { const d = watchById(W2.wear); if (d) W2.cols[d.id] = { cs: d.c[0], st: d.c[1], dl: d.c[2], ac: d.c[3], pat: d.pat, fr: W2.cols[d.id].fr }; done(); });
  el.querySelectorAll('[data-wfr]').forEach(b => b.onclick = () => { const f = b.dataset.wfr; if (W2.wear && W2.cols[W2.wear] && (f === 'stock' || W2.frames.includes(f))) W2.cols[W2.wear].fr = f; done(); });
  el.querySelectorAll('[data-wwr]').forEach(b => b.onclick = () => { W2.wr = b.dataset.wwr === 'right' ? 'right' : 'left'; done(); });
  const STEP = { x: [0.005, -0.08, 0.08], y: [0.002, -0.03, 0.03], tw: [10, -180, 180], s: [0.05, 0.6, 1.8] };
  el.querySelectorAll('[data-wadj]').forEach(b => b.onclick = () => { const [k, d] = b.dataset.wadj.split(':'), [st, lo, hi] = STEP[k]; W2[k] = Math.max(lo, Math.min(hi, Math.round((W2[k] + st * +d) * 1000) / 1000)); done(); });
  el.querySelectorAll('[data-wplace-reset]').forEach(b => b.onclick = () => { W2.x = 0; W2.y = 0; W2.tw = 0; W2.s = 1; done(); });
  el.querySelectorAll('[data-wup]').forEach(b => b.onclick = () => watchFile.click());
  el.querySelectorAll('[data-wm]').forEach(b => b.onclick = () => { const c = W2.custom; if (!c) return; const m = b.dataset.wm; if (m === 'rot') c.rot = (c.rot + 1) & 3; else if (m === 'tilt') c.tilt = (c.tilt + 1) & 3; else if (m === 'flip') c.flip = !c.flip; else { const v = +m.split(':')[1]; c.sz = Math.max(0.02, Math.min(0.12, c.sz + v)); } done(); });
  el.querySelectorAll('[data-wmdel]').forEach(b => b.onclick = () => { const c = W2.custom; if (c && c.h) idbSet('watchm:' + c.h, null); W2.custom = null; watchTpl = null; if (W2.wear === 'custom') W2.wear = null; done(); });
}
// buying on the phone (web.js › Bespoke Watches): goes straight onto your wrist
function buyFrameOnline(id) {
  const f = frameById(id); if (!f) return { ok: false, msg: 'Not found' };
  const on = myWatch.wear && myWatch.wear !== 'custom' ? myWatch.wear : null, nm = on ? watchById(on).name : '';
  if (myWatch.frames.includes(id)) { if (!on) return { ok: false, msg: `You own the ${f.name} frame. Put a watch on first.` }; myWatch.cols[on].fr = id; saveWatch(); try { renderGarage(); } catch { } return { ok: true, msg: `Your ${nm} now has the ${f.name} frame.` }; }
  if (wallet() < f.price) { Audio.beep && Audio.beep(false); return { ok: false, msg: `The ${f.name} frame costs ${f.price.toLocaleString()} points. You have ${(wallet() | 0).toLocaleString()}.` }; }
  pay(f.price); myWatch.frames.push(id); if (on) myWatch.cols[on].fr = id; saveWatch(); Audio.chime(5);
  hudMsg(`${f.name.toUpperCase()} FRAME · −${f.price.toLocaleString()}`, 2000); try { renderGarage(); } catch { }
  return { ok: true, msg: on ? `${f.name} frame bought and fitted to your ${nm}. Any watch can wear it (Garage › Driver).` : `${f.name} frame bought. Any watch can wear it (Garage › Driver).` };
}
function buyWatchOnline(id) {
  const w = watchById(id); if (!w) return { ok: false, msg: 'Not found' };
  if (myWatch.own.includes(id)) { myWatch.wear = id; saveWatch(); try { renderGarage(); } catch { } return { ok: true, msg: `You're wearing the ${w.name}.` }; }
  if (wallet() < w.price) { Audio.beep && Audio.beep(false); return { ok: false, msg: `${w.name} costs ${w.price.toLocaleString()} points. You have ${(wallet() | 0).toLocaleString()}.` }; }
  pay(w.price); myWatch.own.push(id); myWatch.wear = id; saveWatch(); Audio.chime(6);
  hudMsg(`${w.name.toUpperCase()} · −${w.price.toLocaleString()} · ON YOUR WRIST`, 2200); try { renderGarage(); } catch { }
  return { ok: true, msg: `${w.name} bought and on your wrist! Style it in Garage › Driver.` };
}
function driverHtml() {
  if (drvSeatSel >= seatNames().length) drvSeatSel = 0;
  const L = myDriver.look, base = String(player.model).split('+')[0];
  const seg = (k, list, cur) => `<div class="dseg">${list.map(([id, n]) => `<button class="${id === cur ? 'on' : ''}" data-drv="${k}:${id}">${n}</button>`).join('')}</div>`;
  const dots = (k, list, cur) => `<div class="swatches dsw">${list.map(c => `<button class="swatch ${c === cur ? 'on' : ''}" data-drv="${k}:${c}" aria-label="colour ${c}"><i style="background:${c}"></i></button>`).join('')}</div>`;
  const slotName = id => PART_SLOTS.find(p => p[0] === id)[1], a = myParts[drvSlot], builtIn = { head: 'built-in head', top: 'built-in chest', pants: 'built-in hips' }[drvSlot];
  let card;
  if (!a) card = `<div class="cl-card"><div class="ic">+</div><div class="tx"><b>Upload a ${slotName(drvSlot).toLowerCase()} model</b>
      <small>GLB, GLTF, OBJ or STL, up to ${fmtBytes(MAX_PART_BYTES)}.${drvSlot === 'head' ? ' A 3D face scan from a phone app works well (export it as GLB with its texture).' : ''} It's sized to fit and put in place, then nudge it with the buttons.</small>
      <div class="av-actions"><button class="ghost sm" data-dpart-pick>Upload model</button></div></div></div>`;
  else {
    const m = a.m;
    card = `<div class="cl-card"><div class="ic">3D</div><div class="tx"><b>${escapeHtml(m.name)}</b>
      <small>${escapeHtml(m.ext.toUpperCase())} · ${fmtBytes(m.size || 0)}${a.data ? '' : ' · loading…'}</small>
      <div class="av-actions"><button class="ghost sm" data-dpart-on>${m.on ? 'Hide it' : 'Show it'}</button><button class="ghost sm" data-dpart-hide aria-pressed="${!!m.hide}">${m.hide ? `Show ${builtIn} too` : `Hide ${builtIn}`}</button><button class="ghost sm" data-dpart-pick>Replace</button><button class="ghost sm" data-dpart-del>${drvDel === drvSlot ? 'Tap again to remove' : 'Remove'}</button></div>
      <h5 class="orn-h">Placement <small>hold + or − to keep going</small></h5>${adjRows('p', PART_ROWS, m)}
      ${drvSlot === 'head' ? `<p class="note">${m.fit === 0 ? 'Free: the model is just sized and centred on the head. Glue it to put a face scan on the face.' : 'Glued to the face: the scan is turned to face forwards, made right side out, sized to a real head and its nose put on the driver\'s nose, so it turns with the head. Use the buttons to fine-tune.'}</p>` : ''}<div class="av-actions">${drvSlot === 'head' ? `<button class="ghost sm" data-dpart-fit aria-pressed="${m.fit !== 0}">${m.fit === 0 ? 'Glue to face' : 'Glued to face · unglue'}</button>` : ''}<button class="ghost sm" data-dpart-snap="180">Turn around</button><button class="ghost sm" data-dpart-snap="up">Stand it up</button><button class="ghost sm" data-dpart-reset>Reset placement</button></div></div></div>`;
  }
  const custom = !!player.mesh.userData.customKey || base === 'custom';
  return `<div class="drv-stick"><div id="drvPrev" class="drv-prev"></div></div>
    <div class="gsec"><h4>Your driver <small>${myDriver.on ? 'in the seat' : 'hidden'}</small></h4>
    <p class="note">The person behind your wheel. Passengers riding with you and other players see them; from your own seat you see your body and your arms on the wheel (in VR your real hands take over).${NO_DRIVER.has(base) ? ' Your current car (formula / bike) keeps its own helmeted rider.' : ''}</p>
    <div class="av-actions"><button class="ghost sm" data-drv-on aria-pressed="${myDriver.on}">${myDriver.on ? 'Driver shown · hide' : 'Driver hidden · show'}</button><button class="ghost sm" data-drv-rand>Surprise me</button></div></div>
    <div class="gsec"><h4>Style</h4>${seg('style', [['s', 'Simple'], ['r', 'Realistic']], L.style || 's')}
      <p class="note">${(L.style || 's') === 'r' ? 'Realistic: a sculpted head with a painted face, real eyes and eyelids. Every face slider below shapes it.' : 'Simple: a cartoony, toy-like head. The face sliders below still nudge it; switch to Realistic for the full face editor.'}</p></div>
    <div class="gsec"><h4>Build</h4>${seg('b', [['m', 'Masculine'], ['f', 'Feminine']], L.b)}</div>
    <div class="gsec"><h4>Body <small>proportions</small></h4>
      <div class="dseg">${BODY_GROUPS.map(gn => `<button class="${gn === drvBodyTab ? 'on' : ''}" data-dbody-tab="${gn}">${gn}</button>`).join('')}</div>
      <div class="fsl-list">${BODY_SLIDERS.filter(f => f[0] === drvBodyTab).map(([, k, label]) => `<label class="fsl"><span>${label}</span><input type="range" min="-100" max="100" step="1" value="${Math.round(((L.body || {})[k] || 0) * 100)}" data-body="${k}" aria-label="${label}"></label>`).join('')}</div>
      <p class="note">Double-tap a slider to put it back to average. Height and limb lengths carry through to standing and walking about.</p>
      <div class="av-actions"><button class="ghost sm" data-dbody-rand>Random body</button><button class="ghost sm" data-dbody-reset>Reset ${drvBodyTab.toLowerCase()}</button><button class="ghost sm" data-dbody-resetall>Reset whole body</button></div></div>
    <div class="gsec"><h4>Face <small>${(L.style || 's') === 'r' ? 'realistic' : 'simple'}</small></h4>
      <div class="dseg">${FACE_GROUPS.map(gn => `<button class="${gn === drvFaceTab ? 'on' : ''}" data-dface-tab="${gn}">${gn}</button>`).join('')}</div>
      <div class="fsl-list">${FACE_SLIDERS.filter(f => f[0] === drvFaceTab).map(([, k, label]) => { const z = ZERO_ONE.has(k), v = Math.round(((L.face || {})[k] || (k === 'blush' ? (L.b === 'f' ? 0.35 : 0.08) : 0)) * 100); return `<label class="fsl"><span>${label}</span><input type="range" min="${z ? 0 : -100}" max="100" step="1" value="${v}" data-face="${k}" aria-label="${label}"></label>`; }).join('')}</div>
      ${drvFaceTab === 'Eyes' ? `<h5 class="orn-h">Eye colour</h5><div class="swatches dsw">${EYE_COLORS.map(([id, c]) => `<button class="swatch ${((L.face || {}).eye || 'brown') === id ? 'on' : ''}" data-dface-eye="${id}" aria-label="${id} eyes"><i style="background:${c}"></i></button>`).join('')}</div>` : ''}
      ${drvFaceTab === 'Mouth' ? `<h5 class="orn-h">Lip colour</h5><div class="dseg">${LIP_TINTS.map(([id]) => `<button class="${((L.face || {}).lip || 'natural') === id ? 'on' : ''}" data-dface-lip="${id}">${id[0].toUpperCase() + id.slice(1)}</button>`).join('')}</div>` : ''}
      <div class="av-actions"><button class="ghost sm" data-dface-zoom aria-pressed="${drvZoom}">${drvZoom ? 'Show whole body' : 'Close-up of the face'}</button><button class="ghost sm" data-dface-rand>Random face</button><button class="ghost sm" data-dface-reset>Reset ${drvFaceTab.toLowerCase()}</button><button class="ghost sm" data-dface-resetall>Reset whole face</button></div></div>
    <div class="gsec"><h4>Skin</h4><div class="swatches">${SKINS.map(([id, n, c]) => `<button class="swatch ${id === L.skin ? 'on' : ''}" data-drv="skin:${id}"><i style="background:${c}"></i>${n}</button>`).join('')}</div></div>
    <div class="gsec"><h4>Hair</h4>${seg('hair', HAIRS, L.hair)}${dots('hc', HAIR_COLORS, L.hc)}</div>
    <div class="gsec"><h4>Facial hair</h4>${seg('beard', BEARDS, L.beard)}</div>
    <div class="gsec"><h4>Hat &amp; glasses</h4>${seg('hat', HATS, L.hat)}${seg('glasses', [[0, 'No glasses'], [1, 'Sunglasses']], L.glasses)}</div>
    <div class="gsec"><h4>Top</h4>${dots('top', TOP_COLORS, L.top)}</div>
    <div class="gsec"><h4>Trousers</h4>${dots('pants', PANTS_COLORS, L.pants)}</div>
    ${watchHtml()}
    <div class="gsec"><h4>Your own models <small>head · top · pants</small></h4>
    <p class="note">Wear your own 3D models as the head, top or trousers. Arms and legs always stay on, so tops and pants work like layers: size and nudge them to fit over the body. Friends in multiplayer see them too (big files take a while to reach them).</p>
    <div class="dseg">${PART_SLOTS.map(([id, n]) => `<button class="${id === drvSlot ? 'on' : ''}" data-dpart-slot="${id}">${n}${myParts[id] ? ' ✓' : ''}</button>`).join('')}</div>
    <div class="custom-grid">${card}</div></div>
    ${petHtml()}
    <div class="gsec"><h4>Seats in custom cars <small>${custom ? 'your car is custom' : 'for uploaded car models'}</small></h4>
    <p class="note">For your own uploaded car model (or custom frame): line up where your driver and your passengers sit with your model's cabin. Glowing stand-ins show each seat in the car while you set them (the selected one in orange). Got a right-hand-drive (UK / European / Japanese) model? Tap <b>Swap sides</b>. Passengers riding with you use your seat positions. Your own cockpit view doesn't move.${custom ? '' : ' <b>These only apply once your car has a custom body.</b>'}</p>
    <div class="dseg">${seatNames().map((n, i) => `<button class="${i === drvSeatSel ? 'on' : ''}" data-dseat-pick="${i}">${n}</button>`).join('')}</div>
    ${drvSeatSel === 0 ? adjRows('s', SEAT_ROWS, myDriver.seat) : adjRows('q', PSEAT_ROWS, myDriver.pseat[drvSeatSel - 1])}
    <div class="av-actions"><button class="ghost sm" data-dseat-show aria-pressed="${drvSeatShow}">${drvSeatShow ? 'Hide the seat stand-ins' : 'Show the seat stand-ins'}</button><button class="ghost sm" data-dseat-swap>${rhd() ? 'Swap sides back (left-hand drive)' : 'Swap sides (right-hand drive)'}</button><button class="ghost sm" data-dseat-reset>Reset ${drvSeatSel === 0 ? 'driver seat' : 'this seat'}</button></div></div>`;
}
const PET_ROWS = [['x', 'Side to side', 0.02, -1, 1, cmF], ['y', 'Down · up', 0.02, -1, 1, cmF], ['z', 'Back · forward', 0.02, -1, 1, cmF], ['s', 'Size', 0.05, 0.2, 3, pctF], ['yaw', 'Turn', 15, -180, 180, degF]];
function petHtml() {
  const k = myPet.kind, seg = `<div class="dseg">${[['none', 'Nobody'], ['dog', 'Dog'], ['cat', 'Cat'], ['model', 'Your model']].map(([id, n]) => `<button class="${id === k ? 'on' : ''}" data-pet="${id}">${n}</button>`).join('')}</div>`;
  let body = '';
  if (k === 'dog') body = `<p class="note">Your dog sits up beside you, sits looking at you when you stop, sticks its head out of the window with its tongue flapping when you go fast, and barks out of the window if people on foot block the road for more than a second. It wears a little scuba mask under water and a flying helmet in the air.</p>
    <div class="swatches">${DOG_COATS.map(([id, n, c]) => `<button class="swatch ${id === myPet.coat ? 'on' : ''}" data-pet-coat="${id}"><i style="background:${c}"></i>${n}</button>`).join('')}</div>`;
  else if (k === 'cat') body = `<p class="note">Your cat sits beside you and flicks its tail, curls up for a nap now and then (more on long smooth drives), and sometimes bats a ball of yarn around the seat. It stays well away from the window, and gives people on foot blocking the road a loud MEOW. It gets the scuba mask underwater and the flying helmet in the air too.</p><h5 class="orn-h">Coat</h5>
    <div class="swatches">${CAT_COATS.map(([id, n, c]) => `<button class="swatch ${id === myPet.catCoat ? 'on' : ''}" data-pet-cat="${id}"><i style="background:${c}"></i>${n}</button>`).join('')}</div>`;
  else if (k === 'model') {
    const m = myPet.m;
    body = myPet.h ? `<div class="custom-grid"><div class="cl-card"><div class="ic">3D</div><div class="tx"><b>${escapeHtml(m.name)}</b><small>${escapeHtml(m.ext.toUpperCase())} · ${fmtBytes(m.size || 0)}${myPet.data ? '' : ' · loading…'}</small>
      <div class="av-actions"><button class="ghost sm" data-pet-pick>Replace</button><button class="ghost sm" data-pet-reset>Reset placement</button><button class="ghost sm danger" data-pet-del>Remove</button></div>
      <h5 class="orn-h">Placement <small>hold + or − to keep going</small></h5>${adjRows('c', PET_ROWS, m)}</div></div></div>`
      : `<div class="custom-grid"><div class="cl-card"><div class="ic">+</div><div class="tx"><b>Upload a passenger model</b><small>GLB, GLTF, OBJ or STL, up to ${fmtBytes(MAX_PART_BYTES)}: a pet, a friend, a mascot… It's sized to sit in the seat, then nudge it with the buttons.</small>
      <div class="av-actions"><button class="ghost sm" data-pet-pick>Upload model</button></div></div></div></div>`;
  }
  return `<div class="gsec"><h4>Front passenger <small>${k === 'dog' ? 'your dog' : k === 'cat' ? 'your cat' : k === 'model' ? 'your model' : 'empty seat'}</small></h4>${seg}${body}
    <p class="note">Friends in multiplayer see your passenger too. A friend riding in your front seat takes its place.</p></div>`;
}
const petFile = document.createElement('input'); petFile.type = 'file'; petFile.accept = '.glb,.gltf,.obj,.stl'; petFile.hidden = true; document.body.appendChild(petFile);
petFile.addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  const ext = (f.name.split('.').pop() || '').toLowerCase();
  if (!PART_EXTS.includes(ext)) { toast('Use a .glb, .gltf, .obj or .stl file'); return; }
  if (f.size > MAX_PART_BYTES) { toast(`That model is ${fmtBytes(f.size)}. Passenger models can be up to ${fmtBytes(MAX_PART_BYTES)}, so try a lighter version.`, 4200); return; }
  toast('Loading your model…', 1500);
  try {
    const buf = await f.arrayBuffer(); await testModel(ext, buf);
    const data = bufToB64(buf), h = hashStr(data), old = myPet.h;
    await idbSet('pet:' + h, data); if (old && old !== h) idbSet('pet:' + old, null);
    myPet = { ...myPet, kind: 'model', h, data, m: cleanPetM({ name: f.name.replace(/\.[^.]+$/, '') || 'Model', ext, size: f.size }) }; savePet(); petShare();
    Audio.chime(4); toast('Your passenger is in the front seat. Nudge it into place with the + / − buttons', 3600); renderGarage();
  } catch (err) { console.warn(err); toast('Could not read that model: ' + (err && err.message || err), 4500); }
});
function bindDriver(el) {
  bindWatch(el);
  el.querySelectorAll('[data-pet]').forEach(b => b.onclick = () => { myPet.kind = b.dataset.pet; savePet(); petShare(); Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-pet-cat]').forEach(b => b.onclick = () => { myPet.catCoat = b.dataset.petCat; savePet(); Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-pet-coat]').forEach(b => b.onclick = () => { myPet.coat = b.dataset.petCoat; savePet(); Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-pet-pick]').forEach(b => b.onclick = () => petFile.click());
  el.querySelectorAll('[data-pet-reset]').forEach(b => b.onclick = () => { Object.assign(myPet.m, { x: 0, y: 0, z: 0, s: 1, yaw: 0 }); savePet(); petShare(true); Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-pet-del]').forEach(b => b.onclick = () => { if (myPet.h) idbSet('pet:' + myPet.h, null); myPet = { ...myPet, kind: 'dog', h: '', data: null, m: cleanPetM(null) }; savePet(); petShare(); Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-drv]').forEach(b => b.onclick = () => { const i = b.dataset.drv.indexOf(':'), k = b.dataset.drv.slice(0, i), v = b.dataset.drv.slice(i + 1); myDriver.look = cleanDriver({ ...myDriver.look, [k]: k === 'glasses' ? +v : v }); drvEdit = null; saveDriver(); Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-drv-on]').forEach(b => b.onclick = () => { myDriver.on = !myDriver.on; saveDriver(); Audio.click(); renderGarage(); });
  // face editor: sliders change a live copy (the preview follows it straight away); letting go saves it and updates your car
  const faceSet = (patch, commit) => { const base = drvEdit || myDriver.look, face = { ...(base.face || {}), ...patch }; for (const k in patch) if (patch[k] === null) delete face[k]; drvEdit = cleanDriver({ ...base, face }); if (commit) { myDriver.look = drvEdit; drvEdit = null; saveDriver(); } };
  el.querySelectorAll('[data-face]').forEach(inp => {
    const k = inp.dataset.face, toV = () => +inp.value / 100;
    inp.addEventListener('input', () => { drvZoom = true; faceSet({ [k]: toV() }, false); clearTimeout(drvEditT); drvEditT = setTimeout(() => faceSet({}, true), 700); });
    inp.addEventListener('change', () => { clearTimeout(drvEditT); faceSet({ [k]: toV() }, true); });
    inp.addEventListener('dblclick', () => { inp.value = 0; faceSet({ [k]: null }, true); });
  });
  const bodySet = (patch, commit) => { const base = drvEdit || myDriver.look, body = { ...(base.body || {}), ...patch }; for (const k in patch) if (patch[k] === null) delete body[k]; drvEdit = cleanDriver({ ...base, body }); if (commit) { myDriver.look = drvEdit; drvEdit = null; saveDriver(); } };
  el.querySelectorAll('[data-body]').forEach(inp => {
    const k = inp.dataset.body, toV = () => +inp.value / 100;
    inp.addEventListener('input', () => { drvZoom = false; bodySet({ [k]: toV() }, false); clearTimeout(drvEditT); drvEditT = setTimeout(() => bodySet({}, true), 700); });
    inp.addEventListener('change', () => { clearTimeout(drvEditT); bodySet({ [k]: toV() }, true); });
    inp.addEventListener('dblclick', () => { inp.value = 0; bodySet({ [k]: null }, true); });
  });
  el.querySelectorAll('[data-dbody-tab]').forEach(b => b.onclick = () => { drvBodyTab = b.dataset.dbodyTab; drvZoom = false; Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-dbody-rand]').forEach(b => b.onclick = () => { const body = {}; for (const [, k] of BODY_SLIDERS) body[k] = Math.round((Math.random() * 2 - 1) * 0.6 * 100) / 100; myDriver.look = cleanDriver({ ...myDriver.look, body }); drvEdit = null; drvZoom = false; saveDriver(); Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-dbody-reset]').forEach(b => b.onclick = () => { const body = { ...(myDriver.look.body || {}) }; for (const [gn, k] of BODY_SLIDERS) if (gn === drvBodyTab) delete body[k]; myDriver.look = cleanDriver({ ...myDriver.look, body }); drvEdit = null; saveDriver(); Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-dbody-resetall]').forEach(b => b.onclick = () => { myDriver.look = cleanDriver({ ...myDriver.look, body: {} }); drvEdit = null; saveDriver(); Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-dface-tab]').forEach(b => b.onclick = () => { drvFaceTab = b.dataset.dfaceTab; drvZoom = true; Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-dface-eye]').forEach(b => b.onclick = () => { faceSet({ eye: b.dataset.dfaceEye }, true); drvZoom = true; Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-dface-lip]').forEach(b => b.onclick = () => { faceSet({ lip: b.dataset.dfaceLip }, true); drvZoom = true; Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-dface-zoom]').forEach(b => b.onclick = () => { drvZoom = !drvZoom; Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-dface-rand]').forEach(b => b.onclick = () => { myDriver.look = cleanDriver({ ...myDriver.look, face: randomFace(myDriver.look.b === 'f') }); drvEdit = null; drvZoom = true; saveDriver(); Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-dface-reset]').forEach(b => b.onclick = () => { const face = { ...(myDriver.look.face || {}) }; for (const [gn, k] of FACE_SLIDERS) if (gn === drvFaceTab) delete face[k]; myDriver.look = cleanDriver({ ...myDriver.look, face }); drvEdit = null; saveDriver(); Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-dface-resetall]').forEach(b => b.onclick = () => { myDriver.look = cleanDriver({ ...myDriver.look, face: {} }); drvEdit = null; saveDriver(); Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-drv-rand]').forEach(b => b.onclick = () => {
    const pick = a => a[Math.floor(Math.random() * a.length)], id = x => (Array.isArray(x) ? x[0] : x), f = Math.random() < 0.5;
    const hair = pick(f ? ['long', 'pony', 'bun', 'bob', 'curly', 'short'] : ['short', 'buzz', 'curly', 'bald', 'short', 'pony']);
    myDriver.look = cleanDriver({ b: f ? 'f' : 'm', skin: id(pick(SKINS)), hair, hc: pick(HAIR_COLORS.slice(0, 7)), beard: f ? 'none' : pick(['none', 'none', 'stubble', 'beard', 'mustache']), hat: pick(['none', 'none', 'none', 'cap', 'beanie']), glasses: Math.random() < 0.25 ? 1 : 0, top: pick(TOP_COLORS), pants: pick(PANTS_COLORS), style: myDriver.look.style, face: randomFace(f), body: myDriver.look.body });
    saveDriver(); Audio.click(); renderGarage();
  });
  // uploaded parts
  const part = () => myParts[drvSlot], pchanged = (meta = true) => { saveParts(); partShare(drvSlot, meta); };
  el.querySelectorAll('[data-dpart-slot]').forEach(b => b.onclick = () => { drvSlot = b.dataset.dpartSlot; drvDel = ''; Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-dpart-pick]').forEach(b => b.onclick = () => { drvPick = drvSlot; drvFile.click(); });
  el.querySelectorAll('[data-dpart-on]').forEach(b => b.onclick = () => { const a = part(); if (!a) return; a.m.on = a.m.on ? 0 : 1; pchanged(); Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-dpart-hide]').forEach(b => b.onclick = () => { const a = part(); if (!a) return; a.m.hide = a.m.hide ? 0 : 1; pchanged(); Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-dpart-snap]').forEach(b => b.onclick = () => { const a = part(); if (!a) return; const m = a.m; if (b.dataset.dpartSnap === '180') m.yaw = m.yaw > 0 ? m.yaw - 180 : m.yaw + 180; else m.pitch = m.pitch === -90 ? 0 : -90; pchanged(); Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-dpart-fit]').forEach(b => b.onclick = () => { const a = part(); if (!a) return; a.m.fit = a.m.fit === 0 ? 1 : 0; Object.assign(a.m, { x: 0, y: 0, z: 0, s: 1, yaw: 0, pitch: 0, roll: 0 }); pchanged(); Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-dpart-reset]').forEach(b => b.onclick = () => { const a = part(); if (!a) return; Object.assign(a.m, { x: 0, y: 0, z: 0, s: 1, yaw: 0, pitch: 0, roll: 0 }); pchanged(); Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-dpart-del]').forEach(b => b.onclick = () => {
    const id = drvSlot; if (drvDel !== id) { drvDel = id; setTimeout(() => { if (drvDel === id) { drvDel = ''; renderGarage(); } }, 4000); renderGarage(); return; }
    drvDel = ''; const h = myParts[id] && myParts[id].h; myParts[id] = null; saveParts(); partShare(id); if (h && !PART_SLOTS.some(([p]) => myParts[p] && myParts[p].h === h)) idbSet('drvp:' + h, null); Audio.click(); renderGarage();
  });
  el.querySelectorAll('[data-dseat-reset]').forEach(b => b.onclick = () => { if (drvSeatSel === 0) myDriver.seat = cleanSeat(null); else myDriver.pseat[drvSeatSel - 1] = cleanSeat(null); drvSeatShow = true; saveDriver(); Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-dseat-pick]').forEach(b => b.onclick = () => { drvSeatSel = +b.dataset.dseatPick; drvSeatShow = true; Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-dseat-show]').forEach(b => b.onclick = () => { drvSeatShow = !drvSeatShow; Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-dseat-swap]').forEach(b => b.onclick = () => {
    // right-hand drive: the driver crosses to the other side and every passenger seat mirrors across too
    const ex = cockpitFor(carBase()).eye[0], sx = Math.abs(ex) < 0.05 ? 0.4 : Math.abs(ex), back = rhd();
    myDriver.seat.x = back ? 0 : Math.round(-2 * ex * 100) / 100;
    const px = [2 * sx, -2 * sx, 2 * sx]; myDriver.pseat.forEach((p, i) => { p.x = back ? 0 : Math.round(px[i] * 100) / 100; });
    drvSeatShow = true; saveDriver(); Audio.click(); toast(back ? 'Seats back to left-hand drive' : 'Seats swapped: right-hand drive', 2200); renderGarage();
  });
  // + / − rows (press and hold keeps nudging; numbers update in place)
  el.querySelectorAll('[data-dadj]').forEach(b => {
    const [kind, f, d] = b.dataset.dadj.split(':'), rows = kind === 'c' ? PET_ROWS : kind === 'p' ? PART_ROWS : kind === 'q' ? PSEAT_ROWS : SEAT_ROWS, row = rows.find(r => r[0] === f); let t = 0, iv = 0;
    const step = () => {
      const obj = kind === 'c' ? myPet.m : kind === 'p' ? (part() && part().m) : kind === 'q' ? myDriver.pseat[drvSeatSel - 1] : myDriver.seat; if (!obj) return; if (kind !== 'p' && kind !== 'c') drvSeatShow = true;
      let v = obj[f] + (+d) * row[2]; if (row[3] === -180) v = ((v + 180) % 360 + 360) % 360 - 180; v = Math.round(Math.max(row[3], Math.min(row[4], v)) * 100) / 100; if (v === obj[f]) return; obj[f] = v;
      if (kind === 'c') { savePet(); petShare(true); } else if (kind === 'p') pchanged(); else saveDriver(true);
      $$(`[data-dval="${kind}:${f}"]`).forEach(e => { e.textContent = row[5](v); });
    };
    const stop = () => { clearTimeout(t); clearInterval(iv); };
    b.addEventListener('pointerdown', e => { e.preventDefault(); step(); stop(); t = setTimeout(() => { iv = setInterval(step, 70); }, 380); });
    for (const ev of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) b.addEventListener(ev, stop);
  });
  driverPreview(el);
}
const drvFile = document.createElement('input'); drvFile.type = 'file'; drvFile.accept = '.glb,.gltf,.obj,.stl'; drvFile.hidden = true; document.body.appendChild(drvFile);
drvFile.addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; const id = drvPick;
  const ext = (f.name.split('.').pop() || '').toLowerCase();
  if (!PART_EXTS.includes(ext)) { toast('Use a .glb, .gltf, .obj or .stl file'); return; }
  if (f.size > MAX_PART_BYTES) { toast(`That model is ${fmtBytes(f.size)}. Driver parts can be up to ${fmtBytes(MAX_PART_BYTES)}, so try a lighter version.`, 4200); return; }
  toast('Loading your model…', 1500);
  try {
    const buf = await f.arrayBuffer(); await testModel(ext, buf);
    const data = bufToB64(buf), h = hashStr(data), old = myParts[id];
    const m = cleanPart({ ...(old ? old.m : {}), name: (f.name.replace(/\.[^.]+$/, '') || 'Model').slice(0, 24), ext, size: f.size, on: 1 });
    await idbSet('drvp:' + h, data); myParts[id] = { h, m, data }; saveParts(); partShare(id);
    if (old && old.h !== h && !PART_SLOTS.some(([p]) => myParts[p] && myParts[p].h === old.h)) idbSet('drvp:' + old.h, null);
    Audio.chime(4); toast('Your model is on your driver. Nudge it into place with the + / − buttons', 3600); renderGarage();
  } catch (err) { console.warn(err); toast(ext === 'gltf' ? 'Could not read that file. GLTF files need their textures embedded, so a single .glb usually works better.' : 'Could not read that model: ' + (err && err.message || err), 4500); }
});
BS('24 custom cockpit interiors');
// ---------- custom cockpit interiors (garage › Cockpit): colours, finishes, your own pictures and seat models ----------
const INT_KEY = 'osm.interior.v1', INT_COLORS = ['#ffffff', '#111215', '#2a2b30', '#55575e', '#9a9da5', '#e9e6df', '#c9b38c', '#7a4a2a', '#3b2218', '#8e1b1b', '#d6402f', '#e07a1f', '#e8c02a', '#2f8a4c', '#1f5f9e', '#3a2f8a', '#b04fa8', '#0e6b6b'];
const INT_TILES = [[0.25, 'Small'], [0.55, 'Medium'], [1.3, 'Large']];
let interior = (() => { try { const v = JSON.parse(localStorage.getItem(INT_KEY) || 'null'); if (v && typeof v === 'object') return v; } catch { } return {}; })();
const intPics = new Map(), intTex = new Map(); let intSeatTpl = null, intSlot = 'dash', intSeatData = null;
const intSlotV = k => interior[k] || (interior[k] = { f: 'car', c: '#ffffff', s: 0.55 });
function saveInterior() { try { localStorage.setItem(INT_KEY, JSON.stringify(interior)); } catch { } }
function intTexture(h) {
  if (intTex.has(h)) return intTex.get(h); const d = intPics.get(h); if (!d) return null;
  const t = new THREE.TextureLoader().load(d, () => { if (cockpit) dressCockpit(cockpit); }); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; intTex.set(h, t); return t;
}
function dressCockpit(ck) {
  const look = {}; for (const [k] of INT_SLOTS) { const v = interior[k]; if (!v) continue; look[k] = { ...v, tex: v.f === 'pic' && v.h ? intTexture(v.h) : null }; }
  applyInterior(ck, look);
  const sm = interior.seatModel; applySeatModel(ck, sm && sm.on !== false && intSeatTpl ? intSeatTpl : null, sm || {});
  try { applyPanel(ck, interior.panel || null); } catch (e) { console.warn('[overpass] switch panel:', e); }
}
function interiorChanged() { saveInterior(); if (cockpit) try { dressCockpit(cockpit); } catch (e) { console.warn('[overpass] interior:', e); } renderGarage(); }
// load the stored pictures and seat model at start-up
(async () => {
  await null; // after the module has finished setting up
  try {
    for (const [k] of INT_SLOTS) { const v = interior[k]; if (v && v.h && !intPics.has(v.h)) { const d = await idbGet('intp:' + v.h); if (d) intPics.set(v.h, d); } }
    const sm = interior.seatModel; if (sm && sm.h) { const d = await idbGet('ints:' + sm.h); if (d) { intSeatData = d; intSeatTpl = await modelTemplate({ h: 'seat' + sm.h, ext: sm.ext, data: d }); } }
    if (cockpit) dressCockpit(cockpit);
  } catch (e) { console.warn('[overpass] interior load:', e); }
})();
function panelHtml() {
  const P = interior.panel || {}, lay = P.lay || '', cm = v => Math.round((+v || 0) * 100), moved = cm(P.x) || cm(P.y) || cm(P.z) || (+P.tilt || 0);
  const L = (k, n) => `<button class="${lay === k ? 'on' : ''}" data-int-play="${k}">${n}</button>`;
  return `<h5 class="orn-h">Switch panel <small>the console of switches, buttons and ▲ ▼ dive controls${moved ? ` · moved ${[cm(P.x) && `${Math.abs(cm(P.x))} cm ${P.x < 0 ? 'right' : 'left'}`, cm(P.y) && `${Math.abs(cm(P.y))} cm ${P.y > 0 ? 'up' : 'down'}`, cm(P.z) && `${Math.abs(cm(P.z))} cm ${P.z > 0 ? 'forward' : 'back'}`, P.tilt && `tilted ${Math.abs(P.tilt)}°`].filter(Boolean).join(', ')}` : ''}</small></h5>
    <div class="dseg">${L('', 'Standard')}${L('row', 'Row')}${L('col', 'Column')}${L('grid', 'Two rows')}</div>
    <div class="dseg"><button data-int-padj="x:0.02">◀ Left</button><button data-int-padj="x:-0.02">Right ▶</button><button data-int-padj="y:0.02">▲ Up</button><button data-int-padj="y:-0.02">▼ Down</button></div>
    <div class="dseg"><button data-int-padj="z:0.02">Forward</button><button data-int-padj="z:-0.02">Back</button><button data-int-padj="tilt:-10">Tilt toward you</button><button data-int-padj="tilt:10">Tilt away</button><button data-int-preset>Reset</button></div>
    <p class="note">Hold a button to keep moving it. Switch to <b>Look inside</b> below to watch it move; it's the same panel in VR.</p>`;
}
BS('25 things hanging off the rear-view mirror');
// ---- things hanging off the rear-view mirror (hang.js): bought on Bungle, hung in Garage › Interior ----
const HANG_KEY = 'osm.hang.v1';
function cleanHang(v) {
  v = v && typeof v === 'object' ? v : {}; const n = (x, lo, hi, d) => Number.isFinite(+x) ? Math.max(lo, Math.min(hi, +x)) : d;
  const own = Array.isArray(v.own) ? [...new Set(v.own.filter(id => hangerById(id)))] : [];
  const cu = v.custom && v.custom.h ? { h: String(v.custom.h).slice(0, 40), ext: PART_EXTS.includes(v.custom.ext) ? v.custom.ext : 'glb', name: String(v.custom.name || 'Hanger').slice(0, 24), size: +v.custom.size || 0, rot: (v.custom.rot | 0) & 3, tilt: (v.custom.tilt | 0) & 3, flip: !!v.custom.flip, sz: n(v.custom.sz, 0.03, 0.25, 0.08) } : null;
  const on = v.on === 'custom' ? (cu ? 'custom' : null) : own.includes(v.on) ? v.on : null;
  return { own, on, custom: cu, dice: DICE_COLORS.some(d => d[0] === v.dice) ? v.dice : 'red', tree: TREE_COLORS.some(d => d[0] === v.tree) ? v.tree : 'pine', len: n(v.len, 0.5, 2, 1) };
}
let myHang = (() => { try { return cleanHang(JSON.parse(localStorage.getItem(HANG_KEY) || 'null')); } catch { return cleanHang(null); } })();
const saveHang = () => { try { localStorage.setItem(HANG_KEY, JSON.stringify(myHang)); } catch { } };
let hangTpl = null;
(async () => { try { const c = myHang.custom; if (c && c.h) { const d = await idbGet('hangm:' + c.h); if (d) hangTpl = await modelTemplate({ h: 'hang' + c.h, ext: c.ext, data: d }); } } catch (e) { console.warn('[overpass] hanger model:', e); } })();
const hangFile = document.createElement('input'); hangFile.type = 'file'; hangFile.accept = '.glb,.gltf,.obj,.stl'; hangFile.hidden = true; document.body.appendChild(hangFile);
hangFile.addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; const ext = (f.name.split('.').pop() || '').toLowerCase();
  if (!PART_EXTS.includes(ext)) { toast('Use a .glb, .gltf, .obj or .stl file'); return; }
  if (f.size > MAX_PART_BYTES) { toast(`That model is ${fmtBytes(f.size)}. Mirror hangers can be up to ${fmtBytes(MAX_PART_BYTES)}.`, 4000); return; }
  toast('Loading your model…', 1500);
  try {
    const buf = await f.arrayBuffer(); await testModel(ext, buf); const data = bufToB64(buf), h = hashStr(data), old = myHang.custom;
    await idbSet('hangm:' + h, data); if (old && old.h && old.h !== h) idbSet('hangm:' + old.h, null);
    hangTpl = await modelTemplate({ h: 'hang' + h, ext, data });
    myHang.custom = { h, ext, name: f.name.replace(/\.[^.]+$/, '') || 'Hanger', size: f.size, rot: 0, tilt: 0, flip: false, sz: 0.08 }; myHang.on = 'custom'; saveHang();
    Audio.chime(4); toast('Hanging from your mirror! Turn or size it below if it hangs wrong', 3200); renderGarage();
  } catch (err) { console.warn(err); toast('Could not read that model: ' + (err && err.message || err), 4000); }
});
const mirrorHang = new MirrorHang();
const _hv = { vx: 0, vy: 0, vz: 0, y: 0, ok: false }, _hacc = { x: 0, y: 0, z: 0 };
// each frame: keep it under the mirror of whatever car you're in and push it around with the car's acceleration
function hangStep(dt) {
  const base = String(player.model || '').split('+')[0], cfg = cockpitFor(base), H = myHang;
  const want = H.on && cfg && cfg.roof && cfg.dash && !isBike(base) && (mode === 'world' || mode === 'story') && !stolenRide();
  mirrorHang.set(want ? { id: H.on, color: H.on === 'tree' ? H.tree : H.dice, len: H.len, ...(H.on === 'custom' ? { custom: H.custom } : {}) } : null, H.on === 'custom' ? hangTpl : null);
  if (!want) { if (mirrorHang.g.parent) mirrorHang.g.parent.remove(mirrorHang.g); _hv.ok = false; return; }
  if (mirrorHang.g.parent !== player.mesh) player.mesh.add(mirrorHang.g);
  // the bottom of the mirror (see cockpit.js: the mirror hangs 0.1 m under the roof header, ahead of your eyes)
  const top = cfg.roof - 0.04, pz = cfg.eye[2] + 0.25; mirrorHang.g.position.set(0.06, top - 0.142, pz + 0.06);
  // the car's acceleration in its own frame (smoothed; a teleport or a respawn doesn't count)
  const vx = player.vx || 0, vz = player.vz || 0, y = player.y || 0;
  if (_hv.ok && dt > 0) {
    const vy = (y - _hv.y) / dt, k = Math.min(1, dt * 18), ax = (vx - _hv.vx) / dt, az = (vz - _hv.vz) / dt, ay = (vy - _hv.vy) / dt;
    if (Math.abs(ax) < 80 && Math.abs(az) < 80 && Math.abs(ay) < 80) {
      const c = Math.cos(player.yaw), s = Math.sin(player.yaw), lx = ax * c - az * s, lz = ax * s + az * c; // world → car (+X left, +Z forward)
      _hacc.x += (lx - _hacc.x) * k; _hacc.z += (lz - _hacc.z) * k; _hacc.y += (Math.max(-15, Math.min(25, ay)) - _hacc.y) * k;
    }
    _hv.vy = vy;
  }
  _hv.vx = vx; _hv.vz = vz; _hv.y = y; _hv.ok = true;
  mirrorHang.update(dt, _hacc);
}
function hangerHtml() {
  const H = myHang, list = [['', 'Nothing'], ...H.own.map(id => [id, hangerById(id).name]), ...(H.custom ? [['custom', 'My model']] : [])];
  let body = `<div class="dseg">${list.map(([id, n]) => `<button class="${(H.on || '') === id ? 'on' : ''}" data-hang="${id}">${escapeHtml(n)}</button>`).join('')}</div>`;
  if (H.on === 'dice' || H.on === 'bigdice') body += `<h5 class="orn-h">Dice colour</h5><div class="swatches">${DICE_COLORS.map(([id, n, c]) => `<button class="swatch ${H.dice === id ? 'on' : ''}" data-hang-dice="${id}"><i style="background:${c}"></i>${n}</button>`).join('')}</div>`;
  if (H.on === 'tree') body += `<h5 class="orn-h">Scent</h5><div class="swatches">${TREE_COLORS.map(([id, n, c]) => `<button class="swatch ${H.tree === id ? 'on' : ''}" data-hang-tree="${id}"><i style="background:${c}"></i>${n}</button>`).join('')}</div>`;
  if (H.on) body += `<h5 class="orn-h">String length</h5><div class="dseg"><button data-hang-len="-0.15">Shorter</button><button data-hang-len="0.15">Longer</button><button data-hang-len="0">Normal</button></div>`;
  const c = H.custom;
  body += c ? `<h5 class="orn-h">Your own hanger model</h5><div class="cl-card"><div class="ic">3D</div><div class="tx"><b>${escapeHtml(c.name)}</b><small>${escapeHtml(c.ext.toUpperCase())} · ${fmtBytes(c.size || 0)}${hangTpl ? '' : ' · loading…'}</small></div></div>
      <div class="dseg"><button data-hang-m="rot">↻ Turn 90°</button><button data-hang-m="tilt">⤾ Tilt 90°</button><button data-hang-m="flip">⇅ Flip over</button><button data-hang-m="sz:-0.01">Smaller</button><button data-hang-m="sz:0.01">Bigger</button></div>
      <div class="av-actions">${H.on !== 'custom' ? '<button class="ghost sm" data-hang="custom">Hang my model</button>' : ''}<button class="ghost sm" data-hang-up>Replace model</button><button class="ghost sm danger" data-hang-del>Remove model</button></div>`
    : `<div class="av-actions"><button class="ghost sm" data-hang-up>Upload your own model to hang</button></div><p class="note">GLB, GLTF, OBJ or STL, up to ${fmtBytes(MAX_PART_BYTES)}. It's sized to fit and hung by its top; then turn, tilt and size it.</p>`;
  return `<div class="gsec"><h4>Mirror hanger <small>${H.on ? escapeHtml(H.on === 'custom' ? (c ? c.name : 'your model') : hangerById(H.on).name) : 'nothing hanging'}</small></h4>
    <p class="note">Hangs off your rear-view mirror on a string and swings for real: back when you floor it, forward when you brake, out to the side in turns. Buy fuzzy dice and more on <b>Bungle</b> in your phone's browser. (Cars without a roof or a mirror, and bikes, don't get one.)</p>${body}</div>`;
}
function bindHanger(el) {
  const H = myHang, done = () => { saveHang(); Audio.click(); renderGarage(); };
  el.querySelectorAll('[data-hang]').forEach(b => b.onclick = () => { const id = b.dataset.hang; H.on = id === 'custom' ? (H.custom ? 'custom' : null) : H.own.includes(id) ? id : null; done(); });
  el.querySelectorAll('[data-hang-dice]').forEach(b => b.onclick = () => { H.dice = b.dataset.hangDice; done(); });
  el.querySelectorAll('[data-hang-tree]').forEach(b => b.onclick = () => { H.tree = b.dataset.hangTree; done(); });
  el.querySelectorAll('[data-hang-len]').forEach(b => b.onclick = () => { const v = +b.dataset.hangLen; H.len = v ? Math.max(0.5, Math.min(2, Math.round((H.len + v) * 100) / 100)) : 1; done(); });
  el.querySelectorAll('[data-hang-up]').forEach(b => b.onclick = () => hangFile.click());
  el.querySelectorAll('[data-hang-m]').forEach(b => b.onclick = () => { const c = H.custom; if (!c) return; const m = b.dataset.hangM; if (m === 'rot') c.rot = (c.rot + 1) & 3; else if (m === 'tilt') c.tilt = (c.tilt + 1) & 3; else if (m === 'flip') c.flip = !c.flip; else c.sz = Math.max(0.03, Math.min(0.25, c.sz + +m.split(':')[1])); done(); });
  el.querySelectorAll('[data-hang-del]').forEach(b => b.onclick = () => { const c = H.custom; if (c && c.h) idbSet('hangm:' + c.h, null); H.custom = null; hangTpl = null; if (H.on === 'custom') H.on = null; done(); });
}
function buyHangerOnline(id) {
  const h = hangerById(id); if (!h) return { ok: false, msg: 'Not found' };
  if (myHang.own.includes(id)) { myHang.on = id; saveHang(); try { renderGarage(); } catch { } return { ok: true, msg: `${h.name} hung on your mirror.` }; }
  if (wallet() < h.price) { Audio.beep && Audio.beep(false); return { ok: false, msg: `${h.name} costs ${h.price} points. You have ${(wallet() | 0).toLocaleString()}.` }; }
  pay(h.price); myHang.own.push(id); myHang.on = id; saveHang(); Audio.chime(5);
  hudMsg(`${h.name.toUpperCase()} · −${h.price} · ON YOUR MIRROR`, 2000); try { renderGarage(); } catch { }
  return { ok: true, msg: `${h.name} bought and hung on your mirror! Change it in Garage › Interior.` };
}
function interiorHtml() {
  const v = intSlotV(intSlot), nat = INT_NATURAL.has(v.f);
  const tabs = `<div class="dseg">${INT_SLOTS.map(([k, n]) => `<button class="${k === intSlot ? 'on' : ''}" data-int-slot="${k}">${n}</button>`).join('')}</div>`;
  const fins = `<div class="int-fins">${INT_FINISHES.map(([id, n]) => `<button class="int-fin ${v.f === id ? 'on' : ''}" data-int-fin="${id}"><i style="${id === 'car' || id === 'plain' || id === 'pic' ? `background:${id === 'plain' ? v.c : id === 'pic' && v.h && intPics.get(v.h) ? `url(${intPics.get(v.h)}) center/cover` : 'repeating-linear-gradient(45deg,#2a2b30 0 6px,#34363c 6px 12px)'}` : `background:url(${finishThumb(id)}) center/cover`}">${id === 'pic' && !(v.h && intPics.get(v.h)) ? '+' : id === 'car' ? '↺' : ''}</i><span>${n}</span></button>`).join('')}</div>`;
  const cols = v.f === 'car' ? '' : `<h5 class="orn-h">Colour <small>${nat ? 'the first one (white) shows the pattern in its own colours; any other tints it' : 'tap one or pick any colour'}</small></h5><div class="swatches dsw">${INT_COLORS.map(c => `<button class="swatch ${c === v.c ? 'on' : ''}" data-int-col="${c}" aria-label="colour ${c}"><i style="background:${c}${c === '#ffffff' ? ';box-shadow:inset 0 0 0 1px #0003' : ''}"></i></button>`).join('')}<label class="swatch int-any" title="Any colour"><i style="background:conic-gradient(red,yellow,lime,cyan,blue,magenta,red)"></i><input type="color" value="${v.c}" data-int-any></label></div>`;
  const size = v.f === 'car' || v.f === 'plain' ? '' : `<h5 class="orn-h">Pattern size</h5><div class="dseg">${INT_TILES.map(([t, n]) => `<button class="${Math.abs((v.s || 0.55) - t) < 0.01 ? 'on' : ''}" data-int-tile="${t}">${n}</button>`).join('')}</div>`;
  const pic = v.f === 'pic' ? `<div class="av-actions"><button class="ghost sm" data-int-pic>${v.h ? 'Change picture' : 'Upload picture'}</button></div><p class="note">Any photo or image works: it's wrapped round the ${INT_SLOTS.find(x => x[0] === intSlot)[1].toLowerCase()} as a repeating pattern. Make it bigger with Pattern size.</p>` : '';
  const sm = interior.seatModel;
  const seatCard = !sm ? `<div class="cl-card"><div class="ic">+</div><div class="tx"><b>Swap the seats for your own model</b><small>GLB, GLTF, OBJ or STL, up to ${fmtBytes(MAX_PART_BYTES)}. It's sized to fit both front seats (cars with two seats).</small><div class="av-actions"><button class="ghost sm" data-int-seat>Upload seat model</button></div></div></div>`
    : `<div class="cl-card"><div class="ic">3D</div><div class="tx"><b>${escapeHtml(sm.name || 'Seat')}</b><small>${escapeHtml((sm.ext || '').toUpperCase())} · ${fmtBytes(sm.size || 0)}${intSeatTpl ? '' : ' · loading…'}</small>
      <div class="av-actions"><button class="ghost sm" data-int-seat-on>${sm.on === false ? 'Use it' : 'Use the built-in seats'}</button><button class="ghost sm" data-int-seat-rot>Turn 90°</button><button class="ghost sm" data-int-seat>Replace</button><button class="ghost sm" data-int-seat-del>Remove</button></div>
      <h5 class="orn-h">Fit</h5><div class="dseg"><button data-int-seat-adj="s:-0.08">Smaller</button><button data-int-seat-adj="s:0.08">Bigger</button><button data-int-seat-adj="y:-0.03">Lower</button><button data-int-seat-adj="y:0.03">Higher</button><button data-int-seat-adj="z:-0.03">Back</button><button data-int-seat-adj="z:0.03">Forward</button></div></div></div>`;
  return `<div class="gsec"><h4>Cockpit <small>what you see from the driver's seat (cockpit camera and VR) · used on every car</small></h4>${tabs}<h5 class="orn-h">Finish</h5>${fins}${cols}${size}${pic}
    ${panelHtml()}<h5 class="orn-h">Seats</h5>${seatCard}<div class="av-actions" style="margin-top:10px"><button class="ghost sm" data-int-view>${S.cam === 3 ? 'Back to your camera' : 'Look inside (cockpit camera)'}</button><button class="ghost sm danger" data-int-reset>Reset the whole cockpit</button></div></div>`;
}
const intFile = document.createElement('input'); intFile.type = 'file'; intFile.accept = 'image/*'; intFile.hidden = true; document.body.appendChild(intFile);
intFile.addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const d = await imageToSkin(f, 1024), h = hashStr(d), v = intSlotV(intSlot); await idbSet('intp:' + h, d); intPics.set(h, d); intTex.delete(h); v.h = h; v.f = 'pic'; v.c = '#ffffff'; Audio.chime(3); interiorChanged(); }
  catch (err) { toast('Could not read that picture: ' + (err && err.message || err), 3500); }
});
const intSeatFile = document.createElement('input'); intSeatFile.type = 'file'; intSeatFile.accept = '.glb,.gltf,.obj,.stl'; intSeatFile.hidden = true; document.body.appendChild(intSeatFile);
intSeatFile.addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; const ext = (f.name.split('.').pop() || '').toLowerCase();
  if (!PART_EXTS.includes(ext)) { toast('Use a .glb, .gltf, .obj or .stl file'); return; }
  if (f.size > MAX_PART_BYTES) { toast(`That model is ${fmtBytes(f.size)}. Seat models can be up to ${fmtBytes(MAX_PART_BYTES)}.`, 4000); return; }
  toast('Loading your seat…', 1500);
  try {
    const buf = await f.arrayBuffer(); await testModel(ext, buf); const data = bufToB64(buf), h = hashStr(data), old = interior.seatModel;
    await idbSet('ints:' + h, data); if (old && old.h && old.h !== h) idbSet('ints:' + old.h, null);
    interior.seatModel = { h, ext, name: (f.name.replace(/\.[^.]+$/, '') || 'Seat').slice(0, 24), size: f.size, rot: 0, s: 1, y: 0, z: 0, on: true };
    intSeatData = data; intSeatTpl = await modelTemplate({ h: 'seat' + h, ext, data }); Audio.chime(4); toast('Seats swapped. Turn or resize them below if they sit wrong', 3200); interiorChanged();
  } catch (err) { console.warn(err); toast('Could not read that model: ' + (err && err.message || err), 4000); }
});
function bindInterior(el) {
  bindHanger(el);
  el.querySelectorAll('[data-int-slot]').forEach(b => b.onclick = () => { intSlot = b.dataset.intSlot; Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-int-fin]').forEach(b => b.onclick = () => {
    const v = intSlotV(intSlot), f = b.dataset.intFin; Audio.click();
    if (f === 'pic' && !v.h) { intFile.click(); return; }
    if (f !== v.f) { if (INT_NATURAL.has(f)) v.c = '#ffffff'; else if (v.c === '#ffffff' && f !== 'car') v.c = f === 'plain' ? '#2a2b30' : '#55575e'; }
    v.f = f; interiorChanged();
  });
  el.querySelectorAll('[data-int-col]').forEach(b => b.onclick = () => { intSlotV(intSlot).c = b.dataset.intCol; Audio.click(); interiorChanged(); });
  el.querySelectorAll('[data-int-any]').forEach(i => { i.oninput = () => { intSlotV(intSlot).c = i.value; saveInterior(); if (cockpit) dressCockpit(cockpit); }; i.onchange = () => interiorChanged(); });
  el.querySelectorAll('[data-int-tile]').forEach(b => b.onclick = () => { intSlotV(intSlot).s = +b.dataset.intTile; Audio.click(); interiorChanged(); });
  el.querySelectorAll('[data-int-pic]').forEach(b => b.onclick = () => intFile.click());
  el.querySelectorAll('[data-int-seat]').forEach(b => b.onclick = () => intSeatFile.click());
  el.querySelectorAll('[data-int-seat-on]').forEach(b => b.onclick = () => { const m = interior.seatModel; m.on = m.on === false; Audio.click(); interiorChanged(); });
  el.querySelectorAll('[data-int-seat-rot]').forEach(b => b.onclick = () => { const m = interior.seatModel; m.rot = ((m.rot | 0) + 1) % 4; Audio.click(); interiorChanged(); });
  el.querySelectorAll('[data-int-seat-adj]').forEach(b => b.onclick = () => { const m = interior.seatModel, [k, d] = b.dataset.intSeatAdj.split(':'); m[k] = Math.round(Math.max(k === 's' ? 0.3 : -0.4, Math.min(k === 's' ? 2.5 : 0.4, (m[k] ?? (k === 's' ? 1 : 0)) + +d)) * 100) / 100; Audio.click(); interiorChanged(); });
  el.querySelectorAll('[data-int-seat-del]').forEach(b => b.onclick = () => { const m = interior.seatModel; if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Tap again to remove'; return; } if (m && m.h) idbSet('ints:' + m.h, null); interior.seatModel = null; intSeatTpl = null; intSeatData = null; Audio.click(); interiorChanged(); });
  el.querySelectorAll('[data-int-play]').forEach(b => b.onclick = () => { interior.panel = { ...(interior.panel || {}), lay: b.dataset.intPlay }; Audio.click(); interiorChanged(); });
  el.querySelectorAll('[data-int-preset]').forEach(b => b.onclick = () => { interior.panel = { lay: (interior.panel || {}).lay || '' }; Audio.click(); interiorChanged(); });
  el.querySelectorAll('[data-int-padj]').forEach(b => {
    const [k, d] = b.dataset.intPadj.split(':'), lim = k === 'tilt' ? [-80, 60] : [-0.5, 0.5];
    const step = () => { const P = interior.panel = { ...(interior.panel || {}) }; P[k] = Math.round(Math.max(lim[0], Math.min(lim[1], (+P[k] || 0) + +d)) * 100) / 100; saveInterior(); if (cockpit) try { applyPanel(cockpit, P); } catch { } Audio.click(); };
    let t = null, iv = null; const stop = () => { clearTimeout(t); clearInterval(iv); t = iv = null; };
    b.onpointerdown = e => { e.preventDefault(); step(); stop(); t = setTimeout(() => { iv = setInterval(step, 90); }, 380); };
    b.onpointerup = b.onpointerleave = b.onpointercancel = () => { if (t || iv) { stop(); renderGarage(); } };
  });
  el.querySelectorAll('[data-int-view]').forEach(b => b.onclick = () => { if (S.cam === 3) S.cam = W.intPrevCam ?? 0; else { W.intPrevCam = S.cam; S.cam = 3; } Audio.click(); renderSettings(); renderGarage(); });
  el.querySelectorAll('[data-int-reset]').forEach(b => b.onclick = () => { if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Tap again to reset'; return; } const sm = interior.seatModel; interior = sm ? { seatModel: sm } : {}; Audio.click(); interiorChanged(); });
}
BS('26 the custom frame');
// ---------- the custom frame (car.js): its own car slot, built up with points ----------
const BUILD_KEY = 'osm.custom.v1';
let myBuild = (() => { try { return setCustomBuild(JSON.parse(localStorage.getItem(BUILD_KEY) || 'null')); } catch { return setCustomBuild(null); } })();
const saveBuild = () => { myBuild = setCustomBuild(myBuild); try { localStorage.setItem(BUILD_KEY, JSON.stringify(myBuild)); } catch { } };
const netModel = () => (S.model === 'custom' ? (myBuild.frame || 'coupe') : S.model) + (floatOn() ? '+f' : '') + (subOn() ? '+s' : ''); // friends see your custom car built on your frame size (and your floaties)
BS('27 submarine kit');
// ---------- submarine kit: dive under any water in World Drive ----------
const SUB_KEY = 'osm.sub.v1', SUB_COST = 9000;
// propulsion upgrades: each one faster (top speed), punchier (acceleration) and quicker up and down
const SUB_ENG = [
  { name: 'Single screw', top: 1, acc: 1, cost: 0, about: 'The stock propeller: a gentle 43 km/h.' },
  { name: 'Twin screws', top: 1.35, acc: 1.35, cost: 4000, about: 'Two counter-rotating props: about 58 km/h, and quicker off the mark.' },
  { name: 'Pump-jet', top: 1.75, acc: 1.8, cost: 9000, about: 'A shrouded water jet, like a real attack sub: about 75 km/h.' },
  { name: 'Hydro-turbine', top: 2.3, acc: 2.4, cost: 18000, about: 'A turbine and a sleek nose cone: about 100 km/h underwater. Mind the shore.' },
];
let mySub = (() => { try { const v = JSON.parse(localStorage.getItem(SUB_KEY) || 'null') || {}; return { own: !!v.own, on: v.on !== false, lvl: Math.max(0, Math.min(SUB_ENG.length - 1, v.lvl | 0)) }; } catch { return { own: false, on: true, lvl: 0 }; } })();
const subEng = () => SUB_ENG[mySub.lvl || 0] || SUB_ENG[0];
const saveSub = () => { try { localStorage.setItem(SUB_KEY, JSON.stringify(mySub)); } catch { } if (net.me) net.me.model = netModel(); };
function subOn() { return mySub.own && mySub.on && !stolenRide(); } // (a stolen car has none of your car's mods)
function stolenRide() { try { return !!ownCar; } catch { return false; } }
// the laser cutter: cuts holes in frozen water (from on top, or from underneath to break out)
const CUTTER_KEY = 'osm.cutter.v1', CUTTER_COST = 3500;
let myCutter = (() => { try { const v = JSON.parse(localStorage.getItem(CUTTER_KEY) || 'null') || {}; return { own: !!v.own }; } catch { return { own: false }; } })();
const saveCutter = () => { try { localStorage.setItem(CUTTER_KEY, JSON.stringify(myCutter)); } catch { } };
function cutterHtml() {
  return `<div class="gsec"><h4>Laser cutter <small>${myCutter.own ? 'fitted' : 'not fitted'}</small></h4>
    <p class="note">A laser pod on the roof for frozen lakes, rivers and seas. Stop on the ice and press dive (U, the dive button, or D-pad ↓): a turret pops up out of the pod, spins round and sweeps its laser round the car, burning a hole and you drop into the water. With the submarine kit you can dive under the ice, and when you want out, it burns a way up through the ice wherever you are, so you don't have to find your hole again. Without a float or the sub kit, the car sinks through the hole!</p>
    ${myCutter.own ? '' : `<div class="av-actions"><button class="ghost" data-cutter-buy>Fit the laser cutter · ${CUTTER_COST.toLocaleString()} pts</button></div><p class="note">You have ${(wallet() | 0).toLocaleString()} points.</p>`}</div>`;
}
function subHtml() {
  const s = mySub;
  if (!s.own) return `<div class="gsec"><h4>Submarine <small>not fitted</small></h4>
    <p class="note">Turn your car into a submarine: yellow ballast pods, dive planes, a shrouded propeller and rudder, a periscope and twin floodlights. It floats too, so you can drive straight onto lakes, rivers and the sea, then dive and explore the bottom: seabeds that get deeper away from shore, kelp forests, seagrass, rocks and fish.</p>
    <div class="av-actions"><button class="ghost" data-sub-buy>Fit the submarine kit · ${SUB_COST.toLocaleString()} pts</button></div>
    <p class="note">You have ${(wallet() | 0).toLocaleString()} points.</p></div>`;
  return `<div class="gsec"><h4>Submarine <small>${s.on ? 'fitted' : 'in storage'}</small></h4>
    <p class="note">${s.on ? 'Drive onto any water, then dive.' : 'The kit is in storage: your car is a car again.'}</p>
    <div class="av-actions"><button class="ghost" data-sub-on aria-pressed="${s.on}">${s.on ? 'Take the kit off' : 'Bolt the kit on'}</button></div>
    ${s.on ? subEngHtml() : ''}
    <p class="note"><b>Dive</b> with U or the dive touch button (the car splashing into the water) while you're on the water. Then the same up and down as flying (I and K, or ⇧ ⇩) take you deeper or back up, and you steer and use the gas as normal. Come all the way up and press dive again to surface. Your floodlights come on at depth, and the depth gauge shows how far down you are and where the bottom is.</p></div>`;
}
function subEngHtml() {
  const lv = mySub.lvl || 0;
  const rows = SUB_ENG.map((e, i) => `<div class="sub-eng${i === lv ? ' on' : ''}${i < lv ? ' had' : ''}"><div><b>${e.name}</b> <small>${i === 0 ? 'stock' : '+' + Math.round((e.top - 1) * 100) + '% speed, underwater and on the surface'}</small><br><span class="note">${e.about}</span></div>${i <= lv ? `<span class="sub-tag">${i === lv ? 'Fitted' : '✓'}</span>` : i === lv + 1 ? `<button class="ghost sm" data-sub-eng="${i}">Fit · ${e.cost.toLocaleString()} pts</button>` : `<span class="sub-tag dim">${e.cost.toLocaleString()} pts</span>`}</div>`).join('');
  return `<h4 style="margin-top:12px">Propulsion <small>${SUB_ENG[lv].name}</small></h4>${rows}<p class="note">Each upgrade needs the one before it. You have ${(wallet() | 0).toLocaleString()} points.</p>`;
}
function bindSub(el) {
  el.querySelectorAll('[data-sub-eng]').forEach(b => b.onclick = () => {
    const i = +b.dataset.subEng, e = SUB_ENG[i]; if (!e || i !== (mySub.lvl || 0) + 1) return;
    if (!(garage && garage.shop)) { toast('Propulsion upgrades are fitted inside your garage'); return; }
    if (wallet() < e.cost) { toast(`The ${e.name} costs ${e.cost.toLocaleString()} points. You have ${(wallet() | 0).toLocaleString()}.`, 3000); return; }
    pay(e.cost); mySub.lvl = i; saveSub(); Audio.chime(6); hudMsg(`${e.name.toUpperCase()} FITTED · −${e.cost.toLocaleString()}`, 2000); renderGarage();
  });
  el.querySelectorAll('[data-sub-buy]').forEach(b => b.onclick = () => {
    if (!(garage && garage.shop)) { toast('The submarine kit is fitted inside your garage'); return; }
    if (wallet() < SUB_COST) { toast(`The submarine kit costs ${SUB_COST.toLocaleString()} points. You have ${(wallet() | 0).toLocaleString()}.`, 3000); return; }
    pay(SUB_COST); mySub = { own: true, on: true, lvl: mySub.lvl || 0 }; saveSub(); Audio.chime(6); hudMsg(`SUBMARINE FITTED · −${SUB_COST.toLocaleString()}`, 2000); renderGarage();
  });
  el.querySelectorAll('[data-cutter-buy]').forEach(b => b.onclick = () => {
    if (!(garage && garage.shop)) { toast('The laser cutter is fitted inside your garage'); return; }
    if (wallet() < CUTTER_COST) { toast(`The laser cutter costs ${CUTTER_COST.toLocaleString()} points. You have ${(wallet() | 0).toLocaleString()}.`, 3000); return; }
    pay(CUTTER_COST); myCutter.own = true; saveCutter(); Audio.chime(6); hudMsg(`LASER CUTTER FITTED · −${CUTTER_COST.toLocaleString()}`, 2000); renderGarage();
  });
  el.querySelectorAll('[data-sub-on]').forEach(b => b.onclick = () => { mySub.on = !mySub.on; saveSub(); if (!mySub.on) endDive(true); if (!waterOK()) W.onWater = false; Audio.click(); renderGarage(); });
}
// dive / surface
function onIceNow() { return !!world.frozen && !W.dive && !W.onWater && !player.fly && !player.air && !!world.water && world.water.inside(player.x, player.z) && !world.onRoad(player.x, player.z, 0.8); }
function toggleDive() {
  if (mode !== 'world' || paused || W.spawning) return;
  if (iceCut && iceCut.busy) return;
  if (onIceNow()) { cutIce(); return; }
  if (!subOn()) { toast('Fit the submarine kit first: Submarine tab in your garage workshop', 2600); return; }
  if (W.dive) { if (W.dive.depth < 1.2) { if (world.frozen && !world.inIceHole(player.x, player.z, 1.0)) breakOut(); else endDive(); } else { hudMsg('COME UP FIRST · hold ⇧ or I', 1300); } return; }
  if (!W.onWater || player.fly || player.air) { toast('Get onto the water to dive', 1800); return; }
  const surf = world.heightAt(player.x, player.z) - 0.25, dep = world.waterDepth(player.x, player.z);
  if (dep < 2.2) { toast('Too shallow to dive here: head further out', 2000); return; }
  W.dive = { depth: 0.2, vy: -1.4, sp: Math.max(0, player.speed * 0.6), surf, fizz: 2.4 }; Audio.splash && Audio.splash(); try { Audio.ping(0.8); } catch { }
  try { spray.bigSplash(player, surf, 0.6); camShake = Math.max(camShake, 0.18); } catch { }
  hudMsg('DIVE! DIVE!', 1300); W.pingT = 5;
}
// on the ice: burn a hole round the car
function cutIce() {
  if (!iceCut) return;
  if (!myCutter.own) { toast('The water is frozen solid. Fit the laser cutter (Submarine tab in your garage) to cut a hole in it', 3200); return; }
  if (Math.abs(player.speed || 0) > 3) { hudMsg('STOP ON THE ICE FIRST', 1200); return; }
  if (world.waterDepth(player.x, player.z) < 1.2) { toast('The ice is sitting on the bottom here: head further out', 2200); return; }
  iceCut.start(player.x, player.z, world.heightAt(player.x, player.z) - 0.25, false); hudMsg('LASER CUTTING THE ICE', 1800);
}
// under the ice: burn a way up, or (without a cutter) point back to a hole
function breakOut() {
  if (!myCutter.own || !iceCut) {
    let best = null, bd = 1e9; for (const h of world.iceHoles || []) { if (h.k < 1) continue; const d = Math.hypot(h.x - player.x, h.z - player.z); if (d < bd) { bd = d; best = h; } }
    hudMsg('SOLID ICE ABOVE', 1400); toast(best ? `You can't get through the ice here. Your hole is ${Math.round(bd)} m away (or fit the laser cutter to burn your way out).` : `You can't get through the ice here. Fit the laser cutter to burn your way out.`, 3600); return;
  }
  W.dive.vy = 0; iceCut.start(player.x, player.z, world.heightAt(player.x, player.z) - 0.25, true); hudMsg('LASERING THROUGH THE ICE', 1600);
}
// cockpit ▼ DIVE / ▲ RISE buttons: like the set-speed buttons, each press sets a target depth 2 m deeper or shallower and the sub
// steers itself there. ▼ on the surface starts the dive; ▲ near the top surfaces (or burns out through the ice).
const DEPTH_STEP = 2;
function depthButton(dir) {
  if (mode !== 'world') { swFlash(dir > 0 ? 'ddn' : 'dup'); return false; }
  const D = W.dive;
  if (!D) {
    if (dir < 0) { swFlash('dup'); hudMsg('NOT DIVING', 900); return false; }
    if (!subOn() && !(myCutter.own && onIceNow())) { swFlash('ddn'); toast('Fit the submarine kit in your garage first, then dive on any water', 2600); return false; }
    toggleDive(); if (W.dive) W.dive.tgt = 3; return !!W.dive;
  }
  const cur = D.tgt != null ? D.tgt : D.depth, max = Math.max(1, (D.bed || 40) - 1.3);
  if (dir > 0) { D.tgt = Math.min(max, Math.round((cur + DEPTH_STEP) / DEPTH_STEP) * DEPTH_STEP); if (D.tgt >= max - 0.01) hudMsg('NEAR THE BOTTOM', 900); return true; }
  const nt = Math.round((cur - DEPTH_STEP) / DEPTH_STEP) * DEPTH_STEP;
  if (nt <= 0) { if (D.depth < 1.2) { toggleDive(); return true; } D.tgt = 0; hudMsg('SURFACING', 900); return true; }
  D.tgt = nt; return true;
}
function endDive(quiet) {
  if (!W.dive) return; W.dive = null; player.vy = 0; player.gvy = null; player.air = false;
  if (!quiet) { hudMsg('SURFACED', 1000); try { Audio.splash && Audio.splash(); } catch { } try { spray.bigSplash(player, world.heightAt(player.x, player.z) - 0.25, 0.45); } catch { } }
}
// the submarine moving: like driving, but slower and in 3D, held between the seabed and the surface; the shore is a wall
function subStep(dt) {
  const p = player, D = W.dive, inp = p.input, fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
  const E = subEng(), top = (inp.boost ? 17 : 12) * E.top * (p.stats ? Math.min(1.25, p.stats.top) : 1);
  // drag scaled so each engine actually reaches its top speed
  let a = inp.throttle * 6 * E.acc - inp.brake * (D.sp > 0 ? 8 : 3) * Math.sqrt(E.acc); a -= D.sp * Math.abs(D.sp) * 0.035 * E.acc / (E.top * E.top) + Math.sign(D.sp) * 0.25;
  D.sp = Math.max(-4, Math.min(top, D.sp + a * dt)); if (Math.abs(D.sp) < 0.05 && !inp.throttle && !inp.brake) D.sp = 0;
  p.yaw += inp.steer * 1.05 * dt * Math.max(0.35, Math.min(1, Math.abs(D.sp) / 4 + 0.35)) * (D.sp >= 0 ? 1 : -1);
  // up / down
  const pin = pitchInput(); if (pin && D.tgt != null) D.tgt = null; // the stick takes over from the depth buttons
  let wantVy = pin * 3.4 * (1 + (E.top - 1) * 0.5);
  if (!pin && D.tgt != null) { wantVy = Math.max(-3.4, Math.min(3.4, (D.depth - Math.max(0.3, D.tgt)) * 1.1)); // + = up
    if (D.tgt <= 0 && D.depth < 1.0 && !(world.frozen && !world.inIceHole(p.x, p.z, 1.0))) { D.tgt = null; setTimeout(() => { if (W.dive && W.dive.depth < 1.2) endDive(); }, 0); } }
  D.vy += (wantVy - D.vy) * Math.min(1, dt * 2.2);
  const nx = p.x + Math.sin(p.yaw) * D.sp * dt, nz = p.z + Math.cos(p.yaw) * D.sp * dt;
  const surf = world.heightAt(p.x, p.z) - 0.25, y = (p.y || surf) + D.vy * dt;
  // ahead: still water, and deep enough for the hull at this height?
  const nsurf = world.heightAt(nx, nz) - 0.25, nbed = world.terrainY(nx, nz), ok = world.water.inside(nx, nz) && nbed < Math.min(y, nsurf - 0.35) - 0.85;
  if (ok) { p.x = nx; p.z = nz; }
  else if (Math.abs(D.sp) > 0.5) { const hit = Math.abs(D.sp); D.sp *= -0.25; if (hit > 3) { Audio.thud(hit / 10); camShake = Math.min(0.4, hit * 0.04); crashDamage(hit * 0.4); } }
  const bed = world.terrainY(p.x, p.z), s2 = world.heightAt(p.x, p.z) - 0.25;
  p.y = Math.max(bed + 0.85, Math.min(s2 - 0.35, y)); if (p.y <= bed + 0.86 && D.vy < 0) D.vy = 0;
  D.depth = Math.max(0, s2 - p.y); D.bed = s2 - bed; D.surf = s2;
  // (speed is worked out from the velocity, so set that)
  p.vx = Math.sin(p.yaw) * D.sp; p.vz = Math.cos(p.yaw) * D.sp; p.air = false; p.slip = 0;
  // gentle pitch with climbing / diving, roll into turns, a slow hover sway
  const tb = performance.now() / 1000;
  p.pitch = (p.pitch || 0) + ((-D.vy * 0.09 + Math.sin(tb * 0.9) * 0.015) - (p.pitch || 0)) * Math.min(1, dt * 3);
  p.roll = (p.roll || 0) + ((-inp.steer * 0.14 * Math.min(1, Math.abs(D.sp) / 6) + Math.sin(tb * 1.1) * 0.01) - (p.roll || 0)) * Math.min(1, dt * 3);
  p.sync(dt);
  if ((W.pingT = (W.pingT || 0) - dt) <= 0) { W.pingT = 7 + Math.random() * 5; try { Audio.ping(0.6); } catch { } }
}
// what the camera sees: is it under the surface, and how deep
const _camUW = new THREE.Vector3();
function camUnder() {
  if (mode !== 'world' || vr.presenting) return 0;
  camera.getWorldPosition(_camUW); if (!world.water.inside(_camUW.x, _camUW.z)) return 0;
  const d = world.heightAt(_camUW.x, _camUW.z) - 0.25 - _camUW.y; return d > 0.05 ? d : 0;
}
let underwater = null; try { underwater = new Underwater(scene); } catch (e) { console.warn('[overpass] underwater effects off:', e); }
const iceCut = (() => { try { return new IceCutter(scene, world, {
  audio: Audio,
  bubble: (x, y, z) => { try { underwater && underwater.bubble(x, y, z, world.heightAt(x, z) - 0.3, 0.5); } catch { } },
  onOpen: h => {
    if (mode !== 'world') return; camShake = Math.max(camShake, 0.25);
    if (h.under) { if (W.dive) endDive(); hudMsg('BROKE THROUGH THE ICE!', 1600); }
    else { try { spray.bigSplash({ x: h.x, z: h.z, vx: 0, vz: 0 }, h.y, 0.45); } catch { } hudMsg(waterOK() ? 'HOLE CUT · DIVE IN!' : 'HOLE CUT · GLUG…', 1600); }
  },
}); } catch (e) { console.warn('[overpass] laser cutter off:', e); return null; } })();
BS('28 sea mines');
// ---------- sea mines (mines.js): moored in the water, set off by a shot, a blast or a bump ----------
let seaMines = null; try { seaMines = new SeaMines(scene); seaMines.onBoom = (m, cause) => seaMineBoom(m, cause); } catch (e) { console.warn('[overpass] sea mines off:', e); }
let mineRefreshT = 0;
function seaMineStep(dt) {
  if (!seaMines) return;
  const active = mode === 'world' && !W.spawning && !!world.water && (!world.frozen || !!W.dive);
  mineRefreshT -= dt; const refresh = active && (mineRefreshT <= 0 || W.minesDirty); if (refresh) { mineRefreshT = 5; W.minesDirty = false; }
  const body = active && !ride?.riding && !player.fly ? { x: player.x, y: (player.y || 0) + 0.6, z: player.z } : null;
  seaMines.update(paused ? 0 : dt, { world, now: performance.now() / 1000, active, body: paused ? null : body, refresh });
}
function seaMineBoom(m, cause) {
  const surf = m.surf, deep = surf - m.y, P = new THREE.Vector3(m.x, m.y, m.z);
  blast(m.x, m.y, m.z, deep > 2 ? 4 : 6);
  try { wfx && wfx.boom(P, deep > 2 ? 5 : 7, deep > 2 ? '#9fdcff' : '#ff9a3c'); } catch { }
  // the water heaves up: a white plume where the blast breaks the surface
  if (deep < 18) { try { wfx && wfx.boom(new THREE.Vector3(m.x, surf + 1, m.z), Math.max(2.5, 7 - deep * 0.35), '#eaf6ff'); } catch { } try { Audio.splash && Audio.splash(); } catch { } }
  if (underwater && deep > 0.8) for (let i = 0; i < 40; i++) underwater.bubble(m.x + (Math.random() - 0.5) * 3, m.y + (Math.random() - 0.5) * 2, m.z + (Math.random() - 0.5) * 3, surf, 1.2);
  const d = Math.hypot(player.x - m.x, (player.y || 0) + 0.6 - m.y, player.z - m.z), R = 11;
  if (mode === 'world' && !ride?.riding && d < R) {
    const k = 1 - d / R; hurt(Math.round(10 + 45 * k)); camShake = Math.max(camShake, 0.2 + 0.6 * k); W.hitMark = 0;
    const nx = (player.x - m.x) / (d || 1), nz = (player.z - m.z) / (d || 1);
    if (W.dive) { W.dive.sp *= -0.3; W.dive.vy += 3 * k; } else { player.vx += nx * 9 * k; player.vz += nz * 9 * k; }
    try { if (vr.presenting) vr.pulse(1, 250); } catch { }
  }
  if (cause === 'shot') { W.score += 25; hudMsg('MINE DESTROYED · +25', 1100); } else if (cause === 'hit') hudMsg('YOU HIT A MINE!', 1400);
}
const _propW = new THREE.Vector3(), _uwL = new THREE.Color();
function underwaterStep(dt) {
  SEA_T.value = (SEA_T.value + dt) % 3600;
  try { setLaserPod(player.mesh, myCutter.own && mode === 'world' && !stolenRide()); iceCut && iceCut.usePod(player.mesh); } catch (e) { if (!W.podFail) { W.podFail = 1; console.warn('[overpass] laser pod:', e); } }
  try { setSubKit(player.mesh, subOn() && mode === 'world'); if (player.mesh.userData.subKit) animSubKit(player.mesh, dt, W.dive ? W.dive.sp : player.speed, W.dive ? W.dive.vy / 3.4 : 0, !!W.dive && W.dive.depth > 1.5); } catch (e) { if (!W.skFail) { W.skFail = 1; console.warn('[overpass] submarine kit:', e); } }
  if (!underwater) return;
  const cd = camUnder(), under = cd > 0;
  try {
    const pr = player.mesh.userData.subProp; if (pr) pr.getWorldPosition(_propW);
    let uwLat = 45; try { uwLat = world.unproj(player.x, player.z)[0]; } catch { }
    underwater.update(dt, { world, scene, camera, lat: uwLat, active: mode === 'world' && (!!W.dive || under), under, camDepth: cd, player, prop: pr ? _propW : null, diving: !!W.dive, speed: W.dive ? W.dive.sp : 0, light: _uwL.setScalar(Math.min(1.15, 0.3 + (hemi ? hemi.intensity : 1) * 0.6)), day: 1 - (W.nightK || 0) * 0.85 });
  } catch (e) { if (!W.uwFail) { W.uwFail = 1; console.warn('[overpass] underwater:', e); } }
  // the camera crossing the surface: a blue rush of bubbles going down, water draining off the lens coming up
  if (lens) { lens.enabled = !vr.presenting; if (under && !W.camWasUnder && mode === 'world') lens.plunge(); else if (!under && W.camWasUnder && mode === 'world') lens.surface(); }
  W.camWasUnder = under;
  // just dived: the car fizzes with a cloud of bubbles for a couple of seconds, and trails more when it moves fast
  if (W.dive && underwater) {
    const D = W.dive, top = world.heightAt(player.x, player.z) - 0.3, py = player.y || D.surf;
    if (D.fizz > 0) { D.fizz -= dt; const n = Math.min(14, Math.ceil(D.fizz * 60 * dt + 1)); const inCab = cockpitView(), cy = Math.cos(player.yaw), sy = Math.sin(player.yaw);
      for (let q = 0; q < n; q++) { const lx = inCab ? (Math.random() < 0.5 ? -1 : 1) * (1.15 + Math.random() * 0.9) : (Math.random() - 0.5) * 2.4, lz = (Math.random() - 0.5) * 3.6; underwater.bubble(player.x + lx * cy + lz * sy, py + Math.random() * 1.4, player.z - lx * sy + lz * cy, top, 0.6); } } // (outside the cabin when you're sitting in it)
    if (Math.abs(D.sp) > 6 && Math.random() < dt * Math.abs(D.sp) * 0.6) { const fx = Math.sin(player.yaw), fz = Math.cos(player.yaw), s = Math.random() < 0.5 ? -1 : 1; underwater.bubble(player.x - fx * 1.8 + Math.cos(player.yaw) * s, py + 0.6, player.z - fz * 1.8 - Math.sin(player.yaw) * s, top, 0.4); }
  }
  // the sky, sun, moon, stars and clouds don't show through the murk
  sky.visible = !under; if (skyFx && skyFx.group) skyFx.group.visible = !under; if (clouds && clouds.group) clouds.group.visible = !under;
  try { Audio.underwater(under ? 1 : 0); } catch { }
  if (post) post.under += ((under ? 1 : 0) - post.under) * Math.min(1, dt * 4);
  W.camUnderD = cd;
}
BS('29 floaties');
// ---------- floaties: life-ring wheels that float your car on water ----------
const FLOAT_KEY = 'osm.floaties.v1', FLOAT_COST = 5000;
const FLOAT_ROWS = [['s', 'Size', 0.05, 0.5, 2, v => `${Math.round(v * 100)}%`], ['out', 'In · out', 0.02, -0.3, 0.6, v => `${Math.round(v * 100)} cm`], ['up', 'Down · up', 0.02, -0.3, 0.5, v => `${Math.round(v * 100)} cm`], ['spread', 'Closer · further apart', 0.05, -0.6, 1, v => `${Math.round(v * 100)} cm`]];
const cleanFloat = v => { v = v && typeof v === 'object' ? v : {}; const o = { own: !!v.own, on: v.on !== false, flat: !!v.flat }; for (const [k, , , a, b] of FLOAT_ROWS) { const d = k === 's' ? 1 : 0, x = +v[k]; o[k] = isFinite(x) ? Math.max(a, Math.min(b, x)) : d; } return o; };
let myFloat = (() => { try { return cleanFloat(JSON.parse(localStorage.getItem(FLOAT_KEY) || 'null')); } catch { return cleanFloat(null); } })();
const saveFloat = () => { try { localStorage.setItem(FLOAT_KEY, JSON.stringify(myFloat)); } catch { } if (net.me) net.me.model = netModel(); };
function floatOn() { return myFloat.own && myFloat.on && !stolenRide(); }
function hoverOn() { return S.model === 'custom' && myBuild.frame === 'hover'; }
function waterOK() { return !!S.waterDrive || (hoverOn() && mode === 'world') || (floatOn() && !myFloat.flat && mode === 'world') || (subOn() && mode === 'world'); } // the cheat, or floaties fitted (and blown up)
// let the air out of the floaties (or pump them back up): deflated, they don't float, so on the water you sink
function setFloatFlat(flat, who) {
  if (!myFloat.own || !myFloat.on) { toast('Fit floaties first: Floaties tab in your garage workshop', 2600); return false; }
  myFloat.flat = !!flat; saveFloat(); try { Audio.air ? Audio.air(flat) : Audio.click(); } catch { }
  hudMsg((who ? 'PASSENGER · ' : '') + (flat ? 'FLOATIES DEFLATED' : 'FLOATIES INFLATED'), 1300);
  if (flat && W.onWater && !S.waterDrive) toast('Glug glug… you let the air out on the water', 2200);
  syncFloatUi(); return true;
}
function syncFloatUi() { const b = $('#tFloat'); if (!b) return; const sh = mode === 'world' && floatOn(); if (b.hidden === sh) b.hidden = !sh; b.classList.toggle('on', sh && !myFloat.flat); }
function floatHtml() {
  const f = myFloat;
  if (!f.own) return `<div class="gsec"><h4>Floaties <small>not fitted</small></h4>
    <p class="note">Swap your tyres for big red-and-white life rings that spin as you drive. They float: drive straight off the shore onto lakes, rivers and the sea, and cruise across the water (the water rings and boats are out there). Works on every car, including your own custom one.</p>
    <div class="av-actions"><button class="ghost" data-float-buy>Fit floaties · ${FLOAT_COST.toLocaleString()} pts</button></div>
    <p class="note">You have ${(wallet() | 0).toLocaleString()} points.</p></div>`;
  return `<div class="gsec"><h4>Floaties <small>${f.on ? 'on' : 'off'}</small></h4>
    <p class="note">${f.on ? 'Your wheels are life rings and your car floats. Drive onto any water in World Drive.' : 'Floaties are in the trunk: normal wheels, and water sinks you again.'}</p>
    <div class="av-actions"><button class="ghost" data-float-on aria-pressed="${f.on}">${f.on ? 'Take them off' : 'Put them on'}</button>${f.on ? `<button class="ghost" data-float-flat>${f.flat ? 'Inflate them' : 'Deflate them'}</button>` : ''}</div>
    <p class="note">Deflate and reinflate any time with Y, the 🛟 touch button, or the FLOATS switch in the VR cockpit. Deflated floaties don't float.</p></div>
    <div class="gsec"><h4>Size &amp; position <small>hold + or − to keep going</small></h4>
    ${FLOAT_ROWS.map(([k, label, , , , fmt]) => `<div class="lt-row"><span>${label}</span><button data-fl-adj="${k}:-1" aria-label="${label} less">−</button><em data-fl-val="${k}">${fmt(f[k])}</em><button data-fl-adj="${k}:1" aria-label="${label} more">+</button></div>`).join('')}
    <div class="av-actions"><button class="ghost sm" data-fl-reset>Reset size &amp; position</button></div>
    <p class="note">Friends in multiplayer see your floaties at the normal size and spot.</p></div>`;
}
function bindFloat(el) {
  el.querySelectorAll('[data-float-buy]').forEach(b => b.onclick = () => {
    if (!(garage && garage.shop)) { toast('Floaties are fitted inside your garage'); return; }
    if (wallet() < FLOAT_COST) { toast(`Floaties cost ${FLOAT_COST.toLocaleString()} points. You have ${(wallet() | 0).toLocaleString()}.`, 3000); return; }
    pay(FLOAT_COST); myFloat = cleanFloat({ ...myFloat, own: true, on: true }); saveFloat(); Audio.chime(6); hudMsg(`FLOATIES FITTED · −${FLOAT_COST.toLocaleString()}`, 2000); renderGarage();
  });
  el.querySelectorAll('[data-float-flat]').forEach(b => b.onclick = () => { setFloatFlat(!myFloat.flat); renderGarage(); });
  el.querySelectorAll('[data-fl-reset]').forEach(b => b.onclick = () => { Object.assign(myFloat, { s: 1, out: 0, up: 0, spread: 0 }); saveFloat(); Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-fl-adj]').forEach(b => { // press and hold keeps nudging
    const [k, d] = b.dataset.flAdj.split(':'), row = FLOAT_ROWS.find(r => r[0] === k); let t = 0, iv = 0;
    const step = () => { const v = Math.round(Math.max(row[3], Math.min(row[4], myFloat[k] + (+d) * row[2])) * 100) / 100; if (v === myFloat[k]) return; myFloat[k] = v; saveFloat(); $$(`[data-fl-val="${k}"]`).forEach(e => { e.textContent = row[5](v); }); };
    const stop = () => { clearTimeout(t); clearInterval(iv); };
    b.addEventListener('pointerdown', e => { e.preventDefault(); step(); stop(); t = setTimeout(() => { iv = setInterval(step, 70); }, 380); });
    for (const ev of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) b.addEventListener(ev, stop);
  });
  el.querySelectorAll('[data-float-on]').forEach(b => b.onclick = () => { myFloat.on = !myFloat.on; saveFloat(); if (!waterOK()) W.onWater = false; Audio.click(); renderGarage(); });
}
// cars you buy with points (the Veneno X-9): unlocked once, kept on this device
const UNLOCK_KEY = 'osm.unlocks.v1';
let unlocked = (() => { try { return JSON.parse(localStorage.getItem(UNLOCK_KEY) || '{}') || {}; } catch { return {}; } })();
const carLocked = id => { const m = MODELS.find(x => x.id === id); return !!(m && m.unlock && !unlocked[id] && !S.unlockAll); };
function buyCar(id, btn) {
  const m = MODELS.find(x => x.id === id); if (!m) return;
  if (wallet() < m.unlock) { toast(`The ${m.name} costs ${m.unlock.toLocaleString()} points. You have ${(wallet() | 0).toLocaleString()}.`, 3200); return; }
  if (btn && !btn.dataset.sure) { btn.dataset.sure = '1'; toast(`Tap the ${m.name} again to unlock it for ${m.unlock.toLocaleString()} points`, 2600); setTimeout(() => { if (btn.isConnected) delete btn.dataset.sure; }, 3500); return; }
  pay(m.unlock); unlocked[id] = true; try { localStorage.setItem(UNLOCK_KEY, JSON.stringify(unlocked)); } catch { }
  Audio.chime(7); hudMsg(`${m.name.toUpperCase()} UNLOCKED · −${m.unlock.toLocaleString()}`, 2400); useModel(id); renderGarage();
}
function useModel(id, rebuild = false) {
  if (carLocked(id)) id = 'coupe';
  S.model = id; if (rebuild) player.model = ''; player.setModel(S.model); player.mesh.traverse(o => { if (o.isMesh) o.castShadow = true; });
  if (net.me) net.me.model = netModel();
}
function frameHtml() {
  const b = myBuild, using = S.model === 'custom', inShop = !!(garage && garage.shop), pts = (W.score | 0).toLocaleString(), mx = MPG_MAX[b.power], mn = b.power === 'electric' ? 60 : 4;
  const pips = l => `<div class="npips">${Array.from({ length: CUSTOM_LEVELS }, (_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</div>`;
  const ups = Object.entries(CUSTOM_UPGRADES).map(([k, u]) => { const l = b.lv[k], full = l >= CUSTOM_LEVELS;
    return `<div class="cl-card"><div class="ic">${{ speed: '⚙', accel: '⇪', grip: '◎' }[k]}</div><div class="tx"><b>${u.name} <small>level ${l} of ${CUSTOM_LEVELS}</small></b>${pips(l)}
      <small>+${Math.round(l * u.step * 100)}% ${u.unit}${full ? '' : ` · next +${Math.round((l + 1) * u.step * 100)}%`}</small>
      <div class="av-actions"><button class="ghost sm" data-cb-up="${k}" ${full ? 'disabled' : ''}>${full ? 'Fully upgraded' : `Upgrade · ${u.cost(l).toLocaleString()} pts`}</button></div></div></div>`; }).join('');
  const kits = Object.entries(CUSTOM_KITS).map(([k, u]) => `<div class="cl-card ${b.kits[k] ? 'on' : ''}"><div class="ic">${{ offroad: '⛰', range: '⛽', armor: '⛨' }[k]}</div><div class="tx"><b>${u.name}</b><small>${u.desc}</small>
      <div class="av-actions">${b.kits[k] ? '<button class="ghost sm" disabled>Fitted</button>' : `<button class="ghost sm" data-cb-kit="${k}">Buy · ${u.cost.toLocaleString()} pts</button>`}</div></div></div>`).join('');
  return `<div class="gsec"><h4>Custom frame <small>${using ? 'your car now' : 'not in use'}</small></h4>
    ${using ? '' : '<div class="av-actions"><button class="cta" data-cb-use>Drive the custom frame</button></div>'}
    <p class="note">A car slot of its own: pick its size, how it's powered and its mileage, then upgrade it with points. Your uploaded 3D model (Custom tab) is fitted to the frame size.</p>
    <h4>Frame size</h4><div class="seg">${FRAMES.map(([id, n]) => `<button data-cb-frame="${id}" class="${b.frame === id ? 'on' : ''}">${n}</button>`).join('')}</div>${b.frame === 'hover' ? '<p class="note">🛸 Hover car: glowing hover pads instead of wheels, like the police cruisers. No tyres means it slides through corners like a hovercraft (the handbrake is an air brake that swings the tail right out), it can spin on the spot, grass and dirt don\'t slow it, and it glides straight over lakes and the sea.</p>' : ''}
    <h4>Power</h4><div class="seg"><button data-cb-power="gas" class="${b.power === 'gas' ? 'on' : ''}">Gas</button><button data-cb-power="electric" class="${b.power === 'electric' ? 'on' : ''}">Electric</button></div>
    <h4>Mileage <small data-cb-mpgl>${b.mpg} ${b.power === 'electric' ? 'MPGe' : 'mpg'}</small></h4>
    <input type="range" class="cb-mpg" data-cb-mpg min="${mn}" max="${mx}" step="1" value="${b.mpg}" aria-label="Mileage">
    <p class="note">Up to ${mx} ${b.power === 'electric' ? 'MPGe, the best electric car on sale (Lucid Air Pure)' : 'mpg, the best gas car on sale (Toyota Prius)'}. Higher mileage means a full ${b.power === 'electric' ? 'charge' : 'tank'} takes you further. Free to change any time.</p></div>
  <div class="gsec"><h4>Upgrades</h4><div class="custom-grid">${ups}</div></div>
  <div class="gsec"><h4>Kits</h4><div class="custom-grid">${kits}</div>
    <p class="note">You have ${pts} points. ${inShop ? 'Upgrades and kits fit straight away.' : 'Buy upgrades and kits inside your garage (World Drive).'}</p></div>`;
}
function bindFrame(el) {
  const buy = (cost, label, apply) => {
    if (!(garage && garage.shop)) { toast('Upgrades are fitted inside your garage'); return; }
    if (wallet() < cost) { toast(`That costs ${cost.toLocaleString()} points. You have ${(wallet() | 0).toLocaleString()}.`, 3000); return; }
    pay(cost); apply(); saveBuild(); Audio.chime(5); hudMsg(`${label} · −${cost.toLocaleString()}`, 1800); renderGarage();
  };
  el.querySelectorAll('[data-cb-use]').forEach(b => b.onclick = () => { useModel('custom'); Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-cb-frame]').forEach(b => b.onclick = () => { myBuild.frame = b.dataset.cbFrame; saveBuild(); if (S.model === 'custom') useModel('custom', true); Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-cb-power]').forEach(b => b.onclick = () => { const p = b.dataset.cbPower; if (p === myBuild.power) return; myBuild.power = p; myBuild.mpg = p === 'electric' ? Math.max(100, myBuild.mpg) : Math.min(MPG_MAX.gas, myBuild.mpg); saveBuild(); Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-cb-mpg]').forEach(r => {
    r.addEventListener('keydown', e => e.stopPropagation());
    r.oninput = () => { myBuild.mpg = +r.value; saveBuild(); const l = el.querySelector('[data-cb-mpgl]'); if (l) l.textContent = `${myBuild.mpg} ${myBuild.power === 'electric' ? 'MPGe' : 'mpg'}`; };
    r.onchange = () => renderGarage();
  });
  el.querySelectorAll('[data-cb-up]').forEach(b => b.onclick = () => { const k = b.dataset.cbUp, u = CUSTOM_UPGRADES[k], l = myBuild.lv[k]; if (l >= CUSTOM_LEVELS) return; buy(u.cost(l), `${u.name.toUpperCase()} LEVEL ${l + 1}`, () => { myBuild.lv[k] = l + 1; }); });
  el.querySelectorAll('[data-cb-kit]').forEach(b => b.onclick = () => { const k = b.dataset.cbKit, u = CUSTOM_KITS[k]; if (myBuild.kits[k]) return; buy(u.cost, u.name.toUpperCase(), () => { myBuild.kits[k] = true; }); });
}
BS('30 car weapons');
// ---------- car weapons (Blick's Shooting Goods) ----------
let arsenal = WPN.loadArsenal ? WPN.loadArsenal() : { own: [], cfg: { w: '', m: 'roof', dx: 0, dy: 0, dz: 0, s: 1 } };
const myWeaponRaw = () => (WPN.weaponById && arsenal.cfg.w && arsenal.own.includes(arsenal.cfg.w)) ? WPN.weaponById(arsenal.cfg.w) : null;
const myWeapon = () => stolenRide() ? null : myWeaponRaw(); // the car's gun stays on your own car
function applyMyWeapon() { if (!myWeapon()) arsenal.cfg.w = ''; WPN.saveArsenal && WPN.saveArsenal(arsenal); try { net.setWeapon(arsenal.cfg.w ? arsenal.cfg : null); } catch { } const tf = $('#tFire'); if (tf) tf.hidden = !(myWeapon() && mode === 'world'); }
const wStats = w => `${w.pellets ? w.pellets + ' × ' : ''}${w.dmg} dmg${w.splash ? ' · blast' : ''} · ${w.cd < 0.2 ? 'rapid' : (1 / w.cd).toFixed(1) + '/s'}`;
function weaponHtml(store = false) {
  const list = WPN.WEAPONS || [], c = arsenal.cfg;
  const rows = list.map(w => { const own = arsenal.own.includes(w.id), on = c.w === w.id;
    return `<div class="cl-card wrow ${on ? 'on' : ''}"><div class="ic wic-${w.id}">${{ mg: '⋮⋮', shot: '∴', rocket: '➶', rail: '⟿', mine: '◉' }[w.id]}</div><div class="tx"><b>${w.name}</b><small>${w.desc} · ${wStats(w)}</small>
      <div class="av-actions">${own ? `<button class="${on ? 'cta' : 'ghost'} sm" data-wpn-eq="${w.id}">${on ? 'Equipped' : 'Equip'}</button>` : store ? `<button class="cta sm" data-wpn-buy="${w.id}">Buy · ${w.price.toLocaleString()}</button>` : `<small>Sold at Blick's · ${w.price.toLocaleString()} pts</small>`}</div></div></div>`; }).join('');
  const head = store ? `<div class="blk-head"><b>BLICK'S</b><span>SHOOTING GOODS</span></div><p class="note">You have <b>${(W.score | 0).toLocaleString()}</b> points. Weapons fire with <kbd>E</kbd> (or the 🎯 button) and hit other players in multiplayer. Set where it sits on your car in your garage.</p>` : '';
  const mount = !store && myWeapon() ? `<div class="gsec"><h4>Placement</h4><div class="seg">${(WPN.MOUNTS || []).map(([k, t]) => `<button data-wpn-mount="${k}" class="${c.m === k ? 'on' : ''}">${t}</button>`).join('')}</div>
      ${[['dx', 'Left / right', 'Left', 'Right'], ['dy', 'Height', 'Down', 'Up'], ['dz', 'Back / front', 'Back', 'Front'], ['s', 'Size', 'Smaller', 'Bigger']].map(([k, lab, a, b]) => `<div class="lt-row"><span>${lab}</span><button class="ghost sm" data-wpn-n="${k}" data-v="-1">${a}</button><b>${k === 's' ? Math.round(c.s * 100) + '%' : (c[k] >= 0 ? '+' : '') + c[k].toFixed(1) + ' m'}</b><button class="ghost sm" data-wpn-n="${k}" data-v="1">${b}</button></div>`).join('')}
      <div class="av-actions"><button class="ghost sm" data-wpn-reset>Reset position</button><button class="ghost sm" data-wpn-eq="">Unequip</button></div><p class="note">Mine droppers always sit at the back. Other players see your weapon where you put it.</p></div>` : '';
  const none = !store && !arsenal.own.length ? `<p class="note">You don't own any weapons yet. Drive into a <b>Blick's Shooting Goods</b> store to buy some.</p>` : '';
  return head + none + `<div class="gsec">${store ? '' : '<h4>Your weapons</h4>'}${store || arsenal.own.length ? rows : ''}</div>` + mount;
}
// buy a weapon from the Blick's website on the phone: it's added to your garage (Garage › Weapons) ready to fit, not fitted straight away
function buyWeaponOnline(id) {
  const w = WPN.weaponById && WPN.weaponById(id); if (!w) return { ok: false, msg: 'Not found' };
  if (arsenal.own.includes(w.id)) return { ok: false, msg: `You already own the ${w.name}. Fit it in your garage.` };
  if (wallet() < w.price) { Audio.beep && Audio.beep(false); return { ok: false, msg: `${w.name} costs ${w.price.toLocaleString()} points. You have ${(wallet() | 0).toLocaleString()}.` }; }
  pay(w.price); arsenal.own.push(w.id); WPN.saveArsenal && WPN.saveArsenal(arsenal); Audio.chime(6);
  hudMsg(`${w.name.toUpperCase()} · −${w.price.toLocaleString()} · FIT IT IN YOUR GARAGE`, 2200); try { renderGarage(); } catch { }
  return { ok: true, msg: `${w.name} bought! It's waiting in your garage under Weapons. Fit it there.` };
}
function bindWeapon(el) {
  el.querySelectorAll('[data-wpn-buy]').forEach(b => b.onclick = () => {
    const w = WPN.weaponById(b.dataset.wpnBuy); if (!w || arsenal.own.includes(w.id)) return;
    if (wallet() < w.price) { toast(`${w.name} costs ${w.price.toLocaleString()} points. You have ${(wallet() | 0).toLocaleString()}.`, 3000); Audio.beep && Audio.beep(false); return; }
    pay(w.price); arsenal.own.push(w.id); arsenal.cfg.w = w.id; applyMyWeapon(); Audio.chime(6); hudMsg(`${w.name.toUpperCase()} · −${w.price.toLocaleString()}`, 1800); renderBlicks(); renderGarage();
  });
  el.querySelectorAll('[data-wpn-eq]').forEach(b => b.onclick = () => { arsenal.cfg.w = b.dataset.wpnEq; applyMyWeapon(); Audio.click(); renderBlicks(); renderGarage(); });
  el.querySelectorAll('[data-wpn-mount]').forEach(b => b.onclick = () => { arsenal.cfg.m = b.dataset.wpnMount; applyMyWeapon(); Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-wpn-n]').forEach(b => b.onclick = () => { const k = b.dataset.wpnN, v = +b.dataset.v; arsenal.cfg[k] = k === 's' ? Math.max(0.6, Math.min(1.6, arsenal.cfg.s + v * 0.1)) : Math.max(k === 'dy' ? -0.8 : k === 'dz' ? -2 : -1.5, Math.min(k === 'dy' ? 1.5 : k === 'dz' ? 2 : 1.5, Math.round((arsenal.cfg[k] + v * 0.1) * 10) / 10)); applyMyWeapon(); Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-wpn-reset]').forEach(b => b.onclick = () => { Object.assign(arsenal.cfg, { dx: 0, dy: 0, dz: 0, s: 1 }); applyMyWeapon(); Audio.click(); renderGarage(); });
}
// the store panel that opens while you're parked in the drive lane of a Blick's
let blicksAt = null;
function renderBlicks() { const el = $('#blicks'); if (!el || el.hidden) return; if (foot) { el.querySelector('.blk-body').innerHTML = handHtml(); bindHand(el); return; } el.querySelector('.blk-body').innerHTML = weaponHtml(true); bindWeapon(el); }
// the Blick's whose counter you're standing at (on foot)
function blicksCounter() {
  if (!foot || foot.room) return null;
  for (const p of world.pois) { if (p.kind !== 'blicks' || !p.desk) continue; if (Math.abs(p.x - foot.x) > 60 || Math.abs(p.z - foot.z) > 60) continue;
    const [tx, tz] = shopW(p, p.desk.till[0], p.desk.till[1]), c = Math.cos(p.yaw), sn = Math.sin(p.yaw), dx = foot.x - tx, dz = foot.z - tz, lx = dx * c - dz * sn, lz = dx * sn + dz * c;
    if (Math.abs(lx) < p.desk.w / 2 + 0.5 && Math.abs(lz) < 1.6 && Math.abs(foot.y - p.desk.y) < 2) return p; }
  return null;
}
// buy (or, if you have it, hold / put away) a weapon to carry
function handBuy(id) {
  const w = WPN.handById && WPN.handById(id); if (!w) return 'Not sold here';
  if (pack.own.includes(w.id)) { pack.eq = pack.eq === w.id ? '' : w.id; WPN.savePack(pack); try { renderBlicks(); } catch { } return pack.eq ? `${WICON[w.id] || '🔫'} ${w.name} in your hand` : 'Put it away · fists'; }
  if (w.loot) return 'Not sold here';
  if (!blicksCounter()) return "Walk up to the counter at the back of a Blick's";
  if (wallet() < w.price) return `Not enough points (${w.price.toLocaleString()} needed)`;
  pay(w.price); pack.own.push(w.id); pack.eq = w.id; WPN.savePack(pack); try { Audio.chime(6); renderBlicks(); } catch { }
  hudMsg(`${WICON[w.id] || '🔫'} ${w.name.toUpperCase()} · −${w.price.toLocaleString()}`, 1800); return `${w.name} · it's yours`;
}
// on foot, at the counter: weapons to carry (nothing to do with the car's guns)
function handHtml() {
  const list = (WPN.HAND_WEAPONS || []).filter(w => !w.loot || pack.own.includes(w.id)), st = w => w.melee ? `${Math.round(w.mult * 100)}% punch damage · longer reach` : `${w.pellets ? w.pellets + ' × ' : ''}${w.dmg} dmg${w.splash ? ' · blast' : ''} · ${w.auto ? 'automatic' : w.cd < 0.5 ? 'semi-auto' : (1 / w.cd).toFixed(1) + '/s'}`;
  const rows = list.map(w => { const own = pack.own.includes(w.id), on = pack.eq === w.id;
    return `<div class="cl-card wrow ${on ? 'on' : ''}"><div class="ic">${WICON[w.id] || '🔫'}</div><div class="tx"><b>${w.name}</b><small>${w.desc} · ${st(w)}</small>
      <div class="av-actions">${own ? `<button class="${on ? 'cta' : 'ghost'} sm" data-hw-eq="${w.id}">${on ? 'In your hand' : 'Hold'}</button>` : `<button class="cta sm" data-hw-buy="${w.id}" ${wallet() < w.price ? 'disabled' : ''}>Buy · ${w.price.toLocaleString()}</button>`}</div></div></div>`; }).join('');
  return `<div class="blk-head"><b>BLICK'S</b><span>THE COUNTER</span></div><p class="note">You have <b>$${wallet().toLocaleString()}</b> (cash, then CashYou). These are for carrying on foot (your car's guns stay on the car). ${matchMedia('(pointer:coarse)').matches ? 'The attack button' : 'Attack (<kbd>J</kbd>)'} fires or swings; tap the weapon box at the top to switch${vr.presenting ? '; in VR, the right trigger fires where your hand points' : ''}.</p><div class="gsec">${rows}</div>`;
}
function bindHand(el) {
  el.querySelectorAll('[data-hw-buy]').forEach(b => b.onclick = () => { const r = handBuy(b.dataset.hwBuy); if (/Not enough/.test(r)) toast(r, 2000); });
  el.querySelectorAll('[data-hw-eq]').forEach(b => b.onclick = () => { pack.eq = pack.eq === b.dataset.hwEq ? '' : b.dataset.hwEq; WPN.savePack(pack); Audio.click(); renderBlicks(); });
}
function openBlicks(p) {
  let el = $('#blicks');
  if (!el) {
    el = document.createElement('div'); el.id = 'blicks'; el.className = 'blicks'; el.innerHTML = '<div class="blk-win" role="dialog" aria-label="Blick\'s Shooting Goods"><button class="ghost sm blk-x" aria-label="Close">✕</button><div class="blk-body"></div></div>'; document.body.appendChild(el);
    el.querySelector('.blk-x').onclick = () => { el.hidden = true; blicksAt = '__closed:' + (blicksAt || ''); };
    el.addEventListener('pointerdown', e => e.stopPropagation()); el.addEventListener('keydown', e => e.stopPropagation());
    const st = document.createElement('style'); st.textContent = `.blicks{position:fixed;inset:auto 0 0 0;z-index:40;display:flex;justify-content:center;pointer-events:none;padding:0 10px calc(10px + env(safe-area-inset-bottom))}
.blicks[hidden]{display:none}.blk-win{pointer-events:auto;position:relative;width:min(560px,100%);max-height:62vh;overflow:auto;background:rgba(18,19,22,.94);border:2px solid #ff5a1f;border-radius:16px;padding:14px 14px 10px;color:#eee;box-shadow:0 10px 40px rgba(0,0,0,.5)}
.blk-x{position:absolute;right:10px;top:10px}.blk-head{display:flex;gap:10px;align-items:baseline;margin:0 0 4px}.blk-head b{font:900 26px/1 system-ui,sans-serif;letter-spacing:.02em}.blk-head span{font:800 14px/1 system-ui,sans-serif;color:#ff5a1f;letter-spacing:.12em}
.wrow .ic{display:grid;place-items:center;font:700 20px/1 system-ui;color:#ff5a1f;background:#26282d}.wrow.on{outline:2px solid #ff5a1f}.lt-row{display:flex;align-items:center;gap:8px;margin:6px 0}.lt-row span{flex:1;font-size:13px;opacity:.85}.lt-row b{min-width:62px;text-align:center;font-size:13px}`;
    document.head.appendChild(st);
  }
  el.hidden = false; renderBlicks();
}
function closeBlicks() { const el = $('#blicks'); if (el) el.hidden = true; blicksAt = null; }
function updateBlicks() {
  if (mode !== 'world' || W.spawning || paused) { if (blicksAt && !String(blicksAt).startsWith('__closed')) closeBlicks(); return; }
  if (foot) { // on foot: walk up to the counter at the back
    const at = blicksCounter(), k = at ? 'foot:' + at.key : null;
    if (!at) { if (blicksAt && String(blicksAt).includes('foot:')) closeBlicks(); return; }
    if (blicksAt === k || blicksAt === '__closed:' + k) return;
    blicksAt = k; openBlicks(at); Audio.chime(4); hudMsg(vr.presenting ? "BLICK'S · GRAB YOUR PHONE TO BUY" : "BLICK'S · THE COUNTER", 1600); if (vr.presenting) try { phoneOS.open('wics'); } catch { } return;
  }
  if (blicksAt && String(blicksAt).includes('foot:')) closeBlicks();
  let inside = null;
  for (const p of world.pois) { if (p.kind !== 'blicks' || !p.shop) continue; if (Math.abs(p.x - player.x) > 60 || Math.abs(p.z - player.z) > 60) continue;
    const dx = player.x - p.x, dz = player.z - p.z, c = Math.cos(p.yaw), s = Math.sin(p.yaw), lx = dx * c - dz * s, lz = dx * s + dz * c, [sx, sz, sw, sd] = p.shop;
    if (Math.abs(lx - sx) < sw / 2 && Math.abs(lz - sz) < sd / 2) { inside = p; break; } }
  if (!inside) { if (blicksAt) closeBlicks(); return; }
  if (blicksAt === inside.key || blicksAt === '__closed:' + inside.key) return;
  if (Math.abs(player.speed) < 7) { blicksAt = inside.key; openBlicks(inside); Audio.chime(4); hudMsg("BLICK'S SHOOTING GOODS", 1400); }
}
// shooting: our shots go to everyone; our hits are added up and sent to the player we hit a few times a second
const wfx = WPN.WeaponFX ? new WPN.WeaponFX({
  scene, audio: Audio, water: (x, z) => !W.dive && !world.frozen && world.inWater(x, z), light: () => { try { return waterAmbient(); } catch { return null; } }, groundAt: (x, z) => (W.dive ? world.terrainY(x, z) : world.heightAt(x, z)), solid: (x, y, z, w) => { try { if (mail && mode === 'world' && mail.shoot(x, y, z)) return true; if (winds && mode === 'world' && winds.shoot(x, y, z, w)) return true; return !!world.collide(x, z, 0.15, y); } catch { return false; } },
  targets: () => {
    const out = []; for (const [id, r] of W.remotes) { const pl = net.players.get(id); if (!pl || pl.rd) continue; out.push({ id, x: r.car.x, y: r.car.y || 0, z: r.car.z }); }
    if (mode === 'world' && planes) for (const t of planes.targets()) out.push(t);
    if (mode === 'world' && skyPlanes) for (const t of skyPlanes.targets()) out.push(t);
    if (mode === 'world' && balloons) for (const t of balloons.targets()) out.push(t);
    if (mode === 'world') try { for (const t of boats.targets()) out.push(t); } catch { }
    if (mode === 'world') { for (const c of police.targets()) out.push({ id: '', npc: 'cop', ref: c, x: c.car.x, y: c.car.y || 0, z: c.car.z });
      for (const a of W.traffic) out.push({ id: '', npc: 'car', ref: a, x: a.car.x, y: a.car.y || 0, z: a.car.z });
      try { for (const p of pedestrians.people || []) out.push({ id: '', npc: 'ped', ref: p, x: p.x, y: (p.y || 0) - 0.1, z: p.z, r: 1.0 }); } catch { }
      try { if (deer) for (const t of deer.targets()) out.push(t); } catch { }
      try { if (seaMines) for (const t of seaMines.targets(player.x, player.z)) out.push(t); } catch { }
      try { if (birds) for (const t of birds.targets()) out.push(t); } catch { }
      try { if (squirrels) for (const t of squirrels.targets()) out.push(t); } catch { }
      try { if (seaLife) for (const t of seaLife.targets()) out.push(t); } catch { }
      try { if (fed && !S.noFed) for (const t of fed.targets()) out.push(t); } catch { }
      try { guardTargets(out); } catch { } }
    return out;
  },
  me: () => (mode === 'world' && !W.spawning && !ride?.riding ? { x: player.x, y: player.y || 0, z: player.z } : null),
  onHit: (id, dmg, w, t) => { if (t && t.npc === 'fed') { W.hitMark = 0.18; try { fed.hit(t.ref, dmg, t); } catch { } return; } if (t && t.npc === 'sea') { try { W.hitMark = 0.18; const r = seaLife.hit(t.ref, dmg); if (r) seaKill(r); } catch { } return; } if (t && t.npc === 'bird') { try { if (birds.shoot(t.ref)) { W.hitMark = 0.18; Audio.birdStrike && Audio.birdStrike(0.5); } } catch { } return; } if (t && t.npc === 'squirrel') { try { if (squirrels.shoot(t.ref)) { W.hitMark = 0.18; Audio.squish && Audio.squish(0.6); } } catch { } return; } if (t && t.npc === 'mine') { W.hitMark = 0.18; seaMines && seaMines.detonate(t.ref, 'shot', performance.now() / 1000); return; } if (t && t.npc === 'boat') { W.hitMark = 0.18; if (!t.ref.shotCrime) { t.ref.shotCrime = true; police.crime('shotCar'); } boats.hit(t.ref, dmg, w); return; } if (t && t.npc === 'balloon') { balloons && balloons.pop(t.ref, 'shot'); W.hitMark = 0.18; return; } if (t && t.npc === 'skyplane') { W.hitMark = 0.18; const pts = skyPlanes ? skyPlanes.hit(t.ref, dmg) : 0; if (pts) { W.score += pts; hudMsg(`${t.ref.desc.toUpperCase()} SHOT DOWN · +${pts}`, 2200); Audio.chime(8); } return; } if (t && t.npc === 'plane') { W.hitMark = 0.18; const pts = planes ? planes.hit(t.ref, dmg) : 0; if (pts) { W.score += pts; hudMsg(`${t.ref.desc.toUpperCase()} TAGGED · +${pts}`, 2600); Audio.chime(10); try { Audio.boom && Audio.boom(1.2, 0.5); } catch { } } return; } if (t && t.npc === 'cop') { const cx = t.ref.car.x, cz = t.ref.car.z; if (police.hit(t.ref, dmg)) dropCash(cx + 1.5, cz, 60 + Math.floor(Math.random() * 160)); W.hitMark = 0.18; return; } if (t && t.npc === 'guard') { guardHit(t.ref, dmg); return; } if (t && t.npc === 'car') return shootNpc(t.ref, dmg); if (t && t.npc === 'ped') { try { pedestrians.shoot && pedestrians.shoot(t.ref); } catch { } return; } if (t && t.npc === 'deer') { try { if (deer.shoot(t.ref, player.x, player.z)) W.hitMark = 0.18; } catch { } return; } if (!id) return; W.hitPend.set(id, (W.hitPend.get(id) || 0) + dmg); W.hitMark = 0.18; },
  ear: () => camera.getWorldPosition(_earP),
  onCopHit: (dmg) => copHurt(dmg),
}) : null;
const _earP = new THREE.Vector3();
W.hitPend = new Map(); W.hitT = 0;
// NPC traffic shot: it pulls over smoking like after a crash, and blows up when it runs out of health
function shootNpc(a, dmg) {
  if (!a || a.blown) return; if (!a.drug) npcHit(a, 3); a.hp = (a.hp ?? NPC_HP) - dmg; if (a.drug) vanHurt(a);
  if (!a.shotCrime) { a.shotCrime = true; police.crime('shotCar'); }
  if (a.hp <= (a.drug ? VAN_BLOW_HP : 0)) { a.blown = true; police.crime('killCar'); blast(a.car.x, (a.car.y || 0) + 1, a.car.z, 4.5); try { wfx.boom(new THREE.Vector3(a.car.x, (a.car.y || 0) + 1, a.car.z), 4.5); } catch { } const i = W.traffic.indexOf(a); if (i >= 0) removeTraffic(i); try { dropCash(a.car.x + Math.cos(a.car.yaw) * 2, a.car.z - Math.sin(a.car.yaw) * 2, 20 + Math.floor(Math.random() * 100)); } catch { } hudMsg('TRAFFIC DESTROYED', 1100); camShake = Math.max(camShake, 0.25); }
}
// an explosion's sound, loud by how close it is to the camera, plus a shake when it's right next to you
function blast(x, y, z, size = 4) {
  const d = camera.getWorldPosition(_earP).distanceTo(_blastP.set(x, y, z)), k = Math.max(0, 1 - d / 500);
  try { Audio.boom && Audio.boom(size / 4, k * k); } catch { }
  const near = Math.hypot(player.x - x, player.z - z); if (near < 40) camShake = Math.max(camShake, 0.45 * (1 - near / 40));
}
const _blastP = new THREE.Vector3();
BS('31 police');
// ---------- police (police.js): five-star wanted level ----------
const _frus = new THREE.Frustum(), _frusM = new THREE.Matrix4(), _frusP = new THREE.Vector3(); let frusF = -1;
function camSees(x, y, z) {
  if (frusF !== W.frameNo) { frusF = W.frameNo; camera.updateMatrixWorld(); _frusM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); _frus.setFromProjectionMatrix(_frusM); }
  _frusP.set(x, y, z); return camera.position.distanceTo(_frusP) < 420 && _frus.containsPoint(_frusP);
}
const NOPOL = { crime() { }, targets: () => [], hit() { }, kill() { }, update() { }, clear() { }, reset() { }, stars: 0, cops: [], searching: false, bustK: 0 };
const police = (() => { try { return POL.Police ? new POL.Police({
  scene, world, wfx, audio: Audio, player: () => player,
  roadOk: s => trafficRoad(s), ready: (x, z) => tileReadyAt(x, z), seen: camSees,
  solid: (x, y, z) => { try { return !!world.collide(x, z, 0.15, y); } catch { return false; } },
  contact: (c, nx, nz, closing, cd) => { // a police car and you touched
    if (ride?.riding || W.wreck > 0) return;
    player.x += nx * (3.4 - cd); player.z += nz * (3.4 - cd);
    const hit = player.bump(nx, nz, 0.3);
    if (police.stars >= 2 && closing > 3) { player.vx += nx * closing * 0.35; player.vz += nz * closing * 0.35; } // they ram, you get shoved
    if (hit > 3) { Audio.thud(hit / 8); camShake = Math.max(camShake, Math.min(0.5, hit * 0.03)); if (vr.presenting) vr.pulse(Math.min(1, hit / 15), 120); }
    crashDamage(Math.max(0, closing), [0.5, 0.25, 0.8, 1.05, 1.25, 1.4][police.stars] ?? 1);
    const mine = -((player.vx || 0) * nx + (player.vz || 0) * nz); // how hard WE drove into THEM
    if (mine > 6 && (c.ramT || 0) < performance.now()) { c.ramT = performance.now() + 1200; police.crime('ramCop'); c.hp -= mine * 1.2; if (c.hp <= 0) police.kill(c); }
    player.sync(0);
  },
  boom: (x, y, z, size) => { blast(x, y, z, size); try { wfx.boom(new THREE.Vector3(x, y, z), size); } catch { } },
  smoke: (x, y, z, dark) => smokePuff(x, y, z, (Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.8, dark ? '#222' : '#777'),
  yieldTraffic: (x, z, dx, dz) => { for (const a of W.traffic) { const rx = a.car.x - x, rz = a.car.z - z, f = rx * dx + rz * dz; if (f > 2 && f < 45 && Math.abs(rx * dz - rz * dx) < 6 && !a.pull) a.yieldT = 3; } },
  onStars: (n, prev) => { hudMsg('WANTED ' + '★'.repeat(n), 1800); Audio.beep && Audio.beep(true); },
  busted: () => {
    const fine = S.policePenalty ? Math.min(W.score, 250) : 0; W.score -= fine; W.combo = 0;
    player.vx = player.vz = 0; hudMsg(fine ? `BUSTED · −${fine}` : 'BUSTED', 2600); Audio.beep && Audio.beep(false); camShake = 0.2;
    if (autoDrive) setAutoDrive(false, true);
  },
  evaded: n => { const b = 150 * n; W.score += b; hudMsg(`EVADED THE POLICE · +${b}`, 2400); Audio.chime(8); },
}) : NOPOL; } catch (e) { console.error('[overpass] police off:', e); return NOPOL; } })();
function copHurt(dmg) { // a police bullet or rocket hit us
  if (mode !== 'world' || W.spawning || W.wreck > 0 || ride?.riding || !(dmg > 0)) return;
  if (invincible()) { hurtFlash = Math.max(hurtFlash, 0.15); return; }
  player.hp = Math.max(0, (player.hp ?? HP_MAX) - dmg); hurtFlash = Math.max(hurtFlash, Math.min(0.9, dmg / 25)); camShake = Math.max(camShake, Math.min(0.4, dmg / 60));
  if (player.hp <= 0) wreckCar();
}
// wanted stars on the HUD
let wantedEl = null, wantedKey = '';
function updateWanted() {
  const on = mode === 'world' && !W.spawning, n = on ? police.stars : 0, srch = police.searching, bk = police.bustK, key = n + '|' + srch + '|' + (bk > 0 ? Math.round(bk * 20) : 0);
  if (key === wantedKey) return; wantedKey = key;
  if (!wantedEl) {
    wantedEl = document.createElement('div'); wantedEl.id = 'hWanted';
    const st = document.createElement('style'); st.textContent = `#hWanted{display:flex;flex-direction:column;align-items:flex-end;gap:4px;padding-top:4px;pointer-events:none}#hWanted[hidden]{display:none}#hWanted .stars{display:flex;gap:2px;font-size:1.55rem;line-height:1;filter:drop-shadow(0 2px 3px rgba(0,0,0,.6))}#hWanted .stars i{font-style:normal;color:rgba(255,255,255,.18);-webkit-text-stroke:1px rgba(0,0,0,.35)}#hWanted .stars i.on{color:#ffd23f;-webkit-text-stroke:1px #6b4a00}#hWanted.srch .stars i.on{animation:wblink .7s steps(2) infinite}@keyframes wblink{50%{opacity:.25}}#hWanted .bust{font:800 .7rem/1 system-ui,sans-serif;letter-spacing:.08em;color:#fff;background:rgba(190,20,30,.85);padding:4px 8px;border-radius:8px;position:relative;overflow:hidden}#hWanted .bust b{position:absolute;left:0;top:0;bottom:0;background:rgba(255,255,255,.35)}@media (max-width:700px){#hWanted .stars{font-size:1.15rem}}`;
    document.head.appendChild(st);
    const tr = document.querySelector('.hud-tr'); if (tr) tr.insertBefore(wantedEl, tr.firstChild); else document.body.appendChild(wantedEl);
  }
  wantedEl.hidden = !n; wantedEl.classList.toggle('srch', srch);
  wantedEl.innerHTML = n ? `<div class="stars" aria-label="Wanted level ${n} of 5">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= n ? 'on' : ''}">★</i>`).join('')}</div>${bk > 0 ? `<div class="bust"><b style="width:${Math.round(bk * 100)}%"></b>PULL AWAY OR GET BUSTED</div>` : ''}` : '';
}
BS('32 gamepad');
// ---------- gamepad (standard layout: Xbox / PlayStation / handhelds like the AYN Thor, Odin, Retroid, Steam Deck…) ----------
// driving: left stick steer · RT gas · LT brake · A nitrous · B handbrake · X fire · Y camera (hold: headlights) · Start pause · View map
//          LB barrel roll · RB front flip · L3 jump · R3 two-wheeler · D-pad ↑ horn / Store 32 · ↓ dive · ← reset car · → flight
//          right stick (flying) pitch. Controllers Chrome doesn't recognise get a one-time set-up wizard (gamepad.js).
// menus:   D-pad or left stick move between buttons · A press · B back · LB / RB switch tabs · Start resume
const pad = new Pad();
const padKey = code => { try { dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true })); dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true })); } catch { } };
addEventListener('gamepadconnected', e => { try { pad.pick(true); } catch { } const id = String(e.gamepad && e.gamepad.id || 'Gamepad').replace(/\(.*?\)/g, '').trim().slice(0, 36); toast(`🎮 ${id || 'Gamepad'} connected`, 2200); W.padUsed = true; document.body.classList.add('pad'); });
addEventListener('gamepaddisconnected', () => { toast('🎮 Gamepad disconnected', 1800); });
// a finger on the screen brings the touch controls back
addEventListener('touchstart', () => { if (document.body.classList.contains('pad')) document.body.classList.remove('pad'); }, { passive: true });
function uiActive() { return mode === 'menu' || paused || (s32 && s32.open) || !!(garage && garage.shop); }
BS('33 moving around menus with the D-pad');
// ---- moving around menus with the D-pad: jump to the nearest button in that direction ----
function padTargets() {
  const out = [], vw = innerWidth, vh = innerHeight;
  for (const el of document.querySelectorAll('button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"]), summary')) {
    if (el.disabled || (el.tagName === 'A' && el.target === '_blank') || el.closest('[hidden]') || el.type === 'file' || el.type === 'hidden') continue;
    const r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.right < 0 || r.top > vh || r.left > vw) continue;
    const cx = Math.min(vw - 1, Math.max(0, r.left + r.width / 2)), cy = Math.min(vh - 1, Math.max(0, r.top + r.height / 2)), top = document.elementFromPoint(cx, cy);
    if (!top || !(top === el || el.contains(top) || top.contains(el))) continue;
    out.push({ el, x: cx, y: cy });
  }
  return out;
}
function padFocus(el) { if (!el) return; document.querySelectorAll('.pad-focus').forEach(e => e.classList.remove('pad-focus')); el.classList.add('pad-focus'); try { el.focus({ preventScroll: true }); } catch { } try { el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch { } }
function padMove(dx, dy) {
  const t = padTargets(); if (!t.length) return;
  const cur = document.querySelector('.pad-focus'), c = cur && t.find(o => o.el === cur);
  if (!c) { t.sort((a, b) => a.y - b.y || a.x - b.x); padFocus(t[0].el); return; }
  // a slider: left / right changes its value
  if (c.el.type === 'range' && dx) { const step = +c.el.step || ((+c.el.max - +c.el.min) / 20) || 1; c.el.value = String(+c.el.value + dx * step); c.el.dispatchEvent(new Event('input', { bubbles: true })); c.el.dispatchEvent(new Event('change', { bubbles: true })); return; }
  let best = null, bs = Infinity;
  for (const o of t) {
    if (o.el === c.el) continue; const vx = o.x - c.x, vy = o.y - c.y, along = vx * dx + vy * dy; if (along < 4) continue;
    const perp = Math.abs(vx * dy - vy * dx), sc = along + perp * 2.2; if (sc < bs) { bs = sc; best = o; }
  }
  if (best) { padFocus(best.el); try { Audio.click(); } catch { } }
  else { const sc = cur && cur.closest('.screen, .gbody, .s32-box, .pause, [data-screen]'); if (sc) sc.scrollBy({ top: dy * 120, behavior: 'smooth' }); }
}
function padBack() {
  if (s32 && s32.open) { const b = document.querySelector('.s32 [data-s32-close], .s32 [data-s32-later], .s32 [data-s32-done]:not([hidden])'); if (b) { b.click(); return; } s32.close(); return; }
  if (garage && garage.shop) { padKey('Escape'); return; }
  if (paused) { resume(); return; }
  const scr = document.querySelector('[data-screen]:not([hidden])'), back = scr && scr.querySelector('.back, [data-go="menu"]'); if (back) back.click();
}
function padTab(dir) {
  const tabs = [...document.querySelectorAll('[role="tab"], .tabs button, [data-tab], [data-ws-tab], [data-ptab]')].filter(b => !b.closest('[hidden]') && b.getBoundingClientRect().width > 0);
  if (!tabs.length) return; let i = tabs.findIndex(b => b.classList.contains('on') || b.getAttribute('aria-selected') === 'true'); i = (i + dir + tabs.length) % tabs.length; tabs[i].click(); try { Audio.click(); } catch { }
}
function readPad() {
  W.padFire = false; W.padPitch = 0;
  if (!pad.poll()) { if (!pad.gp) padGuide(false); return; }
  const P = pad, inp = player.input, sx = P.val('lx'), sy = P.val('ly'), ry = P.val('ry'), lt = P.val('lt'), rt = P.val('rt');
  if (!W.padAsked && P.needsSetup) { W.padAsked = true; padSetupPrompt(); }
  // menus
  if (uiActive()) {
    padGuide(false);
    const now = performance.now(), dirX = P.down('right') || sx > 0.6 ? 1 : P.down('left') || sx < -0.6 ? -1 : 0, dirY = P.down('down') || sy > 0.6 ? 1 : P.down('up') || sy < -0.6 ? -1 : 0, key = dirX + ',' + dirY;
    if (key !== '0,0') { if (W.padNavKey !== key) { W.padNavKey = key; W.padNavT = now + 380; padMove(dirX, dirY); } else if (now > W.padNavT) { W.padNavT = now + 140; padMove(dirX, dirY); } } else W.padNavKey = '';
    if (P.edge('a')) { const f = document.querySelector('.pad-focus'); if (f && !f.closest('[hidden]')) { f.click(); if (f.tagName === 'INPUT' && f.type !== 'checkbox' && f.type !== 'range') try { f.focus(); } catch { } } else padMove(0, 1); }
    if (P.edge('b')) padBack();
    if (P.edge('lb')) padTab(-1); if (P.edge('rb')) padTab(1);
    if (P.edge('start') && (mode === 'world' || mode === 'story') && paused) resume();
    W.padYT = 0; W.padBackT = 0;
    return;
  }
  document.querySelectorAll('.pad-focus').forEach(e => e.classList.remove('pad-focus'));
  const play = (mode === 'world' || mode === 'story') && !paused, free = mode === 'world' && !paused, now = performance.now();
  if (Math.abs(sx) > 0.12) inp.steer = -Math.sign(sx) * Math.min(1, (Math.abs(sx) - 0.12) / 0.88);
  if (rt > 0.05) inp.throttle = Math.max(inp.throttle, rt);
  if (lt > 0.05) inp.brake = Math.max(inp.brake, lt);
  if (P.down('a')) inp.boost = true; if (P.down('b')) inp.handbrake = true;
  W.padFire = P.down('x'); if (Math.abs(ry) > 0.15) W.padPitch = ry;
  // Y: tap = camera, hold = headlights
  if (P.edge('y')) W.padYT = now;
  if (W.padYT && P.down('y') && now - W.padYT > 550) { W.padYT = 0; padKey('KeyL'); }
  if (P.up('y') && W.padYT) { W.padYT = 0; if (play) { S.cam = (S.cam + 1) % 4; hudMsg(['CHASE CAM', 'FAR CAM', 'HOOD CAM', 'COCKPIT CAM'][S.cam], 900); } }
  // stunts on the bumpers and stick clicks
  if (P.edge('lb') && free) doRoll(); if (P.edge('rb') && free) { if (P.val('ly') > 0.55) doBackFlip(); else doFlip(); }
  if (P.edge('l3') && free) doJump(); if (P.edge('r3') && free) doSide();
  // D-pad
  if (P.edge('up')) { if (free && _s32b && !_s32b.hidden) openStore32(); else padKey('KeyO'); }
  if (P.edge('down')) padKey('KeyU'); if (P.edge('left') && play) resetCar(); if (P.edge('right')) padKey('KeyT');
  if (P.edge('start') && (mode === 'world' || mode === 'story')) openPause();
  // View/Select: tap = map, hold = show / hide the button guide
  if (P.edge('back')) W.padBackT = now;
  if (W.padBackT && P.down('back') && now - W.padBackT > 550) { W.padBackT = 0; padGuideOn = !padGuideOn; try { localStorage.setItem('osm.pad.guide', padGuideOn ? '1' : '0'); } catch { } hudMsg(padGuideOn ? 'BUTTON GUIDE ON' : 'BUTTON GUIDE OFF', 900); }
  if (P.up('back') && W.padBackT) { W.padBackT = 0; if (mode === 'world' || mode === 'story') openPause('map'); }
  if (P.any() || rt > 0.3 || lt > 0.3) { W.padUsed = true; if (!document.body.classList.contains('pad')) document.body.classList.add('pad'); }
  padGuide(play && document.body.classList.contains('pad'));
}
BS('34 on-screen button guide');
// ---- on-screen button guide (shown while you're playing with a gamepad) ----
let padGuideOn = (() => { try { return localStorage.getItem('osm.pad.guide') !== '0'; } catch { return true; } })(), padGuideEl = null, padHintEl = null, padGuideKey = '';
function padGuide(show) {
  if (!padGuideEl) {
    padGuideEl = document.createElement('div'); padGuideEl.className = 'padguide'; padGuideEl.hidden = true; document.body.appendChild(padGuideEl);
    padHintEl = document.createElement('div'); padHintEl.className = 'padhint'; padHintEl.hidden = true; document.body.appendChild(padHintEl);
  }
  const on = !!show && padGuideOn;
  const row = (g, t, dim) => `<div class="pr${dim ? ' dim' : ''}">${g}<span>${t}</span></div>`;
  const own = k => !!myStunt[k], fly = flyOn(), wet = !!W.onWater || !!W.dive;
  const key = [on, own('roll'), own('flip'), own('bflip'), own('jump'), own('side'), fly, wet, !!W.dive, subOn(), onIceNow(), !!world.frozen].join();
  if (on && key !== padGuideKey) {
    padGuideKey = key;
    padGuideEl.innerHTML = row(glyph('rt'), 'Gas') + row(glyph('lt'), 'Brake') + row(glyph('lx'), 'Steer') + row(glyph('a'), 'Nitro') + row(glyph('b'), 'Drift') +
      row(glyph('x'), 'Fire') + row(glyph('y'), 'Camera · hold: lights') + row(glyph('lb'), 'Barrel roll', !own('roll')) + row(glyph('rb'), 'Front flip', !own('flip')) + row(glyph('ly') + glyph('rb'), 'Back flip (stick back)', !own('bflip')) +
      row(glyph('l3'), 'Jump', !own('jump')) + row(glyph('r3'), 'Two-wheeler', !own('side')) + (fly || W.dive ? row(glyph('ry'), W.dive ? 'Rise · sink' : 'Nose up · down') : '') +
      row(glyph('up'), 'Horn') + row(glyph('down'), W.dive ? (world.frozen ? 'Surface / burn through' : 'Surface (near the top)') : onIceNow() ? 'Cut the ice' : 'Dive', onIceNow() ? !myCutter.own : (!wet || !subOn())) + row(glyph('left'), 'Reset car') + row(glyph('right'), fly ? 'Land' : 'Fly') +
      row(glyph('start'), 'Pause') + row(glyph('back'), 'Map · hold: hide guide');
  }
  if (padGuideEl.hidden === on) padGuideEl.hidden = !on;
  // contextual prompt in the middle of the screen
  let hint = '';
  if (show) {
    if (mode === 'world' && _s32b && !_s32b.hidden) hint = glyph('up', 30) + '<span>Store 32 scratch-offs</span>';
    else if (mode === 'world' && myCutter.own && onIceNow() && !(iceCut && iceCut.busy) && Math.abs(player.speed || 0) < 3) hint = glyph('down', 30) + '<span>Cut a hole in the ice</span>';
    else if (mode === 'world' && W.onWater && !W.dive && !player.air && subOn()) hint = glyph('down', 30) + '<span>Dive</span>';
    else if (W.dive && world.frozen && W.dive.depth < 1.2 && !world.inIceHole(player.x, player.z, 1.0)) hint = glyph('down', 30) + (myCutter.own ? '<span>Burn through the ice</span>' : '<span>Solid ice · find your hole</span>');
    else if (W.dive) hint = glyph('ry', 30) + '<span>Rise · sink</span>';
  }
  if (padHintEl.dataset.h !== hint) { padHintEl.dataset.h = hint; padHintEl.innerHTML = hint; }
  if (padHintEl.hidden === !!hint) padHintEl.hidden = !hint;
}
function padSetupPrompt() {
  const go = () => { if ((mode === 'world' || mode === 'story') && !paused) openPause(); pad.startWizard(ok => toast(ok ? '🎮 Controller saved' : '🎮 Using the automatic layout (Settings › Set up controller to try again)', 2600)); };
  toast('🎮 This controller needs a quick set-up so the triggers and buttons line up', 2600); setTimeout(go, 400);
}
// VR: smack the big red button on the console with either hand
const _fbP = new THREE.Vector3(), _fbH = new THREE.Vector3();
function vrButton(k) {
  if (!k || !k.fireBtn || !k.fireBtn.visible || !vr.presenting) { if (k && k.fireBtn) k.fireBtn.userData.cap.position.y = k.fireBtn.userData.capY; return false; }
  const cap = k.fireBtn.userData.cap; cap.position.y = k.fireBtn.userData.capY; cap.getWorldPosition(_fbP); let hit = false;
  for (const h of vr.hands || []) { if (!h.src) continue; h.grip.getWorldPosition(_fbH); let d = _fbH.distanceTo(_fbP); vr.poke(h, _fbH); d = Math.min(d, _fbH.distanceTo(_fbP) + 0.02); if (d < 0.1) hit = true; } // the palm or a fingertip
  cap.position.y = k.fireBtn.userData.capY - (hit ? 0.022 : 0);
  if (hit && !k.fbWas) { try { vr.pulse(0.8, 60); } catch { } Audio.click && Audio.click(); } k.fbWas = hit; return hit;
}
// VR: flick the cockpit toggle switches with either hand (FLIGHT, LIGHTS, AUTO, BOOST 2). Passengers' flicks go to the driver.
const _swP = new THREE.Vector3(), _swH = new THREE.Vector3(), _swT = new THREE.Vector3();
function swFlash(id) { W.swFlash = W.swFlash || {}; W.swFlash[id] = 0.75; Audio.beep && Audio.beep(false); try { vr.pulse(0.3, 40); } catch { } }
function driverSwitch(id, from) {
  const who = from ? 'PASSENGER · ' : '';
  if (id === 'flight') { if (!setFlight(!flyOn(), 'vr')) { swFlash('flight'); return false; } if (from) hudMsg(who + (flyOn() ? 'FLIGHT MODE ON' : 'FLIGHT MODE OFF'), 1400); return true; }
  if (id === 'lights') { S.headlights = S.headlights === 'off' ? 'on' : 'off'; Audio.click(); hudMsg(who + 'HEADLIGHTS ' + S.headlights.toUpperCase(), 1100); return true; }
  if (id === 'auto') { if (autoDrive) { setAutoDrive(false, true); return true; } if (!setAutoDrive(true, true)) { swFlash('auto'); hudMsg('SET A GPS DESTINATION FIRST', 1400); return false; } return true; }
  if (id === 'ddn' || id === 'dup') return depthButton(id === 'ddn' ? 1 : -1);
  if (id === 'dive') { // same as the dive touch button / U: dive, surface, or cut through the ice
    if (!subOn() && !(myCutter.own && onIceNow())) { swFlash('dive'); toast('Fit the submarine kit in your garage first, then dive on any water', 2600); return false; }
    toggleDive(); return true;
  }
  if (id === 'roll') return doRoll(from) || (swFlash('roll'), false);
  if (id === 'flip') return doFlip(from) || (swFlash('flip'), false);
  if (id === 'bflip') return doBackFlip(from) || (swFlash('bflip'), false);
  if (id === 'target') return lockNearest(from) || (swFlash('target'), false);
  if (id === 'side') return doSide(from) || (swFlash('side'), false);
  if (id === 'jump') return doJump(from) || (swFlash('jump'), false);
  if (id === 'wings') return toggleWingsOut(from) || (swFlash('wings'), false);
  if (id === 'float') return setFloatFlat(!myFloat.flat, from) || (swFlash('float'), false);
  if (id === 'boost2') { if (!myNitro.b2.own) { swFlash('boost2'); toast('Fit the second booster in your garage (Nitro tab) first', 2600); return false; } myNitro.b2.on = !myNitro.b2.on; saveNitro(); Audio.click(); hudMsg(myNitro.b2.on ? 'SECOND BOOSTER ON' : 'SECOND BOOSTER OFF', 1100); return true; }
  return false;
}
// VR flight stick: shown in place of the gear lever when the car can fly. Squeeze the grip on it, then pull back to climb, push forward to dive
const _stH = new THREE.Vector3(), _stP = new THREE.Vector3();
const engineKind = m => ({ bike: 'small', apex: 'small', vortex: 'race', veneno: 'race', buggy: 'small', pickup: 'big', van: 'big', monster: 'big', trail: 'big', hyper: 'race', formula: 'race' })[m] || 'normal';
function stickStep(k, pax, dt) {
  const st = k.stick; if (!st) return;
  const show = mode === 'world' && (pax ? !!W.paxSw.flight : canFly());
  st.root.visible = show; if (k.shifter) k.shifter.visible = !show;
  let held = null;
  if (show && vr.presenting && !paused) for (const h of vr.hands || []) {
    if (!h.src) { h.stick = false; continue; }
    const sq = vr.squeezing(h); vr.palmPos ? vr.palmPos(h, _stH) : h.grip.getWorldPosition(_stH);
    if (sq && !h.stick && !h.grabbed && !h.phone) { st.top.getWorldPosition(_stP); if (_stH.distanceTo(_stP) < 0.14) { h.stick = true; try { vr.pulse(0.4, 30, h.src.handedness); } catch { } } }
    if (!sq) h.stick = false;
    if (h.stick) held = h;
  }
  if (held) { // hand position in the stick's own frame: forward of the pivot = pushed, behind = pulled
    vr.palmPos ? vr.palmPos(held, _stH) : held.grip.getWorldPosition(_stH); st.root.worldToLocal(_stH);
    const ang = Math.atan2(_stH.z, Math.max(0.06, _stH.y));
    st.tilt = Math.max(-0.42, Math.min(0.42, ang)); W.vrStick = -st.tilt / 0.42; W.vrStickT = 0.15;
  } else { st.tilt *= Math.exp(-dt * 8); if (W.vrStickT > 0) W.vrStickT -= dt; else W.vrStick = 0; } // springs back to the middle
  st.pivot.rotation.x = st.tilt;
}
const PAX_SW = ['flight', 'lights', 'wings', 'float', 'roll', 'flip', 'bflip', 'side', 'jump', 'target'];
// one switch / button press, from a VR hand or a tap on the screen in cockpit view
function pressSwitch(best, pax, st) {
  best.cool = performance.now() + 450; best.press = 0.25; try { Audio.flick ? Audio.flick(!!best.push) : Audio.click(); } catch { }
  if (pax) {
    W.paxSw = W.paxSw || {};
    if (PAX_SW.includes(best.id)) { W.paxSw[best.id] = !W.paxSw[best.id]; if (st) st[best.id] = W.paxSw[best.id] ? 1 : 0; try { net.sendTo(ride.riding.id, { k: 'psw', w: best.id }); } catch { } }
    else { swFlash(best.id); hudMsg('ONLY THE DRIVER CAN FLICK THAT', 1200); }
  } else if (mode === 'world' || best.id === 'lights') { driverSwitch(best.id); }
  else swFlash(best.id);
}
// screens: tap a switch or button in the cockpit to flick it
const _swRay = new THREE.Raycaster(), _swNdc = new THREE.Vector2();
function tapSwitch(x, y) {
  if (vr.presenting || paused) return false;
  const pax = !!ride?.riding, k = pax ? ride.ck : (cockpitView() && cockpit && cockpit.group.visible ? cockpit : null);
  if (!k || !k.switches || !k.switches.length) return false;
  const r = canvas.getBoundingClientRect(); _swNdc.set((x - r.left) / r.width * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
  _swRay.setFromCamera(_swNdc, camera); _swRay.far = 3;
  let best = null, bd = Infinity;
  for (const sw of k.switches) { if (!sw.root.visible) continue; const h = _swRay.intersectObject(sw.root, true)[0]; if (h && h.distance < bd) { bd = h.distance; best = sw; } }
  if (!best) { // a near miss on a small switch still counts: the closest one within a finger's width on screen
    const v = new THREE.Vector3(); let bp = 30;
    for (const sw of k.switches) { if (!sw.root.visible) continue; sw.tip.getWorldPosition(v); v.project(camera); if (v.z > 1) continue; const px = Math.hypot((v.x + 1) / 2 * r.width + r.left - x, (1 - v.y) / 2 * r.height + r.top - y); if (px < bp) { bp = px; best = sw; } }
  }
  if (!best || (best.cool || 0) > performance.now()) return !!best;
  Audio.init && Audio.init(); pressSwitch(best, pax, null); return true;
}
function switchStep(dt) {
  if (W.swFlash) for (const k in W.swFlash) W.swFlash[k] -= dt;
  const pax = !!ride?.riding, k = pax ? ride.ck : cockpit; if (!k || !k.switches) return;
  W.paxSw = W.paxSw || {};
  const st = pax ? { flight: W.paxSw.flight ? 1 : 0, lights: W.paxSw.lights ? 1 : 0, wings: W.paxSw.wings ? 1 : 0, float: W.paxSw.float ? 1 : 0 } : {};
  if (vr.presenting && (mode === 'world' || mode === 'story') && !paused) {
    for (const h of vr.hands || []) {
      if (!h.src) continue; h.grip.getWorldPosition(_swH); vr.poke(h, _swT); let best = null, bd = 0.065;
      for (const s of k.switches) { s.tip.getWorldPosition(_swP); const d = Math.min(_swH.distanceTo(_swP), _swT.distanceTo(_swP) * 1.25); if (d < bd) { bd = d; best = s; } } // palm, or (more precisely) a fingertip
      const was = h.swNear; h.swNear = best;
      if (!best || best === was || (best.cool || 0) > performance.now()) continue;
      try { vr.pulse(0.5, 30); } catch { } pressSwitch(best, pax, st);
    }
  }
  if (!pax) { const canDive = mode === 'world' && ((subOn() && W.onWater) || (myCutter.own && onIceNow())); st.dup = W.dive ? 1 : 0; st.ddn = W.dive ? 1 : canDive ? 0.5 : 0; st.flight = flyOn() ? 1 : 0; st.lights = S.headlights === 'on' ? 1 : S.headlights === 'auto' ? 0.5 : 0; st.auto = autoDrive ? 1 : 0; st.boost2 = b2Active() ? 1 : 0; st.wings = wingsActive() && wingsOpenWant() ? 1 : 0; st.float = floatOn() && !myFloat.flat ? 1 : 0; st.roll = myStunt.roll ? (W.roll && W.roll.kind === 'roll' ? 1 : 0.5) : 0; st.flip = myStunt.flip ? (W.roll && W.roll.kind === 'flip' ? 1 : 0.5) : 0; st.bflip = myStunt.bflip ? (W.roll && W.roll.kind === 'bflip' ? 1 : 0.5) : 0; st.target = myWeapon() ? (W.lock ? 1 : 0.5) : 0; st.side = myStunt.side ? (W.side ? 1 : 0.5) : 0; st.jump = myStunt.jump ? ((W.jumpCool || 0) > 0 ? 1 : 0.5) : 0; }
  updateSwitches(k, st, dt, W.swFlash);
  if (k.depthPanel) { const D = !pax && W.dive, ft = S.units !== 'kmh', u = v => Math.round(ft ? v * 3.281 : v);
    drawSpeedPanel(k.depthPanel, D ? String(u(D.depth)) : '--', D && D.tgt != null ? 'TO ' + u(D.tgt) + (ft ? ' ft' : ' m') : ft ? 'DEPTH ft' : 'DEPTH m', !!D); }
  stickStep(k, pax, dt);
}
function weaponStep(dt, live) {
  if (!wfx) return;
  wfx.update(live ? dt : 0);
  try { if (W.lock && (mode !== 'world' || !(foot || myWeapon()))) W.lock = null; lockHud(); } catch (e) { if (!W.lockFail) { W.lockFail = true; console.error('[overpass] lock-on:', e); } }
  try { if (mode === 'world') WPN.syncWeapon(player.mesh, myWeapon() ? arsenal.cfg : null); } catch { }
  if ((W.hitT -= dt) <= 0) { W.hitT = 0.2; for (const [id, d] of W.hitPend) { if (d >= 0.5) net.sendTo(id, { k: 'hit', d: Math.round(d), w: myWeapon()?.id || '' }); } W.hitPend.clear(); }
  if (W.hitMark > 0) W.hitMark -= dt;
  if (W.paxFireT > 0) W.paxFireT -= dt;
  // the red console buttons: ours when driving, the driver's when we're riding along
  try { if (cockpit && cockpit.fireBtn) cockpit.fireBtn.visible = !!myWeapon() && mode === 'world'; if (ride?.ck && ride.ck.fireBtn) ride.ck.fireBtn.visible = !!(ride.riding && net.weaponFor(ride.riding.id)); } catch { }
  const press = keys.KeyE || touchKeys.fire || W.padFire;
  if (ride?.riding) { // riding along: our fire button fires the driver's gun
    const p = press || vrButton(ride.ck);
    if (p && net.weaponFor(ride.riding.id) && (W.paxSendT = (W.paxSendT || 0) - dt) <= 0) { W.paxSendT = 0.12; net.sendTo(ride.riding.id, { k: 'pfire' }); }
    return;
  }
  const w = myWeapon(), want = press || vrButton(cockpit) || W.paxFireT > 0;
  if (!w || !want || !live || mode !== 'world' || W.spawning || W.wreck > 0 || ride?.riding || garage?.busy || foot) return; // (on foot you carry your own: the car's gun stays on the car)
  // a target you tapped comes first; otherwise light aim assist: the nearest other car within ~17 degrees of straight ahead
  const fx = Math.sin(player.yaw), fz = Math.cos(player.yaw); let aim = lockAim(), bd = aim ? 0 : 320;
  if (!aim) for (const [id, r] of W.remotes) { const pl = net.players.get(id); if (!pl || pl.rd) continue; const dx = r.car.x - player.x, dz = r.car.z - player.z, d = Math.hypot(dx, dz); if (d < 2 || d > bd) continue; if ((dx * fx + dz * fz) / d < Math.cos(0.3)) continue; bd = d; aim = { p: new THREE.Vector3(r.car.x, (r.car.y || 0) + 0.7, r.car.z), v: new THREE.Vector3(r.car.vx || 0, 0, r.car.vz || 0) }; }
  if (!aim) { bd = 220; for (const c of police.targets()) { const dx = c.car.x - player.x, dz = c.car.z - player.z, d = Math.hypot(dx, dz); if (d < 2 || d > bd || (dx * fx + dz * fz) / d < Math.cos(0.26)) continue; bd = d; aim = { p: new THREE.Vector3(c.car.x, (c.car.y || 0) + 0.7, c.car.z), v: new THREE.Vector3(c.car.vx || 0, 0, c.car.vz || 0) }; } }
  if (!aim && fed && !S.noFed && mode === 'world') { const t = fed.aimAt(player.x, (player.y || 0) + 1, player.z, fx, fz); if (t) aim = { p: new THREE.Vector3(t.x, t.y + 0.7, t.z), v: t.v ? t.v.clone() : new THREE.Vector3() }; }
  if (!aim && planes) { bd = 520; for (const t of planes.targets()) { const p = t.ref, dx = p.x - player.x, dz = p.z - player.z, dh = Math.hypot(dx, dz), d = Math.hypot(dh, p.y - (player.y || 0)); if (d > bd || dh < 1 || (dx * fx + dz * fz) / dh < Math.cos(0.35)) continue; bd = d; aim = { p: new THREE.Vector3(p.x, p.y, p.z), v: new THREE.Vector3(p.fx * 85, 0, p.fz * 85) }; } }
  if (!aim && skyPlanes) { bd = 420; for (const t of skyPlanes.targets()) { const p = t.ref, dx = p.x - player.x, dz = p.z - player.z, dh = Math.hypot(dx, dz), d = Math.hypot(dh, p.y - (player.y || 0)); if (d > bd || dh < 1 || (dx * fx + dz * fz) / dh < Math.cos(0.35)) continue; bd = d; aim = { p: new THREE.Vector3(p.x, p.y, p.z), v: new THREE.Vector3(p.fx * p.v, 0, p.fz * p.v) }; } }
  if (!aim) { bd = 200; for (const a of W.traffic) { const dx = a.car.x - player.x, dz = a.car.z - player.z, d = Math.hypot(dx, dz); if (d < 2 || d > bd || (dx * fx + dz * fz) / d < Math.cos(0.22)) continue; bd = d; aim = { p: new THREE.Vector3(a.car.x, (a.car.y || 0) + 0.7, a.car.z), v: new THREE.Vector3(Math.sin(a.car.yaw) * a.speed, 0, Math.cos(a.car.yaw) * a.speed) }; } }
  if (!aim) { bd = 260; try { for (const b of boats.list) { if (b.sink) continue; const dx = b.x - player.x, dz = b.z - player.z, d = Math.hypot(dx, dz); if (d < 3 || d > bd || (dx * fx + dz * fz) / d < Math.cos(0.25)) continue; bd = d; aim = { p: new THREE.Vector3(b.x, (b.wy || 0) + 0.8, b.z), v: new THREE.Vector3(b.vx + b.pvx, 0, b.vz + b.pvz) }; } } catch { } }
  const pitch = player.fly ? player.fly.pitch : 0.015;
  const shot = wfx.fire(w, player.mesh, player, pitch, aim); if (!shot) return;
  if (w.id === 'mg' || w.id === 'shot') camShake = Math.max(camShake, w.id === 'shot' ? 0.18 : 0.05);
  if (net.active) { const [la, lo] = world.unproj(shot.x, shot.z); net.sendShot({ w: shot.w, la, lo, y: shot.y, dx: shot.dx, dy: shot.dy, dz: shot.dz, vx: shot.vx, vz: shot.vz, n: shot.n, k: shot.k }); }
}
BS('35 tap to target');
// ---------- tap to target: tap a balloon, person, deer, car, police car, plane, boat or player to lock your weapon onto it ----------
// Tap empty space (or the same target again) to let go, and the gun goes back to aiming ahead.
const lockKey = t => t.ref || ('id:' + t.id);
const _lkP = new THREE.Vector3();
function lockName(t) {
  switch (t.npc) {
    case 'car': return 'CAR'; case 'guard': return 'GUNMAN'; case 'cop': return 'POLICE'; case 'ped': return 'PERSON'; case 'deer': return 'DEER'; case 'balloon': return 'BALLOON'; case 'mine': return 'SEA MINE'; case 'bird': return (t.ref && t.ref.kind === 2 ? 'GULL' : t.ref && t.ref.kind === 1 ? 'CROW' : 'PIGEON'); case 'squirrel': return 'SQUIRREL'; case 'sea': return t.ref && t.ref.S ? t.ref.S.name : 'SEA LIFE';
    case 'fed': return t.ref && t.ref.kind === 'jet' ? 'FEDERATION JET' : t.ref && t.ref.kind === 'sub' ? 'FEDERATION SUB' : t.ref && t.ref.kind === 'car' ? 'FEDERATION JET CAR' : 'FEDERATION CARRIER';
    case 'plane': return (t.ref.desc || '747').toUpperCase(); case 'boat': return (t.ref.type && t.ref.type.name ? t.ref.type.name : 'BOAT').toUpperCase();
    default: return (net.players.get(t.id)?.name || 'PLAYER').toUpperCase();
  }
}
function lockVel(t) {
  const r = t.ref;
  switch (t.npc) {
    case 'car': return new THREE.Vector3(Math.sin(r.car.yaw) * r.speed, 0, Math.cos(r.car.yaw) * r.speed);
    case 'cop': return new THREE.Vector3(r.car.vx || 0, 0, r.car.vz || 0);
    case 'plane': return new THREE.Vector3((r.fx || 0) * 85, 0, (r.fz || 0) * 85);
    case 'boat': return new THREE.Vector3((r.vx || 0) + (r.pvx || 0), 0, (r.vz || 0) + (r.pvz || 0));
    case 'deer': return new THREE.Vector3(Math.sin(r.yaw) * (r.sp || 0), 0, Math.cos(r.yaw) * (r.sp || 0));
    case 'fed': return t.ref && t.ref.v ? t.ref.v.clone() : new THREE.Vector3();
    case 'ped': case 'balloon': case 'mine': case 'squirrel': return new THREE.Vector3();
    case 'bird': return birds ? birds.velOf(r) : new THREE.Vector3();
    case 'sea': return seaLife ? seaLife.velOf(r) : new THREE.Vector3();
    default: { const rm = W.remotes.get(t.id); return rm ? new THREE.Vector3(rm.car.vx || 0, 0, rm.car.vz || 0) : new THREE.Vector3(); }
  }
}
// the locked target as it is right now (a boat lists several hit spheres: use their middle), or null once it's gone
function lockNow() {
  const L = W.lock; if (!L || mode !== 'world' || !wfx) return null;
  let n = 0, x = 0, y = 0, z = 0, first = null;
  for (const t of wfx.c.targets()) if (lockKey(t) === L.key) { n++; x += t.x; y += t.y; z += t.z; first = first || t; }
  if (!n) return null;
  const p = new THREE.Vector3(x / n, y / n + 0.7, z / n);
  if (Math.hypot(p.x - player.x, p.z - player.z) > 900) return null;
  return { t: first, p };
}
function lockAim() {
  const now = lockNow(); if (!now) { if (W.lock) dropLock(true); return null; }
  return { p: now.p, v: lockVel(now.t) };
}
function dropLock(lost) { if (!W.lock) return; if (lost) hudMsg(W.lock.name + (W.hitMark > 0 ? ' · DOWN' : ' · TARGET LOST'), 900); W.lock = null; }
// the cockpit's TARGET button: lock the nearest thing you can shoot (press again for the next nearest)
function lockNearest(from) {
  if (mode !== 'world' || paused || W.spawning || !wfx) return false;
  if (!myWeapon()) { toast('Fit a weapon first (Blick\'s Shooting Goods), then TARGET locks on to the nearest thing you can shoot', 3000); return false; }
  const fx = Math.sin(player.yaw), fz = Math.cos(player.yaw), py = (player.y || 0) + 1, seen = new Map();
  for (const t of wfx.c.targets()) {
    const dx = t.x - player.x, dz = t.z - player.z, d = Math.hypot(dx, dz, t.y - py); if (d > 600 || d < 1.5) continue;
    const ahead = (dx * fx + dz * fz) / Math.max(1, Math.hypot(dx, dz)), sc = d * (ahead > 0 ? 1 : 1.6), k = lockKey(t), o = seen.get(k);
    if (!o || sc < o.sc) seen.set(k, { t, sc });
  }
  const list = [...seen.values()].sort((a, b) => a.sc - b.sc);
  if (!list.length) { hudMsg('NO TARGETS NEARBY', 1000); return false; }
  let i = 0; if (W.lock) { const k = list.findIndex(o => lockKey(o.t) === W.lock.key); if (k >= 0) i = (k + 1) % list.length; }
  const best = list[i].t; W.lock = { key: lockKey(best), name: lockName(best) }; Audio.click();
  hudMsg((from ? 'PASSENGER · ' : '') + 'TARGET LOCKED · ' + W.lock.name + (list.length > 1 ? ` (${i + 1}/${list.length})` : ''), 1100); return true;
}
// screen tap: pick the target drawn nearest to where you tapped
function tapTarget(cx, cy) {
  if (mode !== 'world' || paused || W.spawning || !wfx || !(foot ? true : myWeapon()) || vr.presenting) return false; // (on foot you can always pick a target: guns aim at it, fists turn to it)
  const rc = canvas.getBoundingClientRect(), sx = cx - rc.left, sy = cy - rc.top; camera.updateMatrixWorld();
  const camP = camera.getWorldPosition(new THREE.Vector3()); let best = null, bs = Infinity;
  for (const t of wfx.c.targets()) {
    _lkP.set(t.x, t.y + 0.7, t.z); const dist = _lkP.distanceTo(camP); if (dist > 900) continue;
    _lkP.project(camera); if (_lkP.z > 1 || _lkP.z < -1) continue;
    const px = (_lkP.x + 1) / 2 * rc.width, py = (1 - _lkP.y) / 2 * rc.height, d = Math.hypot(px - sx, py - sy);
    const rad = (t.r || 1.5) / Math.max(1, dist) * rc.height / (2 * Math.tan(camera.fov * Math.PI / 360)); // how big it looks on screen
    const reach = Math.max(44, rad * 1.3); if (d > reach) continue;
    const sc = d / reach + dist / 2000; if (sc < bs) { bs = sc; best = t; }
  }
  if (!best || (W.lock && W.lock.key === lockKey(best))) { if (W.lock) { hudMsg('TARGET RELEASED', 700); W.lock = null; Audio.click(); } return !!best; }
  W.lock = { key: lockKey(best), name: lockName(best) }; Audio.click(); hudMsg('TARGET LOCKED · ' + W.lock.name, 1000);
  return true;
}
{ let down = null;
  const inCk = () => !vr.presenting && !W.photo && (mode === 'world' || mode === 'story') && S.cam === 3 && (!!ride?.riding || (cockpitView() && !!cockpit));
  canvas.addEventListener('pointerdown', e => {
    if (!TW.on) { const h = twCockpitHit(e.clientX, e.clientY); if (h) { twGrab(e.pointerId, e.clientX, e.clientY, h.cx, h.cy, cockpit.maxRot, true); TW.tap = { x: e.clientX, y: e.clientY, t: performance.now() }; try { canvas.setPointerCapture(e.pointerId); } catch { } return; } }
    if (down && down.id !== e.pointerId) return; down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: performance.now(), id: e.pointerId, moved: false }; });
  canvas.addEventListener('pointermove', e => { if (TW.on && TW.ck && e.pointerId === TW.id) twMove(e.clientX, e.clientY); });
  for (const ev of ['pointerup', 'pointercancel']) canvas.addEventListener(ev, e => { if (TW.on && TW.ck && e.pointerId === TW.id) { twRelease(); const tp = TW.tap; TW.tap = null;
    // a quick tap that didn't turn the wheel still presses the switch or button under your finger
    if (ev === 'pointerup' && tp && performance.now() - tp.t < 350 && Math.hypot(e.clientX - tp.x, e.clientY - tp.y) < 14) tapSwitch(e.clientX, e.clientY); } });
  // cockpit view: swipe (or drag with the mouse) to look around the cabin; it drifts back to the road a moment after you let go
  canvas.addEventListener('pointermove', e => {
    const d = down; if (!d || d.id !== e.pointerId || !inCk()) return;
    if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 8) return; d.moved = true;
    const k = 2.6 / Math.max(320, Math.min(innerWidth, innerHeight * 1.6));
    ckLook.yaw = Math.max(-2.5, Math.min(2.5, ckLook.yaw - (e.clientX - d.lx) * k)); ckLook.pitch = Math.max(-0.95, Math.min(0.8, ckLook.pitch - (e.clientY - d.ly) * k));
    d.lx = e.clientX; d.ly = e.clientY; ckLook.held = true; ckLook.idle = 0;
  });
  canvas.addEventListener('pointerup', e => {
    const d = down; if (!d || d.id !== e.pointerId) return; down = null; ckLook.held = false;
    if (d.moved || performance.now() - d.t > 350 || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 14) return; // a tap, not a drag
    if (inCk() && tapSwitch(e.clientX, e.clientY)) return;
    tapTarget(e.clientX, e.clientY);
  });
  canvas.addEventListener('pointercancel', e => { if (down && down.id === e.pointerId) { down = null; ckLook.held = false; } });
}
// the lock-on marker over the target
function lockHud() {
  let el = W.lockEl;
  if (!el) { el = W.lockEl = document.createElement('div'); el.className = 'lock-ret'; el.innerHTML = '<i></i><span></span>'; $('#hud').appendChild(el); }
  const now = W.lock && !vr.presenting ? lockNow() : null;
  if (!now) { el.style.display = 'none'; if (W.lock && !lockNow()) dropLock(true); return; }
  _lkP.copy(now.p).project(camera);
  if (_lkP.z > 1 || _lkP.z < -1) { el.style.display = 'none'; return; }
  const rc = canvas.getBoundingClientRect(), px = rc.left + (_lkP.x + 1) / 2 * rc.width, py = rc.top + (1 - _lkP.y) / 2 * rc.height;
  const dist = Math.round(Math.hypot(now.p.x - player.x, now.p.y - (player.y || 0), now.p.z - player.z));
  el.style.display = 'block'; el.style.transform = `translate(${px}px, ${py}px)`;
  const txt = `${W.lock.name} · ${S.units === 'kmh' ? dist + ' m' : Math.round(dist * 1.094) + ' yd'}`, sp = el.lastChild; if (sp.textContent !== txt) sp.textContent = txt;
}
function weaponHit(from, d) { // someone shot us
  if (mode !== 'world' || W.spawning || W.wreck > 0 || ride?.riding || !(d > 0)) return;
  const who = net.players.get(from)?.name || 'Someone';
  if (invincible()) { hurtFlash = Math.max(hurtFlash, 0.2); return; }
  player.hp = Math.max(0, (player.hp ?? HP_MAX) - d); hurtFlash = Math.max(hurtFlash, Math.min(0.9, d / 25)); camShake = Math.max(camShake, Math.min(0.5, d / 60));
  if (player.hp <= 0) { wreckCar(); hudMsg(`KNOCKED OUT BY ${who.toUpperCase()}`, 2600); net.sendTo(from, { k: 'ko' }); }
  else if (d >= 20) hudMsg(`HIT BY ${who.toUpperCase()}`, 900);
}
function lightsHtml() {
  const custom = !!looks.glb, cards = ['h', 't', 'u'].map(k => {
    const g = myLights[k], on = !!g.on, [name, ic] = LT_NAMES[k];
    const sw = LIGHT_COLORS.map(c => `<button class="ltsw ${c.toLowerCase() === g.c.toLowerCase() ? 'on' : ''}" style="background:${c}" data-lt-color="${k}:${c}" aria-label="${name} colour ${c}"></button>`).join('');
    const rows = LT_ROWS[k].map(([f, label, , , , fmt]) => `<div class="lt-row"><span>${label}</span><button data-lt-adj="${k}:${f}:-1" aria-label="${label} less">−</button><em data-lt-val="${k}:${f}">${fmt(g[f])}</em><button data-lt-adj="${k}:${f}:1" aria-label="${label} more">+</button></div>`).join('');
    return `<div class="cl-card"><div class="ic">${ic}</div><div class="tx"><b>${name}</b>
      <small>${k === 'u' ? 'Glowing strips under the car and a glow on the road' : (custom ? 'Your model comes without lights: switch these on and nudge them into place' : 'Replaces the built-in lights while on')}</small>
      <div class="av-actions"><button class="ghost sm" data-lt-toggle="${k}">${on ? 'Turn off' : 'Turn on'}</button>${on ? `<button class="ghost sm" data-lt-reset="${k}">Reset</button>` : ''}</div>
      ${on ? `<div class="lt-sws">${sw}</div>${rows}` : ''}</div></div>`;
  }).join('');
  return `<div class="gsec"><h4>Lights</h4><div class="custom-grid">${cards}</div><p class="note">Lights are positioned from your vehicle's own size, so a setup carries over to other cars. Hold + or − to keep nudging. Friends see your lights too.</p></div>`;
}
function workshopNote() {
  const own = garage && garage.mine.length;
  return `<div class="gsec"><h4>Custom car &amp; lights</h4><div class="cl-card"><div class="ic">G</div><div class="tx"><b>${own ? 'Customize inside your garage' : 'Customize inside a garage'}</b>
    <small>${own ? 'Your custom 3D model, picture paint and lights (headlights, taillights, underglow) live in your garage workshop. Drive in, or tap Enter garage below.' : 'Build a garage, then drive in to upload a custom car, name it, and add lights. You can also set these up from the main menu.'}</small></div></div></div>`;
}
function applyMyLights() { saveLights(myLights); net.setLights(myLights); }
function bindLights(el) {
  const get = (k, f) => myLights[k][f];
  const label = (k, f) => LT_ROWS[k].find(r => r[0] === f)[5];
  el.querySelectorAll('[data-lt-toggle]').forEach(b => b.onclick = () => { const k = b.dataset.ltToggle; myLights[k].on = myLights[k].on ? 0 : 1; applyMyLights(); Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-lt-reset]').forEach(b => b.onclick = () => { const k = b.dataset.ltReset, d = defaultLights()[k]; myLights[k] = { ...d, on: 1 }; applyMyLights(); Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-lt-color]').forEach(b => b.onclick = () => { const [k, c] = b.dataset.ltColor.split(':'); myLights[k].c = c; applyMyLights(); Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-lt-adj]').forEach(b => { // press and hold keeps nudging; the number is updated in place so the button under your finger isn't rebuilt
    const [k, f, d] = b.dataset.ltAdj.split(':'), row = LT_ROWS[k].find(r => r[0] === f); let t = 0, iv = 0;
    const step = () => { const v = Math.round(Math.max(row[3], Math.min(row[4], get(k, f) + (+d) * row[2])) * 100) / 100; if (v === get(k, f)) return; myLights[k][f] = v; applyMyLights(); $$(`[data-lt-val="${k}:${f}"]`).forEach(e => { e.textContent = label(k, f)(v); }); };
    const stop = () => { clearTimeout(t); clearInterval(iv); };
    b.addEventListener('pointerdown', e => { e.preventDefault(); step(); stop(); t = setTimeout(() => { iv = setInterval(step, 70); }, 380); });
    for (const ev of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) b.addEventListener(ev, stop);
  });
}
let lib = [], pendingModel = null, libDel = null;
libIndex().then(x => { lib = x; renderGarage(); });
document.head.appendChild(Object.assign(document.createElement('style'), { textContent: '.lib-name{width:100%;box-sizing:border-box;padding:8px 10px;border-radius:10px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.07);color:inherit;font:inherit;font-weight:700;margin-bottom:4px}.lib-row.on{outline:2px solid var(--accent-2,#7ff0b4);border-radius:14px}' }));
function wheelCardHtml() {
  const w = looks.wheel, m = w ? cleanWheelM(w.m) : null, pct = v => Math.round(v * 100) + '%';
  return `<div class="cl-card"><div class="ic">${w ? '◎' : '+'}</div><div class="tx"><b>${w ? escapeHtml(w.m.name || 'Your wheels') : 'Custom wheels'} <em class="tag">Free</em></b>
    <small>${w ? `${escapeHtml((w.m.ext || '').toUpperCase())} · ${fmtBytes(w.m.size || 0)} · on all four wheels` : `Your own wheel model (GLB, GLTF, OBJ or STL, up to ${fmtBytes(MAX_PART_BYTES)}), fitted to every wheel`}</small>
    ${w ? `<div class="adj-row"><span>Size</span><button class="ghost sm" data-wh-adj="sz:-0.05">−</button><b>${pct(m.sz)}</b><button class="ghost sm" data-wh-adj="sz:0.05">+</button></div>
    <div class="adj-row"><span>Width</span><button class="ghost sm" data-wh-adj="wd:-0.1">−</button><b>${pct(m.wd)}</b><button class="ghost sm" data-wh-adj="wd:0.1">+</button></div>
    <div class="segs" title="Which way the axle runs through your model">${['auto', 'x', 'y', 'z'].map(a => `<button class="${a === m.axle ? 'on' : ''}" data-wh-axle="${a}">${a === 'auto' ? 'Axle: auto' : a.toUpperCase()}</button>`).join('')}</div>` : ''}
    <div class="av-actions"><button class="ghost sm" data-wh-pick>${w ? 'Upload other wheels' : 'Upload wheels'}</button>${w ? `<button class="ghost sm" data-wh-flip>${m.flip ? 'Rims: inwards' : 'Rims: outwards'}</button><button class="ghost sm" data-wh-clear>Stock wheels</button>` : ''}</div></div></div>`;
}
const wheelFile = document.createElement('input'); wheelFile.type = 'file'; wheelFile.accept = '.glb,.gltf,.obj,.stl'; wheelFile.hidden = true; document.body.appendChild(wheelFile);
wheelFile.addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  const ext = (f.name.split('.').pop() || '').toLowerCase();
  if (!['glb', 'gltf', 'obj', 'stl'].includes(ext)) { toast('Use a .glb, .gltf, .obj or .stl file'); return; }
  if (f.size > MAX_PART_BYTES) { toast(`That model is ${fmtBytes(f.size)}. Wheels can be up to ${fmtBytes(MAX_PART_BYTES)}, so try a lighter version.`, 4200); return; }
  toast('Fitting your wheels…', 1500);
  try {
    const buf = await f.arrayBuffer(); await testModel(ext, buf);
    const data = bufToB64(buf), a = { h: hashStr(data), m: cleanWheelM({ name: f.name.replace(/\.[^.]+$/, '').slice(0, 24) || 'Wheels', ext, size: f.size }), data };
    looks.wheel = a; idbSet('wheel', a); net.setAsset('wh', a); Audio.chime(4); toast('New wheels on! Use Size, Width and Axle if they look off', 3200); renderGarage();
  } catch (err) { console.warn(err); toast('Could not read that model: ' + (err && err.message || err), 4500); }
});
function bindWheels(el) {
  const save = () => { idbSet('wheel', looks.wheel); net.setAssetMeta('wh', looks.wheel.m); Audio.click(); renderGarage(); };
  el.querySelectorAll('[data-wh-pick]').forEach(b => b.onclick = () => wheelFile.click());
  el.querySelectorAll('[data-wh-clear]').forEach(b => b.onclick = () => { looks.wheel = null; idbSet('wheel', null); net.setAsset('wh', null); Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-wh-adj]').forEach(b => b.onclick = () => { const [k, d] = b.dataset.whAdj.split(':'), m = looks.wheel.m; m[k] = Math.round(((+m[k] || 1) + +d) * 100) / 100; looks.wheel.m = cleanWheelM(m); save(); });
  el.querySelectorAll('[data-wh-axle]').forEach(b => b.onclick = () => { looks.wheel.m = cleanWheelM({ ...looks.wheel.m, axle: b.dataset.whAxle }); save(); });
  el.querySelectorAll('[data-wh-flip]').forEach(b => b.onclick = () => { looks.wheel.m = cleanWheelM({ ...looks.wheel.m, flip: !looks.wheel.m.flip }); save(); });
}
function customHtml() {
  const g = looks.glb, k = looks.skin, sc = k ? (k.m.scale || 1) : 1, inUse = e => g && g.h === e.h;
  const naming = pendingModel ? `<div class="cl-card"><div class="ic">3D</div><div class="tx"><b>Name your car</b>
      <small>${escapeHtml(pendingModel.a.m.name)} · ${fmtBytes(pendingModel.a.m.size || 0)}</small>
      <input class="lib-name" data-pend-name maxlength="24" value="${escapeHtml(pendingModel.name)}" placeholder="Car name" autocomplete="off">
      <div class="av-actions"><button class="ghost sm" data-pend-save>Save to garage &amp; use</button><button class="ghost sm" data-pend-cancel>Cancel</button></div></div></div>` : '';
  const rows = lib.map(e => `<div class="cl-card lib-row ${inUse(e) ? 'on' : ''}"><div class="ic">3D</div><div class="tx">
      <input class="lib-name" data-lib-name="${escapeHtml(e.id)}" maxlength="24" value="${escapeHtml(e.name)}" aria-label="Car name" autocomplete="off">
      <small>${escapeHtml((e.ext || '').toUpperCase())} · ${fmtBytes(e.size || 0)}${inUse(e) ? ' · in use' : ''}</small>
      <div class="av-actions">${inUse(e) ? '<button class="ghost sm" disabled>In use</button>' : `<button class="ghost sm" data-lib-use="${escapeHtml(e.id)}">Use</button>`}<button class="ghost sm" data-lib-rot="${escapeHtml(e.id)}">Turn 90°</button><button class="ghost sm" data-lib-del="${escapeHtml(e.id)}">${libDel === e.id ? 'Tap again to delete' : 'Delete'}</button></div></div></div>`).join('');
  return `<div class="gsec"><h4>Custom look</h4><div class="custom-grid">
    ${naming}
    <div class="cl-card"><div class="ic">${g ? '3D' : '+'}</div><div class="tx"><b>${g ? escapeHtml(g.m.name || 'Your 3D model') : 'Your own 3D model'}</b>
      <small>${g ? `${escapeHtml((g.m.ext || '').toUpperCase())} · ${fmtBytes(g.m.size || 0)}${modelErr ? ' · could not load' : ' · on your car now'}` : `GLB, GLTF, OBJ or STL, up to ${fmtBytes(MAX_MODEL_BYTES)}`}</small>
      <div class="av-actions"><button class="ghost sm" data-glb-pick>${g ? 'Upload another' : 'Upload model'}</button>${g ? '<button class="ghost sm" data-glb-rot>Turn 90°</button><button class="ghost sm" data-glb-clear>Stop using</button>' : ''}</div></div></div>
    <div class="cl-card"><div class="ic" ${k ? `style="background-image:url('${k.data}')"` : ''}>${k ? '' : '+'}</div><div class="tx"><b>Picture paint job</b>
      <small>${k ? (g ? 'Shows on the built-in body. Your 3D model keeps its own colors.' : 'Wrapped around your car') : 'Any photo or pattern becomes your paint'}</small>
      ${k ? `<div class="segs">${SKIN_SCALES.map(([v, n]) => `<button class="${v === sc ? 'on' : ''}" data-skin-scale="${v}">${n}</button>`).join('')}</div>` : ''}
      <div class="av-actions"><button class="ghost sm" data-skin-pick>${k ? 'Change picture' : 'Upload picture'}</button>${k ? '<button class="ghost sm" data-skin-clear>Remove</button>' : ''}</div></div></div>
    ${wheelCardHtml()}
  </div><p class="note">Your model is fitted to the size of the vehicle you pick above and drives like it (pick the Custom frame to choose its size and build its stats yourself). If it faces the wrong way, press Turn 90°. Multiplayer friends see your model and paint too.</p></div>
  <div class="gsec"><h4>My custom cars <small>${lib.length} of ${MAX_LIBRARY} saved</small></h4>${rows || '<p class="note">Upload a 3D model above, give it a name, and it is saved here on this device. Switch between your cars any time, even after you reload the page.</p>'}</div>`;
}
BS('36 ornaments');
// ---------- ornaments: your own little 3D models bolted anywhere on the car (ornaments.js) ----------
// placements live in localStorage, the model files in IndexedDB ('orn:<hash>'); friends get them like your custom car model
const ORN_KEY = 'osm.orn.v1';
const _noOrn = [];
let myOrn = (() => { try { const v = JSON.parse(localStorage.getItem(ORN_KEY) || '[]'); return Array.from({ length: ORN_SLOTS }, (_, i) => v[i] && v[i].h ? { h: String(v[i].h), m: cleanPlace(v[i].m), data: null } : null); } catch { return [null, null, null]; } })();
let ornSlot = 0, ornPick = 0, ornDel = -1, ornNetT = 0;
const saveOrn = () => { try { localStorage.setItem(ORN_KEY, JSON.stringify(myOrn.map(o => o ? { h: o.h, m: o.m } : null))); } catch { } };
myOrn.forEach((o, i) => { if (o) idbGet('orn:' + o.h).then(d => { if (myOrn[i] === o) { if (typeof d === 'string') { o.data = d; net.setAsset('o' + i, o); } else { myOrn[i] = null; saveOrn(); } renderGarage(); } }); });
const ornShare = (i, metaOnly) => { const o = myOrn[i]; if (!o || !o.data) { net.setAsset('o' + i, null); return; } if (!metaOnly) { net.setAsset('o' + i, o); return; } clearTimeout(ornNetT); ornNetT = setTimeout(() => { if (myOrn[i]) net.setAssetMeta('o' + i, myOrn[i].m); }, 200); };
// [field, label, step, min, max, format]
const ORN_ROWS = [['x', 'Left · right', 0.05, -4, 4, v => `${Math.round(v * 100)} cm`], ['y', 'Down · up', 0.05, -1, 5, v => `${Math.round(v * 100)} cm`], ['z', 'Back · forward', 0.05, -5, 5, v => `${Math.round(v * 100)} cm`],
  ['s', 'Size', 0.05, 0.05, 5, v => `${Math.round(v * 100)} cm`], ['yaw', 'Turn', 15, -180, 180, v => `${Math.round(v)}°`], ['pitch', 'Tilt', 15, -180, 180, v => `${Math.round(v)}°`], ['roll', 'Roll', 15, -180, 180, v => `${Math.round(v)}°`]];
function ornHtml() {
  const tabs = Array.from({ length: ORN_SLOTS }, (_, i) => { const o = myOrn[i]; return `<button class="${i === ornSlot ? 'on' : ''}" data-orn-slot="${i}">${o ? escapeHtml(o.m.name).slice(0, 14) : `Slot ${i + 1} · empty`}</button>`; }).join('');
  const o = myOrn[ornSlot];
  let body;
  if (!o) body = `<div class="cl-card"><div class="ic">+</div><div class="tx"><b>Add an ornament</b>
      <small>Any 3D model: GLB, GLTF, OBJ or STL, up to ${fmtBytes(MAX_ORN_BYTES)}. A duck, a sofa, a trophy, a traffic cone, whatever you've got. It lands on your roof, then you move it anywhere.</small>
      <div class="av-actions"><button class="ghost sm" data-orn-pick>Upload model</button></div></div></div>`;
  else {
    const m = o.m, rows = ORN_ROWS.map(([f, label, , , , fmt]) => `<div class="lt-row"><span>${label}</span><button data-orn-adj="${f}:-1" aria-label="${label} less">−</button><em data-orn-val="${f}">${fmt(m[f])}</em><button data-orn-adj="${f}:1" aria-label="${label} more">+</button></div>`).join('');
    body = `<div class="cl-card"><div class="ic">3D</div><div class="tx">
      <input class="lib-name" data-orn-name maxlength="24" value="${escapeHtml(m.name)}" aria-label="Ornament name" autocomplete="off">
      <small>${escapeHtml(m.ext.toUpperCase())} · ${fmtBytes(m.size || 0)}${o.data ? '' : ' · loading…'}${W.ornErr && W.ornErr[ornSlot] ? ' · could not load' : ''}</small>
      <div class="av-actions"><button class="ghost sm" data-orn-on>${m.on ? 'Hide' : 'Show'}</button><button class="ghost sm" data-orn-spin aria-pressed="${!!m.spin}">${m.spin ? 'Spinning · stop' : 'Spin it'}</button><button class="ghost sm" data-orn-pick>Replace</button><button class="ghost sm" data-orn-del>${ornDel === ornSlot ? 'Tap again to remove' : 'Remove'}</button></div>
      <h5 class="orn-h">Quick spots</h5><div class="segs">${SPOTS.map(([id, n]) => `<button data-orn-spot="${id}">${n}</button>`).join('')}</div>
      <h5 class="orn-h">Fine placement <small>hold + or − to keep going</small></h5>${rows}
      <div class="av-actions"><button class="ghost sm" data-orn-snap="90">Turn 90°</button><button class="ghost sm" data-orn-snap="up">Stand it up</button><button class="ghost sm" data-orn-reset>Reset turn &amp; tilt</button></div></div></div>`;
  }
  const n = myOrn.filter(Boolean).length;
  return `<div class="gsec"><h4>Ornaments <small>${n} of ${ORN_SLOTS} fitted</small></h4><div class="segs orn-tabs">${tabs}</div><div class="custom-grid">${body}</div>
    <p class="note">Ornaments are just for looks: they don't change how your car drives or what it hits. They stay on whichever car you pick (including your own uploaded model), and multiplayer friends see them too. Big files take longer to reach friends, so smaller models are best.</p></div>`;
}
function bindOrn(el) {
  const o = () => myOrn[ornSlot], changed = (meta = true) => { saveOrn(); ornShare(ornSlot, meta); };
  el.querySelectorAll('[data-orn-slot]').forEach(b => b.onclick = () => { ornSlot = +b.dataset.ornSlot; ornDel = -1; Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-orn-pick]').forEach(b => b.onclick = () => { ornPick = ornSlot; $('#ornFile').click(); });
  el.querySelectorAll('[data-orn-on]').forEach(b => b.onclick = () => { if (!o()) return; o().m.on = o().m.on ? 0 : 1; changed(); Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-orn-spin]').forEach(b => b.onclick = () => { if (!o()) return; o().m.spin = o().m.spin ? 0 : 1; changed(); Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-orn-del]').forEach(b => b.onclick = () => {
    const i = ornSlot; if (ornDel !== i) { ornDel = i; setTimeout(() => { if (ornDel === i) { ornDel = -1; renderGarage(); } }, 4000); renderGarage(); return; }
    ornDel = -1; const h = myOrn[i] && myOrn[i].h; myOrn[i] = null; saveOrn(); ornShare(i); if (h && !myOrn.some(x => x && x.h === h)) idbSet('orn:' + h, null); Audio.click(); renderGarage();
  });
  el.querySelectorAll('[data-orn-spot]').forEach(b => b.onclick = () => { if (!o()) return; Object.assign(o().m, spot(b.dataset.ornSpot, carBox(player.mesh), o().m.s)); changed(); Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-orn-snap]').forEach(b => b.onclick = () => { if (!o()) return; const m = o().m; if (b.dataset.ornSnap === '90') m.yaw = ((m.yaw + 90 + 180) % 360 + 360) % 360 - 180; else m.pitch = m.pitch === -90 ? 0 : -90; changed(); Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-orn-reset]').forEach(b => b.onclick = () => { if (!o()) return; Object.assign(o().m, { yaw: 0, pitch: 0, roll: 0 }); changed(); Audio.click(); renderGarage(); });
  el.querySelectorAll('[data-orn-name]').forEach(i => { i.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') i.blur(); }); i.onchange = () => { if (!o()) return; o().m.name = i.value.trim().slice(0, 24) || 'Ornament'; changed(); renderGarage(); }; });
  el.querySelectorAll('[data-orn-adj]').forEach(b => { // press and hold keeps nudging; numbers update in place
    const [f, d] = b.dataset.ornAdj.split(':'), row = ORN_ROWS.find(r => r[0] === f); let t = 0, iv = 0;
    const step = () => { const x = o(); if (!x) return; let v = x.m[f] + (+d) * row[2]; if (row[3] === -180) v = ((v + 180) % 360 + 360) % 360 - 180; v = Math.round(Math.max(row[3], Math.min(row[4], v)) * 100) / 100; if (v === x.m[f]) return; x.m[f] = v; changed(); $$(`[data-orn-val="${f}"]`).forEach(e => { e.textContent = row[5](v); }); };
    const stop = () => { clearTimeout(t); clearInterval(iv); };
    b.addEventListener('pointerdown', e => { e.preventDefault(); step(); stop(); t = setTimeout(() => { iv = setInterval(step, 70); }, 380); });
    for (const ev of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) b.addEventListener(ev, stop);
  });
}
$('#ornFile').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; const i = ornPick;
  const ext = (f.name.split('.').pop() || '').toLowerCase();
  if (!ORN_EXTS.includes(ext)) { toast('Use a .glb, .gltf, .obj or .stl file'); return; }
  if (f.size > MAX_ORN_BYTES) { toast(`That model is ${fmtBytes(f.size)}. Ornaments can be up to ${fmtBytes(MAX_ORN_BYTES)}, so try a lighter version.`, 4200); return; }
  toast('Loading your ornament…', 1500);
  try {
    const buf = await f.arrayBuffer(); await testModel(ext, buf);
    const data = bufToB64(buf), h = hashStr(data), old = myOrn[i];
    const m = cleanPlace({ ...(old ? old.m : spot('roof', carBox(player.mesh))), name: (f.name.replace(/\.[^.]+$/, '') || 'Ornament').slice(0, 24), ext, size: f.size, s: old ? old.m.s : 0.6, on: 1 });
    await idbSet('orn:' + h, data); myOrn[i] = { h, m, data }; saveOrn(); ornShare(i);
    if (old && old.h !== h && !myOrn.some(x => x && x.h === old.h)) idbSet('orn:' + old.h, null);
    Audio.chime(4); toast(`“${m.name}” is on your car. Use the quick spots and the + / − buttons to move it`, 3600); renderGarage();
  } catch (err) { console.warn(err); toast(ext === 'gltf' ? 'Could not read that file. GLTF files need their textures embedded, so a single .glb usually works better.' : 'Could not read that model: ' + (err && err.message || err), 4500); }
});
const validOrn = a => a && typeof a.data === 'string' && a.data.length < MAX_ORN_BYTES * 1.4 && a.h ? { h: a.h, m: cleanPlace(a.m), data: a.data } : null;
function setActiveModel(a) { looks.glb = a; modelErr = false; idbSet('glb', a); net.setAsset('glb', a); }
async function savePending() {
  const pm = pendingModel; if (!pm) return; const name = (pm.name || '').trim().slice(0, 24) || 'My car';
  try {
    const a = { ...pm.a, m: { ...pm.a.m, name } }, { entry, dup } = await libSave(name, a);
    lib = await libIndex(); pendingModel = null;
    if (dup) { await useLib(entry.id); toast(`That model is already in your garage as “${entry.name}”`, 3400); }
    else { setActiveModel(a); Audio.chime(4); toast(`“${name}” saved to your garage`, 2800); renderGarage(); }
  } catch (err) { toast(String(err && err.message || err), 4500); }
}
async function useLib(id) {
  const e = lib.find(x => x.id === id); if (!e) return; const a = await libGet(id); if (!a) { toast('That car could not be loaded'); return; }
  setActiveModel({ ...a, m: { ...a.m, name: e.name, rot: e.rot | 0 } }); Audio.click(); renderGarage();
}
function bindLibrary(el) {
  el.querySelectorAll('[data-pend-save]').forEach(b => b.onclick = savePending);
  el.querySelectorAll('[data-pend-cancel]').forEach(b => b.onclick = () => { pendingModel = null; renderGarage(); });
  el.querySelectorAll('[data-pend-name]').forEach(i => { i.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') savePending(); }); i.oninput = e => { if (pendingModel) pendingModel.name = e.target.value; }; });
  el.querySelectorAll('[data-lib-use]').forEach(b => b.onclick = () => useLib(b.dataset.libUse));
  el.querySelectorAll('[data-lib-rot]').forEach(b => b.onclick = async () => {
    const e = lib.find(x => x.id === b.dataset.libRot); if (!e) return; const rot = ((e.rot | 0) + 1) % 4; await libUpdate(e.id, { rot }); lib = await libIndex();
    if (looks.glb && looks.glb.h === e.h) { looks.glb.m = { ...looks.glb.m, rot }; idbSet('glb', looks.glb); net.setAssetMeta('glb', looks.glb.m); } Audio.click(); renderGarage();
  });
  el.querySelectorAll('[data-lib-del]').forEach(b => b.onclick = async () => {
    const id = b.dataset.libDel; if (libDel !== id) { libDel = id; setTimeout(() => { if (libDel === id) { libDel = null; renderGarage(); } }, 4000); renderGarage(); return; }
    libDel = null; await libRemove(id); lib = await libIndex(); Audio.click(); renderGarage();
  });
  el.querySelectorAll('[data-lib-name]').forEach(i => {
    i.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') i.blur(); });
    i.onchange = async () => {
      const id = i.dataset.libName, name = i.value.trim().slice(0, 24) || 'My car', e = lib.find(x => x.id === id); if (!e) return; await libUpdate(id, { name }); lib = await libIndex();
      if (looks.glb && looks.glb.h === e.h) { looks.glb.m = { ...looks.glb.m, name }; idbSet('glb', looks.glb); net.setAssetMeta('glb', looks.glb.m); } renderGarage();
    };
  });
}
let modelErr = false;
$('#glbFile').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  const ext = (f.name.split('.').pop() || '').toLowerCase();
  if (!['glb', 'gltf', 'obj', 'stl'].includes(ext)) { toast('Use a .glb, .gltf, .obj or .stl file'); return; }
  if (f.size > MAX_MODEL_BYTES) { toast(`That model is ${fmtBytes(f.size)}. The limit is ${fmtBytes(MAX_MODEL_BYTES)}, so try a lighter version.`, 4200); return; }
  toast('Loading your model…', 1500);
  try {
    const buf = await f.arrayBuffer(); await testModel(ext, buf);
    const data = bufToB64(buf), a = { h: hashStr(data), m: { ext, rot: 0, name: f.name.slice(0, 40), size: f.size }, data };
    pendingModel = { a, name: (f.name.replace(/\.[^.]+$/, '') || 'My car').slice(0, 24) }; renderGarage(); toast('Name your car, then save it to your garage', 3000);
    setTimeout(() => { const i = document.querySelector('[data-pend-name]'); if (i) { i.focus(); i.select(); } }, 60);
  } catch (err) { console.warn(err); toast(ext === 'gltf' ? 'Could not read that file. GLTF files need their textures embedded, so a single .glb usually works better.' : 'Could not read that model: ' + (err && err.message || err), 4500); }
});
$('#skinFile').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const data = await imageToSkin(f), a = { h: hashStr(data), m: { scale: 1 }, data }; looks.skin = a; idbSet('skin', a); net.setAsset('skin', a); Audio.chime(4); renderGarage(); }
  catch (err) { toast(String(err && err.message || err)); }
});
const validGlb = a => a && typeof a.data === 'string' && a.data.length < MAX_MODEL_BYTES * 1.4 && a.m && ['glb', 'gltf', 'obj', 'stl'].includes(a.m.ext);
const validSkin = a => a && typeof a.data === 'string' && a.data.length < 600000 && /^data:image\/(jpeg|png|webp);base64,/.test(a.data);
// keep a car's custom model / picture paint in step with what it should show
function syncLooks(car, glb, skin, color, mine = false, lt = null, wh = null) {
  const mesh = car.mesh, ud = mesh.userData;
  // custom wheels
  const wm = validGlb(wh) ? cleanWheelM(wh.m) : null, wk = wm ? wh.h + ':' + [wm.sz, wm.wd, wm.axle, wm.flip ? 1 : 0].join(',') : '';
  if ((ud.wheelKey || '') !== wk && ud.wheelBusy !== wk) {
    if (!wk) clearWheels(mesh);
    else {
      ud.wheelBusy = wk;
      modelTemplate({ h: wh.h, ext: wh.m.ext, data: wh.data }).then(tpl => { if (car.mesh === mesh && ud.wheelBusy === wk) applyWheels(mesh, tpl, wm, wk); })
        .catch(err => { console.warn('custom wheels failed', err); ud.wheelKey = wk; if (mine) toast('Your custom wheels could not be shown', 3000); })
        .finally(() => { if (ud.wheelBusy === wk) ud.wheelBusy = null; });
    }
  }
  if (ud.wheelG) keepWheelsShown(mesh);
  const gk = validGlb(glb) ? glb.h + ':' + (glb.m.rot | 0) : '';
  if ((ud.customKey || '') !== gk && ud.customBusy !== gk) {
    if (!gk) clearModel(mesh);
    else {
      ud.customBusy = gk;
      modelTemplate({ h: glb.h, ext: glb.m.ext, data: glb.data }).then(tpl => { if (car.mesh === mesh && ud.customBusy === gk) { applyModel(mesh, tpl, glb.m.rot | 0, gk); if (mine) modelErr = false; } })
        .catch(err => { console.warn('custom model failed', err); ud.customKey = gk; if (mine && !modelErr) { modelErr = true; toast('Your custom model could not be shown', 3000); renderGarage(); } })
        .finally(() => { if (ud.customBusy === gk) ud.customBusy = null; });
    }
  }
  const sk = validSkin(skin) ? skin.h + ':' + (skin.m.scale || 1) : '';
  if ((ud.skinKey || '') !== sk) { if (!sk) clearSkin(mesh, color); else applySkin(mesh, skinTexture(skin.h, skin.data), skin.m.scale || 1, sk); }
  try { syncCarLights(mesh, lt); } catch (e) { if (!ud.lightErr) { ud.lightErr = 1; console.warn('car lights', e); } }
}
function renderGarage() {
  const nm = S.name || '', col = PAINTS[S.paint].color, cur = modelById(S.model);
  const obar = off => `<div class="stat"><small>Off-road</small><i><b style="width:${Math.round((1 - off * 0.85) * 100)}%"></b></i></div>`;
  const bar = (label, v) => `<div class="stat"><small>${label}</small><i><b style="width:${Math.round(Math.max(0.15, Math.min(1, (v - 0.82) / 0.32)) * 100)}%"></b></i></div>`;
  const sDriver = `<div class="gsec"><h4>Driver</h4>
      <div class="driver-card">
        <button class="av-slot" data-av-pick aria-label="Upload driver picture">${avatarHtml(S.avatar, nm || 'Driver', col, 72)}<span class="av-edit">${S.avatar ? 'Change' : 'Upload'}</span></button>
        <div class="driver-fields"><label class="field"><span>Driver name</span><input data-gname maxlength="16" value="${escapeHtml(nm)}" placeholder="Driver" autocomplete="off"></label>
        <div class="av-actions"><button class="ghost sm" data-av-pick>${S.avatar ? 'Change picture' : 'Upload picture'}</button>${S.avatar ? '<button class="ghost sm" data-av-clear>Remove</button>' : ''}</div></div>
      </div><p class="note">Your picture shows next to your name in the HUD, in race results, and on your name tag for multiplayer friends.</p></div>
      `;
  const sCar = `<div class="gsec"><h4>Car <small>${escapeHtml(cur.name)} · ${escapeHtml(cur.kind)}</small></h4>
      <div class="models">${MODELS.map(m => `<button class="model ${m.id === S.model ? 'on' : ''}" data-model="${m.id}"><b>${escapeHtml(m.name)}</b><small>${escapeHtml(m.kind)} · ${m.mpg} ${m.electric ? 'MPGe' : 'mpg'}</small>${m.custom ? '<em class="tag">Upgradable · set it up below</em>' : ''}${m.unlock ? (carLocked(m.id) ? `<em class="tag lock">🔒 Unlock · ${m.unlock.toLocaleString()} pts</em>` : '<em class="tag">Unlocked</em>') : ''}${bar('Speed', m.top)}${bar('Accel', m.accel)}${bar('Grip', m.grip)}${obar(m.off)}<div class="stat"><small>Mileage</small><i><b style="width:${Math.round(Math.min(1, 0.12 + m.mpg / 56) * 100)}%"></b></i></div>${m.off === 0 ? '<em class="tag">No off-road slowdown</em>' : ''}</button>`).join('')}</div></div>
      `;
  const sPaint = `<div class="gsec"><h4>Paint</h4><div class="swatches">${PAINTS.map((p, i) => `<button class="swatch ${i === S.paint ? 'on' : ''}" data-paint="${i}"><i style="background:${p.color}"></i>${p.name}</button>`).join('')}</div>${looks.skin ? '<p class="note">Your picture paint job is on, so paint colors are paused. Remove the picture below to use them again.</p>' : ''}</div>
      `;
  $$('[data-garage]').forEach(el => {
    // three places show this: the main menu (everything), the pause menu (driver, base cars, paint, your garage) and the workshop inside your garage
    const variant = el.dataset.variant || (el.closest('#pause') ? 'pause' : 'menu'), tab = (garage && garage.shop && garage.shop.tab) || 'lights';
    const sFrame = S.model === 'custom' ? frameHtml() : '';
    el.innerHTML = variant === 'workshop' ? (tab === 'car' ? sCar + sPaint : tab === 'frame' ? frameHtml() : tab === 'custom' ? customHtml() : tab === 'orn' ? ornHtml() : tab === 'build' ? garage.buildHtml() : tab === 'nitro' ? nitroHtml() : tab === 'wings' ? wingsHtml() : tab === 'float' ? floatHtml() : tab === 'sub' ? subHtml() + cutterHtml() : tab === 'tickets' ? ticketsHtml() : tab === 'stunt' ? stuntHtml() : tab === 'interior' ? interiorHtml() : tab === 'driver' ? driverHtml() : tab === 'weapon' ? weaponHtml(false) : lightsHtml())
      : variant === 'pause' ? sDriver + sCar + sFrame + sPaint + (myTickets.length ? ticketsHtml() : '') + workshopNote() + (garage ? garage.panelHtml() : '')
      : sDriver + sCar + sFrame + sPaint + customHtml() + ornHtml() + lightsHtml() + interiorHtml() + (garage ? garage.panelHtml() : '');
    el.querySelectorAll('[data-paint]').forEach(b => b.onclick = () => { S.paint = +b.dataset.paint; setPaint(player.mesh, PAINTS[S.paint].color); Audio.click(); renderGarage(); if (net.me) net.me.color = PAINTS[S.paint].color; });
    el.querySelectorAll('[data-model]').forEach(b => b.onclick = () => { if (carLocked(b.dataset.model)) { buyCar(b.dataset.model, b); return; } useModel(b.dataset.model); Audio.click(); renderGarage(); });
    el.querySelectorAll('[data-av-pick]').forEach(b => b.onclick = () => $('#avFile').click());
    bindWheels(el);
    el.querySelectorAll('[data-glb-pick]').forEach(b => b.onclick = () => $('#glbFile').click());
    el.querySelectorAll('[data-skin-pick]').forEach(b => b.onclick = () => $('#skinFile').click());
    el.querySelectorAll('[data-glb-rot]').forEach(b => b.onclick = () => { const a = looks.glb; a.m = { ...a.m, rot: ((a.m.rot | 0) + 1) % 4 }; idbSet('glb', a); net.setAssetMeta('glb', a.m); const e = lib.find(x => x.h === a.h); if (e) libUpdate(e.id, { rot: a.m.rot }).then(() => libIndex()).then(x => { lib = x; }); Audio.click(); renderGarage(); });
    el.querySelectorAll('[data-glb-clear]').forEach(b => b.onclick = () => { looks.glb = null; idbSet('glb', null); net.setAsset('glb', null); Audio.click(); renderGarage(); });
    el.querySelectorAll('[data-skin-clear]').forEach(b => b.onclick = () => { looks.skin = null; idbSet('skin', null); net.setAsset('skin', null); Audio.click(); renderGarage(); });
    el.querySelectorAll('[data-skin-scale]').forEach(b => b.onclick = () => { const a = looks.skin; a.m = { ...a.m, scale: +b.dataset.skinScale }; idbSet('skin', a); net.setAssetMeta('skin', a.m); Audio.click(); renderGarage(); });
    el.querySelectorAll('[data-av-clear]').forEach(b => b.onclick = () => { setAvatar(null, null); Audio.click(); });
    garage?.bindPanel(el, renderGarage);
    bindLibrary(el); bindLights(el); bindNitro(el); bindWings(el); bindOrn(el); bindFloat(el); bindSub(el); bindTickets(el); bindStunt(el); bindDriver(el); bindWeapon(el); bindFrame(el); bindInterior(el);
    const inp = el.querySelector('[data-gname]');
    if (inp) { inp.addEventListener('keydown', e => e.stopPropagation()); inp.oninput = e => { S.name = e.target.value.trim(); syncNameInputs(inp); updateDriverChips(); if (net.me) net.me.name = (S.name || 'Driver').slice(0, 16); }; }
  });
  updateDriverChips();
}
function syncNameInputs(except) { document.querySelectorAll('[data-gname], #mpName, #pmName').forEach(i => { if (i !== except && document.activeElement !== i) i.value = S.name; }); }
// avatar upload: center-crop to a square, keep a crisp copy for the UI and a tiny one for multiplayer
function cropTo(img, size, q) {
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d');
  const m = Math.min(img.naturalWidth, img.naturalHeight), sx = (img.naturalWidth - m) / 2, sy = (img.naturalHeight - m) / 2;
  x.fillStyle = '#1a1634'; x.fillRect(0, 0, size, size); x.imageSmoothingQuality = 'high'; x.drawImage(img, sx, sy, m, m, 0, 0, size, size);
  return c.toDataURL('image/jpeg', q);
}
function setAvatar(big, small, quiet) {
  S.avatar = big; S.avatarNet = small;
  if (!quiet) try { if (big) localStorage.setItem(AVATAR_KEY, JSON.stringify({ big, small })); else localStorage.removeItem(AVATAR_KEY); } catch { toast('Your picture is too big to remember on this device', 2600); }
  if (big) { const im = new Image(); im.onload = () => { avatarImg = im; }; im.src = big; } else avatarImg = null;
  renderGarage(); if (net.me) { net.me.av = small; net.sendAvatar && net.sendAvatar(small); }
  if (!quiet) toast(big ? 'Driver picture updated' : 'Driver picture removed', 1600);
}
// restore the picture and car from last time, then keep the profile saved whenever it changes
try { const a = JSON.parse(localStorage.getItem(AVATAR_KEY) || 'null'); if (a && /^data:image\//.test(a.big || '') && /^data:image\//.test(a.small || '')) { S.avatar = a.big; S.avatarNet = a.small; const im = new Image(); im.onload = () => { avatarImg = im; }; im.src = a.big; } } catch { }
try { if (savedProfile.model && savedProfile.model !== S.model && MODELS.some(m => m.id === savedProfile.model)) useModel(savedProfile.model); } catch { }
let profileSaved = '';
function saveProfile() { const p = JSON.stringify({ name: S.name || '', paint: S.paint, model: S.model }); if (p === profileSaved) return; profileSaved = p; try { localStorage.setItem(PROFILE_KEY, p); } catch { } }
setInterval(saveProfile, 1000); addEventListener('pagehide', saveProfile); addEventListener('beforeunload', saveProfile);
$('#avFile').addEventListener('change', e => {
  const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
  if (!/^image\//.test(f.type)) { toast('That file is not an image'); return; }
  const url = URL.createObjectURL(f), img = new Image();
  img.onload = () => { try { setAvatar(cropTo(img, 192, 0.88), cropTo(img, 56, 0.72)); } catch { toast('Could not read that image'); } URL.revokeObjectURL(url); };
  img.onerror = () => { toast('Could not read that image'); URL.revokeObjectURL(url); };
  img.src = url;
});
function vrRow() {
  const on = vr.presenting;
  const btn = xrState === 'yes' ? `<button class="vrbtn" data-vr>${on ? 'Exit VR' : 'Enter VR'}</button>` : xrState === 'iframe' ? '<button class="vrbtn ghost" data-vrtab>Open in new tab</button>' : `<button class="vrbtn" disabled>${xrState === 'checking' ? 'Checking…' : 'Not available'}</button>`;
  const note = xrState === 'yes' ? 'Put on your Meta Quest and press Enter VR. Squeeze the grip buttons with your hands on the wheel to steer. Right trigger is gas, left trigger is brake.'
    : xrState === 'iframe' ? 'VR needs the game open in its own browser tab. Open it in a new tab on your Quest, then come back here.'
    : xrState === 'no' ? 'Open this game in the Meta Quest Browser on your headset to play in VR.' : '';
  return `<div class="set vrset"><label>Virtual reality<small>${note}</small></label>${btn}</div>`;
}
function enterVR() {
  if (vr.presenting) { vr.exit(); return; }
  Audio.init();
  try { renderer.xr.setFramebufferScaleFactor(S.vrRes || 1); } catch { }
  const p = vr.enter(); // must start inside the click
  p.then(() => {
    if (mode === 'menu') startWorld(chosenLoc.lat, chosenLoc.lon, chosenLoc.name);
    if (paused) resume();
  }).catch(err => toast(window.top !== window ? 'VR is blocked in this embedded view. Open the game in its own tab to play in VR.' : 'Could not start VR: ' + (err && err.message || err), 5000));
}
vr.onStart = () => { sun.castShadow = false; player.noLean = true; vdEff = Math.min(vdEff, viewCap()); world.setViewDist(viewCap()); renderSettings(); };
vr.onEnd = () => { if (foot) footEnter(true); sun.castShadow = true; player.noLean = false; world.setViewDist(S.viewDist); camera.near = 0.3; camera.updateProjectionMatrix(); if (vr.rig.parent) vr.rig.parent.remove(vr.rig); renderSettings(); resize(); };
function renderSettings() {
  const gfxRow = () => { const d = gfxDev || {}, L = GFX[S.gfxLvl] || null;
    return `<div class="set"><label>Auto graphics<small class="sub">Picks settings for this device and eases them down if it starts to struggle</small></label><button class="toggle" data-tog="gfxAuto" aria-pressed="${!!S.gfxAuto}" aria-label="Auto graphics"></button></div>`
      + `<div class="set"><label>This device · <b>${(d.gpu || 'unknown').replace(/[<>&"]/g, '')}</b><small class="sub">${S.gfxAuto && L ? `Auto: <b>${L.n}</b> now · best for this device: ${GFX[d.lvl ?? 2].n}` : 'Auto graphics is off: your own settings are used'}</small></label><button data-gfxre>Re-detect</button></div>`; };
  const tog = (k, label) => `<div class="set"><label>${label}</label><button class="toggle" data-tog="${k}" aria-pressed="${!!S[k]}" aria-label="${label}"></button></div>`;
  const rng = (k, label) => `<div class="set"><label>${label}</label><input type="range" min="0" max="1" step="0.05" value="${S[k]}" data-rng="${k}" aria-label="${label}"></div>`;
  const viewRow = () => { const v = S.viewDist, txt = S.units === 'kmh' ? `${v} m` : `${Math.round(v * 3.281 / 10) * 10} ft`, now = Math.round(vdEff);
    return `<div class="set"><label>Draw distance · <b data-vd-label>${txt}</b>${S.viewAuto && now < v - 10 ? ` <small>(now ${S.units === 'kmh' ? now + ' m' : Math.round(now * 3.281) + ' ft'} to keep it smooth)</small>` : ''}</label><input type="range" min="200" max="1400" step="20" value="${v}" data-vd aria-label="Draw distance"></div>`; };
  const resRows = () => {
    const ft = v => S.units === 'kmh' ? `${v} m` : `${Math.round(v * 3.281 / 10) * 10} ft`;
    return `<div class="set"><label>Screen resolution · <b data-res-label="res">${Math.round(S.res * 100)}%</b><small class="sub">Lower = faster on phones and laptops</small></label><input type="range" min="0.5" max="1" step="0.05" value="${S.res}" data-res="res" aria-label="Screen resolution"></div>`
      + `<div class="set"><label>VR resolution · <b data-res-label="vrRes">${Math.round(S.vrRes * 100)}%</b><small class="sub">Meta Quest: 100% is the headset's normal sharpness. Lower it if VR stutters, raise it for crisper text. Applies when you enter VR</small></label><input type="range" min="0.5" max="1.2" step="0.05" value="${S.vrRes}" data-res="vrRes" aria-label="VR resolution"></div>`
      + `<div class="set"><label>VR draw distance · <b data-res-label="vrDist">${ft(S.vrDist)}</b><small class="sub">How far you see in VR (never more than the draw distance above)</small></label><input type="range" min="200" max="1400" step="50" value="${S.vrDist}" data-res="vrDist" aria-label="VR draw distance"></div>`;
  };
  const seg = (k, label, opts) => `<div class="set"><label>${label}</label><div class="seg">${opts.map(([v, t]) => `<button data-seg="${k}" data-v="${v}" class="${String(S[k]) === String(v) ? 'on' : ''}">${t}</button>`).join('')}</div></div>`;
  const padRow = () => { try { pad.pick(false); } catch { } const id = pad.gp ? pad.id.replace(/\(.*?\)/g, '').trim().slice(0, 40) || 'Gamepad' : '';
    return `<div class="set"><label>Controller · ${id ? `<b>${id.replace(/[<>&"]/g, '')}</b> (${pad.custom ? 'your layout' : pad.std ? 'recognised' : 'auto-detected'})` : 'none connected (press a button on it)'}</label><div class="seg"><button data-padsetup>Set up controller</button>${pad.custom ? '<button data-padreset>Reset</button>' : ''}</div></div>`; };
  const fedRow = () => tog('noFed', 'No Federation (no carriers, shield generators or jets · your liberated towns are kept for when you turn it back on)') + `<div class="set"><label>Federation progress · ${fed ? fed.count : 0} ${fed && fed.count === 1 ? 'town' : 'towns'} liberated</label><div class="seg"><button data-fedlog>Liberation Log</button><button class="danger" data-resetfed>Reset</button></div></div>`;
  const layoutRow = () => { const n = uiLay.count(); return `<div class="set"><label>Screen layout${n ? ` · <b>your own</b>` : ''}<small class="sub">Move and resize the buttons, minimap, speedo and the rest. Landscape and portrait are kept separately</small></label><div class="seg"><button data-uiedit>Move &amp; resize</button>${n ? '<button class="danger" data-uireset>Reset</button>' : ''}</div></div>`; };
  const storyRow = () => `<div class="set"><label>Story progress · ${Math.min(progress.unlocked, LEVELS.length)} of ${LEVELS.length} races unlocked</label><button class="danger" data-resetstory>Reset</button></div>`;
  $$('[data-settings]').forEach(el => {
    el.innerHTML = vrRow() + padRow() + tog('music', 'Music') + rng('master', 'Master volume') + rng('musicVol', 'Music volume') + rng('sfx', 'Effects volume') + rng('windVol', 'Wind volume') + rng('waterVol', 'Water volume') + rng('rainVol', 'Rain volume')
      + seg('units', 'Speed units', [['kmh', 'km/h'], ['mph', 'mph']]) + seg('cam', 'Camera', [[0, 'Chase'], [1, 'Far'], [2, 'Hood'], [3, 'Cockpit']]) + seg('steerUi', 'Touch steering (on-screen controls)', [['buttons', '◀ ▶ buttons'], ['wheel', 'Steering wheel']]) + layoutRow()
      + seg('trees', 'Trees (new areas)', [['all', 'Real + filled in'], ['real', 'Only real mapped trees']])
      + seg('winds', 'Windmills (new areas)', [['all', 'Real + a few in open country'], ['real', 'Only real mapped ones'], ['off', 'Off']])
      + seg('handLook', 'VR hands', HAND_LOOKS.map(l => [l[0], l[1]])) + tog('mirror', 'Working rear-view mirror (cockpit / VR)') + seg('handling3', 'Handling', [['weighty', 'Weighty (GTA IV style)'], ['classic', 'Classic arcade']]) + tog('assist', 'Driving assists (traction & stability control)') + gfxRow() + seg('quality', 'Graphics', [['low', 'Fast'], ['high', 'Pretty']]) + seg('fpsCap', 'Frame rate limit', [[30, '30 fps'], [60, '60 fps'], [0, 'Max']]) + seg('fx', 'Visual filter', [['cinematic', 'Cinematic'], ['vivid', 'Vivid'], ['off', 'Off']]) + seg('style', 'Visual style (flat screen only, not in VR)', STYLES) + viewRow() + resRows() + tog('viewAuto', 'Auto draw distance: pulls it in when the frame rate drops (great for flying)') + seg('timeMode', `Time of day · ${daynight ? clockText(daynight.t) : '--:--'}`, [['game', '10 min day/night'], ['real', 'Real time']]) + (weather ? seg('weather', `Weather · ${escapeHtml(weather.describe(S.weather))}`, [['real', 'Real (live)'], ['off', 'Off'], ['clear', 'Clear'], ['rain', 'Rain'], ['storm', 'Storm'], ['snow', 'Snow'], ['fog', 'Fog']]) : '') + seg('season', `Seasons · ${escapeHtml(seasons.name(S.season))}`, [['real', 'Real (live)'], ['off', 'Off'], ['spring', 'Spring'], ['summer', 'Summer'], ['autumn', 'Autumn'], ['winter', 'Winter']]) + seg('headlights', 'Headlights', [['auto', 'Auto'], ['on', 'On'], ['off', 'Off']]) + tog('autoCruise', 'Auto drive holds its own speed (cruise control). Off = you control speed with gas and brake') + tog('infNitro', 'Unlimited nitrous (World Drive and multiplayer)') + tog('infGas', 'Unlimited gas (World Drive and multiplayer)') + tog('infHealth', 'Unlimited health for all players (World Drive and multiplayer; the host\'s setting covers everyone)') + tog('flyCars', 'Cheat: flying cars (World Drive and multiplayer)') + tog('waterDrive', 'Cheat: drive on water (World Drive and multiplayer)') + tog('livePlanes', 'Live 747s: real Boeing 747s flying right now pass over World Drive (live flight data from airplanes.live and adsb.lol). Shoot one to tag it for +747') + tog('npcPlanes', 'NPC 747s whenever there is no live flight data, or Live 747s is off (made-up flights you can still tag). With both 747 options off, little prop planes and biplanes fly over instead: shoot them down for +250') + tog('teleportCost', `Teleporting costs ${TELEPORT_COST.toLocaleString()} points (off: teleport anywhere for free)`) + tog('police', 'Police: crimes earn a wanted level (up to five stars) and cops come after you') + tog('policePenalty', 'Lose 1,000 points when your car is destroyed (and 250 when you get busted)') + tog('clouds', 'Clouds') + tog('flyClouds', 'Low clouds you can fly through (1,000 ft)') + tog('unlockAll', 'Unlock all story races') + storyRow() + tog('storyMp', 'Multiplayer in Story mode (friends can join your Michigan; off keeps Story solo)') + fedRow() + `<p class="note" style="opacity:.55;text-align:center;margin-top:10px">Game version ${GAME_VER}</p>`;
    el.querySelectorAll('[data-gfxre]').forEach(b => b.onclick = () => { S.gfxAuto = true; gfxDetect(true); Audio.click(); toast(`Graphics set to ${GFX[S.gfxLvl].n} for this device`, 2000); renderSettings(); });
    el.querySelectorAll('[data-resetstory]').forEach(b => b.onclick = () => {
      // two taps, so it can't happen by accident
      if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Tap again to reset'; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = 'Reset'; } }, 3000); return; }
      progress.unlocked = 1; progress.best = {}; saveProgress(); toast('Story progress reset'); Audio.click(); renderSettings();
    });
    el.querySelectorAll('[data-resetfed]').forEach(b => b.onclick = () => {
      if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Tap again to reset'; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = 'Reset'; } }, 3000); return; }
      try { fed && fed.resetProgress(); } catch { } syncFedUi(); toast('Federation progress reset: every town has its carrier back', 2600, 'fed'); Audio.click(); renderSettings();
    });
    el.querySelectorAll('[data-fedlog]').forEach(b => b.onclick = () => { Audio.click(); fed && fed.open(); });
    el.querySelectorAll('[data-res]').forEach(r => { r.oninput = () => { const k = r.dataset.res; S[k] = +r.value; if (k === 'res' && S.gfxAuto) { S.gfxAuto = false; toast('Auto graphics off: using your settings', 1800); } const l = el.querySelector(`[data-res-label="${k}"]`); if (l) l.textContent = k === 'vrDist' ? (S.units === 'kmh' ? `${S.vrDist} m` : `${Math.round(S.vrDist * 3.281 / 10) * 10} ft`) : `${Math.round(S[k] * 100)}%`; if (k === 'res') applyQuality(); if (k === 'vrDist' && vr.presenting) { world.setViewDist(viewCap()); vdEff = Math.min(vdEff, viewCap()); } }; r.onchange = saveRes; });
    el.querySelectorAll('[data-padsetup]').forEach(b => b.onclick = () => { pad.pick(true); if (!pad.gp) { toast('🎮 Press any button on the controller first', 2200); return; } pad.startWizard(ok => { toast(ok ? '🎮 Controller saved' : '🎮 Set-up cancelled', 2000); renderSettings(); }); });
    el.querySelectorAll('[data-padreset]').forEach(b => b.onclick = () => { pad.forget(); toast('🎮 Back to the automatic layout', 2000); renderSettings(); });
    el.querySelectorAll('[data-vr]').forEach(b => b.onclick = () => enterVR());
    el.querySelectorAll('[data-uiedit]').forEach(b => b.onclick = () => { Audio.click(); editLayout(); });
    el.querySelectorAll('[data-uireset]').forEach(b => b.onclick = () => {
      if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Tap again to reset'; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = 'Reset'; } }, 3000); return; }
      uiLay.resetAll(); toast('📐 Back to the standard layout', 2000); Audio.click(); renderSettings();
    });
    el.querySelectorAll('[data-vrtab]').forEach(b => b.onclick = () => window.open(location.href, '_blank'));
    el.querySelectorAll('[data-tog]').forEach(b => b.onclick = () => { const k = b.dataset.tog; S[k] = !S[k]; if (k === 'storyMp') storyMpChanged(); if (k === 'gfxAuto') { if (S.gfxAuto) gfxDetect(true); setTimeout(renderSettings, 0); } if (k === 'music') { Audio.init(); Audio.setMusic(S.music); } if (k === 'mirror') { try { localStorage.setItem('osm.mirror', S.mirror ? '1' : '0'); } catch { } } Audio.click(); renderSettings(); if (k === 'infNitro') updateNitroHud(); if (k === 'viewAuto') { vdEff = S.viewDist; try { localStorage.setItem('osm.viewDist', JSON.stringify({ d: S.viewDist, a: S.viewAuto })); } catch { } } if (k === 'infHealth') { if (S.infHealth) player.hp = HP_MAX; toast(S.infHealth ? (net.role === 'guest' ? 'Unlimited health on for you — the host decides for everyone else' : 'Unlimited health on' + (net.role === 'host' ? ' for all players' : '')) : 'Unlimited health off', 3000); } if (k === 'waterDrive') waterDriveChanged(); if (k === 'npcPlanes') { try { localStorage.setItem('osm.npcplanes', S.npcPlanes ? '1' : '0'); } catch { } } if (k === 'livePlanes') { try { localStorage.setItem('osm.planes', S.livePlanes ? '1' : '0'); } catch { } } if (k === 'teleportCost') { try { localStorage.setItem('osm.tpcost', S.teleportCost ? '1' : '0'); } catch { } syncTeleportUi(); } if (k === 'police' || k === 'policePenalty') { try { localStorage.setItem('osm.police', JSON.stringify({ on: S.police, pen: S.policePenalty })); } catch { } if (k === 'police' && !S.police) police.clear(); } if (k === 'flyCars') { W.flightMode = S[k] ? true : (wingsActive() ? W.flightMode : false); if (!S[k] && player.fly && !wingsActive()) { player.fly = null; player.air = true; } toast(S[k] ? 'Flying cars on — get up to speed and hold K (or Num 2) to pull up' : 'Flying cars off', 3200); } });
    el.querySelectorAll('[data-vd]').forEach(r => { r.oninput = () => { S.viewDist = +r.value; vdEff = S.viewDist; world.setViewDist(S.viewDist); W.vdT = 0; envT = 0; const l = el.querySelector('[data-vd-label]'); if (l) l.textContent = S.units === 'kmh' ? `${S.viewDist} m` : `${Math.round(S.viewDist * 3.281 / 10) * 10} ft`; }; r.onchange = () => { try { localStorage.setItem('osm.viewDist', JSON.stringify({ d: S.viewDist, a: S.viewAuto })); } catch { } }; });
    el.querySelectorAll('[data-rng]').forEach(r => r.oninput = () => { const k = r.dataset.rng; S[k] = +r.value; const AK = { musicVol: 'music', windVol: 'wind', waterVol: 'water', rainVol: 'rain' }; Audio.setVolume(AK[k] || k, S[k]); if (k === 'windVol' || k === 'waterVol' || k === 'rainVol') { try { localStorage.setItem('osm.amb2', JSON.stringify({ wind: S.windVol, water: S.waterVol, rain: S.rainVol })); } catch { } } });
    el.querySelectorAll('[data-seg]').forEach(b => b.onclick = () => { const k = b.dataset.seg; S[k] = typeof S[k] === 'number' ? +b.dataset.v : b.dataset.v; if ((k === 'quality' || k === 'fx') && S.gfxAuto) { S.gfxAuto = false; toast('Auto graphics off: using your settings', 1800); setTimeout(renderSettings, 0); } if (k === 'quality') applyQuality(); if (k === 'handLook') { try { setHandLook(S.handLook); localStorage.setItem('osm.handlook', S.handLook); } catch { } } if (k === 'weather') { try { localStorage.setItem('osm.weather', S.weather); } catch { } envT = 0; } if (k === 'season') { try { localStorage.setItem('osm.season', S.season); } catch { } } if (k === 'fx') { try { localStorage.setItem('osm.fx', S.fx); } catch { } if (S.fx === 'off' && post) post.dispose(); } $('#hUnit').textContent = S.units === 'kmh' ? 'km/h' : 'mph'; Audio.click(); renderSettings(); });
  });
}
function renderControls() {
  const html = `<div class="keys">
    <span><kbd>W</kbd><kbd>↑</kbd></span><span>Accelerate</span>
    <span><kbd>S</kbd><kbd>↓</kbd></span><span>Brake / reverse</span>
    <span><kbd>A</kbd><kbd>D</kbd><kbd>←</kbd><kbd>→</kbd></span><span>Steer</span>
    <span><kbd>Space</kbd></span><span>Handbrake — drift</span>
    <span><kbd>Shift</kbd></span><span>Boost (refills over time and from orbs in World Drive)</span>
    <span><kbd>C</kbd></span><span>Change camera</span>
    <span><kbd>R</kbd></span><span>Reset car onto the road</span>
    <span><kbd>M</kbd></span><span>Open the map</span>
    <span><kbd>N</kbd></span><span>Unlimited nitrous on or off (World Drive and multiplayer)</span>
    <span><kbd>G</kbd></span><span>Unlimited gas on or off (World Drive and multiplayer)</span>
    <span><kbd>E</kbd></span><span>Fire your weapon (buy them at Blick's Shooting Goods, place them in your garage)</span>
    <span><kbd>F</kbd></span><span>Use a gas can when you're running low (50 points, or free roadside help when you're empty and broke)</span>
    <span><kbd>B</kbd></span><span>Build a bridge straight ahead (World Drive, costs ${BRIDGE_COST} points)</span>
    <span><kbd>H</kbd></span><span>Build your own garage (World Drive, ${GARAGE_COST.toLocaleString()} points): the camera goes overhead, tap a spot to highlight it, tap it again to build</span>
    <span><kbd>T</kbd></span><span>Flight mode on or off (needs fold-out wings from your garage's Wings tab, or the flying cars cheat). Wings swing out; turn it off in the air to glide down</span>
    <span><kbd>K</kbd><kbd>Num 2</kbd></span><span>Flight mode: pull the nose up (take off at speed)</span>
    <span><kbd>O</kbd></span><span>Horn</span>
    <span><kbd>J</kbd></span><span>Barrel roll (garage upgrade): hop and flip over on the ground, or roll while flying</span>
    <span><kbd>Y</kbd></span><span>Floaties: let the air out or pump them back up (deflated floaties don't float)</span>
    <span><kbd>I</kbd><kbd>Num 8</kbd></span><span>Flight mode: push the nose down. In the air W is thrust, S is air brake, A/D bank and turn</span>
    <span><kbd>X</kbd></span><span>Clear the GPS route (set one by clicking the map)</span>
    <span><kbd>Esc</kbd><kbd>Tab</kbd></span><span>Game menu</span>
  </div><p class="note">On touch screens, on-screen pedals and steering appear during play (they hide while you use a gamepad; tap the screen to bring them back).</p>
  <h4 class="vrh">Gamepad / handhelds (Xbox, PlayStation, AYN Thor, Odin, Retroid, Steam Deck…)</h4><div class="keys">
    <span><kbd>L stick</kbd></span><span>Steer</span>
    <span><kbd>RT</kbd> <kbd>LT</kbd></span><span>Gas · brake / reverse (press harder to go faster)</span>
    <span><kbd>A</kbd> <kbd>B</kbd></span><span>Nitrous · handbrake (drift)</span>
    <span><kbd>X</kbd></span><span>Fire your weapon</span>
    <span><kbd>Y</kbd></span><span>Change camera (hold: headlights)</span>
    <span><kbd>LB</kbd> <kbd>RB</kbd></span><span>Barrel roll · front flip (garage upgrades)</span>
    <span><kbd>L3</kbd> <kbd>R3</kbd></span><span>Jump · two-wheeler (garage upgrades)</span>
    <span><kbd>D-pad</kbd></span><span>↑ horn (or Store 32 when you're there) · ↓ dive · ← reset the car · → flight mode</span>
    <span><kbd>R stick</kbd></span><span>Flying: nose up / down · Submarine: rise / sink</span>
    <span><kbd>Start</kbd> <kbd>View</kbd></span><span>Pause · map (hold View to hide or show the on-screen button guide)</span>
    <span><kbd>Menus</kbd></span><span>D-pad or left stick to move between buttons, A to press, B to go back, LB / RB to switch tabs</span>
  </div><p class="note">If the triggers or buttons do the wrong things, go to Settings › Set up controller and press each button when asked. It's saved for that controller.</p>
  <h4 class="vrh">Meta Quest VR</h4><div class="keys">
    <span><kbd>Grip</kbd></span><span>Squeeze with a hand on the wheel (or handlebars) to grab it, then turn it like a real wheel. One or both hands work.</span>
    <span><kbd>R trigger</kbd></span><span>Gas (press harder to go faster)</span>
    <span><kbd>L trigger</kbd></span><span>Brake / reverse</span>
    <span><kbd>L stick</kbd></span><span>Steer when your hands are off the wheel</span>
    <span><kbd>A</kbd></span><span>Boost</span>
    <span><kbd>B</kbd></span><span>Handbrake — drift</span>
    <span><kbd>X</kbd></span><span>Reset car onto the road</span>
    <span><kbd>Y</kbd></span><span>Recenter your seat</span>
    <span><kbd>R stick click</kbd></span><span>Unlimited nitrous on or off (World Drive)</span>
    <span><kbd>L stick click</kbd></span><span>Use a gas can</span>
    <span><kbd>Hand</kbd></span><span>In the cockpit, smack the big red FIRE button under the map screen (cars with a weapon), and flick the toggle switches with your hand: FLIGHT (either side of the map screen) with a WINGS button under it to extend or retract them, and DIVE (submarine kit), AUTO, LIGHTS, BOOST 2 and FLOATS (deflate / inflate floaties) on the console. On a phone, tablet or computer in cockpit view, swipe (or drag) to look around the cabin and tap any switch or button to flick it. When the car can fly, the gear lever becomes a flight stick: squeeze your grip on it, pull back to climb, push forward to dive. Passengers can fire the driver's gun and flick FLIGHT, LIGHTS, WINGS and FLOATS too</span>
  </div><p class="note">Enter VR from Settings in the Meta Quest Browser. Story races continue to the next race automatically while you are in the headset.</p>`;
  $$('[data-controls]').forEach(el => el.innerHTML = html);
}

BS('37 location picker');
// ---------- location picker ----------
function renderLocPickers() {
  $$('[data-locpick]').forEach(el => {
    if (!el.dataset.built) {
      el.dataset.built = 1;
      el.innerHTML = `<div class="row"><div class="search"><input type="search" placeholder="Search a city, street or landmark" aria-label="Search location"></div><button class="ghost sm geo">Use my location</button></div><div class="results"></div><div class="chips"></div><p class="chosen"></p>`;
      const inp = el.querySelector('input'), res = el.querySelector('.results'); let tmr;
      const search = async () => {
        const q = inp.value.trim(); if (q.length < 3) { res.innerHTML = ''; return; }
        try {
          const r = await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=5&q=' + encodeURIComponent(q), { headers: { 'Accept-Language': 'en' } });
          const j = await r.json(); res.innerHTML = '';
          if (!j.length) res.innerHTML = '<p class="sub">No places found.</p>';
          j.forEach(p => { const b = document.createElement('button'); b.textContent = p.display_name; b.onclick = () => { setLoc({ name: p.display_name.split(',').slice(0, 2).join(','), lat: +p.lat, lon: +p.lon }); res.innerHTML = ''; inp.value = ''; }; res.append(b); });
        } catch { res.innerHTML = '<p class="sub">Search is unavailable right now.</p>'; }
      };
      inp.addEventListener('input', () => { clearTimeout(tmr); tmr = setTimeout(search, 650); });
      inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { clearTimeout(tmr); search(); } });
      el.querySelector('.geo').onclick = () => {
        if (!navigator.geolocation) return toast('Location is not available in this browser');
        toast('Finding your location…');
        navigator.geolocation.getCurrentPosition(p => setLoc({ name: 'My location', lat: p.coords.latitude, lon: p.coords.longitude }), () => toast('Location permission was blocked — pick a city or search instead'), { timeout: 9000, maximumAge: 60000 });
      };
    }
    el.querySelector('.chips').innerHTML = PRESETS.map((p, i) => `<button data-pre="${i}" class="${p.name === chosenLoc.name ? 'on' : ''}">${p.name}</button>`).join('');
    el.querySelectorAll('[data-pre]').forEach(b => b.onclick = () => setLoc({ ...PRESETS[+b.dataset.pre] }));
    el.querySelector('.chosen').innerHTML = `Starting point: <b>${escapeHtml(chosenLoc.name)}</b> · ${chosenLoc.lat.toFixed(4)}, ${chosenLoc.lon.toFixed(4)}`;
  });
}
function setLoc(l) { chosenLoc = l; Audio.click(); renderLocPickers(); }
function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

BS('38 level select');
// ---------- level select ----------
function thumb(cv, lv, locked) {
  const th = THEMES[lv.theme], x = cv.getContext('2d'), w = cv.width, h = cv.height;
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.fog); x.fillStyle = g; x.fillRect(0, 0, w, h);
  const pts = new THREE.CatmullRomCurve3(trackPoints(lv), true, 'centripetal').getPoints(160);
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; pts.forEach(p => { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); });
  const s = Math.min((w - 50) / (x1 - x0), (h - 40) / (z1 - z0)), ox = w / 2 - (x0 + x1) / 2 * s, oz = h / 2 - (z0 + z1) / 2 * s;
  x.lineJoin = 'round'; x.lineCap = 'round';
  const path = () => { x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(ox + p.x * s, oz + p.z * s) : x.moveTo(ox + p.x * s, oz + p.z * s)); x.closePath(); };
  path(); x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 14; x.stroke();
  path(); x.strokeStyle = th.night ? '#ff5ad8' : '#fff'; x.lineWidth = 6; x.stroke();
  path(); x.strokeStyle = '#2b2838'; x.lineWidth = 3; x.stroke();
  const p0 = pts[0]; x.fillStyle = '#ff5a3c'; x.beginPath(); x.arc(ox + p0.x * s, oz + p0.z * s, 6, 0, 7); x.fill();
}
function buildLevels() {
  const unlocked = S.unlockAll ? LEVELS.length : progress.unlocked;
  $('#prog').textContent = `${Math.min(unlocked, LEVELS.length)} of ${LEVELS.length} races unlocked`;
  const grid = $('#levelGrid'); grid.innerHTML = '';
  LEVELS.forEach((lv, i) => {
    const locked = i >= unlocked, best = progress.best[i];
    const b = document.createElement('button'); b.className = 'lvl' + (locked ? ' locked' : ''); b.disabled = locked;
    let len = ''; try { len = distTxt(trackInfo(lv).length) + ' · '; } catch { }
    b.innerHTML = `<canvas width="320" height="200"></canvas>${locked ? '<div class="lock">LOCKED</div>' : ''}${best ? `<span class="medal" style="color:${best.place === 1 ? 'var(--gold)' : '#fff'}">P${best.place}</span>` : ''}<div class="info"><div class="num">RACE ${i + 1}</div><h4>${lv.name}</h4><p class="sub">${lv.place} · ${len}${lv.laps} laps · ${lv.rivals + 1} cars</p></div>`;
    thumb(b.querySelector('canvas'), lv, locked);
    b.onclick = () => { Audio.click(); openBrief(i); };
    grid.append(b);
  });
}
// distances for the race menu, in the player's units
function distTxt(m) { return S.units === 'kmh' ? (m >= 1000 ? (m / 1000).toFixed(2) + ' km' : Math.round(m) + ' m') : (m / 1609.34).toFixed(2) + ' mi'; }
function shortTxt(m) { return S.units === 'kmh' ? Math.round(m) + ' m' : Math.round(m * 3.281) + ' ft'; }
function openBrief(i) {
  level = LEVELS[i];
  if (mode === 'world' && W.storyHub) { saveHub(); paused = true; W.hubBrief = true; $('#hubPanel') && ($('#hubPanel').hidden = true); }
  $('#bChapter').textContent = `Race ${i + 1} of ${LEVELS.length}`; $('#bName').textContent = level.name; $('#bPlace').textContent = level.place;
  $('#bStory').textContent = level.scenery || '';
  const goal = level.goal === 1 ? '1st place' : 'Top 3', I = trackInfo(level), D = S.storyDiff || 'normal';
  const tile = (k, v) => `<div><small>${k}</small><b>${v}</b></div>`;
  $('#bStats').innerHTML = tile('Lap length', distTxt(I.length)) + tile('Laps', level.laps) + tile('Race distance', distTxt(I.length * level.laps))
    + tile('Corners', I.corners + (I.hairpins ? ` <small class="inl">${I.hairpins} tight</small>` : '')) + tile('Tightest bend', shortTxt(I.minRadius)) + tile('Longest straight', shortTxt(I.straight))
    + tile('Height range', shortTxt(I.relief)) + tile('Grid', `${level.rivals + 1} cars`) + tile('Goal', goal);
  $('#bDiff').innerHTML = `<small>Rivals</small>` + Object.entries(DIFFICULTY).map(([k, d]) => `<button data-sd="${k}" class="${k === D ? 'on' : ''}">${d.label}</button>`).join('');
  $('#bDiff').querySelectorAll('[data-sd]').forEach(b => b.onclick = () => { S.storyDiff = b.dataset.sd; try { localStorage.setItem('osm.storyDiff', S.storyDiff); } catch { } Audio.click(); openBrief(i); });
  show('brief');
}
$('#bStart').onclick = () => { Audio.init(); Audio.setMusic(S.music); startStoryLoading(level); };

BS('39 mode management');
// ---------- mode management ----------
// how boxed-in the engine sounds: walls of buildings close by, or a bridge deck overhead (checked twice a second)
function enclosure(dt) {
  if ((W.encT = (W.encT || 0) - dt) > 0) return W.enc || 0; W.encT = 0.5;
  let k = 0;
  try {
    if (player.fly || W.onWater) return (W.enc = 0);
    const cells = world.bldCells, py = player.y || 0;
    if (cells && cells.size) {
      const ci = Math.floor(player.x / 24), cj = Math.floor(player.z / 24), seen = new Set(); let near = 0;
      for (let i = ci - 2; i <= ci + 2; i++) for (let j = cj - 2; j <= cj + 2; j++) for (const b of cells.get(i + ',' + j) || []) {
        if (seen.has(b)) continue; seen.add(b);
        const dx = Math.max(b.x0 - player.x, 0, player.x - b.x1), dz = Math.max(b.z0 - player.z, 0, player.z - b.z1), d = Math.hypot(dx, dz);
        if (d < 30 && Number.isFinite(b.top) && b.top - py > 6) near += (1 - d / 30) * Math.min(1, (b.top - py) / 30);
      }
      k = Math.min(0.75, near / 5);
    }
    // a bridge or overpass deck just above
    for (const sg of world.nearbySegs ? world.nearbySegs(player.x, player.z) : []) if (sg.bridge && sg.y0 != null) {
      const ax = sg.x1 - sg.x0, az = sg.z1 - sg.z0, l2 = ax * ax + az * az || 1, u = Math.max(0, Math.min(1, ((player.x - sg.x0) * ax + (player.z - sg.z0) * az) / l2));
      const d = Math.hypot(player.x - sg.x0 - ax * u, player.z - sg.z0 - az * u), y = sg.y0 + (sg.y1 - sg.y0) * u;
      if (d < sg.hw + 1 && y > py + 3 && y < py + 14) { k = 1; break; }
    }
  } catch { }
  return (W.enc = k);
}
BS('40 tyre marks, smoke, dust and spray');
// ---------- tyre marks, smoke, dust and spray (skids.js) ----------
let tyres = null; try { tyres = new TyreFX(scene); } catch (e) { console.warn('[overpass] tyre effects off:', e); }
// burnouts: a message when you start one, and +25 for every full donut
function burnScore(dt) {
  const p = player;
  if (!p.burnout) { if (W.burnOn) { W.burnOn = false; if (W.burnSpins >= 1) hudMsg(`${W.burnSpins} DONUT${W.burnSpins > 1 ? 'S' : ''} · +${W.burnSpins * 25}`, 1400); } return; }
  if (!W.burnOn) { W.burnOn = true; W.burnYaw = 0; W.burnSpins = 0; hudMsg(W.onWater ? 'BURNOUT · MAKING WAVES' : 'BURNOUT!', 900); }
  W.burnYaw += (p.yawRate || 0) * dt;
  if (Math.abs(W.burnYaw) >= Math.PI * 2) { W.burnYaw -= Math.sign(W.burnYaw) * Math.PI * 2; W.burnSpins++; hudMsg(`DONUT ×${W.burnSpins}`, 700); }
}
function tyreStep(dt) {
  if (!tyres || dt <= 0 || ride?.riding) return;
  try {
    const p = player, inp = p.input, sp = Math.abs(p.speed);
    // how hard the tyres are working: sliding sideways, locking up under hard braking, or spinning away from a standstill
    let slide = Math.max(0, Math.min(1, (p.slip - 3) / 7));
    if (inp.handbrake && sp > 5) slide = Math.max(slide, 0.7);
    if (inp.brake > 0.75 && sp > 14) slide = Math.max(slide, 0.45);
    if (inp.throttle > 0.9 && sp < 9 && sp > 0.5 && (p.prevAccel || 0) > 12) slide = Math.max(slide, 0.5);
    const story = mode === 'story' && track, ground = story ? (x, z) => track.heightAt(x, z) : (x, z) => world.heightAt(x, z);
    const sand = story ? track.theme.props === 'cacti' : false;
    if (p.burnout) slide = 1;
    tyres.update(dt, p, { ground, slide, burn: p.burnout ? p.burnRev || 0.3 : 0, offroad: !!p.offroad, sand, wet: mode === 'world' ? (W.wetK || 0) : 0, onWater: !!W.onWater, air: !!(p.air || p.fly), low: S.quality === 'low' });
    burnScore(dt);
  } catch (e) { if (!W.tyreFail) { W.tyreFail = true; console.error('[overpass] tyre effects:', e); } }
}
function clearMode() {
  W.storyHub = false; W.hubBrief = false; for (const id of [...raceMarks.keys()]) dropGate(id); try { hubUi(false); } catch { }
  try { fed && fed.clear(); } catch { }
  endSink(); player.y = 0; player.vy = 0; player.pitch = player.roll = 0; player.air = false;
  if (race) { race.dispose(); race = null; }
  if (attract) { attract.dispose(); attract = null; }
  if (track) { track.dispose(scene); track = null; }
  world.setVisible(false); world.clear(); world.mw = null; if (modelWorld) { modelWorld.dispose(); modelWorld = null; } W.modelMap = null;
  W.orbs.forEach(o => scene.remove(o.mesh)); W.orbs = [];
  resetStolen(); clearTraffic(); police.clear(); clearPedestrians(); spray.clear(); wake.clear(); foam && foam.clear(); lens && lens.clear(); try { iceCut && iceCut.clear(); } catch { } boats.clear(); buoys.clear(); deer && deer.clear(); birds && birds.clear(); squirrels && squirrels.clear(); mail && mail.clear(); seaLife && seaLife.clear(); seaMines && seaMines.clear(); W.minesDirty = true; W.onWater = W.wasWet = false;
  for (const r of W.remotes.values()) scene.remove(r.car.mesh); W.remotes.clear();
  if (!player.mesh.parent) scene.add(player.mesh);
  ground.visible = true; paused = false; $('#pause').hidden = true; try { tyres && tyres.clear(); } catch { }
  if (W.photo) { W.photo = null; document.body.classList.remove('photo'); $('#photoUi').hidden = true; player.mesh.visible = true; }
  hideLoading(); W.mpMap = null; if (W.dive) endDive(true);
}
function startMenu() {
  clearMode(); mode = 'menu';
  ride?.reset();
  if (net.active) net.leave();
  const lv = LEVELS[0]; track = new Track(lv, scene, S.quality); applyEnv(track.theme, 150, 1400); storyScene();
  attract = new Race(track, { ...lv, rivals: 2, laps: 99, skill: 0.85 }, player, scene);
  attract.started = true; attract.countdown = 0; attract.player.ai = true; attract.player.lane = 0; attract.player.skill = 0.8;
  player.maxSpeed = 40; player.infBoost = false; attract.onHit = null;
  $('#hud').hidden = true; show('menu');
}
// story tracks have their own landscape now: hide the flat ground plane, fresh grass for the new track, lit windows at night
let storyGrass = null;
function storyScene() {
  ground.visible = !(track && track.land);
  try { if (track && track.land && GRS.GrassField && /pines|palms/.test(track.land.kind) && track.land.kind !== 'snowpines') { if (!storyGrass) storyGrass = new GRS.GrassField(scene, track.land.grassWorld()); else storyGrass.world = track.land.grassWorld(); storyGrass.clear(); storyGrass.on = true; } else if (storyGrass) { storyGrass.clear(); storyGrass.on = false; } } catch (e) { console.error('[overpass] story grass off:', e); storyGrass = null; }
  try { setWindowGlow(track && track.theme.night ? 1 : 0); } catch { }
}
function startStory(lv) {
  clearMode(); mode = 'story'; level = lv; player.maxSpeed = 52; player.boost = 1; player.infBoost = false;
  track = new Track(lv, scene, S.quality); applyEnv(track.theme, track.theme.night ? 140 : 220, track.theme.night ? 750 : (track.theme.props === 'snowpines' ? 1900 : 1500)); storyScene();
  race = new Race(track, lv, player, scene, S.storyDiff || 'normal');
  race.racers.forEach(r => r.car.mesh.traverse(o => { if (o.isMesh) o.castShadow = true; }));
  race.onHit = p => { Audio.thud(p / 8); camShake = Math.min(0.6, p * 0.03); };
  race.onLap = r => {
    Audio.chime(2); const left = lv.laps - r.lap; if (left === 1) hudMsg('FINAL LAP'); else if (left > 1) hudMsg(`LAP ${r.lap + 1}`);
    // the lap time, big in the middle of the screen (with a BEST tag on a personal best)
    const el = $('#lapPop'); $('#lapPopL').textContent = `LAP ${r.lap}`; $('#lapPopT').textContent = fmt(r.lastLap); $('#lapPopB').hidden = !(r.lastLap <= r.bestLap && r.lap > 1);
    el.hidden = false; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; clearTimeout(W.lapPopT); W.lapPopT = setTimeout(() => { el.hidden = true; }, 2700);
  };
  W.lastPos = 0;
  finishTimer = 0; lastCount = -1; goTimer = 0;
  setHud('story'); show('none');
  const f = [Math.sin(player.yaw), Math.cos(player.yaw)];
  camera.position.set(player.x + f[0] * 18 + 10, 9, player.z + f[1] * 18);
}
function startWorld(lat, lon, name = '') {
  try { garage && garage.setSlot && garage.setSlot(W.storyNext ? 'story' : 'world'); } catch (e) { console.warn('[overpass] garage slot', e); } W.storyNext = false;
  ride?.reset();
  clearMode(); mode = 'world'; player.maxSpeed = 46; player.boost = 1; W.poiT = new Map();
  applyEnv(WORLD_ENV, 140, 620); ground.visible = false;
  world.setVisible(true); world.setOrigin(lat, lon); W.originName = name; try { grass.clear(); } catch { }
  clearGps(false); player.fly = null;
  try { scrapbook && scrapbook.reset(); } catch { } try { fed && fed.clear(); } catch { }
  W.score = 0; W.dist = 0; W.combo = 0; player.hp = HP_MAX; W.wreck = 0; hurtFlash = 0; player.fuel = 1; player.power = 1; W.fuelWarn = 0; W.canT = 0;
  setHud('world'); beginSpawn(); show('none');
}
function beginSpawn() {
  endSink(); resetStolen(); clearTraffic(); police.clear(); clearPedestrians(); spray.clear(); wake.clear(); foam && foam.clear(); lens && lens.clear(); boats.clear(); buoys.clear(); deer && deer.clear(); birds && birds.clear(); squirrels && squirrels.clear(); mail && mail.clear(); seaLife && seaLife.clear(); seaMines && seaMines.clear(); W.minesDirty = true;
  W.spawning = true; W.spawnT = 0; player.place(0, 0, 0, 0); player.pitch = player.roll = 0; player.vx = player.vz = 0;
  W.orbs.forEach(o => scene.remove(o.mesh)); W.orbs = [];
  $('#wLoading').hidden = false; $('#wLoadTxt').textContent = 'Loading streets from OpenStreetMap…';
  showLoading('LOADING WORLD DRIVE', W.originName || 'Somewhere on Earth', 'Streets, buildings and terrain from OpenStreetMap');
  camera.position.set(30, 60, 30);
}
world.onStatus = s => { if (W.spawning && s) $('#wLoadTxt').textContent = s; };
function setHud(kind) {
  $('#hud').hidden = false; $('#hud').classList.toggle('hud-world', kind === 'world');
  $('#hPos').hidden = $('#hLap').hidden = kind !== 'story';
  $('#hScore').hidden = $('#hDist').hidden = kind !== 'world'; $('#hStreet').hidden = true; W.street = ''; W.streetOff = 0;
  $('#wrong').hidden = true; $('#wLoading').hidden = true; $('#countdown').textContent = ''; $('#bridgeBtn').hidden = kind !== 'world';
  $('#hUnit').textContent = S.units === 'kmh' ? 'km/h' : 'mph';
  updateNitroHud(kind);
  updateMpBadge();
}

BS('41 Story mode');
// ---------- Story mode: Michigan ----------
// Story mode is an open Michigan now. You start in Lansing (or wherever you last were) with the real map all around, and the twelve
// races are scattered across the state at real places: each one has a start gate on a road there, with a tall light beam you can see
// from a long way off (gold = open, grey = locked, green = won). Drive into a gate to see the race and start it; afterwards you're
// back in Michigan where you left. The 🏁 button lists every race with a map of the state: GPS to one, or travel straight there.
const HUB_KEY = 'osm.story.pos', raceMarks = new Map();
function hubPos() { try { const j = JSON.parse(localStorage.getItem(HUB_KEY) || 'null'); if (j && Number.isFinite(j.lat) && Number.isFinite(j.lon)) return j; } catch { } return null; }
function saveHub() { if (!W.storyHub || mode !== 'world' || W.spawning) return; try { const [lat, lon] = world.unproj(player.x, player.z); localStorage.setItem(HUB_KEY, JSON.stringify({ lat, lon })); } catch { } }
// Story multiplayer (Settings, or the 🏁 panel): on, Story works with friends exactly like World Drive (host from the Friends app;
// whoever joins lands in your Michigan, gates and all); off, Story is solo: any session is left on the way in, and you can't host or join.
function storyMpChanged() {
  try { saveSettings(); } catch { }
  if (!S.storyMp && W.storyHub && net.active) { net.leave(); updateMpBadge(); renderMpTab(); toast('Story multiplayer off · left the session', 3000); }
  else toast(S.storyMp ? 'Story multiplayer on · host or join from the Friends app' : 'Story multiplayer off', 2600);
}
function startMichigan(at) {
  const p = at || hubPos() || MICHIGAN_START; W.storyNext = true;
  if (!S.storyMp && net.active) { try { net.leave(); updateMpBadge(); renderMpTab(); } catch { } toast('Story is solo (Story multiplayer is off in Settings) · left the session', 3500); }
  startWorld(p.lat, p.lon, p.name || 'Michigan');
  W.storyHub = true; W.hubT = 0; W.hubArmAt = performance.now() + 5000; hubUi(true); try { updateMpBadge(); } catch { }
  setTimeout(() => { if (W.storyHub) hudMsg(`MICHIGAN · ${LEVELS.length} RACES ACROSS THE STATE · 🏁 TO SEE THEM`, 3600); }, 2500);
}
const raceState = i => progress.best[i] && progress.best[i].place <= (LEVELS[i].goal || 3) ? 'won' : i < progress.unlocked ? 'open' : 'locked';
function gateTexture(lv, i, st) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 192; const x = c.getContext('2d');
  for (let k = 0; k < 64; k++) { x.fillStyle = (k + (k >> 5)) % 2 ? '#111' : '#f4f4f4'; x.fillRect((k % 32) * 32, k < 32 ? 0 : 160, 32, 32); }
  x.fillStyle = st === 'locked' ? '#3a3d44' : st === 'won' ? '#1f7a4a' : '#141b33'; x.fillRect(0, 32, 1024, 128);
  x.fillStyle = st === 'locked' ? '#9aa0a8' : '#ffd25a'; x.font = '900 46px Satoshi, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(`RACE ${i + 1}${st === 'locked' ? ' · LOCKED' : st === 'won' ? ' · WON' : ''}`, 512, 72); x.fillStyle = '#fff'; x.font = '800 54px Satoshi, Arial, sans-serif'; x.fillText(lv.name.toUpperCase(), 512, 126, 980);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function buildGate(lv, i) {
  const st = raceState(i), g = new THREE.Group(), col = st === 'locked' ? '#8a9099' : st === 'won' ? '#3ddc84' : '#ffc531';
  const dark = new THREE.MeshStandardMaterial({ color: '#1a1c22', roughness: 0.6 }), tex = gateTexture(lv, i, st);
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.6, 7.5, 0.6), dark); p.position.set(s * 6.6, 3.75, 0); p.castShadow = true; g.add(p); const l = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.3, 0.7), new THREE.MeshBasicMaterial({ color: col })); l.position.set(s * 6.6, 7.6, 0); g.add(l); }
  const ban = new THREE.Mesh(new THREE.PlaneGeometry(13.8, 2.6), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })); ban.position.y = 6.2; g.add(ban);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 220, 12, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  beam.position.y = 110; g.add(beam);
  const ring = new THREE.Mesh(new THREE.RingGeometry(6.2, 7.0, 40), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.25; g.add(ring);
  g.userData.st = st; return g;
}
function dropGate(id) { const m = raceMarks.get(id); if (!m) return; scene.remove(m.g); m.g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); raceMarks.delete(id); }
function hubStep(dt) {
  if (!W.storyHub || mode !== 'world') return;
  if ((W.hubSave = (W.hubSave || 0) - dt) <= 0) { W.hubSave = 5; saveHub(); }
  if ((W.hubT -= dt) <= 0) { // gates near you: make, snap onto the road, retire far ones
    W.hubT = 2;
    LEVELS.forEach((lv, i) => {
      const [x, z] = world.proj(lv.lat, lv.lon), d = Math.hypot(x - player.x, z - player.z); let m = raceMarks.get(i);
      if (d > 9000) { if (m) dropGate(i); return; }
      if (m && m.g.userData.st !== raceState(i)) { dropGate(i); m = null; }
      if (!m) { m = { g: buildGate(lv, i), x, z, snapped: false, armed: false }; scene.add(m.g); raceMarks.set(i, m); m.g.position.set(x, world.heightAt(x, z), z); }
      if (!m.snapped && d < 2500) { const nr = world.nearRoad && world.nearRoad(x, z, 18); if (nr && nr.d < 420) { const ex = nr.seg.x1 - nr.seg.x0, ez = nr.seg.z1 - nr.seg.z0; m.x = nr.px; m.z = nr.pz; m.g.rotation.y = Math.atan2(ex, ez); m.snapped = true; } }
      const gy = world.groundY(m.x, m.z, (player.y || 0) + 3); m.g.position.set(m.x, Number.isFinite(gy) ? gy : world.heightAt(m.x, m.z), m.z);
    });
  }
  // drive into a gate
  if (foot || W.spawning || performance.now() < (W.hubArmAt || 0)) return;
  for (const [i, m] of raceMarks) {
    const d = Math.hypot(player.x - m.x, player.z - m.z);
    if (d > 22) { m.armed = true; continue; }
    if (!m.armed || d > 7.5) continue;
    if (Math.abs(player.speed || 0) > 16) { if (!m.slowT || performance.now() - m.slowT > 2000) { m.slowT = performance.now(); hudMsg('SLOW DOWN TO ENTER THE RACE', 1200); } continue; }
    m.armed = false;
    const st = raceState(i);
    if (st === 'locked') { hudMsg(`🔒 RACE ${i + 1} · WIN RACE ${progress.unlocked} FIRST (${LEVELS[progress.unlocked - 1].name.toUpperCase()})`, 2800); try { Audio.beep(false); } catch { } continue; }
    try { Audio.chime(4); } catch { } openBrief(i); return;
  }
}
// the races list: a map of Michigan with every race, and GPS / travel buttons
const MI_LOWER = [[41.76, -86.82], [41.7, -84.8], [41.73, -83.45], [42.05, -83.15], [42.35, -82.95], [42.47, -82.87], [42.99, -82.42], [43.7, -82.6], [44.05, -83.0], [43.6, -83.85], [43.65, -83.9], [44.0, -83.6], [44.27, -83.48], [45.06, -83.4], [45.4, -83.8], [45.78, -84.73], [45.4, -85.1], [45.2, -85.5], [44.8, -85.6], [45.2, -85.62], [44.9, -86.05], [44.63, -86.25], [43.95, -86.45], [43.23, -86.33], [43.06, -86.24], [42.78, -86.21], [42.4, -86.28], [42.1, -86.48]];
const MI_UPPER = [[45.87, -84.73], [45.97, -84.0], [46.0, -83.45], [46.5, -84.35], [46.77, -84.96], [46.67, -85.98], [46.42, -86.65], [46.55, -87.38], [46.82, -87.73], [46.95, -88.4], [47.47, -87.88], [47.4, -88.15], [47.12, -88.57], [46.95, -88.9], [46.87, -89.32], [46.57, -90.42], [46.0, -88.9], [45.8, -88.05], [45.1, -87.6], [45.75, -87.06], [45.95, -86.25], [46.05, -85.4], [45.9, -84.75]];
function drawMichigan(cv) {
  const x = cv.getContext('2d'), W2 = cv.width, H2 = cv.height, la0 = 41.5, la1 = 47.7, lo0 = -90.6, lo1 = -82.2;
  const P = (la, lo) => [(lo - lo0) / (lo1 - lo0) * W2, (la1 - la) / (la1 - la0) * H2 * 1.0];
  x.fillStyle = '#16284a'; x.fillRect(0, 0, W2, H2);
  for (const poly of [MI_LOWER, MI_UPPER]) { x.beginPath(); poly.forEach(([la, lo], k) => { const [px, py] = P(la, lo); k ? x.lineTo(px, py) : x.moveTo(px, py); }); x.closePath(); x.fillStyle = '#3f6b3a'; x.fill(); x.strokeStyle = '#9fc98f'; x.lineWidth = 2; x.stroke(); }
  LEVELS.forEach((lv, i) => { const [px, py] = P(lv.lat, lv.lon), st = raceState(i); x.beginPath(); x.arc(px, py, 9, 0, 6.283); x.fillStyle = st === 'locked' ? '#8a9099' : st === 'won' ? '#3ddc84' : '#ffc531'; x.fill(); x.strokeStyle = '#111'; x.lineWidth = 2; x.stroke(); x.fillStyle = '#111'; x.font = '800 11px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(i + 1), px, py + 0.5); });
  try { const [la, lo] = world.unproj(player.x, player.z), [px, py] = P(la, lo); x.beginPath(); x.arc(px, py, 7, 0, 6.283); x.fillStyle = '#ff3b6b'; x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 2.5; x.stroke(); } catch { }
}
function hubUi(on) {
  let b = $('#hubBtn'), p = $('#hubPanel');
  if (!b) {
    b = document.createElement('button'); b.id = 'hubBtn'; b.className = 'hub-btn'; b.textContent = '🏁'; b.title = 'Races'; document.body.appendChild(b);
    p = document.createElement('div'); p.id = 'hubPanel'; p.className = 'hub-panel'; p.hidden = true; document.body.appendChild(p);
    b.onclick = e => { e.stopPropagation(); try { Audio.click(); } catch { } if (p.hidden) hubPanel(); else p.hidden = true; };
  }
  b.hidden = !on; if (!on) p.hidden = true;
}
function hubPanel() {
  const p = $('#hubPanel'), here = world.unproj(player.x, player.z), km = (a, b) => { const dl = (a[0] - b[0]) * 111.2, dn = (a[1] - b[1]) * 111.2 * Math.cos(a[0] * Math.PI / 180); return Math.hypot(dl, dn); };
  const dist = k => S.units === 'kmh' ? (k < 10 ? k.toFixed(1) : Math.round(k)) + ' km' : (k / 1.609 < 10 ? (k / 1.609).toFixed(1) : Math.round(k / 1.609)) + ' mi';
  const won = LEVELS.filter((_, i) => raceState(i) === 'won').length;
  p.innerHTML = `<div class="hub-head"><b>Michigan</b><span>${won} of ${LEVELS.length} races won</span><button data-hx>✕</button></div><div class="hub-mp"><span>👥 Multiplayer${net.active ? ` · ${net.role === 'host' ? 'hosting' : 'joined'} ${escapeHtml(net.code || '')}` : ''}</span><button class="toggle" data-hmp aria-pressed="${!!S.storyMp}" aria-label="Story multiplayer"></button></div><canvas width="340" height="330"></canvas><div class="hub-list">${LEVELS.map((lv, i) => {
    const st = raceState(i), d = km(here, [lv.lat, lv.lon]), best = progress.best[i];
    return `<div class="hub-row ${st}"><span class="n">${i + 1}</span><div class="t"><b>${escapeHtml(lv.name)}</b><small>${escapeHtml(lv.place)} · ${dist(d)}${best ? ` · best P${best.place}` : ''}${st === 'locked' ? ' · 🔒 locked' : ''}</small></div>`
      + `<button data-hgps="${i}">GPS</button><button data-hgo="${i}">Travel</button></div>`;
  }).join('')}</div><p class="hub-note">Drive into a race's gate to start it. Travel takes you straight there.</p>`;
  drawMichigan(p.querySelector('canvas')); p.hidden = false;
  p.querySelector('[data-hx]').onclick = () => { p.hidden = true; };
  p.querySelector('[data-hmp]').onclick = () => { S.storyMp = !S.storyMp; try { Audio.click(); } catch { } storyMpChanged(); hubPanel(); };
  p.querySelectorAll('[data-hgps]').forEach(b => b.onclick = () => { const lv = LEVELS[+b.dataset.hgps]; setGps([lv.lat, lv.lon], `Race ${+b.dataset.hgps + 1}: ${lv.name}`); p.hidden = true; hudMsg(`GPS · RACE ${+b.dataset.hgps + 1} · ${lv.name.toUpperCase()}`, 2200); });
  p.querySelectorAll('[data-hgo]').forEach(b => b.onclick = () => { const i = +b.dataset.hgo, lv = LEVELS[i]; p.hidden = true; startMichigan({ lat: lv.lat, lon: lv.lon, name: lv.place }); });
}
BS('42 results');
// ---------- results ----------
function showResults() {
  if (level.custom) return showCustomResults();
  const r = race.player, place = r.place || r.pos || race.racers.length, goal = level.goal || 3, won = place <= goal, idx = level.id;
  const prev = progress.best[idx]; if (!prev || place < prev.place || (place === prev.place && r.finishTime < prev.time)) progress.best[idx] = { place, time: r.finishTime };
  if (won && progress.unlocked < idx + 2) progress.unlocked = Math.min(LEVELS.length, idx + 2);
  saveProgress();
  const last = idx === LEVELS.length - 1;
  $('#rEyebrow').textContent = `${level.name} · ${level.place}`;
  $('#rTitle').textContent = won ? (last ? 'Story mode complete' : place === 1 ? 'Victory' : `Podium — P${place}`) : `P${place} — not enough`;
  const lead = race.ranked[0], gap = lead && lead !== r && lead.finished && r.finished ? ` · ${(r.finishTime - lead.finishTime).toFixed(1)} s behind the winner` : '';
  const stat = `Race time ${fmt(r.finishTime)} · best lap ${fmt(r.bestLap)}${gap}.`;
  $('#rSub').textContent = won ? (last ? `${stat} Every race won. Try Hard rivals for a tougher run.` : `${stat} Next race unlocked.`) : `${stat} You need ${goal === 1 ? 'first place' : 'a top-3 finish'} to move on.`;
  const rows = race.ranked.map((o, i) => `<li class="${o === r ? 'me' : ''}"><span class="p">${i + 1}</span>${o === r ? avatarHtml(S.avatar, S.name || 'You', o.car.mesh.userData.paint.color.getStyle(), 22) : `<i class="dot" style="background:${o.car.mesh.userData.paint.color.getStyle()}"></i>`}<span class="n">${o === r && S.name ? escapeHtml(S.name) : o.name}</span><span class="t">${o.finished ? fmt(o.finishTime) : 'running'}</span></li>`).join('');
  $('#rTable').innerHTML = rows;
  $('#rNext').hidden = !won || last; $('#rNext').textContent = 'Go to the next race'; $('#rLevels').textContent = 'Back to Michigan';
  $('#hud').hidden = true; show('results');
  won ? Audio.chime(5) : Audio.beep(false);
}
// results for a custom track: just the race, no story progress
function showCustomResults() {
  $('#rLevels').textContent = 'Maps';
  const r = race.player, place = r.place || r.pos || race.racers.length, n = race.racers.length;
  $('#rEyebrow').textContent = `${level.name} · ${level.place} · custom track`;
  $('#rTitle').textContent = n === 1 ? 'Finished' : place === 1 ? 'Victory' : `P${place} of ${n}`;
  const lead = race.ranked[0], gap = lead && lead !== r && lead.finished && r.finished ? ` · ${(r.finishTime - lead.finishTime).toFixed(1)} s behind the winner` : '';
  $('#rSub').textContent = `Race time ${fmt(r.finishTime)} · best lap ${fmt(r.bestLap)}${gap}.`;
  $('#rTable').innerHTML = race.ranked.map((o, i) => `<li class="${o === r ? 'me' : ''}"><span class="p">${i + 1}</span>${escapeHtml(o.name)}<span class="t">${o.finished ? fmt(o.finishTime) : '—'}</span></li>`).join('');
  $('#rNext').hidden = false; $('#rNext').textContent = 'Edit track';
  $('#hud').hidden = true; show('results'); place === 1 ? Audio.chime(5) : Audio.chime(2);
}
$('#rRetry').onclick = () => startStoryLoading(level);
$('#rLevels').onclick = () => { const c = level && level.custom; if (!c) { startMichigan(); return; } startMenu(); show('maps'); };
$('#rNext').onclick = () => { if (level && level.custom) { const m = loadMaps().find(x => x.id === level.map.id) || level.map; startMenu(); openEditor(m); return; } const nx = LEVELS[level.id + 1]; if (nx) startMichigan({ lat: nx.lat, lon: nx.lon, name: nx.place }); };

BS('43 car health & damage');
// ---------- car health & damage ----------
const HP_MAX = 100; player.hp = HP_MAX;
const invincible = () => S.infHealth || (net.role === 'guest' && net.hostInv);
let hurtFlash = 0, hurtCd = 0;
function hurt(amount) {
  if (mode !== 'world' || W.spawning || paused || W.wreck > 0 || amount < 0.5 || ride?.riding) return;
  if (invincible()) { hurtFlash = Math.max(hurtFlash, 0.15); return; }
  if (hurtCd > 0) return; hurtCd = 0.25; amount *= (player.stats && player.stats.armor) || 1; // armoured custom frame
  player.hp = Math.max(0, (player.hp ?? HP_MAX) - amount);
  hurtFlash = Math.max(hurtFlash, Math.min(0.9, amount / 30));
  if (player.hp <= 0) wreckCar();
  else if (amount >= 14) hudMsg(player.hp < 25 ? 'CAR IS SMOKING — BE CAREFUL' : 'HEAVY DAMAGE', 900);
}
// flew or drove into a bird: a thump, feathers everywhere, a little damage (more the faster you hit it)
function birdHit(h) {
  hurt(Math.min(30, 3 + h.speed * 0.32)); camShake = Math.max(camShake, Math.min(0.35, 0.08 + h.speed / 120));
  try { Audio.birdStrike && Audio.birdStrike(1); } catch { } try { if (vr.presenting) vr.pulse(0.6, 90); } catch { }
  hudMsg(h.kind === 'gull' ? 'GULL STRIKE!' : 'BIRD STRIKE!', 1100);
}
// sea life: a kill (shot or rammed) scores for sharks, whales and squid; dolphins, seals and penguins earn nothing
function seaKill(r) {
  if (r.pts > 0) { W.score += r.pts; hudMsg(`${r.name} · +${r.pts}`, 1300); try { Audio.chime(3); } catch { } }
  else hudMsg(`${r.name}… no points for that`, 1600);
}
function seaEvent(e) {
  if (e.bite) { hurt(e.bite); camShake = Math.max(camShake, 0.3); hudMsg('SHARK BITE!', 1100); try { Audio.thud(0.6); if (vr.presenting) vr.pulse(0.8, 150); } catch { } }
  if (e.bump) { hurt(Math.min(30, 4 + e.bump * 1.1)); camShake = Math.max(camShake, Math.min(0.5, 0.15 + e.bump / 30)); try { Audio.thud(Math.min(1.5, 0.4 + e.bump / 15)); } catch { } if (W.dive) W.dive.sp *= -0.3; else { player.vx *= 0.5; player.vz *= 0.5; } hudMsg(e.kind === 'whale' ? 'YOU HIT A WHALE!' : e.kind === 'giant' ? 'GIANT SQUID!' : 'SHARK!', 1100); }
  if (e.ram) { try { Audio.squish && Audio.squish(0.8); } catch { } seaKill(e.ram); }
}
// ran over a squirrel: no damage, just a squish
function squirrelHit(h) {
  try { Audio.squish && Audio.squish(1); } catch { } try { if (vr.presenting) vr.pulse(0.2, 40); } catch { }
  W.sqN = (W.sqN || 0) + 1; hudMsg(W.sqN > 1 ? `SQUIRREL! · ${W.sqN} flattened` : 'SQUIRREL!', 1000);
}
// hit a deer: they're heavy, so it hurts the car and knocks some speed off
function deerHit(h) {
  hurt(Math.min(28, 6 + h.speed * 0.55)); camShake = Math.max(camShake, Math.min(0.5, 0.15 + h.speed / 60));
  const k = Math.max(0.6, 1 - h.speed / 90); player.vx *= k; player.vz *= k;
  try { Audio.thud(Math.min(1, 0.5 + h.speed / 40)); } catch { } hudMsg('HIT A DEER!', 1200);
}
// crash into something solid at `speed` m/s; share lets the rammer take less than the rammed (car vs car)
function crashDamage(speed, share = 1, mult = 1) { if (speed > 5) hurt(Math.min(45, (speed - 5) * 1.1) * share * mult); }
// coming down into water (from a jump, a flight or a free fall): no crunch like landing on the road. The car punches in under the
// surface by up to a couple of metres depending how hard it hit, the water drags the speed off, then buoyancy shoves it back up,
// it overshoots a little and settles bobbing (W.plunge is a damped spring on the ride height, stepped in terrainStep)
function waterHit(impact) {
  const p = player; if (!(waterOK() && world.inWater(p.x, p.z)) || W.dive) return false;
  const k = Math.max(0, impact);
  const hk = hoverOn() ? 0.25 : 1; // a hover car's cushion of air stops it ploughing in
  W.plunge = { x: (W.plunge && W.plunge.x) || 0, v: -Math.min(11, 1 + k * 0.5) * hk, pitch: Math.min(0.35, k * 0.015) * hk };
  W.landSplash = Math.max(W.landSplash || 0, k);
  const drag = Math.max(0.55, 1 - k * 0.02); p.vx *= drag; p.vz *= drag;
  try { if (k <= 5.6) Audio.wash && Audio.wash(Math.min(1, k / 14)); } catch { } // (a big one gets the full splash from the landing splash below)
  camShake = Math.max(camShake, Math.min(0.45, k * 0.025)); if (vr.presenting) vr.pulse(Math.min(1, k / 20), 140);
  return true;
}
function plungeStep(p, dt) {
  const P = W.plunge; if (!P) return;
  if (!W.onWater || p.air || p.fly) { W.plunge = null; return; }
  const n = Math.max(1, Math.ceil(dt / 0.01)), h = dt / n;
  for (let i = 0; i < n; i++) { const a = -24 * P.x - 5.2 * P.v - (P.x < -0.2 ? 3 : 0) * P.v; P.v += a * h; P.x += P.v * h; }
  // deep under: the water drags hard; bursting back up throws a ring of spray
  if (P.x < -0.5) { const d = Math.exp(-dt * 1.4 * Math.min(2, -P.x)); p.vx *= d; p.vz *= d; }
  if (!P.up && P.v > 2.5 && P.x > -0.35) { P.up = true; try { spray.burst({ x: p.x, z: p.z, speed: 6 + P.v * 4, vx: p.vx, vz: p.vz }, world.heightAt(p.x, p.z) - 0.25); } catch { } }
  P.pitch *= Math.exp(-dt * 2.5);
  p.y += P.x; p.pitch = (p.pitch || 0) - P.pitch * Math.max(0, -P.x) * 1.6;
  if (Math.abs(P.x) < 0.01 && Math.abs(P.v) < 0.05) W.plunge = null;
}
function fallDamage(impact, pitch = 0) { if (impact > 14 || pitch < -0.55) hurt(Math.min(40, Math.max(0, impact - 14) * 1.8 + (pitch < -0.55 ? 10 : 0))); }
function wreckCar() {
  if (W.wreck > 0) return;
  W.wreck = 3; W.combo = 0; camShake = 0.7; Audio.thud(3);
  try { Audio.boom && Audio.boom(1.8, 1); wfx && wfx.boom(new THREE.Vector3(player.x, (player.y || 0) + 1, player.z), 5); } catch { }
  const wanted = police.stars > 0; if (wanted) police.reset();
  const fine = mode === 'world' && S.policePenalty ? Math.min(W.score, 1000) : 0; W.score -= fine;
  hudMsg((wanted ? 'WASTED' : 'WRECKED') + (fine ? ` · −${fine.toLocaleString()}` : ''), 2800);
  if (autoDrive) setAutoDrive(false, true);
}
function updateHealth(dt) {
  try { setDamage(player, mode === 'world' ? (W.wreck > 0 ? 1 : 1 - (player.hp ?? HP_MAX) / HP_MAX) : 0); } catch (e) { if (!W.dmgFail) { W.dmgFail = true; console.warn('[overpass] damage look:', e); } }
  hurtCd -= dt; hurtFlash = Math.max(0, hurtFlash - dt * 1.6);
  if (mode !== 'world') W.wreck = 0;
  if (W.wreck > 0 && !paused) {
    W.wreck -= dt;
    if (W.wreck <= 0) { W.wreck = 0; player.hp = HP_MAX; resetCar(); hudMsg('CAR REPAIRED', 1400); Audio.chime(3); }
  }
  if (invincible()) player.hp = HP_MAX;
}
// smoke from the hood when badly damaged
const smoke = { parts: [], t: 0, geo: new THREE.SphereGeometry(0.5, 6, 5) };
function smokeStep(dt) {
  const hp = player.hp ?? HP_MAX, on = mode === 'world' && !W.spawning && !invincible() && hp < 40;
  if (on) {
    smoke.t -= dt;
    if (smoke.t <= 0 && smoke.parts.length < 28) {
      smoke.t = 0.05 + hp / 40 * 0.12 + (W.wreck > 0 ? -0.03 : 0);
      const fx = Math.sin(player.yaw), fz = Math.cos(player.yaw), m = new THREE.Mesh(smoke.geo, new THREE.MeshBasicMaterial({ color: W.wreck > 0 || hp < 15 ? '#222' : '#777', transparent: true, opacity: 0.55, depthWrite: false }));
      m.position.set(player.x + fx * 1.7 + (Math.random() - 0.5) * 0.6, (player.y || 0) + 1.1, player.z + fz * 1.7 + (Math.random() - 0.5) * 0.6); scene.add(m);
      smoke.parts.push({ m, age: 0, vx: player.vx * 0.5 + (Math.random() - 0.5) * 0.8, vz: player.vz * 0.5 + (Math.random() - 0.5) * 0.8 });
    }
  }
  for (let i = smoke.parts.length - 1; i >= 0; i--) {
    const q = smoke.parts[i]; q.age += dt; const k = q.age / 1.3;
    if (k >= 1) { scene.remove(q.m); q.m.material.dispose(); smoke.parts.splice(i, 1); continue; }
    q.m.position.x += q.vx * dt; q.m.position.z += q.vz * dt; q.m.position.y += dt * 2.2; q.m.scale.setScalar(0.5 + k * 2.2); q.m.material.opacity = 0.55 * (1 - k);
  }
}
function smokePuff(x, y, z, vx, vz, col) {
  if (smoke.parts.length >= 44) return;
  const m = new THREE.Mesh(smoke.geo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.55, depthWrite: false })); m.position.set(x, y, z); scene.add(m); smoke.parts.push({ m, age: 0, vx, vz });
}
function updateHealthHud() {
  const w = $('#hHpW'), on = mode === 'world'; if (w.hidden === on) w.hidden = !on;
  const f = on ? Math.max(0, Math.min(1, (player.hp ?? HP_MAX) / HP_MAX)) : 1, inf = invincible();
  $('#hHp').style.transform = `scaleX(${inf ? 1 : f})`; w.classList.toggle('inf', inf); w.classList.toggle('low', !inf && f < 0.25); w.classList.toggle('mid', !inf && f >= 0.25 && f < 0.5);
  $('#hurtFlash').style.opacity = hurtFlash > 0.01 ? String(Math.min(0.85, hurtFlash)) : '0';
}

BS('44 world');
// ---------- world: orbs, remotes ----------
const orbGeo = new THREE.OctahedronGeometry(1, 0), orbMat = new THREE.MeshStandardMaterial({ color: '#ffcf5a', emissive: '#ff9a2a', emissiveIntensity: 1.4, flatShading: true });
const ringGeo = new THREE.TorusGeometry(1.7, 0.08, 6, 24), ringMat = new THREE.MeshBasicMaterial({ color: '#ffe3a0', transparent: true, opacity: 0.7 });
function updateOrbs(dt, t) {
  const me = foot || player, reach = foot ? 2.4 : 3.6; // on foot you walk (or jump) through them yourself; the parked car doesn't collect
  for (let i = W.orbs.length - 1; i >= 0; i--) {
    const o = W.orbs[i]; o.mesh.position.y = (o.y || 0) + 1.6 + Math.sin(t * 2 + o.ph) * 0.3; o.mesh.rotation.y += dt * 1.6;
    const d = Math.hypot(o.x - me.x, o.z - me.z);
    if (d < reach) {
      scene.remove(o.mesh); W.orbs.splice(i, 1);
      W.combo = W.comboT > 0 ? W.combo + 1 : 1; W.comboT = 6;
      player.boost = Math.min(1, player.boost + 0.3); Audio.chime(Math.min(12, W.combo * 2)); hudMsg(W.combo > 1 ? `NITROUS  ×${W.combo}` : 'NITROUS', 900);
    } else if (d > 420) { scene.remove(o.mesh); W.orbs.splice(i, 1); }
  }
  W.comboT -= dt;
  if (W.orbs.length < 14 && Math.random() < dt * 3) {
    const [p] = world.randomRoadPoints(me.x, me.z, foot ? 120 : 260, 1), wy = null;
    if (p && !W.orbs.some(o => Math.hypot(o.x - p[0], o.z - p[1]) < 30)) {
      const m = new THREE.Group(); m.add(new THREE.Mesh(orbGeo, orbMat)); const ring = new THREE.Mesh(ringGeo, ringMat); m.add(ring);
      m.position.set(p[0], 1.6, p[1]); scene.add(m); W.orbs.push({ x: p[0], z: p[1], y: wy ?? world.groundY(p[0], p[1]), mesh: m, ph: Math.random() * 6 });
    }
  }
}
// positions travel as lat/lon: World Drive uses the real map; custom maps use a flat grid around 0,0 (same on every device)
function latLonToStory(lat, lon) { const lat0 = level.lat, lon0 = level.lon, c = Math.cos(lat0 * Math.PI / 180); return [(lon - lon0) * c * 111320, -(lat - lat0) * 110540]; }
const projLL = (lat, lon) => W.mpMap && mode === 'story' ? latLonToStory(lat, lon) : world.proj(lat, lon);
const groundAt = (x, z, y) => W.mpMap && mode === 'story' && track ? track.heightAt(x, z) : world.groundY(x, z, y);
function updateRemotes(dt) {
  if (W.mpMap && mode === 'story') { if (!track) return; } else if (!world.lat0) return;
  for (const [id, pl] of net.players) {
    if (pl.lat == null) continue;
    let r = W.remotes.get(id);
    if (!r) {
      const c = new Car(pl.color, modelById(String(pl.model).split('+')[0]).id); c.mesh.traverse(o => { if (o.isMesh) o.castShadow = true; }); scene.add(c.mesh);
      const [x, z] = projLL(pl.lat, pl.lon); r = { car: c, x, z, yaw: pl.yaw, color: pl.color, model: c.model, tagKey: null }; W.remotes.set(id, r); c.place(x, z, pl.yaw);
    }
    if (r.color !== pl.color) { setPaint(r.car.mesh, pl.color); r.color = pl.color; r.tagKey = null; }
    if (pl.model && r.model !== pl.model) { r.car.setModel(modelById(String(pl.model).split('+')[0]).id); r.car.mesh.traverse(o => { if (o.isMesh) o.castShadow = true; }); r.model = pl.model; }
    syncLooks(r.car, net.assets.get(id + '|glb'), net.assets.get(id + '|skin'), pl.color, false, net.lightsFor(id), net.assets.get(id + '|wh'));
    { const dl = net.driverFor(id), vp = pl.vp, walking = !!(vp && vp[0] === 2 && pl.fw), d = syncDriver(r.car.mesh, r.car.model, walking ? null : dl); try { petRemote(r, dl, id, dt); } catch { } if (d) { d.setParts(partsFor(id)); placeDriver(d, r.car.mesh, dl && dl.seat, ride?.riding?.id === id && (S.cam === 3 || vr.presenting)); if (vp && vp[0] === 1) poseVR(d, r.car.mesh, vp, r.vpS || (r.vpS = {}), dt); else if (d.steer === null) driverArms(d, 0); } try { walkerStep(r, id, walking ? dl : null, vp, pl.fw, dt); } catch (e) { if (!W.walkErr) { W.walkErr = 1; console.warn('[overpass] walker:', e); } } try { watchOnDriver(r.wSlot || (r.wSlot = {}), d, dl && dl.watch ? cleanWatchLook(dl.watch) : null, null); } catch { } }
    try { setFloaties(r.car.mesh, /\+f(\+|$)/.test(String(pl.model || ''))); setSubKit(r.car.mesh, /\+s$/.test(String(pl.model || ''))); } catch { }
    try { syncOrnaments(r.car.mesh, [0, 1, 2].map(i => validOrn(net.assets.get(id + '|o' + i))), dt); } catch { }
    try { WPN.syncWeapon && WPN.syncWeapon(r.car.mesh, net.weaponFor(id)); } catch { }
    const rhp = Math.round((pl.hp ?? 100) / 5) * 5, tk = pl.name + '|' + pl.color + '|' + (pl.av ? pl.av.length : 0) + '|' + rhp;
    if (r.tagKey !== tk && !r.tagBusy) {
      r.tagKey = tk; const apply = img => { const old = r.car.mesh.children.find(o => o.isSprite); if (old) { r.car.mesh.remove(old); old.material.map.dispose(); old.material.dispose(); } r.car.mesh.add(nameTag(pl.name, pl.color, img, rhp)); };
      if (pl.av && /^data:image\/(jpeg|png|webp);base64,/.test(pl.av)) { r.tagBusy = true; const im = new Image(); im.onload = () => { r.tagBusy = false; apply(im); }; im.onerror = () => { r.tagBusy = false; apply(null); }; im.src = pl.av; } else apply(null);
    }
    const [tx, tz] = projLL(pl.lat, pl.lon), age = (performance.now() - pl.t) / 1000;
    const f = [Math.sin(pl.yaw), Math.cos(pl.yaw)], ex = tx + f[0] * pl.speed * Math.min(age, 0.25), ez = tz + f[1] * pl.speed * Math.min(age, 0.25);
    const k = 1 - Math.exp(-dt * 10);
    if (Math.hypot(ex - r.x, ez - r.z) > 60) { r.x = ex; r.z = ez; } else { r.x += (ex - r.x) * k; r.z += (ez - r.z) * k; }
    let dy = pl.yaw - r.yaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; r.yaw += dy * k;
    r.car.x = r.x; r.car.z = r.z; r.car.yaw = r.yaw; r.alt = (r.alt || 0) + ((pl.h || 0) - (r.alt || 0)) * k; const gy = groundAt(r.x, r.z, r.alt > 1 ? null : r.car.y ?? null); r.car.y = gy + (r.alt < -0.5 ? r.alt : Math.max(0, r.alt)); // a friend's submarine can be below the surface
    r.car.pitch = pl.h > 0.5 ? (r.car.pitch || 0) + ((pl.pi || 0) - (r.car.pitch || 0)) * k : 0; r.car.roll = pl.h > 0.5 ? (r.car.roll || 0) + ((pl.ro || 0) - (r.car.roll || 0)) * k : 0; r.car.sync(dt, pl.speed, 0);
    r.car.mesh.visible = !pl.rd; // someone riding in another car isn't drawn separately
    // soft collision with player
    const dx = player.x - r.x, dz = player.z - r.z, d = Math.hypot(dx, dz);
    if (!pl.rd && !ride?.riding && (mode === 'world' || W.mpMap) && !paused && d < 3 && d > 0.01 && (player.y || 0) - (r.car.y || 0) < 1.55 && (player.y || 0) - (r.car.y || 0) > -2.5) {
      const nx = dx / d, nz = dz / d, rsp = pl.speed || 0, rvx = Math.sin(r.yaw) * rsp, rvz = Math.cos(r.yaw) * rsp;
      // closing speed between the two cars; whoever drives harder into the other takes less of the damage
      const closing = -((player.vx - rvx) * nx + (player.vz - rvz) * nz), a = Math.max(0, -(player.vx * nx + player.vz * nz)), b = Math.max(0, rvx * nx + rvz * nz);
      player.x += nx * (3 - d); player.z += nz * (3 - d); const hit = player.bump(nx, nz, 0.3); if (hit > 3) { Audio.thud(hit / 8); camShake = 0.3; }
      if (closing > 5) { crashDamage(closing, 0.35 + 0.65 * (a + b > 0.01 ? b / (a + b) : 0.5), 1.4); if (closing > 12) Audio.thud(Math.min(3, closing / 10)); }
      player.sync(0);
    }
  }
  for (const [id, r] of W.remotes) if (!net.players.has(id)) { scene.remove(r.car.mesh); W.remotes.delete(id); }
}
BS('45 terrain driving');
// ---------- terrain driving ----------
// guard rail hit: slide along it, lose a little speed; thud, shake and (lighter) damage only for real impacts
let railT = 0;
let ride = null, garage = null, remotesDone = false; // ride-along (see ride.js); created after the net events below
function railHit(car, rc) {
  car.x += rc.nx * rc.depth; car.z += rc.nz * rc.depth;
  const hit = car.bumpRail(rc.nx, rc.nz);
  if (hit > 3 && performance.now() - railT > 220) { railT = performance.now(); crashDamage(hit, 0.5); if (autoDrive) setAutoDrive(false, true); Audio.thud(hit / 8); camShake = Math.max(camShake, Math.min(0.5, hit * 0.03)); if (vr.presenting) vr.pulse(Math.min(1, hit / 15), 120); }
  car.sync(0);
}
const CAR_G = 16; // gravity on the car in m/s² (floatier than real life, so crests at speed launch you)
// the swell height at a point, faded out near the bank like the water surface does (the bank is ~10 m away where it's 1.4 m deep)
function swellAt(x, z) { try { const d = world.sinkDepth(x, z), f = Math.max(0, Math.min(1, (d - 0.12) / 1.3)); if (f <= 0) return 0; const f2 = f * f * (3 - 2 * f); return waveAt(x, z, f2).h; } catch { return 0; } }
function terrainStep(dt) {
  const p = player, fx = Math.sin(p.yaw), fz = Math.cos(p.yaw), rx = fz, rz = -fx, cy = p.y || 0;
  // on the water the car floats with its wheels and sills in the water (about 0.15 m below the surface: floating, not sinking) and rides the swell: each corner
  // samples the waves, so the car lifts, drops, pitches and rolls with them (waveAt, the same waves the water surface draws)
  const G = waterOK() ? (x, z) => world.inWater(x, z) ? world.heightAt(x, z) - 0.4 + swellAt(x, z) : world.groundY(x, z, cy) : (x, z) => world.groundY(x, z, cy);
  const hF = G(p.x + fx * 1.6, p.z + fz * 1.6), hB = G(p.x - fx * 1.6, p.z - fz * 1.6), hR = G(p.x + rx * 0.9, p.z + rz * 0.9), hL = G(p.x - rx * 0.9, p.z - rz * 0.9);
  const ground = (hF + hB + hR + hL) / 4, slopeF = (hF - hB) / 3.2, slopeR = (hR - hL) / 1.8;
  if (p.vy == null) p.vy = 0;
  if (p.air) {
    p.vy -= CAR_G * dt; p.y = cy + p.vy * dt;
    if (p.y <= ground) { const impact = -p.vy, wet = waterOK() && world.inWater(p.x, p.z); p.y = ground; p.air = false; p.vy = 0; p.gvy = null; p.lastVy = slopeF * (p.vx * fx + p.vz * fz); if (wet) waterHit(impact); if (impact > 6) { if (wet) { } else Audio.thud(Math.min(3, impact / 6)); camShake = Math.min(0.5, impact * 0.03); } if (!wet && !W.jumpSafe) fallDamage(impact); W.jumpSafe = false; } // landing on water: a splash, and it doesn't hurt
  } else {
    // how fast the road is carrying the car up or down: slope under the car times forward speed (smooth, unlike frame-to-frame height)
    const fwd = p.vx * fx + p.vz * fz, vySlope = Math.max(-25, Math.min(25, slopeF * fwd));
    p.lastVy = (p.lastVy || 0) + (vySlope - (p.lastVy || 0)) * Math.min(1, dt * 14);
    // the car carries its own up/down speed and only gravity pulls it back: when the ground drops away faster than that (over a crest,
    // off the top of a ramp, off a ledge) it floats up off the road and, once clear by a hand's width, it's properly airborne.
    // Same answer every time for the same hill and speed, at any frame rate.
    const vyc = (p.gvy == null ? p.lastVy : p.gvy) - CAR_G * dt, yn = cy + vyc * dt;
    if (yn <= ground || W.onWater || Math.abs(fwd) < 5) { p.y = ground; p.gvy = p.lastVy; }
    else if (yn - ground > 0.12) { p.air = true; p.vy = Math.min(18, vyc); p.y = yn; p.gvy = null; }
    else { p.y = yn; p.gvy = vyc; }
  }
  if (!p.air) {
    // gravity along the slope: uphill slows you, downhill speeds you up
    const a = -9.8 * slopeF / Math.sqrt(1 + slopeF * slopeF) * 0.85; p.vx += fx * a * dt; p.vz += fz * a * dt;
  }
  const tp = -Math.atan(slopeF), tr = Math.atan(slopeR), k = 1 - Math.exp(-dt * (p.air ? 2 : 12));
  p.pitch = (p.pitch || 0) + ((p.air ? tp * 0.5 : tp) - (p.pitch || 0)) * k; p.roll = (p.roll || 0) + (tr - (p.roll || 0)) * k;
  if (W.onWater && !p.air) { // riding the swell: buoyancy lags a touch behind the waves (smooth, not jittery), bow up on the plane, lean into turns
    const F = W.float || (W.float = { y: p.y, p: p.pitch || 0, r: p.roll || 0 });
    if (Math.abs(F.y - p.y) > 2) { F.y = p.y; F.p = p.pitch || 0; F.r = p.roll || 0; }
    const ky = 1 - Math.exp(-dt * 5), kr = 1 - Math.exp(-dt * 3.5);
    F.y += (p.y - F.y) * ky; F.p += ((p.pitch || 0) - F.p) * kr; F.r += ((p.roll || 0) - F.r) * kr;
    // skimming fast over the crests: a light, regular slap instead of jitter
    const sp = Math.abs(p.speed), slap = sp > 16 ? Math.max(0, Math.sin(performance.now() / 1000 * 4.2 + p.z * 0.12)) * 0.02 * Math.min(1, (sp - 16) / 12) : 0;
    p.y = F.y + slap; p.pitch = F.p - (p.bowUp || 0); p.roll = F.r + (p.heel || 0); plungeStep(p, dt);
  } else if (W.float) W.float = null;
  p.sync(0);
}
BS('46 drive on water');
// ---------- drive on water ----------
function waterDriveChanged() {
  if (!S.waterDrive) { W.onWater = false; } else if (W.sink) endSink();
  renderSettings();
  hudMsg(S.waterDrive ? 'WATER DRIVING ON' : 'WATER DRIVING OFF', 1200);
  if (S.waterDrive) toast('Water driving on — just drive straight onto lakes and rivers', 2800);
}
function toggleWaterDrive() { S.waterDrive = !S.waterDrive; Audio.click(); waterDriveChanged(); }
function placeW(x, z, yaw) { player.fly = null; player.place(x, z, yaw, world.groundY(x, z)); player.pitch = player.roll = 0; player.sync(0); }

BS('47 drowning');
// ---------- drowning ----------
const splashGeo = new THREE.SphereGeometry(0.35, 6, 4), splashMat = new THREE.MeshBasicMaterial({ color: '#eaf6ff', transparent: true, opacity: 0.9, depthWrite: false });
const splashRingGeo = new THREE.RingGeometry(0.8, 1.2, 32); splashRingGeo.rotateX(-Math.PI / 2);
function startSink() {
  const sp = Math.hypot(player.vx, player.vz);
  W.sink = { t: 0, y0: player.y || 0, vx: player.vx * 0.35, vz: player.vz * 0.35, parts: [], rings: [], tilt: Math.min(0.5, 0.15 + sp * 0.01) };
  W.combo = 0; W.score = Math.max(0, W.score - 50); W.drowns = (W.drowns || 0) + 1;
  try { spray.bigSplash(player, world.heightAt(player.x, player.z) - 0.25, Math.min(1, sp / 25 + 0.3)); } catch { }
  Object.assign(player.input, { throttle: 0, brake: 0, steer: 0, handbrake: false, boost: false });
  Audio.splash(); camShake = 0.35; hudMsg('SPLASH — CAR LOST', 2200);
  const n = 26 + Math.min(30, sp);
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(splashGeo, splashMat.clone()); const a = Math.random() * Math.PI * 2, r = Math.random() * 1.5;
    m.position.set(player.x + Math.cos(a) * r, (player.y || 0) + 0.3, player.z + Math.sin(a) * r); m.scale.setScalar(0.6 + Math.random() * 1.2); scene.add(m);
    W.sink.parts.push({ m, vx: Math.cos(a) * (2 + Math.random() * 4) + player.vx * 0.2, vy: 5 + Math.random() * 7 + sp * 0.08, vz: Math.sin(a) * (2 + Math.random() * 4) + player.vz * 0.2 });
  }
  const wy = world.heightAt(player.x, player.z) - 0.2;
  for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(splashRingGeo, new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.7, depthWrite: false })); m.position.set(player.x, wy, player.z); scene.add(m); W.sink.rings.push({ m, d: k * 0.35 }); }
}
function updateSink(dt) {
  const S_ = W.sink; S_.t += dt;
  S_.vx *= Math.exp(-dt * 2.2); S_.vz *= Math.exp(-dt * 2.2);
  player.x += S_.vx * dt; player.z += S_.vz * dt; player.sync(dt, 0, 0);
  const k = Math.min(1, S_.t / 1.6), m = player.mesh;
  m.position.y = S_.y0 - k * k * 2.2; m.rotation.x = S_.tilt * Math.min(1, S_.t * 2); m.rotation.z = Math.sin(S_.t * 3) * 0.06 * (1 - k);
  for (const p of S_.parts) { p.vy -= 18 * dt; p.m.position.x += p.vx * dt; p.m.position.y = Math.max(S_.y0 - 0.2, p.m.position.y + p.vy * dt); p.m.position.z += p.vz * dt; p.m.material.opacity = Math.max(0, 0.9 - S_.t * 0.6); }
  for (const r of S_.rings) { const tt = Math.max(0, S_.t - r.d); r.m.scale.setScalar(1 + tt * 5); r.m.material.opacity = Math.max(0, 0.7 - tt * 0.35); }
  if (S_.t > 2.4) endSink();
}
function endSink() {
  const S_ = W.sink; if (!S_) return;
  S_.parts.forEach(p => { scene.remove(p.m); p.m.material.dispose(); }); S_.rings.forEach(r => { scene.remove(r.m); r.m.material.dispose(); });
  W.sink = null; const m = player.mesh; m.position.y = 0; m.rotation.x = 0; m.rotation.z = 0;
  let p = W.safe && !world.inWater(W.safe.x, W.safe.z) ? W.safe : null;
  if (!p) { const q = world.nearestRoadPoint(player.x, player.z, 2000); if (q) p = q; }
  if (p) placeW(p.x, p.z, p.yaw); player.vx = player.vz = 0;
  hudMsg('RESPAWNED', 1000);
}
function tileReadyAt(x, z) { const t = world.tiles.get(Math.floor(x / 320) + ',' + Math.floor(z / 320)); return t && t.state === 'ready'; }

BS('48 input');
// ---------- input ----------
const keys = {}; const touchKeys = {};
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  keys[e.code] = true;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) e.preventDefault();
  if (mode === 'menu') return;
  if (garage?.busy && (e.code === 'Escape' || e.code === 'Tab' || e.code === 'KeyP')) { garage.cancel(); return; }
  if (e.code === 'Escape' || e.code === 'Tab' || e.code === 'KeyP') { paused ? resume() : openPause(); }
  if (e.code === 'KeyM') { paused ? resume() : openPause('map'); }
  if (mode === 'world' && !paused && !vr.presenting && footKey(e)) return;
  if (paused) return;
  if (ride?.key(e.code)) return;
  if (e.code === 'KeyH' && mode === 'world') { garage?.start(); return; }
  if (e.code === 'KeyC') { S.cam = (S.cam + 1) % 4; renderSettings(); hudMsg(['CHASE CAM', 'FAR CAM', 'HOOD CAM', 'COCKPIT CAM'][S.cam], 900); }
  if (e.code === 'KeyR') resetCar();
  if (e.code === 'KeyT' && mode === 'world' && !paused) setFlight(!flyOn());
  if (e.code === 'KeyY' && mode === 'world' && !paused) setFloatFlat(!myFloat.flat);
  if (e.code === 'KeyU' && mode === 'world' && !paused) toggleDive();
  if (e.code === 'KeyJ' && mode === 'world' && !paused) doRoll();
  if (e.code === 'KeyZ' && mode === 'world' && !paused) doFlip();
  if (e.code === 'KeyK' && mode === 'world' && !paused) doBackFlip();
  if (e.code === 'KeyQ' && mode === 'world' && !paused) doSide();
  if (e.code === 'KeyH' && mode === 'world' && !paused) doJump();
  if (e.code === 'KeyO' && !e.repeat && (mode === 'world' || mode === 'story') && !paused) { try { Audio.horn(S.model === 'pickup' || S.model === 'van' || S.model === 'monster' ? 2 : isBike(S.model) ? 1 : 0); } catch { } }
  if (e.code === 'KeyL' && (mode === 'world' || mode === 'story')) { S.headlights = S.headlights === 'auto' ? 'on' : S.headlights === 'on' ? 'off' : 'auto'; Audio.click(); hudMsg('HEADLIGHTS: ' + S.headlights.toUpperCase(), 1100); }
  if (e.code === 'KeyV' && mode === 'world' && !W.spawning) toggleWaterDrive();
  if (e.code === 'KeyB') { if (bridgeAsk) buildBridge(); else askBridge(); }
  if (e.code === 'KeyG' && mode === 'world') { S.infGas = !S.infGas; renderSettings(); hudMsg(S.infGas ? 'UNLIMITED GAS ON' : 'UNLIMITED GAS OFF', 1200); Audio.click(); }
  if (e.code === 'KeyF' && mode === 'world' && !paused) useGasCan();
  if (e.code === 'KeyX' && mode === 'world' && gps.active) clearGps(true);
  if (e.code === 'KeyN' && mode === 'world') { S.infNitro = !S.infNitro; renderSettings(); updateNitroHud(); hudMsg(S.infNitro ? 'UNLIMITED NITROUS ON' : 'UNLIMITED NITROUS OFF', 1200); Audio.click(); }
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { if (vr.presenting) return; for (const k in keys) keys[k] = false; if ((mode === 'story' || mode === 'world') && !paused && !$('#hud').hidden) openPause(); });
// on-foot touch controls: the 🚶 button gets out; joystick, attack (hold to keep firing), jump and 🚗 get back in
{ const press = (el, fn) => { if (!el) return; el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); Audio.init(); el.classList.add('on'); fn(); }); for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(ev, () => el.classList.remove('on')); };
  press($('#tOut'), () => footToggle());
  { const rt = $('#rTuner'); if (rt) for (const b of rt.querySelectorAll('[data-rt]')) {
      let hold = null, held = false; const d = +b.dataset.rt;
      b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); held = false; if (d === 0) hold = setTimeout(() => { held = true; openPause('radio'); }, 550); });
      b.addEventListener('pointerup', e => { e.stopPropagation(); clearTimeout(hold); if (!held) { Audio.click(); radioTune(d); } });
      b.addEventListener('pointerleave', () => clearTimeout(hold)); b.addEventListener('click', e => e.stopPropagation());
    } }
  { const wh = $('#wpnHud'); if (wh) wh.addEventListener('click', e => { e.stopPropagation(); if (foot) { if (pack.own.length) cycleFootWeapon(); else toast("Walk into a Blick's Shooting Goods and up to the counter at the back to buy weapons to carry", 3000); } else toast("Get out of the car to switch to fists, or fit a weapon at Blick's", 2400); }); }
  press($('#fIn'), () => footEnter());
  press($('#fHand'), () => handToggle());
  press($('#fEat'), () => footEat());
  press($('#fBuy'), () => shopOpen());
  press($('#fJump'), () => footJump());
  const run = $('#fRun'); if (run) { run.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); run.classList.add('on'); touchKeys.fRun = true; }); for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) run.addEventListener(ev, () => { run.classList.remove('on'); touchKeys.fRun = false; }); }
  const atk = $('#fAtk'); if (atk) { atk.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); Audio.init(); atk.classList.add('on'); touchKeys.fAtk = true; footAttack(); }); for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) atk.addEventListener(ev, () => { atk.classList.remove('on'); touchKeys.fAtk = false; }); }
  const joy = $('#fJoy'), knob = joy && joy.firstElementChild;
  const jmove = e => { const r = joy.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } footJoy.x = Math.abs(x) < 0.12 ? 0 : x; footJoy.y = Math.abs(y) < 0.12 ? 0 : y; knob.style.transform = `translate(${x * R * 0.6}px, ${y * R * 0.6}px)`; };
  if (joy) {
    joy.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); footJoy.id = e.pointerId; joy.classList.add('on'); try { joy.setPointerCapture(e.pointerId); } catch { } jmove(e); });
    joy.addEventListener('pointermove', e => { if (e.pointerId === footJoy.id) jmove(e); });
    for (const ev of ['pointerup', 'pointercancel']) joy.addEventListener(ev, e => { if (e.pointerId !== footJoy.id) return; footJoy.id = null; footJoy.x = footJoy.y = 0; knob.style.transform = ''; joy.classList.remove('on'); });
  }
  // drag anywhere else on the screen to look round (a quick tap still locks a target)
  let lk = null;
  canvas.addEventListener('pointerdown', e => { if (foot && !vr.presenting && !lk) lk = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  canvas.addEventListener('pointermove', e => { if (!lk || e.pointerId !== lk.id || !foot) return; const k = 3.2 / Math.max(320, Math.min(innerWidth, innerHeight * 1.6)); footCam.yaw -= (e.clientX - lk.x) * k; footCam.pitch = Math.max(-0.35, Math.min(1.2, footCam.pitch + (e.clientY - lk.y) * k)); lk.x = e.clientX; lk.y = e.clientY; footJoy.look = true; });
  for (const ev of ['pointerup', 'pointercancel']) canvas.addEventListener(ev, e => { if (lk && e.pointerId === lk.id) { lk = null; footJoy.look = false; } });
  canvas.addEventListener('wheel', e => { if (foot && !vr.presenting) footCam.dist = Math.max(2, Math.min(9, footCam.dist * (e.deltaY > 0 ? 1.1 : 0.9))); }, { passive: true });
}
$$('#touch [data-k]').forEach(b => {
  const on = e => { e.preventDefault(); touchKeys[b.dataset.k] = true; b.classList.add('on'); Audio.init(); };
  const off = e => { e.preventDefault(); touchKeys[b.dataset.k] = false; b.classList.remove('on'); };
  b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off);
});
BS('49 touch steering wheel');
// ---- touch steering wheel (Settings > Touch steering) ----
// Chase / far / hood cameras: a wheel on screen where the ◀ ▶ buttons were; grab it anywhere and turn. In the cockpit there's no
// on-screen wheel: put your finger on the car's own steering wheel and turn that. Either way it springs back to centre when you let go.
const TW = { on: false, ck: false, ang: 0, id: null, a0: 0, g0: 0, cx: 0, cy: 0, lock: 2.0, el: null };
const twOn = () => (touchDevice || navigator.maxTouchPoints > 0) && S.steerUi === 'wheel' && !vr.presenting;
const twCk = () => twOn() && S.cam === 3 && cockpitView() && !!cockpit && !ride?.riding;
function twAngle(x, y) { return Math.atan2(y - TW.cy, x - TW.cx); }
function twGrab(id, x, y, cx, cy, lock, ck) { TW.on = true; TW.id = id; TW.ck = ck; TW.cx = cx; TW.cy = cy; TW.lock = lock; TW.a0 = twAngle(x, y); TW.g0 = TW.ang; Audio.init(); }
function twMove(x, y) { // turning the wheel: counter-clockwise on screen = left (+ steer)
  if (Math.hypot(x - TW.cx, y - TW.cy) < 10) return;
  let d = twAngle(x, y) - TW.a0; d = Math.atan2(Math.sin(d), Math.cos(d));
  // let it wind past half a turn by following the finger's change since the last move
  TW.ang = Math.max(-TW.lock, Math.min(TW.lock, TW.g0 - d)); TW.g0 = TW.ang; TW.a0 = twAngle(x, y);
}
function twRelease() { TW.on = false; TW.id = null; }
{ const w = document.createElement('div'); w.className = 'twheel'; w.id = 'tWheel'; w.hidden = true; w.setAttribute('aria-label', 'Steering wheel');
  w.innerHTML = `<svg viewBox="-60 -60 120 120"><circle r="52" fill="none" stroke="#14151a" stroke-width="13"/><circle r="52" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="2.5"/>
    <path d="M-46 4 Q0 -6 46 4 L40 14 Q0 8 -40 14Z" fill="#1d1f26"/><rect x="-6" y="6" width="12" height="40" rx="4" fill="#1d1f26"/>
    <circle r="15" fill="#262932" stroke="rgba(255,255,255,.18)" stroke-width="2"/><circle r="5" fill="#ffc531"/><rect x="-4" y="-59" width="8" height="12" rx="2" fill="#ffc531"/></svg>`;
  const tl = document.querySelector('#touch .tl'); (tl || document.body).appendChild(w); TW.el = w;
  w.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (TW.on) return; try { w.setPointerCapture(e.pointerId); } catch { } const r = w.getBoundingClientRect(); twGrab(e.pointerId, e.clientX, e.clientY, r.left + r.width / 2, r.top + r.height / 2, 2.0, false); w.classList.add('on'); });
  w.addEventListener('pointermove', e => { if (TW.on && e.pointerId === TW.id && !TW.ck) { e.preventDefault(); twMove(e.clientX, e.clientY); } });
  const up = e => { if (e.pointerId === TW.id && !TW.ck) { twRelease(); w.classList.remove('on'); } };
  w.addEventListener('pointerup', up); w.addEventListener('pointercancel', up); w.addEventListener('lostpointercapture', up);
}
// cockpit: does this touch land on the car's steering wheel? (its centre and rim projected onto the screen)
const _twV = new THREE.Vector3(), _twW = new THREE.Vector3();
function twCockpitHit(x, y) {
  if (!twCk() || !cockpit.group.visible) return null;
  const rc = canvas.getBoundingClientRect(), R = cockpit.cfg.wheel.R || 0.18; camera.updateMatrixWorld(); cockpit.base.updateWorldMatrix(true, false);
  cockpit.base.getWorldPosition(_twV); _twW.set(R, 0, 0).applyMatrix4(cockpit.base.matrixWorld);
  _twV.project(camera); _twW.project(camera); if (_twV.z > 1) return null;
  const cx = rc.left + (_twV.x + 1) / 2 * rc.width, cy = rc.top + (1 - _twV.y) / 2 * rc.height, rx = rc.left + (_twW.x + 1) / 2 * rc.width, ry = rc.top + (1 - _twW.y) / 2 * rc.height;
  const sr = Math.max(40, Math.hypot(rx - cx, ry - cy));
  return Math.hypot(x - cx, y - cy) < sr * 1.4 ? { cx, cy } : null;
}
function twFrame(dt) { // show/hide the right controls, spring the wheel back to centre, draw it
  const on = twOn() && (mode === 'world' || mode === 'story') && !W.photo, ck = on && twCk();
  const tch = document.getElementById('touch'); if (tch) { tch.classList.toggle('tw-on', on); tch.classList.toggle('tw-ck', ck); }
  document.body.classList.toggle('tw-wheel', on && !ck);
  if (TW.el) TW.el.hidden = !on || ck;
  if (!on && TW.on) twRelease();
  if (!TW.on && TW.ang) { TW.ang *= Math.exp(-dt * 12); if (Math.abs(TW.ang) < 0.01) TW.ang = 0; }
  if (TW.el && !TW.el.hidden) TW.el.firstElementChild.style.transform = `rotate(${(-TW.ang * 180 / Math.PI).toFixed(1)}deg)`;
}
function readInput() {
  const k = keys, t = touchKeys;
  { const n = performance.now(); twFrame(Math.min(0.1, (n - (TW.t || n)) / 1000)); TW.t = n; }
  const left = k.KeyA || k.ArrowLeft || t.left, right = k.KeyD || k.ArrowRight || t.right;
  player.input.throttle = (k.KeyW || k.ArrowUp || t.gas) ? 1 : 0;
  player.input.brake = (k.KeyS || k.ArrowDown || t.brake) ? 1 : 0;
  player.input.steer = (left ? 1 : 0) - (right ? 1 : 0); // + = left
  if ((TW.on || TW.ang) && !left && !right) player.input.steer = Math.max(-1, Math.min(1, TW.ang / (TW.ck && cockpit ? cockpit.maxRot : TW.lock) * (TW.ck ? 1 : 1.15)));
  player.input.handbrake = !!(k.Space || t.hand);
  player.input.boost = !!(k.ShiftLeft || k.ShiftRight || t.boost);
  try { readPad(); } catch { }
  if (vr.presenting) readVR();
  else if (foot) footFlat(vrDt);
  if (mode === 'world' && autoDrive) updateAutoDriveInput();
}
BS('50 VR');
// ---------- VR: getting out and walking ----------
// Hold Y (left controller) to get out of a stopped car; a short press still recenters the view. On foot: left stick walks the
// way you're looking (hold the left trigger to jog), right stick turns. Walk back to the car and hold Y again to get in.
// Friends see you standing and walking about, and everyone in VR shows their head and hands moving (vrNet / poseVR).
let foot = null, yHold = 0, yWas = false, yDone = false;
const FOOT_EYE = 1.62, FOOT_LEASH = 300, _vrSeatV = new THREE.Vector3(), _fd = new THREE.Vector3();
function yButton(v) {
  if (v.yDown) {
    if (!yWas) { yHold = 0; yDone = false; } yHold += vrDt;
    if (yHold > 0.6 && !yDone) { yDone = true; try { vr.pulse(0.5, 60); } catch { } if (ride?.riding) ride.exit(); else footToggle(); }
  } else if (yWas && !yDone) { vr.recenter(); hudMsg('VIEW RECENTERED', 900); }
  yWas = !!v.yDown;
}
function footToggle() {
  if (foot) return footEnter();
  if (mode !== 'world' || W.dive || player.fly || W.sink || W.spawning || player.air) { hudMsg("CAN'T GET OUT HERE", 1400); return; }
  if (W.onWater) { hudMsg("CAN'T GET OUT ON THE WATER", 1400); return; }
  if (Math.abs(player.speed) > 2.5) { hudMsg('STOP THE CAR TO GET OUT', 1400); return; }
  const c = Math.cos(player.yaw), sn = Math.sin(player.yaw), ok = (x, z) => !world.collide(x, z, 0.4) && !world.inWater(x, z);
  let x = player.x + c * 1.9, z = player.z - sn * 1.9; // the driver's door (the driver sits on the car's +X side)
  if (!ok(x, z)) { x = player.x - c * 1.9; z = player.z + sn * 1.9; }
  if (!ok(x, z)) { x = player.x - sn * 3.6; z = player.z - cn(player.yaw) * 3.6; }
  foot = { x, z, y: world.groundY(x, z, player.y || 0), yaw: player.yaw, body: player.yaw, ph: 0, sp: 0, jy: 0, jv: 0, atkT: 0 };
  footCam.yaw = player.yaw; footCam.pitch = 0.28; document.body.classList.add('on-foot'); $('#footUi').hidden = false; footJoy.x = footJoy.y = 0;
  if (autoDrive) setAutoDrive(false, true); W.vrSet = 0; player.vx *= 0.2; player.vz *= 0.2;
  vr.recenterAt = performance.now() + 30;
  if (!vr.presenting) carOutStart(x, z); // the door opens and you climb out (VR: straight out, with the door sounds)
  else { try { Audio.door(true); } catch { } setTimeout(() => { try { Audio.door(false); } catch { } }, 650); }
  hudMsg(vr.presenting ? 'ON FOOT · LEFT STICK WALK · RIGHT STICK TURN · HOLD Y TO GET IN' : matchMedia('(pointer:coarse)').matches ? 'ON FOOT · JOYSTICK TO WALK · DRAG TO LOOK · 🚗 TO GET IN' : 'ON FOOT · WASD WALK · SHIFT RUN · SPACE JUMP · J ATTACK · I GET IN', 4000);
}
function cn(a) { return Math.cos(a); }
BS('51 getting in and out');
// ---------- getting in and out: the door swings open, you climb out (or in), and it shuts behind you ----------
// The car models have no separate doors, so a door panel (in the car's paint, with its window) is fitted over the driver's
// door for the moment it's open: found by casting a ray at the car's side next to the driver's seat.
const carDoor = { pivot: null, mesh: null, ang: 0, want: 0, side: 1 };
const _rcD = new THREE.Raycaster(), _fk2 = new THREE.Vector3();
let doorGlass = null;
function seatInfo() { // the driver's seat in the car's own frame (x across, z forward), eye height, and the door side
  const base = String(player.model || '').split('+')[0], cfg = cockpitFor(base) || { eye: [0.4, 1.1, 0] }, e = cfg.eye;
  const side = e[0] < -0.05 ? -1 : 1, bike = isBike(base);
  return { x: bike ? 0 : e[0], ey: e[1], z: e[2], side, bike, out: bike ? 1.2 : 1.9 };
}
function cw(lx, lz) { const c = Math.cos(player.yaw), s = Math.sin(player.yaw); return [player.x + lx * c + lz * s, player.z - lx * s + lz * c]; }
function toCar(x, z) { const c = Math.cos(player.yaw), s = Math.sin(player.yaw), dx = x - player.x, dz = z - player.z; return [dx * c - dz * s, dx * s + dz * c]; }
function removeDoor() {
  const D = carDoor; if (!D.pivot) return; if (D.pivot.parent) D.pivot.parent.remove(D.pivot);
  D.pivot.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); D.pivot = null; D.mesh = null; D.ang = D.want = 0;
}
function makeDoor() {
  removeDoor(); const m = player.mesh, S = seatInfo(); if (S.bike || !m) return false;
  m.updateMatrixWorld(true);
  const drv = m.userData.drv && m.userData.drv.g;
  const skip = o => { for (let p = o; p && p !== m; p = p.parent) if (p === drv || p.userData.cockpit || p.name === 'passenger' || p.name === 'npc-driver') return true; return false; };
  const targets = []; m.traverse(o => { if (o.isMesh && o.visible && !o.isSprite && !skip(o) && !(o.material && o.material.transparent && o.material.opacity < 0.6)) targets.push(o); });
  const cast = (ox, oy, oz, dx, dy, dz) => { const o = m.localToWorld(new THREE.Vector3(ox, oy, oz)), t = m.localToWorld(new THREE.Vector3(ox + dx, oy + dy, oz + dz)); _rcD.set(o, t.sub(o).normalize()); _rcD.far = 4; const h = _rcD.intersectObjects(targets, false)[0]; return h ? m.worldToLocal(h.point.clone()) : null; };
  const yMid = Math.max(0.45, S.ey - 0.6), hs = cast(S.side * 3, yMid, S.z - 0.1, -S.side, 0, 0);
  if (!hs || Math.abs(hs.x) < 0.3 || Math.abs(hs.x) > 2.2) return false;
  const sx = hs.x, roof = cast(sx - S.side * 0.3, S.ey + 3, S.z - 0.1, 0, -1, 0);
  const yb = Math.max(0.28, S.ey - 0.95), ys = Math.max(yb + 0.3, S.ey - 0.3), yt = roof && roof.y > S.ey + 0.02 ? Math.min(roof.y - 0.04, S.ey + 0.25) : null, L = 1.05;
  const paint = m.userData.paint || new THREE.MeshStandardMaterial({ color: '#888' });
  if (!doorGlass) doorGlass = new THREE.MeshStandardMaterial({ color: '#1b2330', roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.55 });
  const piv = new THREE.Group(); piv.position.set(sx + S.side * 0.012, 0, S.z + 0.5);
  const panel = new THREE.Mesh(new THREE.BoxGeometry(0.05, ys - yb, L), paint); panel.position.set(S.side * 0.025, (yb + ys) / 2, -L / 2); piv.add(panel);
  if (yt && yt > ys + 0.08) { const g = new THREE.Mesh(new THREE.BoxGeometry(0.025, yt - ys, L * 0.82), doorGlass); g.position.set(S.side * 0.02, (ys + yt) / 2, -L * 0.53); piv.add(g); }
  const hd = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.035, 0.16), fdMat('#1c1d22')); hd.position.set(S.side * 0.06, ys - 0.1, -L + 0.2); piv.add(hd);
  piv.traverse(o => { if (o.isMesh) o.castShadow = true; }); m.add(piv);
  Object.assign(carDoor, { pivot: piv, mesh: m, ang: 0, want: 0, side: S.side, shutSnd: false });
  return true;
}
function doorSound(open) { const d = camera.position.distanceTo(_fk2.set(player.x, (player.y || 0) + 1, player.z)); try { Audio.door(open, Math.max(0.15, Math.min(1, 1.25 - d / 30))); } catch { } }
function doorStep(dt) {
  const D = carDoor; if (!D.pivot) return;
  if (D.mesh !== player.mesh || !D.pivot.parent) { removeDoor(); return; }
  const sp = D.want > D.ang ? 4.2 : 7.5; // swings open, slams shut
  D.ang += Math.sign(D.want - D.ang) * Math.min(Math.abs(D.want - D.ang), sp * dt);
  D.pivot.rotation.y = -D.side * D.ang;
  if (D.want === 0 && D.ang <= 0.001) { if (D.shutSnd) doorSound(false); removeDoor(); }
}
function shutDoor() { if (carDoor.pivot) { carDoor.want = 0; carDoor.shutSnd = true; } else doorSound(false); }
const _ease = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k);
function seatCrouch(S) { const sh = (myWalker && myWalker.d.standH) || 1.64; return Math.max(0, (foot.y + sh) - ((player.y || 0) + S.ey + 0.02)); }
function carOutStart(x, z) {
  const S = seatInfo(), to = toCar(x, z), [sx, sz] = cw(S.x, S.z);
  foot.anim = { kind: 'out', t: 0, S, to, mesh: player.mesh, b1: player.yaw + S.side * Math.PI / 2 * 0.62 };
  foot.x = sx; foot.z = sz; foot.body = player.yaw; foot.crouch = seatCrouch(S); foot.anim.c0 = foot.crouch;
  if (makeDoor()) carDoor.want = 1.1; doorSound(true);
}
function carInStart() {
  const S = seatInfo();
  foot.anim = { kind: 'in', ph: 'walk', t: 0, S, mesh: player.mesh, stuck: 0, last: null, way: [] };
  // round the car, not through it: from the far side (or in front / behind) go via the nearer corner on the door's side
  const [lx, lz] = toCar(foot.x, foot.z), HL = 2.9, sx = S.side * 1.9;
  if (!S.bike && Math.abs(lz) < HL + 0.6 && lx * S.side < 1.1) {
    const cz = Math.abs(lz) > HL - 0.4 ? Math.sign(lz) * HL : (lz >= S.z ? HL : -HL);
    if (lx * S.side < -0.9) foot.anim.way.push([Math.sign(lx) * 1.9, cz]); // on the other side: along it to the corner first
    foot.anim.way.push([sx, cz]);
  }
}
function carAnimStep(dt) {
  const A = foot.anim, S = A.S; A.t += dt;
  Object.assign(player.input, { throttle: 0, brake: 0, steer: 0, boost: false, handbrake: true });
  if (foot.down > 0 || player.mesh !== A.mesh) { foot.anim = null; foot.crouch = 0; if (carDoor.pivot) shutDoor(); return; } // knocked over, or the car's gone
  const L = (a, b, k) => a + (b - a) * k, LA = (a, b, k) => a + wrapA(b - a) * k;
  const put = (lx, lz) => { const [x, z] = cw(lx, lz); foot.x = x; foot.z = z; const gy = world.groundY(x, z, (player.y || 0) + 0.7); if (Number.isFinite(gy)) foot.y = gy; };
  A.arm = 0;
  if (A.kind === 'out') {
    const t = A.t, k1 = _ease((t - 0.3) / 0.5), k2 = _ease((t - 0.78) / 0.32), dx = S.side * (S.bike ? 0.8 : 1.3);
    put(L(L(S.x, dx, k1), A.to[0], k2), L(L(S.z, S.z - 0.45, k1), A.to[1], k2));
    foot.crouch = A.c0 * (1 - k1); foot.body = LA(LA(player.yaw, player.yaw + S.side * Math.PI / 2, k1), A.b1, k2);
    foot.sp = t > 0.3 && t < 1.1 ? 1.1 : 0; foot.ph += foot.sp * dt * 3.2;
    if (t > 1.0 && !A.shut) { A.shut = true; shutDoor(); }
    if (t > 0.95 && t < 1.3) { A.arm = Math.sin(Math.PI * (t - 0.95) / 0.35); A.armT = [S.side > 0 ? -0.46 : 0.46, -0.34, 0.32]; }
    if (t >= 1.35) { foot.anim = null; foot.crouch = 0; foot.sp = 0; }
    return;
  }
  // getting in: walk round to the door, open it, climb in and sit down
  const door = A.way.length ? cw(A.way[0][0], A.way[0][1]) : cw(S.side * (S.bike ? 1.0 : 1.75), S.z - (S.bike ? 0 : 0.5));
  if (A.ph === 'walk') {
    const dx = door[0] - foot.x, dz = door[1] - foot.z, d = Math.hypot(dx, dz);
    if (A.way.length && (d < 0.45 || A.t > 3)) { A.way.shift(); A.t = 0; A.stuck = 0; return; } // reached a corner: on to the next point
    if (d > 0.22 && A.t < 6) {
      footMove(dt, 0, Math.min(1, d / 0.6 + 0.3), Math.atan2(dx, dz), 2.6);
      if (A.last) { const moved = Math.hypot(foot.x - A.last[0], foot.z - A.last[1]); A.stuck = moved < 0.2 * dt ? A.stuck + dt : 0; } A.last = [foot.x, foot.z];
      if (A.stuck < 0.6) return; // (blocked: skip ahead and climb in from here)
    }
    A.ph = 'open'; A.t = 0; A.p0 = toCar(foot.x, foot.z); A.b0 = foot.body ?? foot.yaw; A.c0 = seatCrouch(S); foot.sp = 0;
    if (makeDoor()) carDoor.want = 1.1; if (!S.bike) doorSound(true);
  }
  const t = A.t;
  if (A.ph === 'open') { // turn to the door and pull it open
    const k = _ease(t / 0.35); foot.body = LA(A.b0, player.yaw - S.side * Math.PI / 2 * 0.7, k); foot.sp = 0;
    A.arm = Math.sin(Math.PI * Math.min(1, t / 0.4)) * (S.bike ? 0 : 1); A.armT = [S.side > 0 ? 0.1 : -0.1, -0.38, 0.52];
    if (t >= 0.35) { A.ph = 'in'; A.t = 0; A.b1 = foot.body; }
    return;
  }
  // slide in: across to the seat, sitting down, turning to face forward
  const k = _ease(t / 0.6);
  put(L(A.p0[0], S.x, k), L(A.p0[1], S.z, k)); foot.crouch = A.c0 * _ease(t / 0.5); foot.body = LA(A.b1, player.yaw, k);
  foot.sp = t < 0.4 ? 0.9 : 0; foot.ph += foot.sp * dt * 3.2;
  if (t >= 0.62) { foot.anim = null; foot.crouch = 0; footEnter(true, false); }
}
BS('52 stealing NPC cars');
// ---------- stealing NPC cars ----------
// You can take any traffic car you walk up to (🚗 / I / hold Y next to it). Its driver bails out, you get a wanted star, and
// your own car stays parked where you left it (with a 🚗 marker on the map) until you walk back and get in it again.
let ownCar = null; const dumped = []; // ownCar: your parked car while you're out in a stolen one; dumped: stolen cars you've left behind
function nearNpcCar(r) {
  if (!foot) return null; let best = null, bd = r;
  for (const a of W.traffic) { if (a.alpha < 0.9) continue; const d = Math.hypot(a.car.x - foot.x, a.car.z - foot.z); if (d < bd) { bd = d; best = a; } }
  return best;
}
function carSnap() { return { mesh: player.mesh, model: player.model, stats: player.stats, x: player.x, z: player.z, y: player.y || 0, yaw: player.yaw, hp: player.hp }; }
function takeMesh(mesh, model, x, z, y, yaw) {
  player.mesh = mesh; player.model = model; player.stats = modelById(model); player.place(x, z, yaw, y); player.pitch = 0; player.roll = 0;
  mesh.traverse(o => { if (o.isMesh) o.castShadow = true; });
  if (net.me) net.me.model = ownCar ? model : netModel();
}
function stealCar(a) {
  const i = W.traffic.indexOf(a); if (i < 0) return; W.traffic.splice(i, 1);
  const car = a.car;
  for (const c of [...car.mesh.children]) if (c.name === 'npc-driver') car.mesh.remove(c);
  trafficSetAlpha(car, 1); car.fadeAlpha = 1; if (car.lamps) car.lamps.visible = false;
  // leave what you came in: your own car parks; a car you'd already stolen gets dumped
  try { syncDriver(player.mesh, player.model, null); } catch { }
  if (!ownCar) ownCar = carSnap(); else dumped.push({ mesh: player.mesh, x: player.x, z: player.z, y: player.y || 0, yaw: player.yaw, mats: player.mesh.userData.stolenMats || null });
  car.mesh.userData.stolenMats = car.fadeMats;
  takeMesh(car.mesh, car.model, car.x, car.z, car.y || 0, car.yaw); player.hp = HP_MAX;
  const cg = car.mesh.userData.drug; if (cg) { cg.a = null; cg.want = 0; if (cg.n > 0) setTimeout(() => { if (player.mesh !== car.mesh || cg.n <= 0) return; hudMsg(`🚐 THIS VAN'S FULL OF COCAINE · ${cg.n} BRICKS`, 3200); contrabandChoice(); }, 2700); }
  // the driver legs it
  police.crime('steal'); hudMsg('CAR STOLEN! ★ THE POLICE ARE ON TO YOU', 2600); try { Audio.thud(0.3); } catch { }
  try { spawnOwner(car.x + Math.cos(car.yaw) * 2.4, car.z - Math.sin(car.yaw) * 2.4, car.y || 0, player.mesh); } catch (e) { console.warn('[overpass] owner', e); }
}
function dumpMesh(o) { try { scene.remove(o.mesh); o.mesh.traverse(m => { if (m.isMesh && m.geometry) m.geometry.dispose(); }); for (const m of o.mats || []) m.dispose(); } catch { } }
function restoreOwnCar() {
  if (!ownCar) return;
  try { syncDriver(player.mesh, player.model, null); } catch { }
  dumped.push({ mesh: player.mesh, x: player.x, z: player.z, y: player.y || 0, yaw: player.yaw, mats: player.mesh.userData.stolenMats || null });
  const o = ownCar; ownCar = null; takeMesh(o.mesh, o.model, o.x, o.z, o.y, o.yaw); player.hp = o.hp ?? HP_MAX;
  hudMsg('BACK IN YOUR OWN CAR', 1400);
}
BS('53 the driver you took the car from');
// ---------- the driver you took the car from ----------
// They bail out next to the car and either run for it (arms up, panicking), or come at you: if you sit there instead of driving off
// they reach the door and drag you out, then get back in their car and drive away. Drive off and they give up (thumbs down).
const owners = [], driveAways = [];
// The people who get out of cars (owners, the van gunmen, the buyer) are real 3D people like you, made from a random look with the
// same choices as yours. They're driven through the same little interface the old flat cut-outs had (a position, a "map" saying
// which pose, a "rotation" that lays them down when they're dead), so the code moving them didn't need to change; puppetStep()
// turns that into walking legs, arms, facing and poses every frame.
const puppets = new Set();
const PZ = ['stand', 'panic', 'angry', 'down'];
function ownerSprite(seed) {
  try {
    let a = (Math.abs(seed | 0) * 2654435761) >>> 0 || 1; const r = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const look = PPL.randomLook(r), d = buildDriver(look, { stand: true }); d.g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    const sp = new THREE.Group(); sp.add(d.g); d.g.position.y = d.standH; scene.add(sp);
    const T = {}; for (const k of PZ) T[k] = { k, dispose() { } };
    const P = { d, lx: 0, lz: 0, sp: 0, ph: Math.random() * 6, yaw: Math.random() * 6, face: null, gun: false, gone: false, first: true };
    sp.material = { map: T.stand, rotation: 0, opacity: 1, transparent: false, needsUpdate: false, dispose() { P.gone = true; puppets.delete(sp); try { d.dispose(); } catch { } } };
    sp.center = new THREE.Vector2(); sp.isPuppet = true; sp.userData.pu = P;
    sp.userData.hand = v => { const A = d.arms && d.arms[0] && d.arms[0].hand; return A ? A.getWorldPosition(v) : v.set(sp.position.x, sp.position.y + 1.2, sp.position.z); };
    puppets.add(sp); return { sp, T };
  } catch (e) { console.warn('[overpass] 3D person', e); }
  const A = PPL.crowdAtlas && PPL.crowdAtlas(); if (!A) return null;
  const n = PPL.CROWD_POSES || 8, d = Math.abs(seed | 0) % A.designs.length, mk = pose => { const t = A.tex.clone(); t.repeat.set(1 / A.cols, 1 / A.rows); const k = d * n + pose; t.offset.set((k % A.cols) / A.cols, 1 - (Math.floor(k / A.cols) + 1) / A.rows); t.needsUpdate = true; return t; };
  const T = { stand: mk(0), panic: mk(1), angry: mk(6), down: mk(7) }, m = new THREE.SpriteMaterial({ map: T.stand, alphaTest: 0.5, fog: true }), sp = new THREE.Sprite(m);
  sp.center.set(0.5, 0.04); sp.scale.set(1.85, 1.85, 1); scene.add(sp); return { sp, T };
}
function puppetStep(dt) {
  for (const sp of puppets) {
    const P = sp.userData.pu, d = P.d, M = sp.material; if (!sp.parent) continue;
    const x = sp.position.x, z = sp.position.z; if (P.first) { P.first = false; P.lx = x; P.lz = z; }
    const dx = x - P.lx, dz = z - P.lz, v = Math.hypot(dx, dz) / Math.max(1e-3, dt); P.lx = x; P.lz = z;
    P.sp += (Math.min(8, v > 25 ? 0 : v) - P.sp) * Math.min(1, dt * 8);
    if (P.face != null) P.yaw += wrapA(P.face - P.yaw) * Math.min(1, dt * 8);
    else if (v > 0.4 && v < 25) P.yaw += wrapA(Math.atan2(dx, dz) - P.yaw) * Math.min(1, dt * 10);
    else { const tx = foot ? foot.x : player.x, tz = foot ? foot.z : player.z; P.yaw += wrapA(Math.atan2(tx - x, tz - z) - P.yaw) * Math.min(1, dt * 3); }
    sp.rotation.set(0, P.yaw, 0); sp.visible = (M.opacity ?? 1) > 0.4;
    if (Math.abs(M.rotation || 0) > 1.2) { // dead: flat on their back
      d.walk(0, 0); _wa[0].set(-0.45, -0.35, 0.1); _wa[1].set(0.45, -0.4, -0.05); d.setArms(_wa); d.g.rotation.set(-Math.PI / 2, 0, 0); d.g.position.set(0, -0.12, 0); continue;
    }
    const pose = (M.map && M.map.k) || 'stand', gun = P.gun && pose === 'angry';
    P.ph += dt * P.sp * 3.2; const R = standPose(d, P.ph, P.sp, 0, null, gun), t = performance.now() / 1000;
    if (!gun) {
      if (pose === 'panic') { _wa[0].set(-0.3, 0.12 + Math.sin(t * 14) * 0.04, 0.08); _wa[1].set(0.3, 0.12 + Math.cos(t * 13) * 0.04, 0.08); d.setArms(_wa); } // hands up
      else if (pose === 'angry' && P.sp < 2.5) { _wa[0].set(-0.18, -0.28 + Math.sin(t * 16) * 0.05, 0.32); _wa[1].set(0.2, -0.42, 0.22); d.setArms(_wa); } // shaking a fist
      else if (pose === 'down') { _wa[0].set(-0.16, -0.5, 0.36); _wa[1].set(0.24, -0.72, 0.02); d.setArms(_wa); } // thumbs down
    }
    d.g.rotation.set(0, 0, 0); d.g.position.set(0, d.standH + (R ? R.bob : 0), 0);
  }
}
function spawnOwner(x, z, y, mesh) {
  const o = ownerSprite(x * 13 + z * 7); if (!o) return;
  const mood = Math.random() < 0.5 ? 'flee' : 'angry';
  owners.push({ ...o, x, z, y, mood, t: 0, ph: Math.random() * 6, mesh, grab: 0, fx: x - player.x, fz: z - player.z });
  hudMsg(mood === 'flee' ? 'THE DRIVER RUNS FOR IT!' : "THE DRIVER'S COMING FOR THEIR CAR! DRIVE!", 2000);
}
function dropOwner(i) { const o = owners[i]; scene.remove(o.sp); o.sp.material.dispose(); for (const k in o.T) o.T[k].dispose(); owners.splice(i, 1); }
// start walking from (x, z): what getting out does, without the car-checks (being dragged out, mostly)
function footStartAt(x, z, yaw) {
  foot = { x, z, y: world.groundY(x, z, player.y || 0), yaw, body: yaw, ph: 0, sp: 0, jy: 0, jv: 0, atkT: 0 };
  footCam.yaw = yaw; footCam.pitch = 0.28; document.body.classList.add('on-foot'); $('#footUi').hidden = false; footJoy.x = footJoy.y = 0;
  if (autoDrive) setAutoDrive(false, true); W.vrSet = 0; vr.recenterAt = performance.now() + 30;
}
// the owner takes their car back: it drives off; you get your own car back (parked where you left it)
function reclaimCar(o, dragOut) {
  const m = player.mesh, dx = Math.cos(player.yaw), dz = -Math.sin(player.yaw);
  const away = { mesh: m, x: player.x, z: player.z, y: player.y || 0, yaw: player.yaw, v: Math.max(0, player.speed || 0), t: 0, mats: m.userData.stolenMats || null };
  try { syncDriver(m, player.model, null); } catch { }
  if (dragOut) footStartAt(player.x + dx * 2.2, player.z + dz * 2.2, player.yaw + Math.PI / 2);
  const own = ownerOwn(); if (own) { takeMesh(own.mesh, own.model, own.x, own.z, own.y, own.yaw); player.hp = own.hp ?? HP_MAX; }
  if (!m.parent) scene.add(m); driveAways.push(away);
  if (dragOut && foot) { foot.down = 1.3; foot.kvx = dx * 3; foot.kvz = dz * 3; foot.jv = 2.5; foot.jy = 0.01; hurt(8); camShake = Math.max(camShake, 0.35); try { Audio.thud(0.5); } catch { } }
  hudMsg(dragOut ? 'THE OWNER DRAGGED YOU OUT AND TOOK THEIR CAR BACK!' : 'THE OWNER TOOK THEIR CAR BACK', 2600);
}
function ownerOwn() { const o = ownCar; ownCar = null; return o; }
function ownerStep(dt) {
  for (let i = owners.length - 1; i >= 0; i--) {
    const o = owners[i]; o.t += dt; o.ph += dt * 11;
    const inIt = player.mesh === o.mesh, ref = inIt ? player : null; let tex = o.T.stand, sp = 0, tx = o.x, tz = o.z;
    if (o.mood === 'flee') { const L = Math.hypot(o.fx, o.fz) || 1; sp = 5.2; tx = o.x + o.fx / L; tz = o.z + o.fz / L; tex = o.T.panic; if (o.t > 8) { dropOwner(i); continue; } }
    else if (o.mood === 'angry') {
      if (!inIt) { o.mood = 'gave'; o.t = 0; }
      else {
        const doorX = player.x + Math.cos(player.yaw) * 1.7, doorZ = player.z - Math.sin(player.yaw) * 1.7, d = Math.hypot(doorX - o.x, doorZ - o.z);
        tx = doorX; tz = doorZ; tex = o.T.angry; sp = d > 1.2 ? 4.4 : 0;
        if (Math.abs(player.speed || 0) > 7 && d > 14) { o.mood = 'gave'; o.t = 0; hudMsg('YOU GOT AWAY · THE OWNER GIVES UP', 1600); }
        else if (d < 1.6 && (foot || Math.abs(player.speed || 0) < 3)) { o.grab += dt; if (o.grab > 0.9) { reclaimCar(o, !foot); dropOwner(i); continue; } }
        else o.grab = Math.max(0, o.grab - dt);
        if (o.t > 30) { o.mood = 'gave'; o.t = 0; }
      }
    } else { tex = o.T.down; if (o.t > 5) { dropOwner(i); continue; } } // gave up: thumbs down, then off they go
    const dx = tx - o.x, dz = tz - o.z, L = Math.hypot(dx, dz);
    if (sp > 0 && L > 0.05) { const k = Math.min(L, sp * dt); o.x += dx / L * k; o.z += dz / L * k; const c = world.collide(o.x, o.z, 0.3); if (c) { o.x += c.nx * c.depth; o.z += c.nz * c.depth; } }
    const gy = world.groundY(o.x, o.z, (o.y || 0) + 0.7); if (Number.isFinite(gy)) o.y = gy;
    if (o.sp.material.map !== tex) { o.sp.material.map = tex; o.sp.material.needsUpdate = true; }
    o.sp.position.set(o.x, o.y + (sp > 0 && !o.sp.isPuppet ? Math.abs(Math.sin(o.ph)) * 0.12 : 0), o.z); o.sp.material.rotation = sp > 0 ? Math.sin(o.ph) * 0.08 : 0;
  }
  // cars their owners took back, driving away down the road
  for (let i = driveAways.length - 1; i >= 0; i--) {
    const a = driveAways[i]; a.t += dt; a.v = Math.min(14, a.v + 4 * dt); a.x += Math.sin(a.yaw) * a.v * dt; a.z += Math.cos(a.yaw) * a.v * dt;
    const gy = world.groundY(a.x, a.z, a.y + 1); if (Number.isFinite(gy)) a.y = gy;
    a.mesh.position.set(a.x, a.y, a.z); a.mesh.rotation.set(0, a.yaw, 0);
    if (a.t > 7) { dumpMesh(a); driveAways.splice(i, 1); }
  }
}
// on leaving World Drive: straight back into your own car, stolen ones gone
function resetStolen() {
  W.copRun = null; W.stashRun = null; if (foot && foot.van) foot.van = null; try { dropDeal(false); } catch { }
  food.bag.length = 0; food.held = null; food.eat = null; food.serve = null; food.pending.length = 0; food.caffeine = 0;
  if (foot) { foot = null; document.body.classList.remove('on-foot'); const fu = $('#footUi'); if (fu) fu.hidden = true; }
  if (ownCar) { const cur = { mesh: player.mesh, mats: player.mesh.userData.stolenMats }; const o = ownCar; ownCar = null; takeMesh(o.mesh, o.model, o.x, o.z, o.y, o.yaw); player.hp = o.hp ?? HP_MAX; if (!o.mesh.parent) scene.add(o.mesh); dumpMesh(cur); }
  while (dumped.length) dumpMesh(dumped.pop());
  while (owners.length) dropOwner(owners.length - 1); while (driveAways.length) dumpMesh(driveAways.pop());
}
// parked and dumped cars stay solid; dumped ones you've driven well away from are tidied up
function parkedStep() {
  const list = []; if (ownCar) list.push(ownCar); for (const d of dumped) list.push(d); if (deal && deal.park) list.push(deal.park);
  if (foot && ownCar === null && !list.length) return;
  for (let i = dumped.length - 1; i >= 0; i--) { const d = dumped[i], ref = foot || player; if (Math.hypot(d.x - ref.x, d.z - ref.z) > 450) { dumpMesh(d); dumped.splice(i, 1); } }
  for (const o of list) {
    if (foot) footCarHit(o.x, o.z, o.y, o.yaw, 0, 1.15, 2.45);
    else { const dx = player.x - o.x, dz = player.z - o.z, d = Math.hypot(dx, dz); if (d < 3.2 && d > 0.01 && Math.abs((player.y || 0) - o.y) < 1.6) { const nx = dx / d, nz = dz / d, closing = -(player.vx * nx + player.vz * nz); player.x += nx * (3.2 - d); player.z += nz * (3.2 - d); const hit = player.bump(nx, nz, 0.3); if (hit > 3) { Audio.thud(hit / 8); camShake = Math.max(camShake, Math.min(0.5, hit * 0.03)); } crashDamage(Math.max(0, closing), 0.8); } }
  }
}

function footEnter(force, anim = !force) {
  if (!foot) return;
  if (foot.room && !force) { hudMsg('GO BACK OUTSIDE FIRST', 1400); return; }
  if (foot.room) foot.room = null;
  if (foot.anim) return; // (already climbing in or out)
  const d = Math.hypot(foot.x - player.x, foot.z - player.z);
  if (!force && d > 4.5) {
    // your own car, parked where you left it
    if (ownCar && Math.hypot(foot.x - ownCar.x, foot.z - ownCar.z) < 4.5) { restoreOwnCar(); return footEnter(true, true); }
    // somebody else's: an NPC car right next to you gets stolen (and the police hear about it)
    const a = nearNpcCar(4.2); if (a) { if (a.drug && !a.disabled) { hudMsg("THE VAN WON'T STOP FOR YOU · WRECK IT FIRST", 1800); return; } stealCar(a); return footEnter(true, true); }
    const oc = ownCar || player; hudMsg(`WALK BACK TO ${ownCar ? 'YOUR CAR' : 'THE CAR'} TO GET IN · ${Math.round(Math.hypot(foot.x - oc.x, foot.z - oc.z))} M · OR GRAB A CAR`, 1800); return; }
  if (anim && !vr.presenting) { carInStart(); return; } // walk to the door, open it, climb in (then this runs again with anim off)
  if (vr.presenting && anim !== false) { try { Audio.door(true); } catch { } setTimeout(() => { try { Audio.door(false); } catch { } }, 520); }
  if (foot.atm) { foot.atm = null; atmPanel(false); if (atmCard) atmCard.visible = false; }
  foot.dump = null; if (foot.van) { vanDone(foot.van.c); foot.van = null; }
  foot = null; try { vrGunStep(0, null); } catch { } holdId = ''; holdVR = false; document.body.classList.remove('on-foot'); $('#footUi').hidden = true; footJoy.x = footJoy.y = 0; vr.recenterAt = performance.now() + 30; hudMsg('BACK IN THE CAR', 1000);
  if (!vr.presenting) shutDoor();
}
// VR: sticks. Left walks where your head looks (left trigger jogs), right turns you
function footStep(dt, v) {
  const dz2 = q => Math.abs(q) < 0.18 ? 0 : (q - Math.sign(q) * 0.18) / 0.82;
  const tr = dz2(v.rx); if (tr) foot.yaw -= tr * 2.1 * dt;
  camera.getWorldDirection(_fd);
  footMove(dt, dz2(v.lx), -dz2(v.ly), Math.atan2(_fd.x, _fd.z), v.trigL > 0.4 ? 3.6 : 1.6);
  vrHoldStep(); try { vrGunStep(dt, v); } catch (e) { if (!W.vrGunErr) { W.vrGunErr = 1; console.warn('[overpass] vr gun', e); } }
}
// walking for both VR and the screen: (mx, my) stick in the frame of heading h (my = forward), at up to `top` m/s
function footMove(dt, mx, my, h, top) {
  Object.assign(player.input, { throttle: 0, brake: 0, steer: 0, boost: false, handbrake: true });
  if (foot.hitCd > 0) foot.hitCd -= dt;
  if (foot.kvx || foot.kvz) { // flying from a hit: slide to a stop (walls still stop you)
    foot.x += foot.kvx * dt; foot.z += foot.kvz * dt; const f = foot.jy > 0 ? 0.4 : 4.5, k = Math.exp(-f * dt); foot.kvx *= k; foot.kvz *= k;
    if (Math.hypot(foot.kvx, foot.kvz) < 0.2) foot.kvx = foot.kvz = 0;
  }
  if (foot.down > 0) { foot.down -= dt; mx = my = 0; } // on the ground for a moment, then back up
  const m = Math.min(1, Math.hypot(mx, my)); let sp = 0;
  if (m > 0.02) {
    sp = m * top; const fx = Math.sin(h), fz = Math.cos(h), k = sp * dt / Math.hypot(mx, my);
    const dx = (fx * my - Math.cos(h) * mx) * k, dz = (fz * my + Math.sin(h) * mx) * k;
    let nx = foot.x + dx, nz = foot.z + dz;
    if (Math.hypot(nx - player.x, nz - player.z) > FOOT_LEASH) { nx = foot.x; nz = foot.z; if ((W.leashT = (W.leashT || 0) - dt) <= 0) { W.leashT = 2; hudMsg("DON'T WANDER TOO FAR FROM YOUR CAR", 1500); } }
    if (!world.frozen && world.inWater(nx, nz)) { if ((W.wetT = (W.wetT || 0) - dt) <= 0) { W.wetT = 2; hudMsg('TOO DEEP TO WADE IN', 1200); } }
    else { foot.x = nx; foot.z = nz; foot.dir = Math.atan2(dx, dz); }
  }
  foot.sp += (sp - foot.sp) * Math.min(1, dt * 8); foot.ph += foot.sp * dt * (foot.sp > 2.6 ? 2.6 : 3.2);
  // the body turns to face where it's going
  if (foot.dir != null && foot.sp > 0.3) foot.body = (foot.body ?? foot.yaw) + wrapA(foot.dir - (foot.body ?? foot.yaw)) * Math.min(1, dt * 10);
  // buildings and walls
  if (foot.room) roomClamp();
  else { const col = world.collide(foot.x, foot.z, 0.32, foot.y + 0.3); if (col) { foot.x += col.nx * col.depth; foot.z += col.nz * col.depth; } }
  // your own car is solid
  if (!foot.room) { const c = Math.cos(player.yaw), sn = Math.sin(player.yaw), dx = foot.x - player.x, dz = foot.z - player.z; let lx = dx * c - dz * sn, lz = dx * sn + dz * c; const hw = 1.2, hl = 2.55;
    if (Math.abs(lx) < hw && Math.abs(lz) < hl && foot.jy < 1.2) { if (hw - Math.abs(lx) < hl - Math.abs(lz)) lx = Math.sign(lx || 1) * hw; else lz = Math.sign(lz || 1) * hl; foot.x = player.x + lx * c + lz * sn; foot.z = player.z - lx * sn + lz * c; } }
  // follow the ground (steps, kerbs, bridges), and jumps
  let gy = foot.room ? foot.room.shop.y : world.groundY(foot.x, foot.z, foot.y + 0.7); const hfl = !foot.room && garage && garage.floorAt ? garage.floorAt(foot.x, foot.z, foot.y) : null; if (hfl) gy = hfl.y; /* in a house: its floors and stairs */ else if (!foot.room) { const inn = world.interiorAt && world.interiorAt(foot.x, foot.z, -0.3); if (inn) gy = inn.y; /* inside a walk-in shop: its floor (the ground's cut away in there) */ else { const ws = wicAt(foot.x, foot.z, -0.4); if (ws && Number.isFinite(ws.sh.y)) gy = Number.isFinite(gy) ? Math.max(gy, ws.sh.y) : ws.sh.y; else if (Number.isFinite(gy) && world.surfaceLift) gy += world.surfaceLift(foot.x, foot.z, gy); } } if (Number.isFinite(gy)) foot.y += (gy - foot.y) * Math.min(1, dt * 12);
  if (foot.jy > 0 || foot.jv > 0) { foot.jv -= 18 * dt; foot.jy += foot.jv * dt; if (foot.jy <= 0) { foot.jy = 0; foot.jv = 0; try { Audio.thud && Audio.thud(0.08); } catch { } } }
  if (foot.atkT > 0) foot.atkT -= dt; meleeStep(dt);
  // footsteps
  if (foot.sp > 0.5 && !foot.jy) { const st = Math.floor(foot.ph / Math.PI); if (st !== foot.step) { foot.step = st; try { if (vr.presenting) vr.pulse(0.06, 15); } catch { } } }
}
// a car (box hw x hl, heading yaw, speed sp) against you on foot: pushed aside when it's slow, knocked flying when it isn't
function footCarHit(cx, cz, cy, yaw, sp, hw, hl, onHit) {
  if (!foot || Math.abs((foot.y + foot.jy) - (cy || 0)) > 2.2) return false;
  const c = Math.cos(yaw), sn = Math.sin(yaw), dx = foot.x - cx, dz = foot.z - cz; let lx = dx * c - dz * sn, lz = dx * sn + dz * c; const W2 = hw + 0.3, L2 = hl + 0.3;
  if (Math.abs(lx) >= W2 || Math.abs(lz) >= L2) return false;
  const front = lz > 0 && L2 - Math.abs(lz) < W2 - Math.abs(lx); // caught by the bumper rather than the side
  if (front) lz = L2; else lx = Math.sign(lx || 1) * W2;
  foot.x = cx + lx * c + lz * sn; foot.z = cz - lx * sn + lz * c;
  const speed = Math.abs(sp || 0);
  if (speed > 2.5 && !(foot.hitCd > 0)) {
    const fx = Math.sin(yaw) * Math.sign(sp || 1), fz = Math.cos(yaw) * Math.sign(sp || 1), ax = dx / (Math.hypot(dx, dz) || 1), az = dz / (Math.hypot(dx, dz) || 1);
    foot.kvx = fx * speed * 0.75 + ax * 2.5; foot.kvz = fz * speed * 0.75 + az * 2.5;
    foot.jv = Math.min(9, 2.5 + speed * 0.28); foot.jy = Math.max(foot.jy, 0.01); foot.down = Math.min(2.6, 0.9 + speed * 0.06); foot.hitCd = 1.2; foot.spin = (Math.random() - 0.5) * 6;
    hurt(Math.min(60, 6 + speed * 2.2)); camShake = Math.max(camShake, Math.min(0.8, 0.2 + speed * 0.03));
    try { Audio.thud(Math.min(1, 0.3 + speed / 25)); } catch { } try { if (vr.presenting) vr.pulse(1, 200); } catch { }
    hudMsg(speed > 14 ? 'HIT BY A CAR!' : 'KNOCKED OVER!', 1400);
    try { onHit && onHit(); } catch { }
  }
  return true;
}
BS('54 car radio');
// ---------- car radio (radio.js): real stations from radio-browser.info, on the air around where you are ----------
const radio = (() => { try { if (!RDO.Radio) return null; const r = new RDO.Radio(); r.vol = S.radioVol ?? 0.7; return r; } catch (e) { console.warn('[overpass] radio off', e); return null; } })();
const escR = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const bars = k => `<span class="rd-bars">${[0.15, 0.4, 0.65, 0.85].map(t => `<u class="${k > t ? 'on' : ''}"></u>`).join('')}</span>`;
function radioWhere() { const [la, lo] = myLatLon(); const h = (scrapbook && scrapbook.here) || {}; return { la, lo, region: h.region || '', cc: h.cc || '' }; }
function radioScanIfNeeded(force) { if (!radio || mode !== 'world') return; const w = radioWhere(); if (force ? !radio.list.length || radio.needScan(w.la, w.lo, w.region) : radio.needScan(w.la, w.lo, w.region)) radio.scan(w.la, w.lo, w.region, w.cc); }
function renderRadio() {
  const el = $('#radioPane'); if (!el) return;
  if (!radio) { el.innerHTML = '<h3>Radio</h3><p class="sub">The radio could not load.</p>'; return; }
  const w = radioWhere(), cur = radio.cur, st = radio.status;
  const msg = radio.scanning ? 'Scanning the airwaves…' : st === 'offline' ? "Couldn't reach the radio directory. Check your connection and scan again." : !radio.list.length ? 'No stations found here yet.' : `${radio.list.length} stations you can pick up around ${escR(((scrapbook && scrapbook.here) || {}).name || 'here')}`;
  el.innerHTML = `<h3>Radio</h3><p class="sub">Real internet radio stations near where you're driving. Local stations fade into static as you drive out of range.</p>
    <div class="rd-now">${cur ? `<b>📻 ${escR(cur.name)}</b><small>${escR([cur.place, cur.tags.join(' · ')].filter(Boolean).join(' · '))}${cur.km != null ? ` · ${Math.round(cur.km)} km away` : ''} · ${st === 'playing' ? 'on air' : st === 'error' ? "this station isn't playing right now" : 'tuning…'}</small>` : '<b>📻 Radio off</b><small>Pick a station below</small>'}</div>
    <div class="rd-top"><button class="ghost sm" data-rd="prev" ${radio.list.length ? '' : 'disabled'}>◀ Prev</button><button class="ghost sm" data-rd="next" ${radio.list.length ? '' : 'disabled'}>Next ▶</button><button class="ghost sm" data-rd="off" ${cur ? '' : 'disabled'}>Turn off</button><button class="ghost sm" data-rd="scan">Scan again</button>
      <label class="rd-vol">Volume <input type="range" min="0" max="100" value="${Math.round(radio.vol * 100)}" data-rd-vol></label></div>
    <p class="sub">${msg}</p>
    <div class="rd-list">${radio.list.map(s => { const k = radio.signal(s, w.la, w.lo); return `<button class="rd-st ${cur && cur.id === s.id ? 'on' : ''}" data-rd-st="${escR(s.id)}"><div><b>${escR(s.name)}</b><small>${escR([s.place, s.tags.join(' · ')].filter(Boolean).join(' · '))}</small></div><em>${s.geo ? `${Math.round(s.km)} km` : 'regional'}</em>${bars(k)}</button>`; }).join('')}</div>
    <p class="sub" style="margin-top:10px;font-size:.75rem;opacity:.6">Station list from the community directory radio-browser.info. Streams belong to their stations.</p>`;
  el.querySelectorAll('[data-rd-st]').forEach(b => b.onclick = () => { const s = radio.list.find(x => x.id === b.dataset.rdSt); if (s) { radio.play(s); Audio.click(); } });
  el.querySelectorAll('[data-rd]').forEach(b => b.onclick = () => { const a = b.dataset.rd; Audio.click(); if (a === 'prev') radio.step(-1); else if (a === 'next') radio.step(1); else if (a === 'off') radio.stop(); else if (a === 'scan') { radio.scanAt = null; radioScanIfNeeded(true); } });
  const v = el.querySelector('[data-rd-vol]'); if (v) v.oninput = () => { radio.vol = +v.value / 100; S.radioVol = radio.vol; try { saveSettings(); } catch { } };
}
if (radio) {
  radio.onChange = () => { if (paused && tab === 'radio') renderRadio(); try { if (phoneOS) phoneOS.dirty = true; } catch { } };
  radio.onLost = s => {
    hudMsg(`📻 LOST ${s.name.toUpperCase()}`, 2000);
    const w = radioWhere(); let best = null, bk = 0.5; for (const x of radio.list) { const k = radio.signal(x, w.la, w.lo); if (k > bk) { bk = k; best = x; } }
    if (best) setTimeout(() => { if (!radio.cur) { radio.play(best); hudMsg(`📻 ${best.name.toUpperCase()}`, 1800); } }, 1200);
  };
}
function radioStep(dt) {
  if (!radio) return; const el = $('#rTuner');
  if (mode !== 'world') { if (radio.cur) radio.stop(); if (el && !el.hidden) el.hidden = true; return; }
  if (radio.cur) {
    // the radio is in the car: out on foot it fades as you walk away (silent ~25 m off) and comes back as you return
    let near = 1; if (foot) { const d = Math.hypot(foot.x - player.x, foot.z - player.z); near = Math.max(0, Math.min(1, 1 - (d - 2.5) / 22)); near *= near; }
    if ((W.radPhT = (W.radPhT || 0) - dt) <= 0) { W.radPhT = 0.5; try { if (phoneOS && phoneOS.app === 'radio') phoneOS.dirty = true; } catch { } }
    const [cla, clo] = world.unproj(player.x, player.z), w = radioWhere(); radio.update(dt, cla, clo, false, near); w.la = cla; w.lo = clo; if ((W.radioScanT = (W.radioScanT || 0) - dt) <= 0) { W.radioScanT = 20; radioScanIfNeeded(false); } }
  if (el) {
    const show = !vr.presenting && !W.photo && !foot; /* in the car only: on foot it's the phone's Radio app */ if (el.hidden === show) el.hidden = !show; if (!show) return;
    const on = !!radio.cur, a = on ? RDO.stationAbbr(radio.cur.name) : { ab: radio.scanning ? 'SCAN' : 'OFF', freq: radio.scanning ? '…' : 'radio' };
    el.classList.toggle('off', !on); const b = el.querySelector('.rt-mid b'), sm = el.querySelector('.rt-mid small');
    const ab = on ? a.ab : '📻 ' + a.ab; if (b.textContent !== ab) b.textContent = ab; const fr = on ? (a.freq || (radio.cur.place || '').split(',')[0]) : a.freq; if (sm.textContent !== fr) sm.textContent = fr;
    if (on) { const k = radio.sig; el.querySelectorAll('.rt-mid i u').forEach((u, i) => u.classList.toggle('on', k > [0.15, 0.4, 0.65, 0.85][i])); }
  }
}
// the tuner: ◀ / ▶ change station (scanning first if needed), the middle turns the radio on (strongest station) or off; hold it for the list
async function radioTune(dir) {
  if (!radio || mode !== 'world') return;
  if (!radio.list.length || radio.scanning) { const w = radioWhere(); await radio.scan(w.la, w.lo, w.region, w.cc); if (!radio.list.length) { hudMsg('📻 NO STATIONS FOUND HERE', 1600); return; } }
  if (dir === 0) {
    if (radio.cur) { radio.stop(); hudMsg('📻 RADIO OFF', 900); return; }
    const w = radioWhere(); let best = radio.list[0], bk = -1; for (const x of radio.list) { const k = radio.signal(x, w.la, w.lo); if (k > bk) { bk = k; best = x; } }
    radio.play(best);
  } else radio.step(dir);
  if (radio.cur) hudMsg(`📻 ${radio.cur.name.toUpperCase()}`, 1600);
}
BS('55 holding hands');
// ---------- holding hands (on foot, with a friend who's on foot too) ----------
// Either of you reaches out (🤝 / H, or in VR squeeze your grip near their hand); once you've both reached for each other you're
// holding hands: your hands meet between you and you can't drift more than a stride apart (pulling each other along).
let holdId = '', holdVR = false, holdAskSeen = '';
function walkersNear(r) { const out = []; if (!foot) return out; for (const [id, rm] of W.remotes) if (rm.walker) { const d = Math.hypot(rm.walker.x - foot.x, rm.walker.z - foot.z); if (d < r) out.push({ id, w: rm.walker, d }); } return out.sort((a, b) => a.d - b.d); }
const holding = () => { if (!holdId || !foot) return null; const pl = net.players.get(holdId), rm = W.remotes.get(holdId); return pl && pl.hh === net.myId && rm && rm.walker ? rm.walker : null; };
function handToggle() {
  if (!foot) return;
  if (holdId) { const n = (net.players.get(holdId) || {}).name || 'them'; holdId = ''; holdVR = false; hudMsg(`LET GO OF ${n.toUpperCase()}'S HAND`, 1200); return; }
  const c = walkersNear(2.4)[0]; if (!c) { hudMsg('GET CLOSER TO A FRIEND TO HOLD HANDS', 1400); return; }
  holdId = c.id; const pl = net.players.get(c.id) || {}; hudMsg(pl.hh === net.myId ? `HOLDING HANDS WITH ${String(pl.name || '').toUpperCase()} 💞` : `REACHING OUT TO ${String(pl.name || 'THEM').toUpperCase()}…`, 1800);
}
function holdStep(dt) {
  const btn = $('#fHand');
  if (!foot || !net.active) { if (holdId) holdId = ''; if (btn && !btn.hidden) btn.hidden = true; return; }
  // someone reaching for me?
  let asker = null; for (const [id, pl] of net.players) if (pl.hh === net.myId && holdId !== id) { const rm = W.remotes.get(id); if (rm && rm.walker && Math.hypot(rm.walker.x - foot.x, rm.walker.z - foot.z) < 3) { asker = { id, pl }; break; } }
  if (asker && holdAskSeen !== asker.id) { holdAskSeen = asker.id; hudMsg(`${String(asker.pl.name || 'A FRIEND').toUpperCase()} WANTS TO HOLD YOUR HAND · ${vr.presenting ? 'SQUEEZE NEAR THEIR HAND' : matchMedia('(pointer:coarse)').matches ? 'TAP 🤝' : 'PRESS H'}`, 2600); }
  if (!asker) holdAskSeen = '';
  const w = holding();
  if (btn) { const show = !!(holdId || asker || walkersNear(2.4).length); if (btn.hidden === show) btn.hidden = !show; btn.classList.toggle('on', !!w); btn.classList.toggle('ask', !w && !!asker); }
  if (holdId && !net.players.get(holdId)) holdId = '';
  if (!w) return;
  // stay within reach: pulled along when they walk off, pushed apart if you bump
  const dx = w.x - foot.x, dz = w.z - foot.z, d = Math.hypot(dx, dz);
  if (d > 7) { holdId = ''; hudMsg('LOST HOLD', 1000); return; }
  if (d > 1.25) { const k = Math.min(1, dt * 6) * (d - 1.25); foot.x += dx / d * k; foot.z += dz / d * k; }
  else if (d < 0.55 && d > 0.01) { const k = (0.55 - d) * 0.5; foot.x -= dx / d * k; foot.z -= dz / d * k; }
  if ((W.holdBuzz = (W.holdBuzz || 0) - dt) <= 0 && vr.presenting) { W.holdBuzz = 1.5; try { vr.pulse(0.08, 30); } catch { } }
}
// where our joined hands meet (world): between us, at hand height
const _hm = new THREE.Vector3(), _hl = new THREE.Vector3();
function handMeet(ax, ay, az, bx, by, bz) { return _hm.set((ax + bx) / 2, Math.min(ay, by) - 0.72, (az + bz) / 2); }
// bend a standing person's arm on the side facing their partner so the hand reaches the meeting point
function reachFor(d, meet) {
  d.g.updateWorldMatrix(true, false); _hl.copy(meet); d.g.worldToLocal(_hl);
  const i = _hl.x >= 0 ? 1 : 0; _hl.y = Math.max(-0.85, Math.min(-0.35, _hl.y)); // _wa[1] is the +X (left) hand
  const T = [null, null]; T[i] = _hl.clone(); return T;
}
// VR: squeeze your grip next to a friend's hand to take it; let go of the grip to let go
function vrHoldStep() {
  if (!foot || !vr.presenting) return;
  let squeezing = false, took = null;
  for (const h of vr.hands) {
    const gp = h.src && h.src.gamepad; if (!gp || !gp.buttons[1] || !gp.buttons[1].pressed) continue; squeezing = true;
    const p = vr.palmPos(h, new THREE.Vector3());
    for (const c of walkersNear(2.6)) for (const a of c.w.d.arms || []) { const hp = new THREE.Vector3(); a.hand.getWorldPosition(hp); if (hp.distanceTo(p) < 0.35) { took = c.id; break; } }
  }
  if (took && holdId !== took) { holdId = took; holdVR = true; try { vr.pulse(0.6, 80); } catch { } }
  if (!squeezing && holdVR) { holdId = ''; holdVR = false; }
}
BS('56 the weapon box');
// ---------- the weapon box (top right, like GTA): what you're holding, and the reload filling back up. Tap it on foot to switch ----------
function wpnHudStep() {
  const el = $('#wpnHud'); if (!el) return;
  const w = foot ? footWeapon() : myWeapon(), show = mode === 'world' && !paused && (!!foot || !!w);
  if (el.hidden === show) el.hidden = !show; if (!show) return;
  const id = w ? w.id : 'fists', icon = w ? (WICON[w.id] || '🔫') : '👊', name = w ? w.name : 'Fists';
  if (el.dataset.w !== id) { el.dataset.w = id; el.querySelector('b').textContent = icon; el.querySelector('small').textContent = name.toUpperCase(); el.classList.toggle('fists', !w); }
  const k = w && w.cd && wfx ? 1 - Math.max(0, Math.min(1, (wfx.cd || 0) / w.cd)) : 1;
  el.querySelector('u').style.width = Math.round(k * 100) + '%'; el.classList.toggle('cycle', !!foot && pack.own.length > 0);
}
BS('57 gas station mini-marts');
// ---------- gas station mini-marts: walk in, and (if you like) rob the till ----------
// Every generated gas station shop is hollow with a door. Walk up to the till and press attack (👊 / J) to rob it: the cashier
// puts their hands up and empties the till into your points, and the police get a call (one star). Each till takes a while to refill.
const ROB_KEY = 'osm.robbed.v1', ROB_REFILL = 6 * 60e3;
const robbed = (() => { try { return JSON.parse(sessionStorage.getItem(ROB_KEY) || '{}') || {}; } catch { return {}; } })();
const clerks = new Map(); // poi key -> { sp, p }
function shopAt(x, z, pad = 0) {
  for (const p of world.pois) {
    if ((p.kind !== 'fuel' && p.kind !== 'babka' && p.kind !== 'store32') || !p.shop || (!p.shop.room && (Math.abs(p.x - x) > 30 || Math.abs(p.z - z) > 30))) continue;
    if (p.shop.room && (!foot || foot.room !== p)) continue; // (a Båbka's shop room is somewhere else: only when you're in it)
    const sh = p.shop, c = Math.cos(p.yaw), sn = Math.sin(p.yaw), dx = x - p.x, dz = z - p.z, lx = dx * c - dz * sn, lz = dx * sn + dz * c;
    if (Math.abs(lx - sh.x) < sh.w / 2 - pad && Math.abs(lz - sh.z) < sh.d / 2 - pad) return { p, sh, lx, lz };
  }
  return null;
}
BS('58 CashYou ATMs');
// ---------- CashYou ATMs: put your card in, deposit or withdraw, take your card back ----------
// On a screen: 💳 (or B) at the machine: your person turns to it, takes the card from their pocket and slides it into the slot, the
// cash machine's screen opens (deposit / withdraw), and when you're done the card comes back out and goes back in the pocket.
// In VR: step up to it and your card goes in by itself; then use CashYou on your phone (withdrawing works while you're at it).
const _atmV = new THREE.Vector3(), _atmL = new THREE.Vector3();
function atmNear(R = 1.0) {
  if (!foot || foot.anim) return null; let best = null, bd = R;
  for (const a of world.atms || []) {
    if (Math.abs(a.x - foot.x) > 4 || Math.abs(a.z - foot.z) > 4 || Math.abs(a.y - foot.y) > 1.6) continue;
    const sx = a.x + Math.sin(a.yaw) * 0.78, sz = a.z + Math.cos(a.yaw) * 0.78, d = Math.hypot(foot.x - sx, foot.z - sz); if (d < bd) { bd = d; best = a; }
  }
  return best;
}
const atmWorld = (a, p, out = _atmV) => { const c = Math.cos(a.yaw), sn = Math.sin(a.yaw); return out.set(a.x + p[0] * c + p[2] * sn, a.y + p[1], a.z - p[0] * sn + p[2] * c); };
function atmCanWithdraw() { return !!(foot && (foot.atm && foot.atm.ph === 'menu' || vrAtm && vrAtm.ph === 'in')) || !!(garage && garage.bankNear); }
let atmCard = null, atmCash = null, atmEl = null;
function atmProps() {
  if (!atmCard) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.003, 0.085), new THREE.MeshStandardMaterial({ color: '#2ecc71', roughness: 0.35, metalness: 0.4 })); const chip = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.004, 0.01), new THREE.MeshStandardMaterial({ color: '#d4b04a', metalness: 0.9, roughness: 0.3 })); chip.position.set(0.012, 0.001, 0.02); m.add(chip); atmCard = m; atmCard.visible = false; scene.add(atmCard); }
  if (!atmCash) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.012, 0.065), new THREE.MeshStandardMaterial({ color: '#7bc96f', roughness: 0.8 })); atmCash = m; atmCash.visible = false; scene.add(atmCash); }
}
function atmStart(a) {
  if (!foot || foot.atm) return false; atmProps();
  if (vr.presenting) return false; // (VR: the card goes in as you walk up, see vrAtmStep)
  const sx = a.x + Math.sin(a.yaw) * 0.72, sz = a.z + Math.cos(a.yaw) * 0.72;
  foot.atm = { a, ph: 'walk', t: 0, from: [foot.x, foot.z], to: [sx, sz], b0: foot.body ?? foot.yaw, tap: 0, cash: 0 };
  try { phoneScr.open_ && phoneScr.close(); } catch { }
  return true;
}
function atmPanel(show) {
  if (!atmEl) {
    atmEl = document.createElement('div'); atmEl.id = 'atmUI'; atmEl.className = 'atm-ui'; atmEl.hidden = true; document.body.appendChild(atmEl);
    atmEl.addEventListener('pointerdown', e => e.stopPropagation());
    atmEl.addEventListener('click', e => { const b = e.target.closest('[data-atm]'); if (!b || !foot || !foot.atm) return; const v = b.dataset.atm;
      if (v === 'done') { atmDone(); return; }
      const [op, amt] = v.split(':'); foot.atm.tap = 0.35; try { Audio.beep && Audio.beep(true); } catch { }
      const n = bankOp(op, amt); if (n > 0 && op === 'out') foot.atm.cash = 1.1; // take the notes from the cash slot
      atmPanel(true); });
  }
  atmEl.hidden = !show; if (!show) return;
  const on = Math.floor(W.score || 0);
  atmEl.innerHTML = `<div class="atm-h"><b>CashYou</b><small>ATM · card accepted</small></div>
    <div class="atm-row"><span>Cash on you</span><b>$${on.toLocaleString()}</b></div><div class="atm-row"><span>CashYou balance</span><b>$${bankPts.toLocaleString()}</b></div>
    <div class="atm-btns"><button data-atm="in:all" ${on ? '' : 'disabled'}>Deposit all</button><button data-atm="in:1000" ${on ? '' : 'disabled'}>Deposit $1,000</button><button data-atm="out:1000" ${bankPts ? '' : 'disabled'}>Withdraw $1,000</button><button data-atm="out:all" ${bankPts ? '' : 'disabled'}>Withdraw all</button></div>
    <button class="atm-done" data-atm="done">Done · take card</button>`;
}
function atmDone() { if (!foot || !foot.atm || foot.atm.ph === 'out') return; foot.atm.ph = 'out'; foot.atm.t = 0; atmPanel(false); try { Audio.click(); } catch { } }
// the walker's ATM moves (called in place of walking, while it's going on)
function atmStep(dt) {
  const A = foot.atm, a = A.a; A.t += dt; if (A.tap > 0) A.tap -= dt; if (A.cash > 0) A.cash -= dt;
  Object.assign(player.input, { throttle: 0, brake: 0, steer: 0, boost: false, handbrake: true }); foot.sp = 0;
  if (A.ph === 'walk') { const k = _ease(Math.min(1, A.t / 0.4)); foot.x = A.from[0] + (A.to[0] - A.from[0]) * k; foot.z = A.from[1] + (A.to[1] - A.from[1]) * k; foot.body = foot.yaw = A.b0 + wrapA(a.yaw + Math.PI - A.b0) * k; if (A.t >= 0.4) { A.ph = 'card'; A.t = 0; } return; }
  if (A.ph === 'card') { if (A.t >= 0.95) { A.ph = 'menu'; A.t = 0; try { Audio.beep && Audio.beep(true); } catch { } atmPanel(true); } else if (A.t >= 0.62 && !A.in) { A.in = true; try { Audio.click(); } catch { } } return; }
  if (A.ph === 'menu') { if (Math.hypot(footJoy.x, footJoy.y) > 0.5 || keys.KeyW || keys.KeyS || keys.KeyA || keys.KeyD || keys.ArrowUp || keys.ArrowDown) atmDone(); return; } // (walking off takes your card)
  if (A.ph === 'out' && A.t >= 0.95) { foot.atm = null; if (atmCard) atmCard.visible = false; if (atmCash) atmCash.visible = false; }
}
// arms and the card / notes (from footBody)
function atmPose(d) {
  const A = foot.atm, a = A.a; atmProps(); d.g.updateMatrixWorld(true);
  const pocket = _atmL.set(-0.2, -0.62, 0.02), slot = d.g.worldToLocal(atmWorld(a, a.L.card).clone()), pad = d.g.worldToLocal(atmWorld(a, a.L.pad).clone()), cash = d.g.worldToLocal(atmWorld(a, a.L.cash).clone());
  let hand = pocket.clone(), card = null; // card: 0 in the hand .. 1 in the slot
  if (A.ph === 'card') { const t = A.t, k1 = _ease(t / 0.45), k2 = _ease((t - 0.45) / 0.3); hand.lerp(slot.clone().add(_fk2.set(0, 0, 0.12)), k1).lerp(slot.clone().add(_fk2.set(0, 0, 0.03)), k2); card = t > 0.08 ? k2 : null; if (t > 0.82) card = 1; }
  else if (A.ph === 'menu') { hand.set(-0.16, -0.55, 0.3); if (A.tap > 0) hand.lerp(pad.clone().add(_fk2.set(0, 0.03, 0)), Math.sin(Math.PI * (1 - A.tap / 0.35))); if (A.cash > 0) { const k = Math.sin(Math.PI * Math.min(1, (1.1 - A.cash) / 0.7)); hand.lerp(cash.clone().add(_fk2.set(0, 0, 0.05)), k); } card = 1; }
  else if (A.ph === 'out') { const t = A.t, k1 = _ease(t / 0.3), k2 = _ease((t - 0.35) / 0.5); hand.copy(slot).add(_fk2.set(0, 0, 0.05)); hand.lerp(pocket, k2); card = t < 0.3 ? 1 - k1 : 0; if (t < 0.12) hand.lerp(_fk2.set(-0.16, -0.55, 0.3), 1 - t / 0.12); }
  _wa[0].copy(hand); d.setArms(_wa);
  // the card: in the fingers, or sliding into / out of the slot
  if (card == null || (A.ph === 'out' && A.t > 0.9)) atmCard.visible = false;
  else { atmCard.visible = true; const sw = atmWorld(a, a.L.card).clone(), hw = d.g.localToWorld(hand.clone()); const out = _fk2.set(Math.sin(a.yaw), 0, Math.cos(a.yaw));
    const inSlot = sw.clone().addScaledVector(out, 0.035 - 0.07 * Math.min(1, card)); atmCard.position.copy(card <= 0 ? hw : hw.lerp(inSlot, Math.min(1, card * 1.4))); atmCard.rotation.set(0, a.yaw, 0); atmCard.visible = !(A.ph === 'menu'); }
  // notes: appear in the cash slot when you withdraw, then go with your hand
  if (A.cash > 0) { atmCash.visible = true; const cw2 = atmWorld(a, a.L.cash).clone(), hw = d.g.localToWorld(hand.clone()), k = Math.max(0, Math.min(1, (0.8 - A.cash) / 0.5)); atmCash.position.copy(cw2.lerp(hw, k)); atmCash.rotation.set(0, a.yaw, 0); } else atmCash.visible = false;
}
// VR: walk up and the card slides in from your hand; walk away and it comes back
let vrAtm = null;
function vrAtmStep(dt) {
  if (!vr.presenting || !foot) { if (vrAtm) { vrAtm = null; if (atmCard) atmCard.visible = false; } return; }
  const a = atmNear(0.9);
  if (!vrAtm && a) { atmProps(); vrAtm = { a, ph: 'in', t: 0 }; try { Audio.click(); vr.pulse(0.4, 40, 'right'); phoneOS.open('bank'); } catch { } hudMsg('💳 CARD IN · CASHYOU ON YOUR PHONE', 2000); }
  if (!vrAtm) return; vrAtm.t += dt; const A = vrAtm;
  if (A.ph === 'in' && atmNear(1.4) !== A.a) { A.ph = 'out'; A.t = 0; try { Audio.click(); vr.pulse(0.4, 40, 'right'); } catch { } }
  const h = vr.hands.find(x => x.src && x.src.handedness === 'right'), hp = h ? (vr.palmPos ? vr.palmPos(h, new THREE.Vector3()) : h.grip.getWorldPosition(new THREE.Vector3())) : null;
  const sw = atmWorld(A.a, A.a.L.card).clone(), k = A.ph === 'in' ? Math.min(1, A.t / 0.5) : 1 - Math.min(1, A.t / 0.5);
  atmCard.visible = k < 0.98 && !!hp; if (hp) { atmCard.position.copy(hp).lerp(sw, _ease(k)); atmCard.rotation.set(0, A.a.yaw, 0); }
  if (A.ph === 'out' && A.t >= 0.5) { vrAtm = null; atmCard.visible = false; }
}
BS('59 dumpsters behind buildings');
// ---------- dumpsters behind buildings ----------
// Each one is empty, or has a few rubbish bags in it; now and then there's a gun under the bags.
// Screen: 🗑️ (or B): your person lifts the lid; empty: a look in; bags: a rummage (sometimes something small turns up); a gun: they
// haul the bags out one at a time onto the ground, reach right down and come up with it.
// VR: nothing is animated for you: grab the lid's front edge (grip) and lift it open, grab the bags and pull them out (let go outside
// the bin and they drop on the ground), then grab the gun. With bags and no gun, dig your hand about among them for a moment.
const DUMP_REFILL = 8 * 60000, dumpState = new Map(), dumpVis = new Map(), BAG_SLOTS = [[-0.45, 0.05], [0.25, -0.12], [0.62, 0.18]];
let dumpRes = null;
function dumpRes_() {
  if (!dumpRes) dumpRes = { lid: (() => { const g = new THREE.BoxGeometry(0.92, 0.04, 1.14); g.translate(0, 0.02, 0.57); return g; })(), lidM: new THREE.MeshStandardMaterial({ color: '#1b1e22', roughness: 0.6, metalness: 0.3 }),
    bag: new THREE.SphereGeometry(0.3, 12, 9), bagM: new THREE.MeshStandardMaterial({ color: '#111214', roughness: 0.35, metalness: 0.1 }), knot: new THREE.ConeGeometry(0.07, 0.14, 7) };
  return dumpRes;
}
function dumpGet(d) { // what's in it (rolled again once it's had time to fill up)
  let st = dumpState.get(d.key);
  if (!st || (st.looted && Date.now() - st.looted > DUMP_REFILL)) {
    const r = Math.random(), empty = r < 0.25, nb = empty ? 0 : 1 + Math.floor(Math.random() * 3), gq = Math.random();
    const gun = !empty && Math.random() < 0.085 ? (gq < 0.62 ? 'pistol' : gq < 0.77 ? 'uzi' : gq < 0.89 ? 'tec9' : 'bat') : null;
    st = { empty, gun, bags: Array.from({ length: nb }, (_, k) => ({ k, out: false, at: null, held: null, drop: 0 })), open: st ? st.open : 0, want: 0, looted: 0, dug: false };
    if (gun && st.bags.length < 2) st.bags.push({ k: st.bags.length, out: false, at: null, held: null, drop: 0 }); // (a gun's always under a couple of bags)
    dumpState.set(d.key, st); const v = dumpVis.get(d.key); if (v) dumpVisDrop(d.key);
  }
  return st;
}
function dumpVisMake(d, st) {
  const R = dumpRes_(), g = new THREE.Group(); g.position.set(d.x, d.y, d.z); g.rotation.y = d.yaw; scene.add(g);
  const lids = [-0.47, 0.47].map(x => { const p = new THREE.Group(); p.position.set(x, 1.2, -0.56); const m = new THREE.Mesh(R.lid, R.lidM); m.castShadow = true; p.add(m); g.add(p); return p; });
  const bags = st.bags.map(b => { const m = new THREE.Group(), s = new THREE.Mesh(R.bag, R.bagM); s.scale.set(1, 0.85, 0.9); s.castShadow = true; const kn = new THREE.Mesh(R.knot, R.bagM); kn.position.y = 0.29; m.add(s, kn); g.add(m); return m; });
  let gun = null; if (st.gun && WPN.handGunModel) { gun = WPN.handGunModel(st.gun); gun.rotation.set(0, 0.6, Math.PI / 2); gun.position.set(-0.1, 0.2, 0.05); g.add(gun); }
  const v = { g, lids, bags, gun }; dumpVis.set(d.key, v); return v;
}
function dumpVisDrop(key) { const v = dumpVis.get(key); if (!v) return; scene.remove(v.g); v.g.traverse(o => { if (o.isMesh && o.geometry && !Object.values(dumpRes || {}).includes(o.geometry)) o.geometry.dispose(); }); dumpVis.delete(key); }
const _dv = new THREE.Vector3(), _dv2 = new THREE.Vector3();
// the dumpsters near you: lids, bags and guns where they are
function dumpVisStep(dt) {
  const ref = foot || player, near = new Set();
  for (const d of world.dumpsters || []) {
    if (Math.abs(d.x - ref.x) > 45 || Math.abs(d.z - ref.z) > 45) continue; near.add(d.key);
    const st = dumpGet(d), v = dumpVis.get(d.key) || dumpVisMake(d, st);
    st.open += (st.want - st.open) * Math.min(1, dt * (st.want > st.open ? 5 : 8)); if (st.lidHeld == null) for (const l of v.lids) l.rotation.x = -st.open * 1.95; else for (const l of v.lids) l.rotation.x = -st.lidHeld;
    if (st.want === 0 && st.open < 0.02 && st.closing) { st.closing = false; try { Audio.thud && Audio.thud(0.25); } catch { } }
    st.bags.forEach((b, i) => { const m = v.bags[i]; if (!m) return;
      if (b.held) { m.position.copy(v.g.worldToLocal(_dv.copy(b.held))); m.rotation.z = Math.sin(performance.now() / 160) * 0.15; return; }
      if (b.out) { if (!b.at) b.at = [(i % 2 ? 1 : -1) * (1.45 + i * 0.25), 0.7 + i * 0.25]; b.drop = Math.min(1, b.drop + dt * 3); const [x, z] = b.at, y0 = b.from ? b.from[1] : 1.3, y = y0 + (0.24 - y0) * b.drop * b.drop; m.position.set(b.from ? b.from[0] + (x - b.from[0]) * b.drop : x, y, b.from ? b.from[2] + (z - b.from[2]) * b.drop : z); m.rotation.set(0.25, i, 0.1); return; }
      const [x, z] = BAG_SLOTS[i % 3]; m.position.set(x, 0.44 + Math.floor(i / 3) * 0.3 + (b.wob || 0), z); m.rotation.set(0, i * 1.7, 0); if (b.wob) b.wob *= 0.85; });
    if (v.gun) v.gun.visible = !!st.gun;
  }
  for (const k of [...dumpVis.keys()]) if (!near.has(k)) dumpVisDrop(k);
}
function dumpNear(R = 1.3) {
  if (!foot || foot.anim || foot.room || !world.dumpsters) return null; let best = null, bd = R;
  for (const d of world.dumpsters) { if (Math.abs(d.x - foot.x) > 4 || Math.abs(d.z - foot.z) > 4) continue; const fx = d.x + Math.sin(d.yaw) * 1.05, fz = d.z + Math.cos(d.yaw) * 1.05, dd = Math.hypot(foot.x - fx, foot.z - fz); if (dd < bd) { bd = dd; best = d; } }
  return best;
}
function dumpStart(d) {
  if (!foot || foot.dump) return false; const st = dumpGet(d);
  if (st.looted) { hudMsg(st.empty ? '🗑️ STILL EMPTY' : '🗑️ NOTHING BUT TRASH · YOU ALREADY WENT THROUGH IT', 1800); return true; }
  const plan = st.empty ? ['open', 'look'] : st.gun ? ['open', ...st.bags.filter(b => !b.out).map(() => 'pull'), 'reach', 'gun'] : ['open', 'rummage'];
  foot.dump = { d, st, plan, ph: 0, t: 0, b0: foot.body ?? foot.yaw, from: [foot.x, foot.z], to: [d.x + Math.sin(d.yaw) * 0.84, d.z + Math.cos(d.yaw) * 0.84] };
  return true;
}
const DUMP_T = { open: 0.75, look: 1.0, pull: 0.95, reach: 0.9, gun: 0.75, rummage: 1.5 };
function dumpGiveGun(st) {
  const id = st.gun, w = WPN.handById(id); st.gun = null; st.looted = Date.now(); if (!w) return;
  if (!pack.own.includes(id)) { pack.own.push(id); pack.eq = id; WPN.savePack(pack); hudMsg(`🗑️ ${WICON[id] || '🔫'} SOMEONE THREW AWAY ${/^[aeiou]/i.test(w.name) ? 'AN' : 'A'} ${w.name.toUpperCase()}! · IT'S YOURS`, 2600); try { Audio.chime(8); } catch { } }
  else { const n = 40 + Math.floor(Math.random() * 81); W.score += n; hudMsg(`🗑️ ANOTHER ${w.name.toUpperCase()} · YOU SELL IT ON · +$${n}`, 2200); try { Audio.chime(3); } catch { } }
}
function dumpRummageLoot(st) { // bags, no gun: something small, now and then
  st.looted = Date.now(); const r = Math.random(), give = id => { food.bag.push(id); }, R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  if (r < 0.04) { player.hp = Math.max(1, (player.hp || 0) - 6); hudMsg('🦝 A RACCOON! IT HISSES AND SCRATCHES YOU', 2000); try { Audio.thud && Audio.thud(0.4); } catch { } return; }
  if (r < 0.36) { const n = R(5, 60); W.score += n; hudMsg(`🗑️ LOOSE CHANGE IN THE BAGS · +$${n}`, 1800); }
  else if (r < 0.44) { const n = R(100, 300); W.score += n; hudMsg(`🗑️ A WAD OF CASH · +$${n}`, 2000); }
  else if (r < 0.56) { const id = Math.random() < 0.5 ? 'chips' : 'soda'; give(id); hudMsg(`🗑️ ${id === 'chips' ? '🥔 AN UNOPENED BAG OF CRISPS' : '🥫 A SEALED CAN OF SODA'}`, 1800); }
  else if (r < 0.63) { give('cigs'); give('cigs'); hudMsg('🗑️ 🚬 A HALF-EMPTY PACK OF CIGARETTES', 1800); }
  else if (r < 0.67) { try { myTickets.push(newTicket('lucky')); saveTickets(); } catch { } hudMsg('🗑️ 🎟️ AN UNSCRATCHED LUCKY 7S TICKET · IN YOUR GARAGE', 2200); }
  else { hudMsg('🗑️ JUST TRASH · EW', 1500); return; }
  try { Audio.chime(3); } catch { }
}
function dumpStep(dt) {
  const D = foot.dump, d = D.d, st = D.st; D.t += dt; Object.assign(player.input, { throttle: 0, brake: 0, steer: 0, boost: false, handbrake: true }); foot.sp = 0;
  { const k = _ease(Math.min(1, (D.ph === 0 ? D.t : 1) / 0.35)); foot.x = D.from[0] + (D.to[0] - D.from[0]) * k; foot.z = D.from[1] + (D.to[1] - D.from[1]) * k; foot.body = foot.yaw = D.b0 + wrapA(d.yaw + Math.PI - D.b0) * k; }
  const ph = D.plan[D.ph], T = DUMP_T[ph], t = D.t;
  if (ph === 'open') { if (t > 0.3 && st.want !== 1) { st.want = 1; try { Audio.thud && Audio.thud(0.2); } catch { } } }
  else if (ph === 'look') foot.crouch = 0.25 * Math.sin(Math.PI * Math.min(1, t / T));
  else if (ph === 'rummage') { foot.crouch = 0.35 * Math.sin(Math.PI * Math.min(1, t / T)); st.bags.forEach(b => { if (!b.out) b.wob = Math.max(b.wob || 0, Math.abs(Math.sin(t * 13 + b.k)) * 0.06); }); }
  else if (ph === 'pull') { // grab the top bag, haul it up over the rim and drop it on the ground beside
    const b = st.bags.find(x => !x.out); foot.crouch = 0.3 * Math.sin(Math.PI * Math.min(1, t / 0.5));
    if (b && t > 0.32 && t < 0.72 && myWalker) { b.held = myWalker.d.g.localToWorld(_dv2.copy(_wa[0])).clone(); b.held.y -= 0.25; }
    if (b && t >= 0.72) { const v = dumpVis.get(d.key), m = v && v.bags[b.k]; b.held = null; b.out = true; b.drop = 0; b.from = m ? [m.position.x, m.position.y, m.position.z] : null; try { Audio.thud && Audio.thud(0.12); } catch { } }
  }
  else if (ph === 'reach') foot.crouch = 0.45 * Math.sin(Math.PI * Math.min(1, t / T) * 0.5 + 0.0);
  else if (ph === 'gun') { foot.crouch = 0.45 * (1 - Math.min(1, t / T)); if (!D.gotGun && t > 0.35) { D.gotGun = true; dumpGiveGun(st); } }
  if (t >= T) {
    if (ph === 'look') { st.looted = Date.now(); hudMsg('🗑️ EMPTY · NOTHING IN HERE', 1500); }
    if (ph === 'rummage') dumpRummageLoot(st);
    D.ph++; D.t = 0; if (D.ph >= D.plan.length) { foot.dump = null; foot.crouch = 0; }
  }
}
function dumpPose(d) {
  const D = foot.dump, dd = D.d, ph = D.plan[D.ph], t = D.t, T = DUMP_T[ph] || 1, v = dumpVis.get(dd.key); d.g.updateMatrixWorld(true);
  const toL = (x, y, z) => d.g.worldToLocal(v ? v.g.localToWorld(_dv.set(x, y, z)) : _dv.set(dd.x, dd.y + y, dd.z));
  if (ph === 'open') { const k = Math.sin(Math.PI * Math.min(1, t / T)), lift = Math.min(1, Math.max(0, (t - 0.25) / 0.4)); const tgt = toL(-0.3, 1.25 + lift * 0.7, 0.55 - lift * 0.6); _wa[0].lerp(tgt, k); }
  else if (ph === 'look') { const k = Math.sin(Math.PI * Math.min(1, t / T)); _wa[0].lerp(toL(-0.35, 1.22, 0.5), k); _wa[1].lerp(toL(0.35, 1.22, 0.5), k); }
  else if (ph === 'rummage' || ph === 'reach') { const k = Math.sin(Math.PI * Math.min(1, t / T)), w = Math.sin(t * 14) * 0.08; _wa[0].lerp(toL(-0.3 + w, ph === 'reach' ? 0.35 : 0.7, 0.1), k); _wa[1].lerp(toL(0.3 - w, ph === 'reach' ? 0.35 : 0.72 + w, 0.0), k); }
  else if (ph === 'pull') { const b = D.st.bags.find(x => !x.out) || D.st.bags[D.st.bags.length - 1], [bx, bz] = BAG_SLOTS[(b ? b.k : 0) % 3];
    const a = t < 0.32 ? toL(bx, 0.75, bz) : t < 0.72 ? toL(bx + (t - 0.32) * 2.2 * (b && b.k % 2 ? 1 : -1), 0.75 + (t - 0.32) * 2.2, bz + 0.2) : toL(0, 1.3, 0.8);
    _wa[0].lerp(a, Math.sin(Math.PI * Math.min(1, t / T)) * 0.6 + 0.4 * (t < T * 0.85 ? 1 : 0)); }
  else if (ph === 'gun') { _wa[0].lerp(toL(-0.1, 0.35 + Math.min(1, t / T) * 1.0, 0.2 + Math.min(1, t / T) * 0.4), Math.sin(Math.PI * Math.min(1, t / T))); }
  d.setArms(_wa); holdGun(d, null, _wa[0]);
  if (ph === 'gun' && v && v.gun) { v.gun.visible = t < 0.35; if (t < 0.35) v.gun.position.copy(v.g.worldToLocal(d.g.localToWorld(_dv2.copy(_wa[0])))); }
}
// VR: do it all yourself, with your hands
const vrDump = [{}, {}];
function vrDumpStep(dt) {
  if (!vr.presenting || !foot || !world.dumpsters) return;
  const d = dumpNear(2.2), st = d && dumpGet(d), v = d && dumpVis.get(d.key);
  (vr.hands || []).forEach((h, hi) => {
    const H = vrDump[hi] || (vrDump[hi] = {}); if (!h.src) return;
    const sq = vr.squeezing(h), down = sq && !H.sq; H.sq = sq; const p = vr.palmPos ? vr.palmPos(h, new THREE.Vector3()) : h.grip.getWorldPosition(new THREE.Vector3());
    if (H.held && (!st || H.d !== d.key)) { H.held = null; }
    if (!st || !v) return;
    const L = v.g.worldToLocal(p.clone());
    if (H.held) {
      if (H.held.type === 'lid') { const dy = L.y - 1.2, dz = L.z + 0.56; st.lidHeld = Math.max(0, Math.min(1.95, Math.atan2(dy, dz))); st.open = st.lidHeld / 1.95; st.want = st.open;
        if (!sq) { st.want = st.lidHeld > 1.0 ? 1 : 0; if (!st.want) st.closing = true; st.lidHeld = null; H.held = null; try { vr.pulse(0.3, 30, h.src.handedness); } catch { } } return; }
      if (H.held.type === 'bag') { const b = H.held.b; b.held = p.clone(); b.held.y -= 0.22;
        if (!sq) { b.held = null; const outside = Math.abs(L.x) > 1.0 || Math.abs(L.z) > 0.62; if (outside) { b.out = true; b.drop = 0; b.at = [L.x, L.z]; b.from = [L.x, Math.max(0.3, L.y - 0.22), L.z]; } else b.out = false; H.held = null; try { vr.pulse(0.3, 40, h.src.handedness); } catch { } } return; }
    }
    if (!down) { // digging about in the bags (no gun in this one): hold a hand in among them
      if (st.open > 0.6 && !st.gun && !st.looted && st.bags.some(b => !b.out) && Math.abs(L.x) < 0.9 && Math.abs(L.z) < 0.5 && L.y > 0.2 && L.y < 1.1) { H.dig = (H.dig || 0) + dt; if (Math.floor(H.dig * 6) !== Math.floor((H.dig - dt) * 6)) try { vr.pulse(0.15, 20, h.src.handedness); } catch { } if (H.dig > 1.2) { H.dig = 0; dumpRummageLoot(st); try { vr.pulse(0.8, 80, h.src.handedness); } catch { } } }
      else H.dig = 0;
      return;
    }
    // grip pressed: the lid's front edge, a bag, or the gun (once the bags are out of the way)
    if (st.open < 0.5) { for (const l of v.lids) { const f = l.localToWorld(_dv.set(0, 0.02, 1.12)); if (f.distanceTo(p) < 0.3) { H.held = { type: 'lid' }; H.d = d.key; st.lidHeld = st.open * 1.95; try { vr.pulse(0.4, 30, h.src.handedness); } catch { } return; } } return; }
    let best = null, bd = 0.34; st.bags.forEach((b, i) => { const m = v.bags[i]; if (!m || b.held) return; const dd = m.getWorldPosition(_dv).distanceTo(p); if (dd < bd) { bd = dd; best = b; } });
    if (best) { H.held = { type: 'bag', b: best }; H.d = d.key; best.out = false; best.at = null; try { vr.pulse(0.5, 40, h.src.handedness); Audio.thud && Audio.thud(0.08); } catch { } return; }
    if (st.gun && v.gun && st.bags.every(b => b.out) && v.gun.getWorldPosition(_dv).distanceTo(p) < 0.35) { dumpGiveGun(st); try { vr.pulse(0.9, 90, h.src.handedness); } catch { } return; }
    if (st.gun && st.bags.some(b => !b.out) && L.y < 1.2 && Math.abs(L.x) < 1 && Math.abs(L.z) < 0.6) hudMsg('🗑️ SOMETHING HARD UNDER THE BAGS · PULL THEM OUT', 1600);
  });
}
BS('60 white vans running cocaine');
// ---------- white vans running cocaine ----------
// Now and then a plain white van in the traffic is carrying bricks of cocaine. Catch one stopped (lights, or knock it into pulling
// over), walk round the back and take the bricks: on a screen (🎒 / B) your person opens the rear doors and loads them one by one
// into a duffel bag on their hip; in VR you swing the doors open yourself, pick the bricks up and drop them into the bag at your
// hip. Or just steal the whole van. Either way the GPS finds the nearest real police station (from OpenStreetMap): pull into the
// blue drop-off bay out front (or walk into it with the bag) and they pay you for it.
const DRUG_VAN_MAX = 2, DRUG_VAN_P = 0.1, BRICK_PAY = 400, VAN_PAY = 2500, VAN_DOOR_OPEN = 2.5;
const VAN_SLOTS = [[-0.36, -2.32, 0], [0, -2.32, 0], [0.36, -2.32, 0], [-0.18, -2.02, 0], [0.18, -2.02, 0], [-0.18, -2.32, 1], [0.18, -2.32, 1]];
const duffel = { n: 0, mesh: null };
const vanCargos = new Set();
let brickTex = null;
function brickTexture() {
  if (brickTex) return brickTex;
  const c = document.createElement('canvas'); c.width = 256; c.height = 192; const x = c.getContext('2d');
  x.fillStyle = '#ece7da'; x.fillRect(0, 0, 256, 192); x.globalAlpha = 0.15; for (let i = 0; i < 40; i++) { x.fillStyle = i % 2 ? '#fff' : '#a9a190'; x.fillRect(Math.random() * 256, Math.random() * 192, 30 + Math.random() * 60, 2 + Math.random() * 3); } x.globalAlpha = 1;
  x.fillStyle = '#9c7a4c'; x.fillRect(0, 0, 256, 16); x.fillRect(0, 176, 256, 16); // packing tape
  x.fillStyle = '#fff'; x.fillRect(10, 26, 236, 140); x.strokeStyle = '#b00d24'; x.lineWidth = 6; x.strokeRect(13, 29, 230, 134); // the label
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#b00d24'; x.font = '900 40px Arial, sans-serif'; x.fillText('ILLICIT', 128, 62, 220); x.font = '900 34px Arial, sans-serif'; x.fillText('SUBSTANCE', 128, 99, 222);
  x.fillStyle = '#111'; x.font = '900 30px Arial, sans-serif'; x.fillText('(COCAINE)', 128, 136, 220);
  brickTex = new THREE.CanvasTexture(c); brickTex.colorSpace = THREE.SRGBColorSpace; brickTex.anisotropy = 4; return brickTex;
}
// the rear doors, the cargo bay and the bricks, added to a van's body (before its materials get copied for fading)
function vanCargo(mesh, n) {
  const body = mesh.userData.body, white = new THREE.MeshStandardMaterial({ color: '#f1f1ee', roughness: 0.45, metalness: 0.15 }), dark = new THREE.MeshStandardMaterial({ color: '#2a2c30', roughness: 0.9 }), glass = new THREE.MeshStandardMaterial({ color: '#16222e', roughness: 0.05, metalness: 0.7 });
  const g = new THREE.Group(); g.name = 'van-cargo'; body.add(g);
  const bx = (w, h, d, m, x, y, z, p = g) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
  // the opening: pillars each side (tail lights on them), a header and a sill, the bay inside (floor, a bulkhead behind the seats)
  for (const s of [-1, 1]) bx(0.14, 2.0, 0.1, white, s * 0.92, 1.5, -2.6);
  bx(1.98, 0.12, 0.1, white, 0, 2.5, -2.6); bx(1.98, 0.14, 0.1, white, 0, 0.56, -2.58);
  bx(1.86, 0.08, 2.1, dark, 0, 0.84, -1.58); bx(1.9, 1.7, 0.06, dark, 0, 1.7, -0.55);
  bx(0.04, 1.58, 2.1, dark, 0.91, 1.66, -1.58); bx(0.04, 1.58, 2.1, dark, -0.91, 1.66, -1.58); bx(1.84, 0.04, 2.1, dark, 0, 2.44, -1.58); // walls + roof lining
  const card = new THREE.MeshStandardMaterial({ color: '#b48a55', roughness: 0.95 }); bx(0.6, 0.45, 0.5, card, -0.55, 1.11, -0.95); bx(0.5, 0.35, 0.45, card, 0.5, 1.06, -0.9); bx(0.45, 0.3, 0.4, card, -0.5, 1.5, -0.95);
  for (const o of body.children) { if (o.userData.stockLamp === 't' && o.position.z < 0) { o.position.x = Math.sign(o.position.x) * 0.92; o.position.z -= 0.05; o.rotation.z = Math.PI / 2; o.scale.set(0.9, 0.9, 1); } } // tail lights: up the pillars
  for (const o of [...body.children]) if (o.isMesh && o.geometry.type === 'BoxGeometry' && Math.abs(o.position.z + 2.63) < 0.02 && Math.abs(o.position.x) < 0.01 && o.position.y > 1.2) o.visible = false; // (the old door seam)
  // the doors: hinged on the pillars, swing out to the sides
  const doors = [1, -1].map(s => {
    const p = new THREE.Group(); p.position.set(s * 0.86, 0, -2.64); g.add(p);
    bx(0.86, 1.86, 0.05, white, -s * 0.43, 1.55, -0.03, p); const w = bx(0.6, 0.46, 0.02, glass, -s * 0.45, 2.05, -0.06, p); w.castShadow = false;
    bx(0.03, 0.18, 0.05, dark, -s * 0.78, 1.4, -0.08, p); // handle
    return p;
  });
  const bricks = VAN_SLOTS.slice(0, n).map(([x, z, l]) => { const tx = brickTexture(), side = new THREE.MeshStandardMaterial({ color: '#e2dccb', roughness: 0.6 }), top = new THREE.MeshStandardMaterial({ map: tx, roughness: 0.7 });
    const o = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.11, 0.255), [side, side, top, side, side, side]); o.position.set(x, 0.935 + l * 0.111, z); o.rotation.y = Math.PI + (Math.random() - 0.5) * 0.2; o.castShadow = true; g.add(o); o.userData.home = o.position.clone(); return o; });
  const shell = body.children.find(o => o.isMesh && o.geometry && o.geometry.type === 'ExtrudeGeometry');
  const cargo = { mesh, body, g, doors, bricks, n, door: [0, 0], want: 0, held: [null, null], hold: null, plane: new THREE.Plane(), shell };
  mesh.userData.drug = cargo; vanCargos.add(cargo); return cargo;
}
// the van's own shell gets cut open at the back (a clipping plane just inside the rear face), so you see into the bay
function vanClip(c) {
  const m = c.shell && c.shell.material; if (!m || m.userData.vanClip === c) return;
  try { renderer.localClippingEnabled = true; } catch { }
  m.clippingPlanes = [c.plane]; m.side = THREE.DoubleSide; m.userData.vanClip = c; m.needsUpdate = true;
}
const _vn = new THREE.Vector3(), _vp = new THREE.Vector3(), _vq = new THREE.Quaternion();
function vanAlive(c) { let o = c.mesh; while (o.parent) o = o.parent; return o === scene; }
function vanPos(c) { // the van's place: a traffic van, or the one you're driving / parked
  if (c.a) return { x: c.a.car.x, z: c.a.car.z, y: c.a.car.y || 0, yaw: c.a.car.yaw, sp: Math.abs(c.a.speed) };
  if (player.mesh === c.mesh) return { x: player.x, z: player.z, y: player.y || 0, yaw: player.yaw, sp: foot ? 0 : Math.abs(player.speed || 0) };
  return { x: c.mesh.position.x, z: c.mesh.position.z, y: c.mesh.position.y, yaw: c.mesh.rotation.y, sp: 0 };
}
function vanRear(c, back = 0.95) { const p = vanPos(c); return [p.x - Math.sin(p.yaw) * (2.6 + back), p.z - Math.cos(p.yaw) * (2.6 + back), p]; }
// a van you could take the cargo from right now (on foot, behind it, it stopped)
function vanNear(R = 1.5) {
  if (!foot || foot.anim || foot.room) return null; let best = null, bd = R;
  for (const c of vanCargos) { if (c.n <= 0 || (c.a && (c.a.flee || c.a.alpha < 0.9 || !c.a.disabled)) || !vanAlive(c)) continue; const [rx, rz, p] = vanRear(c); if (p.sp > 2.5) continue; const d = Math.hypot(foot.x - rx, foot.z - rz); if (d < bd && Math.abs(foot.y - p.y) < 2) { bd = d; best = c; } }
  return best;
}
function duffelMesh() {
  if (duffel.mesh) return duffel.mesh;
  const g = new THREE.Group(), cloth = new THREE.MeshStandardMaterial({ color: '#1f2a1f', roughness: 0.85 }), strap = new THREE.MeshStandardMaterial({ color: '#111', roughness: 0.7 });
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.56, 12), cloth); b.rotation.x = Math.PI / 2; b.scale.set(1, 1, 0.85); b.castShadow = true; g.add(b);
  for (const z of [-0.29, 0.29]) { const e = new THREE.Mesh(new THREE.CircleGeometry(0.15, 12), cloth); e.position.z = z; e.rotation.y = z > 0 ? 0 : Math.PI; e.scale.y = 0.85; g.add(e); }
  const zip = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.5), strap); zip.position.y = 0.13; g.add(zip);
  const s = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.7, 0.012), strap); s.position.set(-0.17, 0.42, 0); s.rotation.z = 0.55; g.add(s); // up over the shoulder
  duffel.mesh = g; return g;
}
const VAN_T = { open: 1.0, grab: 0.85, zip: 0.55 };
function vanStart(c) {
  if (!foot || foot.van || c.n <= 0) return false;
  if (c.a) c.a.hold = true;
  const [rx, rz, p] = vanRear(c, 0.8);
  foot.van = { c, plan: ['open', ...Array(c.n).fill('grab'), 'zip'], ph: c.door[0] > 1 && c.door[1] > 1 ? 1 : 0, t: 0, b0: foot.body ?? foot.yaw, from: [foot.x, foot.z], to: [rx, rz], yaw: p.yaw };
  return true;
}
function vanCaught(c) { // the doors are open: the driver's seen you
  if (c.seen) return; c.seen = true;
  if (c.a) { police.crime('rob'); hudMsg('THE DRIVER SAW YOU · ★ GRAB WHAT YOU CAN', 2000); }
}
function vanBrickIn(c, i) {
  const b = c.bricks[i]; if (!b) return; b.visible = false; b.userData.gone = true; c.n = Math.max(0, c.n - 1); duffel.n++;
  try { Audio.thud && Audio.thud(0.1); } catch { }
  hudMsg(`🎒 ${duffel.n} BRICK${duffel.n > 1 ? 'S' : ''} IN THE BAG · $${(duffel.n * BRICK_PAY).toLocaleString()} AT THE POLICE`, 1800);
  if (!c.chose) { c.chose = true; contrabandChoice(); }
}
function vanStep(dt) {
  const V = foot.van, c = V.c; V.t += dt; Object.assign(player.input, { throttle: 0, brake: 0, steer: 0, boost: false, handbrake: true }); foot.sp = 0;
  if (!vanAlive(c)) { foot.van = null; return; }
  { const k = _ease(Math.min(1, (V.ph === 0 ? V.t : 1) / 0.35)); foot.x = V.from[0] + (V.to[0] - V.from[0]) * k; foot.z = V.from[1] + (V.to[1] - V.from[1]) * k; foot.body = foot.yaw = V.b0 + wrapA(V.yaw - V.b0) * k; }
  if (!footJoy.look) { footCam.yaw += wrapA(V.yaw + 0.5 - footCam.yaw) * Math.min(1, dt * 2.5); footCam.pitch += (0.32 - footCam.pitch) * Math.min(1, dt * 2); } // (round behind you, a little to the side, to watch)
  const ph = V.plan[V.ph], T = VAN_T[ph], t = V.t;
  if (ph === 'open') { if (t > 0.35 && c.want !== 1) { c.want = 1; try { Audio.door && Audio.door(true, 0.7); } catch { } } if (t > 0.6) vanCaught(c); }
  else if (ph === 'grab') {
    const i = c.bricks.map((b, k) => b.userData.gone ? -1 : k).filter(k => k >= 0).pop(); V.bi = i;
    if (i == null || i < 0) { V.t = T; }
    else if (t > 0.3 && t < 0.62 && myWalker) { const b = c.bricks[i]; b.position.copy(c.g.worldToLocal(myWalker.d.g.localToWorld(_vp.copy(_wa[0])))); }
    else if (t >= 0.62 && !V.done) { V.done = true; vanBrickIn(c, i); }
  }
  if (t >= T) { V.ph++; V.t = 0; V.done = false; if (V.ph >= V.plan.length) { foot.van = null; vanDone(c); } }
}
function vanDone(c) { // you're finished with it (or walked off): the driver floors it
  if (!c.a || c.a.flee) return; const a = c.a; a.hold = false; if (a.disabled) return;
  if (c.seen) { a.flee = true; a.pull = false; a.shaken = 0; a.yieldT = 0; a.cruise = 24; setTimeout(() => { c.want = 0; }, 1500); hudMsg(c.n ? 'THE VAN TAKES OFF!' : 'THE VAN TAKES OFF · EMPTY', 1600); }
}
function vanPose(d) {
  const V = foot.van, c = V.c, ph = V.plan[V.ph], t = V.t, T = VAN_T[ph] || 1; d.g.updateMatrixWorld(true); c.body.updateMatrixWorld(true);
  const toL = (x, y, z) => d.g.worldToLocal(c.body.localToWorld(_vp.set(x, y, z)));
  if (ph === 'open') { const k = Math.sin(Math.PI * Math.min(1, t / T)), sw = Math.max(0, Math.min(1, (t - 0.3) / 0.45));
    _wa[0].lerp(toL(-0.08 - sw * 0.75, 1.4, -2.72 - sw * 0.35), k); _wa[1].lerp(toL(0.08 + sw * 0.75, 1.4, -2.72 - sw * 0.35), k); }
  else if (ph === 'grab' && V.bi != null && V.bi >= 0) { const h = c.bricks[V.bi].userData.home, bag = _vn.set(0.3, -0.7, 0.1);
    const a = t < 0.3 ? toL(h.x, h.y + 0.08, h.z) : null, k = t < 0.3 ? Math.sin(Math.PI * 0.5 * t / 0.3) : 1;
    if (a) _wa[0].lerp(a, k); else { const q = Math.min(1, (t - 0.3) / 0.32), from = toL(h.x, h.y + 0.08, h.z); _wa[0].copy(from.lerp(bag, _ease(q))); if (t > 0.62) _wa[0].lerp(_vn.set(-0.24, -0.72, 0.05), (t - 0.62) / (T - 0.62)); }
    _wa[1].lerp(toL(0.5, 1.2, -2.45), 0.5); foot.crouch = 0.12 * Math.sin(Math.PI * Math.min(1, t / T)); }
  else if (ph === 'zip') { const k = Math.sin(Math.PI * Math.min(1, t / T)); _wa[0].lerp(_vn.set(0.05 + Math.sin(t * 18) * 0.1, -0.62, 0.18), k); _wa[1].lerp(_vn.set(0.34, -0.68, 0.0), k); }
  d.setArms(_wa); holdGun(d, null, _wa[0]);
}
// VR: your hands do it. Grip a door's handle and swing it open; grip a brick and drop it into the bag at your left hip.
const vrVan = [{}, {}];
function vrVanStep(dt) {
  if (!vr.presenting || !foot) return;
  const c = vanNear(3.2) || (vrVan[0].c && vrVan[0].c.n > 0 && vanAlive(vrVan[0].c) ? vrVan[0].c : null); vrVan[0].c = c;
  if (!c) return; if (c.a && !c.a.flee) c.a.hold = true;
  (vr.hands || []).forEach((h, hi) => {
    const H = vrVan[hi] || (vrVan[hi] = {}); if (!h.src) return;
    const sq = vr.squeezing(h), down = sq && !H.sq; H.sq = sq; const p = vr.palmPos ? vr.palmPos(h, new THREE.Vector3()) : h.grip.getWorldPosition(new THREE.Vector3());
    c.body.updateMatrixWorld(true); const L = c.body.worldToLocal(p.clone());
    if (H.held) {
      if (H.held.type === 'door') { const s = H.held.s, th = Math.max(0, Math.min(VAN_DOOR_OPEN, Math.atan2(-(L.z + 2.64), -s * (L.x - s * 0.86)))); c.held[H.held.i] = th;
        if (!sq) { c.door[H.held.i] = th; c.held[H.held.i] = null; if (th > 0.9) { c.want = 1; vanCaught(c); } H.held = null; try { vr.pulse(0.3, 30, h.src.handedness); } catch { } } return; }
      if (H.held.type === 'brick') { const b = c.bricks[H.held.i]; b.position.copy(c.g.worldToLocal(p.clone()));
        if (!sq) { H.held = null; const bag = duffel.mesh && duffel.mesh.parent ? duffel.mesh.getWorldPosition(_vn) : null;
          if (bag && bag.distanceTo(p) < 0.4) { b.position.copy(b.userData.home); vanBrickIn(c, c.bricks.indexOf(b)); try { vr.pulse(0.8, 70, h.src.handedness); } catch { } }
          else { b.position.copy(b.userData.home); try { vr.pulse(0.2, 20, h.src.handedness); } catch { } } } return; }
    }
    if (!down) return;
    // a door handle
    for (let i = 0; i < 2; i++) { const s = i === 0 ? 1 : -1, hd = c.doors[i].localToWorld(_vp.set(-s * 0.78, 1.4, -0.08)); if (hd.distanceTo(p) < 0.25) { H.held = { type: 'door', i, s }; c.held[i] = c.door[i]; try { vr.pulse(0.4, 30, h.src.handedness); Audio.door && Audio.door(true, 0.4); } catch { } return; } }
    // a brick (doors open)
    if (Math.max(c.door[0], c.door[1], c.held[0] || 0, c.held[1] || 0) < 0.9) return;
    let best = -1, bd = 0.22; c.bricks.forEach((b, i) => { if (b.userData.gone) return; const dd = b.getWorldPosition(_vp).distanceTo(p); if (dd < bd) { bd = dd; best = i; } });
    if (best >= 0) { H.held = { type: 'brick', i: best }; vanCaught(c); try { vr.pulse(0.5, 40, h.src.handedness); } catch { } }
  });
  // walked off: let the van go
  const [rx, rz] = vanRear(c); if (Math.hypot(foot.x - rx, foot.z - rz) > 5 && !vrVan.some(H => H.held)) { if (c.a && c.a.hold) vanDone(c); vrVan[0].c = null; }
}
// every frame: the doors, the bricks, the cut in the shell; the bag on your hip; dropping off at the police
function vanCargoStep(dt) {
  for (const c of [...vanCargos]) {
    if (!vanAlive(c) && c.mesh !== player.mesh) { if (!c.mesh.parent) vanCargos.delete(c); continue; }
    if (c.a && c.a.flee && c.a.speed > 6) c.want = 0;
    for (let i = 0; i < 2; i++) { if (c.held[i] != null) c.door[i] = c.held[i]; else { const tg = c.want * VAN_DOOR_OPEN; c.door[i] += (tg - c.door[i]) * Math.min(1, dt * (tg > c.door[i] ? 4 : 6)); }
      const s = i === 0 ? 1 : -1; c.doors[i].rotation.y = -s * c.door[i]; }
    const open = c.door[0] > 0.03 || c.door[1] > 0.03; if (open) vanClip(c);
    if (c.shell && c.shell.material.userData.vanClip === c) { c.body.updateMatrixWorld(true); c.body.getWorldQuaternion(_vq); _vn.set(0, 0, 1).applyQuaternion(_vq); c.plane.setFromNormalAndCoplanarPoint(_vn, c.body.localToWorld(_vp.set(0, 0, -2.56))); if (!open) c.plane.constant += 50; }
  }
  // a heads-up the first time you're near one on foot
  if (foot && !foot.van) for (const c of vanCargos) { if (!c.a || c.n <= 0 || c.hinted === (c.a.disabled ? 2 : 1) || c.a.flee || c.a.alpha < 0.9) continue; const p = vanPos(c); if (Math.hypot(p.x - foot.x, p.z - foot.z) < 10) { c.hinted = c.a.disabled ? 2 : 1; hudMsg(`🚐 A WHITE VAN · ${c.a.disabled ? 'GO ROUND THE BACK' + (vr.presenting ? ' AND OPEN IT' : matchMedia('(pointer:coarse)').matches ? ' · 🎒' : ' · B') : 'RAM IT OR SHOOT IT TILL IT STOPS'}`, 2400); } }
  // the duffel bag on your hip (while you've got one)
  const want = !!(foot && myWalker && (duffel.n > 0 || foot.van || (vr.presenting && vrVan[0].c)));
  if (want) { const m = duffelMesh(); if (m.parent !== myWalker.d.g) { myWalker.d.g.add(m); } m.position.set(0.33, -0.66, 0.04); m.rotation.set(0, 0, 0.05); m.visible = true; }
  else if (duffel.mesh && duffel.mesh.parent) duffel.mesh.parent.remove(duffel.mesh);
  policeDropStep(dt);
}
BS('61 the vans fight back');
// ---------- the vans fight back ----------
// A cocaine van doesn't stop for you: it runs red lights, and when you hit it (ram it, shoot it) it speeds up. Do it enough damage and
// it's disabled: it limps to the kerb, hazards on, and the two or three people inside pile out with guns and shoot at you. They're
// billboard people like the rest of the town, and they can't aim: most shots go wide. Shoot them, punch them or run them down.
const VAN_HP = 130, VAN_STOP_HP = 55, VAN_BLOW_HP = -80, GUARD_HP = 26, guards = [];
function vanHurt(a) {
  if (!a.drug || a.disabled || a.blown) return;
  const left = Math.max(0, Math.round((a.hp - VAN_STOP_HP) / (VAN_HP - VAN_STOP_HP) * 100));
  if (a.hp <= VAN_STOP_HP) {
    a.disabled = true; a.pull = true; a.hold = false; a.hazT = 0; a.hazMats = a.car.fadeMats.filter(m => m.emissive && m.emissive.r > 0.5 && m.emissive.g < 0.3 && m.emissive.b < 0.3);
    hudMsg("🚐 THE VAN'S DONE · THEY'RE GETTING OUT · THEY'RE ARMED!", 2600); try { Audio.thud && Audio.thud(0.6); } catch { }
    setTimeout(() => { try { if (!a.blown) spawnGuards(a); } catch (e) { console.warn('[overpass] guards', e); } }, 1400);
    return;
  }
  a.shaken = 0; a.cruise = Math.max(a.cruise, 22); // floor it
  const now = performance.now(); if (!a.dmgMsgT || now - a.dmgMsgT > 900) { a.dmgMsgT = now; hudMsg(!a.alarm ? `🚐 THE VAN'S SPEEDING OFF · KEEP AT IT · ${left}%` : `🚐 VAN ${left}%`, 1100); } a.alarm = true;
}
const _gv = new THREE.Vector3(), _gt = new THREE.Vector3();
function spawnGuards(a) {
  const car = a.car, n = Math.random() < 0.35 ? 3 : 2, f = [Math.sin(car.yaw), Math.cos(car.yaw)], r = [Math.cos(car.yaw), -Math.sin(car.yaw)];
  for (const c of [...car.mesh.children]) if (c.name === 'npc-driver') car.mesh.remove(c); // (the driver's one of them)
  for (let k = 0; k < n; k++) {
    const o = ownerSprite((car.x * 7 + car.z * 13 + k * 101) | 0); if (!o) continue;
    const side = k === 1 ? -1 : 1, dz = k === 2 ? -1.4 : 1.1, x0 = car.x + r[0] * 1.1 * side + f[0] * dz, z0 = car.z + r[1] * 1.1 * side + f[1] * dz;
    const tx = car.x + r[0] * (2.6 + Math.random()) * side + f[0] * (dz + (Math.random() - 0.5) * 2), tz = car.z + r[1] * (2.6 + Math.random()) * side + f[1] * (dz + (Math.random() - 0.5) * 2);
    const gun = WPN.handGunModel ? WPN.handGunModel(Math.random() < 0.6 ? 'pistol' : 'uzi') : new THREE.Group(); gun.scale.setScalar(o.sp.isPuppet ? 1.0 : 1.6); scene.add(gun); if (o.sp.userData.pu) o.sp.userData.pu.gun = true;
    guards.push({ ...o, gun, id: gun.userData.id || 'pistol', x: x0, z: z0, y: car.y || 0, tx, tz, hp: GUARD_HP, t: 0, cd: 0.9 + Math.random() * 1.2, burst: 0, st: 'out', ph: Math.random() * 6, van: a, sx: Math.random() < 0.5 ? 1 : -1 });
  }
  try { Audio.door && Audio.door(true, 0.8); } catch { }
}
function guardAim() { // where they're shooting at: you (on foot) or your car
  if (foot) return _gt.set(foot.x, foot.y + foot.jy + 1.15, foot.z);
  return _gt.set(player.x, (player.y || 0) + 1.0, player.z);
}
function guardFire(g, dist) {
  W.guardShots = (W.guardShots || 0) + 1;
  const tp = guardAim(), mz = _gv.set(g.x + Math.sin(g.face) * 0.45 - Math.cos(g.face) * 0.22, g.y + 1.3, g.z + Math.cos(g.face) * 0.45 + Math.sin(g.face) * 0.22).clone();
  // terrible aim: hits now and then up close, hardly ever at range, less still if you're moving fast
  const sp = foot ? (foot.sp || 0) : Math.abs(player.speed || 0), p = Math.max(0.03, 0.2 - dist * 0.004) * (sp > 8 ? 0.45 : sp > 3 ? 0.75 : 1), hit = Math.random() < p;
  const aim = tp.clone(); if (!hit) { const s = 1.2 + Math.random() * 2.4, a = Math.random() * 6.283; aim.x += Math.cos(a) * s; aim.z += Math.sin(a) * s; aim.y += (Math.random() - 0.35) * 2.2; }
  const d = aim.sub(mz).normalize();
  try { if (wfx) wfx.spawn({ w: g.id === 'uzi' ? 'uzi' : 'pistol', x: mz.x, y: mz.y, z: mz.z, dx: d.x, dy: d.y, dz: d.z, vx: 0, vz: 0, n: (Math.random() * 1e9) | 0, k: 1 }, false, [mz], 0); } catch { }
  if (hit) { copHurt(foot ? (g.id === 'uzi' ? 4 : 7) : (g.id === 'uzi' ? 2.5 : 4)); hurtFlash = Math.max(hurtFlash, 0.35); try { if (vr.presenting) vr.pulse(0.7, 70); } catch { } if (!W.shotAtT || performance.now() - W.shotAtT > 2500) { W.shotAtT = performance.now(); hudMsg("YOU'RE HIT!", 700); } }
}
function guardHit(g, dmg) {
  if (g.st === 'down') return; g.hp -= dmg; W.hitMark = 0.18; g.flinch = 0.25;
  if (g.hp <= 0) { g.st = 'down'; g.t = 0; g.sp.material.map = g.T.panic; g.sp.material.rotation = Math.PI / 2 * (Math.random() < 0.5 ? 1 : -1); g.sp.center.set(0.5, 0.5); g.gun.visible = false; try { Audio.thud && Audio.thud(0.3); } catch { }
    try { dropCash(g.x, g.z, 80 + Math.floor(Math.random() * 220)); dropGunAt(g.id, g.x + Math.sin(g.face || 0) * 0.7, g.z + Math.cos(g.face || 0) * 0.7); } catch (e) { console.warn('[overpass] drop', e); }
    const left = guards.filter(x => x.st !== 'down').length; hudMsg(left ? `ONE DOWN · ${left} LEFT` : '🚐 THEY\'RE ALL DOWN · THE VAN\'S YOURS', 1800); if (!left) try { Audio.chime(6); } catch { } }
}
function dropGuard(i) { const g = guards[i]; scene.remove(g.sp); scene.remove(g.gun); g.sp.material.dispose(); for (const k in g.T) g.T[k].dispose(); g.gun.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); guards.splice(i, 1); }
function guardsStep(dt) {
  if (!guards.length) return;
  if (mode !== 'world') { while (guards.length) dropGuard(guards.length - 1); return; }
  const me = foot ? { x: foot.x, z: foot.z } : { x: player.x, z: player.z };
  for (let i = guards.length - 1; i >= 0; i--) {
    const g = guards[i]; g.t += dt; g.ph += dt * 9;
    const dx = me.x - g.x, dz = me.z - g.z, dist = Math.hypot(dx, dz);
    if (dist > 260 || (g.st === 'down' && g.t > 25)) { dropGuard(i); continue; }
    if (g.st === 'down') { g.sp.position.set(g.x, dropY(g.x, g.z) + 0.3, g.z); g.sp.material.opacity = g.t > 20 ? Math.max(0, 1 - (g.t - 20) / 5) : 1; g.sp.material.transparent = g.t > 20; continue; }
    // run over
    if (!foot && dist < 2.0 && Math.abs(player.speed || 0) > 4) { guardHit(g, 999); camShake = Math.max(camShake, 0.2); try { Audio.thud(0.6); } catch { } continue; }
    g.face = Math.atan2(dx, dz); let mx = 0, mz = 0;
    if (g.st === 'out') { const ex = g.tx - g.x, ez = g.tz - g.z, l = Math.hypot(ex, ez); if (l > 0.15) { mx = ex / l * 3.2; mz = ez / l * 3.2; } else { g.st = 'fight'; g.t = 0; } if (g.t > 2) g.st = 'fight'; }
    else { // shuffle side to side, close in if you're far, and shoot
      const want = dist > 30 ? 1 : dist < 6 ? -0.6 : 0, s = Math.sin(g.t * 0.7 + g.ph) * 0.9 * g.sx; mx = (dx / dist) * want * 2.4 + (dz / dist) * s; mz = (dz / dist) * want * 2.4 - (dx / dist) * s;
      if (dist < 55) { g.cd -= dt; if (g.cd <= 0) { if (g.burst <= 0) g.burst = g.id === 'uzi' ? 3 + Math.floor(Math.random() * 4) : 1 + Math.floor(Math.random() * 2); guardFire(g, dist); g.burst--; g.cd = g.burst > 0 ? (g.id === 'uzi' ? 0.11 : 0.4) : 0.9 + Math.random() * 1.6; } }
    }
    const nx = g.x + mx * dt, nz = g.z + mz * dt; if (!world.collide(nx, nz, 0.35) && !world.water.inside(nx, nz)) { g.x = nx; g.z = nz; }
    g.y = world.heightAt(g.x, g.z); const bob = (mx || mz) ? Math.abs(Math.sin(g.ph)) * 0.06 : 0;
    g.sp.position.set(g.x, g.y + (g.sp.isPuppet ? 0 : bob), g.z); g.flinch = Math.max(0, (g.flinch || 0) - dt);
    g.sp.material.map = g.flinch > 0 ? g.T.panic : g.st === 'fight' ? g.T.angry : g.T.stand;
    // their gun, out in front of them, pointing at you
    const tp = guardAim(); if (g.sp.userData.pu) { g.sp.userData.pu.face = g.st === 'fight' ? g.face : null; } if (g.sp.userData.hand && g.st === 'fight') g.sp.userData.hand(g.gun.position); else g.gun.position.set(g.x + Math.sin(g.face) * 0.42 - Math.cos(g.face) * 0.2, g.y + bob + 1.25, g.z + Math.cos(g.face) * 0.42 + Math.sin(g.face) * 0.2);
    g.gun.lookAt(tp); g.gun.visible = g.st === 'fight' || g.t > 0.4;
  }
}
function guardTargets(out) { for (const g of guards) if (g.st !== 'down') out.push({ id: '', npc: 'guard', ref: g, x: g.x, y: g.y + 0.2, z: g.z, r: 0.9 }); }
BS('62 what people drop');
// ---------- what people drop ----------
// Anyone you kill drops cash (a little from people in the street, more from the van gunmen and the police); walk over it, or drive
// over it, to pick it up. The gunmen drop their gun too: walk over it to pick it up. It goes into your weapons with the rest
// (tap the weapon button to swap between them), and it's yours to keep.
const drops = []; let dropRes = null;
function dropRes_() {
  if (!dropRes) dropRes = { bill: new THREE.BoxGeometry(0.17, 0.045, 0.08), band: new THREE.BoxGeometry(0.035, 0.05, 0.085),
    billM: new THREE.MeshStandardMaterial({ color: '#4f9a5a', roughness: 0.8, emissive: '#1d4a24', emissiveIntensity: 0.6 }), bandM: new THREE.MeshStandardMaterial({ color: '#efe6c8', roughness: 0.7 }),
    ring: new THREE.RingGeometry(0.28, 0.36, 24), ringM: new THREE.MeshBasicMaterial({ color: '#8dffa8', transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }) };
  return dropRes;
}
function dropY(x, z) { const gy = world.groundY(x, z, (foot ? foot.y : player.y || 0) + 1.5); return (Number.isFinite(gy) ? gy : world.heightAt(x, z)) + (world.surfaceLift ? world.surfaceLift(x, z) : 0); }
function dropCash(x, z, amt) {
  if (mode !== 'world' || !(amt > 0)) return; const R = dropRes_(), g = new THREE.Group();
  for (let k = 0; k < (amt > 150 ? 3 : amt > 50 ? 2 : 1); k++) { const b = new THREE.Group(), s = new THREE.Mesh(R.bill, R.billM), n = new THREE.Mesh(R.band, R.bandM); s.castShadow = true; b.add(s, n); b.position.set((k - 1) * 0.07, k * 0.05, (k % 2) * 0.05); b.rotation.y = k * 0.7; g.add(b); }
  const ring = new THREE.Mesh(R.ring, R.ringM); ring.rotation.x = -Math.PI / 2; ring.position.y = -0.03; g.add(ring);
  const ox = (Math.random() - 0.5) * 0.8, oz = (Math.random() - 0.5) * 0.8; x += ox; z += oz;
  g.position.set(x, dropY(x, z) + 0.05, z); scene.add(g); drops.push({ kind: 'cash', amt: Math.round(amt), x, z, g, t: 0, ph: Math.random() * 6 });
}
function dropGunAt(id, x, z) {
  if (mode !== 'world' || !WPN.handGunModel || !WPN.handById || !WPN.handById(id)) return;
  const g = new THREE.Group(), m = WPN.handGunModel(id); m.scale.setScalar(1.5); m.rotation.set(0, 0, Math.PI / 2); g.add(m);
  const ring = new THREE.Mesh(dropRes_().ring, new THREE.MeshBasicMaterial({ color: '#ffd66b', transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = -0.04; ring.scale.setScalar(1.3); g.add(ring);
  g.position.set(x, dropY(x, z) + 0.06, z); scene.add(g); drops.push({ kind: 'gun', id, x, z, g, t: 0, ph: Math.random() * 6, ringM: ring.material });
}
function dropGone(i) { const d = drops[i]; scene.remove(d.g); if (d.kind === 'gun') { d.g.traverse(o => { if (o.isMesh && o.geometry !== dropRes.ring) o.geometry.dispose(); }); d.ringM.dispose(); } drops.splice(i, 1); }
function dropsStep(dt) {
  if (!drops.length) return; if (mode !== 'world') { while (drops.length) dropGone(drops.length - 1); return; }
  const px = foot ? foot.x : player.x, pz = foot ? foot.z : player.z;
  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i]; d.t += dt; d.ph += dt * 2.2;
    d.g.rotation.y += dt * 1.4; d.g.children.forEach((c, k) => { if (k < d.g.children.length - 1) c.position.y = (d.kind === 'cash' ? k * 0.05 : 0) + 0.04 + Math.sin(d.ph) * 0.03; });
    const dist = Math.hypot(px - d.x, pz - d.z);
    if (d.t > (d.kind === 'gun' ? 180 : 120) || dist > 400) { dropGone(i); continue; }
    if (d.kind === 'cash' && dist < (foot ? 1.2 : 3.0)) { W.score += d.amt; try { Audio.chime(4); } catch { } try { if (vr.presenting) vr.pulse(0.4, 40); } catch { } hudMsg(`💵 +$${d.amt.toLocaleString()}`, 1100); dropGone(i); continue; }
    if (d.kind === 'gun' && foot && dist < 1.25 && !foot.anim) {
      const w = WPN.handById(d.id); dropGone(i); if (!w) continue;
      if (!pack.own.includes(d.id)) { pack.own.push(d.id); pack.eq = d.id; WPN.savePack(pack); hudMsg(`${WICON[d.id] || '🔫'} PICKED UP ${/^[aeiou]/i.test(w.name) ? 'AN' : 'A'} ${w.name.toUpperCase()} · ${vr.presenting ? 'IN YOUR HOLSTER' : 'TAP THE WEAPON BUTTON TO SWAP'}`, 2600); try { Audio.chime(8); } catch { } }
      else { const n = 60 + Math.floor(Math.random() * 60); W.score += n; hudMsg(`ANOTHER ${w.name.toUpperCase()} · YOU ALREADY HAVE ONE · SOLD FOR PARTS +$${n}`, 2200); try { Audio.chime(3); } catch { } }
      try { Audio.click(); if (vr.presenting) vr.pulse(0.7, 70); } catch { }
    }
  }
}
BS('63 police stations');
// ---------- police stations: the GPS to the nearest, and handing the stuff in ----------
let copGpsBusy = false;
async function policeGps() {
  if (copGpsBusy || mode !== 'world') return; copGpsBusy = true;
  try {
    const ll = world.unproj(player.x, player.z); let best = null, bd = 1e9;
    const consider = (la, lo) => { const [x, z] = world.proj(la, lo), d = Math.hypot(x - player.x, z - player.z); if (d < bd) { bd = d; best = [la, lo]; } };
    for (const p of world.police || []) consider(p.la, p.lo);
    if (!best || bd > 1200) { hudMsg('GPS · LOOKING FOR THE NEAREST POLICE STATION', 1600); for (const r of [15000, 60000]) { const L = await world.findPolice(ll[0], ll[1], r); for (const p of L) consider(p[0], p[1]); if (best) break; } }
    if (!best) { hudMsg('NO POLICE STATION FOUND NEARBY', 2400); return; }
    W.copRun = { la: best[0], lo: best[1] }; await setGps(best, 'Police station');
    hudMsg(`🚓 GPS · NEAREST POLICE STATION · ${bd < 1000 ? Math.round(bd) + ' M' : (bd / 1000).toFixed(1) + ' KM'} · PULL INTO THE BLUE BAY`, 3000);
  } catch (e) { console.warn('[overpass] police gps', e); } finally { copGpsBusy = false; }
}
function inBay(p, x, z) { const dx = x - p.x, dz = z - p.z, c = Math.cos(p.yaw), s = Math.sin(p.yaw); return Math.abs(dx * c - dz * s) < 4.4 && Math.abs(dx * s + dz * c) < 3.0; }
function policeDropStep(dt) {
  if (mode !== 'world' || !world.police || !world.police.length) return;
  const vanC = !foot && player.mesh.userData.drug && player.mesh.userData.drug.n > 0 ? player.mesh.userData.drug : null, carry = duffel.n + (vanC ? vanC.n : 0);
  if (!carry) return; const x = foot ? foot.x : player.x, z = foot ? foot.z : player.z;
  for (const p of world.police) {
    if (Math.abs(p.x - x) > 60 || Math.abs(p.z - z) > 60) continue;
    if (!inBay(p, x, z)) { if (!W.bayHint || W.bayHint !== p.key) { W.bayHint = p.key; hudMsg(foot ? '🚓 POLICE STATION · WALK INTO THE BLUE BAY TO HAND IT IN' : '🚓 POLICE STATION · PULL INTO THE BLUE BAY', 2200); } continue; }
    if (!foot && Math.abs(player.speed || 0) > 4) { if ((W.bayT = (W.bayT || 0) - dt) <= 0) { W.bayT = 1.5; hudMsg('SLOW DOWN · STOP IN THE BAY', 1000); } continue; }
    handIn(p, vanC); return;
  }
}
function handIn(p, vanC) {
  let pay = 0, what = [];
  if (duffel.n) { pay += duffel.n * BRICK_PAY; what.push(`${duffel.n} BRICK${duffel.n > 1 ? 'S' : ''}`); duffel.n = 0; }
  if (vanC) { pay += VAN_PAY + vanC.n * BRICK_PAY; what.push(`THE VAN (${vanC.n} BRICKS)`); vanC.n = 0; vanC.bricks.forEach(b => { b.visible = false; b.userData.gone = true; });
    // they impound the van; your own car's brought round for you
    const m = player.mesh, mats = m.userData.stolenMats || null, o = ownCar;
    if (o) { ownCar = null; try { syncDriver(m, player.model, null); } catch { } const c = Math.cos(p.yaw), s = Math.sin(p.yaw), cx = p.x, cz = p.z; takeMesh(o.mesh, o.model, cx, cz, world.groundY ? world.groundY(cx, cz, p.y + 1) : p.y, p.yaw + Math.PI / 2); player.hp = o.hp ?? HP_MAX; if (!o.mesh.parent) scene.add(o.mesh); dumpMesh({ mesh: m, mats }); vanCargos.delete(vanC); }
  }
  W.score += pay; try { police.clear(); } catch { } W.copRun = null; W.stashRun = null; saveDuffel(); try { if (gps.active) clearGps(false); } catch { }
  try { Audio.chime(12); } catch { } camShake = Math.max(camShake, 0.15);
  hudMsg(`🚓 HANDED IN ${what.join(' + ')} · +$${pay.toLocaleString()}${vanC ? ' · YOUR CAR WAS BROUGHT ROUND' : ''}`, 3600);
  try { phoneOS && phoneOS.notify(`🚓 The police paid you $${pay.toLocaleString()} for the cocaine`, true); } catch { }
}
BS('64 your stash');
// ---------- your stash: cocaine kept at your garages, and buyers to sell it to ----------
// When you get hold of some (bricks in your bag, or a van full), you choose: the police station, or your garage. At a garage it goes
// on a pallet at the back (you can see the pile grow). Later: take it out in your bag and hand it to the police, or find a buyer on
// the Stash app: they text you a meeting spot, you bring it in your bag (or the van), they pay street price; sometimes the police
// were watching. All of it works from the phone too, so in VR you just use the Stash app.
const STASH_KEY = 'osm.stash.v1', DUFFEL_KEY = 'osm.duffel.v1', DEAL_TIME = 10 * 60000, BUYERS = ['Dre', 'Nico', 'Slim', 'Vee', 'Marco', 'Jules', 'Tank', 'Rico'];
const stash = (() => { try { const v = JSON.parse(localStorage.getItem(STASH_KEY) || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; } })();
const saveStash = () => { try { localStorage.setItem(STASH_KEY, JSON.stringify(stash)); } catch { } };
try { duffel.n = Math.max(0, Math.min(99, +localStorage.getItem(DUFFEL_KEY) || 0)); } catch { }
const saveDuffel = () => { try { localStorage.setItem(DUFFEL_KEY, String(duffel.n)); } catch { } };
let deal = null; // { name, price, x, z, y, yaw, la, lo, until, car, sp, T }
const stashTotal = () => Object.entries(stash).reduce((a, [id, n]) => a + (garage && garage.mine.some(g => g.i === id) ? n | 0 : 0), 0);
function myVanCargo() { const c = player.mesh && player.mesh.userData.drug; return c && ownCar ? c : null; } // (the van you stole, if you're in it / it's parked by you)
function carrying() { const c = !foot ? myVanCargo() : null; return duffel.n + (c ? c.n : 0); }
// one of your garages you're at (on the forecourt or inside): { g, o }
function garageHere(pad = 4) {
  if (!garage) return null; const x = foot ? foot.x : player.x, z = foot ? foot.z : player.z;
  for (const g of garage.mine) { const o = garage.objs.get('me:' + g.i); if (!o) continue; const [lx, lz] = garage.toLocal(o, x, z); if (Math.abs(lx) < 8 + pad && lz > -7 - pad && lz < 7 + pad + 2) return { g, o }; }
  return null;
}
// "police or garage?" when you've just got some
function contrabandChoice() {
  if (!garage || !garage.mine.length) { policeGps(); return; }
  if (vr.presenting) { try { phoneOS.open('stash'); } catch { } hudMsg('🎒 GRAB YOUR PHONE · POLICE OR YOUR GARAGE?', 2600); return; }
  let el = $('#cbChoice');
  if (!el) {
    el = document.createElement('div'); el.id = 'cbChoice'; el.className = 'cb-choice';
    el.innerHTML = `<b>Where's it going?</b><div><button data-cb="police">🚓 Police station<small>$${BRICK_PAY}/brick · clears your stars</small></button><button data-cb="garage">🏠 My garage<small>stash it · sell it later</small></button></div>`;
    el.addEventListener('click', e => { const b = e.target.closest('[data-cb]'); if (!b) return; e.stopPropagation(); el.hidden = true; clearTimeout(el._t); try { Audio.click(); } catch { } if (b.dataset.cb === 'police') policeGps(); else garageGps(); });
    document.body.appendChild(el);
  }
  el.hidden = false; clearTimeout(el._t); el._t = setTimeout(() => { el.hidden = true; }, 15000);
}
async function garageGps() {
  if (!garage || !garage.mine.length) { hudMsg('YOU NEED A GARAGE FOR THAT', 1800); return; }
  let best = null, bd = 1e9; for (const g of garage.mine) { const [x, z] = garage.pos(g), d = Math.hypot(x - player.x, z - player.z); if (d < bd) { bd = d; best = g; } }
  W.stashRun = best.i; W.copRun = null; await setGps([best.la, best.lo], best.n || 'My garage');
  hudMsg(`🏠 GPS · ${(best.n || 'YOUR GARAGE').toUpperCase()} · ${bd < 1000 ? Math.round(bd) + ' M' : (bd / 1000).toFixed(1) + ' KM'} · DRIVE OR WALK IN TO STASH IT`, 3000);
}
function stashStore(h) {
  const c = !foot ? myVanCargo() : null, n = duffel.n + (c ? c.n : 0); if (!n) return 'Nothing to stash';
  stash[h.g.i] = (stash[h.g.i] | 0) + n; saveStash(); duffel.n = 0; saveDuffel();
  if (c && c.n) { let k = c.n; for (let i = c.bricks.length - 1; i >= 0 && k > 0; i--) if (!c.bricks[i].userData.gone) { c.bricks[i].visible = false; c.bricks[i].userData.gone = true; k--; } c.n = 0; }
  W.stashRun = null; try { if (gps.active) clearGps(false); } catch { } try { Audio.chime(7); } catch { }
  const m = `🏠 STASHED ${n} BRICK${n > 1 ? 'S' : ''} AT ${(h.g.n || 'YOUR GARAGE').toUpperCase()} · ${stash[h.g.i]} THERE NOW`; hudMsg(m, 2800); return `Stashed ${n} · ${stash[h.g.i]} here now`;
}
function stashTake(h) {
  if (!foot) return 'Get out of the car first'; const n = stash[h.g.i] | 0; if (!n) return 'Nothing stashed here';
  stash[h.g.i] = 0; saveStash(); duffel.n += n; saveDuffel(); try { Audio.thud && Audio.thud(0.15); } catch { }
  hudMsg(`🎒 ${n} BRICK${n > 1 ? 'S' : ''} INTO YOUR BAG · ${duffel.n} IN IT`, 2200); return `${n} into your bag`;
}
// standing at the pallet (on foot): 🎒 puts your bag's bricks on it, or (bag empty) takes the pile
function pileNear() {
  if (!foot || foot.anim || !garage) return null;
  for (const g of garage.mine) { const o = garage.objs.get('me:' + g.i); if (!o) continue; const [px, pz] = garage.toWorld(o, -3.3, -6.05); if (Math.hypot(foot.x - px, foot.z - pz) < 1.9 && (duffel.n || stash[g.i])) return { g, o }; }
  return null;
}
function pileUse(h) { if (duffel.n) stashStore(h); else stashTake(h); return true; }
// the pile on a pallet at the back of each of your garages
const stashVis = new Map();
function stashVisStep() {
  if (!garage) return;
  for (const g of garage.mine) {
    const o = garage.objs.get('me:' + g.i), n = Math.min(45, stash[g.i] | 0), v = stashVis.get(g.i);
    if (!o) { if (v) { v.g.parent && v.g.parent.remove(v.g); stashVis.delete(g.i); } continue; }
    if (v && v.n === n && v.g.parent === o.g) continue;
    if (v) { v.g.parent && v.g.parent.remove(v.g); v.g.traverse(m => { if (m.isMesh) m.geometry.dispose(); }); }
    const grp = new THREE.Group(); grp.position.set(-3.3, 0, -6.05); o.g.add(grp);
    const wood = new THREE.MeshStandardMaterial({ color: '#9b7650', roughness: 0.9 }); for (let k = 0; k < 3; k++) { const s = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.04, 0.22), wood); s.position.set(0, 0.13, -0.38 + k * 0.38); grp.add(s); const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.0), wood); b.position.set(-0.5 + k * 0.5, 0.05, 0); grp.add(b); }
    if (n) { const tx = brickTexture(), side = new THREE.MeshStandardMaterial({ color: '#e2dccb', roughness: 0.6 }), top = new THREE.MeshStandardMaterial({ map: tx, roughness: 0.7 }), geo = new THREE.BoxGeometry(0.34, 0.11, 0.255);
      const im = new THREE.InstancedMesh(geo, [side, side, top, side, side, side], n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
      for (let i = 0; i < n; i++) { const l = Math.floor(i / 9), r = i % 9; e.set(0, (l % 2 ? Math.PI / 2 : 0) + ((i * 37) % 7 - 3) * 0.02, 0); q.setFromEuler(e); M.compose(new THREE.Vector3(-0.36 + (r % 3) * 0.36, 0.21 + l * 0.111, -0.27 + Math.floor(r / 3) * 0.27), q, new THREE.Vector3(1, 1, 1)); im.setMatrixAt(i, M); }
      im.castShadow = true; grp.add(im); }
    stashVis.set(g.i, { g: grp, n });
  }
}
BS('65 buyers');
// ---------- buyers ----------
function dealSpot() { // a kerb on a loaded road, 300-900 m away
  const cand = []; for (const segs of world.roadCells.values()) for (const s of segs) { if (s.walk || s.type === 'track' || s.type === 'service' || s.bridge) continue; const mx = (s.x0 + s.x1) / 2, mz = (s.z0 + s.z1) / 2, d = Math.hypot(mx - player.x, mz - player.z); if (d > 300 && d < 900 && Math.hypot(s.x1 - s.x0, s.z1 - s.z0) > 10 && !world.water.inside(mx, mz)) cand.push(s); }
  if (!cand.length) for (const segs of world.roadCells.values()) for (const s of segs) { if (s.walk || s.bridge) continue; const mx = (s.x0 + s.x1) / 2, mz = (s.z0 + s.z1) / 2, d = Math.hypot(mx - player.x, mz - player.z); if (d > 120 && !world.water.inside(mx, mz)) cand.push(s); }
  if (!cand.length) return null;
  const s = cand[Math.floor(Math.random() * cand.length)], len = Math.hypot(s.x1 - s.x0, s.z1 - s.z0), ex = (s.x1 - s.x0) / len, ez = (s.z1 - s.z0) / len, k = 0.5;
  const off = s.hw + 1.6, x = s.x0 + (s.x1 - s.x0) * k + ez * off, z = s.z0 + (s.z1 - s.z0) * k - ex * off;
  return { x, z, yaw: Math.atan2(ex, ez), street: s.name || '' };
}
function findBuyer() {
  if (deal) return `${deal.name} is already waiting`; if (!duffel.n && !stashTotal() && !(myVanCargo() && myVanCargo().n)) return 'You have nothing to sell';
  const sp = dealSpot(); if (!sp) return 'No buyers around here (no roads loaded)';
  const name = BUYERS[Math.floor(Math.random() * BUYERS.length)], price = 50 * Math.round((850 + Math.random() * 450) / 50);
  const y = world.heightAt(sp.x, sp.z), [la, lo] = world.unproj(sp.x, sp.z);
  deal = { name, price, x: sp.x, z: sp.z, y, yaw: sp.yaw, la, lo, until: Date.now() + DEAL_TIME, street: sp.street };
  // their car at the kerb, and them standing beside it
  try { const car = new Car('#141518', 'muscle'); car.mesh.traverse(o => { if (o.isMesh) o.castShadow = true; }); car.place(sp.x, sp.z, sp.yaw, y); car.sync(0); scene.add(car.mesh); deal.car = car; deal.park = { x: sp.x, z: sp.z, y, yaw: sp.yaw }; } catch (e) { console.warn('[overpass] buyer car', e); }
  try { const o = ownerSprite(Math.floor(Math.random() * 999)); if (o) { deal.sp = o.sp; deal.T = o.T; const sx = sp.x + Math.cos(sp.yaw) * 1.8 - Math.sin(sp.yaw) * 1.5, sz = sp.z - Math.sin(sp.yaw) * 1.8 - Math.cos(sp.yaw) * 1.5; o.sp.position.set(sx, world.heightAt(sx, sz), sz); deal.bx = sx; deal.bz = sz; } } catch { }
  if (deal.bx == null) { deal.bx = sp.x; deal.bz = sp.z; }
  try { phoneOS.notify(`💬 ${name}: I'll take all you've got, $${price} a brick. ${sp.street ? 'On ' + sp.street + '. ' : ''}Come alone.`, true); } catch { }
  setGps([la, lo], `Meet ${name}`); W.copRun = null; W.stashRun = null;
  return `${name} wants it · $${price} a brick · GPS set`;
}
function dropDeal(drive) {
  if (!deal) return; const d = deal; deal = null;
  if (d.sp) { scene.remove(d.sp); d.sp.material.dispose(); for (const k in d.T || {}) d.T[k].dispose(); }
  if (d.car) { if (drive) driveAways.push({ mesh: d.car.mesh, x: d.park.x, z: d.park.z, y: d.park.y, yaw: d.park.yaw, v: 0, t: 0, mats: null }); else dumpMesh({ mesh: d.car.mesh, mats: null }); }
}
function dealStep(dt) {
  if (!deal) return;
  if (mode !== 'world' || Date.now() > deal.until) { if (mode === 'world') { hudMsg(`💬 ${deal.name.toUpperCase()} GOT TIRED OF WAITING`, 2200); try { phoneOS.notify(`💬 ${deal.name}: Forget it.`, true); } catch { } } dropDeal(mode === 'world'); return; }
  if (deal.sp) { deal.sp.material.map = deal.T.stand; }
  const x = foot ? foot.x : player.x, z = foot ? foot.z : player.z, d = Math.hypot(x - deal.bx, z - deal.bz);
  const c = !foot ? myVanCargo() : null, n = duffel.n + (c ? c.n : 0);
  if (d > (foot ? 2.6 : 8) || (!foot && Math.abs(player.speed || 0) > 3)) { if (d < 25 && !deal.hinted) { deal.hinted = true; hudMsg(n ? `💬 ${deal.name.toUpperCase()} · ${foot ? 'WALK UP TO THEM' : 'PULL UP AND STOP'}` : `💬 ${deal.name.toUpperCase()}: WHERE'S THE PRODUCT? (IT'S STILL IN YOUR STASH)`, 2400); } return; }
  if (!n) { if ((W.dealT = (W.dealT || 0) - dt) <= 0) { W.dealT = 3; hudMsg(`💬 ${deal.name.toUpperCase()}: WHERE'S THE PRODUCT?`, 1800); } return; }
  // the handover
  const pay = n * deal.price; W.score += pay; duffel.n = 0; saveDuffel();
  if (c && c.n) { c.bricks.forEach(b => { b.visible = false; b.userData.gone = true; }); c.n = 0; }
  try { Audio.chime(10); } catch { } try { if (gps.active) clearGps(false); } catch { }
  const watched = Math.random() < 0.2;
  hudMsg(`💵 SOLD ${n} BRICK${n > 1 ? 'S' : ''} TO ${deal.name.toUpperCase()} · +$${pay.toLocaleString()}${watched ? ' · THE POLICE WERE WATCHING! ★★' : ''}`, 3400);
  if (watched) try { police.crime('rob', 2.2); } catch { }
  try { phoneOS.notify(`💬 ${deal.name}: Pleasure doing business.`, true); } catch { }
  dropDeal(true);
}
function stashStep(dt) {
  stashVisStep(); dealStep(dt);
  // on your way to stash it: walk or drive into the garage and it's put away
  if (W.stashRun && garage && carrying()) {
    const g = garage.mine.find(x => x.i === W.stashRun), o = g && garage.objs.get('me:' + g.i);
    if (o && garage.insideOf(o, foot ? foot.x : player.x, foot ? foot.z : player.z) && (foot || Math.abs(player.speed || 0) < 3)) stashStore({ g, o });
  }
  { const t = duffel.n; if (t !== duffel.saved) { duffel.saved = t; saveDuffel(); } }
}
// the Stash phone app's buttons
function stashOp(op) {
  const h = garageHere();
  if (op === 'store') return h ? stashStore(h) : 'Go to one of your garages';
  if (op === 'take') return h ? stashTake(h) : 'Go to one of your garages';
  if (op === 'police') { if (!carrying()) return 'Nothing on you to hand in'; policeGps(); return 'GPS set · the blue bay out front'; }
  if (op === 'garage') { if (!carrying()) return 'Nothing on you to stash'; garageGps(); return 'GPS set · drive or walk in'; }
  if (op === 'buyer') return findBuyer();
  if (op === 'meet') { if (!deal) return ''; setGps([deal.la, deal.lo], `Meet ${deal.name}`); return 'GPS set'; }
  if (op === 'cancel') { if (deal) { try { phoneOS.notify(`💬 ${deal.name}: Don't waste my time.`, true); } catch { } dropDeal(true); } return 'Deal off'; }
  return '';
}
function stashInfo() {
  const h = garageHere(), c = myVanCargo(), d = deal ? Math.hypot(deal.x - player.x, deal.z - player.z) : 0, left = deal ? Math.max(0, deal.until - Date.now()) : 0;
  return { bag: duffel.n, van: c && !foot ? c.n : null, stored: stashTotal(), carry: carrying(), total: carrying() + stashTotal(), garages: garage ? garage.mine.length : 0, police: BRICK_PAY, onFoot: !!foot,
    here: h ? { name: h.g.n || 'your garage', n: stash[h.g.i] | 0 } : null,
    deal: deal ? { name: deal.name, price: deal.price, dist: d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1) + ' km', left: Math.ceil(left / 60000) + ' min left' } : null };
}
BS('66 your mailbox');
// ---------- your mailbox: online orders (guns from Blick's website) are delivered to it ----------
const MAIL_KEY = 'osm.mail.v1', MAIL_DELAY = 45000;
const mailOrders = (() => { try { const v = JSON.parse(localStorage.getItem(MAIL_KEY) || 'null'); return { list: Array.isArray(v && v.list) ? v.list.filter(o => o && WPN.handById && WPN.handById(o.id)) : [] }; } catch { return { list: [] }; } })();
const saveMail = () => { try { localStorage.setItem(MAIL_KEY, JSON.stringify(mailOrders)); } catch { } };
function orderToMailbox(id) {
  const w = WPN.handById && WPN.handById(id); if (!w) return 'Not sold online';
  if (w.loot) return 'Not sold online';
  if (pack.own.includes(id)) return `You already have the ${w.name}`;
  if (mailOrders.list.some(o => o.id === id)) return `Your ${w.name} is already on its way`;
  if (!garage || !garage.hasMailbox()) return 'You need a mailbox at your garage first (Garage › Building › Mailbox)';
  if (wallet() < w.price) return `The ${w.name} is $${w.price.toLocaleString()}. You have $${wallet().toLocaleString()}.`;
  pay(w.price); const g = garage.mine.find(x => x.m); mailOrders.list.push({ id, at: Date.now() + MAIL_DELAY, to: g.i }); saveMail(); try { Audio.chime(5); } catch { }
  return `Ordered! Your ${w.name} will be in your mailbox at ${g.n} in about a minute`;
}
const mailReady = id => mailOrders.list.filter(o => o.to === id && Date.now() >= o.at);
function mailboxNear(R = 1.4) {
  if (!foot || foot.anim || foot.room || !garage) return null;
  for (const mb of garage.mailboxes()) if (Math.hypot(mb.x - foot.x, mb.z - foot.z) < R && Math.abs(foot.y - mb.y) < 2 && mailReady(mb.id).length) return mb;
  return null;
}
function mailOpen(mb) {
  if (!foot || foot.mbx) return false; foot.mbx = { mb, t: 0, b0: foot.body ?? foot.yaw, got: false };
  return true;
}
let mailParcel = null;
function mailStep(dt) {
  if (!garage) return;
  // deliveries: a buzz on the phone when it arrives; the red flag stays up until you collect
  for (const o of mailOrders.list) if (!o.told && Date.now() >= o.at) { o.told = 1; saveMail(); const w = WPN.handById(o.id), g = garage.mine.find(x => x.i === o.to); try { phoneOS && phoneOS.notify(`📬 Your ${w ? w.name : 'order'} from Blick's is in your mailbox${g ? ' at ' + g.n : ''}`, true); } catch { } hudMsg(`📬 DELIVERED · ${w ? w.name.toUpperCase() : 'PARCEL'}`, 2200); }
  const M = foot && foot.mbx;
  for (const mb of garage.mailboxes()) garage.mailLook(mb.id, mailReady(mb.id).length > 0, M && M.mb.id === mb.id ? M.open || 0 : 0);
  // VR: reach out and touch the mailbox to open it
  if (vr.presenting && foot && !foot.mbx) { const mb = mailboxNear(1.2); if (mb) { const h = vr.hands.find(x => x.src && x.src.handedness === 'right'); const hp = h && (vr.palmPos ? vr.palmPos(h, new THREE.Vector3()) : h.grip.getWorldPosition(new THREE.Vector3())); if (hp && Math.hypot(hp.x - mb.x, hp.z - mb.z) < 0.4 && Math.abs(hp.y - (mb.y + 1.2)) < 0.4) mailOpen(mb); } }
  if (!M) { if (mailParcel) mailParcel.visible = false; return; }
  M.t += dt; const mb = M.mb, t = M.t;
  if (!vr.presenting) { const want = Math.atan2(mb.x - foot.x, mb.z - foot.z); foot.body = foot.yaw = M.b0 + wrapA(want - M.b0) * _ease(Math.min(1, t / 0.3)); foot.sp = 0; }
  M.open = t < 0.25 ? 0 : t < 0.55 ? _ease((t - 0.25) / 0.3) : t < 1.35 ? 1 : 1 - _ease((t - 1.35) / 0.3);
  if (t > 0.7 && !M.got) { M.got = true; const got = mailReady(mb.id); mailOrders.list = mailOrders.list.filter(o => !got.includes(o)); saveMail();
    for (const o of got) if (!pack.own.includes(o.id)) pack.own.push(o.id); if (got.length) pack.eq = got[got.length - 1].id; WPN.savePack && WPN.savePack(pack);
    const names = got.map(o => (WPN.handById(o.id) || {}).name).filter(Boolean); hudMsg(`📦 ${names.join(' · ').toUpperCase()} · FROM YOUR MAILBOX`, 2400); try { Audio.chime(6); vr.presenting && vr.pulse(0.7, 80, 'right'); } catch { } }
  // the parcel: out of the box, in your hand for a moment
  if (!mailParcel) { mailParcel = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.2), new THREE.MeshStandardMaterial({ color: '#b88a55', roughness: 0.9 })); const tape = new THREE.Mesh(new THREE.BoxGeometry(0.305, 0.125, 0.04), new THREE.MeshStandardMaterial({ color: '#d4282d' })); mailParcel.add(tape); scene.add(mailParcel); }
  mailParcel.visible = t > 0.7 && t < 1.9;
  if (mailParcel.visible) { const ah = myWalker && !vr.presenting ? myWalker.d.g.localToWorld(_fk2.set(-0.2, -0.45, 0.3)) : camera.getWorldPosition(_fk2).add(new THREE.Vector3(0, -0.45, 0)); const box = _atmV.set(mb.x, mb.y + 1.18, mb.z), k = Math.min(1, (t - 0.7) / 0.35); mailParcel.position.copy(box.lerp(ah, _ease(k))); mailParcel.rotation.y = mb.yaw; }
  if (t >= 1.95) foot.mbx = null;
}
BS('67 Båbka');
// ---------- Båbka: step through the shop door into the shop ----------
// The shop room is its own space (see world.babkaInside): walking into the door from the street fades you through to the inside
// of the door, and walking back out of it takes you out to the street again.
let portalCd = 0;
function fadeSwap(fn) {
  if (vr.presenting) { fn(); return; }
  let f = document.getElementById('fadeOv'); if (!f) { f = document.createElement('div'); f.id = 'fadeOv'; f.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:30;transition:opacity .16s ease'; document.body.appendChild(f); }
  f.style.opacity = '1'; setTimeout(() => { try { fn(); } catch (e) { console.warn('[overpass] door', e); } setTimeout(() => { f.style.opacity = '0'; }, 70); }, 170);
}
function roomTo(p, inside) {
  const sh = p.shop, fwd = p.yaw;
  if (inside) { const [x, z] = shopW(p, sh.doorIn[0], sh.doorIn[1] - 0.5); foot.room = p; foot.x = x; foot.z = z; foot.y = sh.y; foot.body = foot.yaw = fwd + Math.PI; }
  else { const [x, z] = shopW(p, sh.doorOut[0], sh.doorOut[1] + 1.2); foot.room = null; foot.x = x; foot.z = z; foot.y = sh.doorY; foot.body = foot.yaw = fwd; }
  foot.dir = foot.body; foot.sp = 0; footCam.yaw = inside ? foot.body : fwd + Math.PI / 2; // (outside: the camera looks along the shop front, not from inside the building) W.snapCam = true; vr.recenterAt = performance.now() + 30;
  try { Audio.chime(inside ? 9 : 5); } catch { } // the shop-door bell
  if (inside) hudMsg(p.kind === 'store32' ? 'STORE 32 · CHECKOUTS AT THE FRONT · CASH MACHINE BY THE DOOR' : `${p.name && !/[żz]abka/i.test(p.name) ? p.name.toUpperCase() : 'BÅBKA'} · WALK UP TO THE TILL`, 2400);
}
function roomStep(dt) {
  if (portalCd > 0) portalCd -= dt; if (!foot || foot.anim || portalCd > 0 || mode !== 'world') return;
  const moving = foot.sp > 0.3 && foot.dir != null, mx = moving ? Math.sin(foot.dir) : 0, mz = moving ? Math.cos(foot.dir) : 0;
  if (foot.room) {
    const p = foot.room; if (!world.pois.includes(p)) { foot.room = null; return; } // (its tile was unloaded)
    const sh = p.shop, [dx, dz] = shopW(p, sh.doorIn[0], sh.doorIn[1]), fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
    if (moving && Math.hypot(foot.x - dx, foot.z - dz) < 0.75 && mx * fx + mz * fz > 0.3) { portalCd = 1.0; fadeSwap(() => { if (foot && foot.room === p) roomTo(p, false); }); }
    return;
  }
  if (!moving) return;
  for (const p of world.pois) {
    if ((p.kind !== 'babka' && p.kind !== 'store32') || !p.shop || !p.shop.room || Math.abs(p.x - foot.x) > 90 || Math.abs(p.z - foot.z) > 90) continue;
    const sh = p.shop, [dx, dz] = shopW(p, sh.doorOut[0], sh.doorOut[1]), fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
    if (Math.hypot(foot.x - dx, foot.z - dz) < 0.85 && -(mx * fx + mz * fz) > 0.3 && Math.abs(foot.y - sh.doorY) < 2) { portalCd = 1.0; fadeSwap(() => { if (foot && !foot.room) roomTo(p, true); }); return; }
  }
}
// inside the room: stay inside its walls, off the counter, shelves and fridge
function roomClamp() {
  const p = foot.room, sh = p.shop, c = Math.cos(p.yaw), sn = Math.sin(p.yaw), dx = foot.x - p.x, dz = foot.z - p.z, R = 0.3;
  let lx = dx * c - dz * sn, lz = dx * sn + dz * c;
  lx = Math.max(sh.x - sh.w / 2 + R, Math.min(sh.x + sh.w / 2 - R, lx)); lz = Math.max(sh.z - sh.d / 2 + R, Math.min(sh.z + sh.d / 2 - R, lz));
  for (const [x, z, w, d] of sh.walls || []) {
    const ox = w / 2 + R - Math.abs(lx - x), oz = d / 2 + R - Math.abs(lz - z); if (ox <= 0 || oz <= 0) continue;
    if (ox < oz) lx += Math.sign(lx - x || 1) * ox; else lz += Math.sign(lz - z || 1) * oz;
  }
  foot.x = p.x + lx * c + lz * sn; foot.z = p.z - lx * sn + lz * c;
}
const shopW = (p, a, b) => [p.x + a * Math.cos(p.yaw) + b * Math.sin(p.yaw), p.z - a * Math.sin(p.yaw) + b * Math.cos(p.yaw)];
function atTill() { if (!foot || !S.police) return null; /* no police, no robbing: with cops off the tills are off-limits */ const s = shopAt(foot.x, foot.z, 0.2); if (!s || s.p.kind === 'store32') return null; const [tx, tz] = shopW(s.p, s.sh.till[0], s.sh.till[1]); return Math.hypot(foot.x - tx, foot.z - tz) < 2.2 ? s : null; }
function tryRob() {
  if (!S.police) return false;
  const s = atTill(); if (!s) return false;
  const k = s.p.key, now = Date.now();
  if (robbed[k] && now - robbed[k] < ROB_REFILL) { hudMsg(`THE TILL'S EMPTY · BACK IN ${Math.ceil((ROB_REFILL - (now - robbed[k])) / 60000)} MIN`, 1800); return true; }
  robbed[k] = now; try { sessionStorage.setItem(ROB_KEY, JSON.stringify(robbed)); } catch { }
  const take = 300 + Math.round(Math.random() * 9) * 100 + (footWeapon() ? 300 : 0); W.score += take;
  police.crime('rob'); try { Audio.chime(7); } catch { } camShake = Math.max(camShake, 0.15);
  hudMsg(`TILL ROBBED · +${take} · ★ THE POLICE HAVE BEEN CALLED`, 2800);
  const ck = clerks.get(k + '#0'); if (ck) { ck.scared = 6; }
  return true;
}
// the cashier behind each nearby counter: a cut-out person like the traffic drivers; hands up when you rob them
function clerkStep(dt) {
  const ref = foot || player, A = PPL.crowdAtlas && PPL.crowdAtlas(); if (!A) return;
  for (const p of world.pois) {
    const SH = p.kind === 'blicks' ? p.desk : p.shop; // (Blick's: the counter at the back)
    if ((p.kind !== 'fuel' && p.kind !== 'wic' && p.kind !== 'babka' && p.kind !== 'blicks') || !SH || !SH.clerk) continue;
    const spots = Array.isArray(SH.clerk[0]) ? SH.clerk : [SH.clerk];
    for (let si = 0; si < spots.length; si++) {
    const key = p.key + '#' + si, near = Math.hypot(p.x - ref.x, p.z - ref.z) < 90; let ck = clerks.get(key);
    if (near && !ck) {
      const n = PPL.CROWD_POSES || 8, d = ((p.x * 7 + p.z * 3) | 0) % A.designs.length + si * 5, mk = pose => { const t = A.tex.clone(); t.repeat.set(1 / A.cols, 1 / A.rows); const k = Math.abs(d) * n + pose; t.offset.set((k % A.cols) / A.cols, 1 - (Math.floor(k / A.cols) + 1) / A.rows); t.needsUpdate = true; return t; };
      const calm = mk(p.kind === 'fuel' ? 3 : 0), up = mk(n - 1), m = new THREE.SpriteMaterial({ map: calm, alphaTest: 0.5, fog: true }), sp = new THREE.Sprite(m), H = 1.9;
      sp.center.set(0.5, 0.04); sp.scale.set(H, H, 1); const [x, z] = shopW(p, spots[si][0], spots[si][1]); sp.position.set(x, SH.y + 0.08, z); scene.add(sp);
      ck = { sp, calm, up, p, scared: 0 }; clerks.set(key, ck);
    } else if (!near && ck) { scene.remove(ck.sp); ck.sp.material.dispose(); ck.calm.dispose(); ck.up.dispose(); clerks.delete(key); continue; }
    if (!ck) continue;
    if (ck.scared > 0) ck.scared -= dt;
    const want = ck.scared > 0 ? ck.up : ck.calm; if (ck.sp.material.map !== want) { ck.sp.material.map = want; ck.sp.material.needsUpdate = true; }
    }
  }
  for (const [k, ck] of clerks) if (!world.pois.includes(ck.p)) { scene.remove(ck.sp); ck.sp.material.dispose(); clerks.delete(k); }
  // the attack button turns into a "rob" button at the till, and an "order" button at a Wicdonald's counter or kiosk
  const b = $('#fAtk'), t = foot && atTill(), os = foot && !t && orderSpot(); if (b) { const r = !!t, fw = foot && footWeapon(), ic = r ? '💰' : os ? '🍔' : fw ? (WICON[fw.id] || '🔫') : '👊'; b.classList.toggle('rob', r); const pic = ic === '👊' ? 'ico-punch' : ic === '💰' ? 'ico-cash' : ''; /* punch / rob use the picture buttons; weapons and ordering keep their emoji */ b.classList.toggle('ico', !!pic); b.classList.toggle('ico-punch', pic === 'ico-punch'); b.classList.toggle('ico-cash', pic === 'ico-cash'); if (b.textContent !== ic) b.textContent = ic; }
  if (t && !W.robHintT) { W.robHintT = 1; hudMsg(matchMedia('(pointer:coarse)').matches ? 'AT THE TILL · 💰 TO ROB IT' : 'AT THE TILL · J TO ROB IT', 2000); } else if (!t) W.robHintT = 0;
}
function footJump() { if (!foot || foot.jy > 0 || foot.anim) return; foot.jv = 5.2; foot.jy = 0.001; }
// attack: with a weapon fitted you fire it from your hand (at the target you tapped, or where you're facing); otherwise a punch
// what you're holding on foot: by default the car's fitted weapon; tap the weapon box to cycle fists / your guns
// On foot you carry your own weapons (bought at the counter in a Blick's), never the car's: `pack` = what you own + what's in your hand
let pack = WPN.loadPack ? WPN.loadPack() : { own: [], eq: '' };
const footWeapon = () => pack.eq && pack.own.includes(pack.eq) && WPN.handById ? WPN.handById(pack.eq) : null;
const WICON = { mg: '🔫', shot: '💥', rocket: '🚀', rail: '⚡', mine: '💣', bat: '🏏', pistol: '🔫', smg: '🔫', pump: '💥', rifle: '🎯', rpg: '🚀', uzi: '🔫', tec9: '🔫' };
function cycleFootWeapon() {
  const list = ['', ...pack.own], cur = pack.eq || '', i = list.indexOf(cur);
  pack.eq = list[(i + 1) % list.length]; WPN.savePack && WPN.savePack(pack); const w = footWeapon(); hudMsg(w ? `${WICON[w.id] || '🔫'} ${w.name.toUpperCase()}` : '👊 FISTS', 1000); try { Audio.click(); } catch { }
}
const handIdx = () => { const w = footWeapon(); return w && WPN.HAND_WEAPONS ? WPN.HAND_WEAPONS.indexOf(w) + 1 : 0; };
// a carried weapon in a standing person's right hand (hp = the hand target in their outer frame)
function dropGun(d) { if (!d.gunProp) return; d.gunProp.parent && d.gunProp.parent.remove(d.gunProp); d.gunProp.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); d.gunProp = null; }
function holdGun(d, id, hp) {
  if (d.gunProp && d.gunProp.userData.id !== id) dropGun(d);
  if (!id || !WPN.handGunModel) return; if (!d.gunProp) { d.gunProp = WPN.handGunModel(id); d.g.children[0].add(d.gunProp); }
  const sc = d.g.children[0].scale.x || 1; d.gunProp.position.copy(hp).multiplyScalar(1 / sc);
}
// VR: the gun sits in your right hand and fires where you point it (right trigger; the SMG keeps firing while you hold it)
let vrGun = null; const _vgQ = new THREE.Quaternion(), _vgF = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI), _vgD = new THREE.Vector3(), _vgO = new THREE.Vector3();
function vrGunStep(dt, v) {
  const w = footWeapon(), show = !!(vr.presenting && foot && w && !food.held);
  if (!show || (vrGun && vrGun.userData.id !== w.id)) { if (vrGun) { scene.remove(vrGun); vrGun.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); vrGun = null; } if (!show) { if (foot) foot.trigWas = false; return; } }
  const h = vr.hands.find(x => x.src && x.src.handedness === 'right'); if (!h) return;
  if (!vrGun) { vrGun = WPN.handGunModel(w.id); scene.add(vrGun); }
  h.grip.getWorldQuaternion(_vgQ); vrGun.quaternion.copy(_vgQ).multiply(_vgF); // (the controller points down its -z; the models point down +z)
  if (vr.palmPos) vr.palmPos(h, vrGun.position); else h.grip.getWorldPosition(vrGun.position);
  if (w.melee) return; // (the bat's for swinging on a screen; in VR it's just in your hand for now)
  const pull = (v && v.trigR || 0) > 0.6;
  if (pull && (w.auto || !foot.trigWas)) {
    _vgD.set(0, 0, 1).applyQuaternion(vrGun.quaternion).normalize(); _vgO.copy(vrGun.position).addScaledVector(_vgD, w.id === 'rpg' ? 0.65 : w.id === 'pistol' ? 0.18 : 0.35); _vgO.y += 0.03;
    if (footFire(w, _vgO.clone(), _vgD.clone())) try { vr.pulse(w.fx === 'shot' || w.id === 'rpg' ? 1 : 0.5, w.auto ? 25 : 70, 'right'); } catch { }
  }
  foot.trigWas = pull;
}
// fire the gun in your hand from o along dir (screen and VR)
function footFire(w, o, dir) {
  if (!wfx || wfx.cd > 0) return false; wfx.cd = w.cd; foot.gunT = 0.6;
  const shot = { w: w.id, x: o.x, y: o.y, z: o.z, dx: dir.x, dy: dir.y, dz: dir.z, vx: 0, vz: 0, n: (Math.random() * 1e9) | 0, k: 1 };
  wfx.spawn(shot, true, [o]); camShake = Math.max(camShake, w.fx === 'shot' || w.id === 'rpg' ? 0.14 : w.id === 'rifle' ? 0.1 : 0.03);
  if (net.active) { const [la, lo] = world.unproj(shot.x, shot.z); net.sendShot({ w: shot.w, la, lo, y: shot.y, dx: shot.dx, dy: shot.dy, dz: shot.dz, vx: 0, vz: 0, n: shot.n, k: 1 }); }
  return true;
}
// melee: a jab, a cross, then a kick (keep pressing inside the combo window); each lunges you forward a touch
const MELEE = [{ k: 'jab', t: 0.26, dmg: 10, reach: 1.5, push: 1.2 }, { k: 'cross', t: 0.3, dmg: 13, reach: 1.6, push: 1.6 }, { k: 'kick', t: 0.46, dmg: 20, reach: 1.9, push: 2.4 }];
function footAttack() {
  if (foot && foot.anim) return;
  if (!foot || paused || foot.down > 0) return;
  if (tryRob()) return;
  if (tryOrder()) return;
  const h = foot.body ?? foot.yaw, fx = Math.sin(h), fz = Math.cos(h), w = footWeapon();
  if (w && wfx && !w.melee) {
    if (wfx.cd > 0) return;
    const o = new THREE.Vector3(foot.x + fx * 0.55 - fz * -0.22, foot.y + foot.jy + (w.id === 'rpg' ? 1.55 : 1.35), foot.z + fz * 0.55 + fx * -0.22);
    let dir = new THREE.Vector3(fx, 0.02, fz); const aim = lockAim();
    if (aim) { const lead = w.speed ? o.distanceTo(aim.p) / w.speed : 0; const d = aim.p.clone().addScaledVector(aim.v, lead).sub(o); if (d.lengthSq() > 1) { dir = d.normalize(); foot.body = Math.atan2(dir.x, dir.z); } }
    footFire(w, o, dir);
    return;
  }
  // melee: wait for the current swing, then the next move in the combo (the combo resets if you pause)
  if (foot.mel && foot.mel.t < foot.mel.T * 0.7) { foot.melQ = true; return; }
  const now = performance.now(), step = foot.melLast && now - foot.melLast < 700 ? ((foot.melStep || 0) + 1) % 3 : 0, M = MELEE[step];
  foot.melStep = step; foot.melLast = now; foot.mel = { k: M.k, t: 0, T: M.t, hit: false, M }; foot.melQ = false;
  // turn to face a locked target if there is one close by
  const aim = lockAim(); if (aim && Math.hypot(aim.p.x - foot.x, aim.p.z - foot.z) < 5) foot.body = Math.atan2(aim.p.x - foot.x, aim.p.z - foot.z);
}
// the moment a swing lands (a third of the way in): whatever's in reach in front of you takes it
function meleeLand(M) {
  const bw = footWeapon(), bat = bw && bw.melee ? bw : null; if (bat) M = { ...M, dmg: M.dmg * bat.mult, reach: M.reach + bat.reach, push: M.push * 1.3 }; // a bat: harder and further
  const h = foot.body ?? foot.yaw, fx = Math.sin(h), fz = Math.cos(h), r = M.reach, px = foot.x + fx * r * 0.6, pz = foot.z + fz * r * 0.6, py = foot.y + foot.jy + (M.k === 'kick' ? 0.8 : 1.15);
  foot.kvx = (foot.kvx || 0) + fx * M.push; foot.kvz = (foot.kvz || 0) + fz * M.push; // a little lunge into it
  let best = null, bd = r;
  if (wfx) for (const t of wfx.c.targets()) { if (t.id === '__me') continue; const d = Math.hypot(t.x - px, (t.y + 0.6) - py, t.z - pz) - (t.r || 1) * 0.5; if (d < bd) { bd = d; best = t; } }
  try { Audio.thud && Audio.thud(best ? (M.k === 'kick' ? 0.5 : 0.35) : 0.05); } catch { }
  if (best) { try { wfx.c.onHit(best.id, M.dmg, 'mg', best); } catch { } camShake = Math.max(camShake, M.k === 'kick' ? 0.2 : 0.12); try { if (vr.presenting) vr.pulse(0.6, 60); } catch { } return; }
  try { if (mail && mail.shoot(px, py - 0.4, pz)) return; } catch { }
  try { if (winds && winds.shoot(px, py, pz, { dmg: Math.round(M.dmg / 2) })) { camShake = Math.max(camShake, 0.1); return; } } catch { }
}
function meleeStep(dt) {
  if (foot.gunT > 0) foot.gunT -= dt;
  const m = foot.mel; if (!m) return;
  m.t += dt; if (!m.hit && m.t > m.T * 0.35) { m.hit = true; meleeLand(m.M); }
  if (m.t >= m.T) { foot.mel = null; if (foot.melQ) { foot.melQ = false; footAttack(); } }
}
// screen: joystick or WASD moves you relative to the camera; drag to look round; Space jumps; J / Enter attacks; I gets back in
const footJoy = { x: 0, y: 0, id: null }, footCam = { yaw: 0, pitch: 0.28, dist: 4.2 };
function footFlat(dt) {
  if (foot.anim) { carAnimStep(dt); return; }
  if (foot.atm) { atmStep(dt); return; }
  if (foot.dump) { dumpStep(dt); return; }
  if (foot.van) { vanStep(dt); return; }
  if (foot.mbx) { Object.assign(player.input, { throttle: 0, brake: 0, steer: 0, boost: false, handbrake: true }); return; }
  const k = keys; let mx = footJoy.x, my = -footJoy.y;
  if (k.KeyW || k.ArrowUp) my = 1; if (k.KeyS || k.ArrowDown) my = -1; if (k.KeyA || k.ArrowLeft) mx = -1; if (k.KeyD || k.ArrowRight) mx = 1;
  const kb = k.KeyW || k.KeyS || k.KeyA || k.KeyD || k.ArrowUp || k.ArrowDown || k.ArrowLeft || k.ArrowRight;
  const m = Math.hypot(mx, my), sprint = !!(touchKeys.fRun || k.ShiftLeft || k.ShiftRight), jog = !kb && m > 0.85;
  const caf = food.caffeine > 0 ? 1.25 : 1; footMove(dt, mx, my, footCam.yaw, (sprint ? 6.2 : jog ? 3.2 : 1.9) * caf);
  if (touchKeys.fAtk && (foot.atkHeld = (foot.atkHeld || 0) + dt) > 0.18 && footWeapon() && footWeapon().auto) footAttack(); // hold to keep firing (SMG)
  if (!touchKeys.fAtk) foot.atkHeld = 0;
  // the camera drifts round behind you as you walk (unless you're dragging it)
  if (!footJoy.look && foot.sp > 0.6 && foot.body != null) footCam.yaw += wrapA(foot.body - footCam.yaw) * Math.min(1, dt * 0.9);
}
function footCamStep(dt) {
  const tx = foot.x, ty = foot.y + foot.jy + 1.45, tz = foot.z, cp = Math.cos(footCam.pitch), inside = shopAt(foot.x, foot.z, 0.2) || wicAt(foot.x, foot.z, 0.2);
  const dist = inside ? Math.min(footCam.dist, 2.6) : footCam.dist;
  const want = _fd.set(tx - Math.sin(footCam.yaw) * dist * cp, ty + Math.sin(footCam.pitch) * dist, tz - Math.cos(footCam.yaw) * dist * cp);
  if (!(inside && inside.sh.room)) { const gy = world.heightAt(want.x, want.z); if (Number.isFinite(gy)) want.y = Math.max(want.y, gy + 0.5); }
  if (inside) { // indoors: keep the camera inside the room, under the ceiling
    const { p, sh } = inside, c = Math.cos(p.yaw), sn = Math.sin(p.yaw), dx = want.x - p.x, dz = want.z - p.z; let lx = dx * c - dz * sn, lz = dx * sn + dz * c;
    lx = Math.max(sh.x - sh.w / 2 + 0.4, Math.min(sh.x + sh.w / 2 - 0.4, lx)); lz = Math.max(sh.z - sh.d / 2 + 0.4, Math.min(sh.z + sh.d / 2 - 0.4, lz));
    want.set(p.x + lx * c + lz * sn, Math.max(sh.y + 0.4, Math.min(want.y, sh.y + sh.h - 0.35)), p.z - lx * sn + lz * c);
  }
  if (W.snapCam) { W.snapCam = false; camera.position.copy(want); } else camera.position.lerp(want, 1 - Math.exp(-dt * 12)); camera.lookAt(tx, ty, tz);
  if (camera.fov !== 62) { camera.fov = 62; camera.updateProjectionMatrix(); } if (camera.near !== 0.1) { camera.near = 0.1; camera.updateProjectionMatrix(); }
}
// my own body while walking (in VR you're looking out of its eyes: no head, and its arms follow your real hands)
let myWalker = null; const _vbH = new THREE.Vector3(), _vbD = new THREE.Vector3(), _vbT = [new THREE.Vector3(), new THREE.Vector3()];
function vrBody(d, dt) {
  if (!myWalker.vr) { myWalker.vr = true; d.view(true, true); myWalker.vyaw = null; dropGun(d); }
  camera.getWorldPosition(_vbH); camera.getWorldDirection(_vbD);
  // the body turns with your head, but lazily (look over your shoulder without your whole body swinging round)
  const hy = Math.atan2(_vbD.x, _vbD.z); if (myWalker.vyaw == null) myWalker.vyaw = hy;
  const df = wrapA(hy - myWalker.vyaw); if (Math.abs(df) > 0.5 || foot.sp > 0.4) myWalker.vyaw += df * Math.min(1, dt * (foot.sp > 0.4 ? 6 : 3));
  const by = myWalker.vyaw, sh = d.standH || 1.64, ey = Math.min(_vbH.y, foot.y + foot.jy + sh + 0.08);
  // a little behind the eyes, so looking down you see your chest, belly, legs and feet
  d.g.position.set(_vbH.x - Math.sin(by) * 0.1, ey, _vbH.z - Math.cos(by) * 0.1); d.g.rotation.set(0, by, 0, 'YXZ');
  const P = standPose(d, foot.ph, foot.sp, foot.jy, 0, false); d.g.position.y += (P.bob || 0) * 0.5;
  // arms: to your real hands
  d.g.updateMatrixWorld(true); const T = [null, null];
  for (const hd of vr.hands || []) { if (!hd.src) continue; const i = hd.src.handedness === 'right' ? 0 : 1; const v = vr.palmPos ? vr.palmPos(hd, _vbT[i]) : hd.grip.getWorldPosition(_vbT[i]); T[i] = d.g.worldToLocal(v); }
  if (T[0] || T[1]) d.setArms(T);
}
function footBody(dt) {
  const want = !!foot && myDriver.on !== false;
  if (!want) { if (myWalker) { scene.remove(myWalker.d.g); try { myWalker.d.dispose(); } catch { } myWalker = null; } return; }
  const { seat, pseat, pet, watch, ...lk } = myDriver.look, sig = JSON.stringify(lk);
  if (!myWalker || myWalker.sig !== sig) { if (myWalker) { scene.remove(myWalker.d.g); try { myWalker.d.dispose(); } catch { } } const d = buildDriver(lk, { stand: true }); d.g.traverse(o => { if (o.isMesh) o.castShadow = true; }); scene.add(d.g); myWalker = { d, sig }; }
  const d = myWalker.d; d.setParts(myParts);
  if (vr.presenting) { vrBody(d, dt); return; } else if (myWalker.vr) { myWalker.vr = false; d.view(false, false); }
  const h = foot.body ?? foot.yaw;
  const P = standPose(d, foot.ph, foot.sp, foot.jy, foot.mel, !!footWeapon() && foot.gunT > 0);
  const FP = foodPose(d, dt);
  { const want = phoneScr && phoneScr.open_ && !foot.mel && !FP.ordering ? 1 : 0; foot.phK = (foot.phK || 0) + Math.sign(want - (foot.phK || 0)) * Math.min(Math.abs(want - (foot.phK || 0)), dt / 0.7); if (foot.phK > 0 || d.phoneProp) { phonePose(d, foot.phK); if (foot.phK > 0) d.setArms(_wa); } } { const pw = holding(); if (pw && !foot.mel) { const T = reachFor(d, handMeet(foot.x, foot.y + foot.jy + d.standH, foot.z, pw.x, pw.d.g.position.y, pw.z)); for (let i = 0; i < 2; i++) if (T[i]) _wa[i].copy(T[i]); d.setArms(_wa); } }
  { const hw = footWeapon(); holdGun(d, hw && !food.held && !food.pass && (foot.phK || 0) < 0.3 && !foot.anim ? hw.id : null, _wa[0]); }
  if (foot.atm) { holdGun(d, null, _wa[0]); atmPose(d); }
  if (foot.dump) dumpPose(d);
  if (foot.van) vanPose(d);
  if (foot.mbx) { const t = foot.mbx.t, k = t < 0.55 ? _ease(t / 0.45) : t < 1.4 ? 1 : 1 - _ease((t - 1.4) / 0.4); _wa[0].lerp(_fk2.set(-0.12, -0.42, 0.55), k); _wa[1].lerp(_fk2.set(0.12, -0.45, 0.5), t > 0.75 && t < 1.85 ? k : 0); d.setArms(_wa); holdGun(d, null, _wa[0]); }
  if (foot.anim && foot.anim.arm > 0) { const A = foot.anim, i = A.armT[0] < 0 ? 0 : 1; _wa[i].lerp(_fk2.set(A.armT[0], A.armT[1], A.armT[2]), A.arm); d.setArms(_wa); } // reaching for / pushing the door
  (foot.armsNet || (foot.armsNet = [new THREE.Vector3(), new THREE.Vector3()]))[0].copy(_wa[0]); foot.armsNet[1].copy(_wa[1]);
  d.g.position.set(foot.x, foot.y + foot.jy + (d.standH || 1.64) + P.bob - (foot.crouch || 0), foot.z); d.g.rotation.set(P.lean + (foot.crouch ? Math.min(0.25, foot.crouch * 0.4) : 0), h, 0, 'YXZ');
  // knocked over: tumble through the air, lie flat, then get back up
  const dn = Math.max(0, foot.down || 0), lie = Math.min(1, dn / 0.5) * (foot.jy > 0.05 ? 0.8 : 1);
  if (dn > 0) { foot.roll = (foot.roll || 0) + (foot.jy > 0.05 ? (foot.spin || 0) * dt : 0); d.g.rotation.set(-lie * Math.PI / 2 * 0.95, h + (foot.roll || 0), 0, 'YXZ'); d.g.position.y = foot.y + foot.jy + (d.standH || 1.64) * (1 - lie) + 0.18 * lie; }
  else foot.roll = 0;
}
BS('68 Wicdonalds');
// ---------- Wicdonald's: walk in, order at the counter or a kiosk (in the Wic's phone app), then eat and drink ----------
// Counter: the cashier hands it straight over (you reach across for it). Kiosk: you tap your order in, then collect it at the
// counter. Food goes in your bag; the one in your hand shows. Eat / drink with 🍔 (or E); in VR lift it to your mouth.
const WIC_MENU = [
  { id: 'burger', name: 'Wic Burger', price: 150, kind: 'food', hp: 25, icon: '🍔', desc: '+25 health' },
  { id: 'cheese', name: 'Double Cheese Wic', price: 220, kind: 'food', hp: 40, icon: '🍔', desc: '+40 health' },
  { id: 'nuggets', name: 'Wicnuggets (6)', price: 180, kind: 'food', hp: 22, icon: '🍗', desc: '+22 health' },
  { id: 'fries', name: 'Golden Fries', price: 90, kind: 'food', hp: 12, icon: '🍟', desc: '+12 health' },
  { id: 'cola', name: 'Wic Cola', price: 70, kind: 'drink', boost: 0.5, icon: '🥤', desc: 'Refills half your nitrous' },
  { id: 'shake', name: 'Strawberry Shake', price: 120, kind: 'drink', hp: 10, boost: 0.25, icon: '🥤', desc: '+10 health, some nitrous' },
  { id: 'coffee', name: 'Wic Coffee', price: 80, kind: 'drink', speed: 45, icon: '☕', desc: 'Walk and run faster for 45 s' },
];
// what a Båbka (or a gas station's shop) sells, at the till
const SHOP_MENU = [
  { id: 'cigs', name: 'Cigarettes (5)', price: 60, kind: 'smoke', puffs: 4, give: 5, icon: '🚬', desc: 'Five of them, one at a time' },
  { id: 'vape', name: 'Vape', price: 110, kind: 'vape', puffs: 6, icon: '💨', desc: 'Big fruity clouds' },
  { id: 'chips', name: 'Crisps', price: 45, kind: 'food', hp: 15, bites: 4, icon: '🥔', desc: '+15 health' },
  { id: 'soda', name: 'Soda can', price: 35, kind: 'drink', boost: 0.35, icon: '🥫', desc: 'Refills a third of your nitrous' },
];
const ITEMS = [...WIC_MENU, ...SHOP_MENU];
const wicItem = id => ITEMS.find(m => m.id === id);
const isSmoke = it => !!it && (it.kind === 'smoke' || it.kind === 'vape');
// how many bites / sips / puffs, and how long each one takes (s)
const eatPlan = it => ({ nb: it.puffs || it.bites || (it.kind === 'drink' ? 2 : 3), cyc: isSmoke(it) ? 1.9 : it.kind === 'drink' ? 1.3 : it.id === 'chips' ? 0.85 : 1.0 });
const food = { bag: [], held: null, eat: null, serve: null, pending: [], orderNo: 100, caffeine: 0, reach: 0, spotWas: '' };
function wicAt(x, z, pad = 0) {
  for (const p of world.pois) {
    if (p.kind !== 'wic' || !p.shop || Math.abs(p.x - x) > 30 || Math.abs(p.z - z) > 30) continue;
    const sh = p.shop, c = Math.cos(p.yaw), sn = Math.sin(p.yaw), dx = x - p.x, dz = z - p.z, lx = dx * c - dz * sn, lz = dx * sn + dz * c;
    if (Math.abs(lx - sh.x) < sh.w / 2 - pad && Math.abs(lz - sh.z) < sh.d / 2 - pad) return { p, sh, lx, lz };
  }
  return null;
}
// where you could order right now: { type: 'counter' | 'kiosk', s, i } or null
function orderSpot() {
  if (!foot) return null; const s = wicAt(foot.x, foot.z, 0.1); if (!s) return null;
  for (let i = 0; i < s.sh.till.length; i++) { const [tx, tz] = shopW(s.p, s.sh.till[i][0], s.sh.till[i][1]); if (Math.hypot(foot.x - tx, foot.z - tz) < 1.5) return { type: 'counter', s, i }; }
  { const [tx, tz] = shopW(s.p, s.sh.pickup[0], s.sh.pickup[1]); if (Math.hypot(foot.x - tx, foot.z - tz) < 1.4) return { type: 'counter', s, i: -1 }; }
  for (let i = 0; i < s.sh.kiosks.length; i++) { const [tx, tz] = shopW(s.p, s.sh.kiosks[i][0], s.sh.kiosks[i][1]); if (Math.hypot(foot.x - tx, foot.z - tz) < 1.25) return { type: 'kiosk', s, i }; }
  return null;
}
// at a Båbka's or a gas station's till (buying, not robbing: 🛒 / B, or grab your phone in VR)
function tillSpot() {
  if (!foot) return null; const s = shopAt(foot.x, foot.z, 0.2); if (!s || (s.p.kind !== 'fuel' && s.p.kind !== 'babka' && s.p.kind !== 'store32')) return null;
  for (const t of Array.isArray(s.sh.till[0]) ? s.sh.till : [s.sh.till]) { const [tx, tz] = shopW(s.p, t[0], t[1]); if (Math.hypot(foot.x - tx, foot.z - tz) < (s.p.kind === 'store32' ? 1.4 : 2.2)) return s; } // (Store32: any of its five lanes)
  return null;
}
function shopOpen() {
  { const t = foot && tillSpot(); if (t && t.p.kind === 'store32') { if (vr.presenting) { try { phoneOS.open('wics'); } catch { } hudMsg('GRAB YOUR PHONE TO BUY', 1400); return true; } try { phoneScr.open_ && phoneScr.close(); } catch { } openStore32(); return true; } }
  if (foot && !orderSpot() && !tillSpot()) { const a = atmNear(); if (a) return atmStart(a); const mb = mailboxNear(); if (mb) return mailOpen(mb); const dp = dumpNear(); if (dp) return dumpStart(dp); const vn = vanNear(); if (vn) return vanStart(vn); const pn = pileNear(); if (pn) return pileUse(pn); }
  if (!foot || (!orderSpot() && !tillSpot())) return false;
  if (vr.presenting) { try { phoneOS.open('wics'); } catch { } hudMsg('GRAB YOUR PHONE TO BUY', 1400); return true; }
  try { phoneScr.open(); phoneOS.open('wics'); } catch { } return true;
}
function shopBuy(id) {
  const it = SHOP_MENU.find(m => m.id === id), s = tillSpot(); if (!it) return 'Not sold here';
  if (!s) return 'Walk up to the till to buy something';
  if (wallet() < it.price) return `Not enough points (${it.price} needed)`;
  pay(it.price); try { Audio.chime(3); } catch { } food.serve = { t: 0.5, id, n: it.give || 1 };
  return `${it.icon} ${it.name} · thanks, come again!`;
}
function tryOrder() {
  const o = orderSpot(); if (!o) return false;
  if (vr.presenting) { try { phoneOS.open('wics'); } catch { } hudMsg('GRAB YOUR PHONE TO ORDER', 1400); return true; }
  try { phoneScr.open(); phoneOS.open('wics'); } catch { } return true;
}
function wicBuy(id) {
  if (id === 's32tix' || id === 's32case') { if (!tillSpot()) return 'Walk up to one of the checkouts'; try { phoneScr.open_ && phoneScr.close(); } catch { } setTimeout(() => openStore32(), 60); return 'Opening the counter…'; } // (the scratch-off & phone-case counter)
  if (WPN.handById && WPN.handById(id)) return handBuy(id);
  if (SHOP_MENU.some(m => m.id === id)) return shopBuy(id);
  const it = wicItem(id), o = orderSpot(); if (!it) return 'Not on the menu';
  if (!o) return 'Walk up to the counter or a kiosk inside a Wicdonald\'s to order';
  if (wallet() < it.price) return `Not enough points (${it.price} needed)`;
  pay(it.price); try { Audio.chime(3); } catch { }
  if (o.type === 'counter') { food.serve = { t: 0, id, o }; return `${it.icon} ${it.name} coming right up!`; }
  food.orderNo++; food.pending.push(id); food.tap = 0.5; hudMsg(`ORDER #${food.orderNo} · COLLECT IT AT THE COUNTER`, 2200); return `Order #${food.orderNo} placed · collect it at the counter`;
}
function give(ids) {
  for (const id of ids) food.bag.push(id); food.reach = 0.6; try { Audio.click(); } catch { }
  const it = wicItem(ids[0]); hudMsg(`${it ? it.icon : '🍔'} ORDER UP! · ${matchMedia('(pointer:coarse)').matches ? 'TAP' : 'PRESS E'} ${it && it.kind === 'drink' ? 'TO DRINK' : 'TO EAT'}`, 2200);
  try { // the bag comes across the counter from the nearest cashier
    let best = null, bd = 5; for (const [, ck] of clerks) { const dd = Math.hypot(ck.sp.position.x - foot.x, ck.sp.position.z - foot.z); if (dd < bd) { bd = dd; best = ck; } }
    if (best) { if (food.pass) scene.remove(food.pass.m); const m = foodProp(ids[0]); m.scale.setScalar(1.4); m.position.set(best.sp.position.x, best.sp.position.y + 1.15, best.sp.position.z); scene.add(m); food.pass = { m, from: m.position.clone(), t: 0 }; }
  } catch { }
}
function passStep(dt) { // (food.reach runs 0.6 → 0: the item travels over the first half, then it's in your hand)
  const P = food.pass; if (!P) return; P.t += dt; const k = Math.min(1, P.t / 0.35), e = k * k * (3 - 2 * k);
  const tx = foot ? foot.x + Math.sin(foot.body ?? foot.yaw) * 0.35 : P.from.x, tz = foot ? foot.z + Math.cos(foot.body ?? foot.yaw) * 0.35 : P.from.z, ty = foot ? foot.y + 1.2 : P.from.y;
  P.m.position.set(P.from.x + (tx - P.from.x) * e, P.from.y + (ty - P.from.y) * e + Math.sin(Math.PI * e) * 0.15, P.from.z + (tz - P.from.z) * e);
  if (k >= 1 || vr.presenting && k > 0.9) { scene.remove(P.m); food.pass = null; }
}
function footEat() {
  if (!foot || !food.held || food.eat || foot.down > 0) return;
  const it = wicItem(food.held); food.eat = { t: 0, n: 0, nb: eatPlan(it).nb, it };
}
function biteDone(it, nb) { // one bite or sip's worth of the effect
  if (it.hp) player.hp = Math.min(HP_MAX, (player.hp || 0) + it.hp / nb);
  if (it.boost) player.boost = Math.min(1, (player.boost || 0) + it.boost / nb);
  if (it.speed) food.caffeine = Math.max(food.caffeine, it.speed);
  try { Audio.thud && Audio.thud(it.kind === 'drink' ? 0.04 : 0.08); } catch { }
}
function finishFood() { const it = wicItem(food.held); food.held = null; food.eat = null; if (it) hudMsg(it.kind === 'smoke' ? '🚬 STUBBED OUT' + (food.bag.includes('cigs') ? ` · ${food.bag.filter(x => x === 'cigs').length} LEFT` : '') : it.kind === 'vape' ? '💨 THE VAPE\'S RUN DRY' : `${it.icon} ${it.kind === 'drink' ? 'ALL GONE · SLURP' : 'DELICIOUS'} · ${it.desc.toUpperCase()}`, 1600); }
function foodStep(dt) {
  passStep(dt); if (food.caffeine > 0) food.caffeine -= dt; if (food.reach > 0) food.reach -= dt; if (food.tap > 0) food.tap -= dt;
  if (!foot) { food.eat = null; } // (the bag stays with you: carry on when you get out)
  if (food.serve) { food.serve.t += dt; if (food.serve.t > 1.1) { const id = food.serve.id, n = food.serve.n || 1; food.serve = null; const ids = Array(n).fill(id); if (foot) give(ids); else food.bag.push(...ids); } }
  if (foot && food.pending.length) { const o = orderSpot(); if (o && o.type === 'counter') { give(food.pending.splice(0)); } }
  if (!food.held && food.bag.length) food.held = food.bag.shift();
  // the VR hint when you walk up to a counter / kiosk, and the phone app switching to the menu
  const o = foot ? orderSpot() : null, k = o ? o.type + o.i : '';
  if (k !== food.spotWas) { food.spotWas = k; if (o) { hudMsg(o.type === 'kiosk' ? 'ORDER KIOSK · ' + (vr.presenting ? 'GRAB YOUR PHONE' : matchMedia('(pointer:coarse)').matches ? 'TAP 🍔 TO ORDER' : 'J TO ORDER') : 'AT THE COUNTER · ' + (vr.presenting ? 'GRAB YOUR PHONE TO ORDER' : matchMedia('(pointer:coarse)').matches ? 'TAP 🍔 TO ORDER' : 'J TO ORDER'), 1800); if (vr.presenting) try { if (phoneOS.app === 'home') phoneOS.open('wics'); } catch { } } }
  { const t = foot && !o ? tillSpot() : null, tk = t ? t.p.key : '';
    if (tk !== food.tillWas) { food.tillWas = tk; if (t) { hudMsg(`${t.p.kind === 'store32' ? 'CHECKOUT' : 'AT THE TILL'} · ${vr.presenting ? 'GRAB YOUR PHONE TO BUY' : matchMedia('(pointer:coarse)').matches ? 'TAP 🛒 TO BUY' : 'B TO BUY'}${S.police && t.p.kind !== 'store32' ? (vr.presenting ? '' : matchMedia('(pointer:coarse)').matches ? ' · 💰 TO ROB' : ' · J TO ROB') : ''}`, 2200); if (vr.presenting) try { if (phoneOS.app === 'home') phoneOS.open('wics'); } catch { } } }
    const bb = $('#fBuy'); if (bb) { const a = !t && foot && !foot.atm && !foot.mbx && !foot.dump && !foot.van ? (atmNear() ? '💳' : mailboxNear() ? '📬' : dumpNear() ? '🗑️' : vanNear() || pileNear() ? '🎒' : '') : '', show = (!!t || !!a) && !vr.presenting, ic = t ? '🛒' : a;
      if (bb.hidden === show) bb.hidden = !show; if (show && bb.textContent !== ic) { bb.textContent = ic; bb.setAttribute('aria-label', t ? 'Buy something' : a === '💳' ? 'Use the cash machine' : a === '🗑️' ? 'Rummage in the dumpster' : a === '🎒' ? (vanNear() ? 'Take the bricks from the van' : 'Your stash') : 'Open your mailbox'); } } }
  // eating on a screen: bites on a timer (VR: by putting it to your mouth, see vrFoodStep)
  if (food.eat && !vr.presenting) { const e = food.eat, cyc = eatPlan(e.it).cyc; e.t += dt; if (e.t > (e.n + 0.55) * cyc && e.n < e.nb) { e.n++; biteDone(e.it, e.nb); } if (e.t > e.nb * cyc) finishFood(); }
  const b = $('#fEat'); if (b) { const show = !!(foot && food.held); if (b.hidden === show) b.hidden = !show; if (show) { const it = wicItem(food.held), ic = it ? it.icon : '🍔'; const lab = ic + (food.bag.length ? `<small>+${food.bag.length}</small>` : ''); if (b.dataset.l !== lab) { b.dataset.l = lab; b.innerHTML = lab; } b.classList.toggle('on', !!food.eat); } }
}
// 3D food and drinks (shared geometry / materials), held in the hand
const FD = {}; const fdMat = c => FD['m' + c] || (FD['m' + c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 }));
function foodProp(id) {
  const g = new THREE.Group(), add = (geo, col, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, fdMat(col)); m.position.set(x, y, z); g.add(m); return m; };
  const cyl = (r0, r1, h, n = 14) => new THREE.CylinderGeometry(r0, r1, h, n);
  if (id === 'burger' || id === 'cheese') {
    add(cyl(0.052, 0.05, 0.022), '#d9a05b', 0, -0.025); add(cyl(0.054, 0.054, 0.016), '#5a3220', 0, -0.006);
    if (id === 'cheese') { add(new THREE.BoxGeometry(0.09, 0.004, 0.09), '#ffcc33', 0, 0.004); add(cyl(0.054, 0.054, 0.016), '#5a3220', 0, 0.014); }
    add(cyl(0.056, 0.056, 0.006), '#4caf3a', 0, id === 'cheese' ? 0.026 : 0.006);
    const top = add(new THREE.SphereGeometry(0.054, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#d9a05b', 0, id === 'cheese' ? 0.03 : 0.01); top.scale.y = 0.65;
  } else if (id === 'fries') {
    add(new THREE.BoxGeometry(0.07, 0.08, 0.035), '#d62828', 0, 0); for (let i = 0; i < 9; i++) add(new THREE.BoxGeometry(0.007, 0.07, 0.007), '#f5c542', -0.026 + (i % 5) * 0.013, 0.05 + (i % 3) * 0.008, -0.008 + (i % 2) * 0.016);
  } else if (id === 'nuggets') {
    add(new THREE.BoxGeometry(0.09, 0.04, 0.06), '#f4f1ea', 0, 0); for (let i = 0; i < 4; i++) add(new THREE.SphereGeometry(0.016, 8, 6), '#d9962f', -0.025 + (i % 2) * 0.03, 0.03, -0.012 + Math.floor(i / 2) * 0.024);
  } else if (id === 'cigs') { // a lit cigarette, pointing forward from the fingers
    const c = add(cyl(0.0045, 0.0045, 0.07, 8), '#f4f1ea', 0, 0, 0.01); c.rotation.x = Math.PI / 2;
    const f = add(cyl(0.0047, 0.0047, 0.024, 8), '#c8823c', 0, 0, -0.035); f.rotation.x = Math.PI / 2;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.005, 8, 6), FD.tip || (FD.tip = new THREE.MeshBasicMaterial({ color: '#ff6a1a' }))); tip.position.set(0, 0, 0.046); g.add(tip);
  } else if (id === 'vape') {
    add(new THREE.BoxGeometry(0.022, 0.085, 0.014), '#2b2f3a', 0, 0, 0); add(new THREE.BoxGeometry(0.014, 0.022, 0.01), '#111318', 0, 0.053, 0);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.006, 0.002), FD.led || (FD.led = new THREE.MeshBasicMaterial({ color: '#7df9ff' }))); led.position.set(0, -0.02, 0.008); g.add(led);
  } else if (id === 'chips') {
    add(new THREE.BoxGeometry(0.12, 0.16, 0.045), '#ffcc33', 0, 0, 0); add(new THREE.BoxGeometry(0.124, 0.05, 0.047), '#d62828', 0, 0.01, 0);
    for (const y of [-0.084, 0.084]) add(new THREE.BoxGeometry(0.122, 0.012, 0.02), '#c9c9c9', 0, y, 0);
  } else if (id === 'soda') {
    add(cyl(0.032, 0.032, 0.118, 16), '#1f5fa8', 0, 0, 0); add(cyl(0.029, 0.031, 0.008, 16), '#c9ccd2', 0, 0.062, 0); add(cyl(0.031, 0.029, 0.008, 16), '#c9ccd2', 0, -0.062, 0);
    add(new THREE.BoxGeometry(0.066, 0.03, 0.066), '#ffffff', 0, 0.01, 0).scale.set(0.99, 1, 0.99);
  } else { // drinks
    const col = id === 'cola' ? '#d62828' : id === 'shake' ? '#f7a8c4' : '#6b3a1f';
    add(cyl(0.036, 0.029, id === 'coffee' ? 0.1 : 0.13), col, 0, 0); add(cyl(0.037, 0.037, 0.008), '#ffffff', 0, id === 'coffee' ? 0.054 : 0.068);
    if (id === 'coffee') add(cyl(0.034, 0.031, 0.035), '#c8a27a', 0, 0); else { const st = add(cyl(0.004, 0.004, 0.09, 6), id === 'shake' ? '#ff5c8a' : '#ffffff', 0.008, 0.11, 0); st.rotation.z = -0.15; }
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); g.userData.id = id; return g;
}
// show food item `id` in a standing person's right hand (hp = the hand target in their outer frame)
function holdFood(d, id, hp) {
  if (d.foodProp && d.foodProp.userData.id !== id) { d.foodProp.parent && d.foodProp.parent.remove(d.foodProp); d.foodProp = null; }
  if (!id) return; if (!d.foodProp) { d.foodProp = foodProp(id); d.g.children[0].add(d.foodProp); }
  const sc = d.g.children[0].scale.x || 1; d.foodProp.position.copy(hp).multiplyScalar(1 / sc); d.foodProp.position.y += 0.05; d.foodProp.position.z += 0.03;
}
// the walker's food / ordering pose (after standPose): reaching across the counter, tapping a kiosk, carrying, eating, drinking
const _fk = new THREE.Vector3();
function foodPose(d, dt) {
  const o = orderSpot(), tl = !o && tillSpot(), ordering = phoneScr && phoneScr.open_ && phoneOS.app === 'wics' && (o || tl);
  let eatLift = 0;
  if (food.reach > 0) { const k = Math.sin(Math.PI * Math.min(1, (0.6 - food.reach) / 0.6)); _wa[0].lerp(_fk.set(-0.1, -0.42, 0.6), k); }
  else if (ordering && o && o.type === 'kiosk' || food.tap > 0 && o && o.type === 'kiosk') { // tapping the kiosk screen
    const sc = o.s.sh.kioskScreens[o.i], [x, z] = shopW(o.s.p, sc[0], sc[2]); d.g.updateWorldMatrix(true, false); _fk.set(x, o.s.sh.y + sc[1] - o.s.sh.fy + 0.05, z); d.g.worldToLocal(_fk);
    _fk.z -= 0.06 + Math.max(0, Math.sin(performance.now() / 110)) * 0.05; _wa[0].copy(_fk); foot.body = foot.body; // (facing it is up to you)
  } else if (ordering) { _wa[0].set(-0.16, -0.55, 0.42); _wa[1].set(0.16, -0.55, 0.42); } // leaning on the counter
  else if (food.eat) { // bite / sip cycles: up to the mouth, a moment there, back down
    const e = food.eat, P = eatPlan(e.it), cyc = P.cyc, u = (e.t / cyc) % 1, sm = isSmoke(e.it);
    const k = sm ? (u < 0.2 ? u / 0.2 : u < 0.48 ? 1 : u < 0.62 ? 1 - (u - 0.48) / 0.14 : 0) : (u < 0.35 ? u / 0.35 : u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3), s2 = k * k * (3 - 2 * k);
    const dr = e.it.kind === 'drink', ty = dr ? -0.2 : sm ? -0.15 : -0.13; _wa[0].set(-0.17 + 0.165 * s2, -0.55 + (ty + 0.55) * s2, 0.22 - (dr ? 0.16 : sm ? 0.1 : 0.08) * s2); eatLift = s2;
    d.head.rotation.x = dr ? -0.25 * s2 : sm ? -0.06 * s2 : 0.05 * s2;
    if (sm) { const ci = Math.floor(e.t / cyc); if (u > 0.6 && e.puffed !== ci && ci < P.nb) { e.puffed = ci; // breathe out: a stream of smoke from the mouth, up and away
      const h = foot.body ?? foot.yaw; d.head.getWorldPosition(_fk); _fk.x += Math.sin(h) * 0.12; _fk.z += Math.cos(h) * 0.12; _fk.y -= 0.05; puffSmoke(_fk, Math.sin(h), Math.cos(h), e.it.kind === 'vape'); } }
  } else if (food.held) _wa[0].set(-0.19, -0.58, 0.2); // carrying it
  d.setArms(_wa); holdFood(d, food.pass ? null : food.held, _wa[0]);
  return { ordering, eatLift };
}
// VR: the food sits in your right hand; hold it to your mouth to take bites (or sip, or a draw); a buzz with each one
let vrFood = null; const _fd2 = new THREE.Vector3();
// smoke: soft puffs that drift up and away, growing and fading (cigarettes: a thin stream; vapes: a big cloud)
const smokePuffs = []; let smokeTex = null;
function puffSmoke(pos, fx, fz, big) {
  if (!smokeTex) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(0.5, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); smokeTex = new THREE.CanvasTexture(c); }
  const n = big ? 11 : 6;
  for (let i = 0; i < n && smokePuffs.length < 90; i++) {
    const m = new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false, opacity: 0, color: big ? '#f2f4ff' : '#cfd1d6' }), sp = new THREE.Sprite(m);
    sp.position.copy(pos); sp.scale.setScalar(0.05); scene.add(sp); const R = () => Math.random() - 0.5, v = (big ? 0.55 : 0.45) * (0.6 + Math.random() * 0.6);
    smokePuffs.push({ sp, vx: fx * v + R() * 0.15, vy: 0.06 + Math.random() * 0.1, vz: fz * v + R() * 0.15, t: -i * 0.035, max: (big ? 3.0 : 2.0) * (0.8 + Math.random() * 0.4), grow: big ? 0.55 : 0.4, a: big ? 0.5 : 0.4 });
  }
}
function puffStep(dt) {
  for (let i = smokePuffs.length - 1; i >= 0; i--) {
    const P = smokePuffs[i]; P.t += dt; if (P.t < 0) continue; const k = Math.exp(-1.4 * dt);
    P.sp.position.x += P.vx * dt; P.sp.position.y += P.vy * dt; P.sp.position.z += P.vz * dt; P.vx *= k; P.vz *= k; P.vy = P.vy * k + 0.09 * dt;
    const f = P.t / P.max; P.sp.scale.setScalar(0.05 + P.grow * Math.sqrt(P.t)); P.sp.material.opacity = P.a * Math.min(1, P.t * 8) * (1 - f) * (1 - f);
    if (f >= 1) { scene.remove(P.sp); P.sp.material.dispose(); smokePuffs.splice(i, 1); }
  }
}
function vrFoodStep(dt) {
  if (!vr.presenting || !foot || !food.held) { if (vrFood) { scene.remove(vrFood); vrFood = null; } return; }
  const h = vr.hands.find(x => x.src && x.src.handedness === 'right') || vr.hands[0]; if (!h) return;
  if (!vrFood || vrFood.userData.id !== food.held) { if (vrFood) scene.remove(vrFood); vrFood = foodProp(food.held); scene.add(vrFood); }
  vr.palmPos(h, vrFood.position); h.grip.getWorldQuaternion(vrFood.quaternion); vrFood.translateY(0.03); vrFood.translateZ(-0.04);
  if (food.vrPuff > 0 && (food.vrPuff -= dt) <= 0) { camera.getWorldPosition(_fk); camera.getWorldDirection(_fd2); _fk.addScaledVector(_fd2, 0.14); _fk.y -= 0.08; puffSmoke(_fk, _fd2.x, _fd2.z, food.vrPuffBig); }
  camera.getWorldPosition(_fk); _fk.y -= 0.07; const it = wicItem(food.held), nb = eatPlan(it).nb;
  if (!food.eat) food.eat = { t: 0, n: 0, nb, it, near: 0 };
  if (food.eat.near == null) food.eat.near = 0;
  if (vrFood.position.distanceTo(_fk) < 0.17) { food.eat.near += dt; if (food.eat.near > (it.kind === 'drink' ? 1.1 : isSmoke(it) ? 0.9 : 0.7)) { food.eat.near = 0; food.eat.n++; biteDone(it, nb); try { vr.pulse(0.5, 50); } catch { } if (isSmoke(it)) { food.vrPuff = 0.55; food.vrPuffBig = it.kind === 'vape'; } vrFood.scale.multiplyScalar(it.kind === 'drink' || isSmoke(it) ? 1 : 0.8); if (food.eat.n >= nb) { finishFood(); scene.remove(vrFood); vrFood = null; } } }
  else food.eat.near = Math.max(0, food.eat.near - dt * 0.5);
}
BS('69 the phone in your hand on foot');
// ---------- the phone in your hand on foot: reach to the pocket, bring it up to look at, put it away again ----------
// k 0..1: 0 = in the pocket, ~0.35 = just pulled out at the hip, 1 = held up in front of the face. Right hand (_wa[0]).
function phonePose(d, k) {
  if (k <= 0.001) { if (d.phoneProp && d.phoneProp.visible) { d.phoneProp.visible = false; d.head.rotation.x = 0; } return; }
  const out = Math.min(1, k / 0.35), up = Math.max(0, (k - 0.35) / 0.65), e = up * up * (3 - 2 * up);
  // down to the right-hand pocket, then up and in front of the chest
  const px = -0.2, py = -0.78, pz = 0.04, hx = -0.04, hy = -0.34, hz = 0.3;
  _wa[0].lerp(_phv.set(px, py, pz), out).lerp(_phv.set(hx, hy, hz), e);
  if (e > 0.6) _wa[1].lerp(_phv.set(0.02, -0.44, 0.3), (e - 0.6) / 0.4 * 0.6); // the other hand comes up to tap the screen
  d.head.rotation.x = 0.42 * e; // looking down at it
  if (!d.phoneProp) {
    const g = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.15, 0.011), new THREE.MeshStandardMaterial({ color: 0x1a1d24, roughness: 0.35, metalness: 0.6 }));
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.064, 0.138), new THREE.MeshBasicMaterial({ color: 0x9fd8ff, toneMapped: false })); scr.position.z = 0.0062;
    g.add(body, scr); d.g.children[0].add(g); d.phoneProp = g;
  }
  const P = d.phoneProp, sc = d.g.children[0].scale.x || 1; P.visible = k > 0.25;
  P.position.copy(_wa[0]).multiplyScalar(1 / sc); P.position.y += 0.06; P.position.z += 0.02; // (in the inner, height-scaled group)
  P.rotation.set(-0.35 - 0.9 * e, 0.25 * e, 0); // screen turned up towards the face as it comes up
}
const _phv = new THREE.Vector3();
// a standing person's whole pose: legs (walk / sprint / jump / kick), arms (swing, sprint pump, punches, gun out), forward lean and bounce.
// Returns { lean, bob, kick } and fills _wa with the arm targets (also sent to friends).
const _wa = [new THREE.Vector3(), new THREE.Vector3()], _wa2 = [new THREE.Vector3(), new THREE.Vector3()];
function standPose(d, ph, sp, jy, mel, gun, kickIn) {
  const run = Math.max(0, Math.min(1, (sp - 2.2) / 3.5)), air = jy > 0.05;
  let lean = 0.03 + run * 0.24, bob = air ? 0 : Math.abs(Math.sin(ph)) * (0.025 + run * 0.05) - run * 0.04, kick = kickIn || 0;
  // legs
  d.walk(air ? 0.9 : ph, air ? 0.7 : Math.min(1.65, sp / 1.9 * (1 + run * 0.15)));
  // arms: relaxed swing walking -> elbows bent, pumping hard when sprinting (opposite to the legs)
  const sw = Math.min(1, sp / 2) * 0.22, a = Math.sin(ph);
  _wa[0].set(-0.24 + run * 0.06, -0.72 + run * (0.28 + 0.07 * a), -a * (sw + run * 0.22) + 0.02 + run * 0.12);
  _wa[1].set(0.24 - run * 0.06, -0.72 + run * (0.28 - 0.07 * a), a * (sw + run * 0.22) + 0.02 + run * 0.12);
  if (mel) {
    const u = Math.min(1, mel.t / mel.T), ext = Math.sin(Math.PI * Math.min(1, u * 1.4)); // snap out, ease back
    const guard = (v, s) => v.set(s * 0.12, -0.3, 0.26);
    if (mel.k === 'jab') { guard(_wa[1], 1); _wa[0].set(-0.1 + 0.04 * ext, -0.28 + 0.06 * ext, 0.24 + 0.36 * ext); lean = 0.08 + 0.1 * ext; }
    else if (mel.k === 'cross') { guard(_wa[0], -1); _wa[1].set(0.1 - 0.12 * ext, -0.27 + 0.06 * ext, 0.24 + 0.38 * ext); lean = 0.1 + 0.14 * ext; }
    else { guard(_wa[0], -1); guard(_wa[1], 1); kick = ext; lean = -0.12 * ext; }
  } else if (gun) { _wa[0].set(-0.08, -0.25, 0.55); _wa[1].set(0.02, -0.27, 0.45); lean = Math.min(lean, 0.06); } // both hands on the gun, aimed out front
  if (kick > 0) { d.leg(0, 1.35 * kick, 0.25 * (1 - kick)); d.leg(1, -0.08 * kick, 0.15 * kick); } // right leg snaps up and out
  d.setArms(_wa);
  return { lean, bob, kick };
}
function footKey(e) {
  if (e.code === 'KeyI') { if (!e.repeat) footToggle(); return true; }
  if (!foot) return false;
  if (e.code === 'Space' && !e.repeat) footJump();
  else if (e.code === 'KeyQ' && !e.repeat) cycleFootWeapon();
  else if (e.code === 'KeyH' && !e.repeat) handToggle();
  else if (e.code === 'KeyE' && !e.repeat) footEat();
  else if (e.code === 'KeyB' && !e.repeat) shopOpen();
  else if ((e.code === 'KeyJ' || e.code === 'Enter') ) footAttack();
  return !['Escape', 'Tab', 'KeyP', 'KeyM', 'Backquote'].includes(e.code); // the car's own keys do nothing while you're out
}
// my head and hands for everyone else: [1 driver | 3 passenger, head yaw, head pitch, left hand xyz, right hand xyz] in the car's
// space; walking: [2, heading, pitch, eye height, left xyz, right xyz] around the eye point, plus fw = [lat, lon] of the head
const _vpH = new THREE.Vector3(), _vpD = new THREE.Vector3(), _vpQ = new THREE.Quaternion(), _vpP = new THREE.Vector3();
function vrNet() {
  if (foot && !vr.presenting && mode === 'world') { // walking on a screen: a standing person, arms swinging (or punching)
    const h = foot.body ?? foot.yaw, [la, lo] = world.unproj(foot.x, foot.z), A = foot.armsNet || _wa, m = foot.mel, run = Math.max(0, Math.min(1, (foot.sp - 2.2) / 3.5));
    const kick = m && m.k === 'kick' ? Math.sin(Math.PI * Math.min(1, m.t / m.T * 1.4)) : 0;
    return { vp: [2, h, 0, 1.62, A[1].x, A[1].y, A[1].z, A[0].x, A[0].y, A[0].z, +(0.03 + run * 0.24).toFixed(2), +kick.toFixed(2), +(foot.phK || 0).toFixed(2), food.held ? ITEMS.findIndex(m => m.id === food.held) + 1 : 0, handIdx()], fw: [la, lo, foot.jy] };
  }
  if (!vr.presenting || mode !== 'world' || !vr.rig.parent) return {};
  camera.getWorldPosition(_vpH); camera.getWorldDirection(_vpD);
  const hands = [null, null]; for (const h of vr.hands) { if (!h.src) continue; hands[h.src.handedness === 'right' ? 1 : 0] = vr.palmPos(h, new THREE.Vector3()); }
  const pitch = Math.asin(Math.max(-1, Math.min(1, _vpD.y)));
  if (foot) {
    const h = Math.atan2(_vpD.x, _vpD.z), c = Math.cos(h), sn = Math.sin(h), eye = _vpH.y - foot.y;
    const loc = p => p ? [(p.x - _vpH.x) * c - (p.z - _vpH.z) * sn, p.y - _vpH.y, (p.x - _vpH.x) * sn + (p.z - _vpH.z) * c] : [0, -9, 0];
    const [la, lo] = world.unproj(_vpH.x, _vpH.z);
    const fi = food.held ? ITEMS.findIndex(m => m.id === food.held) + 1 : 0, gi = handIdx(); // (the food / gun in your right hand shows for everyone)
    return { vp: fi || gi ? [2, h, pitch, eye, ...loc(hands[0]), ...loc(hands[1]), 0, 0, 0, fi, gi] : [2, h, pitch, eye, ...loc(hands[0]), ...loc(hands[1])], fw: [la, lo] };
  }
  const mesh = vr.rig.parent; if (!mesh || mesh === scene) return {};
  mesh.getWorldQuaternion(_vpQ).invert(); _vpP.copy(_vpD).applyQuaternion(_vpQ);
  const loc = p => p ? (mesh.worldToLocal(p), [p.x, p.y, p.z]) : [0, -9, 0];
  return { vp: [ride?.riding ? 3 : 1, Math.atan2(_vpP.x, _vpP.z), Math.asin(Math.max(-1, Math.min(1, _vpP.y))), ...loc(hands[0]), ...loc(hands[1])] };
}
// someone else's VR head and hands on a seated person (driver or passenger) in a car
const _pv = new THREE.Vector3();
function poseVR(d, mesh, vp, st, dt) {
  const k = 1 - Math.exp(-dt * 14);
  st.yaw = (st.yaw ?? vp[1]) + wrapA(vp[1] - (st.yaw ?? vp[1])) * k; st.pitch = (st.pitch ?? vp[2]) + (vp[2] - (st.pitch ?? vp[2])) * k;
  d.head.rotation.set(-st.pitch * 0.85, Math.max(-1.6, Math.min(1.6, st.yaw)), 0, 'YXZ');
  const T = [null, null]; d.g.updateWorldMatrix(true, false); st.h = st.h || [null, null];
  for (let i = 0; i < 2; i++) { // vp holds left then right; the seated person's arm 0 is on their -X side, which is their right
    const a = vp.slice(3 + i * 3, 6 + i * 3); if (a[1] < -8) { st.h[i] = null; continue; }
    const cur = st.h[i] || (st.h[i] = new THREE.Vector3(...a)); cur.x += (a[0] - cur.x) * k; cur.y += (a[1] - cur.y) * k; cur.z += (a[2] - cur.z) * k;
    _pv.copy(cur); mesh.localToWorld(_pv); T[i === 1 ? 0 : 1] = d.g.worldToLocal(_pv.clone());
  }
  d.steer = null; d.setArms(T[0] || T[1] ? T : null);
}
// a friend walking around in VR: a standing person in the world, head and hands following theirs
function walkerStep(r, id, look, vp, fw, dt) {
  if (!look || !vp || !fw) { if (r.walker) { scene.remove(r.walker.d.g); try { r.walker.d.dispose(); } catch { } r.walker = null; } return; }
  const sig = JSON.stringify(look);
  if (!r.walker || r.walker.sig !== sig) {
    if (r.walker) { scene.remove(r.walker.d.g); try { r.walker.d.dispose(); } catch { } }
    const { seat, pseat, pet, watch, ...lk } = look; const d = buildDriver(lk, { stand: true }); d.g.traverse(o => { if (o.isMesh) o.castShadow = true; }); scene.add(d.g);
    const [x, z] = projLL(fw[0], fw[1]); r.walker = { d, sig, x, z, y: groundAt(x, z), h: vp[1], ph: 0, sp: 0, st: {} };
  }
  const W2 = r.walker, d = W2.d, [tx, tz] = projLL(fw[0], fw[1]), k = 1 - Math.exp(-dt * 8);
  const ox = W2.x, oz = W2.z; if (Math.hypot(tx - W2.x, tz - W2.z) > 40) { W2.x = tx; W2.z = tz; } else { W2.x += (tx - W2.x) * k; W2.z += (tz - W2.z) * k; }
  const v = Math.hypot(W2.x - ox, W2.z - oz) / Math.max(1e-3, dt); W2.sp += (v - W2.sp) * Math.min(1, dt * 6); W2.ph += W2.sp * dt * 3.2;
  W2.h += wrapA(vp[1] - W2.h) * k; const gy = groundAt(W2.x, W2.z, W2.y + 0.7); if (Number.isFinite(gy)) W2.y += (gy - W2.y) * Math.min(1, dt * 10);
  const eye = Math.max(0.9, Math.min(1.9, vp[3] || 1.62));
  d.g.position.set(W2.x, W2.y + Math.min(eye, d.standH || 1.64) + Math.max(0, Math.min(4, fw[2] || 0)), W2.z); d.g.rotation.set(0, W2.h, 0);
  d.head.rotation.set(-vp[2] * 0.85, 0, 0);
  const T = [null, null], st = W2.st; st.h = st.h || [null, null];
  for (let i = 0; i < 2; i++) { const a = vp.slice(4 + i * 3, 7 + i * 3); if (a[1] < -8) continue; const cur = st.h[i] || (st.h[i] = new THREE.Vector3(...a)); cur.x += (a[0] - cur.x) * k; cur.y += (a[1] - cur.y) * k; cur.z += (a[2] - cur.z) * k; T[i === 1 ? 0 : 1] = cur.clone(); }
  const P = standPose(d, W2.ph, W2.sp, fw[2] || 0, null, false, vp[11] || 0); // legs, lean and bounce from how fast they're going
  if (T[0] || T[1]) d.setArms(T); // their real arm positions (punches, gun, VR hands)
  { const fi = vp[13] | 0, it = fi > 0 ? ITEMS[fi - 1] : null; if (it || d.foodProp) holdFood(d, it ? it.id : null, T[0] || _wa2[0].set(-0.19, -0.58, 0.2));
    const gi = vp[14] | 0, hw = gi > 0 && !it && WPN.HAND_WEAPONS ? WPN.HAND_WEAPONS[gi - 1] : null; if (hw || d.gunProp) holdGun(d, hw ? hw.id : null, T[0] || _wa2[0].set(-0.19, -0.58, 0.2)); }
  { const pk = vp[12] || 0; if (pk > 0 || d.phoneProp) { if (T[0]) _wa[0].copy(T[0]); if (T[1]) _wa[1].copy(T[1]); const keep0 = _wa[0].clone(), keep1 = _wa[1].clone(); phonePose(d, pk); _wa[0].copy(keep0); _wa[1].copy(keep1); if (pk <= 0.001) d.head.rotation.x = -vp[2] * 0.85; } } // (their arms already arrive posed; this adds the phone and the head tilt)
  if (foot && holdId === id && (net.players.get(id) || {}).hh === net.myId) { // holding my hand: on my screen our hands meet exactly
    let meet;
    if (vr.presenting) { const myH = vr.hands.find(h => h.src && h.src.gamepad && h.src.gamepad.buttons[1] && h.src.gamepad.buttons[1].pressed) || vr.hands[0]; meet = vr.palmPos(myH, new THREE.Vector3()); }
    else { const me = myWalker && myWalker.d; meet = handMeet(foot.x, foot.y + foot.jy + ((me && me.standH) || 1.64), foot.z, W2.x, d.g.position.y, W2.z).clone(); }
    const R = reachFor(d, meet), cur = [T[0] || _wa2[0].set(-0.24, -0.72, 0.02), T[1] || _wa2[1].set(0.24, -0.72, 0.02)]; for (let i = 0; i < 2; i++) if (R[i]) cur[i] = R[i]; d.setArms(cur);
  }
  d.g.position.y += P.bob; d.g.rotation.set(vp.length > 10 ? vp[10] : P.lean, W2.h, 0, 'YXZ');
  d.setParts(partsFor(id));
}
// passengers: friends' VR heads and hands, and my own arms when I'm the one riding in VR
function posePassengers(dt) {
  if (!ride || !ride.dummies) return;
  for (const [k, dm] of ride.dummies) {
    if (k === 'me') {
      if (!vr.presenting) continue; const T = [null, null]; dm.g.updateWorldMatrix(true, false);
      for (const h of vr.hands) { if (!h.src) continue; const p = vr.palmPos(h, new THREE.Vector3()); T[h.src.handedness === 'right' ? 0 : 1] = dm.g.worldToLocal(p); }
      dm.p.setArms(T[0] || T[1] ? T : null); continue;
    }
    const pl = net.players.get(k), vp = pl && pl.vp;
    if (vp && vp[0] === 3) poseVR(dm.p, dm.mesh, vp, dm.vpS || (dm.vpS = {}), dt);
    else if (dm.vpS) { dm.vpS = null; dm.p.head.rotation.set(0, 0, 0); dm.p.setArms(null); }
  }
}
BS('70 VR input + cockpit');
// ---------- VR input + cockpit ----------
let cockpit = null, gaugeT = 0, vrDt = 0, offPulseT = 0;
const cockpitView = () => (vr.presenting || S.cam === 3) && (mode === 'world' || mode === 'story') && !ride?.riding && !foot;
function ensureCockpit() {
  const want = cockpitView();
  if (want && (!cockpit || cockpit.model !== player.model || cockpit.group.parent !== player.mesh || cockpit.ck !== (player.mesh.userData.customKey || ''))) {
    if (cockpit) { cockpit.group.parent && cockpit.group.parent.remove(cockpit.group); cockpit.group.traverse(o => { if (o.isMesh && !o.userData.noSkin) o.geometry.dispose(); }); cockpit.tex.dispose(); }
    for (const o of (cockpit && cockpit.hide) || []) o.visible = true;
    cockpit = buildCockpit(player.model, mini); cockpit.group.userData.cockpit = true; player.mesh.add(cockpit.group); cockpit.ck = player.mesh.userData.customKey || ''; cockpit.hide = cabinIntruders(player.mesh, cockpit);
    try { dressCockpit(cockpit); } catch (e) { console.warn('[overpass] interior:', e); }
  }
  if (cockpit) { cockpit.group.visible = want; for (const o of cockpit.hide) o.visible = !want; }
  // hide your own rider/helmet so it doesn't block your view
  player.mesh.userData.ckHide = want; player.mesh.traverse(o => { if (o.userData.rider) o.visible = !want && !player.mesh.userData.drv; });
  if (vr.presenting && cockpit && want) vr.attach(player.mesh, cockpit.eye);
  if (vr.presenting && foot) vr.place(scene, foot.x, foot.y + FOOT_EYE, foot.z, foot.yaw);
  return want;
}
// Body panels that cut through the cabin get hidden from the driver's seat; a painted hood stands in for them.
const _bx = new THREE.Box3(), _m4 = new THREE.Matrix4();
function cabinIntruders(car, ck) {
  const c = ck.cfg, e = ck.eye, half = c.single ? 0.26 : 0.5, frontY = c.dash ? c.dash.y : c.wheel.p[1], frontZ = c.dash ? c.dash.z : c.wheel.p[2];
  const cab = new THREE.Box3(new THREE.Vector3(e.x - half, frontY + 0.06, e.z - 0.25), new THREE.Vector3(e.x + half, e.y + 0.3, frontZ - 0.04));
  if (!c.single) { cab.min.x = Math.min(cab.min.x, -half); cab.max.x = Math.max(cab.max.x, half); }
  // the view forward over the nose: anything poking up above the dash line ahead of the driver
  const fwd = new THREE.Box3(new THREE.Vector3(e.x - half, frontY - 0.1, frontZ - 0.1), new THREE.Vector3(e.x + half, e.y + 0.3, 9));
  if (!c.single) { fwd.min.x = -1.3; fwd.max.x = 1.3; }
  car.updateMatrixWorld(true); const inv = _m4.copy(car.matrixWorld).invert(), out = [], whole = new THREE.Box3();
  let paintHidden = false;
  const shown = o => { for (let q = o; q && q !== car; q = q.parent) if (!q.visible) return false; return true; };
  car.userData.body.traverse(o => {
    if (!o.isMesh || o.userData.rider || !shown(o)) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    _bx.copy(o.geometry.boundingBox).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); whole.union(_bx);
    const glass = o.material && (o.material.transparent || o.material.userData.glass);
    if (glass || _bx.intersectsBox(cab) || _bx.intersectsBox(fwd)) { out.push(o); if (o.material === car.userData.paint) paintHidden = true; }
  });
  if (paintHidden && c.dash) {
    // stand-in hood + cowl in the car's own paint, from the dash out to the nose
    const len = Math.max(0.3, whole.max.z - frontZ), w = Math.min(whole.max.x - whole.min.x, 2.2) * 0.94;
    const hood = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, len), car.userData.paint); hood.position.set(0, frontY - 0.06, frontZ + len / 2 - 0.05); hood.rotation.x = 0.04; ck.group.add(hood);
    [-1, 1].forEach(sd => { const r = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, Math.abs(e.z - frontZ) + 0.9), car.userData.paint); r.position.set(sd * (w / 2 - 0.02), frontY - 0.1, (e.z + frontZ) / 2); ck.group.add(r); });
  }
  return out;
}
// VR speed panel on the steering wheel: ▲ / ▼ step a set speed up or down (hold to keep stepping), STOP eases to a halt and holds
// the car still. The car then eases its own gas and brake to reach and hold that speed, so there's no lurching. Either trigger
// takes back over (the set speed clears).
const _padP = new THREE.Vector3(), _tipA = [new THREE.Vector3(), new THREE.Vector3()];
const vrStep = () => S.units === 'kmh' ? 10 / 3.6 : 5 / 2.237; // 10 km/h or 5 mph a tap
function vrNudge(dir) {
  const st = vrStep(), sp = Math.max(0, player.speed), top = Math.max(st, (player.maxSpeed || 52) * 1.6);
  const base = W.vrSet != null ? W.vrSet : dir > 0 ? Math.floor(sp / st + 0.15) * st : Math.ceil(sp / st - 0.15) * st;
  W.vrSet = Math.max(0, Math.min(top, Math.round((base + dir * st) / st) * st));
}
function padStep(k, dt) {
  if (!k || !k.pads || !k.pads.length) return;
  // each fingertip presses only the button it's nearest to
  const hit = new Set();
  for (const h of vr.hands || []) {
    if (!h.src) continue; const n = vr.tips ? vr.tips(h, _tipA) : 0;
    for (let i = 0; i < n; i++) { let best = null, bd = 0.03; for (const pad of k.pads) { pad.tip.getWorldPosition(_padP); const d = _tipA[i].distanceTo(_padP); if (d < bd) { bd = d; best = pad; } } if (best) hit.add(best); }
  }
  for (const pad of k.pads) {
    const touch = hit.has(pad);
    if (touch && !pad.down) {
      pad.press = 0.15; pad.rep = 0.45;
      if (pad.id === 'up') vrNudge(1); else if (pad.id === 'dn') vrNudge(-1); else W.vrSet = 0;
      try { vr.pulse(0.5, 30); Audio.flick && Audio.flick(true); } catch { }
    } else if (touch && (pad.id === 'up' || pad.id === 'dn') && (pad.rep -= dt) <= 0) { // held: keep stepping
      pad.rep = 0.2; vrNudge(pad.id === 'up' ? 1 : -1); try { vr.pulse(0.25, 20); } catch { }
    }
    pad.down = touch; if (pad.press > 0) pad.press -= dt;
    const set = W.vrSet, sp = player.speed;
    const on = set == null ? false : pad.id === 'up' ? sp < set - 0.8 : pad.id === 'dn' ? sp > set + 0.8 : set === 0;
    pad.ledMat.emissiveIntensity = pad.press > 0 ? 1.4 : on ? 1.0 : 0.2; pad.cap.position.z = pad.press > 0 ? -0.004 : 0;
  }
  drawSpeedPanel(k.speedPanel, W.vrSet == null ? '--' : String(toUnits(W.vrSet)), S.units === 'kmh' ? 'SET km/h' : 'SET mph', W.vrSet != null);
}
// ease the gas and brake toward the set speed (rate-limited, so the car never jerks)
function vrHold(inp, dt) {
  const set = W.vrSet; if (set == null) { W.vrThr = 0; W.vrBrk = 0; return; }
  const sp = player.speed;
  if (set === 0 && Math.abs(sp) < 0.6) { W.vrThr = 0; W.vrBrk = 0; inp.throttle = 0; inp.brake = 0; inp.handbrake = true; return; }
  const err = set - sp;
  if (W.vrSetWas !== set) { W.vrSetWas = set; W.vrI = Math.min(W.vrI || 0, 0.25); }
  if (set > 0 && Math.abs(err) < 3) W.vrI = Math.max(-0.2, Math.min(0.6, (W.vrI || 0) + err * dt * 0.06)); // trims out the last bit so it holds the exact speed
  const wantT = set > 0 && err > -0.4 ? Math.min(0.85, Math.max(0, err * 0.3 + 0.1 + (W.vrI || 0))) : 0;
  const wantB = set === 0 ? Math.min(0.55, Math.abs(sp) * 0.05 + 0.18) : err < -1.2 ? Math.min(0.45, (-err - 1.2) * 0.12 + 0.08) : 0;
  W.vrThr = (W.vrThr || 0) + Math.max(-dt * 2.5, Math.min(dt * 1.1, wantT - (W.vrThr || 0)));
  W.vrBrk = (W.vrBrk || 0) + Math.max(-dt * 2.5, Math.min(dt * 1.4, wantB - (W.vrBrk || 0)));
  inp.throttle = W.vrThr; inp.brake = W.vrBrk;
}
function readVR() {
  const ck = cockpit && cockpit.group.visible ? cockpit : null;
  const v = vr.update(vrDt, ck ? ck.base : null, ck ? ck.cfg.wheel.style : 'round', ck ? ck.cfg.wheel.R : 0.18, ck ? ck.maxRot : 1);
  yButton(v);
  if (foot) { footStep(vrDt, v); return; }
  if (!ck) return;
  const st = cockpit.cfg.wheel.style, inp = player.input;
  padStep(cockpit, vrDt);
  if (v.throttle > 0.05 || v.brake > 0.05) W.vrSet = null; // using the triggers takes over from the speed panel
  vrHold(inp, vrDt);
  if (v.throttle > 0.05) inp.throttle = v.throttle;
  if (v.brake > 0.05) inp.brake = v.brake;
  if (v.boost) inp.boost = true; if (v.hand) inp.handbrake = true;
  if (v.gripping) inp.steer = vr.wheelAngle / cockpit.maxRot;
  else {
    // no hands on the wheel: thumbstick steers, otherwise the wheel self-centres as you drive
    if (v.stick) vr.wheelAngle += (v.stick * cockpit.maxRot - vr.wheelAngle) * Math.min(1, vrDt * 8);
    else vr.wheelAngle *= Math.exp(-vrDt * (2 + Math.min(4, Math.abs(player.speed) * 0.15)));
    if (v.stick || !inp.steer) inp.steer = vr.wheelAngle / cockpit.maxRot;
  }
  W.vrPitch = v.pitch || 0;
  if (v.reset) resetCar();
  if (v.fuel) useGasCan();
  if (v.nitro && mode === 'world') { S.infNitro = !S.infNitro; updateNitroHud(); hudMsg(S.infNitro ? 'UNLIMITED NITROUS ON' : 'UNLIMITED NITROUS OFF', 1200); }
  if (player.offroad && Math.abs(player.speed) > 6 && (offPulseT -= vrDt) <= 0) { offPulseT = 0.12; vr.pulse(0.08 + Math.min(0.2, Math.abs(player.speed) * 0.004), 50); }
}
function updateCockpit(dt) {
  if (!cockpit || !cockpit.group.visible) return;
  if (!vr.presenting) vr.wheelAngle = TW.ck && (TW.on || TW.ang) ? TW.ang : player.steer * cockpit.maxRot; // desktop: wheel follows the keys (or your finger on it)
  cockpit.wheel.rotation.z = vr.wheelAngle;
  if ((gaugeT -= dt) > 0) return; gaugeT = 1 / 15;
  const unit = S.units === 'kmh' ? 'km/h' : 'mph', now = performance.now();
  let line1 = '', line2 = '', msg = now < vrMsg.until ? vrMsg.text : '';
  if (mode === 'world') { line1 = `${W.score.toLocaleString()} PTS`; line2 = W.spawning ? 'Loading streets…' : W.street || (S.infNitro ? 'Unlimited nitrous' : ''); const g = gpsLines(); if (g) line2 = `${g.arrow} ${g.a} · ${g.b.split(' · ')[0]}`; if (player.fly) line1 += `  ALT ${Math.round(((player.y || 0) - world.groundY(player.x, player.z, player.y)) * (S.units === 'mph' ? 3.281 : 1))}${S.units === 'mph' ? 'ft' : 'm'}`; }
  else if (mode === 'story' && race) { const r = race.player; line1 = `P${r.pos || race.racers.length}/${race.racers.length}  LAP ${Math.min(level.laps, r.lap + 1)}/${level.laps}`; line2 = fmt(race.time); const cd = $('#countdown').textContent; if (cd) msg = cd; }
  drawGauges(cockpit, { speed: toUnits(player.speed), unit, fuel: mode === 'world' ? (S.infGas ? -1 : player.fuel ?? 1) : null, electric: player.stats.electric, boost: player.boost, inf: player.infBoost, boosting: player.boosting, line1, line2, msg });
  if (cockpit.group.userData.miniTex) cockpit.group.userData.miniTex.needsUpdate = true;
}
BS('71 unlimited nitrous');
// ---------- unlimited nitrous ----------
function updateNitroHud(kind = mode) { const on = S.infNitro && kind === 'world'; player.infBoost = on; if (on) player.boost = 1; $('#hBoost').parentElement.classList.toggle('inf', on); }
BS('72 gas stations & Wicdonalds');
// ---------- gas stations & Wicdonald's ----------
BS('73 gas');
// ---------- gas ----------
const fuelOn = () => mode === 'world' && !S.infGas;
function nearestFuel() { let best = null, bd = Infinity; for (const p of world.pois) if (p.kind === 'fuel') { const d = Math.hypot(p.x - player.x, p.z - player.z); if (d < bd) { bd = d; best = p; } } return best ? { p: best, d: bd } : null; }
const fmtDist = m => S.units === 'kmh' ? (m < 1000 ? Math.round(m / 10) * 10 + ' m' : (m / 1000).toFixed(1) + ' km') : (m < 1609 ? Math.round(m * 3.281 / 50) * 50 + ' ft' : (m / 1609).toFixed(1) + ' mi');
function updateFuel(dt) {
  if (!fuelOn()) { player.fuel = 1; player.power = 1; return; }
  const st = player.stats, d = Math.abs(player.speed) * dt;
  // harder throttle and nitrous burn more; idling barely sips
  const burn = d * (0.55 + 0.6 * (player.input.throttle || 0) + (player.boosting ? 1.2 : 0)) / st.range + (player.input.throttle ? dt * 0.0004 : 0);
  player.fuel = Math.max(0, (player.fuel ?? 1) - burn);
  player.power = player.fuel > 0 ? 1 : 0;
  if (player.fuel < 0.2 && W.fuelWarn < 1) { W.fuelWarn = 1; hudMsg(st.electric ? 'BATTERY LOW · FIND A GAS STATION' : 'LOW FUEL · FIND A GAS STATION', 2400); Audio.beep(false); }
  if (player.fuel <= 0 && W.fuelWarn < 2) { W.fuelWarn = 2; hudMsg(st.electric ? 'OUT OF CHARGE · LIMPING' : 'OUT OF GAS · LIMPING', 2600); Audio.beep(false); if (vr.presenting) vr.pulse(0.6, 200); }
  W.canT = Math.max(0, (W.canT || 0) - dt);
}
// jerry can: 25% for 50 points, or a free 10% splash when you're stuck and broke
function useGasCan() {
  if (!fuelOn()) return;
  if (player.fuel > 0.75) { hudMsg('TANK IS NEARLY FULL', 1000); return; }
  if (wallet() >= 50) { pay(50); player.fuel = Math.min(1, player.fuel + 0.25); hudMsg('GAS CAN · +25% · −50', 1500); Audio.chime(3); }
  else if (player.fuel <= 0.02) { if (W.canT > 0) { hudMsg(`ROADSIDE HELP IN ${Math.ceil(W.canT)} S`, 1000); return; } W.canT = 45; player.fuel = 0.1; hudMsg('ROADSIDE HELP · +10%', 1500); Audio.chime(2); }
  else { hudMsg('GAS CAN COSTS 50 POINTS', 1200); Audio.beep(false); return; }
  player.power = 1; W.fuelWarn = player.fuel < 0.2 ? 1 : 0;
}
let fuelHudT = 0;
function updateFuelHud(dt) {
  const w = $('#hFuelW'), on = mode === 'world'; w.hidden = !on; if (!on) { $('#hFuelHint').textContent = ''; return; }
  const inf = S.infGas, f = inf ? 1 : player.fuel ?? 1;
  $('#hFuel').style.transform = `scaleX(${f})`; w.classList.toggle('low', !inf && f < 0.2); w.classList.toggle('inf', inf);
  $('#hFuelL').textContent = player.stats.electric ? 'BATT' : 'GAS';
  if ((fuelHudT -= dt) > 0) return; fuelHudT = 0.5;
  let hint = '';
  if (!inf && f < 0.2) { const n = nearestFuel(); hint = n ? `Gas station ${fmtDist(n.d)}` : 'No gas station nearby'; if (f <= 0.02) hint += W.score >= 50 ? ' · F: gas can (50 pts)' : ' · F: roadside help'; }
  $('#hFuelHint').textContent = hint;
}
function updatePois() {
  if (!W.poiT) W.poiT = new Map(); const now = performance.now();
  if (W.s32At && Math.hypot(W.s32At.x - player.x, W.s32At.z - player.z) > W.s32At.r + 22) { W.s32At = null; if (vrShop) vrShop.hide(); }
  let s32Near = null;
  for (const p of world.pois) {
    const d = Math.hypot(p.x - player.x, p.z - player.z);
    if (p.kind === 'store32' && d < p.r + 30) s32Near = p;
    if (d > p.r + (p.kind === 'store32' ? 12 : 4)) continue;
    const last = W.poiT.get(p.key) || -1e9;
    if (p.kind === 'fuel' && d < 7.5) {
      // every visit tops up gas and nitrous; points only every 25 s per station
      const need = (player.fuel ?? 1) < 0.97 || player.boost < 0.97, el = player.stats.electric;
      player.fuel = 1; player.boost = 1; player.power = 1; W.fuelWarn = 0;
      if (now - last < 25000) { if (need) { hudMsg(el ? 'CHARGED · NITROUS FULL' : 'TANK FULL · NITROUS FULL', 1200); Audio.chime(3); } continue; }
      W.poiT.set(p.key, now); Audio.chime(6); hudMsg(el ? 'CHARGED UP · NITROUS FULL' : 'FILLED UP · GAS + NITROUS FULL', 1800);
    } else if (p.kind === 'repair' && d < p.r && Math.abs(player.speed) < 16) {
      // repair shop: always fixes you up for free; points only every 40 s per shop
      const hurt = (player.hp ?? HP_MAX) < HP_MAX && !(W.wreck > 0);
      if (hurt) { player.hp = HP_MAX; hurtFlash = 0; Audio.chime(5); }
      if (now - last < 40000) { if (hurt) hudMsg('REPAIR SHOP · CAR FIXED', 1400); continue; }
      W.poiT.set(p.key, now); if (hurt) { hudMsg('REPAIR SHOP · CAR FIXED', 1900); } else { W.poiT.delete(p.key); }
    } else if ((p.kind === 'wic' || p.kind === 'bq') && d < p.r && Math.abs(player.speed) < 14) {
      if (now - last < 60000) continue; W.poiT.set(p.key, now);
      player.boost = Math.min(1, player.boost + 0.5); Audio.chime(8); hudMsg(p.kind === 'bq' ? 'BURGER QUEEN DRIVE-THRU · NITROUS +50%' : "WICDONALD'S DRIVE-THRU · NITROUS +50%", 1900);
    } else if (p.kind === 'pizza' && d < p.r && Math.abs(player.speed) < 8 && !W.delivery) {
      if (now - last < 45000) continue; W.poiT.set(p.key, now);
      player.fuel = Math.min(1, (player.fuel ?? 1) + 0.25); player.boost = Math.min(1, player.boost + 0.25); Audio.chime(7);
      startDelivery(p);
    }
  }
  // a "Store32" button whenever you're in or near the car park, in case you'd rather not stop right by the door
  if (_s32b && !_s32b.hidden) _s32b.hidden = true; // (no Store32 button any more: walk in and go to a checkout)
}
let _s32b = null;
function s32Btn() {
  if (_s32b) return _s32b;
  const b = document.createElement('button'); b.className = 'gbtn ready s32btn'; b.hidden = true; b.setAttribute('aria-label', 'Store32 scratch-offs'); b.title = 'Store32 scratch-offs';
  b.innerHTML = '<span class="s32btn-i">3</span><b>STORE32</b><small>scratch-offs</small>';
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); Audio.init(); openStore32(); });
  document.body.appendChild(b); _s32b = b; return b;
}
BS('74 GPS');
// ---------- GPS ----------
const POI_ICON = { repair: ['#123f8c', '#ffd23f', '🔧'], store32: ['#14305f', '#ff8a1f', '3'], fuel: ['#12704a', '#fff', 'G'], wic: ['#c8261d', '#ffc72c', 'W'], bq: ['#1f5fa8', '#ffb43b', 'Q'], pizza: ['#0e7c47', '#fff', 'S'], babka: ['#6b3a1f', '#f3e6cf', 'B'] };
const gps = new Gps(scene, world);
gps.onReroute = () => { if (gps.active) setGps(gps.dest, gps.label, true); };
let autoDrive = false;
const clampAuto = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
function setAutoDrive(on, announce = true) {
  const canRun = mode === 'world' && gps.active && !gps.loading && !gps.fallback && gps.pts.length > 1 && !player.fly && !W.sink;
  if (on && !canRun) { autoDrive = false; updateGpsHud(); return false; }
  autoDrive = !!on;
  if (announce) { hudMsg(autoDrive ? 'GPS AUTO DRIVE · ON' : 'AUTO DRIVE · OFF', 1200); Audio.click(); }
  updateGpsHud();
  return autoDrive;
}
// countries that drive on the left (traffic and auto drive keep left there)
const LHT = new Set(['gb', 'ie', 'im', 'je', 'gg', 'mt', 'cy', 'jp', 'au', 'nz', 'in', 'pk', 'bd', 'lk', 'np', 'bt', 'th', 'my', 'sg', 'id', 'tl', 'bn', 'hk', 'mo', 'za', 'na', 'bw', 'zw', 'zm', 'mw', 'mz', 'ls', 'sz', 'ke', 'ug', 'tz', 'mu', 'sc', 'jm', 'tt', 'bb', 'bs', 'gy', 'sr', 'ag', 'dm', 'gd', 'kn', 'lc', 'vc', 'ai', 'ms', 'tc', 'vg', 'ky', 'bm', 'fk', 'fj', 'pg', 'sb', 'ws', 'to', 'ki', 'tv', 'nr', 'ck']);
// GPS auto drive: follows the route in the proper lane, steers around cars, people and anything else in the way, and (with
// auto cruise) keeps its distance behind slower traffic. If both sides are blocked it brakes, even when you're on the gas.
const _avoid = { off: 0, brake: 0 };
function autoObstacles() {
  const out = [];
  for (const a of W.traffic) out.push({ x: a.car.x, z: a.car.z, yaw: a.car.yaw, v: a.speed || 0, r: 1.15 });
  try { for (const c of police.cops || []) if (c.car) out.push({ x: c.car.x, z: c.car.z, yaw: c.car.yaw, v: c.car.speed || 0, r: 1.15 }); } catch { }
  for (const [id, r] of W.remotes) if (r.car && !net.players.get(id)?.rd) out.push({ x: r.car.x, z: r.car.z, yaw: r.car.yaw, v: r.car.speed || 0, r: 1.2 }); // (not a passenger sitting in my own car)
  try { for (const p of pedestrians.people || []) out.push({ x: p.x, z: p.z, yaw: 0, v: 0, r: 0.6 }); } catch { }
  return out;
}
function updateAutoDriveInput() {
  // Deliberate steering or braking immediately returns control to the player.
  if (Math.abs(player.input.steer || 0) > 0.18 || (S.autoCruise && (player.input.brake || 0) > 0.05)) {
    setAutoDrive(false, true);
    return;
  }
  if (!gps.active || gps.fallback || player.fly || W.sink || W.onWater) {
    setAutoDrive(false, true);
    return;
  }
  if (gps.loading || gps.pts.length < 2) {
    if (S.autoCruise) { player.input.throttle = 0; player.input.brake = 0.75; }
    player.input.steer = 0;
    return;
  }
  const dt = Math.min(0.1, W.frameDt || 0.016), speed = Math.max(0, player.speed || 0), sd = W.lht ? -1 : 1;
  const fx = Math.sin(player.yaw), fz = Math.cos(player.yaw), rx = -fz, rz = fx; // forward, and the driver's right
  // 1. the lane: the route runs down the middle of the road, so keep to the near side like the traffic does
  const here = world.roadInfo(player.x, player.z), hw = here && here.seg && here.dist < 12 ? here.seg.hw : 4;
  const lane = Math.min(1.7, hw * 0.32) * sd; // + = right of the centre line
  // 2. what's in the way: anything ahead inside our path, closing on us
  const reach = 10 + speed * 1.6; let worstT = Infinity, block = null, leftFree = true, rightFree = true, follow = Infinity, followV = 0;
  for (const o of autoObstacles()) {
    const dx = o.x - player.x, dz = o.z - player.z, ahead = dx * fx + dz * fz; if (ahead < -4 || ahead > reach + 6) continue;
    const lat = dx * rx + dz * rz; // + = to our right (relative to where we are now)
    const ov = o.v * (Math.sin(o.yaw) * fx + Math.cos(o.yaw) * fz); // their speed along our heading (negative = coming at us)
    const closing = speed - ov, gap = o.r + 1.25;
    // which sides would be blocked if we moved over by ~3 m (oncoming cars count from further away)
    if (ahead > -4 && ahead < Math.max(14, speed * (ov < -1 ? 2.6 : 1.2))) { if (lat > 0.5 && lat < 4.8) rightFree = false; if (lat < -0.5 && lat > -4.8) leftFree = false; }
    if (ahead < 1 || Math.abs(lat) > gap) continue; // not in our path (measured from where we are now)
    if (closing <= 0.5 && ov > 0) { if (ahead < follow) { follow = ahead; followV = ov; } continue; } // pulling away from us: nothing to do
    const t = ahead / Math.max(1, closing); if (t < worstT) { worstT = t; block = { lat, ahead, ov, r: o.r }; }
    if (ov > 0 && ahead < follow) { follow = ahead; followV = ov; }
  }
  // 3. swerve: step out to the side that's free (toward the kerb first if the thing is in the middle), then drift back into lane
  let want = 0, brake = 0;
  if (block && worstT < 4.5) {
    const away = block.lat > 0 ? -1 : 1; // move away from it
    let side = away; if (side > 0 && !rightFree) side = leftFree ? -1 : 0; else if (side < 0 && !leftFree) side = rightFree ? 1 : 0;
    if (side !== 0) want = side * Math.min(hw + 0.5 + Math.abs(lane), block.r + 2.6);
    else brake = 1; // boxed in: stop
    if (worstT < 1.2) brake = Math.max(brake, side === 0 ? 1 : 0.5); // about to hit: brake as well
  }
  // stuck behind a slow car for a few seconds (auto cruise): pull out and overtake when the other lane is clear
  const passSide = -sd, passFree = passSide < 0 ? leftFree : rightFree;
  W.autoFollowT = S.autoCruise && follow < 30 && followV < 13.5 - 3 ? (W.autoFollowT || 0) + dt : 0;
  if (W.autoFollowT > 3 && passFree && !block) { W.autoPassT = 5; W.autoFollowT = 0; }
  if ((W.autoPassT = Math.max(0, (W.autoPassT || 0) - dt)) > 0 && !block) { want = passSide * Math.min(hw + 0.5 + Math.abs(lane), 3.4); if (!passFree && Math.abs(_avoid.off) < 1) W.autoPassT = 0; }
  // after a swerve, only drift back into lane once the side we're returning to is clear (we may still be passing it)
  if (!block && Math.abs(_avoid.off) > 0.3) { const back = _avoid.off > 0 ? -1 : 1; if ((back < 0 && !leftFree) || (back > 0 && !rightFree)) want = _avoid.off; }
  _avoid.off += (want - _avoid.off) * Math.min(1, dt * (want !== 0 ? 3.2 : 1.1));
  // 4. steer for a point ahead on the route, shifted into our lane (and out of the way when swerving)
  const look = clampAuto(12 + speed * 0.75, 12, 30);
  const target = gps.at(Math.min(gps.total, (gps.along || 0) + look));
  const tl = Math.hypot(target[2], target[3]) || 1, tdx = target[2] / tl, tdz = target[3] / tl, off = lane + _avoid.off;
  const tx = target[0] + (-tdz) * off - player.x, tz = target[1] + tdx * off - player.z;
  if (Math.hypot(tx, tz) < 0.5) { player.input.steer = 0; return; }
  const desiredYaw = Math.atan2(tx, tz);
  const err = Math.atan2(Math.sin(desiredYaw - player.yaw), Math.cos(desiredYaw - player.yaw));
  player.input.steer = clampAuto(err / 0.48, -1, 1);
  W.autoBlocked = !!block;
  if (brake > 0) { player.input.brake = Math.max(player.input.brake || 0, brake); player.input.throttle = 0; player.input.boost = false; }
  if (!S.autoCruise) return; // auto drive only steers (and brakes for a collision): gas, boost and handbrake stay yours

  // Read the route's upcoming bend and slow down before tight turns.
  const p1 = gps.at(Math.min(gps.total, (gps.along || 0) + 10));
  const p2 = gps.at(Math.min(gps.total, (gps.along || 0) + 34));
  const a1 = Math.atan2(p1[2], p1[3]), a2 = Math.atan2(p2[2], p2[3]);
  const bend = Math.abs(Math.atan2(Math.sin(a2 - a1), Math.cos(a2 - a1)));
  let targetSpeed = 13.5;
  if (bend > 0.95 || Math.abs(err) > 1.0) targetSpeed = 4.5;
  else if (bend > 0.58 || Math.abs(err) > 0.65) targetSpeed = 6.5;
  else if (bend > 0.28 || Math.abs(err) > 0.38) targetSpeed = 9.0;
  // keep a safe gap behind slower traffic, and ease off while swerving
  if (follow < Infinity && !(W.autoPassT > 0)) targetSpeed = Math.min(targetSpeed, Math.max(0, (follow - 7) * 0.55));
  if (Math.abs(_avoid.off) > 1) targetSpeed = Math.min(targetSpeed, 9);
  const delta = targetSpeed - speed;
  player.input.throttle = brake > 0 ? 0 : clampAuto(delta * 0.24, 0, 1);
  player.input.brake = Math.max(brake, clampAuto(-delta * 0.32, 0, 1));
  player.input.boost = false;
  player.input.handbrake = false;
}
async function setGps(dest, label = 'Map pick', reroute = false) {
  if (mode !== 'world') return;
  if (!reroute && autoDrive) setAutoDrive(false, false);
  if (!reroute) { hudMsg('GPS · FINDING A ROUTE', 1200); Audio.click(); }
  const ok = await gps.route(world.unproj(player.x, player.z), dest, label);
  if (!ok) return;
  if (reroute) hudMsg('GPS · REROUTING', 900);
  else { hudMsg(gps.fallback ? 'GPS · NO ROAD ROUTE, FOLLOW THE LINE' : `GPS · ${fmtDist(gps.total).toUpperCase()} TO GO`, 1800); Audio.chime(4); }
  updateGpsHud();
}
function clearGps(say) { if (autoDrive) setAutoDrive(false, false); if (gps.active && say) { hudMsg('GPS CLEARED', 900); Audio.click(); } gps.clear(); W.delivery = null; updateGpsHud(); }
function updateGps(dt) {
  if (!gps.active) return;
  const ev = gps.update(dt, player.x, player.z, player.y || 0);
  if (W.delivery) { W.delivery.left -= dt; if (W.delivery.left <= 0) { hudMsg('PIZZA WENT COLD · DELIVERY FAILED', 2200); Audio.beep(false); clearGps(false); return; } }
  if (ev === 'arrive') {
    if (W.delivery) { const bonus = 150 + Math.round(W.delivery.left * 3); W.score += bonus; hudMsg(`PIZZA DELIVERED · +${bonus}`, 2400); Audio.chime(10); }
    else { hudMsg('ARRIVED', 1800); Audio.chime(6); }
    if (vr.presenting) vr.pulse(0.5, 150);
    clearGps(false); return;
  }
  W.gpsHudT = (W.gpsHudT || 0) - dt; if (W.gpsHudT <= 0) { W.gpsHudT = 0.25; updateGpsHud(); }
}
function gpsLines() {
  if (!gps.active) return null;
  if (gps.loading) return { arrow: '…', a: 'Finding a route', b: gps.label || '' };
  const timer = W.delivery ? ` · ${Math.max(0, Math.ceil(W.delivery.left))} s` : '';
  if (gps.fallback) return { arrow: '↑', a: 'Head toward the beacon', b: `${fmtDist(gps.remain ?? gps.total)} left${timer}` };
  const n = gps.next;
  return { arrow: stepArrow(n), a: stepText(n), b: `in ${fmtDist(gps.nextIn ?? 0)} · ${fmtDist(gps.remain ?? gps.total)} left${timer}` };
}
// the street-name plate above the minimap, in the local style: US green blade, UK and German white plates, Paris blue enamel ...
const SS_BLUE = new Set(['nl', 'at', 'ch', 'jp', 'se', 'fi', 'no', 'cz', 'sk', 'hu', 'si', 'hr', 'ba', 'rs', 'gr', 'kr', 'tw', 'nz']);
const SS_WHITE = new Set(['gb', 'ie', 'im', 'it', 'es', 'pt', 'dk', 'pl', 'be', 'lu', 'ro', 'bg', 'ua', 'lt', 'lv', 'ee', 'is', 'mt', 'cy', 'za', 'in', 'au']);
function streetSignClass() {
  const cc = (scrapbook && scrapbook.here && scrapbook.here.cc) || 'us';
  if (cc === 'de') return 'ss-de'; if (cc === 'fr') return 'ss-fr';
  if (SS_BLUE.has(cc)) return 'ss-blue'; if (SS_WHITE.has(cc)) return 'ss-white';
  return 'ss-us';
}
BS('75 the GPS panel as a real road sign');
// ---------- the GPS panel as a real road sign: the local country's colours, typeface and route-number badges ----------
const SIGN_GREEN_ALL = new Set(['us', 'ca', 'mx', 'au', 'nz', 'br', 'in', 'za', 'ph', 'cl', 'ar', 'co', 'pe', 'my', 'th', 'id', 'sg', 'ae', 'sa', 'il', 'tr', 'ru', 'kz']);
const SIGN_MOTOR_BLUE_ELSE_GREEN = new Set(['gb', 'ie', 'im', 'fr', 'gr']);
const SIGN_MOTOR_GREEN_ELSE_BLUE = new Set(['it', 'ch', 'dk', 'pl', 'cz', 'sk', 'hu', 'si', 'hr', 'rs', 'ro', 'bg', 'ua', 'lt', 'lv', 'ee', 'ba', 'me', 'mk', 'al', 'jp', 'kr', 'cn', 'tw', 'hk']);
const SIGN_BLUE_ALL = new Set(['nl', 'be', 'lu', 'no', 'se', 'fi', 'is', 'at', 'es', 'pt']);
function signStyle() {
  const here = scrapbook && scrapbook.here, cc = (here && here.cc) || 'us';
  const info = world.roadInfo(player.x, player.z), type = info && info.seg && info.dist < 12 ? info.seg.type : '';
  const motor = /^motorway/.test(type);
  let bg = 'green';
  if (cc === 'de') bg = motor ? 'blue' : 'yellow';
  else if (SIGN_MOTOR_BLUE_ELSE_GREEN.has(cc)) bg = motor ? 'blue' : 'green';
  else if (SIGN_MOTOR_GREEN_ELSE_BLUE.has(cc)) bg = motor ? 'green' : 'blue';
  else if (SIGN_BLUE_ALL.has(cc)) bg = 'blue';
  const font = ['us', 'ca', 'mx', 'au', 'nz', 'br', 'cl', 'ar'].includes(cc) ? 'hwy' : ['de', 'at', 'ch', 'cz', 'sk', 'pl', 'si', 'hr'].includes(cc) ? 'din' : 'eu';
  const refs = cc === 'us' ? 'us' : ['gb', 'ie', 'im'].includes(cc) ? 'uk' : cc === 'de' ? 'de' : cc === 'fr' ? 'fr' : 'eu';
  return { cc, bg, font, refs, region: here ? here.region : '', imperial: S.units !== 'kmh' };
}
// the route number as its local badge: US interstate shield, US route shield, state route; UK yellow numbers; German, French badges
function refBadge(ref, st) {
  if (!ref) return ''; const r = String(ref).split(/[;,]/)[0].trim(); if (!r || r.length > 9) return '';
  if (st.refs === 'us') {
    const m = r.match(/^I[- ]?(\d+\w?)$/i), u = r.match(/^US[- ]?(\d+\w?)$/i), sr = r.match(/^([A-Z]{2})[- ]?(\d+\w?)$/i);
    if (m) return `<span class="rb rb-i"><svg viewBox="0 0 40 42" aria-hidden="true"><path d="M3 4 Q20 0 37 4 Q40 26 20 41 Q0 26 3 4Z" fill="#1d4e9e" stroke="#fff" stroke-width="2.4"/><path d="M4.4 5.4 Q20 1.6 35.6 5.4 L35 12 L5 12Z" fill="#c8202f"/></svg><b>${escapeHtml(m[1])}</b></span>`;
    if (u) return `<span class="rb rb-us"><svg viewBox="0 0 40 42" aria-hidden="true"><path d="M5 3 H35 Q37 13 35 22 Q30 36 20 40 Q10 36 5 22 Q3 13 5 3Z" fill="#fff" stroke="#111" stroke-width="2.2"/></svg><b>${escapeHtml(u[1])}</b></span>`;
    if (sr) return `<span class="rb rb-st">${escapeHtml(sr[2])}</span>`;
  }
  if (st.refs === 'uk') return `<span class="rb rb-uk ${/^M/i.test(r) ? 'm' : ''}">${escapeHtml(r)}</span>`;
  if (st.refs === 'de') return `<span class="rb rb-de ${/^A/i.test(r) ? 'a' : ''}">${escapeHtml(r.replace(/^([AB])\s*/i, '$1 '))}</span>`;
  if (st.refs === 'fr') return `<span class="rb rb-fr ${/^D/i.test(r) ? 'd' : ''}">${escapeHtml(r.replace(/^([ANDM])\s*/i, '$1 '))}</span>`;
  return `<span class="rb rb-eu">${escapeHtml(r)}</span>`;
}
// distances the way the signs print them: US "½ MILE", "500 FT"; UK "300 yds"; elsewhere "300 m", "1.5 km"
function signDist(m, st) {
  if (st.imperial) {
    const mi = m / 1609.34; if (mi < 0.19) return st.cc === 'gb' ? Math.max(50, Math.round(m * 1.0936 / 50) * 50) + ' yds' : Math.max(100, Math.round(m * 3.281 / 100) * 100) + ' FT';
    const q = Math.round(mi * 4) / 4, w = Math.floor(q), f = q - w, fr = f === 0.25 ? '¼' : f === 0.5 ? '½' : f === 0.75 ? '¾' : '';
    const n = (w ? String(w) : '') + fr; return st.cc === 'gb' ? `${n} ${q > 1 ? 'miles' : 'mile'}` : `${n} ${q > 1 ? 'MILES' : 'MILE'}`;
  }
  return m < 1000 ? Math.max(50, Math.round(m / 50) * 50) + ' m' : (m / 1000).toFixed(m < 10000 ? 1 : 0) + ' km';
}
// the manoeuvre arrow drawn like the ones on signs (thick, white, with a proper arrowhead)
function signArrow(s) {
  const m = (s && s.modifier) || '', t = s && s.type;
  const svg = d => `<svg viewBox="0 0 48 48" aria-hidden="true">${d}</svg>`, head = 'stroke-linejoin="round" stroke-linecap="round"';
  if (!s) return svg(`<path d="M24 42 V12 M12 22 L24 8 L36 22" fill="none" stroke="currentColor" stroke-width="6" ${head}/>`);
  if (t === 'arrive') return svg(`<path d="M14 44 V6 M14 8 H36 L31 15 L36 22 H14" fill="none" stroke="currentColor" stroke-width="4.5" ${head}/>`);
  if (t === 'roundabout' || t === 'rotary') return svg(`<circle cx="24" cy="24" r="9" fill="none" stroke="currentColor" stroke-width="4.5"/><path d="M24 44 V33 M33 24 H43 M37 18 L44 24 L37 30" fill="none" stroke="currentColor" stroke-width="4.5" ${head}/>`);
  if (m === 'uturn') return svg(`<path d="M32 42 V20 A8 8 0 0 0 16 20 V34 M8 26 L16 36 L24 26" fill="none" stroke="currentColor" stroke-width="5.5" ${head}/>`);
  const L = m.includes('left'), R = m.includes('right'), flip = L ? 'transform="translate(48 0) scale(-1 1)"' : '';
  if (L || R) {
    if (m.startsWith('slight')) return svg(`<g ${flip}><path d="M18 44 V26 L34 12 M24 10 H36 V22" fill="none" stroke="currentColor" stroke-width="5.5" ${head}/></g>`);
    if (m.startsWith('sharp')) return svg(`<g ${flip}><path d="M16 44 V12 L34 32 M24 34 H35 V23" fill="none" stroke="currentColor" stroke-width="5.5" ${head}/></g>`);
    return svg(`<g ${flip}><path d="M16 44 V22 Q16 16 22 16 H40 M32 7 L41 16 L32 25" fill="none" stroke="currentColor" stroke-width="5.5" ${head}/></g>`);
  }
  return svg(`<path d="M24 44 V10 M13 20 L24 7 L35 20" fill="none" stroke="currentColor" stroke-width="5.5" ${head}/>`);
}
// the small line above the street name: TURN RIGHT, EXIT, KEEP LEFT ...
function signVerb(s) {
  if (!s) return ''; const m = s.modifier || '', side = m.includes('left') ? 'left' : 'right';
  if (s.type === 'arrive') return 'Destination';
  if (s.type === 'roundabout' || s.type === 'rotary') return `Roundabout · exit ${s.exit || 1}`;
  if (m === 'uturn') return 'U-turn';
  if (m === 'straight' || s.type === 'new name' || (s.type === 'continue' && !/left|right/.test(m))) return 'Continue';
  if (s.type === 'fork') return `Keep ${side}`; if (s.type === 'merge') return `Merge ${side}`;
  if (s.type === 'on ramp') return `Ramp ${side}`; if (s.type === 'off ramp') return `Exit ${side}`;
  if (m.startsWith('slight')) return `Bear ${side}`; if (m.startsWith('sharp')) return `Sharp ${side}`;
  return `Turn ${side}`;
}
function updateGpsHud() {
  const el = $('#hGps'), g = mode === 'world' ? gpsLines() : null;
  const autoBtn = $('[data-auto-drive]');
  const routeReady = mode === 'world' && gps.active && !gps.loading && !gps.fallback && gps.pts.length > 1;
  if (autoBtn) {
    autoBtn.hidden = !routeReady;
    autoBtn.disabled = !routeReady;
    autoBtn.classList.toggle('on', !!autoDrive);
    autoBtn.textContent = autoDrive ? 'ON' : 'AUTO';
    autoBtn.setAttribute('aria-pressed', String(!!autoDrive));
  }
  el.hidden = !g; if (!g) return;
  // styled as the local road sign (pizza deliveries keep their own green-and-white look)
  const st = signStyle(), n = gps.active && !gps.loading && !gps.fallback ? gps.next : null;
  el.className = `gpschip sign sign-${st.bg} sf-${st.font}${W.delivery ? ' pizza' : ''}`;
  if (n) {
    const name = n.type === 'arrive' ? (gps.label || 'Destination') : (n.name && n.name !== n.ref ? n.name : n.ref ? '' : 'Unnamed road');
    $('#hGpsA').innerHTML = signArrow(n);
    $('#hGpsT').innerHTML = `<small class="sv">${escapeHtml(signVerb(n))}</small><span class="sn">${escapeHtml(name)}</span>${refBadge(n.ref, st)}`;
    const timer = W.delivery ? ` · ${Math.max(0, Math.ceil(W.delivery.left))} s` : '';
    $('#hGpsD').innerHTML = `<span class="sd">${signDist(gps.nextIn ?? 0, st)}</span><span class="sr">${fmtDist(gps.remain ?? gps.total)} to go${timer}</span>`;
  } else { $('#hGpsA').innerHTML = signArrow(null); $('#hGpsT').textContent = g.a; $('#hGpsD').textContent = g.b; }
}
$('[data-auto-drive]').addEventListener('pointerdown', e => {
  e.preventDefault(); e.stopPropagation();
  if (!autoDrive) setAutoDrive(true, true); else setAutoDrive(false, true);
});
$('#hGpsX').onclick = () => clearGps(true);
function startDelivery(p) {
  // a real address 500 m – 1.2 km away; the GPS routes you there on real roads
  const a = Math.random() * Math.PI * 2, r = 500 + Math.random() * 700;
  let tx = p.x + Math.cos(a) * r, tz = p.z + Math.sin(a) * r;
  const rp = world.nearestRoadPoint(tx, tz, 250); if (rp) { tx = rp.x; tz = rp.z; }
  W.delivery = { left: 40 + r / 8 };
  hudMsg('SLICE STREET PIZZA PICKUP · +50 · DELIVER IT HOT', 2400);
  setGps(world.unproj(tx, tz), 'Pizza delivery');
}

BS('76 flying cars cheat');
// ---------- flying cars cheat (San Andreas style) ----------
const flyOn = () => mode === 'world' && canFly() && flightMode();
function pitchInput() { // + = pull the nose up
  const k = keys; let v = (k.KeyK || k.Numpad2 ? 1 : 0) - (k.KeyI || k.Numpad8 ? 1 : 0);
  if (touchKeys.up) v += 1; if (touchKeys.dn) v -= 1; if (Math.abs(W.padPitch || 0) > 0.15) v = W.padPitch;
  if (vr.presenting && Math.abs(W.vrPitch || 0) > 0.15) v = W.vrPitch;
  if (vr.presenting && W.vrStickT > 0) v = W.vrStick; // the cockpit flight stick wins while you hold it
  return Math.max(-1, Math.min(1, v));
}
function takeOff() {
  const p = player; p.fly = { vx: p.vx, vy: 4, vz: p.vz, pitch: 0.14, roll: 0, t: 0 }; p.air = false; p.y = (p.y || 0) + 0.3; W.ringBoost = 0;
  hudMsg('TAKEOFF', 900); Audio.chime(3);
}
function waterRingHit(combo) { // drove through a ring standing in the water
  player.ringBoost = 3.5; player.speed += (player.speed >= 0 ? 1 : -1) * (8 + Math.min(4, combo) * 2);
  hudMsg(combo > 1 ? `WATER RING ×${combo}` : 'WATER RING', 1400); Audio.chime(Math.min(10, 4 + combo)); try { Audio.powerup(0.8); } catch { } camShake = Math.max(camShake, 0.3);
}
function ringHit(combo) { // flew through a sky ring
  const p = player, F = p.fly; W.ringBoost = 4.5;
  if (F) { const cp = Math.cos(F.pitch), kick = 16 + Math.min(4, combo) * 4; F.vx += Math.sin(p.yaw) * cp * kick; F.vy += Math.sin(F.pitch) * kick; F.vz += Math.cos(p.yaw) * cp * kick; }
  try { Audio.powerup(0.8); } catch { }
  hudMsg(combo > 1 ? `RING BOOST ×${combo}` : 'RING BOOST', 1400); Audio.chime(Math.min(10, 4 + combo)); camShake = Math.max(camShake, 0.35);
}
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
// shared by the free fall and the hover: move, bump off buildings and rails, and say whether we've come down (returns the ground height)
function airMove(dt) {
  const p = player, F = p.fly, fx0 = p.x, fz0 = p.z; p.x += F.vx * dt; p.z += F.vz * dt; p.y = (p.y || 0) + F.vy * dt;
  { const rc = world.railCollide(p.x, p.z, 1.25, p.y, fx0, fz0); if (rc) { p.x += rc.nx * rc.depth; p.z += rc.nz * rc.depth; const vn = F.vx * rc.nx + F.vz * rc.nz; if (vn < 0) { F.vx -= 1.2 * vn * rc.nx; F.vz -= 1.2 * vn * rc.nz; } } }
  const col = world.collide(p.x, p.z, 1.4, p.y);
  if (col) { p.x += col.nx * col.depth; p.z += col.nz * col.depth; const vn = F.vx * col.nx + F.vz * col.nz; if (vn < 0) { F.vx -= 1.3 * vn * col.nx; F.vz -= 1.3 * vn * col.nz; F.vx *= 0.6; F.vz *= 0.6; crashDamage(-vn); if (-vn > 4) { Audio.thud(Math.min(3, -vn / 8)); camShake = Math.min(0.6, -vn * 0.04); } } }
  p.vx = F.vx; p.vz = F.vz;
  const gy = world.groundY(p.x, p.z, p.y); return p.y <= gy ? gy : null;
}
function fallStep(dt) {
  const p = player, F = p.fly, inp = p.input;
  if (!F.ff) { F.ff = { pr: 0, rr: 0, spun: 0 }; F.hv = null; if (!W.fallTip) { W.fallTip = 1; hudMsg('FREE FALL · ←→ ↑↓ TO FLIP!', 1800); } }
  const ff = F.ff, k = 1 - Math.exp(-dt * 3.2);
  // ↑ / gas = front flip, ↓ / brake = back flip, ← → = barrel roll (I / K and the ⇧ ⇩ buttons work too)
  const pin = Math.max(-1, Math.min(1, pitchInput() + (inp.brake > 0.05 ? 1 : 0) - (inp.throttle > 0.05 ? 1 : 0)));
  ff.pr += (pin * 5.8 - ff.pr) * k; ff.rr += (-inp.steer * 6.4 - ff.rr) * k;
  F.pitch += ff.pr * dt; F.roll += ff.rr * dt; ff.spun += (Math.abs(ff.pr) + Math.abs(ff.rr)) * dt;
  p.steer *= Math.exp(-dt * 6); p.boosting = false;
  F.vy -= 19 * dt; const dr = Math.exp(-dt * 0.04); F.vx *= dr; F.vz *= dr;
  const gy = airMove(dt), sp = Math.hypot(F.vx, F.vz);
  W.dist += Math.hypot(F.vx, F.vy, F.vz) * dt;
  if (gy != null) {
    const impact = -F.vy, pt = wrapA(F.pitch), rl = wrapA(F.roll), up = Math.cos(pt) * Math.cos(rl), flips = Math.floor(ff.spun / (Math.PI * 2) + 0.2);
    p.y = gy; p.vy = 0; p.air = false; p.fly = null; p.pitch = 0; p.roll = 0;
    if (waterHit(impact)) { // into the water: no damage, whichever way up you hit it (flips still count if you went in wheels-down)
      if (up > 0.55 && flips > 0) { Audio.chime(Math.min(12, 4 + flips * 2)); hudMsg(`${flips > 1 ? flips + 'x ' : ''}FLIP · SPLASHDOWN`, 1800); }
      else hudMsg(up > 0.55 ? 'SPLASHDOWN!' : 'BELLY FLOP!', 1200);
      p.sync(0); return;
    }
    if (up > 0.55) { // wheels down
      fallDamage(impact, Math.max(-0.5, pt)); Audio.thud(Math.min(3, impact / 6)); camShake = Math.min(0.6, impact * 0.02);
      if (flips > 0) { Audio.chime(Math.min(12, 4 + flips * 2)); hudMsg(`${flips > 1 ? flips + 'x ' : ''}FLIP · STUCK IT`, 1800); }
      else hudMsg(impact > 14 ? 'HARD LANDING' : 'LANDED', 900);
    } else { // on its side or its roof
      crashDamage(12 + impact * 0.9); Audio.thud(3); camShake = 0.7; if (vr.presenting) vr.pulse(1, 250);
      hudMsg(up < -0.3 ? 'LANDED ON THE ROOF!' : 'LANDED ON ITS SIDE!', 1500);
      p.sync(0); if (sp > 5) tumble(rl >= 0 ? 1 : -1, sp); return;
    }
    p.sync(0); return;
  }
  p.pitch = -F.pitch; p.roll = F.roll; p.sync(dt, 0, 0);
}
function hoverStep(dt) {
  const p = player, F = p.fly, inp = p.input, pin = pitchInput();
  if (!F.hv) { F.hv = 1; F.pitch = Math.max(-0.6, Math.min(0.6, wrapA(F.pitch))); F.roll = wrapA(F.roll); F.ff = null; }
  const k = 1 - Math.exp(-dt * 2.2), boost = inp.boost && p.boost > 0.02;
  // ⇧ / ⇩ (I / K) climb and sink; otherwise it holds height with a slow settle
  F.vy += (pin * 7 - 0.35 - F.vy) * k;
  p.yaw += inp.steer * 1.4 * dt; p.steer += (inp.steer - p.steer) * Math.min(1, dt * 9);
  const spT = ((inp.throttle > 0 ? 1 : 0) - (inp.brake > 0.05 ? 0.6 : 0)) * 15 * (boost ? 1.7 : 1), fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
  if (boost && !p.infBoost) p.boost = Math.max(0, p.boost - dt * 0.25); p.boosting = boost;
  F.vx += (fx * spT - F.vx) * k * 0.7; F.vz += (fz * spT - F.vz) * k * 0.7;
  F.pitch += (-spT / 15 * 0.12 + pin * 0.08 - F.pitch) * k; F.roll += (-inp.steer * 0.18 - F.roll) * k;
  const gy = airMove(dt);
  W.dist += Math.hypot(F.vx, F.vz) * dt;
  if (gy != null) { const impact = -F.vy; p.y = gy; p.vy = 0; p.air = false; p.fly = null; p.pitch = p.roll = 0; hoverGlow(false); if (waterHit(impact)) hudMsg('TOUCHDOWN ON THE WATER', 800); else { fallDamage(impact, 0); hudMsg('TOUCHDOWN', 800); } p.sync(0); return; }
  p.pitch = -F.pitch; p.roll = F.roll; p.sync(dt, Math.hypot(F.vx, F.vz), 0);
}
// a soft blue wash under the car while the hover jets run
let _hvGlow = null;
function hoverGlow(on) {
  if (!on && !_hvGlow) return;
  if (!_hvGlow) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(190,235,255,1)'); g.addColorStop(0.35, 'rgba(70,170,255,.6)'); g.addColorStop(1, 'rgba(0,80,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2; m.renderOrder = 3; _hvGlow = m;
  }
  const m = _hvGlow, car = player.mesh;
  if (!on || !car) { if (m.parent) m.parent.remove(m); return; }
  if (m.parent !== car) car.add(m);
  const s = 3.4 + Math.sin(performance.now() / 90) * 0.25; m.scale.set(s, s * 1.5, 1); m.position.set(0, -0.15, 0);
}
function flyStep(dt) {
  const p = player, F = p.fly, inp = p.input, st = p.stats, pw = p.power ?? 1, pin = pitchInput();
  F.t += dt;
  // wings folded (or flight mode off) in the air: hover jets hold you up, otherwise you fall and can flip on the way down
  if (!flyOn() || wingsTucked()) { hoverGlow(hoverOwned()); return hoverOwned() ? hoverStep(dt) : fallStep(dt); }
  hoverGlow(false);
  if (F.ff || F.hv) { // wings back out: catch the air again
    F.pitch = Math.max(-1.3, Math.min(1.3, wrapA(F.pitch))); F.roll = Math.max(-1.2, Math.min(1.2, wrapA(F.roll))); F.ff = F.hv = null; hudMsg('WINGS OUT · FLYING', 900);
  }
  p.boosting = inp.boost && (p.boost > 0.02 || p.infBoost) && pw > 0.5; // nitrous fires on its own in the air too, no gas needed
  if (p.boosting && !p.infBoost) p.boost = Math.max(0, p.boost - dt * 0.33); else if (p.infBoost) p.boost = 1; else p.boost = Math.min(1, p.boost + dt * 0.05);
  const ring = W.ringBoost > 0 ? 1 : 0; if (ring) { W.ringBoost = Math.max(0, W.ringBoost - dt); p.boosting = true; } // sky ring boost: free nitrous and much more speed for a few seconds
  const sp = Math.hypot(F.vx, F.vy, F.vz), auth = Math.max(0.2, Math.min(1, sp / 22));
  // pitch, bank and yaw: like a light plane that still steers a little like a car
  F.pitch = Math.max(-1.3, Math.min(1.3, F.pitch + pin * 0.9 * auth * dt));
  const rollT = -inp.steer * 0.8; F.roll += (rollT - F.roll) * (1 - Math.exp(-dt * 2.6));
  p.steer += (inp.steer - p.steer) * Math.min(1, dt * 9);
  p.yaw += (inp.steer * 0.32 - Math.sin(F.roll) * 1.15) * auth * dt;
  const cp = Math.cos(F.pitch), nx = Math.sin(p.yaw) * cp, ny = Math.sin(F.pitch), nz = Math.cos(p.yaw) * cp;
  const glide = !flyOn() || wingsTucked(); // flight mode switched off (or wings removed) mid-air: no engine thrust in the air and less lift, so you glide down
  const top = p.maxSpeed * st.top * wingAir() * (p.boosting ? (p.nitroTop || 1.28) : 1) * (ring ? 1.9 : 1) * (0.22 + 0.78 * pw);
  const thrust = (glide ? 0.15 : 1) * Math.max(inp.throttle, p.boosting && !glide ? 1 : 0, ring * 0.6) * p.accel * st.accel * 0.75 * (p.boosting ? (p.nitroPush || 1.6) : 1) * (ring ? 2.6 : 1) * (0.3 + 0.7 * pw) * Math.max(0, 1 - sp / (top * 1.05));
  F.vx += nx * thrust * dt; F.vy += ny * thrust * dt; F.vz += nz * thrust * dt;
  // gravity vs lift (lift grows with the square of airspeed and fades as you bank)
  const vf = F.vx * nx + F.vy * ny + F.vz * nz, g = 19;
  const lk = glide ? 0.6 : wingLift(), L = g * Math.min(1.15 * (glide ? 0.75 : Math.sqrt(lk)), lk * (Math.max(0, vf) / 30) ** 2) * Math.cos(F.roll), spi = Math.sin(F.pitch); // lift acts along the car's roof, not straight up
  F.vx -= spi * Math.sin(p.yaw) * L * dt; F.vz -= spi * Math.cos(p.yaw) * L * dt; F.vy += (-g + cp * L) * dt;
  // the airflow swings your velocity round to where the nose points
  const ka = 1 - Math.exp(-dt * 1.7 * auth), s2 = Math.hypot(F.vx, F.vy, F.vz);
  F.vx += (nx * s2 - F.vx) * ka; F.vy += (ny * s2 - F.vy) * ka; F.vz += (nz * s2 - F.vz) * ka;
  const drag = Math.exp(-dt * (0.05 + inp.brake * 0.9 + (inp.handbrake ? 0.4 : 0))); F.vx *= drag; F.vy *= drag; F.vz *= drag;
  const fx0 = p.x, fz0 = p.z; p.x += F.vx * dt; p.z += F.vz * dt; p.y = (p.y || 0) + F.vy * dt;
  { const rc = world.railCollide(p.x, p.z, 1.25, p.y, fx0, fz0); if (rc) { p.x += rc.nx * rc.depth; p.z += rc.nz * rc.depth; const vn = F.vx * rc.nx + F.vz * rc.nz; if (vn < 0) { F.vx -= 1.2 * vn * rc.nx; F.vz -= 1.2 * vn * rc.nz; } } }
  const col = world.collide(p.x, p.z, 1.4, p.y);
  if (col) { p.x += col.nx * col.depth; p.z += col.nz * col.depth; const vn = F.vx * col.nx + F.vz * col.nz; if (vn < 0) { F.vx -= 1.3 * vn * col.nx; F.vz -= 1.3 * vn * col.nz; F.vx *= 0.6; F.vz *= 0.6; crashDamage(-vn); if (-vn > 4) { Audio.thud(Math.min(3, -vn / 8)); camShake = Math.min(0.6, -vn * 0.03); if (vr.presenting) vr.pulse(0.7, 120); } } }
  const gy = world.groundY(p.x, p.z, p.y);
  p.vx = F.vx; p.vz = F.vz;
  if (p.y <= gy) {
    // touchdown: back to driving
    const impact = -F.vy; p.y = gy; p.vy = 0; p.air = false; p.fly = null;
    if (waterHit(impact)) { hudMsg(impact > 10 ? 'SPLASHDOWN!' : 'TOUCHDOWN ON THE WATER', 1000); p.pitch = 0; p.roll = 0; p.sync(0); return; }
    fallDamage(impact, F.pitch); if (impact > 14 || F.pitch < -0.55) { const k = 0.5; p.vx *= k; p.vz *= k; Audio.thud(Math.min(3, impact / 6)); camShake = 0.5; if (F.t > 1) hudMsg('HARD LANDING', 1000); if (vr.presenting) vr.pulse(1, 200); }
    else if (F.t > 2) hudMsg('LANDED', 800);
    p.pitch = 0; p.roll = 0; p.sync(0); return;
  }
  p.pitch = -F.pitch; p.roll = F.roll;
  p.sync(dt, vf, 0);
  W.dist += sp * dt;
}
BS('77 bridge building');
// ---------- bridge building ----------
const BRIDGE_COST = 250;
// the button asks first: a little card beside it says what you'd get, then Build / Cancel
let bridgeAsk = null;
function bridgePlan() { const yaw = player.speed < -1 ? player.yaw + Math.PI : player.yaw; return world.planBridge(player.x, player.z, yaw, player.y || 0); }
function closeBridgeAsk() { if (!bridgeAsk) return; clearTimeout(bridgeAsk.tm); bridgeAsk.el.remove(); bridgeAsk = null; }
function askBridge() {
  if (mode !== 'world' || paused || W.spawning || W.sink) return;
  if (wallet() < BRIDGE_COST) { hudMsg(`NEED ${BRIDGE_COST} POINTS · YOU HAVE ${wallet() | 0}`, 1600); Audio.beep(false); return; }
  if (player.air) { hudMsg('LAND FIRST', 900); return; }
  let plan = null; try { plan = bridgePlan(); } catch { }
  if (!plan || !plan.ok) { hudMsg(plan ? plan.reason : 'CAN\'T BUILD HERE', 1600); Audio.beep(false); return; }
  closeBridgeAsk(); Audio.click();
  const el = document.createElement('div'); el.className = 'bconfirm'; el.setAttribute('role', 'dialog');
  el.innerHTML = `<b>Build a bridge?</b><span>${plan.water ? `${Math.round(plan.len)} m across the water` : `${Math.round(plan.len)} m overpass`} straight ahead</span><em>−${BRIDGE_COST} pts · you have ${W.score.toLocaleString()}</em><div><button class="bc-no">Cancel</button><button class="bc-yes">Build</button></div>`;
  for (const ev of ['pointerdown', 'touchstart']) el.addEventListener(ev, e => e.stopPropagation(), { passive: true });
  el.querySelector('.bc-yes').addEventListener('click', e => { e.stopPropagation(); buildBridge(); });
  el.querySelector('.bc-no').addEventListener('click', e => { e.stopPropagation(); Audio.click(); closeBridgeAsk(); });
  document.body.appendChild(el);
  const r = $('#bridgeBtn').getBoundingClientRect(); el.style.right = Math.max(8, innerWidth - r.left + 10) + 'px'; el.style.top = Math.round(r.top + r.height / 2) + 'px';
  bridgeAsk = { el, tm: setTimeout(closeBridgeAsk, 8000) };
}
function buildBridge() {
  closeBridgeAsk();
  if (mode !== 'world' || paused || W.spawning || W.sink) return;
  if (wallet() < BRIDGE_COST) { hudMsg(`NEED ${BRIDGE_COST} POINTS · YOU HAVE ${wallet() | 0}`, 1600); Audio.beep(false); return; }
  if (player.air) { hudMsg('LAND FIRST', 900); return; }
  // build in the direction the car is travelling (backwards if reversing)
  const yaw = player.speed < -1 ? player.yaw + Math.PI : player.yaw;
  const plan = world.planBridge(player.x, player.z, yaw, player.y || 0);
  if (!plan.ok) { hudMsg(plan.reason, 1600); Audio.beep(false); return; }
  pay(BRIDGE_COST); const res = world.buildBridge(plan);
  Audio.chime(6); camShake = 0.25; hudMsg(`BRIDGE BUILT · ${Math.round(plan.len)} m · −${BRIDGE_COST}`, 1800);
  toast(plan.water ? `${res.name}: ${Math.round(plan.len)} m across the water` : `${res.name}: ${Math.round(plan.len)} m overpass`, 2400);
  updateBridgeBtn();
}
function updateBridgeBtn() {
  const b = $('#bridgeBtn'); if (!b) return; const on = mode === 'world' && !W.spawning;
  b.hidden = !on; if (!on) { closeBridgeAsk(); return; } const can = wallet() >= BRIDGE_COST;
  if (b._can !== can) { b._can = can; b.classList.toggle('ready', can); b.setAttribute('aria-disabled', String(!can)); }
}
$('#tRoll')?.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); Audio.init(); doRoll(); });
$('#tFlip')?.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); Audio.init(); doFlip(); });
$('#tBflip')?.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); Audio.init(); doBackFlip(); });
$('#tSide')?.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); Audio.init(); doSide(); });
$('#tJump')?.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); Audio.init(); doJump(); });
$('#tFloat')?.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); Audio.init(); setFloatFlat(!myFloat.flat); });
$('#tDive')?.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); Audio.init(); toggleDive(); });
$('#tWings')?.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); Audio.init(); setFlight(!flyOn()); });
$('#bridgeBtn').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); Audio.init(); if (bridgeAsk) closeBridgeAsk(); else askBridge(); });
BS('78 BBB roadside assistance');
// ---------- BBB roadside assistance (call from the phone): a truck drives up, two billboard mechanics fix the car ----------
const ROADSIDE_FEE = 150, _rsV = new THREE.Vector3();
let roadside = null;
function crewSprite(pose, design) {
  const A = PPL.crowdAtlas && PPL.crowdAtlas(); if (!A) return null; const n = PPL.CROWD_POSES || 8;
  const map = A.tex.clone(); map.repeat.set(1 / A.cols, 1 / A.rows); map.needsUpdate = true;
  const set = p => { const k = design * n + p; map.offset.set((k % A.cols) / A.cols, 1 - (Math.floor(k / A.cols) + 1) / A.rows); };
  set(pose); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map, alphaTest: 0.5, transparent: true })); sp.center.set(0.5, 0.04); sp.scale.set(1.9, 1.9, 1); sp.userData.set = set; return sp;
}
function callRoadside() {
  if (mode !== 'world' || W.spawning) return 'No signal out here';
  if (ride?.riding) return "You're a passenger: the driver has to call";
  if (roadside) return 'Your truck is already on the way!';
  if ((player.hp ?? HP_MAX) >= HP_MAX && !(W.wreck > 0)) return "Your car's in perfect shape. No repair needed!";
  if (W.dive || W.onWater) return "We can't reach you on the water. Get back on land first!";
  // where the truck starts: about 30 m down the road (or 10 m away if you're off-road), and where it parks: just ahead of you
  const fx = Math.sin(player.yaw), fz = Math.cos(player.yaw); let sx = player.x + fx * 30, sz = player.z + fz * 30;
  const nr = world.nearRoad(player.x, player.z, 2);
  if (nr && nr.d < 20) { const s = nr.seg, ex = s.x1 - s.x0, ez = s.z1 - s.z0, l = Math.hypot(ex, ez) || 1, dir = (ex * fx + ez * fz) >= 0 ? 1 : -1; sx = nr.px + ex / l * 32 * dir; sz = nr.pz + ez / l * 32 * dir; }
  else { sx = player.x + fx * 11; sz = player.z + fz * 11; }
  const mesh = buildCarMesh('#f2b705', 'pickup'); mesh.name = 'roadside';
  // amber light bar + a "BBB" door decal so it reads as the insurance truck
  const bar = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.14, 0.26), new THREE.MeshBasicMaterial({ color: '#ff9a1f', toneMapped: false })); bar.position.set(0, 1.75, -0.1); mesh.add(bar);
  const tag = makeSprite('BBB', '#ffe680'); tag.scale.set(2.4, 0.9, 1); tag.position.set(0, 2.6, 0); mesh.add(tag);
  const drv = crewSprite(3, 2); if (drv) { const cfg = cockpitFor('pickup'); drv.position.set(cfg.eye[0], cfg.eye[1] - 0.61 * 1.9, cfg.eye[2]); drv.scale.set(1.9, 1.9, 1); mesh.add(drv); }
  scene.add(mesh);
  roadside = { mesh, bar, x: sx, z: sz, yaw: Math.atan2(player.x - sx, player.z - sz), st: 'drive', t: 0, crew: [], spd: 0 };
  roadside.mesh.position.set(sx, world.heightAt(sx, sz), sz);
  hudMsg('BBB ROADSIDE · TRUCK ON THE WAY', 1800);
  return `A BBB truck is on its way! Stay put. (${ROADSIDE_FEE} point deductible)`;
}
function roadsideStep(dt) {
  const R = roadside; if (!R) return;
  R.t += dt; R.bar.material.color.setHSL(0.08, 1, 0.45 + 0.2 * Math.sin(R.t * 12));
  const done = () => { scene.remove(R.mesh); for (const c of R.crew) scene.remove(c); R.mesh.traverse(o => { if (o.geometry) o.geometry.dispose?.(); }); roadside = null; };
  if (mode !== 'world' || W.spawning) { done(); return; }
  const gy = (x, z) => world.heightAt(x, z);
  const dToCar = Math.hypot(player.x - R.x, player.z - R.z);
  if (R.st === 'drive') { // drive up and park 6 m from you
    const tx = player.x, tz = player.z, d = Math.hypot(tx - R.x, tz - R.z), want = d > 6.5 ? Math.min(12, (d - 6) * 1.4) : 0;
    R.spd += (want - R.spd) * Math.min(1, dt * 2); const ty = Math.atan2(tx - R.x, tz - R.z); let dy = ty - R.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); R.yaw += dy * Math.min(1, dt * 3);
    R.x += Math.sin(R.yaw) * R.spd * dt; R.z += Math.cos(R.yaw) * R.spd * dt;
    if (d < 6.6 && R.spd < 0.6) { R.st = 'walk'; R.t = 0; try { Audio.horn && Audio.horn(1, 0.6); } catch { }
      for (let i = 0; i < 2; i++) { const c = crewSprite(0, 5 + i * 7); if (!c) continue; c.position.set(R.x, gy(R.x, R.z), R.z); c.userData.side = i ? 1 : -1; scene.add(c); R.crew.push(c); } }
    if (R.t > 30) { toast("The BBB truck couldn't find you. Try calling again.", 2600); done(); return; }
  } else if (R.st === 'walk' || R.st === 'work') { // walk to either side of your car, then wrench away
    if (dToCar > 40) { toast('You drove off! The BBB crew packed up and left.', 2600); R.st = 'leave'; R.t = 0; }
    else {
      const cy = Math.cos(player.yaw), sy = Math.sin(player.yaw); let there = 0;
      for (const c of R.crew) { const lx = c.userData.side * 1.6, lz = c.userData.side > 0 ? 1.6 : -0.6, tx = player.x + lx * cy + lz * sy, tz = player.z - lx * sy + lz * cy;
        const dx = tx - c.position.x, dz = tz - c.position.z, d = Math.hypot(dx, dz), st = Math.min(d, 2.2 * dt);
        if (d > 0.05) { c.position.x += dx / d * st; c.position.z += dz / d * st; } else there++;
        c.position.y = gy(c.position.x, c.position.z) + (d > 0.05 ? Math.abs(Math.sin(R.t * 9)) * 0.06 : 0); }
      if (R.st === 'walk' && (there >= R.crew.length || R.t > 6)) { R.st = 'work'; R.t = 0; hudMsg('BBB CREW · REPAIRING', 1400); }
      if (R.st === 'work') {
        const k = Math.min(1, R.t / 5); R.crew.forEach((c, i) => c.userData.set(((R.t * 2.5 + i) | 0) % 2 ? 2 : 0));
        if (((R.t * 3) | 0) !== R.tick) { R.tick = (R.t * 3) | 0; try { Audio.click(); if (R.tick % 3 === 0) Audio.thud(0.15); } catch { } }
        if ((player.hp ?? HP_MAX) < HP_MAX) player.hp = Math.min(HP_MAX, player.hp + dt * 22);
        if (k >= 1) { const fee = Math.min(ROADSIDE_FEE, Math.max(0, Math.floor(W.score))); W.score -= fee; player.hp = HP_MAX; W.wreck = 0; hurtFlash = 0; Audio.chime(5);
          hudMsg(`CAR REPAIRED · BBB ROADSIDE${fee ? ` · −${fee}` : ''}`, 2200); R.crew.forEach(c => c.userData.set(1)); R.st = 'back'; R.t = 0; }
      }
    }
  } else if (R.st === 'back') { // wave, walk back to the truck and get in
    let gone = 0;
    for (const c of R.crew) { if (R.t < 1) continue; c.userData.set(0); const dx = R.x - c.position.x, dz = R.z - c.position.z, d = Math.hypot(dx, dz);
      if (d > 0.6) { const st = Math.min(d, 2.4 * dt); c.position.x += dx / d * st; c.position.z += dz / d * st; c.position.y = gy(c.position.x, c.position.z); } else { c.visible = false; gone++; } }
    if (gone >= R.crew.length || R.t > 8) { R.st = 'leave'; R.t = 0; for (const c of R.crew) c.visible = false; }
  } else if (R.st === 'leave') { // drive off and vanish
    R.spd = Math.min(14, R.spd + dt * 5); const away = Math.atan2(R.x - player.x, R.z - player.z); let dy = away - R.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); R.yaw += dy * Math.min(1, dt * 1.2);
    R.x += Math.sin(R.yaw) * R.spd * dt; R.z += Math.cos(R.yaw) * R.spd * dt;
    if (R.t > 7 || dToCar > 90) { done(); return; }
  }
  R.mesh.position.set(R.x, gy(R.x, R.z), R.z); R.mesh.rotation.set(0, R.yaw, 0);
}
function resetCar() {
  if (ride?.riding) { toast('Get out of the car first (E)'); return; }
  if (mode === 'story' && race) { race.resetPlayer(); hudMsg('RESET', 700); }
  if (mode === 'world' && !W.spawning) { const p = world.nearestRoadPoint(player.x, player.z, 300); if (p) placeW(p.x, p.z, p.yaw); else placeW(player.x, player.z, player.yaw); hudMsg('RESET', 700); }
}
document.addEventListener('pointerdown', () => { try { songs && songs.resume(); } catch { } if (!Audio.ready) { Audio.init(); Audio.setVolume('master', S.master); Audio.setVolume('music', S.musicVol); Audio.setVolume('sfx', S.sfx); Audio.setVolume('wind', S.windVol); Audio.setVolume('water', S.waterVol); Audio.setVolume('rain', S.rainVol); Audio.setMusic(S.music); } }, { capture: true });

BS('79 world setup / multiplayer setup');
// ---------- world setup / multiplayer setup ----------
$('#wGo').onclick = () => { Audio.init(); startWorld(chosenLoc.lat, chosenLoc.lon, chosenLoc.name); };
function myInfo() { return { name: (S.name || 'Driver').slice(0, 16), color: PAINTS[S.paint].color, model: netModel(), av: S.avatarNet }; }
function curLatLon() { if (mode === 'world' && world.lat0 != null && !W.spawning) { const [la, lo] = world.unproj(player.x, player.z); return { lat: la, lon: lo }; } return { lat: chosenLoc.lat, lon: chosenLoc.lon }; }
net.originFn = curLatLon; net.modeFn = () => (W.storyHub ? 'story' : 'world');
$('#mpName').addEventListener('input', e => { S.name = e.target.value.trim(); syncNameInputs(e.target); updateDriverChips(); });
async function doHost(statusEl, startAtChosen = true, map = null) {
  if (W.storyHub && !S.storyMp) { statusEl.className = 'status err'; statusEl.textContent = 'Story multiplayer is off — turn it on in Settings or the 🏁 panel.'; return; }
  if (W.storyHub && !map) startAtChosen = false; // (host your Michigan right where you are)
  statusEl.className = 'status'; statusEl.textContent = 'Opening session…';
  try {
    const code = await net.hostGame(myInfo(), curLatLon());
    statusEl.textContent = 'Hosting · code ' + code;
    if (map && map.kind === 'model') { const data = await modelMapData(map); if (await startModelWorld(map, data)) try { net.setAsset('mm', { h: map.h, m: { ext: map.ext, name: map.name }, data }); } catch { } }
    else if (map) startCustomMp(map);
    else if (startAtChosen) startWorld(chosenLoc.lat, chosenLoc.lon, chosenLoc.name);
    toast(`Session open — share code ${code}${S.mpPublic ? ' (listed in Open games)' : ''}`, 5000); updateMpBadge(); renderMpTab(); syncLobby();
  } catch (e) { statusEl.className = 'status err'; statusEl.textContent = 'Could not host: ' + (e.message || e.type || e); }
}
async function doJoin(code, statusEl) {
  if (W.storyHub && !S.storyMp) { statusEl.className = 'status err'; statusEl.textContent = 'Story multiplayer is off — turn it on in Settings or the 🏁 panel.'; return; }
  if (!code || code.trim().length < 4) { statusEl.className = 'status err'; statusEl.textContent = 'Enter the 6-character code from the host.'; return; }
  statusEl.className = 'status'; statusEl.textContent = 'Connecting…';
  try {
    const w = await net.joinGame(code, myInfo());
    statusEl.textContent = 'Connected';
    // the host may be on one of their own tracks: it comes with the welcome, and is kept in your track list
    const hm = w.map && cleanMap(w.map, Object.keys(THEMES));
    if (hm && hm.kind === 'model') {
      const data = await waitModelMap(hm, statusEl);
      if (!data) throw new Error("Couldn't get the host's 3D map");
      if (!loadMaps().some(x => x.id === hm.id)) upsertMap({ ...hm, imported: true }); statusEl.textContent = 'Connected'; await startModelWorld(hm, data);
    }
    else if (hm) { if (!loadMaps().some(x => x.id === hm.id)) upsertMap({ ...hm, imported: true }); startCustomMp(hm); }
    else if (w.mode === 'story') { const o = w.origin || MICHIGAN_START; startMichigan({ lat: o.lat, lon: o.lon, name: 'Host location' }); }
    else { const o = w.origin || chosenLoc; startWorld(o.lat, o.lon, 'Host location'); }
    toast('Joined session ' + net.code, 3500); updateMpBadge(); renderMpTab();
  } catch (e) { statusEl.className = 'status err'; statusEl.textContent = e.message || String(e); }
}
$('#mpHost').onclick = () => {
  Audio.init(); S.name = $('#mpName').value.trim();
  if (W.mpKind === 'map') { const m = loadMaps().find(x => x.id === $('#mpMapSel').value); if (!m) { const st = $('#mpStatus'); st.className = 'status err'; st.textContent = 'Make or import a track first.'; return; } doHost($('#mpStatus'), false, m); }
  else doHost($('#mpStatus'));
};
BS('80 open games');
// ---- open games (lobby.js) ----
const lobby = new Lobby();
const MODE_NAME = { story: 'Story · Michigan', world: 'Real world', map: 'Custom track', model: '3D map' };
function renderLobby(list = lobby.list, state = lobby.state) {
  const st = $('#lbState'), ul = $('#lbList'); if (!st || !ul) return;
  st.className = 'lb-state' + (state === 'online' ? ' on' : ''); st.textContent = state === 'online' ? (list.length ? `${list.length} open` : 'Online') : state === 'error' ? 'Lobby unreachable, retrying…' : 'Looking…';
  const mine = net.role === 'host' ? net.code : '';
  ul.innerHTML = list.length ? list.sort((a, b) => b.players - a.players).map(r => `<li class="${r.code === mine ? 'mine' : ''}"><b>${escapeHtml(r.name)}</b><small>${escapeHtml(MODE_NAME[r.mode] || 'Game')}${r.place ? ' · ' + escapeHtml(r.place) : ''} · ${r.players} ${r.players === 1 ? 'driver' : 'drivers'} · ${r.code}</small>${r.code === mine ? '<button class="cta ghost sm" disabled>Yours</button>' : `<button class="cta sm" data-lbjoin="${r.code}">Join</button>`}</li>`).join('')
    : `<li class="lb-empty">${state === 'online' ? 'No open games right now. Host one and tick "List it in Open games".' : 'Connecting to the lobby…'}</li>`;
  ul.querySelectorAll('[data-lbjoin]').forEach(b => b.onclick = () => { Audio.click(); S.name = $('#mpName').value.trim() || S.name; $('#mpCode').value = b.dataset.lbjoin; doJoin(b.dataset.lbjoin, $('#mpStatus')); });
}
lobby.on(renderLobby);
$('#lbRefresh') && ($('#lbRefresh').onclick = () => { Audio.click(); lobby.refresh(); renderLobby(); });
// keep my game's listing up to date (players, place) while I'm hosting a public one
S.mpPublic = (() => { try { return localStorage.getItem('osm.mp.public') !== '0'; } catch { return true; } })(); if ($('#mpPublic')) { $('#mpPublic').checked = S.mpPublic; $('#mpPublic').onchange = e => { S.mpPublic = e.target.checked; try { localStorage.setItem('osm.mp.public', S.mpPublic ? '1' : '0'); } catch { } syncLobby(); }; }
function syncLobby() {
  try {
    if (net.role === 'host' && S.mpPublic) {
      let place = ''; try { place = (scrapbook && scrapbook.here && scrapbook.here.name) || (W.mpMap && W.mpMap.name) || chosenLoc.name || ''; } catch { }
      lobby.publish({ code: net.code, name: `${(S.name || 'Driver').slice(0, 16)}'s game`, host: S.name || 'Driver', place, mode: modelWorld ? 'model' : W.mpMap ? 'map' : W.storyHub ? 'story' : 'world', players: net.count, v: 2 });
    } else lobby.unpublish();
  } catch (e) { console.warn('[overpass] lobby:', e); }
}
setInterval(syncLobby, 4000);
BS('81 relay');
// ---- relay (TURN) settings ----
function fillRelay() { const r = relaySettings(); if ($('#rlApp')) { $('#rlApp').value = r.own ? (r.app || '') : ''; $('#rlKey').value = r.own ? (r.key || '') : ''; $('#rlApp').placeholder = !r.own && r.app ? `using the game's relay (${r.app})` : 'yourapp (from yourapp.metered.live)'; } }
async function testRelay(st) {
  st.className = 'status'; st.textContent = 'Testing the relay…';
  try {
    const ice = await getIce(), turns = ice.filter(x => /^turns?:/.test([].concat(x.urls)[0] || ''));
    const pc = new RTCPeerConnection({ iceServers: turns, iceTransportPolicy: 'relay' }); pc.createDataChannel('t');
    const ok = await new Promise(res => { const to = setTimeout(() => res(false), 7000); pc.onicecandidate = e => { if (e.candidate && / relay /.test(e.candidate.candidate)) { clearTimeout(to); res(true); } }; pc.createOffer().then(o => pc.setLocalDescription(o)).catch(() => res(false)); });
    pc.close();
    st.className = ok ? 'status' : 'status err'; st.textContent = ok ? '✓ Relay working: players on blocked networks can connect through it.' : "✗ Couldn't get a relay. Check the app name and key.";
  } catch (e) { st.className = 'status err'; st.textContent = '✗ ' + (e.message || e); }
}
$('#rlSave') && ($('#rlSave').onclick = () => { Audio.click(); saveRelay({ app: $('#rlApp').value.trim(), key: $('#rlKey').value.trim() }); fillRelay(); testRelay($('#rlStatus')); });
$('#rlClear') && ($('#rlClear').onclick = () => { Audio.click(); saveRelay(null); fillRelay(); $('#rlStatus').textContent = 'Cleared: using the game\'s built-in relay settings, if any.'; });
// Real world or one of your tracks
W.mpKind = 'world';
$$('#mpKind [data-mpk]').forEach(b => b.onclick = () => { W.mpKind = b.dataset.mpk; $$('#mpKind [data-mpk]').forEach(x => x.classList.toggle('on', x === b)); $('#mpWorldPick').hidden = W.mpKind !== 'world'; $('#mpMapPick').hidden = W.mpKind !== 'map'; if (W.mpKind === 'map') fillMpMaps(); Audio.click(); });
function fillMpMaps() {
  const sel = $('#mpMapSel'), list = loadMaps(), cur = sel.value;
  sel.innerHTML = list.length ? list.map(m => `<option value="${m.id}">${escapeHtml(m.name)}${m.imported ? ' (imported)' : ''} · ${m.kind === 'model' ? '3D world' : escapeHtml(themeName(m.theme))}</option>`).join('') : '<option value="">No tracks yet: make one in the Track Editor</option>';
  if (list.some(m => m.id === cur)) sel.value = cur;
}
$('#mpMapImport').onclick = () => { W.importTo = 'mp'; $('#mapFile').click(); };
// drive a custom map together: free laps, no AI (everyone else is real)
function startCustomMp(m) {
  const lv = { ...mapLevel(m), rivals: 0, laps: 9999, mp: true };
  startStoryLoading(lv, () => { W.mpMap = m; });
}
net.mapFn = () => (W.mpMap && mode === 'story' ? W.mpMap : W.modelMap && mode === 'world' ? W.modelMap : null);
BS('82 3D model maps');
// ---------- 3D model maps: your own model as a driveable world (modelworld.js), inside World Drive ----------
let modelWorld = null;
const modelMapData = m => idbGet('mapm:' + m.h).then(d => (typeof d === 'string' ? d : null)).catch(() => null);
async function startModelWorld(m, data = null) {
  data = data || await modelMapData(m);
  if (!data) { toast('The model file for this map is missing on this device. Import it again.', 4200); return false; }
  showLoading('LOADING 3D MAP', m.name, 'Your own model as a driveable world', cv => drawModelThumb(cv, m));
  ride?.reset(); clearMode();
  const mw = new ModelWorld(scene);
  try { await mw.load(m, data, s => { $('#lsSub').textContent = s; }); }
  catch (e) { console.warn(e); mw.dispose(); hideLoading(); show('maps'); toast('Could not load that model: ' + (e && e.message || e), 4500); return false; }
  mode = 'world'; player.maxSpeed = 46; player.boost = 1; W.poiT = new Map();
  applyEnv(WORLD_ENV, 300, 2600); ground.visible = false;
  world.setVisible(true); world.setModelWorld(mw); modelWorld = mw; W.modelMap = m; W.originName = m.name;
  try { grass.clear(); } catch { } clearGps(false); player.fly = null; try { scrapbook && scrapbook.reset(); } catch { } try { fed && fed.clear(); } catch { }
  W.score = 0; W.dist = 0; W.combo = 0; player.hp = HP_MAX; W.wreck = 0; hurtFlash = 0; player.fuel = 1; player.power = 1; W.fuelWarn = 0; W.canT = 0;
  setHud('world'); show('none');
  endSink(); W.spawning = false; $('#wLoading').hidden = true;
  const sp = mw.spawn; player.place(sp.x, sp.z, sp.yaw, sp.y); player.pitch = player.roll = 0; player.vx = player.vz = 0; player.sync(0);
  camera.position.set(sp.x - Math.sin(sp.yaw) * 14, sp.y + 7, sp.z - Math.cos(sp.yaw) * 14);
  hideLoading(); hudMsg(m.name.toUpperCase(), 2000);
  if (mw.truncated) toast('That model is very detailed: only part of it is solid enough to drive on', 4000);
  return true;
}
// a joining player gets the host's model file over the connection
function waitModelMap(hm, statusEl) {
  return new Promise(res => {
    const t0 = performance.now();
    const tick = async () => {
      const own = await modelMapData(hm); if (own) return res(own);
      for (const [k, a] of net.assets) if (k.endsWith('|mm') && a && a.h === hm.h && typeof a.data === 'string') { try { await idbSet('mapm:' + hm.h, a.data); } catch { } return res(a.data); }
      let pct = 0; for (const [k, p] of net.partial || []) if (k.includes('|mm|')) pct = Math.round(p.got / p.n * 100);
      if (statusEl) statusEl.textContent = `Downloading the host's 3D map… ${pct}%`;
      if (performance.now() - t0 > 180000) return res(null);
      setTimeout(tick, 400);
    };
    tick();
  });
}
function drawModelThumb(cv, m) {
  const x = cv.getContext('2d'), W2 = cv.width, H2 = cv.height, g = x.createLinearGradient(0, 0, W2, H2); g.addColorStop(0, '#24304a'); g.addColorStop(1, '#3f6a5a');
  x.fillStyle = g; x.fillRect(0, 0, W2, H2);
  // a little isometric cube
  const cx = W2 / 2, cy = H2 / 2 + 6, s = Math.min(W2, H2) * 0.26;
  const P = (a, b, c) => [cx + (a - b) * s * 0.87, cy + (a + b) * s * 0.5 - c * s];
  const face = (pts, col) => { x.fillStyle = col; x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.closePath(); x.fill(); x.strokeStyle = 'rgba(255,255,255,0.5)'; x.lineWidth = 2; x.stroke(); };
  face([P(0, 0, 1), P(1, 0, 1), P(1, 1, 1), P(0, 1, 1)], '#8fd3b0'); face([P(1, 0, 1), P(1, 1, 1), P(1, 1, 0), P(1, 0, 0)], '#4f9d80'); face([P(0, 1, 1), P(1, 1, 1), P(1, 1, 0), P(0, 1, 0)], '#3a7a63');
  x.fillStyle = '#fff'; x.font = `800 ${Math.round(H2 * 0.13)}px system-ui`; x.textAlign = 'left'; x.fillText((m.ext || '').toUpperCase(), 14, H2 - 14);
}
async function importModelMaps(files) {
  const added = []; let bad = 0, why = '';
  for (const f of files) {
    const ext = (f.name.split('.').pop() || '').toLowerCase();
    if (!MAP_EXTS.includes(ext)) continue;
    if (f.size > MAX_MAP_BYTES) { bad++; why = `${f.name} is ${fmtBytes(f.size)}; 3D maps can be up to ${fmtBytes(MAX_MAP_BYTES)}`; continue; }
    try {
      const buf = await f.arrayBuffer(); await testModel(ext, buf);
      const data = bufToB64(buf), h = hashStr(data); await idbSet('mapm:' + h, data);
      const m = cleanMap({ kind: 'model', name: f.name.replace(/\.[^.]+$/, '') || '3D Map', place: '3D model', h, ext, bytes: f.size, mult: 1, rot: 0, zup: ext === 'stl' });
      if (m) { upsertMap(m); added.push(m); } else bad++;
    } catch (e) { console.warn(e); bad++; why = `${f.name}: ${e && e.message || e}`; }
  }
  return { added, bad, why };
}
$('#mpJoin').onclick = () => { Audio.init(); S.name = $('#mpName').value.trim(); doJoin($('#mpCode').value, $('#mpStatus')); };
$('#mpCode').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') $('#mpJoin').click(); });
net.onEvent = (type, data) => {
  if (type === 'ride' && data && data.m && data.m.k === 'dm') { try { const who = net.players.get(data.from)?.name || String(data.m.n || 'Driver').slice(0, 16), txt = String(data.m.text || '').slice(0, 120); if (txt && phoneOS) { phoneOS.dm(data.from, who, txt); try { Audio.ping && Audio.ping(0.5); } catch { } if (!(phoneScr && phoneScr.open_) && !(vr.presenting && phoneVR && phoneVR.state !== 'hip')) toast(`💬 ${who}: ${txt}`, 3500); } } catch { } return; }
  if (type === 'ride' && data && data.m && data.m.k === 'hit') { weaponHit(data.from, data.m.d); return; }
  if (type === 'ride' && data && data.m && data.m.k === 'psw') { const pl = net.players.get(data.from); if (pl && pl.rd === net.myId && ['flight', 'lights', 'wings', 'float', 'roll', 'flip', 'bflip', 'side', 'jump', 'target'].includes(data.m.w)) driverSwitch(data.m.w, data.from); return; }
  if (type === 'ride' && data && data.m && data.m.k === 'pfire') { const pl = net.players.get(data.from); if (pl && pl.rd === net.myId && myWeapon()) W.paxFireT = 0.3; return; }
  if (type === 'ride' && data && data.m && data.m.k === 'ko') { const who = net.players.get(data.from)?.name || 'a player'; try { const r = W.remotes.get(data.from); if (r) { blast(r.car.x, (r.car.y || 0) + 1, r.car.z, 5); wfx && wfx.boom(new THREE.Vector3(r.car.x, (r.car.y || 0) + 1, r.car.z), 5); } } catch { } W.score += 250; hudMsg(`KNOCKOUT · ${who.toUpperCase()} · +250`, 2200); Audio.chime(9); return; }
  if (type === 'shot') { try { if (mode === 'world' && wfx) { const [x, z] = world.proj(data.la, data.lo); wfx.spawn({ ...data, x, z }, false); } } catch { } return; }
  if (type === 'ride') { ride?.onMessage(data); return; }
  if (type === 'chat') { try { const i = String(data).indexOf(': '), who = i > 0 ? String(data).slice(0, i) : 'Driver', msg = i > 0 ? String(data).slice(i + 2) : String(data); if (who !== S.name) { phoneOS && phoneOS.notify(`${who}: ${msg}`, false); Audio.ping && Audio.ping(0.5); if (!phoneScr || !phoneScr.open_) toast(`💬 ${who}: ${msg}`, 3500); } } catch { } return; }
  if (type === 'join') { toast(`${data} joined`); Audio.chime(4); }
  if (type === 'leave') toast(`${data} left`);
  if (type === 'hostleft') toast('The host ended the session — you can keep driving solo', 4000);
  if (type === 'error') toast(String(data), 4000);
  updateMpBadge(); if (!$('#pause').hidden) renderMpTab();
};
function updateMpBadge() { const b = $('#hMp'); b.hidden = !net.active; if (net.active) b.textContent = `${net.role === 'host' ? 'HOST' : 'GUEST'} · ${net.code} · ${net.count} online`; }

BS('83 ride-along');
// ---------- ride-along ----------
ride = createRide({
  net, scene, camera, player: () => player, remotes: () => W.remotes, mode: () => mode, paused: () => paused, toast, cam: () => S.cam, toUnits: v => toUnits(v), unit: () => S.units === 'kmh' ? 'km/h' : 'mph',
  mini: () => mini, cabinIntruders, place: (x, z, yaw) => placeW(x, z, yaw), myColor: () => PAINTS[S.paint].color, myDriver: () => myDriver.look, seatsFor: id => (id === net.myId ? myDriver.pseat : (net.driverFor(id) || {}).pseat || null), partsFor: id => (id === 'me' ? myParts : partsFor(id)), hudVisible: () => !$('#hud').hidden, vrOn: () => vr.presenting, vrSeat: (mesh, x, y, z) => vr.attach(mesh, _vrSeatV.set(x, y, z)), audio: Audio,
  stopAuto: () => { if (autoDrive) setAutoDrive(false, true); },
  onChange: () => { if (!$('#pause').hidden && net.active) renderMpTab(); }, // keep the open multiplayer tab in step with ride requests
});

BS('84 player garages');
// ---------- player garages ----------
garage = new GarageSystem({
  scene, camera, canvas, world, net: () => net, toast, hudMsg, audio: Audio,
  score: () => wallet() | 0, spend: n => { pay(n); }, player: () => player, me: () => (foot ? { x: foot.x, z: foot.z, y: foot.y } : player), mode: () => mode, paused: () => paused, spawning: () => !!W.spawning,
  driverName: () => S.name || 'Driver', color: () => PAINTS[S.paint].color, riding: () => !!ride?.riding, hudVisible: () => !$('#hud').hidden,
  place: (x, z, yaw) => placeW(x, z, yaw), renderGarage: () => renderGarage(),
  repair: () => { if (mode !== 'world' || W.wreck > 0 || (player.hp ?? HP_MAX) >= HP_MAX) return false; player.hp = HP_MAX; hurtFlash = 0; hudMsg('CAR REPAIRED', 1400); Audio.chime(3); return true; },
  openGarage: () => openPause('garage'), closePause: () => { if (!$('#pause').hidden) resume(); }, shake: n => { camShake = Math.max(camShake, n); }, onChange: () => { },
});

// the main menu's Story Mode line, counted from the actual races
try { $('#storyTag').textContent = `Michigan · ${LEVELS.length} races across the state`; } catch { }
BS('85 custom tracks');
// ---------- custom tracks: list, editor, import / export ----------
const THEME_NAMES = { dunes: 'Sand dunes', summer: 'Summer lakeshore', cliffs: 'Lakeshore cliffs at sunset', straits: 'Straits at night', irish: 'Irish Hills afternoon', lakeside: 'Lakeside evening', desert: 'Desert day', neon: 'Neon city night', alpine: 'Snowy alpine', coast: 'Sunny coast', volcano: 'Volcano night', forest: 'Autumn forest', dusk: 'Desert sunset', harbor: 'Harbor at night', glacier: 'Arctic twilight', downtown: 'City at dusk', ash: 'Volcano by day' };
const themeName = k => THEME_NAMES[k] || k;
function mapStats(m) { try { const I = trackInfo(mapLevel(m)); return `${distTxt(I.length)} · ${m.laps} lap${m.laps > 1 ? 's' : ''} · ${m.rivals ? m.rivals + ' rival' + (m.rivals > 1 ? 's' : '') : 'solo'}`; } catch { return ''; } }
function renderMaps() {
  const list = loadMaps(), grid = $('#mapGrid');
  $('#mapsTag') && ($('#mapsTag').textContent = list.length ? `${list.length} track${list.length > 1 ? 's' : ''} saved` : 'Build your own race tracks');
  if (!list.length) { grid.innerHTML = '<div class="maps-empty">No tracks yet. Make one with <b>New track</b>, import a <b>.json</b> track file a friend sent you, or import a 3D model (<b>.glb .gltf .obj .stl</b>) to drive around as a world.</div>'; return; }
  grid.innerHTML = list.map(m => m.kind === 'model' ? `<div class="map-card" data-mid="${m.id}"><canvas width="320" height="200"></canvas><div class="mc-b"><span class="tagimp">3D world</span><h4>${escapeHtml(m.name)}</h4><p class="sub">${escapeHtml(m.ext.toUpperCase())} · ${fmtBytes(m.bytes || 0)} · size ×${m.mult}${m.rot ? ' · turned ' + m.rot * 90 + '°' : ''}${m.zup ? ' · stood up' : ''}</p><p class="sub">Drive anywhere on your model (World Drive)</p>
    <div class="mc-act"><button class="go" data-ma="drive">Drive</button><button data-ma="size">Size ×${m.mult}</button><button data-ma="turn">Turn 90°</button><button data-ma="zup">${m.zup ? 'Lay flat' : 'Stand up'}</button><button data-ma="del">Delete</button></div></div></div>`
    : `<div class="map-card" data-mid="${m.id}"><canvas width="320" height="200"></canvas><div class="mc-b">${m.imported ? '<span class="tagimp">Imported</span>' : ''}<h4>${escapeHtml(m.name)}</h4><p class="sub">${escapeHtml(m.place)} · ${escapeHtml(themeName(m.theme))}</p><p class="sub">${mapStats(m)}</p>
    <div class="mc-act"><button class="go" data-ma="race">Race</button><button data-ma="edit">Edit</button><button data-ma="export">Export</button><button data-ma="del">Delete</button></div></div></div>`).join('');
  grid.querySelectorAll('.map-card').forEach(card => {
    const m = list.find(x => x.id === card.dataset.mid); try { if (m.kind === 'model') drawModelThumb(card.querySelector('canvas'), m); else thumb(card.querySelector('canvas'), mapLevel(m), false); } catch { }
    card.querySelectorAll('[data-ma]').forEach(b => b.onclick = () => {
      const a = b.dataset.ma; Audio.click();
      if (a === 'drive') { Audio.init(); Audio.setMusic(S.music); startModelWorld(m); return; }
      if (a === 'size' || a === 'turn' || a === 'zup') { const steps = [0.25, 0.5, 1, 2, 4, 8]; if (a === 'size') m.mult = steps[(steps.indexOf(m.mult) + 1) % steps.length] || 1; else if (a === 'turn') m.rot = (m.rot + 1) % 4; else m.zup = !m.zup; m.edited = Date.now(); upsertMap(m); renderMaps(); return; }
      if (a === 'del' && m.kind === 'model' && b.dataset.sure && !loadMaps().some(x => x.id !== m.id && x.h === m.h)) idbSet('mapm:' + m.h, null);
      if (a === 'race') { Audio.init(); Audio.setMusic(S.music); startStoryLoading(mapLevel(m)); }
      else if (a === 'edit') openEditor(m);
      else if (a === 'export') exportMap(m);
      else if (a === 'del') { if (b.dataset.sure) { deleteMap(m.id); renderMaps(); } else { b.dataset.sure = '1'; b.textContent = 'Sure?'; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = 'Delete'; } }, 2500); } }
    });
  });
}
$('#mapNew').onclick = () => { Audio.click(); openEditor(newMap(Object.keys(THEMES)), true); };
$('#mapImport').onclick = () => { W.importTo = 'maps'; $('#mapFile').click(); };
$('#mapFile').onchange = async e => {
  const files = [...(e.target.files || [])]; e.target.value = ''; if (!files.length) return;
  const is3d = f => MAP_EXTS.includes((f.name.split('.').pop() || '').toLowerCase());
  const st0 = W.importTo === 'mp' ? $('#mpStatus') : $('#mapStatus'); if (files.some(is3d) && st0) { st0.className = 'status'; st0.textContent = 'Reading your 3D model…'; }
  const r3 = await importModelMaps(files.filter(is3d)), rj = files.some(f => !is3d(f)) ? await importFiles(files.filter(f => !is3d(f)), Object.keys(THEMES)) : { added: [], bad: 0 };
  const added = [...r3.added, ...rj.added], bad = r3.bad + rj.bad;
  const msg = added.length ? `Imported ${added.length} map${added.length > 1 ? 's' : ''}${bad ? ` (${bad} file${bad > 1 ? 's' : ''} couldn't be read${r3.why ? ': ' + r3.why : ''})` : ''}.` : r3.why ? 'Could not import: ' + r3.why : 'That file isn\'t an Overpass track or a 3D model (.glb, .gltf, .obj, .stl).';
  if (W.importTo === 'mp') { fillMpMaps(); if (added[0]) $('#mpMapSel').value = added[0].id; const st = $('#mpStatus'); st.className = added.length ? 'status' : 'status err'; st.textContent = msg; }
  else { renderMaps(); const st = $('#mapStatus'); st.className = added.length ? 'status' : 'status err'; st.textContent = msg; }
};
let editor = null, edMap = null, edT = 0;
function openEditor(m, fresh = false) {
  edMap = JSON.parse(JSON.stringify(m)); edMap.fresh = fresh;
  show('editor');
  if (!editor) editor = new MapEditor($('#edCanvas'), (map, kind) => { if (kind === 'edit') { map.edited = Date.now(); edStats(); } else if (kind === 'live') { clearTimeout(edT); edT = setTimeout(() => { map.edited = Date.now(); edStats(); }, 120); } $('#edDel').disabled = editor.sel < 0 || map.pts.length <= 4; });
  $('#edTheme').innerHTML = Object.keys(THEMES).map(k => `<option value="${k}">${escapeHtml(themeName(k))}</option>`).join('');
  $('#edName').value = edMap.name; $('#edPlace').value = edMap.place; $('#edTheme').value = edMap.theme; $('#edLaps').value = edMap.laps; $('#edRivals').value = edMap.rivals; $('#edSkill').value = edMap.skill; $('#edHills').value = edMap.hills;
  requestAnimationFrame(() => { editor.open(edMap, THEMES[edMap.theme]); edStats(); $('#edDel').disabled = true; });
}
function edFields() {
  const m = edMap; if (!m) return;
  m.name = $('#edName').value.trim() || 'Custom Track'; m.place = $('#edPlace').value.trim() || 'Custom map'; m.theme = $('#edTheme').value;
  m.laps = Math.max(1, Math.min(20, Math.round(+$('#edLaps').value || 3))); m.rivals = Math.max(0, Math.min(7, Math.round(+$('#edRivals').value || 0)));
  m.skill = +$('#edSkill').value; m.hills = +$('#edHills').value; m.edited = Date.now();
}
function edStats() {
  const m = edMap; if (!m) return; edFields();
  $('#edSkillV').textContent = m.skill < 0.88 ? 'relaxed' : m.skill < 1.0 ? 'quick' : m.skill < 1.1 ? 'fast' : 'ruthless'; $('#edHillsV').textContent = m.hills < 0.15 ? 'flat' : m.hills < 0.8 ? 'gentle' : m.hills < 1.4 ? 'rolling' : 'mountainous';
  let I = null; try { I = trackInfo(mapLevel(m)); } catch { }
  $('#edStats').textContent = I ? `${distTxt(I.length)} lap · ${I.corners} corners · tightest ${shortTxt(I.minRadius)}` : '';
  const warn = [];
  try { if (selfCrossing(smoothLoop(m.pts))) warn.push('The track crosses itself: cars will drive straight through the crossing.'); } catch { }
  if (I && I.minRadius < 16) warn.push(`Very tight bend (${shortTxt(I.minRadius)}): expect everyone to crawl round it.`);
  if (I && I.length < 450) warn.push('Very short lap: try making it bigger.');
  $('#edWarn').hidden = !warn.length; $('#edWarn').textContent = warn.join(' ');
}
function edSave() { if (!edMap) return null; edFields(); const m = cleanMap(edMap, Object.keys(THEMES)); if (!m) return null; m.edited = Date.now(); upsertMap(m); edMap.id = m.id; edMap.fresh = false; return m; }
['#edName', '#edPlace', '#edLaps', '#edRivals', '#edSkill', '#edHills'].forEach(k => $(k).addEventListener('input', () => edStats()));
['#edName', '#edPlace', '#edLaps', '#edRivals'].forEach(k => $(k).addEventListener('keydown', e => e.stopPropagation()));
$('#edTheme').onchange = () => { edStats(); editor.theme = THEMES[edMap.theme]; editor.draw(); };
$('#edDel').onclick = () => { if (editor.removePoint()) Audio.click(); };
$('#edRev').onclick = () => { editor.reverse(); Audio.click(); };
$('#edSmall').onclick = () => { editor.scale(0.9); Audio.click(); };
$('#edBig').onclick = () => { editor.scale(1.1); Audio.click(); };
$('#edFit').onclick = () => { editor.fit(); editor.draw(); };
$('#edSave').onclick = () => { const m = edSave(); toast(m ? 'Track saved' : 'Could not save the track'); Audio.click(); };
$('#edExport').onclick = () => { const m = edSave(); if (m) exportMap(m); };
$('#edTest').onclick = () => { const m = edSave(); if (!m) return; Audio.init(); Audio.setMusic(S.music); startStoryLoading(mapLevel(m)); };
$('#edBack').onclick = () => { edSave(); show('maps'); };

BS('86 loading screens');
// ---------- loading screens: a preview, the name, and a tip while things load ----------
const TIPS = [
  '<b>Nitro</b> refills slowly on its own. Save it for long straights.',
  'Tap anything in World Drive with a weapon equipped to <b>lock on</b> to it.',
  '<b>Photo mode</b> is in the pause menu: fly the camera around, pick a look, save the shot.',
  'The <b>Seasons</b> setting follows the real date and snow where you are. Force Winter for a snowy drive.',
  'Deposit points at the <b>bank kiosk</b> beside your garage to keep them for next time.',
  'The rivals use your car\'s top speed. Upgrades won\'t make races easy, but your driving line will.',
  'Brake before the bend, not in it. Turn in late and clip the inside at the apex.',
  'The <b>Visual filter</b> in Settings has Cinematic, Vivid and Off. Turn it off if your phone runs hot.',
  'Drift with the handbrake for tyre smoke and rubber marks.',
  'Real weather is on by default. Rain makes the roads wet and shiny.',
  'Your car gets visibly beaten up as it takes damage. Repair it at your garage.',
  'Lift off the gas at high revs to hear the exhaust crackle.',
  'Stunts are upgrades in the garage: barrel roll, front flip, two-wheeler and jump.',
  'In VR, tap the arrows on the steering wheel to set a cruising speed.',
];
function showLoading(kind, name, sub, draw) {
  $('#lsKind').textContent = kind; $('#lsName').textContent = name || ''; $('#lsSub').textContent = sub || '';
  W.tipI = ((W.tipI ?? Math.floor(Math.random() * TIPS.length)) + 1) % TIPS.length; $('#lsTip').innerHTML = TIPS[W.tipI];
  const cv = $('#lsMap'); try { draw ? draw(cv) : drawStreetsPreview(cv, name); } catch { }
  $('#loadScr').hidden = false;
}
function hideLoading() { $('#loadScr').hidden = true; }
// World Drive preview: a stylised night map with a pin where you'll start
function drawStreetsPreview(cv, name) {
  const x = cv.getContext('2d'), w = cv.width, h = cv.height; let sd = 7; for (const ch of String(name || 'x')) sd = (sd * 31 + ch.charCodeAt(0)) >>> 0; const r = () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296);
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1b1838'); g.addColorStop(1, '#0d0b1c'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.fillStyle = 'rgba(70,140,210,.35)'; x.beginPath(); x.ellipse(w * (0.1 + r() * 0.3), h * (0.7 + r() * 0.3), w * 0.3, h * 0.25, r(), 0, 7); x.fill(); // water
  x.lineCap = 'round';
  for (let i = 0; i < 70; i++) { const major = i < 8; x.strokeStyle = major ? 'rgba(255,190,120,.75)' : 'rgba(255,255,255,.18)'; x.lineWidth = major ? 3 : 1.2; x.beginPath(); let px = r() * w, py = r() * h; x.moveTo(px, py); const a = r() * 6.28; for (let k = 0; k < 4; k++) { px += Math.cos(a + (r() - 0.5) * 0.6) * (40 + r() * 90); py += Math.sin(a + (r() - 0.5) * 0.6) * (40 + r() * 90); x.lineTo(px, py); } x.stroke(); }
  x.fillStyle = '#ff5a3c'; x.beginPath(); x.arc(w / 2, h / 2 - 8, 11, Math.PI, 0); x.lineTo(w / 2, h / 2 + 14); x.closePath(); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(w / 2, h / 2 - 8, 4, 0, 7); x.fill();
}
function startStoryLoading(lv, after) {
  const I = (() => { try { return trackInfo(lv); } catch { return null; } })();
  showLoading('LOADING RACE', lv.name, `${lv.place}${I ? ' · ' + distTxt(I.length) + ' lap · ' + lv.laps + ' laps' : ''}`, cv => thumb(cv, lv, false));
  // let the loading screen paint before the track is built (that takes a moment)
  requestAnimationFrame(() => requestAnimationFrame(() => { try { startStory(lv); if (after) after(); } finally { setTimeout(hideLoading, 250); } }));
}

BS('87 photo mode');
// ---------- photo mode: freeze, fly the camera around your car, pick a look, save a picture ----------
function enterPhoto() {
  if (mode !== 'story' && mode !== 'world') return;
  const c = player, d = camera.position.clone().sub(new THREE.Vector3(c.x, (c.y || 0) + 1, c.z));
  W.photo = { th: Math.atan2(d.x, d.z), ph: Math.max(0.05, Math.min(1.45, Math.asin(Math.max(-1, Math.min(1, d.y / (d.length() || 1)))))), r: Math.max(7, Math.min(30, d.length() * 1.5)), fx: S.fx === 'off' ? 'cinematic' : S.fx, hide: false, fov: 50 };
  paused = true; $('#pause').hidden = true; document.body.classList.add('photo'); $('#photoUi').hidden = false; syncPhotoUi(); Audio.click();
}
function exitPhoto() { if (!W.photo) return; player.mesh.visible = true; W.photo = null; document.body.classList.remove('photo'); $('#photoUi').hidden = true; openPause(tab === 'photo' ? 'map' : tab); }
function syncPhotoUi() { const P = W.photo; if (!P) return; $$('#phFx [data-pfx]').forEach(b => b.classList.toggle('on', b.dataset.pfx === P.fx)); $('#phCar').textContent = P.hide ? 'Show car' : 'Hide car'; }
function photoCam(car) {
  const P = W.photo, cx = car.x, cy = (car.y || 0) + 1, cz = car.z;
  camera.position.set(cx + Math.sin(P.th) * Math.cos(P.ph) * P.r, cy + Math.sin(P.ph) * P.r, cz + Math.cos(P.th) * Math.cos(P.ph) * P.r);
  // keep the camera above the ground
  const gy = mode === 'world' ? world.heightAt(camera.position.x, camera.position.z) : track && track.land ? track.heightAt(camera.position.x, camera.position.z) : 0;
  if (Number.isFinite(gy)) camera.position.y = Math.max(camera.position.y, gy + 0.4);
  camera.lookAt(cx, cy, cz); if (camera.fov !== P.fov) { camera.fov = P.fov; camera.updateProjectionMatrix(); }
  player.mesh.visible = !P.hide;
}
function photoSave() {
  try {
    canvas.toBlob(b => {
      if (!b) return; const a = document.createElement('a'), d = new Date(); a.href = URL.createObjectURL(b);
      a.download = `overpass-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}${String(d.getSeconds()).padStart(2, '0')}.png`;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('Photo saved');
    }, 'image/png');
  } catch (e) { toast('Could not save the photo'); }
}
{ // drag to orbit, pinch / scroll to zoom
  const pts = new Map(); let pinch = 0;
  canvas.addEventListener('pointerdown', e => { if (!W.photo) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); canvas.setPointerCapture?.(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    const P = W.photo, p = pts.get(e.pointerId); if (!P || !p) return;
    if (pts.size === 1) { P.th -= (e.clientX - p.x) * 0.008; P.ph = Math.max(-0.05, Math.min(1.5, P.ph + (e.clientY - p.y) * 0.006)); }
    p.x = e.clientX; p.y = e.clientY;
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) P.r = Math.max(2.5, Math.min(60, P.r * pinch / d)); pinch = d; }
  });
  const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = 0; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => { if (!W.photo) return; e.preventDefault(); W.photo.r = Math.max(2.5, Math.min(60, W.photo.r * Math.exp(e.deltaY * 0.0012))); }, { passive: false });
  $$('#phFx [data-pfx]').forEach(b => b.onclick = () => { if (!W.photo) return; W.photo.fx = b.dataset.pfx; Audio.click(); syncPhotoUi(); });
  $('#phCar').onclick = () => { if (!W.photo) return; W.photo.hide = !W.photo.hide; Audio.click(); syncPhotoUi(); };
  $('#phSnap').onclick = () => { if (!W.photo) return; W.photoSnap = true; const f = $('#phFlash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); try { Audio.click(); } catch { } };
  $('#phExit').onclick = () => exitPhoto();
  window.addEventListener('keydown', e => { if (W.photo && e.key === 'Escape') { e.stopImmediatePropagation(); exitPhoto(); } }, true);
}

BS('88 pause panel');
// ---------- pause panel ----------
let leafGps = null, leafGpsV = -1;
let leafCar = null;
let tab = 'map', leaf = null, leafMe = null, leafOthers = new Map(), leafTrack = null, leafTimer = 0;
function openPause(t = tab) {
  garage?.cancel(true);
  if (mode !== 'story' && mode !== 'world') return;
  if (vr.presenting) return; // menus are flat-screen only
  paused = true; $('#pause').hidden = false; Audio.click();
  $('#pnav [data-tab=loc]').disabled = mode !== 'world';
  $('#pnav [data-tab=restart]').textContent = mode === 'story' ? 'Restart race' : 'Respawn';
  for (const k in keys) keys[k] = false;
  selectTab(t === 'loc' && mode !== 'world' ? 'map' : t);
}
function resume() { paused = false; $('#pause').hidden = true; Audio.click(); }
function selectTab(t) {
  if (t === 'resume') return resume();
  if (t === 'restart') { resume(); if (mode === 'story') startStory(level); else { player.place(0, 0, 0); beginSpawn(); } return; }
  if (t === 'quit') { startMenu(); return; }
  if (t === 'photo') { enterPhoto(); return; }
  if (t === 'scrapbook') { Audio.click(); scrapbook ? scrapbook.open() : toast('The scrapbook could not load'); return; }
  if (t === 'federation') { Audio.click(); fed ? fed.open() : toast('The Liberation Log could not load'); return; }
  tab = t;
  $$('#pnav [data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
  $$('.pbody [data-pane]').forEach(p => p.hidden = p.dataset.pane !== t);
  if (t === 'map') openMap();
  if (t === 'radio') { radioScanIfNeeded(true); renderRadio(); }
  if (t === 'mp') renderMpTab();
  if (t === 'garage') renderGarage();
  if (t === 'loc') { renderLocPickers(); $('#locSub').textContent = S.teleportCost ? `Jump anywhere on Earth for ${TELEPORT_COST.toLocaleString()} points. Streets load as you drive.` : 'Jump anywhere on Earth for free (teleport cost is off in Settings). Streets load as you drive.'; syncTeleportUi(); }
}
$$('#pnav [data-tab]').forEach(b => b.onclick = () => selectTab(b.dataset.tab));
// the scrapbook: a button on the main menu and a tab in the pause menu
function syncScrapbookUi() { const el = $('#sbCount'); if (el && scrapbook) el.textContent = scrapbook.count ? `${scrapbook.count} ${scrapbook.count === 1 ? 'city' : 'cities'} · ${scrapbook.countries} ${scrapbook.countries === 1 ? 'country' : 'countries'}` : "Cities you've driven through"; }
$$('[data-scrapbook-open]').forEach(b => b.onclick = () => { Audio.click(); scrapbook ? scrapbook.open() : toast('The scrapbook could not load'); });
syncScrapbookUi(); if (scrapbook) scrapbook.o.onClose = syncScrapbookUi;
$$('[data-fed-open]').forEach(b => b.onclick = () => { Audio.click(); fed ? fed.open() : toast('The Liberation Log could not load'); }); syncFedUi();
$('#pauseBtn').onclick = () => openPause();
$('#pause').addEventListener('pointerdown', e => { if (e.target.id === 'pause') resume(); });
$('#pTeleport').onclick = () => { teleport(chosenLoc.lat, chosenLoc.lon, chosenLoc.name); };
// teleporting: always available; costs 2,500 points unless the cost is switched off in Settings, and keeps the rest of your points (and your health and fuel)
function teleport(lat, lon, name, free = false) {
  if (!S.teleportCost) free = true;
  if (!free && mode === 'world' && wallet() < TELEPORT_COST) { toast(`Teleporting costs ${TELEPORT_COST.toLocaleString()} points. You have ${(wallet() | 0).toLocaleString()}.`, 3200); return; }
  const keep = mode === 'world' ? { score: Math.max(0, W.score - (free ? 0 : TELEPORT_COST)), dist: W.dist, hp: player.hp, fuel: player.fuel } : null;
  resume(); startWorld(lat, lon, name);
  if (keep) { W.score = keep.score; W.dist = keep.dist; if (keep.hp > 0) player.hp = keep.hp; if (keep.fuel != null) player.fuel = keep.fuel; }
  toast('Teleported to ' + (name || `${lat.toFixed(4)}, ${lon.toFixed(4)}`) + (keep && !free ? ` · −${TELEPORT_COST.toLocaleString()} pts` : ''), 2600);
}
const tpLabel = () => S.teleportCost ? `Teleport · ${TELEPORT_COST.toLocaleString()} pts` : 'Teleport · free';
function syncTeleportUi() { const b = $('#pTeleport'); if (b) { b.hidden = false; b.textContent = tpLabel(); } }
syncTeleportUi();

function storyToLatLon(x, z) { const lat0 = level.lat, lon0 = level.lon, c = Math.cos(lat0 * Math.PI / 180); return [lat0 - z / 110540, lon0 + x / (c * 111320)]; }
function myLatLon() { if (mode === 'world') return foot ? world.unproj(foot.x, foot.z) : world.unproj(player.x, player.z); return storyToLatLon(player.x, player.z); }
function pinIcon(color, bearing, me) { return window.L.divIcon({ className: 'pin-wrap', iconSize: [22, 22], iconAnchor: [11, 11], html: `<div class="car-pin" style="background:${color};transform:rotate(${bearing}deg);${me ? 'width:24px;height:24px' : ''}"></div>` }); }
const bearingOf = yaw => 180 - yaw * 180 / Math.PI;
function openMap() {
  const L = window.L; if (!L) { $('#mapSub').textContent = 'Map library failed to load.'; return; }
  if (!leaf) {
    leaf = L.map('leaf', { zoomControl: true, attributionControl: true });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(leaf);
    leaf.on('click', e => {
      if (mode !== 'world') return;
      const box = document.createElement('div'); box.className = 'mappop';
      const mk = (txt, cls, fn) => { const b = document.createElement('button'); b.className = cls; b.textContent = txt; b.onclick = fn; box.appendChild(b); };
      mk(tpLabel().replace('Teleport', 'Teleport here'), 'cta', () => { leaf.closePopup(); teleport(e.latlng.lat, e.latlng.lng, 'Map pick'); });
      mk('GPS route here', 'cta gpsb', () => { leaf.closePopup(); setGps([e.latlng.lat, e.latlng.lng], 'Map pick'); resume(); });
      if (gps.active) mk('Clear GPS', 'ghost', () => { leaf.closePopup(); clearGps(true); });
      L.popup().setLatLng(e.latlng).setContent(box).openOn(leaf);
    });
    $('#mapCenter').onclick = () => leaf.setView(myLatLon(), Math.max(leaf.getZoom(), 16));
  }
  if (leafTrack) { leafTrack.remove(); leafTrack = null; }
  const [la, lo] = myLatLon();
  if (mode === 'story') {
    $('#mapTitle').textContent = `${level.name} — ${level.place}`; $('#mapSub').textContent = 'The circuit laid over the real streets of this race location. Your car and rivals are shown live.';
    const pts = []; for (let i = 0; i < track.N; i += 4) pts.push(storyToLatLon(track.px[i], track.pz[i])); pts.push(pts[0]);
    leafTrack = L.polyline(pts, { color: '#ff5a3c', weight: 5, opacity: 0.85 }).addTo(leaf);
    setTimeout(() => { leaf.invalidateSize(); leaf.fitBounds(leafTrack.getBounds(), { padding: [30, 30] }); }, 30);
  } else {
    $('#mapTitle').textContent = 'World map'; $('#mapSub').textContent = `You are near ${W.street || W.originName || 'the start'} · click anywhere on the map to teleport or set a GPS route.`;
    setTimeout(() => { leaf.invalidateSize(); leaf.setView([la, lo], 16); }, 30);
  }
  updateMapMarkers();
}
function updateMapMarkers() {
  const L = window.L; if (!leaf || !L) return;
  const [la, lo] = myLatLon();
  if (!leafMe) leafMe = L.marker([la, lo], { icon: pinIcon(PAINTS[S.paint].color, bearingOf(player.yaw), true), zIndexOffset: 1000 }).addTo(leaf).bindTooltip('You');
  else { leafMe.setLatLng([la, lo]); leafMe.setIcon(pinIcon(PAINTS[S.paint].color, bearingOf(player.yaw), true)); }
  if (leafGpsV !== gps.version) {
    leafGpsV = gps.version; if (leafGps) { leafGps.remove(); leafGps = null; }
    if (gps.active && gps.pts.length > 1 && mode === 'world') { leafGps = L.layerGroup([L.polyline(gps.pts.map(([x, z]) => world.unproj(x, z)), { color: '#1d4f91', weight: 9, opacity: 0.6 }), L.polyline(gps.pts.map(([x, z]) => world.unproj(x, z)), { color: '#3aa8ff', weight: 5 }), L.circleMarker(gps.dest, { radius: 8, color: '#fff', weight: 3, fillColor: '#3aa8ff', fillOpacity: 1 }).bindTooltip(gps.label || 'Destination')]).addTo(leaf); }
  }
  // your own car, when you're not sitting in it
  { const oc = mode === 'world' ? (ownCar || (foot ? player : null)) : null;
    if (oc) { const ll = world.unproj(oc.x, oc.z); if (!leafCar) leafCar = L.marker(ll, { icon: L.divIcon({ className: 'own-car-pin', html: '<div style="width:30px;height:30px;border-radius:50%;background:rgba(20,16,40,.9);border:3px solid #ffd34a;display:grid;place-items:center;font-size:16px;box-shadow:0 2px 8px rgba(0,0,0,.5)">🚗</div>', iconSize: [30, 30], iconAnchor: [15, 15] }), zIndexOffset: 900 }).addTo(leaf).bindTooltip('Your car'); else leafCar.setLatLng(ll); }
    else if (leafCar) { leafCar.remove(); leafCar = null; } }
  const others = new Map();
  if (mode === 'story' && race) race.racers.forEach((r, i) => { if (r.ai) others.set('ai' + i, { ll: storyToLatLon(r.car.x, r.car.z), color: r.car.mesh.userData.paint.color.getStyle(), yaw: r.car.yaw, name: r.name }); });
  if (mode === 'world') for (const [id, p] of net.players) if (p.lat != null) others.set(id, { ll: [p.lat, p.lon], color: p.color, yaw: p.yaw, name: p.name });
  for (const [id, m] of leafOthers) if (!others.has(id)) { m.remove(); leafOthers.delete(id); }
  for (const [id, o] of others) {
    let m = leafOthers.get(id);
    if (!m) { m = L.marker(o.ll, { icon: pinIcon(o.color, bearingOf(o.yaw)) }).addTo(leaf).bindTooltip(o.name); leafOthers.set(id, m); }
    else { m.setLatLng(o.ll); m.setIcon(pinIcon(o.color, bearingOf(o.yaw))); }
  }
}
function renderMpTab() {
  const el = $('#pMp'); if (!el) return;
  if (mode !== 'world') { el.innerHTML = `<h3>Multiplayer</h3><p class="sub">Multiplayer sessions run in World Drive, where everyone shares the same OpenStreetMap world. Quit to the menu and choose Multiplayer or World Drive to host.</p>`; return; }
  if (!net.active) {
    el.innerHTML = `<h3>Multiplayer</h3><p class="sub">Open your current location to friends, or join theirs. Peer-to-peer with STUN only.</p>
      <label class="field" style="margin-top:14px"><span>Driver name</span><input id="pmName" maxlength="16" value="${escapeHtml(S.name)}" placeholder="Driver"></label>
      <div class="split"><div class="card"><h3>Host here</h3><p class="sub">Guests spawn where you are.</p><button class="cta" id="pmHost">Host</button></div>
      <div class="card"><h3>Join</h3><label class="field"><span>Code</span><input id="pmCode" class="code" maxlength="6" placeholder="ABC123"></label><button class="cta" id="pmJoin">Join</button></div></div><p class="status" id="pmStatus"></p>`;
    el.querySelectorAll('input').forEach(i => i.addEventListener('keydown', e => e.stopPropagation()));
    $('#pmName').oninput = e => { S.name = e.target.value.trim(); syncNameInputs(e.target); updateDriverChips(); };
    $('#pmHost').onclick = () => doHost($('#pmStatus'), false);
    $('#pmJoin').onclick = () => { paused = false; doJoin($('#pmCode').value, $('#pmStatus')); };
    return;
  }
  const list = [`<div>${avatarHtml(S.avatar, S.name || 'Driver', PAINTS[S.paint].color, 28)}<span>${escapeHtml(S.name || 'Driver')} (you)</span><small>${net.role}</small></div>`];
  for (const [id, p] of net.players) list.push(`<div>${avatarHtml(p.av && /^data:image\/(jpeg|png|webp);base64,/.test(p.av) ? p.av : null, p.name, p.color, 28)}<span>${escapeHtml(p.name)}</span>${p.lat != null ? `<button class="ghost sm" data-goto="${id}">Go to</button>${ride ? ride.panelRow(id) : ''}` : '<small>connecting</small>'}</div>`);
  el.innerHTML = `<h3>${net.role === 'host' ? 'Hosting' : 'Connected'}</h3><p class="sub">Session code — share it with friends:</p><div class="bigcode">${net.code}</div>
    <div class="mp-list">${list.join('')}</div><button class="ghost" id="pmLeave">Leave session</button><p class="note">STUN-only connections: if a friend can't connect, one of you may be on a strict NAT (mobile hotspot or office network).</p>`;
  el.querySelectorAll('[data-goto]').forEach(b => b.onclick = () => { const p = net.players.get(b.dataset.goto); if (p) teleport(p.lat, p.lon, p.name, true); });
  el.querySelectorAll('[data-ride]').forEach(b => b.onclick = () => { if (ride.request(b.dataset.ride)) resume(); else renderMpTab(); });
  el.querySelectorAll('[data-accept]').forEach(b => b.onclick = () => { ride.accept(b.dataset.accept); resume(); });
  el.querySelectorAll('[data-decline]').forEach(b => b.onclick = () => { ride.decline(b.dataset.decline); renderMpTab(); });
  el.querySelectorAll('[data-cancel]').forEach(b => b.onclick = () => { ride.cancel(); renderMpTab(); });
  el.querySelectorAll('[data-kick]').forEach(b => b.onclick = () => { ride.kick(b.dataset.kick); renderMpTab(); });
  el.querySelectorAll('[data-exit]').forEach(b => b.onclick = () => { resume(); ride.exit(); });
  $('#pmLeave').onclick = () => { net.leave(); toast('Left the session'); updateMpBadge(); renderMpTab(); };
}

BS('89 minimap');
// ---------- minimap ----------
const mini = $('#mini'), mctx = mini.getContext('2d');
function drawMini() {
  const w = mini.width, h = mini.height, c = mctx; c.clearRect(0, 0, w, h);
  c.save(); c.beginPath(); c.arc(w / 2, h / 2, w / 2 - 2, 0, 7); c.clip();
  if (mode === 'story' && track) {
    if (!track._mm) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < track.N; i++) { x0 = Math.min(x0, track.px[i]); x1 = Math.max(x1, track.px[i]); z0 = Math.min(z0, track.pz[i]); z1 = Math.max(z1, track.pz[i]); } const s = (w - 44) / Math.max(x1 - x0, z1 - z0); track._mm = { s, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2 }; }
    const { s, cx, cz } = track._mm, P = (x, z) => [w / 2 + (x - cx) * s, h / 2 + (z - cz) * s]; // north-up, east right
    c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i <= track.N; i += 3) { const [a, b] = P(track.px[i % track.N], track.pz[i % track.N]); i ? c.lineTo(a, b) : c.moveTo(a, b); } c.closePath();
    c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 9; c.stroke(); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 3; c.stroke();
    const [sx, sz] = P(track.px[0], track.pz[0]); c.fillStyle = '#fff'; c.fillRect(sx - 3, sz - 3, 6, 6);
    for (const r of race.racers) { const [a, b] = P(r.car.x, r.car.z); c.fillStyle = r.ai ? r.car.mesh.userData.paint.color.getStyle() : '#fff'; c.beginPath(); c.arc(a, b, r.ai ? 4 : 6, 0, 7); c.fill(); if (!r.ai) { c.strokeStyle = PAINTS[S.paint].color; c.lineWidth = 2.5; c.stroke(); } }
  } else if (mode === 'world') {
    const PC = foot ? { x: foot.x, z: foot.z, yaw: foot.body ?? foot.yaw } : player; // centred on you: the car, or you on foot
    const R = 170, s = (w / 2) / R, yaw = PC.yaw, fx = Math.sin(yaw), fz = Math.cos(yaw), rx = -Math.cos(yaw), rz = Math.sin(yaw);
    const P = (x, z) => { const dx = x - PC.x, dz = z - PC.z; return [w / 2 + (dx * rx + dz * rz) * s, h / 2 - (dx * fx + dz * fz) * s]; };
    const ci = Math.floor(PC.x / 24), cj = Math.floor(PC.z / 24), n = Math.ceil(R / 24) + 1, seen = new Set();
    c.lineCap = 'round';
    if (world.water.groups) { const st = 12; c.fillStyle = 'rgba(80,150,220,.55)'; const gx = Math.round(PC.x / st) * st, gz = Math.round(PC.z / st) * st;
      for (let x = gx - R; x <= gx + R; x += st) for (let z = gz - R; z <= gz + R; z += st) if (world.water.inside(x, z)) { const [a, b] = P(x, z); c.beginPath(); c.arc(a, b, st * s * 0.78, 0, 7); c.fill(); } }
    for (let i = ci - n; i <= ci + n; i++) for (let j = cj - n; j <= cj + n; j++) for (const sg of (world.roadCells.get(i + ',' + j) || [])) {
      if (seen.has(sg)) continue; seen.add(sg);
      const [a, b] = P(sg.x0, sg.z0), [d, e] = P(sg.x1, sg.z1); c.strokeStyle = sg.walk ? 'rgba(255,255,255,.22)' : 'rgba(255,255,255,.7)'; c.lineWidth = Math.max(1.2, sg.hw * 2 * s); c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke();
    }
    if (gps.active && gps.pts.length > 1) {
      c.lineJoin = 'round'; c.beginPath(); let on = false;
      for (let i = Math.max(0, gps.idx); i < gps.pts.length; i++) { const q = gps.pts[i]; if (Math.abs(q[0] - PC.x) > R * 3 || Math.abs(q[1] - PC.z) > R * 3) { if (on) break; continue; } const [a, b] = i === gps.idx && on === false ? P(PC.x, PC.z) : P(q[0], q[1]); on ? c.lineTo(a, b) : c.moveTo(a, b); on = true; }
      c.strokeStyle = 'rgba(10,40,90,.7)'; c.lineWidth = 7; c.stroke(); c.strokeStyle = '#3aa8ff'; c.lineWidth = 4; c.stroke();
      let [ea, eb] = P(gps.endPt[0], gps.endPt[1]); const dd = Math.hypot(ea - w / 2, eb - h / 2), lim = w / 2 - 10; if (dd > lim) { ea = w / 2 + (ea - w / 2) * lim / dd; eb = h / 2 + (eb - h / 2) * lim / dd; }
      c.fillStyle = '#3aa8ff'; c.beginPath(); c.arc(ea, eb, 6, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke();
    }
    for (const o of W.orbs) { const [a, b] = P(o.x, o.z); c.fillStyle = '#ffcf5a'; c.beginPath(); c.arc(a, b, 3, 0, 7); c.fill(); }
    c.font = '800 9px Satoshi, Arial'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const p of world.pois) { if (Math.abs(p.x - PC.x) > R * 1.5 || Math.abs(p.z - PC.z) > R * 1.5) continue; const [a, b] = P(p.x, p.z); const ic = POI_ICON[p.kind] || POI_ICON.fuel;
      c.fillStyle = ic[0]; c.beginPath(); c.arc(a, b, 6.5, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.3; c.stroke(); c.fillStyle = ic[1]; c.fillText(ic[2], a, b + 0.5); }
    for (const r of W.remotes.values()) { let [a, b] = P(r.x, r.z); const dd = Math.hypot(a - w / 2, b - h / 2), lim = w / 2 - 8; if (dd > lim) { a = w / 2 + (a - w / 2) * lim / dd; b = h / 2 + (b - h / 2) * lim / dd; } c.fillStyle = r.color; c.beginPath(); c.arc(a, b, 5, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke(); }
    if (fed && !S.noFed) for (const f of fed.dots()) { if (f.kind === 'gen') { let [a, b] = P(f.x, f.z); const dd = Math.hypot(a - w / 2, b - h / 2), lim = w / 2 - 8; if (dd > lim) { a = w / 2 + (a - w / 2) * lim / dd; b = h / 2 + (b - h / 2) * lim / dd; }
        c.save(); c.translate(a, b); c.rotate(Math.PI / 4); c.fillStyle = '#3f9bff'; c.strokeStyle = '#fff'; c.lineWidth = 1.4; c.fillRect(-4, -4, 8, 8); c.strokeRect(-4, -4, 8, 8); c.restore(); continue; }
      if (f.kind === 'jet' || f.kind === 'sub' || f.kind === 'car') { const [a, b] = P(f.x, f.z); if (Math.hypot(a - w / 2, b - h / 2) > w / 2 - 4) continue;
        c.save(); c.translate(a, b); c.fillStyle = '#ff3b3b'; c.strokeStyle = '#fff'; c.lineWidth = 1.2; c.beginPath();
        if (f.kind === 'jet') { c.rotate(Math.PI - (f.yaw - PC.yaw)); c.moveTo(0, 5); c.lineTo(4, -4); c.lineTo(0, -2); c.lineTo(-4, -4); c.closePath(); } else if (f.kind === 'car') { c.rotate(Math.PI - (f.yaw - PC.yaw)); c.rect(-2.6, -4, 5.2, 8); } else c.arc(0, 0, 3.2, 0, 6.283);
        c.fill(); c.stroke(); c.restore(); continue; }
      let [a, b] = P(f.x, f.z); const dd = Math.hypot(a - w / 2, b - h / 2), lim = w / 2 - 10; if (dd > lim) { if (f.dead) continue; a = w / 2 + (a - w / 2) * lim / dd; b = h / 2 + (b - h / 2) * lim / dd; }
      c.save(); c.translate(a, b); c.rotate(Math.PI - (f.yaw - PC.yaw)); const sz = Math.max(5, Math.min(14, 375 * s / 2)); c.fillStyle = f.dead ? 'rgba(120,120,120,.85)' : '#ff3b3b'; c.strokeStyle = '#fff'; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(0, -sz); c.lineTo(sz * 0.4, -sz * 0.6); c.lineTo(sz * 0.4, sz); c.lineTo(-sz * 0.4, sz); c.lineTo(-sz * 0.4, -sz * 0.6); c.closePath(); c.fill(); c.stroke(); c.restore(); }
    if (skyPlanes) for (const pl of skyPlanes.dots()) { let [a, b] = P(pl.x, pl.z); const dd = Math.hypot(a - w / 2, b - h / 2), lim = w / 2 - 8; if (dd > lim) { a = w / 2 + (a - w / 2) * lim / dd; b = h / 2 + (b - h / 2) * lim / dd; } c.save(); c.translate(a, b); c.font = '12px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffd34a'; c.shadowColor = '#000'; c.shadowBlur = 3; c.fillText('✈', 0, 0); c.restore(); }
    if (planes) for (const pl of planes.dots()) { let [a, b] = P(pl.x, pl.z); const dd = Math.hypot(a - w / 2, b - h / 2), lim = w / 2 - 8; if (dd > lim) { a = w / 2 + (a - w / 2) * lim / dd; b = h / 2 + (b - h / 2) * lim / dd; } c.save(); c.translate(a, b); c.font = '16px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = pl.tagged ? '#ff6a4a' : '#ffffff'; c.shadowColor = '#000'; c.shadowBlur = 3; c.fillText('✈', 0, 0); c.restore(); }
    { const blink = (performance.now() / 250 | 0) % 2; for (const cp of police.cops) { if (cp.leave) continue; let [a, b] = P(cp.car.x, cp.car.z); const dd = Math.hypot(a - w / 2, b - h / 2), lim = w / 2 - 8; if (dd > lim) { a = w / 2 + (a - w / 2) * lim / dd; b = h / 2 + (b - h / 2) * lim / dd; } c.fillStyle = blink ? '#ff2a2a' : '#2a6bff'; c.beginPath(); c.arc(a, b, 4.5, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.2; c.stroke(); } }
    // your own car when you're not in it (on foot, or out in a stolen one): a 🚗 in a gold ring, pinned to the edge when far off
    { const oc = ownCar || (foot ? player : null);
      if (oc) { let [a, b] = P(oc.x, oc.z); const dd = Math.hypot(a - w / 2, b - h / 2), lim = w / 2 - 12; if (dd > lim) { a = w / 2 + (a - w / 2) * lim / dd; b = h / 2 + (b - h / 2) * lim / dd; }
        c.save(); c.translate(a, b); c.fillStyle = 'rgba(20,16,40,.85)'; c.strokeStyle = '#ffd34a'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, 10, 0, 7); c.fill(); c.stroke();
        c.font = '12px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🚗', 0, 1); c.restore(); }
      if (ownCar && foot) { let [a, b] = P(player.x, player.z); const dd = Math.hypot(a - w / 2, b - h / 2), lim = w / 2 - 10; if (dd > lim) { a = w / 2 + (a - w / 2) * lim / dd; b = h / 2 + (b - h / 2) * lim / dd; } c.fillStyle = 'rgba(255,255,255,.75)'; c.strokeStyle = '#222'; c.lineWidth = 1.5; c.beginPath(); c.arc(a, b, 4.5, 0, 7); c.fill(); c.stroke(); } }
    // north marker
    const [na, nb] = [w / 2 + (0 * rx + -1 * rz) * (w / 2 - 12), h / 2 - (0 * fx + -1 * fz) * (w / 2 - 12)];
    c.fillStyle = '#ff5a3c'; c.font = '700 14px Chakra Petch'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('N', na, nb);
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(w / 2, h / 2 - 9); c.lineTo(w / 2 + 6, h / 2 + 6); c.lineTo(w / 2, h / 2 + 3); c.lineTo(w / 2 - 6, h / 2 + 6); c.closePath(); c.fill();
  }
  c.restore();
}

BS('90 camera');
// ---------- camera ----------
const camTarget = new THREE.Vector3(), camPos = new THREE.Vector3(), _qCock = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.08, Math.PI, 0, 'YXZ')), _camW = new THREE.Vector3();
const ckLook = { yaw: 0, pitch: 0, held: false, idle: 0 }, _ckE = new THREE.Euler(0, 0, 0, 'YXZ'), _ckQ = new THREE.Quaternion();
function cockpitLook(dt) { // the swipe-to-look offset on top of the seat's straight-ahead view
  if (!ckLook.held) { ckLook.idle += dt; if (ckLook.idle > 1.4) { const k = 1 - Math.exp(-dt * 2.5); ckLook.yaw -= ckLook.yaw * k; ckLook.pitch -= ckLook.pitch * k; } }
  if (Math.abs(ckLook.yaw) < 1e-4 && Math.abs(ckLook.pitch) < 1e-4) return;
  _ckE.set(ckLook.pitch, ckLook.yaw, 0, 'YXZ'); camera.quaternion.multiply(_ckQ.setFromEuler(_ckE));
}
// keep the lake out of the car: the water surface isn't drawn inside your car's body (bikes have no body to keep it out)
const _cabInv = new THREE.Matrix4(), _cabMin = new THREE.Vector3(), _cabMax = new THREE.Vector3(), _cabTmp = new THREE.Matrix4();
function cabinBox() { // the cockpit's cabin (the same walls the cockpit view draws), in the car's own space
  const cfg = cockpit && cockpit.cfg; if (!cfg || !cfg.dash || cfg.wheel.style === 'bars') return null;
  if (W.cabBox && W.cabBoxCfg === cfg) return W.cabBox;
  const [, ey, ez] = cfg.eye, D = cfg.dash, hw = D.w / 2 + 0.03, rear = ez - (cfg.cabBack ?? (cfg.roof ? 0.85 : 0.6));
  W.cabBox = { min: new THREE.Vector3(-hw, ey - 1.05, rear), max: new THREE.Vector3(hw, cfg.roof ? cfg.roof : ey + 0.7, D.z + 0.12) }; W.cabBoxCfg = cfg;
  return W.cabBox;
}
function dryCabin() {
  const on = mode === 'world' && player && player.mesh && player.mesh.visible && !isBike(player.model) && (W.onWater || W.dive) && (vr.presenting || cockpitView());
  if (!on) { if (W.dryOn) { setDryCabin(null); W.dryOn = false; } return; }
  const bx = cabinBox(); if (!bx) { if (W.dryOn) { setDryCabin(null); W.dryOn = false; } return; }
  player.mesh.updateMatrixWorld(); _cabInv.copy(player.mesh.matrixWorld).invert(); setDryCabin(_cabInv, bx.min, bx.max); W.dryOn = true;
}
const _drQ = new THREE.Quaternion(), _drE = new THREE.Euler();
function drunkSway() { const k = Math.min(1, (W.drunk || 0) / 20); if (k <= 0 || vr.presenting) return; const t = performance.now() / 1000;
  _drE.set(Math.sin(t * 0.7) * 0.025 * k, Math.sin(t * 0.53) * 0.04 * k, Math.sin(t * 0.9) * 0.07 * k, 'YXZ'); camera.quaternion.multiply(_drQ.setFromEuler(_drE)); }
function updateCamera(dt, car, cinematic) { updateCamera0(dt, car, cinematic); drunkSway(); }
function updateCamera0(dt, car, cinematic) {
  const f = [Math.sin(car.yaw), Math.cos(car.yaw)];
  if (cinematic) {
    camAngle += dt * 0.12; const r = screen === 'garage' ? 7.5 : 11;
    camPos.set(car.x + Math.cos(camAngle) * r, screen === 'garage' ? 2.6 : 4.2, car.z + Math.sin(camAngle) * r);
    camera.position.copy(camPos); camera.lookAt(car.x, 1, car.z);
    if (camera.fov !== 50) { camera.fov = 50; camera.updateProjectionMatrix(); }
    return;
  }
  if (vr.presenting) { if (camera.near !== 0.05) { camera.near = 0.05; camera.updateProjectionMatrix(); } if (ride?.riding) ride.cockpitCam(camera, dt); return; }
  if (W.photo) { photoCam(car); return; }
  if (foot) { footCamStep(dt); return; } // walking about
  if (garage?.busy && garage.cameraStep(camera, dt)) return; // overhead view while choosing a garage spot
  if (ride?.riding && ride.cockpitCam(camera, dt)) { cockpitLook(dt); return; } // passenger seat view
  if (S.cam === 3 && cockpit && cockpit.group.visible) {
    // desktop cockpit view from the driver's seat
    camera.position.copy(cockpit.eye); car.mesh.localToWorld(camera.position);
    car.mesh.getWorldQuaternion(camera.quaternion); camera.quaternion.multiply(_qCock); cockpitLook(dt);
    const fov = 72 + (car.boosting ? 5 : 0); camera.fov += (fov - camera.fov) * Math.min(1, dt * 4); camera.near = 0.05; camera.updateProjectionMatrix(); return;
  }
  if (camera.near !== 0.3) camera.near = 0.3;
  const sp = Math.abs(car.speed), cam = S.cam, cy = car.y || 0;
  let dist = cam === 1 ? 13 : 8.2, hgt = cam === 1 ? 5.5 : 3.3;
  if (cam === 2) { camPos.set(car.x + f[0] * 0.3, cy + 1.55, car.z + f[1] * 0.3); camera.position.copy(camPos); camTarget.set(car.x + f[0] * 12, cy + 1.2 - (car.pitch || 0) * 12, car.z + f[1] * 12); }
  else {
    dist += sp * 0.03;
    camPos.set(car.x - f[0] * dist, cy + hgt, car.z - f[1] * dist);
    if (car.fly && !car.fly.ff) { const sp2 = Math.sin(car.fly.pitch); camPos.y -= sp2 * dist * 0.85; }
    if (mode === 'world') camPos.y = Math.max(camPos.y, world.heightAt(camPos.x, camPos.z) + 1.6);
    else if (track && track.land) camPos.y = Math.max(camPos.y, track.heightAt(camPos.x, camPos.z) + 1.6);
    camera.position.lerp(camPos, 1 - Math.exp(-dt * (mode === 'story' && race && !race.started ? 1.6 : 7)));
    camTarget.set(car.x + f[0] * 4, cy + 1.1, car.z + f[1] * 4);
    if (car.fly && !car.fly.ff) camTarget.y += Math.sin(car.fly.pitch) * 6;
    if (mode === 'world') camera.position.y = Math.max(camera.position.y, world.heightAt(camera.position.x, camera.position.z) + 1.2);
    else if (track && track.land) camera.position.y = Math.max(camera.position.y, track.heightAt(camera.position.x, camera.position.z) + 1.2);
  }
  if (camShake > 0) { camera.position.x += (Math.random() - 0.5) * camShake; camera.position.y += (Math.random() - 0.5) * camShake * 0.5; camShake = Math.max(0, camShake - dt * 2); }
  // speed feel: a low rumble that builds with speed (rougher off-road), and a punch of field of view when the nitro kicks in
  W.camT = (W.camT || 0) + dt;
  const rough = car.air || car.fly ? 0 : Math.pow(Math.max(0, Math.min(1, (sp - 18) / 45)), 1.4) * (car.offroad ? 2.2 : 1) * 0.055, T = W.camT;
  if (rough > 0) { camera.position.x += (Math.sin(T * 31.7) + Math.sin(T * 17.3)) * rough * 0.5; camera.position.y += (Math.sin(T * 27.1 + 1.3) + Math.sin(T * 41.9)) * rough * 0.35; }
  if (car.boosting && !W.wasBoost) W.fovKick = 9; W.wasBoost = car.boosting; W.fovKick = Math.max(0, (W.fovKick || 0) - dt * 14);
  if (W.dive && mode === 'world') { // a diving camera stays under the water (and off the seabed)
    const cx = camera.position.x, cz = camera.position.z;
    if (world.water.inside(cx, cz)) { const s2 = world.heightAt(cx, cz) - 0.25, b = world.terrainY(cx, cz); camera.position.y = Math.max(b + 0.6, Math.min(s2 - 0.3, camera.position.y)); }
    else { camera.position.x += (car.x - cx) * 0.5; camera.position.z += (car.z - cz) * 0.5; }
  }
  camera.lookAt(camTarget);
  const fov = 62 + Math.min(sp, 70) * 0.22 + (car.boosting ? 6 : 0) + (W.fovKick || 0);
  camera.fov += (fov - camera.fov) * Math.min(1, dt * ((W.fovKick || 0) > 0 ? 9 : 4)); camera.updateProjectionMatrix();
  // motion blur (with the visual filter on): streaks toward the screen edges at speed, more with nitro
  W.blur = Math.max(0, Math.min(1, (sp - 26) / 40)) * 0.75 + (car.boosting ? 0.35 : 0);
}

BS('91 HUD');
// ---------- HUD ----------
const toUnits = v => Math.round(Math.abs(v) * (S.units === 'kmh' ? 3.6 : 2.237));
function updateHud(dt) {
  { const tf = $('#tFly'); if (tf) tf.hidden = !(flyOn() || W.dive || !!player.fly); /* still there while you fall or hover with the wings folded; gone once you land (unless flight mode is on) */ syncFloatUi(); { const td = $('#tDive'); if (td) { const sh = mode === 'world' && ((subOn() && (W.onWater || !!W.dive)) || (myCutter.own && !W.spawning && onIceNow())); if (td.hidden === sh) td.hidden = !sh; td.classList.toggle('on', !!W.dive); } } for (const [sel, kind] of [['#tRoll', 'roll'], ['#tFlip', 'flip'], ['#tBflip', 'bflip'], ['#tSide', 'side'], ['#tJump', 'jump']]) { const tr = $(sel); if (tr) { const sh = mode === 'world' && myStunt[kind]; if (tr.hidden === sh) tr.hidden = !sh; } } const tw2 = $('#tWings'); if (tw2) { const sh = mode === 'world' && canFly(); if (tw2.hidden === sh) tw2.hidden = !sh; tw2.classList.toggle('on', flyOn()); } const tw = $('#tFire'); if (tw) tw.hidden = !((myWeapon() && mode === 'world') || (ride?.riding && net.weaponFor(ride.riding.id))); }
  $('#hSpeed').textContent = toUnits(player.speed);
  // rev counter and gear (from the engine sound's gearbox)
  { const gb = W.gb, rpm = gb ? Math.max(0, Math.min(1, gb.rpm)) : Math.min(1, Math.abs(player.speed) / 52), g = player.speed < -0.5 ? 'R' : gb ? String(gb.gear) : '';
    const ta = $('#hTach'); if (ta) ta.style.strokeDashoffset = (218 * (1 - rpm)).toFixed(1);
    const sp = ta && ta.closest('.speedo'); if (sp) sp.classList.toggle('red', rpm > 0.86);
    const ge = $('#hGear'); if (ge && ge.textContent !== g) { ge.textContent = g; ge.classList.remove('shift'); void ge.offsetWidth; ge.classList.add('shift'); } }
  updateFuelHud(dt);
  // depth gauge while diving: how far down you are, and how far below you the seabed is
  { const el = $('#hDepth'), D = W.dive, sh = mode === 'world' && !!D; if (el) { if (el.hidden === sh) el.hidden = !sh;
    if (sh) { const m = v => S.units === 'kmh' ? Math.round(v) + ' m' : Math.round(v * 3.281) + ' ft'; const k = Math.min(1, D.depth / Math.max(1, D.bed || 1));
      const txt = `<small>DEPTH</small><b>${m(D.depth)}</b><span>bottom ${m(Math.max(0, (D.bed || 0) - D.depth))} below</span><i style="--k:${k.toFixed(3)}"></i>`; if (el.dataset.t !== txt) { el.dataset.t = txt; el.innerHTML = txt; } } } } updateHealthHud(); $('#hBoost').style.transform = `scaleX(${player.boost})`; $('#hBoost').parentElement.classList.toggle('on', player.boosting);
  if (mode === 'story' && race) {
    const r = race.player, pos = r.pos || race.racers.length, hp = $('#hPos'); hp.innerHTML = `<b>${pos}</b><span>/${race.racers.length}</span>`;
    // flash when you gain or lose a place
    if (race.started && W.lastPos && pos !== W.lastPos) { hp.classList.remove('gain', 'lose'); void hp.offsetWidth; hp.classList.add(pos < W.lastPos ? 'gain' : 'lose'); }
    W.lastPos = pos;
    $('#hLap').innerHTML = level.mp ? `<small>LAP</small><b>${r.lap + 1}</b>` : `<small>LAP</small><b>${Math.min(level.laps, r.lap + 1)}/${level.laps}</b>`;
    $('#hTimes').innerHTML = `<div><small>TIME</small>${fmt(race.time)}</div><div><small>LAST</small>${fmt(r.lastLap)}</div><div><small>BEST</small>${fmt(r.bestLap)}</div>`;
    $('#wrong').hidden = !(r.wrongWay > 1.2 && race.started && !r.finished);
  } else if (mode === 'world') {
    $('#hScore').innerHTML = `<small>CASH</small><b>$${Math.floor(W.score).toLocaleString()}</b>`;
    $('#hDist').innerHTML = `<small>DIST</small><b>${S.units === 'kmh' ? (W.dist / 1000).toFixed(1) + ' km' : (W.dist / 1609).toFixed(1) + ' mi'}</b>`;
    const [la, lo] = world.unproj(player.x, player.z);
    if (world.mw) $('#hTimes').innerHTML = `<div><small>MAP</small>${escapeHtml((W.modelMap && W.modelMap.name || '3D map').slice(0, 18))}</div><div><small>X · Z</small>${Math.round(player.x)} · ${Math.round(player.z)}</div>`;
    else $('#hTimes').innerHTML = `<div><small>LAT</small>${la.toFixed(5)}</div><div><small>LON</small>${lo.toFixed(5)}</div>${world.elev.enabled ? `<div><small>ALT</small>${Math.round(S.units === 'kmh' ? world.elev.absolute(player.y || 0) : world.elev.absolute(player.y || 0) * 3.281)} ${S.units === 'kmh' ? 'm' : 'ft'}</div>` : ''}`;
    const st = $('#hStreet'), sh = mode === 'world' && !!W.street && !world.mw; if (st.hidden === sh) st.hidden = !sh; if (st.textContent !== W.street) st.textContent = W.street;
    // styled like the local street-name sign, always (on the water and in the air too)
    const sc = 'street ' + streetSignClass(); if (st.className !== sc) st.className = sc;
  }
}

BS('92 main loop');
// ---------- main loop ----------
let last = performance.now(), t = 0, miniT = 0, sendT = 0;
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; t += dt; vrDt = dt; remotesDone = false; W.frameNo = (W.frameNo || 0) + 1; W.frameDt = dt;
  if (mode !== 'world' && (police.stars || police.cops.length)) police.clear();
  // menus, pause and shops: the gamepad moves between buttons (while driving it's read with the rest of the controls)
  if (uiActive()) try { readPad(); } catch { }
  if (paused || mode !== 'story') try { Audio.crowd && Audio.crowd(0, 0, 0); } catch { }
  updateWanted();
  { const nl = mode === 'world' ? myNitro.lvl : 0, two = mode === 'world' && b2Active(); player.nitroTop = two ? 1 + (nitroTopOf(nl) - 1) * 2 : nitroTopOf(nl); player.nitroPush = two ? 1 + (nitroPushOf(nl) - 1) * 2 : nitroPushOf(nl); player.nitroDrain = two ? 1.5 : 1; } // nitrous upgrades (and the second booster) only count in World Drive
  try { nitroFx.setBooster && nitroFx.setBooster(b2Cfg()); } catch { }
  try { Audio.nitroHiss && Audio.nitroHiss(!paused && (mode === 'world' || mode === 'story') && player.boosting && !player.sink ? (mode === 'world' && b2Active() ? 1.6 : 1) : 0); } catch { }
  if (wings) try {
    if (W.wingShow > 0) W.wingShow -= dt;
    { const cu = myWings.style === 'custom' && myWings.custom && wingTpl, st = myWings.style === 'custom' && !cu ? 'jet' : myWings.style; // (your model, once it's loaded; jet wings until then)
      wings.set(mode === 'world' && wingsActive() && !stolenRide() ? { style: st, color: myWings.color, paint: PAINTS[S.paint].color, model: S.model, ...(cu ? { tpl: wingTpl, adj: { rot: myWings.custom.rot, flip: myWings.custom.flip, s: myWings.custom.s, y: myWings.custom.y, z: myWings.custom.z } } : {}) } : null); }
    wings.update(dt, player, wingsOpenWant());
    if (!player.fly) hoverGlow(false);
  } catch (e) { if (!W.wingFail) { W.wingFail = 1; console.warn('[overpass] wings:', e); } }
  // draw distance: measure the frame time; if frames get slow (vs. the best this device does), pull the distance in, then let it back out
  W.ftAvg = (W.ftAvg ?? 1 / 60) * 0.93 + dt * 0.07; W.vdT = (W.vdT ?? 0) - dt;
  if (W.vdT <= 0) {
    W.vdT = 0.25; W.vdS = (W.vdS ?? 0) + 0.25;
    if (W.vdS >= 1) { W.vdS = 0; W.ftBest = Math.min((W.ftBest ?? W.ftAvg) * 1.015, W.ftAvg);
      if (S.viewAuto && mode === 'world' && !W.spawning && !paused) { if (W.ftAvg > W.ftBest * 1.3 && W.ftAvg > 1 / (vr.presenting ? 66 : 70)) vdEff = Math.max(220, vdEff * 0.85); else if (W.ftAvg < W.ftBest * 1.12) vdEff = Math.min(viewCap(), vdEff + 30); }
      else if (!S.viewAuto) vdEff = viewCap(); }
    vdEff = Math.min(vdEff, viewCap());
    if (mode === 'world') try { camera.getWorldPosition(_camW); world.cullFar(_camW.x, _camW.z, vdEff); } catch (e) { } // (in VR camera.position is head-local inside the rig)
  }
  if (!ownCar) syncLooks(player, looks.glb, looks.skin, PAINTS[S.paint].color, true, myLights, looks.wheel); // (a stolen car keeps its own looks)
  W.floatInf = (W.floatInf ?? (myFloat.flat ? 0 : 1)); W.floatInf += Math.sign((myFloat.flat ? 0 : 1) - W.floatInf) * Math.min(Math.abs((myFloat.flat ? 0 : 1) - W.floatInf), dt / 1.2);
  try { setFloaties(player.mesh, floatOn(), { ...myFloat, inflate: W.floatInf }); } catch (e) { if (!W.floatFail) { W.floatFail = 1; console.warn('[overpass] floaties:', e); } }
  try { const er = syncOrnaments(player.mesh, stolenRide() ? _noOrn : myOrn, dt); if (er.some(Boolean) && !(W.ornErr || []).some(Boolean)) { W.ornErr = er; renderGarage(); } else W.ornErr = er; } catch (e) { if (!W.ornFail) { W.ornFail = 1; console.warn('[overpass] ornaments:', e); } }
  ensureCockpit();
  if (mode === 'menu' && attract) {
    attract.update(dt); updateCamera(dt, player, true);
    Audio.engine(0, 0, 0, false);
  } else if (mode === 'story' && race) {
    // multiplayer on a custom map: send our position, draw everyone else
    if (W.mpMap && net.active) {
      try { const [la, lo] = storyToLatLon(player.x, player.z); net.tick(dt, { ...ride.netState(), lat: la, lon: lo, yaw: player.yaw, speed: paused ? 0 : player.speed, h: 0, pi: 0, ro: 0, hp: player.hp }); updateRemotes(dt); remotesDone = true; } catch (e) { if (!W.mpmFail) { W.mpmFail = 1; console.warn('[overpass] custom map multiplayer:', e); } }
    }
    if (!paused) {
      readInput(); if (race.player.finished) { player.input.throttle = 0; player.input.boost = false; }
      race.update(dt);
      // the grandstand crowd: cheers and claps for the leader, boos for last place, when you're close enough to hear
      try { const cr = track && track.land && track.land.crowd; if (cr) { const d = Math.hypot(player.x - cr.x, player.z - cr.z), r = race.player, last = r.pos === race.racers.length;
        const mood = !race.started ? 0 : (race.finished ? (r.place === 1 ? 1 : (r.place === race.racers.length ? 2 : 0)) : (r.pos === 1 ? 1 : last ? 2 : 0)), near = d < 120;
        cr.setMood(near ? mood : 0); cr.update(dt); Audio.crowd && Audio.crowd(near ? mood : 0, Math.max(0, 1 - d / 120), dt); } } catch (e) { }
      // countdown
      if (!race.started) { const n = Math.min(3, Math.ceil(race.countdown)); if (n !== lastCount) { lastCount = n; const el = $('#countdown'); el.textContent = n; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); Audio.beep(false); } }
      else if (goTimer < 1) { if (goTimer === 0) { const el = $('#countdown'); el.textContent = 'GO'; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); Audio.beep(true); } goTimer = Math.max(goTimer + dt, race.time); if (goTimer >= 1) $('#countdown').textContent = ''; }
      if (race.finished) { if (finishTimer === 0) { hudMsg(race.player.place === 1 ? 'YOU WIN' : `FINISHED P${race.player.place}`, 2600); Audio.chime(3); } finishTimer += dt; if (vr.presenting && mode === 'story') { if (finishTimer > 7) { const won = (race.player.place || 9) <= (level.goal || 3), nxt = won && LEVELS[level.id + 1]; showResults(); startStory(nxt && (S.unlockAll || progress.unlocked > level.id + 1) ? nxt : level); } } else if (finishTimer > 3 && mode === 'story' && screen !== 'results') { showResults(); } }
    }
    updateCamera(dt, player, false); tyreStep(paused ? 0 : dt);
    W.gb = Audio.engine(player.speed, paused ? 0 : Math.max(player.input.throttle, player.nitroGas ? 1 : 0), player.slip, !paused, (player.maxSpeed || 52) * (player.stats ? player.stats.top : 1)); try { Audio.setSpace(0.15); } catch { } try { Audio.setEngine && Audio.setEngine(engineKind(player.model)); Audio.water && Audio.water(0); Audio.wind && Audio.wind(paused ? 0 : player.speed, false); } catch { }
    updateHud(dt);
  } else if (mode === 'world') {
    world.buildBudget = W.spawning ? 40 : vr.presenting ? 4 : 7;
    world.update(player.x, player.z, player.vx || 0, player.vz || 0);
    updateTraffic(dt);
    try { if (paused || W.spawning || W.sink) Audio.siren && Audio.siren(0); else police.update(dt, !!S.police && !ride?.riding && !garage?.busy); } catch (e) { if (!W.polFail) { W.polFail = true; console.error('[overpass] police:', e); } }
    if (W.spawning) {
      W.spawnT += dt;
      const p = world.tileCount() > 0 ? world.nearestRoadPoint(0, 0, W.spawnT > 8 ? 1500 : 450) : null;
      if (p) { placeW(p.x, p.z, p.yaw); W.spawning = false; $('#wLoading').hidden = true; hideLoading(); hudMsg(p.seg.name ? p.seg.name.toUpperCase() : 'GO EXPLORE', 2000); camera.position.set(p.x - Math.sin(p.yaw) * 30, player.y + 18, p.z - Math.cos(p.yaw) * 30); }
      else if (W.spawnT > 25) { W.spawning = false; $('#wLoading').hidden = true; hideLoading(); toast('Map data is slow to load here — drive on, streets will appear as they arrive', 4500); }
      if (!vr.presenting) { const sy = world.heightAt(player.x, player.z); camera.position.lerp(new THREE.Vector3(player.x + 40, sy + 70, player.z + 40), 1 - Math.exp(-dt)); camera.lookAt(player.x, sy, player.z); } // (in VR you wait in your seat)
    } else {
      if (!paused && ride?.riding) { // passenger: no driving, just follow the driver's car (this comes first, so nothing left over from driving can pin you in place)
        if (W.sink) W.sink = null; if (W.dive) endDive(true); if (autoDrive) setAutoDrive(false, false);
        try { updateRemotes(dt); } catch (e) { if (!W.paxRemErr) { W.paxRemErr = 1; console.warn('[overpass] remotes (riding):', e); } }
        if (vr.presenting) try { yButton(vr.update(vrDt, null, 'round', 0.18, 1)); } catch { }
        remotesDone = true; try { ride.step(dt); } catch (e) { if (!W.paxErr) { W.paxErr = 1; console.warn('[overpass] ride step:', e); } } try { updateGps(dt); } catch { }
      }
      else if (!paused && W.sink) updateSink(dt);
      else if (!paused && garage?.busy) { garage.step(dt); } // build mode: the car waits while you pick a spot
      else if (!paused) {
        readInput();
        if (iceCut && iceCut.busy) { Object.assign(player.input, { throttle: 0, brake: 1, steer: 0, boost: false }); player.vx *= 0.8; player.vz *= 0.8; if (W.dive) { W.dive.sp = 0; W.dive.vy = 0; } }
        const loaded = tileReadyAt(player.x, player.z);
        const wet = waterOK() && loaded && !player.fly && world.inWater(player.x, player.z);
        W.onWater = wet; if (W.dive && (!subOn() || !world.water.inside(player.x, player.z))) endDive(true);
        player.offroad = loaded && world.roadCells.size > 0 && !wet && !world.onRoad(player.x, player.z, 1.4);
        try { rollStep(dt); } catch (e) { if (!W.rollFail) { W.rollFail = 1; console.warn('[overpass] roll:', e); } }
        try { sideStep(dt); } catch (e) { if (!W.sideFail) { W.sideFail = 1; console.warn('[overpass] two wheels:', e); } }
        if (W.dive) { try { subStep(dt); } catch (e) { console.error('[overpass] submarine:', e); endDive(true); toast('The dive went wrong, so you surfaced. Please report this.', 3000); } }
        else if (player.fly) flyStep(dt);
        else {
        if (W.wreck > 0) Object.assign(player.input, { throttle: 0, brake: 0.6, steer: 0, handbrake: false, boost: false });
        const px0 = player.x, pz0 = player.z;
        const onIce = !!world.frozen && loaded && world.water.inside(player.x, player.z) && !world.onRoad(player.x, player.z, 0.8);
        player.sim = S.handling3 === 'classic' ? 'classic' : 'real'; player.assist = S.assist !== false; player.boat = !!W.onWater && !onIce && !W.sink && !hoverOn(); { const E = subOn() ? subEng() : null; player.boatTop = E ? E.top : 1; player.boatAcc = E ? E.acc : 1; } if (!player.boat) { player.bowUp = 0; player.heel = 0; }
        player.update(dt, wet ? 0.55 : onIce ? 0.35 : 1);
        if (player.tripped) { const T = player.tripped; player.tripped = null; try { tumble(T.dir, T.speed); } catch (e) { console.warn('[overpass] rollover:', e); } }
        if (iceCut && iceCut.busy) { player.x = px0; player.z = pz0; player.vx = 0; player.vz = 0; }
        const col = world.onDeck(player.x, player.z, player.y || 0) ? null : world.collide(player.x, player.z, 1.4);
        if (col) { player.x += col.nx * col.depth; player.z += col.nz * col.depth; const hit = player.bump(col.nx, col.nz, 0.25); crashDamage(hit); if (hit > 4) { if (autoDrive) setAutoDrive(false, true); Audio.thud(hit / 8); camShake = Math.min(0.6, hit * 0.03); if (vr.presenting) vr.pulse(Math.min(1, hit / 15), 120); } player.sync(0); }
        { const rc = world.railCollide(player.x, player.z, 1.25, player.y || 0, px0, pz0); if (rc) railHit(player, rc); }
        terrainStep(dt);
        if (flyOn() && !wingsTucked() && pitchInput() > 0.3 && player.speed > takeoffSpeed()) takeOff();
        }
        if (!player.fly) { const bc = boats.collide(player.x, player.z, 1.5, player.y || 0); if (bc) { // rammed a boat: momentum decides who gets shoved
          player.x += bc.nx * bc.depth; player.z += bc.nz * bc.depth;
          const dv = boats.ram(bc.boat, player, bc.nx, bc.nz, bc.cx, bc.cz), b = bc.boat;
          if (dv > 1.5) {
            if (!b.rammed) { b.rammed = true; police.crime('ram'); }
            crashDamage(dv * (b.type.mass > 10 ? 0.9 : 0.45)); Audio.thud(Math.min(3, dv / 8)); camShake = Math.max(camShake, Math.min(0.5, dv * 0.03)); if (vr.presenting) vr.pulse(Math.min(1, dv / 15), 120);
            try { Audio.splash && Audio.splash(); Audio.bonk && Audio.bonk(Math.min(1.4, dv / 8)); } catch { }
            if (dv > 9 && b.type.mass < 4 && !player.air && Math.abs(player.speed) > 14) { player.air = true; player.vy = Math.min(9, 2 + dv * 0.35); hudMsg('BOAT JUMP!', 900); } // small boats make a ramp
          }
        } } // bumped a boat
        W.dist += Math.abs(player.speed) * dt;
        W.safeT -= dt;
        if (player.fly) { /* in the air */ }
        else if (loaded && !waterOK() && world.inWater(player.x, player.z) && world.inWater(player.x - Math.sin(player.yaw) * 1.8 * Math.sign(player.speed || 1), player.z - Math.cos(player.yaw) * 1.8 * Math.sign(player.speed || 1))) startSink();
        else if (W.safeT <= 0 && loaded && world.onRoad(player.x, player.z, 0) && !world.water.inside(player.x, player.z)) { W.safeT = 0.4; W.safe = { x: player.x, z: player.z, yaw: Math.abs(player.speed) > 1 && player.speed < 0 ? player.yaw + Math.PI : player.yaw }; }
        try {
        if (wet && !player.air && !W.dive) {
          const wy = world.heightAt(player.x, player.z) - 0.25 + swellAt(player.x, player.z);
          // a big splash driving in fast, or landing in it from a jump / from the air
          const hit = Math.max(!W.wasWet ? Math.abs(player.speed) / 30 : 0, (W.landSplash || 0) / 14);
          if (hit > 0.15) { spray.bigSplash(player, wy, Math.min(1, hit)); Audio.wash && Audio.wash(Math.min(1, hit + 0.2)); if (hit > 0.4) { try { Audio.splash(false, hit); } catch { } camShake = Math.max(camShake, Math.min(0.4, hit * 0.35)); } }
          else if (!W.wasWet && Math.abs(player.speed) > 3) { spray.burst(player, wy); Audio.wash && Audio.wash(Math.min(1, Math.abs(player.speed) / 30)); }
          W.landSplash = 0;
          spray.emit(player, dt, wy); wake.emit(player, dt, wy); if (foam) foam.emit(player, dt, wy, wake.o);
          W.dripT = 3.5; W.dripY = wy;
          // idling on the water: little rings keep lapping off the hull, and a bigger swell now and then
          if (Math.abs(player.speed) < 5) {
            W.idleRipT = (W.idleRipT || 0) - dt;
            if (W.idleRipT <= 0) { W.idleRipT = 0.18 + Math.random() * 0.2; const a = Math.random() * 6.283, fx = Math.sin(player.yaw), fz = Math.cos(player.yaw), along = (Math.random() - 0.5) * 4, side = (Math.random() < 0.5 ? -1 : 1) * (1.1 + Math.random() * 0.5);
              wake.idle(player.x + fx * along - fz * side, wy, player.z + fz * along + fx * side, false); if (Math.random() < 0.15) wake.drop(player.x + Math.cos(a) * 4, wy, player.z + Math.sin(a) * 4); }
            W.idleSwellT = (W.idleSwellT || 0) - dt; if (W.idleSwellT <= 0) { W.idleSwellT = 1.6 + Math.random() * 1.2; wake.idle(player.x, wy, player.z, true); }
          }
          { const ak = (Math.abs(player.speed) - 16) / 28; if (lens && ak > 0 && !vr.presenting && Math.random() < dt * Math.min(1.2, ak) * (S.cam >= 2 ? 5 : 2)) lens.drip(1 + (Math.random() < 0.3 ? 1 : 0)); }
        }
        // just driven out of the water: it streams off the body and drips from the sills for a few seconds
        if (!wet && W.dripT > 0 && !player.fly && !W.dive) { W.dripT -= dt; const kd = Math.min(1, W.dripT / 3.5), R = Math.random, fx = Math.sin(player.yaw), fz = Math.cos(player.yaw), rx = Math.cos(player.yaw), rz = -Math.sin(player.yaw), gy = world.groundY(player.x, player.z, player.y || 0);
          for (let n = (60 * kd * kd + 6 * kd) * dt; n > 0; n -= 1) { if (R() >= n) break; const sd = R() < 0.5 ? -1 : 1, along = (R() - 0.5) * 3.6, ht = 0.25 + R() * 0.6;
            spray._spawn(player.x + rx * sd * (0.9 + R() * 0.15) + fx * along, (player.y || 0) + ht, player.z + rz * sd * (0.9 + R() * 0.15) + fz * along, (player.vx || 0) * 0.9 + rx * sd * 0.3, -0.2 - R(), (player.vz || 0) * 0.9 + rz * sd * 0.3, 0.6 + R() * 0.5, 0.03 + R() * 0.04, 0.85, gy, false); } }
        W.wasWet = wet; spray.setLight(waterAmbient()); wake.setLight(waterAmbient()); if (foam) { foam.setLight(waterAmbient()); foam.update(dt); } spray.setScale(renderer, camera, vr.presenting); spray.update(dt); wake.update(dt);
        } catch (e) { if (!W.sprayFail) { W.sprayFail = true; console.error('[overpass] water effects disabled:', e); } }
        updatePedestrians(dt);
        updateOrbs(dt, t); updatePois(); updateFuel(dt); updateGps(dt);
        W.streetT -= dt; if (W.streetT <= 0) { // the street you're on, held steady: it only changes when you're properly on another named road
          W.streetT = 0.3; const info = world.roadInfo(player.x, player.z);
          if (info && info.dist < 6 && info.seg.name) { W.street = info.seg.name; W.streetOff = 0; }
          else { W.streetOff = (W.streetOff || 0) + 0.3; if (W.streetOff > 2.5) W.street = W.onWater ? 'On the water' : player.fly ? 'In the air' : info && info.dist < 6 ? (W.streetOff > 6 ? 'Unnamed road' : W.street) : 'Off road'; }
        }
      }
      updateCamera(dt, player, false); tyreStep(paused || W.spawning ? 0 : dt);
    }
    try { if (foot && mode === 'world') { for (const c of police.cops || []) footCarHit(c.car.x, c.car.z, c.car.y, c.car.yaw, c.speed || 0, 1.15, 2.45); for (const [rid, r] of W.remotes) { const pl = net.players.get(rid); if (!pl || pl.rd || (pl.vp && pl.vp[0] === 2)) continue; footCarHit(r.x, r.z, r.car.y, r.yaw || 0, pl.speed || 0, 1.15, 2.45); } } } catch { }
    try { radioStep(dt); } catch (e) { if (!W.radioErr) { W.radioErr = 1; console.warn('[overpass] radio:', e); } }
    try { doorStep(dt); } catch (e) { if (!W.doorErr) { W.doorErr = 1; console.warn('[overpass] door:', e); } }
    try { foodStep(dt); vrFoodStep(dt); puffStep(dt); roomStep(dt); mailStep(dt); vrAtmStep(dt); dumpVisStep(dt); vrDumpStep(dt); } catch (e) { if (!W.foodErr) { W.foodErr = 1; console.warn('[overpass] food:', e); } }
    try { if (mode === 'world') { vanCargoStep(dt); vrVanStep(dt); } stashStep(dt); guardsStep(dt); dropsStep(dt); puppetStep(dt); hubStep(dt); } catch (e) { if (!W.vanErr) { W.vanErr = 1; console.warn('[overpass] vans:', e); } }
    try { wpnHudStep(); holdStep(dt); } catch (e) { if (!W.holdErr) { W.holdErr = 1; console.warn('[overpass] hold hands:', e); } }
    try { if (mode === 'world') clerkStep(dt); } catch (e) { if (!W.clerkErr) { W.clerkErr = 1; console.warn('[overpass] clerks:', e); } }
    try { if (mode === 'world' && (owners.length || driveAways.length)) ownerStep(dt); } catch (e) { if (!W.ownErr) { W.ownErr = 1; console.warn('[overpass] owners:', e); } }
    try { if (mode === 'world') parkedStep(); } catch (e) { if (!W.parkErr) { W.parkErr = 1; console.warn('[overpass] parked cars:', e); } }
    try { footBody(dt); } catch (e) { if (!W.fbErr) { W.fbErr = 1; console.warn('[overpass] on foot body:', e); } }
    if (!remotesDone) updateRemotes(dt); ride?.update(dt); try { posePassengers(dt); } catch (e) { if (!W.paxPoseErr) { W.paxPoseErr = 1; console.warn('[overpass] passenger pose:', e); } } garage?.update(dt); updateHealth(dt); smokeStep(dt); net.inv = S.infHealth;
    if (net.active && !W.spawning) { const [la, lo] = world.unproj(player.x, player.z); net.tick(dt, { ...ride.netState(), lat: la, lon: lo, yaw: player.yaw, speed: paused ? 0 : player.speed, h: W.dive ? (player.y || 0) - world.groundY(player.x, player.z) : player.fly ? (player.y || 0) - world.groundY(player.x, player.z, player.y) : 0, pi: player.fly ? player.pitch : 0, ro: player.fly ? player.roll : 0, hp: player.hp, ...vrNet(), hh: foot ? holdId : '' }); }
    sendT += dt; if (sendT > 1) { sendT = 0; updateMpBadge(); }
    { const topS = (player.maxSpeed || 52) * (player.stats ? player.stats.top : 1), bu = player.burnout ? (player.burnRev || 0) : 0; // (a burnout revs the engine as if flat out, and the tyres scream)
    W.gb = Audio.engine(bu ? Math.max(Math.abs(player.speed), topS * (0.35 + 0.45 * bu)) : player.speed, paused ? 0 : Math.max(player.input.throttle, player.nitroGas ? 1 : 0), W.onWater ? 0 : bu ? 14 * bu : player.slip, !paused && !W.spawning, topS); } // no tyre hiss on water
    try { Audio.setSpace(enclosure(dt)); } catch { }
    try { Audio.setEngine && Audio.setEngine(engineKind(player.model)); Audio.wind && Audio.wind(paused || W.spawning ? 0 : player.fly ? Math.hypot(player.fly.vx || 0, player.fly.vy || 0, player.fly.vz || 0) : player.speed, !!player.fly); } catch { }
    try { // lapping water when you're on it or close by
      W.wetT = (W.wetT || 0) - dt; if (W.wetT <= 0) { W.wetT = 0.5; let n = 0; if (world.water) for (const [dx, dz] of [[0, 0], [25, 0], [-25, 0], [0, 25], [0, -25]]) if (world.water.inside(player.x + dx, player.z + dz)) n++; W.nearWater = n / 5; }
      Audio.water && Audio.water(paused || W.spawning ? 0 : W.onWater ? 1 : (W.nearWater || 0) * 0.55);
    } catch { }
    updateHud(dt); updateBridgeBtn();
  }
  if (!paused && mode !== 'menu') { miniT += dt; if (miniT > 1 / 20) { miniT = 0; drawMini(); } }
  if (paused && tab === 'map' && leaf) { leafTimer += dt; if (leafTimer > 0.25) { leafTimer = 0; updateMapMarkers(); } }
  try { bankUi(); } catch (e) { if (!W.bankErr) { W.bankErr = 1; console.warn('[overpass] bank', e); } }
  updateCockpit(dt); try { seatGhosts(); } catch (e) { if (!W.ghostErr) { W.ghostErr = 1; console.warn('[overpass] seat ghosts', e); } } try { hangStep(dt); } catch (e) { if (!W.hangFail) { W.hangFail = 1; console.warn('[overpass] mirror hanger:', e); } } try { driverStep(); } catch (e) { if (!W.drvErr) { W.drvErr = 1; console.warn("[overpass] driver", e); } } try { vrShopStep(dt); } catch { } try { petStep(dt); } catch (e) { if (!W.petErr) { W.petErr = 1; console.warn('[overpass] passenger', e); } }
  // sun & sky follow the action
  camera.getWorldPosition(_camW); const fx = _camW.x, fz = _camW.z;
  sky.position.copy(_camW);
  try { // day/night (World Drive only; story levels keep their own look). A failure here switches the effect off instead of breaking the frame
    let lampOn = 0, nightFlash = false;
    if (mode === 'world' && daynight) {
      if (!paused) daynight.update(dt, S.timeMode);
      const th = daynight.th; envT -= dt;
      if (weather && !paused) { // real weather darkens the sky and light in place, before it's applied (only right after daynight rebuilt th this frame)
        if (!W.spawning) { const [la, lo] = world.unproj(player.x, player.z); if (S.weather === 'real') weather.check(la, lo); }
        weather.lowQ = S.quality === 'low'; const wx = weather.update(dt, th, _camW, S.weather, S.weather !== 'off' && !W.spawning, cockpitView());
        W.wx = wx; if (wx.flash > 0) envT = 0; try { W.waveK = (W.waveK ?? 1) + ((1 + Math.min(1.4, (wx.rain || 0) * 1.6 + (wx.flash > 0 ? 0.4 : 0))) - (W.waveK ?? 1)) * Math.min(1, dt * 0.2); setWaveScale(W.waveK); } catch { } W.wetK = Math.min(1, (W.wetK || 0) + (wx.rain > 0.1 ? dt / 40 : -dt / 300)); try { world.setWet(W.wetK); } catch { } try { Audio.rain(wx.rain * (cockpitView() ? 1 : 0.8)); } catch { }
      } else if (weather && paused) { try { Audio.rain(0); } catch { } }
      try { // seasons: bare trees, autumn colours, dormant grass and real snow on the ground where you are
        if (!W.spawning && S.season === 'real') { const [la, lo] = world.unproj(player.x, player.z); seasons.check(la, lo); }
        const wxs = weather && S.weather !== 'off' ? { snow: weather.cur.snow, forced: S.weather !== 'real' } : null;
        seasons.update(paused ? 0 : dt, S.season, !W.spawning || S.season !== 'real', wxs);
        // lakes and rivers freeze over: when it's properly cold where you are, in the depths of winter in cold places, near the poles
        // (or when Settings say winter); once frozen they're solid ice you can drive on (slippery!)
        try { const want = iceWanted(); W.iceK = W.spawning || W.iceK == null ? (want ? 1 : 0) : W.iceK + ((want ? 1 : 0) - W.iceK) * Math.min(1, dt / 3); const fz = W.iceK > 0.5; if (fz !== !!world.frozen) { world.frozen = fz; if (fz) { if (!W.dive) W.onWater = false; else hudMsg('❄️ THE WATER FROZE OVER ABOVE YOU', 2200); } if (!W.iceSaid && fz && !W.spawning) { W.iceSaid = true; hudMsg('❄️ THE WATER IS FROZEN · DRIVE ON THE ICE', 2200); } } setWaterIce(W.iceK, seasons.cur ? seasons.cur.snow : 0); } catch (e) { if (!W.iceFail) { W.iceFail = 1; console.warn('[overpass] ice', e); } }
      } catch (e) { if (!W.seasonFail) { W.seasonFail = true; console.error('[overpass] seasons:', e); } }
      if (envT <= 0) { envT = 0.15; const wf = weather ? weather.fogMul : 1, fk = vdEff / th.fogFar; applyEnv(th, th.fogNear * fk * wf, vdEff * Math.max(0.35, wf)); setWindowGlow(th.glow); } W.nightK = th.glow || 0; // fog sits at the draw distance, so nothing pops in or out
      sunOff.copy(th.lightDir).multiplyScalar(130); skyFx.update(_camW, th); lampOn = th.lamp;
      // late night (before ~5am): traffic signals flash yellow / red like many real intersections
      const hour = daynight.hour != null ? daynight.hour : (typeof daynight.t === 'number' ? (daynight.t % 1) * 24 : 12);
      nightFlash = hour < 5 || hour >= 24;
    } else { seasonsNeutral(); if (weather) { weather.hide(); try { Audio.rain(0); } catch { } } if (envT !== 0) { envT = 0; setWindowGlow(track && track.theme && track.theme.night ? 1 : 0); } sunOff.set(60, 110, 40); skyFx.hide(); if (mode === 'story' && track && track.theme && track.theme.night) lampOn = 1; }
    W.lamp = lampOn; setTrafficLamps(lampOn);
    try { lights.setNight(lampOn); if (mode === 'world' && !paused) lights.update(dt, nightFlash); } catch (e) { if (!W.lightsFail) { W.lightsFail = true; console.error('[overpass] street lights disabled:', e); } }
    const playing = (mode === 'world' && !W.spawning) || mode === 'story';
    headlights.update(dt, player, playing ? (W.dive && W.dive.depth > 1.5 ? 1 : S.headlights === 'on' ? 1 : S.headlights === 'off' ? 0 : lampOn) : 0, S.quality !== 'high');
  } catch (e) { if (!W.dnFail) { W.dnFail = true; console.error('[overpass] day/night disabled:', e); } }
  // the shadow box is centred ahead of where the camera looks, not on the car: the stuff behind you isn't drawn into it, and what's
  // in view gets more of the shadow map (sharper for the same cost). VR keeps it centred (you can look anywhere).
  { let ox = 0, oz = 0; if (!vr.presenting) { camera.getWorldDirection(_shF); const l = Math.hypot(_shF.x, _shF.z); if (l > 0.2) { const ah = sc.right * 0.45; ox = _shF.x / l * ah; oz = _shF.z / l * ah; } }
    const tx = player.x + ox, tz = player.z + oz, ty = player.y || 0; sun.position.set(tx + sunOff.x, ty + sunOff.y, tz + sunOff.z); sun.target.position.set(tx, ty, tz); }
  try { dryCabin(); } catch (e) { if (!W.dryFail) { W.dryFail = 1; console.warn('[overpass] dry cabin:', e); } }
  try { updateWater(dt, { sun, hemi, skyTop: skyMat.uniforms.top.value, skyBottom: skyMat.uniforms.bottom.value, calm: S.quality !== 'high' }); } catch (e) { if (!W.waterFail) { W.waterFail = true; console.error('[overpass] water animation disabled:', e); } }
  if (mode !== 'world') ground.position.set(Math.round(fx / 100) * 100, -0.02, Math.round(fz / 100) * 100);
  try { // blue nitrous flames + speed lines while actually driving
    const driving = (mode === 'world' && !W.spawning) || (mode === 'story' && !!level), live = driving && !paused && !(mode === 'world' && W.sink);
    try { switchStep(dt); } catch (e) { if (!W.swFail) { W.swFail = true; console.warn('[overpass] switches:', e); } }
    try { roadsideStep(dt); } catch (e) { if (!W.rsFail) { W.rsFail = 1; console.warn('[overpass] roadside:', e); } }
    try { weaponStep(dt, live); updateBlicks(); } catch (e) { if (!W.wpnFail) { W.wpnFail = true; console.error('[overpass] weapons off:', e); } }
    if (live) { nitroFx.update(dt, player, true); speedFx.update(dt, toUnits(player.speed), player.boosting); }
    else { nitroFx.hide(); speedFx.hide(); }
    try { if (grass._q !== S.quality) { grass._q = S.quality; grass.setQuality(S.quality); } grass.update(dt, player.x, player.z, mode === 'world' && !W.spawning && !world.mw); } catch (e) { }
    try { if (storyGrass) { if (storyGrass._q !== S.quality) { storyGrass._q = S.quality; storyGrass.setQuality(S.quality); } storyGrass.update(dt, player.x, player.z, mode !== 'world' && !!track && !!storyGrass.on); } updateLava(dt); } catch (e) { }
    try { skyRings.update(live ? dt : 0, player, flyOn() && !W.spawning, (x, z) => world.heightAt(x, z), ringHit); } catch (e) { }
    try { waterRings.update(live ? dt : 0, player, mode === 'world' && !W.spawning && waterOK() && !player.fly, waterRingHit); } catch (e) { }
    try { if (boats._q !== S.quality) { boats._q = S.quality; boats.setQuality(S.quality); } boats.setNight(W.nightK || 0); boats.setLight(waterAmbient()); boats.update(live ? dt : 0, player.x, player.z, mode === 'world' && !W.spawning && !world.frozen); } catch (e) { if (!W.boatFail) { W.boatFail = true; console.error('[overpass] boats off:', e); } }
    try { if (scrapbook && mode === 'world' && !W.spawning) { const [la, lo] = world.unproj(player.x, player.z); scrapbook.tick(la, lo); const cc = scrapbook.here && scrapbook.here.cc; if (cc) W.lht = LHT.has(cc); } } catch { }
    try { if (balloons) { if (balloons._q !== S.quality) { balloons._q = S.quality; balloons.setQuality(S.quality); } balloons.update(live ? dt : 0, { x: player.x, y: player.y, z: player.z, yaw: player.yaw, fly: !!player.fly }, mode === 'world' && !W.spawning); } } catch (e) { if (!W.balFail) { W.balFail = true; console.error('[overpass] balloons off:', e); } }
    world.treeMax = S.quality === 'low' ? 1300 : 3200; world.treeFill = S.trees !== 'real'; if (winds) winds.mode = S.winds || 'all';
    try { if (skyPlanes) skyPlanes.update(live ? dt : 0, { x: player.x, z: player.z }, camera, mode === 'world' && !W.spawning && !modelWorld && !S.livePlanes && !S.npcPlanes); } catch (e) { if (!W.skyFail) { W.skyFail = true; console.error('[overpass] sky planes:', e); } }
    try { if (planes) { const [la, lo] = world.unproj(player.x, player.z); planes.update(live ? dt : 0, { x: player.x, z: player.z, lat: la, lon: lo, ground: world.heightAt(player.x, player.z), cx: camera.position.x, cy: camera.position.y, cz: camera.position.z }, mode === 'world' && !W.spawning && (!!S.livePlanes || !!S.npcPlanes)); } } catch (e) { if (!W.planeFail) { W.planeFail = true; console.error('[overpass] live planes off:', e); } }
    try { const dh = deer && deer.update(live ? dt : 0, player, mode === 'world' && !W.spawning && !player.fly, camera); if (dh) deerHit(dh); } catch (e) { if (!W.deerFail) { W.deerFail = true; console.error('[overpass] deer off:', e); } }
    try { seaScan(live ? dt : 0); } catch (e) { if (!W.seaFail) { W.seaFail = true; console.error('[overpass] sea carriers:', e); } }
    // No Federation: everything of theirs leaves the map (progress stays saved); turning it back on brings this town's carrier back
    if (fed && !!S.noFed !== !!W.fedOffWas) { W.fedOffWas = !!S.noFed; try { if (S.noFed) fed.clear(); else if (mode === 'world' && scrapbook && scrapbook.here) fed.setTown(scrapbook.here); } catch { } }
    try { if (fed && !S.noFed) { const on = mode === 'world' && !W.spawning && !modelWorld; const armed = !!myWeapon(); const inGarage = !!(garage && (garage.shop || garage.insideId)); fed.update(live ? dt : 0, { show: on && !inGarage, hostile: on && armed && !invincible() && !W.wreck, diving: !!W.dive, onWater: !!W.onWater, safe: !armed || invincible() || !!W.wreck });
      if (on && live) { const sp = fed.collide(player); if (sp > 0 && (W.fedBumpT || 0) < performance.now()) { W.fedBumpT = performance.now() + 700; Audio.thud && Audio.thud(Math.min(1, sp / 30)); camShake = Math.max(camShake, Math.min(0.5, sp / 60)); if (sp > 14) hurt(Math.min(35, sp * 0.5)); } } } } catch (e) { if (!W.fedFail) { W.fedFail = true; console.error('[overpass] federation:', e); } }
    try { const on = mode === 'world' && !W.spawning, bh = birds && birds.update(live ? dt : 0, player, on, camera); if (bh) for (const h of bh) birdHit(h); } catch (e) { if (!W.birdFail) { W.birdFail = true; console.error('[overpass] birds off:', e); } }
    try { if (winds) { winds.update(live ? dt : 0, camera); if (live && mode === 'world' && !W.spawning && !W.dive) { const sp = winds.collide(player); if (sp > 2 && (W.windBumpT || 0) < performance.now()) { W.windBumpT = performance.now() + 500; camShake = Math.max(camShake, Math.min(0.45, sp / 60)); if (sp > 14) hurt(Math.min(30, sp * 0.45)); } } } } catch (e) { if (!W.windFail) { W.windFail = true; console.error('[overpass] windmills:', e); } }
    try { if (mail) mail.update(live ? dt : 0, player, mode === 'world' && !W.spawning && !player.fly && !W.dive, camera); } catch (e) { if (!W.mailFail) { W.mailFail = true; console.error('[overpass] mailboxes:', e); } }
    try { const on = mode === 'world' && !W.spawning && !player.fly && !W.dive, sh = squirrels && squirrels.update(live ? dt : 0, player, on, camera); if (sh) for (const h of sh) squirrelHit(h); } catch (e) { if (!W.sqFail) { W.sqFail = true; console.error('[overpass] squirrels off:', e); } }
    try { if (seaLife) { let lat = NaN; try { lat = world.unproj(player.x, player.z)[0]; } catch { } const ev = seaLife.update(live ? dt : 0, { P: player, on: mode === 'world' && !W.spawning && (!world.frozen || !!W.dive), cam: camera, lat, diving: !!W.dive }); if (ev) for (const e of ev) seaEvent(e); } } catch (e) { if (!W.seaFail) { W.seaFail = true; console.error('[overpass] sea life off:', e); } }
    try { if (buoys._q !== S.quality) { buoys._q = S.quality; buoys.setQuality(S.quality); } buoys.setNight(W.nightK || 0); buoys.update(live ? dt : 0, player, mode === 'world' && !W.spawning && !world.frozen, !!W.onWater && !player.fly); } catch (e) { if (!W.buoyFail) { W.buoyFail = true; console.error('[overpass] buoys off:', e); } }
  } catch (e) { if (!W.fxFail) { W.fxFail = true; console.error('[overpass] nitro/speed effects disabled:', e); } }
  try { clouds.on = S.clouds; clouds.overcast = weather && mode === 'world' ? weather.cur.cloud : 0; clouds.update(dt, camera, mode === 'world' && tileReadyAt(player.x, player.z) ? world.heightAt(player.x, player.z) : 0); } catch (e) { if (!W.cloudFail) { W.cloudFail = true; console.error('[overpass] clouds disabled:', e); } } // clouds sit at real altitudes above the land under you
  if (flyClouds) try { // the low layer (1,000 ft): fly into one and the world goes white around you
    flyClouds.on = S.clouds && S.flyClouds && mode === 'world' && !W.spawning;
    flyClouds.setColors(clouds.base, fogBase.c);
    flyClouds.update(dt, camera, (x, z) => world.heightAt(x, z), (x, z) => tileReadyAt(x, z), weather && mode === 'world' ? weather.cur.cloud : 0);
    const k = flyClouds.on ? flyClouds.inside : 0;
    // a white-out shell around the camera (big enough to hold your car in the chase views, so it stays visible)
    if (!W.cloudShell) { W.cloudShell = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.BackSide, transparent: true, depthWrite: false, fog: false, opacity: 0 })); W.cloudShell.renderOrder = 50; W.cloudShell.frustumCulled = false; scene.add(W.cloudShell); }
    { const sh = W.cloudShell; sh.visible = k > 0.01 && !W.dive; if (sh.visible) { camera.getWorldPosition(sh.position); const cd = sh.position.distanceTo(player.mesh ? player.mesh.getWorldPosition(_cloudV) : sh.position); sh.scale.setScalar(Math.max(2.2, cd + 3)); sh.material.color.copy(clouds.base).multiplyScalar(0.95); sh.material.opacity = Math.min(0.93, k * 1.05); } }
    if (k > 0.01 && !W.dive) { _cloudFog.copy(clouds.base).multiplyScalar(0.92); scene.fog.color.copy(fogBase.c).lerp(_cloudFog, k); scene.fog.near = fogBase.n + (0.5 - fogBase.n) * k; scene.fog.far = fogBase.f + (28 - fogBase.f) * Math.pow(k, 0.7); renderer.setClearColor(scene.fog.color); W.cloudFog = true; }
    else if (W.cloudFog) { W.cloudFog = false; scene.fog.color.copy(fogBase.c); scene.fog.near = fogBase.n; scene.fog.far = fogBase.f; renderer.setClearColor(fogBase.c); }
  } catch (e) { if (!W.fcFail) { W.fcFail = 1; console.warn('[overpass] low clouds:', e); } }
  try { mirrorStep(dt); } catch (e) { if (!W.mirFail) { W.mirFail = 1; console.warn('[overpass] mirror:', e); } }
  try { lens && lens.update(Math.min(dt, 0.1)); } catch { }
  try { waterPointsStep(Math.min(dt, 0.1)); } catch (e) { if (!W.wpFail) { W.wpFail = 1; console.warn('[overpass] water points:', e); } }
  try { phoneStep(Math.min(dt, 0.1)); } catch (e) { if (!W.phFail2) { W.phFail2 = 1; console.warn('[overpass] phone:', e); } }
  try { iceCut && iceCut.update(paused ? 0 : Math.min(dt, 0.1)); } catch (e) { if (!W.cutFail) { W.cutFail = 1; console.warn('[overpass] laser cutter:', e); } }
  try { underwaterStep(dt); } catch (e) { if (!W.uwsFail) { W.uwsFail = 1; console.warn('[overpass] underwater step:', e); } }
  try { seaMineStep(dt); } catch (e) { if (!W.minesFail) { W.minesFail = 1; console.warn('[overpass] sea mines:', e); } }
  // live reflections on the cars (Pretty graphics): one cube face of the surroundings per frame
  try {
    const live = probe && S.quality === 'high' && !renderer.xr.isPresenting && (mode === 'world' || mode === 'story') && !W.spawning;
    if (live) { _probeP.set(player.x, (player.y || 0) + 1.2, player.z); probe.update(scene, _probeP, [player.mesh, cockpit && cockpit.group]); }
    const want = live && probe.ready ? probe.texture : staticEnv;
    if (want && W.envTex !== want) { W.envTex = want; setCarEnv(want); }
  } catch (e) { console.warn('[overpass] live reflections off:', e); probe = null; if (staticEnv) { W.envTex = staticEnv; setCarEnv(staticEnv); } }
  // the visual filter (Settings): bloom, filmic grading, sharpening, vignette and grain. Not in VR (each eye renders itself).
  try { if (phoneVR && vr.presenting) phoneVR.renderView(scene); } catch (e) { if (!W.phFail3) { W.phFail3 = 1; console.warn('[overpass] phone camera:', e); } }
  // Carcohol: the drink wears off over a minute or so; the swaying needs the visual filter, so it's switched on while it lasts
  if (W.drunk > 0) W.drunk = Math.max(0, W.drunk - dt); const drunkK = Math.min(1, (W.drunk || 0) / 20);
  const styled = S.style && S.style !== 'normal' && STYLES.some(x => x[0] === S.style);
  const look = styled ? S.style : W.photo ? W.photo.fx : (drunkK > 0 && S.fx === 'off' ? 'cinematic' : S.fx);
  if (post) post.drunk = mode === 'menu' ? 0 : drunkK;
  if (post && look !== 'off' && !renderer.xr.isPresenting) {
    try {
      post.blur += ((mode === 'menu' ? 0 : W.blur || 0) - post.blur) * Math.min(1, dt * 5);
      // god rays: where the sun sits on screen, faded at night, behind clouds and toward the screen edges
      // (at night in World Drive: moon rays, fainter and cool blue, from the moon itself)
      const nk = W.nightK || 0, dth = daynight && daynight.th, moonOn = mode === 'world' && nk > 0.5 && dth && dth.moonDir;
      if (moonOn) _sunP.copy(dth.moonDir); else _sunP.copy(sunOff).normalize(); const up = _sunP.y; _sunP.multiplyScalar(moonOn ? 1700 : 2000).add(camera.position).project(camera);
      const cloudK = 1 - 0.85 * (weather && mode === 'world' ? weather.cur.cloud : 0);
      const day = moonOn ? smoothK(0.5, 0.9, nk) * 0.8 * Math.max(0, Math.min(1, up * 4)) * cloudK : (1 - nk) * Math.max(0, Math.min(1, up * 3)) * (track && track.theme && track.theme.night && mode === 'story' ? 0 : 1) * cloudK;
      if (post.sun.col) { if (moonOn) post.sun.col.setRGB(0.62, 0.76, 1.0); else post.sun.col.setRGB(1.0, 0.86, 0.62); } post.sun.thr = moonOn ? 0.42 : 0.62; post.sun.mul = moonOn ? 1.9 : 1;
      const edge = _sunP.z < 1 ? Math.max(0, 1 - Math.max(0, Math.max(Math.abs(_sunP.x), Math.abs(_sunP.y)) - 0.85) / 0.6) : 0;
      const kk = S.quality === 'low' ? 0 : day * edge; post.sun.k += (kk - post.sun.k) * Math.min(1, dt * 3); post.sun.x = (_sunP.x + 1) / 2; post.sun.y = (_sunP.y + 1) / 2;
      post.render(scene, camera, look, S.quality === 'low' && !W.photo, dt);
    }
    catch (e) { console.error('[overpass] visual filter off:', e); post = null; renderer.setRenderTarget(null); renderer.render(scene, camera); }
  } else renderer.render(scene, camera);
  if (W.photoSnap) { W.photoSnap = false; photoSave(); } // straight after drawing, while the picture is still in the canvas
  // the phone's camera on a screen: copy the fresh picture into its viewfinder, or take the photo
  if (phoneOS && !vr.presenting) {
    if (W.phoneSnap) { const cb = W.phoneSnap; W.phoneSnap = null; try { cb(canvas.toDataURL('image/jpeg', 0.85)); } catch { cb(null); } }
    if (phoneScr && phoneScr.open_ && phoneOS.viewRect) { W.phPrevT = (W.phPrevT || 0) + 1; if (W.phPrevT % 2 === 0) phoneOS.preview(canvas); }
  }
}
let post = null; try { post = new Post(renderer); } catch (e) { console.warn('[overpass] visual filter unavailable:', e); }
let probe = null; const _probeP = new THREE.Vector3(), _sunP = new THREE.Vector3(); try { probe = new EnvProbe(renderer, 128); } catch (e) { console.warn('[overpass] live reflections unavailable:', e); }
BS('93 the working rear-view mirror');
// ---------- the working rear-view mirror: a small camera renders what's behind you into the mirror glass ----------
let mirrorRT = null, mirrorCam = null;
function mirrorInit() { // made on first use; mirrored left to right like a real mirror
  mirrorRT = new THREE.WebGLRenderTarget(384, 104); mirrorCam = new THREE.PerspectiveCamera(26, 0.25 / 0.068, 2.4, 420);
  mirrorRT.texture.wrapS = THREE.RepeatWrapping; mirrorRT.texture.repeat.set(-1, 1); mirrorRT.texture.offset.set(1, 0);
}
const _mP = new THREE.Vector3(), _mN = new THREE.Vector3(), _mE = new THREE.Vector3(), _mD = new THREE.Vector3(), _mH = new THREE.Vector3();
W.mirAdj = (() => { try { const v = JSON.parse(localStorage.getItem('osm.mirror.adj') || 'null'); if (v && isFinite(v.yaw) && isFinite(v.pitch)) return v; } catch { } return { yaw: 0, pitch: 0 }; })();
function mirrorStep(dt) {
  const k = ride?.riding ? ride.ck : cockpit, M = k && k.mirror; if (!M) return;
  const glass = M.userData.glass, show = S.mirror !== false && (cockpitView() || (ride?.riding && vr.presenting)) && (mode === 'world' || mode === 'story') && !paused;
  // grab the mirror (grip / fist near it) to angle it
  if (vr.presenting) for (const h of vr.hands || []) {
    if (!h.src) continue; const sq = vr.squeezing(h); vr.palmPos ? vr.palmPos(h, _mH) : h.grip.getWorldPosition(_mH);
    if (sq && !h.mir && !h.grabbed && !h.stick && !h.phone) { M.getWorldPosition(_mP); if (_mH.distanceTo(_mP) < 0.13) { M.parent.worldToLocal(_mH); h.mir = { x: _mH.x, y: _mH.y, yaw: W.mirAdj.yaw, pitch: W.mirAdj.pitch }; try { vr.pulse(0.4, 30); } catch { } } }
    if (!sq && h.mir) { h.mir = null; try { localStorage.setItem('osm.mirror.adj', JSON.stringify(W.mirAdj)); } catch { } }
    if (h.mir) { M.parent.worldToLocal(_mH); W.mirAdj.yaw = Math.max(-0.6, Math.min(0.6, h.mir.yaw - (_mH.x - h.mir.x) * 5)); W.mirAdj.pitch = Math.max(-0.45, Math.min(0.45, h.mir.pitch + (_mH.y - h.mir.y) * 5)); }
  }
  M.rotation.set(W.mirAdj.pitch, W.mirAdj.yaw, 0, 'YXZ');
  if (!show) { if (glass.material.map) { glass.material.map = null; glass.material.color.set('#9fb6cc'); glass.material.needsUpdate = true; } return; }
  if (!mirrorRT) mirrorInit();
  if (glass.material.map !== mirrorRT.texture) { glass.material.map = mirrorRT.texture; glass.material.color.set('#ffffff'); glass.material.toneMapped = true; glass.material.needsUpdate = true; }
  W.mirT = (W.mirT || 0) + 1; if (W.mirT % (S.quality === 'low' || vr.presenting ? 3 : 2)) return; // every 2nd (or 3rd) frame is plenty
  // look where the driver's eye reflects off the glass
  glass.getWorldPosition(_mP); glass.getWorldDirection(_mN); camera.getWorldPosition(_mE);
  _mD.subVectors(_mP, _mE).normalize(); _mD.addScaledVector(_mN, -2 * _mD.dot(_mN));
  mirrorCam.position.copy(_mP); mirrorCam.up.set(0, 1, 0); mirrorCam.lookAt(_mP.x + _mD.x, _mP.y + _mD.y, _mP.z + _mD.z);
  mirrorCam.far = Math.min(420, (vdEff || 400) * 0.7); mirrorCam.updateProjectionMatrix(); mirrorCam.updateMatrixWorld();
  const xr = renderer.xr.enabled, su = renderer.shadowMap.autoUpdate, prev = renderer.getRenderTarget();
  glass.visible = false; renderer.xr.enabled = false; renderer.shadowMap.autoUpdate = false;
  try { renderer.setRenderTarget(mirrorRT); renderer.clear(); renderer.render(scene, mirrorCam); }
  finally { renderer.setRenderTarget(prev); renderer.xr.enabled = xr; renderer.shadowMap.autoUpdate = su; glass.visible = true; }
}

BS('94 floating points on the water');
// ---------- floating points on the water: while you're on the water, glowing rings bob up nearby to collect ----------
const WATER_PTS = { list: [], t: 4, geo: null, mat: null };
function makeSprite(text, col) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 96; const x = c.getContext('2d');
  x.font = '900 64px system-ui, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 10; x.strokeStyle = 'rgba(60,30,0,.85)'; x.strokeText(text, 128, 50); x.fillStyle = col; x.fillText(text, 128, 50);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
}
function waterPointsStep(dt) {
  const P = WATER_PTS, on = mode === 'world' && W.onWater && !W.dive && !W.spawning && !paused;
  if (!P.geo) { P.geo = new THREE.TorusGeometry(1.1, 0.22, 10, 28); P.mat = new THREE.MeshStandardMaterial({ color: '#ffd23a', emissive: '#ff9a00', emissiveIntensity: 0.9, metalness: 0.6, roughness: 0.25 }); }
  if (on && (P.t -= dt) <= 0 && P.list.length < 4) {
    P.t = 7 + Math.random() * 7;
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * 6.283, r = 35 + Math.random() * 70, x = player.x + Math.sin(a) * r, z = player.z + Math.cos(a) * r;
      let ok = false; try { ok = world.water && world.water.inside(x, z) && world.inWater(x, z) && world.waterDepth(x, z) > 1; } catch { }
      if (!ok) continue;
      // the same gold spinning orb and halo as the points on the road
      const m = new THREE.Group(), ring = new THREE.Mesh(orbGeo, orbMat); m.add(ring); m.add(new THREE.Mesh(ringGeo, ringMat));
      const big = Math.random() < 0.2, pts = big ? 250 : 75; if (big) m.scale.setScalar(1.4);
      m.position.set(x, world.heightAt(x, z) + 0.9, z); scene.add(m); P.list.push({ m, ring, x, z, pts, t: 0, rip: 0 }); break;
    }
  }
  for (let i = P.list.length - 1; i >= 0; i--) {
    const o = P.list[i]; o.t += dt; const wy = world.heightAt(o.x, o.z) - 0.25;
    o.m.position.y = wy + 1.6 + Math.sin(o.t * 2 + 1) * 0.3; o.m.rotation.y += dt * 1.6;
    if ((o.rip -= dt) <= 0) { o.rip = 0.7; try { wake.idle(o.x, wy, o.z, false); } catch { } }
    const d = Math.hypot(o.x - player.x, o.z - player.z);
    if (on && d < 4.5 && Math.abs((player.y || 0) - wy) < 4) { player.boost = Math.min(1, player.boost + 0.2); hudMsg('WATER BONUS · NITROUS', 1100); try { Audio.chime(5); wake.ring(o.x, wy, o.z, 0.5); spray.bigSplash({ x: o.x, z: o.z, vx: 0, vz: 0 }, wy, 0.25); } catch { } scene.remove(o.m); P.list.splice(i, 1); continue; }
    if (o.t > 70 || d > 400 || mode !== 'world') { scene.remove(o.m); P.list.splice(i, 1); }
  }
}
// nearest Store 32 / Blick's: one already loaded nearby, or ask OpenStreetMap for the closest within 80 km
const SHOP_Q = {
  store32: (la, lo, r) => `nwr["shop"]["name"~"Price Chopper|Market 32",i](around:${r},${la},${lo});nwr["shop"]["brand"~"Price Chopper|Market 32",i](around:${r},${la},${lo});`,
  blicks: (la, lo, r) => `nwr["brand:wikidata"="Q5272601"](around:${r},${la},${lo});nwr["shop"]["name"~"Dick'?s Sporting",i](around:${r},${la},${lo});`,
};
const SHOP_NAME = { store32: 'Store 32', blicks: "Blick's Shooting Goods" };
async function routeToShop(kind) {
  if (mode !== 'world') return 'Only in World Drive';
  let b = null, bd = 1e9; for (const p of world.pois || []) { if (p.kind !== kind) continue; const d = Math.hypot(p.x - player.x, p.z - player.z); if (d < bd) { bd = d; b = p; } }
  if (b) { setGps(world.unproj(b.x, b.z), SHOP_NAME[kind]); return `Route set to ${SHOP_NAME[kind]} · ${bd < 1000 ? Math.round(bd) + ' m' : (bd / 1000).toFixed(1) + ' km'}`; }
  hudMsg(`GPS · LOOKING FOR ${SHOP_NAME[kind].toUpperCase()}`, 1400);
  const [la, lo] = world.unproj(player.x, player.z), q = `[out:json][timeout:20];(${SHOP_Q[kind](la.toFixed(5), lo.toFixed(5), 80000)});out center 30;`;
  for (const url of ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']) {
    try {
      const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 15000);
      const r = await fetch(url, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, signal: ac.signal }); clearTimeout(tm);
      if (!r.ok) continue; const j = await r.json(); let best = null, bk = 1e9;
      for (const el of j.elements || []) { const a = el.lat ?? el.center?.lat, o = el.lon ?? el.center?.lon; if (!isFinite(a)) continue; const d = Math.hypot(a - la, (o - lo) * Math.cos(la * Math.PI / 180)) * 111; if (d < bk) { bk = d; best = [a, o]; } }
      if (!best) { hudMsg(`NO ${SHOP_NAME[kind].toUpperCase()} WITHIN 80 KM`, 1800); return `No ${SHOP_NAME[kind]} within 80 km`; }
      setGps(best, SHOP_NAME[kind]); return `Route set to ${SHOP_NAME[kind]} · ${bk.toFixed(1)} km`;
    } catch { }
  }
  hudMsg('GPS · NO SIGNAL', 1400); return "Couldn't search right now";
}
BS('95 the phone');
// ---------- the phone (phone.js): an OS on a canvas, popped up on screens, a real handset in VR ----------
const BONUS_KEY = 'osm.bank.bonus', BONUS = 250;
const phoneApi = {
  stash: () => stashInfo(), stashOp: o => stashOp(o),
  vr: () => !!vr.presenting,
  // the keypad: dialling a number. The developer's number pays out (into your CashYou account); anything else doesn't connect.
  dialNumber: d => {
    const n = String(d || '').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
    if (n === '8023242575') { bankPts += 10000; saveBank(); try { Audio.chime(10); } catch { } setTimeout(() => { try { phoneOS.notify("Developer has CashYou'd $10,000", true); } catch { } }, 400); return 'Developer · connected'; }
    if (n === '911') return 'Emergency services: stay where you are';
    return 'The number you have dialled is not in service';
  },
  sound: k => { try { if (k === 'ring') Audio.ping && Audio.ping(0.7); else if (k === 'win') Audio.chime(6); else if (k === 'shutter') Audio.scratch ? Audio.click() : Audio.click(); else Audio.click(); } catch { } },
  net: () => ({ active: !!net.active, role: net.role, code: net.code, count: net.count }),
  chat: m => { try { net.chat(m); } catch { } },
  dm: (id, text) => { try { net.sendTo(id, { k: 'dm', text: String(text).slice(0, 120), n: S.name }); } catch { } },
  // the Phone app's ride buttons, same rules as the Multiplayer tab
  rideState: id => {
    const R = ride, pl = net.players.get(id); if (!R || !pl) return { note: '' };
    if (R.incoming.some(q => q.from === id)) return { note: 'Wants to ride with you', acts: [{ label: 'Accept', act: 'accept' }, { label: 'Decline', act: 'decline', col: '#555d70' }] };
    if (R.pax.has(id)) return { note: 'Riding in your car', acts: [{ label: 'Kick from car', act: 'kick', col: '#c0392b', wide: true }] };
    if (R.riding && R.riding.id === id) return { note: "You're in their car", acts: [{ label: 'Get out', act: 'exit', col: '#c0392b' }] };
    if (R.pending && R.pending.to === id) return { note: 'Waiting for an answer…', acts: [{ label: 'Cancel', act: 'cancel', col: '#555d70' }] };
    if (vr.presenting) return { note: 'Ride requests work outside VR for now' };
    if (R.riding) return { note: 'Get out of this car first' };
    if (R.pax.size) return { note: 'You have passengers' };
    if (R.pending) return { note: 'Waiting on another request' };
    if (pl.rd) return { note: 'A passenger in another car' };
    if (capacity(pl.model) === 0) return { note: 'Single-seat car, no passenger seat' };
    return { acts: [{ label: 'Request ride', act: 'ask', wide: true }] };
  },
  rideAct: (id, act) => { try { const R = ride; ({ accept: () => R.accept(id), decline: () => R.decline(id), kick: () => R.kick(id), exit: () => R.exit(), cancel: () => R.cancel(), ask: () => R.request(id) })[act]?.(); } catch (e) { console.warn('[phone] ride', e); } },
  fedList: () => { const out = []; try { for (const f of fed && !S.noFed ? fed.dots() : []) { const dx = f.x - player.x, dz = f.z - player.z; out.push({ kind: f.kind || 'carrier', d: Math.hypot(dx, dz), rel: -(Math.atan2(dx, dz) - player.yaw), hp: f.hp, dead: !!f.dead, shield: !!f.shield }); } } catch { } return out; },
  pickImage: () => new Promise(res => {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
    inp.onchange = () => { const f = inp.files && inp.files[0]; if (!f) return res(null); const url = URL.createObjectURL(f), im = new Image();
      im.onload = () => { const c = document.createElement('canvas'); c.width = 540; c.height = 1046; const x = c.getContext('2d'), s2 = Math.max(540 / im.naturalWidth, 1046 / im.naturalHeight), w = im.naturalWidth * s2, h = im.naturalHeight * s2; x.drawImage(im, (540 - w) / 2, (1046 - h) / 2, w, h); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.85)); };
      im.onerror = () => { URL.revokeObjectURL(url); toast("Couldn't read that picture"); res(null); }; im.src = url; };
    inp.click();
  }),
  loadWall: () => idbGet('phonewall').then(v => (v && v.data) || null).catch(() => null),
  storeWall: d => { try { idbSet('phonewall', d ? { data: d } : { data: null }); } catch { } },
  players: () => { const out = []; try { for (const [id, p] of net.players) { if (id === net.myId || p.lat == null) continue; const [x, z] = world.proj(p.lat, p.lon); out.push({ id, name: p.name || 'Driver', lat: p.lat, lon: p.lon, d: Math.hypot(x - player.x, z - player.z) }); } } catch { } return out.sort((a, b) => a.d - b.d); },
  callPlayer: p => { if (mode !== 'world') return 'Only in World Drive'; setGps([p.lat, p.lon], p.name); try { net.chat(`📞 ${S.name} is on the way to you`); } catch { } return 'Route set to ' + p.name; },
  roadside: () => callRoadside(), songs: songs,
  drink: (name, cost = 50) => { if (wallet() < cost) return `A ${name} costs ${cost} points. You have ${wallet() | 0}.`; pay(cost); W.drunk = Math.min(180, (W.drunk || 0) + 45); Audio.chime(3); hudMsg(`${name.toUpperCase()} · −${cost}`, 1600); return `Cheers! The ${name} kicks in… whoa.`; },
  soberIn: () => Math.ceil(W.drunk || 0),
  addPoints: n => { W.score = Math.max(0, W.score + n); }, musicVol: () => S.musicVol, setMusicVol: v => setMusicVol(v),
  tow: () => { if (mode !== 'world' && mode !== 'story') return 'No signal'; resetCar(); return 'Back on your wheels!'; },
  carrier: () => { try { let b = null; for (const f of fed && !S.noFed ? fed.dots() : []) { if (f.kind !== 'carrier' || f.dead) continue; const d = Math.hypot(f.x - player.x, f.z - player.z); if (!b || d < b.d) b = { d, x: f.x, z: f.z }; } if (b && fed.town) b.name = fed.town.name; return b; } catch { return null; } },
  hotline: () => { const c = phoneApi.carrier(); if (!c) return 'No Federation here. Nice!';
    try { const g = fed.nextGen(player.x, player.z); if (g) { if (mode === 'world') setGps(world.unproj(g.x, g.z), 'Shield generator'); return 'Carrier is shielded · generator ' + (g.d < 1000 ? Math.round(g.d) + ' m' : (g.d / 1000).toFixed(1) + ' km') + ' away: route set'; } } catch { } if (mode === 'world') setGps(world.unproj(c.x, c.z), 'Federation carrier'); return 'Carrier ' + (c.d < 1000 ? Math.round(c.d) + ' m' : (c.d / 1000).toFixed(1) + ' km') + ' away: route set'; },
  routeCarrier: () => { const r = phoneApi.hotline(); hudMsg(r.toUpperCase(), 1500); },
  store32: () => { routeToShop('store32').then(m => phoneOS && phoneOS.notify(m, false)); return 'Finding the nearest Store 32…'; },
  blicks: () => { routeToShop('blicks').then(m => phoneOS && phoneOS.notify(m, false)); return "Finding the nearest Blick's…"; },
  teleport: (lat, lon, name) => { if (mode !== 'world') { toast('Travel works in World Drive'); return; } teleport(lat, lon, name); },
  tpCost: () => S.teleportCost ? TELEPORT_COST : 0,
  score: () => wallet(), cash: () => Math.floor(W.score || 0), atAtm: () => atmCanWithdraw(),
  handWeapons: () => (WPN.HAND_WEAPONS || []).filter(w => !w.loot).map(w => ({ id: w.id, name: w.name, price: w.price, desc: w.desc, icon: WICON[w.id] || '🔫', own: pack.own.includes(w.id), coming: mailOrders.list.some(o => o.id === w.id) })),
  orderHand: id => orderToMailbox(id), hasMailbox: () => !!(garage && garage.hasMailbox()),
  settings: () => [
    { name: 'Music', value: S.music ? 'On' : 'Off', btn: S.music ? 'Turn off' : 'Turn on', fn: () => { S.music = !S.music; Audio.init(); Audio.setMusic && Audio.setMusic(S.music); renderSettings(); } },
    { name: 'Units', value: S.units === 'kmh' ? 'km/h' : 'mph', btn: 'Switch', fn: () => { S.units = S.units === 'kmh' ? 'mph' : 'kmh'; renderSettings(); } },
    { name: 'Rear-view mirror', value: S.mirror !== false ? 'Working' : 'Off', btn: S.mirror !== false ? 'Turn off' : 'Turn on', fn: () => { S.mirror = S.mirror === false; renderSettings(); } },
    ...(vr.presenting ? [
      { name: 'VR draw distance', value: S.units === 'kmh' ? `${S.vrDist} m` : `${Math.round(S.vrDist * 3.281 / 10) * 10} ft`, btn: 'Change', fn: () => { const L = [300, 450, 600, 700, 850, 1000, 1200, 1400]; S.vrDist = L[(L.findIndex(v => v >= S.vrDist) + 1) % L.length]; saveRes(); world.setViewDist(viewCap()); vdEff = Math.min(S.vrDist, S.viewDist); renderSettings(); } },
      { name: 'VR resolution', value: `${Math.round(S.vrRes * 100)}% (next time you enter VR)`, btn: 'Change', fn: () => { const L = [0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.2]; S.vrRes = L[(L.findIndex(v => v >= S.vrRes - 0.01) + 1) % L.length]; saveRes(); renderSettings(); } },
    ] : [{ name: 'Camera', value: ['Chase', 'Far', 'Hood', 'Cockpit'][S.cam], btn: 'Switch', fn: () => { S.cam = (S.cam + 1) % 4; renderSettings(); } }, { name: 'All settings', value: 'Graphics, sound, controls…', btn: 'Open', fn: () => { phoneScr && phoneScr.close(); openPause('settings'); } }]),
  ],
  host: () => { if (mode !== 'world') { toast('Host from World Drive'); return; } const st = { textContent: '', className: '' }; doHost(st, false).then(() => phoneOS.notify(net.active ? 'You are hosting: code ' + net.code : st.textContent)); },
  join: code => { const st = { textContent: '', className: '' }; phoneOS.notify('Joining ' + code + '…'); doJoin(code, st).then(() => phoneOS.notify(net.active ? 'Joined ' + code : st.textContent)); },
  leave: () => { try { net.leave(); updateMpBadge(); phoneOS.notify('You left the game'); } catch { } },
  lobby: () => { if (!phoneApi._lob) { phoneApi._lob = true; lobby.start(); } return lobby.list || []; },
  stats: () => { let town = ''; try { town = scrapbook && scrapbook.here && scrapbook.here.name || ''; } catch { } const c = phoneApi.carrier(); return { score: Math.floor(W.score || 0), liberated: fed ? fed.count : 0, cities: scrapbook ? scrapbook.count : 0, town, fed: c ? `Carrier · ${c.d < 1000 ? Math.round(c.d) + ' m' : (c.d / 1000).toFixed(1) + ' km'}` : '' }; },
  openLog: () => { phoneScr && phoneScr.close(); fed && fed.open(); },
  wic: () => { const bc = foot && blicksCounter();
    if (bc) return { title: "Blick's", color: '#ff5a1f', logo: 'B', logoCol: '#1a1a1a', shop: true, where: 'till', score: Math.floor(W.score || 0), bag: 0, pending: 0, serving: false,
      menu: (WPN.HAND_WEAPONS || []).filter(w => !w.loot || pack.own.includes(w.id)).map(w => ({ id: w.id, name: w.name, price: w.price, icon: WICON[w.id] || '🔫', own: pack.own.includes(w.id), on: pack.eq === w.id, desc: pack.own.includes(w.id) ? (pack.eq === w.id ? 'In your hand · tap to put away' : 'Yours · tap to hold') : w.desc })) };
    const o = orderSpot(), t = !o && tillSpot(), sp = !o && foot ? shopAt(foot.x, foot.z, 0.2) : null, k = sp && (sp.p.kind === 'babka' || sp.p.kind === 'fuel') ? sp.p.kind : null;
    if (sp && sp.p.kind === 'store32') return { title: 'Store 32', color: '#14305f', logo: '32', logoCol: '#ff8a1f', shop: true, where: t ? 'till' : null, score: Math.floor(wallet()), bag: (food.held ? 1 : 0) + food.bag.length, pending: 0, serving: !!food.serve,
      menu: [...SHOP_MENU, { id: 's32tix', name: 'Scratch-offs', price: Math.min(...TIERS.map(T => T.cost)), icon: '🎟️', desc: `Win up to ${Math.max(...TIERS.flatMap(T => T.prizes)).toLocaleString()} · ${myTickets.length} unscratched` }, { id: 's32case', name: 'Phone cases', price: CASE_COST, icon: '📱', desc: `12 colours · ${myCase.own.length} owned` }] };
    if (k) return { title: k === 'babka' ? 'Båbka' : 'Gas station shop', color: k === 'babka' ? '#6b3a1f' : '#1f5fa8', logo: k === 'babka' ? 'B' : '⛽', logoCol: '#f3e6cf', shop: true, where: t ? 'till' : null, score: Math.floor(W.score || 0), menu: SHOP_MENU, bag: (food.held ? 1 : 0) + food.bag.length, pending: 0, serving: !!food.serve };
    return { where: o ? o.type : null, score: Math.floor(W.score || 0), menu: WIC_MENU, bag: (food.held ? 1 : 0) + food.bag.length, pending: food.pending.length, serving: !!food.serve }; },
  wicBuy: id => wicBuy(id),
  radio: () => { if (!radio) return null; const w = radioWhere(), cur = radio.cur, sub = s => [s.place, s.tags.join(' · ')].filter(Boolean).join(' · ');
    let away = ''; if (cur && foot) { const d = Math.hypot(foot.x - player.x, foot.z - player.z); if (d > 3) away = `playing in your car · ${Math.round(d)} m away`; }
    return { cur: cur ? { id: cur.id, name: cur.name } : null, sub: cur ? (sub(cur) || 'On air') + (radio.status === 'error' ? " · not playing right now" : '') : '', sig: radio.sig, away, vol: radio.vol, scanning: radio.scanning, count: radio.list.length,
      list: radio.list.map(s => ({ id: s.id, name: s.name, sub: sub(s), dist: s.geo ? `${Math.round(radio.signal(s, w.la, w.lo) > 0 ? s.km : s.km)} km` : 'regional' })) }; },
  radioCmd: (op, arg) => { if (!radio) return; if (op === 'prev') radioTune(-1); else if (op === 'next') radioTune(1); else if (op === 'on' || op === 'off') radioTune(0); else if (op === 'scan') { radio.scanAt = null; radioScanIfNeeded(true); }
    else if (op === 'vol') { radio.vol = Math.max(0, Math.min(1, Math.round((radio.vol + arg) * 10) / 10)); S.radioVol = radio.vol; try { saveSettings(); } catch { } }
    else if (op === 'play') { const s = radio.list.find(x => x.id === arg); if (s) radio.play(s); } },
  fedStatus: () => S.noFed ? { kind: 'off' } : (fed && fed.info) || { kind: 'none', town: (scrapbook && scrapbook.here && scrapbook.here.name) || '' },
  openScrapbook: () => { phoneScr && phoneScr.close(); scrapbook && scrapbook.open(); },
  bonus: () => { let last = ''; try { last = localStorage.getItem(BONUS_KEY) || ''; } catch { } const today = new Date().toDateString(); return { ready: last !== today, amount: BONUS, when: 'tomorrow' }; },
  collectBonus: () => { if (!phoneApi.bonus().ready) return; try { localStorage.setItem(BONUS_KEY, new Date().toDateString()); } catch { } W.score += BONUS; hudMsg(`DAILY BONUS +${BONUS}`, 1600); try { Audio.chime(6); } catch { } },
  weapons: () => (WPN.WEAPONS || []).map(w => ({ id: w.id, name: w.name, price: w.price, desc: w.desc, stats: wStats(w), own: arsenal.own.includes(w.id), on: arsenal.cfg.w === w.id })), buyWeapon: id => buyWeaponOnline(id),
  watches: () => WATCHES.map(w => ({ id: w.id, name: w.name, desc: w.desc, price: w.price, style: w.style, c: myWatch.cols[w.id] ? [myWatch.cols[w.id].cs, myWatch.cols[w.id].st, myWatch.cols[w.id].dl, myWatch.cols[w.id].ac] : w.c, own: myWatch.own.includes(w.id), on: myWatch.wear === w.id, fr: myWatch.cols[w.id].fr === 'stock' ? stockFrame(w.style) : myWatch.cols[w.id].fr })), buyWatch: id => buyWatchOnline(id),
  hangers: () => HANGERS.map(h => ({ id: h.id, name: h.name, desc: h.desc, price: h.price, own: myHang.own.includes(h.id), on: myHang.on === h.id })), buyHanger: id => buyHangerOnline(id),
  frames: () => { const on = myWatch.wear && myWatch.wear !== 'custom' ? myWatch.wear : null, cur = on ? (myWatch.cols[on].fr === 'stock' ? stockFrame(watchById(on).style) : myWatch.cols[on].fr) : null; return WFRAMES.map(f => ({ id: f.id, name: f.name, desc: f.desc, price: f.price, own: myWatch.frames.includes(f.id), on: cur === f.id, wearing: on ? watchById(on).name : '' })); }, buyFrame: id => buyFrameOnline(id), takeOffWatch: () => { myWatch.wear = null; saveWatch(); try { renderGarage(); } catch { } },
  carName: () => (MODELS.find(m => m.id === S.model) || {}).name || 'your car', tickets: () => myTickets.length, banked: () => bankPts, bankOp: (op, amt) => { if (op === 'out' && !atmCanWithdraw()) { toast('💳 Withdraw cash at a CashYou ATM (or the cash machine at your garage)', 2600); return 0; } return bankOp(op, amt); },
  mini: () => document.getElementById('mini'),
  gps: () => gps.active ? `Route to ${gps.label || 'destination'}${gps.remain ? ' · ' + (gps.remain < 1000 ? Math.round(gps.remain) + ' m' : (gps.remain / 1000).toFixed(1) + ' km') : ''}` : '',
  clearGps: () => clearGps(true),
  openMap: () => { phoneScr && phoneScr.close(); if (mode === 'world' || mode === 'story') openPause('map'); },
  myLatLon: () => { if (mode !== 'world') return null; const [lat, lon] = world.unproj(player.x, player.z), [la2, lo2] = world.unproj(player.x + Math.sin(player.yaw) * 10, player.z + Math.cos(player.yaw) * 10); return { lat, lon, heading: Math.atan2((lo2 - lon) * Math.cos(lat * Math.PI / 180), la2 - lat) }; },
  routeLL: () => { if (!gps.active || !gps.pts || gps.pts.length < 2) return null; const out = [], step = Math.max(1, Math.floor(gps.pts.length / 120)); for (let i = Math.max(0, gps.idx || 0); i < gps.pts.length; i += step) out.push(world.unproj(gps.pts[i][0], gps.pts[i][1])); const L = gps.pts[gps.pts.length - 1]; out.push(world.unproj(L[0], L[1])); return out; },
  carrierLL: () => { const c = phoneApi.carrier(); if (!c) return null; const [lat, lon] = world.unproj(c.x, c.z); return { lat, lon }; },
  routeTo: (lat, lon) => { if (mode === 'world') setGps([lat, lon], 'Phone pin'); },
  capture: () => vr.presenting ? (phoneVR ? phoneVR.capture() : null) : new Promise(res => { W.phoneSnap = res; }),
  savePhoto: d => { try { const a = document.createElement('a'); a.href = d; a.download = 'overpass-phone-' + Date.now() + '.jpg'; document.body.appendChild(a); a.click(); a.remove(); toast('Photo saved'); } catch { } },
  loadPhotos: () => idbGet('phonephotos').then(v => (v && Array.isArray(v.list) ? v.list : [])).catch(() => []),
  storePhotos: list => { try { idbSet('phonephotos', { list: list.slice(0, 12) }); } catch { } },
};
const phoneOS = (() => { try { return new PhoneOS(phoneApi); } catch (e) { console.warn('[overpass] phone off:', e); return null; } })();
const phoneScr = (() => { try { return phoneOS ? new PhoneScreen(phoneOS) : null; } catch (e) { return null; } })();
const phoneVR = (() => { try { return phoneOS ? new PhoneVR(scene, phoneOS, renderer) : null; } catch (e) { console.warn('[overpass] VR phone off:', e); return null; } })();
try { applyPhoneCase(); } catch { }
$('#phoneBtn') && ($('#phoneBtn').onclick = () => { Audio.click(); phoneScr && phoneScr.toggle(); });
addEventListener('keydown', e => { if (e.code === 'Backquote' && !e.repeat && (mode === 'world' || mode === 'story') && phoneScr) { e.preventDefault(); phoneScr.toggle(); } });
function phoneStep(dt) {
  if (!phoneOS) return;
  const playing = mode === 'world' || mode === 'story';
  if (phoneScr && phoneScr.open_ && (!playing || vr.presenting)) phoneScr.close();
  const vrOn = vr.presenting && playing && !ride?.riding && !!player.mesh;
  try { if (phoneVR) phoneVR.update(dt, { vr, camera, car: player.mesh, on: vrOn }); } catch (e) { if (!W.phFail) { W.phFail = 1; console.warn('[overpass] VR phone:', e); } }
  const showing = (phoneScr && phoneScr.open_) || (vrOn && phoneVR && phoneVR.state !== 'hip');
  if (showing || (vrOn && phoneOS.dirty)) phoneOS.update(dt); else phoneOS.t += dt;
  const pb = $('#phoneBtn'); if (pb) { const on = playing && !vr.presenting; if (pb.hidden === on) pb.hidden = !on; }
}
BS('96 boot');
// ---------- boot ----------
BS('boot garage'); renderGarage(); BS('boot settings'); renderSettings(); BS('boot controls'); renderControls(); BS('boot locations'); renderLocPickers();
BS('boot quality'); applyQuality(); BS('boot menu track'); startMenu(); BS('boot loop');
// an error in one frame must never stop the game loop (three.js only asks for the next frame after this one returns)
let frameErrs = 0;
let lastDraw = 0, gfxFr = 0, gfxT0 = performance.now();
function safeFrame(now, xr) {
  // frame-rate limit (screens only): a 120 Hz phone drawing every frame runs hot; skipping to 60 or 30 keeps it cool on long drives
  if (S.fpsCap && !vr.presenting && now - lastDraw < 1000 / S.fpsCap - 3) return; lastDraw = now;
  // real frames drawn per second, for auto graphics (checked once a second of real time)
  gfxFr++; if (now - gfxT0 >= 1000) { W.realFps = gfxFr * 1000 / (now - gfxT0); gfxFr = 0; gfxT0 = now; try { gfxGovern(); } catch { } try { housekeeping(now); } catch { } }
  try { frame(now, xr); } catch (e) { if (frameErrs++ < 5) console.error('[overpass] frame error (the game keeps running):', e); } }
last = performance.now(); renderer.setAnimationLoop(safeFrame); // setAnimationLoop also drives the headset in VR
BS('ok'); setTimeout(() => { const b = $('#boot'); b.style.opacity = 0; setTimeout(() => b.remove(), 500); }, 250);
window.__game = { startMichigan: a => startMichigan(a), raceMarks, get screen() { return screen; }, get pedestrians() { return pedestrians; }, get puppets() { return puppets; }, renderer, scene, winds, get garage() { return garage; }, orderToMailbox: id => orderToMailbox(id), mailOrders, get bankPts() { return bankPts; }, get uiLay() { return uiLay; }, editLayout: () => editLayout(), get radio() { return radio; }, get phoneScr() { return phoneScr; }, openPause: t => openPause(t), get police() { return police; }, vrTest: { drops, dropCash: (x, z, a) => dropCash(x, z, a), dropGun: (id, x, z) => dropGunAt(id, x, z), guardHit: (g, d) => guardHit(g, d), guards, vanHurt: a => vanHurt(a), shootNpc: (a, d) => shootNpc(a, d), stash, get deal() { return deal; }, stashOp: o => stashOp(o), stashInfo: () => stashInfo(), contrabandChoice: () => contrabandChoice(), vanCargos, duffel, vanCargo: (m, n) => vanCargo(m, n), vanNear: r => vanNear(r), vanStart: c => vanStart(c), policeGps: () => policeGps(), get ownCar() { return ownCar; }, stealCar: a => stealCar(a), trafficFadePrep: c => trafficFadePrep(c), food, carDoor, dumpState, dumpGet: d => dumpGet(d), dumpStart: d => dumpStart(d), get pack() { return pack; }, get myWalker() { return myWalker; }, wicBuy: id => wicBuy(id), footEat: () => footEat(), orderSpot: () => orderSpot(), tryOrder: () => tryOrder(), get phoneOS() { return phoneOS; }, get holdId() { return holdId; }, handToggle: () => handToggle(), standPose: (...a) => standPose(...a), buildDriver: (...a) => buildDriver(...a), get ownCar() { return ownCar; }, footJoy, footCam, footJump: () => footJump(), footAttack: () => footAttack(), footToggle: () => footToggle(), footEnter: f => footEnter(f), footStep: (dt, v) => footStep(dt, v), get foot() { return foot; }, vrNet: () => vrNet() }, get net() { return net; }, useModel: (id, r) => useModel(id, r), get post() { return post; }, get skyPlanes() { return skyPlanes; }, mail, foam, get wfx() { return wfx; }, get ride() { return ride; }, flyClouds, roadsideStep, get roadside() { return roadside; }, applyPanel, depthButton, get ckLook() { return ckLook; }, get cockpit() { return cockpit; }, get phoneOS() { return phoneOS; }, get phoneVR() { return phoneVR; }, get net() { return net; }, get iceCut() { return iceCut; }, get myCutter() { return myCutter; }, get fed() { return fed; }, get pad() { return pad; }, get lens() { return lens; }, toggleDive, subStep, underwaterStep, get seaMines() { return seaMines; }, get birds() { return birds; }, get squirrels() { return squirrels; }, get seaLife() { return seaLife; }, get companion() { return myCompanion; }, looks, spray, useModel: (...a) => useModel(...a), startModelWorld, importModelMaps, get modelWorld() { return modelWorld; }, s32, vrShop, get tickets() { return myTickets; }, subEng: () => subEng(), get mySub() { return mySub; }, get underwater() { return underwater; }, looks, S, police, scrapbook, get garage() { return garage; }, myNitro, renderGarage, get myWings() { return myWings; }, get myOrn() { return myOrn; }, get myFloat() { return myFloat; }, get myStunt() { return myStunt; }, doFlip, doSide, doJump, get bank() { return bankPts; }, sideStep, get daynight() { return daynight; }, get skyMat() { return skyMat; }, driverHtml, bindDriver, get myDriver() { return myDriver; }, get myParts() { return myParts; }, doRoll, rollStep, get player() { return player; }, floatHtml, setFlight, flyOn, wings, get cockpit() { return cockpit; }, switchStep, driverSwitch, doHost: () => doHost($('#mpStatus')), doJoin: c => doJoin(c, $('#mpStatus')), useGasCan, camera, buildBridge, get W() { return W; }, showResults: () => showResults(), player, world, net, lights, get race() { return race; }, get mode() { return mode; }, startWorld, startStory: i => startStory(LEVELS[i]), keys, gps, setGps, takeOff, openMap: () => openPause("map") };

BS('97 your own screen layout');
// ---- your own screen layout (Settings › Screen layout) ----
setInterval(() => { try { if (!uiLay.on) uiLay.apply(); } catch { } }, 1500); // (picks up controls that are made later, like the steering wheel)
function editLayout() {
  if (mode !== 'world' && mode !== 'story') { toast('📐 Start a drive, then open Settings from the pause menu to move things around', 3000); return; }
  if (vr.presenting) return;
  $('#pause').hidden = true; paused = true; for (const k in keys) keys[k] = false; for (const k in touchKeys) touchKeys[k] = false;
  uiLay.edit(() => { paused = false; try { renderSettings(); } catch { } });
}

BS('98 HUD declutter');
// ---- HUD declutter: nothing on screen sits on top of anything else ----
// Phones (portrait or landscape) and small tablets run out of room once the objective, GPS, messages, wanted stars and the
// touch pedals are all up at once. Four times a second this measures the HUD and nudges the floating pieces (objective bar, GPS
// and messages, toasts, speedo/bars, minimap, bridge/garage buttons) the smallest distance, in the direction each one is allowed
// to move, until they clear the fixed controls and each other. Uses the CSS `translate` property so it never fights the
// transforms the stylesheet already uses for centring.
(() => {
  const vis = e => { if (!e || e.hidden) return false; const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false; for (let p = e; p && p !== document.body; p = p.parentElement) { if (p.hidden) return false; const s = getComputedStyle(p); if (s.display === 'none' || s.visibility === 'hidden') return false; } return true; };
  const off = new Map(); // element -> [dx, dy] currently applied
  const base = e => { const r = e.getBoundingClientRect(), m = /^(-?[\d.]+)px(?: (-?[\d.]+)px)?/.exec(e.style.translate || ''), o = m ? [+m[1], +(m[2] || 0)] : [0, 0]; return { l: r.left - o[0], t: r.top - o[1], r: r.right - o[0], b: r.bottom - o[1] }; };
  const hit = (a, b, g) => a.l < b.r + g && a.r > b.l - g && a.t < b.b + g && a.b > b.t - g;
  const setOff = (e, dx, dy) => { dx = Math.round(dx); dy = Math.round(dy); const v = dx || dy ? `${dx}px ${dy}px` : ''; off.set(e, [dx, dy]); if (e.style.translate !== v) e.style.translate = v; };
  const clear = () => { for (const [e] of off) if (!e.dataset.uxy) e.style.translate = ''; off.clear(); const tl = document.querySelector('#hud .hud-tl'); if (tl) tl.style.maxWidth = ''; };
  const G = 6; // gap kept between things
  function place(e, dirs, obst) {
    if (e && e.dataset.uxy) { off.delete(e); if (!vis(e)) return null; const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; } // you put it there yourself (Settings › Screen layout)
    if (!vis(e)) { setOff(e, 0, 0); return null; }
    const R = base(e), W = innerWidth, H = innerHeight, w = R.r - R.l, h = R.b - R.t;
    const free = (x, y) => { const c = { l: x, t: y, r: x + w, b: y + h }; return x >= 0 && y >= 0 && c.r <= W && c.b <= H && !obst.some(o => hit(c, o, G)); };
    if (free(R.l, R.t)) { setOff(e, 0, 0); return R; }
    // slide it along each allowed direction to the nearest spot that's clear of everything; take the shortest slide
    let best = null;
    for (const d of dirs) {
      const cands = [];
      for (const o of obst) {
        if (d === 'down') cands.push(o.b + G - R.t); else if (d === 'up') cands.push(R.b - (o.t - G)); else if (d === 'left') cands.push(R.r - (o.l - G)); else cands.push(o.r + G - R.l);
      }
      cands.filter(m => m > 0).sort((x, y) => x - y).some(m => {
        if (best && m >= best.m) return true;
        const nx = R.l + (d === 'left' ? -m : d === 'right' ? m : 0), ny = R.t + (d === 'up' ? -m : d === 'down' ? m : 0);
        if (free(nx, ny)) { best = { m, dx: nx - R.l, dy: ny - R.t }; return true; } return false;
      });
    }
    if (!best) { setOff(e, 0, 0); return R; } // nowhere better: leave it where the stylesheet put it
    setOff(e, best.dx, best.dy); return { l: R.l + best.dx, t: R.t + best.dy, r: R.r + best.dx, b: R.b + best.dy };
  }
  function tick() {
    const hud = document.getElementById('hud');
    if (document.body.classList.contains('uiedit')) return;
    if (!hud || hud.hidden || document.body.classList.contains('vr') || document.body.classList.contains('photo')) { if (off.size) clear(); return; }
    // top row: the left chips wrap before they reach the right-hand box and buttons
    const tl = hud.querySelector('.hud-tl'), tr = hud.querySelector('.hud-tr');
    if (tl && tr && vis(tr)) { const a = tl.getBoundingClientRect(), b = tr.getBoundingClientRect(), mw = Math.max(120, Math.floor(b.left - a.left - 10)) + 'px'; if (tl.style.maxWidth !== mw) tl.style.maxWidth = mw; }
    const obst = [];
    const add = e => { if (vis(e)) { const r = e.getBoundingClientRect(); obst.push({ l: r.left, t: r.top, r: r.right, b: r.bottom }); } };
    // fixed things nothing may cover: top chips, every touch control (arrows, pedals, nose up/down) and the steering wheel
    hud.querySelectorAll('.hud-tl > *, .hud-tr > *, #touch button, #tWheel, #fJoy').forEach(add);
    const push = r => { if (r) obst.push(r); };
    // top centre, stacked downwards: objective bar, then GPS + messages
    push(place(document.querySelector('.fedobj'), ['down'], obst));
    push(place(hud.querySelector('.hud-tc'), ['down'], obst));
    // bottom: speedo + bars and minimap rise above (or slide clear of) the pedals; the side buttons step up out of the way
    for (const b of [document.getElementById('bridgeBtn'), ...document.querySelectorAll('.gbtn')]) push(place(b, ['down', 'up', 'left'], obst));
    push(place(hud.querySelector('.hud-br'), ['up', 'left', 'down'], obst));
    // the minimap only ever moves up (or across): sliding it down would put it on the steer arrows / wheel
    push(place(hud.querySelector('.hud-bl'), ['up', 'right'], obst));
    place(document.getElementById('toasts'), ['up'], obst);
  }
  setInterval(() => { try { if (document.visibilityState === 'visible') tick(); } catch { } }, 250);
  addEventListener('resize', () => { try { tick(); } catch { } });
})();
