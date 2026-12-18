/* Adventure Bunny's Color (ABC) — 모바일 세로 2D 탑다운 뱀서라이크 */
(() => {
'use strict';

/* ================================================================
 * 0. 기본 설정
 * ================================================================ */
const W = 360, H = 640, PX = 2;
const M = window.ABC_MANIFEST || {};
const BASE = M.base || 'img/pixel/';
const QS = new URLSearchParams(location.search);
const DEBUG = QS.has('debug');
const BOSS_T = +(QS.get('boss') || M.bossTime || 150);
const TAU = Math.PI * 2;
const $ = (s, r = document) => r.querySelector(s);
const rnd = (a, b) => a + Math.random() * (b - a);
const rint = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const cv = $('#game'); cv.width = W * PX; cv.height = H * PX;
const ctx = cv.getContext('2d');
if (DEBUG) document.body.classList.add('debug');

const stage = $('#stage'), ui = $('#ui');
function fit() {
  const w = Math.min(innerWidth, innerHeight * 9 / 16), h = w * 16 / 9;
  stage.style.width = w + 'px'; stage.style.height = h + 'px';
  ui.style.transform = `scale(${w / W})`;
}
addEventListener('resize', fit); addEventListener('orientationchange', fit); fit();
document.addEventListener('touchstart', () => {}, { passive: true }); // iOS :active 활성화

/* ================================================================
 * 1. 에셋 로딩 + 크로마키(#00FF00 → 투명)
 * ================================================================ */
const A = { ui: {}, wpn: {}, upg: {}, items: {}, bubble: [], animals: {}, floor: null, decals: {}, lobby: [],
  stand: null, walkGun: null, walkNo: null, titleBg: null, titleLogo: null };
const LOG = { ok: [], miss: [] };
const enc = p => encodeURI(p).replace(/#/g, '%23');
const loadImg = p => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = enc(p); });
const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const fromImg = i => { const c = cnv(i.naturalWidth, i.naturalHeight); c.getContext('2d', { willReadFrequently: true }).drawImage(i, 0, 0); return c; };
const gStrict = (r, g, b) => g > 170 && g - r > 80 && g - b > 80;
const gLoose = (r, g, b) => g > 140 && g - r > 55 && g - b > 55;
const gDark = (r, g, b) => r < 60 && g > 70 && b < 60 && g - r > 30 && g - b > 30;

function chroma(c, mode) {
  if (!mode) return c;
  const w = c.width, h = c.height, x = c.getContext('2d', { willReadFrequently: true });
  const id = x.getImageData(0, 0, w, h), d = id.data;
  if (mode === 'flood') {            // 가장자리에서 이어진 초록만 제거 (초록 애벌레 보호)
    for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) if (xx < 2 || y < 2 || xx >= w - 2 || y >= h - 2) d[(y * w + xx) * 4 + 3] = 0;   // 외곽 2px 제거
    const seen = new Uint8Array(w * h), st = [];
    const push = (px, py) => {
      if (px < 0 || py < 0 || px >= w || py >= h) return;
      const k = py * w + px; if (seen[k]) return;
      const o = k * 4; if (d[o + 3] > 0 && !gLoose(d[o], d[o + 1], d[o + 2])) return;
      seen[k] = 1; st.push(k);
    };
    for (let i = 0; i < w; i++) { push(i, 0); push(i, h - 1); }
    for (let j = 0; j < h; j++) { push(0, j); push(w - 1, j); }
    while (st.length) { const k = st.pop(); d[k * 4 + 3] = 0; const px = k % w, py = (k / w) | 0; push(px + 1, py); push(px - 1, py); push(px, py + 1); push(px, py - 1); }
  } else {                           // 전역 키잉 + 가장자리 초록 번짐 제거
    // 밝은 초록(#00FF00) + 어두운 초록 격자/테두리선(#006400 계열: R<60, G>70, B<60)
    for (let o = 0; o < d.length; o += 4) if (gStrict(d[o], d[o + 1], d[o + 2]) || gDark(d[o], d[o + 1], d[o + 2])) d[o + 3] = 0;
    // 이미지 외곽 2px 제거
    for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) if (xx < 2 || y < 2 || xx >= w - 2 || y >= h - 2) d[(y * w + xx) * 4 + 3] = 0;
    // 투명 영역과 맞닿은 초록 번짐 픽셀을 2회 더 침식
    for (let pass = 0; pass < 2; pass++) {
      const del = [];
      for (let y = 1; y < h - 1; y++) for (let xx = 1; xx < w - 1; xx++) {
        const k = y * w + xx, o = k * 4; if (!d[o + 3]) continue;
        if (d[(k - 1) * 4 + 3] && d[(k + 1) * 4 + 3] && d[(k - w) * 4 + 3] && d[(k + w) * 4 + 3]) continue;
        if (d[o + 1] - d[o] > 45 && d[o + 1] - d[o + 2] > 45) del.push(o + 3);
      }
      for (const o of del) d[o] = 0;
    }
    const a0 = new Uint8Array(w * h); for (let k = 0; k < w * h; k++) a0[k] = d[k * 4 + 3];
    for (let y = 1; y < h - 1; y++) for (let xx = 1; xx < w - 1; xx++) {
      const k = y * w + xx; if (!a0[k]) continue;
      if (a0[k - 1] && a0[k + 1] && a0[k - w] && a0[k + w]) continue;
      const o = k * 4, m = Math.max(d[o], d[o + 2]); if (d[o + 1] > m) d[o + 1] = m;
    }
  }
  x.putImageData(id, 0, 0); return c;
}
async function loadSprite(path, mode = 'global') {
  const i = await loadImg(BASE + path);
  if (!i) { LOG.miss.push(path); return null; }
  LOG.ok.push(path); return chroma(fromImg(i), mode);
}
const U = c => { if (!c) return null; if (!c._u) c._u = c.toDataURL(); return c._u; };

/* 이름을 모르는 번호 프레임 폴더 자동 탐색 */
async function loadFolder(dir, prefixes, mode, max = 24) {
  const toC = ims => ims.map(i => chroma(fromImg(i), mode));
  const list = M.files && M.files[dir];
  if (list && list.length) {
    const r = (await Promise.all(list.map(n => loadImg(BASE + dir + '/' + n)))).filter(Boolean);
    if (r.length) { LOG.ok.push(dir + ' (manifest ' + r.length + ')'); return toC(r); }
  }
  const pad = n => String(n).padStart(2, '0');
  const fm = [(p, n) => `${p}${n}`, (p, n) => `${p}_${n}`, (p, n) => `${p}-${n}`, (p, n) => `${p} ${n}`,
    (p, n) => `${p} (${n})`, (p, n) => `${p}${pad(n)}`, (p, n) => `${p}_${pad(n)}`, (p, n) => `${p}-${pad(n)}`];
  const tests = [];
  for (const p of prefixes) if (p) tests.push({ p, f: q => q, s: 0, single: true });
  for (const p of prefixes) for (const f of fm) for (const s of [0, 1]) tests.push({ p, f, s });
  const res = await Promise.all(tests.map(t => loadImg(BASE + dir + '/' + t.f(t.p, t.s) + '.png')));
  const hit = res.findIndex(Boolean);
  if (hit < 0) { LOG.miss.push(dir + '/*'); return []; }
  const t = tests[hit];
  if (t.single) { LOG.ok.push(dir + '/' + t.p); return toC([res[hit]]); }
  const rest = await Promise.all(Array.from({ length: max }, (_, k) => loadImg(BASE + dir + '/' + t.f(t.p, t.s + 1 + k) + '.png')));
  const out = [res[hit]];
  for (const r of rest) { if (!r) break; out.push(r); }
  LOG.ok.push(dir + ' (' + out.length + ' frames)');
  return toC(out);
}

/* 동물 로딩: animals/st.1/ 의 실제 PNG 7종 (임시 도형 없음) */
const ANIMAL_FILES = { bee: 'animal-bee.png', cat: 'animal-cat.png', caterpillar: 'animal-caterpillar.png', chick: 'animal-chick.png', cow: 'animal-cow.png', dog: 'animal-dog.png', pig: 'animal-pig.png' };
async function loadAnimals() {
  await Promise.all(Object.entries(ANIMAL_FILES).map(async ([k, f]) => { A.animals[k] = await loadSprite('animals/st.1/' + ((M.animals && M.animals[k]) || f), 'flood'); }));
}
/* 바닥 데칼 20종 (map/st.1 object/) */
const DECAL_NAMES = ['clover1', 'clover2', 'dirt1', 'dirt2', 'dirt3', 'dirt4', 'footprint1', 'footprint2', 'footprint3', 'footprint4',
  'paint dirt1', 'paint dirt2', 'paint foot1', 'paint foot2', 'paint1', 'paint2', 'paint3', 'paint4', 'rock1', 'rock2'];

/* 8방향 애니메이션 만들기 */
const DIRN = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
const DIRCELL = M.dirCells || ['W', 'NW', 'N', 'NE', 'E', 'SE', 'S', 'SW'];
const FLIPD = M.flipDirs || [];
function trimUnion(cs) {
  let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (const c of cs) { const w = c.width, h = c.height, d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 16) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
  if (x1 < 0) return cs;
  const nw = x1 - x0 + 1, nh = y1 - y0 + 1;
  return cs.map(c => { const o = cnv(nw, nh); o.getContext('2d').drawImage(c, -x0, -y0); return o; });
}
function buildDirAnim(frames, fps = 8) {
  if (!frames || !frames.length) return null;
  const dirs = Array.from({ length: 8 }, () => null);
  if (frames.length === 1 && frames[0].width / frames[0].height > 1.4) {          // 4x2 시트
    const f = frames[0], cw = f.width / 4, ch = f.height / 2; let cells = [];
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) { const o = cnv(Math.round(cw), Math.round(ch)); o.getContext('2d').drawImage(f, c * cw, r * ch, cw, ch, 0, 0, o.width, o.height); cells.push(o); }
    cells = trimUnion(cells);
    cells.forEach((c, i) => { const di = DIRN.indexOf(DIRCELL[i]); if (di >= 0) dirs[di] = [c]; });
  } else if (frames.length >= 8 && frames.length % 8 === 0) {                      // 방향별 k프레임
    const k = frames.length / 8, t = trimUnion(frames);
    for (let i = 0; i < 8; i++) { const di = DIRN.indexOf(DIRCELL[i]); if (di >= 0) dirs[di] = t.slice(i * k, (i + 1) * k); }
  } else { const t = trimUnion(frames); for (let i = 0; i < 8; i++) dirs[i] = t; }
  for (let i = 0; i < 8; i++) if (!dirs[i]) dirs[i] = dirs.find(Boolean);
  return { dirs, fps, frames: dirs[2].length,
    get(d, t) { const l = dirs[d]; return l[Math.floor(t * fps) % l.length]; } };
}

/* 방향별 낱장 폴더 → 8방향 애니메이션 (DIRN 순서: E SE S SW W NW N NE) */
const WALK_FOLDERS = { E: 'east', SE: 'south-east', S: 'south', SW: 'south-west', W: 'west', NW: 'north-west', N: 'north', NE: 'north-east' };
const STAND_FOLDERS = { E: 'right', SE: 'right down', S: 'down', SW: 'left down', W: 'left', NW: 'left up', N: 'up', NE: 'right up' };
async function loadDirSet(base, map, names, fps, pingpong) {
  const lists = await Promise.all(DIRN.map(async d => {
    const dir = base + '/' + map[d];
    const ok = (await Promise.all(names.map(n => loadImg(BASE + dir + '/' + n)))).filter(Boolean);
    if (ok.length) LOG.ok.push(dir + ' (' + ok.length + '/' + names.length + ')'); else LOG.miss.push(dir + '/*');
    return ok.map(i => chroma(fromImg(i), 'global'));            // #00FF00 + 어두운 초록 격자선 + 외곽 2px 제거
  }));
  if (!lists.some(l => l.length)) return null;
  const all = trimUnion(lists.flat()); let p = 0;                // 전 프레임 공통 영역으로 잘라 방향이 바뀌어도 크기·발 위치 유지
  const dirs = lists.map(l => { const r = all.slice(p, p + l.length); p += l.length; return r.length ? r : null; });
  const first = dirs.findIndex(Boolean);
  for (let i = 0; i < 8; i++) if (!dirs[i]) dirs[i] = dirs[(i + 4) % 8] || dirs[first];
  return { dirs, fps, frames: Math.max(...dirs.map(d => d.length)),
    get(d, t) { const l = dirs[d], m = l.length, cyc = pingpong && m > 1 ? 2 * m - 2 : m, k = Math.floor(t * fps) % cyc; return l[k < m ? k : cyc - k]; } };
}

/* 도형 폴백 (에셋이 없어도 게임은 돌아가도록) */
const TYPES = {   // 모든 몬스터 이미지 크기(size) 2배 확대 + 이동 속도(speed) 10% 감속
  chick: { size: 52, r: 16, need: 2, speed: 76, exp: 1 },        // 빠른 물량형
  caterpillar: { size: 60, r: 18, need: 3, speed: 67, exp: 1 }, // 빠른 물량형
  bee: { size: 56, r: 16, need: 3, speed: 65, exp: 2 },          // 직선 돌진형
  cat: { size: 60, r: 18, need: 5, speed: 52, exp: 2 },         // 균형 추적형
  dog: { size: 64, r: 20, need: 6, speed: 50, exp: 2 },         // 균형 추적형
  pig: { size: 104, r: 34, need: 14, speed: 31, exp: 4 },       // 탱커
  cow: { size: 120, r: 40, need: 20, speed: 25, exp: 6 }        // 탱커
};
function fallbackPlayerAnim() {
  const c = cnv(28, 40), x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(6, 0, 5, 14); x.fillRect(17, 0, 5, 14);
  x.fillStyle = '#ffc3d6'; x.fillRect(8, 3, 1, 8); x.fillRect(19, 3, 1, 8);
  x.fillStyle = '#fff'; x.fillRect(4, 12, 20, 14); x.fillRect(6, 26, 16, 12);
  x.fillStyle = '#222'; x.fillRect(9, 17, 3, 4); x.fillRect(17, 17, 3, 4);
  x.fillStyle = '#aab'; x.fillRect(6, 36, 6, 4); x.fillRect(16, 36, 6, 4);
  return buildDirAnim([c, c]);
}
const PASTEL = ['#ffb3c7', '#ffd0a8', '#fff0a0', '#b8f0c4', '#a8dcff', '#c9b8ff', '#ffc4ec', '#b5f5ec'];
function fallbackTile(i) {
  const c = cnv(256, 256), x = c.getContext('2d');
  x.fillStyle = '#a5e57f'; x.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 70; k++) { x.fillStyle = pick(['#8fd56c', '#b9efa0', '#fff', '#ffc4d8', '#ffe27a', '#a8d8ff']); const s = rint(2, 5); x.fillRect(rint(0, 250), rint(0, 250), s, s); }
  return c;
}

async function loadAll(setP) {
  let done = 0, total = 0;
  const T = p => { total++; return p.then(v => { done++; setP(done / total); return v; }); };
  const jobs = [], pad = (n, l) => String(n).padStart(l, '0');
  for (const n of ['start', 'select', 'exit', 'face', 'boss_warning', 'pause', 'sound', 'effect', 'color', 'resume', 'retry', 'home', 'clear_painted', 'fail_faded', 'option box',
    'settings', 'settings_language', 'settings_language_kor', 'settings_language_jap', 'settings_language_eng', 'settings_sound', 'settings_vibration', 'settings_joypad'])
    jobs.push(T(loadSprite('for_UI/' + n + '.png')).then(c => A.ui[n] = c));
  jobs.push(T(loadSprite('weapon/paint gun.png')).then(c => A.wpn.gun = c));
  jobs.push(T(loadSprite('weapon/paint sword.png')).then(c => A.wpn.sword = c));
  jobs.push(T(loadSprite('upgrade_icon/paint pencil.png')).then(c => A.upg.pencil = c));
  jobs.push(T(loadSprite('upgrade_icon/paint spray.png')).then(c => A.upg.spray = c));
  for (const n of ['exp', 'hp+1', 'magnet', 'boost', 'bome']) jobs.push(T(loadSprite('map_item/' + n + '.png')).then(c => A.items[n] = c));
  const bn = []; for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) bn.push(`chroma-piece_${r}_${c}.png`);
  jobs.push(T(Promise.all(bn.map(n => loadSprite('weapon/bubble/' + n))).then(l => A.bubble = l.filter(Boolean))));
  jobs.push(T(loadSprite('map/st.1/stage.1 (4).png', null)).then(c => A.floor = c));
  for (const n of DECAL_NAMES) jobs.push(T(loadSprite('map/st.1 object/' + n + '.png', 'flood')).then(c => { if (c) A.decals[n] = c; }));
  // 로비 0~4단계 색채 진화 폴더 로드
  A.lobbies = [];
  for (let lv = 0; lv <= 4; lv++) {
    const lf = Array.from({ length: 14 }, (_, i) => `MOV_pix/lobby/lobby${lv}/ezgif-frame-` + pad(i + 1, 3) + '.png');
    jobs.push(T(Promise.all(lf.map(p => loadImg(BASE + p))).then(l => { A.lobbies[lv] = l.filter(Boolean); if (lv === 0) A.lobby = A.lobbies[0]; })));
  }
  jobs.push(T(loadDirSet('MOV_pix/walk with weapon', WALK_FOLDERS, Array.from({ length: 8 }, (_, i) => 'frame_' + pad(i, 3) + '.png'), M.walkFps || 12, false)).then(a => A.walkGun = a));
  jobs.push(T(loadAnimals()));
  const dirs = ['', 'img/', 'img/pixel/', 'img/pixel/title/', 'img/pixel/for_UI/', 'img/pixel/title_pix/'];
  const cand = names => dirs.flatMap(d => names.map(n => d + n));
  const tb = (M.title && M.title.bg || []).concat(cand(['ABC start page base.png', 'ABC_start_page_base.png', 'title_bg.png', 'title_bg.jpg']));
  const tl = (M.title && M.title.logo || []).concat(cand(['ABC start.png', 'ABC_start.png', 'title_logo.png', 'logo.png']));
  jobs.push(T(Promise.all(tb.map(loadImg)).then(r => A.titleBg = r.find(Boolean) || null)));
  jobs.push(T(Promise.all(tl.map(loadImg)).then(r => A.titleLogo = r.find(Boolean) || null)));
  await Promise.all(jobs);
  if (!A.floor) A.floor = fallbackTile(0);
}

/* ================================================================
 * 2. 사운드 (WebAudio 합성)
 * ================================================================ */
const Snd = { ctx: null, sfx: true, bgm: true, last: {}, step: 0, timer: null };
function AC() {
  if (!Snd.ctx) { try { Snd.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } }
  if (Snd.ctx && Snd.ctx.state === 'suspended') Snd.ctx.resume();
  return Snd.ctx;
}
function tone(f, d, type, v, f2, bg) {
  if (!(bg ? Snd.bgm : Snd.sfx)) return;
  const a = AC(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
  o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(v || .05, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + d + .03);
}
function sfx(n) {
  const now = performance.now(); if (now - (Snd.last[n] || 0) < (n === 'shoot' ? 100 : 45)) return; Snd.last[n] = now;
  switch (n) {
    case 'shoot': tone(700, .07, 'sine', .035, 1000); break;
    case 'hit': tone(420, .05, 'triangle', .035, 300); break;
    case 'pure': [660, 880, 1100].forEach((f, i) => setTimeout(() => tone(f, .12, 'sine', .045), i * 50)); break;
    case 'pick': tone(900, .08, 'square', .02, 1300); break;
    case 'lvl': [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, .16, 'triangle', .06), i * 80)); break;
    case 'hurt': tone(180, .28, 'sawtooth', .06, 80); break;
    case 'bomb': tone(300, .5, 'triangle', .07, 1200); break;
    case 'warn': tone(220, .3, 'sawtooth', .05, 330); break;
    case 'click': tone(520, .04, 'square', .025); break;
  }
}
function startBgm() {
  if (Snd.timer) return; AC();
  const sc = [261.6, 293.7, 329.6, 392, 440, 523.3], mel = [0, 2, 4, 2, 5, 4, 2, 1, 0, 2, 4, 5, 4, 2, 1, 0], bas = [130.8, 130.8, 110, 146.8];
  Snd.timer = setInterval(() => {
    const i = Snd.step++; tone(sc[mel[i % 16]], .22, 'triangle', .022, 0, true);
    if (i % 4 === 0) tone(bas[(i >> 2) % 4], .45, 'sine', .03, 0, true);
  }, 240);
}

/* ================================================================
 * 3. DOM UI 헬퍼 (키캡 버튼 / 팝업)
 * ================================================================ */
const LABEL = { start: 'START', select: '선택', exit: 'X', pause: 'II', sound: '♪', effect: '🔊', color: '🎨', resume: '계속', retry: '다시', home: '홈', face: '' };
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
function kc(name, w, onclick, extra) {
  let e; const src = U(A.ui[name]);
  if (src) { e = new Image(); e.src = src; e.alt = name; } else { e = el('div', 'fbtn', LABEL[name] || name); }
  e.classList.add('kc'); e.draggable = false; if (w) { e.style.width = w + 'px'; if (!src) e.style.width = Math.min(w, 120) + 'px'; }
  if (extra) e.classList.add(...extra.split(' '));
  e.addEventListener('click', ev => { ev.stopPropagation(); startBgm(); sfx('click'); onclick && onclick(ev); });
  return e;
}
function show(id) { document.querySelectorAll('#ui > .screen').forEach(s => s.classList.toggle('on', s.id === id)); }
function openPop(...els) { const p = $('#pop'); p.innerHTML = ''; p.appendChild(el('div', 'dim')); els.forEach(e => p.appendChild(e)); p.classList.add('on'); }
function closePop() { const p = $('#pop'); p.classList.remove('on'); p.innerHTML = ''; }
function panel(title, boxed) {   // boxed=true → for_UI/option box.png 를 팝업 배경 틀로 사용
  const p = el('div', 'panel'), bx = boxed && A.ui['option box'];
  if (bx) { p.classList.add('boxed'); p.style.backgroundImage = `url(${U(bx)})`; p.style.minHeight = Math.round(300 * bx.height / bx.width) + 'px'; }
  if (title) p.appendChild(el('h2', '', title)); return p;
}
function closeBtn(fn) { const b = kc('exit', 34, fn || closePop, 'close'); b.style.position = 'absolute'; return b; }

/* ================================================================
 * 4. 상태 & 입력
 * ================================================================ */
let state = 'boot', T = 0, S = null;
const joy = { on: false, id: null, ox: 0, oy: 0, x: 0, y: 0 };
const keys = { up: 0, down: 0, left: 0, right: 0 };
function lpos(e) { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; }
cv.addEventListener('pointerdown', e => {
  startBgm(); if (state !== 'play' || joy.on) return;
  [joy.ox, joy.oy] = lpos(e); joy.x = joy.ox; joy.y = joy.oy; joy.on = true; joy.id = e.pointerId;
  try { cv.setPointerCapture(e.pointerId); } catch (_) { }
});
cv.addEventListener('pointermove', e => { if (joy.on && e.pointerId === joy.id) { [joy.x, joy.y] = lpos(e); const dx = joy.x - joy.ox, dy = joy.y - joy.oy, l = Math.hypot(dx, dy); if (l > 46) { joy.ox += dx / l * (l - 46); joy.oy += dy / l * (l - 46); } } });
const joyEnd = e => { if (e.pointerId === joy.id) joy.on = false; };
cv.addEventListener('pointerup', joyEnd); cv.addEventListener('pointercancel', joyEnd);
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (k === 'arrowup' || k === 'w') keys.up = 1; if (k === 'arrowdown' || k === 's') keys.down = 1;
  if (k === 'arrowleft' || k === 'a') keys.left = 1; if (k === 'arrowright' || k === 'd') keys.right = 1;
  if ((k === 'escape' || k === 'p') && (state === 'play' || state === 'paused')) state === 'play' ? pauseGame() : resumeGame();
});
addEventListener('keyup', e => {
  const k = e.key.toLowerCase();
  if (k === 'arrowup' || k === 'w') keys.up = 0; if (k === 'arrowdown' || k === 's') keys.down = 0;
  if (k === 'arrowleft' || k === 'a') keys.left = 0; if (k === 'arrowright' || k === 'd') keys.right = 0;
});
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') pauseGame(); });
function getMove() {
  if (joy.on) { const dx = joy.x - joy.ox, dy = joy.y - joy.oy, l = Math.hypot(dx, dy); if (l > 5) return { x: dx / l, y: dy / l, m: Math.min(1, l / 40) }; return { x: 0, y: 0, m: 0 }; }
  let x = keys.right - keys.left, y = keys.down - keys.up; const l = Math.hypot(x, y);
  return l ? { x: x / l, y: y / l, m: 1 } : { x: 0, y: 0, m: 0 };
}


/* ================================================================
 * 5. 화면 전환: 타이틀 / 로비 + 3개국어 + 글로벌 색채 동기화
 * ================================================================ */
const OPT = Object.assign({ lang: 'ko', vib: true, fixedJoy: false, colorLv: 0 }, JSON.parse(localStorage.getItem('ABC_OPT') || '{}'));
const saveOpt = () => localStorage.setItem('ABC_OPT', JSON.stringify(OPT));
function applyColorStage() {
  const lv = clamp(OPT.colorLv || 0, 0, 4);
  stage.className = (state === 'play' || state === 'paused' || state === 'levelup') ? ('c-' + lv) : '';
  if (A.lobbies && A.lobbies[lv] && A.lobbies[lv].length) A.lobby = A.lobbies[lv];
}
applyColorStage();

const I18N = {
  ko: {
    setTitle: '환경 설정', wpnTitle: '주무기 선택', gunName: '물방울 총', swordName: '대왕 붓', locked: '🔒 잠김',
    pause: '일시정지', colorBook: '채색 도감', colorDesc: '그림자 몬스터를 물감으로 맞히면<br>검정 → 차콜 → 회색 → 연보라 → 하늘 → 민트 → 레몬 → 피치 → 핑크 → 크림 순으로 색이 돌아와요.<br>100%가 되면 성불!',
    lvlTitle: 'LEVEL UP!  Lv.', lvlSub: '새 힘을 골라요!', dragHint: '화면을 드래그해서 이동!',
    resStat: (m, s, k, l) => `생존 시간 ${m}:${s} · 성불 ${k}마리 · Lv.${l}`,
    joyFixed: '고정 패드', joyFree: '자유 패드',
    info: {
      easel: ['스토리 갤러리', '어둠이 번져 세상의 색이 사라졌어요…<br>물감 총을 든 토낑이 1스테이지 초원부터 색을 되찾아요!<br>(갤러리는 준비 중)'],
      machine: ['일일 물감 충전', '무지개 물감 머신이 매일 물감을 채워 줘요.<br>(준비 중)'],
      body: ['의상 선택', '하얀 탐험복은 물감이 묻어도 금방 닦여요.<br>다른 의상은 준비 중이에요.'],
      doll: ['서포트 동료', '토낑의 단추 눈 토끼 인형이 함께 싸워 줄 거예요.<br>(동료 선택은 준비 중)'],
      bag: ['보조무기 도감', '레벨업으로 얻는 보조무기가 기록돼요.<br><b>색연필 드릴</b> · <b>안개 스프레이</b><br>(도감 UI는 준비 중)']
    }
  },
  jp: {
    setTitle: 'せってい', wpnTitle: 'メイン武器選択', gunName: 'みずたまガン', swordName: 'デカふで', locked: '🔒 ロック中',
    pause: 'いちじていし', colorBook: 'さいしき図鑑', colorDesc: 'かげモンスターに絵の具を当てると<br>10だんかいで色を取り戻して成仏します！',
    lvlTitle: 'LEVEL UP!  Lv.', lvlSub: 'あたらしい力をえらぼう！', dragHint: '画面をドラッグして移動！',
    resStat: (m, s, k, l) => `せいぞん ${m}:${s} · じょうぶつ ${k}ひき · Lv.${l}`,
    joyFixed: '固定パッド', joyFree: '自由パッド',
    info: {
      easel: ['ストーリーギャラリー', '闇が広がり世界の色が消えてしまった…<br>トッキンと一緒に色を取り戻そう！（準備中）'],
      machine: ['デイリー絵の具チャージ', '虹の絵の具マシンが毎日チャージしてくれます。（準備中）'],
      body: ['コスチューム選択', '白い探検服は絵の具がついてもすぐ落ちます。（準備中）'],
      doll: ['サポート仲間', 'ボタン目のうさぎのぬいぐるみが一緒に戦います。（準備中）'],
      bag: ['サブ武器図鑑', '<b>色えんぴつドリル</b> · <b>ミストスプレー</b><br>（図鑑は準備中）']
    }
  },
  en: {
    setTitle: 'SETTINGS', wpnTitle: 'SELECT WEAPON', gunName: 'Bubble Gun', swordName: 'Giant Brush', locked: '🔒 Locked',
    pause: 'PAUSED', colorBook: 'COLOR GUIDE', colorDesc: 'Hit shadow monsters with paint to restore 10 pastel shades.<br>At 100%, they are purified!',
    lvlTitle: 'LEVEL UP!  Lv.', lvlSub: 'Choose a new power!', dragHint: 'Drag screen to move!',
    resStat: (m, s, k, l) => `Time ${m}:${s} · Purified ${k} · Lv.${l}`,
    joyFixed: 'Fixed Pad', joyFree: 'Free Pad',
    info: {
      easel: ['Story Gallery', 'Darkness stole all colors from the world...<br>Help Tokking paint it back! (Coming Soon)'],
      machine: ['Daily Paint Refill', 'The rainbow machine refills paint every day. (Coming Soon)'],
      body: ['Outfit Closet', 'White explorer suit resists stains! More outfits coming soon.'],
      doll: ['Support Buddy', 'Tokking\'s button-eyed bunny plushie fights alongside you! (Coming Soon)'],
      bag: ['Sub-Weapon Book', '<b>Color Pencil Drill</b> · <b>Mist Spray</b><br>(Gallery Coming Soon)']
    }
  }
};
const L = () => I18N[OPT.lang] || I18N.ko;

function goTitle() {
  state = 'title'; T = 0; closePop(); show('s-title'); applyColorStage();
  cv.classList.remove('zoom-out', 'zoom-in-start');
  const logo = $('#logo'); logo.classList.remove('on'); logo.innerHTML = '';
  if (!A.titleLogo) { logo.appendChild(el('div', 'txt', 'Adventure<br>Bunny\'s<br>Color')); setTimeout(() => { if (state === 'title') logo.classList.add('on'); }, 1000); }
  const slot = $('#title-btn'); slot.innerHTML = '';
  slot.appendChild(kc('start', 170, () => {
    // 타이틀 확대 페이드아웃 -> 로비 축소 페이드인 전환!
    cv.classList.add('zoom-out');
    $('#title-btn').style.opacity = '0';
    setTimeout(() => {
      $('#title-btn').style.opacity = '1';
      cv.classList.remove('zoom-out');
      cv.classList.add('zoom-in-start');
      goLobby();
      requestAnimationFrame(() => requestAnimationFrame(() => cv.classList.remove('zoom-in-start')));
    }, 450);
  }));
}

const HOT = [
  { id: 'easel', no: 1, n: '이젤', x: 0, y: 41, w: 23, h: 22 },
  { id: 'machine', no: 6, n: '물감 머신', x: 77, y: 40, w: 23, h: 20 },
  { id: 'body', no: 4, n: '옷', x: 35, y: 44, w: 30, h: 32 },
  { id: 'doll', no: 5, n: '토끼 인형', x: 68, y: 53, w: 27, h: 25 },
  { id: 'gun', no: 2, n: '물감총', x: 8, y: 55, w: 22, h: 13 },
  { id: 'bag', no: 3, n: '토끼 가방', x: 13, y: 68, w: 22, h: 19 }
];
let ripTimer = null;
function goLobby() {
  state = 'lobby'; T = 0; closePop(); show('s-lobby'); applyColorStage();
  const hot = $('#hot'); hot.innerHTML = '';
  const cols = ['#ffb3d9', '#b3e0ff', '#c4f5d0', '#fff0a8', '#d9c2ff', '#ffd2b3'], seq = [];
  for (const h of HOT) {
    const d = el('div', 'hot'); d.dataset.n = h.n;
    Object.assign(d.style, { left: h.x + '%', top: h.y + '%', width: h.w + '%', height: h.h + '%' });
    for (const c of ['rip', 'rip r2']) { const r = el('span', c); r.style.color = r.style.borderColor = cols[h.no - 1]; d.appendChild(r); }
    d.addEventListener('click', () => { startBgm(); sfx('click'); h.id === 'gun' ? weaponPopup() : infoPopup(...L().info[h.id]); });
    hot.appendChild(d); seq[h.no - 1] = d;
  }
  clearInterval(ripTimer); let ri = 0;
  const pulse = () => {
    if (state !== 'lobby') { clearInterval(ripTimer); return; }
    seq[ri++ % seq.length].querySelectorAll('.rip').forEach(r => { r.classList.remove('go'); void r.offsetWidth; r.classList.add('go'); });
  };
  pulse(); ripTimer = setInterval(pulse, 1000);

  // 로비 우측 하단(발보다 아래 오른쪽) 톱니바퀴 설정 버튼 배치
  const lb = $('#lobby-btn'); lb.innerHTML = '';
  const gear = el('div', ''); gear.id = 'lobby-gear';
  gear.appendChild(kc('settings', 46, openSettingsPopup));
  lb.appendChild(gear);
}

/* 로비 설정 팝업: SOUND / VIBRATION / JOYPAD + LANGUAGE(위로 촤라락 리스트업) */
function openSettingsPopup() {
  const p = panel(L().setTitle, true);
  const r1 = el('div', 'row');
  const bSnd = kc('settings_sound', 74, () => { Snd.bgm = Snd.sfx = !Snd.bgm; bSnd.classList.toggle('off', !Snd.bgm); });
  bSnd.classList.toggle('off', !Snd.bgm);
  const bVib = kc('settings_vibration', 74, () => { OPT.vib = !OPT.vib; saveOpt(); bVib.classList.toggle('off', !OPT.vib); if (OPT.vib && navigator.vibrate) navigator.vibrate(40); });
  bVib.classList.toggle('off', !OPT.vib);
  r1.append(bSnd, bVib);

  const r2 = el('div', 'row');
  const bJoy = kc('settings_joypad', 74, () => { OPT.fixedJoy = !OPT.fixedJoy; saveOpt(); bJoy.classList.toggle('off', !OPT.fixedJoy); });
  bJoy.classList.toggle('off', !OPT.fixedJoy);

  // LANGUAGE 버튼 + 위로 촤라락 펼쳐지는 3개국어 리스트
  const lWrap = el('div', 'lang-wrap');
  const lList = el('div', 'lang-list');
  const langs = [['ko', 'settings_language_kor'], ['jp', 'settings_language_jap'], ['en', 'settings_language_eng']];
  for (const [code, imgName] of langs) {
    const item = kc(imgName, 74, () => {
      OPT.lang = code; saveOpt();
      closePop(); openSettingsPopup(); // 선택한 언어로 즉시 팝업 텍스트 갱신
    }, 'lang-item' + (OPT.lang === code ? '' : ' off'));
    lList.appendChild(item);
  }
  const bLang = kc('settings_language', 74, () => { lList.classList.toggle('open'); });
  lWrap.append(lList, bLang);

  r2.append(bJoy, lWrap);
  p.append(r1, r2, closeBtn());
  openPop(p);
}

function infoPopup(title, html) {
  const p = panel(title, true); p.appendChild(el('p', '', html)); p.appendChild(closeBtn()); openPop(p);
}
function weaponPopup() {
  const t = L(), p = panel(t.wpnTitle, true); const row = el('div', 'row');
  const o1 = el('div', 'opt'); const g = new Image(); g.className = 'pic'; g.src = U(A.wpn.gun) || ''; if (!A.wpn.gun) g.style.display = 'none';
  g.addEventListener('click', startBattle); o1.appendChild(g);
  if (!A.wpn.gun) o1.appendChild(el('div', '', '🔫'));
  o1.appendChild(el('div', '', t.gunName)); o1.appendChild(kc('select', 70, startBattle));
  const o2 = el('div', 'opt locked'); const s = new Image(); s.className = 'pic'; s.src = U(A.wpn.sword) || ''; if (!A.wpn.sword) s.style.display = 'none';
  o2.appendChild(s); if (!A.wpn.sword) o2.appendChild(el('div', '', '🖌️'));
  o2.appendChild(el('div', '', t.swordName)); o2.appendChild(el('div', '', t.locked));
  row.append(o1, o2); p.appendChild(row); p.appendChild(closeBtn()); openPop(p);
}

/* ================================================================
 * 6. 전투 — 세션
 * ================================================================ */
const STAGE_C = ['#111116', '#34343e', '#8b8b99', '#c9b8f2', '#a8d8ff', '#b3f0d2', '#fff2a0', '#ffd2b3', '#ffb6d3', '#fff9ee'];
const RAINBOW = ['#ff3b3b', '#ff8a2a', '#ffe23a', '#35c05a', '#2aa7ff', '#4a4fd6', '#a447b8'];
const UPG = [
  { id: 'pencil', name: '색연필 드릴', max: 5, icon: 'pencil', d: l => l ? '박히는 시간·채색량·개수 증가' : '적에게 박혀 드릴처럼 회전하며 다단히트 채색' },
  { id: 'spray', name: '안개 스프레이', max: 5, icon: 'spray', d: l => l ? '범위·지속시간·채색량 증가' : '전방에 안개 물감을 뿜어 범위 채색' },
  { id: 'gun', name: '물방울 총 강화', max: 6, icon: 'gun', d: () => '채색량·연사 증가 (3레벨마다 발사 수 +1)' },
  { id: 'heart', name: '무지개 하트', max: 4, emoji: '🌈', d: () => '최대 체력 +1 칸 & 1칸 회복' },
  { id: 'boots', name: '토끼 점프화', max: 5, emoji: '👟', d: () => '이동 속도 +10%' },
  { id: 'magnet', name: '별 자석', max: 4, emoji: '⭐', d: () => '경험치 별 흡수 범위 증가' }
];
const DEFAULT_TUNE = {
  maxSpd: 115,      // 캐릭터 최고속도
  accel: 12,        // 출발/선회 가속도
  friction: 14,     // 정지 감속도/마찰
  turnBrake: 1.8,   // 급선회 브레이크 가중
  enSpdMul: 1.0,    // 몬스터 이동속도 배율
  enInertia: 0.85,  // 몬스터 추적 관성 (높을수록 묵직하게 꺾임)
  enTurn: 5.5,      // 몬스터 선회 감도
  camLead: 38,      // 카메라 전방 시야 선행 거리
  camSmooth: 7.5,   // 카메라 추적 부드러움
  zoomNormal: 1.0,  // 일반 상황 시야 배율
  zoomBoss: 0.82    // 보스/위기 상황 시야 배율 (넓게 보기)
};
const TUNE = Object.assign({}, DEFAULT_TUNE, JSON.parse(localStorage.getItem('ABC_TUNE') || '{}'));

function newSession() {
  S = { t: 0, px: 0, py: 0, pvx: 0, pvy: 0, face: 2, moving: false, walkT: 0, standT: 0, mvAng: Math.PI / 2, aim: Math.PI / 2, target: null,
    camX: 0, camY: 0, camZ: TUNE.zoomNormal,
    hp: 3, hpMax: 3, inv: 0, boost: 0, exp: 0, lvl: 1, need: 5, pend: 0, kills: 0,
    en: [], bu: [], it: [], pc: [], sp: [], rg: [], ps: [], dec: genDecals(),
    up: { pencil: 0, spray: 0, gun: 0, heart: 0, boots: 0, magnet: 0 },
    fireT: .3, pencilT: 1.5, sprayT: 2, spawnT: .6, burstT: 28, shake: 0, hurtF: 0, bomb: 0, flash: 0,
    boss: null, bossWarn: 0, bossSpawned: false, bossShow: false, bossPaint: 0, over: null, overT: 0, shown: false, muzzle: 0 };
  joy.on = false;
}function startBattle() { closePop(); newSession(); state = 'play'; applyColorStage(); show('s-hud'); buildHud(); startBgm(); }

function buildHud() {
  const s = $('#pause-slot'); s.innerHTML = ''; s.appendChild(kc('pause', 34, pauseGame));
}
function pauseGame() { if (state !== 'play') return; state = 'paused'; joy.on = false; pausePopup(); }
function resumeGame() { closePop(); state = 'play'; }
function toggleBtn(name, key) {
  const b = kc(name, 46, () => { Snd[key] = !Snd[key]; b.classList.toggle('off', !Snd[key]); }); b.classList.toggle('off', !Snd[key]); return b;
}
function pausePopup() {
  const p = panel('일시정지', true);
  const r1 = el('div', 'row'); r1.append(toggleBtn('sound', 'bgm'), toggleBtn('effect', 'sfx'), kc('color', 46, colorPopup));
  const r2 = el('div', 'row'); r2.append(kc('resume', 150, resumeGame));
  const r3 = el('div', 'row'); r3.append(kc('retry', 84, startBattle), kc('home', 84, goLobby));
  p.append(r1, r2, r3); openPop(p);
}
function colorPopup() {
  const p = panel('채색 도감', true); const sw = el('div', 'sw');
  STAGE_C.forEach(c => { const i = el('i'); i.style.background = c; sw.appendChild(i); });
  p.appendChild(sw);
  p.appendChild(el('p', '', '그림자 몬스터를 물감으로 맞히면<br>검정 → 차콜 → 회색 → 연보라 → 하늘 → 민트 → 레몬 → 피치 → 핑크 → 크림 순으로 색이 돌아와요.<br>100%가 되면 성불!'));
  p.appendChild(closeBtn(pausePopup)); openPop(p);
}

/* ---- 유틸 ---- */
function nearest(maxd) {
  let best = null, bd = maxd * maxd;
  for (const e of S.en) { if (e.dead) continue; const d = (e.x - S.px) ** 2 + (e.y - S.py) ** 2; if (d < bd) { bd = d; best = e; } }
  return best;
}
function burst(x, y, n, rainbow = true) {
  for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(30, 120);
    S.ps.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, l: rnd(.4, .8), m: .8, c: rainbow ? `hsl(${rint(0, 360)},90%,72%)` : pick(PASTEL), s: rnd(2, 4), k: 'sq' }); }
}
function spawn(kind, x, y, o = {}) {
  const T = TYPES[kind]; if (!T || !A.animals[kind]) return null;   // 실제 PNG가 없으면 출현시키지 않음 (임시 도형 X)
  const e = { kind, x, y, vx: 0, vy: 0, r: T.r, size: T.size, need: T.need, paint: 0, speed: T.speed, exp: T.exp, t: rnd(0, 6), wob: rnd(0, TAU),
    img: A.animals[kind], flip: 1, flash: 0, dead: false, dyT: 0, cd: rnd(1, 3), st: 'walk', stT: 0, boss: false, kx: 0, ky: 0, orb: 0, od: Math.random() < .5 ? 1 : -1, ang: 0 };
  Object.assign(e, o); S.en.push(e); return e;
}
function ringPos(dmin = 400, dmax = 440) { const a = rnd(0, TAU), d = rnd(dmin, dmax); return [S.px + Math.cos(a) * d, S.py + Math.sin(a) * d]; }

/* ---- 채색 / 성불 ---- */
function paintE(e, hits) {
  if (e.dead) return;
  e.paint = Math.min(100, e.paint + 100 * hits / e.need); e.flash = .18;
  if (e.boss) S.bossPaint = e.paint;
  if (e.paint >= 100) purify(e);
}
function purify(e) {
  e.dead = true; e.dyT = .5; e.paint = 100; S.kills++;
  burst(e.x, e.y, e.boss ? 40 : 14); sfx('pure');
  if (e.boss) { winGame(); return; }
  drop(e);
}
function addItem(type, x, y, v = 1) { S.it.push({ type, x, y, v, t: 0, vy: -rnd(30, 60), oy: 0, pull: false }); }
function drop(e) {
  addItem('exp', e.x, e.y, e.exp);
  const r = Math.random();
  if (r < .035) addItem('hp+1', e.x + 8, e.y);
  else if (r < .06) addItem('magnet', e.x + 8, e.y);
  else if (r < .085) addItem('boost', e.x - 8, e.y);
  else if (r < .105) addItem('bome', e.x, e.y + 8);
}
function gainExp(v) {
  S.exp += v;
  while (S.exp >= S.need) { S.exp -= S.need; S.lvl++; S.need = Math.round(S.need * 1.22 + 2); S.pend++; }
  if (S.pend > 0 && state === 'play') openLevelUp();
}
function pickup(it) {
  sfx('pick');
  switch (it.type) {
    case 'exp': gainExp(it.v); break;
    case 'hp+1': if (S.hp < S.hpMax) S.hp++; burst(S.px, S.py, 8); break;
    case 'magnet': for (const i of S.it) if (i.type === 'exp') i.pull = true; sfx('bomb'); break;
    case 'boost': S.boost = 6; burst(S.px, S.py, 16); break;
    case 'bome': S.bomb = 1; S.flash = .5; S.shake = .3; sfx('bomb');
      for (const e of S.en) if (!e.dead && Math.abs(e.x - S.px) < W / 2 + 24 && Math.abs(e.y - S.py) < H / 2 + 24) paintE(e, e.need * .5); break;
  }
}
function hurt() {
  if (S.inv > 0 || S.boost > 0 || S.over) return;
  S.hp--; S.inv = 1.4; S.shake = .25; S.hurtF = .35; sfx('hurt');
  if (S.hp <= 0) { S.hp = 0; S.over = 'fail'; S.overT = 0; }
}
function winGame() {
  OPT.colorLv = Math.min(4, (OPT.colorLv || 0) + 1); saveOpt(); applyColorStage();
  S.over = 'clear'; S.overT = 0; S.bomb = 1.2; S.flash = .6; sfx('bomb');
  for (const e of S.en) if (!e.dead) { e.dead = true; e.dyT = .5; e.paint = 100; burst(e.x, e.y, 6); }
}

/* ---- 레벨업 ---- */
function openLevelUp() {
  state = 'levelup'; joy.on = false; sfx('lvl');
  const av = UPG.filter(u => S.up[u.id] < u.max); shuffle(av);
  let ch = av.slice(0, 3);
  if (S.lvl <= 4 && S.up.pencil + S.up.spray === 0 && !ch.some(c => c.id === 'pencil' || c.id === 'spray') && ch.length) ch[ch.length - 1] = pick(av.filter(c => c.id === 'pencil' || c.id === 'spray'));
  const p = panel('LEVEL UP!  Lv.' + S.lvl);
  p.appendChild(el('p', '', '새 힘을 골라요!'));
  for (const u of ch) {
    const lv = S.up[u.id]; const c = el('div', 'card'); const ic = el('div', 'ic');
    const src = u.icon && (u.icon === 'gun' ? U(A.wpn.gun) : U(A.upg[u.icon]));
    if (src) { const i = new Image(); i.src = src; ic.appendChild(i); } else ic.textContent = u.emoji || (u.icon === 'pencil' ? '✏️' : u.icon === 'spray' ? '💨' : '🔫');
    const tx = el('div', '', `<b>${u.name}</b><span>${u.d(lv)}</span><em>${lv ? 'Lv.' + lv + ' → Lv.' + (lv + 1) : 'NEW!'}</em>`);
    c.append(ic, tx); c.addEventListener('click', () => { sfx('click'); applyUp(u.id); }); p.appendChild(c);
  }
  openPop(p);
}
function applyUp(id) {
  S.up[id]++;
  if (id === 'heart') { S.hpMax = Math.min(7, 3 + S.up.heart); S.hp = Math.min(S.hpMax, S.hp + 1); }
  S.pend--; closePop();
  if (S.pend > 0) openLevelUp(); else state = 'play';
}

/* ---- 결과 ---- */
function showResult() {
  state = 'result'; const clear = S.over === 'clear';
  const p = panel(); const ban = clear ? A.ui.clear_painted : A.ui.fail_faded;
  if (ban) { const i = new Image(); i.src = U(ban); i.className = 'banner'; p.appendChild(i); }
  else p.appendChild(el('div', 'bigtxt', clear ? '🎨 CLEAR PAINTED!' : '😶 FAIL FADED…'));
  const m = Math.floor(S.t / 60), s = Math.floor(S.t % 60);
  p.appendChild(el('div', 'stats', `생존 시간 ${m}:${String(s).padStart(2, '0')} · 성불 ${S.kills}마리 · Lv.${S.lvl}`));
  const r = el('div', 'row'); r.append(kc('retry', 110, startBattle), kc('home', 110, goLobby)); p.appendChild(r);
  openPop(p);
}

/* ================================================================
 * 7. 전투 — 시뮬레이션
 * ================================================================ */
const stat = () => ({ dmg: 1 + .25 * S.up.gun, fi: Math.max(.22, .6 - .07 * S.up.gun), shots: 1 + Math.floor(S.up.gun / 3), spd: TUNE.maxSpd * (1 + .1 * S.up.boots) * (S.boost > 0 ? 1.6 : 1), mag: 44 + 22 * S.up.magnet });

function sim(dt) {
  const s = S;
  if (s.over) { s.overT += dt; fx(dt); if (!s.shown && s.overT > (s.over === 'clear' ? 1.6 : 1.2)) { s.shown = true; showResult(); } return; }
  s.t += dt; s.inv = Math.max(0, s.inv - dt); s.boost = Math.max(0, s.boost - dt); s.shake = Math.max(0, s.shake - dt);
  s.hurtF = Math.max(0, s.hurtF - dt); s.muzzle = Math.max(0, s.muzzle - dt);
  const st = stat();

  // 1. 캐릭터 가속/감속/급선회 브레이크 물리 이동
  const mv = getMove(); s.moving = mv.m > 0;
  if (s.moving) {
    const tx = mv.x * st.spd * mv.m, ty = mv.y * st.spd * mv.m;
    const dot = (s.pvx * tx + s.pvy * ty);
    const brake = dot < 0 ? TUNE.turnBrake : 1; // 반대 방향으로 급선회 시 브레이크 가중
    const k = clamp(TUNE.accel * brake * dt, 0, 1);
    s.pvx += (tx - s.pvx) * k; s.pvy += (ty - s.pvy) * k;
    s.mvAng = Math.atan2(mv.y, mv.x);
    s.face = ((Math.round(s.mvAng / (Math.PI / 4)) % 8) + 8) % 8;
    s.walkT += dt;
  } else {
    const f = clamp(TUNE.friction * dt, 0, 1);
    s.pvx *= (1 - f); s.pvy *= (1 - f);
    if (Math.hypot(s.pvx, s.pvy) < 1) { s.pvx = 0; s.pvy = 0; }
    s.walkT += dt * 0.8;
  }
  s.px += s.pvx * dt;
  s.py += s.pvy * dt;

  // 2. 카메라 전방 시야 선행 + 추적 부드러움 + 상황별 시야 배율(줌)
  const leadX = s.moving ? Math.cos(s.mvAng) * TUNE.camLead : 0;
  const leadY = s.moving ? Math.sin(s.mvAng) * TUNE.camLead : 0;
  const ck = clamp(TUNE.camSmooth * dt, 0, 1);
  s.camX += ((s.px + leadX) - s.camX) * ck;
  s.camY += ((s.py + leadY) - s.camY) * ck;
  const targetZ = (s.bossShow || s.en.length > 35) ? TUNE.zoomBoss : TUNE.zoomNormal;
   s.camZ += (targetZ - s.camZ) * clamp(3 * dt, 0, 1);

  // 자동 사격
  s.target = nearest(300);
  if (s.target) s.aim = Math.atan2(s.target.y - s.py, s.target.x - s.px); else if (s.moving) s.aim = s.mvAng;
  s.fireT -= dt;
  if (s.target && s.fireT <= 0) {
    s.fireT = st.fi; s.muzzle = .08; sfx('shoot');
    for (let k = 0; k < st.shots; k++) {
      const a = s.aim + (k - (st.shots - 1) / 2) * .17 + rnd(-.03, .03);
      s.bu.push({ x: s.px + Math.cos(a) * 12, y: s.py + Math.sin(a) * 12, vx: Math.cos(a) * 250, vy: Math.sin(a) * 250, l: 1.1, dmg: st.dmg, img: rint(0, Math.max(0, (A.bubble.length || 8) - 1)) });
    }
  }

  subweapons(dt, st);
  director(dt);
  bossLogic(dt);
  enemies(dt);
  for (const b of s.bu) {
    b.x += b.vx * dt; b.y += b.vy * dt; b.l -= dt;
    for (const e of s.en) {
      if (e.dead) continue;
      if ((e.x - b.x) ** 2 + (e.y - b.y) ** 2 < (e.r + 5) ** 2) {
        paintE(e, b.dmg); sfx('hit'); b.l = 0;
        if (!e.boss) { e.kx += b.vx * .25; e.ky += b.vy * .25; }
        for (let i = 0; i < 3; i++) s.ps.push({ x: b.x, y: b.y, vx: rnd(-50, 50), vy: rnd(-50, 50), l: .3, m: .3, c: pick(PASTEL), s: 2, k: 'sq' });
        break;
      }
    }
  }
  s.bu = s.bu.filter(b => b.l > 0);
  // 아이템
  const mag = st.mag;
  for (const it of s.it) {
    it.t += dt; if (it.vy) { it.oy += it.vy * dt; it.vy += 140 * dt; if (it.vy > 0 && it.oy >= 0) { it.oy = 0; it.vy = 0; } }
    const dx = s.px - it.x, dy = s.py - it.y, d = Math.hypot(dx, dy) || 1;
    if (it.type === 'exp' && (it.pull || d < mag)) { const sp = it.pull ? 430 : 190; it.x += dx / d * sp * dt; it.y += dy / d * sp * dt; }
    if (d < 15) { pickup(it); it.gone = true; if (s.over) break; } else if (it.type !== 'exp' && it.t > 18) it.gone = true;
  }
  s.it = s.it.filter(i => !i.gone);
  // 충격파 링
  for (const r of s.rg) {
    r.r += 120 * dt; if (!r.hit && Math.abs(Math.hypot(s.px - r.x, s.py - r.y) - r.r) < 9) { r.hit = true; hurt(); }
  }
  s.rg = s.rg.filter(r => r.r < r.max);
  fx(dt);
}
function fx(dt) {
  const s = S; s.bomb = Math.max(0, s.bomb - dt); s.flash = Math.max(0, s.flash - dt);
  for (const p of s.ps) { p.x += p.vx * dt; p.y += p.vy * dt; if (p.k === 'sq') p.vy += 120 * dt; p.l -= dt; }
  s.ps = s.ps.filter(p => p.l > 0);
  for (const e of s.en) if (e.dead) e.dyT -= dt;
  s.en = s.en.filter(e => !(e.dead && e.dyT <= 0));
}

function subweapons(dt, st) {
  const s = S;
  // 색연필 드릴: 적에게 박혀 회전하며 다단히트
  if (s.up.pencil > 0) {
    s.pencilT -= dt;
    if (s.pencilT <= 0) {
      const L = s.up.pencil, cnt = 1 + Math.floor((L - 1) / 2);
      const cand = s.en.filter(e => !e.dead && Math.hypot(e.x - s.px, e.y - s.py) < 320).sort((a, b) => Math.hypot(a.x - s.px, a.y - s.py) - Math.hypot(b.x - s.px, b.y - s.py));
      for (let i = 0; i < cnt && i < cand.length; i++) s.pc.push({ x: s.px, y: s.py, tg: cand[i], st: 'fly', t: 0, tick: 0, rot: rnd(0, TAU), dur: 1.5 + .25 * L, ox: 0, oy: 0 });
      s.pencilT = Math.max(1.1, 2.6 - .25 * L);
    }
  }
  for (const p of s.pc) {
    p.rot += 20 * dt;
    if (p.tg.dead) { p.gone = true; continue; }
    if (p.st === 'fly') {
      const dx = p.tg.x - p.x, dy = p.tg.y - p.y, d = Math.hypot(dx, dy) || 1;
      p.x += dx / d * 320 * dt; p.y += dy / d * 320 * dt;
      if (d < p.tg.r + 6) { p.st = 'stuck'; p.ox = p.x - p.tg.x; p.oy = p.y - p.tg.y; sfx('hit'); }
    } else {
      p.t += dt; p.tick -= dt; p.x = p.tg.x + p.ox; p.y = p.tg.y + p.oy;
      if (p.tick <= 0) { p.tick = .15; paintE(p.tg, .3 * (1 + .2 * s.up.pencil) * st.dmg); s.ps.push({ x: p.x, y: p.y, vx: rnd(-40, 40), vy: rnd(-60, -10), l: .35, m: .35, c: pick(PASTEL), s: 2, k: 'sq' }); }
      if (p.t > p.dur) p.gone = true;
    }
  }
  s.pc = s.pc.filter(p => !p.gone);
  // 안개 스프레이: 전방 부채꼴 범위 채색
  if (s.up.spray > 0) {
    s.sprayT -= dt;
    if (s.sprayT <= 0) {
      const L = s.up.spray, tg = nearest(240), ang = tg ? Math.atan2(tg.y - s.py, tg.x - s.px) : s.mvAng;
      s.sp.push({ ang, t: 0, dur: .9 + .1 * L, tick: 0, range: 80 + 14 * L, half: .5 + .05 * L });
      s.sprayT = Math.max(1.6, 3.4 - .3 * L);
    }
  }
  for (const p of s.sp) {
    p.t += dt; p.tick -= dt;
    for (let i = 0; i < 3; i++) { const a = p.ang + rnd(-p.half, p.half), v = rnd(60, p.range * 2.2);
      s.ps.push({ x: s.px + Math.cos(p.ang) * 10, y: s.py + Math.sin(p.ang) * 10, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: rnd(.25, .5), m: .5, c: `hsl(${rint(0, 360)},85%,78%)`, s: rnd(5, 11), k: 'mist' }); }
    if (p.tick <= 0) {
      p.tick = .1;
      for (const e of s.en) {
        if (e.dead) continue; const dx = e.x - s.px, dy = e.y - s.py, d = Math.hypot(dx, dy);
        if (d < p.range + e.r) { let da = Math.atan2(dy, dx) - p.ang; da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) < p.half + .15) paintE(e, .1 * (1 + .25 * s.up.spray) * st.dmg); }
      }
    }
  }
  s.sp = s.sp.filter(p => p.t < p.dur);
}

function director(dt) {
  const s = S; if (s.bossWarn > 0) return;
  s.burstT -= dt;
  if (s.burstT <= 0 && !s.boss) {   // 물량 돌격 웨이브
    s.burstT = 30; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, d = 400; spawn('chick', s.px + Math.cos(a) * d, s.py + Math.sin(a) * d); }
  }
  s.spawnT -= dt; if (s.spawnT > 0) return;
  const t = s.t; s.spawnT = Math.max(.28, 1.15 - t * .005) * (s.boss ? 1.6 : 1);
  if (s.en.length >= 110) return;
  const pool = [['chick', 1.4], ['caterpillar', 1.2]];
  if (t > 15) pool.push(['bee', 1.2]); if (t > 25) pool.push(['cat', .9]); if (t > 40) pool.push(['pig', .8]);
  if (t > 55) pool.push(['dog', .9]); if (t > 80) pool.push(['cow', .5]);
  for (let i = pool.length - 1; i >= 0; i--) if (!A.animals[pool[i][0]]) pool.splice(i, 1);
  if (!pool.length) return;
  let r = Math.random() * pool.reduce((a, p) => a + p[1], 0), kind = pool[0][0];
  for (const p of pool) { if ((r -= p[1]) <= 0) { kind = p[0]; break; } }
  const [x, y] = ringPos();
  if (kind === 'chick') { const n = rint(4, 7); for (let i = 0; i < n; i++) spawn('chick', x + rnd(-30, 30), y + rnd(-30, 30)); }
  else if (kind === 'caterpillar') { const n = rint(4, 6), a = rnd(0, TAU); for (let i = 0; i < n; i++) spawn('caterpillar', x + Math.cos(a) * i * 20, y + Math.sin(a) * i * 20); }
  else spawn(kind, x, y);
}
function bossLogic(dt) {
  const s = S;
  if (!s.bossSpawned && s.t >= BOSS_T) { s.bossSpawned = true; s.bossWarn = 2; showWarn(true); sfx('warn'); }
  if (s.bossWarn > 0) {
    s.bossWarn -= dt;
    if (s.bossWarn <= 0) {
      showWarn(false);
      const kind = ['cow', 'pig', 'dog', 'cat', 'bee', 'chick', 'caterpillar'].find(k => A.animals[k]);
      s.boss = kind ? spawn(kind, s.px, s.py - 380, { boss: true, size: 132, r: 46, need: 110, speed: 24, exp: 0 }) : null;
      if (!s.boss) { winGame(); return; }
      s.bossShow = true; s.bossPaint = 0;
    }
  }
}
function showWarn(on) {
  const w = $('#boss-warn'); w.classList.toggle('on', on);
  if (on) { w.innerHTML = ''; if (A.ui.boss_warning) { const i = new Image(); i.src = U(A.ui.boss_warning); w.appendChild(i); } else w.textContent = '⚠ WARNING ⚠'; }
}

function enemies(dt) {
  const s = S;
  for (const e of s.en) {
    if (e.dead) continue;
    e.t += dt; e.flash = Math.max(0, e.flash - dt); e.cd -= dt; e.stT += dt;
    const dx = s.px - e.x, dy = s.py - e.y, d = Math.hypot(dx, dy) || 1;
    let ux = dx / d, uy = dy / d, sp = e.speed;
    switch (e.kind) {
      case 'chick': { const a = Math.sin(e.t * 6 + e.wob) * .35, c = Math.cos(a), sn = Math.sin(a); [ux, uy] = [ux * c - uy * sn, ux * sn + uy * c]; break; }
      case 'caterpillar': { const w = Math.sin(e.t * 3 + e.wob) * .9; [ux, uy] = [ux - uy * w, uy + ux * w]; const l = Math.hypot(ux, uy); ux /= l; uy /= l; break; }
      case 'bee':   // 빠른 돌진: 접근 → 예고(흔들) → 직선 대시
        if (e.st === 'walk') { sp *= .8; if (e.stT > 1.4 && d < 260) { e.st = 'tele'; e.stT = 0; } }
        else if (e.st === 'tele') { sp = 0; if (e.stT > .45) { e.st = 'dash'; e.stT = 0; e.ang = Math.atan2(dy, dx); } }
        else { sp = 270; ux = Math.cos(e.ang); uy = Math.sin(e.ang); if (e.stT > .6) { e.st = 'walk'; e.stT = 0; } }
        break;
      case 'pig': if (e.st === 'walk') { if (e.cd <= 0) { e.st = 'rush'; e.stT = 0; } } else { sp *= 2.8; if (e.stT > .9) { e.st = 'walk'; e.cd = rnd(3, 4.5); } } break;
      case 'cow': if (e.cd <= 0) { e.cd = e.boss ? 4.5 : rnd(4, 5.5); s.rg.push({ x: e.x, y: e.y, r: e.r, max: e.boss ? 170 : 100, hit: false }); } break;
      case 'cat': { const w = Math.sin(e.t * 2 + e.wob) * .25; [ux, uy] = [ux - uy * w, uy + ux * w]; const l = Math.hypot(ux, uy); ux /= l; uy /= l; break; }   // 균형 추적(살짝 휘어서 접근)
      case 'dog': if (d > 200) sp *= 1.25; break;                                                                                                  // 균형 추적(멀면 따라붙음)
    }
    if (e.boss && e.cd2 === undefined) e.cd2 = 6;
    if (e.boss) { e.cd2 -= dt; if (e.cd2 <= 0) { e.cd2 = 7; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; spawn('chick', e.x + Math.cos(a) * 70, e.y + Math.sin(a) * 70); } } }
  sp *= TUNE.enSpdMul;
    const tvx = ux * sp, tvy = uy * sp;
    const tk = clamp(TUNE.enTurn * (1 - TUNE.enInertia * 0.85) * dt, 0.04, 1);
        e.vx = (e.vx || 0) + (tvx - (e.vx || 0)) * tk;
    e.vy = (e.vy || 0) + (tvy - (e.vy || 0)) * tk;
    e.x += e.kx * dt; e.y += e.ky * dt; e.kx *= .82; e.ky *= .82;
    e.x += e.vx * dt; e.y += e.vy * dt;
    if (Math.abs(ux) > .2) e.flip = ux > 0 ? 1 : -1;
    // 접촉 피해
    if (d < e.r + 7) hurt();
    // 너무 멀리 떨어진 적은 다시 가까이로
    if (!e.boss && d > 720) { const [x, y] = ringPos(); e.x = x; e.y = y; }
  }
  // 겹침 완화
  const L = s.en; for (let i = 0; i < L.length; i++) { const a = L[i]; if (a.dead || a.boss) continue;
    for (let j = i + 1; j < L.length; j++) { const b = L[j]; if (b.dead || b.boss) continue;
      const dx = b.x - a.x, dy = b.y - a.y, m = (a.r + b.r) * .85; if (Math.abs(dx) > m || Math.abs(dy) > m) continue;
      const d = Math.hypot(dx, dy) || .01; if (d < m) { const p = (m - d) / 2 / d; a.x -= dx * p * .5; a.y -= dy * p * .5; b.x += dx * p * .5; b.y += dy * p * .5; } } }
}

/* ================================================================
 * 8. 렌더링
 * ================================================================ */
function cover(img) {
  const w = img.width || img.naturalWidth, h = img.height || img.naturalHeight, k = Math.max(W / w, H / h);
  ctx.drawImage(img, (W - w * k) / 2, (H - h * k) / 2, w * k, h * k);
}
const hash = (i, j) => (((i * 73856093) ^ (j * 19349663)) >>> 0);
const MAP_HALF = M.mapHalf || 1000;      // 플레이 영역: 중앙 기준 ±1000px (바닥 타일은 무한 반복, 영역 밖은 어둡게 표시)
const CHAR_SCALE = M.charScale || 1.4;   // 토낑 렌더링 배율
function drawTiles(cx, cy) {
  const t = A.floor, tw = M.tileW || 270, th = Math.round(tw * (t.height / t.width));
  const z = (S && S.camZ) || 1;
  const vw = W / z, vh = H / z; // 현재 시야 배율에 맞춘 실제 화면 가로·세로 길이
  const i0 = Math.floor(cx / tw) - 1, j0 = Math.floor(cy / th) - 1;
  const i1 = Math.floor((cx + vw) / tw) + 1, j1 = Math.floor((cy + vh) / th) + 1;
  for (let j = j0; j <= j1; j++) {
    for (let i = i0; i <= i1; i++) {
      ctx.drawImage(t, Math.floor(i * tw - cx), Math.floor(j * th - cy), tw + 1, th + 1);
    }
  }
}
/* 바닥 데칼: 영역 전체에 흩뿌리되 발자국은 외곽일수록 자주 */
const DECAL_SIZE = { clover: 22, dirt: 30, footprint: 20, 'paint dirt': 38, 'paint foot': 24, paint: 40, rock: 28 };
function genDecals() {
  const names = DECAL_NAMES.filter(n => A.decals[n]); if (!names.length) return [];
  const foot = names.filter(n => n.startsWith('footprint')), other = names.filter(n => !n.startsWith('footprint')), out = [];
  for (let i = 0; i < (M.decalCount || 320); i++) {
    const x = rnd(-MAP_HALF, MAP_HALF), y = rnd(-MAP_HALF, MAP_HALF), e = Math.max(Math.abs(x), Math.abs(y)) / MAP_HALF;
    const pf = .05 + .5 * e * e * e;                                   // 중앙 ~5% → 가장자리 ~55%가 발자국
    const n = pick(foot.length && (Math.random() < pf || !other.length) ? foot : other), g = n.replace(/\d+$/, '');
    out.push({ n, x, y, s: (DECAL_SIZE[g] || 28) * rnd(.85, 1.2), rot: g === 'footprint' || g === 'paint foot' ? rnd(0, TAU) : rnd(-.3, .3), fl: Math.random() < .5, a: g === 'footprint' ? .85 : 1 });
  }
  return out;
}
function drawDecals(cx, cy) {
  const z = (S && S.camZ) || 1, vw = W / z, vh = H / z;
  const span = MAP_HALF * 2; // 2000px 주기로 데칼 패턴 무한 반복
  for (const d of S.dec) {
    let sx = ((d.x - cx) % span + span) % span;
    let sy = ((d.y - cy) % span + span) % span;
    if (sx > vw + 60) sx -= span;
    if (sy > vh + 60) sy -= span;
    if (sx < -60 || sx > vw + 60 || sy < -60 || sy > vh + 60) continue;
    const c = A.decals[d.n], k = d.s / Math.max(c.width, c.height), w = Math.round(c.width * k), h = Math.round(c.height * k);
    ctx.save(); ctx.translate(Math.round(sx), Math.round(sy)); ctx.rotate(d.rot); if (d.fl) ctx.scale(-1, 1);
    ctx.globalAlpha = d.a; ctx.drawImage(c, -w / 2, -h / 2, w, h); ctx.restore();
  }
}
const SIL = new Map(); let sid = 0;
function sil(c, color) {
  if (!c._id) c._id = ++sid; const k = c._id + color; let o = SIL.get(k);
  if (!o) { o = cnv(c.width, c.height); const x = o.getContext('2d'); x.drawImage(c, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, o.width, o.height); SIL.set(k, o); }
  return o;
}
function tint(c, color, a) { const o = cnv(c.width, c.height), x = o.getContext('2d'); x.drawImage(c, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = a; x.fillStyle = color; x.fillRect(0, 0, o.width, o.height); return o; }
let bossFace = null;

function drawEnemy(e, cx, cy) {
  const sx = e.x - cx, sy = e.y - cy;
  if (sx < -90 || sx > W + 90 || sy < -90 || sy > H + 90) return;
  const img = e.img, k = e.size / Math.max(img.width, img.height), w = img.width * k, h = img.height * k;
  const bob = e.dead ? -(1 - e.dyT / .5) * 14 : -Math.abs(Math.sin(e.t * 7)) * 2;
  const shake = e.st === 'tele' ? Math.sin(e.t * 60) * 2 : 0;
  ctx.save(); ctx.translate(Math.round(sx + shake), Math.round(sy + bob));
  ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(0, h / 2 - 1, w * .4, 4, 0, 0, TAU); ctx.fill();
  if (e.dead) ctx.globalAlpha = Math.max(0, e.dyT / .5);
  if (e.boss && !e.dead) { ctx.fillStyle = `rgba(150,60,200,${.18 + .1 * Math.sin(e.t * 4)})`; ctx.beginPath(); ctx.arc(0, 0, w * .62, 0, TAU); ctx.fill(); }
  ctx.scale(e.flip, 1);
  const dw = Math.round(w), dh = Math.round(h);
  ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
  if (!e.dead) {
    // 10단계 채색 마스크: 검정 → … → 크림화이트, 채색될수록 투명
    const stg = Math.min(9, Math.floor(e.paint / 10)), a = clamp(1 - e.paint / 100, 0, 1);
    const flick = e.paint > 0 ? .06 * Math.sin(e.t * 18) : 0;
    ctx.globalAlpha = clamp(a + flick, 0, 1); ctx.drawImage(sil(img, STAGE_C[stg]), -dw / 2, -dh / 2, dw, dh);
    if (e.flash > 0) { ctx.globalAlpha = Math.min(.6, e.flash * 3.5); ctx.drawImage(sil(img, '#ffffff'), -dw / 2, -dh / 2, dw, dh); }
    ctx.globalAlpha = 1;
    if (e.paint < 55) {   // 그림자 몬스터의 빨간 눈빛
      const ea = 1 - e.paint / 55, ew = Math.max(2, Math.round(w * .1)), ey = -h * .06, ex = w * .2;
      ctx.globalAlpha = ea; ctx.fillStyle = '#ff2638'; ctx.fillRect(Math.round(-ex - ew / 2), Math.round(ey), ew, ew + 1); ctx.fillRect(Math.round(ex - ew / 2), Math.round(ey), ew, ew + 1);
      ctx.globalAlpha = ea * .35; ctx.fillRect(Math.round(-ex - ew), Math.round(ey - 1), ew * 2, ew + 3); ctx.fillRect(Math.round(ex - ew), Math.round(ey - 1), ew * 2, ew + 3);
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
  if (!e.dead && e.st === 'tele') { ctx.fillStyle = '#ff4466'; ctx.font = 'bold 14px DungGeunMo,sans-serif'; ctx.textAlign = 'center'; ctx.fillText('!', Math.round(sx), Math.round(sy - h / 2 - 4)); }
  if (!e.dead && e.flash > 0 && e.paint > 0) {  // 반짝이
    ctx.fillStyle = STAGE_C[Math.min(9, Math.floor(e.paint / 10))]; const q = Math.floor(e.t * 20) % 4;
    ctx.fillRect(Math.round(sx + [-9, 8, -4, 10][q]), Math.round(sy + [-10, -6, 6, 4][q]), 3, 3);
  }
  if (e.dead) { const r = (1 - e.dyT / .5) * 28; ctx.strokeStyle = `hsla(${(e.t * 300) % 360},90%,72%,${e.dyT / .5})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(sx, sy, r, 0, TAU); ctx.stroke(); }
}
function drawPlayer(cx, cy) {
  const s = S, x = Math.round(s.px - cx), y = Math.round(s.py - cy);
  ctx.fillStyle = 'rgba(0,0,0,.32)'; ctx.beginPath(); ctx.ellipse(x, y + 18, 21, 7, 0, 0, TAU); ctx.fill();
  if (s.boost > 0) {
    const g = ctx.createRadialGradient(x, y, 4, x, y, 42 + Math.sin(T * 12) * 3); g.addColorStop(0, 'rgba(255,240,150,.8)'); g.addColorStop(1, 'rgba(255,200,40,0)');
    ctx.fillStyle = g; ctx.fillRect(x - 50, y - 50, 100, 100);
    for (let i = 0; i < 6; i++) { const a = T * 4 + i * TAU / 6; ctx.fillStyle = '#ffe680'; ctx.fillRect(Math.round(x + Math.cos(a) * 26), Math.round(y + Math.sin(a) * 26), 3, 3); }
  }
  const blink = s.inv > 0 && Math.floor(s.inv * 14) % 2 === 0;
  const anim = A.walkGun || A.walkNo || A.stand || (A._fb || (A._fb = fallbackPlayerAnim()));
  const c = anim.get(s.face, s.walkT), h = Math.round(56 * CHAR_SCALE), w = c.width * h / c.height;
  const bob = s.moving ? (anim.frames > 1 ? 0 : -Math.abs(Math.sin(s.walkT * 10)) * 3) : Math.sin(s.walkT * 3) * -1;
  const dx = Math.round(-w / 2), dy = Math.round(-h), dw = Math.round(w), dh = Math.round(h);

  ctx.save(); ctx.globalAlpha = s.over === 'fail' ? Math.max(0, 1 - s.overT) : blink ? .35 : 1;
  ctx.translate(x, Math.round(y + 18 + bob));
  if (FLIPD.includes(DIRN[s.face])) ctx.scale(-1, 1);

  // 1) 8방향 1.4px 황금비율 만화풍 외곽선
  const ol = sil(c, '#1e142b');
  const d = 1.4;
  ctx.drawImage(ol, dx - d, dy, dw, dh);
  ctx.drawImage(ol, dx + d, dy, dw, dh);
  ctx.drawImage(ol, dx, dy - d, dw, dh);
  ctx.drawImage(ol, dx, dy + d, dw, dh);
  ctx.drawImage(ol, dx - 1, dy - 1, dw, dh);
  ctx.drawImage(ol, dx + 1, dy - 1, dw, dh);
  ctx.drawImage(ol, dx - 1, dy + 1, dw, dh);
  ctx.drawImage(ol, dx + 1, dy + 1, dw, dh);

  // 2) 은은한 파스텔 화이트 발광 오라
  ctx.shadowColor = 'rgba(255, 240, 250, 0.85)';
  ctx.shadowBlur = 10;
  ctx.drawImage(c, dx, dy, dw, dh);
  ctx.shadowBlur = 0;
  ctx.restore();

  if (A.wpn.gun && s.target && !(s.moving && A.walkGun)) {
    const gh = Math.round(14 * CHAR_SCALE), gw = A.wpn.gun.width * gh / A.wpn.gun.height; ctx.save();
    ctx.translate(x + Math.cos(s.aim) * 13 * CHAR_SCALE, y + 4 + Math.sin(s.aim) * 9 * CHAR_SCALE); ctx.rotate(s.aim); if (Math.cos(s.aim) < 0) ctx.scale(1, -1);
    ctx.drawImage(A.wpn.gun, -gw * .3, -gh / 2, gw, gh); ctx.restore();
  }
  if (s.muzzle > 0) { ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(x + Math.cos(s.aim) * 24 * CHAR_SCALE) - 2, Math.round(y + 4 + Math.sin(s.aim) * 16 * CHAR_SCALE) - 2, 4, 4); }
}

function drawItems(cx, cy) {
  for (const it of S.it) {
    const sx = it.x - cx, sy = it.y - cy + it.oy; if (sx < -20 || sx > W + 20 || sy < -20 || sy > H + 20) continue;
    const bob = Math.sin(it.t * 5) * 2, img = A.items[it.type], fl = it.type !== 'exp' && it.t > 13 && Math.floor(it.t * 6) % 2 === 0;
    if (fl) continue;
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(sx, sy + 8, 6, 2.5, 0, 0, TAU); ctx.fill();
    if (img) { const z = it.type === 'exp' ? 16 : 20, k = z / Math.max(img.width, img.height); ctx.drawImage(img, Math.round(sx - img.width * k / 2), Math.round(sy - img.height * k / 2 + bob), Math.round(img.width * k), Math.round(img.height * k)); }
    else { ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText({ exp: '⭐', 'hp+1': '❤️', magnet: '🧲', boost: '⚡', bome: '💣' }[it.type], sx, sy + 5 + bob); }
  }
}
function drawBullets(cx, cy) {
  ctx.save(); ctx.globalAlpha = .85;
  for (const b of S.bu) {
    const sx = b.x - cx, sy = b.y - cy, im = A.bubble.length ? A.bubble[b.img % A.bubble.length] : null;
    if (im) { const z = 12, k = z / Math.max(im.width, im.height); ctx.drawImage(im, Math.round(sx - im.width * k / 2), Math.round(sy - im.height * k / 2), Math.round(im.width * k), Math.round(im.height * k)); }
    else { ctx.fillStyle = PASTEL[b.img % 8]; ctx.beginPath(); ctx.arc(sx, sy, 5, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillRect(Math.round(sx - 2), Math.round(sy - 3), 2, 2); }
  }
  ctx.restore();
}
function drawPencils(cx, cy) {
  for (const p of S.pc) {
    const sx = p.x - cx, sy = p.y - cy; ctx.save(); ctx.translate(sx, sy); ctx.rotate(p.st === 'fly' ? Math.atan2(p.tg.y - p.y, p.tg.x - p.x) + Math.PI / 4 : p.rot);
    const im = A.upg.pencil;
    if (im) { const z = 24, k = z / Math.max(im.width, im.height); ctx.drawImage(im, -im.width * k / 2, -im.height * k / 2, im.width * k, im.height * k); }
    else { ctx.fillStyle = '#ffb347'; ctx.fillRect(-2, -10, 4, 16); ctx.fillStyle = '#444'; ctx.fillRect(-2, 6, 4, 4); }
    ctx.restore();
    if (p.st === 'stuck') { ctx.strokeStyle = `hsla(${(T * 400) % 360},90%,70%,.7)`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sx, sy, 9 + Math.sin(T * 30) * 2, 0, TAU); ctx.stroke(); }
  }
}
function drawFx(cx, cy) {
  for (const r of S.rg) { ctx.strokeStyle = `rgba(150,60,200,${.7 * (1 - r.r / r.max) + .2})`; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(r.x - cx, r.y - cy, r.r, 0, TAU); ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1.5; ctx.stroke(); }
  for (const p of S.ps) {
    const a = clamp(p.l / p.m, 0, 1), sx = p.x - cx, sy = p.y - cy; ctx.globalAlpha = p.k === 'mist' ? a * .5 : a; ctx.fillStyle = p.c;
    if (p.k === 'mist') { ctx.beginPath(); ctx.arc(sx, sy, p.s * (1.4 - a * .4), 0, TAU); ctx.fill(); } else ctx.fillRect(Math.round(sx), Math.round(sy), p.s, p.s);
  }
  ctx.globalAlpha = 1;
}
function drawBombFx() {
  const s = S; if (s.bomb > 0) {
    const k = 1 - s.bomb / (s.over === 'clear' ? 1.2 : 1), r = k * 460;
    for (let i = 0; i < 7; i++) { ctx.strokeStyle = RAINBOW[i]; ctx.globalAlpha = (1 - k) * .8; ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(W / 2, H / 2, Math.max(0, r - i * 12), 0, TAU); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
  if (s.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${s.flash})`; ctx.fillRect(0, 0, W, H); }
  if (s.hurtF > 0) { const g = ctx.createRadialGradient(W / 2, H / 2, 160, W / 2, H / 2, 420); g.addColorStop(0, 'rgba(255,40,70,0)'); g.addColorStop(1, `rgba(255,40,70,${s.hurtF * 1.6})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
}

/* ---- HUD ---- */
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function seg(cx, cy, r, s, e, col, a) {
  ctx.save(); ctx.globalAlpha = a; ctx.lineCap = 'round';
  ctx.strokeStyle = '#1e1630'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(cx, cy, r, Math.min(s, e), Math.max(s, e)); ctx.stroke();
  ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.stroke(); ctx.restore();
}
function fan(cx, cy, r, a0, dir, cb) {
  const span = Math.PI / 2, gap = .09, sg = (span - gap * 6) / 7;
  for (let i = 0; i < 7; i++) { const s = a0 + dir * i * (sg + gap); cb(i, s, s + dir * sg); }
}
function faceAt(cx, cy, sz, img) {
  if (img) ctx.drawImage(img, Math.round(cx - sz / 2), Math.round(cy - sz / 2), sz, sz);
  else { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, sz / 2, 0, TAU); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#222'; ctx.stroke(); }
}
// 걷기/대기 스프라이트의 머리 부분을 정사각형으로 잘라 원형 프레임 안쪽에 꽉 차게 그림
let headCache = null;
function headInFrame(cx, cy, sz) {
  if (!headCache) {
    const an = A.stand || A.walkGun || A.walkNo; if (!an) return;
    const c = an.get(2, 0), side = Math.min(c.width, c.height * .46);   // 정면 방향, 위쪽 46%가 머리(귀 포함)
    const o = cnv(Math.round(side), Math.round(side)); o.getContext('2d').drawImage(c, (c.width - side) / 2, 0, side, side, 0, 0, o.width, o.height);
    headCache = o;
  }
  const r = sz / 2 - 2; ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.clip();
  ctx.fillStyle = '#dfe6ff'; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.drawImage(headCache, Math.round(cx - r), Math.round(cy - r), Math.round(r * 2), Math.round(r * 2)); ctx.restore();
}
function drawHud() {
  const s = S;
  // 최상단 경험치 바
  ctx.fillStyle = '#c9bfe8'; ctx.fillRect(0, 0, W, 13);
  const g = ctx.createLinearGradient(0, 0, W, 0); ['#ffb3c7', '#ffd9a8', '#fff3a8', '#b8f0c4', '#a8dcff', '#c9b8ff'].forEach((c, i) => g.addColorStop(i / 5, c));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W * clamp(s.exp / s.need, 0, 1), 13);
  ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillRect(0, 1, W * clamp(s.exp / s.need, 0, 1), 3);
  ctx.font = '10px DungGeunMo,sans-serif'; ctx.textAlign = 'left'; ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.fillStyle = '#5a4a8a'; ctx.strokeText('Lv.' + s.lvl, 5, 10); ctx.fillText('Lv.' + s.lvl, 5, 10);
  // 생존 타이머
  const m = Math.floor(s.t / 60), sec = Math.floor(s.t % 60), tx = `${m}:${String(sec).padStart(2, '0')}`;
  ctx.fillStyle = '#ffadc9'; rr(W / 2 - 32, 17, 64, 20, 10); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke();
  ctx.font = '14px DungGeunMo,sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#c25a86'; ctx.lineWidth = 3; ctx.strokeText(tx, W / 2, 32); ctx.fillText(tx, W / 2, 32);
  // 좌하단: 토낑 얼굴 + 무지개 부채꼴 체력
  const fx = 40, fy = H - 40 - 20, fs = 56, fr = fs / 2 + 2;   // 하단에서 20px 위로, 부채꼴은 프레임 바깥 곡선에 밀착
  fan(fx, fy, fr, -Math.PI / 2, 1, (i, a, b) => {
    if (i >= s.hpMax) { seg(fx, fy, fr, a, b, '#ffffff', .1); return; }
    seg(fx, fy, fr, a, b, RAINBOW[i], i < s.hp ? 1 : .13);
  });
  headInFrame(fx, fy, fs);       // 프레임 안쪽을 토낑 얼굴로 꽉 채움
  faceAt(fx, fy, fs, A.ui.face); // 그 위에 원형 프레임
  // 좌상단: 보스 정화 게이지
  if (s.bossShow && s.boss) {
    if (!bossFace && A.ui.face) bossFace = tint(A.ui.face, '#4a1f6b', .55);
    const bx = 40, by = 70, filled = s.bossPaint / 100 * 7;
    fan(bx, by, fr, Math.PI / 2, -1, (i, a, b) => {
      const f = clamp(filled - i, 0, 1); seg(bx, by, fr, a, b, RAINBOW[i], .12 + .88 * f);
    });
    faceAt(bx, by, fs, bossFace || A.ui.face);
  }
  // 가상 조이스틱
  if (joy.on) {
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(joy.ox, joy.oy, 40, 0, TAU); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.arc(joy.ox, joy.oy, 40, 0, TAU); ctx.fill();
    const dx = joy.x - joy.ox, dy = joy.y - joy.oy, l = Math.hypot(dx, dy) || 1, k = Math.min(l, 40) / l;
    ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(joy.ox + dx * k, joy.oy + dy * k, 16, 0, TAU); ctx.fill();
  } else if (s.t < 6) {
    ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.beginPath(); ctx.arc(W * .58, H - 90, 42, 0, TAU); ctx.fill();
    ctx.font = '13px DungGeunMo,sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 3;
    ctx.strokeText('화면을 드래그해서 이동!', W / 2, H - 150); ctx.fillText('화면을 드래그해서 이동!', W / 2, H - 150);
  }
}

function renderPlay() {
  const s = S, sk = s.shake > 0 ? s.shake * 14 : 0, z = s.camZ || 1;
  const cx = s.camX - (W / 2) / z + (sk ? rnd(-sk, sk) : 0), cy = s.camY - (H / 2) / z + (sk ? rnd(-sk, sk) : 0);
  ctx.save(); ctx.scale(z, z);
  drawTiles(cx, cy); drawDecals(cx, cy); drawItems(cx, cy);
  const list = s.en.map(e => ({ y: e.y, f: () => drawEnemy(e, cx, cy) })); list.push({ y: s.py + 16, f: () => drawPlayer(cx, cy) });
  list.sort((a, b) => a.y - b.y); for (const o of list) o.f();
  drawBullets(cx, cy); drawPencils(cx, cy); drawFx(cx, cy);
  ctx.restore();
  drawBombFx(); drawHud();
}

/* 실시간 테스트 튜닝 패널 (T키 또는 ?test 로 열기/닫기) */
/* 실시간 테스트 튜닝 패널 (T키 토글 + 자동 영구 저장) */
(function initTuneUI() {
  const ITEMS = [
    ['grp', '🐰 캐릭터 조작 물리'],
    ['maxSpd', '최고속도', 50, 250, 5],
    ['accel', '출발/선회 가속도', 2, 30, 1],
    ['friction', '정지 감속/마찰', 2, 30, 1],
    ['turnBrake', '급선회 브레이크', 0.5, 4.0, 0.1],
    ['grp', '👾 몬스터 추적 물리'],
    ['enSpdMul', '몬스터 이동속도 배율', 0.3, 2.0, 0.05],
    ['enInertia', '추적 관성 (묵직함)', 0.0, 0.98, 0.02],
    ['enTurn', '선회 감도', 1.0, 15.0, 0.5],
    ['grp', '🎥 카메라 & 시야'],
    ['camLead', '전방 시야 선행', 0, 100, 2],
    ['camSmooth', '추적 부드러움', 1, 20, 0.5],
    ['zoomNormal', '평상시 시야 배율', 0.6, 1.4, 0.02],
    ['zoomBoss', '보스/다수 시야 배율', 0.5, 1.2, 0.02]
  ];
  const p = el('div', ''); p.id = 'tune-panel';
  if (QS.has('test')) p.classList.add('on');
  p.innerHTML = '<h3>🛠 물리·카메라 테스트 <span style="font-size:10px;color:#8fe6b0">[자동저장]</span></h3>';
  const inputs = {};
  for (const it of ITEMS) {
    if (it[0] === 'grp') { p.appendChild(el('div', 'grp', it[1])); continue; }
    const [k, label, min, max, step] = it;
    const lb = el('label', ''); const sp = el('span', '', `<i>${label}</i><b id="tv-${k}">${TUNE[k]}</b>`);
    const inp = el('input', ''); Object.assign(inp, { type: 'range', min, max, step, value: TUNE[k] });
    inp.addEventListener('input', () => {
      TUNE[k] = +inp.value;
      $('#tv-' + k).textContent = TUNE[k];
      localStorage.setItem('ABC_TUNE', JSON.stringify(TUNE)); // 움직이는 즉시 영구 자동 저장!
    });
    inputs[k] = inp;
    lb.append(sp, inp); p.appendChild(lb);
  }
  const btns = el('div', 'tbtns');
  const rst = el('button', '', '초기화');
  rst.onclick = () => {
    Object.assign(TUNE, DEFAULT_TUNE);
    localStorage.removeItem('ABC_TUNE');
    for (const k in inputs) { inputs[k].value = TUNE[k]; $('#tv-' + k).textContent = TUNE[k]; }
  };
  const cp = el('button', '', '수치 복사');
  cp.onclick = () => { navigator.clipboard?.writeText(JSON.stringify(TUNE, null, 2)); cp.textContent = '복사됨!'; setTimeout(() => cp.textContent = '수치 복사', 1000); };
  const cl = el('button', '', '닫기(T)');
  cl.onclick = () => p.classList.remove('on');
  btns.append(rst, cp, cl); p.appendChild(btns);
  $('#ui').appendChild(p);
  addEventListener('keydown', e => { if (e.key.toLowerCase() === 't') p.classList.toggle('on'); });
})();

function renderTitle() {
  if (A.titleBg) cover(A.titleBg); else { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2a2147'); g.addColorStop(1, '#0b0a14'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  if (A.titleLogo) {   // 배경과 동일 위치·크기(cover)로 겹쳐서 로고 글씨만 나타남
    const a = clamp((T - 1) / 1.8, 0, 1);
    if (a > 0) { ctx.globalAlpha = a; cover(A.titleLogo); ctx.globalAlpha = 1; }
  }
  if (!A.titleBg) for (let i = 0; i < 24; i++) { const a = (Math.sin(T * 1.3 + i * 7.1) + 1) / 2; ctx.fillStyle = `hsla(${i * 40 % 360},90%,80%,${a * .8})`; const x = (i * 97) % W, y = (i * 53 + T * 10 * (1 + i % 3)) % H; ctx.fillRect(Math.round(x), Math.round(y), 3, 3); }
}
function renderLobby() {
  if (A.lobby && A.lobby.length) {
    const n = A.lobby.length, fps = M.lobbyFps || 6;
    const idx = Math.floor(T * fps) % n; // 리버스 없이 0 -> 마지막 프레임 정방향 반복!
    cover(A.lobby[idx]);
  }
  else {
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#ffe8f5'); g.addColorStop(1, '#fff8e2');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
}
function render() {
  ctx.setTransform(PX, 0, 0, PX, 0, 0); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1; ctx.textBaseline = 'alphabetic';
  ctx.clearRect(0, 0, W, H);
  if (state === 'title') renderTitle(); else if (state === 'lobby') renderLobby(); else if (S) renderPlay();
}

/* ================================================================
 * 9. 메인 루프 & 부팅
 * ================================================================ */
let last = performance.now();
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now; T += dt;
  if (state === 'play') sim(dt);
  render(); requestAnimationFrame(frame);
}
(async function boot() {
  requestAnimationFrame(frame);
  await loadAll(p => { $('#lbar').style.width = (p * 100) + '%'; });
  console.log('[ABC] 로드됨:', LOG.ok); if (LOG.miss.length) console.warn('[ABC] 없는 에셋(도형/자동탐색 폴백 사용):', LOG.miss);
  if (DEBUG && LOG.miss.length) $('#lmsg').textContent = '누락 ' + LOG.miss.length + '개 (콘솔 참고)';
  $('#loading').remove(); goTitle();
})();
if (DEBUG) window.__abc = { get S() { return S; }, startBattle, goLobby, goTitle, A, LOG, get state() { return state; }, sim };
})();
