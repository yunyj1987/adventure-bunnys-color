/* Adventure Bunny's Color (ABC) — 모바일 세로 2D 탑다운 뱀서라이크 */
(() => {
'use strict';
 
const uiLocationPlaque = new Image();
uiLocationPlaque.src = 'img/pixel/for_UI/ui_location_plaque.png';
uiLocationPlaque.onload = () => {
  const c = document.createElement('canvas');
  c.width = uiLocationPlaque.width;
  c.height = uiLocationPlaque.height;
  const g = c.getContext('2d');
  g.drawImage(uiLocationPlaque, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height);
  for (let i = 0; i < d.data.length; i += 4) {
    if (d.data[i + 1] > 140 && d.data[i + 1] > d.data[i] + 30 && d.data[i + 1] > d.data[i + 2] + 30) {
      d.data[i + 3] = 0;
    }
  }
  g.putImageData(d, 0, 0);
  uiLocationPlaque._clean = c;
};

/* ================================================================
 * 0. 기본 설정
 * ================================================================ */
const W = 360, H = 640, PX = 2;
(function injectCartoonTypography() {
  if (document.getElementById('abc-cartoon-font')) return;
  const lk = document.createElement('link');
  lk.id = 'abc-cartoon-font'; lk.rel = 'stylesheet';
  lk.href = 'https://googleapis.com';
  document.head.appendChild(lk);
  const st = document.createElement('style');
  st.textContent = `
    body, #ui, #ui * {
      font-family: 'Jua', 'Fredoka', 'DungGeunMo', sans-serif !important;
      letter-spacing: 0.3px;
      -webkit-text-stroke: 0 !important;
    }
    #ui h2, #ui .bigtxt, #ui .doll-name {
      color: #fff8e7 !important;
      text-shadow: -1.5px -1.5px 0 #6e4f3a, 1.5px -1.5px 0 #6e4f3a, -1.5px 1.5px 0 #6e4f3a, 1.5px 1.5px 0 #6e4f3a, 0 3px 0 #6e4f3a !important;
    }
    #ui .isl-skin .isl-t {
      color: #4a2c18 !important;
      text-shadow: 0 1px 0 rgba(255,255,255,.85) !important;
    }
    #ui .fbtn, #ui .st-b, #ui .upbtn {
      text-shadow: -1px -1px 0 #6e4f3a, 1px -1px 0 #6e4f3a, -1px 1px 0 #6e4f3a, 1px 1px 0 #6e4f3a, 0 2px 0 #6e4f3a !important;
    }
    #ui .card b {
      color: #c23b75 !important;
      font-size: 13px !important;
      text-shadow: none !important;
    }
  `;
  document.head.appendChild(st);
})();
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
/* [추가] 노치/홈바 safe-area-inset 측정: env() 값을 가진 보이지 않는 프로브의 padding 을 읽는다 */
const SAFE = { t: 0, r: 0, b: 0, l: 0 };
function readSafe() {
  try {
    const p = document.createElement('div');
    p.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
    document.documentElement.appendChild(p); const cs = getComputedStyle(p);
    SAFE.t = parseFloat(cs.paddingTop) || 0; SAFE.r = parseFloat(cs.paddingRight) || 0; SAFE.b = parseFloat(cs.paddingBottom) || 0; SAFE.l = parseFloat(cs.paddingLeft) || 0;
    p.remove();
    const rs = document.documentElement.style; rs.setProperty('--sat', SAFE.t + 'px'); rs.setProperty('--sar', SAFE.r + 'px'); rs.setProperty('--sab', SAFE.b + 'px'); rs.setProperty('--sal', SAFE.l + 'px');
  } catch (_) { }
}
function fit() {
  readSafe();   // 안전 영역(노치·제스처 바)을 뺀 공간 안에서 9:16 스테이지를 맞춘다
  const aw = Math.max(100, innerWidth - SAFE.l - SAFE.r), ah = Math.max(100, innerHeight - SAFE.t - SAFE.b);
  const w = Math.min(aw, ah * 9 / 16), h = w * 16 / 9;
  stage.style.width = w + 'px'; stage.style.height = h + 'px';
  ui.style.transform = `scale(${w / W})`;
}
addEventListener('resize', fit); addEventListener('orientationchange', fit); fit();
if (window.visualViewport) visualViewport.addEventListener('resize', fit);
document.addEventListener('touchstart', () => {}, { passive: true }); // iOS :active 활성화

/* ================================================================
 * 1. 에셋 로딩 + 크로마키(#00FF00 → 투명)
 * ================================================================ */
const A = { ui: {}, wpn: {}, upg: {}, items: {}, bubble: [], animals: {}, floor: null, decals: {}, lobby: [],
  stand: null, walkGun: null, walkNo: null, titleBg: null, titleLogo: null };
const LOG = { ok: [], miss: [] };
const enc = p => encodeURI(p).replace(/#/g, '%23');
const loadImg = p => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = enc(p) + '?v=1'; });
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
    for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) if (xx < 2 || y < 2 || xx >= w - 2 || y >= h - 2) d[(y * w + xx) * 4 + 3] = 0;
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
  } else {                           // 전역 키잉 + 가장자리 초록 번짐(그린 스필) 3회 침식 제거
    for (let o = 0; o < d.length; o += 4) if (gStrict(d[o], d[o + 1], d[o + 2]) || gDark(d[o], d[o + 1], d[o + 2])) d[o + 3] = 0;
    for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) if (xx < 2 || y < 2 || xx >= w - 2 || y >= h - 2) d[(y * w + xx) * 4 + 3] = 0;
    for (let pass = 0; pass < 3; pass++) {
      const del = [];
      for (let y = 1; y < h - 1; y++) for (let xx = 1; xx < w - 1; xx++) {
        const k = y * w + xx, o = k * 4; if (!d[o + 3]) continue;
        if (d[(k - 1) * 4 + 3] && d[(k + 1) * 4 + 3] && d[(k - w) * 4 + 3] && d[(k + w) * 4 + 3]) continue;
        if (d[o + 1] - d[o] > 18 && d[o + 1] - d[o + 2] > 18) del.push(o + 3);
      }
      for (const o of del) d[o] = 0;
    }
    // 외곽 2px 안쪽까지 남은 초록빛 색조(Despill)를 무채색/보랏빛으로 중화
    const a0 = new Uint8Array(w * h); for (let k = 0; k < w * h; k++) a0[k] = d[k * 4 + 3];
    for (let y = 1; y < h - 1; y++) for (let xx = 1; xx < w - 1; xx++) {
      const k = y * w + xx; if (!a0[k]) continue;
      const nearEmpty = !a0[k - 1] || !a0[k + 1] || !a0[k - w] || !a0[k + w];
      const o = k * 4, m = Math.max(d[o], d[o + 2]);
      if (nearEmpty && d[o + 1] > m) d[o + 1] = m;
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
/* 붓활 에셋: 알파 영역으로 자르고(trim) 방향을 가로세로 비율로 추정 (_rot = 스프라이트가 향하는 각도) */
function brTrimCv(c, kind) {
  const w = c.width, h = c.height, g = c.getContext('2d', { willReadFrequently: true }), d = g.getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 12) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return null;
  const ow = x1 - x0 + 1, oh = y1 - y0 + 1;
  const o = document.createElement('canvas'); o.width = ow; o.height = oh;
  const og = o.getContext('2d', { willReadFrequently: true });
  og.drawImage(c, x0, y0, ow, oh, 0, 0, ow, oh);
  if (kind === 'bow') {
    const id = og.getImageData(0, 0, ow, oh), pd = id.data;
    const maxStrW = Math.max(4, Math.round(ow * 0.09));
    // 위·아래 끝(12%)을 제외한 중앙 영역에서 왼쪽(x < ow * 0.45)에 있는 얇은 일자 시위 픽셀만 제거
    for (let y = Math.round(oh * 0.12); y < Math.round(oh * 0.88); y++) {
      let run = 0, sx = -1;
      for (let x = 0; x < Math.round(ow * 0.45); x++) {
        const a = pd[(y * ow + x) * 4 + 3];
        if (a > 12) { if (sx < 0) sx = x; run++; }
        else if (run > 0) { if (run <= maxStrW) { for (let k = sx; k < x; k++) pd[(y * ow + k) * 4 + 3] = 0; } run = 0; sx = -1; }
      }
      if (run > 0 && run <= maxStrW) { for (let k = sx; k < sx + run; k++) pd[(y * ow + k) * 4 + 3] = 0; }
    }
    og.putImageData(id, 0, 0);
  }
  const ar = ow / oh;
  o._rot = kind === 'bow' ? (ar < .75 ? 0 : ar > 1.33 ? -Math.PI / 2 : -Math.PI / 4) : (ar > 1.33 ? 0 : ar < .75 ? -Math.PI / 2 : -Math.PI / 4);
  return o;
}
function brSplitSheet(c) {   // 3x3 화살 시트 → 9칸 배열
  const cw = Math.floor(c.width / 3), ch = Math.floor(c.height / 3), out = [];
  for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) {
    const cell = document.createElement('canvas'); cell.width = cw; cell.height = ch; cell.getContext('2d').drawImage(c, q * cw, r * ch, cw, ch, 0, 0, cw, ch);
    out.push(brTrimCv(cell, 'arrow'));
  }
  return out;
}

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
const ANIMAL_FILES = { bee: 'animal-bee.png', cat: 'animal-cat.png', caterpillar: 'animal-caterpillar.png', chick: 'animal-chick.png', cow: 'animal-cow.png', dog: 'animal-dog.png', pig: 'animal-pig.png', sheep: 'animal-sheep.png' };
async function loadAnimals() {
  await Promise.all(Object.entries(ANIMAL_FILES).map(async ([k, f]) => { A.animals[k] = await loadAnimalSprite(1, k, (M.animals && M.animals[k]) || f); }));
}
/* 바닥 데칼 20종 (map/st.1 object/) */
const DECAL_NAMES = ['clover1', 'clover2', 'dirt1', 'dirt2', 'dirt3', 'dirt4', 'footprint1', 'footprint2', 'footprint3', 'footprint4',
  'paint dirt1', 'paint dirt2', 'paint foot1', 'paint foot2', 'paint1', 'paint2', 'paint3', 'paint4', 'rock1', 'rock2'];
/* [추가] 스테이지 N 의 발자국 footprint1~8 + 오브젝트 stN obj1~8 (스테이지 1은 기존 데칼에 추가) */
const stageDecalNames = n => [...Array.from({ length: 8 }, (_, i) => 'footprint' + (i + 1)), ...Array.from({ length: 8 }, (_, i) => `st${n} obj${i + 1}`)];
for (const nm of stageDecalNames(1)) if (!DECAL_NAMES.includes(nm)) DECAL_NAMES.push(nm);
/* [추가] 스테이지 동물 로더: character/st.N/ 우선, 없으면 animals/st.N/ (animal-xxx.png · xxx.png 등 파일명 후보 자동 탐색) */
/* 그림이 이미지 가장자리(2px)에 닿아 있으면 chroma 가 테두리 2px 를 지워 잘리므로, 그 경우에만 초록 여백 4px 를 덧댄다 */
function edgePad(c) {
  const w = c.width, h = c.height, d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
  let touch = false;
  for (let y = 0; y < h && !touch; y++) for (let x = 0; x < w; x++) {
    if (!(x < 2 || y < 2 || x >= w - 2 || y >= h - 2)) { x = Math.max(x, w - 3); continue; }
    const o = (y * w + x) * 4; if (d[o + 3] > 40 && !gLoose(d[o], d[o + 1], d[o + 2])) { touch = true; break; }
  }
  if (!touch) return c;
  const P = 4, o = cnv(w + P * 2, h + P * 2), g = o.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#00ff00'; g.fillRect(0, 0, o.width, o.height); g.drawImage(c, P, P); return o;
}
async function loadAnimalSprite(n, kind, hint) {
  const dirs = ['animals/chapter.' + n, 'animals/st.' + n];
  const names = [hint, 'animal-' + kind + '.png', kind + '.png'].filter((v, i, a) => v && a.indexOf(v) === i);
  for (const d of dirs) for (const nm of names) { const i = await loadImg(BASE + d + '/' + nm); if (i) { LOG.ok.push(d + '/' + nm); return chroma(edgePad(fromImg(i)), 'flood'); } }
  LOG.miss.push('animals/st.' + n + '/' + kind); return null;
}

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
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) { const o = cnv(Math.round(cw), Math.round(ch)); o.getContext('2d').drawImage(f, c * cw, r * ch, cw, ch, 0, 0, o.width, o.height); cells.push(cellClean(o)); }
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
const TYPES = {   
  chick_gold: { r: 15, size: 42, need: 3, speed: 60, exp: 3, ai: 'swarm' },
  ladybug: { r: 15, size: 40, need: 3, speed: 74, exp: 3, ai: 'zigzag' },
  snail: { r: 18, size: 48, need: 8, speed: 34, exp: 5, ai: 'tank' },
  mole: { r: 17, size: 46, need: 6, speed: 56, exp: 4, ai: 'charge' },
  hen: { r: 18, size: 48, need: 6, speed: 52, exp: 4, ai: 'chase' },
  crab_red: { r: 17, size: 46, need: 5, speed: 64, exp: 4, ai: 'zigzag' },
  duck_white: { r: 17, size: 46, need: 5, speed: 58, exp: 4, ai: 'chase' },
  frog: { r: 16, size: 44, need: 5, speed: 72, exp: 4, ai: 'leap' },
  deer_spot: { r: 18, size: 50, need: 7, speed: 76, exp: 5, ai: 'leap' },
  fox_arctic: { r: 18, size: 48, need: 8, speed: 78, exp: 5, ai: 'zigzag' },
  hedgehog_pink: { r: 17, size: 46, need: 9, speed: 52, exp: 5, ai: 'spin' },
  boar_tusk: { r: 21, size: 56, need: 14, speed: 62, exp: 8, ai: 'charge' },
  koala_baby: { r: 18, size: 48, need: 8, speed: 50, exp: 5, ai: 'chase' },
  owl_snow: { r: 17, size: 48, need: 7, speed: 68, exp: 5, ai: 'ranged' },
  panda_red: { r: 21, size: 56, need: 15, speed: 46, exp: 8, ai: 'tank' },
  raccoon_bandit: { r: 18, size: 48, need: 8, speed: 70, exp: 5, ai: 'zigzag' },
  beaver_dam: { r: 19, size: 50, need: 10, speed: 54, exp: 6, ai: 'tank' },
  crab_king: { r: 18, size: 48, need: 9, speed: 68, exp: 6, ai: 'zigzag' },
  fish_clown: { r: 16, size: 44, need: 7, speed: 76, exp: 5, ai: 'swarm' },
  lobster_blue: { r: 19, size: 52, need: 12, speed: 58, exp: 7, ai: 'charge' },
  octopus_pink: { r: 19, size: 52, need: 11, speed: 52, exp: 7, ai: 'ranged' },
  parrot_macaw: { r: 17, size: 46, need: 8, speed: 80, exp: 6, ai: 'zigzag' },
  turtle_sea: { r: 21, size: 56, need: 18, speed: 40, exp: 9, ai: 'tank' },
  whale_baby: { r: 23, size: 62, need: 22, speed: 44, exp: 11, ai: 'tank' },
  elephant_calf: { r: 24, size: 64, need: 24, speed: 42, exp: 12, ai: 'tank' },
  giraffe_sun: { r: 21, size: 58, need: 16, speed: 62, exp: 9, ai: 'ranged' },
  hippo_pink: { r: 23, size: 62, need: 22, speed: 46, exp: 11, ai: 'charge' },
  lion_mane: { r: 21, size: 58, need: 18, speed: 74, exp: 10, ai: 'charge' },
  monkey_gold: { r: 18, size: 48, need: 11, speed: 82, exp: 7, ai: 'leap' },
  rhino_armor: { r: 23, size: 62, need: 23, speed: 58, exp: 12, ai: 'charge' },
  tiger_white: { r: 21, size: 58, need: 18, speed: 78, exp: 10, ai: 'leap' },
  zebra_stripe: { r: 20, size: 54, need: 14, speed: 76, exp: 8, ai: 'chase' },
  alpaca_fluff: { r: 20, size: 54, need: 16, speed: 64, exp: 9, ai: 'chase' },
  narwhal_ice: { r: 21, size: 58, need: 19, speed: 72, exp: 11, ai: 'charge' },
  penguin_king: { r: 18, size: 48, need: 14, speed: 68, exp: 8, ai: 'swarm' },
  polarbear_cub: { r: 24, size: 64, need: 26, speed: 48, exp: 13, ai: 'tank' },
  reindeer_star: { r: 20, size: 56, need: 18, speed: 80, exp: 10, ai: 'leap' },
  seal_white: { r: 19, size: 52, need: 15, speed: 62, exp: 9, ai: 'charge' },
  snowbunny_royal: { r: 17, size: 46, need: 13, speed: 88, exp: 8, ai: 'leap' },
  walrus_tusk: { r: 24, size: 64, need: 28, speed: 44, exp: 14, ai: 'tank' },

// 모든 몬스터 이미지 크기(size) 2배 확대 + 이동 속도(speed) 10% 감속
  chick: { size: 52, r: 16, need: 2, speed: 76, exp: 1 },        // 빠른 물량형
  caterpillar: { size: 60, r: 18, need: 3, speed: 67, exp: 1 }, // 빠른 물량형
  bee: { size: 56, r: 16, need: 3, speed: 65, exp: 2 },          // 직선 돌진형
  cat: { size: 60, r: 18, need: 5, speed: 52, exp: 2 },         // 균형 추적형
  dog: { size: 64, r: 20, need: 6, speed: 50, exp: 2 },         // 균형 추적형
  pig: { size: 104, r: 34, need: 14, speed: 31, exp: 4 },       // 탱커
  cow: { size: 120, r: 40, need: 20, speed: 25, exp: 6 }        // 탱커
};

/* ================================================================
 * [추가] 스테이지 데이터 테이블 STAGES (1~5단계 확장형)
 *  - 스테이지 1은 기본 내장(기존 에셋 로더 사용). 2~5는 manifest.js 의 `stages: { 2: {...} }` 만 추가하면 자동 등록.
 *  - 항목: name{ko,en,jp} · theme{color,dark} · floor · decalDir/decals · animalDir/animals · spawn[[kind,weight,unlockSec]]
 *          goalTime(생존 목표=보스 출현 시간) · boss{kinds,size,r,need,speed} · swarm · reward(클리어 시 무지개 물감)
 *  - 동물 spec 은 'animal-xxx.png' 문자열 또는 {file,size,r,need,speed,exp,ai} (ai: 기존 행동 패턴 chick/caterpillar/bee/cat/dog/pig/cow)
 * ================================================================ */
const TYPES_BASE = JSON.parse(JSON.stringify(TYPES));
const STAGE_MAX = 25;
const STAGE_THEME = ['#a5e57f', '#c4a8ff', '#8fd8ff', '#ffb36b', '#e6f4ff'];
const STAGE_LOCK = !!M.stageLock;
const CH_PRESETS = {
  1: { name: { ko: '파스텔 초원', en: 'Pastel Meadow', jp: 'パステルそうげん' }, boss: 'cat', swarm: 'chick',
    add: ['chick_gold', 'ladybug', 'snail', 'mole', 'hen', 'crab_red', 'duck_white', 'frog'],
    animals: { sheep: { ai: 'hop', size: 72, r: 22, need: 7, speed: 48, exp: 3 } } },
  2: { name: { ko: '깊은 버섯 숲', en: 'Deep Mushroom Forest', jp: 'ふかいキノコのもり' }, boss: 'fox', swarm: 'deer',
    add: ['deer_spot', 'fox_arctic', 'hedgehog_pink', 'boar_tusk', 'koala_baby', 'owl_snow', 'panda_red', 'raccoon_bandit'],
    animals: {
      deer: { ai: 'chick', size: 56, r: 17, need: 3, speed: 70, exp: 1 }, hedgehog: { ai: 'spit_spore', size: 52, r: 16, need: 3, speed: 62, exp: 1 },
      fox: { ai: 'bee', size: 58, r: 17, need: 4, speed: 62, exp: 2 }, owl: { ai: 'swoop', size: 56, r: 16, need: 4, speed: 64, exp: 2 },
      raccoon: { ai: 'cat', size: 62, r: 19, need: 6, speed: 52, exp: 2 }, koala: { ai: 'dog', size: 64, r: 20, need: 6, speed: 50, exp: 2 },
      hog: { ai: 'pig', size: 104, r: 34, need: 14, speed: 31, exp: 4 }, panda: { ai: 'cow', size: 116, r: 38, need: 18, speed: 26, exp: 5 } } },
  3: { name: { ko: '반짝이는 물감 해변', en: 'Sparkling Paint Beach', jp: 'きらきら絵の具ビーチ' }, boss: 'parrot', swarm: 'beaver',
    add: ['beaver_dam', 'crab_king', 'fish_clown', 'lobster_blue', 'octopus_pink', 'parrot_macaw', 'turtle_sea', 'whale_baby'],
    animals: {
      beaver: { ai: 'chick', size: 54, r: 16, need: 3, speed: 72, exp: 1 }, crab: { ai: 'strafe', size: 58, r: 18, need: 3, speed: 64, exp: 1 },
      fish: { ai: 'bee', size: 56, r: 16, need: 4, speed: 66, exp: 2 }, parrot: { ai: 'cat', size: 62, r: 18, need: 6, speed: 54, exp: 3 },
      octopus: { ai: 'ink_shot', size: 76, r: 22, need: 8, speed: 48, exp: 3 }, turtle: { ai: 'shell_guard', size: 90, r: 28, need: 12, speed: 34, exp: 4 },
      lobster: { ai: 'pig', size: 92, r: 30, need: 13, speed: 34, exp: 4 }, whale: { ai: 'cow', size: 124, r: 42, need: 22, speed: 24, exp: 6 } } },
  4: { name: { ko: '노을빛 사바나', en: 'Sunset Savanna', jp: 'ゆうやけサバンナ' }, boss: 'giraffe', swarm: 'monkey',
    add: ['elephant_calf', 'giraffe_sun', 'hippo_pink', 'lion_mane', 'monkey_gold', 'rhino_armor', 'tiger_white', 'zebra_stripe'],
    animals: {
      monkey: { ai: 'chick', size: 56, r: 17, need: 4, speed: 72, exp: 2 }, zebra: { ai: 'stampede', size: 70, r: 20, need: 6, speed: 60, exp: 2 },
      lion: { ai: 'dog', size: 72, r: 22, need: 8, speed: 52, exp: 3 }, tiger: { ai: 'cat', size: 72, r: 22, need: 9, speed: 56, exp: 4 },
      giraffe: { ai: 'dog', size: 104, r: 30, need: 10, speed: 46, exp: 4 }, hippo: { ai: 'pig', size: 112, r: 36, need: 16, speed: 30, exp: 5 },
      rhino: { ai: 'pig', size: 108, r: 36, need: 16, speed: 32, exp: 5 }, elephant: { ai: 'stomp_wave', size: 124, r: 42, need: 22, speed: 24, exp: 6 } } },
  5: { name: { ko: '신비의 설산 성역', en: 'Mystic Snow Sanctuary', jp: 'しんぴのせつざんせいいき' }, boss: 'tiger', swarm: 'penguin',
    add: ['alpaca_fluff', 'narwhal_ice', 'penguin_king', 'polarbear_cub', 'reindeer_star', 'seal_white', 'snowbunny_royal', 'walrus_tusk'],
    animals: {
      penguin: { ai: 'chick', size: 54, r: 16, need: 4, speed: 72, exp: 2 }, snowbunny: { ai: 'blink', size: 52, r: 16, need: 4, speed: 74, exp: 2 },
      seal: { ai: 'caterpillar', size: 62, r: 19, need: 5, speed: 62, exp: 2 }, reindeer: { ai: 'bee', size: 70, r: 21, need: 6, speed: 62, exp: 3 },
      narwhal: { ai: 'ice_lance', size: 72, r: 22, need: 8, speed: 52, exp: 3 }, alpaca: { ai: 'dog', size: 72, r: 22, need: 8, speed: 52, exp: 3 },
      polar: { ai: 'pig', size: 108, r: 35, need: 16, speed: 32, exp: 5 }, walrus: { ai: 'cow', size: 120, r: 40, need: 20, speed: 25, exp: 6 } } }
};
const STAGES = [];
let CUR_STAGE = null;
function buildStages() {
  for (let n = 1; n <= STAGE_MAX; n++) {
    const ch = Math.ceil(n / 5), sub = ((n - 1) % 5) + 1;
    const pr = CH_PRESETS[ch], key = 'chapter.' + ch;
    const an = {};
    if (ch === 1) for (const [k, f] of Object.entries(ANIMAL_FILES)) an[k] = { file: f };
    for (const [k, v] of Object.entries(pr.animals || {})) an[k] = Object.assign({}, an[k] || {}, v);
    for (const k of pr.add) an[k] = Object.assign({}, TYPES_BASE[k] || { size: 54, r: 17, need: 6, speed: 60, exp: 4 });
    const types = {}, spec = {};
    for (const [k, o] of Object.entries(an)) {
      spec[k] = o.file || null;
      const stats = {}; for (const f of ['size', 'r', 'need', 'speed', 'exp', 'ai']) if (o[f] !== undefined) stats[f] = o[f];
      types[k] = Object.assign({}, TYPES_BASE[k] || { size: 60, r: 18, need: 4, speed: 55, exp: 2, ai: 'cat' }, stats);
    }
    const baseOrder = Object.keys(pr.animals || {});
    if (ch === 1) baseOrder.unshift(...Object.keys(ANIMAL_FILES));
    const order = [...new Set([...baseOrder, ...pr.add])];   // 중복(sheep) 제거
    const isMainBoss = sub === 5;
    const mbId = isMainBoss ? pr.boss : ('mb_' + n);
    const boss = { kind: mbId, size: isMainBoss ? 148 : 124, r: 46, need: 80 + n * 12, speed: 26 + ch * 2 };
    const swarm = pr.swarm;
    const st = {
      id: n, ch, sub, key, isMainBoss,
      name: { ko: `${ch}-${sub}. ${pr.name.ko}`, en: `${ch}-${sub}. ${pr.name.en}`, jp: `${ch}-${sub}. ${pr.name.jp}` },
      theme: { color: STAGE_THEME[ch - 1], dark: '#0b0a14' },
      floors: ch === 1
        ? (sub % 2 === 1 ? ['map/chapter.1/stage1.png', 'map/chapter.1/stage1_add.png'] : ['map/chapter.1/stage1_add.png', 'map/chapter.1/stage1.png'])
        : [`map/chapter.${ch}/stage${ch}_${sub}.png`, `map/chapter.${ch}/stage${ch}.png`, `map/chapter.${ch}/stage.${ch}.png`],
      decalDir: `map/cp.${ch} object`,
      decalNames: ch === 1 ? DECAL_NAMES.slice() : stageDecalNames(ch),
      animals: spec, types, order, swarm, boss,
      subBoss: [1, 2, 3, 4].map(s => 'mb_' + ((ch - 1) * 5 + s)),
      poolFn: (t, s) => {
        // 스테이지 1~5(sub)마다 다른 몬스터 조합이 등장하고, 한 판 안의 1~5구역(s)이 진행될수록 해당 스테이지 몬스터가 순차 투입됨
        const stPools = [
          order.slice(0, 6),                          // X-1 스테이지: 초반 6종
          order.slice(2, 9),                          // X-2 스테이지: 중초반 7종
          order.slice(5, 12),                         // X-3 스테이지: 중반 7종
          order.slice(8, 15),                         // X-4 스테이지: 중후반 7종
          order.slice(6).concat(order.slice(0, 6))    // X-5 스테이지: 전체 16종 총출동 (시작 순서를 돌려 X-1 과 다른 조합으로 출발)
        ];
        const curList = stPools[sub - 1] || order;
        const waveCnt = Math.min(curList.length, 2 + s * 2);
        return curList.slice(0, waveCnt).map((k, idx) => [k, idx < 2 ? 1.3 : 1.0]);
      },
      goalTime: QS.get('boss') ? BOSS_T : BOSS_T,
      reward: 8 + n * 2,
      assets: null, ok: null
    };
    STAGES.push(st);
  }
  CUR_STAGE = STAGES[0];
}
buildStages();
const stageById = id => STAGES.find(s => s.id === id);
const stageName = st => (st.name[OPT.lang] || st.name.ko || ('ST.' + st.id));
const stageUnlocked = id => !STAGE_LOCK || id === 1 || !!(ABC_SAVE.stages[id - 1] && ABC_SAVE.stages[id - 1].clear) || !!(ABC_SAVE.stages[id] && ABC_SAVE.stages[id].clear);
function curStageObj() { const s = stageById(ABC_SAVE.curStage); return (s && stageUnlocked(s.id) && s.ok !== false) ? s : STAGES[0]; }
function themeTile(color) {
  const c = cnv(256, 256), x = c.getContext('2d'); x.fillStyle = color; x.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 70; k++) { x.fillStyle = Math.random() < .5 ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.12)'; const s = rint(2, 5); x.fillRect(rint(0, 250), rint(0, 250), s, s); }
  return c;
}
async function ensureStage(st) {
  if (st.assets) return st.ok;
  const ch = st.ch || Math.ceil(st.id / 5);
  const a = { floor: null, decals: {}, animals: {} }, jobs = [];
  jobs.push((async () => { for (const f of st.floors) { const c = await loadSprite(f, null); if (c) { a.floor = c; break; } } })());
  for (const sh of [`ch${ch}_obj_sheet`, `ch${ch}_foot_sheet`]) {
    jobs.push(loadSprite(`map/cp.${ch} object/${sh}.png`, 'global').then(c => {
      if (!c) return;
      const cw = Math.floor(c.width / 4), chH = Math.floor(c.height / 2);
      for (let r = 0; r < 2; r++) for (let q = 0; q < 4; q++) {
        const cell = cnv(cw, chH); cell.getContext('2d').drawImage(c, q * cw, r * chH, cw, chH, 0, 0, cw, chH);
        const tr = islTrim(cell); if (tr && tr.width > 4) a.decals[sh + '_' + (r * 4 + q)] = tr;
      }
    }));
  }
  if (ch === 1) {
    for (const n of st.decalNames) jobs.push(loadSprite('map/cp.1 object/' + n + '.png', 'global').then(c => { if (c) a.decals[n] = c; }));
  }
  for (const [k, f] of Object.entries(st.animals)) {
    if (A.animals[k]) { a.animals[k] = A.animals[k]; continue; }
    jobs.push(loadAnimalSprite(ch, k, f).then(c => { if (c) { a.animals[k] = c; A.animals[k] = c; } }));
  }
  await Promise.all(jobs);
  for (let i = 1; i <= 24; i++) if (A.animals['mb_' + i]) a.animals['mb_' + i] = A.animals['mb_' + i];
  if (!a.floor) a.floor = themeTile(st.theme.color);
  st.assets = a; st.ok = Object.keys(a.animals).length > 0;
  return st.ok;
}
function useStage(st) {
  CUR_STAGE = st; const a = st.assets;
  for (const k of Object.keys(TYPES)) delete TYPES[k];
  for (const [k, v] of Object.entries(TYPES_BASE)) TYPES[k] = Object.assign({}, v);
  for (const [k, v] of Object.entries(st.types)) TYPES[k] = Object.assign({}, v);
  /* [버그수정] 중간보스(mb_N)·챕터 보스 종류가 TYPES 에 등록되지 않아 spawn() 이 null 을 돌려줘 스테이지2~ 의 소스테이지 보스가 안 나오던 문제 */
  for (const k of [...(st.subBoss || []), st.boss && st.boss.kind]) if (k && !TYPES[k]) TYPES[k] = { size: (st.boss && st.boss.size) || 124, r: 46, need: (st.boss && st.boss.need) || 80, speed: (st.boss && st.boss.speed) || 30, exp: 0, ai: 'cat' };
  if (a) { A.floor = a.floor || A.floor; A.decals = a.decals; A.animals = Object.assign({}, A.animals, a.animals); }
  DECAL_NAMES.length = 0; DECAL_NAMES.push(...Object.keys(A.decals));
  stage.style.setProperty('--stage-color', st.theme.color);
}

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
  for (const n of ['start', 'select', 'exit', 'face', 'boss_warning', 'pause', 'sound', 'effect', 'color', 'resume', 'retry', 'home', 'clear_painted', 'fail_faded', 'option box', 'lv_up',
    'settings', 'settings_language', 'settings_language_kor', 'settings_language_jap', 'settings_language_eng', 'settings_sound', 'settings_vibration', 'settings_joypad', 'exp_bar_frame', 'stage_hud_frame'])
    jobs.push(T(loadSprite('for_UI/' + n + '.png')).then(c => A.ui[n] = c));
  jobs.push(T(loadImg(BASE + 'for_UI/bg_levelup_comic.png')).then(i => { if (i) A.ui.bg_levelup_comic = i; }));
  jobs.push(T(loadSprite('for_UI/banner_levelup_comic.png', 'global')).then(c => { if (c) A.ui.banner_levelup_comic = islTrim(c); }));
  jobs.push(T(loadSprite('for_UI/card_comic_sheet.png', 'global')).then(c => {
    if (!c) return;
    const cw = c.width, ch = Math.floor(c.height / 4), cards = [];
    for (let r = 0; r < 4; r++) {
      const cell = cnv(cw, ch); cell.getContext('2d').drawImage(c, 0, r * ch, cw, ch, 0, 0, cw, ch);
      cards.push(islTrim(cell));
    }
    A.ui.comic_cards = cards;
  }));

  jobs.push(T(loadImg(BASE + 'for_UI/bg_forge_comic.png')).then(i => { if (i) A.ui.bg_forge_comic = i; }));
  jobs.push(T(loadSprite('for_UI/banner_forge_comic.png', 'global')).then(c => { if (c) A.ui.banner_forge_comic = islTrim(c); }));
  jobs.push(T(loadSprite('for_UI/forge_alchemy_frame.png', 'global')).then(c => { if (c) A.ui.forge_alchemy_frame = islTrim(c); }));
   jobs.push(T(loadSprite('for_UI/forge_pills_3.png', 'global')).then(c => {
    if (!c) return;
    const cw = Math.floor(c.width / 3), ch = c.height, pills = [];
    for (let q = 0; q < 3; q++) {
      const cell = cnv(cw, ch);
      cell.getContext('2d').drawImage(c, q * cw, 0, cw, ch, 0, 0, cw, ch);
      pills.push(islTrim(cell));
    }
    A.ui.forge_pills = pills;
  }));
  jobs.push(T(loadSprite('for_UI/forge_btns_2.png', 'global')).then(c => {
    if (!c) return;
    const cw = Math.floor(c.width / 2), ch = c.height, btns = [];
    for (let q = 0; q < 2; q++) {
      const cell = cnv(cw, ch);
      cell.getContext('2d').drawImage(c, q * cw, 0, cw, ch, 0, 0, cw, ch);
      btns.push(islTrim(cell));
    }
    A.ui.forge_btns = btns;
  }));
  A.ui.chLogos = {};
  for (let ch = 1; ch <= 5; ch++) {
    jobs.push(T(loadSprite('for_UI/chapter.' + ch + '.png', 'global')).then(c => { if (c) A.ui.chLogos[ch] = islTrim(c); }));
  }

  const CH_ADD_KEYS = {
    1: ['chick_gold', 'ladybug', 'snail', 'mole', 'hen', 'crab_red', 'duck_white', 'frog'],
    2: ['deer_spot', 'fox_arctic', 'hedgehog_pink', 'boar_tusk', 'koala_baby', 'owl_snow', 'panda_red', 'raccoon_bandit'],
    3: ['beaver_dam', 'crab_king', 'fish_clown', 'lobster_blue', 'octopus_pink', 'parrot_macaw', 'turtle_sea', 'whale_baby'],
    4: ['elephant_calf', 'giraffe_sun', 'hippo_pink', 'lion_mane', 'monkey_gold', 'rhino_armor', 'tiger_white', 'zebra_stripe'],
    5: ['alpaca_fluff', 'narwhal_ice', 'penguin_king', 'polarbear_cub', 'reindeer_star', 'seal_white', 'snowbunny_royal', 'walrus_tusk']
  };
  for (let ch = 1; ch <= 5; ch++) {
    jobs.push(T(loadSprite('animals/chapter.' + ch + '/ch' + ch + '_add.png', 'global')).then(c => {
      if (!c) return;
      const cw = Math.floor(c.width / 4), chH = Math.floor(c.height / 2);
      for (let r = 0; r < 2; r++) for (let q = 0; q < 4; q++) {
        const cell = cnv(cw, chH);
        cell.getContext('2d').drawImage(c, q * cw, r * chH, cw, chH, 0, 0, cw, chH);
        const k = CH_ADD_KEYS[ch][r * 4 + q];
        if (k) A.animals[k] = islTrim(cellClean(cell));
      }
    }));
  }
  const BOSS_SHEETS = [
    ['boss_1-4_6-9', 2, 4, ['mb_1', 'mb_2', 'mb_3', 'mb_4', 'mb_6', 'mb_7', 'mb_8', 'mb_9']],
    ['boss_11-14_16-19', 2, 4, ['mb_11', 'mb_12', 'mb_13', 'mb_14', 'mb_16', 'mb_17', 'mb_18', 'mb_19']],
    ['boss_20-24', 1, 4, ['mb_21', 'mb_22', 'mb_23', 'mb_24']]
  ];
  for (const [sn, rows, cols, ids] of BOSS_SHEETS) {
    jobs.push(T(loadSprite('animals/boss/' + sn + '.png', 'global').then(c => c || loadSprite('boss/' + sn + '.png', 'global'))).then(c => {
      if (!c) return;
      const cw = Math.floor(c.width / cols), chH = Math.floor(c.height / rows);
      for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
        const cell = cnv(cw, chH);
        cell.getContext('2d').drawImage(c, q * cw, r * chH, cw, chH, 0, 0, cw, chH);
        const id = ids[r * cols + q];
        if (id) A.animals[id] = islTrim(cellClean(cell));
      }
    }));
  }

  A.ui.forge_cards = new Array(12).fill(null);
  for (let idx = 1; idx <= 6; idx++) {
    jobs.push(T(loadSprite('for_UI/forge_cards_' + idx + '.png', 'global')).then(c => {
      if (!c) return;
      const cw = Math.floor(c.width / 2), ch = c.height, off = (idx - 1) * 2;
      for (let q = 0; q < 2; q++) {
        const cell = cnv(cw, ch);
        cell.getContext('2d').drawImage(c, q * cw, 0, cw, ch, 0, 0, cw, ch);
        A.ui.forge_cards[off + q] = islTrim(cell);
      }
    }));
  }

 jobs.push(T(loadSprite('upgrade_icon/comic_forge_12.png', 'global')).then(c => {
    if (!c) return;
    const rows = 3, cols = 4, cw = c.width / cols, ch = c.height / rows, arr = [];
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
      const cell = cnv(Math.round(cw), Math.round(ch)); cell.getContext('2d').drawImage(c, q * cw, r * ch, cw, ch, 0, 0, cell.width, cell.height);
      arr.push(islTrim(cell));
    }
    A.forgeIc = arr;
  }));
  jobs.push(T(loadSprite('upgrade_icon/forge_gems_3.png', 'global')).then(c => {
    if (!c) return;
    const cw = c.width / 3, ch = c.height, arr = [];
    for (let q = 0; q < 3; q++) {
      const cell = cnv(Math.round(cw), Math.round(ch)); cell.getContext('2d').drawImage(c, q * cw, 0, cw, ch, 0, 0, cell.width, cell.height);
      arr.push(islTrim(cell));
    }
    A.forgeGems = arr;
  }));


  for (const n of new Array(1, 2, 3)) jobs.push(T(loadSprite('upgrade_icon/comic_icons_' + n + '.png', 'global')).then(c => {
    if (!c) return;
    const rows = 3, cols = 5, cw = c.width / cols, ch = c.height / rows, arr = [];
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
      const cell = cnv(Math.round(cw), Math.round(ch)); cell.getContext('2d').drawImage(c, q * cw, r * ch, cw, ch, 0, 0, cell.width, cell.height);
      arr.push(islTrim(cell));
    }
    A['comicIc' + n] = arr;
  }));
  jobs.push(T(loadSprite('weapon/paint gun.png')).then(c => A.wpn.gun = c));
  jobs.push(T(loadSprite('weapon/paint sword.png')).then(c => A.wpn.sword = c));
  for (const n of ['basic', 'left', 'right', 'red', 'yellow', 'green', 'purple', 'final']) jobs.push(T(loadSprite('weapon/brush_' + n + '.png', n === 'green' ? 'flood' : 'global')).then(c => A.wpn['brush_' + n] = c));
  A.wpn.bows = {}; A.wpn.arrows = {};
  const BOW_FILES = ['basic', 'flower', 'star', 'crystal', 'thunder', 'crystal+flower', 'crystal+thunder', 'flower+star', 'flower+thunder', 'star+crystal', 'star+thunder', 'flower+star+crystal', 'flower+star+thunder', 'flower+crystal+thunder', 'star+crystal+thunder', 'final'];
  for (const bn of BOW_FILES) jobs.push(T(loadSprite('weapon/bow&arrow/bow_' + bn + '.png', 'global')).then(c => { if (c) A.wpn.bows[bn] = brTrimCv(c, 'bow'); }));
  for (const an of ['basic', 'final']) jobs.push(T(loadSprite('weapon/bow&arrow/arrow_' + an + '.png', 'flood')).then(c => { if (c) { const t = brTrimCv(c, 'arrow'); if (t) A.wpn.arrows[an] = [t]; } }));
  for (const sn of ['flower', 'star', 'crystal', 'thunder']) jobs.push(T(loadSprite('weapon/bow&arrow/arrow_' + sn + '_set.png', 'global')).then(c => {
    if (!c) return;
    const cols = 3, rows = 3;
    const cw = c.width / cols, ch = c.height / rows, arr = [];
    for (let r = 0; r < rows; r++) for (let col = 0; col < cols; col++) {
      const cell = cnv(Math.round(cw), Math.round(ch));
      cell.getContext('2d').drawImage(c, col * cw, r * ch, cw, ch, 0, 0, cell.width, cell.height);
      const tr = brTrimCv(cell, 'arrow'); if (tr && tr.width > 4 && tr.height > 2) arr.push(tr);
    }
    if (arr.length) A.wpn.arrows[sn] = arr;
  }));
  jobs.push(T(loadSprite('upgrade_icon/paint pencil.png')).then(c => A.upg.pencil = c));
  jobs.push(T(loadSprite('upgrade_icon/paint spray.png')).then(c => A.upg.spray = c));
  for (const n of ['exp', 'hp+1', 'magnet', 'boost', 'bome']) jobs.push(T(loadSprite('map_item/' + n + '.png')).then(c => A.items[n] = c));
  const bn = []; for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) bn.push(`chroma-piece_${r}_${c}.png`);
  jobs.push(T(Promise.all(bn.map(n => loadSprite('weapon/bubble/' + n))).then(l => A.bubble = l.filter(Boolean))));
  jobs.push(T(loadSprite('map/chapter.1/stage.1.png', null).then(c => c || loadSprite('map/chapter.1/stage1_add.png', null))).then(c => A.floor = c));
  for (const sh of ['ch1_obj_sheet', 'ch1_foot_sheet']) {
    jobs.push(T(loadSprite('map/cp.1 object/' + sh + '.png', 'global')).then(c => {
      if (!c) return;
      const cw = Math.floor(c.width / 4), chH = Math.floor(c.height / 2);
      for (let r = 0; r < 2; r++) for (let q = 0; q < 4; q++) {
        const cell = cnv(cw, chH); cell.getContext('2d').drawImage(c, q * cw, r * chH, cw, chH, 0, 0, cw, chH);
        const tr = islTrim(cell); if (tr && tr.width > 4) A.decals[sh + '_' + (r * 4 + q)] = tr;
      }
    }));
  }
  /* ---- 🛡️ 디펜스 모드 에셋 (img/pixel/defense/) : 없으면 null 로 두고 코드 쪽에서 폴백 ---- */
  const splitH = (c, n) => { if (!c) return null; const cw = Math.floor(c.width / n), out = [];
    for (let i = 0; i < n; i++) { const cell = cnv(cw, c.height); cell.getContext('2d').drawImage(c, i * cw, 0, cw, c.height, 0, 0, cw, c.height); out.push(islTrim(cellClean(cell, i === n - 1)) || cell); }
    return out; };
  jobs.push(T(loadImg(BASE + 'defense/forest_defense_bg.png')).then(i => { if (i) A.defenseBg = i; }));
  jobs.push(T(loadImg(BASE + 'defense/endless_floor.png')).then(i => { if (i) A.endlessFloor = i; }));
  jobs.push(T(loadSprite('defense/mode_banners_2.png', 'global')).then(c => { const r = splitH(c, 2); if (r) A.defenseBanners = r; }));
  jobs.push(T(loadSprite('defense/defense_btns_2.png', 'global')).then(c => { const r = splitH(c, 2); if (r) A.defenseBtns = r; }));
  jobs.push(T(loadSprite('defense/defense_hud_frames_2.png', 'global')).then(c => { const r = splitH(c, 2); if (r) A.defenseFrames = r; }));
  jobs.push(T(loadSprite('defense/defense_fx_3.png', 'global')).then(c => { const r = splitH(c, 3); if (r) A.defenseFx = r; }));
  A.lobbies = [];
  for (let lv = 0; lv <= 4; lv++) {
    const lf = Array.from({ length: 14 }, (_, i) => `MOV_pix/lobby/lobby${lv}/ezgif-frame-` + pad(i + 1, 3) + '.png');
    jobs.push(T(Promise.all(lf.map(p => loadImg(BASE + p))).then(l => { A.lobbies[lv] = l.filter(Boolean); if (lv === 0) A.lobby = A.lobbies[0]; })));
  }
  jobs.push(T(loadDirSet('MOV_pix/walk with weapon', WALK_FOLDERS, Array.from({ length: 8 }, (_, i) => 'frame_' + pad(i, 3) + '.png'), M.walkFps || 12, false)).then(a => A.walkGun = a));
  jobs.push(T(loadDirSet('MOV_pix/run with weapon', WALK_FOLDERS, Array.from({ length: 8 }, (_, i) => 'frame_' + pad(i, 3) + '.png'), M.runFps || 15, false)).then(a => A.runGun = a));
  jobs.push(T(loadDirSet('MOV_pix/walk no weapon', WALK_FOLDERS, Array.from({ length: 8 }, (_, i) => 'frame_' + pad(i, 3) + '.png'), M.walkFps || 12, false)).then(a => A.walkNo = a));
  jobs.push(T(loadDirSet('MOV_pix/run no weapon', WALK_FOLDERS, Array.from({ length: 8 }, (_, i) => 'frame_' + pad(i, 3) + '.png'), M.runFps || 15, false)).then(a => A.runNo = a));
jobs.push(T((async () => {
  const dirs = await Promise.all(DIRN.map(async d => {
    const dir = 'MOV_pix/stand/' + STAND_FOLDERS[d];
    const ok = (await Promise.all(Array.from({ length: 13 }, (_, i) => loadImg(BASE + dir + '/chroma-' + (i + 1) + '.png')))).filter(Boolean);
    if (!ok.length) return [];
    const bw = ok[0].naturalWidth, bh = ok[0].naturalHeight;
    return ok.map(im => {
      const o = cnv(bw, bh), ox = o.getContext('2d');
      // 1번 프레임(chroma-1)과 100% 동일한 규격·발 위치로 고정해 크기 번뜩임 및 흔들림 원천 차단
      ox.drawImage(im, Math.round((bw - im.naturalWidth) / 2), bh - im.naturalHeight);
      return o;
    });
  }));
  if (!dirs.some(l => l.length)) return null;
  for (let i = 0; i < 8; i++) if (!dirs[i].length) dirs[i] = dirs[(i + 4) % 8] || dirs.find(l => l.length);
  return { dirs, fps: M.standFps || 8, frames: 13, get(d, t) { const l = dirs[d], m = l.length; return l[Math.floor(t * (M.standFps || 8)) % m]; } };
})()).then(a => A.stand = a));

  jobs.push(T(loadAnimals()));
  const dirs = ['', 'img/', 'img/pixel/', 'img/pixel/title/', 'img/pixel/for_UI/', 'img/pixel/title_pix/'];
  const cand = names => dirs.flatMap(d => names.map(n => d + n));
  jobs.push(T(loadImg(BASE + 'ABC_no_title.png')).then(i => { A.titleBg = i || null; }));
  jobs.push(T(loadSprite('ABC_title.png', 'global')).then(c => { A.titleLogo = c ? islTrim(c) : null; }));
  // 인게임 프로필용 상황별 얼굴 표정 6종 로드 (img/origin/캐릭터얼굴/)
  A.faces = {};
  for (const fn of ['normal', 'fight', 'happy', 'hurt', 'danger', 'veryhappy']) {
    jobs.push(T(loadSprite('../origin/캐릭터얼굴/' + fn + '.png')).then(c => { if (c) A.faces[fn] = c; }));
  }
  
A.stageBanners = {};
  for (let st = 1; st <= 5; st++) {
    jobs.push(T(loadSprite(`stage/stage${st}.png`, 'flood')).then(c => { if (c) A.stageBanners[st] = c; }));
  }
  loadExtraAssets(T, jobs);   // [추가] 보스/보너스/동료/표정/머신 에셋
  await Promise.all(jobs);
  if (!A.floor) A.floor = fallbackTile(0);
  STAGES[0].assets = { floor: A.floor, decals: A.decals, animals: A.animals }; STAGES[0].ok = true;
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
  if (!bg) v = (v || .05) * (OPT.sfxVol / .7);
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
  o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(v || .05, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + d + .03);
}
/* ---- Howler.js 어댑터: 기존 Audio 와 같은 사용법(play/pause/volume/currentTime/paused)으로 감싸 오디오 백엔드만 교체. CDN 실패 시 순정 Audio 로 폴백 ---- */
class HAudio {
  constructor(url, o) {
    o = o || {}; this._err = []; this._v = 1; this._want = false; this.src = new URL(url, location.href).href;
    this.h = new Howl({ src: [url], format: ['wav'], html5: !!o.stream, loop: !!o.loop, volume: 1, preload: true,
      onloaderror: () => this._err.forEach(f => { try { f(); } catch (e) { } }),
      onplayerror: () => { try { this.h.once('unlock', () => { if (this._want) this.h.play(); }); } catch (e) { } } });
  }
  addEventListener(t, f) { if (t === 'error') this._err.push(f); }
  set loop(v) { this.h.loop(!!v); }
  set preload(v) { }
  get volume() { return this._v; }
  set volume(v) { this._v = v; this.h.volume(v); }
  get paused() { return !this._want; }
  set currentTime(v) { if (!v) { try { this.h.stop(); } catch (e) { } } else this.h.seek(v); }
  play() { this._want = true; this.h.play(); return Promise.resolve(); }
  pause() { this._want = false; this.h.pause(); }
  fadeOut(ms, cb) { this._want = false; try { this.h.fade(this.h.volume(), 0, ms); this.h.once('fade', () => { this.dispose(); cb && cb(); }); } catch (e) { this.dispose(); cb && cb(); } }
  dispose() { this._want = false; try { this.h.stop(); this.h.unload(); } catch (e) { } }
}
const mkAudio = (url, o) => (window.Howl ? new HAudio(url, o) : new Audio(url));
/* ---- 효과음 (sound/sfx/*.wav) — 다중 오디오 풀로 연사해도 끊기지 않고 겹쳐 재생. 파일이 없으면 기존 합성음으로 대체 ---- */
const SFX_FILES = { shoot: 'sfx_bubble_shoot', swing: 'sfx_brush_swing', drill: 'sfx_pencil_drill', spray: 'sfx_spray_can', hit: 'sfx_paint_hit1', hit7: 'sfx_paint_hit7', hit8: 'sfx_paint_hit8', hit9: 'sfx_paint_hit9', hit10: 'sfx_paint_hit10', exp7: 'sfx_exp7', exp8: 'sfx_exp8', exp9: 'sfx_exp9', exp10: 'sfx_exp10', pur8: 'sfx_purify8', pur9: 'sfx_purify9', pur10: 'sfx_purify10', hit1: 'sfx_paint_hit1', hit2: 'sfx_paint_hit2', hit3: 'sfx_paint_hit3', hit4: 'sfx_paint_hit4', hit5: 'sfx_paint_hit5', hit6: 'sfx_paint_hit6', exp1: 'sfx_exp1', exp2: 'sfx_exp2', exp3: 'sfx_exp3', exp4: 'sfx_exp4', exp5: 'sfx_exp5', exp6: 'sfx_exp6', pure: 'sfx_purify1', pur1: 'sfx_purify1', pur2: 'sfx_purify2', pur3: 'sfx_purify3', pur4: 'sfx_purify4', pur5: 'sfx_purify5', pur6: 'sfx_purify6', pur7: 'sfx_purify7', rescue: 'sfx_rescue_fanfare', lvl: 'sfx_level_up', pick: 'sfx_harvest', click: 'sfx_ui_click', hurt: 'sfx_player_hurt', warn: 'sfx_boss_warning', bomb: 'sfx_rainbow_bomb', clear: 'sfx_stage_clear', fail: 'sfx_game_over', heal: 'sfx_stamina_refill', chest: 'sfx_chest_open', build: 'sfx_build_village', talk: 'sfx_animal_talk', popup: 'sfx_popup_open' };
const SFX_VOL = { shoot: .35, hit: .4, drill: .45, spray: .45, click: .5, pick: .6, popup: .5, talk: .55 };
const SFX_POOL = { shoot: 6, hit: 6, drill: 3, spray: 3, click: 3, pick: 3 }, SFXP = {};
for (let i = 1; i <= 10; i++) { SFX_VOL['hit' + i] = .4; SFX_POOL['hit' + i] = 4; SFX_VOL['exp' + i] = .6; SFX_POOL['exp' + i] = 4; }   // 피격음/별 습득음 6종: 겹쳐 재생되는 다중 오디오 풀
const SFX_VAR = { hit: 'hit', exp: 'exp' }, SFXPFX = { purify: 'pur', hit: 'hit', exp: 'exp' };   // sfx('hit') / sfx('exp') → 주크박스 설정(ON/OFF·선택 번호/랜덤)
function sfxPlay(n) {
  const f = SFX_FILES[n]; if (!f) return false; let P = SFXP[n]; if (P && P.bad) return false;
  try {
    if (!P) { P = SFXP[n] = { a: [], i: 0, bad: false }; for (let k = 0; k < (SFX_POOL[n] || 2); k++) { const a = mkAudio('sound/sfx/' + f + '.wav?v=' + Date.now()); a.preload = 'auto'; a.volume = SFX_VOL[n] || .7; a.addEventListener('error', () => { P.bad = true; }); P.a.push(a); } }
    const a = P.a[P.i++ % P.a.length]; a.volume = Math.min(1, Math.max(0, (SFX_VOL[n] || .7) / .7 * OPT.sfxVol)); a.currentTime = 0; const pr = a.play(); if (pr && pr.catch) pr.catch(() => { }); return true;
  } catch (e) { return false; }
}
const SPRL = { a: null, tgt: 0 };   // 안개 스프레이 지속 루프음
function sprayLoop(on) { SPRL.tgt = on && Snd.sfx ? 1 : 0; if (SPRL.tgt && !SPRL.a) { try { const a = mkAudio('sound/sfx/sfx_spray_mist_loop.wav?v=' + Date.now(), { loop: true }); a.loop = true; a.volume = 0; SPRL.a = a; const pr = a.play(); if (pr && pr.catch) pr.catch(() => { }); } catch (e) { } } }
function sprayLoopTick() {
  if (!SPRL.a) return; if (state !== 'play') SPRL.tgt = 0;
  const t = SPRL.tgt * clamp(.4 * OPT.sfxVol / .7, 0, 1); SPRL.a.volume = clamp(SPRL.a.volume + (t - SPRL.a.volume) * .2, 0, 1);
  if (!SPRL.tgt && SPRL.a.volume < .02) { try { SPRL.a.pause(); SPRL.a.currentTime = 0; } catch (e) { } SPRL.a = null; }
}
function sfxPurify(boss) {   // 정화/구출 완료음: 사운드 설정 '동물(정화음)' 카테고리의 ON/OFF·선택곡 반영
  const c = bgmCfgOf('purify'); if (!c.enabled) return;
  const m = BGM_CATS.purify.includes(c.track) && /(\d+)$/.exec(c.track);
  sfx(m ? 'pur' + m[1] : boss ? 'rescue' : 'pur' + (1 + ((Math.random() * 10) | 0)));
}
/* ===== [추가] 성능 가드: 프레임 시간 EMA 로 부하 단계(lod 0/1/2)를 자동 판정 → 파티클/효과음/렌더 빈도를 줄여 입력 지연(렉) 방지 ===== */
const PERF = { ema: 16.7, lod: 0, hold: 0, skip: 0, sfxWin: [], PS_CAP: [650, 420, 240], upd(ms) {
  this.ema += (Math.min(ms, 120) - this.ema) * .08;
  const want = this.ema > 33 ? 2 : this.ema > 23 ? 1 : 0;
  if (want > this.lod) { this.lod = want; this.hold = 2.0; } else if (want < this.lod) { this.hold -= ms / 1000; if (this.hold <= 0) { this.lod--; this.hold = 2.0; } } else this.hold = 2.0;
} };
const SFX_PRIO = new Set(['hurt', 'lvl', 'bomb', 'warn', 'rescue', 'clear', 'fail', 'pick', 'click', 'popup', 'chest', 'heal', 'build']);
function sfx(n) {
  const now = performance.now();
  const bucket = /^pur\d+$/.test(n) || n === 'pure' ? 'pur' : n;   /* 정화음 10종은 한 버킷으로 묶어 동시 재생 폭주 방지 */
  if (now - (Snd.last[bucket] || 0) < (n === 'shoot' ? 100 : bucket === 'pur' ? 70 + 40 * PERF.lod : (n === 'hit' || n === 'exp') ? 45 + 45 * PERF.lod : 45)) return; Snd.last[bucket] = now;
  if (!SFX_PRIO.has(n)) {   /* 전체 상한: 120ms 창에 우선순위 낮은 효과음 최대 5(부하 시 3/2)개 */
    const w = PERF.sfxWin; while (w.length && now - w[0] > 120) w.shift();
    if (w.length >= [5, 3, 2][PERF.lod]) return; w.push(now);
  }
  if (!Snd.sfx) return;
  const vc = SFX_VAR[n];
  if (vc) { const c = bgmCfgOf(vc); if (!c.enabled) return; const m = BGM_CATS[vc].includes(c.track) && /(\d+)$/.exec(c.track); if (sfxPlay(vc + (m ? m[1] : 1 + ((Math.random() * 10) | 0)))) return; }
  else if (sfxPlay(n)) return;
  switch (n) {
    case 'shoot': tone(700, .07, 'sine', .035, 1000); break;
    case 'hit': tone(420, .05, 'triangle', .035, 300); break;
    case 'pure': case 'pur1': case 'pur2': case 'pur3': case 'pur4': case 'pur5': case 'pur6': case 'pur7': case 'pur8': case 'pur9': case 'pur10': [660, 880, 1100].forEach((f, i) => setTimeout(() => tone(f, .12, 'sine', .045), i * 50)); break;
    case 'exp': tone(1100, .07, 'sine', .03, 1500); break;
    case 'pick': tone(900, .08, 'square', .02, 1300); break;
    case 'lvl': case 'rescue': case 'clear': case 'build': [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, .16, 'triangle', .06), i * 80)); break;
    case 'hurt': tone(180, .28, 'sawtooth', .06, 80); break;
    case 'fail': [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, .2, 'triangle', .06), i * 110)); break;
    case 'bomb': tone(300, .5, 'triangle', .07, 1200); break;
    case 'warn': tone(220, .3, 'sawtooth', .05, 330); break;
    case 'click': tone(520, .04, 'square', .025); break;
    case 'swing': tone(300, .1, 'sawtooth', .03, 150); break;
    case 'drill': tone(250, .08, 'square', .02, 400); break;
    case 'spray': tone(1200, .1, 'sawtooth', .012, 800); break;
    case 'heal': tone(660, .15, 'sine', .05, 990); break;
    case 'chest': [440, 554, 659, 880].forEach((f, i) => setTimeout(() => tone(f, .14, 'sine', .05), i * 70)); break;
    case 'talk': tone(600, .06, 'triangle', .03, 760); break;
    case 'popup': tone(480, .05, 'sine', .03, 640); break;
  }
}
/* ---- 배경음악 (sound/bgm/*.wav) — 상황 카테고리가 바뀔 때만 크로스페이드 전환, 같은 카테고리에서는 계속 루프 ---- */
const bgmN = (p, n) => Array.from({ length: n }, (_, i) => 'bgm_' + p + (i + 1));
const BGM_SETS = { lobby_dark: bgmN('lobby_dark', 4), lobby: bgmN('lobby', 5), town_day: bgmN('town_day', 6), town_night: bgmN('town_night', 5), boss: bgmN('boss', 4), boss_dark: ['bgm_boss5', 'bgm_boss6'], boss_final: ['bgm_boss7', 'bgm_boss8'], battle: bgmN('battle', 8), battle_dark: bgmN('battle_dark', 6), beach_day: [1, 2, 3, 4].map(i => 'bgm_beach_day_' + i), beach_night: [1, 2].map(i => 'bgm_beach_night_' + i), cave: [1, 2, 3].map(i => 'bgm_cave_forge_' + i) };
const BGM_CATS = {   // 사운드 설정 8개 카테고리 (fishing 은 트랙 파일을 추가하면 배열에 이름만 넣으면 된다)
  lobby: bgmN('lobby', 5).concat(bgmN('lobby_dark', 4)), town: bgmN('town_day', 6).concat(bgmN('town_night', 5)),
  battle: bgmN('battle', 8).concat(bgmN('battle_dark', 6)), boss: bgmN('boss', 8),
  beach: [1, 2, 3, 4].map(i => 'bgm_beach_day_' + i).concat([1, 2].map(i => 'bgm_beach_night_' + i)), cave: [1, 2, 3].map(i => 'bgm_cave_forge_' + i), fishing: [],
  purify: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => 'sfx_purify' + i), hit: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => 'sfx_hit' + i), exp: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => 'sfx_exp' + i) };
const BGM_CAT_ORDER = ['lobby', 'town', 'battle', 'boss', 'beach', 'cave', 'fishing', 'purify', 'hit', 'exp'];
const BGM = { previewing: false, previewAudio: null, key: '', a: null, old: null, vol: 0, tgt: 1, fail: false, tries: 0, blocked: false };
function bgmPreviewStop() { if (BGM.previewAudio) { try { BGM.previewAudio.pause(); BGM.previewAudio.currentTime = 0; BGM.previewAudio.dispose && BGM.previewAudio.dispose(); } catch (e) { } BGM.previewAudio = null; } }
function bgmPreviewPlay(f) {   // 전용 미리듣기 오디오 1개만 사용 (BGM.a / BGM.key 는 건드리지 않는다)
  bgmPreviewStop();
  try { const a = mkAudio('sound/bgm/' + f + '.wav', { stream: true, loop: true }); a.loop = true; a.volume = clamp(OPT.bgmVol, 0, 1); BGM.previewAudio = a; const pr = a.play(); if (pr && pr.catch) pr.catch(() => { }); } catch (e) { }
}
function bgmPreviewBegin() { bgmHardStop(); bgmPreviewStop(); BGM.previewing = true; }   // 사운드 창 진입: 기존 BGM 즉시 정지 + 잠금
function bgmPreviewEnd() {   // 사운드 창 종료: 미리듣기 끄고 잠금 해제, BGM.key 초기화 → 다음 프레임 bgmUpdate 가 현재 위치 곡을 새로 튼다
  if (!BGM.previewing && !BGM.previewAudio) return; bgmPreviewStop(); BGM.previewing = false; BGM.key = '';
}
function bgmCfgOf(cat) { const c = OPT.bgmCfg && OPT.bgmCfg[cat]; return c || { enabled: true, track: 'auto' }; }
function bgmHardStop() { [BGM.a, BGM.old].forEach(x => { if (x) { try { x.pause(); x.currentTime = 0; x.dispose && x.dispose(); } catch (e) { } } }); BGM.a = null; BGM.old = null; }
function bgmCat() {   // 현재 상황에 맞는 기본(자동) 곡 세트 키
  try {
    if (state === 'title' || state === 'lobby') return (OPT.colorLv || 0) === 0 ? 'lobby_dark' : 'lobby';
    if (state === 'island') return ISL.bch && ISL.bch.name === 'cave_inside' ? 'cave' : ISL.bch && ISL.bch.name === 'beach' ? (ISL.dark > .5 ? 'beach_night' : 'beach_day') : ISL.dark > .5 ? 'town_night' : 'town_day';
    if (state === 'result') return '';   // 결과창에서는 직전 곡 유지
    if (S) {
      if (S.bossShow && S.boss) { const id = (CUR_STAGE && CUR_STAGE.id) || 1; return id >= 5 ? 'boss_final' : id >= 4 ? 'boss_dark' : 'boss'; }
      return (S.subStage || 1) >= 3 ? 'battle_dark' : 'battle';
    }
  } catch (e) { }
  return '';
}
function bgmCatName(key) { return /^lobby/.test(key) ? 'lobby' : /^town/.test(key) ? 'town' : /^battle/.test(key) ? 'battle' : /^boss/.test(key) ? 'boss' : /^beach/.test(key) ? 'beach' : /^cave/.test(key) ? 'cave' : ''; }
function bgmWant() {   // null = 그대로 유지, 'off' = 무음, 그 외 = 재생할 키
  const k = bgmCat(); if (!k) return null;
  const cat = bgmCatName(k), cfg = bgmCfgOf(cat);
  if (!cfg.enabled) return 'off';
  if (cfg.track && cfg.track !== 'auto' && (BGM_CATS[cat] || []).includes(cfg.track)) return 'c:' + cfg.track;
  return k;
}
function bgmStart(key, xf) {   // xf=true: 상황 전환(낮↔밤·맵·전투·보스) 크로스페이드 / 미리듣기·복귀는 즉시 교체(겹침 방지)
  const set = key.startsWith('c:') ? [key.slice(2)] : BGM_SETS[key]; if (!set) return;
  const f = set[(Math.random() * set.length) | 0];
  let prev = null;
  if (xf && window.Howl && BGM.a && !BGM.a.paused) { prev = BGM.a; BGM.a = null; if (BGM.old) { try { BGM.old.dispose && BGM.old.dispose(); } catch (e) { } } BGM.old = null; }
  else bgmHardStop();   // 겹침 방지: 기존 곡은 즉시 완전 정지 후 새 곡 1개만 재생
  if (prev) { BGM.old = prev; prev.fadeOut(1500, () => { if (BGM.old === prev) BGM.old = null; }); setTimeout(() => { try { prev.dispose(); } catch (e) { } if (BGM.old === prev) BGM.old = null; }, 1900); }   // 이전 곡은 1.5초 동안 서서히 작아지고, 새 곡은 BGM.vol 램프로 서서히 커짐
  try {
    const a = mkAudio('sound/bgm/' + f + '.wav', { stream: true, loop: true }); a.loop = true; a.volume = 0; BGM.a = a; BGM.vol = 0; BGM.key = key;
    a.addEventListener('error', () => { if (BGM.a !== a) return; if (++BGM.tries >= 3) BGM.fail = true; else { BGM.key = ''; } });
    const pr = a.play(); if (pr && pr.catch) pr.catch(() => { BGM.blocked = true; });
  } catch (e) { BGM.fail = true; }
}
function bgmUpdate() {
  try { sprayLoopTick(); } catch (e) { }
  try {
    if (BGM.previewing) { const pp = document.getElementById('pop'); if (pp && pp.classList.contains('on')) return; bgmPreviewEnd(); }   // 미리듣기 중에는 자동 BGM 금지 (창이 어떤 이유로든 닫혔으면 안전 해제)
    if (!Snd.bgm) { bgmHardStop(); BGM.key = ''; return; }
    {
      const want = bgmWant();
      if (want === 'off') { if (BGM.a || BGM.key !== 'off') { bgmHardStop(); BGM.key = 'off'; } }
      else if (want && want !== BGM.key && !BGM.fail) bgmStart(want, true);
    }
    BGM.tgt = state === 'paused' ? .3 : 1;
    if (BGM.a) { if (BGM.blocked && !BGM.a.paused) BGM.blocked = false; BGM.vol += (BGM.tgt - BGM.vol) * .06; BGM.a.volume = clamp(OPT.bgmVol * BGM.vol, 0, 1); if (BGM.a.paused && !BGM.blocked) { const pr = BGM.a.play(); if (pr && pr.catch) pr.catch(() => { BGM.blocked = true; }); } }
  } catch (e) { }
}
// 브라우저 자동재생 제한: 첫 터치/클릭/키 입력에서 다시 재생을 시도한다
['pointerdown', 'keydown', 'touchstart'].forEach(ev => window.addEventListener(ev, () => { if (BGM.a && BGM.a.paused && Snd.bgm) { const pr = BGM.a.play(); if (pr && pr.catch) pr.catch(() => { }); } BGM.blocked = false; }, { passive: true }));
/* ---- [추가] 모바일 실기기 보강: 당겨서 새로고침(overscroll)·텍스트 선택·롱프레스 메뉴·핀치/더블탭 확대 차단 + 첫 터치 오디오 즉시 활성화 ---- */
(function mobileGuard() {
  const opt = { passive: false }, ok = (t) => t && t.closest && t.closest('input,textarea,select,[contenteditable="true"]');
  const scrollable = (t) => { for (let n = t; n && n !== document.body && n.nodeType === 1; n = n.parentElement) { const cs = getComputedStyle(n); if (/(auto|scroll)/.test(cs.overflowY) && n.scrollHeight > n.clientHeight + 1) return true; if (/(auto|scroll)/.test(cs.overflowX) && n.scrollWidth > n.clientWidth + 1) return true; } return false; };
  document.addEventListener('touchmove', e => { if (e.touches && e.touches.length > 1) { e.preventDefault(); return; } if (!ok(e.target) && !scrollable(e.target) && e.cancelable) e.preventDefault(); }, opt);
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(n => document.addEventListener(n, e => e.preventDefault(), opt));
  document.addEventListener('dblclick', e => { if (!ok(e.target)) e.preventDefault(); }, opt);
  document.addEventListener('contextmenu', e => { if (!ok(e.target)) e.preventDefault(); });
  document.addEventListener('selectstart', e => { if (!ok(e.target)) e.preventDefault(); });
  document.addEventListener('dragstart', e => { if (!ok(e.target)) e.preventDefault(); });
  window.addEventListener('wheel', e => { if (e.ctrlKey) e.preventDefault(); }, opt);
  /* [수정] 스마트폰 스크롤 불가 문제: index.html 의 `*{touch-action:none}` 이 스크롤 컨테이너와 그 자손까지 모두 터치 패닝을 막고 있었음
     → overflow:auto/scroll 인 요소를 자동 감지해 data-scr 를 붙이고, 그 요소와 자손만 pan-x pan-y 허용 (게임 캔버스·조이스틱 영역은 그대로 none) */
  try {
    const stl = document.createElement('style'); stl.textContent = '[data-scr],[data-scr] *{touch-action:pan-x pan-y!important;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}'; document.head.appendChild(stl);
    const mark = r => { if (!r || r.nodeType !== 1) return; const all = [r].concat(Array.from(r.querySelectorAll('*'))); for (const n of all) { if (n.dataset && n.dataset.scr) continue; const cs = getComputedStyle(n); if (/(auto|scroll)/.test(cs.overflowY) || /(auto|scroll)/.test(cs.overflowX)) n.setAttribute('data-scr', '1'); } };
    let pend = new Set(), raf = 0; const flush = () => { raf = 0; const L = Array.from(pend); pend.clear(); for (const n of L) if (n.isConnected) mark(n); };
    const q = n => { if (n && n.nodeType === 1) { pend.add(n); if (!raf) raf = setTimeout(flush, 40); } };
    new MutationObserver(ms => { for (const m of ms) { if (m.type === 'childList') m.addedNodes.forEach(q); else q(m.target); } }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class'] });
    mark(document.body);
  } catch (e) { }
  /* 오디오: 첫 pointerdown/touchstart/touchend/click/keydown 에서 WebAudio + Howler 컨텍스트를 즉시 resume (iOS 는 touchend 가 확실한 제스처) */
  let done = false;
  const unlock = () => {
    try {
      const a = AC();
      if (a) { if (a.state !== 'running') a.resume(); const b = a.createBuffer(1, 1, 22050), src = a.createBufferSource(); src.buffer = b; src.connect(a.destination); src.start(0); }
    } catch (e) { }
    try {
      const H = window.Howler;
      if (H) { if (H.ctx && H.ctx.state !== 'running') H.ctx.resume(); if (H._unlockAudio) H._unlockAudio(); else if (H.autoUnlock !== false && H.ctx && H.ctx.state === 'suspended') H.ctx.resume(); }
    } catch (e) { }
    try { if (BGM.a && BGM.a.paused && Snd.bgm) { const pr = BGM.a.play(); if (pr && pr.catch) pr.catch(() => { }); } BGM.blocked = false; } catch (e) { }
    try { const a = Snd.ctx, h = window.Howler && window.Howler.ctx; if ((!a || a.state === 'running') && (!h || h.state === 'running')) { done = true; ['pointerdown', 'touchstart', 'touchend', 'click', 'keydown'].forEach(n => window.removeEventListener(n, unlock, true)); } } catch (e) { }
  };
  ['pointerdown', 'touchstart', 'touchend', 'click', 'keydown'].forEach(n => window.addEventListener(n, unlock, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', () => { if (!document.hidden && done) { done = false; ['pointerdown', 'touchstart', 'touchend', 'click', 'keydown'].forEach(n => window.addEventListener(n, unlock, { capture: true, passive: true })); } });
})();
function startBgm() {
  if (!BGM.fail) return;   // wav BGM 이 정상이면 합성 BGM 은 쓰지 않는다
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
  if (src) { e = new Image(); e.src = src; e.alt = name; } else { e = el('div', 'fbtn', ((L().label || {})[name]) || LABEL[name] || name); }
  e.classList.add('kc'); e.draggable = false; if (w) { e.style.width = w + 'px'; if (!src) e.style.width = Math.min(w, 120) + 'px'; }
  if (extra) e.classList.add(...extra.split(' '));
  e.addEventListener('click', ev => { ev.stopPropagation(); startBgm(); sfx('click'); onclick && onclick(ev); });
  return e;
}
function show(id) { document.querySelectorAll('#ui > .screen').forEach(s => s.classList.toggle('on', s.id === id)); }
function openPop(...els) { resetInputs(); const p = $('#pop'); if (!p.classList.contains('on')) sfx('popup'); p.innerHTML = ''; p.appendChild(el('div', 'dim')); els.forEach(e => p.appendChild(e)); p.classList.add('on'); }

function closePop() { resetInputs(); bgmPreviewEnd(); const p = $('#pop'); p.classList.remove('on'); p.innerHTML = ''; }
function injectComicPopCSS() {
  if (document.getElementById('abc-comic-pop-css')) return;
  const st = document.createElement('style'); st.id = 'abc-comic-pop-css';
  st.textContent = `
    @keyframes abcPatScroll { 0% { background-position: 0 0; } 100% { background-position: 64px 64px; } }
    @keyframes abcPopBounce {
      0% { opacity:0; transform:translate(-50%,-50%) scale(.72) rotate(-2deg); }
      65% { opacity:1; transform:translate(-50%,-50%) scale(1.03) rotate(.5deg); }
      100% { opacity:1; transform:translate(-50%,-50%) scale(1) rotate(0deg); }
    }
    .panel.comic-pop {
      background-color: #fffbe8 !important;
      background-size: 64px 64px !important;
      background-repeat: repeat !important;
      border: 4px solid #181226 !important;
      border-radius: 18px !important;
      box-shadow: 6px 7px 0 #181226, inset 0 0 0 3px #ffffff !important;
      padding: 18px 14px 16px !important;
      color: #181226 !important;
      animation: abcPopBounce .32s cubic-bezier(.2,1.25,.4,1) both, abcPatScroll 5s linear infinite !important;
    }
    .panel.comic-pop h2 {
      display: inline-block !important;
      margin: 0 auto 10px !important;
      padding: 5px 16px !important;
      background: #ff85b3 !important;
      color: #ffffff !important;
      font-size: 14.5px !important;
      border: 3px solid #181226 !important;
      border-radius: 12px !important;
      box-shadow: 3px 4px 0 #181226 !important;
      text-shadow: -1.2px -1.2px 0 #181226, 1.2px -1.2px 0 #181226, -1.2px 1.2px 0 #181226, 1.2px 1.2px 0 #181226 !important;
    }
    .panel.comic-pop .card, .panel.comic-pop .doll-mbtn, .panel.comic-pop .opt {
      background: #ffffff !important;
      border: 2.5px solid #181226 !important;
      border-radius: 12px !important;
      box-shadow: 3px 4px 0 #181226 !important;
      color: #181226 !important;
    }
    .panel.comic-pop .card:nth-child(odd) { background: #fff0f6 !important; }
    .panel.comic-pop .card:nth-child(even) { background: #eef8ff !important; }
    .panel.comic-pop .fbtn {
      border: 3px solid #181226 !important;
      border-radius: 12px !important;
      box-shadow: 3px 4px 0 #181226 !important;
    }
    .panel.comic-pop { overflow: visible !important; }
    .panel.comic-pop .close {
      position: absolute !important;
      top: -13px !important; right: -11px !important;
      width: 34px !important; height: 34px !important;
      z-index: 30 !important;
      filter: drop-shadow(2px 3px 0 #181226) !important;
      cursor: pointer !important;
    }
    @keyframes abcPatScroll32 { 0% { background-position: 0 0; } 100% { background-position: 32px 32px; } }
    .panel.comic-pop {
      background-size: 32px 32px !important;
      animation: abcPopBounce .32s cubic-bezier(.2,1.25,.4,1) both, abcPatScroll32 2.4s linear infinite !important;
    }
  `;
  const ns = ['http:', '', 'www.w3.org', '2000', 'svg'].join('/');
  const mkSvg = inner => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="${ns}" width="32" height="32" viewBox="0 0 32 32">${inner}</svg>`)}")`;
  const themes = {
    'bg-bunny': {
      bg: '#fffbe8',
      svg: `<g fill="#6e4f3a" fill-opacity="0.16"><ellipse cx="7" cy="5" rx="1.3" ry="3.2"/><ellipse cx="11" cy="5" rx="1.3" ry="3.2"/><circle cx="9" cy="10" r="3.3"/><path d="M24 20 C24 20 21.5 23 21.5 24.8 A2.5 2.5 0 0 0 26.5 24.8 C26.5 23 24 20 24 20 Z"/></g>`
    },
    'bg-crystal': {
      bg: '#23153c',
      extra: `box-shadow: 6px 7px 0 #181226, inset 0 0 0 3px #7950f2 !important; color: #fff3bf !important;`,
      svg: `<g fill="#ffd43b" fill-opacity="0.28"><polygon points="9,3.5 13,7 13,12.5 9,16 5,12.5 5,7"/></g><g fill="#ffe066" fill-opacity="0.34"><path d="M25 18 L26.2 21.8 L30 23 L26.2 24.2 L25 28 L23.8 24.2 L20 23 L23.8 21.8 Z"/><circle cx="17" cy="6" r="1.2"/></g>`
    },
    'bg-paint': {
      bg: '#ffeaf5',
      svg: `<g fill="#ff6fa8" fill-opacity="0.24"><path d="M9 4 L10.3 7.7 L14 9 L10.3 10.3 L9 14 L7.7 10.3 L4 9 L7.7 7.7 Z"/></g><g fill="#4dabf7" fill-opacity="0.24"><circle cx="24" cy="24" r="3"/></g><g fill="#fcc419" fill-opacity="0.28"><circle cx="20" cy="19" r="1.6"/></g>`
    },
    'bg-battle': {
      bg: '#e7f5ff',
      svg: `<g fill="#fcc419" fill-opacity="0.32"><polygon points="10,3.5 6,9.5 9,9.5 7.5,14.5 12.5,8.5 9.5,8.5"/></g><g fill="#339af0" fill-opacity="0.22"><circle cx="24" cy="24" r="3.4"/><circle cx="18" cy="18" r="1.3"/></g>`
    },
    'bg-cafe': {
      bg: '#fff0f3',
      svg: `<g fill="#63e6be" fill-opacity="0.28"><circle cx="7.5" cy="7.5" r="2"/><circle cx="10.8" cy="7.5" r="2"/><circle cx="7.5" cy="10.8" r="2"/><circle cx="10.8" cy="10.8" r="2"/></g><g fill="#ff8787" fill-opacity="0.25"><path d="M24 27 C24 27 20.5 24.2 20.5 22 A1.9 1.9 0 0 1 24 21.1 A1.9 1.9 0 0 1 27.5 22 C27.5 24.2 24 27 24 27 Z"/></g>`
    }
  };
  for (const [cls, cfg] of Object.entries(themes)) {
    st.textContent += `.panel.comic-pop.${cls} { background-color: ${cfg.bg} !important; background-image: ${mkSvg(cfg.svg)} !important; ${cfg.extra || ''} }\n`;
  }
  st.textContent += `.panel.comic-pop.bg-crystal > div { color: #fff3bf !important; }\n`;
  document.head.appendChild(st);
}
function panel(title, boxed, theme) {
  injectComicPopCSS();
  const p = el('div', 'panel');
  if (boxed) {
    let th = theme || 'bg-bunny';
    if (!theme && title) {
      const t = String(title);
      if (/머신|공방|Machine|Atelier|マシン|工房/.test(t)) th = 'bg-paint';
      else if (/동굴|재련|채굴|보석|Cave|Forge|Mine|洞窟|採掘/.test(t)) th = 'bg-crystal';
      else if (/무기|전투|일시정지|WEAPON|PAUSED|武器|いちじていし/.test(t)) th = 'bg-battle';
      else if (/카페|디저트|판다|펭귄|부루마블|Cafe|Marble|カフェ/.test(t)) th = 'bg-cafe';
    }
    p.classList.add('comic-pop', th);
  }
  if (title) p.appendChild(el('h2', '', title));
  return p;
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
  startBgm(); if ((state !== 'play' && state !== 'island') || joy.on) return;
  [joy.ox, joy.oy] = lpos(e); joy.x = joy.ox; joy.y = joy.oy; joy.on = true; joy.id = e.pointerId;
  try { cv.setPointerCapture(e.pointerId); } catch (_) { }
});
cv.addEventListener('pointermove', e => { if (joy.on && e.pointerId === joy.id) { [joy.x, joy.y] = lpos(e); } });
const joyEnd = e => { if (e.pointerId === joy.id) joy.on = false; };
cv.addEventListener('pointerup', joyEnd); cv.addEventListener('pointercancel', joyEnd);
addEventListener('keydown', e => {
  const k = e.key.toLowerCase(); if (e.key === 'Shift') keys.shift = 1;
  if (k === 'arrowup' || k === 'w') keys.up = 1; if (k === 'arrowdown' || k === 's') keys.down = 1;
  if (k === 'arrowleft' || k === 'a') keys.left = 1; if (k === 'arrowright' || k === 'd') keys.right = 1;
  if ((k === 'escape' || k === 'p') && (state === 'play' || state === 'paused')) state === 'play' ? pauseGame() : resumeGame();
});
addEventListener('keyup', e => {
  const k = e.key.toLowerCase(); if (e.key === 'Shift') keys.shift = 0;
  if (k === 'arrowup' || k === 'w') keys.up = 0; if (k === 'arrowdown' || k === 's') keys.down = 0;
  if (k === 'arrowleft' || k === 'a') keys.left = 0; if (k === 'arrowright' || k === 'd') keys.right = 0;
});
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') pauseGame(); });
function resetInputs() {   /* 팝업/일시정지/레벨업/포커스 이탈 후 키·조이스틱 고착(컨트롤 먹통) 원천 차단 */
  try { keys.up = keys.down = keys.left = keys.right = keys.shift = 0; } catch (e) { }
  try { if (S) { S.fbL = false; S.fbR = false; } } catch (e) { }
  try { joy.on = false; joy.id = null; joy.x = joy.y = joy.ox = joy.oy = 0; } catch (e) { }
  try {
    NIP.on = false; NIP.x = 0; NIP.y = 0; NIP.m = 0;
    if (NIP.mgr) { NIP.mgr.destroy(); NIP.mgr = null; }
  } catch (e) { }
}
window.addEventListener('blur', () => resetInputs());
document.addEventListener('visibilitychange', () => resetInputs());
function getMove() {
  if (NIP.on) { const l = Math.hypot(NIP.x, NIP.y); if (l > .001 && NIP.m > .12) return { x: NIP.x / l, y: NIP.y / l, m: NIP.m }; return { x: 0, y: 0, m: 0 }; }
  if (joy.on) { const dx = joy.x - joy.ox, dy = joy.y - joy.oy, l = Math.hypot(dx, dy); if (l > 5) return { x: dx / l, y: dy / l, m: Math.min(1, l / 40) }; return { x: 0, y: 0, m: 0 }; }
  let x = keys.right - keys.left, y = keys.down - keys.up; const l = Math.hypot(x, y);
  return l ? { x: x / l, y: y / l, m: 1 } : { x: 0, y: 0, m: 0 };
}



/* ---- NippleJS 가상 조이스틱: 전투·오픈월드에서 OPT.fixedJoy(true=좌하단 고정 / false=터치 위치 자유) 에 맞춰 동작. CDN 실패 시 기존 캔버스 조이스틱 사용 ---- */
const NIP = { mgr: null, mode: '', zone: null, on: false, x: 0, y: 0, m: 0 };
function nipTick() {
  if (!window.nipplejs) return;
  if (!NIP.zone) {
    const z = document.createElement('div'); z.id = 'joy-zone';
    Object.assign(z.style, { position: 'absolute', left: '0', right: '0', top: '0', bottom: '0', display: 'none', pointerEvents: 'auto', touchAction: 'none', zIndex: '1' });
    stage.insertBefore(z, ui);
    z.addEventListener('pointerdown', () => { startBgm(); joy.on = false; });
    z.addEventListener('pointerup', () => { NIP.on = false; NIP.m = 0; joy.on = false; });
    z.addEventListener('pointercancel', () => { NIP.on = false; NIP.m = 0; joy.on = false; });
    NIP.zone = z;
  }
  const want = (state === 'play' || state === 'island') && !$('#pop').classList.contains('on'), mode = OPT.fixedJoy ? 'static' : 'dynamic';
  if (NIP.mgr && (!want || NIP.mode !== mode)) { try { NIP.mgr.destroy(); } catch (e) { } NIP.mgr = null; NIP.on = false; NIP.m = 0; }
  NIP.zone.style.display = want ? 'block' : 'none';
  if (!want || NIP.mgr) return;
  try {
    const o = { zone: NIP.zone, mode, color: 'white', size: 96, restOpacity: .45, fadeTime: 120, multitouch: false, maxNumberOfNipples: 1 };
    if (mode === 'static') o.position = { left: '34%', bottom: '20%' };
    NIP.mgr = nipplejs.create(o); NIP.mode = mode;
    NIP.mgr.on('move', (e, d) => { if (!d || !d.vector) return; joy.on = false; NIP.on = true; NIP.x = d.vector.x; NIP.y = -d.vector.y; NIP.m = Math.min(1, (d.force || 0)); });
    NIP.mgr.on('end', () => { NIP.on = false; NIP.x = 0; NIP.y = 0; NIP.m = 0; });
  } catch (e) { NIP.mgr = null; }
}

/* ================================================================
 * 5. 화면 전환: 타이틀 / 로비 + 3개국어 + 글로벌 색채 동기화
 * ================================================================ */
const OPT = Object.assign({ lang: 'ko', vib: true, fixedJoy: false, colorLv: 0, bgmVol: .5, sfxVol: .7, bgmCfg: {}, easyMode: false, godMode: false }, JSON.parse(localStorage.getItem('ABC_OPT') || '{}'));
OPT.bgmVol = Math.min(1, Math.max(0, +OPT.bgmVol)); if (!isFinite(OPT.bgmVol)) OPT.bgmVol = .5; OPT.sfxVol = Math.min(1, Math.max(0, +OPT.sfxVol)); if (!isFinite(OPT.sfxVol)) OPT.sfxVol = .7; if (!OPT.bgmCfg || typeof OPT.bgmCfg !== 'object') OPT.bgmCfg = {}; BGM_CAT_ORDER.forEach(k => { const c = OPT.bgmCfg[k]; OPT.bgmCfg[k] = { enabled: !c || c.enabled !== false, track: (c && typeof c.track === 'string') ? c.track : 'auto' }; });
const saveOpt = () => localStorage.setItem('ABC_OPT', JSON.stringify(OPT));
/* [수정] 챕터1 클리어 진행도(1-1~1-5)마다 색이 단계적으로 살아나고 1-5 클리어 시 풀컬러: 클리어 0~5 → 이미지 단계 [0,1,2,3,3(+절반 블렌드),4] */
const colorLvOf = cl => [0, 1, 2, 3, 3, 4][clamp(Math.floor(cl || 0), 0, 5)];
function applyColorStage() {
  if (!document.getElementById('abc-soft-retro')) {
    const st = document.createElement('style'); st.id = 'abc-soft-retro';
    st.textContent = `
      #stage.c-0 { filter: grayscale(1) sepia(0.32) hue-rotate(48deg) saturate(1.15) brightness(0.99) contrast(0.92) !important; }
      #stage.c-1 { filter: grayscale(1) brightness(1.01) contrast(0.98) !important; }
      #stage.c-2 { filter: saturate(0.55) brightness(1.01) contrast(0.97) !important; }
      #stage.c-3 { filter: saturate(0.80) brightness(1.00) contrast(0.99) !important; }
      #stage.c-35 { filter: saturate(0.92) brightness(1.00) contrast(1) !important; }
      #stage.c-4 { filter: none !important; }
    `;
    document.head.appendChild(st);
  }
  const lv = clamp(OPT.colorLv || 0, 0, 4);
  stage.className = (state === 'play' || state === 'paused' || state === 'levelup') ? ('c-' + ((OPT.clearedStage | 0) === 4 && lv === 3 ? '35' : lv)) : '';
  if (A.lobbies && A.lobbies[lv] && A.lobbies[lv].length) A.lobby = A.lobbies[lv];
}

/* ================================================================
 * [추가] 통합 세이브 ABC_SAVE (localStorage 'ABC_SAVE', 모든 접근 try/catch)
 *  { ver, stages:{ N:{clear,clears,best} }, codex:{kind:정화 마릿수 누적}, paint:보유 무지개 물감, colorLv:로비 색채 해방 단계, curStage }
 * ================================================================ */
const SAVE_KEY = 'ABC_SAVE';
function loadSave() {
  let raw = null, o = {};
  try { raw = localStorage.getItem(SAVE_KEY); if (raw) o = JSON.parse(raw) || {}; } catch (_) { o = {}; }
  const s = Object.assign({ ver: 1, stages: {}, codex: {}, paint: 0, colorLv: 0, curStage: 1, magicDust: 0, discoveredBonus: {}, unlockedPartners: {} }, o);
  if (!s.stages || typeof s.stages !== 'object') s.stages = {};
  if (!s.codex || typeof s.codex !== 'object') s.codex = {};
  s.paint = Math.max(0, Math.floor(+s.paint || 0)); s.colorLv = clamp(Math.floor(+s.colorLv || 0), 0, 4); s.curStage = Math.max(1, Math.floor(+s.curStage || 1));
  for (const k of Object.keys(s.codex)) s.codex[k] = Math.max(0, Math.floor(+s.codex[k] || 0));
  s.magicDust = Math.max(0, Math.floor(+s.magicDust || 0));
  s.bestEndlessPhase = Math.max(0, Math.floor(+s.bestEndlessPhase || 0));
  s.bestForestWave = Math.max(0, Math.floor(+s.bestForestWave || 0));
  s.playerLv = Math.max(1, Math.floor(+s.playerLv || 1)); s.staminaMax = Math.max(1, Math.floor(+s.staminaMax || 30)); s.stamina = (s.stamina == null || !isFinite(+s.stamina)) ? Infinity : Math.max(0, +s.stamina);
  s.playerExp = clamp(+s.playerExp || 0, 0, 1); s.fourLeafClover = Math.max(0, Math.floor(+s.fourLeafClover || 0));
  s.avatarChar = typeof s.avatarChar === 'string' && s.avatarChar ? s.avatarChar : 'tokking'; s.avatarFace = typeof s.avatarFace === 'string' && s.avatarFace ? s.avatarFace : 'normal';
  if (!s.friendGift || typeof s.friendGift !== 'object') s.friendGift = {}; if (typeof s.cafeBuff !== 'string') s.cafeBuff = '';
  if (!s.discoveredBonus || typeof s.discoveredBonus !== 'object') s.discoveredBonus = {};
  if (!s.unlockedPartners || typeof s.unlockedPartners !== 'object') s.unlockedPartners = {};
  if (!raw) {   // 첫 실행: 기존 ABC_OPT.colorLv 를 이어받는다 (마이그레이션)
    s.colorLv = clamp(OPT.colorLv || 0, 0, 4);
    if (s.colorLv > 0) s.stages[1] = { clear: true, clears: s.colorLv, best: 0 };
  }
  return s;
}
const HAD_SAVE = (() => { try { return !!localStorage.getItem('ABC_SAVE'); } catch (_) { return false; } })();   // 새 게임(저장 없음) 판별
const ABC_SAVE = loadSave();
OPT.colorLv = ABC_SAVE.colorLv;          // 로비 색채 해방 단계는 세이브가 기준
let saveDirty = true;
function saveGame() { saveDirty = true; flushSave(); }
function markSave() { saveDirty = true; }
function flushSave() { if (!saveDirty) return; try { localStorage.setItem(SAVE_KEY, JSON.stringify(ABC_SAVE)); saveDirty = false; } catch (_) { } }
addEventListener('pagehide', flushSave);
document.addEventListener('visibilitychange', () => { if (document.hidden) flushSave(); });
setInterval(flushSave, 3000);
flushSave();

/* [추가] 모바일 진동: 설정의 VIBRATION(OPT.vib)이 켜져 있을 때만 */
function vib(p) { if (OPT.vib && navigator.vibrate) { try { navigator.vibrate(p); } catch (_) { } } }

applyColorStage();

const I18N = {
  ko: {
    setTitle: '환경 설정', wpnTitle: '주무기 선택', gunName: '물방울 총', swordName: '대왕 붓', locked: '🔒 잠김',
    pause: '일시정지', colorBook: '채색 도감', colorDesc: '그림자 몬스터를 물감으로 맞히면<br>검정 → 차콜 → 회색 → 연보라 → 하늘 → 민트 → 레몬 → 피치 → 핑크 → 크림 순으로 색이 돌아와요.<br>100%가 되면 정화!',
    lvlTitle: 'LEVEL UP!  Lv.', lvlSub: '새 힘을 골라요!', dragHint: '화면을 드래그해서 이동!',
    resStat: (m, s, k, l) => `생존 시간 ${m}:${s} · 정화 ${k}마리 · Lv.${l}`,
    upg: {
      pencil: ['색연필 드릴', '적에게 박혀 드릴처럼 회전하며 다단히트 채색', '박히는 시간·채색량·개수 증가'],
      spray: ['안개 스프레이', '전방에 안개 물감을 뿜어 범위 채색', '범위·지속시간·채색량 증가'],
      gun: ['물방울 총 강화', '채색량·연사 증가 (3레벨마다 발사 수 +1)'],
      heart: ['무지개 하트', '최대 체력 +1 칸 & 1칸 회복'],
      boots: ['토끼 점프화', '이동 속도 +10%'],
      magnet: ['별 자석', '경험치 별 흡수 범위 증가']
    },
    newTag: 'NEW!', bossWarn: '⚠ 보스 출현 ⚠', clearText: '🎨 색 되찾기 성공!', failText: '😶 색이 바랬어요…',
    label: { select: '선택', resume: '계속', retry: '다시', home: '홈' },
    stg: { title: '스테이지', locked: '🔒 이전 스테이지를 먼저 클리어하세요', loading: '불러오는 중…', broken: '이 스테이지의 몬스터 이미지가 없어요' },
    tokName: '토낑', bossName: ['어둠 고양이', '어둠 여우', '어둠 앵무새', '어둠 기린', '어둠 백호'],
    friendNames: ['고양이', '여우', '앵무새', '기린', '백호'],
    bonusNames: { bunny: '보너스 토끼', squirrel: '보너스 다람쥐', hamster: '보너스 햄스터', unicorn: '유니콘', dragon: '드래곤' },
    roar: [
      '그르르… 장난칠 시간이다냥! 어둠 속에 갇혀버려라냥!',
      '흥, 감히 이 몸 앞에 나타나다니… 어리석기는!',
      '삐약-! 그르르르! 내 리듬을 방해하는 녀석은 용서 못 해!',
      '후아암… 어둠이 참 포근한데… 방해하면 곤란해…',
      '크르르르…… (어둠 속에서 붉은 눈빛이 날카롭게 번뜩인다)'
    ],
    bossTok: [
      '장난은 거기까지야! 무지개 물감으로 씻겨줄게!',
      '새침하게 굴어도 소용없어! 원래의 예쁜 색을 돌려줄게!',
      '신나는 물감 파티를 열어줄게! 자, 받아라!',
      '졸린 어둠은 내가 깨워줄게! 조금만 참아!',
      '그 눈빛… 설마…! 반드시 내가 구해낼 거야!'
    ],
    bossPure: [
      '냐앙~ 어둠이 걷혔다냥! 놀아줘서 고마워, 토낑아~!',
      '흥, 딱히 네 덕분에 풀린 건 아니지만… 고, 고마워!',
      '야호! 리듬이 돌아왔어! 최고야, 토낑아, 같이 춤추자!',
      '어머나… 한숨 자고 일어났더니 맑아졌네. 다정하게 구해줘서 고마워.',
      '지직… 토낑아…?! 다행이다, 넌 무사했구— 크윽…! 안 돼, 어둠이 다시… 날 삼키려 해… 도망쳐…!'
    ],
    bossPureTok: [
      '헤헤, 이제 장난꾸러기 고양이로 돌아왔구나!',
      '부끄러워하는 모습도 귀여워! 마을에서 같이 쉬자!',
      '텐션 최고다! 다음 스테이지도 이 기세로 가자!',
      '다행이야, 이제 안심하고 푹 쉬어도 돼!',
      '도망치지 않아…! 반드시 끝까지 쫓아가서 널 다시 되찾아올 거야!'
    ],
    chat: {
      start: [
        '오늘도 세상의 색깔을 되찾으러 출발!',
        '물감총 준비 완료! 모두를 구하러 가자!',
        '어둠이 짙어도 내 무지개는 지지 않아!',
        '발자국을 따라가면 친구들을 만날 수 있을 거야!',
        '빨주노초파남보! 화사한 물감 파티 시작이야!',
        '심호흡 한 번 하고… 자, 천천히 전진하자!'
      ],
      hurt: [
        '아야야! 방금 건 좀 따끔했어…!',
        '으읏, 방심했어! 침착하게 피하자!',
        '옷에 검은 얼룩이 묻었잖아…!',
        '앗, 너무 가까이 다가왔어! 거리를 벌려야 해!',
        '이 정도 그림자로는 날 멈출 수 없어!',
        '으으… 아프지만 바로 반격해 줄 테다!'
      ],
      danger: [
        '체력이 한 칸밖에 안 남았어… 버텨야 해!',
        '여기서 쓰러질 순 없어… 구해야 할 사람이 있어!',
        '심장이 두근두근해… 제발 회복 하트가 나와라!',
        '위기일수록 집중해, 토낑아! 끝까지 살아남자!'
      ],
      heal: [
        '무지개 하트 덕분에 힘이 솟아나!',
        '고마워, 다시 끝까지 달릴 수 있어!',
        '따뜻한 빛이 퍼지면서 상처가 나았어!',
        '컨디션 완전 회복! 이제 반격할 차례야!'
      ],
      bomb: [
        '무지개 대폭발! 한꺼번에 정화 완료!',
        '펑! 어둠이 한순간에 날아갔어!',
        '화려한 물감 불꽃놀이야! 너무 예뻐!',
        '주변이 순식간에 환해졌어! 최고야!'
      ],
      bonusSeen: [
        '앗, 반짝이는 풀컬러 동물이다! 놓치지 마!',
        '보너스 동물 발견! 도망가기 전에 물감을 맞히자!',
        '엄청 빠른 녀석이야! 쫓아가서 마법가루를 모으자!',
        '반짝반짝 빛나고 있어! 놓치면 후회할 거야!'
      ],
      rare: [
        '전설의 동물이 나타났어!! 마법가루를 모을 기회야!',
        '저 반짝임은… 초희귀 전설 친구야!!',
        '화살표 방향을 봐! 전설의 친구가 달리고 있어!',
        '절대 놓치지 마! 모든 화력을 집중하자!'
      ]
    },
    lobbyTouch: [
      ['happy', '헤헤, 얼굴 간지러워~ 오늘도 모험 준비 완료야!'],
      ['veryhappy', '아틀리에에 색깔이 돌아오니까 공기도 달콤해진 것 같아!'],
      ['wink', '무지개 물감총 상태 양호! 언제든 출격할 수 있어!'],
      ['touched', '어둠 속에 갇힌 그 애가 자꾸 생각나… 꼭 구하러 갈 거야.'],
      ['curious', '물감 머신기에 마법가루를 모으면 신비한 동료가 생긴대!'],
      ['sleepy', '음~ 잠깐 눈 좀 붙일까 했는데, 네가 깨워줬네!'],
      ['normal', '빨주노초파남보! 오늘은 어떤 색깔을 제일 많이 칠하게 될까?'],
      ['smug', '내 토끼 인형을 눌러보면 구출한 친구들을 다시 만날 수 있어!'],
      ['happy', '힘들 땐 잠깐 아틀리에에서 쉬어가도 괜찮아~'],
      ['fight', '자, 마음의 준비가 됐으면 물감총을 눌러줘!']
    ],
    bonusGet: { bunny: '경험치 폭탄 + 슈퍼 자석!', squirrel: '로비 물감 +60 · 8초 연사/이속 부스트!', hamster: '하트 회복 + 정화 충격파!', unicorn: '마법가루 +300 · 레벨업 · 15초 안개 제거!', dragon: '마법가루 +500 · 전체 정화 · 보스 25% 타격!' },
    alertBonus: n => `✨ ${n} 출현!`,
    mach: { title: '물감 머신', hint: '병을 채우고, 마법가루로 히든 동물을 동료로 만들어요', dust: '마법가루', unseen: '아직 만나지 못했어요', soon: '업데이트 예정이에요',
      need: (h, c) => `마법가루가 부족해요 (${h}/${c})`, done: '이미 동료가 되었어요!', got: '동료가 되었어요! ✨', tap: n => `${n} · 눌러서 동료 해금`, bottles: p => `물감 ${p}` },
    doll: { half: '??? (부분 각성)', halfHint: '어둠이 아직 그를 붙잡고 있어요…', pure: '정화 완료!', title: '동료 도감', count: n => `구출한 동료 ${n}/5`, hint: '스테이지 보스를 정화하면 동료가 돼요', locked: '???' },
    isl: { dayBtn: '☀️ 낮', nightBtn: '🌙 밤', outfitBtn: '👗 의상', exitBtn: '🏡 마을로 나가기',
      act: { talk: '대화', fish: '낚시', cave: '보석 동굴', mail: '의상 갈아입기', atelier: '공방 강화', forge: '연성 재련소',  enter: '들어가기', info: '살펴보기', harvest: '수확하기', play: '놀기', board: '보드게임' },
      paint: ['빨강', '주황', '노랑', '초록', '파랑', '남색', '보라'], getPaint: n => `${n} 물감 +1`,
      four: '🍀 행운의 네잎클로버!', caveT: '보석 동굴', caveMsg: '준비 중이에요!', noStar: '낮에는 별이 보이지 않아요… 밤에 다시 와 보세요!', nibble: '아직 입질이 없어요…',
      cloudW: '하얀 구름을 낚았어요! 폭신폭신~', fishing: '낚시 중', outfitTitle: '의상 선택', outfits: ['기본 복장', '당근 멜빵', '세일러 원피스'],
      hi: [['냐앙~ 토낑, 오늘도 마을은 평화로워!', '여기 햇살 좋다냥~ 같이 낮잠 잘래?'], ['흥, 산책 중이었거든! …같이 걸어도 돼.', '이 마을 꽤 마음에 들어. 고마워, 토낑.'], ['안녕안녕! 오늘도 리듬 좋~다!', '삐약! 같이 노래 부르자!'], ['안녕, 토낑. 오늘은 하늘이 참 맑구나.', '높은 곳에서 보면 마을이 더 예뻐.'], ['…토낑. 네 덕분에 이렇게 걸을 수 있어.', '으음… 아직 가끔 어둠이 속삭이지만, 괜찮아.']] },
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
    pause: 'いちじていし', colorBook: 'さいしき図鑑', colorDesc: 'かげモンスターに絵の具を当てると<br>くろ → チャコール → グレー → うすむらさき → そら → ミント → レモン → ピーチ → ピンク → クリーム の順に色がもどるよ。<br>100%で成仏！',
    lvlTitle: 'LEVEL UP!  Lv.', lvlSub: 'あたらしい力をえらぼう！', dragHint: '画面をドラッグして移動！',
    resStat: (m, s, k, l) => `せいぞん ${m}:${s} · じょうぶつ ${k}ひき · Lv.${l}`,
    upg: {
      pencil: ['色えんぴつドリル', '敵に刺さってドリルのように回転し、多段ヒットで色をぬる', '刺さる時間・塗る量・本数がアップ'],
      spray: ['ミストスプレー', '前方に霧の絵の具をふいて範囲を塗る', '範囲・持続時間・塗る量がアップ'],
      gun: ['みずたまガン強化', '塗る量・連射がアップ（3レベルごとに発射数+1）'],
      heart: ['にじいろハート', '最大体力+1 かつ 1回復'],
      boots: ['うさぎジャンプぐつ', '移動速度+10%'],
      magnet: ['ほしジシャク', '経験値の星を吸い込む範囲アップ']
    },
    newTag: 'NEW!', bossWarn: '⚠ ボス出現 ⚠', clearText: '🎨 いろをとりもどした！', failText: '😶 いろがきえた…',
    label: { select: 'えらぶ', resume: 'つづける', retry: 'もういちど', home: 'ホーム' },
    stg: { title: 'ステージ', locked: '🔒 前のステージをクリアしてね', loading: 'よみこみ中…', broken: 'このステージのモンスター画像がありません' },
    tokName: 'トッキン', bossName: ['かげネコ', 'かげキツネ', 'かげオウム', 'かげキリン', 'かげビャッコ'],
    friendNames: ['ネコ', 'キツネ', 'オウム', 'キリン', 'ビャッコ'],
    bonusNames: { bunny: 'ボーナスうさぎ', squirrel: 'ボーナスリス', hamster: 'ボーナスハムスター', unicorn: 'ユニコーン', dragon: 'ドラゴン' },
    roar: [
      'ぐるる… いたずらの時間だにゃ！闇に閉じこめちゃうにゃ！',
      'ふんっ、この私に逆らうなんて… いい度胸ね！',
      'ピヤッ！ぐるるる！ボクのリズムを邪魔するヤツは許さない！',
      'ふぁあ… 闇の中って落ち着くのに… 邪魔しないでほしいな…',
      'グルルル……（闇の奥で赤い瞳が鋭く光っている）'
    ],
    bossTok: [
      'いたずらはそこまで！虹の絵の具で洗ってあげる！',
      'ツンツンしてもダメ！元のきれいな色を返してあげる！',
      '楽しい絵の具パーティーの始まりだよ！いくよっ！',
      '眠たい闇は私が起こしてあげる！ちょっと我慢してね！',
      'その瞳… まさか…！絶対に私が助け出すから！'
    ],
    bossPure: [
      'にゃあん〜 闇が晴れたにゃ！遊んでくれてありがとう、トッキン！',
      'べ、別にアンタのおかげじゃないけど… あ、ありがとう！',
      'ヤッホー！リズムが戻ったよ！最高だよトッキン、一緒に踊ろう！',
      'あらまあ… ひと眠りしたらスッキリしたわ。優しく助けてくれてありがとう。',
      'ザザッ… トッキン…？！よかった、無事でい— ぐっ…！だめだ、闇がまた… 僕を飲み込もうと… 逃げて…！'
    ],
    bossPureTok: [
      'えへへ、いつものお茶目なネコちゃんに戻ったね！',
      '照れてる顔もかわいい！村でゆっくり休もうね！',
      'テンション最高！次のステージもこの調子で行こう！',
      'よかったぁ、もう安心して休んでいいからね！',
      '逃げないよ…！絶対に最後まで追いかけて、君を取り戻すから！'
    ],
    chat: {
      start: [
        '今日も世界の色を取り戻しに出発！',
        '絵の具ガン準備OK！みんなを助けに行こう！',
        '闇が深くても私の虹は負けないよ！',
        '足あとをたどれば、きっとみんなに会えるはず！',
        '赤橙黄緑青藍紫！カラフルな絵の具パーティーの始まり！',
        '深呼吸して… さあ、ゆっくり進もう！'
      ],
      hurt: [
        'いたたた！今のはちょっと痛かった…！',
        'うぅ、油断しちゃった！落ち着いて避けよう！',
        '服に黒いシミがついちゃった…！',
        'あっ、近づきすぎちゃった！距離をとらなきゃ！',
        'これくらいの影じゃ私は止められないよ！',
        'うぅ… 痛いけどすぐに反撃しちゃうんだから！'
      ],
      danger: [
        '体力がピンチ！絶対に耐えなきゃ！',
        'ここで倒れるわけにはいかない… 助けたい人がいるの！',
        'ドキドキする… お願い、回復ハート出てきて！',
        'ピンチの時こそ集中して、トッキン！最後まで生き残ろう！'
      ],
      heal: [
        'にじいろハートで力が湧いてきた！',
        'ありがとう、まだまだ最後まで走れるよ！',
        'あたたかい光が広がって傷が治ったよ！',
        'コンディション完全回復！さあ反撃の番だよ！'
      ],
      bomb: [
        'レインボー大爆発！まとめてじょうぶつ完了！',
        'ぼんっ！闇が一瞬で吹き飛んだ！',
        'キラキラの絵の具花火だね！とってもきれい！',
        'まわりが一気に明るくなった！最高！'
      ],
      bonusSeen: [
        'あっ、キラキラの動物だ！逃がさないで！',
        'ボーナス動物発見！逃げられる前に絵の具を当てよう！',
        'すごく速い子だね！追いかけて魔法の粉を集めよう！',
        'キラキラ輝いてる！逃したら後悔しちゃうよ！'
      ],
      rare: [
        '伝説の動物があらわれた！！魔法の粉を集めるチャンス！',
        'あの輝きは… 超レアな伝説の仲間だよ！！',
        '矢印の方向を見て！伝説の友達が走ってるよ！',
        '絶対に逃さないで！全力を集中させよう！'
      ]
    },
    lobbyTouch: [
      ['happy', 'えへへ、顔がくすぐったいよ〜 今日も冒険の準備バッチリ！'],
      ['veryhappy', 'アトリエに色が戻ってきたから、空気まで甘くなったみたい！'],
      ['wink', 'にじいろ絵の具ガン絶好調！いつでも出撃できるよ！'],
      ['touched', '闇に閉じ込められたあの子がずっと気がかりなの… 必ず助けに行くよ。'],
      ['curious', '絵の具マシンに魔法の粉を集めると、不思議な仲間ができるんだって！'],
      ['sleepy', 'ふぁあ… ちょっとお昼寝しようと思ったのに、起こされちゃった！'],
      ['normal', '赤橙黄緑青藍紫！今日はどの色を一番たくさん塗れるかな？'],
      ['smug', 'うさぎのぬいぐるみをタップすると、助けた友達にまた会えるよ！'],
      ['happy', '疲れた時はアトリエでゆっくり休んでいってね〜'],
      ['fight', 'さあ、心の準備ができたら絵の具ガンをタップしてね！']
    ],
    bonusGet: { bunny: '経験値ボム＋スーパー磁石！', squirrel: 'ロビー絵の具+60・8秒連射/速度アップ！', hamster: 'ハート回復＋じょうぶつ衝撃波！', unicorn: '魔法の粉+300・レベルアップ・15秒霧消し！', dragon: '魔法の粉+500・全体じょうぶつ・ボス25%ダメージ！' },
    alertBonus: n => `✨ ${n} 出現！`,
    mach: { title: '絵の具マシン', hint: 'びんを満たして、魔法の粉でかくし動物を仲間にしよう', dust: '魔法の粉', unseen: 'まだ出会っていません', soon: 'アップデート予定です',
      need: (h, c) => `魔法の粉がたりません (${h}/${c})`, done: 'すでに仲間です！', got: '仲間になりました！✨', tap: n => `${n} ・タップで仲間にする`, bottles: p => `絵の具 ${p}` },
    doll: { half: '???（部分覚醒）', halfHint: '闇がまだ彼を捕らえている…', pure: 'じょうぶつ完了！', title: '仲間図鑑', count: n => `助けた仲間 ${n}/5`, hint: 'ステージボスをじょうぶつすると仲間になるよ', locked: '???' },
    isl: { dayBtn: '☀️ 昼', nightBtn: '🌙 夜', outfitBtn: '👗 衣装', exitBtn: '🏡 村へ出る',
      act: { talk: '話す', fish: '釣り', cave: '宝石の洞窟', mail: '着替える', atelier: '工房で強化', enter: '入る', info: '見る', harvest: '収穫', play: '遊ぶ' },
      paint: ['赤', 'オレンジ', '黄', '緑', '青', '藍', '紫'], getPaint: n => `${n}の絵の具 +1`,
      four: '🍀 幸運の四つ葉のクローバー！', caveT: '宝石の洞窟', caveMsg: '準備中だよ！', noStar: '昼は星が見えないよ… 夜にまた来てね！', nibble: 'まだ当たりがないよ…',
      cloudW: '白い雲を釣ったよ！ふわふわ〜', fishing: '釣り中', outfitTitle: '衣装えらび', outfits: ['いつもの服', 'にんじんサロペット', 'セーラーワンピ'],
      hi: [['にゃあん〜 トッキン、今日も村は平和だよ！', 'ここ日なたでぽかぽか〜 いっしょにお昼寝する？'], ['ふんっ、散歩中だったの！ …いっしょに歩いてもいいけど。', 'この村、けっこう気に入ってるよ。ありがとう、トッキン。'], ['やっほー！今日もリズム絶好調！', 'ピヤッ！いっしょに歌おう！'], ['こんにちは、トッキン。今日は空がきれいだね。', '高いところから見ると、村がもっときれいだよ。'], ['…トッキン。きみのおかげで、こうして歩けるよ。', 'うん… たまに闇がささやくけど、大丈夫。']] },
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
    pause: 'PAUSED', colorBook: 'COLOR GUIDE', colorDesc: 'Hit shadow monsters with paint and their color returns:<br>Black → Charcoal → Gray → Lavender → Sky → Mint → Lemon → Peach → Pink → Cream.<br>At 100%, they are purified!',
    lvlTitle: 'LEVEL UP!  Lv.', lvlSub: 'Choose a new power!', dragHint: 'Drag screen to move!',
    resStat: (m, s, k, l) => `Time ${m}:${s} · Purified ${k} · Lv.${l}`,
    upg: {
      pencil: ['Color Pencil Drill', 'Sticks into enemies and spins like a drill, painting with multiple hits', 'Longer stick time, more paint, more pencils'],
      spray: ['Mist Spray', 'Sprays a paint mist forward to color an area', 'Bigger range, longer duration, more paint'],
      gun: ['Bubble Gun Boost', 'More paint and faster fire (+1 shot every 3 levels)'],
      heart: ['Rainbow Heart', 'Max HP +1 segment & heal 1'],
      boots: ['Bunny Boots', 'Move speed +10%'],
      magnet: ['Star Magnet', 'Larger EXP star pickup range']
    },
    newTag: 'NEW!', bossWarn: '⚠ WARNING ⚠', clearText: '🎨 CLEAR PAINTED!', failText: '😶 FAIL FADED…',
    label: { select: 'SELECT', resume: 'RESUME', retry: 'RETRY', home: 'HOME' },
    stg: { title: 'STAGE', locked: '🔒 Clear the previous stage first', loading: 'Loading…', broken: 'Monster images for this stage are missing' },
    tokName: 'Tokking', bossName: ['Shadow Cat', 'Shadow Fox', 'Shadow Parrot', 'Shadow Giraffe', 'Shadow Tiger'],
    friendNames: ['Cat', 'Fox', 'Parrot', 'Giraffe', 'White Tiger'],
    bonusNames: { bunny: 'Bonus Bunny', squirrel: 'Bonus Squirrel', hamster: 'Bonus Hamster', unicorn: 'Unicorn', dragon: 'Dragon' },
    roar: [
      'Grrr… Time for a little mischief, meow! Get trapped in the dark, meow!',
      'Hmph, daring to stand before me… How foolish!',
      'Squawk! Grrrr! Nobody ruins my rhythm and gets away with it!',
      'Yaaawn… The darkness is so cozy… Please don\'t disturb me…',
      'Grrrrr…… (Sharp crimson eyes glare intensely from the deep darkness)'
    ],
    bossTok: [
      'Playtime is over! I\'ll wash the shadows away with rainbow paint!',
      'Acting tough won\'t work! I\'m giving you back your pretty colors!',
      'Let\'s start a super fun paint party! Here it comes!',
      'I\'ll wake you up from that sleepy darkness! Hang in there!',
      'Those eyes… Could it be…?! I swear I\'ll save you!'
    ],
    bossPure: [
      'Meow~ The darkness is gone, meow! Thanks for playing with me, Tokking~!',
      'I-It\'s not like I needed your help or anything… b-but thank you!',
      'Woohoo! My groove is back! You\'re the best, Tokking, let\'s dance!',
      'Oh my… I feel so refreshed after that nap. Thank you for saving me so gently.',
      'Bzzzt… Tokking…?! Thank goodness you\'re sa— Urgh…! No, the darkness is… swallowing me again… Run…!'
    ],
    bossPureTok: [
      'Hehe, you\'re back to being a playful kitty!',
      'Even your shy face is cute! Let\'s rest together in the village!',
      'Maximum hype! Let\'s keep this energy going into the next stage!',
      'Thank goodness, you can rest safely now!',
      'I\'m not running…! I swear I\'ll chase you to the very end and bring you back!'
    ],
    chat: {
      start: [
        'Off to bring back the world\'s colors today!',
        'Paint gun ready! Let\'s go rescue everyone!',
        'No matter how deep the dark is, my rainbow won\'t lose!',
        'Follow the footprints and we\'ll find our friends!',
        'Red, orange, yellow, green, blue, indigo, violet! Let\'s paint!',
        'Take a deep breath… Now, let\'s move forward carefully!'
      ],
      hurt: [
        'Ouch! That one actually stung…!',
        'Ugh, I let my guard down! Stay calm and dodge!',
        'I got black smudges on my outfit…!',
        'Whoa, too close! Need to keep my distance!',
        'A little shadow like this won\'t stop me!',
        'Ow… That hurt, so I\'m firing right back!'
      ],
      danger: [
        'Only one heart left… I have to hang on!',
        'I can\'t fall here… Someone is waiting for me!',
        'My heart is pounding… Please drop a healing heart!',
        'Focus when things get tough, Tokking! Survive to the end!'
      ],
      heal: [
        'Rainbow Heart gave me my strength back!',
        'Thank you, I can keep running to the very end!',
        'Warm light spread through me and healed my wounds!',
        'Back to full energy! Now it\'s time to fight back!'
      ],
      bomb: [
        'Rainbow mega-blast! Purified them all at once!',
        'Boom! The darkness vanished in a flash!',
        'What dazzling paint fireworks! So pretty!',
        'Everything brightened up instantly! Awesome!'
      ],
      bonusSeen: [
        'A sparkly full-color animal! Don\'t let it escape!',
        'Bonus animal spotted! Hit it with paint before it gets away!',
        'So fast! Chase after it and gather magic dust!',
        'Shining so brightly! We\'ll regret letting it slip away!'
      ],
      rare: [
        'A legendary animal appeared!! Chance to gather magic dust!',
        'That glow… It\'s an ultra-rare legendary friend!!',
        'Look at the arrow! A legendary friend is running!',
        'Don\'t let it escape! Focus all firepower!'
      ]
    },
    lobbyTouch: [
      ['happy', 'Hehe, that tickles~ All ready for today\'s adventure!'],
      ['veryhappy', 'With colors returning to the atelier, even the air feels sweet!'],
      ['wink', 'Rainbow paint gun in top shape! Ready to deploy anytime!'],
      ['touched', 'I keep thinking about him trapped in the dark… I\'ll definitely save him.'],
      ['curious', 'They say gathering magic dust in the paint machine unlocks mysterious friends!'],
      ['sleepy', 'Yawn~ I was just about to take a quick nap, and you woke me up!'],
      ['normal', 'Red, orange, yellow, green, blue, indigo, violet! Which color will I paint most today?'],
      ['smug', 'Tap my bunny plushie to visit all the friends we\'ve rescued!'],
      ['happy', 'Whenever you\'re tired, feel free to take a break in the atelier~'],
      ['fight', 'Alright, tap the paint gun whenever you\'re ready to head out!']
    ],
    bonusGet: { bunny: 'EXP bomb + super magnet!', squirrel: 'Lobby paint +60 · 8s rapid fire/speed boost!', hamster: 'Heal + purify shockwave!', unicorn: 'Magic dust +300 · Level up · 15s fog cleared!', dragon: 'Magic dust +500 · Purify all · 25% boss damage!' },
    alertBonus: n => `✨ ${n} appeared!`,
    mach: { title: 'PAINT MACHINE', hint: 'Fill the bottles and turn hidden animals into partners with magic dust', dust: 'Magic dust', unseen: 'Not discovered yet', soon: 'Coming in a future update',
      need: (h, c) => `Not enough magic dust (${h}/${c})`, done: 'Already your partner!', got: 'New partner unlocked! ✨', tap: n => `${n} · tap to unlock partner`, bottles: p => `Paint ${p}` },
    doll: { half: '??? (Partially Awakened)', halfHint: 'The darkness still holds him…', pure: 'Purified!', title: 'FRIEND BOOK', count: n => `Friends rescued ${n}/5`, hint: 'Purify a stage boss to make a friend', locked: '???' },
    isl: { dayBtn: '☀️ Day', nightBtn: '🌙 Night', outfitBtn: '👗 Outfit', exitBtn: '🏡 Go to Village',
      act: { talk: 'Talk', fish: 'Fish', cave: 'Gem Cave', mail: 'Change Outfit', atelier: 'Upgrade Gun', enter: 'Enter', info: 'Look', harvest: 'Harvest', play: 'Play' },
      paint: ['Red', 'Orange', 'Yellow', 'Green', 'Blue', 'Indigo', 'Violet'], getPaint: n => `${n} paint +1`,
      four: '🍀 Lucky four-leaf clover!', caveT: 'Gem Cave', caveMsg: 'Coming soon!', noStar: 'No stars in the daytime… Come back at night!', nibble: 'No bites yet…',
      cloudW: 'You caught a white cloud! So fluffy~', fishing: 'Fishing', outfitTitle: 'Choose Outfit', outfits: ['Default Outfit', 'Carrot Overalls', 'Sailor Dress'],
      hi: [['Meow~ Tokking, the village is peaceful again today!', 'The sun feels great here, meow~ Nap together?'], ['Hmph, I was just out for a walk! …You can walk with me, I guess.', 'I kind of like this village. Thanks, Tokking.'], ['Hi hi! My rhythm is perfect today!', 'Squawk! Let\'s sing together!'], ['Hello, Tokking. The sky is so clear today.', 'The village looks even prettier from up high.'], ['…Tokking. Because of you, I can walk like this.', 'Mm… the darkness still whispers sometimes, but I\'m okay.']] },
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
(function fillI18N(dst, src) { for (const k of Object.keys(src)) { if (dst[k] === undefined) dst[k] = src[k]; else if (src[k] && typeof src[k] === 'object' && !Array.isArray(src[k])) fillI18N(dst[k], src[k]); } })(I18N.jp, I18N.ko), (function fillI18N(dst, src) { for (const k of Object.keys(src)) { if (dst[k] === undefined) dst[k] = src[k]; else if (src[k] && typeof src[k] === 'object' && !Array.isArray(src[k])) fillI18N(dst[k], src[k]); } })(I18N.en, I18N.ko);
const L = () => I18N[OPT.lang] || I18N.ko;

function clearDefenseUI() { showWarn(false); const b = document.getElementById('forest-btns'); if (b) b.remove(); try { if (S) { S.fbL = false; S.fbR = false; } } catch (e) { } }
function goTitle() {
  clearDefenseUI();
  state = 'title'; T = 0; closePop(); show('s-title'); applyColorStage();
  cv.classList.remove('zoom-out', 'zoom-in-start');
  if (!document.getElementById('abc-title-fx-css')) {
    const st = document.createElement('style'); st.id = 'abc-title-fx-css';
    st.textContent = `
      @keyframes abcLogoSlam {
        0%   { opacity:0; transform:translate(-50%, -180px) scale(1.7); }
        56%  { opacity:1; transform:translate(-50%, 10px) scale(0.93); }
        76%  { transform:translate(-50%, -4px) scale(1.03); }
        100% { opacity:1; transform:translate(-50%, 0) scale(1); }
      }
      @keyframes abcBunnyPulse {
        0%,100% { opacity:0.16; filter:brightness(1.04) hue-rotate(0deg); }
        50%     { opacity:0.48; filter:brightness(1.24) hue-rotate(28deg); }
      }
      @keyframes abcTapBlink { 0%,100% { opacity:0.45; } 50% { opacity:1; } }
      #s-title { background:#000 !important; overflow:hidden; cursor:pointer; pointer-events:auto !important; touch-action:manipulation; }
      #s-title .abc-t-bg {
        position:absolute; inset:0; width:100%; height:100%; object-fit:cover; pointer-events:none;
        opacity:0; filter:grayscale(1) contrast(1.08) brightness(0.86);
        transition:opacity 1.15s ease-out, filter 0.6s ease-out;
      }
      #s-title .abc-t-bg.in { opacity:1; }
      #s-title .abc-t-bg.color { filter:grayscale(0) contrast(1.03) brightness(1); }
      #s-title .abc-t-aura {
        position:absolute; left:8%; top:33%; width:84%; height:44%; border-radius:50%; pointer-events:none;
        opacity:0; mix-blend-mode:overlay;
        background:radial-gradient(ellipse at center, rgba(255,255,255,0.9) 0%, rgba(255,180,225,0.6) 44%, rgba(160,235,255,0.32) 70%, rgba(255,255,255,0) 88%);
      }
      #s-title .abc-t-aura.on { animation:abcBunnyPulse 2.5s ease-in-out infinite; }
      #s-title .abc-t-logo {
        position:absolute; left:50%; top:58px; width:244px; height:auto; pointer-events:none; opacity:0;
        filter:drop-shadow(0 5px 0 #181226);
        animation:abcLogoSlam 0.62s cubic-bezier(.22,1.28,.36,1) 1.05s forwards;
      }
      #s-title .abc-tap-hint {
        position:absolute; left:50%; bottom:34px; transform:translateX(-50%);
        font-size:13px; font-weight:900; color:#fff; letter-spacing:1.5px; pointer-events:none;
        text-shadow:-1.5px -1.5px 0 #181226, 1.5px -1.5px 0 #181226, -1.5px 1.5px 0 #181226, 1.5px 1.5px 0 #181226, 0 3px 0 #181226;
        opacity:0; transition:opacity 0.4s ease;
      }
      #s-title .abc-tap-hint.on { animation:abcTapBlink 1.5s ease-in-out infinite; }
      .abc-dot-wipe {
        position:absolute; inset:0; display:grid; grid-template-columns:repeat(12,1fr); grid-template-rows:repeat(21,1fr);
        pointer-events:none; z-index:999; contain:strict;
      }
      .abc-dot-wipe i {
        display:block; background:#fffbe8;
        box-shadow:inset 0 0 0 1px rgba(24,18,38,0.07);
        border-radius:50%; transform:scale3d(0,0,1); will-change:transform, border-radius;
        transition:transform 0.28s cubic-bezier(.25,1,.4,1), border-radius 0.22s ease;
      }
      .abc-dot-wipe.full i {
        border-radius:0%; transform:scale3d(1.04,1.04,1);
      }
    `;
    document.head.appendChild(st);
  }

  const sc = $('#s-title');
  sc.querySelectorAll('.abc-t-bg, .abc-t-eye, .abc-t-aura, .abc-t-logo, .abc-tap-hint, .abc-dot-wipe').forEach(n => n.remove());

  const bg = new Image();
  bg.className = 'abc-t-bg';
  bg.src = BASE + 'ABC_no_title.png';
  sc.insertBefore(bg, sc.firstChild);

  const aura = el('div', 'abc-t-aura');
  sc.insertBefore(aura, $('#logo'));

  const logo = $('#logo'); logo.classList.remove('on'); logo.innerHTML = '';
  if (A.titleLogo) {
    const lImg = new Image();
    lImg.className = 'abc-t-logo';
    lImg.src = U(A.titleLogo);
    sc.insertBefore(lImg, $('#title-btn'));
  } else {
    logo.appendChild(el('div', 'txt', 'Adventure<br>Bunny\'s<br>Color'));
    setTimeout(() => { if (state === 'title') logo.classList.add('on'); }, 1050);
  }

  const hint = el('div', 'abc-tap-hint', 'TOUCH TO START');
  sc.appendChild(hint);

  // START 버튼 영역 비우기
  const slot = $('#title-btn'); slot.innerHTML = ''; slot.style.display = 'none';

  // 1단계: 검정 화면에서 흑백 배경 페이드인
  requestAnimationFrame(() => requestAnimationFrame(() => { bg.classList.add('in'); }));

  let ready = false, wiping = false;
  // 2단계(1.42초): 로고 쾅! 착지와 동시에 배경 컬러 전환 + 토끼 은은한 반복 점멸 + 화면 터치 활성화
  setTimeout(() => {
    if (state !== 'title') return;
    ready = true;
    bg.classList.add('color');
    aura.classList.add('on');
    hint.classList.add('on');
    sfx('ui');
  }, 1420);

  const onTitleTap = () => {
    if (!ready || wiping || state !== 'title') return;
    wiping = true;
    startBgm();
    sfx('lvl');
    const wipe = el('div', 'abc-dot-wipe');
    const cols = 12, rows = 21;
    const frag = document.createDocumentFragment();
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const dot = document.createElement('i');
        dot.style.transitionDelay = ((r + c) * 11) + 'ms';
        frag.appendChild(dot);
      }
    }
    wipe.appendChild(frag);
    ui.appendChild(wipe);
    // 1단계: 둥근 크림 도트가 대각선 물결로 퍼지며 부드럽게 화면을 덮음
    requestAnimationFrame(() => requestAnimationFrame(() => {
      wipe.classList.add('full');
    }));
    // 2단계(540ms): 로비로 전환 후 다시 둥근 도트로 오므라들며 로비가 드러남
    setTimeout(() => {
      slot.style.display = '';
      startFlow();
      requestAnimationFrame(() => {
        wipe.classList.remove('full');
      });
      setTimeout(() => wipe.remove(), 620);
    }, 540);
  };
  sc.onclick = onTitleTap;
  sc.onpointerdown = onTitleTap;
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
let LOBBY_CHAT = null, lobbyTouchIdx = -1;
function lobbyTouch() {
  const arr = L().lobbyTouch; if (!arr || !arr.length) return;
  let i; do { i = (Math.random() * arr.length) | 0; } while (arr.length > 1 && i === lobbyTouchIdx);   // 랜덤 (직전 대사 반복 방지)
  lobbyTouchIdx = i; const [face, text] = arr[i];
  LOBBY_CHAT = { t0: T, dur: 2.8, face, text }; sfx('talk');
}
function drawLobbyChat() {
  const c = LOBBY_CHAT; if (!c) return;
  const t = T - c.t0; if (t > c.dur || t < 0) { LOBBY_CHAT = null; return; }
  const a = clamp(t / .18, 0, 1) * clamp((c.dur - t) / .25, 0, 1), box = A.ui && A.ui.chat_box2;
  const bx = 86, bw = W - bx - 8, bh = 104;
  const by = Math.round(H * 0.75 - bh / 2);
  const ps = 66, px = 12, py = by + Math.round((bh - ps) / 2);

  ctx.save(); ctx.globalAlpha = a; ctx.translate(0, Math.round((1 - a) * 10));
  if (box) ctx.drawImage(box, bx, by, bw, bh);
  else { ctx.fillStyle = '#eef6ff'; rr(bx, by, bw, bh, 10); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#5a3f26'; ctx.stroke(); }

  const im = A.tok && (A.tok[c.face] || A.tok.normal);
  if (im) {
    ctx.save(); rr(px, py, ps, ps, 10); ctx.clip(); ctx.fillStyle = '#fff4e0'; ctx.fillRect(px, py, ps, ps);
    const k = Math.max(ps / im.width, ps / im.height), dw = im.width * k, dh = im.height * k;
    ctx.drawImage(im, Math.round(px + (ps - dw) / 2), Math.round(py + (ps - dh) / 2), Math.round(dw), Math.round(dh)); ctx.restore();
    rr(px, py, ps, ps, 10); ctx.lineWidth = 2.5; ctx.strokeStyle = '#5a3f26'; ctx.stroke();
  }

  // 장식 테두리 안쪽 크림 영역에만 글씨가 들어가도록 여백 확보
  const tx = bx + 26, tw = bw - 52;
  ctx.textAlign = 'left'; ctx.lineJoin = 'round';
  ctx.font = 'bold 12px DungGeunMo,sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = '#ffffff'; ctx.fillStyle = '#2b548a';
  ctx.strokeText(L().tokName, tx, by + 32); ctx.fillText(L().tokName, tx, by + 32);

  ctx.font = '12px DungGeunMo,sans-serif'; ctx.lineWidth = 2.5; ctx.strokeStyle = '#ffffff'; ctx.fillStyle = '#2a150b';
  wrapText(c.text || '', tw).slice(0, 3).forEach((l, i) => {
    const ly = by + 49 + i * 15;
    ctx.strokeText(l, tx, ly); ctx.fillText(l, tx, ly);
  });
  ctx.restore();
}

function goLobby() {
  clearDefenseUI();
  state = 'lobby'; T = 0; closePop(); show('s-lobby'); applyColorStage();
  if (!ISL.mapCache && !ISL._pf) { ISL._pf = 1; setTimeout(() => { islLoadMap().then(m => { if (!ISL.mapCache) ISL.mapCache = m; }).catch(() => { }); }, 1500); }   /* 마을 맵 미리 읽기 */
  const hot = $('#hot'); hot.innerHTML = '';
  const cols = ['#ffb3d9', '#b3e0ff', '#c4f5d0', '#fff0a8', '#d9c2ff', '#ffd2b3'], seq = [];
  for (const h of HOT) {
    const d = el('div', 'hot'); d.dataset.n = h.n;
    Object.assign(d.style, { left: h.x + '%', top: h.y + '%', width: h.w + '%', height: h.h + '%' });
    for (const c of ['rip', 'rip r2']) { const r = el('span', c); r.style.color = r.style.borderColor = cols[h.no - 1]; d.appendChild(r); }
    d.addEventListener('click', () => { startBgm(); sfx('click'); h.id === 'easel' ? storyGallery(0) : h.id === 'gun' ? weaponPopup() : h.id === 'machine' ? machinePopup() : h.id === 'doll' ? dollPopup() : h.id === 'bag' ? bagCodexPopup() : infoPopup(...L().info[h.id]); });
    hot.appendChild(d); seq[h.no - 1] = d;
  }
  // [추가] 토낑이 얼굴 터치 → 대사 (chat_box2 + 표정 초상화 2.8초)
  LOBBY_CHAT = null;
  { const fd = el('div', 'hot'); fd.dataset.n = 'face';
    Object.assign(fd.style, { left: '33%', top: '18%', width: '34%', height: '26%' });
    fd.addEventListener('click', () => { startBgm(); sfx('click'); lobbyTouch(); });
    hot.appendChild(fd); }
  clearInterval(ripTimer); let ri = 0;
  const pulse = () => {
    if (state !== 'lobby') { clearInterval(ripTimer); return; }
    seq[ri++ % seq.length].querySelectorAll('.rip').forEach(r => { r.classList.remove('go'); void r.offsetWidth; r.classList.add('go'); });
  };
  pulse(); ripTimer = setInterval(pulse, 1000);

  // 로비 우측 하단(발보다 아래 오른쪽) 톱니바퀴 설정 버튼 배치
  const lb = $('#lobby-btn'); lb.innerHTML = '';
  const gear = el('div', ''); gear.id = 'lobby-gear';
  gear.appendChild(kc('settings', 138, openSettingsPopup));
  lb.appendChild(gear);
}

/* 로비 설정 팝업: SOUND / VIBRATION / JOYPAD + LANGUAGE(위로 촤라락 리스트업) */
const SNDT = {
  ko: { btn: '🎵 BGM 선택 / 소리 조절', title: '🎵 사운드 설정 & 주크박스', bgm: '배경음악(BGM) 볼륨', sfx: '효과음(SFX) 볼륨', hint: '◀ ▶ 로 곡을 고르면 바로 1곡만 미리듣기 · 스위치를 끄면 그 상황은 무음',
    auto: '🎲 자동 랜덤', none: '준비중 (트랙 없음)', cats: { lobby: '🏠 로비', town: '🌸 마을', battle: '⚔️ 전투', boss: '👹 보스전', beach: '🏖️ 해변', cave: '💎 동굴', fishing: '🎣 낚시터', purify: '🐾 동물(정화음)', hit: '🫧 방울 피격음', exp: '⭐ 경험치 별 습득음' },
    pur: '정화음', hitn: '피격음', expn: '별소리', pn: {}, gn: { beach_day: '낮 해변', beach_night: '밤 해변', cave_forge: '보석 동굴 재련소', lobby: '로비', lobby_dark: '어둠 로비', town_day: '낮 마을', town_night: '밤 마을', battle: '전투', battle_dark: '안개 전투', boss: '보스', boss_dark: '어둠 보스' } },
  jp: { btn: '🎵 BGM選択 / 音量調整', title: '🎵 サウンド設定 & ジュークボックス', bgm: 'BGM音量', sfx: '効果音(SFX)音量', hint: '◀ ▶ で曲を選ぶと1曲だけ試聴 · OFFにするとその場面は無音',
    auto: '🎲 自動ランダム', none: '準備中（トラックなし）', cats: { lobby: '🏠 ロビー', town: '🌸 村', battle: '⚔️ 戦闘', boss: '👹 ボス戦', beach: '🏖️ ビーチ', cave: '💎 洞窟', fishing: '🎣 釣り場', purify: '🐾 動物(浄化音)', hit: '🫧 バブル被弾音', exp: '⭐ 経験値スター取得音' },
    pur: '浄化音', hitn: '被弾音', expn: 'スター音', pn: {}, gn: { beach_day: '昼のビーチ', beach_night: '夜のビーチ', cave_forge: '宝石洞窟の精錬所', lobby: 'ロビー', lobby_dark: '暗いロビー', town_day: '昼の村', town_night: '夜の村', battle: '戦闘', battle_dark: '霧の戦闘', boss: 'ボス', boss_dark: '闇のボス' } },
  en: { btn: '🎵 BGM Select / Volume', title: '🎵 Sound Settings & Jukebox', bgm: 'Music (BGM) Volume', sfx: 'Effects (SFX) Volume', hint: 'Use ◀ ▶ to pick a track (plays only that one) · OFF = silent for that scene',
    auto: '🎲 Auto Random', none: 'Coming soon (no tracks)', cats: { lobby: '🏠 Lobby', town: '🌸 Village', battle: '⚔️ Battle', boss: '👹 Boss', beach: '🏖️ Beach', cave: '💎 Cave', fishing: '🎣 Fishing', purify: '🐾 Animal (Purify)', hit: '🫧 Bubble Hit Sound', exp: '⭐ EXP Star Pickup' },
    pur: 'Purify', hitn: 'Hit', expn: 'Star', pn: {}, gn: { beach_day: 'Day Beach', beach_night: 'Night Beach', cave_forge: 'Gem Cave Forge', lobby: 'Lobby', lobby_dark: 'Dark Lobby', town_day: 'Day Village', town_night: 'Night Village', battle: 'Battle', battle_dark: 'Fog Battle', boss: 'Boss', boss_dark: 'Dark Boss' } } };
function soundSelectPopup() {
  bgmPreviewBegin();   // 열리는 순간 기존 BGM 즉시 정지 + 자동 전환 잠금
  const T_ = SNDT[OPT.lang] || SNDT.ko, p = panel(T_.title, true);
  const slider = (label, key, onchange) => {
    const w = el('div'); w.style.cssText = 'margin:4px 0;text-align:left'; const lab = el('div', '', `${label}: <b>${Math.round(OPT[key] * 100)}%</b>`); lab.style.cssText = 'font-size:13px;margin-bottom:2px';
    const r = document.createElement('input'); r.type = 'range'; r.min = 0; r.max = 100; r.step = 1; r.value = Math.round(OPT[key] * 100); r.style.cssText = 'width:100%;accent-color:#ff6fa8';
    r.addEventListener('input', () => { OPT[key] = r.value / 100; if (key === 'bgmVol' && BGM.previewAudio) BGM.previewAudio.volume = clamp(OPT.bgmVol, 0, 1); lab.innerHTML = `${label}: <b>${r.value}%</b>`; saveOpt(); });
    r.addEventListener('change', () => { saveOpt(); if (onchange) onchange(); }); w.append(lab, r); return w;
  };
  p.append(slider(T_.bgm, 'bgmVol'), slider(T_.sfx, 'sfxVol', () => sfx('click')));
  if (!Snd.bgm) p.appendChild(el('small', '', '(BGM OFF)'));
  p.appendChild(el('small', '', T_.hint));
  const trName = f => { if (T_.pn[f]) return T_.pn[f]; const pm = /^sfx_(purify|hit|exp)(\d+)$/.exec(f); if (pm) return T_[pm[1] === 'purify' ? 'pur' : pm[1] === 'hit' ? 'hitn' : 'expn'] + ' ' + pm[2]; const m = /^bgm_(.+?)_?(\d+)$/.exec(f); return m ? `${T_.gn[m[1]] || m[1]} ${m[2]}` : f; };
  const list = el('div'); list.style.cssText = 'max-height:300px;overflow-y:auto;margin:6px 0;padding:2px;display:flex;flex-direction:column;gap:6px;-webkit-overflow-scrolling:touch';
  const btnCss = 'border:0;border-radius:10px;padding:6px 11px;font-weight:bold;cursor:pointer;font-size:15px;background:#ffc2de;color:#4a2c18';
  BGM_CAT_ORDER.forEach(cat => {
    const tracks = BGM_CATS[cat], opts = ['auto'].concat(tracks), cfg = OPT.bgmCfg[cat];
    const row = el('div'); row.style.cssText = 'background:#fff0f7;border:2px solid #ffc2de;border-radius:14px;padding:6px 9px;text-align:left';
    const top = el('div'); top.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:4px';
    const nm = el('b', '', T_.cats[cat]), tg = document.createElement('button'); tg.style.cssText = btnCss + ';min-width:56px';
    const paintTg = () => { tg.textContent = cfg.enabled ? 'ON' : 'OFF'; tg.style.background = cfg.enabled ? '#9be8a0' : '#d6d6d6'; row.style.opacity = cfg.enabled ? 1 : .6; };
    tg.addEventListener('click', () => { sfx('click'); cfg.enabled = !cfg.enabled; saveOpt(); paintTg(); if (!cfg.enabled) bgmPreviewStop(); /* OFF → 미리듣기 음소거 */ }); top.append(nm, tg);
    const mid = el('div'); mid.style.cssText = 'display:flex;align-items:center;gap:6px';
    const L_ = document.createElement('button'), R_ = document.createElement('button'), lab = el('div'); L_.textContent = '◀'; R_.textContent = '▶'; L_.style.cssText = R_.style.cssText = btnCss;
    lab.style.cssText = 'flex:1;text-align:center;font-size:13px;font-weight:bold;min-height:20px';
    const paintLab = () => { if (!tracks.length) { lab.textContent = T_.none; lab.style.opacity = .55; L_.disabled = R_.disabled = true; L_.style.opacity = R_.style.opacity = .4; } else lab.textContent = cfg.track === 'auto' || !tracks.includes(cfg.track) ? T_.auto : trName(cfg.track); };
    const step = d => {
      if (!tracks.length) return; let i = Math.max(0, opts.indexOf(cfg.track)); i = (i + d + opts.length) % opts.length; cfg.track = opts[i]; saveOpt(); paintLab();
      if (cfg.track === 'auto') { bgmPreviewStop(); return; }   // 자동 선택칸 → 음소거
      if (SFXPFX[cat]) { const f = cfg.track; sfx(SFXPFX[cat] + /(\d+)$/.exec(f)[1]); }
      else { const f = cfg.track === 'auto' ? tracks[(Math.random() * tracks.length) | 0] : cfg.track; if (Snd.bgm) bgmPreviewPlay(f); }   // 즉시 1곡만 단독 미리듣기 (전용 오디오)
    };
    L_.addEventListener('click', () => step(-1)); R_.addEventListener('click', () => step(1));
    mid.append(L_, lab, R_); row.append(top, mid); list.appendChild(row); paintTg(); paintLab();
  });
  p.append(list, closeBtn(() => { closePop(); openSettingsPopup(); })); openPop(p);
}
function openSettingsPopup() {
  const p = panel(L().setTitle, true);
  const r1 = el('div', 'row');
  const bSnd = kc('settings_sound', 95, () => { Snd.bgm = Snd.sfx = !Snd.bgm; bSnd.classList.toggle('off', !Snd.bgm); });
  bSnd.classList.toggle('off', !Snd.bgm);
  const bVib = kc('settings_vibration', 95, () => { OPT.vib = !OPT.vib; saveOpt(); bVib.classList.toggle('off', !OPT.vib); if (OPT.vib && navigator.vibrate) navigator.vibrate(40); });
  bVib.classList.toggle('off', !OPT.vib);
  r1.append(bSnd, bVib);

  const r2 = el('div', 'row');
  const bJoy = kc('settings_joypad', 95, () => { OPT.fixedJoy = !OPT.fixedJoy; saveOpt(); bJoy.classList.toggle('off', !OPT.fixedJoy); });
  bJoy.classList.toggle('off', !OPT.fixedJoy);

  // LANGUAGE 버튼 + 위로 촤라락 펼쳐지는 3개국어 리스트
  const lWrap = el('div', 'lang-wrap');
  const lList = el('div', 'lang-list');
  const langs = [['ko', 'settings_language_kor'], ['jp', 'settings_language_jap'], ['en', 'settings_language_eng']];
  for (const [code, imgName] of langs) {
    const item = kc(imgName, 95, () => {
      OPT.lang = code; saveOpt();
      closePop(); openSettingsPopup(); // 선택한 언어로 즉시 팝업 텍스트 갱신
    }, 'lang-item' + (OPT.lang === code ? '' : ' off'));
    lList.appendChild(item);
  }
  const bLang = kc('settings_language', 95, () => { lList.classList.toggle('open'); });
  lWrap.append(lList, bLang);

  r2.append(bJoy, lWrap);
  const mRow = el('div', 'row');
  mRow.style.cssText = 'display:flex;gap:8px;justify-content:center;margin:8px auto 0;max-width:250px;';
  const ezLbl = () => ({ ko: ['🌸 이지모드 OFF', '🌸 이지모드 ON'], jp: ['🌸 イージー OFF', '🌸 イージー ON'], en: ['🌸 Easy OFF', '🌸 Easy ON'] }[OPT.lang] || ['🌸 이지모드 OFF', '🌸 이지모드 ON'])[OPT.easyMode ? 1 : 0];
  const gdLbl = () => ({ ko: ['🛡️ 무적모드 OFF', '🛡️ 무적모드 ON'], jp: ['🛡️ 無敵モード OFF', '🛡️ 無敵モード ON'], en: ['🛡️ God OFF', '🛡️ God ON'] }[OPT.lang] || ['🛡️ 무적모드 OFF', '🛡️ 무적모드 ON'])[OPT.godMode ? 1 : 0];

  const bEasy = el('div', 'fbtn', ezLbl());
  const paintEasy = () => { bEasy.textContent = ezLbl(); bEasy.style.cssText = `flex:1;padding:8px 6px;border-radius:12px;background:${OPT.easyMode ? '#8ce99a' : '#e2e8f0'};color:#181226;font-size:11.5px;font-weight:bold;text-align:center;cursor:pointer;border:2.5px solid #181226;box-shadow:2px 3px 0 #181226;text-shadow:none!important;`; };
  paintEasy();
  bEasy.addEventListener('click', () => { sfx('click'); OPT.easyMode = !OPT.easyMode; saveOpt(); paintEasy(); });

  const bGodOpt = el('div', 'fbtn', gdLbl());
  const paintGod = () => { bGodOpt.textContent = gdLbl(); bGodOpt.style.cssText = `flex:1;padding:8px 6px;border-radius:12px;background:${OPT.godMode ? '#ffd43b' : '#e2e8f0'};color:#181226;font-size:11.5px;font-weight:bold;text-align:center;cursor:pointer;border:2.5px solid #181226;box-shadow:2px 3px 0 #181226;text-shadow:none!important;`; };
  paintGod();
  bGodOpt.addEventListener('click', () => { sfx('click'); OPT.godMode = !OPT.godMode; TUNE.godMode = OPT.godMode; saveOpt(); paintGod(); });

  mRow.append(bEasy, bGodOpt);

  const bJuke = el('div', 'fbtn', (SNDT[OPT.lang] || SNDT.ko).btn); bJuke.style.cssText = 'margin:8px auto 0;padding:9px 12px;border-radius:14px;background:#ffd9ec;color:#4a2c18;font-weight:bold;text-align:center;cursor:pointer;max-width:240px;border:2px solid #ff9ccb'; bJuke.addEventListener('click', () => { sfx('click'); soundSelectPopup(); });
  p.append(r1, r2, mRow, bJuke, closeBtn());
  openPop(p);
}

function infoPopup(title, html) {
  const p = panel(title, true); p.appendChild(el('p', '', html)); p.appendChild(closeBtn()); openPop(p);
}

function bagCodexPopup() {
  const T_ = ({
    ko: { title: '🎒 토끼 가방 도감', t1: '🎀 보조·서포트', t2: '🧩 전직·파츠', t3: '✨ 합체 레시피', subH: '◆ 보조무기 (전투 중 최대 3칸 장착)', supH: '◆ 동화풍 서포트 패시브', soon: '🔒 추후 업데이트 해금', sgH: '🫧 산탄 버블 전용 (근접 · 넉백)', rfH: '🎯 라이플 버블 전용 (연사 · 정밀)', partH: '4대 특수 파츠', statH: '전용 기본 강화' },
    jp: { title: '🎒 うさぎバッグ図鑑', t1: '🎀 サブ・サポート', t2: '🧩 転職・パーツ', t3: '✨ 合体レシピ', subH: '◆ サブ武器（最大3枠装備）', supH: '◆ サポートパッシブ', soon: '🔒 今後のアップデートで解放', sgH: '🫧 ショットバブル専用', rfH: '🎯 ライフルバブル専用', partH: '4大特殊パーツ', statH: '専用基本強化' },
    en: { title: '🎒 Bunny Bag Codex', t1: '🎀 Sub & Support', t2: '🧩 Jobs & Parts', t3: '✨ Fusion Recipes', subH: '◆ Sub-Weapons (Max 3 slots)', supH: '◆ Support Passives', soon: '🔒 Unlocks in future update', sgH: '🫧 Shotgun Bubble Tree', rfH: '🎯 Rifle Bubble Tree', partH: '4 Special Parts', statH: 'Class Base Stats' }
  })[OPT.lang] || { title: '🎒 토끼 가방 도감', t1: '🎀 보조·서포트', t2: '🧩 전직·파츠', t3: '✨ 합체 레시피', subH: '◆ 보조무기 (전투 중 최대 3칸 장착)', supH: '◆ 동화풍 서포트 패시브', soon: '🔒 추후 업데이트 해금', sgH: '🫧 산탄 버블 전용 (근접 · 넉백)', rfH: '🎯 라이플 버블 전용 (연사 · 정밀)', partH: '4대 특수 파츠', statH: '전용 기본 강화' };

  const p = panel(T_.title, true, 'bg-bunny');
  p.style.cssText += 'width:342px!important;max-height:590px!important;padding:16px 14px 14px!important;text-align:left!important;box-sizing:border-box!important;';
  const h2 = p.querySelector('h2');
  if (h2) h2.style.cssText += 'display:block!important;width:fit-content!important;margin:0 auto 10px!important;text-align:center!important;';

  const tabRow = el('div', '');
  tabRow.style.cssText = 'display:flex;gap:5px;margin:0 0 8px;';
  const body = el('div', '');
  body.style.cssText = 'height:430px;overflow-y:auto;padding-right:3px;-webkit-overflow-scrolling:touch;touch-action:pan-y;';

  const mkRow = (u, bg, bd, locked) => {
    const row = el('div', '');
    row.style.cssText = `display:flex;align-items:center;gap:8px;padding:6px 8px;margin-bottom:5px;border-radius:9px;background:${bg};border:1.5px solid ${bd};${locked ? 'opacity:.65;' : ''}`;
    const ic = el('div', '');
    ic.style.cssText = 'width:34px;height:34px;border-radius:8px;background:#fff4d8;border:1.5px solid #d4a359;display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0;';
    const ic9 = upgIconCanvas(u), src = ic9 ? U(ic9) : (u.icon && U(A.upg[u.icon]));
    if (src) { const im = new Image(); im.src = src; im.style.cssText = 'width:26px;height:26px;object-fit:contain;'; ic.appendChild(im); }
    else ic.textContent = u.emoji || '✨';
    const tx = el('div', '');
    tx.style.cssText = 'flex:1;min-width:0;line-height:1.25;';
    tx.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:2px"><b style="font-size:11.5px;color:#4a2c18">${u.name}</b><span style="font-size:9.5px;font-weight:bold;color:#e04885">${locked ? T_.soon : 'MAX Lv.' + u.max}</span></div>`
      + `<div style="font-size:9.5px;color:#5c3a21;word-break:keep-all">${u.d(0)}</div>`;
    row.append(ic, tx);
    return row;
  };

  const btns = {};
  function renderTab(key) {
    Object.entries(btns).forEach(([k, b]) => {
      const act = k === key;
      b.style.background = act ? '#ff6fa5' : '#ffe6f0';
      b.style.color = act ? '#fff' : '#63391d';
      b.style.borderColor = act ? '#c23b75' : '#d4a359';
    });
    body.innerHTML = '';

    if (key === 'subs') {
      body.appendChild(el('div', '', `<div style="font-size:11px;font-weight:bold;color:#6e4f3a;margin-bottom:4px">${T_.subH}</div>`));
      for (const id of ['spray', 'cotton', 'pencil']) {   /* pencil: 대왕 붓 선택 시 해금 */
        const u = UPG.find(x => x.id === id);
        if (u) body.appendChild(mkRow(u, '#eef8ff', '#7ab8e6', false));
      }
      body.appendChild(el('div', '', `<div style="font-size:11px;font-weight:bold;color:#6e4f3a;margin:8px 0 4px">${T_.supH}</div>`));
      for (const id of ['heart', 'boots', 'magnet', 'sun', 'music', 'expUp', 'earlyMag', 'flashlight', 'palette', 'macaron', 'cape', 'preReload', 'preFire', 'preBrushDmg', 'preBrushSpd']) {
        const u = UPG.find(x => x.id === id);
        if (u) body.appendChild(mkRow(u, '#f2fbf4', '#69db7c', false));
      }
    } else if (key === 'parts') {
      const sections = [
        [T_.sgH, 'jobShotgun', ['sgA', 'sgB', 'sgC', 'sgD'], ['sgKnock', 'sgCount', 'sgReload', 'sgRange'], '#fff0f7', '#ff8cb8'],
        [T_.rfH, 'jobRifle', ['rfA', 'rfB', 'rfC', 'rfD'], ['rfRate', 'rfSpeed', 'rfTurn', 'rfRange'], '#f0f7ff', '#74c0fc'],
        [JT().jobTw, 'jobTwin', ['twA', 'twB', 'twC', 'twD'], ['twCombo', 'twRate', 'twSize', 'twRange'], '#fff8e6', '#ffb347'],
        [JT().jobAr, 'jobArrow', ['arA', 'arB', 'arC', 'arD'], ['arRate', 'arSpeed', 'arRange', 'arCrit'], '#f3fff0', '#69db7c']
      ];
      for (const [title, jobId, pIds, sIds, bg, bd] of sections) {
        body.appendChild(el('div', '', `<div style="font-size:11.5px;font-weight:bold;color:#4a2c18;margin:4px 0">${title}</div>`));
        const ju = UPG.find(x => x.id === jobId);
        if (ju) body.appendChild(mkRow(ju, bg, bd, false));
        body.appendChild(el('div', '', `<div style="font-size:10px;font-weight:bold;color:#7a5846;margin:3px 0">· ${T_.partH}</div>`));
        for (const id of pIds) { const u = UPG.find(x => x.id === id); if (u) body.appendChild(mkRow(u, bg, bd, false)); }
        body.appendChild(el('div', '', `<div style="font-size:10px;font-weight:bold;color:#7a5846;margin:3px 0">· ${T_.statH}</div>`));
        for (const id of sIds) { const u = UPG.find(x => x.id === id); if (u) body.appendChild(mkRow(u, '#fffdf7', '#d4a359', false)); }
      }
    } else if (key === 'combo') {
      const trees = [
        [T_.sgH, 'sg', { A: '왕방울', B: '통통방울', C: '연사산탄', D: '비눗방울감옥' }, '#fff0f7', '#ff8cb8'],
        [T_.rfH, 'rf', { A: '관통', B: '대용량탄창', C: '튕김도탄', D: '고정사격' }, '#f0f7ff', '#74c0fc'],
        [JT().jobTw, 'tw', { A: '로즈 수채화', B: '레몬 스파크', C: '숲바람', D: '포도빛' }, '#fff8e6', '#ffb347'],
        [JT().jobAr, 'ar', { A: '꽃잎 다발', B: '별빛 유도', C: '수정 관통', D: '섬광 직선' }, '#f3fff0', '#69db7c']
      ];
      for (const [title, pre, pMap, bg, bd] of trees) {
        body.appendChild(el('div', '', `<div style="font-size:11.5px;font-weight:bold;color:#4a2c18;margin:6px 0 4px">${title}</div>`));
        const recipes = JT()[pre];
        for (const [combo, name] of Object.entries(recipes)) {
          const needTxt = Array.from(combo).map(ch => `${ch}(${pMap[ch]})`).join(' + ');
          const desc = combo.length === 2 ? JT().pd[pre][combo] : (combo.length === 3 && pre === 'ar' && JT().pd.ar[combo]) ? JT().pd.ar[combo] : combo.length === 4 ? ((pre === 'tw' || pre === 'ar') ? JT().evoAllBr : JT().evoAll) : comboPairs(combo).join('·') + ' ' + JT().evoMore;
          const card = el('div', '');
          card.style.cssText = `padding:6px 8px;margin-bottom:5px;border-radius:9px;background:${combo.length === 4 ? 'linear-gradient(90deg,#fff3b8,#ffe9f4)' : bg};border:${combo.length >= 3 ? '2px' : '1.5px'} solid ${combo.length === 4 ? '#f59f00' : bd};line-height:1.25;`;
          card.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:2px"><b style="font-size:11px;color:#4a2c18">${name}</b><span style="font-size:9px;font-weight:bold;color:#e04885">${combo.length}단 합체</span></div>`
            + `<div style="font-size:9.5px;font-weight:bold;color:#7a5846;margin-bottom:2px">${JT().evoNeed}: ${needTxt}</div>`
            + `<div style="font-size:9.5px;color:#5c3a21;word-break:keep-all">${desc}</div>`;
          body.appendChild(card);
        }
      }
    }
  }

  for (const [k, label] of [['subs', T_.t1], ['parts', T_.t2], ['combo', T_.t3]]) {
    const b = el('button', '', label);
    b.style.cssText = 'flex:1;padding:6px 2px;border-radius:8px;border:2px solid #d4a359;font-family:inherit;font-size:10.5px;font-weight:bold;cursor:pointer;';
    b.onclick = () => { sfx('click'); renderTab(k); };
    btns[k] = b; tabRow.appendChild(b);
  }

  p.append(tabRow, body, closeBtn());
  renderTab('subs');
  openPop(p);
}
function weaponPopup() {
  const p = panel('🎮 출격 모드 선택', true, 'bg-battle');
  p.style.cssText += 'width:336px!important;padding:16px 12px 14px!important;';
  const mkCard = (icon, title, sub, badge, bg, fn) => {
    const b = el('div', '');
    b.style.cssText = `display:flex;align-items:center;gap:11px;padding:11px 12px;margin-bottom:9px;border-radius:15px;border:3px solid #181226;background:${bg};box-shadow:4px 4px 0 #181226;cursor:pointer;text-align:left;touch-action:manipulation;`;
    b.innerHTML = `<div style="font-size:32px;line-height:1;flex-shrink:0">${icon}</div>`
      + `<div style="flex:1;min-width:0"><div style="display:flex;justify-content:space-between;align-items:center;gap:4px"><b style="font-size:14.5px;color:#181226">${title}</b>`
      + (badge ? `<span style="font-size:10px;font-weight:900;padding:2px 7px;border-radius:8px;background:#181226;color:#ffe066;white-space:nowrap">${badge}</span>` : '')
      + `</div><div style="font-size:11px;font-weight:bold;color:#3d2817;margin-top:3px;line-height:1.35;word-break:keep-all">${sub}</div></div>`;
    b.onclick = () => { sfx('click'); fn(); };
    return b;
  };
  p.append(
    mkCard('🗺️', '스토리 모험', '25개 스테이지를 돌파하며 세상의 색과 동료들을 되찾아요!', `ST.${Math.min(25, (OPT.clearedStage || 0) + 1)}`, '#fff9db', () => { GAME_MODE = 'story'; modeWeaponPopup('story'); }),
    mkCard('♾️', '무한 페이즈', '끝없이 몰려오는 혼합 대군! 첫 무기 ABCD 합체 시 반대 무기 추가 해금!', `최고 Phase ${ABC_SAVE.bestEndlessPhase || 0}`, '#e7f5ff', () => { GAME_MODE = 'endless'; modeWeaponPopup('endless'); }),
    mkCard('🌲', '숲길 디펜스', '마을 울타리 앞에서 위에서 내려오는 그림자 군단을 막아내는 수호 디펜스!', `최고 Wave ${ABC_SAVE.bestForestWave || 0}`, '#ebfbee', () => { GAME_MODE = 'forest'; modeWeaponPopup('forest'); }),
    closeBtn()
  );
  openPop(p);
}

function modeWeaponPopup(mode) {
  const t = L(), isForest = mode === 'forest';
  const p = panel(isForest ? '🌲 디펜스 무기 선택' : t.wpnTitle, true, 'bg-battle');
  const row = el('div', 'row');
  const lockTxt = '🔒 STAGE 5 클리어 시 해금';
  const ok2 = isForest || brushUnlocked();
  const mark = el => { el.style.outline = '3px solid #ff6fa5'; el.style.outlineOffset = '2px'; el.style.borderRadius = '12px'; };
  const goNext = wpn => {
    SEL_WPN = wpn; GAME_MODE = mode;
    if (mode === 'story') stageSelectPopup();
    else if (mode === 'endless') startEndlessBattle();
    else startForestBattle();
  };
  const o1 = el('div', 'opt'); const g = new Image(); g.className = 'pic'; g.src = U(A.wpn.gun) || ''; if (!A.wpn.gun) g.style.display = 'none';
  g.addEventListener('click', () => goNext('gun')); o1.appendChild(g);
  if (!A.wpn.gun) o1.appendChild(el('div', '', '🔫'));
  o1.appendChild(el('div', '', isForest ? '🔫 물방울 총' : t.gunName)); o1.appendChild(kc('select', 70, () => goNext('gun')));

  const o2 = el('div', 'opt' + (ok2 ? '' : ' locked')); const sw = new Image(); sw.className = 'pic';
  const bowPic = (A.wpn.bows && A.wpn.bows.basic) || A.wpn.brush_basic || A.wpn.sword;
  sw.src = isForest && bowPic ? U(bowPic) : (U(A.wpn.brush_basic || A.wpn.sword) || '');
  if (!sw.src) sw.style.display = 'none';
  o2.appendChild(sw); if (!sw.src) o2.appendChild(el('div', '', isForest ? '🏹' : '🖌️'));
  o2.appendChild(el('div', '', isForest ? '🏹 프리즘 붓활' : t.swordName));
  if (ok2) { sw.addEventListener('click', () => goNext('brush')); o2.appendChild(kc('select', 70, () => goNext('brush'))); }
  else o2.appendChild(el('div', '', lockTxt));
  if (SEL_WPN === 'brush' && ok2) mark(o2); else mark(o1);
  row.append(o1, o2); p.append(row, closeBtn(weaponPopup)); openPop(p);
}

let SEL_STAGE = 1;
let SEL_WPN = 'gun';   // 'gun' 기본 물방울 총 / 'brush' 대왕 붓
let GAME_MODE = 'story';   // 'story' | 'endless'(무한 페이즈) | 'forest'(숲길 디펜스)
const isDefMode = () => !!(S && (S.mode === 'endless' || S.mode === 'forest'));
const brushUnlocked = () => (OPT.clearedStage || 0) >= 5 || QS.has('unlock');
if (typeof OPT.clearedStage !== 'number') OPT.clearedStage = 0;

let SEL_CH = 1;
function stageSelectPopup() {
  closePop();
  const maxSt = QS.has('unlock') ? 25 : clamp((OPT.clearedStage || 0) + 1, 1, 25);
  const maxCh = Math.ceil(maxSt / 5);
  if (SEL_CH > maxCh) SEL_CH = maxCh;

  if (!document.getElementById('abc-ch-sel-css')) {
    const st = document.createElement('style'); st.id = 'abc-ch-sel-css';
    st.textContent = `
      @keyframes chStPop { 0% { opacity:0; transform:translateX(-14px) scale(.88); } 100% { opacity:1; transform:translateX(0) scale(1); } }
      .ch-row { display:flex; align-items:center; gap:7px; margin-bottom:7px; min-height:54px; }
      .ch-logo-btn { flex:0 0 132px; height:52px; border-radius:13px; border:2.5px solid #181226; background:#ffffff; box-shadow:3px 4px 0 #181226; cursor:pointer; display:flex; align-items:center; justify-content:center; padding:3px 5px; position:relative; transition:transform .14s ease, box-shadow .14s ease, background .14s ease; }
      .ch-logo-btn.active { flex:0 0 112px; background:#fff0f6; box-shadow:0 0 0 2.5px #ff5ca8, 3px 4px 0 #181226; transform:translateX(-2px); }
      .ch-logo-btn.locked { filter:grayscale(.85) opacity(.65); cursor:not-allowed; }
      .ch-logo-btn img { width:100%; height:100%; object-fit:contain; }
      .ch-stages { flex:1; display:grid; grid-template-columns:repeat(5, 1fr); gap:4px; }
      .ch-st-btn { height:50px; border-radius:10px; border:2px solid #181226; box-shadow:2px 3px 0 #181226; display:flex; flex-direction:column; align-items:center; justify-content:center; cursor:pointer; font-family:inherit; animation:chStPop .24s cubic-bezier(.2,1.3,.4,1) both; padding:0; }
      .ch-st-btn:active { transform:translateY(2px); box-shadow:0 1px 0 #181226; }
      .ch-st-btn.locked { background:#e2e8f0!important; color:#94a3b8!important; cursor:not-allowed; filter:grayscale(.6); }
      .ch-hint { flex:1; font-size:10.5px; font-weight:bold; color:#64748b; text-align:left; padding-left:6px; }
    `;
    document.head.appendChild(st);
  }

  const stTitle = ({ ko: '🎨 챕터 & 스테이지 선택', jp: '🎨 チャプター選択', en: '🎨 SELECT CHAPTER' })[OPT.lang] || '🎨 챕터 & 스테이지 선택';
  const p = panel(stTitle, true, 'bg-battle');
  p.style.cssText += 'width:346px!important;padding:15px 11px 13px!important;';

  /* ---- 모드 전환 탭: 스토리 / 무한 페이즈 / 숲길 디펜스 ---- */
  const tabs = el('div', ''); tabs.style.cssText = 'display:flex;gap:5px;margin:2px 0 8px;';
  const list = el('div', '');
  list.style.cssText = 'margin:4px 0 2px;';
  p.appendChild(tabs); p.appendChild(list);
  const TABS = [['story', '🗺️ 스토리 모험', '#8ce99a'], ['endless', '♾️ 무한 페이즈', '#74c0fc'], ['forest', '🌲 숲길 디펜스', '#ffd43b']];
  const dBtn = (label, col, fn) => { const b = el('button', '', label); b.style.cssText = `flex:1;padding:10px 6px;border-radius:13px;border:3px solid #181226;background:${col};color:#181226;font-family:inherit;font-weight:900;font-size:14px;box-shadow:3px 3px 0 #181226;cursor:pointer;touch-action:manipulation;`; b.onclick = () => { sfx('click'); fn(); }; return b; };
  function renderTabs() {
    tabs.innerHTML = '';
    for (const [m, label, col] of TABS) {
      const b = el('button', '', label), on = GAME_MODE === m;
      b.style.cssText = `flex:1;padding:7px 2px;border-radius:12px;border:2.5px solid #181226;background:${on ? col : '#e2e8f0'};color:#181226;font-family:inherit;font-weight:900;font-size:11.5px;line-height:1.2;box-shadow:${on ? '0 0 0 2.5px #ff5ca8,' : ''}2px 3px 0 #181226;cursor:pointer;touch-action:manipulation;${on ? '' : 'opacity:.75;'}`;
      b.onclick = () => { sfx('click'); GAME_MODE = m; renderMode(); };
      tabs.appendChild(b);
    }
  }
  function defCard(idx, desc, recText, btns) {
    const box = el('div', ''); box.style.cssText = 'padding:2px 2px 4px;';
    const ban = A.defenseBanners && A.defenseBanners[idx];
    if (ban) { const im = new Image(); im.src = U(ban); im.style.cssText = 'display:block;width:100%;max-height:150px;object-fit:contain;margin:0 auto 8px;filter:drop-shadow(0 3px 5px rgba(24,18,38,.4));'; box.appendChild(im); }
    else { const f = el('div', '', idx ? '🌲' : '♾️'); f.style.cssText = 'font-size:56px;text-align:center;margin:4px 0 8px;'; box.appendChild(f); }
    const d = el('div', '', desc); d.style.cssText = 'padding:10px 12px;border-radius:14px;border:3px solid #181226;background:#fffdf5;color:#3a2f55;font-size:12.5px;font-weight:800;line-height:1.5;box-shadow:3px 3px 0 #181226;margin:0 3px 9px;text-align:left;';
    box.appendChild(d);
    const r = el('div', '', recText); r.style.cssText = 'display:block;width:fit-content;margin:0 auto 10px;padding:5px 14px;border-radius:999px;border:2.5px solid #181226;background:#ffe066;color:#181226;font-weight:900;font-size:13px;box-shadow:2px 2px 0 #181226;';
    box.appendChild(r);
    const row = el('div', ''); row.style.cssText = 'display:flex;gap:7px;margin:0 3px;'; btns.forEach(b => row.appendChild(b)); box.appendChild(row);
    return box;
  }
  function renderMode() {
    renderTabs();
    if (GAME_MODE === 'story') { renderChapters(); return; }
    list.innerHTML = '';
    if (GAME_MODE === 'endless') {
      list.appendChild(defCard(0, '끝없이 몰려오는 5챕터 혼합 대군! 첫 주무기 ABCD 궁극 합체 시 반대 계열 무기(총↔붓)가 추가 해금되어 동시 운용!', `🏆 최고 도달 기록: Phase ${ABC_SAVE.bestEndlessPhase || 0}`,
        [dBtn('⚔️ 무한 페이즈 도전!', '#ff85b3', () => { GAME_MODE = 'endless'; startEndlessBattle(); })]));
    } else {
      list.appendChild(defCard(1, '마을 입구 펜스 뒤에서 쳐들어오는 그림자 군단을 막아내는 무한 수호 디펜스! 중앙 황금 마법진 위에 서면 공격력·연사 +25%!', `🏆 최고 방어 기록: Wave ${ABC_SAVE.bestForestWave || 0}`,
        [dBtn('🔫 총으로 방어!', '#a5d8ff', () => { SEL_WPN = 'gun'; GAME_MODE = 'forest'; startForestBattle(); }), dBtn('🏹 화살로 방어!', '#b2f2bb', () => { SEL_WPN = 'brush'; GAME_MODE = 'forest'; startForestBattle(); })]));
    }
  }

  const chSubNames = ['', '파스텔 초원', '깊은 버섯 숲', '반짝이는 해변', '노을빛 사바나', '설산 성역'];
  const chColors = ['', '#d3f9d8', '#ffe3e3', '#d0ebff', '#fff3bf', '#e5dbff'];

  function renderChapters() {
    list.innerHTML = '';
    for (let ch = 1; ch <= 5; ch++) {
      const chLocked = ch > maxCh;
      const isOpen = SEL_CH === ch && !chLocked;
      const row = el('div', 'ch-row');

      const lBtn = el('button', 'ch-logo-btn' + (isOpen ? ' active' : '') + (chLocked ? ' locked' : ''));
      const logoCv = A.ui.chLogos && A.ui.chLogos[ch];
      if (logoCv) {
        const im = new Image(); im.src = U(logoCv);
        lBtn.appendChild(im);
      } else {
        lBtn.innerHTML = `<b style="font-size:13px;color:#181226">CHAPTER ${ch}</b>`;
      }
      if (chLocked) {
        const lk = el('span', '', '🔒');
        lk.style.cssText = 'position:absolute;right:5px;top:3px;font-size:11px;';
        lBtn.appendChild(lk);
      }
      lBtn.onclick = () => {
        if (chLocked) { sfx('hit'); return; }
        sfx('click');
        SEL_CH = ch;
        renderChapters();
      };
      row.appendChild(lBtn);

      if (isOpen) {
        const stWrap = el('div', 'ch-stages');
        for (let sub = 1; sub <= 5; sub++) {
          const stNum = (ch - 1) * 5 + sub;
          const stLocked = stNum > maxSt;
          const cleared = (OPT.clearedStage || 0) >= stNum;
          const isBossSt = sub === 5;
          const sb = el('button', 'ch-st-btn' + (stLocked ? ' locked' : ''));
          sb.style.animationDelay = ((sub - 1) * 42) + 'ms';
          sb.style.background = isBossSt ? '#ff85b3' : cleared ? '#fff9db' : chColors[ch];
          sb.style.color = isBossSt ? '#ffffff' : '#181226';
          if (isBossSt) sb.style.textShadow = '0 1px 0 #181226';

          sb.innerHTML = `<span style="font-size:8px;opacity:.85;line-height:1">${isBossSt ? '👑FINAL' : 'STAGE'}</span>`
            + `<b style="font-size:12px;line-height:1.15">${stLocked ? '🔒' : ch + '-' + sub}</b>`
            + `<span style="font-size:8px;line-height:1;color:${isBossSt ? '#ffe066' : cleared ? '#2b8a3e' : '#64748b'}">${stLocked ? '' : cleared ? '★' : 'GO'}</span>`;

          sb.onclick = () => {
            if (stLocked) { sfx('hit'); return; }
            sfx('click');
            SEL_STAGE = stNum; GAME_MODE = 'story';
            ABC_SAVE.curStage = stNum; saveGame();
            startBattle();
          };
          stWrap.appendChild(sb);
        }
        row.appendChild(stWrap);
      } else {
        const hint = el('div', 'ch-hint', chLocked ? `🔒 Chapter ${ch - 1} 클리어 후 개방` : `▶ ${chSubNames[ch]} (터치해 스테이지 열기)`);
        row.appendChild(hint);
      }
      list.appendChild(row);
    }
  }

  renderMode();
  p.appendChild(closeBtn(weaponPopup));
  openPop(p);
}

/* ================================================================
 * 6. 전투 — 세션
 * ================================================================ */
const STAGE_C = ['#111116', '#34343e', '#8b8b99', '#c9b8f2', '#a8d8ff', '#b3f0d2', '#fff2a0', '#ffd2b3', '#ffb6d3', '#fff9ee'];
const RAINBOW = ['#ff3b3b', '#ff8a2a', '#ffe23a', '#35c05a', '#2aa7ff', '#4a4fd6', '#a447b8'];
const UPG = [   // 이름/설명 텍스트는 I18N[lang].upg[id] 에서 읽는다 (ko/en/jp)
  { id: 'pencil', max: 5, icon: 'pencil' },
  { id: 'spray', max: 5, icon: 'spray' },
  { id: 'gun', max: 6, icon: 'gun' },
  { id: 'heart', max: 4, emoji: '🌈' },
  { id: 'boots', max: 5, emoji: '👟' },
  { id: 'magnet', max: 4, emoji: '⭐' }
];
UPG.forEach(u => { Object.defineProperty(u, 'name', { get: () => L().upg[u.id][0] }); u.d = l => { const a = L().upg[u.id]; return (l && a[2]) || a[1]; }; });
const DEFAULT_TUNE = {
  maxSpd: 100,
  accel: 22,
  friction: 14,
  turnBrake: 2.6,
  enSpdMul: 1.1,
  enInertia: 0.85,
  enTurn: 5,
  camLead: 14,
  camSmooth: 4,
  zoomNormal: 1.14,
  zoomBoss: 0.86,
  gameSpd: 1,
  godMode: false,
  enHpMul: 1.3,
  knockMul: 1.5,
  stunDur: 0.3,
  spawnMul: 1.2,
  bossHpMul: 1.5,
  bossCdMul: 0.7,
  dmgMul: 1,
  fireMul: 1,
  critRate: 5,
  critMul: 2,
  expMul: 1,
  buSpdMul: 1,
  rangeMul: 1,
  dropHeart: 1,
  dropMag: 2,
  dropBoost: 1.3,
  dropBomb: 0.3,
  lvSpawnMul: 5,
  lvHpMul: 4,
  stScaleMul: 1.10,   /* 스테이지당 몬스터 체력 +10% 복리 (구 1.25 는 25스테이지에서 ×211 로 폭주) */
  ambushCd: 8,
  ambushCnt: 5,
  spawnDist: 150,
  baseAmmo: 6,
  reloadSec: 1.7
};
const TUNE = Object.assign({}, DEFAULT_TUNE, JSON.parse(localStorage.getItem('ABC_TUNE') || '{}'));
if (Math.abs((TUNE.stScaleMul || 0) - 1.25) < 1e-6) TUNE.stScaleMul = DEFAULT_TUNE.stScaleMul;   /* 구버전 저장값(1.25) 자동 보정 */
if (TUNE.accel < 20) TUNE.accel = 22; if (TUNE.friction < 12) TUNE.friction = 14;   /* 구버전 저장 수치 자동 상향 */

const SUB_FOG = new Array(0, 0, 260, 210, 170, 135);
const SUB_BOSS_KIND = new Array('', 'bee', 'cat', 'dog', 'pig', 'cow');

function newSession() {
  S = { t: 0, subStage: 1, stageBannerT: 2.5, px: 0, py: 0, pvx: 0, pvy: 0, face: 2, moving: false, walkT: 0, standT: 0, mvAng: Math.PI / 2, aim: Math.PI / 2, target: null,
    camX: 0, camY: 0, camZ: TUNE.zoomNormal,
    hp: 3, hpMax: 3, inv: 0, boost: 0, exp: 0, lvl: 1, need: 5, pend: 0, kills: 0,
    en: [], bu: [], ebu: [], bzones: [], beams: [], it: [], pc: [], sp: [], rg: [], ps: [], dec: genDecals(1),
    up: { pencil: 0, spray: 0, gun: 0, heart: 0, boots: 0, magnet: 0, tank: 0, reloadaim: 0, shotgun: 0, rifle: 0, grenade: 0, tankxl: 0, bubble: 0, sponge: 0 },
    ammo: null, reload: 0, reloadMax: 1.7, gr: [], pu: [], paw: [], grT: 1.5, pawT: 0, shd: 0,
    fireT: .3, pencilT: 1.5, sprayT: 2, spawnT: .6, burstT: 28, ambushT: 7, shake: 0, hurtF: 0, bomb: 0, flash: 0,
    boss: null, bossWarn: 0, bossSpawned: false, bossShow: false, bossPaint: 0, over: null, overT: 0, shown: false, muzzle: 0, pickFx: null,
    chatQ: [], chat: null, lastAmb: -99, mood: null, idleT: 0, bonusT: QS.has('bonus') ? 4 : rnd(28, 45), rapidT: 0, fogOffT: 0, introDone: false, bossChatLen: 0,
    mainWpn: (SEL_WPN === 'brush' && (brushUnlocked() || GAME_MODE === 'forest')) ? 'brush' : 'gun', br: { step: 0, an: null, bp: null, la: null, slashes: [], drops: [], ar: [] },
    splats: [], combo: 0, comboT: 0, comboPop: 0, ghosts: [], ghostT: 0, hfx: [], warnT: 0,
    fever: 0, feverDone: false, feverClearT: 0, feverCombo: 0, feverPop: 0, feverFadeT: 0 };
  S.mode = GAME_MODE; S.phase = 1; S.forestCenterBuff = false; S.fenceHitT = 0; S.waveClearT = 0; S.dualWpn = false; S.job2 = ''; S.evo2 = ''; S.mainWpn2 = ''; S.ddaMul = 1; S.ddaKills = [];
  if (S.mode !== 'story') {
    S.subStage = 1; S.dec = [];
    if (S.mode === 'forest') {
      S.px = W / 2; S.py = 566; S.camX = W / 2; S.camY = H / 2; S.camZ = 1; S.face = 6; S.aim = -Math.PI / 2; S.fenceMax = FOREST_BAL.fenceMax; S.fenceHp = FOREST_BAL.fenceMax;
    }
  }
  S.cafe = ABC_SAVE.cafeBuff || ''; S.shield = 0; S.job = ''; S.evo = ''; S.prism = []; S.sgQ = []; S.cot = []; S.musicT = 0; S.musicCd = 10; S.windCd = 6; S.bandCd = 25; S.cotT = 0;   // 카페 간식: 이번 판에 적용하고 소모
  if (S.cafe) { ABC_SAVE.cafeBuff = ''; markSave(); }
  if (S.cafe === 'tea') { S.hpMax = 4; S.hp = 4; S.shield = 1; }
  { const hb = atlHpBonus() + (OPT.easyMode ? 2 : 0); S.hpMax += hb; S.hp += hb; }   // 공방 ④ + 이지모드 최대 체력 보너스
  if (atlP('move') >= 5) S.shield = 1;   // 공방 ④ Lv.5: 시작 시 비눗방울 보호막
  joy.on = false;
}
function startBattle() {   // [변경] 선택 스테이지 에셋 준비(2~5는 지연 로딩) 후 전투 시작
  if (GAME_MODE === 'endless') { startEndlessBattle(); return; }
  if (GAME_MODE === 'forest') { startForestBattle(); return; }
  const st = curStageObj();
  if (st.assets) { launchBattle(st); return; }
  ensureStage(st).then(ok => { if (!ok) { ABC_SAVE.curStage = 1; saveGame(); console.warn('[ABC] stage ' + st.id + ' 몬스터 에셋 없음 → 스테이지 1로 시작'); launchBattle(STAGES[0]); } else launchBattle(st); });
}
/* ---- ♾️ 무한 페이즈 / 🌲 숲길 디펜스 시작 ---- */
let DEF_BUSY = false;
async function prepAllChapters() {   /* 5개 챕터(몬스터 80종 · 중간보스 20종) 에셋을 모두 준비하고 TYPES 에 합친다 */
  const reps = [5, 10, 15, 20, 25].map(id => stageById(id)).filter(Boolean);
  try { await Promise.all(reps.map(st => ensureStage(st))); } catch (e) { console.warn('[ABC] endless prep', e); }
  const base = STAGES[0]; if (!base.assets) await ensureStage(base);
  useStage(base);
  for (const st of reps) {
    if (st.assets) A.animals = Object.assign({}, A.animals, st.assets.animals);
    for (const [k, v] of Object.entries(st.types || {})) if (!TYPES[k]) TYPES[k] = Object.assign({}, v);
    if (st.boss && st.boss.kind && !TYPES[st.boss.kind]) TYPES[st.boss.kind] = { size: 148, r: 46, need: 100, speed: 30, exp: 0, ai: 'cat' };
  }
  for (let i = 1; i <= 24; i++) if (A.animals['mb_' + i] && !TYPES['mb_' + i]) TYPES['mb_' + i] = { size: 124, r: 46, need: 80, speed: 30, exp: 0, ai: 'cat' };
}
const defBossKinds = () => { const o = []; for (let i = 1; i <= 24; i++) if (A.animals['mb_' + i] && TYPES['mb_' + i]) o.push('mb_' + i); for (const st of [5, 10, 15, 20, 25]) { const b = stageById(st); if (b && b.boss && A.animals[b.boss.kind] && TYPES[b.boss.kind]) o.push(b.boss.kind); } return o; };
const defMobKinds = () => Object.keys(TYPES).filter(k => !/^mb_/.test(k) && k !== 'crystal' && k !== 'boss_x' && !(STAGES.some(st => st.boss && st.boss.kind === k)) && A.animals[k]);
async function startEndlessBattle() {
  closePop();   /* 이전 모드 선택 팝업 잔류 방지 */
  if (DEF_BUSY) return; DEF_BUSY = true;
  try {
    GAME_MODE = 'endless'; await prepAllChapters();
    const base = Object.assign({}, STAGES[0], { id: 1, ch: 1, sub: 1, isMainBoss: false, name: { ko: '무한 페이즈', en: 'Endless Phase', jp: '無限フェーズ' }, floors: [] });
    base.poolFn = () => { const ks = S && S.phaseKinds && S.phaseKinds.length ? S.phaseKinds : defMobKinds().slice(0, 10); return ks.map((k, i) => [k, i < 3 ? 1.3 : 1]); };
    base.swarm = STAGES[0].swarm;
    base.assets = STAGES[0].assets;
    launchBattle(base, true);
  } finally { DEF_BUSY = false; }
}
async function startForestBattle() {
  closePop();
  if (DEF_BUSY) return; DEF_BUSY = true;
  try {
    GAME_MODE = 'forest'; await prepAllChapters();
    const base = Object.assign({}, STAGES[0], { id: 1, ch: 1, sub: 1, isMainBoss: false, name: { ko: '숲길 디펜스', en: 'Forest Defense', jp: '森の道ディフェンス' }, floors: [] });
    base.poolFn = () => { const ks = S && S.phaseKinds && S.phaseKinds.length ? S.phaseKinds : defMobKinds().slice(0, 8); return ks.map((k, i) => [k, i < 3 ? 1.3 : 1]); };
    base.assets = STAGES[0].assets;
    launchBattle(base, true);
    if (S && SEL_WPN === 'brush') { S.mainWpn = 'brush'; S.job = 'arrow'; S.up.jobArrow = 1; S.ammo = null; S.reload = 0; S.br.pull = 0; }
  } finally { DEF_BUSY = false; }
}
function launchBattle(st, keepTypes) { showWarn(false); if (!keepTypes) GAME_MODE = 'story'; if (!keepTypes) useStage(st); else CUR_STAGE = st; closePop(); newSession(); if (S.mode !== 'story') newPhase(1); state = 'play'; applyColorStage(); show('s-hud'); buildHud(); startBgm(); }
/* 새 페이즈/웨이브: 5챕터 혼합 몬스터 10종(숲길 8종)을 뽑는다 */
function newPhase(n) {
  const s = S; s.plateT = 3.2; s.phase = n; s.subStage = s.mode === 'forest' ? Math.min(3, Math.max(1, n)) : Math.min(5, 2 + n); s.stageBannerT = 0;
  const pool = defMobKinds(), swarm = (CUR_STAGE && CUR_STAGE.swarm), want = s.mode === 'forest' ? 8 : 10, ks = [];
  const bag = shuffle(pool.slice());
  for (const k of bag) { if (ks.length >= want) break; ks.push(k); }
  if (swarm && TYPES[swarm] && !ks.includes(swarm)) ks.push(swarm);
  s.phaseKinds = ks;
}

/* 레벨업·진화·행운 슬롯 등 팝업이 닫히고 전투로 복귀할 때: 상태 + 인게임 DOM UI(일시정지 버튼 등)를 항상 복구 */
function backToPlay() {
  state = 'play';
  try {
    show('s-hud');
    const ps = $('#pause-slot');
    if (ps) { if (!ps.firstChild) buildHud(); ps.style.display = ''; ps.style.visibility = 'visible'; }
    const fb = document.getElementById('hud-face-btn'); if (fb) { fb.style.display = ''; fb.style.visibility = 'visible'; }
  } catch (e) { console.warn('[ABC backToPlay]', e); }
}
function buildHud() {
  const s = $('#pause-slot'); s.innerHTML = '';
  s.style.cssText = 'position:absolute;right:8px;top:64px;z-index:35;pointer-events:auto;';
  s.appendChild(kc('pause', 44, pauseGame));
  let fb = document.getElementById('hud-face-btn');
  if (!fb) {
    fb = el('div', ''); fb.id = 'hud-face-btn';
    Object.assign(fb.style, { position: 'absolute', left: '10px', bottom: '12px', width: '84px', height: '84px', borderRadius: '50%', pointerEvents: 'auto', cursor: 'pointer', zIndex: '35', touchAction: 'manipulation' });
    const openFn = ev => { ev.stopPropagation(); ev.preventDefault(); sfx('click'); openEquipStatusPopup(); };
    fb.addEventListener('pointerdown', openFn);
    $('#ui').appendChild(fb);
  }
  fb.style.display = (S && S.mode === 'forest') ? 'none' : 'block';
  const old = document.getElementById('forest-btns'); if (old) old.remove();
  if (S && S.mode === 'forest') {
    const wrap = el('div', ''); wrap.id = 'forest-btns'; wrap.style.cssText = 'position:absolute;left:0;right:0;bottom:0;height:0;z-index:15;pointer-events:none;';
    const mk = (side, idx, glyph) => {
      const b = el('div', ''); b.dataset.side = side;
      b.style.cssText = `position:absolute;${side}:16px;bottom:22px;width:58px;height:58px;border-radius:50%;pointer-events:auto;touch-action:none;user-select:none;-webkit-user-select:none;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:26px;font-weight:900;color:#181226;opacity:0.30;transition:opacity 0.15s ease, transform 0.1s ease;`;
      const cv = A.defenseBtns && A.defenseBtns[idx];
      if (cv) { const im = new Image(); im.src = U(cv); im.draggable = false; im.style.cssText = 'width:100%;height:100%;object-fit:contain;pointer-events:none;filter:drop-shadow(2px 3px 0 rgba(24,18,38,.55));'; b.appendChild(im); }
      else { b.textContent = glyph; b.style.background = '#ffe066'; b.style.border = '3px solid #181226'; b.style.boxShadow = '3px 3px 0 #181226'; }
      const key = side === 'left' ? 'fbL' : 'fbR';
      const on = ev => { ev.preventDefault(); ev.stopPropagation(); if (S) S[key] = true; b.style.transform = 'scale(.92)'; try { b.setPointerCapture(ev.pointerId); } catch (e) { } };
      const off = ev => { if (ev) ev.stopPropagation(); if (S) S[key] = false; b.style.transform = ''; };
      b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off); b.addEventListener('lostpointercapture', off);
      return b;
    };
    wrap.append(mk('left', 0, '◀'), mk('right', 1, '▶'));
    $('#ui').appendChild(wrap);
  }
}
function pauseGame() { if (state !== 'play') return; resetInputs(); state = 'paused'; joy.on = false; pausePopup(); }
function resumeGame() { closePop(); backToPlay(); }
function toggleBtn(name, key) {
  const b = kc(name, 46, () => { Snd[key] = !Snd[key]; b.classList.toggle('off', !Snd[key]); }); b.classList.toggle('off', !Snd[key]); return b;
}
function pausePopup() {
  const p = panel(L().pause, true);
  const r1 = el('div', 'row'); r1.append(toggleBtn('sound', 'bgm'), toggleBtn('effect', 'sfx'), kc('color', 46, colorPopup));
  const r2 = el('div', 'row'); r2.append(kc('resume', 150, resumeGame));
  const r3 = el('div', 'row'); r3.append(kc('retry', 84, startBattle), kc('home', 84, goLobby));
  p.append(r1, r2, r3); openPop(p);
}
function colorPopup() {
  const p = panel(L().colorBook, true); const sw = el('div', 'sw');
  STAGE_C.forEach(c => { const i = el('i'); i.style.background = c; sw.appendChild(i); });
  p.appendChild(sw);
  p.appendChild(el('p', '', L().colorDesc));
  p.appendChild(closeBtn(pausePopup)); openPop(p);
}

/* ---- 유틸 ---- */
function nearest(maxd) {
  let best = null, bd = maxd * maxd, fb = null, fbd = bd;
  const fo = S.mode === 'forest';   /* 🌲 숲길: 울타리를 갉는 졸개를 먼저 조준 → 보스는 졸개가 사거리에 없을 때 */
  for (const e of S.en) { if (e.dead) continue; const d = (e.x - S.px) ** 2 + (e.y - S.py) ** 2; if (fo && e.boss) { if (d < fbd) { fbd = d; fb = e; } continue; } if (d < bd) { bd = d; best = e; } }
  return best || fb;
}
function nearestDangerProj(maxReach = 999) {
  const cLv = (S && S.up && (S.up.cape | 0)) || 0;
  if (cLv <= 0 || !S || !S.ebu || !S.ebu.length) return null;
  if (nearest(95)) return null;   /* 매우 근접한 반경(95px) 내 몬스터가 있으면 몬스터 공격 우선 */
  const projR = Math.min(maxReach, 75 + 20 * cLv);   /* Lv.1: 95px → Lv.2: 115px → Lv.3: 135px → Lv.4: 155px */
  let best = null, bd = projR * projR;
  for (const q of S.ebu) {
    if (!(q.l > 0)) continue;
    const d = (q.x - S.px) ** 2 + (q.y - S.py) ** 2;
    if (d < bd) { bd = d; best = q; }
  }
  return best;
}
function burst(x, y, n, rainbow = true) {
  if (PERF.lod) n = Math.max(2, Math.ceil(n * (PERF.lod > 1 ? .35 : .6)));   /* 부하 시 파편 수 축소 */
  if (S.ps.length > PERF.PS_CAP[PERF.lod]) return;
  for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(30, 120);
    S.ps.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, l: rnd(.4, .8), m: .8, c: rainbow ? `hsl(${rint(0, 360)},90%,72%)` : pick(PASTEL), s: rnd(2, 4), k: 'sq' }); }
}
/* ---- 종족별 피격 파편 + 무기별 타격 이펙트 ---- */
const HF_BIRD = new Set(['chick', 'parrot', 'owl', 'penguin', 'snowbunny']);
const HF_FOREST = new Set(['bee', 'caterpillar', 'hedgehog', 'squirrel', 'deer', 'koala', 'panda']);
const HF_TANK = new Set(['pig', 'cow', 'hog', 'hippo', 'rhino', 'elephant', 'polar', 'walrus']);
function spawnHitDebris(e, x, y) {
  const ps = S.ps, k = e.kind;
  if (HF_BIRD.has(k)) { for (let i = 0; i < 4; i++) ps.push({ x, y, vx: rnd(-30, 30), vy: rnd(-45, -10), l: rnd(.8, 1.1), m: 1, c: i % 2 ? '#ffffff' : '#ffe27a', s: rnd(4, 6), k: 'feather', g: 28, sw: 28, ph: rnd(0, 6), rot: rnd(0, TAU) }); }
  else if (HF_FOREST.has(k)) { for (let i = 0; i < 3; i++) ps.push({ x, y, vx: rnd(-55, 55), vy: rnd(-55, -10), l: rnd(.5, .8), m: .8, c: Math.random() < .5 ? '#ffd24a' : '#fff1a0', s: 2.5, k: 'sq', g: -60 }); for (let i = 0; i < 2; i++) ps.push({ x, y, vx: rnd(-40, 40), vy: rnd(-40, -5), l: .9, m: .9, c: i ? '#8fdc6a' : '#6fcf7a', s: rnd(4, 6), k: 'leaf', g: 40, sw: 22, ph: rnd(0, 6), rot: rnd(0, TAU), rt: rnd(-5, 5) }); }
  else if (HF_TANK.has(k)) { for (let i = 0; i < 4; i++) ps.push({ x, y, vx: rnd(-95, 95), vy: rnd(-120, -30), l: rnd(.35, .55), m: .55, c: pick(['#b8b8c2', '#9a9aa6', '#d0d0d8']), s: rnd(2.5, 4), k: 'sq' }); for (let i = 0; i < 2; i++) ps.push({ x, y, vx: rnd(-80, 80), vy: rnd(-110, -40), l: .45, m: .45, c: '#ffe45a', s: rnd(4, 6), k: 'star', g: 240, rot: 0, rt: rnd(-8, 8) }); }
  else { for (let i = 0; i < 3; i++) ps.push({ x, y, vx: rnd(-70, 70), vy: rnd(-120, -50), l: rnd(.5, .7), m: .7, c: pick(PASTEL), s: rnd(4, 6), k: i % 2 ? 'heart' : 'star', g: 260, rot: rnd(0, TAU), rt: rnd(-6, 6) }); }
}
function hitFx(e, x, y, mode, ang) {
  if (!S || S.ps.length > PERF.PS_CAP[PERF.lod]) return;
  const ps = S.ps;
  if (S.t - (e.dbAt || -9) > (PERF.lod ? .1 + .12 * PERF.lod : .1)) { e.dbAt = S.t; spawnHitDebris(e, x, y); }
  if (mode === 'sg') {
    ps.push({ x, y, vx: 0, vy: 0, l: .3, m: .3, c: '#ffffff', s: 26, k: 'ring' });
    for (let i = 0; i < 6; i++) { const a = ang + rnd(-.8, .8), v = rnd(70, 150); ps.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: rnd(.3, .45), m: .45, c: i % 2 ? '#ffffff' : '#cfeaff', s: rnd(4, 6), k: 'drop', g: 160 }); }
  } else if (mode === 'rf') {
    for (let i = 0; i < 4; i++) { const a = ang + rnd(-.4, .4), v = rnd(180, 280); ps.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: .22, m: .22, c: i % 2 ? '#8fdcff' : '#ffd24a', s: rnd(9, 14), k: 'line' }); }
  } else if (mode === 'pc') {
    for (let i = 0; i < 2; i++) ps.push({ x, y, vx: rnd(-80, 80), vy: rnd(-90, -20), l: .4, m: .4, c: RAINBOW[rint(0, 6)], s: rnd(4, 6), k: 'tri', g: 170, rot: rnd(0, TAU), rt: rnd(-14, 14) });
  } else if (mode === 'sp') {
    if (Math.random() < .6) ps.push({ x: x + rnd(-8, 8), y: y + rnd(-6, 6), vx: rnd(-10, 10), vy: rnd(-30, -12), l: rnd(.45, .7), m: .7, c: pick(PASTEL), s: rnd(4, 7), k: 'mist' });
  } else {
    for (let i = 0; i < 4; i++) ps.push({ x, y, vx: rnd(-60, 60), vy: rnd(-110, -40), l: rnd(.3, .45), m: .45, c: i % 2 ? '#a8dcff' : '#d8f2ff', s: rnd(2.5, 3.5), k: 'drop', g: 280 });
  }
}
function spawn(kind, x, y, o = {}) {
  const T = TYPES[kind]; if (!T) return null;
  if (S && S.mode !== 'forest' && !o.boss && !o.bonus && !o.crystal && !o.allowInView) {
    const z = S.camZ || 1, hw = W / 2 / z + 70, hh = H / 2 / z + 70;
    const dx = x - S.camX, dy = y - S.camY;
    if (Math.abs(dx) < hw && Math.abs(dy) < hh) {
      const a = Math.hypot(dx, dy) > 1 ? Math.atan2(dy, dx) : rnd(0, TAU);
      const rOut = Math.hypot(hw, hh) + rnd(20, 60);
      x = S.camX + Math.cos(a) * rOut;
      y = S.camY + Math.sin(a) * rOut;
    }
  }
  if (!A.animals[kind] && !o.img) { const fc = cnv(48, 48), fx = fc.getContext('2d'); fx.fillStyle = '#3b2d52'; fx.beginPath(); fx.arc(24, 24, 18, 0, TAU); fx.fill(); A.animals[kind] = fc; }
  const e = { kind, x, y, vx: 0, vy: 0, r: T.r, size: T.size, need: T.need, paint: 0, speed: T.speed, exp: T.exp, t: rnd(0, 6), wob: rnd(0, TAU),
    img: A.animals[kind], flip: 1, flash: 0, dead: false, dyT: 0, cd: rnd(1, 3), st: 'walk', stT: 0, boss: false, kx: 0, ky: 0, stunT: 0, orb: 0, od: Math.random() < .5 ? 1 : -1, ang: 0 };
  e.stains = []; e.sq = 0;
  Object.assign(e, o);
  if (!e.bonus) {
    const m = e.boss ? (S.mode === 'forest' ? 1 : (TUNE.bossHpMul || 1)) : (TUNE.enHpMul || 1) * lvHpF() * stageF();
    e.need = Math.max(1, Math.round(e.need * m * (OPT.easyMode ? 0.7 : 1)));
    if (!e.boss && !o.speed) e.speed *= 1 + .006 * Math.max(0, ((CUR_STAGE && CUR_STAGE.id) || 1) - 1);
    if (S.mode && S.mode !== 'story' && !e.boss) {
      const ph = Math.max(0, (S.phase || 1) - 1);
      const isF = S.mode === 'forest';
      if (isF) { const fw = fbWave(S.phase || 1); e.need = Math.max(1, Math.round(e.need * fw.hp)); if (!o.speed) e.speed *= fw.spd; }
      else {
        const hiLv = 1 + Math.max(0, (S.lvl || 1) - 24) * 0.07;
        const synMul = (S.dualWpn ? 2.1 : (S.evo === 'ABCD' ? 1.55 : (S.evo && S.evo.length >= 3 ? 1.25 : 1)));
        const dda = Math.max(1, S.ddaMul || 1);
        e.need = Math.max(1, Math.round(e.need * (1 + .22 * ph) * hiLv * synMul * dda));
        if (!o.speed) e.speed *= (1 + .04 * ph);
      }
    }
  }
  S.en.push(e); return e;
}
const tv = k => TUNE[k] ?? DEFAULT_TUNE[k];
const lvSpawnF = () => 1 + tv('lvSpawnMul') / 100 * Math.max(0, (S ? S.lvl : 1) - 1);                       
// 레벨에 따른 젠 배수
const stageF = () => Math.pow(tv('stScaleMul'), Math.max(0, ((typeof CUR_STAGE !== 'undefined' && CUR_STAGE && CUR_STAGE.id) || 1) - 1));   // 스테이지 난이도 배수
const lvHpF = () => {
  const lv = S ? S.lvl : 1;
  const e1 = (typeof CUR_STAGE !== 'undefined' && CUR_STAGE && CUR_STAGE.id === 1 && lv <= 3) ? .85 : 1;   // 스테이지 1 초반(Lv.1~3) 체력 ×0.85
  if (lv <= 3) return (0.4 + 0.1 * lv) * e1;
  if (lv <= 5) return 0.4 + 0.1 * lv; // Lv.1: 50% · Lv.2: 60% · Lv.3: 70% · Lv.4: 80% · Lv.5: 90%
  return 1 + tv('lvHpMul') / 100 * (lv - 6); // Lv.6부터 정상 100% 기준 성장
};
// 레벨에 따른 체력 배수
function ringPos(dmin = 520, dmax = 640) {
  if (S && S.mode === 'forest') return [rnd(56, W - 56), -24 - rnd(0, 26)];   /* 🌲 숲길 디펜스: 화면 위쪽 통로에서만 등장 */
  const z = (S && S.camZ) || 1, cx = S ? S.camX : S.px, cy = S ? S.camY : S.py;
  const edge = Math.hypot(W / 2, H / 2) / z + Math.max(95, tv('spawnDist') * 0.7);
  const r0 = Math.max(dmin, edge), r1 = Math.max(dmax, r0 + 80), a = rnd(0, TAU), d = rnd(r0, r1);
  let rx = cx + Math.cos(a) * d, ry = cy + Math.sin(a) * d;
  if (S && S.mode === 'endless') { rx = clamp(rx, -1680, 1680); ry = clamp(ry, -1680, 1680); }
  return [rx, ry];
}

/* ---- 채색 / 정화 ---- */
function paintE(e, hits) {
  if (e.dead) return;
  if (e.dropZ > 0 || e.phaseInv > 0) return;   /* [보스] 낙하 중 / 페이즈 전환 무적 */
  if (e.jellyT > 0 && S && S.up && (S.up.twD | 0) > 0) hits *= 1 + .10 * (S.up.twD | 0);   /* 🍇 포도빛 둔화 상태 적에게 채색 +10%/Lv */
  if (S && S.up && S.up.sun > 0) {
    const sunRad = (S.mode === 'endless' ? 75 + 22 * S.up.sun : 75 + 16 * S.up.sun) + e.r;
    if (Math.hypot(e.x - S.px, e.y - S.py) < sunRad) hits *= S.mode === 'endless' ? (1 + 0.12 * S.up.sun) : (1 + 0.06 * (1 + S.up.sun));
  }
  if (e.inCone && S.up && (S.up.flashlight | 0) > 0) hits *= S.mode === 'endless' ? (1 + 0.25 * S.up.flashlight) : (1 + [.15, .22, .29, .36][Math.min(3, S.up.flashlight - 1)]);
  if (e.mistT > 0) hits *= (e.mistMul || 1.25);        // 💨 안개 스프레이 취약: 받는 채색 +25~45%
  if (e.st === 'guard') hits *= .4;   // 거북 등껍질 방어: 채색량 60% 감소
  if (e.bonus) bonusHit(e, hits);   // [추가] 보너스 동물: 맞을 때마다 마법가루
  if (e.boss) {   /* [보스 특별 룰] 0.5초 순간 폭딜 소프트 캡(need 18% 초과분 20%만 반영) → 어둠 결정체 -40% → 그로기 +50% */
    const win = e.dpsWin || .5, cap = e.need * .18;
    if (S.t - (e.dpsT0 == null ? -9 : e.dpsT0) >= win) { e.dpsT0 = S.t; e.dpsAcc = 0; }
    const acc = e.dpsAcc || 0, raw = hits;
    if (acc >= cap) hits = raw * .2; else if (acc + raw > cap) { const room = cap - acc; hits = room + (raw - room) * .2; }
    e.dpsAcc = acc + hits;
    if (bossCrystalsAlive(e) > 0) hits *= .6;
    if (e.groggyT > 0) hits *= 1.5;
  }
  e.paint = Math.min(100, e.paint + 100 * hits / e.need); e.flash = .18; e.sq = 1;   // 젤리 스쿼시
  if (e.stains && S && S.t - (e.stAt || -9) > .12) {   // 몸체 위 물감 피격 흔적 (최대 6개)
    e.stAt = S.t; if (e.stains.length >= 6) e.stains.shift();
    e.stains.push({ ox: rnd(-.3, .3), oy: rnd(-.32, .3), r: rnd(3, 6), col: Math.random() < .5 ? pick(RAINBOW) : pick(PASTEL) });
  }
  if (S && S.ps && S.t - (S._dmgTxtT || 0) > 0.08 && S.ps.length < 180) {
    S._dmgTxtT = S.t;
    const val = Math.max(1, Math.round(hits * 10));
    S.ps.push({ x: e.x + rnd(-8, 8), y: e.y - e.r - 4, vx: rnd(-10, 10), vy: -26, l: 0.38, m: 0.38, c: '#fff59d', s: 11, k: 'txt', txt: '+' + val });
  }
  if (e.boss) { S.bossPaint = e.paint; bossPhaseCheck(e); }
  if (e.paint >= 100) purify(e);
}
/* ---- 바닥 물감 얼룩 (S.splats, 최대 180개 · 오래된 것부터 페이드) ---- */
function addSplat(x, y, r, n) {
  const sp = S && S.splats; if (!sp) return;
  for (let k = 0; k < (n || 1); k++) {
    const R = r * rnd(.8, 1.2), ox = n > 1 ? rnd(-R, R) : 0, oy = n > 1 ? rnd(-R, R) * .6 : 0, blobs = [];
    for (let i = 0, m = rint(5, 8); i < m; i++) { const a = rnd(0, TAU), d = rnd(.25, 1) * R; blobs.push({ dx: Math.cos(a) * d, dy: Math.sin(a) * d * .65, r: rnd(.22, .5) * R }); }
    sp.push({ x: x + ox, y: y + oy, r: R, col: pick(PASTEL), alpha: rnd(.20, .30), rot: rnd(0, TAU), blobs, l: 2.2, m: 2.2 });
  }
  while (sp.length > 70) sp.shift();
}
function drawSplats(cx, cy) {
  const z = (S && S.camZ) || 1, vw = W / z, vh = H / z, sp = S.splats; if (!sp || !sp.length) return;
  ctx.save();
  for (let i = 0; i < sp.length; i++) {
    const o = sp[i], sx = o.x - cx, sy = o.y - cy;
    if (sx < -o.r * 2 || sy < -o.r * 2 || sx > vw + o.r * 2 || sy > vh + o.r * 2) continue;
    const lifeFade = o.l != null ? clamp(o.l / 1.0, 0, 1) : 1;
    const fade = (i < 12 ? .2 + .8 * i / 12 : 1) * lifeFade;
    ctx.globalAlpha = o.alpha * fade; ctx.fillStyle = o.col;
    ctx.beginPath(); ctx.ellipse(sx, sy, o.r * .8, o.r * .55, o.rot, 0, TAU); ctx.fill();
    for (const b of o.blobs) { ctx.beginPath(); ctx.arc(sx + b.dx, sy + b.dy, b.r, 0, TAU); ctx.fill(); }
    ctx.globalAlpha = o.alpha * fade * .55; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(sx - o.r * .25, sy - o.r * .2, o.r * .14, 0, TAU); ctx.fill();
  }
  ctx.restore();
}
function purify(e) {
  if (e.crystal) { crystalBreak(e); return; }
  if (e.boss) for (const c of S.en) if (c.crystal && !c.dead) { c.dead = true; c.dyT = .45; c.paint = 100; burst(c.x, c.y, 12, false); }   /* 보스 정화 시 어둠 결정체 즉시 소멸 */
  addSplat(e.x, e.y + 6, e.boss ? 46 : 14 + (e.r || 10) * .5, e.boss ? 5 : 1);
  if (!e.boss && !e.bonus && (S.subStage | 0) >= 3) { S.combo = S.comboT > 0 ? S.combo + 1 : 1; S.comboT = 1.6; S.comboPop = 1; }
  if (S.fever > 0 && !e.boss && !e.bonus) { S.feverCombo = (S.feverCombo || 0) + 1; S.feverPop = 1; }
  e.dead = true; e.dyT = .85; e.paint = 100; S.kills++;
  if (S.mode === 'endless' && !e.boss && !e.bonus && !(S.fever > 0)) {
    const now = S.t, life = Math.max(0.05, e.t || 1);
    const dk = S.ddaKills || (S.ddaKills = []);
    dk.push({ t: now, life });
    while (dk.length && now - dk[0].t > 8) dk.shift();
    if (dk.length >= 6) {
      const kps = dk.length / Math.max(2, now - dk[0].t);
      const avgLife = dk.reduce((a, b) => a + b.life, 0) / dk.length;
      if (avgLife < 0.9 || kps > 4.2) S.ddaMul = Math.min(12, (S.ddaMul || 1) + 0.045);
      else if (avgLife > 2.4 && kps < 2.0) S.ddaMul = Math.max(1, (S.ddaMul || 1) - 0.02);
    }
  }
  if (!e.boss && !e.bonus) { ABC_SAVE.codex[e.kind] = (ABC_SAVE.codex[e.kind] || 0) + 1; markSave(); }
  burst(e.x, e.y, e.boss ? 45 : 14); sfxPurify(e.boss);
  if (e.boss) {
    S.boss = null; S.bossShow = false;
    if (S.mode && S.mode !== 'story') { phaseClear(); return; }
    if (S.subStage < 5) {
      S.subStage++; S.t = 0; S.bossSpawned = false; S.bossWarn = 0; S.stageBannerT = 3.0; growDecals(S.subStage); S.fever = 0; S.feverDone = false; S.feverClearT = 0; S.feverCombo = 0; S.feverFadeT = 0; 
      S.bomb = 1.0; S.flash = 0.5; sfx('lvl');
      for (const m of S.en) if (!m.dead && !m.bonus) { m.dead = true; m.dyT = 0.85; m.paint = 100; S.kills++; drop(m); }
      for (const it of S.it) it.pull = true;
      return;
    }
    bossClearChat(e); winGame(); return;
  }
  if (e.bonus) { bonusReward(e); return; }
  drop(e);
}
function addItem(type, x, y, v = 1, vx = 0, vy = 0) {
  if (type === 'exp' && S && S.it && S.it.length >= 260) {
    for (let i = S.it.length - 1; i >= 0 && i >= S.it.length - 20; i--) {
      const o = S.it[i];
      if (o.type === 'exp' && !o.pull && !o.homing && Math.abs(o.x - x) < 10 && Math.abs(o.y - y) < 10) {
        o.v = (o.v || 1) + v;
        return;
      }
    }
  }
  S.it.push({ type, x, y, v, t: 0, vx, vy: vy || -rnd(220, 280), oy: -18, bounce: 1, pull: false });
}
function drop(e) {
  if (e.crystal) return;
  const sz = e.size || 60, stg = (CUR_STAGE && CUR_STAGE.id) || 1;
  const rawPow = (e.exp || 1) * (sz >= 115 ? 5 : sz >= 95 ? 3.5 : sz >= 65 ? 2 : 1) * (1 + (stg - 1) * 0.12);
  const power = (S && S.mode === 'forest') ? Math.min(6, rawPow * 0.55) : rawPow;
  // 강함에 따라 조각 개수는 1~3개로 억제하고, 상위 등급 색깔(1·3·8·20·50 EXP) 조각을 드랍!
  const tierVal = power >= 45 ? 50 : power >= 18 ? 20 : power >= 7 ? 8 : power >= 2.5 ? 3 : 1;
  const cnt = Math.min(3, Math.max(1, Math.round(power / tierVal)));
  for (let i = 0; i < cnt; i++) {
    const spread = cnt > 1 ? ((i / (cnt - 1)) - 0.5) * 1.4 + rnd(-0.2, 0.2) : rnd(-0.5, 0.5);
    const spd = cnt > 1 ? rnd(60, 120) : rnd(30, 65);
    addItem('exp', e.x, e.y, tierVal, Math.sin(spread) * spd, -(cnt > 1 ? rnd(250, 320) : rnd(210, 260)));
  }
  // 소형 물량 몬스터(size < 65)는 특수 아이템 드롭 0%! 중형 이상만 등급별 차등 배율 적용
  if (sz < 65) return;
  const subDamp = [1, 1.0, 0.9, 0.75, 0.6, 0.45][Math.min(5, (S && S.subStage) || 1)]; // 후반 대군 구역 과잉 드롭 자동 억제
  const modeDamp = (S && S.mode === 'endless') ? 0.2 : 1;   /* 무한 페이즈: 특수 아이템 드롭률 일반의 20% */
  const tierMul = (sz >= 115 ? 2.5 : sz >= 95 ? 1.4 : 0.6) * subDamp * modeDamp;
  const r = Math.random() * 100;
  const h = (TUNE.dropHeart ?? 3.5) * tierMul, m = h + (TUNE.dropMag ?? 2.5) * tierMul, b = m + (TUNE.dropBoost ?? 2.5) * tierMul, bm = b + (TUNE.dropBomb ?? 2.0) * tierMul;
  if (r < h) addItem('hp+1', e.x, e.y, 1, rnd(-50, 50), -250);
  else if (r < m) addItem('magnet', e.x, e.y, 1, rnd(-50, 50), -250);
  else if (r < b) addItem('boost', e.x, e.y, 1, rnd(-50, 50), -250);
  else if (r < bm) addItem('bome', e.x, e.y, 1, rnd(-50, 50), -250);
}
function levelUpFx() {   // 레벨업: 무지개 충격파 + 별가루 + 근접 몬스터 살짝 넉백
  const s = S; if (!s) return;
  for (let i = 0; i < 7; i++) s.ps.push({ x: s.px, y: s.py + 14, vx: 0, vy: 0, l: .45 + i * .05, m: .45 + i * .05, c: RAINBOW[i], s: 50 + i * 16, k: 'ring' });
  for (let i = 0; i < 20; i++) { const a = rnd(0, TAU), v = rnd(60, 190); s.ps.push({ x: s.px, y: s.py + 8, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, l: rnd(.5, .9), m: .9, c: pick(PASTEL), s: rnd(4, 7), k: 'star', g: 120, rot: rnd(0, TAU), rt: rnd(-6, 6) }); }
  for (const e of s.en) { if (e.dead || e.boss || e.bonus) continue; const dx = e.x - s.px, dy = e.y - s.py, d = Math.hypot(dx, dy) || 1; if (d < 140 + e.r) { e.kx += dx / d * 240; e.ky += dy / d * 240; } }
}
function gainExp(v) {
  const modeExp = S.mode === 'forest' ? FOREST_BAL.expRateMul : S.mode === 'endless' ? 0.75 : 1;
  S.exp += v * modeExp * (TUNE.expMul || 1) * (OPT.easyMode ? 1.25 : 1) * (1 + .08 * (S.up.expUp | 0)) * (1 + .05 * atlP('luck'));
  S.expJelly = 1.0;
  while (S.exp >= S.need) {
    const stepMul = S.mode === 'forest' ? 1.32 : S.mode === 'endless' ? 1.26 : 1.22;
    const stepAdd = S.mode === 'forest' ? 5 : 2;
    S.exp -= S.need; S.lvl++; S.need = Math.round(S.need * stepMul + stepAdd); S.pend++; S.expDisp = 0; S.expLvlPop = 1.0; levelUpFx();
    const emCap = S.mode === 'endless' ? 20 : 15;
    if (S.lvl >= emCap && (S.up.earlyMag | 0) > 0) { S.up.earlyMag = 0; showPlaceBanner('🌠 ' + (OPT.lang === 'en' ? 'Hat spell ended' : OPT.lang === 'jp' ? '見習い帽子の魔法が解けた' : '견습 모자의 마법이 풀렸어요')); }
  }
  if (S.pend > 0 && state === 'play' && !S.over) openLevelUp();
}
function pickup(it) {
  sfx(it.type === 'exp' ? 'exp' : 'pick');
  switch (it.type) {
    case 'exp': gainExp(it.v);
      if ((S.up.macaron | 0) > 0 && ((S.macC = (S.macC | 0) + 1) >= 20)) {
        S.macC = 0;
        const maxStage = Math.min(5, (S.up.macaron | 0) + 1);
        S.sugarStage = Math.min(maxStage, (S.sugarStage | 0) + 1);
        S.sugarT = 3.2;
        sfx('rescue'); burst(S.px, S.py, 10 + S.sugarStage * 3, false);
        const sTxt = OPT.lang === 'en' ? `SUGAR RUSH Lv.${S.sugarStage}!` : OPT.lang === 'jp' ? `シュガーラッシュ ${S.sugarStage}段!` : `🧁 슈가 러시 ${S.sugarStage}단!`;
        S.ps.push({ x: S.px, y: S.py - 40, vx: 0, vy: -24, l: 1, m: 1, c: '#ff7ac0', s: 12, k: 'txt', txt: sTxt });
      }
      break;
    case 'dust': ABC_SAVE.magicDust += it.v; markSave(); break;
    case 'hp+1': sfx('heal'); if (S.hp < S.hpMax) S.hp++; burst(S.px, S.py, 8); setMood('heart', 1.3); ambient('heal'); break;
    case 'magnet': for (const i of S.it) if (i.type === 'exp') i.pull = true; sfx('pick'); break;
    case 'boost': S.boost = 6; burst(S.px, S.py, 16); break;
    case 'bome': addSplat(S.px, S.py, 34, 6); vib([30, 30, 70]); setMood('smug', 1.2); ambient('bomb'); S.bomb = 1; S.flash = .5; S.shake = .3; sfx('bomb');
      for (const e of S.en) if (!e.dead && Math.abs(e.x - S.px) < W / 2 + 24 && Math.abs(e.y - S.py) < H / 2 + 24) paintE(e, e.need * .5); break;
  }
}
function capeFx() {   // 💫 별똥별 회피 망토: 피격 시 무적 연장 + 무지개 충격파(광역 채색+밀치기+기절)
  const L_ = S.up.cape | 0; if (!L_) return;
  S.inv += .5 + .12 * (L_ - 1);
  const R = 80 + 18 * L_, dmgVal = (1 + .25 * S.up.gun) * 0.9 * L_;
  for (let i = 0; i < 7; i++) S.ps.push({ x: S.px, y: S.py, vx: 0, vy: 0, l: .35 + i * .05, m: .35 + i * .05, c: RAINBOW[i], s: R * (.45 + i * .09), k: 'ring' });
  for (const e of S.en) { if (e.dead) continue; const dx = e.x - S.px, dy = e.y - S.py, d = Math.hypot(dx, dy) || 1; if (d < R + e.r) { paintE(e, dmgVal); if (!e.boss) { e.kx += dx / d * 320; e.ky += dy / d * 320; e.stunT = Math.max(e.stunT || 0, .75 + .15 * L_); } } }
}
function hurt() {
  if (S.inv > 0 || S.boost > 0 || S.over || TUNE.godMode || OPT.godMode) return;
  const capeLv = S.up.cape | 0;
  if (capeLv > 0 && Math.random() * 100 < 8 + 6 * capeLv) {
    S.inv = Math.max(S.inv, 0.75);
    sfx('pick'); vib(18);
    const anim = A.walkGun || A.walkNo || A.stand;
    if (anim) {
      const c = anim.get(S.face, S.walkT);
      for (let g = 0; g < 3; g++) S.ghosts.push({ x: S.px - (S.pvx || 0) * 0.03 * (g + 1), y: S.py - (S.pvy || 0) * 0.03 * (g + 1), face: S.face, c, flip: FLIPD.includes(DIRN[S.face]), col: g % 2 ? '#ffe066' : '#a8dcff', l: 0.35 + g * 0.08, m: 0.5 });
    }
    S.ps.push({ x: S.px, y: S.py, vx: 0, vy: 0, l: 0.35, m: 0.35, c: '#ffe066', s: 46, k: 'ring' });
    S.ps.push({ x: S.px, y: S.py, vx: 0, vy: 0, l: 0.45, m: 0.45, c: '#a8dcff', s: 64, k: 'ring' });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU, v = rnd(70, 150);
      S.ps.push({ x: S.px, y: S.py - 6, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, l: 0.45, m: 0.45, c: i % 2 ? '#fff3bf' : '#74c0fc', s: rnd(4, 6.5), k: 'star', g: 60, rot: rnd(0, TAU), rt: rnd(-8, 8) });
    }
    const dTxt = OPT.lang === 'en' ? '💫 DODGE!' : OPT.lang === 'jp' ? '💫 回避!' : '💫 회피!';
    S.ps.push({ x: S.px, y: S.py - 38, vx: 0, vy: -28, l: 0.75, m: 0.75, c: '#ffe066', s: 13, k: 'txt', txt: dTxt });
    return;
  }
  if (S.shield > 0) { S.shield = 0; S.inv = OPT.easyMode ? 1.8 : 1.2; S.flash = .2; sfx('hurt'); vib(20); burst(S.px, S.py, 10); capeFx(); return; }   // 카페 허브티 보호막
  S.hp--; S.inv = OPT.easyMode ? 2.1 : 1.4; capeFx();
  for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + rnd(-1.6, 1.6); S.hfx.push({ x: 52 + rnd(-8, 8), y: H - 62 + rnd(-8, 8), vx: Math.cos(a) * rnd(60, 150), vy: Math.sin(a) * rnd(90, 190), l: .8, m: .8, c: i % 2 ? '#ff5a7e' : '#ffb3c7', s: rint(4, 7) }); }
  S.shake = .25; S.hurtF = .35; sfx('hurt'); vib(45); ambient(S.hp <= 1 ? 'danger' : 'hurt');
  if (S.hp <= 0) { S.hp = 0; S.over = 'fail'; S.overT = 0; }
}
function winGame() {
  const curSt = (CUR_STAGE && CUR_STAGE.id) || SEL_STAGE || 1;
  OPT.clearedStage = Math.max(OPT.clearedStage || 0, curSt);
  OPT.colorLv = Math.min(4, Math.max(OPT.colorLv || 0, ABC_SAVE.colorLv || 0, colorLvOf(OPT.clearedStage)));
  saveOpt(); applyColorStage();
if (typeof ABC_SAVE !== 'undefined' && typeof CUR_STAGE !== 'undefined') {
  const id = CUR_STAGE.id, rec = ABC_SAVE.stages[id] || (ABC_SAVE.stages[id] = { clear: false, clears: 0, best: 0 });
  const dustGain = Math.max(50, Math.round((S.kills || 0) * 0.8 + id * 25));
  S.clearDust = dustGain;
  ABC_SAVE.magicDust = (ABC_SAVE.magicDust || 0) + dustGain;
  ABC_SAVE.paint += CUR_STAGE.reward * (rec.clear ? 1 : 2); rec.clear = true; rec.clears = (rec.clears || 0) + 1; rec.best = Math.max(rec.best || 0, Math.floor(S.t));
  ABC_SAVE.colorLv = OPT.colorLv; if (typeof saveGame === 'function') saveGame();
}
  S.over = 'clear'; S.overT = S.bossChatLen ? -S.bossChatLen : 0; S.bomb = 1.2; S.flash = .6; sfx('bomb');
  for (const e of S.en) if (!e.dead && !e.bonus) { e.dead = true; e.dyT = .5; e.paint = 100; S.kills++; burst(e.x, e.y, 6); drop(e); }
  for (const it of S.it) it.pull = true;
}

/* ---- 레벨업 (세로 6칸 2열 구조) + 좌하단 얼굴 클릭 무기·조합 상태창 ---- */
function openLevelUp() {
  resetInputs(); state = 'levelup'; joy.on = false; sfx('lvl'); setMood('wink', 1.2);
  const forced = (!S.job && S.lvl >= 5 && preJobSum() >= 4) || (S.mode === 'forest' && !S.job && S.lvl >= 5);   /* Lv.5 + 전직 전 기본·서포트 합계 Lv 4 이상 */
  let ch;
  if (forced) ch = UPG.filter(u => u.jobPick && !!u.br === isBrushRun() && !(S.mode === 'forest' && u.id === 'jobTwin'));   /* 숲길: 붓은 원거리 프리즘 붓궁만 */
  else {
    const av0 = cardPool(); const luck = av0.find(c => c.id === 'beginnerLuck'); const cross = av0.find(c => c.id === 'crossUpgrade'); const gamb = av0.find(c => c.id === 'gambleRoulette');
    const av = av0.filter(c => c.id !== 'beginnerLuck' && c.id !== 'crossUpgrade' && c.id !== 'gambleRoulette'); shuffle(av);
    const eo = evoOffer();
    if (!S.job) {   /* [수정] 전직 전: 기초 훈련 2종 확정 + (Lv.5 이하) 🍀 85% + 보조무기 보장 + 나머지 랜덤 */
      ch = av.filter(c => c.pre).slice(0, 2);
      if (luck && S.lvl <= 5 && Math.random() < .85) ch.push(luck);
      if (S.lvl <= 4 && SUB_IDS.every(i => !(S.up[i] > 0))) { const sv = av.filter(c => SUB_IDS.includes(c.id) && !ch.includes(c)); if (sv.length && ch.length < 4) ch.push(pick(sv)); }
      for (const c of av) { if (ch.length >= 4) break; if (!ch.includes(c)) ch.push(c); }
      shuffle(ch);
    } else {
      const hitCross = cross && Math.random() < 0.05;   /* Lv.10 이상 5% 확률 특수업그레이드! 출현 */
      const hitGamb = gamb && Math.random() < 0.14;     /* Lv.6 이상 14% 확률 🎰 무지개 모험 룰렛 출현 */
      const needCnt = (eo ? 3 : 4) - (hitCross ? 1 : 0) - (hitGamb ? 1 : 0);
      ch = av.slice(0, Math.max(0, needCnt));
      if (hitGamb) ch.unshift(gamb);
      if (hitCross) ch.unshift(cross);
      if (eo) ch.unshift(evoCard(eo));
    }
  }
  if (S.dualWpn && S.mode === 'endless' && !forced) {   /* ✨ 2차 무기(반대 계열) 전용 카드: 전직 → 파츠 → 합체 */
    let sec = [];
    swapWpn();
    try {
      if (!S.job) sec = UPG.filter(u => u.jobPick && !!u.br === isBrushRun());
      else {
        const eo2 = evoOffer(), wsp = u => u.job || u.br || GUN_ONLY.has(u.id) || u.id === 'pencil' || /^(sg|rf|tw|ar)/.test(u.id);
        const av2 = cardPool().filter(c => wsp(c) && !(SUB_IDS.includes(c.id) && c.id !== 'pencil')); shuffle(av2);
        sec = av2.slice(0, 2); if (eo2) sec.unshift(evoCard(eo2));
      }
    } finally { swapWpn(); }
    sec = sec.slice(0, 2).map(u => Object.create(u, { _sec: { value: true } }));
    if (sec.length) { ch = (ch || []).filter(c => !c._sec).slice(0, Math.max(1, 4 - sec.length)).concat(sec); shuffle(ch); }
  }
  if (!ch || !ch.length) {
    ch = [
      { id: 'infDmg', max: 999, emoji: '🌈', name: ({ ko: '무지개 한계돌파', jp: '虹の限界突破', en: 'Rainbow Limit Break' })[OPT.lang] || '무지개 한계돌파', d: l => `모든 무기 채색 공격력 +5% 영구 중첩 (현재 +${l * 5}% → +${(l + 1) * 5}%)` },
      { id: 'infFire', max: 999, emoji: '⚡', name: ({ ko: '초고압 한계돌파', jp: '超高圧限界突破', en: 'Overdrive Limit Break' })[OPT.lang] || '초고압 한계돌파', d: l => `연사 & 재장전 속도 +4% 영구 중첩 (현재 +${l * 4}% → +${(l + 1) * 4}%)` },
      { id: 'infBless', max: 999, emoji: '💖', name: ({ ko: '포근한 하트 축복', jp: 'ぽかぽかハートの祝福', en: 'Cozy Heart Blessing' })[OPT.lang] || '포근한 하트 축복', d: () => `체력 1칸 회복 + 비눗방울 보호막 1회 생성 + 근접 적 살짝 밀쳐내기` }
    ];
    if (S.mode === 'endless') ch = ch.filter(c => c.id === 'infBless');   /* 무한 페이즈: 풀업 후엔 체력 회복 + 보호막 카드만 반복 */
  }
  if (!document.getElementById('abc-lvlup-comic')) {
    const st = document.createElement('style'); st.id = 'abc-lvlup-comic';
    st.textContent = `
      @keyframes luBgRise {
        0% { transform: translateY(100%); opacity: 0.5; }
        100% { transform: translateY(0%); opacity: 1; }
      }
      @keyframes luTitleDrop {
        0% { opacity: 0; transform: translateY(-130px) scale(0.72) rotate(-5deg); }
        62% { opacity: 1; transform: translateY(10px) scale(1.05) rotate(0.5deg); }
        82% { transform: translateY(-4px) scale(0.98) rotate(-0.3deg); }
        100% { opacity: 1; transform: translateY(0) scale(1) rotate(0deg); }
      }
      /* 아랫변(bottom)은 흔들림 없이 고정, 윗부분만 젤리처럼 출렁이는 관성 반동 */
      @keyframes luCardJellyFly {
        0%   { opacity: 0; transform: translateX(380px) skewX(-12deg) rotate(var(--tilt, -0.8deg)); }
        52%  { opacity: 1; transform: translateX(-8px) skewX(11deg) scaleY(0.95) rotate(var(--tilt, -0.8deg)); }
        70%  { transform: translateX(3px) skewX(-6.5deg) scaleY(1.03) rotate(var(--tilt, -0.8deg)); }
        85%  { transform: translateX(-1px) skewX(3deg) scaleY(0.99) rotate(var(--tilt, -0.8deg)); }
        94%  { transform: translateX(0px) skewX(-1.2deg) scaleY(1.005) rotate(var(--tilt, -0.8deg)); }
        100% { opacity: 1; transform: translateX(0px) skewX(0deg) scaleY(1) rotate(var(--tilt, -0.8deg)); }
      }
      @keyframes luCardPicked {
        0%   { transform: scale(0.95) rotate(0deg); filter: brightness(1.0); }
        38%  { transform: scale(1.09) rotate(0deg); filter: brightness(1.28) drop-shadow(0 0 16px #ffe066); }
        72%  { transform: scale(1.04) rotate(0deg); filter: brightness(1.15) drop-shadow(0 0 12px #ff85b3); }
        100% { transform: scale(1.06) rotate(0deg); opacity: 0; filter: brightness(1.3); }
      }
      @keyframes luCardDismiss {
        0%   { opacity: 1; transform: translateX(0) scale(1); }
        100% { opacity: 0; transform: translateX(120px) scale(0.92); filter: grayscale(0.4); }
      }
      @keyframes luSweepShine {
        0%   { left: -60%; opacity: 0; }
        25%  { opacity: 1; }
        100% { left: 140%; opacity: 0; }
      }
      @keyframes luSparkPop {
        0%   { opacity: 1; transform: translate(0, 0) scale(0.4) rotate(0deg); }
        70%  { opacity: 1; }
        100% { opacity: 0; transform: translate(var(--dx), var(--dy)) scale(1.15) rotate(160deg); }
      }
      .lu-stage-bg {
        position: absolute; inset: 0; pointer-events: none; z-index: 0;
        background-size: cover; background-position: center;
        animation: luBgRise 0.44s cubic-bezier(.16, .92, .32, 1) forwards;
        transition: opacity 0.25s ease-out;
      }
      .lu-stage-bg::after {
        content: ''; position: absolute; inset: 0;
        background: rgba(24, 16, 40, 0.16);
      }
      .lu-comic-wrap {
        position: relative; z-index: 2;
        width: 348px !important; max-height: 632px !important;
        background: none !important; border: none !important; box-shadow: none !important;
        overflow: visible !important; padding: 4px 2px !important; box-sizing: border-box !important;
      }
      .lu-banner-box {
        position: relative; width: 336px; height: 112px; margin: 0 auto 4px;
        display: flex; align-items: center; justify-content: center;
        animation: luTitleDrop 0.52s cubic-bezier(.22, 1.35, .45, 1) 0.36s backwards;
        transition: opacity 0.22s, transform 0.22s;
      }
      .lu-banner-box img {
        width: 100%; height: 100%; object-fit: contain;
        filter: drop-shadow(0 4px 8px rgba(24,18,38,0.45));
      }
      .lu-lv-pill {
        position: absolute; left: 16px; bottom: 6px;
        padding: 2px 9px; border-radius: 9px;
        background: #ff5ca8; border: 2.5px solid #181226;
        box-shadow: 2px 2px 0 #181226;
        font-size: 12px; font-weight: 900; color: #fff9db;
      }
      .lu-art-card {
        position: relative !important;
        display: block !important;
        width: 342px !important; height: 112px !important; min-height: 112px !important;
        margin: 5px auto !important; padding: 0 !important;
        background-color: transparent !important;
        background-size: 100% 100% !important; background-repeat: no-repeat !important;
        border: none !important; box-shadow: none !important;
        box-sizing: border-box !important; cursor: pointer !important;
        transform-origin: 50% 100% !important;
        animation: luCardJellyFly 0.68s cubic-bezier(.22, 1.15, .36, 1) backwards;
        overflow: visible !important;
      }
      .lu-art-card.evo {
        filter: drop-shadow(0 0 10px rgba(255, 224, 102, 0.95));
      }
      .lu-art-card.lu-picked {
        z-index: 10 !important;
        transform-origin: 50% 50% !important;
        animation: luCardPicked 0.38s cubic-bezier(.2, 1.35, .4, 1) forwards !important;
      }
      .lu-art-card.lu-not-picked {
        animation: luCardDismiss 0.28s ease-in forwards !important;
      }
      .lu-shine-bar {
        position: absolute; top: 6px; bottom: 6px; width: 44%;
        background: linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.88), rgba(255,255,255,0));
        transform: skewX(-22deg); pointer-events: none; z-index: 6;
        animation: luSweepShine 0.34s ease-out forwards;
      }
      .lu-spark {
        position: absolute; pointer-events: none; z-index: 12;
        font-size: 15px; line-height: 1;
        text-shadow: 0 0 4px #fff, 1px 1px 0 #181226;
        animation: luSparkPop 0.38s cubic-bezier(.16, .9, .3, 1) forwards;
      }
      .lu-art-ic {
        position: absolute; left: 22px; top: 28px; width: 64px; height: 64px;
        display: flex; align-items: center; justify-content: center;
        font-size: 32px; pointer-events: none;
      }
      .lu-art-tx {
        position: absolute; left: 98px; top: 20px; width: 224px; height: 68px;
        display: flex; flex-direction: column; justify-content: flex-start;
        text-align: left; overflow: hidden; pointer-events: none;
      }
      .lu-head-row {
        display: flex; align-items: center; justify-content: space-between; gap: 4px;
        width: 100%; margin-bottom: 2px;
      }
      .lu-ctitle {
        flex: 1; min-width: 0;
        font-size: 12.5px !important; font-weight: 900 !important; color: #ffffff !important;
        line-height: 1.15 !important; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        text-shadow:
          -1.4px -1.4px 0 #181226, 1.4px -1.4px 0 #181226, -1.4px 1.4px 0 #181226, 1.4px 1.4px 0 #181226,
          1.5px 2px 0 #181226 !important;
      }
      .lu-cdesc {
        font-size: 9.5px; font-weight: bold; line-height: 1.22; color: #181226;
        word-break: keep-all;
        display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;
      }
      .lu-art-sel {
        position: absolute; right: 18px; bottom: 7px; width: 66px; height: 22px;
        display: flex; align-items: center; justify-content: center;
        font-size: 10.5px; font-weight: 900; color: #ffffff; pointer-events: none;
        text-shadow: -1.2px -1.2px 0 #181226, 1.2px -1.2px 0 #181226, -1.2px 1.2px 0 #181226, 1.2px 1.2px 0 #181226;
      }
      .lu-lv-tag {
        flex-shrink: 0; padding: 1px 5px; border-radius: 5px;
        background: #181226; color: #ffe066; font-size: 8.5px; font-weight: bold;
        line-height: 1.2; text-shadow: none !important;
      }
    `;
    document.head.appendChild(st);
  }
  // 1) 레벨업 배경 일러스트 자체가 12x21 둥근 도트 물결로 촤라락 퍼지며 등장
  const bgWipe = el('div', 'abc-dot-wipe');
  bgWipe.style.zIndex = '0';
  const bgUrl = A.ui.bg_levelup_comic ? `url(${A.ui.bg_levelup_comic.src})` : '';
  const frag = document.createDocumentFragment();
  for (let r = 0; r < 21; r++) {
    for (let c = 0; c < 12; c++) {
      const dot = document.createElement('i');
      dot.style.transitionDelay = ((r + c) * 9) + 'ms';
      dot.style.boxShadow = 'none';
      if (bgUrl) {
        dot.style.backgroundImage = bgUrl;
        dot.style.backgroundSize = '1200% 2100%';
        dot.style.backgroundPosition = `${(c / 11) * 100}% ${(r / 20) * 100}%`;
      } else {
        dot.style.background = '#f276ac';
      }
      frag.appendChild(dot);
    }
  }
  bgWipe.appendChild(frag);
  const p = panel('', false);
  p.classList.add('lu-comic-wrap');

  // 2) 2박자(0.36s): 위에서 아래로 쾅! 내려오는 LEVEL UP! + 만세 토낑이 배너
  const head = el('div', 'lu-banner-box');
  if (A.ui.banner_levelup_comic) {
    const bImg = new Image(); bImg.src = U(A.ui.banner_levelup_comic);
    head.appendChild(bImg);
  } else {
    head.innerHTML = `<div style="font-size:22px;font-weight:900;color:#fff;text-shadow:2px 2px 0 #181226">LEVEL UP!</div>`;
  }
  head.appendChild(el('div', 'lu-lv-pill', `Lv.${S.lvl}`));
  p.appendChild(head);

  // 3) 3박자(0.74s부터 0.11s 간격): 오른쪽에서 날아와 아랫변 고정·윗부분 젤리 반동으로 정돈되는 4색 코믹 카드
  const tilts = ['-1.1deg', '0.9deg', '-0.8deg', '1.0deg'];
  const selLabel = ({ ko: '선택', jp: '選択', en: 'Select' })[OPT.lang] || '선택';
  const doneLabel = ({ ko: '✨ 완료!', jp: '✨ 決定!', en: '✨ OK!' })[OPT.lang] || '✨ 완료!';
  const cards = A.ui.comic_cards || [];
  const cardEls = [];
  let picking = false;

  ch.forEach((u, idx) => {
    const lv = S.up[u.id] | 0;
    const isEvo = !!u.evoKey;
    const cardCv = cards[idx % Math.max(1, cards.length)];
    const c = el('div', 'card lu-art-card' + (isEvo ? ' evo' : ''));
    c.style.setProperty('--tilt', tilts[idx % 4]);
    c.style.animationDelay = (0.74 + idx * 0.11) + 's';
    if (cardCv) {
      c.style.backgroundImage = `url(${U(cardCv)})`;
    } else {
      c.style.background = ['#8ce99a', '#e8b878', '#74c0fc', '#ff85b3'][idx % 4];
      c.style.border = '3px solid #181226';
      c.style.borderRadius = '10px';
    }

    const ic = el('div', 'lu-art-ic');
    const ic9 = upgIconCanvas(u), src = ic9 ? U(ic9) : (u.icon && (u.icon === 'gun' ? U(A.wpn.gun) : U(A.upg[u.icon])));
    if (src) {
      const i = new Image(); i.src = src;
      i.style.cssText = 'width:44px;height:44px;object-fit:contain;filter:drop-shadow(2px 2px 0 rgba(24,18,38,0.45));';
      ic.appendChild(i);
    } else {
      ic.textContent = u.emoji || upgEmoji(u) || (u.icon === 'pencil' ? '✏️' : u.icon === 'spray' ? '💨' : '🔫');
    }

    const tagTxt = isEvo ? '✨ EVO' : (lv ? `Lv.${lv}→${lv + 1}` : L().newTag);
    const tx = el('div', 'lu-art-tx', `
      <div class="lu-head-row">
        <span class="lu-ctitle">${u.name}</span>
        <span class="lu-lv-tag">${tagTxt}</span>
      </div>
      <div class="lu-cdesc">${u.d(lv)}</div>
    `);

    const selBtn = el('div', 'lu-art-sel', selLabel);

    c.append(ic, tx, selBtn);
    cardEls.push(c);

    c.addEventListener('click', () => {
      if (picking) return;
      picking = true;
      sfx('pick'); vib(25);
      selBtn.textContent = doneLabel;

      // 선택한 카드: 확대 펀치 + 빛 스캔 + 별빛 스파크 14개 분사
      c.classList.add('lu-picked');
      c.appendChild(el('div', 'lu-shine-bar'));
      const sparks = ['✨', '⭐', '💖', '🌟'];
      for (let k = 0; k < 14; k++) {
        const sp = el('span', 'lu-spark', sparks[k % 4]);
        const sx = 24 + (k * 23) % 290, sy = 16 + (k * 37) % 78;
        const ang = (k / 14) * TAU, dist = 34 + (k % 3) * 16;
        sp.style.left = sx + 'px'; sp.style.top = sy + 'px';
        sp.style.setProperty('--dx', Math.round(Math.cos(ang) * dist) + 'px');
        sp.style.setProperty('--dy', Math.round(Math.sin(ang) * dist) + 'px');
        c.appendChild(sp);
      }

      // 미선택 카드 퇴장 후 레벨업 배경 자체가 둥근 도트로 촤라락 오므라들며 전투 화면 복귀
      cardEls.forEach(other => { if (other !== c) other.classList.add('lu-not-picked'); });
      setTimeout(() => {
        p.style.opacity = '0';
        bgWipe.classList.remove('full');
        setTimeout(() => {
          if (u._sec) { swapWpn(); S._sw = true; }   /* 2차 무기 카드: 2차 슬롯 문맥에서 적용 후 applyUp/applyEvo 끝에서 원복 */
          if (u.evoKey) applyEvo(u.evoKey); else applyUp(u.id);
        }, 460);
      }, 220);
    });

    p.appendChild(c);
  });

  p.style.transition = 'opacity 0.22s ease-out';
  openPop(bgWipe, p);
  requestAnimationFrame(() => requestAnimationFrame(() => bgWipe.classList.add('full')));
}

const PRE_IDS = ['preBrushDmg', 'preBrushSpd', 'heart', 'boots', 'magnet', 'sun', 'music', 'expUp', 'earlyMag', 'flashlight', 'palette', 'macaron', 'cape', 'preReload', 'preFire'];
function preJobSum() { let n = 0; for (const i of PRE_IDS) n += S.up[i] | 0; return n; }
function applyUp(id) {
  const prevTitle = weaponTitle();
  S.up[id] = (S.up[id] | 0) + 1;
  if (id === 'beginnerLuck') { S.pend--; closePop(); openBeginnerLuckSlot(); return; }   /* 🍀 슬롯 룰렛: 완료 버튼에서 남은 pend 처리 */
  if (id === 'gambleRoulette') { S.pend--; closePop(); openGambleRouletteSlot(); return; }   /* 🎰 0~+3 실패 포함 모험 룰렛 */
  if (id === 'crossUpgrade') { S.pend--; closePop(); openCrossSkillPicker(); return; }   /* 🌟 교차 기본강화 선택 팝업 */
  if (id === 'jobTwin') S.job = 'twin'; else if (id === 'jobArrow') { S.job = 'arrow'; S.br.pull = 0; } else if (id === 'jobShotgun') S.job = 'shotgun'; else if (id === 'jobRifle') { S.job = 'rifle'; S.ammo = atlAmmoMax(); S.reload = 0; } else if (id === 'rfB') { S.ammo = atlAmmoMax(); S.reload = 0; }
  if (id === 'jobShotgun' || id === 'jobRifle') {   /* 기초 훈련 카드 흡수: 전직 직업에 따라 전용 업글 Lv.1 또는 영구 +10% */
    const sg = id === 'jobShotgun', pr = S.up.preReload | 0, pf = S.up.preFire | 0;
    if (pr) { S.up.preReload = 0; if (sg) S.up.sgReload = Math.max(1, S.up.sgReload | 0); else S.up.permReload = 1; }
    if (pf) { S.up.preFire = 0; if (!sg) S.up.rfRate = Math.max(1, S.up.rfRate | 0); else S.up.permFire = 1; }
  }
  if (id === 'heart') { S.hpMax = Math.min(7 + atlHpBonus(), 3 + S.up.heart + (S.cafe === 'tea' ? 1 : 0) + atlHpBonus()); S.hp = Math.min(S.hpMax, S.hp + 1); if (S.up.heart === 1) S.bandCd = 25; }
  if (id === 'infBless') {
    S.hp = Math.min(S.hpMax, S.hp + 1); S.shield = 1; sfx('heal'); burst(S.px, S.py, 12, false);
    S.ps.push({ x: S.px, y: S.py, vx: 0, vy: 0, l: 0.4, m: 0.4, c: '#ffb3d9', s: 120, k: 'ring' });
    for (const e of S.en) { if (e.dead || e.boss) continue; const dx = e.x - S.px, dy = e.y - S.py, d = Math.hypot(dx, dy) || 1; if (d < 120 + e.r) { e.kx += dx / d * 200; e.ky += dy / d * 200; } }
  }
  const nextTitle = weaponTitle();
  S.pend--; closePop();
  // 특수 파츠 합체로 무기 이름이 진화했으면 화면 중앙 축하 배너 + 무지개 충격파!
  if (nextTitle !== prevTitle && /^(sg|rf|tw|ar)[ABCD]$/.test(id)) {
    S.bomb = 0.7; S.flash = 0.35; sfx('rescue');
    showPlaceBanner('✨ ' + nextTitle);
  }
  if (S._sw) { swapWpn(); S._sw = false; }
  if (S.pend > 0) openLevelUp(); else backToPlay();
}

function openEquipStatusPopup() {
  if (!S || (state !== 'play' && state !== 'paused')) return;
  state = 'paused'; joy.on = false;
  const st = stat(), p = panel('🎒 현재 무기 & 조합 정보', true, 'bg-battle');
  p.style.cssText += 'width:342px!important;max-height:580px!important;overflow-y:auto!important;padding:16px 14px 14px!important;text-align:left!important;box-sizing:border-box!important;';
  const h2 = p.querySelector('h2');
  if (h2) h2.style.cssText += 'display:block!important;width:fit-content!important;margin:0 auto 10px!important;text-align:center!important;';

  const critPct = Math.round((TUNE.critRate || 0) + 3 * atlP('luck') + (S.cafe === 'cake' ? 10 : 0) + (S.moving ? 5 * (S.up.boots | 0) : 0));
  const headBox = el('div', '', `
    <div style="font-size:13px;font-weight:bold;color:#c23b75;margin-bottom:4px;text-align:center">${weaponTitle()}</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:3px;font-size:10.5px;color:#4a2c18">
      <div>🔫 탄창: <b>${S.ammo ?? atlAmmoMax()}/${atlAmmoMax()}발</b></div>
      <div>💥 공격력: <b>${st.dmg.toFixed(2)}배</b></div>
      <div>⚡ 연사간격: <b>${st.fi.toFixed(2)}초</b></div>
      <div>🍀 치명/이속: <b>${critPct}% / ${Math.round(st.spd)}</b></div>
    </div>
  `);
  headBox.style.cssText = 'background:#fff4e6;border:2px solid #d49b35;border-radius:10px;padding:7px 8px;margin-bottom:6px;';
  p.appendChild(headBox);

  const tabRow = el('div', '');
  tabRow.style.cssText = 'display:flex;gap:4px;margin-bottom:6px;';
  const body = el('div', '');
  body.style.cssText = 'height:248px;overflow-y:auto;padding-right:2px;';

  const tabs = [
    ['parts', '🧩 파츠·전용'],
    ['combo', '✨ 합체도감'],
    ['subs', '🎀 보조·서포트']
  ];
  const btns = {};

  function renderTab(key) {
    Object.entries(btns).forEach(([k, b]) => {
      const act = k === key;
      b.style.background = act ? '#ff6fa5' : '#ffe6f0';
      b.style.color = act ? '#fff' : '#63391d';
      b.style.borderColor = act ? '#c23b75' : '#d4a359';
    });
    body.innerHTML = '';

    if (key === 'parts') {
      if (!S.job) {
        body.appendChild(el('div', '', '<div style="font-size:11px;color:#7a5846;padding:14px 10px;background:#fffdf9;border:2px dashed #b5947a;border-radius:10px;text-align:center;line-height:1.45">🔒 아직 전직 전입니다!<br><b>Lv.5 달성 시</b> [🫧 산탄 버블] 또는 [🎯 라이플 버블]을 선택하면<br>전용 업그레이드와 4대 특수 파츠가 해금됩니다.</div>'));
        return;
      }
      const pre = JPRE();
      body.appendChild(el('div', '', '<div style="font-size:11px;font-weight:bold;color:#4a2c18;margin-bottom:4px">◆ 4대 특수 파츠 (최대 Lv.3)</div>'));
      ['A', 'B', 'C', 'D'].forEach(ch => {
        const uid = pre + ch, u = UPG.find(x => x.id === uid), lv = S.up[uid] | 0;
        const card = el('div', '', `
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:2px">
            <b style="font-size:11px;color:${lv ? '#c23b75' : '#8c7a6b'}">[${ch}] ${u ? u.name : uid}</b>
            <span style="font-size:10px;font-weight:bold;color:${lv ? '#e04885' : '#99887a'}">${lv ? 'Lv.' + lv + ' / 3' : '미획득'}</span>
          </div>
          <div style="font-size:10px;color:${lv ? '#4a2c18' : '#99887a'};line-height:1.25;word-break:keep-all">${u ? u.d(Math.max(0, lv - 1)) : ''}</div>
        `);
        card.style.cssText = `padding:5px 7px;margin-bottom:4px;border-radius:8px;background:${lv ? '#fff0f7' : 'rgba(255,255,255,0.6)'};border:1.5px solid ${lv ? '#ff6fa5' : '#d5c7bc'};`;
        body.appendChild(card);
      });

      const baseIds = [...({ shotgun: ['sgKnock', 'sgCount', 'sgReload', 'sgRange'], rifle: ['rfRate', 'rfSpeed', 'rfTurn', 'rfRange'], twin: ['twCombo', 'twRate', 'twSize', 'twRange'], arrow: ['arRate', 'arSpeed', 'arRange', 'arCrit'] })[S.job], ...(S.crossSkill ? [S.crossSkill] : [])];
      body.appendChild(el('div', '', '<div style="font-size:11px;font-weight:bold;color:#4a2c18;margin:6px 0 4px">◆ 전용 기본 업그레이드 (최대 Lv.4)</div>'));
      const grid = el('div', '');
      grid.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:4px;';
      baseIds.forEach(bid => {
        const u = UPG.find(x => x.id === bid), lv = S.up[bid] | 0;
        const cell = el('div', '', `<b>${u ? u.name : bid}</b><br><span style="color:${lv ? '#e04885' : '#99887a'}">${lv ? 'Lv.' + lv + ' / 4' : '미적용'}</span>`);
        cell.style.cssText = `font-size:10px;padding:4px 6px;border-radius:6px;background:${lv ? '#eef8ff' : '#f5f1ec'};border:1.5px solid ${lv ? '#7ab8e6' : '#d5c7bc'};color:#6e4f3a;`;
        grid.appendChild(cell);
      });
      body.appendChild(grid);
    }

    if (key === 'combo') {
      if (!S.job) {
        body.appendChild(el('div', '', '<div style="font-size:11px;color:#7a5846;padding:14px 10px;background:#fffdf9;border:2px dashed #b5947a;border-radius:10px;text-align:center">🔒 <b>Lv.5 전직 후</b> 11가지 합체 무기 레시피가 표시됩니다!</div>'));
        return;
      }
      const pre = JPRE();
      const pLabel = ({ shotgun: { A: '왕방울', B: '통통방울', C: '연사산탄', D: '비눗방울감옥' }, rifle: { A: '관통', B: '대용량탄창', C: '튕김도탄', D: '고정사격' }, twin: { A: '로즈 수채화', B: '레몬 스파크', C: '숲바람', D: '포도빛' }, arrow: { A: '꽃잎 다발', B: '별빛 유도', C: '수정 관통', D: '섬광 직선' } })[S.job];
      const recipes = JT()[pre];
      for (const [combo, title] of Object.entries(recipes)) {
        const chars = Array.from(combo);
        const have = chars.every(ch => (S.up[pre + ch] | 0) > 0), eq = S.evo === combo, ok = eq, can = have && !eq, T_ = JT();
        const needTxt = chars.map(ch => `${ch}(${pLabel[ch]})`).join(' + ');
        const row = el('div', '', `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:4px">
            <b style="font-size:11px;color:${eq ? '#b35900' : can ? '#c2410c' : '#7a6a5d'}">${title}</b>
            <span style="font-size:9.5px;font-weight:bold;text-align:right;color:${eq ? '#d9480f' : can ? '#e8590c' : '#99887a'}">${eq ? T_.evoOn : can ? T_.evoCan : T_.evoNo}</span>
          </div>
          <div style="font-size:9.5px;color:${have ? '#5c3a21' : '#99887a'};margin-top:2px">${T_.evoNeed}: ${needTxt}</div>
        `);
        row.style.cssText = `padding:5px 7px;margin-bottom:4px;border-radius:7px;background:${eq ? '#fff8cc' : can ? '#fff1e0' : 'rgba(255,255,255,0.55)'};border:${eq ? '2.5px' : '1.5px'} solid ${eq ? '#f08c00' : can ? '#ffa94d' : '#d5c7bc'};${eq ? 'box-shadow:0 0 8px #ffd34d;' : ''}`;
        body.appendChild(row);
      }
    }

    if (key === 'subs') {
      const subCnt = SUB_IDS.filter(i => (S.up[i] | 0) > 0).length;
      body.appendChild(el('div', '', `<div style="font-size:11px;font-weight:bold;color:#4a2c18;margin-bottom:4px">◆ 보조무기 슬롯 (${subCnt} / ${SUB_CAP}칸 장착중)</div>`));
      SUB_IDS.forEach(sid => {
        const u = UPG.find(x => x.id === sid), lv = S.up[sid] | 0;
        const row = el('div', '', `<div style="display:flex;justify-content:space-between"><b>${u.name}</b><span style="color:${lv ? '#e04885' : '#99887a'}">${lv ? 'Lv.' + lv + ' / ' + u.max : '미장착'}</span></div><div style="font-size:9.5px;color:#5a3f26;margin-top:2px;word-break:keep-all">${u.d(Math.max(0, lv - 1))}</div>`);
        row.style.cssText = `font-size:10.5px;padding:5px 7px;margin-bottom:4px;border-radius:7px;background:${lv ? '#eef8ff' : '#f5f1ec'};border:1.5px solid ${lv ? '#7ab8e6' : '#d5c7bc'};color:${lv ? '#1d4e78' : '#8c7a6b'};`;
        body.appendChild(row);
      });

      body.appendChild(el('div', '', '<div style="font-size:11px;font-weight:bold;color:#4a2c18;margin:6px 0 4px">◆ 동화풍 서포트 패시브</div>'));
      ['heart', 'boots', 'magnet', 'sun', 'music', 'expUp', 'earlyMag', 'flashlight', 'palette', 'macaron', 'cape', ...(isBrushRun() ? ['preBrushDmg', 'preBrushSpd'] : ['preReload', 'preFire'])].forEach(pid => {
        const u = UPG.find(x => x.id === pid), lv = S.up[pid] | 0;
        const row = el('div', '', `<div style="display:flex;justify-content:space-between"><b>${u.name}</b><span style="color:${lv ? '#2b8a3e' : '#99887a'}">${lv ? 'Lv.' + lv + ' / ' + u.max : '미적용'}</span></div><div style="font-size:9.5px;color:#5a3f26;margin-top:2px;word-break:keep-all">${u.d(Math.max(0, lv - 1))}</div>`);
        row.style.cssText = `font-size:10.5px;padding:5px 7px;margin-bottom:4px;border-radius:7px;background:${lv ? '#ebfbee' : '#f5f1ec'};border:1.5px solid ${lv ? '#69db7c' : '#d5c7bc'};color:${lv ? '#2b8a3e' : '#8c7a6b'};`;
        body.appendChild(row);
      });
    }
  }

  tabs.forEach(([key, label]) => {
    const b = el('button', '', label);
    b.style.cssText = 'flex:1;padding:5px 2px;border-radius:8px;border:2px solid #d4a359;font-family:inherit;font-size:10.5px;font-weight:bold;cursor:pointer;';
    b.onclick = () => { sfx('click'); renderTab(key); };
    btns[key] = b;
    tabRow.appendChild(b);
  });

  p.append(tabRow, body);
  const r = el('div', 'row');
  r.style.marginTop = '6px';
  r.append(kc('resume', 120, resumeGame));
  p.appendChild(r);

  renderTab('parts');
  openPop(p);
}

/* ---- 결과 ---- */
function resultComicCSS() {
  if (document.getElementById('abc-result-comic')) return;
  const st = document.createElement('style'); st.id = 'abc-result-comic';
  st.textContent = `
    @keyframes rsPanelPop { 0%{opacity:0;transform:translate(-50%,-50%) scale(.3) rotate(-7deg)} 55%{opacity:1;transform:translate(-50%,-50%) scale(1.09) rotate(1.6deg)} 75%{transform:translate(-50%,-50%) scale(.96) rotate(-.7deg)} 90%{transform:translate(-50%,-50%) scale(1.02) rotate(.2deg)} 100%{opacity:1;transform:translate(-50%,-50%) scale(1) rotate(0)} }
    @keyframes rsBounceIn { 0%{opacity:0;transform:translateY(46px) scale(.5) rotate(var(--rt,0deg))} 55%{opacity:1;transform:translateY(-9px) scale(1.12) rotate(var(--rt,0deg))} 75%{transform:translateY(3px) scale(.96) rotate(var(--rt,0deg))} 100%{opacity:1;transform:translateY(0) scale(1) rotate(var(--rt,0deg))} }
    @keyframes rsBanner { 0%{opacity:0;transform:translateY(-70px) scale(.55) rotate(-6deg)} 60%{opacity:1;transform:translateY(8px) scale(1.07) rotate(1deg)} 80%{transform:translateY(-3px) scale(.98)} 100%{opacity:1;transform:none} }
    @keyframes rsDots { from{background-position:0 0} to{background-position:12px 12px} }
    .panel.res-comic{background:#fff6dc;background-image:radial-gradient(rgba(24,18,38,.13) 1.6px,transparent 1.8px);background-size:12px 12px;animation:rsPanelPop .62s cubic-bezier(.2,.9,.3,1) both,rsDots 1.6s linear infinite;
      border:5px solid #181226;border-radius:18px;box-shadow:7px 8px 0 #181226,inset 0 0 0 3px #fff;padding:20px 14px 16px;width:312px}
    .panel.res-comic.clear{background-color:#fff3b8}
    .panel.res-comic.fail{background-color:#e4def5}
    .res-comic .banner{width:92%;filter:drop-shadow(3px 0 0 #181226) drop-shadow(-3px 0 0 #181226) drop-shadow(0 3px 0 #181226) drop-shadow(0 -3px 0 #181226) drop-shadow(4px 6px 0 #181226);animation:rsBanner .7s .12s cubic-bezier(.2,.9,.3,1) both}
    .res-comic .bigtxt{display:inline-block;padding:4px 18px;border:4px solid #181226;border-radius:12px;background:#ffd84d;color:#181226;box-shadow:4px 5px 0 #181226;animation:rsBanner .7s .12s both}
    .res-comic .rs-stats{display:flex;gap:8px;justify-content:center;margin:12px 0 14px}
    .res-comic .rs-chip{flex:1;min-width:0;padding:8px 4px 7px;border:4px solid #181226;border-radius:12px;background:#fff;box-shadow:4px 5px 0 #181226;text-align:center;opacity:0;animation:rsBounceIn .55s cubic-bezier(.2,.9,.3,1) both;color:#181226}
    .res-comic .rs-chip:nth-child(1){--rt:-2deg;background:#ffe3ee;animation-delay:.38s}
    .res-comic .rs-chip:nth-child(2){--rt:1.5deg;background:#dff3ff;animation-delay:.5s}
    .res-comic .rs-chip:nth-child(3){--rt:-1deg;background:#e4ffd9;animation-delay:.62s}
    .res-comic .rs-chip small{display:block;font-size:10px;line-height:1.2;letter-spacing:.5px;opacity:.78;word-break:keep-all;min-height:12px}
    .res-comic .rs-chip b{display:block;font-size:20px;font-weight:normal;line-height:1.15;margin-top:2px;text-shadow:1px 1px 0 #fff}
    .res-comic .rs-line{margin:12px 6px 14px;padding:8px 10px;border:4px solid #181226;border-radius:12px;background:#fff;box-shadow:4px 5px 0 #181226;font-size:14px;color:#181226;animation:rsBounceIn .55s .4s cubic-bezier(.2,.9,.3,1) both}
    .res-comic .row{gap:14px;margin:6px 0 2px}
    .res-comic .kc{opacity:0;animation:rsBounceIn .55s cubic-bezier(.2,.9,.3,1) both;filter:drop-shadow(2px 0 0 #181226) drop-shadow(-2px 0 0 #181226) drop-shadow(0 2px 0 #181226) drop-shadow(0 -2px 0 #181226) drop-shadow(3px 5px 0 #181226);transition:transform .09s cubic-bezier(.3,1.7,.5,1)}
    .res-comic .row .kc:nth-child(1){--rt:-2deg;animation-delay:.8s}
    .res-comic .row .kc:nth-child(2){--rt:2deg;animation-delay:.92s}
    .res-comic .kc:active{animation:none;opacity:1;transform:translate(3px,4px) scale(.96);filter:drop-shadow(2px 0 0 #181226) drop-shadow(-2px 0 0 #181226) drop-shadow(0 2px 0 #181226) drop-shadow(0 -2px 0 #181226) drop-shadow(0 0 0 #181226)}
    .res-comic .fbtn{border:4px solid #181226;border-radius:12px;background:#ff8fbd;color:#181226;text-shadow:1px 1px 0 #fff;box-shadow:4px 5px 0 #181226;font-size:17px;padding:8px 18px}
    .res-comic .fbtn:active{box-shadow:1px 1px 0 #181226}
  `;
  document.head.appendChild(st);
}
function clearDefenseUI() { showWarn(false); const fb = document.getElementById('forest-btns'); if (fb) fb.remove(); }
function showResult() {
  clearDefenseUI(); state = 'result'; const clear = S.over === 'clear'; sfx(clear ? 'clear' : 'fail');
  const dmode = !!(S.mode && S.mode !== 'story');
  if (dmode && S.over === 'fail' && !S.modeDust) {   /* 무한 페이즈/숲길: 최고 기록 갱신 + 마법가루 보상 */
    const key = S.mode === 'forest' ? 'bestForestWave' : 'bestEndlessPhase';
    S.newBest = (S.phase || 1) > (ABC_SAVE[key] || 0); ABC_SAVE[key] = Math.max(ABC_SAVE[key] || 0, S.phase || 1);
    S.modeDust = Math.max(100, Math.round((S.kills || 0) * 1.0 + (S.phase || 1) * 50));
    ABC_SAVE.magicDust = (ABC_SAVE.magicDust || 0) + S.modeDust; saveGame();
  }
  if (!dmode) { const rec = ABC_SAVE.stages[CUR_STAGE.id] || (ABC_SAVE.stages[CUR_STAGE.id] = { clear: false, clears: 0, best: 0 }); rec.best = Math.max(rec.best || 0, Math.floor(S.t)); saveGame(); }   // [추가] 최고 생존 기록 저장
  resultComicCSS();
  const p = panel(); p.classList.add('res-comic', clear ? 'clear' : 'fail'); const ban = clear ? A.ui.clear_painted : A.ui.fail_faded;
  if (ban) { const i = new Image(); i.src = U(ban); i.className = 'banner'; p.appendChild(i); }
  else p.appendChild(el('div', 'bigtxt', clear ? L().clearText : L().failText));
  const m = Math.floor(S.t / 60), s = Math.floor(S.t % 60);
  const stx = L().resStat(m, String(s).padStart(2, '0'), S.kills, S.lvl), parts = String(stx).split(' · ');
  if (parts.length === 3) {   // 통계 3칸(생존/정화/레벨)을 코믹 말풍선 박스로 분리 (표시 문구는 기존 resStat 그대로)
    const row = el('div', 'rs-stats');
    parts.forEach(t => { const i = t.lastIndexOf(' '), c = el('div', 'rs-chip'); c.appendChild(el('small', '', i > 0 ? t.slice(0, i) : '')); c.appendChild(el('b', '', i > 0 ? t.slice(i + 1) : t)); row.appendChild(c); });
    p.appendChild(row);
  } else p.appendChild(el('div', 'rs-line', stx));
if (dmode && S.modeDust > 0) {
  const lab = S.mode === 'forest' ? `🌲 도달 Wave ${S.phase}` : `♾️ 도달 Phase ${S.phase}`;
  const rChip = el('div', 'rs-line', `${lab}${S.newBest ? ' · 🏆 신기록!' : ''}`);
  rChip.style.cssText = 'margin:0 6px 8px;padding:6px 10px;background:#d0ebff;color:#181226;font-size:13.5px;font-weight:900;border:3.5px solid #181226;border-radius:12px;box-shadow:3px 4px 0 #181226;';
  p.appendChild(rChip);
  const dChip2 = el('div', 'rs-line', `✨ 마법가루 +${S.modeDust} 획득!`);
  dChip2.style.cssText = 'margin:0 6px 12px;padding:6px 10px;background:#fff3bf;color:#181226;font-size:13.5px;font-weight:900;border:3.5px solid #181226;border-radius:12px;box-shadow:3px 4px 0 #181226;';
  p.appendChild(dChip2);
}
if (clear && S.clearDust > 0) {
  const dChip = el('div', 'rs-line', `✨ 마법가루 <b>+${S.clearDust}</b> 획득!`);
  dChip.style.cssText = 'margin:0 6px 12px;padding:6px 10px;background:#fff3bf;color:#181226;font-size:13.5px;border:3.5px solid #181226;border-radius:12px;box-shadow:3px 4px 0 #181226;';
  p.appendChild(dChip);
}
const r = el('div', 'row'); r.append(kc('retry', 110, startBattle), kc('home', 110, goLobby)); p.appendChild(r);
  openPop(p);
}

/* ================================================================
 * 7. 전투 — 시뮬레이션
 * ================================================================ */
/* 🌲 숲길: 좌우 슬라이드 이동 (버튼/키보드 ←→ AD), 195px/s, 방어선 뒤 y=566 고정 */
/* ================= 🌲 숲길 디펜스 밸런스 테이블 (BENCHMARK_DATA 기준 · 헤드리스 시뮬레이션으로 보정) =================
 * w.*.iv     : 기준 발사 간격(초)           w.*.dps  : 기준 초기 DPS(탄창 무한·사거리 150px 기준 지속 피해)
 * w.*.fiMul / dmgMul : 위 기준에 맞추기 위한 숲길 전용 보정 계수(시뮬레이션 보정값)
 * range      : 숲길 사거리 배수              spread/falloff : 산탄 퍼짐·거리 감쇠
 * waves      : 웨이브별 몹 체력/속도 배수, 보스 체력 · 5웨이브 이후는 *Grow 로 외삽 */
const FOREST_BAL = {
  w: { plain: { iv: 0.24, dps: 4.6, fiMul: 0.576, dmgMul: 0.774 }, rifle: { iv: 0.24, dps: 4.6, fiMul: 1.754, dmgMul: 0.772 }, shotgun: { iv: 0.68, dps: 4.6, fiMul: 1.397, dmgMul: 1.326 }, arrow: { iv: 0.85, dps: 4.6, fiMul: 1.737, dmgMul: 1.191 } },
  range: { rifle: 1.50, shotgun: 2.35, arrow: 2.25 },
  spread: 1.20, falloff: [1.30, 0.70],
  waves: [{ hp: 0.85, spd: 0.56, boss: 210, den: 0.22 }, { hp: 1.05, spd: 0.59, boss: 270, den: 0.2 }, { hp: 1.30, spd: 0.62, boss: 340, den: 0.065 }, { hp: 1.60, spd: 0.65, boss: 430, den: 0.08 }],   /* den: 웨이브별 등장 밀도(스폰·매복·대군 배수, 보정값) */
  hpGrow: 1.23, spdGrow: 0.03, bossGrow: 1.26, denGrow: 1.08,
  fenceMax: 1000, rifleBasePierce: 2, biteClamp: [4, 10], reloadMul: 0.3, spawnT: 1.35, shootMinY: 34, expRateMul: 0.42
};
const fbWave = n => { const W_ = FOREST_BAL.waves, i = Math.max(1, n | 0), L_ = W_[W_.length - 1]; if (i <= W_.length) return W_[i - 1]; const k = i - W_.length; return { hp: L_.hp * Math.pow(FOREST_BAL.hpGrow, k), spd: L_.spd + FOREST_BAL.spdGrow * k, boss: Math.round(L_.boss * Math.pow(FOREST_BAL.bossGrow, k)), den: L_.den * Math.pow(FOREST_BAL.denGrow, k) }; };
const fbWpn = () => (S && S.mode === 'forest') ? (S.mainWpn === 'brush' ? 'arrow' : gJ() === 'shotgun' ? 'shotgun' : gJ() === 'rifle' ? 'rifle' : 'plain') : null;   /* plain: 전직 전 기본 총 = 라이플과 동일 기준 */
function forestMove(s, dt) {
  const dir = (keys.right - keys.left) + (s.fbR ? 1 : 0) - (s.fbL ? 1 : 0), d = clamp(dir, -1, 1);
  s.moving = d !== 0;
  s.px = clamp(s.px + d * 195 * dt, 48, W - 48); s.py = 566;
  s.pvx = d * 195; s.pvy = 0;
  s.face = 6; s.mvAng = -Math.PI / 2;
  if (d) s.walkT += dt * 1.6; else s.walkT += dt * .8;
}
const stat = () => { const r = stat0(); if (S && S.mode === 'forest') { const k = FOREST_BAL.w[fbWpn()]; if (k) { r.dmg *= k.dmgMul; r.fi *= k.fiMul; } if (S.forestCenterBuff) { r.dmg *= 1.25; r.fi /= 1.25; } } return r; };
const stat0 = () => {
  const a = atlStat(), sgLv = (S.sugarT > 0 ? (S.sugarStage | 0) : 0), base = Math.max(.06, (.52 - .07 * S.up.gun) / (TUNE.fireMul || 1)) * (S.rapidT > 0 ? .5 : 1);
  const fi = Math.max(.012, base / (1 + .04 * a.pump) / (1 + .12 * atlP('fire')) / (1 + .04 * (S.up.infFire | 0)) * (a.sg ? 1.15 : 1) / (a.rf ? 3.2 * (1 + .85 * (S.up.rfRate | 0)) : 1) / (S.musicT > 0 ? 1.25 + .1 * S.up.music : 1) / (1 + .15 * (S.up.preFire | 0)) / (1 + .1 * (S.up.permFire | 0)) / (1 + .14 * sgLv)
    / (1 + .08 * (S.up.sgReload | 0) + (a.sg ? .06 * (S.up.sgB | 0) : 0)) / (1 + .10 * (S.up.rfTurn | 0) + (a.rf ? .10 * (S.up.rfB | 0) : 0)) / (a.sg ? (1 + .85 * (S.up.rfRate | 0)) : 1)
    / (bJ() === 'twin' ? (1 + .06 * (S.up.twA | 0) + .06 * (S.up.twD | 0)) : 1) / (bJ() === 'arrow' ? (1 + .06 * (S.up.arCrit | 0) + .08 * (S.up.arA | 0) + .10 * (S.up.arD | 0)) : 1));   /* 교차 기본강화 포함 */
  return {
    dmg:  1.1 *(1 + .25 * S.up.gun) * (1 + .12 * (S.up.palette | 0)) * (1 + .15 * atlP('atk')) * (1 + .05 * (S.up.infDmg | 0)) * (1 + .10 * (S.up.preFire | 0)) * (1 + .06 * sgLv) * (1 + .07 * (S.up.sgKnock | 0) + (a.sg ? .08 * (S.up.sgD | 0) : 0)) * (a.rf ? (1 + .08 * (S.up.rfA | 0)) : 1) * (S.job === 'twin' ? (1 + .07 * (S.up.twRate | 0) + .08 * (S.up.twSize | 0) + .08 * (S.up.twC | 0)) : 1) * (S.job === 'arrow' ? (1 + .08 * (S.up.arCrit | 0) + .08 * (S.up.arB | 0)) : 1) * (TUNE.dmgMul || 1) * (S.cafe === 'cake' ? 1.25 : 1) * (S.fever > 0 ? 2 : 1), fi: fi * (S.fever > 0 ? .5 : 1), a,
    shots: 1 + Math.floor(S.up.gun / 3),
    spd: TUNE.maxSpd * (OPT.easyMode ? 2 : 1) * (1 + .1 * S.up.boots) * (1 + .04 * (S.up.cape | 0)) * (1 + .04 * atlP('move')) * (S.boost > 0 ? 1.6 : 1) * (S.rapidT > 0 ? 1.25 : 1) * (S.cafe === 'carrot' ? 1.2 : 1) * (1 + .08 * sgLv) * (S.job === 'twin' ? (1 + .03 * (S.up.twRate | 0)) : 1) * (S.fever > 0 ? 2 : 1),
    mag: (78 + 36 * S.up.magnet) * (S.cafe === 'carrot' ? 1.4 : 1) * ((S.up.earlyMag | 0) > 0 && S.lvl < (S.mode === 'endless' ? 20 : 15) ? 4 : 1)
  };
};

// 몬스터 위치 검색 데이터 재사용
const SIM_ENEMY_GRID = new Map();
const SIM_ENEMY_CELLS = [];
let SIM_ENEMY_CELL_USED = 0;

function visitNearbyEnemies(x, y, radius, visit) {
  const grid = SIM_ENEMY_GRID;

  const minX = Math.floor((x - radius) / 64);
  const maxX = Math.floor((x + radius) / 64);
  const minY = Math.floor((y - radius) / 64);
  const maxY = Math.floor((y + radius) / 64);

  for (let gx = minX; gx <= maxX; gx++) {
    for (let gy = minY; gy <= maxY; gy++) {
      const cell = grid.get(gx * 8192 + gy);
      if (!cell) continue;

      for (let i = 0; i < cell.length; i++) {
        visit(cell[i]);
      }
    }
  }
}
function sim(dt) {
  const s = S;
  if (s.over) {
    s.overT += dt; fx(dt);
    if (s.over === 'clear') {
      for (const it of s.it) {
        it.pull = true;
        const dx = s.px - it.x, dy = s.py - it.y, d = Math.hypot(dx, dy) || 1;
        it.x += dx / d * 520 * dt; it.y += dy / d * 520 * dt;
        if (d < 24) { pickup(it); it.gone = true; }
      }
      s.it = s.it.filter(i => !i.gone);
    }
    if (!s.shown && s.overT > (s.over === 'clear' ? 1.6 : 1.2)) { s.shown = true; showResult(); }
    return;
  }
  s.t += dt; s.inv = Math.max(0, s.inv - dt); s.boost = Math.max(0, s.boost - dt); s.shake = Math.max(0, s.shake - dt);
  s.hurtF = Math.max(0, s.hurtF - dt); s.muzzle = Math.max(0, s.muzzle - dt);
  /* 콤보 / 잔상 / 하트 파편 / 보스 경고 연출 타이머 */
  if (s.comboT > 0) { s.comboT -= dt; if (s.comboT <= 0) s.combo = 0; } s.comboPop = Math.max(0, s.comboPop - dt * 4);
  s.warnT = s.bossWarn > 0 ? s.warnT + dt : Math.max(0, s.warnT - dt * 2);
  for (const h of s.hfx) { h.l -= dt; h.x += h.vx * dt; h.y += h.vy * dt; h.vy += 420 * dt; } s.hfx = s.hfx.filter(h => h.l > 0);
  for (const e of s.en) if (e.sq > 0) e.sq = Math.max(0, e.sq - dt * 6.5);
  for (const g of s.ghosts) g.l -= dt; if (s.ghosts.length) s.ghosts = s.ghosts.filter(g => g.l > 0);
  if (s.moving && (s.boost > 0 || s.sugarT > 0 || s.cafe === 'carrot' || (s.up.boots | 0) >= 2 || atlP('move') >= 3)) {
    s.ghostT -= dt;
    if (s.ghostT <= 0) {
      s.ghostT = 0.055;
      const anim = A.runGun || A.walkGun || A.walkNo || A.stand;
      if (anim) s.ghosts.push({ x: s.px, y: s.py, face: s.face, c: anim.get(s.face, s.walkT), flip: FLIPD.includes(DIRN[s.face]), col: '#ffd6ec', l: 0.28, m: 0.28 });
    }
  }
  const st = stat();

  // 1. 캐릭터 가속/감속/급선회 브레이크 물리 이동
  if (s.mode === 'forest') forestMove(s, dt); else {
  const mv = getMove(); s.moving = mv.m > 0;
  if (s.moving) {
    const tx = mv.x * st.spd * mv.m, ty = mv.y * st.spd * mv.m;
    const dot = (s.pvx * tx + s.pvy * ty);
    const brake = dot < 0 ? TUNE.turnBrake : 1; // 반대 방향으로 급선회 시 브레이크 가중
    const k = clamp(TUNE.accel * brake * dt, 0, 1);
    s.pvx += (tx - s.pvx) * k; s.pvy += (ty - s.pvy) * k;
    s.mvAng = Math.atan2(mv.y, mv.x);
    s.face = ((Math.round(s.mvAng / (Math.PI / 4)) % 8) + 8) % 8;
    s.walkT += dt * Math.max(1, st.spd / (TUNE.maxSpd || 115));
  } else {
    const f = clamp(TUNE.friction * dt, 0, 1);
    s.pvx *= (1 - f); s.pvy *= (1 - f);
    if (Math.hypot(s.pvx, s.pvy) < 1) { s.pvx = 0; s.pvy = 0; }
    s.walkT += dt * 0.8;
  }
  s.px += s.pvx * dt;
  s.py += s.pvy * dt;
  if (s.mode === 'endless') {
    const limX = 1624, limY = 1610;
    if (Math.abs(s.px) > limX) { s.px = Math.sign(s.px) * limX; s.pvx = 0; }
    if (Math.abs(s.py) > limY) { s.py = Math.sign(s.py) * limY; s.pvy = 0; }
  }
  }

  // 2. 카메라 전방 시야 선행 + 추적 부드러움 + 상황별 시야 배율(줌)
  const leadX = s.moving ? Math.cos(s.mvAng) * TUNE.camLead : 0;
  const leadY = s.moving ? Math.sin(s.mvAng) * TUNE.camLead : 0;
  const ck = clamp(TUNE.camSmooth * dt, 0, 1);
  s.camX += ((s.px + leadX) - s.camX) * ck;
  s.camY += ((s.py + leadY) - s.camY) * ck;
  if (s.mode === 'endless') {
    const z0 = s.camZ || 1, mxX = Math.max(0, 1640 - (W / 2) / z0), mxY = Math.max(0, 1640 - (H / 2) / z0);
    s.camX = clamp(s.camX, -mxX, mxX);
    s.camY = clamp(s.camY, -mxY, mxY);
  }
let nearCnt = 0;
const nearRangeSq = 150 * 150;

for (const e of s.en) {
  if (e.dead) continue;

  const dx = e.x - s.px;
  const dy = e.y - s.py;

  if (dx * dx + dy * dy < nearRangeSq) {
    nearCnt++;
  }
}
  const rfZoom = (gJ() === 'rifle' && (s.up.rfRange | 0) > 0) ? (1 - 0.045 * (s.up.rfRange | 0)) : 1;
  const baseZ = ((s.bossShow || s.en.length > 35) ? TUNE.zoomBoss : TUNE.zoomNormal) * rfZoom;
  const crisisMul = nearCnt >= 5 ? Math.min(1.22, 1 + (nearCnt - 4) * 0.025) : 1;
  const targetZ = baseZ * crisisMul;
  s.camZ += (targetZ - s.camZ) * clamp(4.5 * dt, 0, 1);


  if (s.mode === 'forest') { s.camX = W / 2; s.camY = H / 2; s.camZ = 1; s.py = 566; s.forestCenterBuff = Math.abs(s.px - W / 2) <= 28; }
  if (s.fenceHitT > 0) s.fenceHitT = Math.max(0, s.fenceHitT - dt); if (s.waveClearT > 0) s.waveClearT = Math.max(0, s.waveClearT - dt); if (s.plateT > 0) s.plateT = Math.max(0, s.plateT - dt);
  // 자동 사격 (탄창·재장전·조준 선회)
  if (s.dualWpn) { atlFire(dt, st); brushStep(dt, st); }   /* ✨ 2차 무기: 총 사격과 붓 공격이 매 프레임 동시에 발동 */
  else if (s.mainWpn === 'brush') brushStep(dt, st); else atlFire(dt, st);

  subweapons(dt, st); atlTick(dt, st); supportTick(dt, st);
  director(dt);
  bonusLogic(dt); metaTick(dt);
  bossLogic(dt);
  enemies(dt); ebuStep(dt); bzStep(dt);
  const zc = s.camZ || 1, vhx = W / 2 / zc, vhy = H / 2 / zc;
// 기존 Map과 배열 재사용
SIM_ENEMY_GRID.clear();
SIM_ENEMY_CELL_USED = 0;

for (let i = 0; i < s.en.length; i++) {
  const e = s.en[i];
  if (e.dead) continue;

  const gk =
    Math.floor(e.x / 64) * 8192 +
    Math.floor(e.y / 64);

  let cell = SIM_ENEMY_GRID.get(gk);

  if (!cell) {
    cell = SIM_ENEMY_CELLS[SIM_ENEMY_CELL_USED];

    if (!cell) {
      cell = SIM_ENEMY_CELLS[SIM_ENEMY_CELL_USED] = [];
    }

    cell.length = 0;
    SIM_ENEMY_CELL_USED++;

    SIM_ENEMY_GRID.set(gk, cell);
  }

  cell.push(e);
}
  for (const b of s.bu) {
    b.x += b.vx * dt; b.y += b.vy * dt; b.l -= dt;
    if (b.evf && b.evf.prism) {
      b.trT = (b.trT || 0) - dt;
      if (b.trT <= 0 && S.prism.length < 260) { b.trT = 0.015; S.prism.push({ x: b.x, y: b.y, ang: Math.atan2(b.vy, b.vx), l: 0.55, m: 0.55, tk: 0 }); }
    }
    if (b.gold && Math.random() < .6) s.ps.push({ x: b.x, y: b.y, vx: rnd(-18, 18), vy: rnd(-18, 18), l: .35, m: .35, c: Math.random() < .5 ? '#ffe27a' : '#fff6c8', s: 2, k: 'sq' });   // 고정 사격: 반짝이 꼬리
    if (b.sg && (b.bn > 0 || b.wasHop)) {
      b.wasHop = true;
      const ph0 = (b.hopT || 0) * 13;
      b.hopT = (b.hopT || 0) + dt;
      const ph1 = b.hopT * 13;
      const bounceIdx = Math.floor(ph1 / Math.PI); // 0번째(첫 점프), 1번째, 2번째...
      const amp = 45 * Math.pow(0.5, bounceIdx);   // 첫 발 30px(2배) → 15px → 7.5px → 3.75px (50%씩 감쇠)
      b.hopZ = Math.abs(Math.sin(ph1)) * amp;
      if (Math.floor(ph0 / Math.PI) !== bounceIdx && amp >= 3) {
        s.ps.push({ x: b.x, y: b.y + 4, vx: 0, vy: 0, l: .2, m: .2, c: 'rgba(255,255,255,0.75)', s: Math.max(6, amp * 0.45), k: 'ring' });
      }
    }
 if (b.bn > 0 && !b.sg) {   // 라이플 도탄만 화면 테두리 반사 (산탄 통통방울은 적 명중 시 유도 연쇄!)
   const lx = s.camX - vhx + 4, rx = s.camX + vhx - 4, ty = s.camY - vhy + 4, by = s.camY + vhy - 4;
      if (b.x < lx || b.x > rx) { b.vx = -b.vx; b.x = clamp(b.x, lx, rx); b.bn--; b.l += .35; onBounce(b, null, st); s.ps.push({ x: b.x, y: b.y, vx: 0, vy: 0, l: .22, m: .22, c: '#ffffff', s: 14, k: 'ring' }); }
      if (b.y < ty || b.y > by) { b.vy = -b.vy; b.y = clamp(b.y, ty, by); b.bn--; b.l += .35; onBounce(b, null, st); s.ps.push({ x: b.x, y: b.y, vx: 0, vy: 0, l: .22, m: .22, c: '#ffffff', s: 14, k: 'ring' }); }
    }
    const bgx = Math.floor(b.x / 64), bgy = Math.floor(b.y / 64);
    for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
      const cell = SIM_ENEMY_GRID.get(
  (bgx + ox) * 8192 + (bgy + oy)
);
 if (!cell) continue;
      for (const e of cell) {
        if (e.dead || b.l <= 0) continue;
      if (b.hs && b.hs.get(e) > s.t) continue;
      if (b.cage && e.trapT > 0 && !e.boss) continue;   // 🫧 감옥: 이미 갇힌 적은 관통해서 뒤의 적을 노림
      const lim = e.r + (b.hr || 5);
      if (Math.abs(e.x - b.x) > lim || Math.abs(e.y - b.y) > lim) continue;
      if ((e.x - b.x) ** 2 + (e.y - b.y) ** 2 < lim * lim) {
     const isCrit = !!b.forceCrit || (Math.random() * 100 < ((TUNE.critRate || 0) + 3 * atlP('luck') + (S.cafe === 'cake' ? 10 : 0) + (s.moving ? 5 * (s.up.boots | 0) : 0) + (b.rf ? 4 * (s.up.rfRange | 0) : 0)));
     const shotDist = Math.hypot(e.x - b.ox, e.y - b.oy);
     const sgFalloff = (b.sg && s.mode === 'forest') ? clamp(FOREST_BAL.falloff[0] - (shotDist / 480) * (FOREST_BAL.falloff[0] - FOREST_BAL.falloff[1]), FOREST_BAL.falloff[1], FOREST_BAL.falloff[0]) : 1;
     const distMul = ((b.rf && b.rfRngLv > 0) ? (1 + Math.min(0.5, (shotDist / 360) * 0.14 * b.rfRngLv)) : 1) * sgFalloff;
     const hitDmg = b.dmg * distMul * (isCrit ? (TUNE.critMul || 2.0) : 1);
     paintE(e, hitDmg); sfx('hit'); hitFx(e, b.x, b.y, b.rf ? 'rf' : b.sg ? 'sg' : 'gun', Math.atan2(b.vy, b.vx));
     if (b.knWave > 0) {
       const wr = 34 + b.knWave * 9;
       s.ps.push({ x: b.x, y: b.y, vx: 0, vy: 0, l: .22, m: .22, c: 'rgba(255,255,255,0.65)', s: wr, k: 'ring' });
       visitNearbyEnemies(b.x, b.y, wr + 64, o => {
         if (o === e || o.dead || o.boss) return;
         const dx = o.x - b.x, dy = o.y - b.y, d2 = dx * dx + dy * dy, reach = wr + o.r;
         if (d2 < reach * reach) {
           const d = Math.sqrt(d2) || 1;
           o.kx += dx / d * (75 + b.knWave * 28);
           o.ky += dy / d * (75 + b.knWave * 28);
           o.stunT = Math.max(o.stunT || 0, 0.10);
         }
       });
     }
        if (b.slow) { e.slowT = 1.8; e.slowMul = .6; }
        if (b.rail) s.ps.push({ x: e.x, y: e.y, vx: 0, vy: 0, l: .35, m: .35, c: '#ffd24a', s: 34, k: 'ring' });   // 레일건: 관통 경로마다 황금 충격파 고리
        if (b.bub) { if (e.boss) paintE(e, b.dmg * 1.5); else { e.trapT = 1.5; e.stunT = Math.max(e.stunT || 0, 1.5); } }
        if (b.cage) cageHit(e, b, st);   // 비눗방울 감옥
        if (isCrit) {
          burst(b.x, b.y, 10, true); addSplat(b.x, b.y, 20, 2);
          if ((s.up.palette | 0) > 0) {   // 🎨 물감 팡! 38px 물감 방울 광역 채색
            s.ps.push({ x: b.x, y: b.y, vx: 0, vy: 0, l: .3, m: .3, c: '#ff9ad0', s: 38, k: 'ring' });
            for (let i = 0; i < 12; i++) s.ps.push({ x: b.x, y: b.y, vx: rnd(-90, 90), vy: rnd(-90, 90), l: .45, m: .45, c: RAINBOW[i % 7], s: 3, k: 'sq' });
            visitNearbyEnemies(b.x, b.y, 102, o => {
              if (o === e || o.dead) return;
              const dx = o.x - b.x, dy = o.y - b.y, reach = 38 + o.r;
              if (dx * dx + dy * dy < reach * reach) paintE(o, hitDmg * (.3 + .08 * s.up.palette));
            });
          }
          const cTxt = OPT.lang === 'en' ? 'SPLASH!' : (OPT.lang === 'jp' ? 'バシャッ!' : '물감 팡!');
          s.ps.push({ x: e.x, y: e.y - e.r - 6, vx: 0, vy: -26, l: 0.65, m: 0.65, c: '#ff4f9a', s: 12, k: 'txt', txt: cTxt });
        }
        if (!e.boss && !(e.trapT > 0)) {
          const km = (TUNE.knockMul ?? 1.0) * (b.kn || 1);
          e.kx += b.vx * .16 * km; e.ky += b.vy * .16 * km;
          e.stunT = Math.max(e.stunT || 0, (b.stn ?? (TUNE.stunDur ?? 0.22)) * 0.8);
        }
        for (let i = 0; i < 3; i++) s.ps.push({ x: b.x, y: b.y, vx: rnd(-50, 50), vy: rnd(-50, 50), l: .3, m: .3, c: pick(PASTEL), s: 2, k: 'sq' });
        (b.hs || (b.hs = new Map())).set(e, s.t + .4);
        b.pl = (b.pl == null ? 1 : b.pl) - 1;
        if (b.pl > 0) { prismSeg(b); continue; }   // 관통: 계속 직진
        if (b.bn > 0) { if (b.sg) b.dmg *= (b.evf && b.evf.acc) ? 1.12 : 0.8; bulletBounce(b, e); b.bn--; b.pl = 1; b.l += .35; onBounce(b, e, st); }   // 통통/도탄 반사
        else b.l = 0;
        break;
      }
      }
    }
    if (b.l <= 0) prismSeg(b);
  }
  s.bu = s.bu.filter(b => b.l > 0);
  // 아이템 (공중 점프 후 유도탄처럼 가속 흡수 + 머리 위 표시 + 원형 파동)
  const mag = st.mag;
  for (const it of s.it) {
    it.t += dt;
    if (it.vy || it.vx || it.oy < 0) { it.x += (it.vx || 0) * dt; it.oy += it.vy * dt; it.vy += 580 * dt; it.vx *= 0.97; if (it.vy > 0 && it.oy >= 0) { it.oy = 0; if (it.bounce > 0) { it.bounce--; it.vy = -120; it.vx *= 0.5; } else { it.vy = 0; it.vx = 0; } } }
    if (s.mode === 'endless') { it.x = clamp(it.x, -1625, 1625); it.y = clamp(it.y, -1625, 1625); }
    const dx = s.px - it.x, dy = s.py - it.y, d = Math.hypot(dx, dy) || 1;
    if (s.mode === 'forest' && it.t > .6) it.pull = true;   /* 🌲 숲길: 드랍 아이템은 0.6초 후 자동 흡수 */
    if (!it.homing && (it.pull || (it.t > 0.22 && d < mag))) {
      it.homing = true; it.ht = 0;
      if (it.oy >= -4 && !it.vy) it.vy = -140; // 이미 바닥에 있던 별은 살짝 퐁! 뜸
    }
    if (it.homing) {
      it.ht += dt;
      const sp = Math.min(560, 160 + it.ht * 920);
      it.x += dx / d * sp * dt; it.y += dy / d * sp * dt;
    }
    if (d < 24 && it.t > 0.28) {
      pickup(it);
      s.pickFx = { type: it.type, t: 0.65, max: 0.65 }; // 캐릭터 머리 위 반투명 획득 표시
      s.happyT = 0.7;
      s.ps.push({ x: s.px, y: s.py, vx: 0, vy: 0, l: 0.35, m: 0.35, c: '#fff5b8', s: 28, k: 'ring' }); // 캐릭터 절반 크기 원형 파동
      it.gone = true;
      if (s.over) break;
    } else if ((it.type !== 'exp' && it.t > 35) || (it.type === 'exp' && it.t > 60)) it.gone = true;
  }
  s.it = s.it.filter(i => !i.gone);
  // 2초 이상 바닥에 머문 경험치 볼들은 반경 44px 내 인접한 조각끼리 자동으로 하나로 합체!
  s.expMergeT = (s.expMergeT || 0) - dt;
  if (s.expMergeT <= 0 && s.it.length > 12) {
    s.expMergeT = 0.35;
    for (let i = 0; i < s.it.length; i++) {
      const a = s.it[i];
      if (a.gone || a.type !== 'exp' || a.t < 2.0 || a.pull || a.homing) continue;
      for (let j = i + 1; j < s.it.length; j++) {
        const b = s.it[j];
        if (b.gone || b.type !== 'exp' || b.t < 2.0 || b.pull || b.homing) continue;
        if (Math.abs(a.x - b.x) < 44 && Math.abs(a.y - b.y) < 44 && (a.x - b.x) ** 2 + (a.y - b.y) ** 2 < 44 * 44) {
          a.x = (a.x + b.x) * 0.5; a.y = (a.y + b.y) * 0.5;
          a.v = (a.v || 1) + (b.v || 1);
          a.t = Math.min(a.t, b.t);
          b.gone = true;
          s.ps.push({ x: a.x, y: a.y, vx: 0, vy: 0, l: 0.22, m: 0.22, c: '#ffe066', s: 12, k: 'ring' });
        }
      }
    }
    s.it = s.it.filter(i => !i.gone);
  }
  while (s.it.length > 320) {
    const oldIdx = s.it.findIndex(x => x.type === 'exp' && !x.pull && !x.homing);
    if (oldIdx < 0) break;
    const old = s.it.splice(oldIdx, 1)[0];
    const tgt = s.it.find(x => x.type === 'exp' && !x.pull && !x.homing);
    if (tgt) tgt.v = (tgt.v || 1) + (old.v || 1);
  }

  if (s.pickFx) { s.pickFx.t -= dt; if (s.pickFx.t <= 0) s.pickFx = null; }
  // 충격파 링
  for (const r of s.rg) {
    r.r += 120 * dt; if (!r.hit && Math.abs(Math.hypot(s.px - r.x, s.py - r.y) - r.r) < 9) { r.hit = true; hurt(); }
  }
  s.rg = s.rg.filter(r => r.r < r.max);
  fx(dt);
}
function fx(dt) {
  chatTick(dt); if (S.mood) S.mood.t -= dt;
  const s = S; s.bomb = Math.max(0, s.bomb - dt); s.flash = Math.max(0, s.flash - dt);
  if (s.splats && s.splats.length) { for (const o of s.splats) if (o.l != null) o.l -= dt; s.splats = s.splats.filter(o => o.l == null || o.l > 0); }
  for (const p of s.ps) { p.x += p.vx * dt; p.y += p.vy * dt; if (p.k === 'sq') p.vy += 120 * dt; if (p.g) p.vy += p.g * dt; if (p.sw) p.vx = Math.sin(p.l * 11 + (p.ph || 0)) * p.sw; if (p.rt) p.rot = (p.rot || 0) + p.rt * dt; p.l -= dt; }
  { const a = s.ps; let j = 0; for (let i = 0; i < a.length; i++) { const p = a[i]; if (p.l > 0) a[j++] = p; } a.length = j;   /* 제자리 압축: 프레임마다 새 배열을 만들지 않아 GC 멈춤 감소 */
    const cap = PERF.PS_CAP[PERF.lod] + 150; if (a.length > cap) a.splice(0, a.length - cap); }
  { const a = s.en; let j = 0; for (let i = 0; i < a.length; i++) { const e = a[i]; if (e.dead) e.dyT -= dt; if (!(e.dead && e.dyT <= 0)) a[j++] = e; } a.length = j; }
}

function subweapons(dt, st) {
  const s = S;
  // 색연필 기가 드릴: 발사 방향으로 직선 관통하며 타격 시 양쪽 50% 경직 감속 + 미세 진동 다단히트
  if (s.up.pencil > 0) {
    s.pencilT -= dt;
    if (s.pencilT <= 0) {
      const L = s.up.pencil, cnt = 1 + Math.floor((L - 1) / 2);
      const cand = []; for (const e of s.en) { if (e.dead) continue; const dd = (e.x - s.px) * (e.x - s.px) + (e.y - s.py) * (e.y - s.py); if (dd < 115600) { e._d2 = dd; cand.push(e); } } cand.sort((a, b) => a._d2 - b._d2);
      for (let i = 0; i < cnt && i < cand.length; i++) {
        const ang = Math.atan2(cand[i].y - s.py, cand[i].x - s.px);
        const spd = 210 + 15 * L;
        s.pc.push({ x: s.px, y: s.py, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, ang, t: 0, tick: 0, rot: rnd(0, TAU), dur: 1.8 + .3 * L, L, hitSlowT: 0 });
      }
      if (cand.length) sfx('drill');
      s.pencilT = Math.max(1.2, 2.7 - .25 * L);
    }
  }
  for (const p of s.pc) {
    p.rot += 28 * dt;
    p.t += dt;
    p.tick -= dt;
    p.hitSlowT = Math.max(0, (p.hitSlowT || 0) - dt);
    const moveMul = p.hitSlowT > 0 ? 0.5 : 1.0; // 타격 중 드릴도 50% 경직 감속
    p.x += p.vx * dt * moveMul;
    p.y += p.vy * dt * moveMul;
    if (p.tick <= 0) {
      p.tick = 0.06;
      let hitAny = false;
      for (const e of s.en) {
        if (e.dead) continue;
        if (Math.hypot(e.x - p.x, e.y - p.y) < e.r + 22) {
          paintE(e, 0.24 * (1 + 0.22 * p.L) * st.dmg); hitFx(e, p.x, p.y, 'pc', 0);
          e.drillSlowT = 0.12; // 몬스터 50% 경직 감속 + 진동 타이머
          hitAny = true;
          for (let k = 0; k < 2; k++) {
            s.ps.push({ x: p.x + rnd(-8, 8), y: p.y + rnd(-8, 8), vx: rnd(-65, 65), vy: rnd(-75, -15), l: .32, m: .32, c: pick(PASTEL), s: 2.5, k: 'sq' });
          }
        }
      }
      if (hitAny) { p.hitSlowT = 0.12; sfx('hit'); }
    }
    if (p.t >= p.dur) p.gone = true;
  }
  s.pc = s.pc.filter(p => !p.gone);
  // 안개 스프레이: 전방 광각 부채꼴 범위 채색 + 거리 비례 위력 (가까울수록 강타)
  for (const e of s.en) if (e.mistT > 0) e.mistT -= dt;   // 💨 안개 취약 지속시간 감소
  if (s.up.spray > 0) {
    s.sprayT -= dt;
    if (s.sprayT <= 0) {
      const L = s.up.spray, tg = nearest(280), ang = tg ? Math.atan2(tg.y - s.py, tg.x - s.px) : s.mvAng;
      s.sp.push({ ang, t: 0, dur: .9 + .1 * L, tick: 0, range: 125 + 22 * L, half: .76 + .06 * L, L, cloud: false });
      sfx('spray');
      s.sprayT = Math.max(1.4, 3.1 - .28 * L);
    }
  }
  for (const p of s.sp) {
    p.t += dt; p.tick -= dt;
    const pL = p.L || s.up.spray || 1;
    for (let i = 0; i < 4; i++) { const a = p.ang + rnd(-p.half, p.half), v = rnd(60, p.range * 2.2);
      s.ps.push({ x: s.px + Math.cos(p.ang) * 10, y: s.py + Math.sin(p.ang) * 10, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: rnd(.25, .5), m: .5, c: `hsl(${rint(0, 360)},85%,78%)`, s: rnd(5, 11), k: 'mist' }); }
    if (!p.cloud && p.t >= p.dur * .65) {   // 분사 65% 시점: 분사 끝 부근에 1.4초 잔류 무지개 구름 (최대 10개)
      p.cloud = true;
      if (s.pu && s.pu.reduce((n, u) => n + (u.spr ? 1 : 0), 0) < 10) {
        const dd = p.range * .85;
        s.pu.push({ x: s.px + Math.cos(p.ang) * dd, y: s.py + Math.sin(p.ang) * dd, l: 1.4, m: 1.4, r: 34 + 4 * pL, tick: 0, L: 0, rb: true, spr: true, dm: .3 });
      }
    }
    if (p.tick <= 0) {
      p.tick = .1;
      const cone = DCH.cone(s.px, s.py, p.ang, p.range, Math.min(1.5, p.half + .12));
      for (const e of s.en) {
        if (e.dead) continue; const dx = e.x - s.px, dy = e.y - s.py, d = Math.hypot(dx, dy);
        if (d < p.range + e.r) {
          let hit; if (cone) hit = DCH.circleHitsCone(cone, e.x, e.y, e.r); else { let da = Math.atan2(dy, dx) - p.ang; da = Math.atan2(Math.sin(da), Math.cos(da)); hit = Math.abs(da) < p.half + .12; }
          if (hit) {
            const falloff = 1.80 - 0.95 * clamp(d / p.range, 0, 1); // 가까울수록 1.80배, 사거리 끝은 0.85배
            paintE(e, .25 * (1 + .30 * pL) * st.dmg * falloff); hitFx(e, e.x, e.y - e.r * .3, 'sp', 0);
            e.mistT = 2.5; e.mistMul = 1.20 + .05 * pL;   // 💨 맞은 적: 2.5초간 받는 채색 +(20+5L)%
          }
        }
      }
      DCH.free(cone);
      if (s.ebu && s.ebu.length) for (const q of s.ebu) {   // 부채꼴 안의 적 어둠 투사체 → 즉시 소거 + 파스텔 물방울
        if (!(q.l > 0)) continue; const dx = q.x - s.px, dy = q.y - s.py, d = Math.hypot(dx, dy);
        if (d > p.range + (q.r || 0)) continue;
        let da = Math.atan2(dy, dx) - p.ang; da = Math.atan2(Math.sin(da), Math.cos(da));
        if (Math.abs(da) < p.half + .12) { q.l = 0; brSplash(q.x, q.y, 4, 100); }
      }
    }
  }
  s.sp = s.sp.filter(p => p.t < p.dur);
  sprayLoop(s.sp.length > 0);
}


/* ---- Detect-Collisions: 정밀 다각형/원형 충돌 판정 공용 헬퍼 (안개 스프레이 부채꼴, 추후 대왕 붓 휘두르기 등). 라이브러리가 없으면 null → 기존 각도 판정 ---- */
const DCH = {
  sys: null,
  get() { if (this.sys) return this.sys; const D = window.DetectCollisions, SC = D && (D.System || (D.default && D.default.System)); if (!SC) return null; try { this.sys = new SC(); } catch (e) { this.sys = null; } return this.sys; },
  circle(x, y, r) { try { const s = this.get(); return s ? s.createCircle({ x, y }, r) : null; } catch (e) { return null; } },
  box(x, y, w, h) { try { const s = this.get(); return s ? s.createBox({ x, y }, w, h) : null; } catch (e) { return null; } },
  poly(x, y, pts) { try { const s = this.get(); return s ? s.createPolygon({ x, y }, pts.map(p => ({ x: p[0], y: p[1] }))) : null; } catch (e) { return null; } },
  cone(x, y, ang, range, half, seg) {   // 부채꼴(중심각 2*half 가 180° 미만인 볼록 다각형)
    seg = seg || 8; const pts = [[0, 0]]; for (let i = 0; i <= seg; i++) { const a = ang - half + 2 * half * i / seg; pts.push([Math.cos(a) * range, Math.sin(a) * range]); } return this.poly(x, y, pts);
  },
  arc(x, y, ang, range, half) { return this.cone(x, y, ang, range, half, 10); },   // 근접 무기 휘두르기용 별칭
  hit(a, b) { try { return !!(a && b && this.sys.checkCollision(a, b)); } catch (e) { return false; } },
  free(b) { try { if (b && this.sys) this.sys.remove(b); } catch (e) { } },
  circleHitsCone(cone, x, y, r) { const c = this.circle(x, y, r), h = this.hit(cone, c); this.free(c); return h; }
};

/* 3번째 중간보스 이후(4·5구역): 몬스터 체력은 그대로, 등장 수만 2배 (손맛) / 보스 체력 ×2.2 (시너지 폭발 구간 대응) */
const LATE_SPAWN_MUL = 2, LATE_BOSS_HP_MUL = 2.2;
function director(dt) {
  const s = S; if (s.bossWarn > 0) return;
  const sub = s.mode === 'forest' ? Math.min(3, Math.max(1, s.phase || 1)) : (s.subStage || 1);
  const late = sub >= 4 ? LATE_SPAWN_MUL : 1, fDen = s.mode === 'forest' ? fbWave(s.phase || 1).den : 1;   /* 숲길 웨이브별 밀도 */
  if (s.feverDone && !s.bossSpawned) return;   /* 피버 종료 후 퇴장 대기 동안 신규 스폰 중지 */
  /* [수정] 구역 스폰 총량 한도(subCap) 대기 조건 제거 → 보스가 살아 있는 동안에만 일반 스폰을 억제 (1-2 무한 대기 버그 해결) */
  if (s.boss && !s.boss.dead) return;

  // 전방 기습 매복 소환: 1-1은 생략, 1-2부터 구역이 깊어질수록 전방 매복 물량 급증!
  if (sub >= 2 && !(s.fever > 0)) {
    s.ambushT = (s.ambushT ?? 7) - dt;
    if (s.ambushT <= 0) {
      s.ambushT = Math.max(1.8, (tv('ambushCd') - (sub - 2) * 1.3)) / Math.sqrt(lvSpawnF());
      const pool = CUR_STAGE.poolFn(s.t, sub);
      if (pool.length) {
        const z = s.camZ || 1, dist = Math.max(500, Math.hypot(W / 2, H / 2) / z + 95);
        const frontAng = s.moving ? s.mvAng : s.aim;
        const cnt = Math.round(tv('ambushCnt') * [0, 0, 0.8, 1.4, 2.2, 3.2][Math.min(5, sub)] * late * fDen);
        for (let i = 0; i < cnt; i++) {
          const a = frontAng + rnd(-0.65, 0.65);
          if (s.mode === 'forest') spawn(pick(pool)[0], rnd(56, W - 56), -24 - rnd(0, 40)); else
          spawn(pick(pool)[0], s.camX + Math.cos(a) * (dist + rnd(0, 50)), s.camY + Math.sin(a) * (dist + rnd(0, 50)));
        }
      }
    }
  }

  // 원형 포위 웨이브: 1-3부터 사방 포위 대군 출현
  if (sub >= 3 && !(s.fever > 0)) {
    s.burstT -= dt;
    if (s.burstT <= 0 && !s.boss) {
      s.burstT = Math.max(12, 26 - sub * 3);
      const cnt = Math.round([0, 0, 0, 14, 22, 32][Math.min(5, sub)] * late * fDen);
      const z = S.camZ || 1, d = Math.max(540, Math.hypot(W / 2, H / 2) / z + 100);
      for (let i = 0; i < cnt; i++) { const a = i / cnt * TAU; if (s.mode === 'forest') spawn(CUR_STAGE.swarm, 56 + (i + .5) / cnt * (W - 112), -24 - (i % 3) * 18); else spawn(CUR_STAGE.swarm, s.camX + Math.cos(a) * d, s.camY + Math.sin(a) * d); }
    }
  }

  s.spawnT -= dt;
  let aliveCount = 0; for (let i = 0; i < s.en.length; i++) if (!s.en[i].dead) aliveCount++;
  const subMul = new Array(0, 0.45, 0.9, 1.8, 3.0, 4.8)[Math.min(5, sub)];
  const postLv = Math.max(0, s.lvl - 5);
  const spF = (1 + tv('lvSpawnMul') / 100 * postLv) * subMul * Math.pow(stageF(), .5) * late * (s.mode === 'forest' ? .7 * fDen : 1) * (s.mode && s.mode !== 'story' ? Math.min(1.8, 1 + .04 * ((s.phase || 1) - 1)) : 1);
  const minTarget = Math.min(200, Math.round(new Array(0, 8, 22, 55, 110, 190)[Math.min(5, sub)] * late * fDen));
  const cdMin = new Array(0, 0.55, 0.25, 0.08, 0.04, 0.02)[Math.min(5, sub)];
  if (aliveCount < minTarget && s.spawnT > cdMin) s.spawnT = cdMin;
  if (s.spawnT > 0) return;

  const t = s.t;
  s.spawnT = Math.max(0.02, (1.1 - t * .004) / Math.max(0.3, TUNE.spawnMul || 1) / spF) * (s.boss ? 1.4 : 1) * (s.fever > 0 ? .5 : 1) * (s.mode === 'forest' ? FOREST_BAL.spawnT : 1);
  const maxAlive = new Array(0, 12, 30, 55, 80, 100)[Math.min(5, sub)];
  const capAlive = Math.min(late > 1 ? 200 : 110, Math.round(maxAlive * Math.max(1, TUNE.spawnMul || 1) * (s.fever > 0 ? 1.5 : 1) * late));
  if (aliveCount >= capAlive) return;

  const pool = CUR_STAGE.poolFn(t, sub);
  if (!pool.length) return;
  let r = Math.random() * pool.reduce((a, p) => a + p[1], 0), kind = pool[0][0];
  for (const p of pool) { if ((r -= p[1]) <= 0) { kind = p[0]; break; } }
  if (s.fever > 0) kind = CUR_STAGE.swarm;   /* 피버: 소형 물량 몬스터 고정 */
  const [x, y] = ringPos();
  const pack = sub <= 1 ? 1 : sub === 2 ? 1 : sub === 3 ? rint(2, 3) : sub === 4 ? rint(3, 4) : rint(4, 6);
  if (kind === CUR_STAGE.swarm) { const n = rint(3, 5) * pack; for (let i = 0; i < n; i++) spawn(kind, x + rnd(-45, 45), y + rnd(-45, 45)); }
  else if (kind === 'caterpillar') { const n = rint(3, 5) * Math.max(1, pack - 1), a = rnd(0, TAU); for (let i = 0; i < n; i++) spawn('caterpillar', x + Math.cos(a) * i * 20, y + Math.sin(a) * i * 20); }
  else { for (let i = 0; i < pack; i++) spawn(kind, x + rnd(-28, 28), y + rnd(-28, 28)); }
}

function bossLogic(dt) {
  const s = S, sub = s.subStage || 1;
  if (s.bpush && s.bpush.t > 0) { const q = s.bpush, k = Math.min(dt, q.t); q.t -= dt; s.px = clamp(s.px + q.vx * k, -MAP_HALF, MAP_HALF); s.py = clamp(s.py + q.vy * k, -MAP_HALF, MAP_HALF); }   /* 페이즈 전환 밀쳐내기 */
  const SUB_BOSS_T = [0, 40, 45, 50, 55, 60];   /* 고정 시간표: 1/5구역 40초 → 2/5 45초 → 3/5 50초 → 4/5 55초 → 5/5(최종보스) 60초 */
  const dm = !!(s.mode && s.mode !== 'story');   /* 디펜스 모드: endless 45초(30초 피버 15초) · forest 40초(25초 피버 15초) */
  const subBossTime = dm ? (s.mode === 'forest' ? 40 : 45) : QS.has('boss') ? BOSS_T : SUB_BOSS_T[Math.min(5, Math.max(1, sub))];
  /* 🌈 피버타임: 보스 20초 전 시작 → 20초 후 몬스터 퇴장 → 보스 경고. (디버그 ?boss 등으로 20초 여유가 없으면 생략) */
  const FEV = dm ? 15 : 20, feverStart = dm ? subBossTime - 15 : Math.max(10, subBossTime - 20), feverOK = subBossTime - feverStart >= 10;
  if (feverOK) {
    if (!s.feverDone && s.fever <= 0 && !s.bossSpawned && s.t >= feverStart) {
      s.fever = FEV; s.feverCombo = 0; s.feverPop = 1; s.feverFadeT = 0;
      sfx('lvl'); vib([40, 30, 60]); showPlaceBanner('🌈 FEVER TIME! ' + FEV + 's');
    }
    if (s.fever > 0) {
      s.fever = Math.max(0, s.fever - dt); s.feverPop = Math.max(0, (s.feverPop || 0) - dt * 4);
      if (s.fever <= 0) {
        s.feverDone = true; s.feverClearT = 1.1; s.feverFadeT = 1.5;
        for (const e of s.en) if (!e.dead && !e.boss && !e.bonus && !e.crystal) e.fleeOut = true;
      }
    } else if (s.feverFadeT > 0) { s.feverFadeT = Math.max(0, s.feverFadeT - dt); s.feverPop = Math.max(0, (s.feverPop || 0) - dt * 4); }
    if (s.feverDone && !s.bossSpawned) {
      s.feverClearT = Math.max(0, s.feverClearT - dt);
      if (!s.en.some(e => e.fleeOut && !e.dead) || s.feverClearT <= 0) {
        s.en = s.en.filter(e => !e.fleeOut);
        s.bossSpawned = true; s.bossWarn = 2; showWarn(true); sfx('warn'); vib([80, 40, 80, 40, 120]); setMood('shock', 1.8);
      }
    }
  }
  if (!feverOK && !s.bossSpawned && s.t >= subBossTime) { s.bossSpawned = true; s.bossWarn = 2; showWarn(true); sfx('warn'); vib([80, 40, 80, 40, 120]); setMood('shock', 1.8); }   // [복구] 보스 경고 진동
  if (s.bossWarn > 0) {
    s.bossWarn -= dt;
    if (s.bossWarn <= 0) {
      showWarn(false);
      const kind = dm ? defBossPick() : bossKindFor(sub);   // [변경] X-5 = 스테이지 보스(1:cat 2:fox 3:parrot 4:giraffe 5:tiger), X-1~4 = 중간보스
      const bossStF = Math.pow(1.11, Math.max(0, ((CUR_STAGE && CUR_STAGE.id) || 1) - 1)) * ((sub >= 5 && CUR_STAGE.isMainBoss && CUR_STAGE.id >= 10) ? 1.25 : 1);   /* 스테이지 진행에 따라 보스 체력 +11% 복리 (챕터 최종보스 ×1.25) — 기존엔 25스테이지도 190 고정 */
      const endBossMul = s.mode === 'endless' ? (Math.max(1, s.ddaMul || 1) * (s.dualWpn ? 2.2 : s.evo === 'ABCD' ? 1.6 : 1) * (1 + Math.max(0, (s.lvl || 1) - 24) * 0.06)) : 1;
      const bossNeed = dm ? (s.mode === 'forest' ? fbWave(s.phase || 1).boss : Math.round(150 * Math.pow(1.24, Math.max(0, (s.phase || 1) - 1)) * endBossMul)) : Math.round([0, 42, 68, 105, 155, 190][Math.min(5, sub)] * bossStF * (sub >= 4 ? LATE_BOSS_HP_MUL : 1));
      const bsx = s.mode === 'forest' ? W / 2 : s.px, bsy = s.mode === 'forest' ? -60 : s.py - 340; // 초반 1-1~1-3 중간보스 체력 대폭 완화
      const bossSpd = 28 + sub * 2 + 2 * (chIdxB(CUR_STAGE));   /* 챕터마다 보스 이동속도 +2 */
    const chIdx = (CUR_STAGE.ch || Math.ceil((CUR_STAGE.id || 1) / 5)) - 1;
    const bn = BOSS_NAMES[chIdx], bd = !dm && (sub >= 5 && CUR_STAGE.isMainBoss) && A.boss && A.boss[bn];   // 오직 각 챕터 X-5(FINAL)의 5/5구역에서만 동료 보스 출현!
    if (bd && bd.shadow) {
      TYPES.boss_x = TYPES.boss_x || { size: 190, r: 46, need: 100, speed: 30, exp: 0 };
      s.boss = spawn('boss_x', bsx, bsy, { boss: true, img: bd.shadow, pure: bd.pure || null, bossName: bn, size: 150 + sub * 8, r: 46, need: bossNeed, speed: bossSpd, exp: 0, bPat: 0 });
      if (s.boss) s.boss.introPending = true;   /* 낙하 착지 순간에 bossIntro() 실행 */
    } else
    s.boss = kind ? spawn(kind, bsx, bsy, { boss: true, size: 150 + sub * 8, r: 46, need: bossNeed, speed: bossSpd, exp: 0, bPat: 0 }) : null;
    if (!s.boss) { const fk = ['cat', 'bee', 'dog', 'pig', 'cow'].find(k => TYPES[k] && A.animals[k]) || Object.keys(TYPES).find(k => A.animals[k]);   /* 그래도 실패하면 아무 동물 스프라이트로 보스 생성 (보스가 통째로 사라지는 일 방지) */
      if (fk) s.boss = spawn(fk, bsx, bsy, { boss: true, size: 150 + sub * 8, r: 46, need: bossNeed, speed: bossSpd, exp: 0, bPat: 0 }); }
      if (!s.boss) {   /* 보스 스폰 실패(에셋 없음): 5/5구역만 클리어 처리, 1~4구역은 다음 구역으로 안전하게 진행 */
        if (dm) { phaseClear(); return; }
        if (sub < 5) { s.subStage++; s.t = 0; s.bossSpawned = false; s.bossWarn = 0; s.stageBannerT = 3.0; growDecals(s.subStage); s.fever = 0; s.feverDone = false; s.feverClearT = 0; s.feverCombo = 0; s.feverFadeT = 0; } else winGame();
        return;
      }
      bossDropInit(s.boss);
      s.bossShow = true; s.bossPaint = 0;
    }
  }
}

const defBossPick = () => { const ks = defBossKinds(); return ks.length ? pick(ks) : bossKindFor(5); };
/* 디펜스 모드: 보스 정화 → 다음 페이즈/웨이브 (일반몹 일괄 정화 + 경험치 흡수) */
function phaseClear() {
  const s = S; s.boss = null; s.bossShow = false;
  s.phase++; s.t = 0; s.bossSpawned = false; s.bossWarn = 0; s.fever = 0; s.feverDone = false; s.feverClearT = 0; s.feverCombo = 0; s.feverFadeT = 0; s.waveClearT = 1.6;
  s.stageBannerT = 0; newPhase(s.phase);
  if (s.mode === 'forest' && s.fenceMax) { s.fenceHp = Math.min(s.fenceMax, (s.fenceHp || 0) + 150); showPlaceBanner('🪵 울타리 내구도 +150 수리!'); }
  s.bomb = 1.0; s.flash = 0.5; sfx('lvl');
  for (const m of s.en) if (!m.dead && !m.bonus) { m.dead = true; m.dyT = 0.85; m.paint = 100; s.kills++; drop(m); }
  for (const it of s.it) it.pull = true;
  const key = s.mode === 'forest' ? 'bestForestWave' : 'bestEndlessPhase';
  if ((ABC_SAVE[key] || 0) < s.phase - 1) { ABC_SAVE[key] = s.phase - 1; markSave(); }
}
const chIdxB = st => ((st && (st.ch || Math.ceil((st.id || 1) / 5))) || 1) - 1;
function bossKindFor(sub) {
  const st = CUR_STAGE;
  let k = sub >= 5 ? st.boss.kind : (st.id === 1 ? SUB_BOSS_KIND[sub] : st.subBoss[sub - 1]);
  if (!A.animals[k]) k = st.boss.kind;
  if (!A.animals[k]) k = Object.keys(A.animals).find(x => A.animals[x]);
  return k;
}
function showWarn(on) {
  const w = $('#boss-warn'); w.classList.toggle('on', on);
  if (on) { w.innerHTML = ''; if (A.ui.boss_warning) { const i = new Image(); i.src = U(A.ui.boss_warning); w.appendChild(i); } else w.textContent = L().bossWarn; }
}

/* ---- 적 어둠 투사체 (S.ebu) ---- */
function ebShot(e, a, k, v, r) { S.ebu.push({ x: e.x + Math.cos(a) * (e.r * .6), y: e.y + Math.sin(a) * (e.r * .6) - 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r, k, l: k === 'lance' ? 2.2 : 3.4, a }); }
function blinkFx(e) { for (let i = 0; i < 10; i++) { const a = rnd(0, TAU), v = rnd(20, 80); S.ps.push({ x: e.x, y: e.y - 6, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: rnd(.4, .7), m: .7, c: '#ffffff', s: rnd(3, 5), k: 'star', g: 20, rot: rnd(0, TAU), rt: rnd(-5, 5) }); } }
function ebuStep(dt) {
  const s = S; if (!s.ebu.length) return;
  for (const q of s.ebu) {
    q.x += q.vx * dt; q.y += q.vy * dt; q.l -= dt;
    if (q.bn > 0) { const hw = W / 2 / (s.camZ || 1) + 10, hh = H / 2 / (s.camZ || 1) + 10; if (Math.abs(q.x - s.px) > hw) { q.vx = -q.vx; q.x = s.px + Math.sign(q.x - s.px) * hw; q.bn--; } if (Math.abs(q.y - s.py) > hh) { q.vy = -q.vy; q.y = s.py + Math.sign(q.y - s.py) * hh; q.bn--; } }
    if (Math.hypot(s.px - q.x, s.py - q.y) < q.r + 7) { q.l = 0; hurt(); continue; }
    for (const b of s.bu) {   // 플레이어 탄환과 1:1 상쇄 ("퐁!" 비눗방울 파열 연출, 관통 탄환은 관통 횟수 1 차감)
      if (b.l <= 0) continue;
      if (Math.hypot(b.x - q.x, b.y - q.y) < q.r + (b.hr || 6)) {
        q.l = 0;
        b.pl = (b.pl == null ? 1 : b.pl) - 1;
        if (b.pl <= 0) b.l = 0;
        const mx = (b.x + q.x) * 0.5, my = (b.y + q.y) * 0.5;
        sfx('shoot');
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU + rnd(-0.2, 0.2), v = rnd(45, 115);
          s.ps.push({ x: mx, y: my, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 22, l: rnd(.35, .55), m: .55, c: pick(PASTEL), s: rnd(3, 5), k: 'drop', g: 180 });
        }
        s.ps.push({ x: mx, y: my, vx: 0, vy: 0, l: .24, m: .24, c: '#ffffff', s: 14, k: 'ring' });
        s.ps.push({ x: mx, y: my, vx: 0, vy: 0, l: .32, m: .32, c: pick(PASTEL), s: 22, k: 'ring' });
        s.ps.push({ x: mx, y: my - 4, vx: 0, vy: -24, l: .45, m: .45, c: '#ff7eb3', s: 11, k: 'txt', txt: '퐁!' });
        break;
      }
    }
  }
  s.ebu = s.ebu.filter(q => q.l > 0 && Math.hypot(q.x - s.px, q.y - s.py) < 900);
}
/* ================================================================
 * [리디자인] 보스 공격 이펙트 렌더링 (판정 코드는 그대로, 그리기만 교체)
 * 코믹 잉크 외곽선(#181226) + 보라/마젠타 판타지 팔레트
 * ================================================================ */
const INKC = '#181226';
const hsh_ = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
function chevPoly(sz) { return [[-.5, -.8], [-.05, -.8], [.7, 0], [-.05, .8], [-.5, .8], [.25, 0]].map(p => [p[0] * sz, p[1] * sz]); }
/* 바닥에 깔리는 진행 방향 쉐브론(>>>) 트랙 — k: 게이지 진행도(0~1) */
function drawChevronTrack(x, y, ang, L, wd, k, hot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.lineJoin = 'round';
  ctx.fillStyle = 'rgba(24,18,38,.30)'; ctx.fillRect(0, -wd / 2, L, wd);
  const on = hot || '#ff3b6b';
  for (const sd of [-1, 1]) {
    ctx.strokeStyle = INKC; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, sd * wd / 2); ctx.lineTo(L, sd * wd / 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, sd * wd / 2); ctx.lineTo(L, sd * wd / 2); ctx.stroke();
    ctx.strokeStyle = on; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, sd * wd / 2); ctx.lineTo(L * k, sd * wd / 2); ctx.stroke();
  }
  const sz = wd * .46, off = (T * 150) % 30, poly = chevPoly(sz);
  for (let d = 14 + off - 30; d < L - 8; d += 30) {
    if (d < 6) continue; const lit = d <= L * k, edge = Math.min(1, (L - d) / 40);
    ctx.save(); ctx.translate(d, 0); ctx.globalAlpha = (lit ? 1 : .55) * edge;
    ctx.beginPath(); poly.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath();
    ctx.lineWidth = 3.5; ctx.strokeStyle = INKC; ctx.stroke(); ctx.fillStyle = lit ? on : 'rgba(255,240,250,.45)'; ctx.fill(); ctx.restore();
  }
  const hp = chevPoly(wd * .62); ctx.translate(L, 0); ctx.globalAlpha = .6 + .4 * Math.sin(T * 30);   // 끝점 큰 화살촉
  ctx.beginPath(); hp.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.lineWidth = 4; ctx.strokeStyle = INKC; ctx.stroke(); ctx.fillStyle = on; ctx.fill();
  ctx.restore();
}
/* 회전 마법진 충전 구체 (보스 앞) */
function drawChargeOrb(x, y, k, col) {
  const R = 20 + 18 * k; ctx.save(); ctx.translate(x, y);
  const g = ctx.createRadialGradient(0, 0, 1, 0, 0, R * 1.3); g.addColorStop(0, `rgba(255,255,255,${.35 + .6 * k})`); g.addColorStop(.35, `rgba(${col},${.5 + .4 * k})`); g.addColorStop(1, 'rgba(60,10,110,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R * 1.3, 0, TAU); ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = INKC; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(235,190,255,.95)'; ctx.setLineDash([6, 5]); ctx.lineDashOffset = -T * 40; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
  ctx.rotate(-T * 2.2); ctx.lineWidth = 1.8; ctx.strokeStyle = 'rgba(255,255,255,.9)';
  for (let t = 0; t < 2; t++) { ctx.beginPath(); for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + t * Math.PI / 3; ctx.lineTo(Math.cos(a) * R * .72, Math.sin(a) * R * .72); } ctx.closePath(); ctx.stroke(); }
  ctx.restore();
}
/* 레이저 예고: 양쪽 트랙 레일이 점차 좁혀짐 + 중앙 점멸 레이저 + 충전 구체 (k: 0~1) */
function drawLaserWarn(x, y, ang, k, w, L) {
  const blink = .35 + .65 * (0.5 + 0.5 * Math.sin(T * (16 + 24 * k)));
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  ctx.setLineDash([8, 6]); ctx.lineDashOffset = -T * 60;
  ctx.strokeStyle = `rgba(255, 68, 102, ${blink})`;
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(L, 0); ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}
/* 고대 어둠 마법진 경고 장판 (룬 링 + 기하 마법진 + 수축 경고 링) */
function drawRuneCircle(z, x, y) {
  const r = z.r, k = clamp(z.t / z.maxT, 0, 1), rot = T * .8 + z.x * .01, rgb = z.col || '200,80,200';
  ctx.save(); ctx.translate(x, y); ctx.lineJoin = 'round';
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, 'rgba(18,6,34,.62)'); g.addColorStop(1, 'rgba(70,16,110,.22)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
  ctx.fillStyle = `rgba(${rgb},${.16 + .34 * k})`; ctx.beginPath(); ctx.arc(0, 0, r * k, 0, TAU); ctx.fill();
  ctx.lineWidth = 5.5; ctx.strokeStyle = INKC; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
  ctx.lineWidth = 2.4; ctx.strokeStyle = 'rgba(255,100,190,.95)'; ctx.setLineDash([9, 6]); ctx.lineDashOffset = -T * 28; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
  ctx.save(); ctx.rotate(rot); ctx.strokeStyle = 'rgba(232,180,255,.9)'; ctx.lineWidth = 1.8;   // 룬 문양 12개
  for (let i = 0; i < 12; i++) { ctx.save(); ctx.rotate(i * TAU / 12); ctx.translate(r * .9, 0); const v = i % 3; ctx.beginPath();
    if (v === 0) { ctx.moveTo(-3, -4); ctx.lineTo(3, 0); ctx.lineTo(-3, 4); } else if (v === 1) { ctx.moveTo(0, -4); ctx.lineTo(0, 4); ctx.moveTo(-3, -1); ctx.lineTo(3, 1); } else { ctx.arc(0, 0, 3, 0, TAU); ctx.moveTo(-4, 0); ctx.lineTo(4, 0); }
    ctx.stroke(); ctx.restore(); }
  ctx.restore();
  ctx.strokeStyle = 'rgba(200,140,255,.55)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(0, 0, r * .8, 0, TAU); ctx.stroke();
  ctx.save(); ctx.rotate(-rot * 1.4); ctx.strokeStyle = 'rgba(255,200,255,.9)'; ctx.lineWidth = 1.8;   // 내부 헥사그램
  for (let t = 0; t < 2; t++) { ctx.beginPath(); for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + t * Math.PI / 3 - Math.PI / 2; ctx.lineTo(Math.cos(a) * r * .68, Math.sin(a) * r * .68); } ctx.closePath(); ctx.stroke(); }
  ctx.beginPath(); ctx.arc(0, 0, r * .38, 0, TAU); ctx.stroke(); ctx.restore();
  ctx.fillStyle = `rgba(255,255,255,${.5 + .5 * Math.sin(T * 20)})`; ctx.beginPath(); ctx.arc(0, 0, 2.6 + 3 * k, 0, TAU); ctx.fill();
  const rr_ = r * (1 + .75 * (1 - k)); ctx.lineWidth = 4.5; ctx.strokeStyle = `rgba(24,18,38,${.5 + .4 * k})`; ctx.beginPath(); ctx.arc(0, 0, rr_, 0, TAU); ctx.stroke();   // 수축하는 경고 링
  ctx.lineWidth = 2.2; ctx.strokeStyle = `rgba(255,${130 + 100 * k},220,${.5 + .5 * k})`; ctx.beginPath(); ctx.arc(0, 0, rr_, 0, TAU); ctx.stroke();
  ctx.restore();
}
function drawScars() {
  const s = S; if (!s.scar || !s.scar.length) return;
  s.scar = s.scar.filter(o => T - o.t0 < 3.5 && T >= o.t0);
  for (const o of s.scar) {
    const a = 1 - (T - o.t0) / 3.5, x = o.x - o.cx, y = o.y - o.cy; ctx.save(); ctx.translate(x, y);
    ctx.globalAlpha = .5 * a; ctx.fillStyle = '#120820'; ctx.beginPath(); ctx.arc(0, 0, o.r * .95, 0, TAU); ctx.fill();
    ctx.globalAlpha = .55 * a; ctx.strokeStyle = '#6b2fa8'; ctx.lineWidth = 2; ctx.setLineDash([5, 6]); ctx.beginPath(); ctx.arc(0, 0, o.r * .86, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); for (let t = 0; t < 2; t++) for (let i = 0; i < 3; i++) { const an = i * TAU / 3 + t * Math.PI / 3; ctx.lineTo(Math.cos(an) * o.r * .6, Math.sin(an) * o.r * .6); } ctx.stroke(); ctx.restore();
  }
}
function bzBoomFx(z) {   // 폭발 연출 전용 파티클 (판정과 무관)
  const s = S; (s.scar = s.scar || []).push({ x: z.x, y: z.y, r: z.r, t0: T, cx: 0, cy: 0 });
  if (s.scar.length > 24) s.scar.shift();
  for (let i = 0; i < 10; i++) { const a = rnd(0, TAU), d = rnd(0, z.r * .7); s.ps.push({ x: z.x + Math.cos(a) * d, y: z.y + Math.sin(a) * d, vx: Math.cos(a) * rnd(10, 45), vy: rnd(-55, -12), l: rnd(.7, 1.2), m: 1.2, c: pick(['#ff4fd8', '#8a2be2', '#3a1070', '#c46bff', '#24093f']), s: rnd(16, 28), k: 'smoke' }); }
  for (let i = 0; i < 7; i++) { const a = rnd(0, TAU), v = rnd(70, 160); s.ps.push({ x: z.x, y: z.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, l: rnd(.5, .9), m: .9, c: i % 2 ? '#ffffff' : '#e0aaff', s: rnd(5, 8), k: 'star', g: 140, rot: rnd(0, TAU), rt: rnd(-8, 8) }); }
  for (let i = 0; i < 7; i++) { const a = rnd(0, TAU), v = rnd(60, 150); s.ps.push({ x: z.x, y: z.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, l: rnd(.5, .9), m: .9, c: '#2a0b4a', s: rnd(4, 7), k: 'tri', g: 200, rot: rnd(0, TAU), rt: rnd(-10, 10) }); }
}
/* 보스 직선 빔: 발사 — 어둠 외곽 코어 + 보라 플라즈마 파동 + 순백 고휘도 중심 + 경로 스파크 */
function drawBeamFire(b, x, y, L, k) {
  const c = Math.cos(b.ang), sn = Math.sin(b.ang), w = b.w * (.6 + .4 * k), al = Math.min(1, k * 2.2), nx = -sn, ny = c;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; const ex = x + c * L, ey = y + sn * L;
  ctx.globalAlpha = al; ctx.strokeStyle = INKC; ctx.lineWidth = w * 1.25; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ex, ey); ctx.stroke();
  ctx.strokeStyle = 'rgba(60,20,110,.95)'; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ex, ey); ctx.stroke();
  for (let ph = 0; ph < 2; ph++) {   // 플라즈마 파동 2줄
    ctx.strokeStyle = ph ? 'rgba(255,120,220,.8)' : 'rgba(176,107,255,.95)'; ctx.lineWidth = w * .22; ctx.beginPath();
    for (let d = 0; d <= L; d += 18) { const o = Math.sin(d * .045 - T * 26 + ph * Math.PI) * w * .3 * (1 - d / (L * 1.3)); d ? ctx.lineTo(x + c * d + nx * o, y + sn * d + ny * o) : ctx.moveTo(x + nx * o, y + ny * o); } ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,255,255,.98)'; ctx.lineWidth = w * .26; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ex, ey); ctx.stroke();
  ctx.shadowBlur = 0; ctx.fillStyle = '#e0aaff';
  for (let i = 0; i < 30; i++) { const d = Math.random() * L, o = (Math.random() - .5) * w * 1.7, q = Math.random() * 2.4 + 1; ctx.globalAlpha = al * (.5 + .5 * Math.random()); ctx.fillStyle = Math.random() < .35 ? '#fff' : '#c58bff'; ctx.fillRect(x + c * d + nx * o - q / 2, y + sn * d + ny * o - q / 2, q, q); }
  ctx.globalAlpha = al; const g = ctx.createRadialGradient(x, y, 2, x, y, w * 1.3); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.4, 'rgba(176,107,255,.7)'); g.addColorStop(1, 'rgba(60,10,110,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, w * 1.3, 0, TAU); ctx.fill();
  ctx.restore();
}
/* 그림자 촉수 한 가닥 (S자 꿈틀 + 잉크 외곽선 + 역광 림라이트 + 보라 맥동 점) */
function drawTentLimb(bx, by, Hh, Wb, lean, ph, pulse) {
  if (Hh < 3) return; const N = 16, pts = [];
  for (let i = 0; i <= N; i++) { const u = i / N, sx = Math.sin(u * 4.4 - T * 8.5 + ph) * Wb * 1.25 * u + lean * u * u * Hh * .35, w = Wb * Math.pow(1 - u, .8) + 1; pts.push({ x: bx + sx, y: by - Hh * u, w, u }); }
  const L_ = pts.map(p => [p.x - p.w, p.y]), R_ = pts.map(p => [p.x + p.w, p.y]);
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.beginPath(); L_.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); for (let i = R_.length - 1; i >= 0; i--) ctx.lineTo(R_[i][0], R_[i][1]); ctx.closePath();
  ctx.lineWidth = 7; ctx.strokeStyle = INKC; ctx.stroke();
  const g = ctx.createLinearGradient(bx, by, bx, by - Hh); g.addColorStop(0, '#12081f'); g.addColorStop(.6, '#2a1250'); g.addColorStop(1, '#4a2a8a'); ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = '#c58bff'; ctx.lineWidth = 2.4; ctx.beginPath(); R_.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke();   // 우측 역광 림라이트
  ctx.strokeStyle = 'rgba(120,60,190,.8)'; ctx.lineWidth = 1.4; ctx.beginPath(); L_.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke();
  for (let j = 0; j < 4; j++) { const u = ((T * 1.4 + j / 4 + ph) % 1) * .9 + .05, i = Math.min(N, Math.round(u * N)), p = pts[i];   // 표면을 따라 흐르는 마력 맥동 점
    const gg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 7); gg.addColorStop(0, 'rgba(240,210,255,.95)'); gg.addColorStop(1, 'rgba(157,78,221,0)'); ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x, p.y, 1.8, 0, TAU); ctx.fill(); }
  ctx.restore();
}
/* 보스 투사체: 털실 공 / 여우불 / 음표 / 얼음창 — 잉크 외곽선 + 비행 잔상 + 회전 */
function drawBossProj(q, x, y) {
  if (q.sd == null) q.sd = Math.random() * TAU;
  const sp = Math.hypot(q.vx, q.vy) || 1, dx = q.vx / sp, dy = q.vy / sp, ang = Math.atan2(q.vy, q.vx), nx = -dy, ny = dx, sd = q.sd;
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (q.k === 'yarn') {
    const R = q.r * 1.5, n = 16;
    for (const [lw, col] of [[5, INKC], [2.4, '#ff8fc0']]) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); for (let i = 0; i <= n; i++) { const d = R * .6 + i * 3.4, w = Math.sin(T * 18 - i * .7 + sd) * 3.2 * (i / n); const px = x - dx * d + nx * w, py = y - dy * d + ny * w; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); }
    ctx.fillStyle = INKC; ctx.beginPath(); ctx.arc(x, y, R + 2, 0, TAU); ctx.fill(); ctx.fillStyle = '#ff9ccb'; ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.clip();
    for (let j = 0; j < 5; j++) { ctx.save(); ctx.translate(x, y); ctx.rotate(T * 6 + sd + j * .65); ctx.strokeStyle = j % 2 ? '#c2457f' : '#ffd8ea'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(0, 0, R * 1.05, R * (.3 + .1 * (j % 3)), 0, 0, TAU); ctx.stroke(); ctx.restore(); }
    ctx.restore(); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(x - R * .35, y - R * .4, R * .2, 0, TAU); ctx.fill();
  } else if (q.k === 'wisp') {
    const R = q.r * 1.8;
    for (let i = 4; i >= 1; i--) { ctx.fillStyle = `rgba(150,80,240,${.14 * (5 - i)})`; ctx.beginPath(); ctx.arc(x - dx * i * 6, y - dy * i * 6, R * (.9 - i * .12), 0, TAU); ctx.fill(); }
    const flame = (sc, col, ol) => { const tail = R * 2.5 * sc * (1 + .14 * Math.sin(T * 30 + sd)), h = R * sc; ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.beginPath(); ctx.moveTo(-tail, 0); ctx.bezierCurveTo(-tail * .35, -h * 1.15, h * .9, -h * 1.15, h * 1.0, 0); ctx.bezierCurveTo(h * .9, h * 1.15, -tail * .35, h * 1.15, -tail, 0); ctx.closePath();
      if (ol) { ctx.lineWidth = 3.2; ctx.strokeStyle = INKC; ctx.stroke(); } ctx.fillStyle = col; ctx.fill(); ctx.restore(); };
    flame(1, '#4a1590', true); flame(.72, '#b48cff', false); flame(.42, '#ffffff', false);
  } else if (q.k === 'note') {
    const R = q.r * 1.55, six = (Math.round(sd * 10) & 1) === 1;
    for (let i = 1; i <= 3; i++) { ctx.strokeStyle = `rgba(224,170,255,${.5 - i * .13})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x - dx * i * 9, y - dy * i * 9, 5 + i * 3.4, ang - .85, ang + .85); ctx.stroke(); }
    ctx.translate(x, y); ctx.rotate(Math.sin(T * 8 + sd) * .3 + (six ? .2 : 0));
    const path = () => { ctx.beginPath(); ctx.moveTo(R * .75, R * .5); ctx.lineTo(R * .75, -R * 2.0); ctx.bezierCurveTo(R * 1.8, -R * 1.5, R * 1.9, -R * .7, R * 1.3, -R * .1); if (six) { ctx.moveTo(R * .75, -R * 1.2); ctx.bezierCurveTo(R * 1.8, -R * .8, R * 1.9, -R * .1, R * 1.3, R * .4); } };
    ctx.strokeStyle = INKC; ctx.lineWidth = 6; path(); ctx.stroke(); ctx.fillStyle = INKC; ctx.beginPath(); ctx.ellipse(0, R * .5, R * 1.05, R * .78, -.45, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#c58bff'; ctx.lineWidth = 2.6; path(); ctx.stroke(); ctx.fillStyle = '#e8c8ff'; ctx.beginPath(); ctx.ellipse(0, R * .5, R * .85, R * .6, -.45, 0, TAU); ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#9d4edd'; ctx.stroke();
  } else {   // lance: 다면체 빙결 창날
    const a = q.a != null ? q.a : ang; ctx.translate(x, y);
    for (let i = 1; i <= 5; i++) { const px = -Math.cos(a) * (14 + i * 7), py = -Math.sin(a) * (14 + i * 7), z = 3.6 - i * .5 + .6 * Math.sin(T * 16 + i + sd); if (z <= 0) continue; ctx.save(); ctx.translate(px + Math.sin(T * 12 + i) * 1.5, py); ctx.rotate(T * 3 + i); ctx.globalAlpha = 1 - i * .16; ctx.beginPath(); ctx.moveTo(0, -z * 1.4); ctx.lineTo(z, 0); ctx.lineTo(0, z * 1.4); ctx.lineTo(-z, 0); ctx.closePath(); ctx.lineWidth = 2; ctx.strokeStyle = INKC; ctx.stroke(); ctx.fillStyle = '#bdeaff'; ctx.fill(); ctx.restore(); }
    ctx.rotate(a); const O = [[23, 0], [5, -6.5], [-6, -4], [-14, 0], [-6, 4], [5, 6.5]], M = [2, 0], cols = ['#e6fbff', '#9fd8ff', '#4a8fd0', '#2d62a8', '#6bb6f0', '#bdeaff'];
    ctx.beginPath(); O.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.lineWidth = 6; ctx.strokeStyle = INKC; ctx.stroke();
    for (let i = 0; i < 6; i++) { const A = O[i], B = O[(i + 1) % 6]; ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.lineTo(M[0], M[1]); ctx.closePath(); ctx.fillStyle = cols[i]; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(24,18,38,.7)'; ctx.stroke(); }
    ctx.rotate(-a); const tx = Math.cos(a) * 21, ty = Math.sin(a) * 21, tw = .4 + .6 * Math.abs(Math.sin(T * 14 + sd)); ctx.fillStyle = '#fff'; ctx.globalAlpha = tw;
    ctx.beginPath(); ctx.moveTo(tx, ty - 6); ctx.lineTo(tx + 1.6, ty - 1.6); ctx.lineTo(tx + 6, ty); ctx.lineTo(tx + 1.6, ty + 1.6); ctx.lineTo(tx, ty + 6); ctx.lineTo(tx - 1.6, ty + 1.6); ctx.lineTo(tx - 6, ty); ctx.lineTo(tx - 1.6, ty - 1.6); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function drawEbu(cx, cy) {
  const s = S; ctx.save();
  for (const e of s.en) {   // 얼음창 조준선 (은은한 반투명 붉은 점선)
    if (e.dead || e.st !== 'aim') continue;
    { const ax = e.x - cx, ay = e.y - cy, bx = ax + Math.cos(e.aimA) * 340, by = ay + Math.sin(e.aimA) * 340;
      ctx.setLineDash([7, 7]); ctx.lineDashOffset = -T * 55; ctx.strokeStyle = `rgba(255,75,110,${.28 + .32 * (0.5 + 0.5 * Math.sin(T * 24))})`; ctx.lineWidth = 2.0; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); ctx.setLineDash([]); }
    ctx.fillStyle = 'rgba(255,75,110,.85)'; ctx.font = 'bold 13px DungGeunMo,sans-serif'; ctx.textAlign = 'center'; ctx.fillText('!', e.x - cx, e.y - cy - e.r - 6);
  }
  for (const e of s.en) {   // 거북 방어 / 코끼리 발구름 / 부엉이 접기 표시
    if (e.dead) continue;
    if (e.st === 'guard') { ctx.strokeStyle = 'rgba(160,230,255,.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(e.x - cx, e.y - cy, e.r + 5 + Math.sin(T * 14) * 1.5, 0, TAU); ctx.stroke(); }
    if (e.st === 'crouch' || e.st === 'fold' || e.st === 'shoot') { ctx.fillStyle = '#ff4466'; ctx.font = 'bold 14px DungGeunMo,sans-serif'; ctx.textAlign = 'center'; ctx.fillText('!', e.x - cx, e.y - cy - e.r - 6); }
  }
  for (const q of s.ebu) {
    const x = q.x - cx, y = q.y - cy;
    if (x < -30 || x > W + 30 || y < -30 || y > H + 30) continue;
    if (q.k === 'lance' || q.k === 'yarn' || q.k === 'wisp' || q.k === 'note') {
      drawBossProj(q, x, y);
    } else {
      const sp = q.k === 'spore';
      ctx.globalAlpha = .35; ctx.fillStyle = sp ? '#b07cff' : '#222'; ctx.beginPath(); ctx.arc(x, y, q.r + 3 + Math.sin(T * 12) * 1, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
      ctx.fillStyle = sp ? '#5a2a9a' : '#14101e'; ctx.beginPath(); ctx.arc(x, y, q.r, 0, TAU); ctx.fill();
      ctx.fillStyle = sp ? '#d9b8ff' : 'rgba(255,255,255,.6)'; ctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 2, 2);
    }
  }
  ctx.restore();
}
/* ---- 보스 스킬 (바닥 경고 장판 S.bzones / 직선 빔 S.beams / 스킬명 배너) ---- */
const BOSS_SIGST = new Set(['claw', 'yarn', 'wisp', 'rhythm', 'beam', 'blizzard', 'hyper_dash', 'void_lance', 'shadow_tentacles']);
const BOSS_NEWPAT = ['hyper_dash', 'void_lance', 'shadow_tentacles'];   /* 모든 보스 공용 신규 패턴 3종 (보스 스킬 3번째마다 순환) */
const BOSS_SIG = { 1: ['claw', 'yarn'], 2: ['wisp'], 3: ['rhythm'], 4: ['beam'], 5: ['blizzard'] };
/* 6~25 스테이지에도 고유 패턴 부여 (기존엔 1~5 스테이지만 있어 후반 보스가 공용 돌진/링/소환만 반복). 챕터 최종보스(X-5)는 3종, 나머지는 2종 */
{ const pool = ['claw', 'yarn', 'wisp', 'rhythm', 'beam', 'blizzard'];
  for (let n = 6; n <= 25; n++) BOSS_SIG[n] = n % 5 === 0 ? [pool[(n / 5) % 6], pool[(n / 5 + 2) % 6], pool[(n / 5 + 4) % 6]] : [pool[n % 6], pool[(n + 3) % 6]]; }
const BSK = {
  ko: { claw: '🐾 2연속 할퀴기!', yarn: '🧶 어둠 털실 공!', wisp: '🔥 여우불 6연발!', rhythm: '🎵 리듬 장판 폭발!', beam: '⚡ 그림자 초장거리 빔!', blizzard: '❄️ 눈보라 기습 빙결창!', dash: '💢 돌진!', ring: '🌀 충격파!', summon: '👥 부하 소환!' },
  jp: { claw: '🐾 2連続ひっかき！', yarn: '🧶 やみの毛糸玉！', wisp: '🔥 きつね火6連！', rhythm: '🎵 リズム爆発！', beam: '⚡ 影の超ロングビーム！', blizzard: '❄️ 吹雪の奇襲氷槍！', dash: '💢 突進！', ring: '🌀 衝撃波！', summon: '👥 手下召喚！' },
  en: { claw: '🐾 Double Claw Rush!', yarn: '🧶 Dark Yarn Balls!', wisp: '🔥 Fox-fire x6!', rhythm: '🎵 Rhythm Blast!', beam: '⚡ Shadow Mega Beam!', blizzard: '❄️ Blizzard Ice Lances!', dash: '💢 Charge!', ring: '🌀 Shockwave!', summon: '👥 Summon!' }
};
Object.assign(BSK.ko, { hyper_dash: '⚡ 초고속 그림자 돌진!', void_lance: '🔮 그림자 마력포!', shadow_tentacles: '🐙 그림자 촉수 솟구치기!' });
Object.assign(BSK.jp, { hyper_dash: '⚡ 超高速シャドウダッシュ！', void_lance: '🔮 影の魔力砲！', shadow_tentacles: '🐙 影の触手！' });
Object.assign(BSK.en, { hyper_dash: '⚡ Hyper Shadow Dash!', void_lance: '🔮 Void Lance!', shadow_tentacles: '🐙 Shadow Tentacles!' });
function bossSkill(e, k) { e.skillTxt = (BSK[OPT.lang] || BSK.ko)[k] || k; e.skillT = 1.2; }
function bossSig(e, k, dx, dy) { e.st = k; e.stT = 0; e.ph = 0; e.ang = Math.atan2(dy, dx); e.hide = false; bossSkill(e, k); if (k === 'claw' || k === 'blizzard' || BOSS_NEWPAT.includes(k)) sfx('warn'); }
function wispPos(e, i, t) { const r = 92 - 38 * clamp(t / 1.1, 0, 1), a = i / 6 * TAU + t * (4 + t * 4); return { x: e.x + Math.cos(a) * r, y: e.y - 8 + Math.sin(a) * r * .8 }; }
function bzStep(dt) {
  const s = S;
  for (const z of s.bzones) {
    z.t += dt;
    if (z.t >= z.maxT) {
      z.done = true; sfx('bomb'); s.shake = Math.max(s.shake, .1);
      if (Math.hypot(s.px - z.x, s.py - z.y) < z.r + 6) hurt();
      s.ps.push({ x: z.x, y: z.y, vx: 0, vy: 0, l: .35, m: .35, c: '#c46bff', s: z.r + 14, k: 'ring' }); bzBoomFx(z);
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, v = rnd(60, 130); s.ps.push({ x: z.x, y: z.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: rnd(.3, .5), m: .5, c: i % 2 ? '#b07cff' : '#ff9ad5', s: rnd(3, 5), k: 'sq' }); }
    }
  }
  if (s.bzones.length) s.bzones = s.bzones.filter(z => !z.done);
  for (const b of s.beams) {
    b.t += dt;
    if (b.t >= b.warnT && b.t < b.warnT + b.fireT && !b.hit) {
      const c = Math.cos(b.ang), sn = Math.sin(b.ang), px = s.px - b.x, py = s.py - b.y, al = px * c + py * sn, pd = Math.abs(px * sn - py * c);
      if (al > 0 && pd < b.w / 2 + 7 && (!b.spd || (al < b.spd * b.t + 40 && al > b.spd * b.t - 420))) { b.hit = true; hurt(); }
    }
  }
  if (s.beams.length) s.beams = s.beams.filter(b => b.t < b.warnT + b.fireT);
  if (s.tent && s.tent.length) {   // 그림자 촉수 장판: 0.95초 예고 → 0.45초 솟구침(피해 1회)
    for (const z of s.tent) {
      z.t += dt;
      if (!z.up && z.t >= .95) { z.up = true; sfx('bomb'); s.shake = Math.max(s.shake, .1); for (let i = 0; i < 9; i++) { const a = rnd(0, TAU), v = rnd(40, 110); s.ps.push({ x: z.x, y: z.y, vx: Math.cos(a) * v, vy: -rnd(110, 210), l: rnd(.45, .8), m: .8, c: i % 2 ? '#5a3b2a' : '#3b2a1f', s: rnd(4, 7), k: 'drop', g: 340 }); } for (let i = 0; i < 12; i++) { const a = rnd(0, TAU), v = rnd(50, 130); s.ps.push({ x: z.x, y: z.y, vx: Math.cos(a) * v, vy: -rnd(90, 190), l: rnd(.4, .7), m: .7, c: i % 3 ? '#2a1248' : '#9d4edd', s: rnd(3, 5), k: 'drop', g: 320 }); } }
      if (z.up && !z.hit && z.t < 1.4 && Math.hypot(s.px - z.x, s.py - z.y) < z.r + 6) { z.hit = true; hurt(); }
    }
    s.tent = s.tent.filter(z => z.t < 1.55);
  }
}
function drawBossFx(cx, cy) {
  drawBossSpecialFx(cx, cy);
  const s = S; ctx.save();
  if (s.scar && s.scar.length) for (const o of s.scar) { o.cx = cx; o.cy = cy; }
  drawScars();
  for (const z of s.bzones) drawRuneCircle(z, z.x - cx, z.y - cy);   // 고대 어둠 마법진 경고 장판
  for (const b of s.beams) {   // 직선 빔: 레이저 트랙 예고 → 플라즈마 빔
    if (b.kind === 'lance') continue;
    const x = b.x - cx, y = b.y - cy, L = 1200;
    if (b.t < b.warnT) drawLaserWarn(x, y, b.ang, clamp(b.t / b.warnT, 0, 1), b.w, L);
    else drawBeamFire(b, x, y, L, 1 - (b.t - b.warnT) / b.fireT);
  }
  for (const e of s.en) {
    if (e.dead || !e.boss) continue;
    const x = e.x - cx, y = e.y - cy;
    if (e.telA != null) drawChevronTrack(x, y, e.telA, 150, 34, Math.min(1, (e.stT || 0) / .45 + .25));   // 진행 방향 쉐브론(>>>) 돌진 예고 트랙
    if (e.st === 'blizzard' && e.ph === 2) {   // 3갈래 반투명 점선 조준선
      for (const o of [-20, 0, 20]) { const a = e.aimA + o * Math.PI / 180, bx_ = x + Math.cos(a) * 360, by_ = y + Math.sin(a) * 360;
        ctx.setLineDash([7, 7]); ctx.lineDashOffset = -T * 55; ctx.strokeStyle = `rgba(150,220,255,${.28 + .32 * (0.5 + 0.5 * Math.sin(T * 24))})`; ctx.lineWidth = 2.0; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(bx_, by_); ctx.stroke(); ctx.setLineDash([]); }
    }
    if (e.st === 'wisp' && e.wf) {   // 도깨비불 6개
      const t = e.stT;
      for (let i = 0; i < 6; i++) { if (e.wf[i]) continue; const w = wispPos(e, i, t);
        const g = ctx.createRadialGradient(w.x - cx, w.y - cy, 0, w.x - cx, w.y - cy, 11); g.addColorStop(0, 'rgba(235,210,255,.95)'); g.addColorStop(.4, 'rgba(160,90,240,.75)'); g.addColorStop(1, 'rgba(120,40,200,0)');
        ctx.fillStyle = g; ctx.fillRect(w.x - cx - 11, w.y - cy - 11, 22, 22); }
    }
    if (e.skillT > 0 && e.skillTxt) {   // ⚡ 스킬명 미니 배너 (통통 튀며 1.2초)
      const k = 1.2 - e.skillT, pop = k < .25 ? 1 + .25 * Math.sin(k / .25 * Math.PI) : 1, by = y - (e.size || 150) * .55 - 14 - Math.abs(Math.sin(k * 9)) * 5 * Math.max(0, 1 - k);
      ctx.save(); ctx.translate(x, by); ctx.scale(pop, pop); ctx.globalAlpha = Math.min(1, e.skillT * 3);
      ctx.font = 'bold 13px DungGeunMo,sans-serif'; ctx.textAlign = 'center'; const tw = ctx.measureText(e.skillTxt).width + 18;
      ctx.fillStyle = 'rgba(255,253,245,.95)'; rr(-tw / 2, -12, tw, 22, 11); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#c46bff'; ctx.stroke();
      ctx.fillStyle = '#6e4f3a'; ctx.fillText(e.skillTxt, 0, 4); ctx.restore();
    }
  }
  ctx.restore();
}
/* ================================================================
 * [추가] 보스전 특별 룰: 하늘 낙하 등장 / 폭딜 소프트 캡(paintE) / 채색 페이즈 35%·70% / 어둠 결정체 & 그로기
 * ================================================================ */
const BOSS_DROP_Z = 420, BOSS_DROP_T = .55;
const BOSS_TXT = { ko: { phase: '😈 광폭화!', groggy: '💫 그로기!' }, jp: { phase: '😈 きょうぼうか！', groggy: '💫 グロッキー！' }, en: { phase: '😈 Enraged!', groggy: '💫 Groggy!' } };
function bossDropInit(e) {
  e.phase = 0; e.phaseInv = 0; e.dpsWin = .5; e.dpsAcc = 0; e.dpsT0 = -9; e.crystals = []; e.cdMul = 1; e.groggyT = 0;
  if (S && S.mode === 'forest') {
    e.dropZ = 0; e.dropT = 0; e.x = W / 2; e.y = -60; e.vx = 0; e.vy = 0;
    if (e.introPending) { e.introPending = false; bossIntro(); }
    return;
  }
  e.dropZ = BOSS_DROP_Z; e.dropT = 0;
  e.y = S.py - 240; e.vx = e.vy = 0;   /* 지상 착지 목표점: 화면 안쪽(플레이어 위 240px)에 경고 링이 보이도록 */
}
const bossCrystalsAlive = e => { let n = 0; if (e.crystals) for (const c of e.crystals) if (!c.dead) n++; return n; };
let CRYSTAL_IMG = null;
function crystalImg() { if (!CRYSTAL_IMG) { CRYSTAL_IMG = document.createElement('canvas'); CRYSTAL_IMG.width = CRYSTAL_IMG.height = 44; } return CRYSTAL_IMG; }
function bossLand(e) {
  const s = S; e.dropZ = 0; s.shake = Math.max(s.shake, .35); sfx('bomb'); vib([60, 30, 120]);
  s.rg.push({ x: e.x, y: e.y, r: e.r, max: 150, hit: false });
  s.ps.push({ x: e.x, y: e.y, vx: 0, vy: 0, l: .5, m: .5, c: '#a45be0', s: 120, k: 'ring' }); s.ps.push({ x: e.x, y: e.y, vx: 0, vy: 0, l: .35, m: .35, c: '#ffffff', s: 70, k: 'ring' });
  burst(e.x, e.y, 26, false);
  for (const m of s.en) { if (m.dead || m.boss || m.bonus || m.crystal) continue; const dx = m.x - e.x, dy = m.y - e.y, d = Math.hypot(dx, dy) || 1; if (d < 160 + m.r) { const f = 380 * (1 - d / 220); m.kx += dx / d * f; m.ky += dy / d * f; } }
  if (e.introPending) { e.introPending = false; bossIntro(); }
}
function bossSummonCrystals(e) {
  const n = rint(2, 3), a0 = rnd(0, TAU); e.crystals = e.crystals || [];
  for (let i = 0; i < n; i++) {
    const a = a0 + i / n * TAU + rnd(-.35, .35), d = rnd(86, 104), inMap = Math.abs(e.x) < MAP_HALF - 20 && Math.abs(e.y) < MAP_HALF - 20,   /* 보스 바로 곁에서 탄생 (맵 경계 clamp 로 보스와 멀어지지 않도록 보스가 맵 안일 때만 clamp) */
      x = inMap ? clamp(e.x + Math.cos(a) * d, -MAP_HALF + 20, MAP_HALF - 20) : e.x + Math.cos(a) * d, y = inMap ? clamp(e.y + Math.sin(a) * d, -MAP_HALF + 20, MAP_HALF - 20) : e.y + Math.sin(a) * d;
    const c = { kind: 'crystal', crystal: true, owner: e, x, y, vx: 0, vy: 0, r: 17, size: 46, need: Math.max(1, Math.round(e.need * .15)), paint: 0, speed: 0, exp: 0, t: rnd(0, 6), wob: rnd(0, TAU), orbA: a, orbR: 100, bx0: e.x, by0: e.y,
      img: crystalImg(), flip: 1, flash: 0, dead: false, dyT: 0, cd: 99, st: 'walk', stT: 0, boss: false, kx: 0, ky: 0, stunT: 0, orb: 0, od: 1, ang: 0, stains: [], sq: 0, born: 0 };
    S.en.push(c); e.crystals.push(c);
    S.ps.push({ x, y, vx: 0, vy: 0, l: .45, m: .45, c: '#b36bff', s: 46, k: 'ring' });
  }
}
function bossPhase(e, n) {
  const s = S; e.phase = n; e.phaseInv = 1.1; e.phaseGo = true; e.st = 'walk'; e.stT = 0; e.wf = null; e.hide = false; e.telA = null; e.kx = e.ky = 0;
  s.shake = Math.max(s.shake, .3); sfx('bomb'); vib([80, 40, 140]);
  for (let i = 0; i < 3; i++) s.ps.push({ x: e.x, y: e.y, vx: 0, vy: 0, l: .45 + i * .12, m: .45 + i * .12, c: i % 2 ? '#7a2fc0' : '#c18cff', s: 90 + i * 40, k: 'ring' });
  burst(e.x, e.y, 20, false);
  const dx = s.px - e.x, dy = s.py - e.y, d = Math.hypot(dx, dy) || 1, safeR = 135;
  if (d < safeR) { const pushDist = Math.min(75, safeR - d); s.bpush = { vx: (dx / d) * (pushDist / .24), vy: (dy / d) * (pushDist / .24), t: .24 }; }
  e.skillTxt = (BOSS_TXT[OPT.lang] || BOSS_TXT.ko).phase; e.skillT = 1.2;
  bossSummonCrystals(e);
}
function bossPhaseCheck(e) {
  if (!e.boss || e.dead || e.phaseInv > 0 || e.dropZ > 0 || (S && (S.subStage || 1) <= 3)) return;
  if (e.phase < 1 && e.paint >= 35) bossPhase(e, 1); else if (e.phase === 1 && e.paint >= 70) bossPhase(e, 2);
}
function bossGroggy(e) {
  e.groggyT = 2.2; e.st = 'walk'; e.stT = 0; e.wf = null; e.telA = null; e.hide = false; e.crystals = []; e.skillTxt = (BOSS_TXT[OPT.lang] || BOSS_TXT.ko).groggy; e.skillT = 1.2;
  sfx('chest'); S.shake = Math.max(S.shake, .12);
}
function crystalBreak(c) {
  c.dead = true; c.dyT = .5; c.paint = 100; sfx('hit'); S.shake = Math.max(S.shake, .1); burst(c.x, c.y, 18, false);
  S.ps.push({ x: c.x, y: c.y, vx: 0, vy: 0, l: .4, m: .4, c: '#d7b3ff', s: 60, k: 'ring' });
  const b = c.owner; if (b && !b.dead && b.crystals && !b.crystals.some(x => !x.dead)) bossGroggy(b);
}
function crystalStep(c, dt) {
  const b = c.owner; c.born += dt; c.kx = c.ky = 0; c.sq = Math.max(0, c.sq - dt * 5);
  if (!b || b.dead || S.boss !== b) { c.dead = true; c.dyT = .35; c.paint = 100; return; }
  /* 보스가 움직인 만큼 수정도 그대로 함께 이동(멀리 뒤처지지 않음) → 그 위에서 궤도 위치로 부드럽게 수렴. 수정은 보스 위치를 절대 바꾸지 않는다 */
  if (c.bx0 != null) { c.x += b.x - c.bx0; c.y += b.y - c.by0; } c.bx0 = b.x; c.by0 = b.y;
  c.orbA = (c.orbA || 0) + 1.05 * dt;
  const r = c.orbR || 100, inMap = Math.abs(b.x) < MAP_HALF - 20 && Math.abs(b.y) < MAP_HALF - 20;
  let tx = b.x + Math.cos(c.orbA) * r, ty = b.y + Math.sin(c.orbA) * r * 0.85;
  if (inMap) { tx = clamp(tx, -MAP_HALF + 20, MAP_HALF - 20); ty = clamp(ty, -MAP_HALF + 20, MAP_HALF - 20); }
  const k = clamp(10 * dt, 0, 1);
  c.x += (tx - c.x) * k;
  c.y += (ty - c.y) * k;
}
/* 보스 전용 틱: true 를 돌려주면 이번 프레임의 일반 AI·이동은 건너뛴다 */
function bossSpecialStep(e, dt) {
  const s = S;
  if (e.dropZ > 0) {   /* 낙하: 0.55초 가속 낙하, 무적·충돌 없음 */
    e.dropT += dt; const k = Math.min(1, e.dropT / BOSS_DROP_T); e.dropZ = BOSS_DROP_Z * (1 - k * k); e.vx = e.vy = 0; e.kx = e.ky = 0;
    if (k >= 1) bossLand(e);
    return true;
  }
  if (bossCrystalsAlive(e) > 0) { e.paint = Math.max(0, e.paint - 2.5 * bossCrystalsAlive(e) * dt); s.bossPaint = e.paint; }   /* 어둠 회복: 초당 2.5% × 결정체 수 */
  const dx = s.px - e.x, dy = s.py - e.y, d = Math.hypot(dx, dy) || 1;
  if (e.phaseInv > 0) {   /* 페이즈 전환 1.1초: 제자리 떨림 무적 */
    e.phaseInv -= dt; e.vx = e.vy = 0; e.kx = e.ky = 0;
    if (e.phaseInv <= 0) {
      e.phaseInv = 0; if (e.phaseGo) {
        e.phaseGo = false; e.speed *= 1.18; e.cdMul = (e.cdMul || 1) * .75;
        const sg = BOSS_SIG[(s.mode && s.mode !== 'story') ? 1 + (((s.phase || 1) * 7) % 25) : CUR_STAGE.id]; if (sg && sg.length) { e.wf = null; bossSig(e, sg[(e.phase - 1) % sg.length], dx, dy); e.cd = 4.2 * (TUNE.bossCdMul || 1) * e.cdMul; }
      }
      bossPhaseCheck(e);
    }
    if (d < e.r + 7) hurt();
    return true;
  }
  if (e.groggyT > 0) {   /* 그로기 2.2초: 스턴 */
    e.groggyT -= dt; e.vx = e.vy = 0; e.st = 'walk'; e.telA = null;
    e.x += e.kx * dt; e.y += e.ky * dt; e.kx *= .82; e.ky *= .82;
    if (d < e.r + 7) hurt();
    return true;
  }
  bossPhaseCheck(e);
  return false;
}
function drawBossDropWarn(e, cx, cy) {
  const x = e.x - cx, y = e.y - cy, k = clamp(e.dropT / BOSS_DROP_T, 0, 1), R = (e.r || 46) * 1.5;
  ctx.save();
  ctx.fillStyle = `rgba(8,4,18,${.18 + .42 * k})`; ctx.beginPath(); ctx.ellipse(x, y + 8, R * (.4 + .75 * k), R * (.4 + .75 * k) * .5, 0, 0, TAU); ctx.fill();   /* 점점 커지는 어둠 그림자 */
  const rr_ = R * (3.1 - 2.0 * k), blink = Math.floor(T * 16) % 2;   /* 수축하는 붉은/보라 경고 링 */
  ctx.lineWidth = 3 + 3 * k; ctx.strokeStyle = blink ? `rgba(255,60,100,${.55 + .4 * k})` : `rgba(180,90,255,${.55 + .4 * k})`;
  ctx.beginPath(); ctx.ellipse(x, y + 8, rr_, rr_ * .5, 0, 0, TAU); ctx.stroke();
  ctx.lineWidth = 2; ctx.strokeStyle = `rgba(255,255,255,${.25 + .35 * k})`; ctx.beginPath(); ctx.ellipse(x, y + 8, R * 1.05, R * .53, 0, 0, TAU); ctx.stroke();
  ctx.restore();
}
function drawCrystal(c, cx, cy) {
  const sx = c.x - cx, sy = c.y - cy; if (sx < -90 || sx > W + 90 || sy < -90 || sy > H + 90) return;
  const dp = c.dead ? clamp(1 - c.dyT / .5, 0, 1) : 0, fl = Math.sin(c.t * 2.4 + c.wob), bob = fl * 5 - 16;
  const sc = (c.dead ? 1 + dp * .5 : 1) * (c.born < .3 ? c.born / .3 : 1) * (1 + .16 * c.sq), R = 22 * sc, al = c.dead ? 1 - dp : 1, INK = '#181226';
  ctx.save(); ctx.translate(Math.round(sx), Math.round(sy)); ctx.globalAlpha = al;
  /* 바닥 그림자 (떠오를수록 작고 옅게) */
  ctx.fillStyle = `rgba(10,4,24,${.34 - .06 * fl})`; ctx.beginPath(); ctx.ellipse(0, 14, R * (.85 - .08 * fl), 6.5 - fl, 0, 0, TAU); ctx.fill();
  /* 회전하는 마법진 점선 고리 (바닥 원근) */
  ctx.save(); ctx.translate(0, 12); ctx.scale(1, .42); ctx.lineWidth = 2.2;
  ctx.strokeStyle = 'rgba(178,102,255,.85)'; ctx.setLineDash([7, 6]); ctx.lineDashOffset = -T * 22; ctx.beginPath(); ctx.arc(0, 0, R * 1.7, 0, TAU); ctx.stroke();
  ctx.strokeStyle = 'rgba(235,200,255,.7)'; ctx.lineWidth = 1.6; ctx.setLineDash([3, 7]); ctx.lineDashOffset = T * 30; ctx.beginPath(); ctx.arc(0, 0, R * 1.3, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
  for (let i = 0; i < 6; i++) { const a = T * .8 + i * TAU / 6; ctx.fillStyle = 'rgba(224,170,255,.9)'; ctx.fillRect(Math.cos(a) * R * 1.7 - 2, Math.sin(a) * R * 1.7 - 2, 4, 4); }
  ctx.restore();
  ctx.translate(0, bob);
  /* 보라 마력 글로우 */
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, R * 1.9); g.addColorStop(0, 'rgba(190,110,255,.5)'); g.addColorStop(1, 'rgba(90,20,160,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R * 1.9, 0, TAU); ctx.fill();
  /* 다면체 보석: 점 정의 → 5개 면 (어둠/중간/빛 반사) */
  const P = { T: [0, -1.32], L: [-.78, -.18], R: [.78, -.18], B: [0, 1.18], Lc: [-.32, -.3], Rc: [.32, -.3] };
  const pt = k => [P[k][0] * R, P[k][1] * R];
  const faces = [[['T', 'L', 'Lc'], '#2c0f58'], [['T', 'Lc', 'Rc'], '#8a2be2'], [['T', 'Rc', 'R'], '#cda2ff'], [['L', 'Lc', 'Rc', 'B'], '#4d1a96'], [['Rc', 'R', 'B'], '#a45cf2']];
  ctx.lineJoin = 'round';
  for (const [ks, col] of faces) { ctx.beginPath(); ks.forEach((k, i) => { const p = pt(k); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 1.6; ctx.strokeStyle = INK; ctx.stroke(); }
  /* 굵은 코믹 잉크 외곽선 */
  ctx.beginPath(); for (const [i, k] of ['T', 'R', 'B', 'L'].entries()) { const p = pt(k); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); } ctx.closePath(); ctx.lineWidth = 3.6; ctx.strokeStyle = INK; ctx.stroke();
  /* 빛 반사 하이라이트 + 반짝임 */
  ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.moveTo(R * .16, -R * 1.02); ctx.lineTo(R * .46, -R * .42); ctx.lineTo(R * .2, -R * .42); ctx.closePath(); ctx.fill();
  const tw = .5 + .5 * Math.sin(T * 6 + c.wob), gx = -R * .38, gy = -R * .62; ctx.globalAlpha = al * (.4 + .6 * tw); ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.moveTo(gx, gy - 5); ctx.lineTo(gx + 1.6, gy - 1.6); ctx.lineTo(gx + 5, gy); ctx.lineTo(gx + 1.6, gy + 1.6); ctx.lineTo(gx, gy + 5); ctx.lineTo(gx - 1.6, gy + 1.6); ctx.lineTo(gx - 5, gy); ctx.lineTo(gx - 1.6, gy - 1.6); ctx.closePath(); ctx.fill(); ctx.globalAlpha = al;
  if (c.flash > 0) { ctx.globalAlpha = Math.min(.6, c.flash * 3.2) * al; ctx.fillStyle = '#fff'; ctx.beginPath(); ['T', 'R', 'B', 'L'].forEach((k, i) => { const p = pt(k); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }); ctx.closePath(); ctx.fill(); ctx.globalAlpha = al; }
  /* 맴도는 보라 마력 입자 4개 */
  for (let i = 0; i < 4; i++) { const a = T * 1.9 + i * TAU / 4, rr_ = R * (1.45 + .15 * Math.sin(T * 3 + i)), px = Math.cos(a) * rr_, py = Math.sin(a) * rr_ * .6 - 2, z = Math.sin(a) > 0 ? 1 : .6;
    ctx.fillStyle = i % 2 ? '#e0aaff' : '#9d4edd'; ctx.globalAlpha = al * z; ctx.beginPath(); ctx.arc(px, py, 2.6 * z + .6, 0, TAU); ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = INK; ctx.stroke(); }
  ctx.globalAlpha = al;
  /* 정화 진행도 게이지 (원형 바) */
  if (!c.dead) { const pr = clamp(c.paint / 100, 0, 1); ctx.lineCap = 'round'; ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.beginPath(); ctx.arc(0, 2, R * 1.5, 0, TAU); ctx.stroke();
    ctx.lineWidth = 3.4; ctx.strokeStyle = '#3a2a5c'; ctx.beginPath(); ctx.arc(0, 2, R * 1.5, 0, TAU); ctx.stroke();
    if (pr > 0) { ctx.strokeStyle = '#ffe066'; ctx.beginPath(); ctx.arc(0, 2, R * 1.5, -Math.PI / 2, -Math.PI / 2 + TAU * pr); ctx.stroke(); } }
  ctx.restore();
}
/* 보라 전류 아크: 매 프레임 수직 방향으로 흔들리는 지그재그 경로 + 3중 겹침 + 곁가지 스파크 */
function jagPath(x1, y1, x2, y2, amp) {
  const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy) || 1, n = Math.max(4, Math.round(d / 16)), nx = -dy / d, ny = dx / d, pts = [[x1, y1]];
  for (let i = 1; i < n; i++) { const k = i / n, o = (Math.random() - .5) * 2 * amp * Math.sin(Math.PI * k); pts.push([x1 + dx * k + nx * o, y1 + dy * k + ny * o]); }
  pts.push([x2, y2]); return pts;
}
function drawLightningArc(x1, y1, x2, y2) {
  const pts = jagPath(x1, y1, x2, y2, 11), tr = () => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); };
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.globalAlpha = .5; ctx.strokeStyle = '#9d4edd'; ctx.lineWidth = 5; tr(); ctx.stroke();
  ctx.globalAlpha = .95; ctx.strokeStyle = '#e0aaff'; ctx.lineWidth = 2.5; tr(); ctx.stroke();
  ctx.globalAlpha = 1; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; tr(); ctx.stroke();
  for (let b = 0; b < 2; b++) if (Math.random() < .3) {   /* 가끔 튀는 곁가지 스파크 */
    const i = rint(1, pts.length - 2), p = pts[i], a = Math.atan2(y2 - y1, x2 - x1) + (Math.random() < .5 ? -1 : 1) * rnd(.5, 1.2), l = rnd(12, 26), m = rnd(.4, .6);
    const qx = p[0] + Math.cos(a) * l * m + rnd(-4, 4), qy = p[1] + Math.sin(a) * l * m + rnd(-4, 4);
    ctx.strokeStyle = '#e0aaff'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(qx, qy); ctx.lineTo(p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l); ctx.stroke();
  }
  ctx.restore();
}
function drawTentacles(cx, cy) {
  const s = S; if (!s.tent || !s.tent.length) return;
  for (const z of s.tent) {
    const x = z.x - cx, y = z.y - cy; if (x < -90 || x > W + 90 || y < -130 || y > H + 90) continue;
    const k = clamp(z.t / .95, 0, 1), open = z.up ? 1 : Math.min(1, k * 1.6);
    ctx.save(); ctx.translate(x, y);
    /* 일렁이는 심연의 균열 웅덩이: 어둠 소용돌이 + 보라 거품 + 균열선 */
    const rx = z.r * (.35 + .65 * open), ry = z.r * .72 * (.35 + .65 * open);
    ctx.fillStyle = INKC; ctx.beginPath(); ctx.ellipse(0, 0, rx + 3, ry + 3, 0, 0, TAU); ctx.fill();
    const mud = ctx.createRadialGradient(0, 0, 2, 0, 0, rx); mud.addColorStop(0, 'rgba(4,0,10,1)'); mud.addColorStop(.7, 'rgba(36,10,66,.95)'); mud.addColorStop(1, 'rgba(80,28,130,.9)'); ctx.fillStyle = mud; ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, TAU); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, TAU); ctx.clip(); ctx.strokeStyle = 'rgba(176,107,255,.55)'; ctx.lineWidth = 2;
    for (let a = 0; a < 3; a++) { ctx.beginPath(); for (let i = 0; i <= 22; i++) { const u = i / 22, an = a * TAU / 3 + u * 5.2 - T * 3 + z.ph, rr = rx * u * .95; i ? ctx.lineTo(Math.cos(an) * rr, Math.sin(an) * rr * .72) : ctx.moveTo(0, 0); } ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = INKC; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';   // 가장자리로 번지는 균열
    for (let i = 0; i < 6; i++) { const a = z.ph + i * TAU / 6 + hsh_(i + z.ph) * .5, l0 = rx * .85, l1 = rx * (1.1 + .35 * hsh_(i * 2.7 + z.ph)) * open; ctx.beginPath(); ctx.moveTo(Math.cos(a) * l0, Math.sin(a) * l0 * .72); ctx.lineTo(Math.cos(a + .12) * (l0 + l1) / 2, Math.sin(a + .12) * (l0 + l1) / 2 * .72); ctx.lineTo(Math.cos(a - .05) * l1, Math.sin(a - .05) * l1 * .72); ctx.stroke(); }
    for (let i = 0; i < 7; i++) {   // 보라 거품
      const ph = (T * 1.5 + i * .31 + z.ph) % 1, bx = Math.cos(i * 2.1 + z.ph) * rx * .6, by = Math.sin(i * 2.1 + z.ph) * ry * .55 - ph * 12, br = 1.8 + 4.2 * Math.sin(ph * Math.PI);
      ctx.fillStyle = `rgba(210,150,255,${.35 * (1 - ph)})`; ctx.beginPath(); ctx.arc(bx, by, br, 0, TAU); ctx.fill(); ctx.lineWidth = 1.6; ctx.strokeStyle = `rgba(24,18,38,${.9 * (1 - ph)})`; ctx.stroke(); ctx.strokeStyle = `rgba(224,170,255,${.9 * (1 - ph)})`; ctx.lineWidth = 1; ctx.stroke();
    }
    if (!z.up) {   // 예고: 위험 범위(판정 반경) 경고 링 + 차오르는 링
      ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(24,18,38,.8)'; ctx.beginPath(); ctx.ellipse(0, 0, z.r, z.r * .72, 0, 0, TAU); ctx.stroke();
      ctx.lineWidth = 2.6; ctx.strokeStyle = `rgba(255,${70 + 60 * Math.sin(T * 18)},130,${.65 + .3 * k})`; ctx.setLineDash([7, 5]); ctx.lineDashOffset = -T * 30; ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(224,170,255,.95)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, 0, z.r * k, z.r * .72 * k, 0, 0, TAU); ctx.stroke();
    } else {   // 솟구침: 메인 촉수 + 양옆 작은 보조 촉수 2개
      const p = clamp((z.t - .95) / .45, 0, 1), ease = 1 + 2.2 * Math.pow(p - 1, 3) + 1.2 * Math.pow(p - 1, 2), shrink = z.t > 1.4 ? clamp(1 - (z.t - 1.4) / .15, 0, 1) : 1, Hh = 108 * clamp(ease, 0, 1.12) * shrink;
      drawTentLimb(-17, 2, Hh * .55, 9, -.9, z.ph + 1.7); drawTentLimb(17, 2, Hh * .5, 9, .9, z.ph + 3.4); drawTentLimb(0, 4, Hh, 20, 0, z.ph);
    }
    ctx.restore();
  }
}
function drawLance(b, cx, cy) {   // PixelFX laser-bolt 스타일: 예리한 16비트 직선 레이저 잔상 + 어둠 마력 구체
  const c = Math.cos(b.ang), sn = Math.sin(b.ang), o = b.spd * b.t;
  const x0 = b.x - cx, y0 = b.y - cy, fade = clamp((b.warnT + b.fireT - b.t) / .22, 0, 1);
  const tailLen = Math.min(o, 520);
  const ox = x0 + c * o, oy = y0 + sn * o;
  if (tailLen < 4) return;

  ctx.save();
  ctx.globalAlpha = fade;
  ctx.translate(ox, oy);
  ctx.rotate(b.ang);

  // 1) 가장 바깥쪽 은은한 보라-마젠타 레이저 광채 빔 (테이퍼 직선 꼬리)
  const gOuter = ctx.createLinearGradient(-tailLen, 0, 0, 0);
  gOuter.addColorStop(0, 'rgba(130, 50, 230, 0)');
  gOuter.addColorStop(0.55, 'rgba(168, 85, 247, 0.35)');
  gOuter.addColorStop(1, 'rgba(216, 180, 254, 0.85)');
  ctx.fillStyle = gOuter;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(-tailLen, -2);
  ctx.lineTo(-tailLen, 2);
  ctx.lineTo(0, 18);
  ctx.closePath();
  ctx.fill();

  // 2) 중간 네온 바이올렛 레이저 코어 줄기
  const gMid = ctx.createLinearGradient(-tailLen * 0.85, 0, 0, 0);
  gMid.addColorStop(0, 'rgba(192, 132, 252, 0)');
  gMid.addColorStop(0.4, 'rgba(192, 132, 252, 0.65)');
  gMid.addColorStop(1, 'rgba(243, 232, 255, 0.98)');
  ctx.fillStyle = gMid;
  ctx.beginPath();
  ctx.moveTo(4, -9);
  ctx.lineTo(-tailLen * 0.85, -1);
  ctx.lineTo(-tailLen * 0.85, 1);
  ctx.lineTo(4, 9);
  ctx.closePath();
  ctx.fill();

  // 3) 중심 순백색 고휘도 레이저 빔 + 상하 예리한 1px 픽셀 서브 빔
  const gCore = ctx.createLinearGradient(-tailLen * 0.65, 0, 8, 0);
  gCore.addColorStop(0, 'rgba(255, 255, 255, 0)');
  gCore.addColorStop(0.35, 'rgba(255, 255, 255, 0.85)');
  gCore.addColorStop(1, '#ffffff');
  ctx.fillStyle = gCore;
  ctx.fillRect(-tailLen * 0.65, -2.5, tailLen * 0.65 + 10, 5);

  ctx.fillStyle = 'rgba(233, 213, 255, 0.75)';
  ctx.fillRect(-tailLen * 0.45, -12, tailLen * 0.35, 1.5);
  ctx.fillRect(-tailLen * 0.45, 10.5, tailLen * 0.35, 1.5);

  // 4) 레이저 잔상을 따라 뒤로 흩어지는 16비트 픽셀 스파크 도트 22개
  for (let i = 0; i < 22; i++) {
    const seed = i * 19.3 + Math.floor(T * 24);
    const dx = -((hsh_(seed) * 0.92 + 0.04) * tailLen);
    const dy = (hsh_(seed + 7.1) - 0.5) * 26 * (1 + dx / (tailLen * 1.15));
    const sz = hsh_(seed + 3.4) > 0.65 ? 3 : 2;
    ctx.globalAlpha = fade * (1 + dx / tailLen) * 0.9;
    ctx.fillStyle = i % 3 === 0 ? '#ffffff' : (i % 2 ? '#e9d5ff' : '#c084fc');
    ctx.fillRect(Math.round(dx), Math.round(dy), sz, sz);
  }

  // 5) 선단 빛나는 어둠-보라 마력 구체 헤드 & 전방 에너지 노즈
  ctx.globalAlpha = fade;
  const gHead = ctx.createRadialGradient(0, 0, 2, 0, 0, 38);
  gHead.addColorStop(0, 'rgba(255, 255, 255, 1)');
  gHead.addColorStop(0.35, 'rgba(216, 180, 254, 0.9)');
  gHead.addColorStop(0.7, 'rgba(126, 34, 206, 0.45)');
  gHead.addColorStop(1, 'rgba(59, 7, 100, 0)');
  ctx.fillStyle = gHead;
  ctx.beginPath(); ctx.arc(0, 0, 38, 0, TAU); ctx.fill();

  // 코어 구체 (짙은 인디고 외곽선 + 심연의 보라 코어 + 순백 에너지 핵)
  ctx.fillStyle = INKC;
  ctx.beginPath(); ctx.arc(0, 0, 15, 0, TAU); ctx.fill();
  const cg = ctx.createRadialGradient(-2, -2, 1, 0, 0, 13);
  cg.addColorStop(0, '#ffffff');
  cg.addColorStop(0.45, '#c084fc');
  cg.addColorStop(0.85, '#3b0764');
  cg.addColorStop(1, '#1e0536');
  ctx.fillStyle = cg;
  ctx.beginPath(); ctx.arc(0, 0, 13, 0, TAU); ctx.fill();

  // 전방으로 뻗는 날렵한 레이저 촉수 플레어
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(26, 0);
  ctx.lineTo(6, -4);
  ctx.lineTo(10, 0);
  ctx.lineTo(6, 4);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}
function drawBossSpecialFx(cx, cy) {
  const s = S;
  drawTentacles(cx, cy);
  if (s.bAft && s.bAft.length) {   // 초고속 돌진 보라 잔상
    s.bAft = s.bAft.filter(o => T - o.t0 < .4 && T >= o.t0);
    for (const o of s.bAft) { if (!o.img) continue; const k = o.size / Math.max(o.img.width, o.img.height), dw = Math.round(o.img.width * k), dh = Math.round(o.img.height * k); ctx.save(); ctx.globalAlpha = .5 * (1 - (T - o.t0) / .4); ctx.translate(Math.round(o.x - cx), Math.round(o.y - cy)); ctx.scale(o.flip, 1); ctx.drawImage(sil(o.img, '#7a2fc0'), -dw / 2, -dh / 2, dw, dh); ctx.restore(); }
  }
  for (const b of s.beams) if (b.kind === 'lance') drawLance(b, cx, cy);
  for (const e of s.en) {
    if (e.dead || !e.boss || e.dropZ > 0) continue;
    const x = e.x - cx, y = e.y - cy, t = e.stT;
    if (e.st === 'hyper_dash' && t < .55) drawChevronTrack(x, y, e.ang, 260, 44, t / .55, '#b06bff');   // 초고속 돌진: 쉐브론 트랙이 게이지처럼 차오름
    if (e.st === 'void_lance' && t < 1.25) drawLaserWarn(x, y, e.ang, clamp(t / 1.25, 0, 1), 36, 1200);   // 마력포 예고: 트랙 레일 수렴 + 점멸 레이저 + 충전 구체
  }
  for (const e of s.en) {
    if (e.dead || !e.boss || e.dropZ > 0) continue;
    const x = e.x - cx, y = e.y - cy, top = y - (e.size || 150) * .55;
    if (e.crystals) for (const c of e.crystals) { if (!c.dead) drawLightningArc(x, y - 6, c.x - cx, c.y - cy - 16 + Math.sin(c.t * 2.4 + c.wob) * 5); }   /* 보스 ↔ 결정체 보라 전류 아크 */
    if (e.phaseInv > 0) {   /* 전환 무적: 보라 어둠 오라 */
      ctx.save(); ctx.globalAlpha = .35 + .25 * Math.sin(T * 40); ctx.fillStyle = '#7a2fc0'; ctx.beginPath(); ctx.arc(x, y, (e.size || 150) * .62, 0, TAU); ctx.fill();
      ctx.globalAlpha = .8; ctx.lineWidth = 3; ctx.strokeStyle = '#d9b3ff'; ctx.beginPath(); ctx.arc(x, y, (e.size || 150) * .62 + 4, 0, TAU); ctx.stroke(); ctx.restore();
    }
    if (e.groggyT > 0) {   /* 그로기: 머리 위에서 빙글빙글 도는 별 */
      ctx.save(); ctx.fillStyle = '#ffe14d'; ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 1.5;
      for (let i = 0; i < 4; i++) {
        const a = T * 5 + i * TAU / 4, sx = x + Math.cos(a) * 34, sy = top + Math.sin(a) * 9, r = 7 + (Math.sin(a) > 0 ? 2 : 0);
        ctx.beginPath(); for (let p = 0; p < 10; p++) { const rr_ = p % 2 ? r * .45 : r, aa = -Math.PI / 2 + p * Math.PI / 5; ctx.lineTo(sx + Math.cos(aa) * rr_, sy + Math.sin(aa) * rr_); } ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    }
  }
}
function enemies(dt) {
  const s = S;
  for (const e of s.en) {
    if (e.dead) continue;
    if (e.bonus) { bonusMove(e, dt); continue; }   // [추가] 보너스 동물: 추적 없이 당구공 반사 도주
    e.t += dt; e.flash = Math.max(0, e.flash - dt); e.cd -= dt; e.stT += dt; if (e.skillT > 0) e.skillT -= dt;
    if (e.crystal) { crystalStep(e, dt); continue; }
    if (e.boss && !(e.dropZ > 0)) {   /* [수정] 보스 순간이동 방지: 한 프레임에 120px 넘게 위치가 튀면(원인 불문) 직전 위치로 복구 + 콘솔에 원인 상태 기록 */
      if (e._lx != null && Math.hypot(e.x - e._lx, e.y - e._ly) > 120) { console.warn('[ABC] boss jump blocked', e.kind, e.st, (e.stT || 0).toFixed(2), Math.round(e.x - e._lx), Math.round(e.y - e._ly)); e.x = e._lx; e.y = e._ly; e.vx = e.vy = 0; e.kx = e.ky = 0; }
      e._lx = e.x; e._ly = e.y; e.kx = e.ky = 0;   /* 보스는 넉백 면역: 혹시 남은 넉백 속도도 제거 */
    }
    if (e.boss && bossSpecialStep(e, dt)) continue;
    if (e.fleeOut) {   /* 피버 종료: 공격 없이 플레이어 반대 방향으로 340px/s 도주 → 화면 밖이면 제거 */
      const fa = Math.atan2(e.y - s.py, e.x - s.px); e.x += Math.cos(fa) * 340 * dt; e.y += Math.sin(fa) * 340 * dt; e.kx = e.ky = 0;
      if (Math.abs(e.x - s.camX) > W / 2 / (s.camZ || 1) + 45 || Math.abs(e.y - s.camY) > H / 2 / (s.camZ || 1) + 45) { e.dead = true; e.dyT = 0; e.fleeGone = true; }
      continue;
    }
    const dx = s.px - e.x, dy = s.py - e.y, d = Math.hypot(dx, dy) || 1;
    let ux = dx / d, uy = dy / d, sp = e.speed;

     if (e.boss) {
      const subCur = s.subStage || 1;
      const earlyEase = subCur <= 2 ? 1.45 : subCur === 3 ? 1.25 : 1.0;
      const stCd = Math.max(.78, 1 - .009 * (((CUR_STAGE && CUR_STAGE.id) || 1) - 1));   /* 후반 스테이지일수록 패턴 주기 단축 */
      const bcd = (TUNE.bossCdMul || 1) * (e.cdMul || 1) * earlyEase * stCd; e.telA = null;
      if (e.cd <= 0 && !BOSS_SIGST.has(e.st) && e.st !== 'dash' && !(e.groggyT > 0)) {
        e.bN = (e.bN || 0) + 1;
        const sg = BOSS_SIG[(s.mode && s.mode !== 'story') ? 1 + (((s.phase || 1) * 7) % 25) : CUR_STAGE.id];
        if (subCur >= 4 && e.bN % 3 === 0) { bossSig(e, BOSS_NEWPAT[(e.bN / 3 - 1) % 3], dx, dy); e.cd = 4 * bcd; }
        else if (subCur >= 5 && sg && e.bN % 2 === 1) { bossSig(e, sg[Math.floor(e.bN / 2) % sg.length], dx, dy); e.cd = 4.2 * bcd; }
        else if (subCur <= 2) {
          e.bPat = ((e.bPat || 0) + 1) % 2;
          if (e.bPat === 0) { e.st = 'dash'; e.stT = 0; e.ang = Math.atan2(dy, dx); e.cd = 3.4 * bcd; sfx('warn'); bossSkill(e, 'dash'); }
          else { e.st = 'walk'; for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; spawn(CUR_STAGE.swarm, e.x + Math.cos(a) * 75, e.y + Math.sin(a) * 75); } e.cd = 4.4 * bcd; bossSkill(e, 'summon'); }
        } else {
          e.bPat = ((e.bPat || 0) + 1) % 3;
          if (e.bPat === 0) { e.st = 'dash'; e.stT = 0; e.ang = Math.atan2(dy, dx); e.cd = 3.2 * bcd; sfx('warn'); bossSkill(e, 'dash'); }
          else if (e.bPat === 1) { e.st = 'walk'; s.rg.push({ x: e.x, y: e.y, r: e.r, max: 165, hit: false }); e.cd = 3.5 * bcd; sfx('bomb'); bossSkill(e, 'ring'); }
          else { e.st = 'walk'; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; spawn(CUR_STAGE.swarm, e.x + Math.cos(a) * 75, e.y + Math.sin(a) * 75); } e.cd = 4.2 * bcd; bossSkill(e, 'summon'); }
        }
      }

      if (e.st === 'dash') {
        if (e.stT < 0.45) { sp = 0; e.telA = e.ang; } // 돌진 전 0.45초 붉은 직선 예고 화살표
        else if (e.stT < 1.15) { sp = 195; ux = Math.cos(e.ang); uy = Math.sin(e.ang); }
        else { e.st = 'walk'; }
      } else if (BOSS_SIGST.has(e.st)) {
        const t = e.stT;
        switch (e.st) {
          case 'claw':   // 🐾 2연속 할퀴기 돌진
            if (t < .45) { sp = 0; e.telA = e.ang; }
            else if (t < .85) { sp = 320; ux = Math.cos(e.ang); uy = Math.sin(e.ang); }
            else if (t < 1.1) { sp = 0; if (!e.ph) { e.ph = 1; e.ang = Math.atan2(dy, dx); } e.telA = e.ang; }
            else if (t < 1.5) { sp = 320; ux = Math.cos(e.ang); uy = Math.sin(e.ang); }
            else { e.st = 'walk'; e.stT = 0; }
            break;
          case 'yarn':   // 🧶 사방 4방향 1회 반사 털실 공
            sp = 0; if (!e.ph) { e.ph = 1; const o = rnd(0, TAU); for (let i = 0; i < 4; i++) { ebShot(e, o + i * Math.PI / 2, 'yarn', 150, 7); s.ebu[s.ebu.length - 1].bn = 1; s.ebu[s.ebu.length - 1].l = 5; } sfx('hit'); }
            if (t > .6) { e.st = 'walk'; e.stT = 0; }
            break;
          case 'wisp': {   // 🔥 여우불 6연발: 1.1초 회전 후 .14초 간격 발사
            sp *= .3; if (!e.wf) e.wf = [0, 0, 0, 0, 0, 0];
            for (let i = 0; i < 6; i++) if (!e.wf[i] && t >= 1.1 + i * .14) {
              e.wf[i] = 1; const w = wispPos(e, i, t), a = Math.atan2(s.py - w.y, s.px - w.x);
              s.ebu.push({ x: w.x, y: w.y, vx: Math.cos(a) * 210, vy: Math.sin(a) * 210, r: 5, k: 'wisp', l: 3, a }); sfx('hit');
            }
            if (t > 1.1 + 6 * .14 + .2) { e.st = 'walk'; e.stT = 0; e.wf = null; }
            break;
          }
          case 'rhythm': {   // 🎵 리듬 장판 4곳 + 음표 부채꼴 5발
            sp = 0; if (!e.ph) {
              e.ph = 1;
              for (let i = 0; i < 4; i++) { const a = rnd(0, TAU), rr_ = Math.sqrt(Math.random()) * 130; s.bzones.push({ x: s.px + Math.cos(a) * rr_, y: s.py + Math.sin(a) * rr_, r: 48, t: 0, maxT: 1.0, col: '200,80,200' }); }
              const a0 = Math.atan2(dy, dx); for (let i = -2; i <= 2; i++) ebShot(e, a0 + i * 15 * Math.PI / 180, 'note', 150, 6); sfx('warn');
            }
            if (t > .6) { e.st = 'walk'; e.stT = 0; }
            break;
          }
          case 'beam':   // ⚡ 그림자 초장거리 빔: 1.1초 조준 고정 → .55초 발사 + 충격파
            sp = 0;
            if (!e.ph) { e.ph = 1; s.beams.push({ x: e.x, y: e.y, ang: Math.atan2(dy, dx), w: 36, t: 0, warnT: 1.1, fireT: .55 }); }
            if (e.ph === 1 && t >= 1.1) { e.ph = 2; s.rg.push({ x: e.x, y: e.y, r: e.r, max: 160, hit: false }); sfx('bomb'); s.shake = Math.max(s.shake, .25); }
            if (t > 1.85) { e.st = 'walk'; e.stT = 0; }
            break;
          case 'hyper_dash': {   // ⚡ 초고속 그림자 돌진: 시야 밖이면 먼저 근접 접근 후 돌진 개시
            if (!e.ph && d > 270 && t < 1.8) { e.stT = 0; sp = Math.max(sp * 2.2, 165); break; }
            e.ph = 1; sp = 0; e.vx = e.vy = 0;
            if (t < .55) { if (t < .4) e.ang = Math.atan2(dy, dx); }
            else if (t < 1.0) {
              const lim = s.mode === 'endless' ? 1640 : MAP_HALF - 20;
              const c_ = Math.cos(e.ang), s_ = Math.sin(e.ang), nx_ = e.x + c_ * 460 * dt, ny_ = e.y + s_ * 460 * dt;
              if (Math.abs(nx_) <= lim || Math.abs(nx_) < Math.abs(e.x)) e.x = nx_;
              if (Math.abs(ny_) <= lim || Math.abs(ny_) < Math.abs(e.y)) e.y = ny_;
              e.flip = c_ > 0 ? -1 : 1;
              e.aT = (e.aT || 0) - dt; if (e.aT <= 0) { e.aT = .035; (s.bAft = s.bAft || []).push({ x: e.x, y: e.y, t0: T, flip: e.flip, img: e.img, size: e.size }); }
            } else if (t > 1.15) { e.st = 'walk'; e.stT = 0; }
            break;
          }
          case 'void_lance':   // 🔮 그림자 마력포: 시야 밖이면 근접 접근 후 조준·발사
            if (!e.ph && d > 310 && t < 1.8) { e.stT = 0; sp = Math.max(sp * 2.0, 150); break; }
            sp = 0; if (t < .2) e.ang = Math.atan2(dy, dx);
            if (!e.ph && t >= 1.25) { e.ph = 1; s.beams.push({ x: e.x, y: e.y, ang: e.ang, w: 36, t: 0, warnT: 0, fireT: .95, kind: 'lance', spd: 1700 }); sfx('bomb'); s.shake = Math.max(s.shake, .22); }
            if (t > 1.6) { e.st = 'walk'; e.stT = 0; }
            break;
          case 'shadow_tentacles': {   // 🐙 그림자 촉수: 보스 시야 확보 후 플레이어 주변에 출현
            if (!e.ph && d > 300 && t < 1.8) { e.stT = 0; sp = Math.max(sp * 2.0, 150); break; }
            sp = 0;
            if (!e.ph) {
              e.ph = 1; s.tent = s.tent || [];
              const lim = s.mode === 'endless' ? 1600 : MAP_HALF - 36;
              const pts = [[clamp(s.px + rnd(-22, 22), -lim, lim), clamp(s.py + rnd(-22, 22), -lim, lim)]], n = rint(7, 9);
              for (let i = 1; i < n; i++) {
                for (let tr = 0; tr < 24; tr++) {
                  const a_ = rnd(0, TAU), r_ = rnd(65, 220);
                  const x_ = clamp(s.px + Math.cos(a_) * r_, -lim, lim);
                  const y_ = clamp(s.py + Math.sin(a_) * r_, -lim, lim);
                  if (pts.every(p => Math.hypot(p[0] - x_, p[1] - y_) > 68)) { pts.push([x_, y_]); break; }
                }
              }
              pts.forEach((p, idx) => s.tent.push({ x: p[0], y: p[1], r: 30, t: -idx * 0.05, up: false, hit: false, ph: rnd(0, TAU) }));
            }
            if (t > .6) { e.st = 'walk'; e.stT = 0; }
            break;
          }
          case 'blizzard':   // ❄️ 제자리 3갈래 조준 → 얼음창 3발 발사 (갑작스러운 순간이동 제거)
            sp = 0;
            if (!e.ph) { e.ph = 2; blinkFx(e); e.aimA = Math.atan2(dy, dx); }
            if (e.ph === 2) {
              if (t < .55) e.aimA = Math.atan2(dy, dx);
              if (t >= .85) { e.ph = 3; for (const o of [-20, 0, 20]) ebShot(e, e.aimA + o * Math.PI / 180, 'lance', 260, 6); sfx('warn'); }
            }
            if (t > 1.05) { e.st = 'walk'; e.stT = 0; e.hide = false; }
            break;
        }
      }
    } else {
      switch ((TYPES[e.kind] && TYPES[e.kind].ai) || e.kind) {
        case 'chick': { const a = Math.sin(e.t * 6 + e.wob) * .35, c = Math.cos(a), sn = Math.sin(a); [ux, uy] = [ux * c - uy * sn, ux * sn + uy * c]; break; }
        case 'caterpillar': { const w = Math.sin(e.t * 3 + e.wob) * .9; [ux, uy] = [ux - uy * w, uy + ux * w]; const l = Math.hypot(ux, uy) || 1; ux /= l; uy /= l; break; }
        case 'bee':
          if (e.st === 'walk') { sp *= .8; if (e.stT > 1.4 && d < 260) { e.st = 'tele'; e.stT = 0; } }
          else if (e.st === 'tele') { sp = 0; if (e.stT > .45) { e.st = 'dash'; e.stT = 0; e.ang = Math.atan2(dy, dx); } }
          else { sp = 270; ux = Math.cos(e.ang); uy = Math.sin(e.ang); if (e.stT > .6) { e.st = 'walk'; e.stT = 0; } }
          break;
        case 'pig': if (e.st === 'walk') { if (e.cd <= 0) { e.st = 'rush'; e.stT = 0; } } else { sp *= 2.8; if (e.stT > .9) { e.st = 'walk'; e.cd = rnd(3, 4.5); } } break;
        case 'cow': if (e.cd <= 0) { e.cd = rnd(4, 5.5); s.rg.push({ x: e.x, y: e.y, r: e.r, max: 100, hit: false }); } break;
        case 'cat': { const w = Math.sin(e.t * 2 + e.wob) * .25; [ux, uy] = [ux - uy * w, uy + ux * w]; const l = Math.hypot(ux, uy); ux /= l; uy /= l; break; }
        case 'dog': if (d > 200) sp *= 1.25; break;
        /* ---- 신규 AI 10종 ---- */
        case 'hop':   // 양: 걷기 1.2s → 웅크리기 .25s → 전방 도약(2.6배, .45s)
          if (e.st === 'walk') { if (e.stT > 1.2) { e.st = 'crouch'; e.stT = 0; } }
          else if (e.st === 'crouch') { sp = 0; if (e.stT > .25) { e.st = 'leap'; e.stT = 0; e.ang = Math.atan2(dy, dx); } }
          else if (e.st === 'leap') { sp *= 2.6; ux = Math.cos(e.ang); uy = Math.sin(e.ang); if (e.stT > .45) { e.st = 'walk'; e.stT = 0; } }
          else { e.st = 'walk'; e.stT = 0; }
          break;
        case 'spit_spore': case 'ink_shot': case 'ice_lance': {   // 원거리형: 거리 유지 + 주기적 발사
          const lo = e.ai2 = e.ai2 || (TYPES[e.kind].ai === 'spit_spore' ? [150, 210] : TYPES[e.kind].ai === 'ink_shot' ? [160, 230] : [180, 260]);
          const kind = TYPES[e.kind].ai;
          if (e.st === 'walk') {
            if (d < lo[0]) { ux = -ux; uy = -uy; sp *= .9; } else if (d > lo[1]) { /* 접근 */ } else { const t_ = ux; ux = -uy * e.od; uy = t_ * e.od; sp *= .35; }
            if (e.cd <= 0 && d < 380) { e.st = kind === 'ice_lance' ? 'aim' : 'shoot'; e.stT = 0; e.aimA = Math.atan2(dy, dx); }
          } else if (e.st === 'shoot') {
            sp = 0; if (e.stT > .35) {
              const a0 = Math.atan2(dy, dx);
              if (kind === 'spit_spore') { ebShot(e, a0, 'spore', 145, 5); e.cd = 2.8; }
              else { for (const o of [-22, 0, 22]) ebShot(e, a0 + o * Math.PI / 180, 'ink', 155, 5); e.cd = 3.2; }
              sfx('hit'); e.st = 'walk'; e.stT = 0;
            }
          } else if (e.st === 'aim') {
            sp = 0; if (e.stT < .3) e.aimA = Math.atan2(dy, dx);
            if (e.stT > .55) { ebShot(e, e.aimA, 'lance', 260, 6); sfx('warn'); e.cd = 3.4; e.st = 'walk'; e.stT = 0; }
          } else { e.st = 'walk'; e.stT = 0; }
          break;
        }
        case 'swoop':   // 부엉이: 선회 → 날개 접기 → 직선 급강하(230)
          if (e.st === 'walk') {
            const t_ = ux; let tx_ = -uy * e.od, ty_ = t_ * e.od, k_ = d > 250 ? 1.2 : d < 130 ? -.9 : .15;
            ux = tx_ * .9 + ux * k_; uy = ty_ * .9 + uy * k_; const l_ = Math.hypot(ux, uy) || 1; ux /= l_; uy /= l_;
            if (e.cd <= 0 && d < 340) { e.st = 'fold'; e.stT = 0; }
          } else if (e.st === 'fold') { sp = 0; if (e.stT > .22) { e.st = 'dive'; e.stT = 0; e.ang = Math.atan2(dy, dx); } }
          else if (e.st === 'dive') { sp = 230; ux = Math.cos(e.ang); uy = Math.sin(e.ang); if (e.stT > .75) { e.st = 'walk'; e.stT = 0; e.cd = 2.5; } }
          else { e.st = 'walk'; e.stT = 0; }
          break;
        case 'strafe': {   // 게: 1.1초마다 좌우 65° 게걸음 지그재그
          e.sd = e.sd || e.od; if (e.stT > 1.1) { e.sd = -e.sd; e.stT = 0; }
          const a_ = 65 * Math.PI / 180 * e.sd, c = Math.cos(a_), sn = Math.sin(a_); [ux, uy] = [ux * c - uy * sn, ux * sn + uy * c]; sp *= 1.15; break;
        }
        case 'shell_guard':   // 거북: 4초마다 1.4초 등껍질 방어(채색 -60%) + 작은 물결 파동
          if (e.st === 'walk') { if (e.cd <= 0) { e.st = 'guard'; e.stT = 0; s.rg.push({ x: e.x, y: e.y, r: e.r, max: 75, hit: false }); sfx('bomb'); } }
          else if (e.st === 'guard') { sp = 0; if (e.stT > 1.4) { e.st = 'walk'; e.stT = 0; e.cd = 4; } }
          else { e.st = 'walk'; e.stT = 0; }
          break;
        case 'stampede': {   // 얼룩말: 직선 질주할수록 가속(1.0→1.9배), 선회력 낮음
          if (e.hd === undefined) { e.hd = Math.atan2(dy, dx); e.ramp = 0; }
          let da = Math.atan2(dy, dx) - e.hd; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
          e.hd += clamp(da, -1.1 * dt, 1.1 * dt); e.ramp = clamp(e.ramp + (Math.abs(da) < .5 ? .45 : -.9) * dt, 0, 1);
          ux = Math.cos(e.hd); uy = Math.sin(e.hd); sp *= 1 + .9 * e.ramp; break;
        }
        case 'stomp_wave':   // 코끼리: 4.5초마다 멈춰 서서 .35초 간격 2연속 충격파
          if (e.st === 'walk') { if (e.cd <= 0) { e.st = 'stomp'; e.stT = 0; e.k2 = false; s.rg.push({ x: e.x, y: e.y, r: e.r, max: 120, hit: false }); sfx('bomb'); s.shake = Math.max(s.shake, .12); } }
          else if (e.st === 'stomp') { sp = 0; if (!e.k2 && e.stT >= .35) { e.k2 = true; s.rg.push({ x: e.x, y: e.y, r: e.r, max: 120, hit: false }); sfx('bomb'); s.shake = Math.max(s.shake, .12); } if (e.stT > .6) { e.st = 'walk'; e.stT = 0; e.cd = 4.5; } }
          else { e.st = 'walk'; e.stT = 0; }
          break;
        case 'blink':   // 눈토끼: 3.6초마다 눈송이와 함께 사라졌다가 플레이어 진행 방향 측면 135px로 순간이동
          if (e.st === 'walk') { if (e.cd <= 0) { e.st = 'gone'; e.stT = 0; blinkFx(e); } }
          else if (e.st === 'gone') {
            sp = 0; if (e.stT > .4) {
              let vx_ = s.pvx || 0, vy_ = s.pvy || 0, l_ = Math.hypot(vx_, vy_); if (l_ < 1) { const a_ = rnd(0, TAU); vx_ = Math.cos(a_); vy_ = Math.sin(a_); l_ = 1; }
              const nx = vx_ / l_, ny = vy_ / l_, sd = Math.random() < .5 ? 1 : -1; e.x = s.px - ny * 135 * sd; e.y = s.py + nx * 135 * sd; e.vx = e.vy = 0;
              blinkFx(e); e.st = 'walk'; e.stT = 0; e.cd = 3.6;
            }
          } else { e.st = 'walk'; e.stT = 0; }
          break;
      }
    }
    if (s.mode === 'forest' && !e.crystal && e.st !== 'gone') {   /* 🌲 위쪽 통로에서 마을 펜스(y=502)를 향해 직진 행진 / 보스는 천천히 내려오며 y=445 에 정지 */
      if (e.boss) { if (e.st === 'walk') { if (e.y < 445) { ux = 0; uy = 1; sp = 38; } else sp = 0; } }
      else { const w_ = Math.sin(e.wob + e.t * 1.1) * .22, l_ = Math.hypot(w_, 1); ux = w_ / l_; uy = 1 / l_; }
    }
    sp *= TUNE.enSpdMul * (OPT.easyMode ? 0.85 : 1);
    const knRes = (s.mode === 'endless' && (s.phase || 1) >= 5 && !e.boss) ? Math.min(0.75, 0.08 * ((s.phase || 1) - 4)) : 0;
    if (knRes > 0) { e.kx *= (1 - knRes * 0.35); e.ky *= (1 - knRes * 0.35); }
    if (e.drillSlowT > 0) { e.drillSlowT -= dt; sp *= 0.5; }
    if (e.slowT > 0) { e.slowT -= dt; sp *= (e.slowMul || .6); }   // 비눗방울 파열 둔화
    if (e.cotT > 0) { e.cotT -= dt; sp *= .65; }                    // 솜사탕 방석 35% 둔화
    if (e.stunT > 0) { e.stunT -= dt * (1 + knRes * 1.5); sp = 0; }
    const tvx = ux * sp, tvy = uy * sp;
    const tk = clamp(TUNE.enTurn * (1 - TUNE.enInertia * 0.85) * dt, 0.04, 1);
    e.vx = (e.vx || 0) + (tvx - (e.vx || 0)) * tk;
    e.vy = (e.vy || 0) + (tvy - (e.vy || 0)) * tk;
    e.x += e.kx * dt * (1 - knRes); e.y += e.ky * dt * (1 - knRes); e.kx *= .82; e.ky *= .82;
    e.x += e.vx * dt; e.y += e.vy * dt;
    if (s.mode === 'endless' && !e.fleeOut) { e.x = clamp(e.x, -1685, 1685); e.y = clamp(e.y, -1685, 1685); }
    if (Math.abs(ux) > .2) e.flip = ux > 0 ? -1 : 1;
    if (e.boss && (!isFinite(e.x) || !isFinite(e.y)) && e._lx != null) { e.x = e._lx; e.y = e._ly; e.vx = e.vy = 0; e.kx = e.ky = 0; continue; }   /* 보스는 NaN 이어도 링 위치로 보내지 않고 직전 위치 복구 */
    if (!isFinite(e.x) || !isFinite(e.y)) { const [x, y] = ringPos(); e.x = x; e.y = y; e.vx = 0; e.vy = 0; e.kx = 0; e.ky = 0; continue; }
    if (s.mode === 'forest') {
      if (e.boss) { e.y = Math.min(e.y, 450); e.x = clamp(e.x, e.r, W - e.r); }
      else if (!e.crystal && e.y + e.r >= 502) {
        e.y = 502 - e.r; e.vy = 0; e.vx = 0;
        e.atkCd = (e.atkCd || 0) - dt;
        if (e.atkCd <= 0) {
          e.atkCd = 1.0; e.sq = 1;
          const dmgF = clamp(Math.round((e.need || 5) * 3.5), FOREST_BAL.biteClamp[0], FOREST_BAL.biteClamp[1]);
          if (!TUNE.godMode && !OPT.godMode) {
            s.fenceHp = Math.max(0, (s.fenceHp || 0) - dmgF);
            if (s.fenceHp <= 0) { s.over = 'fail'; S.overT = 0; }
          }
          s.fenceHitT = .45; s.fenceHitX = clamp(e.x, 30, W - 30);
          s.shake = .14; s.hurtF = .2; sfx('hurt'); vib(25);
          s.ps.push({ x: e.x, y: 492, vx: 0, vy: -24, l: .55, m: .55, c: '#ff6b6b', s: 12, k: 'txt', txt: '-' + dmgF });
        }
        continue;
      }
    }
    if (d < e.r + 7 && e.st !== 'gone' && !e.hide && !(e.trapT > 0)) hurt();
    if (!e.boss && !e.crystal && d > 950) { const [x, y] = ringPos(); e.x = x; e.y = y; }
  }
  // 겹침 완화: 항상 유지하되 대군 시 짝수/홀수 인덱스 교대 처리로 연산량 50% 절감
  const L = s.en; let maxR = 0;
  for (let i = 0; i < L.length; i++) { const a = L[i]; if (!a.dead && !a.boss && !a.crystal && a.r > maxR) maxR = a.r; }
  const CS = Math.max(48, Math.ceil(maxR * 1.7)), grid = new Map();
  for (let i = 0; i < L.length; i++) { const a = L[i]; if (a.dead || a.boss || a.crystal) continue;
    const key = Math.floor(a.x / CS) * 8192 + Math.floor(a.y / CS); const cell = grid.get(key); if (cell) cell.push(i); else grid.set(key, [i]); }
  const step = L.length >= 50 ? 2 : 1, startIdx = step === 2 ? ((s._sepTick = ((s._sepTick || 0) + 1) & 1)) : 0;
  for (let i = startIdx; i < L.length; i += step) { const a = L[i]; if (a.dead || a.boss || a.crystal) continue;
    const gx = Math.floor(a.x / CS), gy = Math.floor(a.y / CS);
    for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) { const cell = grid.get((gx + ox) * 8192 + (gy + oy)); if (!cell) continue;
      for (let q = 0; q < cell.length; q++) { const j = cell[q]; if (j === i) continue; const b = L[j];
        const dx = b.x - a.x, dy = b.y - a.y, m = (a.r + b.r) * .85; if (Math.abs(dx) > m || Math.abs(dy) > m) continue;
        const d = Math.hypot(dx, dy) || .01; if (d < m) { const p = (m - d) / d * (step === 2 ? 0.5 : 0.25); a.x -= dx * p; a.y -= dy * p; b.x += dx * p; b.y += dy * p; } } } }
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
  const t = (S && S.mode === 'endless' && A.endlessFloor) || A.floor, tw = M.tileW || 270, th = Math.round(tw * (t.height / t.width));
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
/* 바닥 데칼: 일반 오브젝트는 맵 전체에 일정 밀도, 검은 그림자 발자국(footprint)은 소스테이지(S.subStage 1~5)가 오를수록 비중↑ */
const DECAL_SIZE = { clover: 22, dirt: 30, footprint: 20, 'paint dirt': 38, 'paint foot': 24, paint: 40, rock: 28 };
const FOOT_FRAC = [0, .07, .17, .30, .48, .68];   // [조정] 1/5구역부터 과다 출현하지 않도록 완만하게: 7% → 17% → 30% → 48% → 68%
const isFoot = n => n.startsWith('footprint') || n.includes('_foot_sheet');
function mkDecal(n, extra) {
  const g = n.replace(/\d+$/, ''), x = rnd(-MAP_HALF, MAP_HALF), y = rnd(-MAP_HALF, MAP_HALF);
  const foot = isFoot(n) || g === 'paint foot';
  const big = Math.random() < .16, sm = Math.random() < .25;   // 크기 다양화: 큼 16% · 작음 25% · 보통
  const sz = foot ? (big ? rnd(26, 40) : sm ? rnd(9, 15) : rnd(14, 26)) : (DECAL_SIZE[g] || 22) * (big ? rnd(1.9, 2.6) : sm ? rnd(.45, .8) : rnd(.8, 1.7));
  return Object.assign({ n, x, y, s: sz, rot: foot ? rnd(0, TAU) : rnd(-.35, .35), fl: Math.random() < .5, a: foot ? .82 : 1 }, extra);
}
function footTarget(sub, nOther) { const f = FOOT_FRAC[clamp(sub || 1, 1, 5)]; return Math.round(nOther * f / (1 - f)); }
function genDecals(sub = 1) {
  const names = DECAL_NAMES.filter(n => A.decals[n]); if (!names.length) return [];
  const foot = names.filter(isFoot), other = names.filter(n => !isFoot(n)), out = [];
  const nOther = other.length ? Math.min(110, M.decalCount || 110) : 0;

  for (let i = 0; i < nOther; i++) out.push(mkDecal(pick(other)));
  const nFoot = foot.length ? (other.length ? footTarget(sub, nOther) : (M.decalCount || 170)) : 0;
  for (let i = 0; i < nFoot; i++) out.push(mkDecal(pick(foot)));
  return out;
}
/* 소스테이지가 넘어갈 때: 기존 데칼은 그대로 두고 발자국만 부드럽게 페이드인하며 추가 */
function growDecals(sub) {
  if (!S || !S.dec) return;
  const names = DECAL_NAMES.filter(n => A.decals[n]), foot = names.filter(isFoot);
  if (!foot.length) return;
  const replaceCnt = Math.min(24, Math.floor(S.dec.length * 0.18));
  for (let i = 0; i < replaceCnt; i++) {
    const idx = S.dec.findIndex(d => !isFoot(d.n));
    if (idx < 0) break;
    S.dec[idx] = mkDecal(pick(foot), { fi: T + rnd(0, 1.2) });
  }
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
    const al = d.fi ? d.a * clamp((T - d.fi) / 1.6, 0, 1) : d.a;
    if (!d.fl && Math.abs(d.rot) < 0.08) {
      if (al < 0.99) ctx.globalAlpha = al;
      ctx.drawImage(c, Math.round(sx - w / 2), Math.round(sy - h / 2), w, h);
      if (al < 0.99) ctx.globalAlpha = 1;
    } else {
      ctx.save(); ctx.translate(Math.round(sx), Math.round(sy)); ctx.rotate(d.rot); if (d.fl) ctx.scale(-1, 1);
      ctx.globalAlpha = al; ctx.drawImage(c, -w / 2, -h / 2, w, h); ctx.restore();
    }
  }
}
const SIL = new Map(); let sid = 0;
function sil(c, color) {
  if (!c._id) c._id = ++sid; const k = c._id + color; let o = SIL.get(k);
  if (!o) { o = cnv(c.width, c.height); const x = o.getContext('2d'); x.drawImage(c, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, o.width, o.height); SIL.set(k, o); }
  return o;
}
/* 외곽선+본체를 한 장으로 미리 구워 캐시 (프레임마다 8~12번 drawImage 하던 외곽선 루프 제거).
   od = 화면상 외곽선 두께(px), k = 화면 확대율(그리기 크기/원본 크기) → 원본 픽셀 기준 오프셋 od/k 로 구워서 기존과 같은 두께 유지. soft=true 면 플레이어식 2겹(바깥 28% 번짐 + 안쪽 88%) */
const BAKED_SPR = new Map();
function bakedSprite(c, olCol, od = 1.1, k = 1, soft = false) {
  if (!c._id) c._id = ++sid; const kq = Math.max(.05, Math.round(k * 100) / 100), key = c._id + '|' + olCol + '|' + od + '|' + kq + (soft ? 's' : '');
  let out = BAKED_SPR.get(key); if (out) return out;
  const o = od / kq, pad = Math.ceil(soft ? o * 1.35 : o) + 1, ol = sil(c, olCol);
  out = cnv(c.width + pad * 2, c.height + pad * 2); const x = out.getContext('2d'); x.imageSmoothingEnabled = false;
  if (soft) {
    x.globalAlpha = .28; for (const [ox, oy] of [[-1.35, 0], [1.35, 0], [0, -1.35], [0, 1.35]]) x.drawImage(ol, pad + ox * o, pad + oy * o);
    x.globalAlpha = .88; for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-.72, -.72], [.72, -.72], [-.72, .72], [.72, .72]]) x.drawImage(ol, pad + ox * o, pad + oy * o);
  } else { for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-.73, -.73], [.73, -.73], [-.73, .73], [.73, .73]]) x.drawImage(ol, pad + ox * o, pad + oy * o); }
  x.globalAlpha = 1; x.drawImage(c, pad, pad); out._pad = pad; BAKED_SPR.set(key, out);
  if (BAKED_SPR.size > 600) { const it = BAKED_SPR.keys().next(); BAKED_SPR.delete(it.value); }   /* 메모리 보호 */
  return out;
}
/* 구운 스프라이트를 (dx,dy,dw,dh) 본체 사각형 기준으로 그린다: pad 비율만큼 사방으로 확장 */
function drawBaked(b, c, dx, dy, dw, dh) { const sx = dw / c.width, sy = dh / c.height, p = b._pad; ctx.drawImage(b, dx - p * sx, dy - p * sy, b.width * sx, b.height * sy); }
function tint(c, color, a) { const o = cnv(c.width, c.height), x = o.getContext('2d'); x.drawImage(c, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = a; x.fillStyle = color; x.fillRect(0, 0, o.width, o.height); return o; }
let bossFace = null;

// 작은 도트 픽셀 하트 그리기 (정화 완료 시 머리 위로 솟아오르는 연출용)
function drawPixelHeart(x, y, scale, rot, alpha) {
  const pat = [
    '0110110',
    '1111111',
    '1111111',
    '0111110',
    '0011100',
    '0001000'
  ];
  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(rot);
  ctx.scale(scale, scale);
  // 하트 흰색 외곽 테두리
  ctx.fillStyle = '#ffffff';
  for (let r = 0; r < pat.length; r++) {
    for (let c = 0; c < pat[r].length; c++) {
      if (pat[r][c] === '1') ctx.fillRect((c - 3.5) * 2 - 1, (r - 3) * 2 - 1, 4, 4);
    }
  }
  // 하트 핑크 속살
  ctx.fillStyle = '#ff5c93';
  for (let r = 0; r < pat.length; r++) {
    for (let c = 0; c < pat[r].length; c++) {
      if (pat[r][c] === '1') ctx.fillRect((c - 3.5) * 2, (r - 3) * 2, 2, 2);
    }
  }
  ctx.restore();
}

function drawEnemy(e, cx, cy) {   // 비눗방울 감옥: 몬스터를 공중에 띄우고 무지개 구슬로 감싼다 (AD: 여러 마리를 한 거품에)
  if (!(e.trapT > 0)) return drawEnemy0(e, cx, cy);
  const lift = 9 + Math.sin(T * 4 + e.wob) * 2.5; drawEnemy0(e, cx, cy + lift);
  if (e.trapLink) return;
  let mx = e.x, my = e.y, n = 1; const mem = (e.trapMem || []).filter(o => !o.dead);
  for (const o of mem) { mx += o.x; my += o.y; n++; } mx /= n; my /= n;
  let r = Math.max(e.r + 8, (e.size || 40) * .55) * (e.trapBig || 1);
  for (const o of mem) r = Math.max(r, Math.hypot(o.x - mx, o.y - my) + o.r + 10);
  const sx = mx - cx, sy = my - cy - lift, pulse = e.trapT < .4 ? Math.sin(T * 50) * 1.5 : 0;
  ctx.save(); ctx.translate(Math.round(sx), Math.round(sy));
  ctx.fillStyle = 'rgba(190,235,255,.22)'; ctx.beginPath(); ctx.arc(0, 0, r + pulse, 0, TAU); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#6e4f3a'; ctx.stroke();
  ctx.lineWidth = 1.6; for (let i = 0; i < 6; i++) { ctx.strokeStyle = `hsla(${(T * 90 + i * 60) % 360},90%,75%,.85)`; ctx.beginPath(); ctx.arc(0, 0, r - 1 + pulse, i * TAU / 6 + T, i * TAU / 6 + T + TAU / 6.4); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.ellipse(-r * .38, -r * .45, r * .2, r * .11, -.7, 0, TAU); ctx.fill(); ctx.fillRect(Math.round(r * .3), Math.round(r * .3), 3, 3);
  ctx.restore();
}
let _stCv = null;

function drawSlowNeonAura(sx, sy, w, h, e) {
  const jf = clamp(e.jellyT / 0.45, 0, 1);
  const isShock = e.jellyEl > 0 && Math.sin(T * 26) > 0;
  const rx = Math.max(16, w * 0.46), ry = Math.max(6, rx * 0.34);
  const footY = sy + h * 0.46, topY = sy - h * 0.46;
  const cMain = isShock ? '#ffe066' : '#b197fc';
  const cGlow = isShock ? 'rgba(255, 212, 59,' : 'rgba(151, 117, 250,';

  ctx.save();
  // 1) 바닥 은은한 네온 퍼플 원형 글로우 & 2중 발광 링
  ctx.save();
  ctx.translate(sx, footY);
  ctx.scale(1, ry / rx);
  const bg = ctx.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx * 1.35);
  bg.addColorStop(0, cGlow + (0.12 * jf) + ')');
  bg.addColorStop(0.65, cGlow + (0.42 * jf) + ')');
  bg.addColorStop(1, cGlow + '0)');
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.arc(0, 0, rx * 1.35, 0, TAU); ctx.fill();
  ctx.restore();

  ctx.globalAlpha = 0.78 * jf;
  ctx.strokeStyle = cMain; ctx.lineWidth = 2.0;
  ctx.beginPath(); ctx.ellipse(sx, footY, rx, ry, 0, 0, TAU); ctx.stroke();
  ctx.globalAlpha = 0.45 * jf;
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.0;
  ctx.beginPath(); ctx.ellipse(sx, footY, rx * 0.76, ry * 0.76, 0, 0, TAU); ctx.stroke();

  // 2) 위에서 아래로 캐릭터를 감싸며 내려오는 입체 스캔 링 + 잔상 4겹
  const prog = ((T * 1.35 + (e.jellySeed || 0)) % 1);
  for (let tr = 4; tr >= 0; tr--) {
    const p = prog - tr * 0.055;
    if (p < 0 || p > 1) continue;
    const ringY = topY + (footY - topY) * p;
    const edgeFade = Math.sin(p * Math.PI);
    const trailFade = (1 - tr / 5);
    const al = edgeFade * trailFade * jf;

    // 링의 앞쪽 반원(0 ~ PI)을 선명하게 그려 몸을 입체적으로 감싸는 느낌 연출
    ctx.globalAlpha = (tr === 0 ? 0.85 : 0.32) * al;
    ctx.strokeStyle = tr === 0 ? '#f3f0ff' : cMain;
    ctx.lineWidth = tr === 0 ? 2.2 : 1.3;
    ctx.beginPath();
    ctx.ellipse(sx, ringY, rx * 0.96, ry * 0.92, 0, 0, Math.PI);
    ctx.stroke();

    // 링의 뒤쪽 반원(PI ~ TAU)은 은은하게 처리해 원근 입체감 부여
    ctx.globalAlpha = (tr === 0 ? 0.32 : 0.12) * al;
    ctx.beginPath();
    ctx.ellipse(sx, ringY, rx * 0.96, ry * 0.92, 0, Math.PI, TAU);
    ctx.stroke();
  }

  // 3) 원통 둘레를 따라 아래로 뚝뚝 떨어지는 미세 네온 입자 6개
  for (let k = 0; k < 6; k++) {
    const dp = (T * 1.6 + k * 0.17 + (e.jellySeed || 0)) % 1;
    const ang = (k / 6) * TAU + 0.4;
    const px = sx + Math.cos(ang) * (rx * 0.92);
    const py = topY + (footY - topY) * dp + Math.sin(ang) * (ry * 0.6);
    ctx.globalAlpha = Math.sin(dp * Math.PI) * 0.75 * jf;
    ctx.fillStyle = k % 2 ? '#ffffff' : cMain;
    ctx.fillRect(Math.round(px), Math.round(py), 1.5, 4.5);
  }
  ctx.restore();
}


function drawEnemy0(e, cx, cy) {
  if (e.crystal) return drawCrystal(e, cx, cy);   /* 어둠 결정체 */
  if (e.st === 'gone' || e.hide) return;   // 눈토끼 블링크 / 보스 순간이동 중
  if (e.dropZ > 0) { drawBossDropWarn(e, cx, cy); cy += e.dropZ; }   /* 보스 낙하: 지상엔 그림자·경고 링, 본체는 공중 */
  const sx = e.x - cx, sy = e.y - cy;
  if (sx < -110 || sx > W + 110 || sy < -110 || sy > H + 110) return;
  const img = e.img, k = e.size / Math.max(img.width, img.height), w = img.width * k, h = img.height * k;
  const deadProg = e.dead ? clamp(1 - e.dyT / 0.85, 0, 1) : 0;
  const bob = e.dead ? -Math.sin(Math.min(1, deadProg * 1.5) * Math.PI) * 6 : -Math.abs(Math.sin(e.t * 7)) * 2;
const shake = e.phaseInv > 0 ? Math.sin(T * 95) * 3.5 : e.st === 'tele' ? Math.sin(e.t * 60) * 2 : (e.drillSlowT > 0 ? Math.sin(T * 95 + e.wob) * 2.2 : 0);
  const dw = Math.round(w), dh = Math.round(h);

  ctx.save();
  ctx.translate(Math.round(sx + shake), Math.round(sy + bob));
  ctx.fillStyle = 'rgba(0,0,0,.22)';
  if (!(e.dropZ > 0)) { ctx.beginPath(); ctx.ellipse(0, h / 2 - 1, w * .4, 4, 0, 0, TAU); ctx.fill(); }

  if (e.dead) {
    ctx.globalAlpha = clamp(1 - deadProg * 1.15, 0, 1);
    ctx.scale(e.flip, 1);
    ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
// 보스는 정화 100% 시 컬러(pure) 모습으로 변신
    if (e.pure && deadProg < .3) { ctx.globalAlpha = (1 - deadProg / .3) * .8; ctx.drawImage(sil(e.pure, '#ffffff'), -dw / 2, -dh / 2, dw, dh); }
    ctx.restore();

    // 얼굴 위에서 작은 픽셀 하트가 솟아올라 회전하며 조금씩 커지다가 사라짐
    const hx = sx + Math.sin(deadProg * 7) * 5;
    const hy = sy - h * 0.32 - deadProg * 28;
    const hScale = 0.75 + deadProg * 0.75;
    const hRot = Math.sin(deadProg * 10) * 0.45;
    const hAlpha = deadProg < 0.65 ? 1 : (1 - deadProg) / 0.35;
    drawPixelHeart(hx, hy, hScale, hRot, hAlpha);
    return;
  }

  if (e.bonus) {   // [추가] 풀컬러 보너스 동물: 그림자 없이 반짝이 무지개 오라
    const tt = e.t, fade = e.life < 2 ? (Math.floor(tt * 10) % 2 ? .35 : 1) : 1;
    const gl = ctx.createRadialGradient(0, 0, w * .08, 0, 0, w * .8), hue = (tt * 140) % 360;
    gl.addColorStop(0, `hsla(${hue},100%,85%,.65)`); gl.addColorStop(1, `hsla(${(hue + 90) % 360},100%,80%,0)`);
    ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(0, 0, w * .8, 0, TAU); ctx.fill();
    ctx.globalAlpha = fade; ctx.save(); ctx.scale(e.flip, 1); ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
    if (e.flash > 0) { ctx.globalAlpha = Math.min(.55, e.flash * 3.2); ctx.drawImage(sil(img, '#ffffff'), -dw / 2, -dh / 2, dw, dh); }
    ctx.restore(); ctx.globalAlpha = 1;
    for (let i = 0; i < 7; i++) {
      const a = tt * 2.2 + i * TAU / 7, rad = w * (.52 + .06 * Math.sin(tt * 5 + i)), sx2 = Math.cos(a) * rad, sy2 = Math.sin(a) * rad * .8, sz = 2 + (i % 3);
      ctx.fillStyle = `hsl(${(hue + i * 50) % 360},100%,86%)`; ctx.globalAlpha = .6 + .4 * Math.sin(tt * 9 + i);
      ctx.fillRect(Math.round(sx2 - sz / 2), Math.round(sy2 - 1), sz, 2); ctx.fillRect(Math.round(sx2 - 1), Math.round(sy2 - sz / 2), 2, sz);
    }
    ctx.globalAlpha = 1; ctx.restore(); return;
  }

  // 타오르는 검은 불꽃 오라 (대군·피버타임에는 자동 경량화해 렉 방지)
  const rem = clamp(1 - e.paint / 100, 0, 1);
  const crowd = S ? S.en.length : 0;
  if (rem > 0.05 && (e.boss || crowd < 45)) {
    const flamePow = Math.pow(rem, 0.7);
    const baseCnt = e.boss ? 14 : (crowd > 24 ? 3 : 6);
    const cnt = Math.max(2, Math.round(baseCnt * flamePow));
    for (let i = 0; i < cnt; i++) {
      const seed = i * 1.9 + e.wob;
      const cycle = (e.t * (2.4 + (i % 3) * 0.45) + seed) % 1;
      const fx = Math.cos(seed * 2.3) * (w * 0.36) * (1 - cycle * 0.35);
      const fy = (h * 0.25) - cycle * (h * 0.72 * flamePow);
      const fsz = Math.max(2, Math.round((e.boss ? 8 : 5) * flamePow * (1 - cycle * 0.75)));
      ctx.globalAlpha = (1 - cycle) * 0.85 * flamePow;
      ctx.fillStyle = i % 3 === 0 ? '#2b1442' : '#0b0712';
      ctx.fillRect(Math.round(fx - fsz / 2), Math.round(fy - fsz / 2), fsz, Math.round(fsz * 1.4));
    }
    ctx.globalAlpha = 1;
  }

  if (e.boss) {
    ctx.fillStyle = e.pure ? `rgba(0,0,0,${.32 + .1 * Math.sin(e.t * 4)})` : `rgba(150,60,200,${.18 + .1 * Math.sin(e.t * 4)})`;
    ctx.beginPath(); ctx.arc(0, 0, w * .62, 0, TAU); ctx.fill();
  }

  if (e.sq > 0) { ctx.translate(0, h / 2); ctx.scale(1 + .20 * e.sq, 1 - .16 * e.sq); ctx.translate(0, -h / 2); }
  ctx.scale(e.flip, 1);
  const isSB = !!e.pure;
  const darkAlpha = Math.pow(rem, 0.5);
  const restored = 1 - darkAlpha;
  const stg = Math.min(9, Math.floor(restored * 10));
  if (!isSB && e.paint <= 0) {
    ctx.drawImage(sil(img, STAGE_C[0]), -dw / 2, -dh / 2, dw, dh);
  } else {
    const pRatio = clamp(e.paint / 100, 0, 1);
    const olCol = pRatio <= 0 ? '#1e142e' : pRatio < 0.5 ? '#3b2838' : '#6e4f3a';
    drawBaked(bakedSprite(img, olCol, 1.1, dw / img.width), img, -dw / 2, -dh / 2, dw, dh);
    if (isSB) {
      if (pRatio > .05) { ctx.globalAlpha = pRatio * pRatio * .6; ctx.drawImage(e.pure, -dw / 2, -dh / 2, dw, dh); }
      ctx.globalAlpha = 1;
    } else {
      const flick = e.paint > 0 ? .04 * Math.sin(e.t * 18) : 0;
      ctx.globalAlpha = clamp(darkAlpha + flick, 0, 1);
      ctx.drawImage(sil(img, STAGE_C[stg]), -dw / 2, -dh / 2, dw, dh);
    }
  }

  if (e.flash > 0) {
    ctx.globalAlpha = Math.min(.55, e.flash * 3.2);
    ctx.drawImage(sil(img, '#ffffff'), -dw / 2, -dh / 2, dw, dh);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  if (e.jellyT > 0) drawSlowNeonAura(sx, sy + bob, w, h, e);

  if (e.st === 'tele') {
    ctx.fillStyle = '#ff4466'; ctx.font = 'bold 14px DungGeunMo,sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('!', Math.round(sx), Math.round(sy - h / 2 - 4));
  }
  if (e.flash > 0 && e.paint > 0) {
    ctx.fillStyle = STAGE_C[stg]; const q = Math.floor(e.t * 20) % 4;
    ctx.fillRect(Math.round(sx + [-9, 8, -4, 10][q]), Math.round(sy + [-10, -6, 6, 4][q]), 3, 3);
  }
}
function drawPlayer(cx, cy) {
  const s = S, x = Math.round(s.px - cx), y = Math.round(s.py - cy);
  ctx.fillStyle = 'rgba(0,0,0,.32)'; ctx.beginPath(); ctx.ellipse(x, y + 18, 21, 7, 0, 0, TAU); ctx.fill();
  drawAtlPlayerUnder(x, y);
  drawBrushes(cx, cy, false);
  if (s.fever > 0) {   /* 🌈 피버: 파스텔 무지개 오오라 + 발밑 파동 링 + 피어오르는 별·물방울 */
    const PC = ['#ffb3c7', '#ffd0a8', '#fff0a0', '#b8f0c4', '#a8dcff', '#c9b8ff', '#ffc4ec'], pul = 1 + .08 * Math.sin(T * 6);
    ctx.save();
    let g = ctx.createRadialGradient(x, y - 4, 6, x, y - 4, 64 * pul); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(.45, 'rgba(255,230,250,.28)'); g.addColorStop(1, 'rgba(255,200,240,0)');
    ctx.fillStyle = g; ctx.fillRect(x - 70, y - 74, 140, 140);
    for (let i = 0; i < 7; i++) { const a = T * 1.6 + i * TAU / 7, bx = x + Math.cos(a) * 20, by = y - 4 + Math.sin(a) * 20 * .8, r = 34 + 4 * Math.sin(T * 5 + i);
      g = ctx.createRadialGradient(bx, by, 0, bx, by, r); g.addColorStop(0, PC[i] + 'bb'); g.addColorStop(1, PC[i] + '00'); ctx.fillStyle = g; ctx.fillRect(bx - r, by - r, r * 2, r * 2); }
    for (let k = 0; k < 3; k++) { const f = ((T * .9 + k / 3) % 1), rx = 14 + f * 34, a = 1 - f; ctx.globalAlpha = a * .85; ctx.lineWidth = 3; ctx.strokeStyle = PC[(k * 2 + Math.floor(T * 3)) % 7]; ctx.beginPath(); ctx.ellipse(x, y + 18, rx, rx * .34, 0, 0, TAU); ctx.stroke(); }
    for (let i = 0; i < 9; i++) { const f = (T * .7 + i / 9) % 1, px_ = x + Math.sin(T * 2 + i * 2.1) * (14 + 8 * f), py_ = y + 14 - f * 62, q = 3.2 * (1 - f * .5); ctx.globalAlpha = (1 - f) * .95; ctx.fillStyle = PC[i % 7];
      ctx.beginPath(); if (i % 2) { for (let p = 0; p < 10; p++) { const rr_ = p % 2 ? q * .45 : q * 1.5, aa = -Math.PI / 2 + p * Math.PI / 5; ctx.lineTo(px_ + Math.cos(aa) * rr_, py_ + Math.sin(aa) * rr_); } ctx.closePath(); } else { ctx.arc(px_, py_, q, 0, TAU); } ctx.fill(); }
    ctx.restore();
  }
  if (s.boost > 0) {
    const g = ctx.createRadialGradient(x, y, 4, x, y, 42 + Math.sin(T * 12) * 3); g.addColorStop(0, 'rgba(255,240,150,.8)'); g.addColorStop(1, 'rgba(255,200,40,0)');
    ctx.fillStyle = g; ctx.fillRect(x - 50, y - 50, 100, 100);
    for (let i = 0; i < 6; i++) { const a = T * 4 + i * TAU / 6; ctx.fillStyle = '#ffe680'; ctx.fillRect(Math.round(x + Math.cos(a) * 26), Math.round(y + Math.sin(a) * 26), 3, 3); }
  }
  const blink = s.inv > 0 && Math.floor(s.inv * 14) % 2 === 0;
  const isFast = s.moving && (s.boost > 0 || s.fever > 0 || s.rapidT > 0 || s.cafe === 'carrot' || (s.up.boots | 0) >= 1);
  const anim = (isFast && (isBrushRun() ? (A.runNo || A.runGun) : A.runGun)) || (isBrushRun() && (A.walkNo || A.stand)) || A.walkGun || A.walkNo || A.stand || (A._fb || (A._fb = fallbackPlayerAnim()));
  const pf = s.mode === 'forest' ? 6 : s.face;   /* 숲길: 이동 중에도 항상 위쪽 스프라이트 */
  const c = anim.get(pf, s.walkT), h = Math.round(56 * CHAR_SCALE), w = c.width * h / c.height;
  const bob = s.moving ? (anim.frames > 1 ? 0 : -Math.abs(Math.sin(s.walkT * 10)) * 3) : Math.sin(s.walkT * 3) * -1;
  const dx = Math.round(-w / 2), dy = Math.round(-h), dw = Math.round(w), dh = Math.round(h);

  ctx.save(); ctx.globalAlpha = s.over === 'fail' ? Math.max(0, 1 - s.overT) : blink ? .35 : 1;
  ctx.translate(x, Math.round(y + 18 + bob));
  if (s.moving) { const bb_ = Math.sin(s.walkT * 10); ctx.scale(1 + .02 * bb_, 1 - .02 * bb_); }   // 은은한 걸음 박자 탄성
  if (FLIPD.includes(DIRN[pf])) ctx.scale(-1, 1);

  // 1) 1.0px 슬림 검정 외곽선 + 바깥쪽 1.3px 은은한 반투명 페더링 테두리
const bSpr = c.width > 0 ? bakedSprite(c, '#18141e', 1.0, dw / c.width, true) : null;
if (bSpr && bSpr.width > 0) drawBaked(bSpr, c, dx, dy, dw, dh); else ctx.drawImage(c, dx, dy, dw, dh);
   /* 슬림 외곽선+페더링+본체를 한 장으로 */
  ctx.restore();

  drawBrushes(cx, cy, true); drawBow(x, y);
  drawAtlPlayerOver(x, y);
  if (S.shield > 0) drawBubbleShield(x, y - 18);
  if (s.muzzle > 0) { ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(x + Math.cos(s.aim) * 24 * CHAR_SCALE) - 2, Math.round(y + 4 + Math.sin(s.aim) * 16 * CHAR_SCALE) - 2, 4, 4); }
}

function drawBubbleShield(x, y) {   // 🫧 고퀄 비눗방울 보호막: 파스텔 그라데이션 + 탄성 호흡 + 회전 무지개 간섭무늬 + 초승달 하이라이트 + 반짝이
  const R = 42, br = Math.sin(T * 5) * .035, rx = R * (1 + br), ry = R * (1 - br), PC = ['#ffb3c7', '#ffd0a8', '#fff0a0', '#b8f0c4', '#a8dcff', '#c9b8ff', '#ffc4ec'];
  ctx.save(); ctx.translate(x, y); ctx.scale(rx / R, ry / R);
  const g = ctx.createRadialGradient(-R * .3, -R * .35, R * .1, 0, 0, R);
  g.addColorStop(0, 'rgba(255,255,255,.05)'); g.addColorStop(.55, 'rgba(176,226,255,.12)'); g.addColorStop(.82, 'rgba(255,192,236,.24)'); g.addColorStop(1, 'rgba(196,172,255,.40)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill();
  ctx.lineCap = 'butt';
  for (let i = 0; i < 7; i++) { const a0 = T * .7 + i * TAU / 7; ctx.strokeStyle = PC[i]; ctx.globalAlpha = .62; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.arc(0, 0, R - 1.8, a0, a0 + TAU / 7 + .06); ctx.stroke(); }
  for (let i = 0; i < 7; i++) { const a0 = -T * .45 + i * TAU / 7 + 1; ctx.strokeStyle = PC[(i + 3) % 7]; ctx.globalAlpha = .26; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, R - 5.6, a0, a0 + TAU / 7 + .05); ctx.stroke(); }
  ctx.globalAlpha = .6; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke();
  ctx.globalAlpha = .95; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, R * .78, Math.PI * 1.06, Math.PI * 1.5); ctx.arc(R * .08, R * .08, R * .72, Math.PI * 1.5, Math.PI * 1.06, true); ctx.closePath(); ctx.fill();
  const tw = .6 + .4 * Math.sin(T * 7), sx = Math.cos(.8) * R * .68, sy = Math.sin(.8) * R * .68;
  ctx.globalAlpha = tw; ctx.beginPath(); ctx.arc(sx, sy, 2.1, 0, TAU); ctx.fill();
  ctx.lineWidth = 1; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.moveTo(sx - 4, sy); ctx.lineTo(sx + 4, sy); ctx.moveTo(sx, sy - 4); ctx.lineTo(sx, sy + 4); ctx.stroke();
  ctx.restore();
}
function drawItems(cx, cy) {
  const z = (S && S.camZ) || 1, vw = W / z, vh = H / z;
  for (const it of S.it) {
    const sx = it.x - cx, sy = it.y - cy + it.oy;
    // 시야 배율(camZ)에 맞춰 화면 내 아이템 누락 없이 전부 표시
    if (sx < -40 || sx > vw + 40 || sy < -40 || sy > vh + 40) continue;
    const bob = Math.sin(it.t * 5) * 2, img = A.items[it.type], fl = it.type !== 'exp' && it.t > 19 && Math.floor(it.t * 6) % 2 === 0;
    if (fl) continue;
    if (it.type === 'exp') {
      const ix = Math.round(sx), iy = Math.round(sy + bob * 0.6), v = it.v || 1;
      // 경험치량(v)별 5단계 색상: 하늘(1+) → 민트(3+) → 레몬(8+) → 핑크(20+) → 보라(50+)
      const col = v >= 50 ? '#b197fc' : v >= 20 ? '#ff7eb3' : v >= 8 ? '#ffe066' : v >= 3 ? '#63e6be' : '#74c0fc';
      const sz = v >= 50 ? 5 : v >= 8 ? 4 : 3;
      ctx.fillStyle = '#181226';
      ctx.fillRect(ix - 2, iy - 2, sz + 2, sz + 2);
      ctx.fillStyle = col;
      ctx.fillRect(ix - 1, iy - 1, sz, sz);
      if (v >= 8 || Math.sin(it.t * 9 + it.x) > 0.35) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(ix - 1, iy - 1, 1.5, 1.5);
      }
      continue;
    }
    ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(sx, it.y - cy + 8, Math.max(3, 6 + it.oy * 0.04), 2.5, 0, 0, TAU); ctx.fill();
    if (img) {
      const zsz = 22, k = zsz / Math.max(img.width, img.height);
      const iw = Math.round(img.width * k), ih = Math.round(img.height * k), ix = Math.round(sx - iw / 2), iy = Math.round(sy - ih / 2 + bob);
      const ol = sil(img, '#6e4f3a');
      ctx.drawImage(ol, ix - 1.1, iy, iw, ih); ctx.drawImage(ol, ix + 1.1, iy, iw, ih);
      ctx.drawImage(ol, ix, iy - 1.1, iw, ih); ctx.drawImage(ol, ix, iy + 1.1, iw, ih);
      ctx.drawImage(img, ix, iy, iw, ih);
    } else {
      ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText({ 'hp+1': '❤️', magnet: '🧲', boost: '⚡', bome: '💣' }[it.type], sx, sy + 5 + bob);
    }
  }
    // 마리오 동전 스타일: 캐릭터 머리 위에서 경쾌하게 퐁! 튀어 올랐다가 정점에서 빙글 돌며 반짝 사라짐
  if (S.pickFx) {
    const pf = S.pickFx;
    const prog = 1 - (pf.t / pf.max); // 0 -> 1 진행도
    const jump = Math.sin(Math.min(1, prog * 1.25) * Math.PI) * 28; // 포물선으로 28px 퐁! 솟구침
    const spin = Math.cos(prog * Math.PI * 3); // 동전처럼 가로로 빙글빙글 회전하는 입체감
    const px = Math.round(S.px - cx), py = Math.round(S.py - cy - 46 * CHAR_SCALE - jump);
    const img = A.items[pf.type];
    ctx.save();
    ctx.globalAlpha = prog < 0.75 ? 0.92 : (1 - prog) * 3.6;
    ctx.translate(px, py);
    ctx.scale(Math.max(0.15, Math.abs(spin)), 1); // 마리오 코인 회전 원근 효과
    if (img) {
      const zsz = 22, k = zsz / Math.max(img.width, img.height);
      ctx.drawImage(img, Math.round(-img.width * k / 2), Math.round(-img.height * k / 2), Math.round(img.width * k), Math.round(img.height * k));
    } else {
      ctx.font = '16px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText({ exp: '⭐', 'hp+1': '❤️', magnet: '🧲', boost: '⚡', bome: '💣' }[pf.type], 0, 5);
    }
    ctx.restore();
    // 사라지는 정점에서 십자 반짝이 별가루 톡!
    if (prog > 0.65) {
      ctx.save(); ctx.fillStyle = '#fff9c4'; ctx.globalAlpha = (1 - prog) * 2.5;
      const sp = (prog - 0.65) * 26;
      ctx.fillRect(px - sp, py - sp, 3, 3); ctx.fillRect(px + sp, py - sp, 3, 3);
      ctx.fillRect(px - sp, py + sp, 3, 3); ctx.fillRect(px + sp, py + sp, 3, 3);
      ctx.restore();
    }
  }
}

function drawGhosts(cx, cy) {
  const s = S; if (!s.ghosts.length) return;
  const h = Math.round(56 * CHAR_SCALE);
  ctx.save();
  for (const g of s.ghosts) {
    const c = g.c, w = c.width * h / c.height, o = sil(c, g.col);
    const ox = (g.face === 2 || g.face === 6) ? 4 : 0;
    ctx.globalAlpha = .42 * clamp(g.l / g.m, 0, 1); ctx.save(); ctx.translate(Math.round(g.x - cx) + ox, Math.round(g.y - cy + 18));
    if (g.flip) ctx.scale(-1, 1); ctx.drawImage(o, Math.round(-w / 2), -h, Math.round(w), h); ctx.restore();
  }
  ctx.restore();
}
function drawBullets(cx, cy) {
  ctx.save(); ctx.globalAlpha = .85;
  for (const b of S.bu) {
 const hop = b.hopZ || 0, sx = b.x - cx, sy = b.y - cy - hop, im = b.bub && A.fx.bubble ? A.fx.bubble : (A.bubble.length ? A.bubble[b.img % A.bubble.length] : null);
 if (hop > 0.5) { ctx.fillStyle = 'rgba(30,20,43,0.26)'; ctx.beginPath(); ctx.ellipse(sx, b.y - cy + 4, 4 * (b.sz || 1), 2, 0, 0, TAU); ctx.fill(); }
    if (b.rf) {   // 🎯 라이플: 고압 물방울 연사 (짧은 물줄기 꼬리 + 둥근 방울 헤드)
      const sp = Math.hypot(b.vx, b.vy) || 1, ux = b.vx / sp, uy = b.vy / sp, len = b.rail ? 36 : b.gold ? 16 : 11;
      const rbw = b.evf && b.evf.rbw, seq = b.evf && b.evf.rbwSeq >= 0 ? b.evf.rbwSeq : -1, seqCol = seq >= 0 ? RAINBOW[seq] : null;
      const mainCol = seqCol || (b.rail || b.gold ? '#ffd24a' : rbw ? `hsl(${(T * 320) % 360},95%,72%)` : '#7fd4ff');
      ctx.save(); ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const t0 = i / 4, t1 = (i + 1) / 4; ctx.globalAlpha = .55 * (1 - t0); ctx.lineWidth = (b.rail ? 5 : 3.6) * (1 - t0 * .6);
        ctx.strokeStyle = mainCol;
        ctx.beginPath(); ctx.moveTo(sx - ux * len * t0, sy - uy * len * t0); ctx.lineTo(sx - ux * len * t1, sy - uy * len * t1); ctx.stroke();
      }
      ctx.globalAlpha = .95;
      if (im && !b.rail) {
        const z = 11 * (b.sz || 1), k = z / Math.max(im.width, im.height);
        ctx.drawImage(im, Math.round(sx - im.width * k / 2), Math.round(sy - im.height * k / 2), Math.round(im.width * k), Math.round(im.height * k));
      } else {
        const rad = b.rail ? 5 : 4.2;
        ctx.fillStyle = mainCol; ctx.beginPath(); ctx.arc(sx, sy, rad, 0, TAU); ctx.fill();
        ctx.lineWidth = 1.2; ctx.strokeStyle = '#6e4f3a'; ctx.stroke();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(sx - 1.3, sy - 1.4, 1.4, 0, TAU); ctx.fill();
      }
      ctx.restore();
      continue;
    }
    if (b.gold) { const sp = Math.hypot(b.vx, b.vy) || 1; for (let i = 1; i <= 4; i++) { ctx.globalAlpha = .55 - i * .11; ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.arc(sx - b.vx / sp * i * 5, sy - b.vy / sp * i * 5, 3.2 - i * .5, 0, TAU); ctx.fill(); } ctx.globalAlpha = .85; }
    if (!b.gold) {   // 물방울 꼬리
      const sp_ = Math.hypot(b.vx, b.vy) || 1, ux = b.vx / sp_, uy = b.vy / sp_; ctx.save(); ctx.fillStyle = PASTEL[(b.img | 0) % 8];
      for (let i = 1; i <= 3; i++) { ctx.globalAlpha = .34 - i * .07; ctx.beginPath(); ctx.arc(sx - ux * i * 5.5, sy - uy * i * 5.5, (b.bub ? 4.6 : 3.4) * (b.sz || 1) * (1 - i * .18), 0, TAU); ctx.fill(); }
      ctx.restore();
    }
    if (im) { const z = (b.bub ? 18 : 12) * (b.sz || 1), k = z / Math.max(im.width, im.height); ctx.drawImage(im, Math.round(sx - im.width * k / 2), Math.round(sy - im.height * k / 2), Math.round(im.width * k), Math.round(im.height * k)); }
    else { ctx.fillStyle = PASTEL[b.img % 8]; ctx.beginPath(); ctx.arc(sx, sy, 5 * (b.sz || 1), 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillRect(Math.round(sx - 2), Math.round(sy - 3), 2, 2); }
    if (b.big) {   // 왕방울: 반짝이는 무지개 테두리 물결
      const R = 6.5 * (b.sz || 1); ctx.lineWidth = 1.6; ctx.globalAlpha = .9;
      for (let i = 0; i < 14; i++) { const a0 = i * TAU / 14, a1 = a0 + TAU / 14 + .05, w = 1 + .1 * Math.sin(T * 9 + i * 1.3); ctx.strokeStyle = `hsl(${(T * 160 + i * 26) % 360},95%,72%)`; ctx.beginPath(); ctx.arc(sx, sy, R * w, a0, a1); ctx.stroke(); }
      ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillRect(Math.round(sx - R * .5), Math.round(sy - R * .55), 2, 2); ctx.globalAlpha = .85;
    }
  }
  for (const g of (S.prism || [])) {   // 💎 크리스탈 프리즘 궤적: 영롱한 아이스 시안 외광 + 순백색 레이저 코어
    const a = clamp(g.l / (g.m || .55), 0, 1), sx = g.x - cx, sy = g.y - cy;
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(g.ang || 0);
    const len = 16 * a + 5, w = 6 * a + 2;
    ctx.globalAlpha = a * 0.45;
    ctx.fillStyle = '#5ce1ff';
    ctx.fillRect(-len / 2, -w / 2, len, w);
    ctx.globalAlpha = a * 0.85;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-len * 0.4, -w * 0.18, len * 0.8, w * 0.36);
    ctx.restore();
  }
  ctx.restore();
}
function drawPencils(cx, cy) {
  for (const p of S.pc) {
    const sx = p.x - cx, sy = p.y - cy;
    const aimAng = p.ang != null ? p.ang : Math.atan2(p.vy, p.vx);
    const thrust = Math.sin(p.rot * 2.5) * 2.5;

    ctx.save();
const vibX = p.hitSlowT > 0 ? Math.sin(T * 105) * 2.2 : 0, vibY = p.hitSlowT > 0 ? Math.cos(T * 95) * 2.2 : 0;
ctx.translate(sx + Math.cos(aimAng) * thrust + vibX, sy + Math.sin(aimAng) * thrust + vibY);
    // 기준 좌표계를 '진행 방향(aimAng) = 위쪽(-Y)'으로 고정
    ctx.rotate(aimAng + Math.PI / 2);

    const im = A.upg.pencil;
    const z = 36;

    // 1) 연필 이미지가 진행 방향(파동 축 -Y)을 화살표처럼 정면으로 바라보도록 정렬
    ctx.save();
    ctx.rotate(-Math.PI / 2);
    if (im) {
      const k = z / Math.max(im.width, im.height);
      const dw = Math.round(im.width * k), dh = Math.round(im.height * k);
      const dx = Math.round(-dw / 2), dy = Math.round(-dh / 2);
      const ol = sil(im, '#6e4f3a');
      ctx.drawImage(ol, dx - 1.1, dy, dw, dh);
      ctx.drawImage(ol, dx + 1.1, dy, dw, dh);
      ctx.drawImage(ol, dx, dy - 1.1, dw, dh);
      ctx.drawImage(ol, dx, dy + 1.1, dw, dh);
      ctx.drawImage(im, dx, dy, dw, dh);
    } else {
      ctx.fillStyle = '#6e4f3a'; ctx.fillRect(-8, -15, 16, 26);
      ctx.fillStyle = '#ffb347'; ctx.fillRect(-7, -14, 14, 24);
    }
    ctx.restore();

    // 2) 연필의 뾰족한 끝(tipY = -z * 0.56)에서부터 파동 고리가 생성되어 앞쪽으로 퍼져나감
    const tipY = -z * 0.56;
    for (let i = 0; i < 4; i++) {
      const phase = (p.rot * 0.35 + i * 0.25) % 1;
      const ringY = tipY - phase * 18;
      const rx = 3 + phase * 16;
      const ry = 1.5 + phase * 3.8;
      const wobble = Math.sin(p.rot * 1.4 + i * 1.5) * 0.14;

      ctx.save();
      ctx.translate(0, ringY);
      ctx.rotate(wobble);
      ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - phase) * 0.85})`;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
      ctx.stroke();

      ctx.strokeStyle = `hsla(${(T * 420 + i * 85) % 360}, 95%, 68%, ${(1 - phase) * 0.95})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }
}
function drawFx(cx, cy) {
  for (const r of S.rg) {   // 충격파 링: 안쪽 보라 그림자 파동 + 잉크 링 + 바깥 흰 충격선 + 링을 따라 튀는 어둠 불꽃
    const f = clamp(r.r / r.max, 0, 1), fa = 1 - f, x = r.x - cx, y = r.y - cy, R = Math.max(2, r.r);
    ctx.save();
    const gi = ctx.createRadialGradient(x, y, Math.max(0, R - 26), x, y, R); gi.addColorStop(0, 'rgba(90,30,150,0)'); gi.addColorStop(1, `rgba(90,30,150,${.38 * fa + .08})`); ctx.fillStyle = gi; ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.fill();
    ctx.lineWidth = 7; ctx.strokeStyle = `rgba(24,18,38,${.55 * fa + .25})`; ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.stroke();
    ctx.lineWidth = 3.4; ctx.strokeStyle = `rgba(176,107,255,${.85 * fa + .15})`; ctx.stroke();
    ctx.lineWidth = 1.6; ctx.strokeStyle = `rgba(255,255,255,${.75 * fa + .1})`; ctx.beginPath(); ctx.arc(x, y, R + 5, 0, TAU); ctx.stroke();
    const n = Math.min(28, Math.max(8, Math.round(R / 7))), fr = Math.floor(T * 18);
    for (let i = 0; i < n; i++) { const a = i / n * TAU + hsh_(i + fr * .37) * .3, h = 4 + hsh_(i * 3.1 + fr) * 9, bx = x + Math.cos(a) * R, by = y + Math.sin(a) * R, ox = Math.cos(a), oy = Math.sin(a);
      ctx.fillStyle = i % 3 ? `rgba(42,11,74,${.9 * fa + .1})` : `rgba(255,95,168,${.9 * fa + .1})`; ctx.beginPath(); ctx.moveTo(bx - oy * 2.2, by + ox * 2.2); ctx.lineTo(bx + ox * h, by + oy * h); ctx.lineTo(bx + oy * 2.2, by - ox * 2.2); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  }
  const zf = (S && S.camZ) || 1, vwf = W / zf + 60, vhf = H / zf + 60;
  for (const p of S.ps) {
    const a = clamp(p.l / p.m, 0, 1), sx = p.x - cx, sy = p.y - cy;
    if (sx < -60 || sx > vwf || sy < -60 || sy > vhf) continue;
    if (p.k === 'ring') {
      const rad = (1 - a) * p.s + 4;
      ctx.save(); ctx.globalAlpha = a * 0.75; ctx.strokeStyle = p.c; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(sx, sy, rad, 0, TAU); ctx.stroke(); ctx.restore();
      continue;
    }
    if (p.k === 'smoke') {   // 보라-마젠타 화염 연기 구름 (겹친 퍼프)
      const mr = p.s * (1.5 - a * .5); ctx.save(); ctx.globalAlpha = a * .6; ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(sx, sy, mr, 0, TAU); ctx.arc(sx - mr * .6, sy + mr * .25, mr * .7, 0, TAU); ctx.arc(sx + mr * .6, sy - mr * .2, mr * .7, 0, TAU); ctx.fill();
      ctx.globalAlpha = a * .22; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(sx - mr * .25, sy - mr * .3, mr * .4, 0, TAU); ctx.fill(); ctx.restore(); continue;
    }
    if (p.k === 'txt') {
      ctx.globalAlpha = a; ctx.font = 'bold 11px DungGeunMo,sans-serif'; ctx.textAlign = 'center';
      ctx.fillStyle = '#181226'; ctx.fillText(p.txt, Math.round(sx) + 1, Math.round(sy) + 1);
      ctx.fillStyle = p.c; ctx.fillText(p.txt, Math.round(sx), Math.round(sy));
      continue;
    }

    if (p.k === 'feather' || p.k === 'leaf' || p.k === 'heart' || p.k === 'star' || p.k === 'tri' || p.k === 'drop' || p.k === 'line') {
      ctx.save(); ctx.globalAlpha = Math.min(1, a * 1.4); ctx.fillStyle = p.c; ctx.translate(sx, sy); ctx.rotate(p.rot || 0);
      const q = p.s;
      if (p.k === 'feather') { ctx.beginPath(); ctx.ellipse(0, 0, q, q * .38, 0, 0, TAU); ctx.fill(); }
      else if (p.k === 'leaf') { ctx.beginPath(); ctx.ellipse(0, 0, q, q * .5, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(40,110,50,.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-q, 0); ctx.lineTo(q, 0); ctx.stroke(); }
      else if (p.k === 'heart') { ctx.beginPath(); ctx.arc(-q * .35, -q * .2, q * .45, 0, TAU); ctx.arc(q * .35, -q * .2, q * .45, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(-q * .78, 0); ctx.lineTo(q * .78, 0); ctx.lineTo(0, q * .85); ctx.closePath(); ctx.fill(); }
      else if (p.k === 'star') { ctx.beginPath(); for (let i = 0; i < 10; i++) { const rr_ = i % 2 ? q * .4 : q, an = i * Math.PI / 5 - Math.PI / 2; ctx.lineTo(Math.cos(an) * rr_, Math.sin(an) * rr_); } ctx.closePath(); ctx.fill(); }
      else if (p.k === 'tri') { ctx.beginPath(); ctx.moveTo(q, 0); ctx.lineTo(-q * .7, q * .6); ctx.lineTo(-q * .7, -q * .6); ctx.closePath(); ctx.fill(); }
      else if (p.k === 'drop') { ctx.beginPath(); ctx.arc(0, 0, q * .5, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillRect(-q * .25, -q * .3, 1.5, 1.5); }
      else { const sp_ = Math.hypot(p.vx, p.vy) || 1; ctx.rotate(-(p.rot || 0)); ctx.strokeStyle = p.c; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-p.vx / sp_ * q, -p.vy / sp_ * q); ctx.stroke(); }
      ctx.restore(); continue;
    }
    ctx.globalAlpha = p.k === 'mist' ? a * .5 : a; ctx.fillStyle = p.c;
  if (p.k === 'mist') { const mr = p.s * (1.4 - a * .4), mg = ctx.createRadialGradient(sx, sy, 0, sx, sy, mr); mg.addColorStop(0, p.c); mg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(sx, sy, mr, 0, TAU); ctx.fill(); } else ctx.fillRect(Math.round(sx), Math.round(sy), p.s, p.s);
  }
  ctx.globalAlpha = 1;
}
let _airSeeds = null;
function drawAmbientAir() {   // 스테이지 테마 부유 입자 32개 (불규칙 난수 분포 + 바람 흔들림 궤적)
  if (!_airSeeds) {
    _airSeeds = Array.from({ length: 32 }, () => ({
      bx: Math.random(), by: Math.random(), spdX: rnd(8, 34), spdY: rnd(7, 26),
      wobX: rnd(12, 36), wobY: rnd(8, 24), freqX: rnd(0.45, 1.35), freqY: rnd(0.55, 1.55),
      ph1: rnd(0, TAU), ph2: rnd(0, TAU), plx: rnd(0.95, 1.5), sz: rnd(0.75, 1.35), rotSpd: rnd(-2.4, 2.4)
    }));
  }
  const id = (CUR_STAGE && CUR_STAGE.id) || 1, camX = S ? S.camX : 0, camY = S ? S.camY : 0;
  const wrap = (v, m) => ((v % m) + m) % m;
  ctx.save();
  for (let i = 0; i < _airSeeds.length; i++) {
    const p = _airSeeds[i];
    const gustX = Math.sin(T * p.freqX + p.ph1) * p.wobX + Math.cos(T * 0.37 + p.ph2) * 14;
    const gustY = Math.sin(T * p.freqY + p.ph2) * p.wobY;
    let x, y, a = 0.58;
    if (id === 5) { x = wrap(p.bx * W + T * (p.spdX * 0.45) + gustX - camX * p.plx, W); y = wrap(p.by * H + T * (p.spdY * 1.15) + gustY * 0.4 - camY * p.plx, H); }
    else if (id === 3) { x = wrap(p.bx * W + gustX * 1.2 - camX * p.plx, W); y = wrap(p.by * H - T * (p.spdY * 0.65) + gustY - camY * p.plx, H); }
    else if (id === 2) { x = wrap(p.bx * W + gustX * 1.3 - camX * p.plx, W); y = wrap(p.by * H - T * (p.spdY * 0.45) + gustY - camY * p.plx, H); a = 0.32 + 0.52 * (0.5 + 0.5 * Math.sin(T * 2.1 + p.ph1)); }
    else if (id === 4) { x = wrap(p.bx * W + T * (p.spdX * 0.6) + gustX - camX * p.plx, W); y = wrap(p.by * H + gustY - camY * p.plx, H); }
    else { x = wrap(p.bx * W + T * p.spdX + gustX - camX * p.plx, W); y = wrap(p.by * H + T * p.spdY + gustY - camY * p.plx, H); }
    ctx.globalAlpha = a;
    if (id === 5) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; const q = 2.6 * p.sz; ctx.beginPath(); ctx.moveTo(x - q, y); ctx.lineTo(x + q, y); ctx.moveTo(x, y - q); ctx.lineTo(x, y + q); ctx.moveTo(x - q * .7, y - q * .7); ctx.lineTo(x + q * .7, y + q * .7); ctx.moveTo(x - q * .7, y + q * .7); ctx.lineTo(x + q * .7, y - q * .7); ctx.stroke(); }
    else if (id === 4) { ctx.fillStyle = i % 2 ? '#ffd27a' : '#ffb067'; ctx.fillRect(Math.round(x), Math.round(y), 2.2 * p.sz, 2.2 * p.sz); ctx.globalAlpha = a * .3; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 4, 4); }
    else if (id === 3) { const r = 4.2 * p.sz; ctx.strokeStyle = `hsla(${(i * 47 + T * 40) % 360},90%,75%,.8)`; ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.stroke(); }
    else if (id === 2) { ctx.fillStyle = i % 2 ? '#b8ff7a' : '#ffe27a'; ctx.beginPath(); ctx.arc(x, y, 2.2 * p.sz, 0, TAU); ctx.fill(); ctx.globalAlpha = a * .3; ctx.beginPath(); ctx.arc(x, y, 5 * p.sz, 0, TAU); ctx.fill(); }
    else if (i % 2) { ctx.fillStyle = i % 4 === 1 ? '#ffb3cf' : '#ffc9de'; ctx.save(); ctx.translate(x, y); ctx.rotate(T * p.rotSpd + p.ph1); ctx.beginPath(); ctx.ellipse(0, 0, 3.6 * p.sz, 1.9 * p.sz, 0, 0, TAU); ctx.fill(); ctx.restore(); }
    else { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 4); ctx.moveTo(x, y); ctx.lineTo(x + 3, y + 3); ctx.moveTo(x, y); ctx.lineTo(x, y + 5); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 1.4, 0, TAU); ctx.fill(); }
  }
  ctx.restore();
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


/* ================================================================
 * [추가] 보스(전용 스프라이트·컷인 HUD·대사) / 풀컬러 보너스 동물 / 마법가루 / 물감 머신 / 동료 도감 / 토낑 표정 16종
 * ================================================================ */
const BOSS_NAMES = ['cat', 'fox', 'parrot', 'giraffe', 'tiger'];
const FRIEND_FOLDERS = ['Chibi_cat', 'Chibi_fox', 'Chibi_parrot', 'Chibi_giraffe', 'Chibi_white_tiger'];
const TOK_FACES = ['normal', 'fight', 'serious', 'happy', 'hurt', 'danger', 'veryhappy', 'heart', 'curious', 'sleepy', 'wink', 'pout', 'shy', 'shock', 'smug', 'touched'];
const BONUS_ADD1_KEYS = ['otter', 'fennec', 'quokka'];
const BONUS_ADD2_KEYS = ['pegasus', 'phoenix', 'kitsune', 'moonrabbit'];
const BONUS_KEYS = ['bunny', 'squirrel', 'hamster', ...BONUS_ADD1_KEYS, 'unicorn', 'dragon', ...BONUS_ADD2_KEYS];
const BONUS = {
  bunny: { size: 62, r: 20, need: 7, dust: 20, spd: 1.0, rare: false },
  squirrel: { size: 58, r: 18, need: 7, dust: 20, spd: 1.1, rare: false },
  hamster: { size: 56, r: 18, need: 7, dust: 20, spd: 1.1, rare: false },
  otter: { size: 88, r: 27, need: 18, dust: 70, spd: 1.2, rare: true },
  fennec: { size: 86, r: 26, need: 18, dust: 65, spd: 1.18, rare: true },
  quokka: { size: 84, r: 26, need: 16, dust: 65, spd: 1.15, rare: true },
  unicorn: { size: 84, r: 26, need: 16, dust: 65, spd: 1.15, rare: true },
  dragon: { size: 100, r: 30, need: 26, dust: 90, spd: 1.2, rare: true },
  pegasus: { size: 90, r: 28, need: 20, dust: 65, spd: 1.22, rare: true },
  phoenix: { size: 92, r: 28, need: 20, dust: 70, spd: 1.18, rare: true },
  kitsune: { size: 84, r: 26, need: 18, dust: 70, spd: 1.15, rare: true },
  moonrabbit: { size: 86, r: 26, need: 18, dust: 70, spd: 1.18, rare: true }
};
const BOTTLES = ['red', 'orange', 'yellow', 'green', 'blue', 'indigo', 'violet'];
const BOTTLE_NEED = M.bottleNeed || new Array(50, 150, 300, 500, 800, 1200, 1800);
const BONUS_EMOJI = {
  bunny: '🐰', squirrel: '🐿️', hamster: '🐹', otter: '🔥', fennec: '🦊', quokka: '💎',
  unicorn: '🦄', dragon: '🐉', pegasus: '🦅', phoenix: '🐋', kitsune: '🧙', moonrabbit: '🦌'
};
const BONUS_EXTRA_INFO = {
  otter: ['불사조 피닉스', '마법가루 +600 · 화면 전체 일반 몬스터 정화 + 무지개 대폭발!'],
  fennec: ['별빛 구미호', '마법가루 +450 · 15초 초고속 연사 + 슈가 러시 5단 풀충전!'],
  quokka: ['신비의 카벙클', '마법가루 +450 · 체력 전체 회복 + 보호막 + 10초 무적 부스트!'],
  pegasus: ['무지개 그리핀', '마법가루 +450 · 15초 이속·연사 폭증 + 전체 경험치 자석!'],
  phoenix: ['별빛 아기 고래', '마법가루 +500 · 치유 해일(하트 +2칸) + 광역 정화 파동!'],
  kitsune: ['마법사 삼색냥', '마법가루 +500 · 즉시 레벨업 + 12초 초고속 연사·슈가 러시!'],
  moonrabbit: ['설원 눈꽃 사슴', '마법가루 +500 · 초대형 경험치 조각 40개 + 전체 자석 흡수!']
};
for (const lg of ['ko', 'jp', 'en']) {
  Object.assign(I18N[lg].bonusGet, {
    bunny: '마법가루 +150 · 경험치 폭탄(28개) + 슈퍼 자석!',
    squirrel: '마법가루 +150 · 10초간 연사·이속 2배 부스트!',
    hamster: '마법가루 +150 · 하트 +1칸 + 보호막 + 주변 정화!',
    unicorn: '마법가루 +450 · 즉시 레벨업 + 20초 그림자 안개 제거!',
    dragon: '마법가루 +650 · 화면 전체 정화 + 보스 체력 30% 강타!'
  });
}
for (const lg of ['ko', 'jp', 'en']) {
  for (const [k, [nm, desc]] of Object.entries(BONUS_EXTRA_INFO)) {
    I18N[lg].bonusNames[k] = nm;
    I18N[lg].bonusGet[k] = desc;
  }
}

function cropBust(c) {
  const w = c.width, h = c.height, d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 16) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return c;
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1, sx = x0 + Math.round(bw * .1), sw = Math.round(bw * .8), sh = bh / bw > 1.25 ? Math.round(bh * .46) : bh;
  const o = cnv(sw, sh); o.getContext('2d').drawImage(c, sx, y0, sw, sh, 0, 0, sw, sh); return o;
}
function makeDustIcon() {
  const c = cnv(16, 16), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 16, 16);
  ['#ffb3c7', '#fff0a0', '#b8f0c4', '#a8dcff', '#c9b8ff'].forEach((col, i) => g.addColorStop(i / 4, col));
  x.fillStyle = g; x.fillRect(7, 1, 2, 14); x.fillRect(1, 7, 14, 2); x.fillRect(5, 5, 6, 6); x.fillStyle = '#fff'; x.fillRect(7, 6, 2, 4); x.fillRect(6, 7, 4, 2); return c;
}
function loadExtraAssets(T, jobs) {
  const ld = (path, cb) => jobs.push(T(loadSprite(path, 'global')).then(c => { if (c) cb(c); }));
  Object.assign(A, { tok: {}, chibi: {}, boss: {}, bossCut: {}, bonus: {}, bonusLock: {}, friend: {}, mystery: [] });
  for (const n of TOK_FACES) ld('face/tokking/' + n + '.png', c => A.tok[n] = c);
  FRIEND_FOLDERS.forEach((f, i) => {
    jobs.push(T((async () => { for (const n of ['happy', 'relieved']) { const c = await loadSprite('face/' + f + '/' + n + '.png', 'global'); if (c) { A.chibi[i + 1] = c; break; } } })()));
    ld('friend/' + f + '.png', c => A.friend[i + 1] = c);
  });
  BOSS_NAMES.forEach((b, i) => {
    A.boss[b] = {};
    ld('animals/boss/boss-' + b + '-shadow.png', c => A.boss[b].shadow = c); ld('animals/boss/boss-' + b + '-pure.png', c => A.boss[b].pure = c);
    jobs.push(T(loadSprite('boss_cutin/boss' + (i + 1) + '_shadow.png', 'flood')).then(c => { if (c) A.bossCut[i + 1] = c; }));
  });
  ld('boss_cutin/boss5_half.png', c => A.bossCutHalf = c);
  for (const k of ['bunny', 'squirrel', 'hamster', 'unicorn', 'dragon']) {
    ld('animals/bonus/animal-bonus-' + k + '.png', c => A.bonus[k] = c);
    ld('animals/bonus/lock_' + k + '.png', c => A.bonusLock[k] = c);
  }
  const splitRow = (path, keys, dst) => {
    ld(path, c => {
      const cw = Math.floor(c.width / keys.length), ch = c.height;
      keys.forEach((k, idx) => {
        const cell = cnv(cw, ch); cell.getContext('2d').drawImage(c, idx * cw, 0, cw, ch, 0, 0, cw, ch);
        dst[k] = islTrim(cellClean(cell));
      });
    });
  };
  splitRow('animals/bonus/bonus_add1.png', BONUS_ADD1_KEYS, A.bonus);
  splitRow('animals/bonus/lock_bonus_add1.png', BONUS_ADD1_KEYS, A.bonusLock);
  splitRow('animals/bonus/bonus_add2.png', BONUS_ADD2_KEYS, A.bonus);
  splitRow('animals/bonus/lock_bonus_add2.png', BONUS_ADD2_KEYS, A.bonusLock);
  for (let i = 1; i <= 3; i++) ld('animals/bonus/lock_mystery' + i + '.png', c => A.mystery[i - 1] = c);
  for (const n of ['machine_box', 'chat_box1', 'chat_box2', 'bottle_empty', ...BOTTLES.map(c => 'bottle_' + c)]) ld('for_UI/' + n + '.png', c => A.ui[n] = c);
  A.items.dust = makeDustIcon();
}

/* ---- 토낑 표정 / 대사창 ---- */
function tokFaceKey() {
  const s = S; if (!s) return 'normal';
  if (s.over === 'clear') return 'veryhappy';
  if (s.over === 'fail') return 'hurt';
  if (s.mood && s.mood.t > 0) return s.mood.k;
  if (s.inv > 0) return 'hurt';
  if (s.hp <= 1) return 'danger';
  if (s.boost > 0 || s.rapidT > 0) return 'veryhappy';
  if (s.happyT > 0) return 'happy';
  if (s.bossShow) return 'serious';
  if (s.target) return 'fight';
  if (s.idleT > 8) return 'sleepy';
  return 'normal';
}
function setMood(k, d) { if (S) S.mood = { k, t: d }; }
function chatPush(lines) { if (S) S.chatQ.push(...lines); }
function chatTick(dt) {
  const s = S; if (!s) return;
  if (!s.chat && s.chatQ.length) { s.chat = s.chatQ.shift(); s.chat.t = 0; if (s.chat.vib) vib(s.chat.vib); }
  if (s.chat) { s.chat.t += dt; if (s.chat.t >= s.chat.dur) s.chat = null; }
}
function ambient(key, force) {   // 하단 실시간 대사 (chat_box2) — 7초 쿨타임
  const s = S, arr = s && (L().chat || {})[key]; if (!arr || s.over) return;
  if (!force && (s.chat || s.chatQ.length || T - s.lastAmb < 7)) return;
  s.lastAmb = T; s.chatQ.push({ box: 2, name: L().tokName, img: A.tok && (A.tok[tokFaceKey()] || A.tok.normal), text: pick(arr), dur: 2.2 });
}
function bossIntro() {
const i = (CUR_STAGE.ch || Math.ceil((CUR_STAGE.id || 1) / 5)) - 1, t = L(), s = S; s.chatQ = []; s.chat = null;
chatPush([
{ box: 1, name: t.bossName[i], img: A.bossCut[i + 1], text: t.roar[i], dur: 2.2, vib: [60, 30, 100] },
{ box: 2, name: t.tokName, img: A.tok && (A.tok.serious || A.tok.fight || A.tok.normal), text: t.bossTok[i], dur: 2.5 }
]);
setMood('serious', 4.8); s.lastAmb = T;
}
function bossClearChat(e) {
if (!e || !e.pure) return;
const i = (CUR_STAGE.ch || Math.ceil((CUR_STAGE.id || 1) / 5)) - 1, t = L(), s = S; s.chatQ = []; s.chat = null;
const isTigerHalf = (i === 4 && !tigerFull());
const bossPort = isTigerHalf ? (A.bossCutHalf || A.bossCut[5]) : (A.chibi[i + 1] || A.bossCut[i + 1]);
chatPush([
{ box: 1, name: isTigerHalf ? '??? (백호)' : t.friendNames[i], img: bossPort, text: t.bossPure[i], dur: 2.6, glitch: isTigerHalf, vib: isTigerHalf ? [40, 30, 40, 30, 80] : null },
{ box: 2, name: t.tokName, img: A.tok && (A.tok.touched || A.tok.happy || A.tok.normal), text: t.bossPureTok[i], dur: 2.4 }
]);
s.bossChatLen = 5.2; setMood('touched', 5.4);
}
function wrapText(txt, maxW) {
  const out = []; let line = '';
  const toks = OPT.lang === 'en' ? (txt.match(/\S+\s*/g) || []) : Array.from(txt);
  for (const tk of toks) { if (ctx.measureText(line + tk).width > maxW && line) { out.push(line.trimEnd()); line = tk; } else line += tk; }
  if (line) out.push(line.trimEnd()); return out;
}
function tigerFull() {
  return (OPT.clearedStage || 0) >= 10 || !!(ABC_SAVE.stages[10] && ABC_SAVE.stages[10].clear);
}

function drawChat() {
  const c = S && S.chat; if (!c) return;
  const box = A.ui['chat_box' + c.box];
  const a = clamp(c.t / .18, 0, 1) * clamp((c.dur - c.t) / .25, 0, 1);
  ctx.save(); ctx.globalAlpha = a; ctx.lineJoin = 'round';

  if (c.box === 1) {
    // [상대편/보스 대화] 상단 배치: 오른쪽에 보스 얼굴, 왼쪽에 대화창
    const ps = 64, px = W - 10 - ps, py = 64;
    const bx = 8, bw = px - bx - 6, bh = 104;
    ctx.translate(0, Math.round(-(1 - a) * 10));
    if (box) ctx.drawImage(box, bx, py, bw, bh);
    else { ctx.fillStyle = '#fff4e0'; rr(bx, py, bw, bh, 10); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#5a3f26'; ctx.stroke(); }
    if (c.img) {
      ctx.save(); rr(px, py + 20, ps, ps, 10); ctx.clip(); ctx.fillStyle = '#1a0f26'; ctx.fillRect(px, py + 20, ps, ps);
      const gx = c.glitch ? Math.round((Math.random() - 0.5) * 6) : 0;
      const k = Math.max(ps / c.img.width, ps / c.img.height), dw = c.img.width * k, dh = c.img.height * k;
      ctx.drawImage(c.img, Math.round(px + (ps - dw) / 2) + gx, Math.round(py + 20 + (ps - dh) / 2), Math.round(dw), Math.round(dh));
      if (c.glitch) {
        ctx.fillStyle = `rgba(180, 120, 255, ${0.15 + Math.random() * 0.25})`;
        ctx.fillRect(px, py + 20 + Math.floor(Math.random() * ps), ps, 4);
      }
      ctx.restore();
      rr(px, py + 20, ps, ps, 10); ctx.lineWidth = 2.5; ctx.strokeStyle = c.glitch ? '#b86bff' : '#5a3f26'; ctx.stroke();
    }
    // 장식 테두리 안쪽 크림 영역에만 글씨가 들어가도록 여백 확보
    const tx = bx + 28, tw = bw - 56;
    ctx.textAlign = 'left'; ctx.font = 'bold 12px DungGeunMo,sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = '#ffffff'; ctx.fillStyle = '#a3225c';
    ctx.strokeText(c.name || '', tx, py + 33); ctx.fillText(c.name || '', tx, py + 33);

    ctx.font = '12px DungGeunMo,sans-serif'; ctx.lineWidth = 2.5; ctx.strokeStyle = '#ffffff'; ctx.fillStyle = '#2a150b';
    wrapText(c.text || '', tw).slice(0, 3).forEach((l, i) => {
      const ly = py + 50 + i * 15;
      ctx.strokeText(l, tx, ly); ctx.fillText(l, tx, ly);
    });
  } else {
    // [토낑이 대화] 하단 배치: 좌하단 토낑 얼굴 바로 오른쪽에 나란히 배치
    const bx = 132, bw = W - bx - 8, bh = 104, by = H - bh - 14;
    ctx.translate(0, Math.round((1 - a) * 10));
    if (box) ctx.drawImage(box, bx, by, bw, bh);
    else { ctx.fillStyle = '#eef6ff'; rr(bx, by, bw, bh, 10); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#5a3f26'; ctx.stroke(); }
    // 장식 테두리 안쪽 크림 영역에만 글씨가 들어가도록 여백 확보
    const tx = bx + 24, tw = bw - 48;
    ctx.textAlign = 'left'; ctx.font = 'bold 12px DungGeunMo,sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = '#ffffff'; ctx.fillStyle = '#2b548a';
    ctx.strokeText(c.name || '', tx, by + 32); ctx.fillText(c.name || '', tx, by + 32);

    ctx.font = '12px DungGeunMo,sans-serif'; ctx.lineWidth = 2.5; ctx.strokeStyle = '#ffffff'; ctx.fillStyle = '#2a150b';
    wrapText(c.text || '', tw).slice(0, 3).forEach((l, i) => {
      const ly = by + 49 + i * 15;
      ctx.strokeText(l, tx, ly); ctx.fillText(l, tx, ly);
    });
  }
  ctx.restore();
}

function metaTick(dt) {
  const s = S;
  s.idleT = (!s.moving && !s.target) ? s.idleT + dt : 0;
  if (s.rapidT > 0) s.rapidT -= dt; if (s.fogOffT > 0) s.fogOffT -= dt;
  if (!s.introDone && s.t > 1) { s.introDone = true; ambient('start'); }
}

/* ---- 보스 컷인 HUD (좌상단): 테두리 없는 대형 상반신 초상화(하단 은은한 페이드) + 정화 게이지 ---- */
function drawBossHud(s) {
  const chNo = CUR_STAGE.ch || Math.ceil((CUR_STAGE.id || 1) / 5);
  const e = s.boss, cut = A.bossCut && A.bossCut[chNo]; if (!e || !e.pure || !cut) return false;
  const x = 2, y = 22, sz = 112, tt = T, p = clamp(s.bossPaint / 100, 0, 1);
ctx.save();
// 1) 뒤쪽 은은한 어둠 오오라 (어두운 안개 배경에서도 보스 실루엣이 또렷하게 보이도록 보랏빛 광채 추가)
let g = ctx.createRadialGradient(x + sz / 2, y + sz * .45, sz * .12, x + sz / 2, y + sz * .45, sz * .65);
g.addColorStop(0, `rgba(140,60,190,${.45 - p * .25})`); g.addColorStop(1, 'rgba(15,8,28,0)');
ctx.fillStyle = g; ctx.fillRect(x - 12, y - 8, sz + 24, sz + 20);

// 2) 정수리(귀 끝)부터 어깨선까지 상반신 전체가 여유 있게 들어오도록 비율 축소(Math.min) + 하단 은은한 페이드
const srcH = Math.round(cut.height * 0.72); // 머리 꼭대기부터 가슴/어깨선까지 72% 영역 사용
const k = Math.min(sz / cut.width, sz / srcH);
const dw = Math.round(cut.width * k), dh = Math.round(srcH * k);
const tmp = cnv(sz, sz), tx = tmp.getContext('2d');
tx.drawImage(cut, 0, 0, cut.width, srcH, Math.round((sz - dw) / 2), 4, dw, dh);
tx.globalCompositeOperation = 'destination-in';
const fade = tx.createLinearGradient(0, 0, 0, sz);
fade.addColorStop(0, 'rgba(0,0,0,1)');
fade.addColorStop(0.68, 'rgba(0,0,0,1)');
fade.addColorStop(1, 'rgba(0,0,0,0)');
tx.fillStyle = fade; tx.fillRect(0, 0, sz, sz);
ctx.drawImage(tmp, x, y);


  // 3) 보스 이름 및 7칸 무지개 정화 게이지 (커진 초상화 오른쪽에 맞춰 배치)
  const bx = x + sz + 4, bw = 314 - bx, by = y + 36, bh = 16, nm = L().bossName[chNo - 1];
  ctx.font = '11px DungGeunMo,sans-serif'; ctx.textAlign = 'left'; ctx.lineWidth = 3; ctx.strokeStyle = '#1a0f26'; ctx.fillStyle = '#ffe9f2'; ctx.strokeText(nm, bx, by - 6); ctx.fillText(nm, bx, by - 6);
  const pct = Math.floor(p * 100) + '%'; ctx.textAlign = 'right'; ctx.strokeText(pct, bx + bw, by - 6); ctx.fillText(pct, bx + bw, by - 6);
  const cols = ['#ffb3c7', '#ffd0a8', '#fff0a0', '#b8f0c4', '#a8dcff', '#c9b8ff', '#ffc4ec'], gap = 3, cw = (bw - gap * 6) / 7;
  for (let i = 0; i < 7; i++) {
    const cx2 = bx + i * (cw + gap), f = clamp(p * 7 - i, 0, 1);
    ctx.fillStyle = '#05030a'; rr(cx2, by, cw, bh, 4); ctx.fill();   // 칠흑 칸
    ctx.save(); rr(cx2, by, cw, bh, 4); ctx.clip();
    if (f < 1) { ctx.fillStyle = `rgba(60,30,80,${.25 + .15 * Math.sin(tt * 3 + i)})`; ctx.fillRect(cx2 + cw * f + Math.sin(tt * 4 + i) * 2, by, cw, bh); }
    if (f > 0) { ctx.fillStyle = cols[i]; ctx.fillRect(cx2, by, cw * f, bh); ctx.fillStyle = `rgba(255,255,255,${.25 + .3 * p})`; ctx.fillRect(cx2, by, cw * f, 4); }
    ctx.restore();
    rr(cx2, by, cw, bh, 4); ctx.lineWidth = 2; ctx.strokeStyle = f > 0 ? '#fff' : '#2a2236'; ctx.stroke();
  }
  ctx.restore(); return true;
}

/* ---- 풀컬러 보너스 동물 ---- */
function bonusPick() {
  const forced = QS.get('bonus'); if (forced && A.bonus[forced]) return forced;
  const r = Math.random();
  const rarePool = ['unicorn', 'dragon', 'pegasus', 'phoenix', 'kitsune', 'moonrabbit'].filter(x => A.bonus[x]);
  const normPool = ['bunny', 'squirrel', 'hamster', 'otter', 'fennec', 'quokka'].filter(x => A.bonus[x]);
  if (r < 0.14 && rarePool.length) return pick(rarePool);
  if (normPool.length) return pick(normPool);
  return BONUS_KEYS.find(x => A.bonus[x]);
}
function spawnBonus(k) {
  const img = A.bonus && A.bonus[k]; if (!img) return null;
  const B = BONUS[k], a = rnd(0, TAU), d = rnd(330, 380), lim = MAP_HALF - 40;
  const x = clamp(S.px + Math.cos(a) * d, -lim, lim), y = clamp(S.py + Math.sin(a) * d, -lim, lim);
  const ang = Math.floor(Math.random() * 4) * Math.PI / 2 + Math.PI / 4 + rnd(-.18, .18), sp = 130 * B.spd;
  const e = { kind: 'bonus_' + k, bonus: k, rare: B.rare, x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, r: B.r, size: B.size, need: B.need, paint: 0, speed: 0, exp: 0, t: 0, wob: rnd(0, TAU),
    img, flip: 1, flash: 0, dead: false, dyT: 0, cd: 99, st: 'walk', stT: 0, boss: false, kx: 0, ky: 0, orb: 0, od: 1, ang: 0, life: 18, seen: false };
  S.en.push(e); return e;
}
function bonusLogic(dt) {
  const s = S; if (s.bossWarn > 0 || s.boss || s.over) return;
  s.bonusT -= dt; if (s.bonusT > 0) return;
  s.bonusT = rnd(36, 54);
  if (s.en.some(e => e.bonus && !e.dead)) return;
  spawnBonus(bonusPick());
}
function bonusMove(e, dt) {
  e.t += dt; e.flash = Math.max(0, e.flash - dt); e.life -= dt;
  e.x += e.vx * dt; e.y += e.vy * dt;
  const lim = MAP_HALF - 24;
  if (e.x > lim) { e.x = lim; e.vx = -Math.abs(e.vx); } else if (e.x < -lim) { e.x = -lim; e.vx = Math.abs(e.vx); }
  if (e.y > lim) { e.y = lim; e.vy = -Math.abs(e.vy); } else if (e.y < -lim) { e.y = -lim; e.vy = Math.abs(e.vy); }
  if (Math.abs(e.vx) > 1) e.flip = e.vx > 0 ? 1 : -1;
  if (!e.seen) {
    const z = S.camZ || 1;
    if (Math.abs(e.x - S.px) < W / 2 / z + 10 && Math.abs(e.y - S.py) < H / 2 / z + 10) {
      e.seen = true; ABC_SAVE.discoveredBonus[e.bonus] = true; saveGame();
      setMood('curious', 1.6);
      if (e.rare) { vib([60, 40, 60]); ambient('rare', true); } else ambient('bonusSeen');
    }
  }
  if (e.life <= 0) { e.dead = true; e.dyT = .01; e.fled = true; burst(e.x, e.y, 10, false); }
}
function bonusHit(e, hits) {
  const B = BONUS[e.bonus], n = Math.max(1, Math.round(B.dust * Math.min(hits, 5)));
  addItem('dust', e.x, e.y, n); S.it[S.it.length - 1].pull = true;
}
function bonusReward(e) {
  const s = S, k = e.bonus; burst(e.x, e.y, 40);
  const dropDust = (cnt, per) => { for (let i = 0; i < cnt; i++) { addItem('dust', e.x + rnd(-35, 35), e.y + rnd(-35, 35), per); s.it[s.it.length - 1].pull = true; } };
  switch (k) {
    case 'bunny':
      dropDust(3, 50);
      for (let i = 0; i < 28; i++) addItem('exp', e.x + rnd(-70, 70), e.y + rnd(-70, 70), 3);
      for (const it of s.it) if (it.type === 'exp') it.pull = true; break;
    case 'squirrel':
      dropDust(3, 50);
      s.rapidT = Math.max(s.rapidT || 0, 10); break;
    case 'hamster':
      dropDust(3, 50);
      if (s.hp < s.hpMax) s.hp++; s.shield = 1;
      for (let i = 0; i < 3; i++) s.ps.push({ x: e.x, y: e.y, vx: 0, vy: 0, l: .45 + i * .12, m: .45 + i * .12, c: '#ffd0f0', s: 36 + i * 16, k: 'ring' });
      for (const m of s.en.slice()) if (!m.dead && !m.boss && !m.bonus && Math.hypot(m.x - e.x, m.y - e.y) < 280) paintE(m, m.need); break;
    case 'otter':
      dropDust(12, 50); s.bomb = 1.0;
      for (const m of s.en.slice()) if (!m.dead && !m.boss && !m.bonus) paintE(m, m.need); break;
    case 'fennec':
      dropDust(9, 50);
      s.rapidT = Math.max(s.rapidT || 0, 15); s.sugarStage = 5; s.sugarT = Math.max(s.sugarT || 0, 15); break;
    case 'quokka':
      dropDust(9, 50);
      s.hp = s.hpMax; s.shield = 1; s.boost = Math.max(s.boost || 0, 10); break;
    case 'unicorn':
      dropDust(9, 50);
      s.fogOffT = Math.max(s.fogOffT || 0, 20); if (state === 'play') gainExp(Math.max(0, s.need - s.exp)); break;
    case 'dragon':
      dropDust(13, 50); s.bomb = 1.0;
      for (const m of s.en.slice()) if (!m.dead && !m.boss && !m.bonus) paintE(m, m.need);
      if (s.boss && !s.boss.dead) paintE(s.boss, s.boss.need * .30); break;
    case 'pegasus':
      dropDust(9, 50);
      s.rapidT = Math.max(s.rapidT || 0, 15);
      for (const it of s.it) if (it.type === 'exp') it.pull = true; break;
    case 'phoenix':
      dropDust(10, 50);
      s.hp = Math.min(s.hpMax, s.hp + 2);
      for (let i = 0; i < 4; i++) s.ps.push({ x: e.x, y: e.y, vx: 0, vy: 0, l: .5 + i * .12, m: .5 + i * .12, c: '#74c0fc', s: 44 + i * 20, k: 'ring' });
      for (const m of s.en.slice()) if (!m.dead && !m.boss && !m.bonus && Math.hypot(m.x - e.x, m.y - e.y) < 360) paintE(m, m.need); break;
    case 'kitsune':
      dropDust(10, 50);
      s.rapidT = Math.max(s.rapidT || 0, 12); s.sugarStage = 5; s.sugarT = Math.max(s.sugarT || 0, 12);
      if (state === 'play') gainExp(Math.max(0, s.need - s.exp)); break;
    case 'moonrabbit':
      dropDust(10, 50);
      for (let i = 0; i < 40; i++) addItem('exp', e.x + rnd(-80, 80), e.y + rnd(-80, 80), 5);
      for (const it of s.it) if (it.type === 'exp') it.pull = true; break;
  }
  s.flash = Math.max(s.flash, .35); vib([40, 30, 40, 30, 90]); sfx('lvl');
  s.chatQ.push({ box: 2, name: L().bonusNames[k], img: A.bonus[k], text: L().bonusGet[k], dur: 2.6 });
}
function drawBonusArrows() {
  const s = S; if (!s || s.over) return; const z = s.camZ || 1;
  for (const e of s.en) {
    if (!e.bonus || !e.rare || e.dead) continue;
    const dx = e.x - s.px, dy = e.y - s.py; if (Math.abs(dx) < W / 2 / z - 14 && Math.abs(dy) < H / 2 / z - 14) continue;
    const ang = Math.atan2(dy, dx), m = 28, k = Math.min((W / 2 - m) / (Math.abs(Math.cos(ang)) || 1e-6), (H / 2 - m) / (Math.abs(Math.sin(ang)) || 1e-6));
    const ax = W / 2 + Math.cos(ang) * k, ay = H / 2 + Math.sin(ang) * k, pu = .7 + .3 * Math.sin(T * 8), hue = (T * 200) % 360;
    ctx.save(); ctx.translate(ax, ay); ctx.globalAlpha = pu;
    ctx.fillStyle = `hsla(${hue},100%,85%,.5)`; ctx.beginPath(); ctx.arc(0, 0, 17, 0, TAU); ctx.fill();
    ctx.rotate(ang); ctx.fillStyle = `hsl(${hue},100%,75%)`; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(14, -9); ctx.lineTo(14, 9); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.rotate(-ang);
    ctx.globalAlpha = 1; ctx.font = '16px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(BONUS_EMOJI[e.bonus], 0, 6); ctx.restore();
  }
}
function drawBossArrow() {
  const s = S, b = s && s.boss;
  if (!b || b.dead || b.hide || s.over) return;
  const z = s.camZ || 1;
  const dx = b.x - s.camX, dy = b.y - s.camY;
  const hw = W / 2 / z - 16, hh = H / 2 / z - 16;
  if (Math.abs(dx) < hw && Math.abs(dy) < hh) return;

  const ang = Math.atan2(dy, dx), m = 32;
  const k = Math.min((W / 2 - m) / (Math.abs(Math.cos(ang)) || 1e-6), (H / 2 - m) / (Math.abs(Math.sin(ang)) || 1e-6));
  const ax = W / 2 + Math.cos(ang) * k, ay = H / 2 + Math.sin(ang) * k;
  const blink = 0.35 + 0.50 * (0.5 + 0.5 * Math.sin(T * 7));

  ctx.save();
  ctx.translate(ax, ay);
  ctx.globalAlpha = blink;

  // 보랏빛 반투명 후광 원
  ctx.fillStyle = 'rgba(130, 50, 210, 0.45)';
  ctx.beginPath(); ctx.arc(0, 0, 18, 0, TAU); ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255, 220, 255, 0.75)'; ctx.stroke();

  // 보스 방향 화살촉
  ctx.save();
  ctx.rotate(ang);
  ctx.fillStyle = '#ff5ca8';
  ctx.strokeStyle = '#181226';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(28, 0);
  ctx.lineTo(14, -9);
  ctx.lineTo(17, 0);
  ctx.lineTo(14, 9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 중앙 왕관 아이콘
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('👑', 0, 5);
  ctx.restore();
}

/* ---- 물감 머신기: ① 마법가루 1,000개 → 7색 물감병 추출 / ② 보너스 동물 12종 도감 & 동료 해금 ---- */
let MACH_PICK_COL = 0;
function machinePopup(msg) {
  const t = L().mach, s = islSave(), p = panel(t.title, true, 'bg-paint');
  p.style.cssText += 'width:344px!important;max-height:600px!important;padding:15px 12px 13px!important;';
  const cNames = ['빨강', '주황', '노랑', '초록', '파랑', '남색', '보라'];

  // 1) 상단: 보유 마법가루 & 가루 1,000개 → 물감병 1병 추출 섹션
  const craftBox = el('div', '');
  craftBox.style.cssText = 'padding:8px;margin-bottom:8px;border-radius:12px;background:#ffffff;border:2.5px solid #181226;box-shadow:3px 4px 0 #181226;';
  craftBox.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;font-size:11px;font-weight:bold;color:#181226">`
    + `<span>🧪 물감병 추출 (가루 1,000 → 1병)</span>`
    + `<span style="padding:1px 8px;border-radius:8px;background:#181226;color:#ffe066">✨ ${ABC_SAVE.magicDust | 0}</span></div>`;

  const dustTag = craftBox.querySelector('span:last-child');
  const bRow = el('div', '');
  bRow.style.cssText = 'display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin-bottom:6px;';
  const brewBtn = el('button', '');
  brewBtn.style.cssText = 'width:100%;padding:7px 8px;border-radius:10px;border:2.5px solid #181226;box-shadow:2px 3px 0 #181226;font-size:11px;font-weight:bold;cursor:pointer;font-family:inherit;transition:background .15s ease;';

  const bCells = BOTTLES.map((bk, idx) => {
    const cell = el('div', '');
    const bCv = A.ui['bottle_' + bk];
    const cntEl = el('div', '');
    cntEl.style.cssText = 'font-size:8.5px;font-weight:bold;color:#e04885;';
    cell.innerHTML = (bCv ? `<img src="${U(bCv)}" style="width:22px;height:28px;object-fit:contain">` : `<div style="width:18px;height:18px;margin:2px auto;border-radius:50%;background:${ISL_COL[idx]}"></div>`)
      + `<div style="font-size:8.5px;font-weight:bold;color:#181226;line-height:1">${cNames[idx]}</div>`;
    cell.appendChild(cntEl);
    cell.onclick = () => {
      if (MACH_PICK_COL === idx) return;
      sfx('click');
      MACH_PICK_COL = idx;
      syncCraft();
    };
    bRow.appendChild(cell);
    return { bk, idx, cell, cntEl };
  });
  craftBox.appendChild(bRow);

  function syncCraft() {
    if (dustTag) dustTag.textContent = `✨ ${ABC_SAVE.magicDust | 0}`;
    bCells.forEach(({ bk, idx, cell, cntEl }) => {
      const sel = MACH_PICK_COL === idx;
      cell.style.cssText = `padding:3px 1px;border-radius:9px;background:${sel ? '#fff0f6' : '#f8fafc'};border:2px solid #181226;box-shadow:${sel ? '0 0 0 2px #ff5ca8, 1px 2px 0 #181226' : '1px 2px 0 #181226'};cursor:pointer;text-align:center;`;
      cntEl.textContent = `${s.islandPaint[bk] | 0}병`;
    });
    const canBrew = (ABC_SAVE.magicDust | 0) >= 1000;
    brewBtn.textContent = `✨ ${cNames[MACH_PICK_COL]} 물감병 1병 추출하기 (가루 1,000 소모)`;
    brewBtn.style.background = canBrew ? '#ff7aa8' : '#cbd5e1';
    brewBtn.style.color = canBrew ? '#fff' : '#475569';
  }

  brewBtn.onclick = () => {
    if ((ABC_SAVE.magicDust | 0) < 1000) { sfx('hit'); st.textContent = `마법가루가 부족해요! (${ABC_SAVE.magicDust | 0} / 1,000)`; return; }
    const colKey = BOTTLES[MACH_PICK_COL];
    ABC_SAVE.magicDust -= 1000;
    s.islandPaint[colKey] = (s.islandPaint[colKey] | 0) + 1;
    ABC_SAVE.paint += 2;
    saveGame(); sfx('chest'); vib([25, 35, 60]);
    syncCraft();
    st.textContent = `🎉 ${cNames[MACH_PICK_COL]} 물감병 1병 추출 완료!`;
  };
  syncCraft();
  craftBox.appendChild(brewBtn);
  p.appendChild(craftBox);

  // 2) 하단: 보너스 동물 12종 출현 버프 & 보너스 도감 (4열 × 3행)
  const st = el('div', '', msg || '🐾 보너스 동물 도감 (터치해 전투 출현 시 정화 버프 확인)');
  st.style.cssText = 'font-size:10px;font-weight:bold;color:#181226;background:#fffdf5;border:2px solid #181226;border-radius:10px;padding:5px 7px;margin-bottom:6px;min-height:28px;display:flex;align-items:center;justify-content:center;line-height:1.25;word-break:keep-all;';
  p.appendChild(st);

  const grid = el('div', '');
  grid.style.cssText = 'display:grid;grid-template-columns:repeat(4,1fr);gap:5px;';
  let selCard = null;
  for (const k of BONUS_KEYS) {
    const seen = !!ABC_SAVE.discoveredBonus[k], nm = L().bonusNames[k], desc = L().bonusGet[k], isRare = !!(BONUS[k] && BONUS[k].rare);
    const card = el('div', '');
    card.style.cssText = `padding:5px 3px;border-radius:10px;background:${seen ? (isRare ? '#fff3bf' : '#e6fcf5') : '#f1f5f9'};border:2px solid #181226;box-shadow:2px 2px 0 #181226;cursor:pointer;text-align:center;${seen ? '' : 'opacity:.75;'}`;
    const sp = seen ? A.bonus[k] : A.bonusLock[k];
    card.innerHTML = (sp ? `<img src="${U(sp)}" style="width:36px;height:36px;object-fit:contain">` : `<div style="font-size:22px">${seen ? BONUS_EMOJI[k] : '🔒'}</div>`)
      + `<div style="font-size:8.5px;font-weight:bold;color:#181226;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${seen ? nm : '???'}</div>`
      + `<div style="font-size:7.5px;font-weight:bold;color:${seen ? (isRare ? '#d9480f' : '#2b8a3e') : '#64748b'}">${seen ? (isRare ? '★ 전설 보너스' : '✦ 일반 보너스') : '미발견'}</div>`;
    card.onclick = () => {
      sfx('click');
      if (selCard) selCard.style.outline = '';
      selCard = card;
      card.style.outline = '2.5px solid #ff5ca8';
      if (!seen) { st.innerHTML = '🔒 아직 만나지 못했어요 · 전투 중 반짝이는 보너스 동물을 정화해 보세요!'; return; }
      st.innerHTML = `<span><b style="color:#c23b75">${BONUS_EMOJI[k]} ${nm}</b> : ${desc}</span>`;
    };
    grid.appendChild(card);
  }
  p.append(grid, closeBtn());
  openPop(p);
}
let dollIdx = 0, codexStage = 1;

// 1) 토끼 인형 클릭 시 가장 먼저 열리는 상위 메뉴
function dollPopup() {
  const p = panel('토끼 인형 보관함', true);
  p.style.width = '320px';

  const menu = el('div', 'doll-menu');

  const btnAnimals = el('button', 'doll-mbtn', `
    <div class="ico">🐾</div>
    <div class="txt">
      <b>구출한 동물 친구들</b>
      <span>스테이지별로 정화한 40종의 동물 도감</span>
    </div>
  `);
  btnAnimals.onclick = () => { sfx('click'); animalCodexPopup(); };

  const btnFriends = el('button', 'doll-mbtn', `
    <div class="ico">✨</div>
    <div class="txt">
      <b>소중한 인연</b>
      <span>어둠에서 구출한 5명의 특별한 동료들</span>
    </div>
  `);
  btnFriends.onclick = () => { sfx('click'); friendSliderPopup(); };

  menu.append(btnAnimals, btnFriends);
  p.append(menu, closeBtn());
  openPop(p);
}

// 2) 하위 도감 A: 구출한 동물 친구들 (3x3 그리드: 일반 8종 + 스테이지 보스 1종)
// 40종 일반 동물 + 5종 보스 이름 & 귀여운 한 줄 소개글 데이터
const ANIMAL_DESC = {
  // 1스테이지 (파스텔 초원)
  chick: ['노랑 아기 병아리', '삐약삐약! 햇살처럼 포근한 솜털을 가진 초원의 귀염둥이에요.'],
  caterpillar: ['민트 꼬마 애벌레', '구불구불 춤추듯 기어다니며 네잎클로버를 찾는 걸 좋아해요.'],
  bee: ['달콤 꿀벌', '꽃향기를 따라 윙윙 날아다니며 무지개 꽃가루를 모아요.'],
  cat: ['라벤더 아기 고양이', '호기심이 많아 굴러가는 물감 방울을 보면 냥냥 쫓아가요.'],
  dog: ['카라멜 아기 강아지', '꼬리를 살랑살랑 흔들며 토낑이의 발걸음을 반겨주는 단짝이에요.'],
  pig: ['딸기우유 아기 돼지', '통통한 분홍 코를 킁킁거리며 맛있는 간식 냄새를 잘 맡아요.'],
  cow: ['얼룩 아기 젖소', '느긋하고 온순한 성격으로 초원의 풀밭을 유유히 산책해요.'],
  sheep: ['폭신 아기 양', '구름처럼 몽실몽실한 털을 가져서 안으면 포근한 잠이 솔솔 와요.'],
  boss_1: ['👑 노랑 리본 고양이', '장난기 가득한 초원의 수호자! 정화된 뒤엔 애교쟁이가 되었어요.'],

  // 2스테이지 (깊은 버섯 숲)
  deer: ['살구 아기 사슴', '숲속의 이슬을 머금고 사뿐사뿐 뛰어다니는 맑은 눈망울의 친구예요.'],
  fox: ['여우불 꼬마 여우', '복슬복슬한 꼬리를 자랑하며 숲속 숨바꼭질의 달인으로 불려요.'],
  hog: ['줄무늬 아기 멧돼지', '작지만 씩씩한 돌진 본능을 가진 버섯 숲의 든든한 개구쟁이예요.'],
  koala: ['잠꾸러기 코알라', '유칼립투스 잎을 안고 하루 종일 졸린 눈으로 꾸벅꾸벅 졸아요.'],
  panda: ['대나무 아기 판다', '데굴데굴 구르기를 좋아하며 대나무 죽순을 아삭아삭 씹어 먹어요.'],
  owl: ['코코아 숲 부엉이', '어두운 밤에도 반짝이는 큰 눈으로 숲속 친구들의 길을 밝혀줘요.'],
  hedgehog: ['밤톨 아기 고슴도치', '부끄러움을 타면 동그랗게 몸을 말지만 마음만은 누구보다 따뜻해요.'],
  raccoon: ['장난꾸러기 라쿤', '반짝이는 물건이라면 무엇이든 앞발로 꼼지락꼼지락 씻어보려 해요.'],
  boss_2: ['👑 살구빛 숲속 여우', '새침하게 굴지만 사실 누구보다 숲과 친구들을 아끼는 수호자예요.'],

  // 3스테이지 (반짝이는 물감 해변)
  beaver: ['통나무 아기 비버', '앙증맞은 앞니로 나뭇가지를 다듬어 해변에 멋진 쉼터를 지어요.'],
  crab: ['산호빛 아기 게', '집게발을 딸깍딸깍 흔들며 모래사장을 옆으로 총총 뛰어다녀요.'],
  fish: ['흰동가리 물고기', '파스텔 산호초 사이를 헤엄치며 알록달록 물거품을 만들어내요.'],
  parrot: ['무지개 앵무새', '신나는 음악만 들리면 날개를 파닥이며 춤추는 해변의 분위기 메이커!'],
  turtle: ['민트 아기 바다거북', '등껍질에 파도 무늬를 품고 천천히 여유롭게 바다를 여행해요.'],
  octopus: ['딸기 아기 문어', '동글동글한 머리와 짧은 다리로 바위 틈에서 까꿍 인사를 건네요.'],
  lobster: ['코랄 아기 바닷가재', '작은 집게를 번쩍 들고 해변의 안전을 지키는 용감한 꼬마 기사예요.'],
  whale: ['하늘빛 아기 고래', '머리 위로 시원한 무지개 물줄기를 뿜어 올리는 바다의 큰 친구예요.'],
  boss_3: ['👑 하늘빛 열대 앵무새', '흥이 넘치는 해변의 아이돌! 토낑이와 함께 노래하는 걸 좋아해요.'],

  // 4스테이지 (노을빛 사바나)
  elephant: ['연보라 아기 코끼리', '긴 코로 노을빛 물을 뿌리며 친구들에게 시원한 무지개를 선물해요.'],
  giraffe: ['허니 아기 기린', '사바나에서 가장 높은 시선으로 저 멀리 노을 지는 풍경을 바라봐요.'],
  monkey: ['시나몬 아기 원숭이', '나무 사이를 날렵하게 뛰어다니며 달콤한 열매를 나눠주는 장난꾸러기!'],
  zebra: ['라벤더 아기 얼룩말', '예쁜 파스텔 줄무늬를 뽐내며 초원을 경쾌하게 달리는 달리기 선수예요.'],
  hippo: ['포근 아기 하마', '물웅덩이 속에서 콧구멍만 내밀고 낮잠 자는 걸 세상에서 제일 좋아해요.'],
  lion: ['아기 사자 왕자', '갈기가 이제 막 자라나기 시작한 용감하고 듬직한 사바나의 소년이에요.'],
  tiger: ['주황 줄무늬 아기 호랑이', '날렵한 몸놀림과 호기심 가득한 눈빛으로 사바나를 누비는 모험가예요.'],
  rhino: ['코뿔소 꼬마', '코 위의 작은 뿔을 자랑하며 묵직한 발걸음으로 친구들을 지켜줘요.'],
  boss_4: ['👑 노을빛 기린 언니', '느긋하고 다정한 미소로 지친 친구들을 포근하게 감싸주는 큰언니예요.'],

  // 5스테이지 (신비의 설산 성역)
  polar: ['눈송이 아기 북극곰', '차가운 설산에서도 끄떡없는 포근한 털옷을 입은 듬직한 친구예요.'],
  penguin: ['뒤뚱 아기 펭귄', '미끄러운 얼음 언덕을 배로 슝— 타고 내려오는 걸 제일 좋아해요.'],
  reindeer: ['빨간코 아기 순록', '작은 뿔에 별빛을 달고 눈보라 속에서도 길을 잃지 않게 안내해요.'],
  seal: ['하얀 하프물범', '눈밭 위에 배를 깔고 뒹굴거리며 방긋 웃는 설산의 치유사예요.'],
  snowbunny: ['설원 아기 눈토끼', '하얀 눈과 똑같은 색깔이라 숨바꼭질을 하면 아무도 못 찾아요.'],
  walrus: ['코코아 아기 바다코끼리', '앙증맞은 작은 엄니와 통통한 볼살이 매력적인 얼음 바다의 신사예요.'],
  narwhal: ['민트 일각고래', '이마의 반짝이는 황금 뿔로 신비로운 설산의 오로라를 수놓아요.'],
  alpaca: ['눈꽃 설원 알파카', '구름처럼 폭신폭신한 털을 흔들며 우아하게 설원을 거니는 귀족이에요.'],
  boss_5: ['👑 설산의 백호 소년', '어둠의 속박이 깊어 아직 반쯤 잠들어 있지만, 토낑이를 향한 마음만은 선명해요.']
};

// 2) 하위 도감 A: 구출한 동물 친구들 (3x3 그리드 + 클릭 시 이름 및 소개글 출력)
async function animalCodexPopup() {
  const p = panel('구출한 동물 친구들', true);

  const tabs = el('div', '');
  tabs.style.cssText = 'display:flex !important; gap:4px; justify-content:center; margin:2px auto 6px; width:100% !important; height:auto !important; background:none !important; border:none !important; opacity:1 !important;';

  const grid = el('div', '');
  grid.style.cssText = 'display:grid !important; grid-template-columns:repeat(3,1fr) !important; gap:5px; margin:2px auto; width:100% !important; height:auto !important; background:none !important; border:none !important; padding:0 !important; opacity:1 !important; box-shadow:none !important;';

  // 클릭한 동물의 이름과 소개글이 표시되는 하단 안내 박스
  const descBox = el('div', '');
  descBox.style.cssText = 'margin:6px auto 2px; padding:6px 8px; min-height:42px; width:100%; box-sizing:border-box; background:rgba(255,253,245,0.92); border:2px solid #b5947a; border-radius:8px; text-align:left; font-size:11px; line-height:1.35; color:#6e4f3a; word-break:keep-all;';
  descBox.innerHTML = '<span style="color:#8c6a56">동물을 터치하면 이름과 소개를 볼 수 있어요!</span>';

  let selCell = null;
  function selectCell(cell, unlocked, key) {
    sfx('click');
    if (selCell) selCell.style.boxShadow = 'none';
    selCell = cell;
    cell.style.boxShadow = '0 0 0 2.5px #ff6fa5';
    if (!unlocked) {
      descBox.innerHTML = '<b style="color:#7a5846">??? (미구출 친구)</b><br><span style="color:#8c6a56">아직 어둠 속에 있어요. 스테이지에서 물감으로 구출해 주세요!</span>';
      return;
    }
    const info = ANIMAL_DESC[key] || [key, '무지개 물감으로 색깔을 되찾은 소중한 친구예요!'];
    descBox.innerHTML = `<b style="color:#c23b75">${info[0]}</b><br><span>${info[1]}</span>`;
  }

  async function renderStageCodex(stNo) {
    codexStage = stNo;
    selCell = null;
    tabs.querySelectorAll('button').forEach((b, idx) => b.classList.toggle('act', idx + 1 === stNo));
    const chFirstSt = (stNo - 1) * 5 + 1;
    const st = stageById(chFirstSt);
    if (!st.assets) {
      grid.innerHTML = '<div style="grid-column:1/-1;padding:24px;color:#5a3f26;height:auto;background:none;border:none;">불러오는 중…</div>';
      await ensureStage(st);
    }
    grid.style.cssText = 'display:grid !important; grid-template-columns:repeat(3,1fr) !important; gap:5px; margin:2px auto; width:100% !important; max-height:245px !important; overflow-y:auto !important; padding:2px !important; background:none !important; border:none !important; box-sizing:border-box !important;';
    grid.innerHTML = '';
    const kinds = Object.keys(st.animals);
    let found = 0;

    for (const k of kinds) {
      const cnt = ABC_SAVE.codex[k] || 0;
      if (cnt > 0) found++;
      const cell = el('div', '');
      cell.style.cssText = 'display:flex !important; flex-direction:column !important; align-items:center !important; justify-content:center !important; height:auto !important; min-height:54px; padding:3px 2px !important; background:#fffdf9 !important; border:2px solid #8c6a56 !important; border-radius:8px !important; box-sizing:border-box !important; opacity:1 !important; cursor:pointer !important; pointer-events:auto !important;';
      const img = (st.assets && st.assets.animals[k]) || A.animals[k];
      if (img) {
        const im = new Image(); im.src = U(img);
        im.style.cssText = 'width:34px !important; height:34px !important; object-fit:contain !important; opacity:1 !important;' + (cnt <= 0 ? ' filter:brightness(0.08) !important;' : ' filter:none !important;');
        cell.appendChild(im);
      }
      const sp = el('span', '', cnt > 0 ? `${cnt}마리` : '???');
      sp.style.cssText = 'font-size:10px !important; color:#6e4f3a !important; font-weight:bold !important; margin-top:1px !important; opacity:1 !important;';
      cell.appendChild(sp);
      cell.onclick = ev => { ev.stopPropagation(); selectCell(cell, cnt > 0, k); };
      grid.appendChild(cell);
    }

    for (let sub = 1; sub <= 4; sub++) {
      const subSt = (stNo - 1) * 5 + sub;
      const mbId = 'mb_' + subSt;
      const mbClr = !!(ABC_SAVE.stages[subSt] && ABC_SAVE.stages[subSt].clear) || (OPT.clearedStage || 0) >= subSt;
      if (mbClr) found++;
      const mCell = el('div', '');
      mCell.style.cssText = 'display:flex !important; flex-direction:column !important; align-items:center !important; justify-content:center !important; height:auto !important; min-height:54px; padding:3px 2px !important; background:#f3f0ff !important; border:2px solid #845ef7 !important; border-radius:8px !important; box-sizing:border-box !important; opacity:1 !important; cursor:pointer !important; pointer-events:auto !important;';
      const mImg = A.animals[mbId];
      if (mImg) {
        const im = new Image(); im.src = U(mImg);
        im.style.cssText = 'width:34px !important; height:34px !important; object-fit:contain !important; opacity:1 !important;' + (mbClr ? '' : ' filter:brightness(0.08) !important;');
        mCell.appendChild(im);
      }
      const mSp = el('span', '', mbClr ? `⚔️ ${stNo}-${sub} 정예` : `⚔️ ${stNo}-${sub} ???`);
      mSp.style.cssText = 'font-size:9.5px !important; color:#5f3dc4 !important; font-weight:bold !important; margin-top:1px !important; opacity:1 !important;';
      mCell.appendChild(mSp);
      mCell.onclick = ev => { ev.stopPropagation(); selectCell(mCell, mbClr, mbId); };
      grid.appendChild(mCell);
    }

    const chLastSt = stNo * 5;
    const bossClr = !!(ABC_SAVE.stages[chLastSt] && ABC_SAVE.stages[chLastSt].clear) || (OPT.clearedStage || 0) >= chLastSt;
    if (bossClr) found++;
    const bName = BOSS_NAMES[stNo - 1];
    const bObj = A.boss && A.boss[bName];
    const bImg = bossClr ? (bObj && (bObj.pure || bObj.shadow)) : (bObj && bObj.shadow);
    const bCell = el('div', '');
    bCell.style.cssText = 'display:flex !important; flex-direction:column !important; align-items:center !important; justify-content:center !important; height:auto !important; min-height:54px; padding:3px 2px !important; background:#fff8e6 !important; border:2px solid #d49b35 !important; border-radius:8px !important; box-sizing:border-box !important; opacity:1 !important; cursor:pointer !important; pointer-events:auto !important;';
    if (bImg) {
      const im = new Image(); im.src = U(bImg);
      im.style.cssText = 'width:34px !important; height:34px !important; object-fit:contain !important; opacity:1 !important;';
      bCell.appendChild(im);
    }
    const bSp = el('span', '', bossClr ? '👑 보스 정화' : '👑 ???');
    bSp.style.cssText = 'font-size:10px !important; color:#9e5b10 !important; font-weight:bold !important; margin-top:1px !important; opacity:1 !important;';
    bCell.appendChild(bSp);
    bCell.onclick = ev => { ev.stopPropagation(); selectCell(bCell, bossClr, 'boss_' + stNo); };
    grid.appendChild(bCell);

    descBox.innerHTML = `<span style="color:#8c6a56">CHAPTER ${stNo} · 구출 완료 <b>${found} / ${kinds.length + 5}종</b> (동물을 터치해 보세요!)</span>`;
  }

  for (let s = 1; s <= 5; s++) {
    const b = el('button', 'codex-tab' + (s === codexStage ? ' act' : ''), `CH.${s}`);
    b.onclick = ev => { ev.stopPropagation(); sfx('click'); renderStageCodex(s); };
    tabs.appendChild(b);
  }

  p.append(tabs, grid, descBox, closeBtn(dollPopup));
  openPop(p);
  renderStageCodex(codexStage);
}

// 3) 하위 도감 B: 소중한 인연 (기존 5인 대형 동료 슬라이더)
function friendSliderPopup() {
  const t = L().doll, p = panel('소중한 인연', true);
  p.style.width = '344px';
  p.style.padding = '16px 12px 14px';

  let rescued = 0;
  for (let i = 1; i <= 5; i++) {
    if (islRescued(i - 1)) rescued++;
  }

  const viewer = el('div', 'doll-viewer');
  const stageBox = el('div', 'doll-stage');
  const btnPrev = el('button', 'doll-arrow', '◀');
  const btnNext = el('button', 'doll-arrow', '▶');
  const imgBox = el('div', '');
  Object.assign(imgBox.style, { flex: '1', display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' });
  const nameEl = el('div', 'doll-name', '');
  const infoEl = el('p', '', '');

  function renderSlide() {
    const id = dollIdx + 1, stReq = id * 5;
    const cleared = !!(ABC_SAVE.stages[stReq] && ABC_SAVE.stages[stReq].clear) || (OPT.clearedStage || 0) >= stReq;
    const half = id === 5 && cleared && !tigerFull();
    const ok = cleared && !half;
    imgBox.innerHTML = '';
    const img = half ? (A.bossCutHalf || (A.friend && A.friend[id])) : (A.friend && A.friend[id]);
    if (img) {
      const im = new Image(); im.src = U(img); im.className = 'doll-pic' + (ok || half ? '' : ' locked');
      if (half) im.style.filter = 'drop-shadow(0 0 8px #ff3b4d)';
      imgBox.appendChild(im);
    } else {
      const em = el('div', '', ['🐱', '🦊', '🦜', '🦒', '🐯'][dollIdx]);
      em.style.fontSize = '120px';
      if (!ok) em.style.filter = 'brightness(0.08)';
      imgBox.appendChild(em);
    }
    nameEl.textContent = `${id} / 5 · ` + (ok ? L().friendNames[dollIdx] : half ? (t.half || '??? (부분 각성)') : t.locked);
    infoEl.innerHTML = `${t.count(rescued)} · ${ok ? (t.pure || '정화 완료!') : half ? (t.halfHint || '어둠이 아직 그를 붙잡고 있어요…') : t.hint}`;
  }

  const move = dir => { sfx('click'); dollIdx = (dollIdx + dir + 5) % 5; renderSlide(); };
  btnPrev.onclick = () => move(-1);
  btnNext.onclick = () => move(1);

  const onKey = e => {
    if (!document.body.contains(p)) { removeEventListener('keydown', onKey); return; }
    if (e.key === 'ArrowLeft') move(-1);
    else if (e.key === 'ArrowRight') move(1);
  };
  addEventListener('keydown', onKey);

  stageBox.append(btnPrev, imgBox, btnNext);
  viewer.append(stageBox, nameEl);
  p.append(viewer, infoEl, closeBtn(dollPopup)); // X 버튼 누르면 상위 인형 메뉴로 복귀
  renderSlide();
  openPop(p);
}

/* ---- HUD ---- */
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function seg(cx, cy, r, s, e, col, a) {
  ctx.save(); ctx.globalAlpha = a; ctx.lineCap = 'round';
  ctx.strokeStyle = '#1e1630'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(cx, cy, r, Math.min(s, e), Math.max(s, e)); ctx.stroke();
  ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.stroke(); ctx.restore();
}
function fan(cx, cy, r, a0, dir, cb) {
  const span = Math.PI / 2, gap = 0.085;
  // 안쪽 줄 (0~2번: 빨·주·노 3등분)
  const sg1 = (span - gap * 2) / 3;
  for (let i = 0; i < 3; i++) {
    const s = a0 + dir * i * (sg1 + gap);
    cb(i, s, s + dir * sg1, r);
  }
  // 바깥쪽 줄 (3~6번: 초·파·남·보 4등분, 안쪽 줄보다 10px 바깥 반지름)
  const r2 = r + 10, sg2 = (span - gap * 3) / 4;
  for (let j = 0; j < 4; j++) {
    const s = a0 + dir * j * (sg2 + gap);
    cb(3 + j, s, s + dir * sg2, r2);
  }
}
function faceAt(cx, cy, sz, img) {
  if (img) {
    const k = sz / img.width, dw = Math.round(img.width * k), dh = Math.round(img.height * k);
    ctx.drawImage(img, Math.round(cx - dw / 2), Math.round(cy - dh + sz * 0.54), dw, dh);
  } else {
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, sz / 2, 0, TAU); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#222'; ctx.stroke();
  }
}
// 걷기/대기 스프라이트에서 토끼 귀를 제외한 '얼굴(머리카락+눈+볼)' 정중앙을 정확히 잘라 원형 프레임 안에 맞춤
let headCache = null;
function pickFaceImg() {
  const f = A.faces || {};
  if (!S) return f.normal || null;
  { const tk = A.tok && A.tok[tokFaceKey()]; if (tk) return tk; }   // [추가] face/tokking 16종 상황별 표정
  if (S.over === 'clear' || S.boost > 0) return f.veryhappy || f.happy || f.normal;
  if (S.over === 'fail' || S.inv > 0) return f.hurt || f.danger || f.normal;
  if (S.hp <= 1) return f.danger || f.hurt || f.normal;
  if (S.happyT > 0) return f.happy || f.veryhappy || f.normal;
  if (S.target || S.bossShow) return f.fight || f.normal;
  return f.normal || null;
}
function headInFrame(cx, cy, sz) {
  const r = sz / 2 - 10, hy = cy - 6;
  ctx.save(); ctx.beginPath(); ctx.arc(cx, hy, r, 0, TAU); ctx.clip();
  ctx.fillStyle = '#e8edff'; ctx.fillRect(cx - r, hy - r, r * 2, r * 2);
  const fImg = pickFaceImg();
  if (fImg) {
    const k = (r * 2.15) / Math.max(fImg.width, fImg.height);
    const dw = Math.round(fImg.width * k), dh = Math.round(fImg.height * k);
    ctx.drawImage(fImg, Math.round(cx - dw / 2), Math.round(hy - dh / 2 - 2), dw, dh);
  }
  ctx.restore();
}
function seg(cx, cy, r, s, e, col, a) {
  ctx.save(); ctx.globalAlpha = a; ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(110, 79, 58, 0.55)'; ctx.lineWidth = 8.5; ctx.beginPath(); ctx.arc(cx, cy, r, Math.min(s, e), Math.max(s, e)); ctx.stroke();
  ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.stroke(); ctx.restore();
}
function fan(cx, cy, r, a0, dir, cb) {
  const span = Math.PI / 2, gap = 0.09;
  const sg1 = (span - gap * 2) / 3;
  for (let i = 0; i < 3; i++) { const s = a0 + dir * i * (sg1 + gap); cb(i, s, s + dir * sg1, r); }
  const r2 = r + 9.5, sg2 = (span - gap * 3) / 4;
  for (let j = 0; j < 4; j++) { const s = a0 + dir * j * (sg2 + gap); cb(3 + j, s, s + dir * sg2, r2); }
}
/* 🌈 피버 물방울 콤보 배지 (우측 상단 일시정지 버튼 아래) */
function dropText(txt, x, y, px) {   /* 짙은 외곽선 → 수직 물방울 그라데이션 → 글자별 흰 물방울 반사광 */
  ctx.save(); ctx.font = `bold ${px}px Jua, Fredoka, DungGeunMo, sans-serif`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  const tw = ctx.measureText(txt).width, x0 = x - tw / 2, top = y - px * .6, bot = y + px * .6;
  const g = ctx.createLinearGradient(0, top, 0, bot); g.addColorStop(0, '#e0f7ff'); g.addColorStop(.3, '#8ce0ff'); g.addColorStop(.58, '#ffb3d9'); g.addColorStop(1, '#5cc8ff');
  ctx.lineWidth = 4.5; ctx.strokeStyle = '#181226'; ctx.strokeText(txt, x0, y); ctx.fillStyle = g; ctx.fillText(txt, x0, y);
  let cx_ = x0;
  for (const ch of txt) { const w = ctx.measureText(ch).width;
    if (ch !== ' ') { ctx.fillStyle = 'rgba(255,255,255,0.88)'; ctx.beginPath(); ctx.arc(cx_ + w * .32, y - px * .27, Math.max(1.3, px * .085), 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.88)'; ctx.lineWidth = 1.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(cx_ + w * .5, y + px * .02, px * .3, Math.PI * 1.05, Math.PI * 1.4); ctx.stroke(); }
    cx_ += w; }
  ctx.restore(); return tw;
}
function drawFeverHud(s) {
  const live = s.fever > 0, a = live ? 0.82 : clamp(s.feverFadeT / .5, 0, 1) * 0.82; if (a <= 0) return;
  const pop = clamp(s.feverPop || 0, 0, 1), sc = 1 + .12 * Math.sin(pop * Math.PI);
  const line2 = (s.feverCombo | 0) > 0 ? `${s.feverCombo} COMBO!` : 'GO!', line1 = `🌈 FEVER ${Math.ceil(s.fever)}s`;
  const bw = 114, bh = live ? 38 : 24, bx = -bw, by = 0;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(W - 8, 114); ctx.scale(sc, sc);
  rr(bx, by, bw, bh, 11); ctx.fillStyle = 'rgba(24,18,38,.45)'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,179,217,.85)'; ctx.stroke();
  if (live) { dropText(line1, bx + bw / 2, by + 12, 11); dropText(line2, bx + bw / 2, by + 27, 13); } else dropText(line2, bx + bw / 2, by + 13, 13);
  ctx.restore();
}
function drawHud() {
  const s = S;
  if (s.happyT > 0) s.happyT = Math.max(0, s.happyT - 0.016);
  // 1) 최상단 경험치 바 (exp_bar_frame.png 프레임 위에 무지개 젤리 게이지 + 빛 물결 렌더링)
  const targetPct = clamp(s.exp / s.need, 0, 1);
  if (s.expDisp == null) { s.expDisp = targetPct; s.expVel = 0; }
  s.expVel = (s.expVel + (targetPct - s.expDisp) * 0.28) * 0.72;
  s.expDisp = clamp(s.expDisp + s.expVel, 0, 1.05);
  s.expJelly = Math.max(0, (s.expJelly || 0) - 0.055);
  s.expLvlPop = Math.max(0, (s.expLvlPop || 0) - 0.04);

  const expPct = clamp(s.expDisp, 0, 1);
  const expFrame = A.ui.exp_bar_frame;
  const jellyWave = Math.sin((1 - s.expJelly) * Math.PI * 2.5) * s.expJelly;
  ctx.save();
  if (expFrame) {
    const fw = W - 8, fh = Math.round(fw * (expFrame.height / expFrame.width)), fx0 = 4, fy0 = 2;
    ctx.translate(W / 2, fy0 + fh / 2);
    ctx.scale(1 + jellyWave * 0.015, 1 + jellyWave * 0.14);
    ctx.translate(-W / 2, -(fy0 + fh / 2));

    // 1) 빈 유리관 안쪽은 투명하게 비워두고 무지개 젤리 게이지만 채운다
    const gx = fx0 + fw * 0.115, gy = fy0 + fh * 0.31, gw = fw * 0.855, gh = fh * 0.44;
    if (expPct > 0.004) {
      const fillW = Math.max(8, gw * expPct);
      ctx.save(); rr(gx, gy, fillW, gh, gh / 2); ctx.clip();
      const g = ctx.createLinearGradient(gx, 0, gx + gw, 0);
      ['#ff7eb3', '#ffb36b', '#ffe066', '#69db7c', '#4dabf7', '#b197fc'].forEach((c, i) => g.addColorStop(i / 5, c));
      ctx.fillStyle = g; ctx.fillRect(gx, gy, fillW, gh);

      // 은은한 맥동 빛 + 대각선 빛 물결(Shimmer)
      const pulse = 0.15 + 0.10 * Math.sin(T * 4.5);
      ctx.fillStyle = `rgba(255,255,255,${pulse})`; ctx.fillRect(gx, gy, fillW, gh);
      const shimX = gx + ((T * 130) % (gw + 80)) - 40;
      const sg = ctx.createLinearGradient(shimX - 24, gy, shimX + 24, gy + gh);
      sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,0.72)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sg; ctx.fillRect(gx, gy, fillW, gh);

      // 상단 유리 광택 & 끝단 젤리 반짝임
      ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(gx, gy + 1, fillW, gh * 0.32);
      const tipX = gx + fillW - 3, tipR = gh * 0.55 + Math.abs(jellyWave) * 3;
      const tg = ctx.createRadialGradient(tipX, gy + gh / 2, 1, tipX, gy + gh / 2, tipR);
      tg.addColorStop(0, 'rgba(255,255,255,0.95)'); tg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = tg; ctx.beginPath(); ctx.arc(tipX, gy + gh / 2, tipR, 0, TAU); ctx.fill();
      ctx.restore();
    }
    if (s.expLvlPop > 0) {
      ctx.fillStyle = `rgba(255,248,180,${s.expLvlPop * 0.65})`;
      rr(gx, gy, gw, gh, gh / 2); ctx.fill();
    }

    // 2) 안쪽이 투명하게 뚫린 도트 프레임 테두리를 맨 위에 덮어씌운다
    ctx.drawImage(expFrame, fx0, fy0, fw, fh);

    // 좌측 토끼 귀 메달 Lv.N
    const lcx = fx0 + fw * 0.088, lcy = fy0 + fh * 0.58;
    const lvSc = 1 + Math.sin(s.expLvlPop * Math.PI) * 0.35;
    ctx.save(); ctx.translate(lcx, lcy + 4); ctx.scale(lvSc, lvSc);
    ctx.font = 'bold 12px Jua, Fredoka, DungGeunMo, sans-serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    ctx.lineWidth = 3; ctx.strokeStyle = '#6e4f3a'; ctx.fillStyle = '#ffffff';
    ctx.strokeText('Lv.' + s.lvl, 0, 0); ctx.fillText('Lv.' + s.lvl, 0, 0);
    ctx.restore();
  } else {
    ctx.fillStyle = '#c9bfe8'; ctx.fillRect(0, 0, W, 13);
    const g = ctx.createLinearGradient(0, 0, W, 0); ['#ffb3c7', '#ffd9a8', '#fff3a8', '#b8f0c4', '#a8dcff', '#c9b8ff'].forEach((c, i) => g.addColorStop(i / 5, c));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W * expPct, 13);
  }
  ctx.restore();

  // 2) 상단 중앙: 시간(상시 표시) + 스테이지 구름 명패(구역 전환 시 페이드인 → 페이드아웃)
  const m = Math.floor(s.t / 60), sec = Math.floor(s.t % 60), tx = `${m}:${String(sec).padStart(2, '0')}`;
  const sub = s.subStage || 1;
  const chNo = CUR_STAGE.ch || Math.ceil((CUR_STAGE.id || 1) / 5);
  const stNoInCh = CUR_STAGE.sub || (((CUR_STAGE.id || 1) - 1) % 5) + 1;
  const subLabel = `CH.${chNo}-${stNoInCh} · ${sub}/5구역` + (sub >= 2 ? ' · 안개' : '');
  const wn = weaponTitle();
  const hudFrame = A.ui.stage_hud_frame;

  if (s.stageBannerT > 0) s.stageBannerT = Math.max(0, s.stageBannerT - 0.016);
  // 페이드인(처음 0.35초) → 유지 → 페이드아웃(마지막 0.65초)
  const stAlpha = s.stageBannerT <= 0 ? 0 : Math.min(1, (2.5 - s.stageBannerT) / 0.35, s.stageBannerT / 0.65);

  ctx.save();
  if (hudFrame) {
    const sw = 184, sh = Math.round(sw * (hudFrame.height / hudFrame.width)), sx0 = Math.round((W - sw) / 2), sy0 = 46;
    // ① 스테이지 구름 명패 & 텍스트: 1-1, 1-2 바뀔 때만 페이드인/아웃
    if (stAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = stAlpha;
      ctx.drawImage(hudFrame, sx0, sy0, sw, sh);
      ctx.font = 'bold 10.5px Jua, Fredoka, DungGeunMo, sans-serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
      ctx.lineWidth = 2.5; ctx.strokeStyle = '#fffdf7'; ctx.fillStyle = '#c23b75';
      ctx.strokeText(subLabel, W / 2, sy0 + sh * 0.60); ctx.fillText(subLabel, W / 2, sy0 + sh * 0.60);
      ctx.fillStyle = '#6e4f3a';
      ctx.strokeText(wn, W / 2, sy0 + sh * 0.80); ctx.fillText(wn, W / 2, sy0 + sh * 0.80);

      // 5단계 구역 진행 트랙 (●—●—●—●—👑) 도 함께 페이드
      const trackY = sy0 + sh + 8, trW = 96, trX0 = W / 2 - trW / 2, step = trW / 4;
      ctx.lineWidth = 3; ctx.strokeStyle = '#6e4f3a';
      ctx.beginPath(); ctx.moveTo(trX0, trackY); ctx.lineTo(trX0 + trW, trackY); ctx.stroke();
      ctx.lineWidth = 1.8; ctx.strokeStyle = '#fffdf7';
      ctx.beginPath(); ctx.moveTo(trX0, trackY); ctx.lineTo(trX0 + trW, trackY); ctx.stroke();
      for (let i = 1; i <= 5; i++) {
        const nx = trX0 + (i - 1) * step, done = i < sub, curN = i === sub, r = curN ? 5.5 : 4;
        ctx.beginPath(); ctx.arc(nx, trackY, r, 0, TAU);
        ctx.fillStyle = done ? '#7ee898' : curN ? '#ff85b3' : '#fff9eb'; ctx.fill();
        ctx.lineWidth = 1.6; ctx.strokeStyle = '#6e4f3a'; ctx.stroke();
        if (i === 5) { ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('👑', nx, trackY - 7); }
      }
      ctx.restore();
    }

    // ② 시간 알약 캡슐 & 타이머 숫자(0:09): 항상 선명하게 유지!
    const pw = 68, ph = 24, px = W / 2 - pw / 2, py = sy0 + 4;
    ctx.fillStyle = '#6e4f3a'; rr(px - 1.5, py - 1.5, pw + 3, ph + 4, 12); ctx.fill();
    ctx.fillStyle = '#d97aa6'; rr(px, py, pw, ph + 1, 11); ctx.fill();
    ctx.fillStyle = '#ffadd2'; rr(px, py, pw, ph - 2, 11); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.55)'; rr(px + 8, py + 2.5, pw - 16, 4, 2); ctx.fill();
    ctx.font = 'bold 13px Jua, Fredoka, DungGeunMo, sans-serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    ctx.lineWidth = 3; ctx.strokeStyle = '#6e4f3a'; ctx.fillStyle = '#ffffff';
    ctx.strokeText(tx, W / 2, py + 16); ctx.fillText(tx, W / 2, py + 16);
  }
  ctx.restore();
  if (s.mode !== 'forest') {
    const HP_PASTEL = ['#ff6b9d', '#ffa047', '#ffd43b', '#51cf66', '#4dabf7', '#748ffc', '#cc5de8'];
    const fx = 48, fy = H - 52, fs = 98, fr = 49;
    fan(fx, fy - 7, fr, -Math.PI / 2, 1, (i, a, b, rad) => {
      if (i >= s.hpMax) { seg(fx, fy - 7, rad, a, b, '#4a3525', .16); return; }
      seg(fx, fy - 7, rad, a, b, HP_PASTEL[i], i < s.hp ? .98 : .22);
    });
    headInFrame(fx, fy, fs);
    faceAt(fx, fy, fs, A.ui.face);
  }
  ctx.globalAlpha = 1;
  const feverUI = s.fever > 0 || ((s.feverCombo | 0) >= 2 && s.feverFadeT > 0);
  if (feverUI) drawFeverHud(s);
  /* 통상 콤보 배지 제거 (피버타임 물방울 콤보만 유지) */
  // 좌상단: 보스 정화 게이지 (동그란 기존 프레임 완전 제거)
  if (s.bossShow && s.boss) {
    drawBossHud(s);
  }
   
// 가상 조이스틱
  if (joy.on) {
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(joy.ox, joy.oy, 40, 0, TAU); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.arc(joy.ox, joy.oy, 40, 0, TAU); ctx.fill();
    const dx = joy.x - joy.ox, dy = joy.y - joy.oy, l = Math.hypot(dx, dy) || 1, k = Math.min(l, 40) / l;
    ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(joy.ox + dx * k, joy.oy + dy * k, 16, 0, TAU); ctx.fill();
  } else if (s.subStage === 1 && s.t < 6) {
    const gx = W / 2, gy = H - 105, fade = s.t > 5 ? 6 - s.t : 1;
    ctx.save(); ctx.globalAlpha = fade;
    ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(gx, gy, 36, 0, TAU); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.14)';
    ctx.beginPath(); ctx.arc(gx, gy, 36, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.45)';
    ctx.beginPath(); ctx.arc(gx, gy, 14, 0, TAU); ctx.fill();
    ctx.font = '13px DungGeunMo,sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 3;
    ctx.strokeText(L().dragHint, gx, gy - 48); ctx.fillText(L().dragHint, gx, gy - 48);
    ctx.restore();
  }
}

const SUB_FOG_RAD = new Array(0, 0, 270, 225, 185, 155);
const SUB_FOG_DIM = new Array(0, 0, 0.22, 0.30, 0.38, 0.48);
let _fogCache = null, _fogKey = null, _fogCv = null;   /* 안개 오버레이 캐시 (선언 누락으로 2구역 이상에서 매 프레임 ReferenceError → HUD 소실) */
function getBakedFog(sub, fogR) {
  const rOut = Math.max(60, Math.round(isFinite(fogR) && fogR > 0 ? fogR : 270));
  sub = clamp(Math.floor(sub) || 1, 1, 5);
  const maxDim = Math.min(1, Math.max(0, Number(SUB_FOG_DIM[sub]) || 0));
  const key = `${sub}_${rOut}`;
  if (_fogCache && _fogKey === key && _fogCache.width === W * 2) return _fogCache;
  _fogKey = null;   /* 그리는 도중 예외가 나도 깨진 캐시를 재사용하지 않도록 완성 후에 키 기록 */
  const fw = W * 2, fh = H * 2, cx = fw / 2, cy = fh / 2;
  const c = _fogCache || (_fogCache = cnv(fw, fh));
  c.width = fw; c.height = fh;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(cx, cy, rOut * 0.52, cx, cy, rOut);
  gr.addColorStop(0, 'rgba(12, 8, 26, 0)');
  gr.addColorStop(0.68, `rgba(12, 8, 26, ${maxDim * 0.62})`);
  gr.addColorStop(1, `rgba(12, 8, 26, ${maxDim})`);
  g.fillStyle = gr;
  g.fillRect(0, 0, fw, fh);
  _fogKey = key;
  return c;
}
function drawFogLayer(oc, fogImg, px, py, alpha) {
  if (alpha <= 0.01) return;
  const z = (S && S.camZ) || 1, dw = Math.round(fogImg.width * z), dh = Math.round(fogImg.height * z);
  oc.save();
  oc.globalAlpha = clamp(alpha, 0, 1);
  oc.drawImage(fogImg, Math.round(px - dw / 2), Math.round(py - dh / 2), dw, dh);
  oc.restore();
}
function drawShadowFog(cx, cy) {
  try { drawShadowFog0(cx, cy); } catch (e) { console.warn('[ABC fog]', e); try { ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; } catch (e2) { } }
}
function drawShadowFog0(cx, cy) {
  const s = S; if (!s) return;
  const sub = clamp(Math.floor(s.subStage || 1), 1, 5);
  const active = s.mode === 'story' && sub >= 2 && !(s.fogOffT > 0) && s.over !== 'clear';
  const targetAlpha = active ? 1 : 0;
  if (s.fogAlpha == null) s.fogAlpha = targetAlpha;
  s.fogAlpha += (targetAlpha - s.fogAlpha) * 0.06;   /* 구역 전환·정화 시 어둠 농도 부드럽게 전환 */

  const baseR = SUB_FOG_RAD[sub] || SUB_FOG_RAD[2];
  const fogR = baseR + 22 * (s.up.sun | 0);
  const z = s.camZ || 1, px = (s.px - cx) * z, py = (s.py - cy) * z;
  if (!isFinite(px) || !isFinite(py) || !isFinite(fogR)) return;
  let R = (s.up.flashlight | 0) > 0 ? flashR() * z : 0; if (!isFinite(R) || R < 0) R = 0;
  const fl = (s.up.flashlight | 0) > 0 && R > 0, half = 20 * Math.PI / 180, aim = isFinite(s.aim) ? s.aim : 0;
  const trails = (s.lightTrails && s.lightTrails.length) ? s.lightTrails.filter(lt => lt && isFinite(lt.x0 + lt.y0 + lt.x1 + lt.y1 + lt.r) && lt.m > 0) : null;
  const conePath = c => { c.beginPath(); c.moveTo(px, py); c.arc(px, py, R, aim - half, aim + half); c.closePath(); };

  const drawGoldenGlow = () => {
    if (!trails || !trails.length) return;
    ctx.save();
    try {
      ctx.lineCap = 'round';
      for (const lt of trails) {
        const f = clamp(lt.l / lt.m, 0, 1);
        ctx.globalAlpha = 0.22 * f; ctx.strokeStyle = '#ffe066'; ctx.lineWidth = Math.max(.1, lt.r * 1.1 * z * f);
        ctx.beginPath(); ctx.moveTo((lt.x0 - cx) * z, (lt.y0 - cy - 8) * z); ctx.lineTo((lt.x1 - cx) * z, (lt.y1 - cy - 8) * z); ctx.stroke();
      }
    } finally { ctx.restore(); }
  };

  if (s.fogAlpha <= 0.01) {
    if (fl) { ctx.save(); try { conePath(ctx); ctx.fillStyle = 'rgba(255,244,200,.10)'; ctx.fill(); } finally { ctx.restore(); } }
    drawGoldenGlow();
    return;
  }

  const fogImg = getBakedFog(sub, fogR);
  if ((fl || (trails && trails.length)) && ctx.canvas) {
    const cv = _fogCv || (_fogCv = cnv(W, H));
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const oc = cv.getContext('2d');
    oc.setTransform(1, 0, 0, 1, 0, 0); oc.globalAlpha = 1; oc.globalCompositeOperation = 'source-over'; oc.clearRect(0, 0, W, H);
    try {
    drawFogLayer(oc, fogImg, px, py, s.fogAlpha);
    oc.globalCompositeOperation = 'destination-out';
    if (fl) { conePath(oc); oc.fillStyle = 'rgba(255,255,255,0.85)'; oc.fill(); }
    if (trails) {
      oc.lineCap = 'round';
      for (const lt of trails) {
        const f = clamp(lt.l / lt.m, 0, 1);
        oc.globalAlpha = Math.min(1, f * 1.4); oc.strokeStyle = '#ffffff'; oc.lineWidth = lt.r * 1.5 * z * (0.4 + 0.6 * f);
        oc.beginPath(); oc.moveTo((lt.x0 - cx) * z, (lt.y0 - cy - 8) * z); oc.lineTo((lt.x1 - cx) * z, (lt.y1 - cy - 8) * z); oc.stroke();
      }
      oc.globalAlpha = 1;
    }
    } finally { oc.globalAlpha = 1; oc.globalCompositeOperation = 'source-over'; }
    ctx.drawImage(cv, 0, 0, W, H);
    if (fl) { ctx.save(); try { conePath(ctx); ctx.fillStyle = 'rgba(255,244,200,.09)'; ctx.fill(); } finally { ctx.restore(); } }
    drawGoldenGlow();
    return;
  }
  drawFogLayer(ctx, fogImg, px, py, s.fogAlpha);
}

// 렌더링용 몬스터 배열 재사용
const renderEnemyList = [];
function renderPlay() {
  const s = S, sk = s.shake > 0 ? s.shake * 14 : 0, z = s.camZ || 1;
  const cx = s.camX - (W / 2) / z + (sk ? rnd(-sk, sk) : 0), cy = s.camY - (H / 2) / z + (sk ? rnd(-sk, sk) : 0);
  ctx.save(); ctx.scale(z, z);
  if (s.mode === 'forest') drawForestBg(); else { drawTiles(cx, cy); drawDecals(cx, cy); if (s.mode === 'endless') drawEndlessArena(cx, cy); }
  drawSplats(cx, cy);
  ctx.fillStyle = 'rgba(22, 18, 42, 0.14)'; ctx.fillRect(-20, -20, W / z + 40, H / z + 40);
  drawAtlWorld(cx, cy, true); drawItems(cx, cy);
  drawGhosts(cx, cy);
  if (s.mode === 'forest' && s.forestCenterBuff) drawBuffRing(cx, cy);
  renderEnemyList.length = 0;
  for (let i = 0; i < s.en.length; i++) renderEnemyList.push(s.en[i]);
  renderEnemyList.sort((a, b) => a.y - b.y);
  let pDrawn = false;
  for (let i = 0; i < renderEnemyList.length; i++) {
    const e = renderEnemyList[i];
    if (!pDrawn && e.y > s.py + 16) { pDrawn = true; drawPlayer(cx, cy); }
    drawEnemy(e, cx, cy);
  }
  if (!pDrawn) drawPlayer(cx, cy);
  if (s.mode === 'forest' && s.fenceHitT > 0) drawFenceHit(cx, cy);
  drawAtlWorld(cx, cy, false); drawSlashes(cx, cy); drawBrushWorld(cx, cy); drawBullets(cx, cy); drawEbu(cx, cy); drawBossFx(cx, cy); drawPencils(cx, cy); drawFx(cx, cy);
  ctx.restore();
  try { drawShadowFog(cx, cy); } catch (e) { console.warn('[ABC fog]', e); }   // 그림자 안개 시야 제한 오버레이 (예외가 나도 HUD는 계속 그린다)
  drawHpShadow();
  drawBombFx(); drawAmbientAir(); drawHud(); drawDefenseHud(); drawBonusArrows(); drawBossArrow(); drawChat();
}

/* ---------- ♾️ 무한 페이즈 유한 아레나 경계(±1640px) 은은한 파스텔 마법 결계선 ---------- */
function drawEndlessArena(cx, cy) {
  const R = 1640, x0 = -R - cx, y0 = -R - cy, sz = R * 2;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 5;
  ctx.strokeRect(x0, y0, sz, sz);
  ctx.setLineDash([12, 10]);
  ctx.lineDashOffset = -T * 22;
  ctx.strokeStyle = 'rgba(255, 159, 198, 0.72)';
  ctx.lineWidth = 2.2;
  ctx.strokeRect(x0, y0, sz, sz);
  ctx.setLineDash([]);
  ctx.restore();
}

/* ---------- 🛡️ 디펜스 모드 전용 그리기 ---------- */
function drawForestBg() {
  const bg = A.defenseBg;
  if (bg) { ctx.drawImage(bg, 0, 0, W, H); return; }
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2f6b3a'); g.addColorStop(1, '#8ccf6a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#7a4a22'; ctx.fillRect(0, 498, W, 10); ctx.fillStyle = '#a8703a'; for (let x = 6; x < W; x += 26) ctx.fillRect(x, 486, 12, 30);
  ctx.strokeStyle = 'rgba(255,214,64,.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(W / 2, 576, 34, 0, TAU); ctx.stroke();
}
function drawBuffRing(cx, cy) {
  const s = S, ring = A.defenseFx && A.defenseFx[0], rx = s.px - cx, ry = s.py + 15 - cy;
  const pulse = 0.5 + 0.5 * Math.sin(T * 3.2);
  ctx.save();
  const g = ctx.createRadialGradient(rx, ry, 4, rx, ry, 42);
  g.addColorStop(0, `rgba(255, 243, 191, ${0.32 + 0.14 * pulse})`);
  g.addColorStop(0.65, `rgba(255, 212, 59, ${0.18 + 0.10 * pulse})`);
  g.addColorStop(1, 'rgba(255, 212, 59, 0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(rx, ry, 44, 26, 0, 0, TAU); ctx.fill();

  ctx.translate(rx, ry);
  ctx.scale(1, 0.62);
  ctx.rotate(T * 0.7);
  ctx.globalAlpha = 0.38 + 0.18 * pulse;
  if (ring) ctx.drawImage(ring, -44, -44, 88, 88);
  else { ctx.strokeStyle = '#ffd43b'; ctx.lineWidth = 2.5; ctx.setLineDash([8, 6]); ctx.beginPath(); ctx.arc(0, 0, 36, 0, TAU); ctx.stroke(); }
  ctx.restore();
}
function drawFenceHit(cx, cy) {
  const s = S, k = clamp(s.fenceHitT / .55, 0, 1), fx = A.defenseFx && A.defenseFx[1], sz = 62 + (1 - k) * 22;
  ctx.save(); ctx.globalAlpha = Math.min(1, k * 1.6); ctx.translate((s.fenceHitX || W / 2) - cx, 502 - cy);
  if (fx) ctx.drawImage(fx, -sz / 2, -sz / 2, sz, sz); else { ctx.font = 'bold 30px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('💥', 0, 8); }
  ctx.restore();
}
function drawDefenseHud() {
  const s = S; if (!s || !s.mode || s.mode === 'story') return;
  const forest = s.mode === 'forest';
  const label = forest ? `🌲 숲길 수호 · WAVE ${s.phase}` : `♾️ 무한 디펜스 · PHASE ${s.phase}`;
  const sy0 = 88;
  ctx.save();
  ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  ctx.font = 'bold 12px Jua, Fredoka, DungGeunMo, sans-serif';
  ctx.lineWidth = 3.5; ctx.strokeStyle = '#181226'; ctx.fillStyle = '#fff9db';
  ctx.strokeText(label, W / 2, sy0); ctx.fillText(label, W / 2, sy0);

  if (forest && s.forestCenterBuff && !s.centerNoticeDone) {
    s.centerNoticeT = (s.centerNoticeT ?? 2.8) - 0.016;
    if (s.centerNoticeT <= 0) { s.centerNoticeDone = true; }
    else {
      const fa = Math.min(1, s.centerNoticeT / 0.5);
      ctx.globalAlpha = fa * (.85 + .15 * Math.sin(T * 6));
      ctx.font = 'bold 11.5px Jua, Fredoka, DungGeunMo, sans-serif';
      ctx.lineWidth = 3.5; ctx.strokeStyle = '#181226'; ctx.fillStyle = '#ffe066';
      ctx.strokeText('👑 중앙 보너스 +25%', W / 2, sy0 + 18); ctx.fillText('👑 중앙 보너스 +25%', W / 2, sy0 + 18);
      ctx.globalAlpha = 1;
    }
  }
  if (s.waveClearT > 0) {
    const k = s.waveClearT / 1.6, a = Math.min(1, k * 4, (1 - k) * 6 + .15), ry = 152 - (1 - k) * 10;
    ctx.globalAlpha = clamp(a, 0, 1);
    const t = `${forest ? 'WAVE' : 'PHASE'} ${Math.max(1, s.phase - 1)} CLEAR!`;
    ctx.font = 'bold 24px Jua, Fredoka, DungGeunMo, sans-serif';
    ctx.lineWidth = 5; ctx.strokeStyle = '#181226'; ctx.fillStyle = '#fff6a8';
    ctx.strokeText(t, W / 2, ry); ctx.fillText(t, W / 2, ry);
  }
  if (forest) {
    const fMax = s.fenceMax || 1000, fCur = clamp(s.fenceHp ?? fMax, 0, fMax), ratio = fCur / fMax;
    const bw = 186, bh = 22, bx = Math.round((W - bw) / 2), by = H - 38;
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#181226'; rr(bx - 3, by - 3, bw + 6, bh + 6, 12); ctx.fill();
    ctx.fillStyle = '#3b2838'; rr(bx, by, bw, bh, 9); ctx.fill();
    if (ratio > 0) {
      ctx.fillStyle = ratio > 0.5 ? '#51cf66' : ratio > 0.25 ? '#ffd43b' : '#ff5c93';
      rr(bx, by, Math.max(10, Math.round(bw * ratio)), bh, 9); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.35)'; rr(bx + 4, by + 2, Math.max(4, Math.round(bw * ratio) - 8), 5, 3); ctx.fill();
    }
    ctx.font = 'bold 11.5px Jua, Fredoka, DungGeunMo, sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = '#181226'; ctx.fillStyle = '#ffffff';
    ctx.strokeText(`🪵 울타리 ${Math.ceil(fCur)} / ${fMax}`, W / 2, by + 15);
    ctx.fillText(`🪵 울타리 ${Math.ceil(fCur)} / ${fMax}`, W / 2, by + 15);
  }
  ctx.restore();
}

/* 실시간 테스트 튜닝 패널 (T키 또는 ?test 로 열기/닫기) */
/* 실시간 테스트 튜닝 패널 (T키 토글 + 자동 영구 저장) */
/* 실시간 테스트 튜닝 패널 (T키 동시 토글 + 상위 그룹 아코디언) */

/* ---- 로비·마을 전용 세이브 & 물감 가루 치트 패널 (T키 토글) ---- */
(function initLobbyCheatUI() {
  let box = null;
  const COLORS = [
    ['red', '🔴 빨강'], ['orange', '🟠 주황'], ['yellow', '🟡 노랑'],
    ['green', '🟢 초록'], ['blue', '🔵 파랑'], ['indigo', '🟣 남색'], ['violet', '🩷 보라']
  ];
  function build() {
    if (box) return box;
    box = el('div', '');
    box.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:316px;max-height:540px;overflow-y:auto;background:rgba(28,18,46,.96);border:2.5px solid #ff85b3;border-radius:14px;padding:12px;color:#fff;font-size:11px;z-index:120;display:none;box-shadow:0 8px 28px rgba(0,0,0,.7);pointer-events:auto;';
    ['pointerdown', 'mousedown', 'touchstart'].forEach(ev => box.addEventListener(ev, e => e.stopPropagation()));
    $('#ui').appendChild(box);
    return box;
  }
  function render() {
    const b = build(), s = islSave();
    b.innerHTML = '';
    const hd = el('div', '', '<b style="font-size:13px;color:#ffd43b">🎨 물감 · 세이브 치트 (T키)</b>');
    hd.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;padding-bottom:6px;border-bottom:1px solid rgba(255,255,255,.15);';
    const xBtn = el('button', '', '✕');
    xBtn.style.cssText = 'background:#ff5c93;color:#fff;border:0;border-radius:6px;padding:2px 8px;font-weight:bold;cursor:pointer;';
    xBtn.onclick = () => { b.style.display = 'none'; };
    hd.appendChild(xBtn); b.appendChild(hd);

    const btnCss = 'background:#3b275e;color:#fff;border:1px solid #8c6bb8;border-radius:5px;padding:2px 6px;font-size:10px;cursor:pointer;font-family:inherit;';
    // 1) 일괄 버튼
    const qRow = el('div', ''); qRow.style.cssText = 'display:flex;gap:4px;margin-bottom:8px;';
    const mkQ = (txt, fn, bg) => { const bt = el('button', '', txt); bt.style.cssText = btnCss + `flex:1;padding:5px 2px;font-weight:bold;background:${bg};`; bt.onclick = () => { fn(); saveGame(); render(); if ($('#pop').classList.contains('on')) closePop(); }; return bt; };
    qRow.append(
      mkQ('🧹 가루 전부 0', () => { for (const k of ISL_PAINT) s.islandPaint[k] = 0; s.magicDust = 0; s.fourLeafClover = 0; }, '#c92a2a'),
      mkQ('✨ 가루 전부 +50', () => { for (const k of ISL_PAINT) s.islandPaint[k] += 50; s.magicDust += 500; }, '#2b8a3e')
    );
    b.appendChild(qRow);

    // 2) 7색 물감 가루 개별 조절
    for (const [k, label] of COLORS) {
      const row = el('div', ''); row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;margin:3px 0;background:rgba(255,255,255,.06);padding:3px 6px;border-radius:6px;';
      row.innerHTML = `<span>${label}: <b style="color:#ffe066">${s.islandPaint[k] | 0}</b></span>`;
      const ops = el('div', ''); ops.style.cssText = 'display:flex;gap:3px;';
      for (const d of [-10, -1, 1, 10]) {
        const bt = el('button', '', (d > 0 ? '+' : '') + d); bt.style.cssText = btnCss;
        bt.onclick = () => { s.islandPaint[k] = Math.max(0, (s.islandPaint[k] | 0) + d); saveGame(); render(); };
        ops.appendChild(bt);
      }
      row.appendChild(ops); b.appendChild(row);
    }

    // 3) 마법가루 & 클로버
    for (const [key, label, step] of [['magicDust', '✨ 마법가루', 100], ['fourLeafClover', '🍀 네잎클로버', 1]]) {
      const row = el('div', ''); row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;margin:3px 0;background:rgba(255,255,255,.06);padding:3px 6px;border-radius:6px;';
      row.innerHTML = `<span>${label}: <b style="color:#74c0fc">${s[key] | 0}</b></span>`;
      const ops = el('div', ''); ops.style.cssText = 'display:flex;gap:3px;';
      for (const d of [-step, step]) {
        const bt = el('button', '', (d > 0 ? '+' : '') + d); bt.style.cssText = btnCss;
        bt.onclick = () => { s[key] = Math.max(0, (s[key] | 0) + d); saveGame(); render(); };
        ops.appendChild(bt);
      }
      row.appendChild(ops); b.appendChild(row);
    }

    // 4) 공방 4대 패시브 & 스테이지 클리어 단계
    const atl = atlData();
    const aRow = el('div', ''); aRow.style.cssText = 'margin-top:8px;padding-top:6px;border-top:1px solid rgba(255,255,255,.15);display:flex;justify-content:space-between;align-items:center;';
    aRow.innerHTML = `<span>🛠️ 공방 Lv: <b>${atl.atk}/${atl.fire}/${atl.luck}/${atl.move}</b></span>`;
    const aRst = el('button', '', '공방 Lv.0 초기화'); aRst.style.cssText = btnCss + 'background:#862e9c;';
    aRst.onclick = () => { for (const k of ['atk', 'fire', 'luck', 'move']) atl[k] = 0; saveGame(); render(); };
    aRow.appendChild(aRst); b.appendChild(aRow);

    const stRow = el('div', ''); stRow.style.cssText = 'margin-top:6px;display:flex;justify-content:space-between;align-items:center;';
    stRow.innerHTML = `<span>🏆 클리어 스테이지: <b style="color:#69db7c">ST.${OPT.clearedStage || 0}</b></span>`;
    const stOps = el('div', ''); stOps.style.cssText = 'display:flex;gap:3px;';
    for (let lv = 0; lv <= 5; lv++) {
      const bt = el('button', '', String(lv)); bt.style.cssText = btnCss + ((OPT.clearedStage || 0) === lv ? 'background:#ff5c93;' : '');
      bt.onclick = () => { OPT.clearedStage = lv; OPT.colorLv = colorLvOf(lv); ABC_SAVE.colorLv = OPT.colorLv; saveOpt(); saveGame(); applyColorStage(); render(); };
      stOps.appendChild(bt);
    }
    stRow.appendChild(stOps); b.appendChild(stRow);

    // 5) 전체 세이브 완전 초기화
    const wipe = el('button', '', '⚠️ 전체 세이브 완전 초기화 (새로고침)');
    wipe.style.cssText = 'width:100%;margin-top:10px;padding:6px;border-radius:8px;border:0;background:#e03131;color:#fff;font-weight:bold;cursor:pointer;font-family:inherit;';
    wipe.onclick = () => { localStorage.removeItem('ABC_SAVE'); localStorage.removeItem('ABC_OPT'); location.reload(); };
    b.appendChild(wipe);
  }

  addEventListener('keydown', e => {
    if (e.key.toLowerCase() === 't' && (state === 'lobby' || state === 'island')) {
      const b = build();
      const open = b.style.display === 'none';
      if (open) render();
      b.style.display = open ? 'block' : 'none';
    }
  });
})();


(function initTuneUI() {
  const RIGHT_ITEMS = [
    ['grp', '🐰 캐릭터 조작 물리'],
    ['maxSpd', '최고속도', 50, 250, 5],
    ['accel', '출발/선회 가속도', 2, 30, 1],
    ['friction', '정지 감속/마찰', 2, 30, 1],
    ['turnBrake', '급선회 브레이크', 0.5, 4.0, 0.1],
    ['grp', '🎥 카메라 & 시야'],
    ['camLead', '전방 시야 선행', 0, 100, 2],
    ['camSmooth', '추적 부드러움', 1, 20, 0.5],
    ['zoomNormal', '평상시 시야 배율', 0.6, 1.4, 0.02],
    ['zoomBoss', '보스/다수 시야 배율', 0.5, 1.2, 0.02]
  ];
  const MONSTER_ITEMS = [
    ['enHpMul', '몬스터 체력 배율', 0.3, 3.0, 0.1],
    ['enSpdMul', '몬스터 이동속도', 0.3, 2.5, 0.05],
    ['enInertia', '추적 관성 (묵직함)', 0.0, 0.98, 0.02],
    ['enTurn', '선회 감도', 1.0, 15.0, 0.5],
    ['knockMul', '넉백 거리 배율', 0.0, 3.0, 0.1],
    ['stunDur', '넉백 후 경직(초)', 0.0, 1.5, 0.05],
    ['spawnMul', '리젠 속도/발생량', 0.3, 3.0, 0.1],
    ['bossHpMul', '보스 체력 배율', 0.3, 3.0, 0.1],
    ['bossCdMul', '보스 패턴 주기', 0.4, 2.0, 0.1]
  ];
  const COMBAT_ITEMS = [
    ['dmgMul', '공격력 배율', 0.5, 3.0, 0.1],
    ['fireMul', '연사력 배율', 0.5, 3.0, 0.1],
    ['critRate', '물감 팡! 확률(%)', 0, 100, 5],
    ['critMul', '물감 팡! 배율', 1.5, 4.0, 0.1],
    ['expMul', '경험치 획득 배율', 0.5, 4.0, 0.1],
    ['buSpdMul', '탄속 배율', 0.5, 2.5, 0.1],
    ['rangeMul', '자동 사거리 배율', 0.5, 2.0, 0.1]
  ];
  const DROP_ITEMS = [
    ['dropHeart', '하트(회복) 기본%', 0, 20, 0.1],
    ['dropMag', '자석 기본%', 0, 20, 0.1],
    ['dropBoost', '부스트 기본%', 0, 20, 0.1],
    ['dropBomb', '폭탄 기본%', 0, 20, 0.1]
  ];

  const LEVEL_ITEMS = [
    ['lvSpawnMul', '레벨당 젠 증가(%)', 0, 20, 1],
    ['lvHpMul', '레벨당 적 체력(%)', 0, 15, 1],
    ['stScaleMul', '스테이지 난이도 배율', 1.0, 2.0, 0.05],
    ['ambushCd', '전방 기습 주기(초)', 2.0, 15.0, 0.5],
    ['ambushCnt', '전방 기습 마릿수', 2, 15, 1],
    ['spawnDist', '화면 밖 리젠 여백', 50, 350, 10],
    ['baseAmmo', '기본 탄창 발수', 4, 20, 1],
    ['reloadSec', '기본 재장전(초)', 0.5, 3.0, 0.1]
  ];
  const inputs = {};
  const saveTune = () => localStorage.setItem('ABC_TUNE', JSON.stringify(TUNE));

  function buildSliders(box, items) {
    for (const it of items) {
      if (it[0] === 'grp') { box.appendChild(el('div', 'grp', it[1])); continue; }
      const [k, label, min, max, step] = it;
      const lb = el('label', '');
      const sp = el('span', '', `<i>${label}</i><b id="tv-${k}">${TUNE[k]}</b>`);
      const inp = el('input', ''); Object.assign(inp, { type: 'range', min, max, step, value: TUNE[k] });
      inp.addEventListener('input', () => { TUNE[k] = +inp.value; $('#tv-' + k).textContent = TUNE[k]; saveTune(); });
      inputs[k] = inp; lb.append(sp, inp); box.appendChild(lb);
    }
  }

  function makeAccordion(parent, title, fillFn) {
    const btn = el('button', 'acc-btn', `<span>${title}</span><i>▼</i>`);
    const body = el('div', 'acc-body');
    fillFn(body);
    btn.onclick = () => {
      const open = !body.classList.contains('open');
      body.classList.toggle('open', open);
      btn.classList.toggle('open', open);
      btn.querySelector('i').textContent = open ? '▲' : '▼';
    };
    parent.append(btn, body);
  }

  const pR = el('div', ''); pR.id = 'tune-panel';
  if (QS.has('test')) pR.classList.add('on');
  pR.innerHTML = '<h3>🛠 물리·카메라 <span style="font-size:10px;color:#8fe6b0">[자동저장]</span></h3>';
  buildSliders(pR, RIGHT_ITEMS);

  const pL = el('div', ''); pL.id = 'tune-left-panel';
  if (QS.has('test')) pL.classList.add('on');
  pL.innerHTML = '<h3>⚡ 배속 · 밸런스 폴더</h3>';

  const spdRow = el('div', 'spd-row');
  const spdBtns = [];
  for (const sp of [0.5, 1, 2, 4]) {
    const b = el('button', 'mini' + ((TUNE.gameSpd || 1) === sp ? ' act' : ''), `${sp}x`);
    b.onclick = () => {
      TUNE.gameSpd = sp; saveTune();
      spdBtns.forEach(x => x.classList.remove('act')); b.classList.add('act');
    };
    spdBtns.push(b); spdRow.appendChild(b);
  }
  pL.appendChild(spdRow);

  let bGod;
  makeAccordion(pL, '🎯 치트 · 무적', box => {
    const g = el('div', 'cheat-grid');
    const bBoss = el('button', 'mini', '👹 보스 소환');
    bBoss.onclick = () => { if (S && state === 'play' && !S.boss) { S.bossSpawned = false; S.t = Math.max(S.t, 999); } };
    const bBonus = el('button', 'mini', '✨ 보너스 소환');
    bBonus.onclick = () => { if (S && state === 'play') spawnBonus(bonusPick()); };
    const bLvl = el('button', 'mini', '🆙 레벨업');
    bLvl.onclick = () => { if (S && state === 'play') { S.pend++; openLevelUp(); } };
    const bNext = el('button', 'mini', '다음 구역 ▶');
    bNext.onclick = () => {
      if (S && state === 'play' && S.subStage < 5) {
        S.subStage++; S.t = 0; S.boss = null; S.bossShow = false; S.bossSpawned = false; S.bossWarn = 0; S.fever = 0; S.feverDone = false; S.feverClearT = 0; S.feverCombo = 0; S.feverFadeT = 0; 
        S.stageBannerT = 2.5; growDecals(S.subStage); sfx('lvl');
      }
    };
    bGod = el('button', 'mini' + (TUNE.godMode ? ' act' : ''), TUNE.godMode ? '🛡 무적 ON' : '🛡 무적 OFF');
    bGod.onclick = () => {
      TUNE.godMode = !TUNE.godMode; saveTune();
      bGod.classList.toggle('act', TUNE.godMode);
      bGod.textContent = TUNE.godMode ? '🛡 무적 ON' : '🛡 무적 OFF';
    };
    g.append(bBoss, bBonus, bLvl, bNext, bGod);
    box.appendChild(g);
  });

  makeAccordion(pL, '👾 몬스터 · 타격감', box => buildSliders(box, MONSTER_ITEMS));
  makeAccordion(pL, '🔫 화력 · 물감 팡!', box => buildSliders(box, COMBAT_ITEMS));
  makeAccordion(pL, '🎁 아이템 드롭률', box => buildSliders(box, DROP_ITEMS));
  makeAccordion(pL, '🌊 젠 · 레벨 난이도 곡선', box => buildSliders(box, LEVEL_ITEMS));

  makeAccordion(pL, '🔫 무기 · 합체 · 레벨 즉석 테스트', box => {
    const msg = el('div', ''); msg.style.cssText = 'font-size:10px;color:#ffd27a;min-height:26px;margin-bottom:4px;word-break:keep-all;';
    const live = () => !!S;
    let lastSay = 0; const say = t => { msg.textContent = t; lastSay = Date.now(); };
    const refresh = () => { if (!S) { msg.textContent = '전투를 시작하면 사용할 수 있어요'; return; } msg.textContent = `현재: ${weaponTitle()} (job:${S.job || '기본'} / evo:${S.evo || '없음'})`; };
    const selCss = 'width:100%;font-size:10px;padding:3px;margin:3px 0;background:#2b1f44;color:#fff;border:1px solid #7c64ad;border-radius:5px;font-family:inherit;';
    const preOf = () => !S ? '' : ({ shotgun: 'sg', rifle: 'rf', twin: 'tw', arrow: 'ar' })[S.job] || '';
    function setLv(id, lv) {   // 업그레이드 레벨 직접 세팅 (하트는 체력 반영)
      const u = UPG.find(x => x.id === id); if (!u) return;
      if (u.job && S.job !== u.job) { S.mainWpn = u.br ? 'brush' : 'gun'; S.job = u.job; S.evo = ''; }
      S.up[id] = clamp(lv | 0, 0, u.max);
  if (id === 'heart') {
    if (S.mode === 'forest') { S.fenceMax = (S.fenceMax || 1000) + 200; S.fenceHp = Math.min(S.fenceMax, (S.fenceHp || 0) + 250); }
    else { S.hpMax = Math.min(7 + atlHpBonus(), 3 + S.up.heart + (S.cafe === 'tea' ? 1 : 0) + atlHpBonus()); S.hp = Math.min(S.hpMax, S.hp + 1); }
    if (S.up.heart === 1) S.bandCd = 25;
  }
    }
    box.appendChild(msg);

    // 1) 주무기(총 / 붓) 및 전직 6종 즉시 전환
    const jobRow = el('div', 'cheat-grid');
    const evoSel = el('select', ''); evoSel.style.cssText = selCss;
    const fillEvo = () => {
      const pre = preOf(); evoSel.innerHTML = '';
      const o0 = document.createElement('option'); o0.value = ''; o0.textContent = '없음(기본)'; evoSel.appendChild(o0);
      if (pre) for (const [k, t] of Object.entries(JT()[pre])) { const o = document.createElement('option'); o.value = k; o.textContent = k + ' · ' + t; evoSel.appendChild(o); }
      evoSel.value = S && S.evo || '';
    };
    const JOB_BTNS = [
      ['gun', '', '💧 기본 권총'],
      ['gun', 'shotgun', '🫧 산탄 버블'],
      ['gun', 'rifle', '🎯 라이플 버블'],
      ['brush', '', '🖌️ 견습 붓'],
      ['brush', 'twin', '⚔️ 아크릴 쌍검붓'],
      ['brush', 'arrow', '🏹 프리즘 붓궁']
    ];
    for (const [wpn, job, label] of JOB_BTNS) {
      const b = el('button', 'mini', label);
      b.onclick = () => {
        if (!live()) { say('전투 중에만 사용할 수 있어요'); return; }
        S.mainWpn = wpn; S.job = job; S.evo = '';
        if (wpn === 'brush') { S.ammo = null; S.reload = 0; S.br.pull = 0; }
        else if (S.ammo == null) { S.ammo = atlAmmoMax(); S.reload = 0; }
        fillEvo(); refresh();
      };
      jobRow.appendChild(b);
    }
    box.appendChild(jobRow);

    // 2) 합체 진화 즉시 선택 (총 + 붓 모두 지원)
    box.appendChild(el('div', 'grp', '✨ 합체 진화 선택'));
    evoSel.onchange = () => {
      if (!live()) { say('전투 중에만 사용할 수 있어요'); evoSel.value = ''; return; }
      const pre = preOf(); if (!pre) { say('먼저 전직(산탄/라이플/쌍붓/붓활)을 선택하세요'); evoSel.value = ''; return; }
      const k = evoSel.value;
      if (k) {
        for (const c of k) S.up[pre + c] = Math.max(1, S.up[pre + c] | 0);
        if (pre === 'rf') { S.up.rfRate = Math.max(2, S.up.rfRate | 0); S.up.rfSpeed = Math.max(2, S.up.rfSpeed | 0); }
      }
      S.evo = k; refresh();
    };
    evoSel.onfocus = fillEvo; fillEvo(); box.appendChild(evoSel);

    // 3) 일괄 MAX
    const maxRow = el('div', 'cheat-grid');
    const bTree = el('button', 'mini', '✨ 현재 트리 전 파츠 MAX');
    bTree.onclick = () => {
      if (!live()) { say('전투 중에만 사용할 수 있어요'); return; }
      const pre = preOf(); if (!pre) { say('먼저 전직(산탄/라이플/쌍붓/붓활)을 선택하세요'); return; }
      for (const u of UPG) if (u.job === S.job) setLv(u.id, u.max);
      refresh(); syncOne();
    };
    const bSub = el('button', 'mini', '🎀 보조·서포트 전종 MAX');
    bSub.onclick = () => { if (!live()) { say('전투 중에만 사용할 수 있어요'); return; } for (const id of [...SUB_IDS, 'heart', 'boots', 'magnet', 'sun', 'music', 'expUp', 'flashlight', 'palette', 'macaron', 'cape']) setLv(id, 99); say('보조·서포트 전종 MAX!'); syncOne(); };
    const bClr = el('button', 'mini', '🧹 전부 Lv.0');
    bClr.onclick = () => { if (!live()) { say('전투 중에만 사용할 수 있어요'); return; } for (const u of UPG) if (!u.jobPick) S.up[u.id] = 0; S.evo = ''; fillEvo(); refresh(); syncOne(); };
    maxRow.append(bTree, bSub, bClr); box.appendChild(maxRow);

    // 4) 개별 업그레이드 정밀 조절
    box.appendChild(el('div', 'grp', '🎚 개별 업그레이드 Lv'));
    const idSel = el('select', ''); idSel.style.cssText = selCss;
    const fillIds = () => {   // UPG 는 파일 뒤쪽에서 재구성되므로 사용 시점에 채운다
      const list = UPG.filter(u => !u.jobPick); if (idSel.options.length === list.length && idSel.options[0] && idSel.options[0].value === list[0].id) return;
      const keep = idSel.value; idSel.innerHTML = '';
      for (const u of list) { const o = document.createElement('option'); o.value = u.id; o.textContent = `${u.id} · ${u.name}`; idSel.appendChild(o); }
      if (keep) idSel.value = keep;
    };
    const lvRow = el('div', ''); lvRow.style.cssText = 'display:flex;align-items:center;gap:4px;';
    const bMinus = el('button', 'mini', '−'), bPlus = el('button', 'mini', '+'), lvTxt = el('b', ''); lvTxt.style.cssText = 'min-width:56px;text-align:center;font-size:11px;color:#fff;';
    const sl = el('input', ''); Object.assign(sl, { type: 'range', min: 0, max: 5, step: 1, value: 0 }); sl.style.cssText = 'flex:1;min-width:0;accent-color:#ff7eb3;';
    const cur = () => UPG.find(x => x.id === idSel.value);
    function syncOne() { fillIds(); const u = cur(); if (!u) return; sl.max = u.max; const v = S ? (S.up[u.id] | 0) : 0; sl.value = v; lvTxt.textContent = `Lv.${v} / ${u.max}`; }
    const apply = v => { if (!live()) { say('전투 중에만 사용할 수 있어요'); syncOne(); return; } const u = cur(); setLv(u.id, v); syncOne(); refresh(); };
    sl.oninput = () => apply(+sl.value);
    bMinus.onclick = () => apply((S ? S.up[cur().id] | 0 : 0) - 1);
    bPlus.onclick = () => apply((S ? S.up[cur().id] | 0 : 0) + 1);
    idSel.onchange = syncOne; idSel.onfocus = syncOne;
    lvRow.append(bMinus, sl, bPlus); box.append(idSel, lvRow, lvTxt); lvTxt.style.display = 'block'; lvTxt.style.margin = '2px auto';
    syncOne();
    setInterval(() => { if (box.classList.contains('open')) { if (Date.now() - lastSay > 2500) refresh(); syncOne(); } }, 600);
  });

  const btns = el('div', 'tbtns');
  const rst = el('button', '', '초기화');
  rst.onclick = () => {
    Object.assign(TUNE, DEFAULT_TUNE);
    localStorage.removeItem('ABC_TUNE');
    for (const k in inputs) { inputs[k].value = TUNE[k]; $('#tv-' + k).textContent = TUNE[k]; }
    spdBtns.forEach(x => x.classList.toggle('act', x.textContent === '1x'));
    if (bGod) { bGod.classList.remove('act'); bGod.textContent = '🛡 무적 OFF'; }
  };
  const cp = el('button', '', '수치 복사');
  cp.onclick = () => { navigator.clipboard?.writeText(JSON.stringify(TUNE, null, 2)); cp.textContent = '복사됨!'; setTimeout(() => cp.textContent = '수치 복사', 1000); };
  const cl = el('button', '', '닫기(T)');
  cl.onclick = () => { pR.classList.remove('on'); pL.classList.remove('on'); };
  btns.append(rst, cp, cl); pR.appendChild(btns);

  pL.style.zIndex = '99'; pR.style.zIndex = '99';
  [pL, pR].forEach(p => ['pointerdown', 'mousedown', 'touchstart'].forEach(ev => p.addEventListener(ev, e => e.stopPropagation())));
  $('#ui').append(pL, pR);
  addEventListener('keydown', e => {
    if (e.key.toLowerCase() === 't') {
      const open = !pR.classList.contains('on');
      pR.classList.toggle('on', open);
      pL.classList.toggle('on', open);
    }
  });
})();

function renderTitle() {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
}
function renderLobby() {
  if (A.lobby && A.lobby.length) {
    const n = A.lobby.length, fps = M.lobbyFps || 6;
    const idx = Math.floor(T * fps) % n;
    cover(A.lobby[idx]);
    if ((OPT.clearedStage | 0) === 4 && (OPT.colorLv | 0) === 3 && A.lobbies && A.lobbies[4] && A.lobbies[4].length) {   /* 1-4 클리어: 3단계 + 풀컬러를 반반 블렌드 */
      const l4 = A.lobbies[4]; ctx.save(); ctx.globalAlpha = .5; cover(l4[Math.floor(T * fps) % l4.length]); ctx.restore();
    }
  }
  else {
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#ffe8f5'); g.addColorStop(1, '#fff8e2');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  drawLobbyChat(); drawTopHud();
}

function render() {
  ctx.setTransform(_curPx, 0, 0, _curPx, 0, 0); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1; ctx.textBaseline = 'alphabetic';

  ctx.clearRect(0, 0, W, H);
  if (state === 'title') renderTitle(); else if (state === 'lobby') renderLobby(); else if (state === 'island') renderIsland(); else if (S) renderPlay();
  hudHit(state === 'lobby' || state === 'island');
}

/* ================================================================
 * 10. [추가] 동물섬 오픈월드 (state = 'island')  — 포켓몬풍 2D 탑다운 마을
 *     에셋: img/pixel/Island/ (진입 시 비동기 로드, 로딩 중에도 기본 지형으로 즉시 이동 가능)
 * ================================================================ */
let ISL_TS = 48, ISL_N = 50, ISL_SIZE = ISL_TS * ISL_N;           // 2400 x 2400 px (island_map.json 에서 덮어씀)
const ISL_CX = 1200, ISL_CY = 1200;
const ISL_CH = 48;                                                // 토낑이·동료 캐릭터 높이(px)
const ISL_DAY = 180;                                              // 낮밤 한 바퀴(초)
const ISL_COL = ['#ff5a5a', '#ff9a3c', '#ffe14d', '#5fd36b', '#4aa8ff', '#4a4fc4', '#a85bd6'];
const ISL_PAINT = ['red', 'orange', 'yellow', 'green', 'blue', 'indigo', 'violet'];
const ISL = { loading: false, built: false, A: { house: {}, yard: {}, tile: [], t1: {}, t2: {}, obj: {}, prop: null, ch: {} },
  ground: [], deco: [], mw: 50, mh: 50, G: {}, gpath: {}, imgP: {}, yardP: {}, houses: [], doors: [], spawn: {}, clouds: [], cloverSites: [], rawSize: {}, mapText: '', solids: [], objs: [], spots: [], npcs: [], fauna: [], toasts: [],
  px: ISL_CX, py: 1215, dir: 's', moving: false, walkT: 0, run: false, fx: [], dustT: 0, cam: { x: 0, y: 0 }, clock: 0, dark: 0, doorCd: 0, fish: null,
  chat: null, act: null, catchIcon: null, fishTry: 0, fourPos: null, fourCd: 0 };

/* ---- 에셋 로더: 밝은 초록 크로마키 + 시트 3px 안쪽 크롭 ---- */
function islKey(c, strong) {   // r<95 && g>195 && b<95 → 투명 / strong(objects/clean): r<115 && g>175 && b<115 + 모서리 배경색과의 색상 거리 < 95 도 투명
  const x = c.getContext('2d', { willReadFrequently: true }), id = x.getImageData(0, 0, c.width, c.height), d = id.data;
  for (let o = 0; o < d.length; o += 4) if (d[o] < 95 && d[o + 1] > 195 && d[o + 2] < 95) d[o + 3] = 0;
  if (strong) {
    const w = c.width, h = c.height, bgs = [];
    for (const [px, py] of [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]]) {
      const o = (py * w + px) * 4, r = d[o], g = d[o + 1], b = d[o + 2];
      if (d[o + 3] && g > 140 && g - r > 40 && g - b > 40) bgs.push([r, g, b]);   // 초록 계열 모서리만 배경색으로 인정 (그림 속 색 보호)
    }
    for (let o = 0; o < d.length; o += 4) {
      if (!d[o + 3]) continue; const r = d[o], g = d[o + 1], b = d[o + 2];
      if (r < 115 && g > 175 && b < 115) { d[o + 3] = 0; continue; }
      for (const q of bgs) if (Math.hypot(r - q[0], g - q[1], b - q[2]) < 95) { d[o + 3] = 0; break; }
    }
    // 테두리(투명 픽셀과 맞닿은 불투명 픽셀) 3겹: 남은 연두색 잔여 픽셀 제거 (g>150 && g>r+35 && g>b+35) — 안쪽 초록 잎은 보호
    for (let pass = 0; pass < 3; pass++) {
      const kill = [];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const o = (y * w + x) * 4; if (!d[o + 3]) continue; const r = d[o], g = d[o + 1], b = d[o + 2];
        if (!(g > 150 && g > r + 35 && g > b + 35)) continue;
        if (x === 0 || y === 0 || x === w - 1 || y === h - 1 || !d[o - 1] || !d[o + 7] || !d[o - w * 4 + 3] || !d[o + w * 4 + 3]) kill.push(o);
      }
      if (!kill.length) break; for (const o of kill) d[o + 3] = 0;
    }
  }
  x.putImageData(id, 0, 0); return c;
}
/* 시트를 칸으로 자를 때 옆 칸 캐릭터의 꼬리·날개 조각이 딸려 들어오는 문제 방지:
   칸의 좌우(위아래) 가장자리에 닿아 있으면서 가장 큰 덩어리보다 훨씬 작은 조각은 지운다 */
function cellClean(c, corner) {
  const w = c.width, h = c.height, x = c.getContext('2d', { willReadFrequently: true }), id = x.getImageData(0, 0, w, h), d = id.data;
  const lab = new Int32Array(w * h), area = [0], edge = [0]; let n = 0;
  for (let i = 0; i < w * h; i++) {
    if (lab[i] || d[i * 4 + 3] <= 12) continue;
    n++; let a = 0, ed = 0; const st = [i]; lab[i] = n;
    while (st.length) {
      const k = st.pop(); a++; const px = k % w, py = (k / w) | 0;
      if (px === 0 || px === w - 1 || py === 0 || py === h - 1) ed = 1;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = px + dx, ny = py + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const q = ny * w + nx; if (!lab[q] && d[q * 4 + 3] > 12) { lab[q] = n; st.push(q); }
      }
    }
    area.push(a); edge.push(ed);
  }
  if (n < 2 && !corner) return c;
  let big = 0; for (let i = 1; i <= n; i++) if (area[i] > big) big = area[i];
  let cut = 0;
  let cx = null, cy = null;
  if (corner) {   /* 시트 우측 하단 작은 워터마크: 중심이 우하단 22%x20% 영역에 있고 본체의 4% 미만인 조각 제거 */
    cx = new Float64Array(n + 1); cy = new Float64Array(n + 1);
    for (let i = 0; i < w * h; i++) { const l = lab[i]; if (l) { cx[l] += i % w; cy[l] += (i / w) | 0; } }
  }
  for (let i = 0; i < w * h; i++) {
    const l = lab[i]; if (!l) continue;
    const wm = cx && area[l] < big * .04 && cx[l] / area[l] > w * .78 && cy[l] / area[l] > h * .80;
    if ((edge[l] && area[l] < big * .25) || wm) { d[i * 4 + 3] = 0; cut++; }
  }
  if (cut) x.putImageData(id, 0, 0); return c;
}
function islTrim(c) {   // 투명 여백 제거 (발 기준 정렬을 정확히)
  const w = c.width, h = c.height, d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 12) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0 || (x0 === 0 && y0 === 0 && x1 === w - 1 && y1 === h - 1)) return c;
  const t = cnv(x1 - x0 + 1, y1 - y0 + 1); t.getContext('2d').drawImage(c, x0, y0, t.width, t.height, 0, 0, t.width, t.height); return t;
}
async function islLoad(path, o) {   // o: { trim, edge }  edge = 외곽 N px 안쪽 크롭(초록 테두리 제거)
  o = o || {};
  const i = await loadImg(BASE + 'Island/' + path);
  if (!i) { LOG.miss.push('Island/' + path); return null; }
  LOG.ok.push('Island/' + path);
  let c = fromImg(i), e = o.edge | 0;
  if (e > 0 && c.width > e * 4 && c.height > e * 4) { const t = cnv(c.width - e * 2, c.height - e * 2); t.getContext('2d').drawImage(c, e, e, t.width, t.height, 0, 0, t.width, t.height); c = t; }
  c = islKey(c, o.strong); return o.trim ? islTrim(c) : c;
}
// 지형 타일: 네온 그린 → 투명, 그릴 때 원본의 안쪽 8% 만 잘라서(격자선 0px) 이어 붙인다
function islTile(c, x, y) { ctx.drawImage(c, c.width * .08, c.height * .08, c.width * .84, c.height * .84, x, y, ISL_TS, ISL_TS); }
const ISL_D5 = ['s', 'se', 'e', 'ne', 'n'];
// objects/clean/ 개별 PNG (스크린샷 파일명 → 키)
const ISL_OBJFILE = { fountain: '075341', carrotField: '075346', appleTree: '075350', cherryTree: '075352', gemCave: '075358', lamp: '075401', appleBasket: '075404', clover3: '075406', clover4: '075409',
  flowerbed: '075411', cloudW: '075416', cloudB: '075418', pier: '075421', sapphire: '075423', amethyst: '075425', carrotBox: '075429', picnic: '075433', mailbox: '075437', bench: '075440', sign: '075443',
  windmill: '075451', snowPine: '075453', palm: '075456', well: '075458', roseBed: '075505', lavender: '075507', picnicTable: '075510', barrel: '075512', parasol: '075514', rodStand: '075516',
  campfire: '075523', mushroom: '075530', boat: '075533', shell: '075538' };
const ISL_HOUSES = [   // 서로 250px 이상 떨어뜨려 배치 (광장 자갈길 바깥쪽)
  { id: 'tokking', x: 1040, y: 650, w: 150, two: 1, prop: 'carrotBox' }, { id: 'tiger', x: 1360, y: 650, w: 150, two: 1, prop: 'snowPine' },
  { id: 'cat', x: 1760, y: 690, w: 124, two: 1 }, { id: 'cafe', x: 1520, y: 930, w: 134, shop: 1 },
  { id: 'fox', x: 2080, y: 830, w: 124, two: 1 }, { id: 'parrot', x: 680, y: 690, w: 124, two: 1 },
  { id: 'giraffe', x: 340, y: 830, w: 124, two: 1 }, { id: 'atelier', x: 700, y: 1000, w: 134, shop: 1 },
  { id: 'frog', x: 330, y: 1450, w: 112 }, { id: 'sheep', x: 640, y: 1500, w: 112 }, { id: 'owl', x: 500, y: 1700, w: 112 }, { id: 'bear', x: 900, y: 1600, w: 112 },
  { id: 'seed', x: 1480, y: 1600, w: 124, shop: 1 }, { id: 'panda', x: 1760, y: 1500, w: 112 }, { id: 'penguin', x: 2060, y: 1640, w: 112 }
];
const ISL_FRIENDS = ['cat', 'fox', 'parrot', 'giraffe', 'tiger'];
async function loadIslandAssets() {
  if (ISL.loading) return; ISL.loading = true; const I = ISL.A, jobs = [];
  I.prop = I.obj;   // 소품도 objects/clean/ 개별 파일 → 같은 사전에 담는다
  const J = (p, o, cb) => jobs.push(islLoad(p, o).then(c => { if (c) cb(c); }).catch(() => { }));
  const TR = { trim: true };
  // 집·지형·오브젝트 PNG 는 island_map.json 의 타일셋에서 불러온다 (islMapImages)
  J('objects/star_catch.png', { trim: true, edge: 4, strong: true }, c => I.star = c);
  const D5 = (key, fmt) => { I.ch[key] = {}; ISL_D5.forEach(d => J('npcs/' + fmt.replace('{d}', d), TR, c => I.ch[key][d] = c)); };
  D5('tokking', 'tokking_sheet/tokking_{d}.png');
  for (const o of ['carrot', 'sailor']) { I.ch[o] = {}; ISL_D5.forEach((d, i) => J('npcs/tokking_sheet/tokking_outfits/tokking_outfit_' + o + (i + 1) + '.png', TR, c => I.ch[o][d] = c)); }
  for (const f of ISL_FRIENDS.concat(ISL_EXTRA)) D5(f, f + '_sheet/' + f + '_{d}.png');
  D5('birdWalk', 'bird_sheet/bird_walk_{d}.png'); D5('birdFly', 'bird_sheet/bird_fly_{d}.png');
  D5('dolphin', 'dolphin_sheet/dolphin_fin_{d}.png');
  I.dolphinJump = []; for (let i = 1; i <= 5; i++) J('npcs/dolphin_sheet/dolphin_jump' + i + '.png', TR, c => I.dolphinJump[i - 1] = c);
  D5('whiteDuck', 'duck_sheet/white_duck_{d}.png'); D5('yellowDuck', 'duck_sheet/yellow_duck_{d}.png');
  D5('squirrel', 'squirrel_sheet/squirrel_walk_{d}.png'); D5('squirrelEat', 'squirrel_sheet/squirrel_eat_{d}.png');
  D5('turtle', 'turtle_sheet/turtle_{d}.png');
  I.fly = {}; for (const n of ['bee_s1', 'bee_s2', 'bee_e1', 'bee_e2', 'butterfly_pink1', 'butterfly_pink2', 'butterfly_blue1', 'butterfly_blue2']) J('npcs/butterfly_bee_sheet/' + n + '.png', TR, c => I.fly[n] = c);
  await Promise.all(jobs); ISL.ready = true;
}

/* ---- 저장 필드 / 텍스트 ---- */
function islSave() {
  const s = ABC_SAVE;
  if (!s.islandPaint || typeof s.islandPaint !== 'object') s.islandPaint = {};
  for (const k of ISL_PAINT) s.islandPaint[k] = Math.max(0, Math.floor(+s.islandPaint[k] || 0));
  s.fourLeafClover = Math.max(0, Math.floor(+s.fourLeafClover || 0));
  s.islandOutfit = clamp(Math.floor(+s.islandOutfit || 0), 0, 2);
  return s;
}
const IT = () => (L().isl || I18N.ko.isl);
function islToast(text, color, x, y) { ISL.toasts.push({ text, color: color || '#fff', x: x == null ? ISL.px : x, y: y == null ? ISL.py - 46 : y, t: 0 }); }
function islPaint(k, n = 1, sx, sy) {
  const s = islSave(), i = ISL_PAINT.indexOf(k); s.islandPaint[k] += n; s.paint += n * 2; markSave(); sfx('pick'); vib(20);
  islToast(IT().getPaint(IT().paint[i]), ISL_COL[i], sx, sy);
}

/* ============ Tiled 맵 (img/pixel/Island/island_map.json) ============
   Ground / Deco = 타일 레이어(gid), Objects = 오브젝트 레이어(건물·소품·상호작용), Collision = 충돌 사각형.
   타일셋 A(firstgid 1): id 0~19 = tiles/clean/piece_행_열(행*5+열) · 20 돌계단 · 21 바다 · 22 파도 경계 · 23 흙
   타일셋 B(firstgid 101): objects/clean 소품 34종 · 타일셋 C(firstgid 201): houses 15채
   Ground id: 0 잔디 1 꽃 2 클로버 3 모래 4 광장 5 가로길 6 세로길 7 십자길 8 곡선길 9 벽돌 10 옛바다 11 연못 12 해변 13 밤하늘 14 절벽 15 가로다리 16 세로다리 17 가로울타리 18 세로울타리 19 디딤돌 20 돌계단 21 바다 22 파도경계 23 흙 */
const ISL_FALL = ['#9ad66b', '#a6dd7a', '#8fcf63', '#f1dfa8', '#f6dcee', '#dcc7a3', '#dcc7a3', '#dcc7a3', '#dcc7a3', '#e9bda4', '#5bb4e8', '#7cc8f0', '#f6e6b4', '#223060', '#8a7a68', '#b98a58', '#b98a58', '#b98a58', '#b98a58', '#8fb8d8', '#b9a8c8', '#5bb4e8', '#f6e6b4', '#9a6a3c'];
const ISL_TILEPATH = (() => { const a = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) a.push('tiles/clean/piece_' + r + '_' + c + '.png'); a.push('tiles/clean2/piece_2_4.png', 'tiles/clean2/piece_3_4.png', 'tiles/clean2/piece_0_1.png', 'tiles/clean1/piece_4_0.png'); return a; })();
const ISL_OBJKEYS = Object.keys(ISL_OBJFILE);
const ISL_OBJPATH = k => 'objects/clean/스크린샷 2026-12-20 ' + ISL_OBJFILE[k] + '.png';
const ISL_HPATH = h => 'houses/' + (h.shop ? 'shop_' : 'house_') + h.id + '.png';
const ISL_ASPECT = { appleTree: .9, cherryTree: .9, snowPine: .6, palm: .7, lamp: .35, windmill: .8, gemCave: 1.1, bench: 1.2, mailbox: .6, rodStand: .7, picnicTable: 1.2, picnic: 1.2, well: .9, boat: 1.4, parasol: .9, cloudW: 1.6, cloudB: 1.6, flowerbed: 1.2, roseBed: 1.2, lavender: 1.2, sign: .8, campfire: .9, barrel: .8, carrotBox: 1, appleBasket: 1, mushroom: .9, shell: 1 };
const ISL_ACT = { gather_red: 'apple', gather_orange: 'carrot', gather_green: 'clover', gather_blue: 'cloudFish', gather_yellow: 'starFish', cave_coming_soon: 'cave', wardrobe: 'mail', open_atelier: 'atelier' };
const ISL_ACTLABEL = { cloudFish: 'fish', starFish: 'fish', cave: 'cave', mail: 'mail', atelier: 'atelier' };
function islSeed(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// 현재 코드에 박혀 있던 좌표로 만든 기본 맵 (island_map.json 의 원본). 파일을 못 읽으면 이 맵으로 실행한다.
function islDefaultMap() {
  const N = 50, TS = 48, rng = islSeed(20241), rs = ISL.rawSize || {};
  const G = new Array(N * N).fill(0), D = new Array(N * N).fill(-1);
  const sg = (x, y, v) => { if (x >= 0 && y >= 0 && x < N && y < N) G[y * N + x] = v; }, sd = (x, y, v) => { if (x >= 0 && y >= 0 && x < N && y < N) D[y * N + x] = v; };
  for (let i = 0; i < N * N; i++) { const r = rng(); G[i] = r < .06 ? 1 : r < .11 ? 2 : 0; }
  for (let y = 2; y <= 36; y++) if (y < 6 || y > 7) for (const x of [24, 25]) sg(x, y, 6);                         // 남북 자갈길 (절벽 구간은 계단)
  for (let x = 4; x <= 41; x++) for (const y of [24, 25]) sg(x, y, (x === 24 || x === 25) ? 7 : 5);               // 동서 자갈길
  for (let k = 18; k <= 31; k++) for (const [x, y, v] of [[k, 18, 5], [k, 31, 5], [18, k, 6], [31, k, 6]]) { const t = G[y * N + x]; sg(x, y, (t === 5 || t === 6 || t === 7) && t !== v ? 7 : v); }   // 광장 둘레 링
  for (const [x, y] of [[18, 18], [31, 18], [18, 31], [31, 31]]) sg(x, y, 7);
  for (let y = 21; y <= 28; y++) for (let x = 21; x <= 28; x++) sg(x, y, ((x + y) & 1) ? 9 : 4);                   // 중앙 모자이크 광장
  for (let y = 16; y <= 34; y++) for (let x = 30; x <= 42; x++) {                                                 // 연못(타원) + 나무 징검다리
    const dx = ((x + .5) * TS - 1680) / 141, dy = ((y + .5) * TS - 1200) / 166;
    if (dx * dx + dy * dy < 1) { sg(x, y, 11); if (y === 24 || y === 25) sd(x, y, 19); }
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {                                                       // 바다·해변·절벽
    if (x < 2 || y < 2 || x >= N - 2 || y >= N - 2) sg(x, y, 21);
    else if (y >= 40) sg(x, y, 21);
    else if (y === 39) sg(x, y, 22);
    else if (y >= 37) sg(x, y, 3);
    else if ((y === 6 || y === 7) && x >= 4 && x <= N - 5) sg(x, y, (x === 24 || x === 25) ? 20 : 14);
  }
  for (let y = 37; y <= 43; y++) for (const x of [24, 25]) sd(x, y, 16);                                         // 나무 낚시 부두
  for (let y = 16; y <= 24; y++) for (let x = 3; x <= 9; x++) if (G[y * N + x] < 3 && rng() < .5) sg(x, y, 1);   // 구름 언덕 꽃밭

  let nid = 1; const OBJ = [], COL = [];
  const tp = v => typeof v === 'boolean' ? 'bool' : typeof v === 'number' ? (Number.isInteger(v) ? 'int' : 'float') : 'string';
  const PR = o => Object.keys(o || {}).map(n => ({ name: n, type: tp(o[n]), value: o[n] }));
  const og = k => 101 + ISL_OBJKEYS.indexOf(k);
  const rsz = p => rs[p] || [256, 256];
  const tobj = (name, type, k, x, y, h, props) => {   // x = 가운데, y = 발(바닥) · Tiled 타일 오브젝트는 (왼쪽, 아래) 기준
    const sz = rsz(ISL_OBJPATH(k)), w = Math.round(h * (rs[ISL_OBJPATH(k)] ? sz[0] / sz[1] : (ISL_ASPECT[k] || 1)));
    OBJ.push({ id: nid++, name, type, class: type, gid: og(k), x: Math.round(x - w / 2), y: Math.round(y), width: w, height: h, rotation: 0, visible: true, properties: PR(props) });
  };
  const pt = (name, type, x, y, props) => OBJ.push({ id: nid++, name, type, class: type, x, y, width: 0, height: 0, point: true, rotation: 0, visible: true, properties: PR(props) });
  const rect = (name, type, x, y, w, h, props, list) => (list || OBJ).push({ id: nid++, name, type, class: type, x: Math.round(x), y: Math.round(y), width: Math.round(w), height: Math.round(h), rotation: 0, visible: true, properties: PR(props) });
  const solid = (name, x, y, w, h) => rect(name, 'solid', x, y, w, h, null, COL);
  const dec = (k, x, y, h, props) => tobj(k, 'deco', k, x, y, h, props);

  // 집 15채 (앞마당 가로 3칸 x 세로 2칸이 칸에 딱 맞도록 격자에 맞춘다)
  const yardProps = ['flowerbed', 'roseBed', 'lavender', 'barrel', 'mushroom'];
  const HS = ISL_HOUSES.map(h => { const x0 = Math.round((h.x - 72) / TS) * TS; return Object.assign({}, h, { x0, x: x0 + 72, y: Math.round(h.y / TS) * TS }); });
  HS.forEach((h, hi) => {
    const hw = h.w; ISL.rawSize = rs;
    OBJ.push({ id: nid++, name: h.id, type: 'house', class: 'house', gid: 201 + hi, x: Math.round(h.x - hw / 2), y: h.y, width: hw, height: hw, rotation: 0, visible: true, properties: PR({ id: h.id, yard: true, shop: !!h.shop, two: !!h.two }) });
    solid('wall_' + h.id, h.x - hw * .42, h.y - 34, hw * .84, 34);
    solid('fence_' + h.id + '_L', h.x0, h.y + 2 * TS + 14, TS, 14); solid('fence_' + h.id + '_R', h.x0 + 2 * TS, h.y + 2 * TS + 14, TS, 14);
    sd(h.x0 / TS, h.y / TS + 2, 17); sd(h.x0 / TS + 2, h.y / TS + 2, 17);                                         // 정문 한 칸만 비운 흰 울타리
    dec(h.prop || yardProps[hi % yardProps.length], h.x0 - 20, h.y + 44, 34); dec(yardProps[(hi + 2) % yardProps.length], h.x0 + 3 * TS + 20, h.y + 44, 34);
  });
  const tk = HS[0];
  rect('tokking_door', 'trigger', tk.x - 24, tk.y + 4, 48, 24, { action: 'enter_lobby' });
  { const at = HS.find(h => h.id === 'atelier'); rect('atelier_door', 'trigger', at.x - 24, at.y + 4, 48, 44, { action: 'open_atelier', mode: 'button', label: 'atelier', radius: 64 }); }
  pt('home', 'spawn', tk.x, tk.y + 46); pt('start', 'spawn', 1200, 1322);
  // 중앙 공원
  dec('fountain', 1200, 1244, 104); solid('fountain', 1160, 1214, 80, 30);
  for (const [x, y] of [[1021, 1026], [1379, 1026], [1021, 1381], [1379, 1381], [1146, 1790], [1254, 1790], [1130, 800], [1270, 520], [800, 1186], [1600, 1186], [1110, 735], [1290, 735], [900, 1560], [1480, 1560]]) { dec('lamp', x, y, 46, { light: true }); solid('lamp', x - 5, y - 6, 10, 6); }
  for (const [x, y] of [[1106, 1036], [1294, 1036], [1106, 1386], [1294, 1386]]) dec('bench', x, y, 26);
  dec('sign', 1166, 1440, 40); dec('picnic', 1480, 1060, 40, { flat: true });
  for (const [x, y] of [[1156, 1096], [1246, 1306], [1306, 1096], [1096, 1311]]) dec('flowerbed', x, y, 26, { flat: true });
  for (const [x, y] of [[956, 976], [1446, 976], [956, 1436], [1446, 1436], [820, 1250], [560, 900], [1000, 520], [1480, 540]]) { dec('cherryTree', x, y, 78); solid('trunk', x - 8, y - 8, 16, 8); }
  // 북쪽: 우편함(옷장) / 당근 텃밭(주황) / 눈꽃 소나무 / 장미·라벤더
  tobj('mailbox', 'mailbox', 'mailbox', 1130, 706, 34, { action: 'wardrobe', mode: 'button', label: 'mail', radius: 44, oy: 20 }); solid('mailbox', 1124, 700, 12, 6);
  dec('snowPine', 1480, 700, 84); solid('trunk', 1472, 692, 16, 8); dec('snowPine', 1470, 590, 84); solid('trunk', 1462, 582, 16, 8);
  dec('roseBed', 1110, 780, 28, { flat: true }); dec('lavender', 1290, 780, 28, { flat: true });
  for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) tobj('carrot_plot', 'carrot_plot', 'carrotField', 876 + c * 44, 700 + r * 44, 36, { action: 'gather_orange', mode: 'auto', radius: 26, oy: -4, flat: true, soil: true });
  // 동쪽: 사과 과수원(빨강) + 풍차 + 바구니
  for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) { const x = 1960 + c * 76 + r * 30, y = 1090 + r * 300; tobj('apple_tree', 'apple_tree', 'appleTree', x, y, 72, { action: 'gather_red', mode: 'auto', radius: 38, oy: 6, soil: true }); solid('trunk', x - 8, y - 8, 16, 8); }
  dec('windmill', 2190, 1520, 120); solid('windmill', 2160, 1490, 60, 30); dec('appleBasket', 1930, 1180, 30); dec('appleBasket', 2250, 1420, 30); dec('barrel', 1900, 1090, 28);
  // 서쪽: 구름 낚시터(파랑) + 캠프
  tobj('cloud_rod', 'fishing_spot', 'rodStand', 330, 1270, 44, { action: 'gather_blue', mode: 'button', label: 'fish', radius: 56, oy: 22 });
  dec('campfire', 560, 1260, 34); dec('mushroom', 480, 1180, 18); dec('mushroom', 440, 1370, 18); dec('picnicTable', 760, 1280, 40); dec('well', 830, 1120, 56); solid('well', 808, 1100, 44, 20);
  // 남쪽: 모래사장 + 바다 + 부두 낚시(노랑, 밤)
  tobj('star_rod', 'fishing_spot', 'rodStand', 1230, 2040, 44, { action: 'gather_yellow', mode: 'button', label: 'fish', radius: 62, ox: -30, oy: -10, night_only: true });
  for (const [x, y] of [[900, 1790], [1560, 1790], [1800, 1800], [600, 1800]]) { dec('palm', x, y, 80); solid('trunk', x - 6, y - 6, 12, 6); }
  dec('parasol', 1330, 1830, 60); dec('boat', 1750, 1990, 40); dec('shell', 1250, 1840, 14); dec('shell', 980, 1850, 14); dec('shell', 1500, 1860, 14);
  // 북쪽 언덕: 보석 동굴
  tobj('gem_cave', 'gem_cave', 'gemCave', 1200, 250, 112, { action: 'cave_coming_soon', mode: 'button', label: 'cave', radius: 64, oy: 32 }); solid('gem_cave', 1150, 218, 100, 32);
  dec('sapphire', 1104, 252, 22); dec('amethyst', 1296, 252, 22);
  // 세잎클로버 16곳 (초록 물감 · 네잎클로버는 이 중 한 곳에서 반짝)
  const hit = (x, y) => COL.some(c => x + 6 > c.x && x - 6 < c.x + c.width && y + 4 > c.y && y - 4 < c.y + c.height);
  for (let i = 0, n = 0; i < 800 && n < 16; i++) {
    const a = rng() * TAU, d = 330 + rng() * 380, x = Math.round(1200 + Math.cos(a) * d), y = Math.round(1200 + Math.sin(a) * d);
    const g = G[Math.floor(y / TS) * N + Math.floor(x / TS)]; if (g > 2 || D[Math.floor(y / TS) * N + Math.floor(x / TS)] >= 0) continue; if (hit(x, y)) continue;
    if (HS.some(h => (Math.abs(h.x - x) < h.w * .7 + 40 && y > h.y - 110 && y < h.y + 110) || (x > h.x0 - 30 && x < h.x0 + 174 && y > h.y - 10 && y < h.y + 160))) continue;
    if (Math.abs(x - 1200) < 100 || Math.abs(y - 1200) < 100) continue;
    tobj('clover', 'clover', 'clover3', x, y, 16, { action: 'gather_green', mode: 'auto', radius: 24 }); n++;
  }
  // 구름 (낚시터 상공)
  [[190, 946, 'cloudW'], [300, 1006, 'cloudB'], [170, 1126, 'cloudW'], [420, 1196, 'cloudB'], [270, 1306, 'cloudW'], [390, 896, 'cloudW']].forEach(([x, y, k], i) => tobj('cloud' + (i + 1), 'cloud', k, x, y, 40));
  // 동료 산책 시작점
  [[1110, 1280, 'cat'], [1290, 1280, 'fox'], [1200, 1110, 'parrot'], [1330, 1170, 'giraffe'], [1070, 1160, 'tiger']].forEach(([x, y, f]) => pt(f + '_home', 'npc_home', x, y, { friend: f }));
  // 물가·절벽 충돌 사각형 (Ground 에서 계산 · 부두/징검다리 칸은 비움)
  const runs = (pred, name) => {
    let open = {};
    for (let y = 0; y <= N; y++) {
      const nowOpen = {};
      if (y < N) for (let x = 0; x < N;) { if (!pred(x, y)) { x++; continue; } let x1 = x; while (x1 + 1 < N && pred(x1 + 1, y)) x1++; const key = x + '-' + x1; nowOpen[key] = open[key] || { x, x1, y0: y }; x = x1 + 1; }
      for (const k in open) if (!nowOpen[k]) { const o = open[k]; rect(name, name, o.x * TS, o.y0 * TS, (o.x1 - o.x + 1) * TS, (y - o.y0) * TS, null, COL); }
      open = nowOpen;
    }
  };
  const free = (x, y) => { const d = D[y * N + x]; return d === 15 || d === 16 || d === 19; };
  runs((x, y) => { const g = G[y * N + x]; return (g === 10 || g === 11 || g === 21) && !free(x, y); }, 'water');
  runs((x, y) => G[y * N + x] === 14, 'cliff');

  const tiles = (first, paths) => paths.map((p, i) => ({ id: i, image: p, imagewidth: (rs[p] || [256, 256])[0], imageheight: (rs[p] || [256, 256])[1] }));
  const ts = (first, name, paths) => ({ firstgid: first, name, columns: 0, tilecount: paths.length, tilewidth: 256, tileheight: 256, margin: 0, spacing: 0, tilerendersize: 'grid', fillmode: 'stretch', grid: { orientation: 'orthogonal', width: 1, height: 1 }, tiles: tiles(first, paths) });
  const tl = (id, name, data) => ({ id, name, type: 'tilelayer', x: 0, y: 0, width: N, height: N, opacity: 1, visible: true, data });
  const og2 = (id, name, objects) => ({ id, name, type: 'objectgroup', draworder: 'topdown', x: 0, y: 0, opacity: 1, visible: true, objects });
  return {
    compressionlevel: -1, height: N, width: N, tilewidth: TS, tileheight: TS, infinite: false, orientation: 'orthogonal', renderorder: 'right-down', type: 'map', version: '1.10', tiledversion: '1.10.2',
    nextlayerid: 5, nextobjectid: nid,
    tilesets: [ts(1, 'island_tiles', ISL_TILEPATH), ts(101, 'island_objects', ISL_OBJKEYS.map(ISL_OBJPATH)), ts(201, 'island_houses', ISL_HOUSES.map(ISL_HPATH))],
    layers: [tl(1, 'Ground', G.map(v => v + 1)), tl(2, 'Deco', D.map(v => v + 1)), og2(3, 'Objects', OBJ), og2(4, 'Collision', COL)]
  };
}
async function islLoadMap() {
  try {   // 1순위: Tiled 로 완성한 새 마을 (배경 PNG + Collision/Objects)
    const r = await fetch(BASE + 'Island/map/new_map1.tmj?v=' + Date.now(), { cache: 'no-store' });
    if (r.ok) { const m = await r.json(); if (m && m.layers) { m.__tmj = true; LOG.ok.push('Island/map/new_map1.tmj'); return m; } }
  } catch (e) { }
  LOG.miss.push('Island/map/new_map1.tmj → 이전 island_map.json 으로 실행');
  try {
    const r = await fetch(BASE + 'Island/island_map.json?v=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status); const m = await r.json(); if (!m || !m.layers) throw new Error('bad map');
    LOG.ok.push('Island/island_map.json'); return m;
  } catch (e) { LOG.miss.push('Island/island_map.json → 내장 기본 맵으로 실행'); return islDefaultMap(); }
}
const islProps = o => { const p = {}, a = o.properties; if (Array.isArray(a)) for (const q of a) p[q.name] = q.value; else if (a && typeof a === 'object') Object.assign(p, a); return p; };
// 타일셋의 PNG 를 불러온다 (이미 읽은 파일은 재사용). tiles/ = 그대로, objects/ = 초록 제거+여백 제거, houses/ = 여백 제거
function islMapImages(map) {
  const I = ISL.A, jobs = [];
  for (const t of (map.tilesets || [])) for (const tt of (t.tiles || [])) {
    if (!tt.image) continue; const gid = t.firstgid + tt.id, p = tt.image.replace(/\\/g, '/').replace(/^\.\//, ''); ISL.gpath[gid] = p;
    if (!ISL.imgP[p]) ISL.imgP[p] = islLoad(p, /^objects\//.test(p) ? { trim: true, edge: 4, strong: true } : /^houses\//.test(p) ? { trim: true } : null).then(c => {
      if (!c) return null;
      const d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data; let tr = false; for (let o = 3; o < d.length; o += 16) if (d[o] < 200) { tr = true; break; } c._tr = tr;
      let m; if ((m = /^tiles\/(clean|clean1|clean2)\/piece_(\d+)_(\d+)\.png$/.exec(p))) { if (m[1] === 'clean') I.tile[m[2] * 5 + +m[3]] = c; else (m[1] === 'clean1' ? I.t1 : I.t2)[m[2] + '_' + m[3]] = c; }
      for (const k of ISL_OBJKEYS) if (p.endsWith(ISL_OBJFILE[k] + '.png')) I.obj[k] = c;
      return c;
    }).catch(() => null);
    jobs.push(ISL.imgP[p].then(c => { if (c) ISL.G[gid] = c; }));
  }
  return Promise.all(jobs);
}
function islEnsureYard(h) {
  if (ISL.yardP[h.id]) return;
  ISL.yardP[h.id] = (async () => {
    const f = (h.shop ? 'shop_' : 'house_') + h.id, dir = h.shop ? 'shop tiles/' : 'house tiles/', alt = h.shop ? 'house tiles/' : 'shop tiles/', floor = [];
    for (const n of (h.two ? [f + '1', f + '2'] : [f])) {
      const c = (await islLoad('tiles/' + dir + n + '.png')) || (await islLoad('tiles/' + alt + n + '.png')); if (!c) continue;
      const cols = clamp(Math.round(c.width / (c.height / 3)), 1, 3), sh = Math.max(1, Math.floor(c.height * .28)), cw = Math.floor(c.width / cols);
      for (let q = 0; q < cols; q++) { const t = cnv(cw, sh); t.getContext('2d').drawImage(c, q * cw, 0, cw, sh, 0, 0, cw, sh); floor.push(t); }
    }
    ISL.A.yard[h.id] = { floor };
  })().catch(() => { });
}
// 맵(JSON) → 게임 상태. Tiled 에서 고친 내용이 그대로 반영된다.
function islApplyMap(map) {
  if (map.__tmj) return islApplyTmj(map);
  ISL.tmj = false; { const hb = document.getElementById('isl-home'); if (hb) hb.style.display = 'none'; }
  const lay = n => (map.layers || []).find(l => l.name === n) || {}, gm = 0x1FFFFFFF;
  ISL_TS = map.tilewidth || 48; ISL_N = map.width || 50; ISL.mw = map.width || 50; ISL.mh = map.height || 50; ISL_SIZE = Math.max(ISL.mw, ISL.mh) * ISL_TS;
  ISL.ground = (lay('Ground').data || []).map(g => g & gm); ISL.deco = (lay('Deco').data || []).map(g => g & gm);
  ISL.objs = []; ISL.spots = []; ISL.solids = []; ISL.npcs = []; ISL.clouds = []; ISL.houses = []; ISL.doors = []; ISL.cloverSites = []; ISL.spawn = {}; ISL.gpath = {};
  for (const o of (lay('Collision').objects || [])) ISL.solids.push({ x: o.x, y: o.y, w: o.width, h: o.height });
  for (const t of (map.tilesets || [])) for (const tt of (t.tiles || [])) if (tt.image) ISL.gpath[t.firstgid + tt.id] = tt.image;
  const keyOf = gid => { const p = ISL.gpath[gid] || ''; for (const k of ISL_OBJKEYS) if (p.endsWith(ISL_OBJFILE[k] + '.png')) return k; return ''; };
  for (const o of (lay('Objects').objects || [])) {
    const P = islProps(o), type = String(o.type || o.class || '').toLowerCase(), gid = (o.gid || 0) & gm, w = o.width || 0, h = o.height || 0;
    const cx = o.x + w / 2, by = gid ? o.y : o.y + h / 2, act = P.action || '';
    if (type === 'spawn') { ISL.spawn[o.name] = { x: o.x, y: o.y }; continue; }
    if (type === 'npc_home') { const i = ISL_FRIENDS.indexOf(P.friend || String(o.name).replace(/_home$/, '')); if (i >= 0) ISL.npcs.push({ f: ISL_FRIENDS[i], i, x: o.x, y: o.y, hx: o.x, hy: o.y, dir: 's', tx: null, ty: null, wait: rnd(0, 3), moving: false }); continue; }
    if (act === 'enter_lobby' || (type === 'trigger' && !act)) { ISL.doors.push(gid ? { x: cx - 24, y: o.y + 4, w: 48, h: 24 } : { x: o.x, y: o.y, w: w, h: h }); if (!gid) continue; }
    if (type === 'cloud') { ISL.clouds.push({ x: cx, y: o.y, gid, h: h || 40, k: /cloudB/.test(o.name) || keyOf(gid) === 'cloudB' ? 'cloudB' : 'cloudW', ph: ISL.clouds.length * 1.3 }); continue; }
    if (type === 'house' && gid) {
      const hh = { id: P.id || o.name, x: cx, y: o.y, w, gid, shop: !!P.shop, two: !!P.two };
      if (P.yard !== false) { hh.yard = { x0: Math.round((cx - 1.5 * ISL_TS) / ISL_TS) * ISL_TS, y0: Math.round(o.y / ISL_TS) * ISL_TS, yw: ISL_TS * 3 }; islEnsureYard(hh); }
      ISL.houses.push(hh); ISL.objs.push({ t: 'house', h: hh, x: cx, y: o.y, w }); continue;
    }
    let ref = null;
    if (gid && type !== 'clover') {
      ref = { t: 'dec', k: keyOf(gid), gid, x: cx, y: by, h: h || 40, tag: 'obj', lamp: !!P.light, flat: !!P.flat, soil: !!P.soil, apple: type === 'apple_tree' || act === 'gather_red', carrot: type === 'carrot_plot' || act === 'gather_orange', ready: 1, cd: 0 };
      ISL.objs.push(ref);
    }
    const id = ISL_ACT[act]; if (!id) continue;
    const s = { id, x: cx + (+P.ox || 0), y: by + (+P.oy || 0), r: +P.radius || 40, label: P.label || ISL_ACTLABEL[id], nightOnly: !!P.night_only };
    s.auto = (P.mode || (id === 'apple' || id === 'carrot' || id === 'clover' ? 'auto' : 'button')) === 'auto';
    if (id === 'apple' || id === 'carrot') s.ref = ref || { ready: 1 };
    if (id === 'clover') { const c = { x: cx, y: by }; ISL.cloverSites.push(c); s.ready = 1; s.cd = 0; s.site = c; s.x = c.x; s.y = c.y; }
    ISL.spots.push(s);
  }
  { const at = ISL.houses.find(h => h.id === 'atelier');   // 맵에 공방 버튼 오브젝트가 없으면 공방 문 앞에 자동 생성
    if (at && !ISL.spots.some(q => q.id === 'atelier')) ISL.spots.push({ id: 'atelier', x: at.x, y: at.y + 26, r: 64, label: 'atelier', auto: false }); }
  ISL.fourPos = null; ISL.fourCd = 5;
  if (!ISL.fauna.length) {   // 생태계 (코드에서 관리)
    const F = ISL.fauna;
    for (let i = 0; i < 3; i++) F.push({ k: 'bird', x: 1100 + i * 120, y: 1000 + i * 30, dir: 's', st: 'walk', tmr: rnd(1, 4), vx: 0, vy: 0 });
    for (let i = 0; i < 2; i++) F.push({ k: 'squirrel', x: 980 + i * 330, y: 1100 + i * 90, dir: 's', st: 'walk', tmr: rnd(1, 3), vx: 0, vy: 0 });
    [['whiteDuck', 1650, 1170], ['whiteDuck', 1710, 1240], ['yellowDuck', 1680, 1205]].forEach(([k, x, y], i) => F.push({ k: 'duck', sk: k, x, y, dir: 'e', tmr: rnd(1, 3), vx: 0, vy: 0, baby: i === 2 }));
    for (let i = 0; i < 2; i++) F.push({ k: 'dolphin', x: 900 + i * 500, y: 2080 + i * 70, dir: i ? 'w' : 'e', tmr: rnd(2, 5), st: 'swim', jt: 0 });
    F.push({ k: 'turtle', x: 1400, y: 2020, dir: 'e', tmr: 2, vx: 0, vy: 0 });
    for (let i = 0; i < 6; i++) F.push({ k: 'fly', sk: ['bee', 'butterfly_pink', 'butterfly_blue'][i % 3], ax: 1050 + (i % 3) * 150, ay: 1100 + ((i / 3) | 0) * 220, ph: i * 1.7, x: 0, y: 0, dir: 'e' });
  }
  ISL.built = true;
}
const islGround = (x, y) => { const tx = Math.floor(x / ISL_TS), ty = Math.floor(y / ISL_TS); return (tx < 0 || ty < 0 || tx >= ISL.mw || ty >= ISL.mh) ? 21 : (ISL.ground[ty * ISL.mw + tx] || 0) - 1; };
function islBlocked(x, y) {   // 발 판정 12 x 8 · 맵 가장자리 + Collision 레이어 사각형
  if (ISL.bch) return islBchBlocked(x, y);
  const hw = 6, hh = 4;
  if (x < 20 || y < 20 || x > ISL_SIZE - 20 || y > ISL_SIZE - 20) return true;
  for (const s of ISL.solids) if (x + hw > s.x && x - hw < s.x + s.w && y + hh > s.y && y - hh < s.y + s.h) return true;
  return false;
}


/* ---- 새 마을: Tiled(new_map1.tmj) + 배경 PNG ----
   Collision 레이어 = 충돌 사각형 · Objects 레이어 = name 으로 이벤트 연결
   (spawn_start/start, enter_lobby, open_atelier, open_carrot_shop, open_cafe, warp_cave, warp_beach, npc_고양이… , 그 외 = [!] 안내) */
const ISLM = {
  ko: { soon: '준비중입니다! 곧 맛있는 간식과 소품을 준비할게요', carrot: '🥕 당근 공방', cafe: '☕ 파스텔 카페', cave: '보석 동굴', forge: '💎 보석 재련소 제단', forgeMsg: '반짝이는 제단이에요. 모은 보석을 재련하는 보석 재련소가 곧 문을 열어요!', beach: '남쪽 해변', caveMsg: '보석 동굴 지역으로 이어지는 길입니다! (다음 업데이트에서 개방)', beachMsg: '남쪽 해변 & 부둣가로 이어지는 길입니다! (다음 업데이트에서 개방)', carrotMsg: '당근 공방에 오신 걸 환영해요! (준비중)', cafeMsg: '향기로운 찻집 카페입니다! (준비중)', barn: '마을 공동 농장 헛간입니다! 밭에서 싱싱한 작물을 채집할 수 있어요. (추후 업데이트 예정)', lake: '수련 호수와 나무다리예요. 물가에서 쉬며 물멍하기 좋아요!', fountain: '무지개 분수 광장이에요! 마을의 중심, 쉬어 가기 좋은 곳이에요.', tBarn: '🌾 마을 농장', tLake: '🪷 수련 호수', tFount: '⛲ 무지개 분수', farm: '아늑한 마을 농장입니다!', trail: '비밀 산책로입니다!', other: '아늑한 마을의 한 곳이에요!', town: '마을 안내' },
  jp: { soon: '準備中です！もうすぐおいしいおやつと小物を用意するね', carrot: '🥕 にんじん工房', cafe: '☕ パステルカフェ', cave: '宝石の洞窟', forge: '💎 宝石の精錬所の祭壇', forgeMsg: 'きらきら光る祭壇だよ。集めた宝石を精錬する宝石精錬所がもうすぐオープン！', beach: '南のビーチ', caveMsg: '宝石の洞窟エリアへ続く道だよ！（次のアップデートで開放）', beachMsg: '南のビーチと桟橋へ続く道だよ！（次のアップデートで開放）', carrotMsg: 'にんじん工房へようこそ！（準備中）', cafeMsg: 'いい香りのカフェだよ！（準備中）', barn: '村のみんなの農場の納屋だよ！畑で新鮮な作物を集められるよ。（今後のアップデート予定）', lake: 'スイレンの湖と木の橋だよ。水辺でのんびりしよう！', fountain: '虹の噴水広場だよ！村の中心、ひと休みにぴったり。', tBarn: '🌾 村の農場', tLake: '🪷 スイレンの湖', tFount: '⛲ 虹の噴水', farm: '居心地のいい村の農場だよ！', trail: 'ひみつのお散歩道だよ！', other: '居心地のいい村の一角だよ！', town: '村の案内' },
  en: { soon: 'Coming soon! We will prepare yummy snacks and goods soon.', carrot: '🥕 Carrot Workshop', cafe: '☕ Pastel Cafe', cave: 'Gem Cave', forge: '💎 Gem Forge Altar', forgeMsg: 'A sparkling altar. The gem forge for refining your gems will open soon!', beach: 'South Beach', caveMsg: 'The road to the Gem Cave area! (Opens in the next update)', beachMsg: 'The road to the south beach & pier! (Opens in the next update)', carrotMsg: 'Welcome to the Carrot Workshop! (Coming soon)', cafeMsg: 'A fragrant tea cafe! (Coming soon)', barn: 'The village barn! You can gather fresh crops from the fields. (Coming in a later update)', lake: 'A lily pond with a wooden bridge. A lovely spot to relax!', fountain: 'The Rainbow Fountain Plaza! The heart of the village, perfect for a rest.', tBarn: '🌾 Village Farm', tLake: '🪷 Lily Pond', tFount: '⛲ Rainbow Fountain', farm: 'A cozy village farm!', trail: 'A secret walking trail!', other: 'A cozy corner of the village!', town: 'Village' }
};
const ISLM_T = () => ISLM[OPT.lang] || ISLM.ko;
function islNote(s) { const m = ISLM_T(); const k = s.msg; infoPopup(m[s.title] || m.town, m[k] || k); }
// 이름이 비어 있는 Objects 는 문 위치로 건물을 알아본다 (집 11채 + 공방/온실/카페/농장/호수/관문)
const ISL_DEFN = [[206, 216, 'enter_lobby'], [606, 229, 'npc_panda'], [924, 282, 'npc_tiger'], [1133, 282, 'npc_cat'], [1428, 272, 'npc_owl'], [1843, 267, 'npc_parrot'], [1938, 897, 'npc_giraffe'], [1945, 1212, 'npc_fox'], [1934, 1573, 'open_cafe'], [1438, 1524, 'npc_penguin'], [612, 1577, 'npc_frog'], [116, 1560, 'open_carrot_shop'], [93, 1014, 'open_atelier'], [614, 872, 'npc_bear'], [1430, 893, 'npc_sheep'], [625, 481, 'farm_barn'], [1023, 22, 'warp_cave'], [1025, 1997, 'warp_beach'], [35, 1719, 'lake_rest']];
function islDefName(x, y) { let b = '', bd = 130; for (const [px, py, n] of ISL_DEFN) { const d = Math.hypot(px - x, py - y); if (d < bd) { bd = d; b = n; } } return b; }
function islFreeSpot(p) {   // 충돌 안 되는 가장 가까운 위치
  if (!islBlocked(p.x, p.y)) return p;
  for (let r = 8; r < 400; r += 8) for (let a = 0; a < 16; a++) { const x = p.x + Math.cos(a * TAU / 16) * r, y = p.y + Math.sin(a * TAU / 16) * r; if (!islBlocked(x, y)) return { x, y }; }
  return p;
}
function islTmjImage() {
  if (!ISL.tmjImgP) ISL.tmjImgP = (async () => {
    const i = await loadImg(BASE + 'Island/map/new_map1.png'); ISL.bgImg = i || null; if (!i) LOG.miss.push('Island/map/new_map1.png');
    ISL.fsp = await islLoad(ISL_OBJPATH('fountain'), { trim: true, edge: 4, strong: true }).catch(() => null);
    ISL.lsp = await islLoad(ISL_OBJPATH('lamp'), { trim: true, edge: 4, strong: true }).catch(() => null);
    islFountainFit(); islLampFit(); islCarrotFit(); islMakeDucks();
  })();
  return ISL.tmjImgP;
}
/* 분수: 배경 PNG 에 그려진 분수 위치를 분수 스프라이트로 자동 탐색(템플릿 매칭) → 분수 모양 그대로 배경을 오려 낸 '앞면 덮개'를 만든다.
   토끼가 분수보다 위(뒤)에 있으면 덮개가 토끼를 가리고, Collision(회색 칠한 부분) 아래(앞)로 내려오면 토끼가 분수 앞에 그려진다.
   Tiled Objects 에 name=fountain 사각형을 분수 그림 위에 얹으면 그 사각형을 그대로 쓴다. */
function islFountainFit() {
  ISL.fount = null; const im = ISL.bgImg, sp = ISL.fsp; if (!im || !sp || !ISL.tmj) return;
  const ar = sp.width / sp.height, O = ISL.fountObj; let fx, fy, fw, fh;
  if (O && O.w > 8 && O.h > 8) { fx = Math.round(O.x); fy = Math.round(O.y); fw = Math.round(O.w); fh = Math.round(O.h); LOG.ok.push('fountain: Tiled object'); }
  else {
    if (!ISL.fitAuto) {
      const bw = Math.min(im.naturalWidth, ISL_SIZE), bh = Math.min(im.naturalHeight, ISL_SIZE), bc = cnv(bw, bh), bx = bc.getContext('2d', { willReadFrequently: true }); bx.drawImage(im, 0, 0);
      const bd = bx.getImageData(0, 0, bw, bh).data, cxm = bw / 2, cym = bh / 2; let best = { s: 1e9 };
      const mk = h => { const w = Math.max(8, Math.round(h * ar)), t = cnv(w, h), tc = t.getContext('2d', { willReadFrequently: true }); tc.imageSmoothingEnabled = false; tc.drawImage(sp, 0, 0, w, h); const td = tc.getImageData(0, 0, w, h).data, st = Math.max(2, Math.round(Math.sqrt(w * h / 240))), pts = []; for (let y = 0; y < h; y += st) for (let x = 0; x < w; x += st) { const o = (y * w + x) * 4; if (td[o + 3] > 250) pts.push(x, y, td[o], td[o + 1], td[o + 2]); } return { w, h, pts }; };
      const sc = (S, ox, oy, lim) => { const n = S.pts.length / 5, cut = lim * 3 * n; let sum = 0; for (let i = 0; i < S.pts.length; i += 5) { const p = ((oy + S.pts[i + 1]) * bw + ox + S.pts[i]) * 4; sum += Math.abs(S.pts[i + 2] - bd[p]) + Math.abs(S.pts[i + 3] - bd[p + 1]) + Math.abs(S.pts[i + 4] - bd[p + 2]); if (sum > cut) return 1e9; } return sum / (3 * n); };
      const scan = (h, rx, ry, rr_, step) => { const S = mk(h); for (let oy = ry - rr_; oy <= ry + rr_; oy += step) for (let ox = rx - rr_; ox <= rx + rr_; ox += step) { if (ox < 0 || oy < 0 || ox + S.w > bw || oy + S.h > bh) continue; const v = sc(S, ox, oy, Math.min(best.s, 60)); if (v < best.s) best = { s: v, ox, oy, w: S.w, h: S.h }; } };
      for (let h = 70; h <= 180; h += 4) scan(h, Math.round(cxm - h * ar / 2), Math.round(cym - h / 2), 170, 3);
      if (best.s < 1e9) { const b0 = best; for (let h = b0.h - 4; h <= b0.h + 4; h++) scan(h, b0.ox, b0.oy, 4, 1); }
      ISL.fitAuto = best; LOG.ok.push('fountain fit score ' + best.s.toFixed(1));
    }
    const b = ISL.fitAuto;
    if (b && b.s < 45) { fx = b.ox; fy = b.oy; fw = b.w; fh = b.h; }
    else {   // 못 찾으면 맵 중앙에서 가장 가까운 큰 충돌 사각형(분수 밑동)을 기준으로 추정
      let c = null, bd2 = 1e9; for (const q of ISL.solids) { if (q.w < 50 || q.w > 160 || q.h < 25 || q.h > 90) continue; const d = Math.hypot(q.x + q.w / 2 - ISL_SIZE / 2, q.y + q.h / 2 - ISL_SIZE / 2); if (d < bd2) { bd2 = d; c = q; } }
      if (!c) return; fw = Math.round(c.w * 1.15); fh = Math.round(fw / ar); fx = Math.round(c.x + c.w / 2 - fw / 2); fy = Math.round(c.y + c.h + 6 - fh);
    }
  }
  const m = cnv(fw, fh), mc = m.getContext('2d'); mc.imageSmoothingEnabled = false; mc.drawImage(sp, 0, 0, fw, fh); mc.globalCompositeOperation = 'source-in'; mc.drawImage(im, fx, fy, fw, fh, 0, 0, fw, fh);
  let sy = fy + fh - 8, ba = 0;   // 정렬선 = 분수 밑동 충돌(회색 영역)의 아래쪽 가장자리
  for (const q of ISL.solids) { const ox = Math.min(fx + fw, q.x + q.w) - Math.max(fx, q.x), oy = Math.min(fy + fh + 10, q.y + q.h) - Math.max(fy + fh * .45, q.y); if (ox > 0 && oy > 0 && ox * oy > ba) { ba = ox * oy; sy = q.y + q.h; } }
  ISL.fount = { x: fx, y: fy, w: fw, h: fh, m, sortY: sy };
  ISL.spots = ISL.spots.filter(q => !q.fountSpot); { const R = { x: fx - 12, y: fy + fh * .5, w: fw + 24, h: fh * .5 + 26 }; ISL.spots.push({ id: 'marbleGame', label: 'board', x: R.x + R.w / 2, y: R.y + R.h / 2, r: 34, rect: R, auto: false, fountSpot: 1 }); }
}
/* 가로등: Tiled Objects 에 name 이 lamp / light 로 시작하는 오브젝트(사각형 또는 점)가 있으면 그 위치(사각형 아래 중앙 = 발)를 쓰고,
   없으면 분수 때 구한 배율로 가로등 스프라이트를 배경 전체에서 자동 탐색한다. 밤에 전등 부분이 환하게 빛난다. */
function islLampFit() {
  ISL.lamps = []; const im = ISL.bgImg, sp = ISL.lsp; if (!ISL.tmj) return;
  if (ISL.lightPts && ISL.lightPts.length) { ISL.lamps = ISL.lightPts.slice(); return; }
  if (ISL.lampNamed && ISL.lampNamed.length) { ISL.lamps = ISL.lampNamed.slice(); return; }
  if (!im || !sp || !ISL.fount || !ISL.fsp) return;
  if (!ISL.lampAuto) {
    const k = ISL.fount.h / ISL.fsp.height, h0 = Math.max(16, Math.round(sp.height * k)), ar = sp.width / sp.height;
    const bw = Math.min(im.naturalWidth, ISL_SIZE), bh = Math.min(im.naturalHeight, ISL_SIZE), bc = cnv(bw, bh), bx = bc.getContext('2d', { willReadFrequently: true }); bx.drawImage(im, 0, 0);
    const bd = bx.getImageData(0, 0, bw, bh).data;
    const mk = h => { const w = Math.max(4, Math.round(h * ar)), t = cnv(w, h), tc = t.getContext('2d', { willReadFrequently: true }); tc.imageSmoothingEnabled = false; tc.drawImage(sp, 0, 0, w, h); const td = tc.getImageData(0, 0, w, h).data, pts = []; for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const o = (y * w + x) * 4; if (td[o + 3] > 250) pts.push(x, y, td[o], td[o + 1], td[o + 2]); } return { w, h, pts }; };
    const sc = (S, ox, oy, lim) => { const n = S.pts.length / 5, cut = lim * 3 * n; let sum = 0; for (let i = 0; i < S.pts.length; i += 5) { const p = ((oy + S.pts[i + 1]) * bw + ox + S.pts[i]) * 4; sum += Math.abs(S.pts[i + 2] - bd[p]) + Math.abs(S.pts[i + 3] - bd[p + 1]) + Math.abs(S.pts[i + 4] - bd[p + 2]); if (sum > cut) return 1e9; } return sum / (3 * n); };
    const S0 = mk(h0), cand = [];
    if (S0.pts.length >= 15) for (let oy = 0; oy + S0.h < bh; oy += 2) for (let ox = 0; ox + S0.w < bw; ox += 2) { const v = sc(S0, ox, oy, 40); if (v < 40) cand.push({ s: v, ox, oy }); }
    cand.sort((a, b) => a.s - b.s); const out = [];
    for (const c of cand) {
      if (out.some(o => Math.abs(o.cx - (c.ox + S0.w / 2)) < 30 && Math.abs(o.by - (c.oy + S0.h)) < 40)) continue;
      let b = { s: 1e9 }; for (let h = h0 - 3; h <= h0 + 3; h++) { const S = mk(h); for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const ox = c.ox + dx, oy = c.oy + dy; if (ox < 0 || oy < 0 || ox + S.w > bw || oy + S.h > bh) continue; const v = sc(S, ox, oy, 60); if (v < b.s) b = { s: v, ox, oy, w: S.w, h: S.h }; } }
      if (b.s < 30 && !out.some(o => Math.abs(o.cx - (b.ox + b.w / 2)) < 30 && Math.abs(o.by - (b.oy + b.h)) < 40)) out.push({ cx: b.ox + b.w / 2, by: b.oy + b.h, x: b.ox + b.w / 2, h: b.h });
      if (out.length >= 60) break;
    }
    ISL.lampAuto = out.map(o => ({ x: o.x, by: o.by, h: o.h })); LOG.ok.push('lamps found ' + out.length);
  }
  ISL.lamps = ISL.lampAuto.slice();
}
/* ---- 토낑이 집 앞 당근 텃밭: 12개(4×3), 수확하면 게임 속 하루(ISL_DAY) 뒤에 다시 자란다 ----
   Tiled Objects 에 name=carrot_patch 사각형을 텃밭 위에 얹으면 그 자리를 쓰고, 없으면 배경 PNG 에서 토낑이 집 근처의 붉은 갈색 흙밭을 자동으로 찾는다. */
function islSoilFind(im) {
  const bw = Math.min(im.naturalWidth, ISL_SIZE) >> 1, bh = Math.min(im.naturalHeight, ISL_SIZE) >> 1, c = cnv(bw, bh), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, bw, bh);
  const d = x.getImageData(0, 0, bw, bh).data, m = new Uint8Array(bw * bh), lab = new Uint8Array(bw * bh);
  for (let i = 0; i < bw * bh; i++) { const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2]; m[i] = (r > 150 && r < 238 && g > 70 && g < 140 && b > 25 && b < 100 && r - g > 50 && g - b > 18) ? 1 : 0; }
  const ref = (ISL.spawn && ISL.spawn.home) || { x: 206, y: 272 }; let best = null;
  for (let i = 0; i < bw * bh; i++) {
    if (!m[i] || lab[i]) continue; const q = [i]; lab[i] = 1; let x0 = bw, y0 = bh, x1 = 0, y1 = 0;
    for (let k = 0; k < q.length; k++) { const p = q[k], px = p % bw, py = (p / bw) | 0; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = px + dx, Y = py + dy; if (X < 0 || Y < 0 || X >= bw || Y >= bh) continue; const j = Y * bw + X; if (m[j] && !lab[j]) { lab[j] = 1; q.push(j); } } }
    const w = (x1 - x0 + 1) * 2, h = (y1 - y0 + 1) * 2, fill = q.length * 4 / (w * h);
    if (w < 60 || w > 300 || h < 45 || h > 240 || fill < .4) continue;
    const dist = Math.hypot(x0 * 2 + w / 2 - ref.x, y0 * 2 + h / 2 - ref.y); if (!best || dist < best.dist) best = { dist, r: { x: x0 * 2, y: y0 * 2, w, h }, q };
  }
  if (!best || best.dist > 700) return null;
  const rs = [], gs = [], bs = []; for (let k = 0; k < best.q.length; k += 3) { const p = best.q[k]; rs.push(d[p * 4]); gs.push(d[p * 4 + 1]); bs.push(d[p * 4 + 2]); }
  const med = a => a.sort((p, q) => p - q)[a.length >> 1];
  return { r: best.r, col: [med(rs), med(gs), med(bs)] };
}
function islCarrotFit() {
  ISL.carrot = null; if (!ISL.tmj) return; let R = ISL.carrotObj, col = [196, 100, 52];
  if (!R && ISL.bgImg) { if (ISL.soilAuto === undefined) ISL.soilAuto = islSoilFind(ISL.bgImg); if (ISL.soilAuto) { R = ISL.soilAuto.r; col = ISL.soilAuto.col; } }
  if (!R) { const h = (ISL.spawn && ISL.spawn.home) || { x: 206, y: 272 }; R = { x: Math.max(8, h.x - 144), y: h.y + 25, w: 94, h: 76 }; }
  const ix = R.x + R.w * .08, iy = R.y + R.h * .1, iw = R.w * .84, ih = R.h * .8, pts = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) pts.push({ x: ix + (c + .5) * iw / 3, y: iy + (r + .5) * ih / 3 });
  ISL.carrot = { R, col, pts, cw: iw / 3, ch: ih / 3 };
}
function islCarrotState(i) {   // 0 = 수확 가능, 0<p<1 = 자라는 중
  const t = ABC_SAVE.carrots && ABC_SAVE.carrots[i]; if (!t) return 0; const now = ABC_SAVE.carrotT || 0; if (now >= t) return 0; return Math.max(.02, 1 - (t - now) / ISL_DAY);
}
function islDrawCarrots() {
  const C = ISL.carrot; if (!C) return; ctx.save();
  C.pts.forEach((p, i) => {
    const g = islCarrotState(i);
    const w = C.cw * .8, h = C.ch * .86;
    const px = Math.round(p.x), py = Math.round(p.y);

    // 1. 수확 가능 상태 (g === 0): 흙 위로 탐스러운 주황색 당근 & 초록 잎사귀 표시!
    if (!g) {
      // 땅속에 박힌 주황색 당근 몸통
      ctx.fillStyle = '#ff7b29';
      ctx.fillRect(px - 4, py - 2, 8, 6);
      ctx.fillStyle = '#e05812';
      ctx.fillRect(px - 3, py + 4, 6, 3);
      ctx.fillStyle = '#ffb37a'; // 하이라이트
      ctx.fillRect(px - 2, py - 1, 2, 3);
      // 위로 솟은 풍성한 초록 당근 잎사귀
      ctx.fillStyle = '#389e34';
      ctx.fillRect(px - 1, py - 9, 2, 7);
      ctx.fillRect(px - 5, py - 8, 4, 3);
      ctx.fillRect(px + 1, py - 8, 4, 3);
      ctx.fillStyle = '#6fe364';
      ctx.fillRect(px - 4, py - 10, 3, 2);
      ctx.fillRect(px + 1, py - 10, 3, 2);
      return;
    }

    // 2. 수확 후 다시 자라는 중 (0 < g < 1): 흙 덮개 + 작은 새싹
    ctx.fillStyle = `rgb(${C.col[0]},${C.col[1]},${C.col[2]})`;
    ctx.fillRect(Math.round(p.x - w / 2), Math.round(p.y - h / 2), Math.round(w), Math.round(h));
    ctx.fillStyle = 'rgba(80,40,20,.25)';
    ctx.fillRect(Math.round(p.x - w / 2), Math.round(p.y + h / 2 - 3), Math.round(w), 3);
    const sh = Math.round(2 + g * 8);
    ctx.fillStyle = '#5fbf5a';
    ctx.fillRect(px - 1, py + 4 - sh, 2, sh);
    if (g > .35) {
      ctx.fillRect(px - 4, py + 4 - sh, 3, 2);
      ctx.fillRect(px + 1, py + 3 - sh, 3, 2);
    }
  });
  ctx.restore();
}
function islHarvestCarrot(i) {
  if (islCarrotState(i)) return; if (!Array.isArray(ABC_SAVE.carrots)) ABC_SAVE.carrots = []; ABC_SAVE.carrots[i] = (ABC_SAVE.carrotT || 0) + ISL_DAY;
  islPaint('orange', 1); sfx('pick'); vib(12); markSave();
}
function islDrawFountain() { const F = ISL.fount; if (F) { ctx.imageSmoothingEnabled = false; ctx.drawImage(F.m, F.x, F.y); } }
// 걸어 갈 수 있는 영역(시작점에서 이어진 칸) — 동물 배치용
/* 오리 연못: 배경 PNG 에서 '수련 호수(좌측 하단)' 하늘색 물 픽셀 덩어리를 찾아 물 마스크로 쓴다. 못 찾으면 그 구역의 큰 Collision 사각형을 물로 본다. 물을 못 찾으면 오리는 나오지 않는다(육지에는 절대 안 나옴). */
function islFindWater() {
  if (ISL.waterDone) return ISL.water; const im = ISL.bgImg; if (!im || !ISL.tmj) return null; ISL.waterDone = true; ISL.water = null;
  const bw = Math.min(im.naturalWidth, ISL_SIZE) >> 1, bh = Math.min(im.naturalHeight, ISL_SIZE) >> 1, c = cnv(bw, bh), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, bw, bh);
  const d = x.getImageData(0, 0, bw, bh).data, m = new Uint8Array(bw * bh), lab = new Uint8Array(bw * bh);
  for (let i = 0; i < bw * bh; i++) { const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2]; m[i] = (b > 185 && g > 150 && b > r + 30 && g > r + 8 && r < 205) ? 1 : 0; }
  const ref = ISL.lakeRef || { x: 120, y: 1750 }; let best = null;
  for (let i = 0; i < bw * bh; i++) {
    if (!m[i] || lab[i]) continue; const q = [i]; lab[i] = 1; let x0 = bw, y0 = bh, x1 = 0, y1 = 0;
    for (let k = 0; k < q.length; k++) { const p = q[k], px = p % bw, py = (p / bw) | 0; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = px + dx, Y = py + dy; if (X < 0 || Y < 0 || X >= bw || Y >= bh) continue; const j = Y * bw + X; if (m[j] && !lab[j]) { lab[j] = 1; q.push(j); } } }
    if (q.length < 900) continue;   // 1x 기준 3600px² 이상
    const dist = Math.hypot((x0 + x1) + 0 - ref.x, (y0 + y1) - ref.y); if (!best || dist < best.dist) best = { dist, q, x0, y0, x1, y1 };
  }
  if (best && best.dist < 1400) { const wm = new Uint8Array(bw * bh); for (const p of best.q) wm[p] = 1; ISL.water = { m: wm, w: bw, h: bh, bb: { x: best.x0 * 2, y: best.y0 * 2, w: (best.x1 - best.x0 + 1) * 2, h: (best.y1 - best.y0 + 1) * 2 } }; LOG.ok.push('pond water px ' + best.q.length * 4); return ISL.water; }
  const R = ISL.solids.filter(q => q.x < 700 && q.y > 1400 && q.w > 90 && q.h > 70).sort((a, b) => b.w * b.h - a.w * a.h)[0];
  if (R) { const wm = new Uint8Array(bw * bh); for (let yy = R.y >> 1; yy < (R.y + R.h) >> 1; yy++) for (let xx = R.x >> 1; xx < (R.x + R.w) >> 1; xx++) if (xx >= 0 && yy >= 0 && xx < bw && yy < bh) wm[yy * bw + xx] = 1; ISL.water = { m: wm, w: bw, h: bh, bb: { x: R.x, y: R.y, w: R.w, h: R.h } }; LOG.ok.push('pond from collision'); }
  return ISL.water;
}
const islIsWater = (x, y, mg) => { const W_ = ISL.water; if (!W_) return false; mg = mg || 0; for (const [dx, dy] of [[0, 0], [mg, 0], [-mg, 0], [0, mg], [0, -mg]]) { const cx = (x + dx) >> 1, cy = (y + dy) >> 1; if (cx < 0 || cy < 0 || cx >= W_.w || cy >= W_.h || !W_.m[cy * W_.w + cx]) return false; } return true; };
function islMakeDucks() {
  ISL.fauna = (ISL.fauna || []).filter(f => f.k !== 'duck'); const Wt = islFindWater(); if (!Wt) return;
  const pts = []; for (let t = 0; t < 600 && pts.length < 1; t++) { const x = Wt.bb.x + Math.random() * Wt.bb.w, y = Wt.bb.y + Math.random() * Wt.bb.h; if (islIsWater(x, y, 14)) pts.push({ x, y }); }
  if (!pts.length) return; const p = pts[0];
  [['whiteDuck', -14, 0], ['whiteDuck', 14, 10], ['yellowDuck', 0, -10]].forEach(([k, ox, oy], i) => { const x = islIsWater(p.x + ox, p.y + oy, 4) ? p.x + ox : p.x, y = islIsWater(p.x + ox, p.y + oy, 4) ? p.y + oy : p.y; ISL.fauna.push({ k: 'duck', sk: k, x, y, hx: p.x, hy: p.y, lr: Math.max(60, Math.min(160, Math.max(Wt.bb.w, Wt.bb.h) * .45)), water: 1, dir: 'e', tmr: rnd(1, 3), vx: 0, vy: 0, baby: i === 2 }); });
}
function islReach() {
  const C = 12, nx = Math.ceil(ISL_SIZE / C), seen = new Uint8Array(nx * nx), cells = [], st = islFreeSpot((ISL.spawn && ISL.spawn.start) || { x: ISL_SIZE / 2, y: ISL_SIZE / 2 }), q = [Math.floor(st.y / C) * nx + Math.floor(st.x / C)];
  seen[q[0]] = 1;
  for (let h = 0; h < q.length; h++) {
    const i = q[h], cx = i % nx, cy = (i / nx) | 0; cells.push(i);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= nx || y >= nx) continue; const j = y * nx + x; if (seen[j] || islBlocked(x * C + C / 2, y * C + C / 2)) continue; seen[j] = 1; q.push(j); }
  }
  ISL.reach = { C, nx, seen, cells };
}
const islIsReach = (x, y) => { const R = ISL.reach; if (!R) return !islBlocked(x, y); const cx = Math.floor(x / R.C), cy = Math.floor(y / R.C); return cx >= 0 && cy >= 0 && cx < R.nx && cy < R.nx && R.seen[cy * R.nx + cx] === 1; };
function islReachPick(used, md) {
  const R = ISL.reach; if (!R || !R.cells.length) return null;
  for (let t = 0; t < 300; t++) {
    const i = R.cells[(Math.random() * R.cells.length) | 0], x = (i % R.nx) * R.C + R.C / 2, y = ((i / R.nx) | 0) * R.C + R.C / 2;
    if (!islIsReach(x - 20, y) || !islIsReach(x + 20, y) || !islIsReach(x, y - 20) || !islIsReach(x, y + 20)) continue;   // 벽 틈이 아닌 넓은 곳만
    if (used.every(u => Math.hypot(u.x - x, u.y - y) > md)) { used.push({ x, y }); return { x, y }; }
  }
  return null;
}
function islMakeFauna() {   // 옛 마을 동물들 부활 (바다 생물 돌고래·거북이 제외) — 각자 자기 구역에서만 돌아다닌다
  const F = ISL.fauna = [], used = [];
  ISL.reach || islReach();
  for (let i = 0; i < 3; i++) { const p = islReachPick(used, 260); if (p) F.push({ k: 'bird', x: p.x, y: p.y, hx: p.x, hy: p.y, lr: 210, dir: 's', st: 'walk', tmr: rnd(1, 4), vx: 0, vy: 0 }); }
  for (let i = 0; i < 2; i++) { const p = islReachPick(used, 300); if (p) F.push({ k: 'squirrel', x: p.x, y: p.y, hx: p.x, hy: p.y, lr: 170, dir: 's', st: 'walk', tmr: rnd(1, 3), vx: 0, vy: 0 }); }
  islMakeDucks();   // 오리는 연못 물 영역에서만 (배경이 로드된 뒤 물 영역을 찾아 배치)
  for (let i = 0; i < 8; i++) { const p = islReachPick(used, 170); if (p) F.push({ k: 'fly', sk: ['bee', 'butterfly_pink', 'butterfly_blue'][i % 3], ax: p.x, ay: p.y - 30, ph: i * 1.7, x: p.x, y: p.y, dir: 'e' }); }
}
function islDrawBg() {
  const im = ISL.bgImg;
  if (im) { ctx.imageSmoothingEnabled = false; ctx.drawImage(im, 0, 0, Math.min(im.naturalWidth, ISL_SIZE), Math.min(im.naturalHeight, ISL_SIZE), 0, 0, Math.min(im.naturalWidth, ISL_SIZE), Math.min(im.naturalHeight, ISL_SIZE)); }
  else { ctx.fillStyle = '#ffd9ec'; ctx.fillRect(0, 0, ISL_SIZE, ISL_SIZE); }
}
function islApplyTmj(map) {
  const lay = n => (map.layers || []).find(l => String(l.name).toLowerCase() === n) || {};
  const tw = map.tilewidth || 48, th = map.tileheight || 48; ISL_TS = tw; ISL_N = map.width; ISL.mw = map.width; ISL.mh = map.height; ISL_SIZE = Math.max(map.width * tw, map.height * th);
  ISL.tmj = true; ISL.ground = []; ISL.deco = []; ISL.objs = []; ISL.spots = []; ISL.solids = []; ISL.npcs = []; ISL.clouds = []; ISL.houses = []; ISL.doors = []; ISL.cloverSites = []; ISL.spawn = {}; ISL.fauna = []; ISL.fourPos = null; ISL.fourCd = 5; ISL.fountObj = null; ISL.fount = null; ISL.reach = null; ISL.lampNamed = []; ISL.lightPts = []; ISL.windows = []; ISL.water = null; ISL.waterDone = false; ISL.carrotObj = null; ISL.carrot = null;
  if (ISL.bgImg === undefined) ISL.bgImg = 0;
  for (const o of (lay('collision').objects || [])) { if (o.width > 0 && o.height > 0) ISL.solids.push({ x: o.x, y: o.y, w: o.width, h: o.height }); }
  for (const o of (lay('light').objects || [])) ISL.lightPts.push({ x: o.x + (o.width || 0) / 2, by: o.y + (o.height || 0) / 2 + 40 * .86, h: 40, pt: 1 });   // 가로등 점 좌표(전등 위치) — 길을 막지 않는다
  for (const o of (lay('window').objects || [])) if (o.width > 0 && o.height > 0) ISL.windows.push({ x: o.x, y: o.y, w: o.width, h: o.height });   // 집 창문 사각형 — 길을 막지 않는다
  const FR = ['cat', 'fox', 'parrot', 'giraffe', 'tiger', 'panda', 'owl', 'bear', 'sheep', 'frog', 'penguin'], mw = map.width * tw, mh = map.height * th; let hasLobby = false, gen = 0; const gates = [];
  const mkNpc = (f, i, x, y) => { const p = islFreeSpot({ x: x + rnd(-34, 34), y: y + rnd(0, 26) }); ISL.npcs.push({ f, i, x: p.x, y: p.y, hx: x, hy: y, path: null, pi: 0, dir: 's', wait: rnd(0, 3), lookT: rnd(.3, 1.2), em: '', emT: 0, moving: false, pend: Math.random() < .3 }); };   // 70% 자기 집 앞마당, 30% 중앙 분수 광장에서 시작
  for (const o of (lay('objects').objects || [])) {
    const P = islProps(o), w = o.width || 0, h = o.height || 0, cx = o.x + w / 2, cy = o.y + h / 2, rect = { x: o.x, y: o.y, w, h };
    let nm = String(o.name || P.name || P.action || o.type || o.class || '').trim().toLowerCase();
    if (!nm) nm = islDefName(cx, cy);
    if (!nm) {   // 이름이 비어 있으면 위치로 추정: 위쪽 중앙 = 동굴 길, 아래쪽 중앙 = 해변 길
      if (cy < 60 && Math.abs(cx - mw / 2) < 220) nm = 'warp_cave'; else if (cy > mh - 130 && Math.abs(cx - mw / 2) < 220) nm = 'warp_beach'; else nm = 'gate_' + (++gen); if (/^gate_/.test(nm)) gates.push({ cx, cy, by: o.y + h });
    }
    const sp = (o2) => ISL.spots.push(Object.assign({ x: cx, y: cy, r: 30, rect, auto: false }, o2));
    if (nm === 'carrot_patch') ISL.carrotObj = { x: o.x, y: o.y, w, h };
    else if (/^(lamp|light)/.test(nm)) ISL.lampNamed.push({ x: cx, by: o.y + h, h: Math.max(h, 30) });
    else if (nm === 'fountain' || nm === 'obj_fountain') ISL.fountObj = { x: o.x, y: o.y, w, h };
    else if (nm === 'spawn_start' || nm === 'start') ISL.spawn.start = { x: cx, y: cy };
    else if (nm === 'spawn_home' || nm === 'home') ISL.spawn.home = { x: cx, y: cy };
    else if (nm === 'enter_lobby') { hasLobby = true; if (!ISL.spawn.home) ISL.spawn.home = { x: cx, y: o.y + h + 18 }; sp({ id: 'lobby', label: 'enter' }); }
    else if (nm === 'open_atelier') sp({ id: 'atelier', label: 'atelier' });
    else if (nm === 'open_carrot_shop') sp({ id: 'soon', label: 'enter', msg: 'carrotMsg', title: 'carrot' });
    else if (nm === 'open_cafe') sp({ id: 'cafe', label: 'enter' });
    else if (nm === 'farm_barn') sp({ id: 'note', label: 'info', msg: 'barn', title: 'tBarn' });
    else if (nm === 'lake_rest') { ISL.lakeRef = { x: cx, y: cy }; sp({ id: 'note', label: 'info', msg: 'lake', title: 'tLake' }); }
    else if (nm === 'warp_cave') sp({ id: 'warp', label: 'info', msg: 'caveMsg', title: 'cave', trig: true });
    else if (nm === 'warp_beach') sp({ id: 'warp', label: 'info', msg: 'beachMsg', title: 'beach', trig: true });
    else if (/^npc_/.test(nm)) { const f = nm.slice(4), i = FR.indexOf(f); if (i >= 0) mkNpc(f, i, cx, o.y + h + 14); else LOG.miss.push('npc ' + f + ' (스프라이트 없음)'); }
    else sp({ id: 'note', label: 'info', msg: /farm|농장/.test(nm) ? 'farm' : /trail|path|road|walk|산책|길/.test(nm) ? 'trail' : 'other', title: 'town' });
  }
  mgEnsureSpots();
  islMakeFauna(); islFountainFit(); islLampFit(); islCarrotFit();
  ISL.hasLobby = hasLobby; { const hb = document.getElementById('isl-home'); if (hb) { hb.style.display = hasLobby ? 'none' : 'block'; hb.textContent = ({ ko: '🏠 토낑이 집', jp: '🏠 おうち', en: '🏠 Home' })[OPT.lang] || '🏠'; } }
  ISL.built = true;
}
function islFace(dx, dy) { const a = Math.atan2(dy, dx), i = Math.round(a / (Math.PI / 4)); return ['e', 'se', 's', 'sw', 'w', 'nw', 'n', 'ne'][((i % 8) + 8) % 8]; }
const ISL_FLIP = { sw: 'se', w: 'e', nw: 'ne' };

/* ---- 진입 / 퇴장 / 입력 ---- */
function islUI() {
  if (!document.getElementById('isl-css')) {
    const st = document.createElement('style'); st.id = 'isl-css';
    st.textContent = `.isl-btn{position:absolute;pointer-events:auto;padding:5px 10px;border-radius:10px;background:#ff9fc6;color:#fff;border:2px solid #fff;font-size:12px;text-shadow:0 1px 0 #c25a86;cursor:pointer;white-space:nowrap;box-shadow:0 3px 0 rgba(60,30,50,.4);transition:transform .09s cubic-bezier(.3,1.7,.5,1)}
.isl-btn:active{transform:translateY(3px) scale(.95);box-shadow:none}#isl-day{right:8px;top:8px}#isl-fit{right:8px;top:42px}
#isl-act{left:50%;bottom:100px;transform:translateX(-50%);display:none;padding:9px 18px;font-size:15px;background:#ffb13c;z-index:5}#isl-act:active{transform:translateX(-50%) translateY(3px) scale(.95)}
#lobby-to-island{left:6px;top:6px;z-index:14}
#isl-run{left:${W - 64 - 27}px;top:${H - 72 - 27}px;width:54px;height:54px;padding:0;border-radius:50%;display:flex;align-items:center;justify-content:center;text-align:center;line-height:1.05;font-size:11px;background:#9be3c8;box-shadow:0 3px 0 #4a9f86;z-index:40;touch-action:manipulation}
#isl-home{left:8px;top:8px;display:none;z-index:40;touch-action:manipulation}
#isl-plaque{left:50%;top:42%;transform:translate(-50%,-50%);display:none;z-index:45;opacity:0;transition:opacity .35s;pointer-events:none}
#isl-plaque.on{opacity:1}
#isl-act2{left:${W - 64 - 27}px;top:${H - 145 - 27}px;display:none;z-index:40;touch-action:manipulation}
.isl-skin{background-color:transparent!important;background-size:100% 100%!important;background-repeat:no-repeat!important;background-position:0 0!important;image-rendering:pixelated;border:0!important;padding:0!important;box-shadow:none!important;text-shadow:none!important;border-radius:0!important;color:#4A2C18}
.isl-skin .isl-t{position:absolute;display:flex;align-items:center;justify-content:center;white-space:nowrap;overflow:hidden;text-align:center;color:#4A2C18;line-height:1;font-family:DungGeunMo,sans-serif}
#isl-run.isl-skin.on{box-shadow:none!important}
#isl-act.isl-scroll{left:auto;right:76px;bottom:auto;top:${H - 145 - 21}px;transform:none;padding:0!important}
#isl-run.on{background:#ff6fa8;box-shadow:0 0 12px 3px #ffb3d1,0 3px 0 #b3456d}`;
    document.head.appendChild(st);
  }
  let sc = document.getElementById('s-island');
  if (!sc) {
    sc = el('div', 'screen'); sc.id = 's-island'; ui.insertBefore(sc, document.getElementById('boss-warn') || null);
    const mk = (id, fn) => {
      const b = el('div', 'isl-btn kc'); b.id = id;
      let lastTap = 0;
      const fire = ev => { ev.stopPropagation(); if (ev.cancelable) ev.preventDefault(); const now = performance.now(); if (now - lastTap < 220) return; lastTap = now; startBgm(); sfx('click'); fn(); };
      b.addEventListener('pointerdown', fire);
      b.addEventListener('click', fire);
      sc.appendChild(b); return b;
    };
    mk('isl-day', islToggleDay); mk('isl-fit', openSettingsPopup); mk('isl-act', islAction); mk('isl-run', () => { ISL.run = !ISL.run; islLabels(); }); mk('isl-home', islEnterHome); mk('isl-act2', islAction); mk('isl-plaque', () => { }).style.pointerEvents = 'none';
    const a = document.getElementById('isl-act'); a.classList.remove('kc');
  }
  return sc;
}
/* ---- 마을 전용 도트 UI (img/pixel/for_UI/*.png, 연두 크로마키 → 투명) ---- */
const ISL_UIK = {};
function islCream(c) {   // 가장 큰 크림색 영역(글씨가 들어갈 자리)을 비율 좌표로 찾는다
  const sc = Math.max(1, Math.floor(Math.max(c.width, c.height) / 200)), w = Math.max(1, Math.floor(c.width / sc)), h = Math.max(1, Math.floor(c.height / sc)), t = cnv(w, h), tc = t.getContext('2d', { willReadFrequently: true }); tc.drawImage(c, 0, 0, w, h);
  const d = tc.getImageData(0, 0, w, h).data, m = new Uint8Array(w * h), lab = new Int32Array(w * h);
  for (let i = 0; i < w * h; i++) { const a = d[i * 4 + 3], r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2]; m[i] = (a > 200 && r > 200 && g > 175 && b > 115 && r - b < 120 && r >= g - 6) ? 1 : 0; }
  let best = null, id = 0;
  for (let i = 0; i < w * h; i++) {
    if (!m[i] || lab[i]) continue; id++; const q = [i]; lab[i] = id; let x0 = w, y0 = h, x1 = 0, y1 = 0, n = 0;
    for (let k = 0; k < q.length; k++) { const p = q[k], x = p % w, y = (p / w) | 0; n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const j = Y * w + X; if (m[j] && !lab[j]) { lab[j] = id; q.push(j); } } }
    if (!best || n > best.n) best = { n, x0, y0, x1, y1 };
  }
  if (!best || best.n < w * h * .04) return { x: .2, y: .2, w: .6, h: .6 };
  const bw = best.x1 - best.x0 + 1, bh = best.y1 - best.y0 + 1;
  return { x: (best.x0 + bw * .06) / w, y: (best.y0 + bh * .08) / h, w: bw * .88 / w, h: bh * .84 / h };
}
async function islUiLoad(n) {
  if (ISL_UIK[n] !== undefined) return ISL_UIK[n];
  const i = await loadImg(BASE + 'for_UI/' + n + '.png'); if (!i) { LOG.miss.push('for_UI/' + n + '.png'); return (ISL_UIK[n] = null); }
  LOG.ok.push('for_UI/' + n + '.png'); const c = islTrim(islKey(fromImg(i), true));
  return (ISL_UIK[n] = { url: c.toDataURL(), w: c.width, h: c.height, cream: islCream(c) });
}
const islFitCv = document.createElement('canvas').getContext('2d');
function islSkin(el, u, width, noText) {
  if (!el || !u) return false; el._skin = u; el.classList.add('isl-skin'); el.textContent = '';
  const h = Math.round(width * u.h / u.w); el._w = width; el._h = h;
  Object.assign(el.style, {
    position: 'absolute', width: width + 'px', height: h + 'px',
    backgroundImage: 'url(' + u.url + ')', backgroundSize: '100% 100%',
    backgroundRepeat: 'no-repeat', backgroundColor: 'transparent',
    border: 'none', padding: '0', boxShadow: 'none', borderRadius: '0'
  });
  if (!noText && !el.querySelector('.isl-t')) {
    const sp = document.createElement('span'); sp.className = 'isl-t'; const c = u.cream;
    sp.style.cssText = `position:absolute;display:flex;align-items:center;justify-content:center;white-space:nowrap;overflow:hidden;text-align:center;color:#4A2C18;line-height:1;font-family:DungGeunMo,sans-serif;left:${c.x * 100}%;top:${c.y * 100}%;width:${c.w * 100}%;height:${c.h * 100}%`;
    el.appendChild(sp);
  }
  return true;
}
function islTxt(el, t) {
  if (!el) return; if (!el._skin) { el.textContent = t; return; }
  const sp = el.querySelector('.isl-t'); if (!sp) return; if (sp._t === t) return; sp._t = t; sp.textContent = t;
  const bw = el._skin.cream.w * el._w, bh = el._skin.cream.h * el._h; let fs = Math.min(bh * .8, 16);
  for (; fs > 7; fs--) { islFitCv.font = fs + 'px DungGeunMo,sans-serif'; if (islFitCv.measureText(t).width <= bw) break; }
  sp.style.fontSize = fs + 'px';
}
function islUiState(el, u) { if (el && u && el._cur !== u) { el._cur = u; el.style.backgroundImage = 'url(' + u.url + ')'; } }
async function islSkinAll() {
  if (ISL.skinP) return ISL.skinP;
  return (ISL.skinP = (async () => {
    const N = ['ui_location_plaque', 'ui_badge_time', 'ui_badge_outfit', 'ui_btn_run_off', 'ui_btn_run_on', 'ui_action_scroll', 'ui_btn_interact', 'chat_box2'], U = {};
    await Promise.all(N.map(async n => { U[n] = await islUiLoad(n); })); ISL.U = U;
    const g = id => document.getElementById(id);
    ISL.hudOy = 4;
    if (U.ui_badge_time && islSkin(g('isl-day'), U.ui_badge_time, 84)) { Object.assign(g('isl-day').style, { top: '6px', right: '6px', left: 'auto', zIndex: '40' }); }
    if (U.ui_badge_outfit && islSkin(g('isl-fit'), U.ui_badge_outfit, 84)) { Object.assign(g('isl-fit').style, { right: '6px', left: 'auto', top: (6 + (g('isl-day')._h || 34) + 4) + 'px', zIndex: '40' }); }
    // 2. 달리기 버튼: 하단 독 바로 위(y = H - 114)
    if (U.ui_btn_run_off && islSkin(g('isl-run'), U.ui_btn_run_off, 56, true)) {
      const r = g('isl-run'); r.innerHTML = ''; r.classList.add('isl-icon');
      Object.assign(r.style, { left: (W - 60 - 28) + 'px', top: (H - 114 - r._h / 2) + 'px', zIndex: '40' });
    }
    // 3. 상호작용 발바닥 버튼: 달리기 버튼 위(y = H - 180)
    if (U.ui_btn_interact && islSkin(g('isl-act2'), U.ui_btn_interact, 54, true)) {
      const b = g('isl-act2');
      Object.assign(b.style, { left: (W - 60 - 27) + 'px', top: (H - 180 - b._h / 2) + 'px', zIndex: '40' });
    }
    // 4. [대화하기] 안내창: 상호작용 버튼 왼쪽
    const hintBox = U.chat_box2 || U.ui_action_scroll;
    if (hintBox && islSkin(g('isl-act'), hintBox, 96)) {
      const a = g('isl-act'); a.classList.add('isl-scroll');
      Object.assign(a.style, { left: 'auto', right: '74px', bottom: 'auto', top: Math.round(H - 180 - a._h / 2) + 'px', transform: 'none', zIndex: '15' });
    }
    hudLayout(); islLabels();
  })());
}
function islPlace() {   // 현재 위치 이름 (지역명 명패)
  const L = { ko: { home: '토낑이 집', fount: '무지개 분수 광장', atelier: '무지개 물감 공방', carrot: '당근 공방', cafe: '파스텔 카페', farm: '마을 농장', cave: '보석 동굴 길', beach: '남쪽 해변 길', town: '핑크빛 동화 마을' },
    jp: { home: 'トッキンの家', fount: '虹の噴水広場', atelier: '虹の絵の具工房', carrot: 'にんじん工房', cafe: 'パステルカフェ', farm: '村の農場', cave: '宝石の洞窟への道', beach: '南のビーチへの道', town: 'ピンクのおとぎ村' },
    en: { home: "Tokking's House", fount: 'Rainbow Fountain Plaza', atelier: 'Rainbow Atelier', carrot: 'Carrot Workshop', cafe: 'Pastel Cafe', farm: 'Village Farm', cave: 'Gem Cave Road', beach: 'South Beach Road', town: 'Pink Fairy Village' } }[OPT.lang] || {};
  if (ISL.bch) return scnTitle(ISL.bch.name);
  if (!ISL.tmj) return (L.town || ''); const px = ISL.px, py = ISL.py; let best = null, bd = 230;
  const F = ISL.fount; if (F) { const d = Math.hypot(px - (F.x + F.w / 2), py - (F.y + F.h)); if (d < 190) { best = 'fount'; bd = d; } }
  for (const sp of ISL.spots) { if (!sp.rect) continue; const d = Math.hypot(px - sp.x, py - sp.y); if (d >= bd) continue; const k = sp.id === 'lobby' ? 'home' : sp.id === 'atelier' ? 'atelier' : sp.id === 'cafe' ? 'cafe' : sp.id === 'soon' ? sp.title : sp.id === 'warp' ? (sp.title === 'cave' ? 'cave' : 'beach') : sp.id === 'note' && sp.msg === 'farm' ? 'farm' : null; if (k) { best = k; bd = d; } }
  return L[best || 'town'] || '';
}
function islLabels() {
  const t = IT(), d = document.getElementById('isl-day'), f = document.getElementById('isl-fit'), b = document.getElementById('lobby-to-island');
  if (ISL.U) {
    const U = ISL.U, tm = ISL.dark < .12 ? 0 : ISL.dark > .88 ? 2 : 1, tl = { ko: ['낮', '노을', '밤'], jp: ['昼', '夕焼け', '夜'], en: ['Day', 'Dusk', 'Night'] }[OPT.lang] || ['낮', '노을', '밤'];
    if (d && d._skin) islTxt(d, tl[tm]); if (f && f._skin) islTxt(f, { ko: '메뉴', jp: 'メニュー', en: 'Menu' }[OPT.lang] || '메뉴');
    const rr_ = document.getElementById('isl-run'); if (rr_ && rr_._skin) { islUiState(rr_, (ISL.run || keys.shift) ? U.ui_btn_run_on || U.ui_btn_run_off : U.ui_btn_run_off); }
  }
  const rn = document.getElementById('isl-run'); if (rn && !rn._skin) { const rt = { ko: ['🏃<br>달리기', '🏃<br>달리기 ON'], jp: ['🏃<br>ダッシュ', '🏃<br>ダッシュON'], en: ['🏃<br>Run', '🏃<br>Run ON'] }[OPT.lang] || ['🏃<br>달리기', '🏃<br>달리기 ON']; rn.innerHTML = rt[ISL.run ? 1 : 0]; rn.classList.toggle('on', !!ISL.run); }
  if (d && !d._skin) d.textContent = ISL.dark > .5 ? t.nightBtn : t.dayBtn; if (f && !f._skin) f.textContent = { ko: '⚙️ 메뉴', jp: '⚙️ メニュー', en: '⚙️ Menu' }[OPT.lang] || '⚙️ 메뉴'; if (b && !b._skin) b.textContent = t.exitBtn;
}
function showPlaceBanner(name) {
  const sc = document.querySelector('#ui > .screen.on'); if (!sc) return;
  let st = document.getElementById('abc-cartoon-banner-css');
  if (!st) { st = document.createElement('style'); st.id = 'abc-cartoon-banner-css'; document.head.appendChild(st); }
  st.textContent = `
    @keyframes abcBannerFade15 {
      0%   { opacity: 0; transform: translate(-50%, -14px) scale(0.75); }
      14%  { opacity: 1; transform: translate(-50%, 2px) scale(1.05); }
      22%  { opacity: 1; transform: translate(-50%, 0) scale(1); }
      76%  { opacity: 1; transform: translate(-50%, 0) scale(1); }
      100% { opacity: 0; transform: translate(-50%, -10px) scale(0.92); }
    }
    #isl-plaque.cartoon-banner {
      position: absolute !important;
      left: 50% !important;
      top: 112px !important;
      width: auto !important;
      max-width: 318px !important;
      height: auto !important;
      padding: 8px 20px !important;
      background: linear-gradient(180deg, #fffef7 0%, #fff0b3 100%) !important;
      background-image: linear-gradient(180deg, #fffef7 0%, #fff0b3 100%) !important;
      border: 3.5px solid #181226 !important;
      border-radius: 16px !important;
      box-shadow: 4px 5px 0 #181226, inset 0 2px 0 #ffffff !important;
      font-family: 'Jua', 'Fredoka', 'DungGeunMo', sans-serif !important;
      font-size: 15.5px !important;
      font-weight: 900 !important;
      line-height: 1.25 !important;
      letter-spacing: 0.4px !important;
      color: #ffffff !important;
      text-align: center !important;
      white-space: nowrap !important;
      overflow: hidden !important;
      text-overflow: ellipsis !important;
      text-shadow:
        -1.6px -1.6px 0 #181226, 1.6px -1.6px 0 #181226,
        -1.6px  1.6px 0 #181226, 1.6px  1.6px 0 #181226,
         0px    2.5px 0 #181226 !important;
      pointer-events: none !important;
      z-index: 65 !important;
    }
  `;
  let pq = document.getElementById('isl-plaque');
  if (!pq) { pq = el('div', ''); pq.id = 'isl-plaque'; }
  if (pq.parentNode !== sc) sc.appendChild(pq);
  pq.className = 'cartoon-banner';
  pq._skin = null;
  pq.innerHTML = '';
  pq.textContent = name;
  pq.style.display = 'block';
  pq.style.animation = 'none';
  void pq.offsetWidth;
  pq.style.animation = 'abcBannerFade15 1.5s cubic-bezier(.22, 1.25, .4, 1) forwards';
  clearTimeout(ISL._placeT);
  ISL._placeT = setTimeout(() => { pq.style.display = 'none'; }, 1520);
}

function goIsland(fromStart) {
  let curt = document.getElementById('isl-curtain');
  if (!curt) {
    curt = el('div', ''); curt.id = 'isl-curtain';
    curt.style.cssText = 'position:absolute;inset:0;background:radial-gradient(circle,#fff5fa,#ffd6e8);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;z-index:80;opacity:0;pointer-events:auto;transition:opacity .18s ease-out;font-family:DungGeunMo,sans-serif;color:#8a3b5c;font-size:14px;font-weight:bold;';
    stage.appendChild(curt);
  }
  const townName = { ko: '핑크빛 동화 마을', jp: 'ピンクのおとぎ村', en: 'Pink Fairy Village' }[OPT.lang] || '핑크빛 동화 마을';
  curt.innerHTML = `<div style="font-size:32px">🏡✨</div><div>${townName}</div>`;
  curt.style.display = 'flex';
  requestAnimationFrame(() => { curt.style.opacity = '1'; });

  setTimeout(() => {
    islBeachLeave(true);
    state = 'island'; closePop(); islUI(); show('s-island'); stage.className = ''; joy.on = false; islSave();
    ISL.doorCd = 3; ISL.fish = null; ISL.chat = null; ISL._lastPlace = ''; islLabels(); startBgm(); loadIslandAssets(); islSkinAll();
    const place = () => {
      const sp = ISL.spawn || {}, st = islFreeSpot(sp.start || (ISL.tmj ? sp.home || { x: ISL_SIZE / 2, y: ISL_SIZE / 2 } : { x: ISL_CX, y: 1322 })), hm = islFreeSpot((ISL.tmj && sp.start) || sp.home || (ISL.houses[0] ? { x: ISL.houses[0].x, y: ISL.houses[0].y + 46 } : st));
      if (fromStart || ISL.px == null) { ISL.px = st.x; ISL.py = st.y; ISL.doorCd = 0; } else { ISL.px = hm.x; ISL.py = hm.y; ISL.doorCd = 1.2; }
      ISL.dir = 's'; ISL.cam.x = clamp(ISL.px - W / 2, 0, ISL_SIZE - W); ISL.cam.y = clamp(ISL.py - H / 2 - 30, 0, ISL_SIZE - H);
    };
    (ISL.mapCache ? Promise.resolve(ISL.mapCache) : islLoadMap().then(m => (ISL.mapCache = m))).then(map => {   /* [최적화] 맵 JSON 은 세션당 1회만 읽고, 재입장 시 재요청·JSON.stringify 비교를 생략 */
      if (!ISL.built || map !== ISL.mapObj) {
        const txt = JSON.stringify(map);
        if (!ISL.built || txt !== ISL.mapText) { ISL.mapText = txt; islApplyMap(map); }
        ISL.mapObj = map;
      }
      place();
      return (map.__tmj ? islTmjImage() : islMapImages(map));
    }).then(() => {
      ISL.ready = true;
      curt.style.opacity = '0';
      setTimeout(() => { curt.style.display = 'none'; showPlaceBanner(townName); }, 200);
    });
  }, 190);
}
function islFadeSwap(fn) {   /* [최적화] 마을↔집 이동: 짧은 페이드로 화면 전환 중 끊김을 가림 */
  let f = document.getElementById('isl-fade');
  if (!f) { f = el('div', ''); f.id = 'isl-fade'; f.style.cssText = 'position:absolute;inset:0;background:radial-gradient(circle,#fff5fa,#ffd6e8);z-index:85;opacity:0;pointer-events:auto;transition:opacity .12s ease-out;display:none'; stage.appendChild(f); }
  f.style.display = 'block'; void f.offsetWidth; f.style.opacity = '1';
  setTimeout(() => { fn(); requestAnimationFrame(() => requestAnimationFrame(() => { f.style.transition = 'opacity .18s ease-in'; f.style.opacity = '0'; setTimeout(() => { f.style.display = 'none'; f.style.transition = 'opacity .12s ease-out'; }, 200); })); }, 130);
}
function islEnterHome() { ISL.doorCd = 9; joy.on = false; sfx('pure'); vib(30); islFadeSwap(goLobby); }
function islLobbyBtn() {   // 실내 로비 좌측 상단 리본 명패 [마을로 나가기]
  islUI(); const sc = document.getElementById('s-lobby'); if (!sc) return;
  let b = document.getElementById('lobby-to-island'); if (b) b.remove();
  b = el('div', 'isl-btn kc'); b.id = 'lobby-to-island'; b.textContent = IT().exitBtn;
  b.addEventListener('click', ev => { ev.stopPropagation(); startBgm(); sfx('click'); goIsland(false); }); sc.appendChild(b);
  islUiLoad('ui_location_plaque').then(u => {
    if (!u || !islSkin(b, u, 168)) return;
    const sp = b.querySelector('.isl-t');
    if (sp) {
      sp.textContent = IT().exitBtn.replace(/^🏡\s*/, '');
      sp.style.cssText = 'position:absolute;left:14%;top:18%;width:78%;height:68%;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:bold;color:#4a2c18;white-space:nowrap;';
    }
  });
}
function islToggleDay() { ISL.clock = (ISL.dark > .5 ? .06 : .56) * ISL_DAY; }
function islOutfitPopup() {
  const t = IT(), p = panel(t.outfitTitle, true), keys = ['tokking', 'carrot', 'sailor'];
  keys.forEach((k, i) => {
    const c = el('div', 'card'), ic = el('div', 'ic'), spr = ISL.A.ch[k] && ISL.A.ch[k].s;
    if (spr) { const im = new Image(); im.src = U(spr); ic.appendChild(im); } else ic.textContent = ['👕', '🥕', '⚓'][i];
    const tx = el('div', '', `<b>${t.outfits[i]}</b>`); if (islSave().islandOutfit === i) tx.appendChild(el('em', '', '✔'));
    c.append(ic, tx); c.addEventListener('click', () => { sfx('click'); ABC_SAVE.islandOutfit = i; markSave(); closePop(); islToast(t.outfits[i], '#ffd2ec'); });
    p.appendChild(c);
  });
  p.appendChild(closeBtn()); openPop(p);
}
const ISL_XN = { panda: ['판다', 'パンダ', 'Panda'], owl: ['부엉이', 'フクロウ', 'Owl'], bear: ['곰', 'クマ', 'Bear'], sheep: ['양', 'ヒツジ', 'Sheep'], frog: ['개구리', 'カエル', 'Frog'], penguin: ['펭귄', 'ペンギン', 'Penguin'] };
const ISL_XL = { ko: ['안녕, 토낑이! 오늘도 마을 산책 중이야 ♪', '마을이 평화로워서 기분이 좋아!', '같이 놀아 줘서 고마워 ♥'], jp: ['やあトッキン！今日も村をお散歩中だよ♪', '村が平和でいい気分！', '一緒に遊んでくれてありがとう♥'], en: ["Hi Tokking! I'm out for a village stroll ♪", 'The village is so peaceful today!', 'Thanks for playing with me ♥'] };
const ISL_GIFT = { cat: 'yellow', fox: 'orange', parrot: 'blue', giraffe: 'green', tiger: 'indigo', panda: 'violet', owl: 'orange', bear: 'red', sheep: 'yellow', frog: 'green', penguin: 'blue' };
const ISL_GIFT_T = { ko: ' 선물이야, 물감 가루 하나 가져가! 🎁', jp: ' プレゼント！絵の具の粉をひとつどうぞ 🎁', en: ' A gift for you: a pinch of paint dust! 🎁' };
function islGift(n) {   // 현실 날짜 기준 하루 1번, 친구별로 각각 그 친구의 상징 색 물감 +1
  const day = new Date().toLocaleDateString('sv'), g = ABC_SAVE.friendGift || (ABC_SAVE.friendGift = {}); if (g[n.f] === day) return '';
  g[n.f] = day; islPaint(ISL_GIFT[n.f] || 'red', 1, n.x, n.y - 50); return ISL_GIFT_T[OPT.lang] || ISL_GIFT_T.ko;
}
function islGreet(n) {
  if (n.i >= 5) { const k = { ko: 0, jp: 1, en: 2 }[OPT.lang] || 0, c = ISL.A.ch[n.f]; ISL.chat = { t0: performance.now() / 1000, dur: 3.2, name: (ISL_XN[n.f] || [n.f])[k], img: c && c.s, text: pick(ISL_XL[OPT.lang] || ISL_XL.ko) + islGift(n) }; sfx('talk'); vib(15); return; }
  const t = IT(), line = pick(t.hi[n.i]); if (!line) return;
  ISL.chat = { t0: performance.now() / 1000, dur: 3.2, name: L().friendNames[n.i], img: A.chibi && A.chibi[n.i + 1] || (A.bossCut && A.bossCut[n.i + 1]), text: line + islGift(n) };
  sfx('talk'); vib(15);
}
function islNearestAction() {
  let best = null, bd = 1e9;
  for (const s of ISL.spots) { if (s.auto || !s.label) continue; const d = s.rect ? Math.hypot(Math.max(s.rect.x - ISL.px, 0, ISL.px - s.rect.x - s.rect.w), Math.max(s.rect.y - ISL.py, 0, ISL.py - s.rect.y - s.rect.h)) : Math.hypot(s.x - ISL.px, s.y - ISL.py); if (d < s.r && d < bd) { bd = d; best = { kind: 'spot', s, label: IT().act[s.label] }; } }
  for (const n of ISL.npcs) { if (!islNpcOk(n)) continue; const d = Math.hypot(n.x - ISL.px, n.y - ISL.py); if (d < 46 && d < bd) { bd = d; best = { kind: 'npc', n, label: IT().act.talk }; } }
  if (ISL.carrot) ISL.carrot.pts.forEach((p, i) => { if (islCarrotState(i)) return; const d = Math.hypot(p.x - ISL.px, p.y - 4 - ISL.py); if (d < 26 && d < bd) { bd = d; best = { kind: 'carrot', i, label: IT().act.harvest }; } });
  return best;
}
const CAFE_ITEMS = [{ id: 'carrot', color: 'orange', e: '🥕' }, { id: 'cake', color: 'red', e: '🍓' }, { id: 'tea', color: 'green', e: '🍀' }];
const CAFE_T = {
  ko: { title: '☕ 파스텔 디저트 카페', hint: '사 두면 다음 전투 1판 동안 효과가 적용돼요!', carrot: ['달콤 당근 주스', '이동속도 +20% · 경험치 자석 범위 +40%'], cake: ['딸기 생크림 케이크', '공격력 +25% · 물감 팡!(치명타) 확률 +10%'], tea: ['네잎클로버 허브티', '시작 시 보호막 1회 · 최대 체력 +1칸'], cost: '물감 ×2', own: '보유', have: '준비됨 ✔', lack: '물감이 부족해요', one: '이미 준비된 간식이 있어요', ok: '다음 전투에 적용돼요!', active: '준비된 간식' },
  jp: { title: '☕ パステルデザートカフェ', hint: '買っておくと次の戦闘1回だけ効果が出るよ！', carrot: ['あまいにんじんジュース', '移動速度+20%・経験値マグネット範囲+40%'], cake: ['いちごの生クリームケーキ', '攻撃力+25%・絵の具パン！確率+10%'], tea: ['四つ葉のハーブティー', '開始時にバリア1回・最大HP+1'], cost: '絵の具×2', own: '所持', have: '準備OK ✔', lack: '絵の具が足りないよ', one: 'もう準備したおやつがあるよ', ok: '次の戦闘で発動するよ！', active: '準備中のおやつ' },
  en: { title: '☕ Pastel Dessert Cafe', hint: 'Buy a treat for a boost in your next battle only!', carrot: ['Sweet Carrot Juice', 'Move speed +20% · EXP magnet range +40%'], cake: ['Strawberry Cream Cake', 'Attack +25% · Paint Pang! (crit) chance +10%'], tea: ['Four-Leaf Herbal Tea', 'One starting shield · Max HP +1'], cost: 'Paint ×2', own: 'Own', have: 'Ready ✔', lack: 'Not enough paint', one: 'You already have a treat ready', ok: 'Applies to your next battle!', active: 'Ready treat' } };
function cafePopup() {
  const T_ = CAFE_T[OPT.lang] || CAFE_T.ko, it = IT(), p = panel(T_.title, true); p.appendChild(el('p', '', T_.hint));
  const buff = ABC_SAVE.cafeBuff, list = el('div'); list.style.cssText = 'display:flex;flex-direction:column;gap:8px;margin:6px 0';
  CAFE_ITEMS.forEach(c => {
    const pi = ISL_PAINT.indexOf(c.color), own = islSave().islandPaint[c.color] | 0, row = el('div', 'card'); row.style.cssText = 'display:flex;align-items:center;gap:8px;padding:8px;text-align:left' + (buff === c.id ? ';outline:3px solid #ff6fa8' : '');
    const ic = el('div', '', c.e); ic.style.cssText = 'font-size:28px;width:40px;text-align:center';
    const tx = el('div', '', `<b>${c.e} ${T_[c.id][0]}</b><br><small>${T_[c.id][1]}</small><br><small style="color:${ISL_COL[pi]}">● ${it.paint[pi]} ×2 (${T_.own} ${own})</small>`); tx.style.flex = '1';
    const st = el('div', '', buff === c.id ? T_.have : T_.cost); st.style.cssText = 'font-size:11px;min-width:54px;text-align:center';
    row.append(ic, tx, st);
    row.addEventListener('click', () => {
      if (buff) { sfx('click'); islToast(buff === c.id ? T_.have : T_.one, '#ffd2ec'); return; }
      if (own < 2) { sfx('click'); islToast(T_.lack, '#ff9a9a'); return; }
      islSave().islandPaint[c.color] -= 2; ABC_SAVE.cafeBuff = c.id; markSave(); sfx('pick'); vib(20); closePop(); islToast(T_.ok, '#ffd2ec'); cafePopup();
    }); list.appendChild(row);
  });
  p.append(list, closeBtn()); openPop(p);
}
/* ================================================================
 * 마을 미니게임 2종: 🐼 판다의 대나무 3매치 퍼즐 · 🐧 펭귄의 빙판 2048
 * ================================================================ */
const MG_T = {
  ko: { puzT: '🎍 판다의 대나무 3매치', penT: '🧊 펭귄의 빙판 2048', moves: '남은 턴', goal: '목표', cheer: '🐼 판다 응원', cheerHint: '블록 20개마다 충전!', combo: n => n + '연쇄!', clear: '🎉 클리어!', fail: '😢 턴이 모두 끝났어요', retry: '다시 하기', exit: '나가기', reward: '보상', score: 'SCORE', best: 'BEST', undo: '↩ 되돌리기', swap: '🔄 위치 바꾸기', swapHint: '바꿀 타일 2개를 차례로 터치!', over: '더 움직일 수 없어요!', win: '🎉 2048 달성!', keep: '계속 플레이 (무한 모드)', take: '보상 받고 나가기', got: '보상을 받았어요!', shuffle: '섞는 중…', hint: '스와이프 / 방향키 / WASD', paint: ['빨강', '주황', '노랑', '초록', '파랑', '남색', '보라'], dust: '마법가루' },
  jp: { puzT: '🎍 パンダの竹マッチ3', penT: '🧊 ペンギンの氷上2048', moves: '残りターン', goal: '目標', cheer: '🐼 パンダ応援', cheerHint: 'ブロック20個ごとにチャージ！', combo: n => n + '連鎖！', clear: '🎉 クリア！', fail: '😢 ターンが終わりました', retry: 'もう一度', exit: '出る', reward: '報酬', score: 'SCORE', best: 'BEST', undo: '↩ 元に戻す', swap: '🔄 入れ替え', swapHint: '入れ替えるタイルを2つ順にタッチ！', over: 'もう動かせません！', win: '🎉 2048達成！', keep: '続ける（無限モード）', take: '報酬を受け取って出る', got: '報酬を受け取りました！', shuffle: 'シャッフル中…', hint: 'スワイプ / 矢印キー / WASD', paint: ['赤', 'オレンジ', '黄', '緑', '青', '藍', '紫'], dust: '魔法の粉' },
  en: { puzT: "🎍 Panda's Bamboo Match-3", penT: "🧊 Penguin's Ice 2048", moves: 'Moves', goal: 'Goal', cheer: '🐼 Panda Cheer', cheerHint: 'Charges every 20 blocks!', combo: n => 'Combo x' + n + '!', clear: '🎉 Cleared!', fail: '😢 Out of moves', retry: 'Retry', exit: 'Exit', reward: 'Reward', score: 'SCORE', best: 'BEST', undo: '↩ Undo', swap: '🔄 Swap', swapHint: 'Tap two tiles to swap them!', over: 'No more moves!', win: '🎉 2048!', keep: 'Keep playing (endless)', take: 'Take reward & exit', got: 'Reward received!', shuffle: 'Shuffling…', hint: 'Swipe / Arrows / WASD', paint: ['Red', 'Orange', 'Yellow', 'Green', 'Blue', 'Indigo', 'Violet'], dust: 'Magic dust' }
};
const MT = () => MG_T[OPT.lang] || MG_T.ko;
const MG_SPOTS = [{ id: 'pandaPuzzle', x: 606, y: 235 }, { id: 'penguin2048', x: 1438, y: 1525 }];
function mgEnsureSpots() {   // npc_panda / npc_penguin 오브젝트 유무와 상관없이 두 집 문 앞에 상호작용 스팟 보장
  for (const m of MG_SPOTS) if (!ISL.spots.some(s => s.id === m.id)) ISL.spots.push({ id: m.id, x: m.x, y: m.y, r: 58, label: 'play', auto: false });
}
function mgFrame(title) {   // 세로형 동화 액자 팝업
  const p = panel(title, true);
  p.style.cssText += 'width:356px!important;min-height:610px!important;max-height:625px!important;background-size:118% 105%!important;background-position:center top!important;overflow:hidden!important;padding:60px 28px 16px!important;box-sizing:border-box!important;text-align:center!important;z-index:60!important;touch-action:none;user-select:none;-webkit-user-select:none;';
  if (A.ui.lv_up) p.style.backgroundImage = `url(${U(A.ui.lv_up)})`;
  const h2 = p.querySelector('h2'); if (h2) h2.style.cssText = 'margin:14px 0 12px!important;font-size:14px!important;line-height:1!important;';
  return p;
}
function mgBtn(txt, fn, bg) {
  const b = el('div', '', txt); b.style.cssText = `display:inline-block;padding:7px 12px;margin:3px;border-radius:10px;background:${bg || '#ff9fc6'};color:#fff;border:2px solid #fff;font-size:12px;font-weight:bold;cursor:pointer;box-shadow:0 3px 0 rgba(60,30,50,.4);touch-action:manipulation;text-shadow:0 1px 0 rgba(0,0,0,.25);`;
  let last = 0; const fire = ev => { ev.stopPropagation(); if (ev.cancelable) ev.preventDefault(); const n = performance.now(); if (n - last < 220) return; last = n; if (b._off) return; sfx('click'); fn(); };
  b.addEventListener('pointerdown', fire); b.addEventListener('click', fire); b.addEventListener('touchstart', fire, { passive: false }); return b;
}
const mgSleep = ms => new Promise(r => setTimeout(r, ms));
let MG = null;   // 현재 열린 미니게임 상태 {kind, dead, cleanup}
function mgClose() { if (MG) { MG.dead = true; if (MG.cleanup) MG.cleanup(); MG = null; } closePop(); saveGame(); }
function mgGive(paints, dust) {
  const s = islSave(); for (const [k, n] of Object.entries(paints)) { s.islandPaint[k] += n; s.paint += n * 2; }
  s.magicDust = (s.magicDust || 0) + dust; saveGame(); sfx('lvl'); vib([20, 30, 40]);
}
function mgRewardText(paints, dust) { const t = MT(); return Object.entries(paints).map(([k, n]) => t.paint[ISL_PAINT.indexOf(k)] + ' +' + n).join(' · ') + ' · ' + t.dust + ' +' + dust; }

/* ---------- 🐼 3매치 ---------- */
const PZ = { C: 6, R: 7, SZ: 48, ICON: ['🎍', '🍎', '🥕', '⭐', '💧', '🍇'], COL: ['#bff0b0', '#ffc2c2', '#ffd9a8', '#fff3a0', '#b8e2ff', '#e3c9ff'], MOVES: 18, GOAL: [18, 15] };
function pandaPuzzle() {
  const t = MT(), C = PZ.C, R = PZ.R, SZ = PZ.SZ, g = { dead: false };
  MG = g; const p = mgFrame(t.puzT);
  const st = { grid: [], moves: PZ.MOVES, goal: [PZ.GOAL[0], PZ.GOAL[1]], cleared: 0, charges: 0, busy: false, sel: null, over: false };
  const head = el('div', ''); head.style.cssText = 'display:flex;justify-content:space-between;align-items:center;font-size:12px;color:#4a2c18;margin-bottom:6px;padding:0 4px;';
    const info = el('div', ''), mv = el('div', ''); head.append(info, mv);
  const board = el('div', ''); board.style.cssText = `position:relative;width:${C * SZ}px;height:${R * SZ}px;margin:0 auto;background:rgba(255,248,226,.92);border:3px solid #b98b62;border-radius:12px;overflow:hidden;touch-action:none;`;
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const bg = el('div', ''); bg.style.cssText = `position:absolute;left:${c * SZ}px;top:${r * SZ}px;width:${SZ}px;height:${SZ}px;background:${(r + c) % 2 ? 'rgba(255,236,196,.9)' : 'rgba(255,246,222,.9)'};`; board.appendChild(bg); }
  const msg = el('div', ''); msg.style.cssText = 'position:absolute;left:0;right:0;top:40%;text-align:center;font-size:26px;font-weight:bold;color:#ff4f9a;text-shadow:0 2px 0 #fff,0 0 8px #fff;pointer-events:none;opacity:0;transition:opacity .2s,transform .2s;z-index:5;'; board.appendChild(msg);
  const flash = (txt, ms) => { msg.textContent = txt; msg.style.opacity = 1; msg.style.transform = 'scale(1.15)'; setTimeout(() => { msg.style.opacity = 0; msg.style.transform = 'scale(1)'; }, ms || 600); };
  const foot = el('div', ''); foot.style.cssText = 'margin-top:8px;display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap;';
  const gauge = el('div', ''); gauge.style.cssText = 'width:100%;height:8px;border-radius:5px;background:#e8d6b8;overflow:hidden;margin-top:6px;'; const gf = el('div', ''); gf.style.cssText = 'height:100%;width:0;background:linear-gradient(90deg,#ffb3c7,#ffd27a);transition:width .25s;'; gauge.appendChild(gf);
  const cheerBtn = mgBtn(t.cheer, () => cheer(), '#7bc67b');
  const exitBtn = mgBtn(t.exit, mgClose, '#b0a090'); foot.append(cheerBtn, exitBtn);
  const hint = el('div', '', t.cheerHint); hint.style.cssText = 'font-size:9.5px;color:#7a5846;margin-top:3px;';
  const ico = c => `<span style="font-size:15px">${PZ.ICON[c]}</span>`;
  const upd = () => {
    info.innerHTML = `<b>${t.goal}</b> ${ico(0)} <b>${Math.max(0, st.goal[0])}</b> &nbsp;${ico(1)} <b>${Math.max(0, st.goal[1])}</b>`;
    mv.innerHTML = `${t.moves} <b style="font-size:15px;color:#e04885">${st.moves}</b>`;
    gf.style.width = Math.min(100, (st.cleared % 20) / 20 * 100 + (st.charges > 0 ? 100 : 0)) + '%';
    cheerBtn.textContent = t.cheer + (st.charges ? ' x' + st.charges : ''); cheerBtn._off = !st.charges; cheerBtn.style.opacity = st.charges ? 1 : .45;
  };
  const mkTile = (ty, sp) => { const d = el('div', ''); d.style.cssText = `position:absolute;width:${SZ - 6}px;height:${SZ - 6}px;left:3px;top:3px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:26px;transition:transform .2s ease-in,opacity .18s;will-change:transform;box-sizing:border-box;`; const o = { ty, sp: sp || '', el: d }; paintTile(o); board.appendChild(d); return o; };
  const paintTile = o => {
    const d = o.el;
    if (o.sp === 'r') { d.style.background = 'conic-gradient(#ff6b6b,#ffd93d,#6bcB77,#4d96ff,#c77dff,#ff6b6b)'; d.style.border = '2px solid #fff'; d.textContent = '🌈'; d.style.boxShadow = '0 0 10px #fff'; return; }
    d.style.background = PZ.COL[o.ty]; d.style.border = '2px solid rgba(120,80,50,.45)'; d.style.boxShadow = o.sp ? '0 0 9px 2px #fff7b0,inset 0 0 6px #fff' : 'inset 0 -3px 0 rgba(0,0,0,.08)';
    d.innerHTML = PZ.ICON[o.ty] + (o.sp ? `<b style="position:absolute;right:2px;bottom:-1px;font-size:12px;color:#e04885;text-shadow:0 0 3px #fff">${o.sp === 'h' ? '↔' : '↕'}</b>` : '');
  };
  const place = (o, r, c, instant) => { if (instant) o.el.style.transition = 'none'; o.el.style.transform = `translate(${c * SZ}px,${r * SZ}px)`; if (instant) { void o.el.offsetWidth; o.el.style.transition = 'transform .2s ease-in,opacity .18s'; } o.r = r; o.c = c; };
  const runs = () => {   // 3개 이상 일치 검사 → {set, runs[]}
    const hit = new Set(), rs = [], G = st.grid;
    for (let r = 0; r < R; r++) for (let c = 0; c < C;) { const o = G[r][c]; if (!o || o.sp === 'r') { c++; continue; } let k = c; while (k + 1 < C && G[r][k + 1] && G[r][k + 1].sp !== 'r' && G[r][k + 1].ty === o.ty) k++; if (k - c >= 2) { rs.push({ dir: 'h', r, c, n: k - c + 1, ty: o.ty }); for (let i = c; i <= k; i++) hit.add(r * C + i); } c = k + 1; }
    for (let c = 0; c < C; c++) for (let r = 0; r < R;) { const o = G[r][c]; if (!o || o.sp === 'r') { r++; continue; } let k = r; while (k + 1 < R && G[k + 1][c] && G[k + 1][c].sp !== 'r' && G[k + 1][c].ty === o.ty) k++; if (k - r >= 2) { rs.push({ dir: 'v', r, c, n: k - r + 1, ty: o.ty }); for (let i = r; i <= k; i++) hit.add(i * C + c); } r = k + 1; }
    return { hit, rs };
  };
  const fill = () => {   // 시작 판 생성(초기 3매치 없음)
    for (const row of st.grid) for (const o of row) if (o) o.el.remove();
    st.grid = []; for (let r = 0; r < R; r++) { st.grid.push([]); for (let c = 0; c < C; c++) { let ty; do { ty = rint(0, 5); } while ((c >= 2 && st.grid[r][c - 1].ty === ty && st.grid[r][c - 2].ty === ty) || (r >= 2 && st.grid[r - 1][c].ty === ty && st.grid[r - 2][c].ty === ty)); const o = mkTile(ty); st.grid[r].push(o); place(o, r, c, true); } }
  };
  const hasMove = () => {
    const G = st.grid, ok = (a, b) => { const A_ = G[a[0]][a[1]], B_ = G[b[0]][b[1]]; if (A_.sp === 'r' || B_.sp === 'r') return true; G[a[0]][a[1]] = B_; G[b[0]][b[1]] = A_; const h = runs().hit.size > 0; G[a[0]][a[1]] = A_; G[b[0]][b[1]] = B_; return h; };
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { if (c + 1 < C && ok([r, c], [r, c + 1])) return true; if (r + 1 < R && ok([r, c], [r + 1, c])) return true; } return false;
  };
  const clearSet = async (set, makes) => {   // 특수 블록 연쇄까지 확장 후 제거 + 목표 집계
    const G = st.grid, q = [...set];
    for (let i = 0; i < q.length; i++) { const k = q[i], o = G[(k / C) | 0][k % C]; if (!o) continue; if (o.sp === 'h') for (let c = 0; c < C; c++) { const kk = ((k / C) | 0) * C + c; if (!set.has(kk)) { set.add(kk); q.push(kk); } } if (o.sp === 'v') for (let r = 0; r < R; r++) { const kk = r * C + k % C; if (!set.has(kk)) { set.add(kk); q.push(kk); } } }
    const keep = new Map(makes.map(m => [m.r * C + m.c, m]));
    let n = 0; sfx('pick');
    for (const k of set) {
      const r = (k / C) | 0, c = k % C, o = G[r][c]; if (!o) continue;
      if (keep.has(k)) { const m = keep.get(k); o.sp = m.sp; if (m.sp === 'r') o.ty = -1; paintTile(o); o.el.style.transform += ' scale(1.25)'; setTimeout(() => o && place(o, o.r, o.c), 160); continue; }
      if (o.ty >= 0) { if (o.ty === 0) st.goal[0]--; if (o.ty === 1) st.goal[1]--; }
      n++; o.el.style.opacity = 0; o.el.style.transform += ' scale(.2) rotate(120deg)'; G[r][c] = null; setTimeout(() => o.el.remove(), 220);
      for (let i = 0; i < 3; i++) { const sp = el('div', '', '✨'); sp.style.cssText = `position:absolute;left:${c * SZ + 14}px;top:${r * SZ + 12}px;font-size:12px;pointer-events:none;transition:transform .4s,opacity .4s;`; board.appendChild(sp); requestAnimationFrame(() => { sp.style.transform = `translate(${rnd(-30, 30)}px,${rnd(-30, 30)}px)`; sp.style.opacity = 0; }); setTimeout(() => sp.remove(), 450); }
    }
    const before = Math.floor(st.cleared / 20); st.cleared += n; st.charges += Math.floor(st.cleared / 20) - before;
    upd(); await mgSleep(240);
  };
  const gravity = async () => {
    const G = st.grid;
    for (let c = 0; c < C; c++) {
      let w = R - 1; for (let r = R - 1; r >= 0; r--) if (G[r][c]) { if (w !== r) { G[w][c] = G[r][c]; G[r][c] = null; place(G[w][c], w, c); } w--; }
      for (let r = w, k = 1; r >= 0; r--, k++) { const o = mkTile(rint(0, 5)); place(o, -k, c, true); G[r][c] = o; place(o, r, c); }
    }
    await mgSleep(260);
  };
  const resolve = async (first) => {   // 연쇄 해소 루프
    let combo = 0;
    for (;;) {
      if (g.dead) return;
      const { hit, rs } = runs(); if (!hit.size) break; combo++;
      if (combo > 1) { flash(t.combo(combo), 500); sfx('lvl'); }
      const makes = [];
      for (const m of rs) {   // 4매치=줄무늬, 5매치=무지개 구슬
        if (m.n >= 4) { let pr = null; if (first && combo === 1 && first.some(f => m.dir === 'h' ? f[0] === m.r && f[1] >= m.c && f[1] < m.c + m.n : f[1] === m.c && f[0] >= m.r && f[0] < m.r + m.n)) pr = first.find(f => m.dir === 'h' ? f[0] === m.r && f[1] >= m.c && f[1] < m.c + m.n : f[1] === m.c && f[0] >= m.r && f[0] < m.r + m.n);
          const pos = pr ? { r: pr[0], c: pr[1] } : (m.dir === 'h' ? { r: m.r, c: m.c + 1 } : { r: m.r + 1, c: m.c }); makes.push({ r: pos.r, c: pos.c, sp: m.n >= 5 ? 'r' : (m.dir === 'h' ? 'v' : 'h') }); }
      }
      await clearSet(hit, makes); await gravity();
    }
  };
  const swapTiles = async (a, b, noMove) => {
    const G = st.grid, A_ = G[a[0]][a[1]], B_ = G[b[0]][b[1]]; G[a[0]][a[1]] = B_; G[b[0]][b[1]] = A_; place(A_, b[0], b[1]); place(B_, a[0], a[1]); await mgSleep(210);
  };
  const tryMove = async (a, b) => {
    if (st.busy || st.over || g.dead) return; st.busy = true; st.sel = null; selMark();
    const G = st.grid, X = G[a[0]][a[1]], Y = G[b[0]][b[1]];
    await swapTiles(a, b);
    if (X.sp === 'r' || Y.sp === 'r') {   // 🌈 무지개 구슬: 교환한 색 블록 전체 소멸
      st.moves--; upd(); const set = new Set(); const rb = X.sp === 'r' ? X : Y, other = rb === X ? Y : X;
      set.add(rb.r * C + rb.c);
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const o = G[r][c]; if (o && (other.sp === 'r' || o.ty === other.ty)) set.add(r * C + c); }
      flash('🌈', 500); await clearSet(set, []); await gravity(); await resolve(null);
    } else if (!runs().hit.size) { await swapTiles(a, b); sfx('hit'); }
    else { st.moves--; upd(); await resolve([a, b]); }
    await settle();
  };
  const settle = async () => {
    if (g.dead) return;
    if (st.goal[0] <= 0 && st.goal[1] <= 0) { win(); return; }
    if (st.moves <= 0) { lose(); return; }
    let tries = 0; while (!hasMove() && tries++ < 20) { flash(t.shuffle, 700); fill2(); await mgSleep(300); await resolve(null); }
    st.busy = false;
  };
  const fill2 = () => { const keepGoal = st.goal.slice(); fill(); st.goal = keepGoal; };
  const cheer = async () => {   // 🐼 판다 응원: 무작위 가로 1줄 공짜 싹쓸이
    if (st.busy || st.over || !st.charges || g.dead) return; st.busy = true; st.charges--; upd();
    const row = rint(0, R - 1), set = new Set(); for (let c = 0; c < C; c++) set.add(row * C + c);
    flash('🐼', 500); await clearSet(set, []); await gravity(); await resolve(null); await settle();
  };
  const win = () => {
    st.over = true; const pa = { green: 3, red: 3, yellow: 2 }; mgGive(pa, 30);
    const ov = el('div', ''); ov.style.cssText = 'position:absolute;inset:0;background:rgba(255,248,226,.93);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;z-index:9;padding:12px;font-size:12px;color:#4a2c18;';
    ov.innerHTML = `<div style="font-size:40px">🐼</div><div style="font-size:20px;font-weight:bold;color:#e04885">${t.clear}</div><div style="font-weight:bold">${t.reward}</div><div style="line-height:1.5">${mgRewardText(pa, 30)}</div>`;
    ov.append(mgBtn(t.retry, () => { ov.remove(); restart(); }), mgBtn(t.exit, mgClose, '#b0a090')); board.appendChild(ov); sfx('rescue');
  };
  const lose = () => {
    st.over = true; const ov = el('div', ''); ov.style.cssText = 'position:absolute;inset:0;background:rgba(255,248,226,.93);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;z-index:9;font-size:16px;color:#4a2c18;font-weight:bold;';
    ov.innerHTML = `<div style="font-size:36px">🐼</div><div>${t.fail}</div>`; ov.append(mgBtn(t.retry, () => { ov.remove(); restart(); }), mgBtn(t.exit, mgClose, '#b0a090')); board.appendChild(ov);
  };
  const restart = () => { Object.assign(st, { moves: PZ.MOVES, goal: [PZ.GOAL[0], PZ.GOAL[1]], cleared: 0, charges: 0, busy: false, sel: null, over: false }); fill(); upd(); };
  const selMark = () => { for (const row of st.grid) for (const o of row) if (o) o.el.style.outline = ''; if (st.sel) { const o = st.grid[st.sel[0]][st.sel[1]]; if (o) o.el.style.outline = '3px solid #ff4f9a'; } };
  // 입력: 탭(선택→인접 탭) 또는 스와이프 드래그
  let down = null;
  const cellAt = ev => { const b = board.getBoundingClientRect(), k = b.width / (C * SZ), c = Math.floor((ev.clientX - b.left) / k / SZ), r = Math.floor((ev.clientY - b.top) / k / SZ); return (r >= 0 && r < R && c >= 0 && c < C) ? [r, c] : null; };
  board.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); if (st.busy || st.over) return; const c = cellAt(ev); if (!c) return; down = { c, x: ev.clientX, y: ev.clientY, done: false }; try { board.setPointerCapture(ev.pointerId); } catch (e) { } });
  board.addEventListener('pointermove', ev => {
    if (!down || down.done) return; const dx = ev.clientX - down.x, dy = ev.clientY - down.y; if (Math.hypot(dx, dy) < 16) return; down.done = true;
    const [r, c] = down.c, d = Math.abs(dx) > Math.abs(dy) ? [0, dx > 0 ? 1 : -1] : [dy > 0 ? 1 : -1, 0], nr = r + d[0], nc = c + d[1]; st.sel = null; if (nr >= 0 && nr < R && nc >= 0 && nc < C) tryMove([r, c], [nr, nc]);
  });
  const up = ev => { if (!down) return; const d = down; down = null; if (d.done || st.busy || st.over) return; const c = d.c; sfx('click');
    if (st.sel && Math.abs(st.sel[0] - c[0]) + Math.abs(st.sel[1] - c[1]) === 1) { const a = st.sel; st.sel = null; tryMove(a, c); } else { st.sel = (st.sel && st.sel[0] === c[0] && st.sel[1] === c[1]) ? null : c; selMark(); } };
  board.addEventListener('pointerup', up); board.addEventListener('pointercancel', () => { down = null; });
  const ph = el('div', ''); ph.style.cssText = 'display:flex;align-items:center;justify-content:center;gap:8px;margin-bottom:4px;';
  const ptr = A.tok && (A.tok.happy || A.tok.normal); if (ptr) { const im = new Image(); im.src = U(ptr); im.style.cssText = 'width:34px;height:34px;object-fit:contain'; ph.appendChild(im); }
  const pe = el('span', ''); pe.textContent = '🐼'; pe.style.fontSize = '30px'; ph.appendChild(pe);
  p.append(ph, head, board, gauge, hint, foot); fill(); upd(); openPop(p);
  const pop = $('#pop'); pop.style.zIndex = 60;
  g.api = { st, runs, hasMove, tryMove, cheer, restart, fill };
  return g;
}

/* ---------- 🐧 2048 ---------- */
function penguin2048() {
  const t = MT(), N = 4, SZ = 66, GAP = 6, g = { dead: false }; MG = g; const p = mgFrame(t.penT);
  const BASE_P = 'img/pixel/Island/minigame/penguin_2048/';
  p.style.cssText += `background-image:url("${BASE_P}penguin_back.png");background-size:100% 100%;background-color:#dff4ff;`;
  const pTiles = {}, pIcons = {};
  for (let i = 1; i <= 13; i++) { loadImg(`${BASE_P}${i}.png`).then(im => { if (im) { pTiles[i] = islKey(fromImg(im), true); for (const row of st.b) for (const o of row) if (o) style(o); } }); }
  ['piece_0_0.png', 'piece_0_1.png', 'piece_1_0.png', 'piece_1_1.png'].forEach(f => {
    loadImg(BASE_P + f).then(im => {
      if (!im) return; pIcons[f] = islKey(fromImg(im), true);
      if (f === 'piece_0_0.png' && pe) { pe.textContent = ''; const im2 = new Image(); im2.src = U(pIcons[f]); im2.style.cssText = 'width:36px;height:36px;object-fit:contain'; pe.appendChild(im2); }
      if (f === 'piece_0_1.png' && uIc) uIc.src = U(pIcons[f]);
      if (f === 'piece_1_0.png' && sIc) sIc.src = U(pIcons[f]);
    });
  });
  const st = { b: [], score: 0, prev: null, hist: [], undoUsed: false, swapUsed: false, swapMode: false, swapSel: null, won: false, keep: false, over: false, busy: false, id: 0 };
  const bestV = () => ABC_SAVE.best2048 | 0;
  const hd = el('div', ''); hd.style.cssText = 'display:flex;gap:8px;justify-content:center;margin-bottom:8px;';
  const box = (lab) => { const d = el('div', ''); d.style.cssText = 'min-width:96px;padding:4px 8px;border-radius:9px;background:#d9efff;border:2px solid #8fc4e8;color:#24557a;font-size:11px;'; d.innerHTML = `${lab}<br><b class="v" style="font-size:16px">0</b>`; return d; };
  const sBox = box(t.score), bBox = box(t.best); hd.append(sBox, bBox);
  const W_ = N * SZ + (N + 1) * GAP, board = el('div', ''); board.style.cssText = `position:relative;width:${W_}px;height:${W_}px;margin:0 auto;border-radius:14px;background:linear-gradient(135deg,#bfe6ff,#e6f6ff);border:3px solid #7fb8e0;box-shadow:inset 0 0 14px #fff;touch-action:none;overflow:hidden;`;
  for (let i = 0; i < N * N; i++) { const c = el('div', ''); c.style.cssText = `position:absolute;width:${SZ}px;height:${SZ}px;left:${GAP + (i % N) * (SZ + GAP)}px;top:${GAP + ((i / N) | 0) * (SZ + GAP)}px;border-radius:9px;background:rgba(255,255,255,.55);`; board.appendChild(c); }
  const COL = { 2: ['#eaf7ff', '#4a6d8a'], 4: ['#d3eeff', '#4a6d8a'], 8: ['#a9dcff', '#fff'], 16: ['#7fc6ff', '#fff'], 32: ['#6fb1ff', '#fff'], 64: ['#7f9bff', '#fff'], 128: ['#b79bff', '#fff'], 256: ['#e08fff', '#fff'], 512: ['#ff8fd0', '#fff'], 1024: ['#ffb36b', '#fff'], 2048: ['#ffd93d', '#6a4a00'] };
  const upS = () => { sBox.querySelector('.v').textContent = st.score; bBox.querySelector('.v').textContent = bestV(); };
  const pos = (r, c) => `translate(${GAP + c * (SZ + GAP)}px,${GAP + r * (SZ + GAP)}px)`;
  const style = o => {
    const d = o.el, tier = Math.min(13, Math.max(1, Math.round(Math.log2(o.v)))), tImg = pTiles[tier];
    d.textContent = o.v; d.style.fontSize = (o.v >= 1024 ? 19 : o.v >= 128 ? 23 : 27) + 'px';
    if (tImg) {
      d.style.background = 'transparent'; d.style.backgroundImage = `url("${U(tImg)}")`; d.style.backgroundSize = '100% 100%';
      d.style.color = tier >= 11 ? '#4a2500' : '#ffffff'; d.style.textShadow = tier >= 11 ? '0 1px 0 #fff' : '0 2px 0 #6e4f3a, 0 0 4px rgba(0,0,0,.6)'; d.style.boxShadow = 'none';
    } else {
      const cc = COL[Math.min(o.v, 2048)] || ['#ffd93d', '#6a4a00']; d.style.background = cc[0]; d.style.backgroundImage = ''; d.style.color = cc[1]; d.style.textShadow = 'none';
      d.style.boxShadow = o.v >= 128 ? '0 0 10px 2px rgba(255,255,255,.9)' : 'inset 0 -3px 0 rgba(0,0,0,.08)';
    }
  };
  const mk = (r, c, v, pop_) => { const d = el('div', ''); d.style.cssText = `position:absolute;left:0;top:0;width:${SZ}px;height:${SZ}px;border-radius:9px;display:flex;align-items:center;justify-content:center;font-weight:bold;transition:transform .12s ease-out;z-index:2;box-sizing:border-box;`; const o = { r, c, v, el: d }; style(o); d.style.transform = pos(r, c) + (pop_ ? ' scale(.2)' : ''); board.appendChild(d); if (pop_) requestAnimationFrame(() => requestAnimationFrame(() => { d.style.transform = pos(r, c); })); return o; };
  const snap = () => ({ cells: st.b.map(row => row.map(o => o ? o.v : 0)), score: st.score });
  const rebuild = cells => { for (const row of st.b) for (const o of row) if (o) o.el.remove(); st.b = []; for (let r = 0; r < N; r++) { st.b.push([]); for (let c = 0; c < N; c++) st.b[r].push(cells[r][c] ? mk(r, c, cells[r][c]) : null); } };
  const addRand = () => { const e = []; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (!st.b[r][c]) e.push([r, c]); if (!e.length) return; const [r, c] = pick(e); st.b[r][c] = mk(r, c, Math.random() < .9 ? 2 : 4, true); };
  const sparkle = (r, c) => { for (let i = 0; i < 5; i++) { const s = el('div', '', '❄'); s.style.cssText = `position:absolute;left:${GAP + c * (SZ + GAP) + SZ / 2}px;top:${GAP + r * (SZ + GAP) + SZ / 2}px;font-size:11px;color:#fff;text-shadow:0 0 4px #5fb4ff;z-index:3;pointer-events:none;transition:transform .45s,opacity .45s;`; board.appendChild(s); requestAnimationFrame(() => { s.style.transform = `translate(${rnd(-34, 34)}px,${rnd(-34, 34)}px) rotate(180deg)`; s.style.opacity = 0; }); setTimeout(() => s.remove(), 500); } };
  const canMove = () => { for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const o = st.b[r][c]; if (!o) return true; if (c + 1 < N && st.b[r][c + 1] && st.b[r][c + 1].v === o.v) return true; if (r + 1 < N && st.b[r + 1][c] && st.b[r + 1][c].v === o.v) return true; } return false; };
  const move = (dir) => {   // 0 좌 1 우 2 상 3 하 — 원조 2048 규칙
    if (st.over || st.busy || st.swapMode || g.dead) return; const before = snap(); let moved = false, maxMerge = 0, mergedAny = false;
    const get = (i, j) => dir < 2 ? [i, dir === 0 ? j : N - 1 - j] : [dir === 2 ? j : N - 1 - j, i];
    const nb = []; for (let r = 0; r < N; r++) nb.push(new Array(N).fill(null));
    for (let i = 0; i < N; i++) {
      const line = []; for (let j = 0; j < N; j++) { const [r, c] = get(i, j); if (st.b[r][c]) line.push(st.b[r][c]); }
      let k = 0; const out = [];
      while (k < line.length) { if (k + 1 < line.length && line[k].v === line[k + 1].v) { out.push({ a: line[k], b: line[k + 1], v: line[k].v * 2 }); k += 2; } else { out.push({ a: line[k], v: line[k].v }); k++; } }
      out.forEach((m, j) => {
        const [r, c] = get(i, j), a = m.a; if (a.r !== r || a.c !== c || m.b) moved = true;
        a.r = r; a.c = c; a.el.style.transform = pos(r, c);
        if (m.b) { m.b.r = r; m.b.c = c; m.b.el.style.transform = pos(r, c); m.b.el.style.zIndex = 1; setTimeout(() => m.b.el.remove(), 130); a.v = m.v; a.merged = true; st.score += m.v; mergedAny = true; maxMerge = Math.max(maxMerge, m.v); setTimeout(() => { if (g.dead) return; style(a); a.el.style.transform = pos(a.r, a.c) + ' scale(1.18)'; setTimeout(() => { a.el.style.transform = pos(a.r, a.c); }, 90); sparkle(a.r, a.c); }, 120); }
        nb[r][c] = a;
      });
    }
    if (!moved) return;
    st.prev = before; st.b = nb; if (mergedAny) sfx(maxMerge >= 128 ? 'lvl' : 'pick');
    if (st.score > bestV()) { ABC_SAVE.best2048 = st.score; markSave(); }
    upS(); st.busy = true;
    setTimeout(() => { if (g.dead) return; addRand(); st.hist.push(snap()); st.busy = false; updBtns();
      if (!st.won && !st.keep && st.b.some(row => row.some(o => o && o.v >= 2048))) { win(); return; }
      if (!canMove()) lose(); }, 140);
  };
  const playReplay = async (ov) => {
    if (!st.hist.length || g.dead) return;
    ov.style.display = 'none';
    const rTxt = ({ ko: ['🎬 리플레이', '건너뛰기'], jp: ['🎬 リプレイ', 'スキップ'], en: ['🎬 Replay', 'Skip'] })[OPT.lang] || ['🎬 리플레이', '건너뛰기'];
    const bar = el('div', ''); bar.style.cssText = 'position:absolute;left:8px;right:8px;bottom:8px;padding:4px 8px;border-radius:10px;background:rgba(36,85,122,.9);color:#fff;font-size:11px;display:flex;align-items:center;justify-content:space-between;z-index:8;';
    const lbl = el('span', ''); let skip = false;
    const skBtn = mgBtn(rTxt[1], () => { skip = true; }, '#ff85b3'); skBtn.style.cssText += 'padding:3px 8px;margin:0;font-size:10px;';
    bar.append(lbl, skBtn); board.appendChild(bar);
    const delay = Math.max(45, Math.min(140, Math.floor(7000 / st.hist.length)));
    for (let i = 0; i < st.hist.length; i++) {
      if (g.dead) return; if (skip) break;
      const fr = st.hist[i]; rebuild(fr.cells); sBox.querySelector('.v').textContent = fr.score;
      lbl.textContent = `${rTxt[0]} (${i + 1}/${st.hist.length})`;
      if (i > 0 && fr.score > st.hist[i - 1].score) sfx('pick');
      await mgSleep(delay);
    }
    const last = st.hist[st.hist.length - 1]; rebuild(last.cells); sBox.querySelector('.v').textContent = last.score;
    bar.remove(); ov.style.display = 'flex';
  };
  const repLabel = ({ ko: '🎬 리플레이', jp: '🎬 リプレイ', en: '🎬 Replay' })[OPT.lang] || '🎬 리플레이';
  const win = () => {
    st.won = true; const pa = { blue: 4, indigo: 4 }; mgGive(pa, 50);
    const ov = el('div', ''); ov.style.cssText = 'position:absolute;inset:0;background:rgba(230,246,255,.94);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;z-index:9;color:#24557a;font-size:12px;padding:10px;';
    const trp = pIcons['piece_1_1.png'] ? `<img src="${U(pIcons['piece_1_1.png'])}" style="width:52px;height:52px">` : '<div style="font-size:40px">🐧</div>';
    ov.innerHTML = `${trp}<div style="font-size:20px;font-weight:bold;color:#e04885">${t.win}</div><div>${t.got}</div><div style="line-height:1.5">${mgRewardText(pa, 50)}</div>`;
    ov.append(mgBtn(t.keep, () => { st.keep = true; ov.remove(); }), mgBtn(repLabel, () => playReplay(ov), '#5fa8e0'), mgBtn(t.take, mgClose, '#7bc67b')); board.appendChild(ov); sfx('rescue');
  };
  const lose = () => { st.over = true; const ov = el('div', ''); ov.style.cssText = 'position:absolute;inset:0;background:rgba(230,246,255,.92);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;z-index:9;color:#24557a;font-size:16px;font-weight:bold;'; ov.innerHTML = `<div style="font-size:34px">🐧</div><div>${t.over}</div><div style="font-size:12px">${t.score} ${st.score}</div>`; ov.append(mgBtn(repLabel, () => playReplay(ov), '#5fa8e0'), mgBtn(t.retry, () => { ov.remove(); restart(); }), mgBtn(t.exit, mgClose, '#b0a090')); board.appendChild(ov); };
  const restart = () => { Object.assign(st, { score: 0, prev: null, hist: [], undoUsed: false, swapUsed: false, swapMode: false, swapSel: null, won: false, keep: false, over: false, busy: false }); rebuild(Array.from({ length: N }, () => new Array(N).fill(0))); addRand(); addRand(); st.hist = [snap()]; upS(); updBtns(); };
  const undoB = mgBtn(t.undo, () => { if (st.undoUsed || !st.prev || st.over || st.busy) return; st.undoUsed = true; rebuild(st.prev.cells); st.score = st.prev.score; st.prev = null; st.hist.push(snap()); upS(); updBtns(); }, '#5fa8e0');
  const uIc = new Image(); uIc.style.cssText = 'width:16px;height:16px;vertical-align:-3px;margin-right:4px;'; undoB.prepend(uIc);
  const swapB = mgBtn(t.swap, () => { if (st.swapUsed || st.over || st.busy) return; st.swapMode = !st.swapMode; st.swapSel = null; hint.textContent = st.swapMode ? t.swapHint : t.hint; clearSel(); updBtns(); }, '#9b7fe0');
  const sIc = new Image(); sIc.style.cssText = 'width:16px;height:16px;vertical-align:-3px;margin-right:4px;'; swapB.prepend(sIc);
  const exitB = mgBtn(t.exit, mgClose, '#b0a090');
  const updBtns = () => { undoB._off = st.undoUsed || !st.prev; undoB.style.opacity = undoB._off ? .4 : 1; swapB._off = st.swapUsed; swapB.style.opacity = st.swapUsed ? .4 : 1; swapB.style.outline = st.swapMode ? '3px solid #ffd93d' : ''; };
  const clearSel = () => { for (const row of st.b) for (const o of row) if (o) o.el.style.outline = ''; };
  const hint = el('div', '', t.hint); hint.style.cssText = 'font-size:10px;color:#4a6d8a;margin-top:6px;min-height:14px;';
  const foot = el('div', ''); foot.style.cssText = 'margin-top:6px;'; foot.append(undoB, swapB, exitB);
  // 입력: 스와이프 / 키보드 / 위치 바꾸기 터치
  let down = null;
  board.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); down = { x: ev.clientX, y: ev.clientY, done: false }; try { board.setPointerCapture(ev.pointerId); } catch (e) { } });
  board.addEventListener('pointermove', ev => { if (!down || down.done || st.swapMode) return; const dx = ev.clientX - down.x, dy = ev.clientY - down.y; if (Math.hypot(dx, dy) < 24) return; down.done = true; move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 0) : (dy > 0 ? 3 : 2)); });
  board.addEventListener('pointerup', ev => {
    const d = down; down = null; if (!d || d.done || !st.swapMode) return;
    const b = board.getBoundingClientRect(), k = b.width / W_, c = Math.floor(((ev.clientX - b.left) / k - GAP / 2) / (SZ + GAP)), r = Math.floor(((ev.clientY - b.top) / k - GAP / 2) / (SZ + GAP));
    if (r < 0 || r >= N || c < 0 || c >= N || !st.b[r][c]) return; sfx('click');
    if (!st.swapSel) { st.swapSel = [r, c]; st.b[r][c].el.style.outline = '3px solid #ffd93d'; return; }
    const [r0, c0] = st.swapSel; if (r0 === r && c0 === c) { st.swapSel = null; clearSel(); return; }
    const A_ = st.b[r0][c0], B_ = st.b[r][c]; st.b[r0][c0] = B_; st.b[r][c] = A_; A_.r = r; A_.c = c; B_.r = r0; B_.c = c0; A_.el.style.transform = pos(r, c); B_.el.style.transform = pos(r0, c0);
    st.swapSel = null; st.swapMode = false; st.swapUsed = true; st.hist.push(snap()); clearSel(); hint.textContent = t.hint; updBtns(); sfx('pick');
  });
  board.addEventListener('pointercancel', () => { down = null; });
  const kd = e => { const m = { ArrowLeft: 0, a: 0, A: 0, ArrowRight: 1, d: 1, D: 1, ArrowUp: 2, w: 2, W: 2, ArrowDown: 3, s: 3, S: 3 }[e.key]; if (m == null) return; e.preventDefault(); e.stopPropagation(); move(m); };
  addEventListener('keydown', kd, true); g.cleanup = () => removeEventListener('keydown', kd, true);
  const ph = el('div', ''); ph.style.cssText = 'display:flex;align-items:center;justify-content:center;gap:8px;margin-bottom:6px;';
  const ptr = A.tok && (A.tok.happy || A.tok.normal); if (ptr) { const im = new Image(); im.src = U(ptr); im.style.cssText = 'width:34px;height:34px;object-fit:contain'; ph.appendChild(im); }
  const pe = el('span', ''); pe.textContent = '🐧'; pe.style.fontSize = '30px'; ph.appendChild(pe);
  p.append(ph, hd, board, hint, foot); rebuild(Array.from({ length: N }, () => new Array(N).fill(0))); addRand(); addRand(); st.hist = [snap()]; upS(); updBtns(); openPop(p);
  $('#pop').style.zIndex = 60;
  g.api = { st, move, restart };
  return g;
}
/* ---------- ⛏️ 보석 동굴: 네온 곡괭이 × 돌 채굴 (큐브 크러쉬 룰) ---------- */
/* ---------- ⛏️ 보석 동굴: 네온 곡괭이 × 돌 채굴 (화려한 파편 + 목표 달성 후 무한 모드) ---------- */
function neonMine() {
  const C = 6, R = 7, SZ = 48, GOAL_SCORE = 600, g = { dead: false }; MG = g;
  const T_ = {
    ko: { title: '네온 보석 채굴', moves: '남은 턴', endless: '∞ 무한 채굴', goal: '목표', score: '점수', best: '최고', unlock: '✨ 목표 달성! 무한 모드 해방!', over: '⛏️ 채굴 종료!', noMove: '더 이상 움직일 수 없어요!', reward: '획득한 물감 가루', retry: '다시 채굴', exit: '나가기', combo: n => n + '연쇄 깡!!', paint: ['빨강', '주황', '노랑', '초록', '파랑', '남색', '보라'], dust: '마법가루' },
    jp: { title: 'ネオン宝石採掘', moves: '残りターン', endless: '∞ 無限採掘', goal: '目標', score: 'スコア', best: '最高', unlock: '✨ 目標達成！無限モード解放！', over: '⛏️ 採掘終了！', noMove: 'もう動かせません！', reward: '獲得した絵の具の粉', retry: 'もう一度', exit: '出る', combo: n => n + '連鎖カンッ!!', paint: ['赤', 'オレンジ', '黄', '緑', '青', '藍', '紫'], dust: '魔法の粉' },
    en: { title: 'Neon Gem Mining', moves: 'Moves', endless: '∞ Endless', goal: 'Goal', score: 'Score', best: 'Best', unlock: '✨ Goal Reached! Endless Mode!', over: '⛏️ Mining Finished!', noMove: 'No more moves!', reward: 'Paint Dust Earned', retry: 'Mine Again', exit: 'Exit', combo: n => 'CLANG x' + n + '!', paint: ['Red', 'Orange', 'Yellow', 'Green', 'Blue', 'Indigo', 'Violet'], dust: 'Magic dust' }
  }[OPT.lang] || { title: '네온 보석 채굴', moves: '남은 턴', endless: '∞ 무한 채굴', goal: '목표', score: '점수', best: '최고', unlock: '✨ 목표 달성! 무한 모드 해방!', over: '⛏️ 채굴 종료!', noMove: '더 이상 움직일 수 없어요!', reward: '획득한 물감 가루', retry: '다시 채굴', exit: '나가기', combo: n => n + '연쇄 깡!!', paint: ['빨강', '주황', '노랑', '초록', '파랑', '남색', '보라'], dust: '마법가루' };
  const NEON = ['#ff3b8d', '#ff8c3b', '#ffe63b', '#38f276', '#2ec4ff', '#6366f1', '#d946ef'];

  const p = mgFrame(T_.title);
  const BASE_M = 'img/pixel/Island/minigame/neon_mine/';
  p.style.cssText += `background-image:url("${BASE_M}mine_back.png");background-size:100% 100%;background-color:#120d24;`;
  const mIcons = {};
  ['piece_0_0.png', 'piece_0_1.png', 'piece_1_0.png', 'piece_1_1.png'].forEach(f => { loadImg(BASE_M + f).then(im => { if (im) mIcons[f] = islKey(im); }); });
  const st = { grid: [], moves: 20, score: 0, hits: new Array(7).fill(0), busy: false, sel: null, over: false, endless: false };

  const hd = el('div', '');
  hd.style.cssText = 'display:flex;justify-content:space-between;align-items:center;font-size:11.5px;color:#fff;background:#181230;border:2px solid #6366f1;border-radius:10px;padding:6px 10px;margin-bottom:6px;box-shadow:0 0 12px rgba(99,102,241,.55);';
  const scEl = el('div', ''), mvEl = el('div', '');
  hd.append(scEl, mvEl);

  const board = el('div', '');
  board.style.cssText = `position:relative;width:${C * SZ}px;height:${R * SZ}px;margin:0 auto;background:radial-gradient(circle at 50% 45%,#1d1638,#0e0a1c);border:2.5px solid #2ec4ff;border-radius:12px;overflow:hidden;box-shadow:0 0 18px rgba(46,196,255,.45),inset 0 0 22px rgba(0,0,0,.85);touch-action:none;`;

  const banner = el('div', '');
  banner.style.cssText = 'position:absolute;left:0;right:0;top:38%;text-align:center;font-size:20px;font-weight:bold;color:#fff;text-shadow:0 0 10px #2ec4ff,0 0 22px #ff3b8d;pointer-events:none;opacity:0;transition:opacity .2s,transform .2s;z-index:8;padding:0 8px;';
  board.appendChild(banner);
  const flash = (txt, ms) => { banner.textContent = txt; banner.style.opacity = 1; banner.style.transform = 'scale(1.12)'; setTimeout(() => { banner.style.opacity = 0; banner.style.transform = 'scale(1)'; }, ms || 650); };

  const upd = () => {
    const best = Math.max(ABC_SAVE.bestMine | 0, st.score);
    const goalTag = st.endless ? `<span style="color:#38f276">✔</span>` : `<span style="color:#ffe63b">/${GOAL_SCORE}</span>`;
    const pk = mIcons['piece_0_0.png'] ? `<img src="${U(mIcons['piece_0_0.png'])}" style="width:16px;height:16px;vertical-align:-3px;margin-right:3px">` : '';
    scEl.innerHTML = `${pk}${T_.score} <b style="color:#2ec4ff;text-shadow:0 0 6px #2ec4ff">${st.score}</b>${goalTag} <small style="color:#a5b4fc">(${T_.best} ${best})</small>`;
    mvEl.innerHTML = st.endless
      ? `<b style="color:#38f276;text-shadow:0 0 8px #38f276">${T_.endless}</b>`
      : `${T_.moves} <b style="color:#ff3b8d;text-shadow:0 0 6px #ff3b8d;font-size:15px">${st.moves}</b>`;
  };

  const neonSvg = (col, dir, hit, sp) => {
    const c = sp === 'all' ? '#ffffff' : NEON[col];
    const fl = dir < 0 ? 'transform="translate(48,0) scale(-1,1)"' : '';
    if (sp) {
      const label = sp === 'line' ? '↔↕' : '🌈';
      return `<svg viewBox="0 0 48 48" width="44" height="44" style="filter:drop-shadow(0 0 6px ${c}) drop-shadow(0 0 14px ${c});overflow:visible">
        <g stroke="${c}" stroke-width="2.2" fill="${c}28">
          <polygon points="24,5 41,15 41,33 24,43 7,33 7,15"/>
          <circle cx="24" cy="24" r="10"/>
        </g>
        <text x="24" y="28" text-anchor="middle" fill="#fff" font-size="13" font-weight="bold">${label}</text>
      </svg>`;
    }
    if (hit) {
      return `<svg viewBox="0 0 48 48" width="44" height="44" style="filter:drop-shadow(0 0 7px #fff) drop-shadow(0 0 14px ${c});overflow:visible">
        <g ${fl} stroke="${c}" stroke-width="2.2" fill="${c}35" stroke-linecap="round" stroke-linejoin="round">
          <polygon points="10,42 14,32 24,29 35,33 39,42"/>
          <line x1="8" y1="15" x2="27" y2="21"/>
          <path d="M22,12 Q28,20 26,31 Q23,22 18,15 Z"/>
          <line x1="21" y1="27" x2="12" y2="20" stroke="#fff"/><line x1="31" y1="27" x2="40" y2="20" stroke="#fff"/><line x1="26" y1="25" x2="26" y2="14" stroke="#fff"/>
        </g></svg>`;
    }
    return `<svg viewBox="0 0 48 48" width="44" height="44" style="filter:drop-shadow(0 0 4px ${c}) drop-shadow(0 0 8px ${c}99);overflow:visible">
      <g ${fl} stroke="${c}" stroke-width="2" fill="${c}18" stroke-linecap="round" stroke-linejoin="round">
        <polygon points="11,42 15,33 24,30 34,33 38,42"/>
        <line x1="11" y1="27" x2="28" y2="12"/>
        <path d="M18,9 Q28,10 34,21 L31,23 Q26,14 17,12 Z"/>
      </g></svg>`;
  };
  const mkTile = (col, dir, sp) => {
    const d = el('div', '');
    d.style.cssText = `position:absolute;width:${SZ}px;height:${SZ}px;left:0;top:0;display:flex;align-items:center;justify-content:center;transition:transform .18s ease-out,opacity .18s;will-change:transform;cursor:pointer;`;
    const o = { col, dir, sp: sp || '', el: d };
    d.innerHTML = neonSvg(col, dir, false, o.sp);
    board.appendChild(d); return o;
  };
  const place = (o, r, c, inst) => {
    if (inst) o.el.style.transition = 'none';
    o.el.style.transform = `translate(${c * SZ}px,${r * SZ}px)`;
    if (inst) { void o.el.offsetWidth; o.el.style.transition = 'transform .18s ease-out,opacity .18s'; }
    o.r = r; o.c = c;
  };
  const findRuns = () => {
    const hit = new Set(), rs = [], G = st.grid;
    for (let r = 0; r < R; r++) for (let c = 0; c < C;) {
      const o = G[r][c]; if (!o || o.sp === 'all') { c++; continue; }
      let k = c; while (k + 1 < C && G[r][k + 1] && G[r][k + 1].sp !== 'all' && G[r][k + 1].col === o.col) k++;
      if (k - c >= 2) { rs.push({ dir: 'h', r, c, n: k - c + 1, col: o.col }); for (let i = c; i <= k; i++) hit.add(r * C + i); }
      c = k + 1;
    }
    for (let c = 0; c < C; c++) for (let r = 0; r < R;) {
      const o = G[r][c]; if (!o || o.sp === 'all') { r++; continue; }
      let k = r; while (k + 1 < R && G[k + 1][c] && G[k + 1][c].sp !== 'all' && G[k + 1][c].col === o.col) k++;
      if (k - r >= 2) { rs.push({ dir: 'v', r, c, n: k - r + 1, col: o.col }); for (let i = r; i <= k; i++) hit.add(i * C + c); }
      r = k + 1;
    }
    return { hit, rs };
  };
  const hasMove = () => {
    const G = st.grid, ok = (a, b) => {
      const A_ = G[a[0]][a[1]], B_ = G[b[0]][b[1]];
      if (A_.sp === 'all' || B_.sp === 'all') return true;
      G[a[0]][a[1]] = B_; G[b[0]][b[1]] = A_; const h = findRuns().hit.size > 0; G[a[0]][a[1]] = A_; G[b[0]][b[1]] = B_; return h;
    };
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { if (c + 1 < C && ok([r, c], [r, c + 1])) return true; if (r + 1 < R && ok([r, c], [r + 1, c])) return true; }
    return false;
  };
  const fill = () => {
    for (const row of st.grid) for (const o of row) if (o) o.el.remove();
    st.grid = [];
    for (let r = 0; r < R; r++) {
      st.grid.push([]);
      for (let c = 0; c < C; c++) {
        let col;
        do { col = rint(0, 6); } while ((c >= 2 && st.grid[r][c - 1].col === col && st.grid[r][c - 2].col === col) || (r >= 2 && st.grid[r - 1][c].col === col && st.grid[r - 2][c].col === col));
        const o = mkTile(col, Math.random() < .5 ? 1 : -1);
        st.grid[r].push(o); place(o, r, c, true);
      }
    }
    if (!hasMove()) fill();
  };
  const spawnHitFx = (r, c, nc, pts) => {
    const cx = c * SZ + 24, cy = r * SZ + 28;
    const ring = el('div', '');
    ring.style.cssText = `position:absolute;left:${cx - 8}px;top:${cy - 8}px;width:16px;height:16px;border-radius:50%;border:2.5px solid ${nc};box-shadow:0 0 12px ${nc},inset 0 0 8px ${nc};pointer-events:none;transition:transform .38s ease-out,opacity .38s ease-out;z-index:4;`;
    board.appendChild(ring);
    requestAnimationFrame(() => { ring.style.transform = 'scale(3.4)'; ring.style.opacity = 0; });
    setTimeout(() => ring.remove(), 400);

    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * TAU + rnd(-.3, .3), dist = rnd(26, 46);
      const sp = el('div', '');
      sp.style.cssText = `position:absolute;left:${cx}px;top:${cy}px;width:8px;height:2.2px;background:#fff;box-shadow:0 0 8px ${nc},0 0 14px ${nc};border-radius:2px;pointer-events:none;transform:rotate(${ang}rad);transition:transform .36s cubic-bezier(.15,.85,.35,1),opacity .36s;z-index:5;`;
      board.appendChild(sp);
      requestAnimationFrame(() => { sp.style.transform = `translate(${Math.cos(ang) * dist}px,${Math.sin(ang) * dist}px) rotate(${ang}rad) scaleX(.3)`; sp.style.opacity = 0; });
      setTimeout(() => sp.remove(), 380);
    }
    for (let i = 0; i < 4; i++) {
      const sh = el('div', '');
      sh.style.cssText = `position:absolute;left:${cx - 3}px;top:${cy - 3}px;width:6px;height:6px;background:${nc};border:1px solid #fff;box-shadow:0 0 8px ${nc};pointer-events:none;transition:transform .42s ease-out,opacity .42s;z-index:5;`;
      board.appendChild(sh);
      requestAnimationFrame(() => { sh.style.transform = `translate(${rnd(-36, 36)}px,${rnd(-38, 18)}px) rotate(${rint(120, 360)}deg) scale(.4)`; sh.style.opacity = 0; });
      setTimeout(() => sh.remove(), 440);
    }

    const pt = el('div', '', '+' + pts);
    pt.style.cssText = `position:absolute;left:${cx - 18}px;top:${cy - 18}px;width:36px;text-align:center;font-size:11px;font-weight:bold;color:#fff;text-shadow:0 0 6px ${nc},0 0 10px ${nc};pointer-events:none;transition:transform .45s ease-out,opacity .45s;z-index:6;`;
    board.appendChild(pt);
    requestAnimationFrame(() => { pt.style.transform = 'translateY(-22px) scale(1.15)'; pt.style.opacity = 0; });
    setTimeout(() => pt.remove(), 460);
  };
  const clearSet = async (set, makes, combo) => {
    const G = st.grid, q = [...set];
    for (let i = 0; i < q.length; i++) {
      const k = q[i], r = (k / C) | 0, c = k % C, o = G[r][c]; if (!o) continue;
      if (o.sp === 'line') {
        for (let cc = 0; cc < C; cc++) if (!set.has(r * C + cc)) { set.add(r * C + cc); q.push(r * C + cc); }
        for (let rr = 0; rr < R; rr++) if (!set.has(rr * C + c)) { set.add(rr * C + c); q.push(rr * C + c); }
      }
    }
    const keep = new Map(makes.map(m => [m.r * C + m.c, m]));
    sfx('drill'); vib(18);
    board.style.transform = 'translateY(3px)'; setTimeout(() => board.style.transform = '', 85);
    for (const k of set) {
      const r = (k / C) | 0, c = k % C, o = G[r][c]; if (!o) continue;
      if (keep.has(k)) {
        const m = keep.get(k); o.sp = m.sp; if (m.sp === 'all') o.col = -1;
        o.el.innerHTML = neonSvg(o.col, o.dir, false, o.sp);
        o.el.style.transform += ' scale(1.28)'; setTimeout(() => o && place(o, o.r, o.c), 180);
        continue;
      }
      const pts = 15 * combo;
      if (o.col >= 0) { st.hits[o.col]++; st.score += pts; }
      o.el.innerHTML = neonSvg(Math.max(0, o.col), o.dir, true, '');
      spawnHitFx(r, c, NEON[Math.max(0, o.col)], pts);
    }
    await mgSleep(180);
    for (const k of set) {
      if (keep.has(k)) continue;
      const r = (k / C) | 0, c = k % C, o = G[r][c]; if (!o) continue;
      o.el.style.opacity = 0; o.el.style.transform += ' scale(1.3)'; G[r][c] = null; setTimeout(() => o.el.remove(), 180);
    }
    if (!st.endless && st.score >= GOAL_SCORE) {
      st.endless = true; sfx('rescue'); vib([25, 40, 60]);
      flash(T_.unlock, 1100);
    }
    upd(); await mgSleep(180);
  };
  const gravity = async () => {
    const G = st.grid;
    for (let c = 0; c < C; c++) {
      let w = R - 1;
      for (let r = R - 1; r >= 0; r--) if (G[r][c]) { if (w !== r) { G[w][c] = G[r][c]; G[r][c] = null; place(G[w][c], w, c); } w--; }
      for (let r = w, k = 1; r >= 0; r--, k++) { const o = mkTile(rint(0, 6), Math.random() < .5 ? 1 : -1); place(o, -k, c, true); G[r][c] = o; place(o, r, c); }
    }
    await mgSleep(220);
  };
  const resolve = async (first) => {
    let combo = 0;
    for (;;) {
      if (g.dead) return;
      const { hit, rs } = findRuns(); if (!hit.size) break;
      combo++; if (combo > 1) { flash(T_.combo(combo)); sfx('lvl'); }
      const makes = [];
      for (const m of rs) if (m.n >= 4) {
        const pr = (first && combo === 1) ? first.find(f => m.dir === 'h' ? f[0] === m.r && f[1] >= m.c && f[1] < m.c + m.n : f[1] === m.c && f[0] >= m.r && f[0] < m.r + m.n) : null;
        const pos = pr ? { r: pr[0], c: pr[1] } : (m.dir === 'h' ? { r: m.r, c: m.c + 1 } : { r: m.r + 1, c: m.c });
        makes.push({ r: pos.r, c: pos.c, sp: m.n >= 5 ? 'all' : 'line' });
      }
      await clearSet(hit, makes, combo); await gravity();
    }
  };
  const swapTiles = async (a, b) => {
    const G = st.grid, A_ = G[a[0]][a[1]], B_ = G[b[0]][b[1]];
    G[a[0]][a[1]] = B_; G[b[0]][b[1]] = A_; place(A_, b[0], b[1]); place(B_, a[0], a[1]); await mgSleep(190);
  };
  const trySwap = async (a, b) => {
    if (st.busy || st.over || g.dead) return;
    st.busy = true; st.sel = null; selMark();
    const G = st.grid, X = G[a[0]][a[1]], Y = G[b[0]][b[1]];
    await swapTiles(a, b);
    if (X.sp === 'all' || Y.sp === 'all') {
      if (!st.endless) st.moves--;
      upd(); const set = new Set(), rb = X.sp === 'all' ? X : Y, ot = rb === X ? Y : X;
      set.add(rb.r * C + rb.c);
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (G[r][c] && (ot.sp === 'all' || G[r][c].col === ot.col)) set.add(r * C + c);
      await clearSet(set, [], 2); await gravity(); await resolve(null);
    } else if (!findRuns().hit.size) { await swapTiles(a, b); sfx('hit'); st.busy = false; return; }
    else { if (!st.endless) st.moves--; upd(); await resolve([a, b]); }

    if (!st.endless && st.moves <= 0) { finishMine(''); return; }
    if (!hasMove()) {
      if (st.endless) { finishMine(T_.noMove); return; }
      let t = 0; while (!hasMove() && t++ < 15) { fill(); await mgSleep(200); }
    }
    st.busy = false;
  };
  const finishMine = (reason) => {
    st.over = true;
    const isNewBest = st.score > (ABC_SAVE.bestMine | 0);
    if (isNewBest) ABC_SAVE.bestMine = st.score;
    const cleared = st.score >= GOAL_SCORE;
    const rank = st.score >= 2200 ? 'S+' : st.score >= 1500 ? 'S' : st.score >= 1000 ? 'A' : cleared ? 'B' : 'C';
    const totalBags = rank === 'S+' ? 12 : rank === 'S' ? 9 : rank === 'A' ? 7 : cleared ? 5 : 2;
    const dust = rank === 'S+' ? 90 : rank === 'S' ? 65 : rank === 'A' ? 45 : cleared ? 30 : 10;
    const sorted = st.hits.map((cnt, i) => ({ i, cnt })).sort((x, y) => y.cnt - x.cnt);
    const pa = {};
    for (let k = 0; k < totalBags; k++) { const key = ISL_PAINT[sorted[k % 4].i]; pa[key] = (pa[key] || 0) + 1; }
    mgGive(pa, dust);
    const ov = el('div', '');
    ov.style.cssText = 'position:absolute;inset:0;background:rgba(13,8,28,.94);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;z-index:9;padding:12px;font-size:12px;color:#fff;';
    const crw = mIcons['piece_1_1.png'] ? `<img src="${U(mIcons['piece_1_1.png'])}" style="width:46px;height:46px;margin-bottom:2px">` : '';
    const gem = mIcons['piece_0_1.png'] ? `<img src="${U(mIcons['piece_0_1.png'])}" style="width:16px;height:16px;vertical-align:-3px;margin-right:4px">` : '';
    ov.innerHTML = `${crw}<div style="font-size:19px;font-weight:bold;color:#2ec4ff;text-shadow:0 0 10px #2ec4ff">${T_.over} (Rank ${rank})</div>`
      + (reason ? `<div style="font-size:11px;color:#ff8fa3">${reason}</div>` : '')
      + `<div style="color:#ffe63b">${T_.score}: <b>${st.score}</b> ${isNewBest ? '<span style="color:#38f276">★ NEW BEST!</span>' : ''}</div>`
      + `<div style="font-weight:bold;margin-top:4px">${gem}${T_.reward}</div><div style="line-height:1.5;color:#38f276">${mgRewardText(pa, dust)}</div>`;
    ov.append(mgBtn(T_.retry, () => { ov.remove(); Object.assign(st, { moves: 20, score: 0, hits: new Array(7).fill(0), busy: false, sel: null, over: false, endless: false }); fill(); upd(); }, '#6366f1'), mgBtn(T_.exit, mgClose, '#475569'));
    board.appendChild(ov); sfx('rescue');
  };

  const selMark = () => { for (const row of st.grid) for (const o of row) if (o) o.el.style.outline = ''; if (st.sel) { const o = st.grid[st.sel[0]][st.sel[1]]; if (o) o.el.style.outline = '2.5px solid #fff'; } };
  let down = null;
  const cellAt = ev => { const b = board.getBoundingClientRect(), k = b.width / (C * SZ), c = Math.floor((ev.clientX - b.left) / k / SZ), r = Math.floor((ev.clientY - b.top) / k / SZ); return (r >= 0 && r < R && c >= 0 && c < C) ? [r, c] : null; };
  board.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); if (st.busy || st.over) return; const c = cellAt(ev); if (!c) return; down = { c, x: ev.clientX, y: ev.clientY, done: false }; try { board.setPointerCapture(ev.pointerId); } catch (e) { } });
  board.addEventListener('pointermove', ev => { if (!down || down.done) return; const dx = ev.clientX - down.x, dy = ev.clientY - down.y; if (Math.hypot(dx, dy) < 16) return; down.done = true; const [r, c] = down.c, d = Math.abs(dx) > Math.abs(dy) ? [0, dx > 0 ? 1 : -1] : [dy > 0 ? 1 : -1, 0], nr = r + d[0], nc = c + d[1]; st.sel = null; if (nr >= 0 && nr < R && nc >= 0 && nc < C) trySwap([r, c], [nr, nc]); });
  board.addEventListener('pointerup', () => { if (!down) return; const d = down; down = null; if (d.done || st.busy || st.over) return; const c = d.c; sfx('click'); if (st.sel && Math.abs(st.sel[0] - c[0]) + Math.abs(st.sel[1] - c[1]) === 1) { const a = st.sel; st.sel = null; trySwap(a, c); } else { st.sel = (st.sel && st.sel[0] === c[0] && st.sel[1] === c[1]) ? null : c; selMark(); } });
  board.addEventListener('pointercancel', () => { down = null; });

  const foot = el('div', ''); foot.style.cssText = 'margin-top:10px;';
  foot.append(mgBtn(T_.exit, mgClose, '#475569'));
  p.append(hd, board, foot); fill(); upd(); openPop(p);
  $('#pop').style.zIndex = 60;
  return g;
}

function islAction() {
  if (state !== 'island' || ISL.fish || (document.getElementById('pop') || {}).classList.contains('on')) return;
  const a = ISL.act; if (!a) return; sfx('click');
  if (a.kind === 'npc') { islGreet(a.n); return; }
  if (a.kind === 'carrot') { islHarvestCarrot(a.i); return; }
  const s = a.s, t = IT();
  if (s.id === 'pandaPuzzle') { pandaPuzzle(); return; }
  if (s.id === 'penguin2048') { penguin2048(); return; }
  if (s.id === 'neonMine') { neonMine(); return; }
  if (s.id === 'forgePopup') { caveMenuPopup(); return; }
  if (s.id === 'marbleGame') { marbleGame(); return; }
  if (s.id === 'atelier') { atelierPopup(); return; }
  if (s.id === 'cafe') { cafePopup(); return; }
  if (s.id === 'lobby') { islEnterHome(); return; }
  if (s.msg) { islNote(s); return; }
  if (s.id === 'cave') { infoPopup(t.caveT, t.caveMsg); return; }
  if (s.id === 'mail') { islOutfitPopup(); return; }
  if (s.id === 'cloudFish') ISL.fish = { id: s.id, t: 0, dur: 1.6 };
  if (s.id === 'starFish' || s.id === 'seaFish') ISL.fish = { id: s.id, t: 0, dur: 1.6 };
}

/* ---------- 🎲 중앙 무지개 분수대: 무지개 마을 부루마블 (구출 동료 전용 · 개인전/2:2 팀전) ---------- */
function marbleGame() {
  const g = { dead: false }; MG = g;
  const T_ = {
    ko: { title: '🌈 무지개 마을 부루마블', noFriend: '아직 함께 놀 구출한 동료가 없어요!\n스테이지 보스를 정화해 친구를 구출해 오세요!', mode: '대전 방식', solo: '🏆 개인전', team: '🤝 2:2 팀전', need3: '(동료 3명 필요)', pick: '함께할 구출 동료 선택 (1~3명)', pickTeam: '내 파트너(1명) & 상대 팀(2명) 자동 배정', start: '🎲 게임 시작!', exit: '나가기', roll: '🎲 주사위 굴리기', turn: '턴', double: '더블! 한 번 더!', startPay: '출발지 통과! +200', buy: '색칠하기', pass: '패스', take: '인수하기', build: '랜드마크 증축!', toll: '통행료 지불', teamHelp: '파트너 땅 무료 증축!', nap: '💤 낮잠 쉼터 (1턴 휴식)', warp: '🚀 무지개 열기구! 원하는 칸 터치!', chance: '🃏 찬스 카드!', mono: '🌈 라인 독점 승리!', win: '🎉 최종 우승!', reward: '획득한 물감 가루', retry: '다시 하기', dust: '마법가루', paint: ['빨강', '주황', '노랑', '초록', '파랑', '남색', '보라'] },
    jp: { title: '🌈 虹の村ブルマーブル', noFriend: 'まだ一緒に遊ぶ救出した仲間がいません！\nステージボスを浄化して友達を助けよう！', mode: '対戦モード', solo: '🏆 個人戦', team: '🤝 2:2 チーム戦', need3: '(仲間3人必要)', pick: '一緒に遊ぶ仲間を選択 (1〜3人)', pickTeam: 'パートナー1人＆相手チーム2人を選択', start: '🎲 ゲーム開始！', exit: '出る', roll: '🎲 サイコロを振る', turn: 'ターン', double: 'ゾロ目！もう一回！', startPay: 'スタート通過！+200', buy: '色を塗る', pass: 'パス', take: '買収する', build: 'ランドマーク増築！', toll: '通行料支払い', teamHelp: '仲間の土地を無料増築！', nap: '💤 お昼寝休み(1ターン休み)', warp: '🚀 虹の気球！好きなマスをタッチ！', chance: '🃏 チャンスカード！', mono: '🌈 ライン独占勝利！', win: '🎉 最終優勝！', reward: '獲得した絵の具の粉', retry: 'もう一度', dust: '魔法の粉', paint: ['赤', 'オレンジ', '黄', '緑', '青', '藍', '紫'] },
    en: { title: '🌈 Rainbow Village Marble', noFriend: 'No rescued friends yet!\nPurify stage bosses to rescue friends first!', mode: 'Game Mode', solo: '🏆 Free-For-All', team: '🤝 2v2 Team', need3: '(Needs 3 friends)', pick: 'Select Rescued Friends (1–3)', pickTeam: 'Select 3 Friends (1st = Your Partner)', start: '🎲 Start Game!', exit: 'Exit', roll: '🎲 Roll Dice', turn: 'Turn', double: 'DOUBLE! Roll again!', startPay: 'Passed START! +200', buy: 'Paint Tile', pass: 'Skip', take: 'Take Over', build: 'Landmark Built!', toll: 'Paid Toll', teamHelp: 'Upgraded Partner Tile!', nap: '💤 Nap Spot (Skip 1 Turn)', warp: '🚀 Rainbow Balloon! Tap any tile!', chance: '🃏 Chance Card!', mono: '🌈 Line Monopoly Win!', win: '🎉 Champion!', reward: 'Paint Dust Earned', retry: 'Play Again', exit: 'Exit', dust: 'Magic dust', paint: ['Red', 'Orange', 'Yellow', 'Green', 'Blue', 'Indigo', 'Violet'] }
  }[OPT.lang] || { title: '🌈 무지개 마을 부루마블', noFriend: '아직 함께 놀 구출한 동료가 없어요!\n스테이지 보스를 정화해 친구를 구출해 오세요!', mode: '대전 방식', solo: '🏆 개인전', team: '🤝 2:2 팀전', need3: '(동료 3명 필요)', pick: '함께할 구출 동료 선택 (1~3명)', pickTeam: '내 파트너(1명) & 상대 팀(2명) 자동 배정', start: '🎲 게임 시작!', exit: '나가기', roll: '🎲 주사위 굴리기', turn: '턴', double: '더블! 한 번 더!', startPay: '출발지 통과! +200', buy: '색칠하기', pass: '패스', take: '인수하기', build: '랜드마크 증축!', toll: '통행료 지불', teamHelp: '파트너 땅 무료 증축!', nap: '💤 낮잠 쉼터 (1턴 휴식)', warp: '🚀 무지개 열기구! 원하는 칸 터치!', chance: '🃏 찬스 카드!', mono: '🌈 라인 독점 승리!', win: '🎉 최종 우승!', reward: '획득한 물감 가루', retry: '다시 하기', dust: '마법가루', paint: ['빨강', '주황', '노랑', '초록', '파랑', '남색', '보라'] };

  const ROSTER = [
    { id: 'cat', idx: 0, name: L().friendNames[0], col: '#c77dff', cube: '#b565f2', skill: '더블 +12%', face: () => (A.chibi && A.chibi[1]) || (A.bossCut && A.bossCut[1]) },
    { id: 'fox', idx: 1, name: L().friendNames[1], col: '#ff9248', cube: '#ff7b29', skill: '찬스 ×1.5', face: () => (A.chibi && A.chibi[2]) || (A.bossCut && A.bossCut[2]) },
    { id: 'parrot', idx: 2, name: L().friendNames[2], col: '#38bdf8', cube: '#0ea5e9', skill: '색칠 -15%', face: () => (A.chibi && A.chibi[3]) || (A.bossCut && A.bossCut[3]) },
    { id: 'giraffe', idx: 3, name: L().friendNames[3], col: '#facc15', cube: '#eab308', skill: '통행료 20%환급', face: () => (A.chibi && A.chibi[4]) || (A.bossCut && A.bossCut[4]) },
    { id: 'tiger', idx: 4, name: L().friendNames[4], col: '#94a3b8', cube: '#cbd5e1', skill: '인수 -20%', face: () => (A.chibi && A.chibi[5]) || (A.bossCut && A.bossCut[5]) }
  ];
  const rescued = ROSTER.filter(r => islRescued(r.idx));

  const p = mgFrame(T_.title);
  if (!rescued.length) {
    const box = el('div', '');
    box.style.cssText = 'margin:50px 8px 20px;padding:20px 14px;background:rgba(255,253,245,.95);border:2.5px solid #b98b62;border-radius:14px;color:#5a3f26;font-size:13px;line-height:1.6;white-space:pre-line;';
    box.innerHTML = `<div style="font-size:42px;margin-bottom:8px">⛲🔒</div>${T_.noFriend}`;
    p.append(box, mgBtn(T_.exit, mgClose, '#b0a090'));
    openPop(p); $('#pop').style.zIndex = 60; return g;
  }

  // 로비 화면: 개인전 / 2:2 팀전 선택 & 구출한 동료 선택
  let mode = 'solo', picked = rescued.slice(0, Math.min(3, rescued.length)).map(r => r.id);
  const setupWrap = el('div', '');
  setupWrap.style.cssText = 'display:flex;flex-direction:column;gap:8px;padding:4px 2px;';

  const modeRow = el('div', ''); modeRow.style.cssText = 'display:flex;gap:6px;justify-content:center;';
  const canTeam = rescued.length >= 3;
  const bSolo = mgBtn(T_.solo, () => { mode = 'solo'; renderSetup(); }, '#ff7aa8');
  const bTeam = mgBtn(T_.team + (canTeam ? '' : ' ' + T_.need3), () => {
    if (!canTeam) { sfx('hit'); return; }
    mode = 'team';
    if (picked.length !== 3) picked = rescued.slice(0, 3).map(r => r.id);
    renderSetup();
  }, canTeam ? '#60a5fa' : '#a8a29e');
  modeRow.append(bSolo, bTeam);

  const subTxt = el('div', ''); subTxt.style.cssText = 'font-size:11px;color:#5a3f26;font-weight:bold;';
  const grid = el('div', ''); grid.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:4px 0;';

  function renderSetup() {
    bSolo.style.outline = mode === 'solo' ? '3px solid #ffd93d' : '';
    bTeam.style.outline = mode === 'team' ? '3px solid #ffd93d' : '';
    subTxt.textContent = mode === 'team' ? T_.pickTeam : T_.pick;
    grid.innerHTML = '';
    for (const r of rescued) {
      const idx = picked.indexOf(r.id), on = idx >= 0;
      const roleTag = !on ? '' : mode === 'team' ? (idx === 0 ? '🤝 파트너' : '⚔️ 상대팀') : `${idx + 2}P`;
      const card = el('div', '');
      card.style.cssText = `padding:6px 4px;border-radius:10px;background:${on ? '#fff0f7' : 'rgba(255,255,255,.75)'};border:2.5px solid ${on ? '#ff6fa5' : '#c9a775'};cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;`;
      const im = r.face();
      if (im) { const img = new Image(); img.src = U(im); img.style.cssText = 'width:42px;height:42px;border-radius:8px;object-fit:cover;border:1.5px solid #5a3f26;'; card.appendChild(img); }
      card.innerHTML += `<b style="font-size:11px;color:#6e4f3a">${r.name}</b><span style="font-size:9.5px;color:#7a5846">${r.skill}</span><em style="font-style:normal;font-size:10px;font-weight:bold;color:#e04885;min-height:13px">${roleTag}</em>`;
      card.onclick = () => {
        sfx('click');
        if (on) { if (picked.length > 1) picked.splice(idx, 1); }
        else if (picked.length < 3) picked.push(r.id);
        renderSetup();
      };
      grid.appendChild(card);
    }
  }

  const startBtn = mgBtn(T_.start, () => {
    if (mode === 'team' && picked.length < 3) return;
    if (!picked.length) return;
    setupWrap.remove();
    startBoard(mode, picked.map(id => ROSTER.find(r => r.id === id)));
  }, '#38b000');
  const foot = el('div', ''); foot.append(startBtn, mgBtn(T_.exit, mgClose, '#b0a090'));
  setupWrap.append(modeRow, subTxt, grid, foot);
  p.appendChild(setupWrap);
  renderSetup(); openPop(p); $('#pop').style.zIndex = 60;
  async function startBoard(gMode, foes) {
    // 스테이지 1~5 동물 큐브 스프라이트를 먼저 확보 (고양이·여우·앵무새·기린·백호 말을 모두 큐브 동물로 통일)
    try { await Promise.all(STAGES.slice(0, 5).map(st => ensureStage(st))); } catch (_) { }
    if (g.dead) return;
    const animalImg = id => { for (const st of STAGES) { const a = st.assets && st.assets.animals && st.assets.animals[id]; if (a) return a; } return (A.animals && A.animals[id]) || null; };
    const ZT = ({ ko: { zoomIn: '🔍 줌인', overview: '🗺️ 전체보기', exit: '✕ 나가기' }, jp: { zoomIn: '🔍 ズーム', overview: '🗺️ 全体表示', exit: '✕ 出る' }, en: { zoomIn: '🔍 Zoom In', overview: '🗺️ Overview', exit: '✕ Exit' } })[OPT.lang] || { zoomIn: '🔍 줌인', overview: '🗺️ 전체보기', exit: '✕ 나가기' };
    /* ---- 부루마블 전용 에셋: marble_board/ (배경 제외 모두 크로마키 투명화 + 만화 외곽선 #1e142b) ---- */
    const MB = 'img/pixel/Island/minigame/marble_board/', OUT = '#1e142b';
    const mbLoad = f => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = enc(MB + f).replace(/\+/g, '%2B') + '?v=1'; });
    const outlineCanvas = (src, px = 1.4) => {   // 8방향 px 짙은 보라검정 외곽선(sil) 캔버스 + 가장자리 잔여 선 제거
      if (src._ol && src._olpx === px) return src._ol;
      const sx = src.getContext('2d', { willReadFrequently: true }), w = src.width, h = src.height;
      sx.clearRect(0, 0, w, 3); sx.clearRect(0, h - 3, w, 3); sx.clearRect(0, 0, 3, h); sx.clearRect(w - 3, 0, 3, h);
      const pad = Math.ceil(px) + 2, o = cnv(w + pad * 2, h + pad * 2), x = o.getContext('2d'), sl = sil(src, OUT);
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; x.drawImage(sl, pad + Math.cos(a) * px, pad + Math.sin(a) * px); }
      x.drawImage(src, pad, pad); o._pad = pad; src._olpx = px; return (src._ol = o);
    };
    const outline = c => outlineCanvas(c, 1.4);
    const RAW = {}, OUTL = {}, urlOf = c => c._u || (c._u = U(c));
    const BD = ['start_point_bd', 'sleep_zone_bd', 'park_w_fountain+bd', 'tavel+bd', 'normal_bd', 'pink_bd', 'blue_bd', 'yellow_bd', 'purple_bd', 'island_bd1', 'island_bd2', 'island_bd3', 'island_bd4', 'event_bd', 'rainbow_bd'];
    const ICO = ['dice', 'gold_coin', 'cat_coin', 'keys', 'crown', 'secret_card', 'sleep', 'travel', 'presents'];
    const OTH = ['flag', 'house1', 'house2', 'house3', 'house4', 'fountain'];
    await Promise.all([...BD.map(n => ['bd/' + n, 'bd/' + n + '.png']), ...ICO.map(n => [n, n + '.png']), ...OTH.map(n => [n, n + '.png'])].map(async ([k, f]) => {
      const im = await mbLoad(f); if (!im) return; const c = islKey(fromImg(im), true); RAW[k] = c;
      if (k.startsWith('bd/') || ICO.includes(k) || k === 'fountain') OUTL[k] = outline(c);   // flag/house 는 팀색 염색 후 외곽선
    }));
    const PC = ['#ff6fa5', '#38bdf8', '#facc15', '#c084fc'], OWN = ['pink', 'blue', 'yellow', 'purple'];
    const emojiCv = (e, sz) => { const c = cnv(sz, sz), x = c.getContext('2d'); x.font = (sz * .8) + 'px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(e, sz / 2, sz / 2 + 2); return c; };
    const fallbackTile = col => { const c = cnv(74, 50), x = c.getContext('2d'); x.fillStyle = '#8c6a56'; x.beginPath(); x.moveTo(0, 25); x.lineTo(37, 44); x.lineTo(74, 25); x.lineTo(74, 33); x.lineTo(37, 50); x.lineTo(0, 33); x.fill(); x.fillStyle = col; x.strokeStyle = '#6b4c35'; x.lineWidth = 2; x.beginPath(); x.moveTo(37, 1); x.lineTo(73, 25); x.lineTo(37, 43); x.lineTo(1, 25); x.closePath(); x.fill(); x.stroke(); return c; };
    const tintWhite = (c, col) => {   // 밝은 흰색 지붕·깃발 영역만 팀색으로 (갈색 외곽선 유지)
      const o = cnv(c.width, c.height), x = o.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0);
      const d = x.getImageData(0, 0, o.width, o.height), px = d.data, cr = parseInt(col.slice(1, 3), 16), cg = parseInt(col.slice(3, 5), 16), cb = parseInt(col.slice(5, 7), 16);
      for (let i = 0; i < px.length; i += 4) { if (px[i + 3] < 10) continue; const r = px[i], g_ = px[i + 1], b = px[i + 2], mn = Math.min(r, g_, b), mx = Math.max(r, g_, b); if (mn > 150 && mx - mn < 55) { const l = (r + g_ + b) / 765, k = .5 + .6 * l; px[i] = Math.min(255, cr * k); px[i + 1] = Math.min(255, cg * k); px[i + 2] = Math.min(255, cb * k); } }
      x.putImageData(d, 0, 0); return o;
    };
    const bldC = {};
    const bldCv = (name, slot) => { const k = name + slot; if (bldC[k]) return bldC[k]; const base = RAW[name] ? outline(tintWhite(RAW[name], PC[slot])) : outline(emojiCv(name === 'flag' ? '🚩' : ['🏠', '🏡', '🏘️', '🏰'][+name.slice(5) - 1] || '🏠', 48)); return (bldC[k] = base); };
    const ico = (k, px) => { const c = OUTL[k]; if (c) return `<img src="${urlOf(c)}" style="height:${px}px;width:auto;vertical-align:middle">`; return ({ dice: '🎲', gold_coin: '💰', cat_coin: '🤝', keys: '🔑', crown: '👑', secret_card: '🃏', sleep: '💤', travel: '🚀', presents: '🎁' })[k] || ''; };
    const mkSceneImg = (cv, dw, cx, topY, z) => { const im = new Image(), s = dw / (cv.width - 2 * (cv._pad || 0)); im.src = urlOf(cv); im.style.cssText = `position:absolute;pointer-events:none;width:${cv.width * s}px;height:${cv.height * s}px;left:${cx - cv.width * s / 2}px;top:${topY - (cv._pad || 0) * s - cv.height * s * .5}px;z-index:${z};`; return im; };
    const NT_ALL = ({
      ko: { start: '출발', jail: '낮잠 감옥', park: '분수 공원', travel: '열기구 여행', chance: '찬스', rainbow: '무지개 선물', isl: ['숲속 온천 캠핑섬', '수상 방갈로 섬', '야자수 파라솔 해변', '플라밍고 풀장 리조트'], next: '▶ 다음 (터치)', bankruptCard: '파산', ourTeam: '우리팀', foeTeam: '상대팀', fest: '🎪 분수 축제! 내 땅 1곳 통행료 2배!', festPick: '축제를 열 내 땅을 터치!', festOn: '통행료 ×2 축제!', jailMsg: '💤 낮잠 감옥! (더블이면 탈출, 2턴 쉬고 3턴째 탈출)', jailRest: '쿨쿨…', escape: '→ 탈출!', travelMsg: '다음 턴 원하는 칸으로 열기구 여행!', rainbowMsg: '무지개 선물! +250', bankrupt: '파산!', free: '공짜 색칠!', gift: '친구들에게 용돈 받기!' },
      jp: { start: 'スタート', jail: 'お昼寝牢屋', park: '噴水公園', travel: '気球の旅', chance: 'チャンス', rainbow: '虹のプレゼント', isl: ['森の温泉キャンプ島', '水上バンガロー島', 'ヤシのパラソルビーチ', 'フラミンゴプールリゾート'], next: '▶ 次へ（タッチ）', bankruptCard: '破産', ourTeam: '味方', foeTeam: '相手', fest: '🎪 噴水祭り！自分の土地1か所の通行料2倍！', festPick: '祭りを開く自分の土地をタッチ！', festOn: '通行料×2祭り！', jailMsg: '💤 お昼寝牢屋！(ゾロ目で脱出、2ターン休み3ターン目に脱出)', jailRest: 'すやすや…', escape: '→ 脱出！', travelMsg: '次のターン好きなマスへ気球の旅！', rainbowMsg: '虹のプレゼント！+250', bankrupt: '破産！', free: 'ただで色塗り！', gift: '友達からお小遣い！' },
      en: { start: 'START', jail: 'Nap Jail', park: 'Fountain Park', travel: 'Balloon Trip', chance: 'Chance', rainbow: 'Rainbow Gift', isl: ['Forest Hot-Spring Camp', 'Water Bungalow Isle', 'Palm Parasol Beach', 'Flamingo Pool Resort'], next: '▶ Next (tap)', bankruptCard: 'Bankrupt', ourTeam: 'Ally', foeTeam: 'Rival', fest: '🎪 Fountain Festival! One of your tiles gets x2 tolls!', festPick: 'Tap your tile to hold the festival!', festOn: 'x2 toll festival!', jailMsg: '💤 Nap Jail! (Doubles escape; rest 2 turns, leave on the 3rd)', jailRest: 'zzz…', escape: '→ Escaped!', travelMsg: 'Next turn: balloon to any tile!', rainbowMsg: 'Rainbow gift! +250', bankrupt: 'bankrupt!', free: 'free paint!', gift: 'allowance from friends!' }
    });
    const NT = NT_ALL[OPT.lang] || NT_ALL.ko;
    const popRoot = $('#pop');
    const prevPopCss = popRoot.style.cssText;
    const prevPanelCss = p.style.cssText;
    // 세로 9:16(356×610) 전체 화면: 90도 회전 없음. marble_bg.png 가 있으면 배경, 없으면 파스텔 놀이동산 잔디
    p.style.cssText = 'position:absolute!important;left:50%!important;top:50%!important;width:356px!important;height:610px!important;min-height:610px!important;max-height:610px!important;margin:0!important;transform:translate(-50%,-50%)!important;background:#8fd175!important;background-image:none!important;border:4px solid #6b4c35!important;border-radius:18px!important;padding:0!important;box-sizing:border-box!important;overflow:hidden!important;z-index:60!important;box-shadow:0 0 30px rgba(0,0,0,.65)!important;touch-action:none;user-select:none;-webkit-user-select:none;';
    const h2El = p.querySelector('h2'); if (h2El) h2El.style.display = 'none';
    const closeMarble = () => { popRoot.style.cssText = prevPopCss; p.style.cssText = prevPanelCss; mgClose(); };

    const players = [
      { id: 'tokking', name: L().tokName, col: '#ff6fa5', team: 0, isHuman: true, pos: 0, money: 1200, nap: 0, warp: false, jail: 0, face: () => (A.tok && (A.tok.happy || A.tok.normal)) || (A.faces && A.faces.normal), cubeImg: () => (A.bonus && A.bonus.bunny) || (A.stand && A.stand.get && A.stand.get(2, 0)) || (A.animals && A.animals.chick) },
      ...foes.map((f, i) => ({ id: f.id, name: f.name, col: f.col, team: gMode === 'team' ? (i === 0 ? 0 : 1) : (i + 1), isHuman: false, pos: 0, money: 1200, nap: 0, warp: false, jail: 0, face: f.face, cubeImg: () => animalImg(f.id) || f.face() }))
    ];
    players.forEach((pl, i) => { pl.col = PC[i]; });

    /* ---- 32칸 트랙 (9×9 다이아몬드 외곽, 한 변 8칸) ---- */
    const COORD = [];
    for (let c = 0; c < 8; c++) COORD.push([0, c]);
    for (let r = 0; r < 8; r++) COORD.push([r, 8]);
    for (let c = 8; c > 0; c--) COORD.push([8, c]);
    for (let r = 8; r > 0; r--) COORD.push([r, 0]);
    const LANDN = ['딸기밭', '장미길', '당근밭', '호박길', '해바라기', '레몬숲', '클로버', '대나무숲', '구름다리', '물방울호', '별빛언덕', '밤하늘길', '라벤더', '무지개성', '솜사탕길', '초코언덕', '달빛정원', '민트숲', '복숭아길'];
    const SPEC = { 0: ['start'], 2: ['rainbow'], 30: ['rainbow'], 8: ['jail'], 16: ['park'], 24: ['travel'], 12: ['chance'], 20: ['chance'], 28: ['chance'], 4: ['island', 200, 1], 9: ['island', 220, 2], 18: ['island', 240, 3], 25: ['island', 260, 4] };
    let ln = 0;
    const TILES = Array.from({ length: 32 }, (_, i) => {
      const sp = SPEC[i]; let t;
      if (!sp) t = { type: 'land', name: LANDN[ln++ % LANDN.length], price: Math.round((90 + i * 7) / 10) * 10 };
      else if (sp[0] === 'island') t = { type: 'island', name: NT.isl[sp[2] - 1], price: sp[1], isl: sp[2] };
      else t = { type: sp[0], name: NT[sp[0]] };
      return Object.assign(t, { idx: i, pIdx: i % 7, owner: -1, lv: 0, fest: false });
    });
    const sameTeam = (a, b) => a >= 0 && b >= 0 && (gMode === 'team' ? players[a].team === players[b].team : a === b);
    const isColorMono = (pIdx, ow) => { const cs = TILES.filter(x => x.type === 'land' && x.pIdx === pIdx); return cs.length > 0 && cs.every(x => sameTeam(x.owner, ow)); };
    const tollOf = t => { let v = t.type === 'island' ? Math.round(t.price * .5 * islandMul(t.owner)) : Math.round(t.price * [.35, .7, 1.1, 1.6][Math.max(0, t.lv - 1)]); if (t.type === 'land' && isColorMono(t.pIdx, t.owner)) v *= 2; return t.fest ? v * 2 : v; };
    const SIDES = [[0, 1, 2, 3, 4, 5, 6, 7, 8], [8, 9, 10, 11, 12, 13, 14, 15, 16], [16, 17, 18, 19, 20, 21, 22, 23, 24], [24, 25, 26, 27, 28, 29, 30, 31, 0]];
    const checkLineWin = () => {
      for (const ln of SIDES) {
        const lands = ln.map(i => TILES[i]).filter(t => t.type === 'land' || t.type === 'island');
        if (lands.length && lands.every(t => t.owner >= 0 && players[t.owner].team === players[lands[0].owner].team)) return { team: players[lands[0].owner].team, reason: T_.mono };
      }
      const isls = TILES.filter(t => t.type === 'island');
      if (isls.length && isls.every(t => t.owner >= 0 && sameTeam(t.owner, isls[0].owner))) {
        return { team: players[isls[0].owner].team, reason: '🏝️ 휴양지 올인원 독점 승리!' };
      }
      for (let tm = 0; tm < 4; tm++) {
        const rep = players.findIndex(p => !p.bankrupt && p.team === tm); if (rep < 0) continue;
        let monoCnt = 0; for (let c = 0; c < 7; c++) if (isColorMono(c, rep)) monoCnt++;
        if (monoCnt >= 3) return { team: tm, reason: '👑 트리플 컬러 독점 승리!' };
      }
      return null;
    };
    const wrap = el('div', '');
    wrap.style.cssText = 'position:relative;width:100%;height:100%;';

    // 4구석 플레이어 상황판
    const CORNERS = ['left:6px;top:6px;', 'right:6px;top:6px;', 'left:6px;bottom:6px;', 'right:6px;bottom:6px;'];
    const pCards = players.map((pl, idx) => {
      const box = el('div', '');
      const teamBadge = gMode === 'team' ? (' ' + ico('cat_coin', 12) + (pl.team === 0 ? ' ' + NT.ourTeam : ' ' + NT.foeTeam)) : '';
      box.style.cssText = `position:absolute;${CORNERS[idx]}width:158px;cursor:pointer;display:flex;align-items:center;gap:6px;padding:5px 7px;border-radius:11px;background:rgba(255,253,245,.96);border:2.5px solid ${pl.col};box-sizing:border-box;text-align:left;z-index:8;transition:transform .15s,box-shadow .15s;`;
      const im = pl.face();
      if (im) { const img = new Image(); img.src = U(im); img.style.cssText = `width:38px;height:38px;border-radius:8px;object-fit:cover;border:1.5px solid ${pl.col};flex-shrink:0;background:#fff4e0;`; box.appendChild(img); }
      const info = el('div', ''); info.style.cssText = 'min-width:0;flex:1;font-size:10.5px;line-height:1.3;color:#6e4f3a;';
      info.innerHTML = `<div style="font-weight:bold;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${pl.name}<span style="color:#e04885;font-size:9.5px">${teamBadge}</span></div><div class="st"></div>`;
      box.appendChild(info); wrap.appendChild(box);
      return { box, st: info.querySelector('.st') };
    });

    // 씬(카메라 대상): 타일·건물·분수·말
    const TW = 56, TH = 29, WCX = 480, WCY = 248;   // 960×540 월드: 배경 분수대 중심(480,248) 기준
    const isoXY = (r, c) => ({ x: WCX + (c - r) * (TW / 2), y: WCY + (r + c - 8) * (TH / 2) });
    const isCorner = i => i % 8 === 0;
    const view = el('div', ''); view.style.cssText = 'position:absolute;left:0;right:0;top:92px;bottom:92px;overflow:hidden;';
    const board = el('div', '');
    board.style.cssText = `position:absolute;left:0;top:0;width:960px;height:540px;pointer-events:auto;transform-origin:0 0;transition:transform .35s ease-out;background:#9fdc8a url("${enc(MB + 'marble_bg.png')}") 0 0/100% 100% no-repeat;image-rendering:auto;`;   // 배경+보드 = 하나의 world
    view.appendChild(board); wrap.appendChild(view);

    // 중앙 HUD (주사위 + 알림 + 액션)
    const ctrlHud = el('div', '');
    ctrlHud.style.cssText = 'position:absolute;left:50%;bottom:66px;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:4px;z-index:10;pointer-events:none;';
    const turnLbl = el('div', ''); turnLbl.style.cssText = 'font-size:11px;font-weight:bold;color:#fff;background:rgba(90,63,38,.92);padding:2px 10px;border-radius:10px;border:1.5px solid #ffd27a;';
    const diceRow = el('div', ''); diceRow.style.cssText = 'display:flex;gap:8px;align-items:center;justify-content:center;';
    const drawDieFace = (el_, n) => {
      const DOTS = { 1: [[50, 50]], 2: [[28, 28], [72, 72]], 3: [[25, 25], [50, 50], [75, 75]], 4: [[28, 28], [72, 28], [28, 72], [72, 72]], 5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]], 6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]] };
      const pts = (DOTS[n] || DOTS[1]).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10.5" fill="#ff4f9a"/>`).join('');
      el_.innerHTML = `<svg viewBox="0 0 100 100" width="38" height="38"><rect x="4" y="4" width="92" height="92" rx="22" fill="url(#dg)" stroke="#b388eb" stroke-width="5"/><defs><linearGradient id="dg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffffff"/><stop offset="100%" stop-color="#e8e4ff"/></linearGradient></defs>${pts}</svg>`;
    };
    const mkDie = () => { const d = el('div', ''); d.style.cssText = 'width:40px;height:40px;border-radius:11px;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 4px 0 #9d8df1) drop-shadow(0 0 8px rgba(255,111,165,.55));transition:transform .15s;'; drawDieFace(d, 5); return d; };
    const d1El = mkDie(), d2El = mkDie(); diceRow.append(d1El, d2El);
    const logEl = el('div', ''); logEl.style.cssText = 'font-size:10.5px;font-weight:bold;color:#c23b75;background:rgba(255,255,255,.94);padding:2px 8px;border-radius:8px;border:1px solid #ffb3d9;min-height:16px;white-space:nowrap;max-width:330px;overflow:hidden;text-overflow:ellipsis;';
    const actBox = el('div', ''); actBox.style.cssText = 'display:flex;gap:4px;justify-content:center;pointer-events:auto;';
    ctrlHud.append(turnLbl, diceRow, logEl, actBox); wrap.appendChild(ctrlHud);
    const noteEl = el('div', ''); noteEl.style.cssText = 'position:absolute;left:50%;top:44%;width:316px;box-sizing:border-box;transform:translate(-50%,-50%) scale(.6);opacity:0;transition:opacity .2s,transform .2s;z-index:11;pointer-events:none;display:flex;align-items:center;gap:8px;padding:10px 12px;border-radius:14px;background:rgba(255,253,245,.97);border:3px solid #ff9fc6;font-size:12.5px;font-weight:bold;color:#6e4f3a;box-shadow:0 4px 14px rgba(0,0,0,.35);';
    wrap.appendChild(noteEl);
    const waitTap = (msg, key) => new Promise(res => {   // 이벤트 알림: 터치할 때까지 대기
      if (g.dead) { res(); return; }
      noteEl.innerHTML = `<div style="flex-shrink:0;display:flex;align-items:center">${ico(key || 'gold_coin', 36)}</div><div style="flex:1;min-width:0;text-align:left;line-height:1.4;word-break:keep-all">${msg}</div><div style="flex-shrink:0;color:#e04885;font-size:11px;white-space:nowrap;padding-left:4px">${NT.next}</div>`;
      noteEl.style.pointerEvents = 'auto'; noteEl.style.opacity = 1; noteEl.style.transform = 'translate(-50%,-50%) scale(1)';
      const t0 = performance.now();
      const done = ev => {
        if (ev && btnRow.contains(ev.target)) return; if (performance.now() - t0 < 250 && ev) return;
        wrap.removeEventListener('pointerdown', done, true); if (ev) { ev.stopPropagation(); if (ev.cancelable) ev.preventDefault(); }
        noteEl.style.opacity = 0; noteEl.style.pointerEvents = 'none'; noteEl.style.transform = 'translate(-50%,-50%) scale(.6)'; sfx('click'); res();
      };
      wrap.addEventListener('pointerdown', done, true); g.skipWait = () => done(null);
    });
    const notify = async (key, text, ms) => { noteEl.innerHTML = ico(key, 34) + `<span>${text}</span>`; noteEl.style.opacity = 1; noteEl.style.transform = 'translate(-50%,-50%) scale(1)'; await mgSleep(ms || 1000); noteEl.style.opacity = 0; noteEl.style.transform = 'translate(-50%,-50%) scale(.6)'; };

    // 타일 / 건물 / 라벨
    const tileImgKey = t => t.type === 'start' ? 'start_point_bd' : t.type === 'jail' ? 'sleep_zone_bd' : t.type === 'park' ? 'park_w_fountain+bd' : t.type === 'travel' ? 'tavel+bd' : t.type === 'chance' ? 'event_bd' : t.type === 'rainbow' ? 'rainbow_bd' : t.type === 'island' ? 'island_bd' + t.isl : (t.owner >= 0 ? OWN[t.owner] + '_bd' : 'normal_bd');
    const FALL = { start_point_bd: '#ffffff', sleep_zone_bd: '#cbd5e1', 'park_w_fountain+bd': '#a5f3fc', 'tavel+bd': '#f9a8d4', event_bd: '#ffe066', rainbow_bd: '#c4b5fd', normal_bd: '#fffdf7', pink_bd: '#ff9fc6', blue_bd: '#7dd3fc', yellow_bd: '#fde047', purple_bd: '#d8b4fe', island_bd1: '#86efac', island_bd2: '#7dd3fc', island_bd3: '#fcd34d', island_bd4: '#f9a8d4' };
    const tileCv = k => (RAW['bd/' + k] ? OUTL['bd/' + k] : (OUTL['fb' + k] = OUTL['fb' + k] || outline(fallbackTile(FALL[k] || '#fff'))));
    const tileEls = TILES.map((t, i) => {
      const [r, c] = COORD[i], { x, y } = isoXY(r, c);
      const img = new Image(); img.style.cssText = 'position:absolute;pointer-events:none;'; board.appendChild(img);
      const bld = new Image(); bld.style.cssText = 'position:absolute;pointer-events:none;display:none;'; board.appendChild(bld);
      const lab = el('div', ''); lab.style.cssText = `position:absolute;left:${x - 20}px;top:${y - 5}px;width:40px;text-align:center;font-size:9px;font-weight:bold;color:#6e4f3a;text-shadow:0 0 2px #fff,0 0 2px #fff;pointer-events:none;z-index:${3 * (r + c) + 3};`;
      board.appendChild(lab);
      return { img, bld, lab, x, y, r, c };
    });
    const setSceneImg = (im, cv, dw, cx, topY, z) => { const s = dw / (cv.width - 2 * (cv._pad || 0)), w = cv.width * s, h = cv.height * s; im.src = urlOf(cv); im.style.width = w + 'px'; im.style.height = h + 'px'; im.style.left = (cx - w / 2) + 'px'; im.style.top = (topY - (cv._pad || 0) * s) + 'px'; im.style.zIndex = z; };

    // 말 (검정 외곽선 큐브 동물)
    const TK = 38;
    const tokens = players.map((pl) => {
      const tk = el('div', '');
      tk.style.cssText = `position:absolute;width:${TK}px;height:${TK}px;transition:transform .16s ease-out;z-index:15;pointer-events:none;`;
      const sh = el('div', ''); sh.style.cssText = `position:absolute;left:${TK / 2 - 9}px;bottom:0;width:18px;height:6px;border-radius:50%;background:rgba(30,20,43,.38);`; tk.appendChild(sh);
      const hop = el('div', ''); hop.style.cssText = 'position:absolute;inset:0;display:flex;align-items:flex-end;justify-content:center;'; tk._hop = hop; tk.appendChild(hop);
      let im = pl.cubeImg();
      if (im) { const cv = im.naturalWidth ? fromImg(im) : im; const img = new Image(); img.src = urlOf(outline(cv)); img.style.cssText = `position:relative;width:${TK}px;height:${TK}px;object-fit:contain;`; hop.appendChild(img); }
      else { const dot = el('div', ''); dot.style.cssText = `width:16px;height:16px;border-radius:5px;background:${pl.col};border:2px solid #6e4f3a;`; hop.appendChild(dot); }
      board.appendChild(tk); return tk;
    });
    let cur = 0, round = 1, maxRounds = 12, busy = false, over = false, warpPick = false, festPick = false;
    const OFF = [[-5, -2], [5, -2], [-5, 3], [5, 3]];
    let zoomed = false, zoomLv = 0.65, pin = null, panX = 0, panY = 0;
    const camera = () => {
      const z = zoomLv; let fx = WCX, fy = 255;
      if (zoomed || z > 0.85) { const i = pin != null ? pin : cur, [r, c] = COORD[players[i].pos], q = isoXY(r, c); fx = q.x; fy = q.y - 6; }
      const tx = clamp(170 - fx * z + panX, 340 - 960 * z, 0);
      const ty = clamp(205 - fy * z + panY, 410 - 540 * z, 0);
      board.style.transform = `translate(${tx}px,${ty}px) scale(${z})`;
      if (typeof zoomBtn !== 'undefined') zoomBtn.textContent = (zoomed ? ZT.overview : ZT.zoomIn) + ` (${Math.round(z * 100)}%)`;
    };
    const hopTok = i => { const h = tokens[i]._hop; h.style.transition = 'transform .07s ease-out'; h.style.transform = 'translateY(-16px)'; setTimeout(() => { h.style.transition = 'transform .07s ease-in'; h.style.transform = 'translateY(0)'; }, 75); };
    const placeTokens = () => {
      players.forEach((pl, i) => {
        const [r, c] = COORD[pl.pos], { x, y } = isoXY(r, c), [ox, oy] = OFF[i % 4];
        tokens[i].style.transform = `translate(${x - TK / 2 + ox}px,${y - TK + 6 + oy}px)`;
        tokens[i].style.zIndex = 3 * (r + c) + 4;
      });
      camera();
    };
    const refreshUI = () => {
      camera();
      players.forEach((pl, i) => {
        if (pl.bankrupt) return;
        const lands = TILES.filter(t => t.owner === i).length;
        pCards[i].st.innerHTML = `${ico('gold_coin', 13)} ${pl.money} · 🚩${lands}${pl.jail > 0 ? ' ' + ico('sleep', 12) : ''}`;
        pCards[i].box.style.boxShadow = (i === cur && !over) ? `0 0 10px ${pl.col}` : 'none';
        pCards[i].box.style.transform = (i === cur && !over) ? 'scale(1.03)' : 'scale(1)';
      });
      TILES.forEach((t, i) => {
        const e = tileEls[i], z = 3 * (e.r + e.c);
        { const k_ = isCorner(i) ? 1.12 : 1, oy_ = t.type === 'travel' ? -4 : 0; setSceneImg(e.img, tileCv(tileImgKey(t)), TW * 1.04 * k_, e.x, e.y - TW * .26 * k_ + oy_, z + 2); }
        let b = null;
        if (t.owner >= 0 && t.type === 'land') b = bldCv('house' + Math.min(4, Math.max(1, t.lv)), t.owner);
        else if (t.owner >= 0 && t.type === 'island') b = bldCv('flag', t.owner);
        if (b) { setSceneImg(e.bld, b, TW * (t.type === 'island' ? .42 : .62), e.x, e.y - b.height * (TW * (t.type === 'island' ? .42 : .62) / (b.width - 2 * (b._pad || 0))) + TH * .45, z + 3); e.bld.style.display = 'block'; } else e.bld.style.display = 'none';
        e.lab.textContent = (t.type === 'land' || t.type === 'island') ? (t.fest ? '✨×2' : (t.owner >= 0 ? (t.type === 'land' ? 'Lv' + t.lv : '') : t.price)) : '';
        e.lab.style.display = (t.owner >= 0 && !t.fest) ? 'none' : 'block';
      });
      turnLbl.textContent = `${round}/${maxRounds}${T_.turn} · ${players[cur].name}`;
    };
    const finishBoard = (winTeam, reason) => {
      over = true; actBox.innerHTML = '';
      const scoreOf = pl => pl.bankrupt ? -1 : pl.money + TILES.filter(t => t.owner === players.indexOf(pl)).reduce((a, t) => a + t.price * (t.lv || 1), 0);
      const won = winTeam >= 0 ? (winTeam === 0) : (scoreOf(players[0]) >= Math.max(...players.map(scoreOf)));
      const myLands = TILES.filter(t => t.owner === 0 || (gMode === 'team' && t.owner >= 0 && players[t.owner].team === 0));
      const pa = {};
      myLands.forEach(t => { const k = ISL_PAINT[t.pIdx]; pa[k] = (pa[k] || 0) + 1; });
      if (!Object.keys(pa).length) pa.red = 2;
      const dust = won ? 60 : 25;
      mgGive(pa, dust);
      const ov = el('div', '');
      ov.style.cssText = 'position:absolute;inset:0;background:rgba(255,248,235,.95);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;z-index:12;padding:10px;color:#6e4f3a;font-size:12px;';
      ov.innerHTML = `<div style="font-size:32px">${won ? ico('crown', 64) : '🎲✨'}</div><div style="font-size:17px;font-weight:bold;color:#e04885">${reason || T_.win}</div><div style="font-weight:bold">${T_.reward}</div><div style="line-height:1.4;color:#2b8a3e">${mgRewardText(pa, dust)}</div>`;
      ov.append(mgBtn(T_.retry, () => { wrap.remove(); startBoard(gMode, foes); }, '#ff7aa8'), mgBtn(T_.exit, closeMarble, '#b0a090'));
      wrap.appendChild(ov); sfx('rescue');
    };
    const rollBtn = () => { const b = mgBtn('', () => rollDice(), '#ff6fa5'); b.innerHTML = ico('dice', 18) + ' ' + T_.roll.replace('🎲 ', ''); b.style.display = 'inline-flex'; b.style.alignItems = 'center'; b.style.gap = '4px'; return b; };
    const nextTurn = async () => {
      if (g.dead || over) return;
      const lw = checkLineWin();
      if (lw) { finishBoard(lw.team, lw.reason); return; }
      const alive = players.filter(p => !p.bankrupt);
      if (alive.length <= 1) { finishBoard(alive.length ? alive[0].team : -1, T_.win); return; }
      do { cur = (cur + 1) % players.length; if (cur === 0) round++; } while (players[cur].bankrupt);
      pin = null;
      if (round > maxRounds) { finishBoard(-1, T_.win); return; }
      refreshUI();
      const pl = players[cur];
      if (pl.isHuman) {
        if (pl.warp) { pl.warp = false; warpPick = true; busy = false; logEl.textContent = T_.warp; actBox.innerHTML = ''; return; }
        busy = false; actBox.innerHTML = ''; actBox.appendChild(rollBtn());
      } else {
        await mgSleep(550);
        if (pl.warp) {
          pl.warp = false;
          const best = TILES.filter(t => (t.type === 'land' || t.type === 'island') && t.owner < 0).sort((a, b) => b.price - a.price)[0] || TILES[0];
          pl.pos = best.idx; placeTokens(); sfx('lvl'); await handleTile(pl, false);
        } else { busy = false; await rollDice(); }
      }
    };
    const askHuman = (choices) => new Promise(res => {
      actBox.innerHTML = '';
      for (const [label, val, col] of choices) { const b = mgBtn('', () => { actBox.innerHTML = ''; res(val); }, col); b.innerHTML = label; actBox.appendChild(b); }
    });
    const eliminate = async pl => {   // 💀 서바이벌 탈락: 땅 초기화 + 말 제거 + 카드 어둡게
      const i = players.indexOf(pl); pl.bankrupt = true; pl.money = 0;
      TILES.forEach(t => { if (t.owner === i) { t.owner = -1; t.lv = 0; t.fest = false; } });
      tokens[i].style.display = 'none'; pCards[i].box.style.opacity = .45; pCards[i].box.style.filter = 'grayscale(1)';
      refreshUI(); pCards[i].st.innerHTML = '💀 ' + NT.bankruptCard; sfx('hit');
      await waitTap(`${pl.name} ${NT.bankrupt} 💀`, 'gold_coin');
    };
    const startFestival = async (pl, pIdx) => {
      const own = TILES.filter(t => t.owner === pIdx && (t.type === 'land' || t.type === 'island'));
      if (!own.length) return;
      await waitTap(NT.fest, 'presents');
      let tgt;
      if (pl.isHuman) { festPick = true; logEl.textContent = NT.festPick; actBox.innerHTML = ''; tgt = await new Promise(res => { festPick = res; }); }
      else tgt = own.sort((a, b) => b.price * (b.lv || 1) - a.price * (a.lv || 1))[0];
      TILES.forEach(t => { if (t.fest && t.owner === pIdx) t.fest = false; });
      tgt.fest = true; sfx('lvl'); logEl.textContent = `${pl.name}: ${tgt.name} ${NT.festOn}`;
    };
    const handleTile = async (pl, isDouble) => {
      const t = TILES[pl.pos], pIdx = players.indexOf(pl);
      if (t.type === 'land' || t.type === 'island') {
        const disc = pl.id === 'parrot' ? .85 : 1;
        if (t.owner < 0) {
          const cost = Math.round(t.price * disc);
          if (pl.money >= cost) {
            const ok = pl.isHuman ? await askHuman([[`${T_.buy} (-${cost})`, true, '#38b000'], [T_.pass, false, '#94a3b8']]) : true;
            if (ok) { pl.money -= cost; t.owner = pIdx; t.lv = 1; sfx('pick'); logEl.textContent = `${pl.name}: ${t.name} ${T_.buy}! (-${cost})`; refreshUI(); if (!pl.isHuman) await waitTap(logEl.textContent, 'gold_coin'); }
          }
        } else if (t.owner === pIdx || (gMode === 'team' && sameTeam(t.owner, pIdx))) {
          if (t.type === 'land' && t.lv < 4) {
            const cost = Math.round(t.price * .6 * disc);
            if (pl.money >= cost) {
              const bLbl = t.owner === pIdx ? T_.build : T_.teamHelp;
              const ok = pl.isHuman ? await askHuman([[`${bLbl} (-${cost})`, true, '#f59e0b'], [T_.pass, false, '#94a3b8']]) : true;
              if (ok) { pl.money -= cost; t.lv++; sfx('lvl'); logEl.textContent = `${pl.name}: ${t.name} ${bLbl} (Lv${t.lv})`; refreshUI(); if (!pl.isHuman) await waitTap(logEl.textContent, 'gold_coin'); }
            }
          }
        } else {
          const ow = players[t.owner];
          let toll = tollOf(t);
          if (pl.id === 'giraffe') toll = Math.round(toll * .8);
          pl.money -= toll; ow.money += toll; sfx('hit');
          logEl.textContent = `${pl.name} → ${ow.name} ${T_.toll} -${toll}`;
          refreshUI(); await waitTap(logEl.textContent, 'gold_coin');
          if (pl.money < 0) {
            if (gMode === 'team' || pl.isHuman) { finishBoard(ow.team, `${pl.name} ${NT.bankrupt}`); return; }
            await eliminate(pl); await nextTurn(); return;   // 개인전: 해당 AI 만 탈락
          }
          if (t.type === 'land' && t.lv < 4) {
            const takeCost = Math.round(t.price * (.8 + .4 * t.lv) * 1.2 * (pl.id === 'tiger' ? .8 : 1));
            if (pl.money >= takeCost) {
              const ok = pl.isHuman ? await askHuman([[ico('keys', 16) + ` ${T_.take} (-${takeCost})`, true, '#e04885'], [T_.pass, false, '#94a3b8']]) : (pl.money > takeCost + 250);
              if (ok) { pl.money -= takeCost; ow.money += Math.round(takeCost * .5); t.owner = pIdx; sfx('rescue'); logEl.textContent = `${pl.name}: ${t.name} ${T_.take}! (-${takeCost})`; refreshUI(); if (!pl.isHuman) await waitTap(logEl.textContent, 'keys'); }
            }
          }
        }
      } else if (t.type === 'jail') { pl.jail = 3; refreshUI(); sfx('hit'); await waitTap(NT.jailMsg, 'sleep'); }
      else if (t.type === 'travel') { pl.warp = true; sfx('lvl'); await waitTap(NT.travelMsg, 'travel'); }
      else if (t.type === 'park') { await startFestival(pl, pIdx); }
      else if (t.type === 'rainbow') { pl.money += 250; sfx('chest'); await waitTap(NT.rainbowMsg, 'presents'); }
      else if (t.type === 'chance') {
        await waitTap(T_.chance, 'secret_card');
        const mul = pl.id === 'fox' ? 1.5 : 1, r = rint(0, 2);
        if (r === 0) { const gain = Math.round(220 * mul); pl.money += gain; logEl.textContent = `${T_.chance} +${gain}`; sfx('chest'); }
        else if (r === 1) {
          const empty = TILES.find(x => (x.type === 'land') && x.owner < 0);
          if (empty) { empty.owner = pIdx; empty.lv = 1; logEl.textContent = `${T_.chance} ${empty.name} ${NT.free}`; sfx('lvl'); }
          else { pl.money += 180; logEl.textContent = `${T_.chance} +180`; }
        } else {
          players.forEach(o => { if (o !== pl && !o.bankrupt) { const gift = Math.min(80, Math.max(0, o.money)); o.money -= gift; pl.money += gift; } });
          logEl.textContent = `${T_.chance} ${NT.gift}`; sfx('pick');
        }
        await waitTap(logEl.textContent, 'secret_card');
      }
      refreshUI(); await mgSleep(450);
      if (isDouble && !over && pl.jail === 0 && !pl.warp) {
        logEl.textContent = `${pl.name}: ${T_.double}`; await waitTap(logEl.textContent, 'dice');
        if (pl.isHuman) { busy = false; actBox.innerHTML = ''; actBox.appendChild(rollBtn()); }
        else { await mgSleep(500); busy = false; await rollDice(); }
      } else { await nextTurn(); }
    };
    const rollDice = async () => {
      if (busy || over || g.dead) return;
      busy = true; actBox.innerHTML = ''; sfx('click');
      const pl = players[cur];
      for (let i = 0; i < 6; i++) {
        drawDieFace(d1El, rint(1, 6)); drawDieFace(d2El, rint(1, 6));
        d1El.style.transform = `rotate(${rint(-20, 20)}deg) scale(1.1)`; d2El.style.transform = `rotate(${rint(-20, 20)}deg) scale(1.1)`;
        await mgSleep(55);
      }
      d1El.style.transform = ''; d2El.style.transform = '';
      let a = rint(1, 6), b = rint(1, 6);
      if (pl.id === 'cat' && a !== b && Math.random() < .12) b = a;
      drawDieFace(d1El, a); drawDieFace(d2El, b);
      const steps = a + b; let isDouble = a === b;
      logEl.textContent = `${pl.name}: ${a} + ${b} = ${steps}!`;
      if (pl.jail > 0) {   // 낮잠 감옥: 더블이면 즉시 탈출, 아니면 2턴 쉬고 3턴째 탈출
        if (isDouble) { pl.jail = 0; isDouble = false; logEl.textContent += ' ' + NT.escape; }
        else { pl.jail--; if (pl.jail > 0) { logEl.textContent = `${pl.name}: ${NT.jailRest} (${pl.jail})`; refreshUI(); await mgSleep(700); await nextTurn(); return; } logEl.textContent += ' ' + NT.escape; }
        refreshUI();
      }
      for (let s = 0; s < steps; s++) {
        if (g.dead) return;
        pl.pos = (pl.pos + 1) % TILES.length;
        placeTokens(); hopTok(cur); sfx('click');
        if (pl.pos === 0) { const pay = pl.isHuman ? 250 : 200; pl.money += pay; refreshUI(); logEl.textContent = `${pl.name}: ${T_.startPay}`; }
        await mgSleep(130);
      }
      await handleTile(pl, isDouble);
    };
    // 보드 터치 → 가장 가까운 칸 (열기구 이동 / 축제 개최 지정)
    let drag = null;
    view.addEventListener('pointerdown', ev => {
      if (over) return;
      ev.stopPropagation();
      drag = { x: ev.clientX, y: ev.clientY, px: panX, py: panY, moved: false };
      board.style.transition = 'none';
      try { view.setPointerCapture(ev.pointerId); } catch (_) { }
    });
    view.addEventListener('pointermove', ev => {
      if (!drag) return;
      const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) > 8) drag.moved = true;
      if (drag.moved) { panX = drag.px + dx; panY = drag.py + dy; camera(); }
    });
    view.addEventListener('pointerup', async ev => {
      const d = drag; drag = null;
      board.style.transition = 'transform .35s ease-out';
      if (!d || d.moved || (!warpPick && !festPick) || over) return;
      const rc = board.getBoundingClientRect(), k = rc.width / 960, lx = (ev.clientX - rc.left) / k, ly = (ev.clientY - rc.top) / k;
      let best = -1, bd = 1.3;
      tileEls.forEach((e, i) => { const dist = Math.abs(lx - e.x) / (TW / 2) + Math.abs(ly - e.y) / (TH / 2); if (dist < bd) { bd = dist; best = i; } });
      if (best < 0) return;
      if (festPick) { const t = TILES[best]; if (t.owner === 0 && (t.type === 'land' || t.type === 'island')) { const f = festPick; festPick = false; f(t); } return; }
      if (warpPick && !busy) { warpPick = false; busy = true; sfx('lvl'); players[0].pos = best; placeTokens(); hopTok(0); await handleTile(players[0], false); }
    });
    view.addEventListener('pointercancel', () => { drag = null; board.style.transition = 'transform .35s ease-out'; });

    const btnRow = el('div', ''); btnRow.style.cssText = 'position:absolute;right:6px;top:62px;display:flex;gap:2px;z-index:9;';
    const zOutBtn = mgBtn('➖', () => { zoomLv = Math.max(0.55, +(zoomLv - 0.15).toFixed(2)); zoomed = zoomLv > 0.85; camera(); }, '#5c7cfa');
    const zoomBtn = mgBtn(ZT.zoomIn, () => { zoomed = !zoomed; zoomLv = zoomed ? 1.25 : 0.65; pin = null; panX = 0; panY = 0; camera(); }, '#4ea8de');
    const zInBtn = mgBtn('➕', () => { zoomLv = Math.min(1.80, +(zoomLv + 0.15).toFixed(2)); zoomed = zoomLv > 0.85; camera(); }, '#5c7cfa');
    const exitBtn = mgBtn(ZT.exit, closeMarble, '#b0a090');
    for (const b of [zOutBtn, zoomBtn, zInBtn, exitBtn]) { b.style.padding = '4px 7px'; b.style.margin = '0'; b.style.fontSize = '10.5px'; }
    btnRow.append(zOutBtn, zoomBtn, zInBtn, exitBtn); wrap.append(btnRow);
    pCards.forEach((c, i) => {
      let last = 0; const fire = ev => { ev.stopPropagation(); if (ev.cancelable) ev.preventDefault(); const n = performance.now(); if (n - last < 250) return; last = n; sfx('click'); panX = 0; panY = 0; if (zoomed && pin === i) { zoomed = false; pin = null; zoomLv = 0.65; } else { zoomed = true; pin = i; zoomLv = 1.25; } camera(); };
      c.box.addEventListener('pointerdown', fire); c.box.addEventListener('click', fire);
    });
    p.appendChild(wrap);
    placeTokens(); refreshUI();
    actBox.appendChild(rollBtn());
    g.api = { TILES, players, COORD, get cur() { return cur; }, rollDice, tollOf, handleTile };
  }
  return g;
}

function islFinishFish() {
  const f = ISL.fish, t = IT(); ISL.fish = null; if (!f) return; ISL.fishTry++;
  if (f.id === 'cloudFish') {
    const blue = Math.random() < .45 || ISL.fishTry % 3 === 0;
    ISL.catchIcon = { img: ISL.A.obj[blue ? 'cloudB' : 'cloudW'], t: 0 };
    if (blue) { islPaint('blue', 1); } else islToast(t.cloudW, '#fff');
  } else if (f.id === 'seaFish' && ISL.dark <= .5) {   // 해변 낚시(낮): 파랑 물감 / 밤: 별조각
    if (Math.random() < .5) { ISL.catchIcon = { img: ISL.A.obj.cloudB, t: 0 }; islPaint('blue', 1); } else islToast(t.nibble, '#cfe');
  } else if (ISL.dark > .5) {
    if (Math.random() < .7) { ISL.catchIcon = { img: ISL.A.star, t: 0 }; islPaint('yellow', 1); } else islToast(t.nibble, '#cfe');
  } else islToast(t.noStar, '#ffe9a8');
}
const islRescued = i => { const stReq = (Math.min(i, 4) + 1) * 5; return (((ABC_SAVE.stages[stReq] && ABC_SAVE.stages[stReq].clear) || (OPT.clearedStage || 0) >= stReq) && (i !== 4 || tigerFull())); };
const ISL_EXTRA = ['panda', 'owl', 'bear', 'sheep', 'frog', 'penguin'];
const islNpcOk = n => islRescued(n.i) && !!(ISL.A.ch[n.f] && ISL.A.ch[n.f].s);
addEventListener('keydown', e => { if (state === 'island' && (e.key === 'e' || e.key === 'E' || e.key === ' ' || e.key === 'Enter')) islAction(); });
// 탭(짧은 터치)으로 동료에게 말 걸기
let islTapDown = null;
cv.addEventListener('pointerdown', e => { islTapDown = { t: performance.now(), p: lpos(e) }; });
cv.addEventListener('pointerup', e => {
  if (state !== 'island' || !islTapDown) return; const d = islTapDown, p = lpos(e); islTapDown = null;
  if (performance.now() - d.t > 320 || Math.hypot(p[0] - d.p[0], p[1] - d.p[1]) > 10) return;
  const wx = p[0] + ISL.cam.x, wy = p[1] + ISL.cam.y;
  for (const n of ISL.npcs) if (islRescued(n.i) && Math.abs(wx - n.x) < 22 && wy > n.y - 56 && wy < n.y + 8) { islGreet(n); return; }
});

/* ---- 업데이트 ---- */

/* ---- EasyStar.js A* 길찾기: 현재 맵(마을/해변/동굴)의 충돌(ISL.solids → islBlocked)을 16px 격자로 등록. CDN 실패 시 기존 BFS 사용 ---- */
const ES = { inst: null, key: '', C: 16, nx: 0, ny: 0 };
function esBuild() {
  if (!window.EasyStar) return false;
  const w = ISL.bch ? ISL.bch.w : (ISL.mw || 0) * (ISL_TS || 48), h = ISL.bch ? ISL.bch.h : (ISL.mh || 0) * (ISL_TS || 48), key = (ISL.bch ? ISL.bch.name : 'town') + ':' + w + 'x' + h;
  if (ES.inst && ES.key === key) return true; if (!(w > 0 && h > 0)) return false;
  const C = ES.C, nx = Math.ceil(w / C), ny = Math.ceil(h / C), g = [];
  for (let y = 0; y < ny; y++) { const row = []; for (let x = 0; x < nx; x++) { const cx = x * C + C / 2, cy = y * C + C / 2; row.push(islBlocked(cx, cy) || islBlocked(cx - 6, cy) || islBlocked(cx + 6, cy) || islBlocked(cx, cy - 6) || islBlocked(cx, cy + 6) ? 1 : 0); } g.push(row); }
  const e = new EasyStar.js(); e.setGrid(g); e.setAcceptableTiles([0]); e.enableDiagonals(); e.disableCornerCutting(); e.setIterationsPerCalculation(3000);
  ES.inst = e; ES.key = key; ES.nx = nx; ES.ny = ny; return true;
}
function findPathGrid(x1, y1, x2, y2, cb) {   // 공용 경로 탐색: 월드 좌표 → 월드 좌표 경로 [{x,y}…] (실패 시 cb(null))
  try {
    if (!esBuild()) { cb && cb(null); return false; }
    const C = ES.C, cl = (v, m) => Math.max(0, Math.min(m - 1, Math.floor(v / C)));
    ES.inst.findPath(cl(x1, ES.nx), cl(y1, ES.ny), cl(x2, ES.nx), cl(y2, ES.ny), p => { cb && cb(p ? p.map(q => ({ x: q.x * C + C / 2, y: q.y * C + C / 2 })) : null); });
    return true;
  } catch (e) { cb && cb(null); return false; }
}
function esTick() { if (ES.inst) ES.inst.calculate(); }
function islNpcGo(n, noES) {   // 목적지: 50% 마을 명소(분수·집 앞·상점 앞), 50% 아무 곳 → 격자 BFS 길찾기
  const R = ISL.reach; if (!R) { n.wait = 2; return; }
  n.esPend = false;
  if (!R.clear) { R.clear = new Uint8Array(R.nx * R.nx); const g = (x, y) => x >= 0 && y >= 0 && x < R.nx && y < R.nx && R.seen[y * R.nx + x]; for (const i of R.cells) { const x = i % R.nx, y = (i / R.nx) | 0; R.clear[i] = g(x + 1, y) && g(x - 1, y) && g(x, y + 1) && g(x, y - 1) && g(x + 1, y + 1) && g(x - 1, y - 1) && g(x + 1, y - 1) && g(x - 1, y + 1) ? 1 : 0; } }
  const cellOf = (x, y) => Math.floor(y / R.C) * R.nx + Math.floor(x / R.C);
  let tx, ty;
  if (Math.random() < .5) { const L = ISL.spots.filter(q => q.rect).map(q => ({ x: q.x, y: q.y + 34 })); if (ISL.fount) L.push({ x: ISL.fount.x + ISL.fount.w / 2, y: ISL.fount.y + ISL.fount.h + 40 }); const t = pick(L); if (t) { tx = t.x + rnd(-40, 40); ty = t.y + rnd(0, 30); } }
  if (tx == null || !R.clear[cellOf(tx, ty)]) { const p = islReachPick([], 0); if (!p) { n.wait = 2; return; } tx = p.x; ty = p.y; }
  const goal = cellOf(tx, ty), start = cellOf(n.x, n.y); if (goal === start || !R.seen[goal] || !R.seen[start]) { n.wait = 1; return; }
  if (!noES && window.EasyStar) {   // EasyStar A* 우선 (실패하면 아래 기존 BFS 로 폴백)
    n.esPend = true; n.wait = 6;
    if (findPathGrid(n.x, n.y, tx, ty, p => { if (!n.esPend) return; n.esPend = false; if (p && p.length > 1) { n.path = p.filter((c, k) => k % 2 === 1 || k === p.length - 1); n.pi = 0; n.stuck = 0; n.wait = 0; } else { n.wait = 0; islNpcGo(n, true); } })) return;
    n.esPend = false; n.wait = 0;
  }
  const bfs = ok => { const prev = new Int32Array(R.nx * R.nx).fill(-1); prev[start] = start; const q = [start]; for (let h = 0; h < q.length; h++) { const i = q[h], x = i % R.nx, y = (i / R.nx) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= R.nx || Y >= R.nx) continue; const j = Y * R.nx + X; if (prev[j] >= 0 || !ok[j]) continue; prev[j] = i; if (j === goal) return prev; q.push(j); } } return null; };
  const prev = bfs(R.clear) || bfs(R.seen);   // 벽에서 떨어진 길 우선, 안 되면 좁은 길도 허용
  if (!prev) { n.wait = 1.5; return; }
  const cells = []; for (let i = goal; i !== start; i = prev[i]) cells.push(i); cells.reverse();
  n.path = cells.filter((c, k) => k % 2 === 1 || k === cells.length - 1).map(c => ({ x: (c % R.nx) * R.C + R.C / 2, y: ((c / R.nx) | 0) * R.C + R.C / 2 })); n.pi = 0; n.stuck = 0;
}
function islMoveEntity(o, dx, dy) { if (!islBlocked(o.x + dx, o.y)) o.x += dx; if (!islBlocked(o.x, o.y + dy)) o.y += dy; }

/* ================================================================
 * 서브 맵 장면: 남쪽 해변(beach_map) · 동굴 가는 길(cave_road) · 보석 동굴 내부(cave_inside)
 *  - Tiled(.tmj)의 Collision 사각형 = 충돌, Objects 의 이름 = 입·출구/스폰/낚시/제단 (그림 색 판별 없음)
 *  - 마을 상태(ISL 의 충돌·NPC·동물 등)는 통째로 보관했다가 마을로 나갈 때 복원
 * ================================================================ */
const SCN = {
  beach: { bases: [['new_beach_map1', 'new_beach_map1'], ['beach_map', 'beach_map']], ret: -80, title: { ko: '남쪽 해변', jp: '南のビーチ', en: 'South Beach' } },
  cave_road: { bases: [['cave_road', 'cave_road']], ret: 90, title: { ko: '보석 동굴 가는 길', jp: '宝石の洞窟への道', en: 'Gem Cave Road' } },
  cave_inside: { bases: [['cave_inside', 'cave_inside']], title: { ko: '보석 동굴', jp: '宝石の洞窟', en: 'Gem Cave' } } };
const SCN_EXIT = { to_town: ['town'], to_cave_inside: ['cave_inside', 'spawn_entrance'], to_cave_road: ['cave_road', 'spawn_cave_front'] };
const BCH_KEYS = ['bgImg', 'solids', 'spots', 'npcs', 'fauna', 'objs', 'houses', 'doors', 'clouds', 'lamps', 'lampNamed', 'lightPts', 'windows', 'fount', 'carrot', 'reach', 'water', 'cloverSites', 'fourPos'];
const scnTitle = n => (SCN[n] && (SCN[n].title[OPT.lang] || SCN[n].title.ko)) || '';
function islBchBlocked(x, y) {   // 발 판정 12 x 8: 장면 가장자리 + Collision 사각형
  const B = ISL.bch; if (x < 20 || y < 20 || x > B.w - 20 || y > B.h - 20) return true;
  for (const s of ISL.solids) if (x + 6 > s.x && x - 6 < s.x + s.w && y + 4 > s.y && y - 4 < s.y + s.h) return true;
  return false;
}
function bchParse(map) {   // Collision / Objects 레이어 → 충돌 사각형, 이름 붙은 사각형
  const sol = [], obj = [];
  for (const L of map.layers || []) {
    if (L.type !== 'objectgroup') continue; const nm = String(L.name || '').trim().toLowerCase();
    for (const o of L.objects || []) {
      const r = { x: o.x || 0, y: o.y || 0, w: o.width || 0, h: o.height || 0, name: String(o.name || '').trim() };
      if (nm === 'collision') { if (r.w > 0 && r.h > 0) sol.push(r); } else if (nm === 'objects' && r.name) obj.push(r);
    }
  } return { sol, obj };
}
const bchSea = (x, y, min) => { const B = ISL.bch; return x > 30 && x < B.w - 30 && y >= min && y <= B.h - 24; };
const bchLand = (x, y) => y >= 70 && y < ISL.bch.landMax && !islBchBlocked(x, y);
function bchMakeFauna() {   // 해변: 바다 동물은 y>460 바다에서만, 새·나비는 y<430 위쪽 풀밭·모래사장에서만
  const B = ISL.bch, F = [], used = [];
  const C = 12, nx = Math.ceil(Math.max(B.w, B.h) / C), seen = new Uint8Array(nx * nx), cells = [];
  for (let cy = 0; cy * C < B.h; cy++) for (let cx = 0; cx < nx && cx * C < B.w; cx++) if (bchLand(cx * C + C / 2, cy * C + C / 2)) { seen[cy * nx + cx] = 1; cells.push(cy * nx + cx); }
  ISL.reach = { C, nx, seen, cells };
  const pick = (min, max, md) => { for (let t = 0; t < 400; t++) { const x = rnd(60, B.w - 60), y = rnd(min, Math.min(max, B.h - 30)); if (used.every(u => Math.hypot(u.x - x, u.y - y) > md)) { used.push({ x, y }); return { x, y }; } } return { x: rnd(60, B.w - 60), y: Math.min(max, B.h - 30) }; };
  for (let i = 0; i < 3; i++) { const p = pick(Math.min(B.seaMin + 60, B.h - 40), B.h - 30, 260); F.push({ k: 'dolphin', x: p.x, y: p.y, dir: i % 2 ? 'w' : 'e', tmr: rnd(2, 6), st: 'swim', jt: 0 }); }
  for (let i = 0; i < 2; i++) { const p = pick(Math.min(B.seaMin + 25, B.h - 36), B.h - 28, 220); F.push({ k: 'turtle', x: p.x, y: p.y, hx: p.x, hy: p.y, lr: 150, dir: 'e', tmr: 2, vx: 0, vy: 0 }); }
  const d0 = pick(Math.min(B.seaMin + 20, B.h - 36), B.h - 28, 200);
  [['whiteDuck', -14, 0], ['whiteDuck', 14, 8], ['yellowDuck', 0, -8]].forEach(([k, ox, oy]) => F.push({ k: 'duck', sk: k, x: d0.x + ox, y: Math.max(B.seaMin + 12, d0.y + oy), hx: d0.x, hy: d0.y, lr: 100, dir: 'e', tmr: rnd(1, 3), vx: 0, vy: 0 }));
  const used2 = []; for (let i = 0; i < 3; i++) { const p = islReachPick(used2, 300); if (p) F.push({ k: 'bird', x: p.x, y: p.y, hx: p.x, hy: p.y, lr: 230, dir: 's', st: 'walk', tmr: rnd(1, 4), vx: 0, vy: 0 }); }
  const fa = []; for (let i = 0; i < 2; i++) { let p = null; for (let t = 0; t < 30 && (!p || p.y > B.landMax - 100); t++) p = islReachPick(fa, 260); if (p) fa.push(p); }
  for (let i = 0; i < 6 && fa.length; i++) { const p = fa[i % fa.length]; F.push({ k: 'fly', sk: ['bee', 'butterfly_pink', 'butterfly_blue'][i % 3], ax: p.x + rnd(-30, 30), ay: Math.min(B.landMax - 100, p.y - 30), ph: i * 1.7, x: p.x, y: p.y, dir: 'e' }); }
  return F;
}
function bchFauna(f, dt) {
  const B = ISL.bch, walk = (spd, ok) => {
    f.tmr -= dt;
    if (f.tmr <= 0) { f.tmr = rnd(1, 3.5); if (Math.random() < .35) { f.vx = f.vy = 0; } else { const a = rnd(0, TAU); f.vx = Math.cos(a) * spd; f.vy = Math.sin(a) * spd; f.dir = islFace(f.vx, f.vy); } }
    const nx = f.x + f.vx * dt, ny = f.y + f.vy * dt;
    if (ok(nx, ny)) { f.x = nx; f.y = ny; } else { f.vx = -f.vx; f.vy = -f.vy; if (f.vx || f.vy) f.dir = islFace(f.vx, f.vy); }
  };
  switch (f.k) {
    case 'dolphin':
      if (f.st === 'jump') { f.jt += dt; if (f.jt > .75) { f.st = 'swim'; f.tmr = rnd(4, 8); } }
      else {
        const nx = f.x + (f.dir === 'e' ? 32 : -32) * dt, ny = clamp(f.y + Math.sin(T * .7 + f.x * .02) * 6 * dt, Math.min(B.seaMin + 60, B.h - 40), B.h - 30);
        if (nx > 50 && nx < B.w - 50) { f.x = nx; f.y = ny; } else f.dir = f.dir === 'e' ? 'w' : 'e';
        f.tmr -= dt; if (f.tmr <= 0) { f.st = 'jump'; f.jt = 0; }
      } break;
    case 'turtle': walk(12, (x, y) => bchSea(x, y, B.seaMin + 25) && Math.hypot(x - f.hx, y - f.hy) < f.lr); break;
    case 'duck': walk(14, (x, y) => bchSea(x, y, B.seaMin + 15) && Math.hypot(x - f.hx, y - f.hy) < f.lr); break;
    default: islFauna(f, dt); if (f.y > B.landMax - 2) f.y = B.landMax - 2; if (f.y < 24) f.y = 24;   // 새·나비·꿀벌: 위쪽 구역에만
  }
}
async function islSceneEnter(name, spawn) {
  const cfg = SCN[name]; if (!cfg || ISL.bchBusy) return false; ISL.bchBusy = true;
  try {
    let map = null, im = null;   // 새 맵(new_beach_map1)을 먼저, 없으면 이전 맵 파일로
    for (const [tb, pb] of cfg.bases) {
      const m = await fetch(BASE + 'Island/map/' + tb + '.tmj?v=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.json() : null).catch(() => null);
      const i = (m && m.layers) ? await loadImg(BASE + 'Island/map/' + pb + '.png') : null;
      if (m && m.layers && i) { map = m; im = i; LOG.ok.push('Island/map/' + tb + '.tmj'); break; }
    }
    if (!map || !im) { LOG.miss.push('Island/map/' + cfg.bases.map(b => b[0] + '.tmj').join(' | ')); return false; }
    const P = bchParse(map), w = im.naturalWidth, h = im.naturalHeight;
    if (!ISL.bch) { const S = { px: ISL.px, py: ISL.py, dir: ISL.dir, size: ISL_SIZE, ret: cfg.ret || -80 }; BCH_KEYS.forEach(k => S[k] = ISL[k]); ISL.bchSave = S; }
    ISL.bch = { name, w, h, exits: [] }; ISL.bgImg = im; ISL_SIZE = Math.max(w, h);
    ISL.bch.landMax = 430 * h / 608; ISL.bch.seaMin = 460 * h / 608;   // 사용자 지정 구역(y>460 바다 / y<430 육지)을 맵 높이 비율로 적용
    ISL.solids = P.sol; ISL.spots = []; ISL.npcs = []; ISL.objs = []; ISL.houses = []; ISL.doors = []; ISL.clouds = []; ISL.lamps = []; ISL.lampNamed = []; ISL.lightPts = []; ISL.windows = []; ISL.fount = null; ISL.carrot = null; ISL.reach = null; ISL.water = null; ISL.cloverSites = []; ISL.fourPos = null; ISL.fauna = [];
    let sp = null;
    for (const o of P.obj) {
      const cx = o.x + o.w / 2, cy = o.y + o.h / 2, rect = { x: o.x, y: o.y, w: o.w, h: o.h };
      if (SCN_EXIT[o.name]) ISL.bch.exits.push({ name: o.name, rect });
      else if (o.name === spawn) sp = { x: cx, y: cy };
      else if (o.name === 'beach_fish') ISL.spots.push({ id: 'seaFish', label: 'fish', x: cx, y: cy, r: 44, rect, auto: false });
      else if (o.name === 'open_forge') ISL.spots.push({ id: 'forgePopup', label: 'forge', x: cx, y: cy, r: 52, rect, auto: false });
    }
    if (!sp) sp = { x: w / 2, y: h / 2 };
    let p = sp; if (islBchBlocked(p.x, p.y)) for (let r = 6; r < 300 && islBchBlocked(p.x, p.y); r += 6) for (let a = 0; a < 16; a++) { const x = sp.x + Math.cos(a * TAU / 16) * r, y = sp.y + Math.sin(a * TAU / 16) * r; if (!islBchBlocked(x, y)) { p = { x, y }; break; } }
    ISL.px = p.x; ISL.py = p.y; ISL.dir = 's'; ISL.fx = []; ISL.act = null; ISL.fish = null; ISL.warpCd = 2; ISL.sceneCd = 1.2;
    ISL.cam.x = clamp(ISL.px - W / 2, 0, Math.max(0, w - W)); ISL.cam.y = clamp(ISL.py - H / 2 - 30, 0, Math.max(0, h - H));
    if (name === 'beach') ISL.fauna = bchMakeFauna();
    showPlaceBanner(scnTitle(name)); sfx('popup'); return true;
  } catch (e) { if (ISL.bchSave && !ISL.bch) ISL.bchSave = null; return false; }
  finally { ISL.bchBusy = false; }
}
const islBeachEnter = () => islSceneEnter('beach', 'spawn_north');
function islSceneExit(E) {
  const t = SCN_EXIT[E.name]; if (!t || ISL.bchBusy) return;
  if (t[0] === 'town') islBeachLeave(); else islSceneEnter(t[0], t[1]).then(ok => { if (!ok) ISL.sceneCd = 3; });
}
function islBeachLeave(silent) {   // 마을 상태 복원 (silent: 위치 이동 없이 데이터만 되돌림 — 마을 재진입 직전 안전장치)
  const S = ISL.bchSave; if (!ISL.bch || !S) { ISL.bch = null; return; }
  BCH_KEYS.forEach(k => ISL[k] = S[k]); ISL_SIZE = S.size; ISL.bch = null; ISL.bchSave = null; ISL.fx = []; ISL.act = null; ISL.fish = null;
  if (silent) { ISL.px = S.px; ISL.py = S.py; return; }
  const p = islFreeSpot({ x: S.px, y: S.py + (S.ret || -80) }); ISL.px = p.x; ISL.py = p.y; ISL.dir = S.ret > 0 ? 's' : 'n'; ISL.warpCd = 6;
  ISL.cam.x = clamp(ISL.px - W / 2, 0, ISL_SIZE - W); ISL.cam.y = clamp(ISL.py - H / 2 - 30, 0, ISL_SIZE - H);
  showPlaceBanner({ ko: '핑크빛 동화 마을', jp: 'ピンクのおとぎ村', en: 'Pink Fairy Village' }[OPT.lang] || '핑크빛 동화 마을');
}
function islandUpdate(dt) {
  if (state !== 'island') return; if (!ISL.built) return;
  const popOpen = $('#pop').classList.contains('on');
  if (ISL.tmj) { ABC_SAVE.carrotT = (ABC_SAVE.carrotT || 0) + dt; ISL.svT = (ISL.svT || 0) + dt; if (ISL.svT > 20) { ISL.svT = 0; markSave(); } }
  ISL.clock += dt; const tod = (ISL.clock / ISL_DAY) % 1, dk = (a, b, v) => clamp((v - a) / (b - a), 0, 1);
  ISL.dark = tod < .45 ? 0 : tod < .53 ? dk(.45, .53, tod) : tod < .93 ? 1 : 1 - dk(.93, 1, tod);
  ISL.doorCd = Math.max(0, ISL.doorCd - dt);
  // 이동
  const mv = popOpen || ISL.fish ? { x: 0, y: 0, m: 0 } : getMove(); ISL.moving = mv.m > .05;
  if (ISL.moving) {
    const run = !!(ISL.run || keys.shift), sp = 120 * (.55 + .45 * mv.m) * (run ? 2.00 : 1), dx = mv.x * sp * dt, dy = mv.y * sp * dt;
    if (!islBlocked(ISL.px + dx, ISL.py)) ISL.px += dx; if (!islBlocked(ISL.px, ISL.py + dy)) ISL.py += dy; ISL.dir = islFace(mv.x, mv.y); ISL.walkT += dt * (run ? 1.4 : 1);
    if (run) { ISL.dustT = (ISL.dustT || 0) - dt; if (ISL.dustT <= 0) { ISL.dustT = .07; ISL.fx.push({ x: ISL.px + rnd(-5, 5), y: ISL.py - 1, vx: -mv.x * rnd(10, 26) + rnd(-12, 12), vy: -rnd(14, 30), l: .5, m: .5, pet: Math.random() < .35 }); } }
  }
  for (const p of ISL.fx) { p.l -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 60 * dt; } ISL.fx = ISL.fx.filter(p => p.l > 0);
  if (ISL.fish) { ISL.fish.t += dt; if (ISL.fish.t >= ISL.fish.dur) islFinishFish(); }
  // 카메라
  const tx = clamp(ISL.px - W / 2, 0, Math.max(0, (ISL.bch ? ISL.bch.w : ISL_SIZE) - W)), ty = clamp(ISL.py - H / 2 - 30, 0, Math.max(0, (ISL.bch ? ISL.bch.h : ISL_SIZE) - H)), k = Math.min(1, dt * 6);
  ISL.cam.x += (tx - ISL.cam.x) * k; ISL.cam.y += (ty - ISL.cam.y) * k;
  if (ISL.bch && !popOpen && !ISL.bchBusy) {   // 장면 출구(to_town / to_cave_inside / to_cave_road) 밟기
    ISL.sceneCd = Math.max(0, (ISL.sceneCd || 0) - dt);
    if (!ISL.sceneCd) for (const E of ISL.bch.exits) if (ISL.px > E.rect.x - 16 && ISL.px < E.rect.x + E.rect.w + 16 && ISL.py > E.rect.y - 16 && ISL.py < E.rect.y + E.rect.h + 16) { ISL.sceneCd = 1.5; islSceneExit(E); break; }
  }
  // 현관 발판 → 실내 로비
  if (ISL.doorCd <= 0) for (const D of ISL.doors) if (ISL.px > D.x && ISL.px < D.x + D.w && ISL.py > D.y && ISL.py < D.y + D.h) { islEnterHome(); return; }
  // 관문(동굴·해변 길 입구): 밟으면 안내
  ISL.warpCd = Math.max(0, (ISL.warpCd || 0) - dt);
  if (ISL.warpCd <= 0 && !popOpen) for (const s of ISL.spots) if (s.trig && s.rect && ISL.px > s.rect.x && ISL.px < s.rect.x + s.rect.w && ISL.py > s.rect.y && ISL.py < s.rect.y + s.rect.h) { ISL.warpCd = 5; const sc = !ISL.bch && (s.msg === 'beachMsg' ? ['beach', 'spawn_north'] : s.msg === 'caveMsg' ? ['cave_road', 'spawn_south'] : null); if (sc) { ISL.warpCd = 8; islSceneEnter(sc[0], sc[1]).then(ok => { if (!ok) { ISL.warpCd = 5; islNote(s); } }); } else islNote(s); break; }
  // 채집 지점 (자동)
  for (const s of ISL.spots) {
    if (!s.auto) continue; if (s.cd > 0) { s.cd -= dt; if (s.cd <= 0) { s.ready = 1; if (s.ref) s.ref.ready = 1; } }
    if (s.ready === 0 || (s.ref && !s.ref.ready)) continue;
    if (Math.hypot(s.x - ISL.px, s.y - ISL.py) < s.r) {
      if (s.id === 'clover') { s.ready = 0; s.cd = rnd(40, 70); islPaint('green', 1, s.x, s.y - 20); }
      else if (s.id === 'apple') { s.ref.ready = 0; s.cd = 60; islPaint('red', 1, s.x, s.y - 60); }
      else if (s.id === 'carrot') { s.ref.ready = 0; s.cd = 45; islPaint('orange', 1, s.x, s.y - 20); }
      else if (s.id === 'clover4') { s.ready = 0; ABC_SAVE.fourLeafClover = (ABC_SAVE.fourLeafClover || 0) + 1; markSave(); sfx('lvl'); vib([20, 30, 40]); islToast(IT().four, '#9dffb0', s.x, s.y - 24); ISL.fourPos = null; ISL.fourCd = 20; ISL.spots.splice(ISL.spots.indexOf(s), 1); }
    }
  }
  // 네잎클로버: 잔디에 하나만 반짝
  if (!ISL.fourPos) { ISL.fourCd -= dt; if (ISL.fourCd <= 0 && ISL.cloverSites.length) { const c = pick(ISL.cloverSites); ISL.fourPos = { x: c.x + rint(-18, 18), y: c.y + rint(-14, 14) }; ISL.spots.push({ id: 'clover4', x: ISL.fourPos.x, y: ISL.fourPos.y, r: 22, auto: 1, ready: 1, cd: 0 }); } }
  ISL.act = islNearestAction();
  const ab = document.getElementById('isl-act');
  if (ab) { const show_ = ISL.act && !popOpen && !ISL.fish; ab.style.display = show_ ? 'block' : 'none'; if (show_) islTxt(ab, '[ ' + ISL.act.label + ' ]'); const a2 = document.getElementById('isl-act2'); if (a2) a2.style.display = (show_ && a2._skin) ? 'block' : 'none'; }
  for (const hid of ['isl-run', 'isl-fit', 'isl-home']) {
    const hb = document.getElementById(hid);
    if (hb && (hid !== 'isl-home' || !ISL.hasLobby)) hb.style.visibility = popOpen ? 'hidden' : 'visible';
  }
  if (Math.floor(ISL.clock * 2) !== ISL._lc) { ISL._lc = Math.floor(ISL.clock * 2); islLabels(); }
  // 동료 산책: 마을 전체를 자유롭게 (길찾기 + 두리번 + ♪/♥ 말풍선), Collision 은 그대로 적용
  for (const n of ISL.npcs) {
    if (!islNpcOk(n)) continue;
    if (n.pend && ISL.fount) { n.pend = false; const F = ISL.fount, p = islFreeSpot({ x: F.x + F.w / 2 + rnd(-110, 110), y: F.y + F.h + rnd(24, 90) }); n.x = p.x; n.y = p.y; }
    if (n.emT > 0) n.emT -= dt;
    if (Math.hypot(ISL.px - n.x, ISL.py - n.y) < 26) { n.moving = false; n.dir = islFace(ISL.px - n.x, ISL.py - n.y); continue; }   // 토낑이가 곁에 오면 멈춰서 바라본다
    if (!n.path) {
      n.moving = false; n.wait -= dt; n.lookT -= dt;
      if (n.lookT <= 0) { n.lookT = rnd(.6, 1.6); if (Math.random() < .65) n.dir = pick(['e', 'se', 's', 'sw', 'w', 'nw', 'n', 'ne']); if (n.emT <= 0 && Math.random() < .1) { n.em = pick(['♪', '♥']); n.emT = 2; } }
      if (n.wait <= 0) islNpcGo(n);
      continue;
    }
    const w = n.path[n.pi], dx = w.x - n.x, dy = w.y - n.y, l = Math.hypot(dx, dy);
    if (l < 3) { n.pi++; if (n.pi >= n.path.length) { n.path = null; n.wait = rnd(2, 6); n.moving = false; if (Math.random() < .5) { n.em = pick(['♪', '♥']); n.emT = 2.2; } } continue; }
    const px = n.x, py = n.y; islMoveEntity(n, dx / l * 34 * dt, dy / l * 34 * dt); n.dir = islFace(dx, dy); n.moving = true;
    if (Math.abs(n.x - px) + Math.abs(n.y - py) < .02) { n.stuck = (n.stuck || 0) + dt; if (n.stuck > .6) { n.path = null; n.stuck = 0; n.wait = .8; n.moving = false; } } else n.stuck = 0;
  }
  // 생태계
  for (const f of ISL.fauna) { if (ISL.bch) bchFauna(f, dt); else islFauna(f, dt); }
  for (const c of ISL.clouds) c.ph += dt;
  for (const t of ISL.toasts) t.t += dt; ISL.toasts = ISL.toasts.filter(t => t.t < 1.6);
  if (ISL.catchIcon) { ISL.catchIcon.t += dt; if (ISL.catchIcon.t > 1.4) ISL.catchIcon = null; }
  if (ISL.chat && performance.now() / 1000 - ISL.chat.t0 > ISL.chat.dur) ISL.chat = null;
}
function islFauna(f, dt) {
  const walk = (spd, ok) => {
    f.tmr -= dt;
    if (f.tmr <= 0) { f.tmr = rnd(1, 3.5); if (Math.random() < .35) { f.vx = f.vy = 0; } else { const a = rnd(0, TAU); f.vx = Math.cos(a) * spd; f.vy = Math.sin(a) * spd; f.dir = islFace(f.vx, f.vy); } }
    const nx = f.x + f.vx * dt, ny = f.y + f.vy * dt;
    if (ok(nx, ny)) { f.x = nx; f.y = ny; } else { f.vx = -f.vx; f.vy = -f.vy; if (f.vx || f.vy) f.dir = islFace(f.vx, f.vy); }
  };
  const land = (x, y) => !islBlocked(x, y) && (f.hx == null ? Math.hypot(x - ISL_CX, y - ISL_CY) < 760 : (Math.hypot(x - f.hx, y - f.hy) < f.lr && islIsReach(x, y)));
  switch (f.k) {
    case 'bird':
      if (f.st === 'fly') { f.x += f.vx * dt; f.y += f.vy * dt; f.tmr -= dt; if (f.tmr <= 0) { f.st = 'walk'; f.vx = f.vy = 0; f.tmr = 2; if (f.hx != null) { if (islBlocked(f.x, f.y) || !islIsReach(f.x, f.y) || Math.hypot(f.x - f.hx, f.y - f.hy) > f.lr) { f.x = f.hx; f.y = f.hy; } } else if (islBlocked(f.x, f.y)) { f.x = ISL_CX + rnd(-200, 200); f.y = ISL_CY + rnd(120, 300); } } }
      else { walk(18, land); if (Math.random() < dt * .05) { f.st = 'fly'; let a = rnd(0, TAU); if (f.hx != null) { f.tmr = rnd(1, 2); if (Math.hypot(f.x - f.hx, f.y - f.hy) > f.lr * .5) a = Math.atan2(f.hy - f.y, f.hx - f.x) + rnd(-.5, .5); } else f.tmr = rnd(2, 3.5); f.vx = Math.cos(a) * 60; f.vy = Math.sin(a) * 60 * .6; f.dir = islFace(f.vx, f.vy); } }
      break;
    case 'squirrel': if (f.st === 'eat') { f.tmr -= dt; if (f.tmr <= 0) { f.st = 'walk'; f.tmr = 1; } } else { walk(22, land); if (Math.random() < dt * .15) { f.st = 'eat'; f.tmr = rnd(2, 4); f.vx = f.vy = 0; } } break;
    case 'duck': walk(14, f.water ? ((x, y) => islIsWater(x, y, 7) && Math.hypot(x - f.hx, y - f.hy) < f.lr) : f.hx != null ? land : (x, y) => islGround(x, y) === 11 ? Math.hypot((x - 1680) / 125, (y - 1205) / 160) < 1 : false); break;
    case 'turtle': walk(12, (x, y) => (islGround(x, y) === 21 || islGround(x, y) === 10) && y > 1960 && y < 2260 && x > 900 && x < 1700); break;
    case 'dolphin':
      if (f.st === 'jump') { f.jt += dt; if (f.jt > .75) { f.st = 'swim'; f.tmr = rnd(4, 8); } }
      else { f.x += (f.dir === 'e' ? 34 : -34) * dt; f.tmr -= dt; if (f.x > 1900) f.dir = 'w'; if (f.x < 600) f.dir = 'e'; if (f.tmr <= 0) { f.st = 'jump'; f.jt = 0; } }
      break;
    case 'fly': f.ph += dt * 1.6; f.x = f.ax + Math.cos(f.ph) * 90 + Math.sin(f.ph * 2.3) * 30; f.y = f.ay + Math.sin(f.ph * 1.3) * 70 + Math.cos(f.ph * 3) * 14; f.dir = Math.cos(f.ph) < 0 ? 'e' : 'w'; break;
  }
}

/* ---- 렌더 ---- */
function islSpr(c, x, by, h, flip, outline) {
  if (!c) return false; const s = h / c.height, w = c.width * s;
  const dx = Math.round(-w / 2), dy = Math.round(-h), dw = Math.round(w), dh = Math.round(h);
  ctx.save();
  ctx.translate(Math.round(x), Math.round(by));
  if (flip) ctx.scale(-1, 1);
  if (outline) {
    const ol = sil(c, '#6e4f3a'), d = 1.1;
    ctx.drawImage(ol, dx - d, dy, dw, dh);
    ctx.drawImage(ol, dx + d, dy, dw, dh);
    ctx.drawImage(ol, dx, dy - d, dw, dh);
    ctx.drawImage(ol, dx, dy + d, dw, dh);
    ctx.drawImage(ol, dx - 1, dy - 1, dw, dh);
    ctx.drawImage(ol, dx + 1, dy - 1, dw, dh);
    ctx.drawImage(ol, dx - 1, dy + 1, dw, dh);
    ctx.drawImage(ol, dx + 1, dy + 1, dw, dh);
  }
  ctx.drawImage(c, dx, dy, dw, dh);
  ctx.restore();
  return true;
}
function islSprW(c, x, by, w) { return c ? islSpr(c, x, by, c.height * (w / c.width)) : false; }
function islChar(set, d, x, by, h, outline) { if (!set) return false; const b = ISL_FLIP[d] || d; return islSpr(set[b] || set.s, x, by, h, !!ISL_FLIP[d], outline); }
function islShadow(x, y, rx) { ctx.fillStyle = 'rgba(30,20,50,.22)'; ctx.beginPath(); ctx.ellipse(Math.round(x), Math.round(y), rx, rx * .4, 0, 0, TAU); ctx.fill(); }
function islDrawObj(o) {
  const I = ISL.A;
  if (o.t === 'house') {
    const h = o.h, c = ISL.G[h.gid];
    if (c) islSprW(c, h.x, h.y, h.w * 1.0); else { ctx.fillStyle = '#e8b4c8'; ctx.fillRect(h.x - h.w / 2, h.y - 80, h.w, 80); ctx.fillStyle = '#c36'; ctx.fillRect(h.x - h.w / 2 - 6, h.y - 96, h.w + 12, 20); }
  } else {
    const src = ISL.G[o.gid] || I.obj[o.k]; let ready = true;
    if (o.soil && I.t1['4_0']) islTile(I.t1['4_0'], Math.round(o.x - 16), Math.round(o.y - 20));   // 당근밭·과수원 나무 아래 갈색 밭 토양
    if (o.apple || o.carrot) ready = o.ready;
    if (o.k === 'lamp' || o.flat) { } else if (!o.flat) islShadow(o.x, o.y - 1, Math.min(24, (src ? src.width * (o.h / src.height) : 30) * .3));
    if (src) {
      if (o.carrot) ctx.globalAlpha = ready ? 1 : .35;
      islSpr(src, o.x, o.y, o.h); ctx.globalAlpha = 1;
      if (o.apple && ready) { ctx.fillStyle = '#e8352f'; for (const [ax, ay] of [[-12, -46], [8, -52], [14, -36], [-4, -32]]) ctx.fillRect(o.x + ax, o.y + ay, 4, 4); }
    } else { ctx.fillStyle = o.apple ? '#4c9a50' : o.carrot ? '#d98a3a' : o.k === 'lamp' ? '#fdd870' : '#8bbf6a'; ctx.fillRect(o.x - 6, o.y - o.h * .8, 12, o.h * .8); }
  }
}
/* [추가] 마을 주인공 8방향 중심축·발 기준 정렬: 방향별 전 프레임의 불투명 픽셀 무게중심(X)과 평균 발끝(Y)을 구해 항상 (px,py)에 맞춤 */
function islAlign(anim, d) {
  const al = anim._al || (anim._al = []); if (al[d]) return al[d];
  const fr = anim.dirs[d] || []; let sx = 0, n = 0, by = 0, bn = 0;
  for (const c of fr) {
    try {
      const w = c.width, h = c.height, g = (c.getContext ? c : (() => { const t = document.createElement('canvas'); t.width = w; t.height = h; t.getContext('2d').drawImage(c, 0, 0); return t; })()).getContext('2d').getImageData(0, 0, w, h).data;
      let mx = 0, mc = 0, low = -1;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (g[(y * w + x) * 4 + 3] > 40) { mx += x; mc++; if (y > low) low = y; }
      if (mc) { sx += mx / mc / w; n++; by += (low + 1) / h; bn++; }
    } catch (e) { }
  }
  return (al[d] = { cx: n ? sx / n : .5, by: bn ? by / bn : 1 });
}
function islPlayerSet() { const k = ['tokking', 'carrot', 'sailor'][islSave().islandOutfit || 0], c = ISL.A.ch[k]; return (c && c.s) ? c : ISL.A.ch.tokking; }
function islDrawActors(list) {
  const I = ISL.A;
list.push({ y: ISL.py, d() {
  const outfitIdx = islSave().islandOutfit || 0;
  const baseAnim = ISL.moving ? ((ISL.run || keys.shift) ? (A.runNo || A.walkNo || A.walkGun) : (A.walkNo || A.walkGun)) : (A.stand || A.walkNo || A.walkGun);
  islShadow(ISL.px, ISL.py, 12);
  for (const p of ISL.fx) { const a = clamp(p.l / p.m, 0, 1); ctx.globalAlpha = a * .9; ctx.fillStyle = p.pet ? '#ffb6d3' : '#ffffff'; const z = p.pet ? 3 : 2 + (1 - a) * 2; ctx.fillRect(Math.round(p.x - z / 2), Math.round(p.y - z / 2), Math.round(z), Math.round(z)); if (p.pet) ctx.fillRect(Math.round(p.x), Math.round(p.y - 3), 2, 2); } ctx.globalAlpha = 1;
  if (outfitIdx === 0 && baseAnim) {
    const di = ['e', 'se', 's', 'sw', 'w', 'nw', 'n', 'ne'].indexOf(ISL.dir);
    const dirIdx = di >= 0 ? di : 2;
    const c = baseAnim.get(dirIdx, ISL.moving ? ISL.walkT : T);
    const h = 58, w = Math.round(c.width * (h / c.height));
    const al = islAlign(baseAnim, dirIdx);   /* 방향별 무게중심/발끝을 캐릭터 위치(px,py)에 정렬 (좌우반전 방향도 동일 기준) */
    const dx = Math.round(-al.cx * w), dy = Math.round(-al.by * h), dw = w, dh = h;
    ctx.save();

    ctx.translate(Math.round(ISL.px), Math.round(ISL.py));
    if (FLIPD.includes(DIRN[dirIdx])) ctx.scale(-1, 1);
    const ol = sil(c, '#6e4f3a'), d = 1.1;
    ctx.drawImage(ol, dx - d, dy, dw, dh); ctx.drawImage(ol, dx + d, dy, dw, dh);
    ctx.drawImage(ol, dx, dy - d, dw, dh); ctx.drawImage(ol, dx, dy + d, dw, dh);
    ctx.drawImage(ol, dx - 1, dy - 1, dw, dh); ctx.drawImage(ol, dx + 1, dy - 1, dw, dh);
    ctx.drawImage(ol, dx - 1, dy + 1, dw, dh); ctx.drawImage(ol, dx + 1, dy + 1, dw, dh);
    ctx.drawImage(c, dx, dy, dw, dh);
    ctx.restore();
  } else {
    const bob = ISL.moving ? -Math.abs(Math.sin(ISL.walkT * 11)) * 2.2 : Math.sin(T * 2.4) * .5;
    if (!islChar(islPlayerSet(), ISL.dir, ISL.px, ISL.py + bob, ISL_CH, true)) { ctx.fillStyle = '#fff'; ctx.fillRect(ISL.px - 9, ISL.py - 40 + bob, 18, 40); ctx.fillStyle = '#ff9fc6'; ctx.fillRect(ISL.px - 9, ISL.py - 50 + bob, 18, 12); }
  }
  if (ISL.fish) { ctx.font = '12px DungGeunMo,sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 3; const tt = IT().fishing + '.'.repeat(1 + Math.floor(ISL.fish.t * 3) % 3); ctx.strokeText(tt, ISL.px, ISL.py - 64); ctx.fillText(tt, ISL.px, ISL.py - 64); }
} });
  for (const n of ISL.npcs) {
    if (!islNpcOk(n)) continue;
    list.push({ y: n.y, d() { const bob = n.moving ? -Math.abs(Math.sin(T * 9 + n.i)) * 2 : 0; islShadow(n.x, n.y, 10); islChar(I.ch[n.f], n.dir, n.x, n.y + bob, ISL_CH, true);
      if (n.emT > 0 && n.em) { const a = clamp(n.emT / .4, 0, 1), yy = n.y - ISL_CH - 8 - (2.2 - n.emT) * 4; ctx.save(); ctx.globalAlpha = Math.min(1, a); ctx.font = 'bold 15px DungGeunMo,sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.fillStyle = n.em === '♥' ? '#ff5f9a' : '#7a5cff'; ctx.strokeText(n.em, n.x, yy); ctx.fillText(n.em, n.x, yy); ctx.restore(); } } });
  }
  for (const f of ISL.fauna) {
    if (f.k === 'fly') { list.push({ y: f.y + 60, d() { const fr = Math.floor(T * 7 + f.ph) & 1, nm = f.sk === 'bee' ? 'bee_' + (f.dir === 'e' ? 'e' : 'e') + (fr + 1) : f.sk + (fr + 1), c = I.fly[nm]; if (c) islSpr(c, f.x, f.y, f.sk === 'bee' ? 11 : 13, f.dir === 'w'); else { ctx.fillStyle = f.sk === 'bee' ? '#ffd23c' : '#ff8fc0'; ctx.fillRect(f.x - 2, f.y - 2, 4, 4); } } }); continue; }
    list.push({ y: f.y, d() {
      const ch = I.ch;
      switch (f.k) {
        case 'bird': { const fly = f.st === 'fly'; islShadow(f.x, f.y, fly ? 4 : 5); if (!islChar(ch[fly ? 'birdFly' : 'birdWalk'], f.dir, f.x, f.y - (fly ? 14 + Math.sin(T * 14) * 2 : -Math.abs(Math.sin(T * 8)) * (f.vx || f.vy ? 1 : 0)), 14)) { ctx.fillStyle = '#4aa8ff'; ctx.fillRect(f.x - 3, f.y - 8, 6, 6); } break; }
        case 'squirrel': { islShadow(f.x, f.y, 6); if (!islChar(ch[f.st === 'eat' ? 'squirrelEat' : 'squirrel'], f.dir, f.x, f.y, 16)) { ctx.fillStyle = '#b8743c'; ctx.fillRect(f.x - 4, f.y - 10, 8, 10); } break; }
        case 'duck': { if (!islChar(ch[f.sk], f.dir, f.x, f.y + Math.sin(T * 3 + f.x) * .8, f.baby ? 10 : 15)) { ctx.fillStyle = f.sk === 'whiteDuck' ? '#fff' : '#ffe14d'; ctx.fillRect(f.x - 4, f.y - 8, 8, 8); } break; }
        case 'turtle': { if (!islChar(ch.turtle, f.dir, f.x, f.y + Math.sin(T * 2) * 1.2, 18)) { ctx.fillStyle = '#4c9a50'; ctx.fillRect(f.x - 7, f.y - 8, 14, 8); } break; }
        case 'dolphin': {
          if (f.st === 'jump') { const q = Math.min(4, Math.floor(f.jt / .15)), c = I.dolphinJump[q], arc = Math.sin(clamp(f.jt / .75, 0, 1) * Math.PI) * 40; if (c) islSpr(c, f.x, f.y - arc, 34, f.dir === 'w'); else { ctx.fillStyle = '#7fa8d8'; ctx.fillRect(f.x - 10, f.y - arc - 12, 20, 12); } }
          else if (!islChar(ch.dolphin, f.dir, f.x, f.y + Math.sin(T * 3 + f.x) * 1.5, 22)) { ctx.fillStyle = '#7fa8d8'; ctx.fillRect(f.x - 6, f.y - 12, 12, 12); }
          break; }
      }
    } });
  }
}
function islSmoke(cx, cy) {   // 집 굴뚝 하얀 연기 입자 (화면 안 집만 생성)
  const sm = ISL.smoke || (ISL.smoke = []), dt = Math.min(.05, Math.max(0, T - (ISL._smT || T))); ISL._smT = T;
  for (const h of (ISL.houses || [])) {
    if (h.x < cx - 120 || h.x > cx + W + 120 || h.y < cy - 20 || h.y > cy + H + 240) continue;
    h._smC = (h._smC || rnd(0, .5)) - dt;
    if (h._smC <= 0 && sm.length < 80) {
      h._smC = rnd(.45, .75); const g = ISL.G && ISL.G[h.gid], hh = g ? g.height * (h.w / g.width) : h.w * .9;
      sm.push({ x: h.x + h.w * .22, y: h.y - hh * .92, vx: rnd(4, 10), vy: rnd(-22, -14), l: 2.4, m: 2.4, r: rnd(2, 3) });
    }
  }
  ctx.save();
  for (let i = sm.length - 1; i >= 0; i--) {
    const q = sm[i]; q.l -= dt; if (q.l <= 0) { sm.splice(i, 1); continue; }
    q.x += (q.vx + Math.sin(T * 2 + q.y * .05) * 4) * dt; q.y += q.vy * dt; const a = q.l / q.m;
    ctx.globalAlpha = .75 * a; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(q.x, q.y, q.r * (1.6 - a * .7), 0, TAU); ctx.fill();
  }
  ctx.restore();
}
function islFireflies(cx, cy) {   // 밤(ISL.dark>.3) 반딧불이 15마리 — 월드 좌표, 보는 화면 안에서만 둥실둥실
  if (!(ISL.dark > .3) || (ISL.bch && ISL.bch.name === 'cave_inside')) return;
  const ff = ISL.ff || (ISL.ff = []), dt = Math.min(.05, Math.max(0, T - (ISL._ffT || T))); ISL._ffT = T;
  while (ff.length < 15) ff.push({ x: cx + rnd(0, W), y: cy + rnd(0, H), a: rnd(0, TAU), ph: rnd(0, 6), c: Math.random() < .5 ? '255,230,90' : '170,255,110' });
  const k = clamp((ISL.dark - .3) / .3, 0, 1);
  for (const f of ff) {
    f.a += rnd(-1.5, 1.5) * dt; f.x += Math.cos(f.a) * 12 * dt; f.y += Math.sin(f.a) * 9 * dt - 3 * dt * Math.sin(T + f.ph);
    if (f.x < cx - 30 || f.x > cx + W + 30 || f.y < cy - 30 || f.y > cy + H + 30) { f.x = cx + rnd(0, W); f.y = cy + rnd(0, H); }
    const bl = .25 + .75 * (.5 + .5 * Math.sin(T * 2.6 + f.ph * 3)), g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, 9);
    g.addColorStop(0, `rgba(${f.c},${.9 * bl * k})`); g.addColorStop(1, `rgba(${f.c},0)`); ctx.fillStyle = g; ctx.fillRect(f.x - 9, f.y - 9, 18, 18);
    ctx.fillStyle = `rgba(255,255,230,${bl * k})`; ctx.fillRect(Math.round(f.x) - 1, Math.round(f.y) - 1, 2, 2);
  }
}
function renderIsland() {
  const I = ISL.A, cam = ISL.cam, cx = Math.round(cam.x), cy = Math.round(cam.y);
  ctx.fillStyle = '#5bb4e8'; ctx.fillRect(0, 0, W, H);
  if (!ISL.built) { ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = '14px DungGeunMo,sans-serif'; ctx.fillText('…', W / 2, H / 2); return; }
  ctx.save(); ctx.translate(-cx, -cy);
  // 1) 지형: Ground → (밤 은하수) → Deco 순서
  const MW = ISL.mw, MH = ISL.mh, tx0 = Math.max(0, Math.floor(cx / ISL_TS)), ty0 = Math.max(0, Math.floor(cy / ISL_TS)), tx1 = Math.min(MW - 1, Math.floor((cx + W) / ISL_TS)), ty1 = Math.min(MH - 1, Math.floor((cy + H) / ISL_TS));
  const GI = ISL.G, grass = I.tile[0], sea = I.t2['3_4'] || I.tile[11];
  if (ISL.tmj) { islDrawBg(); islDrawCarrots(); }
  for (let ty = ty0; ty <= (ISL.tmj ? -1 : ty1); ty++) for (let tx = tx0; tx <= tx1; tx++) {
    const gg = ISL.ground[ty * MW + tx], dg = ISL.deco[ty * MW + tx], id = gg - 1, x = tx * ISL_TS, y = ty * ISL_TS, wet = id === 21 || id === 10;
    ctx.fillStyle = ISL_FALL[id] || '#9ad66b'; ctx.fillRect(x, y, ISL_TS, ISL_TS);   // 밑색(이음새 방지)
    const t = GI[gg];
    if (t && t._tr) { const b = id === 22 ? sea : grass; if (b) islTile(b, x, y); }   // 투명 타일 아래 바닥(길=잔디, 파도 경계=바다)
    if (t) islTile(t, x, y);
    if (wet && y >= 1920 && ISL.dark > .01 && I.tile[13]) { ctx.globalAlpha = ISL.dark; islTile(I.tile[13], x, y); ctx.globalAlpha = 1; }   // 남쪽 바다만 밤 은하수
    if (dg > 0 && GI[dg]) islTile(GI[dg], x, y);
    if (wet) { ctx.fillStyle = 'rgba(255,255,255,.18)'; const o = Math.sin(T * 1.5 + tx * .8 + ty * 1.3) * 4; ctx.fillRect(x + 12 + o, y + 15, 15, 3); ctx.fillRect(x + 27 - o, y + 33, 12, 3); }
    if (id === 11) { ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(x + 9 + Math.sin(T * 2 + tx) * 4, y + 21, 12, 3); }
  }
  // 2) 집 문 앞 3x2 바닥 (울타리는 Deco 레이어)
  for (const h of ISL.houses) {
    const yd = I.yard[h.id], g = h.yard; if (!g) continue; if (g.x0 > cx + W || g.x0 + g.yw < cx || g.y0 > cy + H || g.y0 + ISL_TS * 2 < cy) continue;
    if (yd && yd.floor.length) for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) { const f = yd.floor[(c + r * 3) % yd.floor.length]; islTile(f, g.x0 + c * ISL_TS, g.y0 + r * ISL_TS); }
  }
  // 3) 낚시 부두 / 깊이 정렬 오브젝트
  const list = [];
  for (const o of ISL.objs) { if (o.x < cx - 160 || o.x > cx + W + 160 || o.y < cy - 20 || o.y > cy + H + 200) continue; if (o.flat) { islDrawObj(o); continue; } list.push({ y: o.y, d: () => islDrawObj(o) }); }
  if (ISL.tmj && ISL.fount) list.push({ y: ISL.fount.sortY, d: islDrawFountain });
  islDrawActors(list);
  for (const s of ISL.spots) {
    if (s.id === 'clover' && s.ready) list.push({ y: s.y, d() { const c = I.obj.clover3; if (c) islSpr(c, s.x, s.y, 16); else { ctx.fillStyle = '#2f9a3c'; ctx.fillRect(s.x - 4, s.y - 8, 8, 8); } } });
    if (s.id === 'clover4') list.push({ y: s.y, d() { const c = I.obj.clover4; if (c) islSpr(c, s.x, s.y, 16); else { ctx.fillStyle = '#58e07a'; ctx.fillRect(s.x - 4, s.y - 8, 8, 8); } const a = .5 + .5 * Math.sin(T * 6); ctx.fillStyle = `rgba(255,255,200,${a})`; ctx.fillRect(s.x + 6 + Math.sin(T * 3) * 3, s.y - 14, 2, 2); ctx.fillRect(s.x - 8, s.y - 4 - Math.cos(T * 4) * 3, 2, 2); } });
  }
  list.sort((a, b) => a.y - b.y); for (const it of list) it.d();
  islSmoke(cx, cy);   // 굴뚝 연기
  // 4) 구름 (낚시터 상공)
  for (const c of ISL.clouds) { const src = ISL.G[c.gid] || I.obj[c.k], y = c.y + Math.sin(c.ph) * 4; ctx.globalAlpha = .9; if (src) islSpr(src, c.x + Math.cos(c.ph * .6) * 10, y, c.h); else { ctx.fillStyle = c.k === 'cloudB' ? '#bfe6ff' : '#fff'; ctx.beginPath(); ctx.ellipse(c.x, y - 8, 20, 10, 0, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
  if (ISL.act) { const bx = ISL.px, by = ISL.py - 68 - Math.abs(Math.sin(T * 5)) * 3; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#ff6fa8'; ctx.lineWidth = 2; rr(bx - 9, by - 9, 18, 18, 6); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ff4f8f'; ctx.font = 'bold 13px DungGeunMo,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', bx, by + 1); }   // 머리 위 [!] 말풍선
  // 5) 반짝이는 낚시 포인트 힌트
  if (ISL.act && ISL.act.kind === 'spot') { const s = ISL.act.s; ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(s.x, s.y, 12 + Math.sin(T * 5) * 2, 0, TAU); ctx.stroke(); }
  ctx.restore();
  // 6) 밤 색조 + 가로등/창문 불빛
  if (ISL.dark > .01) {
    ctx.fillStyle = `rgba(16,20,78,${.55 * ISL.dark})`; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(-cx, -cy); ctx.globalCompositeOperation = 'lighter';
    const glow = (x, y, r, a, col) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${a * ISL.dark})`); g.addColorStop(1, `rgba(${col},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
    for (const o of ISL.objs) { if (o.x < cx - 140 || o.x > cx + W + 140 || o.y < cy - 100 || o.y > cy + H + 240) continue; if (o.lamp) glow(o.x, o.y - 40, 70, .7, '255,214,120'); else if (o.t === 'house') { const w = o.h.w; glow(o.x - w * .22, o.y - 36, 24, .9, '255,210,110'); glow(o.x + w * .22, o.y - 36, 24, .9, '255,210,110'); } }
    if (ISL.tmj && ISL.lamps) for (const L of ISL.lamps) {   // 가로등 전등 — 밤에 환하게
      const ly = L.by - L.h * .86; if (L.x < cx - 120 || L.x > cx + W + 120 || ly < cy - 120 || ly > cy + H + 120) continue;
      const fl = 1 + Math.sin(T * 3 + L.x) * .04, sc_ = Math.max(1, L.h / 46);
      glow(L.x, ly, 78 * sc_ * fl, .45, '255,230,150'); glow(L.x, ly, 16 * sc_, .5, '255,236,170');
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,240,180,${.9 * ISL.dark})`; ctx.fillRect(Math.round(L.x - 2), Math.round(ly - 2), 4, 4);
    }
    if (ISL.tmj && ISL.windows) {   // 집 창문: 호박색 불빛 + 바깥으로 번지는 빛 (밤으로 갈수록 서서히 켜짐)
      ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.shadowColor = `rgba(255,200,90,${.9 * ISL.dark})`; ctx.shadowBlur = 14; ctx.fillStyle = `rgba(255,215,110,${.65 * ISL.dark})`;
      for (const w of ISL.windows) { if (w.x > cx + W + 40 || w.x + w.w < cx - 40 || w.y > cy + H + 40 || w.y + w.h < cy - 40) continue; ctx.fillRect(w.x, w.y, w.w, w.h); }
      ctx.restore();
    }
    islFireflies(cx, cy);
    glow(ISL.px, ISL.py - 22, 50, .25, '255,240,200');
    ctx.restore();
  }
  islHud();
}
/* ================================================================
 * 상단 고정 HUD 바 (img/pixel/for_UI/hud_top_bar.png) — 실내 로비 + 마을 공통
 * ================================================================ */
let HUDBAR;
const AV = { faces: {}, p: {} };
const AV_CAND = TOK_FACES.concat(['relieved', 'sad', 'angry', 'cry', 'smile', 'surprised', 'laugh', 'default', 'calm', 'excited', 'worried', 'proud', 'normal2', 'happy2']);
const avChars = () => [{ id: 'tokking', folder: 'tokking', i: -1 }].concat(FRIEND_FOLDERS.map((f, i) => ({ id: BOSS_NAMES[i], folder: f, i })));
function avFaces(ch) {   // 캐릭터 폴더(face/Chibi_xxx/)의 표정 PNG 를 이름 후보로 훑어 존재하는 것만 모은다
  if (ch.id === 'tokking') return Promise.resolve(A.tok || {});
  if (!AV.p[ch.id]) AV.p[ch.id] = Promise.all(AV_CAND.map(async n => { const c = await loadSprite('face/' + ch.folder + '/' + n + '.png', 'global'); if (c) (AV.faces[ch.id] || (AV.faces[ch.id] = {}))[n] = c; })).then(() => AV.faces[ch.id] || {});
  return AV.p[ch.id];
}
function hudAvatarImg() {
  const s = ABC_SAVE, ch = avChars().find(c => c.id === s.avatarChar) || avChars()[0];
  if (ch.id === 'tokking') return A.tok && (A.tok[s.avatarFace] || A.tok.normal);
  if (!AV.p[ch.id]) avFaces(ch); const m = AV.faces[ch.id];
  return (m && (m[s.avatarFace] || m[Object.keys(m)[0]])) || (A.chibi && A.chibi[ch.i + 1]) || (A.tok && A.tok.normal);
}
function hudLoad() {
  if (HUDBAR !== undefined) return; HUDBAR = 0;
  loadImg(BASE + 'for_UI/hud_top_bar.png').then(i => { if (!i) { HUDBAR = null; LOG.miss.push('for_UI/hud_top_bar.png'); return; } HUDBAR = islTrim(islKey(fromImg(i), true)); LOG.ok.push('for_UI/hud_top_bar.png'); hudLayout(); });
}
const hudBH = () => HUDBAR ? Math.round(W * HUDBAR.height / HUDBAR.width) : 0;
function hudLayout() {   // 바 높이를 알게 되면 의상/마을로 나가기 버튼을 바 바로 아래(barHeight + 6px)로 내린다
  const bh = hudBH(), g = id => document.getElementById(id); if (!bh) return;
  const fit = g('isl-fit'); if (fit) { fit.style.top = (bh + 6) + 'px'; fit.style.right = '6px'; fit.style.left = 'auto'; }
  const day = g('isl-day'); if (day) day.style.display = 'none';
  const lb = g('lobby-to-island'); if (lb) { lb.style.top = (bh + 6) + 'px'; lb.style.left = '6px'; }
}
function hudHit(on) {
  let h = document.getElementById('hud-hit');
  if (!h) { h = el('div'); h.id = 'hud-hit'; h.style.cssText = 'position:absolute;left:0;top:0;z-index:15;pointer-events:auto;cursor:pointer;display:none'; ['click'].forEach(ev => h.addEventListener(ev, e => { e.stopPropagation(); sfx('click'); avatarPopup(); })); ['pointerdown', 'touchstart', 'mousedown'].forEach(ev => h.addEventListener(ev, e => e.stopPropagation())); $('#ui').appendChild(h); }
  h.style.width = Math.round(W * .18) + 'px'; h.style.height = hudBH() + 'px'; h.style.display = (on && HUDBAR) ? 'block' : 'none';
}
function drawTopHud() {
  hudLoad(); if (!HUDBAR) return; const s = ABC_SAVE, bw = W, bh = hudBH();
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(HUDBAR, 0, 0, bw, bh);
  const im = hudAvatarImg(), cx = bw * .09, cy = bh * .5, ps = Math.min(bw * .14 * .84, bh * .82);
  if (im) { ctx.save(); rr(cx - ps / 2, cy - ps / 2, ps, ps, 6); ctx.clip(); const k = Math.max(ps / im.width, ps / im.height), dw = im.width * k, dh = im.height * k; ctx.drawImage(im, Math.round(cx - dw / 2), Math.round(cy - ps / 2 - (dh > ps ? (dh - ps) * .08 : -(ps - dh) / 2)), Math.round(dw), Math.round(dh)); ctx.restore(); }
  const ch = avChars().find(c => c.id === s.avatarChar) || avChars()[0], nm = ch.i < 0 ? L().tokName : (L().friendNames[ch.i] || ch.id);
  ctx.textBaseline = 'middle'; ctx.fillStyle = '#4A2C18'; ctx.textAlign = 'center'; ctx.font = 'bold 13px DungGeunMo,sans-serif'; ctx.fillText(nm, bw * .33, bh * .34);
  ctx.textAlign = 'left'; ctx.font = 'bold 11px DungGeunMo,sans-serif'; ctx.fillText('Lv.' + s.playerLv, bw * .2, bh * .72);
  const ex = bw * .31, ew = bw * .16; ctx.fillStyle = 'rgba(74,44,24,.25)'; rr(ex, bh * .72 - 3, ew, 6, 3); ctx.fill(); ctx.fillStyle = '#ff9fc4'; if (s.playerExp > 0) { rr(ex, bh * .72 - 3, Math.max(4, ew * s.playerExp), 6, 3); ctx.fill(); }
  ctx.fillStyle = '#4A2C18'; ctx.textAlign = 'center'; ctx.font = 'bold 12px DungGeunMo,sans-serif';
  const fit = (t, x, mw) => { let f = 12; ctx.font = 'bold ' + f + 'px DungGeunMo,sans-serif'; while (f > 8 && ctx.measureText(t).width > mw) { f--; ctx.font = 'bold ' + f + 'px DungGeunMo,sans-serif'; } ctx.fillText(t, x, bh * .52); };
  fit(isFinite(s.stamina) ? Math.floor(s.stamina) + '/' + s.staminaMax : '∞/' + s.staminaMax, bw * .59, bw * .11); fit(String(s.magicDust), bw * .76, bw * .11); fit(String(s.fourLeafClover), bw * .93, bw * .11);
  ctx.restore();
}
const AVT = {
  ko: { title: '프로필 선택', face: '표정 선택', lock: '구출하면 열려요', back: '뒤로' },
  jp: { title: 'プロフィール選択', face: '表情を選ぶ', lock: '救出すると解放', back: '戻る' },
  en: { title: 'Choose Profile', face: 'Choose Expression', lock: 'Rescue to unlock', back: 'Back' } };
function avatarPopup() {
  const T_ = AVT[OPT.lang] || AVT.ko, p = panel(T_.title, true), wrap = el('div');
  wrap.style.cssText = 'display:flex;flex-direction:column;gap:8px;margin:6px 0 4px;max-height:310px;overflow-y:auto;padding:2px 4px;';
  avChars().forEach(ch => {
    const ok = ch.i < 0 || islRescued(ch.i), cur = ok && ABC_SAVE.avatarChar === ch.id;
    const c = el('div', 'card' + (cur ? ' on' : '')), ic = el('div', 'ic'), spr = ch.i < 0 ? (A.tok && A.tok.normal) : (A.chibi && A.chibi[ch.i + 1]);
    c.style.cssText = 'display:flex;flex-direction:row;align-items:center;justify-content:flex-start;gap:14px;padding:8px 14px;min-height:84px;text-align:left;' + (ok ? '' : 'opacity:.7;');
    ic.style.cssText = 'width:76px;height:76px;border-radius:12px;overflow:hidden;background:#fff4e0;flex-shrink:0;display:flex;align-items:center;justify-content:center;';
    if (spr) { const im = new Image(); im.src = U(spr); im.style.cssText = 'width:100%;height:100%;object-fit:cover' + (ok ? '' : ';filter:brightness(0) opacity(.5)'); ic.appendChild(im); } else ic.textContent = ok ? '🐾' : '🔒';
    const nm = ch.i < 0 ? L().tokName : L().friendNames[ch.i];
    const info = el('div', ''); info.style.cssText = 'display:flex;flex-direction:column;gap:4px;flex:1;min-width:0;';
    const bEl = el('b', '', nm); bEl.style.cssText = 'font-size:15px !important;line-height:1.2;';
    info.appendChild(bEl);
    if (!ok) {
      const lk = el('small', '', `🔒 ${T_.lock}`); lk.style.cssText = 'font-size:11.5px;color:#8a786a;white-space:nowrap;'; info.appendChild(lk);
    } else if (cur) {
      const em = el('em', '', ({ ko: '✓ 사용 중', jp: '✓ 使用中', en: '✓ Active' })[OPT.lang] || '✓ 사용 중'); em.style.cssText = 'font-style:normal;font-size:12px;color:#e04885;font-weight:bold;'; info.appendChild(em);
    } else {
      const sub = el('small', '', ({ ko: '터치하여 표정 선택', jp: 'タップして表情選択', en: 'Tap to choose' })[OPT.lang] || '터치하여 표정 선택'); sub.style.cssText = 'font-size:11px;color:#9a8473;'; info.appendChild(sub);
    }
    c.append(ic, info);
    if (ok) c.addEventListener('click', () => { sfx('click'); avatarFacePopup(ch); });
    wrap.appendChild(c);
  });
  p.append(wrap, closeBtn()); openPop(p);
}
function avatarFacePopup(ch) {
  const T_ = AVT[OPT.lang] || AVT.ko, p = panel(T_.face, true), g = el('div');
  g.style.cssText = 'display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin:6px 0 4px;max-height:285px;overflow-y:auto;padding:4px 6px;-webkit-overflow-scrolling:touch;touch-action:pan-y;overscroll-behavior:contain;';
  g.addEventListener('touchmove', e => e.stopPropagation(), { passive: true });
  g.textContent = '…'; p.append(g, closeBtn(avatarPopup)); openPop(p);
  avFaces(ch).then(m => {
    g.textContent = ''; const names = Object.keys(m); if (!names.length) { g.textContent = '—'; return; }
    for (const n of (ch.id === 'tokking' ? TOK_FACES.filter(k => m[k]) : names)) {
      const c = el('div', 'card'), im = new Image(); im.src = U(m[n]);
      im.style.cssText = 'width:100%;aspect-ratio:1;object-fit:cover;border-radius:10px;background:#fff4e0;display:block;';
      c.style.cssText = 'padding:4px;touch-action:pan-y;' + (ABC_SAVE.avatarChar === ch.id && ABC_SAVE.avatarFace === n ? 'outline:3px solid #ff6fa8;' : '');
      c.appendChild(im);
      c.addEventListener('click', () => { sfx('pick'); ABC_SAVE.avatarChar = ch.id; ABC_SAVE.avatarFace = n; markSave(); closePop(); });
      g.appendChild(c);
    }
  });
}

function islHud() {
  const s = islSave(); ctx.save(); ctx.textBaseline = 'middle';
  drawTopHud();
  ctx.textAlign = 'center'; ctx.font = '12px DungGeunMo,sans-serif'; ctx.lineJoin = 'round';
  for (const t of ISL.toasts) { const a = clamp(1.6 - t.t, 0, 1) , wx = t.x - ISL.cam.x, wy = t.y - ISL.cam.y - t.t * 24; ctx.globalAlpha = Math.min(1, a * 1.5); ctx.lineWidth = 3; ctx.strokeStyle = '#2a150b'; ctx.fillStyle = t.color; ctx.strokeText(t.text, wx, wy); ctx.fillText(t.text, wx, wy); }
  ctx.globalAlpha = 1;
  if (ISL.catchIcon && ISL.catchIcon.img) { const q = ISL.catchIcon, k = Math.min(1, q.t * 4); islSpr(q.img, ISL.px - ISL.cam.x, ISL.py - ISL.cam.y - 66 - k * 8, 26); }
  ctx.restore();
  // 대화창 (chat_box1: 보스/동료 대화 규격)
  const c = ISL.chat; if (c) {
    const t = performance.now() / 1000 - c.t0, a = clamp(t / .18, 0, 1) * clamp((c.dur - t) / .25, 0, 1), box = A.ui && A.ui.chat_box1;
    const ps = 64, px = W - 10 - ps, py = 64, bx = 10, bw = px - bx - 6, bh = 112;   // 안쪽 여백 padding: 28px 38px 24px 38px (border-box)
    ctx.save(); ctx.globalAlpha = a; ctx.translate(0, Math.round(-(1 - a) * 10));
    if (box) ctx.drawImage(box, bx, py, bw, bh); else { ctx.fillStyle = '#fff4e0'; rr(bx, py, bw, bh, 10); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#5a3f26'; ctx.stroke(); }
    if (c.img) { const qy = py + Math.round((bh - ps) / 2); ctx.save(); rr(px, qy, ps, ps, 10); ctx.clip(); ctx.fillStyle = '#fff4e0'; ctx.fillRect(px, qy, ps, ps); const k = Math.max(ps / c.img.width, ps / c.img.height), dw = c.img.width * k, dh = c.img.height * k; ctx.drawImage(c.img, Math.round(px + (ps - dw) / 2), Math.round(qy + (ps - dh) / 2), Math.round(dw), Math.round(dh)); ctx.restore(); rr(px, qy, ps, ps, 10); ctx.lineWidth = 2.5; ctx.strokeStyle = '#5a3f26'; ctx.stroke(); }
    const tx = bx + 38, tw = bw - 76, ty0 = py + 28; ctx.textAlign = 'left'; ctx.font = '11px DungGeunMo,sans-serif'; ctx.fillStyle = '#b0306a'; ctx.fillText(c.name || '', tx, ty0 + 11);
    ctx.fillStyle = '#3d2817'; wrapText(c.text || '', tw).slice(0, 3).forEach((l, i) => ctx.fillText(l, tx, ty0 + 29 + i * 14)); ctx.restore();
  }
  // 조이스틱
  if (joy.on) {
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(joy.ox, joy.oy, 40, 0, TAU); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.beginPath(); ctx.arc(joy.ox, joy.oy, 40, 0, TAU); ctx.fill();
    const dx = joy.x - joy.ox, dy = joy.y - joy.oy, l = Math.hypot(dx, dy) || 1, k = Math.min(l, 40) / l;
    ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(joy.ox + dx * k, joy.oy + dy * k, 16, 0, TAU); ctx.fill();
  }
}
// 실내 로비에도 [🏡 마을로 나가기] 버튼을 붙인다 (기존 goLobby 본문은 그대로 두고 감싼다)
function preloadIsland() {
  if (ISL.preloaded) return; ISL.preloaded = true;
  loadIslandAssets(); islSkinAll();
  islLoadMap().then(map => {
    const txt = JSON.stringify(map);
    if (!ISL.built || txt !== ISL.mapText) { ISL.mapText = txt; islApplyMap(map); }
    if (map.__tmj) islTmjImage();
  });
}
const _goLobbyBase = goLobby;
goLobby = function () {
  clearDefenseUI();
  _goLobbyBase.apply(this, arguments);
  islLobbyBtn(); hudLayout();
  const homeName = { ko: '토낑이 집', jp: 'トッキンの家', en: "Tokking's House" }[OPT.lang] || '토낑이 집';
  showPlaceBanner(homeName);
  setTimeout(preloadIsland, 700);
};

/* ================================================================
 * [추가] 무지개 물감 공방 (4대 파츠) · 전투 신규 메커니즘 · 스토리 뷰어
 * ================================================================ */
const ATL_PARTS = {   // slot: muzzle(총구) / tank(물감통) / body(바디) / gear(손잡이·특수 장비)
  shotgun: { slot: 'muzzle', img: 'part_shotgun', color: 'red', max: 5, up: 'up_multishot', emoji: '💥' },
  rifle: { slot: 'muzzle', img: 'part_rifle', color: 'yellow', max: 5, up: 'up_firerate', emoji: '🎯' },
  grenade: { slot: 'muzzle', img: 'part_grenade_launcher', color: 'orange', max: 5, up: 'fx_grenade_bomb', emoji: '💣' },
  tankxl: { slot: 'tank', img: 'part_tank_xl', color: 'green', max: 5, up: 'up_tank', emoji: '🪣' },
  bubble: { slot: 'tank', img: 'part_tank_bubble', color: 'blue', max: 5, up: 'fx_bubble', emoji: '🫧' },
  pump: { slot: 'body', img: 'part_pump', color: 'indigo', max: 10, up: 'up_firerate', emoji: '⚙️' },
  grip: { slot: 'gear', img: 'part_grip', color: 'violet', max: 10, up: 'up_reload_aim', emoji: '🐰' },
  reload: { slot: 'gear', img: 'part_reload', color: 'indigo', max: 10, up: 'up_reload_aim', emoji: '🔁' },
  sponge: { slot: 'gear', img: 'eq_sponge_boots', color: 'orange', max: 5, up: 'fx_pawprint', emoji: '👟' }
};
const ATL_SLOTS = ['muzzle', 'tank', 'body', 'gear'];
const ATL_SLOT_PARTS = { muzzle: ['shotgun', 'rifle', 'grenade'], tank: ['tankxl', 'bubble'], body: ['pump'], gear: ['grip', 'reload', 'sponge'] };
// 공방창 배치: 모두 패널 (bx,by,bw,bh) 대비 비율(0~1) — 화면 크기가 바뀌어도 어긋나지 않는다
const ATL_POS = {
  w: 322, titleCy: .05, dustCy: .105,
  gun: { cx: .50, cy: .44, size: .28 },                                   // 정사각형 (bw 기준)
  slot: { icon: .11, labelDy: .065, tl: [.215, .235], tr: [.785, .235], bl: [.215, .465], br: [.785, .465] },
  close: { cx: .925, cy: .045, r: .065 },
  tabs: { cy: .665, h: .09 }, text: { y1: .785, y2: .815, y3: .845 }, btns: { cy: .93, h: .07 }
};
const ATL_T = {
  ko: { title: '무지개 물감 공방', slots: ['① 총구', '② 물감통', '③ 바디', '④ 손잡이·장비'], equip: '[장착하기]', unequip: '[장착 해제]', up: '[강화 (Lv.UP)]', buy: '[해금 (Lv.1)]', max: 'MAX', lv: 'Lv.', cost: '소모', none: '미장착', locked: '🔒 미해금', near: '물감 가루가 부족해요!', done: '강화 완료!', eqd: '장착했어요!', ueqd: '해제했어요', auto: '바디 파츠는 자동 적용돼요', btn: '공방', cName: ['빨강', '주황', '노랑', '초록', '파랑', '남색', '보라'],
    n: { shotgun: '샷건 방사 총구', rifle: '라이플 집중 총구', grenade: '하부 물감 유탄', tankxl: '대용량 무지개 물감통', bubble: '비눗물 특수 물감통', pump: '고압 압축 펌프', grip: '토끼 인체공학 그립', reload: '고속 재장전 스프링', sponge: '스펀지 발자국 신발' },
    d: { shotgun: l => `사거리 -35%, 전방 부채꼴 5발 방사. 근접 정화 데미지 +${60 + 20 * l}%`, rifle: l => `사거리 +35%, 탄퍼짐 없이 고속 연발. 연사 +${20 + 4 * l}%`, grenade: l => `주기적으로 포물선 유탄 발사 → 광역 폭발 + 물감 장판 (Lv.${l || 1})`, tankxl: l => `최대 탄창 +${6 * (l || 1)}발, 탄환 크기 +${12 * (l || 1)}%`, bubble: l => `${18 + 6 * (l || 1)}% 확률로 비눗방울 발사 → 적을 1.5초 가둬 팡! 터뜨림`, pump: l => `영구 연사 속도 +${4 * l}% (Lv당 +4%)`, grip: l => `영구 조준 선회 속도 +${5 * l}% (Lv당 +5%)`, reload: l => `영구 재장전 속도 +${5 * l}% (Lv당 +5%)`, sponge: l => `이동 시 무지개 발바닥 도장 → 정화 피해 (Lv.${l || 1})` } },
  jp: { title: '虹色絵の具工房', slots: ['① 銃口', '② タンク', '③ ボディ', '④ グリップ・装備'], equip: '[装備する]', unequip: '[装備解除]', up: '[強化 (Lv.UP)]', buy: '[解放 (Lv.1)]', max: 'MAX', lv: 'Lv.', cost: '消費', none: '未装備', locked: '🔒 未解放', near: '絵の具の粉が足りないよ！', done: '強化完了！', eqd: '装備したよ！', ueqd: '解除したよ', auto: 'ボディは自動で適用されます', btn: '工房', cName: ['赤', '橙', '黄', '緑', '青', '藍', '紫'],
    n: { shotgun: 'ショットガン銃口', rifle: 'ライフル集中銃口', grenade: '下部絵の具グレネード', tankxl: '大容量虹タンク', bubble: 'シャボン特殊タンク', pump: '高圧圧縮ポンプ', grip: 'うさぎ人間工学グリップ', reload: '高速リロードバネ', sponge: 'スポンジ足跡シューズ' },
    d: { shotgun: l => `射程-35%、前方扇状に5発。近距離ダメージ+${60 + 20 * l}%`, rifle: l => `射程+35%、拡散なしの高速連射。連射+${20 + 4 * l}%`, grenade: l => `定期的に放物線グレネード → 範囲爆発＋絵の具の水たまり (Lv.${l || 1})`, tankxl: l => `最大弾数+${6 * (l || 1)}、弾の大きさ+${12 * (l || 1)}%`, bubble: l => `${18 + 6 * (l || 1)}%でシャボン玉 → 敵を1.5秒閉じ込めてパン！`, pump: l => `連射速度 永久+${4 * l}%`, grip: l => `照準旋回速度 永久+${5 * l}%`, reload: l => `リロード速度 永久+${5 * l}%`, sponge: l => `移動時に虹の足跡スタンプで浄化ダメージ (Lv.${l || 1})` } },
  en: { title: 'Rainbow Paint Atelier', slots: ['① Muzzle', '② Tank', '③ Body', '④ Grip & Gear'], equip: '[Equip]', unequip: '[Unequip]', up: '[Upgrade (Lv.UP)]', buy: '[Unlock (Lv.1)]', max: 'MAX', lv: 'Lv.', cost: 'Cost', none: 'Empty', locked: '🔒 Locked', near: 'Not enough paint dust!', done: 'Upgraded!', eqd: 'Equipped!', ueqd: 'Unequipped', auto: 'Body parts apply automatically', btn: 'Atelier', cName: ['Red', 'Orange', 'Yellow', 'Green', 'Blue', 'Indigo', 'Violet'],
    n: { shotgun: 'Shotgun Spread Muzzle', rifle: 'Rifle Focus Muzzle', grenade: 'Under-barrel Grenade', tankxl: 'XL Rainbow Tank', bubble: 'Soap Bubble Tank', pump: 'High-Pressure Pump', grip: 'Bunny Ergo Grip', reload: 'Quick-Reload Spring', sponge: 'Sponge Footprint Boots' },
    d: { shotgun: l => `Range -35%, 5-shot forward fan. Close-range damage +${60 + 20 * l}%`, rifle: l => `Range +35%, no spread, rapid fire. Fire rate +${20 + 4 * l}%`, grenade: l => `Lobs paint grenades: area blast + paint puddle (Lv.${l || 1})`, tankxl: l => `Max ammo +${6 * (l || 1)}, bigger bullets +${12 * (l || 1)}%`, bubble: l => `${18 + 6 * (l || 1)}% chance of a bubble that traps an enemy 1.5s, then POP!`, pump: l => `Permanent fire rate +${4 * l}%`, grip: l => `Permanent aim turn speed +${5 * l}%`, reload: l => `Permanent reload speed +${5 * l}%`, sponge: l => `Leaves rainbow paw stamps that purify enemies (Lv.${l || 1})` } }
};
const AT = () => ATL_T[OPT.lang] || ATL_T.ko;
/* ---- 공방 4대 영구 패시브 (ABC_SAVE.atelier.{atk,fire,luck,move}, 각 Lv.10) ---- */
const ATL4 = {
  atk: { emoji: '💥', icon: 'up_damage', cost: lv => [['red', 2 + lv]] },
  fire: { emoji: '⚡', icon: 'up_firerate', cost: lv => [['orange', 1 + Math.floor(lv / 2)], ['yellow', 1 + Math.floor(lv / 2)]] },
  luck: { emoji: '🍀', icon: 'up_magnet', cost: lv => [['green', 1 + Math.floor(lv / 2)], ['blue', 1 + Math.floor(lv / 2)]] },
  move: { emoji: '👟', icon: 'up_speed', cost: lv => [['indigo', 1 + Math.floor(lv / 2)], ['violet', 1 + Math.floor(lv / 2)]] }
};
const ATL4_IDS = ['atk', 'fire', 'luck', 'move'];
function atlP(k) { const a = ABC_SAVE && ABC_SAVE.atelier; return clamp(Math.floor((a && +a[k]) || 0), 0, 5); }
const atlHpBonus = () => atlP('move') >= 5 ? 1 : 0;
const ATL4_T = {
  ko: { n: { atk: '💥 채색 화력', fire: '⚡ 고압 연사', luck: '🍀 행운의 물감 팡!', move: '👟 튼튼한 탐험 장비' }, short: { atk: '채색 화력', fire: '고압 연사', luck: '행운 물감 팡', move: '탐험 장비' },
    d: { atk: '모든 무기의 기본 채색 공격력 +10%/Lv', fire: '기본 연사 속도 +8%/Lv · 재장전 속도 +8%/Lv', luck: '물감 팡!(치명타) 확률 +3%/Lv · 경험치 별 획득량 +5%/Lv', move: '이동 속도 +4%/Lv · Lv.5: 전투 시작 시 비눗방울 보호막 1회 · Lv.10: 최대 체력 +1칸' },
    cur: { atk: l => `+${10 * l}%`, fire: l => `연사 +${8 * l}% · 재장전 +${8 * l}%`, luck: l => `치명타 +${3 * l}% · 경험치 +${5 * l}%`, move: l => `이속 +${4 * l}%${l >= 5 ? ' · 🫧보호막' : ''}${l >= 10 ? ' · ❤️+1' : ''}` },
    up: '✨ 업그레이드 (강화하기)', max: 'MAX', cur_: '현재', next: '다음', need: '필요', ok: '강화 성공!' },
  jp: { n: { atk: '💥 塗りの火力', fire: '⚡ 高圧連射', luck: '🍀 幸運のペイント！', move: '👟 丈夫な冒険装備' }, short: { atk: '塗り火力', fire: '高圧連射', luck: '幸運ペイント', move: '冒険装備' },
    d: { atk: '全武器の基本塗りダメージ +10%/Lv', fire: '基本連射速度 +8%/Lv・リロード速度 +8%/Lv', luck: 'クリティカル率 +3%/Lv・経験値の星 +5%/Lv', move: '移動速度 +4%/Lv・Lv.5:戦闘開始時にシャボン玉バリア1回・Lv.10:最大HP+1' },
    cur: { atk: l => `+${10 * l}%`, fire: l => `連射+${8 * l}%・リロード+${8 * l}%`, luck: l => `クリ+${3 * l}%・経験値+${5 * l}%`, move: l => `移動+${4 * l}%${l >= 5 ? '・🫧バリア' : ''}${l >= 10 ? '・❤️+1' : ''}` },
    up: '✨ アップグレード（強化）', max: 'MAX', cur_: '現在', next: '次', need: '必要', ok: '強化成功！' },
  en: { n: { atk: '💥 Paint Power', fire: '⚡ High-Pressure Fire', luck: '🍀 Lucky Splash!', move: '👟 Sturdy Explorer Gear' }, short: { atk: 'Paint Power', fire: 'Hi-Press Fire', luck: 'Lucky Splash', move: 'Explorer Gear' },
    d: { atk: 'Base paint damage of every weapon +10%/Lv', fire: 'Base fire rate +8%/Lv · reload speed +8%/Lv', luck: 'Crit (SPLASH!) chance +3%/Lv · star EXP gain +5%/Lv', move: 'Move speed +4%/Lv · Lv.5: start battles with a bubble shield · Lv.10: +1 max HP' },
    cur: { atk: l => `+${10 * l}%`, fire: l => `fire +${8 * l}% · reload +${8 * l}%`, luck: l => `crit +${3 * l}% · EXP +${5 * l}%`, move: l => `speed +${4 * l}%${l >= 5 ? ' · 🫧shield' : ''}${l >= 10 ? ' · ❤️+1' : ''}` },
    up: '✨ Upgrade', max: 'MAX', cur_: 'Now', next: 'Next', need: 'Cost', ok: 'Upgraded!' }
};
const AT4 = () => ATL4_T[OPT.lang] || ATL4_T.ko;
function atlSave() {
  const s = ABC_SAVE; if (!s.atelier || typeof s.atelier !== 'object') s.atelier = {};
  const a = s.atelier; if (!a.lv || typeof a.lv !== 'object') a.lv = {}; if (!a.eq || typeof a.eq !== 'object') a.eq = {};
  for (const k of Object.keys(ATL_PARTS)) a.lv[k] = clamp(Math.floor(+a.lv[k] || 0), 0, ATL_PARTS[k].max);
  for (const sl of ['muzzle', 'tank', 'gear']) { const v = a.eq[sl]; if (!v || !ATL_SLOT_PARTS[sl].includes(v) || !a.lv[v]) a.eq[sl] = ''; }
  return a;
}
const atlCost = (id, lv) => ATL_PARTS[id].max > 5 ? 2 + lv : 3 + 2 * lv;   // 다음 레벨(lv → lv+1)에 드는 색 물감 가루
// 장착(또는 바디 자동) 파츠의 영구 레벨 + 이번 판 카드 레벨
function atlLv(id) {   // 공방은 4대 패시브로 개편 — 옛 파츠 장착 효과는 더 이상 적용하지 않고, 이번 판 카드 레벨만 반영
  return ((S && S.up && S.up[id]) || 0);
}
/* ---- 에셋 ---- */
A.upi = {}; A.fx = {}; A.part = {};
async function atlLoadAssets() {
  const J = [];
  for (const n of ['up_pencil', 'up_spray', 'up_firerate', 'up_damage', 'up_multishot', 'up_speed', 'up_heart', 'up_magnet', 'up_tank', 'up_reload_aim']) J.push(loadSprite('upgrade_icon/' + n + '.png').then(c => { if (c) A.upi[n] = c; }));
  for (const [k, n] of [['bubble', 'fx_bubble'], ['puddle', 'fx_puddle'], ['paw', 'fx_pawprint'], ['bomb', 'fx_grenade_bomb']]) J.push(loadSprite('weapon/' + n + '.png').then(c => { if (c) { A.fx[k] = c; A.upi[n] = c; } }));
  J.push(loadSprite('for_UI/atelier_box.png', 'flood').then(c => {
    if (c) A.ui.atelier_box = c;
  }));
  const dirs = ['for_UI/', 'atelier/', 'upgrade_icon/', 'weapon/'];
  J.push((async () => { A.part.gun = (await loadSprite('weapon/paint gun.png')) || (await loadSprite('upgrade_icon/paint gun.png')); })());
  for (const [id, p] of Object.entries(ATL_PARTS)) J.push((async () => { for (const d of dirs) { const c = await loadSprite(d + p.img + '.png'); if (c) { A.part[id] = c; return; } } })());
  await Promise.all(J);
}
atlLoadAssets();
const UPI = { pencil: 'up_pencil', spray: 'up_spray', gun: 'up_damage', heart: 'up_heart', boots: 'up_speed', magnet: 'up_magnet', tank: 'up_tank', reloadaim: 'up_reload_aim' };
// 레벨업 카드 풀: 새 업그레이드 2종 + 공방에서 해금한 특수 파츠
for (const lg of ['ko', 'jp', 'en']) Object.assign(I18N[lg].upg, {
  tank: lg === 'ko' ? ['물감통 용량', '최대 탄창 +3발 (다 쏘면 재장전)'] : lg === 'jp' ? ['タンク容量', '最大弾数+3（撃ち切るとリロード）'] : ['Tank Capacity', 'Max ammo +3 (reload when empty)'],
  reloadaim: lg === 'ko' ? ['재장전 & 조준 속도', '재장전·조준 선회 속도 +10%'] : lg === 'jp' ? ['リロード＆照準速度', 'リロード・照準旋回 +10%'] : ['Reload & Aim Speed', 'Reload and aim turn speed +10%'],
  shotgun: lg === 'ko' ? ['샷건 방사 총구', '근접 5발 부채꼴 (공방 파츠)'] : lg === 'jp' ? ['ショットガン銃口', '近距離5発の扇状（工房パーツ）'] : ['Shotgun Muzzle', 'Close 5-shot fan (Atelier part)'],
  rifle: lg === 'ko' ? ['라이플 집중 총구', '사거리·연사 증가 (공방 파츠)'] : lg === 'jp' ? ['ライフル集中銃口', '射程・連射UP（工房パーツ）'] : ['Rifle Muzzle', 'Longer range, faster fire (Atelier part)'],
  grenade: lg === 'ko' ? ['하부 물감 유탄', '광역 폭발 + 물감 장판 (공방 파츠)'] : lg === 'jp' ? ['下部絵の具グレネード', '範囲爆発＋水たまり（工房パーツ）'] : ['Paint Grenade', 'Area blast + puddle (Atelier part)'],
  tankxl: lg === 'ko' ? ['대용량 물감통', '탄창·탄환 크기 증가 (공방 파츠)'] : lg === 'jp' ? ['大容量タンク', '弾数・弾サイズUP（工房パーツ）'] : ['XL Tank', 'More ammo, bigger bullets (Atelier part)'],
  bubble: lg === 'ko' ? ['비눗물 물감통', '적을 가두는 비눗방울 (공방 파츠)'] : lg === 'jp' ? ['シャボンタンク', '敵を閉じ込めるシャボン玉（工房パーツ）'] : ['Bubble Tank', 'Traps enemies in bubbles (Atelier part)'],
  sponge: lg === 'ko' ? ['스펀지 발자국 신발', '무지개 발바닥 도장 (공방 파츠)'] : lg === 'jp' ? ['スポンジ足跡シューズ', '虹の足跡スタンプ（工房パーツ）'] : ['Sponge Boots', 'Rainbow paw stamps (Atelier part)']
});
UPG.push({ id: 'tank', max: 5 }, { id: 'reloadaim', max: 5 });
for (const id of ['shotgun', 'rifle', 'grenade', 'tankxl', 'bubble', 'sponge']) UPG.push({ id, max: 3, part: true });
UPG.forEach(u => { if (Object.getOwnPropertyDescriptor(u, 'name')) return; Object.defineProperty(u, 'name', { get: () => L().upg[u.id][0] }); u.d = l => { const a = L().upg[u.id]; return (l && a[2]) || a[1]; }; });
/* ================================================================
 * [개편] 가지치기 전직(산탄/라이플) · 합체 무기명 · 동화풍 서포트 · 보조무기 3칸
 * ================================================================ */
const SUB_IDS = ['pencil', 'spray', 'cotton'], SUB_CAP = 3;   // 직접 공격·제어형 보조무기는 최대 3종류
const UP_TXT = {   // id: { ko:[이름, 설명, (레벨업 설명)], jp:[…], en:[…] }
  beginnerLuck: { ko: ['🍀 초심자의 행운', '[Lv.5 이하 1회 한정] 슬롯을 돌려 무작위 스킬 1종이 즉시 +2레벨 상승해요!'], jp: ['🍀 初心者のラッキー', '[Lv.5以下1回限定] スロットを回してランダムなスキル1つが即+2レベル！'], en: ["🍀 Beginner's Luck", '[Lv.5 or below, once] Spin the slot: a random skill instantly gains +2 levels!'] },
  gambleRoulette: { ko: ['🎰 무지개 모험 룰렛', '도박의 슬롯! 무작위 스킬 1종이 0 ~ +3레벨 상승해요! (실패 +0Lv도 존재!)'], jp: ['🎰 虹の冒険ルーレット', 'ギャンブルスロット！ランダムなスキル1つが 0〜+3レベル上昇！（失敗+0Lvもあり！）'], en: ['🎰 Rainbow Gamble Roulette', 'Risky slot! A random skill gains 0 to +3 levels! (Includes +0Lv failure!)'] },
  crossUpgrade: { ko: ['🌟 특수업그레이드!', '[Lv.10+ 희귀 5%] 상대 총기(산탄↔라이플)의 기본 강화 1개를 선택해 이번 판 내 무기와 함께 강화해요!'], jp: ['🌟 特殊アップグレード！', '[Lv.10+ 5%] 相手銃器（散弾↔ライフル）の基本強化1つを選んで今回の戦闘中ずっと強化！'], en: ['🌟 Special Upgrade!', '[Lv.10+ 5%] Pick 1 base upgrade from the other gun (Shotgun↔Rifle) and upgrade it all stage!'] },
  preReload: { ko: ['🔁 기초 재장전 훈련','재장전 속도 +20% · [Lv.5 전직 전 1회 한정]'], jp: ['🔁 基礎リロード訓練','リロード速度+20%・[Lv.5転職前に1回限定]'], en: ['🔁 Basic Reload Training','Reload speed +20% · [once, before the Lv.5 job change]'] },
  preFire: { ko: ['⚡ 기초 연사 & 탄속 훈련','연사 +15% · 탄속 +20% · 데미지 +10% · [전직 전 1회]'], jp: ['⚡ 基礎連射＆弾速訓練','連射+15%・弾速+20%・攻撃+10%・[転職前1回]'], en: ['⚡ Basic Rapid-Fire Training','Fire rate +15% · bullet speed +20% · dmg +10% · [once]'] },
  expUp: { ko: ['🌟 반짝별 주머니','경험치 별 획득량 +5%/Lv (최대 Lv.5)'], jp: ['🌟 きらきら星のポーチ','経験値の星の獲得量+5%/Lv（最大Lv.5）'], en: ['🌟 Twinkle Star Pouch','Star EXP gain +5%/Lv (max Lv.5)'] },
  earlyMag: { ko: ['🌠 반짝별 견습 모자','Lv.15 전까지 별 흡수 범위 +300%(4배)! Lv.15가 되면 마법이 풀려요'], jp: ['🌠 きらきら星の見習い帽子','Lv.15になるまで星の吸収範囲+300%（4倍）！Lv.15で魔法が解ける'], en: ['🌠 Apprentice Star Hat','Star pickup range +300% (x4) until Lv.15 — the spell ends at Lv.15'] },
  flashlight: { ko: ['🔦 토끼 손전등','조준 방향 40° 빛줄기가 어둠을 밝히고 빛 안 몬스터가 채색 +15%/22%/29%/36% (사거리 185+20px/Lv)','빛줄기 사거리·채색 증가'], jp: ['🔦 うさぎ懐中電灯','照準方向40°の光が闇を照らし、光の中の敵への塗り+15%/22%/29%/36%（射程185+20px/Lv）','光の射程・塗り量UP'], en: ['🔦 Bunny Flashlight','A 40° beam toward your aim clears the dark; foes inside take +15/22/29/36% paint (range 185+20px/Lv)','Longer beam, more bonus damage'] },
  palette: { ko: ['🎨 무지개 팔레트','기본 채색 데미지 +12%/Lv · 물감 팡!(치명타) 시 38px 물감 방울이 튀어 주변 광역 채색','채색·물감 방울 위력 증가'], jp: ['🎨 にじ色パレット','基本の塗りダメージ+12%/Lv・クリティカル時に38pxの絵の具が飛び散り範囲塗り','塗り・飛沫の威力UP'], en: ['🎨 Rainbow Palette','Base paint damage +12%/Lv · on SPLASH! (crit) a 38px paint spray paints nearby foes','Stronger paint & spray'] },
  macaron: { ko: ['🧁 달콤 마카롱 주머니','별을 25개 모을 때마다 2.5초 슈가 러시! 이동·연사 속도 급상승','슈가 러시 효과 증가'], jp: ['🧁 あまいマカロンポーチ','星を25個集めるたび2.5秒シュガーラッシュ！移動・連射速度が急上昇','効果UP'], en: ['🧁 Sweet Macaron Pouch','Every 25 stars: 2.5s Sugar Rush! Big move & fire speed boost','Stronger Sugar Rush'] },
  cape: { ko: ['💫 별똥별 회피 망토','회피·피격 충격파 + 근접한 적 탄환을 자동 사격해 요격(반경 95~155px)','탄환 요격 사거리·회피율·충격파 증가'], jp: ['💫 流れ星の回避マント','回避・被弾衝撃波＋接近する敵の弾を自動射撃で迎撃（半径95〜155px）','迎撃射程・回避率・衝撃波UP'], en: ['💫 Shooting Star Cape','Dodge & shockwave + auto-shoots nearby enemy projectiles (radius 95–155px)','Longer intercept range, dodge & shockwave'] },
  cotton: { ko: ['푹신한 솜사탕 방석', '지나온 자리에 분홍 솜사탕 구름을 남겨요. 밟은 몬스터 35% 둔화 + 약한 채색', '구름 크기·지속시간·채색량 증가'], jp: ['ふわふわわたあめクッション', '通った跡にピンクの雲を残す。踏んだ敵を35%遅くして弱く塗る', '雲の大きさ・時間・塗り量UP'], en: ['Fluffy Cotton Candy Cushion', 'Leaves pink clouds behind you: enemies inside are 35% slower and lightly painted', 'Bigger, longer, stronger clouds'] },
  heart: { ko: ['포근한 반창고 요정', '최대 체력 +1칸 & 1칸 회복 · 25초마다 비눗방울 보호막이 피격을 1회 막아줘요', '체력 +1칸 · 보호막 재생 주기 단축'], jp: ['ぬくぬくばんそうこう妖精', '最大HP+1＆1回復・25秒ごとにシャボン玉バリアが1回守る', 'HP+1・バリア再生が早くなる'], en: ['Cozy Band-Aid Fairy', 'Max HP +1 & heal 1 · every 25s a bubble shield blocks one hit', 'HP +1 · shield regenerates faster'] },
  boots: { ko: ['네잎클로버 바람개비', '이동 속도 +10% · 이동 중 물감 팡!(치명타) 확률 +5%'], jp: ['四つ葉の風車', '移動速度+10%・移動中のクリティカル率+5%'], en: ['Four-Leaf Pinwheel', 'Move speed +10% · +5% SPLASH! (crit) chance while moving'] },
  magnet: { ko: ['둥실둥실 풍선 자석', '경험치 별 흡수 범위 증가 · 6초마다 바람 파동이 톡! 근접 몬스터를 밀쳐내요'], jp: ['ふわふわ風船マグネット', '経験値の星の吸収範囲UP・6秒ごとに風の波動で近くの敵を押し返す'], en: ['Floating Balloon Magnet', 'Wider star pickup range · every 6s a wind pulse pushes close enemies away'] },
  sun: { ko: ['해바라기 햇살 랜턴', '금빛 햇살 오라: 그림자 안개 시야 확대 · 오라 안 적에게 채색량 +15%'], jp: ['ひまわり陽だまりランタン', '金色の光のオーラ：影の霧の視界が広がり、オーラ内の敵への塗り量+15%'], en: ['Sunflower Sunshine Lantern', 'Golden aura: wider shadow-fog vision · +15% paint on enemies inside'] },
  music: { ko: ['오르골 멜로디 종', '10초마다 음표 파동! 3초간 연사 속도·재장전 속도가 급상승해요', '버프 지속시간·효과 증가'], jp: ['オルゴールのメロディベル', '10秒ごとに音符の波動！3秒間 連射・リロード速度が急上昇', '効果時間・効果UP'], en: ['Music Box Melody Bell', 'Every 10s a note wave: fire & reload speed surge for 3s', 'Longer, stronger buff'] },
  jobShotgun: { ko: ['🫧 산탄 버블', '사거리 -30% · 전방 부채꼴 3발 방사로 시작 · 근접 화력과 밀쳐내기 특화'], jp: ['🫧 ショットバブル', '射程-30%・前方扇状に3発から・近距離火力とノックバック特化'], en: ['🫧 Shotgun Bubble', 'Range -30% · starts with a 3-bubble fan · close-range power & knockback'] },
  jobRifle: { ko: ['🎯 라이플 버블', '사거리 +35% · 탄퍼짐 없는 빠른 직선 정밀 사격 특화'], jp: ['🎯 ライフルバブル', '射程+35%・拡散なしの高速・直線精密射撃'], en: ['🎯 Rifle Bubble', 'Range +35% · no spread · fast, precise straight shots'] },
  sgKnock: { ko: ['빵빵 넉백', '산탄에 맞은 몬스터가 더 멀리, 더 오래 밀려나요 · 보조: 채색 +7%/Lv'], jp: ['ドンドンノックバック', '散弾に当たった敵がより遠く・長く吹き飛ぶ · 補助: 塗り +7%/Lv'], en: ['Boom Knockback', 'Hit enemies are pushed back farther and stay stunned longer · Synergy: Paint +7%/Lv'] },
  sgCount: { ko: ['산탄 탄환 수 증가', '부채꼴 산탄 줄기 +2발 (3→5→7→9발) · 보조: 재장전 +8%/Lv'], jp: ['散弾の数UP', '扇状の弾が+2発（3→5→7→9発） · 補助: リロード +8%/Lv'], en: ['More Pellets', 'Fan gains +2 bubbles (3→5→7→9) · Synergy: Reload +8%/Lv'] },
  sgReload: { ko: ['빠른 재장전', '6발 탄창을 다 쓴 뒤 재장전 시간이 짧아져요 · 보조: 연사 +8%/Lv'], jp: ['高速リロード', 'マガジンを撃ち切った後のリロードが短くなる · 補助: 連射 +8%/Lv'], en: ['Quick Reload', 'Shorter reload after the magazine is empty · Synergy: Fire rate +8%/Lv'] },
  sgRange: { ko: ['산탄 사거리 연장', '산탄 방울이 더 멀리 날아가요 · 보조: 탄환 속도 +12%/Lv'], jp: ['散弾の射程UP', '散弾がより遠くまで飛ぶ · 補助: 弾速 +12%/Lv'], en: ['Longer Shot Range', 'Bubbles fly farther · Synergy: Bullet speed +12%/Lv'] },
  sgA: { ko: ['왕방울', '방울 지름 +30%/Lv · 일정 주기(3.6/2.9/2.2초)마다 조준 지점에 무지개 왕방울 유탄을 포물선으로 투척! 착지 시 광역 채색 폭발(반경 54+8px/Lv) + 3초 무지개 물감 장판 · 보조: 유탄 쿨타임 - +8%/Lv, 폭발 넉백 +10%/Lv'], jp: ['おおシャボン', 'シャボン径+30%/Lv・一定間隔(3.6/2.9/2.2秒)で照準地点へ虹の巨大シャボン榴弾を放物線で投擲！着地で範囲塗り爆発(半径54+8px/Lv)＋3秒の虹の絵の具床 · 補助: 榴弾クールタイム - +8%/Lv, 爆発ノックバック +10%/Lv'], en: ['Giant Bubble', 'Bubble size +30%/Lv · every 3.6/2.9/2.2s lobs a giant rainbow bubble grenade to your aim point in an arc: area paint blast (radius 54+8px/Lv) + 3s rainbow paint puddle · Synergy: Grenade cooldown - +8%/Lv, Blast knockback +10%/Lv'] },
  sgB: { ko: ['통통방울', '땅에서 통통 튀고(30→15→7.5px) 적을 맞히면 다른 적에게 유도 바운스! (Lv당 바운스 +1회, 최대 3회) · 적 바운스마다 데미지 ×0.8 · 보조: 연사 +6%/Lv'], jp: ['ぽよんシャボン', '地面でぽよんと跳ね(30→15→7.5px)、敵に当たると別の敵へ誘導バウンス！（Lvごとに+1回、最大3回）・敵バウンスごとにダメージ×0.8 · 補助: 連射 +6%/Lv'], en: ['Bouncy Bubble', 'Hops on the ground (30→15→7.5px) and homing-bounces to other enemies on hit (+1 bounce/Lv, max 3) · damage x0.8 per enemy bounce · Synergy: Fire rate +6%/Lv'] },
  sgC: { ko: ['연사 산탄', '방아쇠 1회당 연속 점사 2→3→4연발 · 점사마다 직전과 다른 몬스터를 우선 조준(분산 조준) · 보조: 재장전 +10%/Lv, 탄환 속도 +8%/Lv'], jp: ['連射ショット', '1回の引き金で2→3→4連射・連射ごとに直前と別の敵を優先して狙う（分散照準） · 補助: リロード +10%/Lv, 弾速 +8%/Lv'], en: ['Burst Fire', 'One trigger = 2 → 3 → 4 volleys · each volley prefers a different target than the last (spread aim) · Synergy: Reload +10%/Lv, Bullet speed +8%/Lv'] },
  sgD: { ko: ['비눗방울 감옥', '맞힌 일반 몬스터를 100% 비눗방울에 가둬 1.4초 띄워요. 이미 갇힌 몬스터는 관통해서 뒤의 몬스터를 가둬요! 터지면 광역 채색 + 둔화 (보스는 추가 피해) · 보조: 채색 +8%/Lv, 감옥 파열 반경 +10%/Lv'], jp: ['シャボン玉の牢屋', '当てた敵を必ずシャボンに閉じ込め1.4秒浮かせる。捕獲済みの敵は貫通して後ろの敵を捕まえる！割れると範囲塗り＋スロー（ボスは追加ダメージ） · 補助: 塗り +8%/Lv, 牢屋の破裂半径 +10%/Lv'], en: ['Bubble Prison', 'Always traps normal enemies for 1.4s; bullets pass through already-trapped enemies to cage those behind! Popping = area paint + slow (bosses take bonus damage) · Synergy: Paint +8%/Lv, Cage burst radius +10%/Lv'] },
  rfRate: { ko: ['연사 속도', '라이플 연사 속도 +85% 상승 (최대 4단계) · 보조: 탄환 속도 +8%/Lv'], jp: ['連射速度', 'ライフルの連射速度 +85% UP（最大3段階） · 補助: 弾速 +8%/Lv'], en: ['Fire Rate', 'Rifle fire rate +85% per level (Max Lv.3) · Synergy: Bullet speed +8%/Lv'] },
  rfSpeed: { ko: ['탄속 증가', '라이플 방울의 비행 속도가 크게 올라요 · 보조: 사거리·비행시간 +6%/Lv'], jp: ['弾速UP', 'ライフルの弾の飛行速度が大きく上がる · 補助: 射程・飛行時間 +6%/Lv'], en: ['Bullet Speed', 'Rifle bubbles fly much faster · Synergy: Range & flight time +6%/Lv'] },
  rfTurn: { ko: ['조준 선회 속도', '한 마리를 정화한 뒤 다음 타겟으로 총구를 더 빨리 돌려요 · 보조: 연사 +10%/Lv'], jp: ['照準旋回速度', '次の標的へ銃口をすばやく向ける · 補助: 連射 +10%/Lv'], en: ['Aim Turn Speed', 'Swings to the next target faster · Synergy: Fire rate +10%/Lv'] },
  rfRange: { ko: ['사거리 연장', '화면 끝 멀리 있는 적까지 먼저 조준·사격해요 · 보조: 치명타 확률 +4%p/Lv'], jp: ['射程UP', '画面の端の遠い敵まで先に狙い撃つ · 補助: クリティカル率 +4%p/Lv'], en: ['Longer Range', 'Engages far-away enemies first · Synergy: Crit chance +4%p/Lv'] },
  rfA: { ko: ['관통 (꼬치 관통방울)', '방울이 적을 맞고도 사라지지 않고 일직선상의 적을 꿰뚫어요 (레벨당 +1, 최대 4마리) · 보조: 채색 +8%/Lv, 탄환 속도 +12%/Lv'], jp: ['貫通（串刺しシャボン）', '当たっても消えず一直線の敵を貫く（Lvごとに+1、最大4体） · 補助: 塗り +8%/Lv, 弾速 +12%/Lv'], en: ['Piercing', 'Bubbles skewer enemies in a line (+1 per Lv, up to 4) · Synergy: Paint +8%/Lv, Bullet speed +12%/Lv'] },
  rfB: { ko: ['대용량 탄창', '최대 탄창 수 대폭 확장 (+10발 → +20발 → +30발, 최종 40발) · 보조: 연사 +10%/Lv'], jp: ['大容量マガジン', '最大弾数が大幅に増える（+10→+20→+30発、最大40発） · 補助: 連射 +10%/Lv'], en: ['Big Magazine', 'Max ammo +10 → +20 → +30 (40 total) · Synergy: Fire rate +10%/Lv'] },
  rfC: { ko: ['튕김 (도탄 반사)', '화면 테두리나 목표에 맞으면 예리하게 꺾여 다른 적을 노려요 (레벨당 +1회, 최대 3회) · 보조: 탄환 속도 +10%/Lv, 도탄마다 데미지 +10%/Lv'], jp: ['跳弾', '画面の端や標的に当たると鋭く跳ね返る（Lvごとに+1回、最大3回） · 補助: 弾速 +10%/Lv, 跳弾ごとのダメージ +10%/Lv'], en: ['Ricochet', 'Snaps off screen edges and targets toward new enemies (+1/Lv, max 3) · Synergy: Bullet speed +10%/Lv, Damage per ricochet +10%/Lv'] },
  rfD: { ko: ['고정 사격', '토낑이가 멈춰 서서 쏠 때 채색 데미지 폭발 증폭 (+40% → +75% → +110%) · 보조: 최대 탄창 +2/Lv, 고정 사격 연사 +15%/Lv'], jp: ['固定射撃', '立ち止まって撃つと塗りダメージが爆発的に増幅（+40%→+75%→+110%） · 補助: 最大弾数 +2/Lv, 固定射撃の連射 +15%/Lv'], en: ['Steady Aim', 'Huge damage boost while standing still (+40% → +75% → +110%) · Synergy: Max ammo +2/Lv, Steady-aim fire rate +15%/Lv'] }
};
Object.assign(UP_TXT, {   /* 🖌️ 대왕 붓 */
  preBrushDmg: { ko: ['💪 기초 팔힘 훈련', '붓 공격력 +15% · [Lv.5 전직 전 1회 한정] (전직 후에도 계승)'], jp: ['💪 基礎うで力トレーニング', '筆の攻撃力+15%・[転職前1回限定]（転職後も継承）'], en: ['💪 Basic Arm Training', 'Brush damage +15% · [once, before class change] (kept afterwards)'] },
  preBrushSpd: { ko: ['💫 기초 손목 스냅', '붓 공격 속도 +15% · [Lv.5 전직 전 1회 한정] (전직 후에도 계승)'], jp: ['💫 基礎スナップ', '筆の攻撃速度+15%・[転職前1回限定]（転職後も継承）'], en: ['💫 Basic Wrist Snap', 'Brush attack speed +15% · [once, before class change] (kept afterwards)'] },
  jobTwin: { ko: ['⚔️ 아크릴 쌍검붓', '양옆에 떠 있는 왼붓·오른붓이 번갈아 공중을 가르며 찌르는 근접 콤보형 · 가까울수록 강타'], jp: ['⚔️ アクリル双剣筆', '両脇に浮かぶ左右の筆が交互に空を切り裂いて突く近接コンボ型・近いほど強打'], en: ['⚔️ Acrylic Twin Brushes', 'Left & right brushes floating at your sides stab through the air in turn · melee combo · hits harder up close'] },
  jobArrow: { ko: ['🏹 프리즘 붓궁', '머리 위 무지개 장궁에서 포물선 붓화살 발사 · 착지 지점에 다색 수채화 물감 웅덩이 생성'], jp: ['🏹 プリズム筆弓', '頭上の虹の長弓から放物線の筆矢を発射・着地点に多色の水彩絵の具だまりを生成'], en: ['🏹 Prism Brush Bow', 'Fires arcing brush arrows from a rainbow longbow above your head · leaves multicolor watercolor puddles where they land'] },
  twCombo: { ko: ['연속 4연타 붓질', '2회 왕복 찌르기 후 2배 빠른 속도로 4연속 찌르기! 4연타 피해 +20%/Lv · 보조: 공격 쿨타임 단축 +8%/Lv'], jp: ['連続4連打の筆さばき', '2往復の突きの後、2倍速で4連続突き！4連打ダメージ+20%/Lv · 補助: 攻撃クール短縮 +8%/Lv'], en: ['4-Hit Brush Combo', 'After 2 round-trip stabs, 4 stabs at double speed! Flurry damage +20%/Lv · Synergy: Attack cooldown cut +8%/Lv'] },
  twSize: { ko: ['광폭 붓모', '붓 크기와 실제 찌르기 타격 폭 +18%/Lv · 보조: 채색 +8%/Lv, 넉백 +12%/Lv'], jp: ['広幅の筆毛', '筆のサイズと実際の突きの判定幅 +18%/Lv · 補助: 塗り +8%/Lv, ノックバック +12%/Lv'], en: ['Broad Bristles', 'Brush size & actual stab width +18%/Lv · Synergy: Paint +8%/Lv, Knockback +12%/Lv'] },
  twRate: { ko: ['경쾌한 필속', '쌍검붓의 찌르기 공격 속도 +22%/Lv · 보조: 채색 +7%/Lv, 이동 속도 +3%/Lv, 붓 사거리 +8%/Lv'], jp: ['軽快な筆速', '双剣筆の突き攻撃速度 +22%/Lv · 補助: 塗り +7%/Lv, 移動速度 +3%/Lv, 筆の射程 +8%/Lv'], en: ['Nimble Strokes', 'Twin brush stab speed +22%/Lv · Synergy: Paint +7%/Lv, Move speed +3%/Lv, Brush reach +8%/Lv'] },

  twRange: { ko: ['유려한 비행 거리', '붓이 날아가 찌르는 최대 사거리 +15%/Lv (가까울수록 최대 150% 강타 · 끝 50%) · 보조: 공격 쿨타임 단축 +8%/Lv, 치명타 확률 +3%p/Lv'], jp: ['流麗な飛行距離', '筆が飛んで突く最大射程 +15%/Lv（近いほど最大150%強打・端は50%） · 補助: 攻撃クール短縮 +8%/Lv, クリティカル率 +3%p/Lv'], en: ['Graceful Flight Range', 'Max stab reach +15%/Lv (up to 150% when close · 50% at the edge) · Synergy: Attack cooldown cut +8%/Lv, Crit chance +3%p/Lv'] },
  twA: { ko: ['🌸 로즈 수채화', '오른붓 적중 시 실제 타격 범위(반경 56+18px/Lv) 전체에 은은한 로즈 수채화 연무 폭발 (+35%/Lv) · 보조: 연사 +6%/Lv'], jp: ['🌸 ローズ水彩', '右の筆が当たると実際の打撃範囲（半径56+18px/Lv）全体にほのかなローズ水彩の霧が爆発（+35%/Lv） · 補助: 連射 +6%/Lv'], en: ['🌸 Rose Watercolor', 'Right-brush hits burst a soft rose watercolor mist across the whole hit area (radius 56+18px/Lv, +35%/Lv) · Synergy: Fire rate +6%/Lv'] },
  twB: { ko: ['⚡ 레몬 스파크', '찌르기 적중 시 불규칙하게 가지 치는 리얼 레몬 전격 아크가 주변 적 2→3→4마리에게 연쇄 방전 · 보조: 치명타 확률 +4%p/Lv, 연쇄 사거리 +15%/Lv'], jp: ['⚡ レモンスパーク', '突きが当たると不規則に枝分かれするレモン色の電撃アークが周囲2→3→4体に連鎖放電 · 補助: クリティカル率 +4%p/Lv, 連鎖射程 +15%/Lv'], en: ['⚡ Lemon Spark', 'Stab hits discharge irregularly forking lemon lightning arcs into 2→3→4 nearby enemies · Synergy: Crit chance +4%p/Lv, Chain range +15%/Lv'] },
  twC: { ko: ['🍃 숲바람', '휘두르는 방향으로 바람에 불규칙하게 휘날리는 다채로운 크기의 나뭇잎 검기 발사 (2→3→4발 · 관통 2→3→4마리) · 보조: 채색 +8%/Lv, 검기 속도 +12%/Lv'], jp: ['🍃 森の風', '振る方向へ風に不規則に舞う大小さまざまな木の葉の剣気を発射（2→3→4発・貫通2→3→4体） · 補助: 塗り +8%/Lv, 剣気の速度 +12%/Lv'], en: ['🍃 Forest Wind', 'Fires leaf waves of varied sizes fluttering irregularly in the wind (2→3→4 leaves · pierce 2→3→4) · Synergy: Paint +8%/Lv, Leaf-wave speed +12%/Lv'] },
  twD: { ko: ['🍇 포도빛', '왼붓 적중 시 적에게 네온 포도빛 입체 스캔 링을 입혀 이속 50%→65%→80% 대폭 둔화 + Lv.2부터 주변 적에게도 전염 · 보조: 연사 +6%/Lv, 둔화 적 채색 +10%/Lv'], jp: ['🍇 ぶどう色', '左の筆が当たると敵にネオンぶどう色の立体スキャンリングをまとわせ移動速度を50%→65%→80%大幅減速＋Lv.2から周囲の敵にも伝染 · 補助: 連射 +6%/Lv, スロー中の敵への塗り +10%/Lv'], en: ['🍇 Grape Glow', 'Left-brush hits wrap enemies in a neon grape 3D scan ring: slow 50%→65%→80%, spreads to nearby enemies from Lv.2 · Synergy: Fire rate +6%/Lv, Paint vs slowed +10%/Lv'] },
  arRate: { ko: ['발사 속도', '붓화살 발사 속도 +25%/Lv · 보조: 화살 속도 +8%/Lv'], jp: ['発射速度', '筆矢の発射速度 +25%/Lv · 補助: 矢の速度 +8%/Lv'], en: ['Fire Rate', 'Arrow fire rate +25%/Lv · Synergy: Arrow speed +8%/Lv'] },
  arSpeed: { ko: ['화살 속도', '붓화살 비행 속도 +20%/Lv · 보조: 사거리 +6%/Lv'], jp: ['矢の速度', '矢の飛行速度 +20%/Lv · 補助: 射程 +6%/Lv'], en: ['Arrow Speed', 'Arrow speed +20%/Lv · Synergy: Range +6%/Lv'] },
  arRange: { ko: ['화살 사거리', '붓화살 사거리 +15%/Lv (적이 사거리×1.3 안이면 미리 시위를 당겨요) · 보조: 물감 장판 반경 +10%/Lv'], jp: ['矢の射程', '射程 +15%/Lv · 補助: 絵の具床の半径 +10%/Lv'], en: ['Arrow Range', 'Range +15%/Lv (the bow pre-draws at 1.3x range) · Synergy: Puddle radius +10%/Lv'] },
  arCrit: { ko: ['붓활 치명타', '물감 팡!(치명타) 확률 +7%/Lv · 보조: 연사 +6%/Lv, 채색 +8%/Lv'], jp: ['筆弓クリティカル', 'クリティカル率 +7%/Lv · 補助: 連射 +6%/Lv, 塗り +8%/Lv'], en: ['Bow Crit', 'SPLASH! (crit) chance +7%/Lv · Synergy: Fire rate +6%/Lv, Paint +8%/Lv'] },
  arA: { ko: ['🌸 꽃잎 다발 붓살', '부채꼴로 동시에 날아가는 붓화살 +1→+2→+3발 · 넓은 부채꼴로 여러 적에게 분산 · 보조: 연사 +8%/Lv, 물감 장판 지속 +15%/Lv'], jp: ['🌸 花びら多連筆矢', '扇状に同時発射する筆矢 +1→+2→+3本・広い扇で複数の敵に分散 · 補助: 連射 +8%/Lv, 絵の具床の持続 +15%/Lv'], en: ['🌸 Petal Fan Arrows', '+1→+2→+3 brush arrows in a wide fan, spreading across multiple enemies · Synergy: Fire rate +8%/Lv, Puddle duration +15%/Lv'] },
  arB: { ko: ['⭐ 별빛 유도 붓살', '화살이 공중에서 우아하게 휘어지며 각기 다른 적을 추적 (선회력 +40%/Lv · 최대 1.4초) · 황금빛 별가루 궤적 · 보조: 채색 +8%/Lv, 화살 속도 +10%/Lv'], jp: ['⭐ 星明かり誘導筆矢', '矢が空中で優雅に曲がり別々の敵を追尾（旋回力+40%/Lv・最大1.4秒）・金色の星屑の軌跡 · 補助: 塗り +8%/Lv, 矢の速度 +10%/Lv'], en: ['⭐ Starlight Homing Arrows', 'Arrows curve gracefully to chase different enemies (turn +40%/Lv, up to 1.4s) · golden stardust trail · Synergy: Paint +8%/Lv, Arrow speed +10%/Lv'] },
  arC: { ko: ['💎 수정 관통 붓창', '화살이 더 빨라지고 일직선상의 적 2→3→4마리 연속 관통 (관통할 때마다 다음 적 피해 85%) · 시안빛 프리즘 링 · 보조: 화살 속도 +12%/Lv, 치명타 확률 +4%p/Lv'], jp: ['💎 水晶貫通筆槍', '矢が加速し直線上の敵を2→3→4体連続貫通（貫通ごとに次の敵へのダメージ85%）・シアンのプリズムリング · 補助: 矢の速度 +12%/Lv, クリティカル率 +4%p/Lv'], en: ['💎 Crystal Piercing Lance', 'Faster arrows pierce 2→3→4 enemies in a line (next target takes 85% each pierce) · cyan prism rings · Synergy: Arrow speed +12%/Lv, Crit chance +4%p/Lv'] },
  arD: { ko: ['⚡ 뇌전 연쇄 붓살', '화살 적중 시 주변 적 3→4→5마리에게 황금 전류가 연쇄 방전되고 1.8초간 감전 지속 피해 · 채색 +20%/Lv · 보조: 연사 +10%/Lv'], jp: ['⚡ 雷電連鎖の筆矢', '矢が命中すると周囲3→4→5体に黄金の電流が連鎖放電し1.8秒間感電ダメージ・塗り+20%/Lv · 補助: 連射 +10%/Lv'], en: ['⚡ Chain Lightning Arrow', 'Arrow hits arc golden lightning to 3→4→5 nearby foes + 1.8s shock DoT · paint +20%/Lv · Synergy: Fire rate +10%/Lv'] },
});
for (const lg of ['ko', 'jp', 'en']) for (const [id, t] of Object.entries(UP_TXT)) I18N[lg].upg[id] = t[lg];
const UP_DETAIL = {
  beginnerLuck: () => `[Lv.5 이하 1회 한정] 슬롯을 돌려 무작위 스킬 1종이 즉시 +2레벨 상승해요!`,
  gambleRoulette: l => {
    const mx = l >= 6 ? 5 : l >= 3 ? 4 : 3;
    return `[모험 룰렛 ${l}/10회] 무작위 스킬 1종이 +0(실패) ~ +${mx}레벨 상승해요! (회차가 쌓일수록 최대 +5강 해금)`;
  },
  crossUpgrade: () => `[Lv.10+ 희귀 5%] 상대 총기(산탄↔라이플)의 기본 강화 4종 중 1개를 골라 Lv.1 획득 & 이번 판 내내 추가 레벨업 가능!`,
  preBrushDmg: () => `[전직 전 한정] 붓 공격력 +15% (전직 후에도 영구 계승!)`,
  preBrushSpd: () => `[전직 전 한정] 붓 공격 속도 +15% (전직 후에도 영구 계승!)`,
  jobTwin:    () => `[주무기 전직] 아크릴 쌍검붓! 양옆에 떠 있는 왼붓·오른붓이 번갈아 공중을 가르며 찌르는 근접 콤보형 · 가까울수록 강타`,
  jobArrow:   () => `[주무기 전직] 프리즘 붓궁! 머리 위 무지개 장궁에서 포물선 붓화살 발사 · 착지 지점에 다색 수채화 물감 웅덩이 생성`,
  twCombo:    l => `2회 왕복 찌르기 후 2배 빠른 속도로 4연속 찌르기! 4연타 피해 +${20 * l}% → +${20 * (l + 1)}% · 보조: 공격 쿨타임 단축 +${8*l}%→+${8*(l+1)}%`,
  twSize:     l => `붓 크기와 실제 찌르기 타격 폭 +${18 * l}% → +${18 * (l + 1)}% · 보조: 채색 +${8*l}%→+${8*(l+1)}% · 넉백 +${12*l}%→+${12*(l+1)}%`,
  twRate:     l => `쌍검붓의 찌르기 공격 속도 +${22 * l}% → +${22 * (l + 1)}% · 보조: 채색 +${7*l}%→+${7*(l+1)}% · 이동 속도 +${3*l}%→+${3*(l+1)}% · 붓 사거리 +${8*l}%→+${8*(l+1)}%`,

  twRange:    l => `붓이 날아가 찌르는 최대 사거리 +${15 * l}% → +${15 * (l + 1)}% (가까울수록 최대 150% 강타 · 끝 50%) · 보조: 공격 쿨타임 단축 +${8*l}%→+${8*(l+1)}% · 치명타 확률 +${3*l}%p→+${3*(l+1)}%p`,
  twA:        l => `[A] 🌸 로즈 수채화: 오른붓 적중 시 실제 타격 범위(반경 ${56 + 18 * (l + 1)}px) 전체에 은은한 로즈 수채화 연무 폭발 · 위력 +${35 * l}%→+${35 * (l + 1)}% · 보조: 연사 +${6*l}%→+${6*(l+1)}%`,
  twB:        l => `[B] ⚡ 레몬 스파크: 찌르기 적중 시 불규칙하게 가지 치는 레몬 전격 아크가 주변 적 ${l + 2}마리에게 연쇄 방전 · 보조: 치명타 확률 +${4*l}%p→+${4*(l+1)}%p · 연쇄 사거리 +${15*l}%→+${15*(l+1)}%`,
  twC:        l => `[C] 🍃 숲바람: 바람에 불규칙하게 휘날리는 다채로운 크기의 나뭇잎 검기 ${l + 2}발 · 관통 ${l + 2}마리 · 보조: 채색 +${8*l}%→+${8*(l+1)}% · 검기 속도 +${12*l}%→+${12*(l+1)}%`,
  twD:        l => `[D] 🍇 포도빛: 왼붓 적중 시 네온 포도빛 스캔 링으로 이속 ${[50, 65, 80][Math.min(l, 2)]}% 둔화${l >= 1 ? ' · 주변 적에게 전염' : ' · Lv.2부터 주변 전염'} · 보조: 연사 +${6*l}%→+${6*(l+1)}% · 둔화 적 채색 +${10*l}%→+${10*(l+1)}%`,
  arRate:     l => `붓화살 발사 속도 +${25 * l}% → +${25 * (l + 1)}% · 보조: 화살 속도 +${8*l}%→+${8*(l+1)}%`,
  arSpeed:    l => `화살 비행 속도 +${20 * l}%→+${20 * (l + 1)}% · 탄속 비례 채색 데미지 +${8 * l}%→+${8 * (l + 1)}% · 보조: 사거리 +${6*l}%→+${6*(l+1)}%`,
  arRange:    l => `사거리 +${15 * l}% → +${15 * (l + 1)}% (관측거리 = 사거리×1.3) · 보조: 물감 장판 반경 +${10*l}%→+${10*(l+1)}%`,
  arCrit:     l => `물감 팡!(치명타) 확률 +${7 * l}% → +${7 * (l + 1)}% · 보조: 연사 +${6*l}%→+${6*(l+1)}% · 채색 +${8*l}%→+${8*(l+1)}%`,
  arA:        l => `[A] 🌸 꽃잎 다발 붓살: 부채꼴 붓화살 +${l + 1}발 (총 ${l + 2}발) · 넓은 부채꼴로 여러 적에게 분산 · 보조: 연사 +${8*l}%→+${8*(l+1)}% · 물감 장판 지속 +${15*l}%→+${15*(l+1)}%`,
  arB:        l => `[B] ⭐ 별빛 유도 붓살: 각기 다른 적을 휘어지며 추적 · 선회력 +${40 * l}% → +${40 * (l + 1)}% · 최대 1.4초 추적 후 착지 · 황금 별가루 궤적 · 보조: 채색 +${8*l}%→+${8*(l+1)}% · 화살 속도 +${10*l}%→+${10*(l+1)}%`,
  arC:        l => `[C] 💎 수정 관통 붓창: 비행 속도 증가 · 일직선상 ${l + 2}마리 관통 (관통할 때마다 다음 적 피해 85%) · 보조: 화살 속도 +${12*l}%→+${12*(l+1)}% · 치명타 확률 +${4*l}%p→+${4*(l+1)}%p`,
  arD:        l => `[D] ⚡ 뇌전 연쇄 붓살: 적중 시 반경 ${145 + 20 * (l + 1)}px 내 적 ${l + 3}마리에게 황금 번개 연쇄 + 1.8초 감전 · 채색 +${20 * l}%→+${20 * (l + 1)}% · 보조: 연사 +${10*l}%→+${10*(l+1)}%`,
  spray:      l => `강력 광각 안개 분사(근접 180% 강타) + 적 탄환 녹이기 + 잔류 무지개 구름! 맞은 적 2.5초간 받는 피해 +${20 + 5 * (l + 1)}% · 사거리 ${125 + 22 * (l + 1)}px`,
  cotton:     l => `이동 경로에 35% 둔화+채색 솜사탕 구름 생성! 반경 ${20 + 3 * l}→${20 + 3 * (l + 1)}px, 지속 ${(3 + 0.5 * l).toFixed(1)}→${(3 + 0.5 * (l + 1)).toFixed(1)}초, 채색 +${20 * l}%→+${20 * (l + 1)}%`,
  heart:      l => `최대 체력 +1칸 & 1칸 즉시 회복! 비눗방울 보호막 자동 재생 주기 ${l ? (25 - 2 * (l - 1)) + '초' : '없음'} → ${25 - 2 * l}초`,
  boots:      l => `이동 속도 +${10 * l}%→+${10 * (l + 1)}%, 이동 중 물감 팡!(치명타) 확률 +${5 * l}%→+${5 * (l + 1)}%`,
  magnet:     l => `별 자석 흡수 범위 ${78 + 36 * l}→${78 + 36 * (l + 1)}px · 6초마다 근접 적 밀쳐내기 바람 파동 반경 ${64 + 10 * l}→${64 + 10 * (l + 1)}px`,
  sun:        l => (S && S.mode === 'endless') ? `[무한 전용] 햇살 오라 반경 ${75 + 22 * l}→${75 + 22 * (l + 1)}px 확대 · 오라 안 적 채색 피해 +${12 * l}%→+${12 * (l + 1)}%` : `햇살 오라 안 적 채색량 +${l ? 6 * (l + 1) : 0}%→+${6 * (l + 2)}% · 그림자 안개 시야 반경 +${22 * l}→+${22 * (l + 1)}px 확대`,
  music:      l => `11초마다 음표 파동! 연사·재장전 +${l ? 25 + 10 * l : 0}%→+${25 + 10 * (l + 1)}% (${l ? (3 + 0.4 * (l - 1)).toFixed(1) + '초' : '없음'}→${(3 + 0.4 * l).toFixed(1)}초 지속)`,
  expUp:      l => `획득하는 모든 경험치 별의 경험치량 +${8 * l}% → +${8 * (l + 1)}% 영구 증가`,
  earlyMag:   () => { const lv = (S && S.mode === 'endless') ? 20 : 15; return `Lv.${lv} 달성 전까지 별 자석 흡수 범위 +300%(4배)로 대폭 확대! (Lv.${lv}가 되면 마법 해제)`; },
  flashlight: l => (S && S.mode === 'endless') ? `[무한 전용] 전방 40° 빛줄기 안 적 채색 피해 +${25 * l}%→+${25 * (l + 1)}% · 빛줄기 안 적 이동속도 20% 둔화 (사거리 ${195 + 25 * l}px)` : `조준 방향 40° 빛줄기로 어둠 제거 + 빛 안 적 채색 피해 +${[0, 15, 22, 29][l] || 0}%→+${[15, 22, 29, 36][l]}% (사거리 ${185 + 20 * l}px)`,
  palette:    l => `모든 무기 채색 위력 +${12 * l}%→+${12 * (l + 1)}% · 물감 팡!(치명타) 시 38px 광역 물감 폭발 위력 +${8 * l}%→+${8 * (l + 1)}%`,
  macaron:    l => `별 20개마다 슈가 러시 진화 (최대 ${Math.min(5, l + 1)}단→${Math.min(5, l + 2)}단, 3.2초 유지·끊기면 0단 초기화)! 단계당 연사+14%·이속+8%·공격+6%`,
  cape:       l => `회피 ${l ? 8 + 6 * l : 0}%→${8 + 6 * (l + 1)}% · 근접 탄환 자동 요격 반경 ${l ? (75 + 20 * l) + 'px' : '없음'}→${75 + 20 * (l + 1)}px · 피격 시 반경 ${80 + 18 * (l + 1)}px 무지개 폭발`,
  preReload:  () => `[전직 전 한정] 재장전 속도 +20% (전직 후에도 선택한 직업에 맞춰 영구 계승!)`,
  preFire:    () => `[전직 전 한정] 연사 속도 +15% · 탄속 +20% (전직 후에도 선택한 직업에 맞춰 영구 계승!)`,
  jobShotgun: () => `[주무기 전직] 초근접 부채꼴 3발 산탄! 강력한 밀쳐내기(넉백)와 근접 광역 제압에 특화`,
  jobRifle:   () => `[주무기 전직] 기본 10발 탄창 고속 연사 라이플! 정밀 사격과 원거리 제압에 특화`,
  sgKnock:    l => `산탄 밀쳐내기(넉백) 위력 +${45 * l}%→+${45 * (l + 1)}%, 경직 시간 증가 + 피격 지점 공기 파동 추가 · 보조: 채색 +${7*l}%→+${7*(l+1)}%`,
  sgCount:    l => `산탄 부채꼴 동시 발사 수 ${3 + 2 * l}발 → ${3 + 2 * (l + 1)}발로 증가 · 보조: 재장전 +${8*l}%→+${8*(l+1)}%`,
  sgReload:   l => `6발 탄창 소진 후 재장전 속도 +${35 * l}% → +${35 * (l + 1)}% 단축 · 보조: 연사 +${8*l}%→+${8*(l+1)}%`,
  sgRange:    l => `초근접 산탄 사거리 & 유탄 투척 사거리 +${35 * l}% → +${35 * (l + 1)}% 연장 · 보조: 탄환 속도 +${12*l}%→+${12*(l+1)}%`,
  sgA:        l => `[특수파츠 A] 방울 크기 +${30 * (l + 1)}%, 채색 +${45 * (l + 1)}% · ${[3.6, 2.9, 2.2][l]}초마다 광역 폭발+3초 장판 왕방울 유탄 투척 · 보조: 유탄 쿨타임 - +${8*l}%→+${8*(l+1)}% · 폭발 넉백 +${10*l}%→+${10*(l+1)}%`,
  sgB:        l => `[특수파츠 B] 산탄 사거리 +${15 * (l + 1)}% · 땅에서 통통 튀며 적 명중 시 다른 적에게 최대 ${l + 1}회 유도 바운스 연쇄 타격 (바운스당 80% 위력) · 보조: 연사 +${6*l}%→+${6*(l+1)}%`,
  sgC:        l => `[특수파츠 C] 방아쇠 1회당 ${l + 2}연속 점사! 점사마다 직전과 다른 적을 우선 조준하는 분산 사격 · 보조: 재장전 +${10*l}%→+${10*(l+1)}% · 탄환 속도 +${8*l}%→+${8*(l+1)}%`,
  sgD:        l => `[특수파츠 D] 적을 1.4초 비눗방울 감옥에 가둬 공중 부양! 터지면 반경 ${[40, 55, 70][l]}px 광역 채색 + ${[30, 45, 60][l]}% 둔화 · 보조: 채색 +${8*l}%→+${8*(l+1)}% · 감옥 파열 반경 +${10*l}%→+${10*(l+1)}%`,
  rfRate:     l => `라이플 기본 연사 +${85 * l}%→+${85 * (l + 1)}% · 재장전 속도 +${12 * l}%→+${12 * (l + 1)}% 상승 · 보조: 탄환 속도 +${8*l}%→+${8*(l+1)}%`,
  rfSpeed:    l => `라이플 탄환 속도 +${22 * l}%→+${22 * (l + 1)}% 상승 · 탄속 비례 채색 데미지 +${8 * l}%→+${8 * (l + 1)}% · 보조: 사거리·비행시간 +${6*l}%→+${6*(l+1)}%`,
  rfTurn:     l => `조준 선회 +${32 * l}%→+${32 * (l + 1)}% · 재장전 +${10 * l}%→+${10 * (l + 1)}% + 새 타겟 첫 발 확정 물감 팡! · 보조: 연사 +${10*l}%→+${10*(l+1)}%`,
  rfRange:    l => `라이플 사거리 +${15 * l}% → +${15 * (l + 1)}% 연장 + 멀리 있는 적일수록 채색 위력 추가 증폭 · 보조: 치명타 확률 +${4*l}%p→+${4*(l+1)}%p`,
  rfA:        l => `[특수파츠 A] 물방울이 적을 뚫고 일직선상의 적 최대 ${l + 2}마리까지 연속 관통 채색 · 보조: 채색 +${8*l}%→+${8*(l+1)}% · 탄환 속도 +${12*l}%→+${12*(l+1)}%`,
  rfB:        l => `[특수파츠 B] 최대 탄창 ${10 + 10 * l}발→${10 + 10 * (l + 1)}발 확장 · 재장전 속도 +${15 * (l + 1)}% 빨라짐 · 보조: 연사 +${10*l}%→+${10*(l+1)}%`,
  rfC:        l => `[특수파츠 C] 적이나 화면 끝에 맞으면 예리하게 꺾여 다른 적을 노리는 도탄 반사 최대 ${l + 1}회 · 보조: 탄환 속도 +${10*l}%→+${10*(l+1)}% · 도탄마다 데미지 +${10*l}%→+${10*(l+1)}%`,
  rfD:        l => `[특수파츠 D] 멈춰 서서 사격 시 발밑 금빛 마법진 발동! 채색 데미지 +${[40, 75, 110][l]}% 폭발 증폭 · 보조: 최대 탄창 +${2*l}→${2*(l+1)} · 고정 사격 연사 +${15*l}%→+${15*(l+1)}%`
};
const mkU = o => {
  Object.defineProperty(o, 'name', { get: () => L().upg[o.id][0] });
  o.d = l => (OPT.lang === 'ko' && UP_DETAIL[o.id]) ? UP_DETAIL[o.id](l) : ((L().upg[o.id][2] && l) ? L().upg[o.id][2] : L().upg[o.id][1]);
  return o;
};
UPG.length = 0;
UPG.push(...[
  { id: 'pencil', max: 5, icon: 'pencil' }, { id: 'spray', max: 5, icon: 'spray' }, { id: 'cotton', max: 5, emoji: '☁️' },
  { id: 'heart', max: 4, emoji: '🌈' }, { id: 'boots', max: 4, emoji: '🍀' }, { id: 'magnet', max: 4, emoji: '🎈' },
  { id: 'sun', max: 4, emoji: '🌻' }, { id: 'music', max: 4, emoji: '🎵' },
  { id: 'expUp', max: 5, emoji: '🌟' }, { id: 'earlyMag', max: 1, emoji: '🌠' }, { id: 'flashlight', max: 4, emoji: '🔦' }, { id: 'palette', max: 4, emoji: '🎨' }, { id: 'macaron', max: 4, emoji: '🧁' }, { id: 'cape', max: 4, emoji: '💫' },
  { id: 'preReload', max: 1, emoji: '🔁', pre: true }, { id: 'preFire', max: 1, emoji: '⚡', pre: true },
  { id: 'beginnerLuck', max: 1, emoji: '🍀' },
  { id: 'gambleRoulette', max: 10, emoji: '🎰' },
  { id: 'crossUpgrade', max: 1, emoji: '🌟' },
  { id: 'jobShotgun', max: 1, emoji: '🫧', jobPick: true }, { id: 'jobRifle', max: 1, emoji: '🎯', jobPick: true },
  { id: 'sgKnock', max: 4, emoji: '💨', job: 'shotgun' }, { id: 'sgCount', max: 4, emoji: '🔫', job: 'shotgun' }, { id: 'sgReload', max: 4, emoji: '🔁', job: 'shotgun' }, { id: 'sgRange', max: 4, emoji: '📏', job: 'shotgun' },
  { id: 'sgA', max: 3, emoji: '🔵', job: 'shotgun' }, { id: 'sgB', max: 3, emoji: '🏀', job: 'shotgun' }, { id: 'sgC', max: 3, emoji: '🔥', job: 'shotgun' }, { id: 'sgD', max: 3, emoji: '🫧', job: 'shotgun' },
  { id: 'rfRate', max: 4, emoji: '⚡', job: 'rifle' }, { id: 'rfSpeed', max: 4, emoji: '💨', job: 'rifle' }, { id: 'rfTurn', max: 4, emoji: '🔄', job: 'rifle' }, { id: 'rfRange', max: 4, emoji: '📏', job: 'rifle' },
  { id: 'rfA', max: 3, emoji: '🍡', job: 'rifle' }, { id: 'rfB', max: 3, emoji: '🥫', job: 'rifle' }, { id: 'rfC', max: 3, emoji: '💎', job: 'rifle' }, { id: 'rfD', max: 3, emoji: '🔆', job: 'rifle' }
].map(mkU));
/* ---- 🖌️ 대왕 붓 카드 (전직: 쌍붓 twin / 붓활 arrow) ---- */
UPG.push(...[
  { id: 'preBrushDmg', max: 1, emoji: '💪', pre: true, br: true }, { id: 'preBrushSpd', max: 1, emoji: '💫', pre: true, br: true },
  { id: 'jobTwin', max: 1, emoji: '⚔️', jobPick: true, br: true }, { id: 'jobArrow', max: 1, emoji: '🏹', jobPick: true, br: true },
  { id: 'twCombo', max: 4, emoji: '⚡', job: 'twin', br: true }, { id: 'twRate', max: 4, emoji: '💨', job: 'twin', br: true }, { id: 'twSize', max: 4, emoji: '🖌️', job: 'twin', br: true }, { id: 'twRange', max: 4, emoji: '📏', job: 'twin', br: true },
  { id: 'twA', max: 3, emoji: '🔴', job: 'twin', br: true }, { id: 'twB', max: 3, emoji: '🟡', job: 'twin', br: true }, { id: 'twC', max: 3, emoji: '🟢', job: 'twin', br: true }, { id: 'twD', max: 3, emoji: '🟣', job: 'twin', br: true },
  { id: 'arRate', max: 4, emoji: '⚡', job: 'arrow', br: true }, { id: 'arSpeed', max: 4, emoji: '💨', job: 'arrow', br: true }, { id: 'arRange', max: 4, emoji: '📏', job: 'arrow', br: true }, { id: 'arCrit', max: 4, emoji: '🍀', job: 'arrow', br: true },
  { id: 'arA', max: 3, emoji: '🌸', job: 'arrow', br: true }, { id: 'arB', max: 3, emoji: '⭐', job: 'arrow', br: true }, { id: 'arC', max: 3, emoji: '💎', job: 'arrow', br: true }, { id: 'arD', max: 3, emoji: '⚡', job: 'arrow', br: true }
].map(mkU));
const GUN_ONLY = new Set(['tank', 'reloadaim', 'preReload', 'preFire', 'jobShotgun', 'jobRifle', 'shotgun', 'rifle', 'grenade', 'tankxl', 'bubble', 'sponge']);
const isBrushRun = () => !!(S && S.mainWpn === 'brush');
/* ---- 2차 무기(총+붓 동시 운용) 헬퍼: 듀얼이 아니면 전부 S.job / S.evo 와 동일 ---- */
const dualOn = () => !!(S && S.dualWpn);
const gJ = () => (dualOn() && S.mainWpn === 'brush') ? S.job2 : S.job;   /* 총 계열 직업 */
const bJ = () => (dualOn() && S.mainWpn === 'gun') ? S.job2 : S.job;     /* 붓 계열 직업 */
const gE = () => (dualOn() && S.mainWpn === 'brush') ? S.evo2 : S.evo;
const bE = () => (dualOn() && S.mainWpn === 'gun') ? S.evo2 : S.evo;
const swapWpn = () => { const m = S.mainWpn, j = S.job, e = S.evo; S.mainWpn = S.mainWpn2; S.job = S.job2; S.evo = S.evo2; S.mainWpn2 = m; S.job2 = j; S.evo2 = e; };
const JPRE = () => ({ shotgun: 'sg', rifle: 'rf', twin: 'tw', arrow: 'ar' })[S && S.job] || '';
function cardPool() {   // 색연필 드릴 잠금 · 보조무기 Lv.2부터 등장 · 🍀 초심자의 행운(Lv.5 이하 1회)
  const own = SUB_IDS.filter(i => S.up[i] > 0).length;
  const hasEvo2 = (S.evo || '').length >= 2;
  return UPG.filter(u => {
    if (S.mode === 'forest' && ['boots', 'cotton', 'sun', 'flashlight', 'earlyMag', 'cape', 'magnet', 'jobTwin', 'preBrushSpd'].includes(u.id)) return false;
    if (u.id === 'pencil' && !isBrushRun()) return false; // 색연필 기가 드릴: 두 번째 주무기 대왕 붓 선택 시에만 해금
    if (isBrushRun() ? GUN_ONLY.has(u.id) || /^(sg|rf)/.test(u.id) && u.job : u.br) return false;   // 무기별 카드 풀 분리
    /* [수정] 보조무기(spray/cotton/pencil)는 Lv.2 첫 레벨업부터 등장 (Lv.5 전직 대기 제한 해제) */
    if (u.id === 'beginnerLuck') return S.lvl <= 5 && !S.job && !(S.up.beginnerLuck | 0);   /* 🍀 단 1회 한정 */
    if (u.id === 'gambleRoulette') return S.lvl >= 6 && !!S.job && UPG.some(x => !x.pre && !x.jobPick && x.id !== 'beginnerLuck' && x.id !== 'gambleRoulette' && x.id !== 'crossUpgrade' && (!x.job || x.job === S.job || x.id === S.crossSkill) && (S.up[x.id] | 0) < x.max);
    if (u.id === 'crossUpgrade') return S.lvl >= 10 && (S.job === 'shotgun' || S.job === 'rifle') && !S.crossSkill && !(S.up.crossUpgrade | 0);
    if (u.pre && S.job) return false;   // 기초 재장전/연사 훈련은 전직 전 1회 한정
    if (u.id === 'earlyMag' && S.lvl >= (S.mode === 'endless' ? 18 : 13)) return false;   // 견습 모자 출현 상한 (무한 Lv.18 / 일반 Lv.13)
    const isPart = /^(sg|rf|tw|ar)[ABCD]$/.test(u.id);
    const cap = (isPart && !hasEvo2) ? 2 : u.max;
    const jobOk = !u.job || u.job === S.job || u.id === S.crossSkill;
    return !u.jobPick && (S.up[u.id] | 0) < cap && jobOk && !(SUB_IDS.includes(u.id) && !(S.up[u.id] > 0) && own >= SUB_CAP);
  });
}
const JOBT = {
  ko: { base: '💧 물방울 총', jobS: '🫧 산탄 버블', jobR: '🎯 라이플 버블', jobSub: '전직! 주무기를 선택하세요',
    sg: { AB: '🏀 왕방울 슈퍼볼', AC: '🚂 쿵쿵 대포 기관차', AD: '🎈 왕비눗방울 열기구', BC: '🏓 탁구공 소나기', BD: '🫧 퐁퐁 방울 올가미', CD: '🫧 보글보글 거품 감옥총', ABC: '☄️ 왕방울 유성우', ABD: '🎡 둥실둥실 방울 관람차', ACD: '🏰 무지개 거품 성채', BCD: '🎪 비눗방울 서커스단', ABCD: '🌈 환상의 무지개 비눗방울 파티' },
    rf: { AB: '🚂 끝없는 물줄기 기관총', AC: '💎 프리즘 굴절 레이저', AD: '🎯 초정밀 레일건', BC: '🕸️ 무지개 도탄 거미줄', BD: '🏰 고정 포대 발칸', CD: '🎱 당구왕 트릭샷', ABC: '⚡ 무한 반사 레이저 폭풍', ABD: '🌠 유성우 기관포', ACD: '🔦 빛의 거울 저격총', BCD: '🎆 불꽃놀이 감시탑', ABCD: '🌟 천공의 무지개 프리즘 캐논' } },
  jp: { base: '💧 しずくガン', jobS: '🫧 ショットバブル', jobR: '🎯 ライフルバブル', jobSub: '転職！メイン武器を選ぼう',
    sg: { AB: '🏀 おおシャボン スーパーボール', AC: '🚂 ドンドン大砲機関車', AD: '🎈 巨大シャボン熱気球', BC: '🏓 ピンポン玉スコール', BD: '🫧 ぽよぽよ投げ縄', CD: '🫧 ぶくぶく泡の牢屋銃', ABC: '☄️ おおシャボン流星群', ABD: '🎡 ふわふわ観覧車', ACD: '🏰 にじ色の泡の城', BCD: '🎪 シャボン玉サーカス団', ABCD: '🌈 幻のにじ色シャボンパーティー' },
    rf: { AB: '🚂 止まらない水流機関銃', AC: '💎 プリズム屈折レーザー', AD: '🎯 超精密レールガン', BC: '🕸️ にじ色跳弾クモの巣', BD: '🏰 固定砲台バルカン', CD: '🎱 ビリヤード王トリックショット', ABC: '⚡ 無限反射レーザーストーム', ABD: '🌠 流星群機関砲', ACD: '🔦 光の鏡スナイパー', BCD: '🎆 花火の見張り塔', ABCD: '🌟 天空のにじ色プリズムキャノン' } },
  en: { base: '💧 Bubble Gun', jobS: '🫧 Shotgun Bubble', jobR: '🎯 Rifle Bubble', jobSub: 'Class change! Pick your main weapon',
    sg: { AB: '🏀 Giant Super Ball', AC: '🚂 Thumping Cannon Train', AD: '🎈 Giant Bubble Balloon', BC: '🏓 Ping-Pong Shower', BD: '🫧 Boing Bubble Lasso', CD: '🫧 Bubbly Prison Gun', ABC: '☄️ Giant Bubble Meteors', ABD: '🎡 Floaty Bubble Ferris Wheel', ACD: '🏰 Rainbow Foam Fortress', BCD: '🎪 Bubble Circus', ABCD: '🌈 Dreamy Rainbow Bubble Party' },
    rf: { AB: '🚂 Endless Stream Machine Gun', AC: '💎 Prism Refraction Laser', AD: '🎯 Ultra-Precision Railgun', BC: '🕸️ Rainbow Ricochet Web', BD: '🏰 Fixed-Post Vulcan', CD: '🎱 Billiard King Trick Shot', ABC: '⚡ Infinite Reflection Laser Storm', ABD: '🌠 Meteor Shower Cannon', ACD: '🔦 Mirror of Light Sniper', BCD: '🎆 Fireworks Watchtower', ABCD: '🌟 Celestial Rainbow Prism Cannon' } }
};
Object.assign(JOBT.ko, { evoCard: '✨ 합체 진화!', evoOn: '✨ 장착중!', evoCan: '진화 가능! (레벨업 시 선택)', evoNo: '미완성', evoNeed: '필요', evoMore: '효과 동시 발동!', evoAll: '모든 합체 효과가 통합 발동하는 궁극 형태!',
  pd: { sg: { AB: '유탄 착지 후 최대 3번 포물선 바운스(240px 내 다른 적) · 바운스마다 폭발 데미지 ×0.8·장판 반경 ×0.75', AC: '점사 1발마다 유탄도 함께 투척(점사 수=유탄 수) · 점사탄·유탄 모두 직전과 다른 적 우선', AD: '유탄 폭발 범위의 일반 몬스터 전원을 감옥에 동시 포획 · 장판 위 몬스터 둔화', BC: '분산 조준 점사 방울이 바운스마다 탄속 ×1.25 · 바운스마다 데미지 ×0.8', BD: '연쇄 유도 바운스로 맞은 적을 감옥에 · 감옥 파열 시 새끼 방울 3개', CD: '분산 점사+감옥 관통으로 다수 동시 포획 · 감옥 파열 범위 ×1.5' },
    rf: { AB: '재장전 -50%·연사 1.4배·무지개 탄', AC: '프리즘 광선 잔상(0.4초)·지속 채색', AD: '35% 확률 탄환 미소모 · 정지 사격 시 황금 레일건 빔(데미지 2.5배)', BC: '튕길 때마다 분신 도탄 추가', BD: '정지 시 50% 탄 미소모·연사 1.5배', CD: '반사마다 데미지 +35% 중첩·황금 스파크' } } });
Object.assign(JOBT.jp, { evoCard: '✨ 合体進化！', evoOn: '✨ 装備中！', evoCan: '進化可能！（レベルアップ時に選択）', evoNo: '未完成', evoNeed: '必要', evoMore: 'の効果が同時発動！', evoAll: 'すべての合体効果が統合発動する究極形態！',
  pd: { sg: { AB: '榴弾が着地後に最大3回放物線バウンド(240px内の別の敵)・バウンドごとに爆発ダメージ×0.8・床半径×0.75', AC: '連射1発ごとに榴弾も投擲(連射数=榴弾数)・連射弾も榴弾も直前と別の敵を優先', AD: '榴弾の爆発範囲の通常の敵を全員同時に牢屋へ・床の上の敵はスロー', BC: '分散照準の連射弾がバウンドごとに弾速×1.25・ダメージ×0.8', BD: '連鎖バウンドで当たった敵を牢屋へ・破裂で子シャボン3つ', CD: '分散連射＋牢屋貫通で複数同時捕獲・牢屋破裂範囲×1.5' },
    rf: { AB: 'リロード-50%・連射1.4倍・虹弾', AC: 'プリズム光線の残像(0.4秒)・継続塗り', AD: '35%の確率で弾消費なし・静止射撃で黄金レールガン(ダメージ2.5倍)', BC: '跳ねるたび分身跳弾を追加', BD: '静止時50%弾消費なし・連射1.5倍', CD: '反射ごとにダメージ+35%重複・黄金スパーク' } } });
Object.assign(JOBT.en, { evoCard: '✨ Fusion Evolution!', evoOn: '✨ Equipped!', evoCan: 'Ready to evolve! (pick on level-up)', evoNo: 'Incomplete', evoNeed: 'Needs', evoMore: 'effects trigger together!', evoAll: 'Ultimate form: every fusion effect combined!',
  pd: { sg: { AB: 'Grenade bounces up to 3x in arcs after landing (foes within 240px); each bounce blast dmg x0.8, puddle x0.75', AC: 'Every burst volley also lobs a grenade; bullets & grenades prefer a new target', AD: 'Grenade blast cages ALL normal foes in range at once; puddle slows foes', BC: 'Spread-aimed bubbles gain x1.25 speed per bounce, dmg x0.8 per bounce', BD: 'Chain-bounce hits cage foes; cage pops into 3 baby bubbles', CD: 'Spread burst + cage pass-through traps many at once; cage pop range x1.5' },
    rf: { AB: 'Reload -50%, fire rate x1.4, rainbow rounds', AC: 'Prism light trails (0.4s) paint nearby foes', AD: '35% chance for free ammo · steady shots fire golden railgun beams (x2.5 dmg)', BC: 'Each bounce splits off a clone ricochet', BD: 'Standing still: 50% free ammo, fire rate x1.5', CD: 'Damage +35% per bounce, golden sparks' } } });
const BR_KEYS = ['AB', 'AC', 'AD', 'BC', 'BD', 'CD', 'ABC', 'ABD', 'ACD', 'BCD', 'ABCD'];
const BR_NAMES = {
  ko: { base: '🖌️ 견습 붓', jobTw: '⚔️ 아크릴 쌍검붓', jobAr: '🏹 프리즘 붓궁',
    tw: ['✨ 로즈 스파크 폭죽', '🌺 꽃잎 물감 소나기', '🍷 포도빛 로즈 안개', '🌩️ 전격 품은 숲바람', '🔋 감전 포도빛 결계', '🌿 포도바람 잎사귀', '🎆 스파크 꽃잎 폭풍', '☀️ 황혼의 포도빛 폭죽', '🌸 벚꽃 포도바람 소용돌이', '💫 성운 숲바람 결계', '🎨 만화경 5색 아틀리에'],
    ar: ['🌟 유성우 다발 붓궁', '💠 프리즘 연발 붓궁', '🏹 섬광 산탄 붓궁', '☄️ 추적 수정 붓창', '🚀 초고속 호밍 붓살', '⚡ 프리즘 레일애로우', '🌠 성운 관통 유성궁', '🎇 초고속 유성 산탄궁', '💎 무지개 레일 산탄궁', '🔮 천공의 호밍 레일창', '🌟 천우 무지개 붓궁'],
    pdTw: ['로즈 수채화 폭발 시 주변 적 3마리에게 레몬 전격 연쇄 + 물감 파편 비산', '로즈 수채화 폭발 시 전방 부채꼴로 붉은 물방울 4발 추가 비산', '로즈 수채화 폭발 범위 내 모든 적에게 포도빛 입체 둔화 링을 일괄 전염', '휘날리는 나뭇잎 검기마다 주변 적에게 레몬 전격 아크를 지속적으로 방전', '포도빛 둔화 링에 걸린 적에게 전류가 흘러 지속 감전 채색 피해', '숲바람 나뭇잎에 관통된 적들에게 포도빛 입체 둔화 링을 즉시 전염', '전격 나뭇잎 + 로즈 연쇄 폭발 + 사방 번개 파편이 동시에 휘몰아침', '감전 포도빛 링 위에서 로즈 수채화 폭발과 레몬 전격 연쇄가 동시 발동', '로즈 폭발과 나뭇잎이 닿는 모든 적을 포도빛 링으로 묶어 광역 정화', '전격 나뭇잎이 닿는 적마다 감전된 포도빛 둔화 링을 연쇄 전염'],
    pdAr: ['부채꼴 화살들이 각기 다른 적을 향해 유성처럼 휘어지며 동시 추적 (화살 +2발)', '다발 화살 전체가 수정 관통 붓창으로 변해 부채꼴 전체 라인 연속 관통 (관통 +2마리)', '포물선 없이 초고속 직선 화살들이 부채꼴로 일제히 쭉 뻗어 나감 (탄속 +35% · 화살 +1발)', '첫 적을 관통한 수정 화살이 공중에서 방향을 예리하게 꺾어 다음 적을 재추적 (선회력 ×2배)', '포물선 없이 허공을 가로지르며 유도 미사일처럼 예리하게 꺾여 추적 (선회력 +50% · 탄속 +30%)', '일직선상의 적들을 순식간에 다단 관통하며 지나간 경로에 영롱한 프리즘 빛줄기 잔상 생성 (지속 채색)'],
    pdAr3: ['화살 적중·관통 시 반경 52px 분홍 꽃잎 + 시안 수정 파편 서리폭발 · 광역 채색(0.45배) + 2.0초 50% 빙결 둔화', '화살 적중 시 하늘에서 황금 낙뢰가 내리꽂혀 반경 55px 감전 채색(0.55배) + 주변 3마리 번개 연쇄', '적중·소멸 지점에 반경 68px 무지개 소닉붐 대폭발 · 광역 채색(0.65배) + 강한 넉백 + 0.7초 기절', '적중한 적에 50% 빙결 둔화 + 감전 부여 · 타격 지점에 미니 황금 낙뢰와 아이스 프리즘 링'],
    all: '🎨 만화경 5색 아틀리에: 기존 쌍검붓 2자루 유지 + 5자루의 수채화 마법붓이 🔴로즈 강타 → 🟡레몬 전격 → 🟢숲바람 나뭇잎 → 🟣포도빛 둔화 → 🌈무지개 피날레 5패턴을 순환 / 🌟 천우 무지개 붓궁: 5번째 사격마다 조준 지점 반경 130px에 신화 무지개 붓화살 6발이 유성처럼 쏟아져 수채화 꽃밭 생성 · 3.8초마다 신궁이 한 바퀴 회전하며 거대 황금 화살을 충전해 발사, 화면 테두리에서 최대 5번 반사하며 관통' },
  jp: { base: '🖌️ 見習い筆', jobTw: '⚔️ アクリル双剣筆', jobAr: '🏹 プリズム筆弓',
    tw: ['✨ ローズスパーク花火', '🌺 花びら絵の具シャワー', '🍷 ぶどう色ローズ霧', '🌩️ 雷をまとう森の風', '🔋 感電ぶどう色結界', '🌿 ぶどう風の葉', '🎆 スパーク花びら嵐', '☀️ 黄昏のぶどう色花火', '🌸 桜ぶどう風の渦', '💫 星雲の森風結界', '🎨 万華鏡5色アトリエ'],
    ar: ['🌟 流星雨多連筆弓', '💠 プリズム連発筆弓', '🏹 閃光散弾筆弓', '☄️ 追尾水晶筆槍', '🚀 超高速ホーミング筆矢', '⚡ プリズムレールアロー', '🌠 星雲貫通流星弓', '🎇 超高速流星散弾弓', '💎 虹レール散弾弓', '🔮 天空のホーミングレール槍', '🌟 天雨虹色筆弓'],
    pdTw: ['ローズ水彩の爆発時、周囲3体にレモン電撃が連鎖＋絵の具の破片が飛散', 'ローズ水彩の爆発時、前方扇状に赤いしずくを4発追加', 'ローズ水彩の爆発範囲内の全敵にぶどう色の立体減速リングを一括伝染', '舞う木の葉剣気ごとに周囲の敵へレモン電撃アークを継続放電', 'ぶどう色の減速リングに掛かった敵に電流が走り持続感電ダメージ', '森の風の木の葉に貫通された敵へぶどう色の立体減速リングを即伝染', '電撃の木の葉＋ローズ連鎖爆発＋四方の雷の破片が同時に吹き荒れる', '感電ぶどう色リング上でローズ水彩の爆発とレモン電撃の連鎖が同時発動', 'ローズ爆発と木の葉が触れた全敵をぶどう色リングで縛り範囲浄化', '電撃の木の葉が触れた敵ごとに感電ぶどう色減速リングを連鎖伝染'],
    pdAr: ['扇状の矢がそれぞれ別の敵へ流星のように曲がり同時追尾（矢+2本）', '多連矢すべてが水晶貫通筆槍に変わり扇全体で連続貫通（貫通+2体）', '放物線なしの超高速直線矢が扇状に一斉に伸びる（弾速+35%・矢+1本）', '最初の敵を貫通した水晶矢が空中で鋭く曲がり次の敵を再追尾（旋回力×2）', '放物線なしで空を切り、ミサイルのように鋭く曲がり追尾（旋回力+50%・弾速+30%）', '直線上の敵を瞬時に多段貫通し、通った道にプリズムの光の筋を残す（持続塗り）'],
    pdAr3: ['矢が命中・貫通すると半径52pxにピンクの花びら＋シアンの水晶片が爆発・範囲塗り(0.45倍)＋2.0秒50%凍結減速', '矢が命中すると空から金色の落雷・半径55px感電塗り(0.55倍)＋周囲3体に雷が連鎖', '命中・消滅地点に半径68pxの虹のソニックブーム大爆発・範囲塗り(0.65倍)＋強いノックバック＋0.7秒スタン', '命中した敵に50%凍結減速＋感電を付与・着弾点にミニ落雷とアイスプリズムリング'],
    all: '🎨 万華鏡5色アトリエ：双剣筆2本はそのまま＋5本の水彩魔法筆が🔴ローズ強打→🟡レモン電撃→🟢森風の木の葉→🟣ぶどう色減速→🌈虹のフィナーレの5パターンを循環 / 🌟 天雨虹色筆弓：5回目の射撃ごとに照準地点の半径130pxへ神話の虹色筆矢6本が流星のように降り注ぎ水彩の花畑を作る・3.8秒ごとに神弓が一回転して巨大な金色の矢をチャージ発射、画面端で最大5回反射しながら貫通' },
  en: { base: '🖌️ Apprentice Brush', jobTw: '⚔️ Acrylic Twin Brushes', jobAr: '🏹 Prism Brush Bow',
    tw: ['✨ Rose Spark Firework', '🌺 Petal Paint Shower', '🍷 Grape Rose Mist', '🌩️ Spark-Laced Forest Wind', '🔋 Shocking Grape Ward', '🌿 Grape Wind Leaves', '🎆 Spark Petal Storm', '☀️ Twilight Grape Firework', '🌸 Blossom Grape Whirl', '💫 Nebula Forest Ward', '🎨 Kaleidoscope 5-Color Atelier'],
    ar: ['🌟 Meteor Shower Fan Bow', '💠 Prism Volley Bow', '🏹 Flash Shotgun Bow', '☄️ Homing Crystal Lance', '🚀 Hypersonic Homing Arrows', '⚡ Prism Rail Arrow', '🌠 Nebula Piercing Meteor Bow', '🎇 Hypersonic Meteor Shotgun Bow', '💎 Rainbow Rail Shotgun Bow', '🔮 Sky Homing Rail Lance', '🌟 Celestial Rainbow Brush Bow'],
    pdTw: ['Rose burst chains lemon lightning to 3 nearby enemies + scatters paint shards', 'Rose burst adds a forward fan of 4 red droplets', 'Rose burst spreads a grape 3D slow ring to every enemy in range', 'Each fluttering leaf wave keeps discharging lemon arcs at nearby enemies', 'Enemies caught in grape slow rings take continuous shock damage', 'Enemies pierced by forest-wind leaves instantly get a grape slow ring', 'Shock leaves + chained rose bursts + 4-way lightning shards all at once', 'Rose burst and lemon chain lightning trigger together over shocked grape rings', 'Rose bursts and leaves bind every touched enemy in grape rings for AoE purification', 'Every enemy touched by shock leaves chains a shocked grape slow ring onward'],
    pdAr: ['Fan arrows curve like meteors toward different enemies at once (+2 arrows)', 'All fan arrows become crystal lances piercing along the whole fan (pierce +2)', 'No-arc hypersonic arrows shoot out in a fan (speed +35% · +1 arrow)', 'After the first pierce, crystal arrows snap mid-air to re-track the next enemy (turn ×2)', 'Arc-free arrows cross the air and turn sharply like homing missiles (turn +50% · speed +30%)', 'Multi-pierce enemies in a line, leaving a shimmering prism light trail that paints'],
    pdAr3: ['Hits/pierces burst pink petals + cyan crystal shards (r52): AoE paint ×0.45 + 50% freeze slow for 2.0s', 'Hits call a golden lightning bolt from the sky (r55, ×0.55 shock paint) and chain to 3 nearby enemies', 'Hit/expire point erupts in a rainbow sonic boom (r68, ×0.65) with strong knockback + 0.7s stun', 'Hit enemies get 50% freeze slow + shock · mini golden bolt and ice prism ring at the impact'],
    all: '🎨 Kaleidoscope 5-Color Atelier: keeps the 2 twin brushes + 5 watercolor magic brushes cycle 🔴Rose Smash → 🟡Lemon Spark → 🟢Forest Wind → 🟣Grape Slow → 🌈Rainbow Finale / 🌟 Celestial Rainbow Brush Bow: every 5th shot rains 6 mythic rainbow brush arrows within 130px of the aim point, leaving watercolor flower fields · every 3.8s the bow spins once, charges a giant golden arrow and fires it, piercing and ricocheting off the screen edges up to 5 times' }
};
for (const lg of ['ko', 'jp', 'en']) {
  const B = BR_NAMES[lg], J = JOBT[lg];
  J.brBase = B.base; J.jobTw = B.jobTw; J.jobAr = B.jobAr; J.tw = {}; J.ar = {}; J.pd.tw = {}; J.pd.ar = {};
  BR_KEYS.forEach((k, i) => { J.tw[k] = B.tw[i]; J.ar[k] = B.ar[i]; if (i < 6) { J.pd.tw[k] = B.pdTw[i]; J.pd.ar[k] = B.pdAr[i]; } else if (i < 10 && B.pdAr3) J.pd.ar[k] = B.pdAr3[i - 6]; });
  J.evoAllBr = B.all;
}
const JT = () => JOBT[OPT.lang] || JOBT.ko;
const comboPairs = k => { const r = []; for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) r.push(k[i] + k[j]); return r; };
function evoOffer() {   // 2단: Lv.2 이상 2종 / 3단: Lv.3 풀업 3종 / 4단: Lv.3 풀업 4종 조건 달성 시 진화 카드 제시
  if (!S || !S.job) return null;
  const pre = JPRE(), curLen = (S.evo || '').length;
  const lv3 = ['A', 'B', 'C', 'D'].filter(k => (S.up[pre + k] | 0) >= 3);
  const lv2 = ['A', 'B', 'C', 'D'].filter(k => (S.up[pre + k] | 0) >= 2);
  let key = '';
  if (lv3.length === 4 && curLen < 4) key = 'ABCD';
  else if (lv3.length >= 3 && curLen < 3) key = lv3.slice(0, 3).join('');
  else if (lv2.length >= 2 && curLen < 2) key = lv2.slice(0, 2).join('');
  return (key && JT()[pre][key]) ? key : null;
}
function evoCard(key) {
  const pre = JPRE();
  return { id: 'evo', evoKey: key, max: 1, emoji: '✨', get name() { return JT().evoCard + ' ' + JT()[pre][key]; },
    d() { const T_ = JT(), pr = comboPairs(key); if (key.length === 3 && pre === 'ar' && T_.pd.ar[key]) return T_.pd.ar[key]; return key.length === 2 ? T_.pd[pre][key] : key.length === 4 ? ((pre === 'tw' || pre === 'ar') ? T_.evoAllBr : T_.evoAll) : pr.join('·') + ' ' + T_.evoMore; } };
}
/* ---------- 🍀 초심자의 행운: 코믹 슬롯 룰렛 ---------- */
function openBeginnerLuckSlot() {
  const cands = cardPool().filter(u => !u.pre && !u.jobPick && !u.evoKey && u.id !== 'beginnerLuck' && (S.up[u.id] | 0) + 2 <= u.max);
  if (!cands.length) { S.up.beginnerLuck = 1; if (S.pend > 0) openLevelUp(); else backToPlay(); return; }
  shuffle(cands);
  const renderSlot = (rowEl, u, isMid) => {
    const ic9 = upgIconCanvas(u), src = ic9 ? U(ic9) : (u.icon && (u.icon === 'gun' ? U(A.wpn.gun) : U(A.upg[u.icon])));
    const em = u.emoji || upgEmoji(u) || ({ pencil: '✏️', spray: '💨', cotton: '☁️' })[u.id] || '🎁';
    const rawName = String(u.name || u.id).replace(/^\p{Extended_Pictographic}+\s*/u, '');
    const icSz = isMid ? 30 : 22;
    const icHtml = src
      ? `<img src="${src}" style="width:${icSz}px;height:${icSz}px;object-fit:contain;flex-shrink:0">`
      : `<span style="font-size:${isMid ? 22 : 16}px;line-height:1;flex-shrink:0">${em}</span>`;
    rowEl.innerHTML = `<div style="display:inline-flex;align-items:center;justify-content:center;gap:8px;max-width:92%;margin:0 auto">${icHtml}<span style="line-height:1.1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${rawName}</span></div>`;
  };
  const p = panel('🍀 초심자의 행운! (+2Lv)', true, 'bg-bunny');
  const win = el('div', '');
  win.style.cssText = 'position:relative;width:100%;max-width:276px;height:174px;margin:8px auto;border:4px solid #181226;border-radius:16px;background:linear-gradient(180deg,#fff3bf 0%,#fffbe8 28%,#fffbe8 72%,#fff3bf 100%);box-shadow:4px 4px 0 #181226;overflow:hidden;cursor:pointer;touch-action:manipulation;box-sizing:border-box!important;';
  const mid = el('div', '');
  mid.style.cssText = 'position:absolute;left:0;right:0;top:58px;height:58px;border-top:3px solid #ff5ca8;border-bottom:3px solid #ff5ca8;background:rgba(255,92,168,.14);pointer-events:none;box-sizing:border-box;z-index:1;';
  win.appendChild(mid);
  const rows = [0, 1, 2].map(i => {
    const r = el('div', '');
    r.style.cssText = `position:absolute;left:0;right:0;top:${i * 58}px;height:58px;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:${i === 1 ? 18 : 13.5}px;color:#181226;opacity:${i === 1 ? 1 : .38};padding:0 10px;box-sizing:border-box;z-index:2;`;
    win.appendChild(r);
    return r;
  });
  const msg = el('div', '', 'TOUCH! 슬롯을 멈춰요 🎰'); msg.style.cssText = 'text-align:center;font-weight:900;font-size:13px;color:#181226;min-height:36px;margin:4px 0 2px;';
  const btn = el('button', '', '🛑 STOP!'); btn.style.cssText = 'display:block;margin:6px auto 2px;padding:10px 30px;border-radius:14px;border:3px solid #181226;background:#ff5ca8;color:#fff;font-family:inherit;font-weight:900;font-size:18px;box-shadow:3px 3px 0 #181226;cursor:pointer;';
  p.append(win, msg, btn);
  let idx = Math.floor(Math.random() * cands.length), phase = 0, tm = 0, stopReq = false, done = false, spinMs = 0;
  const at = k => cands[((idx + k) % cands.length + cands.length) % cands.length];
  const draw = () => { renderSlot(rows[0], at(-1), false); renderSlot(rows[1], at(0), true); renderSlot(rows[2], at(1), false); };
  const DEC = [90, 130, 190, 270, 380];
  const tick = () => {
    if (!p.isConnected || done) return;
    idx = (idx + 1) % cands.length; draw(); sfx('click');
    if (!stopReq) { spinMs += 55; if (spinMs > 7000) req(); tm = setTimeout(tick, 55); return; }
    if (phase < DEC.length) { tm = setTimeout(tick, DEC[phase++]); return; }
    finish();
  };
  const req = () => { if (stopReq || done) return; stopReq = true; btn.disabled = true; btn.style.opacity = '.5'; msg.textContent = '두근두근... 🥁'; };
  const finish = () => {
    done = true; const u = at(0);
    S.up[u.id] = (S.up[u.id] | 0) + 2;
    if (u.id === 'heart') { S.hpMax = Math.min(7 + atlHpBonus(), 3 + S.up.heart + (S.cafe === 'tea' ? 1 : 0) + atlHpBonus()); S.hp = Math.min(S.hpMax, S.hp + 2); if (S.up.heart - 2 === 0) S.bandCd = 25; }
    sfx('lvl'); vib(40); burst(S.px, S.py, 14, false);
    const nm = String(u.name || u.id), lv = S.up[u.id];
    rows[1].style.color = '#d6246e'; win.style.background = '#fff3a8';
    msg.innerHTML = `🎉 대박! <b>${nm}</b><br>Lv.${lv - 2} → Lv.${lv} 로 껑충!`;
    btn.disabled = false; btn.style.opacity = '1'; btn.textContent = '✨ 받기 완료!'; btn.style.background = '#35c27a';
    const doneAll = () => {
      sfx('pick'); closePop(); showPlaceBanner(`🍀 ${nm} +2Lv!`);
      if (S.pend > 0) openLevelUp(); else backToPlay();
    };
    btn.onclick = doneAll;
    win.onclick = doneAll;
  };
  win.onclick = req; btn.onclick = req;
  draw(); openPop(p); tm = setTimeout(tick, 55);
}

function openGambleRouletteSlot() {
  const cands = cardPool().filter(u => !u.pre && !u.jobPick && !u.evoKey && u.id !== 'beginnerLuck' && u.id !== 'gambleRoulette' && u.id !== 'crossUpgrade' && (S.up[u.id] | 0) < u.max);
  if (!cands.length) { if (S.pend > 0) openLevelUp(); else backToPlay(); return; }
  shuffle(cands);

  const usedCnt = S.up.gambleRoulette | 0;
  const maxTier = usedCnt >= 7 ? 5 : usedCnt >= 4 ? 4 : 3;
  const BONUS_REEL = maxTier === 5 ? new Array(0, 1, 2, 3, 4, 5, 1, 2) : maxTier === 4 ? new Array(0, 1, 2, 3, 4, 1, 2, 0) : new Array(0, 1, 2, 1, 0, 3, 1, 2);
  const pickBonus = () => {
    const r = Math.random();
    if (r < 0.25) return 0;
    if (r < 0.60) return 1;
    if (r < 0.85) return 2;
    return maxTier === 5 ? pick(new Array(3, 4, 5)) : maxTier === 4 ? pick(new Array(3, 4)) : 3;
  };
  const targetBonus = pickBonus();

  const renderLeft = (rowEl, u, isMid) => {
    const ic9 = upgIconCanvas(u), src = ic9 ? U(ic9) : (u.icon && (u.icon === 'gun' ? U(A.wpn.gun) : U(A.upg[u.icon])));
    const em = u.emoji || upgEmoji(u) || ({ pencil: '✏️', spray: '💨', cotton: '☁️' })[u.id] || '🎁';
    const rawName = String(u.name || u.id).replace(/^\p{Extended_Pictographic}+\s*/u, '');
    const icSz = isMid ? 26 : 19;
    const icHtml = src ? `<img src="${src}" style="width:${icSz}px;height:${icSz}px;object-fit:contain;flex-shrink:0">` : `<span style="font-size:${isMid ? 20 : 15}px;line-height:1;flex-shrink:0">${em}</span>`;
    rowEl.innerHTML = `<div style="display:inline-flex;align-items:center;justify-content:center;gap:6px;max-width:95%">${icHtml}<span style="line-height:1.1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${rawName}</span></div>`;
  };
  const renderRight = (rowEl, val, isMid) => {
    const col = val === 0 ? '#64748b' : val >= 5 ? '#9c36b5' : val >= 3 ? '#e03131' : val === 2 ? '#e67700' : '#2b8a3e';
    const tag = val === 0 ? '💨 +0 (실패)' : val >= 5 ? '👑 +5 MAX!' : val === 4 ? '💎 +4 Lv!' : val === 3 ? '🔥 +3 Lv!' : `+${val} Lv`;
    rowEl.innerHTML = `<b style="color:${col};font-size:${isMid ? 15.5 : 12}px;white-space:nowrap">${tag}</b>`;
  };

  const p = panel(`🎰 무지개 모험 룰렛 (${usedCnt}/10회 · 최대 +${maxTier}Lv)`, true, 'bg-battle');
  const win = el('div', '');
  win.style.cssText = 'position:relative;width:100%;max-width:296px;height:174px;margin:8px auto;border:4px solid #181226;border-radius:16px;background:linear-gradient(180deg,#e7f5ff 0%,#fffbe8 28%,#fffbe8 72%,#e7f5ff 100%);box-shadow:4px 4px 0 #181226;overflow:hidden;cursor:pointer;touch-action:manipulation;box-sizing:border-box!important;';
  const mid = el('div', '');
  mid.style.cssText = 'position:absolute;left:0;right:0;top:58px;height:58px;border-top:3px solid #ff5ca8;border-bottom:3px solid #ff5ca8;background:rgba(255,92,168,.14);pointer-events:none;box-sizing:border-box;z-index:1;';
  const divLine = el('div', '');
  divLine.style.cssText = 'position:absolute;left:64%;top:0;bottom:0;width:2px;background:rgba(24,18,38,.2);pointer-events:none;z-index:1;';
  win.append(mid, divLine);

  const rows = [0, 1, 2].map(i => {
    const r = el('div', '');
    r.style.cssText = `position:absolute;left:0;right:0;top:${i * 58}px;height:58px;display:flex;align-items:center;font-weight:900;font-size:${i === 1 ? 15 : 12}px;color:#181226;opacity:${i === 1 ? 1 : .36};box-sizing:border-box;z-index:2;`;
    const lBox = el('div', ''); lBox.style.cssText = 'width:64%;padding:0 6px;box-sizing:border-box;display:flex;align-items:center;justify-content:center;overflow:hidden;';
    const rBox = el('div', ''); rBox.style.cssText = 'width:36%;padding:0 4px;box-sizing:border-box;display:flex;align-items:center;justify-content:center;';
    r.append(lBox, rBox);
    win.appendChild(r);
    return { lBox, rBox };
  });

  const msg = el('div', '', 'TOUCH! 행운과 실패의 룰렛을 멈춰요 🎰');
  msg.style.cssText = 'text-align:center;font-weight:900;font-size:12.5px;color:#181226;min-height:36px;margin:4px 0 2px;';
  const btn = el('button', '', '🛑 STOP!');
  btn.style.cssText = 'display:block;margin:6px auto 2px;padding:10px 30px;border-radius:14px;border:3px solid #181226;background:#ff5ca8;color:#fff;font-family:inherit;font-weight:900;font-size:18px;box-shadow:3px 3px 0 #181226;cursor:pointer;';
  p.append(win, msg, btn);

  let idx = Math.floor(Math.random() * cands.length);
  let rIdx = Math.floor(Math.random() * BONUS_REEL.length);
  let phase = 0, tm = 0, stopReq = false, done = false, spinMs = 0;
  const atL = k => cands[((idx + k) % cands.length + cands.length) % cands.length];
  const atR = k => BONUS_REEL[((rIdx + k) % BONUS_REEL.length + BONUS_REEL.length) % BONUS_REEL.length];

  const draw = () => {
    for (let i = 0; i < 3; i++) {
      renderLeft(rows[i].lBox, atL(i - 1), i === 1);
      renderRight(rows[i].rBox, atR(i - 1), i === 1);
    }
  };
  const DEC = new Array(90, 130, 190, 270, 380);
  const tick = () => {
    if (!p.isConnected || done) return;
    idx = (idx + 1) % cands.length;
    if (!stopReq || phase < DEC.length - 1) {
      rIdx = (rIdx + 1) % BONUS_REEL.length;
    } else {
      const match = BONUS_REEL.indexOf(targetBonus);
      if (match >= 0) rIdx = match;
    }
    draw(); sfx('click');
    if (!stopReq) { spinMs += 55; if (spinMs > 7000) req(); tm = setTimeout(tick, 55); return; }
    if (phase < DEC.length) { tm = setTimeout(tick, DEC[phase++]); return; }
    finish();
  };
  const req = () => { if (stopReq || done) return; stopReq = true; btn.disabled = true; btn.style.opacity = '.5'; msg.textContent = '결과는 과연...?! 🥁'; };
  const finish = () => {
    done = true;
    const u = atL(0), gain = atR(0);
    const oldLv = S.up[u.id] | 0;
    const newLv = Math.min(u.max, oldLv + gain);
    const actualGain = newLv - oldLv;
    S.up[u.id] = newLv;
    if (u.id === 'heart' && actualGain > 0) {
      S.hpMax = Math.min(7 + atlHpBonus(), 3 + S.up.heart + (S.cafe === 'tea' ? 1 : 0) + atlHpBonus());
      S.hp = Math.min(S.hpMax, S.hp + actualGain);
      if (oldLv === 0) S.bandCd = 25;
    }
    const nm = String(u.name || u.id);
    if (actualGain === 0) {
      sfx('hurt'); vib(30);
      win.style.background = '#e2e8f0';
      msg.innerHTML = `💨 앗, 꽝! <b>${nm}</b> (+0Lv)<br>다음 기회를 노려봐요!`;
      btn.style.background = '#64748b';
      btn.textContent = '😢 아쉽지만 확인';
    } else {
      sfx('lvl'); vib(actualGain >= 3 ? [30, 30, 60] : 35); burst(S.px, S.py, 10 + actualGain * 4, false);
      win.style.background = actualGain >= 3 ? '#ffe3e3' : '#fff3a8';
      msg.innerHTML = `${actualGain >= 3 ? '🔥 초대박!' : '🎉 당첨!'} <b>${nm}</b><br>Lv.${oldLv} → Lv.${newLv} (+${actualGain}Lv)!`;
      btn.style.background = '#35c27a';
      btn.textContent = '✨ 받기 완료!';
    }
    btn.disabled = false; btn.style.opacity = '1';
    const doneAll = () => {
      sfx('pick'); closePop();
      showPlaceBanner(actualGain === 0 ? `💨 룰렛 실패 (+0Lv)` : `🎰 ${nm} +${actualGain}Lv!`);
      if (S.pend > 0) openLevelUp(); else backToPlay();
    };
    btn.onclick = doneAll;
    win.onclick = doneAll;
  };
  win.onclick = req; btn.onclick = req;
  draw(); openPop(p); tm = setTimeout(tick, 55);
}
function openCrossSkillPicker() {
  const isSg = S.job === 'shotgun';
  const ids = isSg ? ['rfRate', 'rfSpeed', 'rfTurn', 'rfRange'] : ['sgKnock', 'sgCount', 'sgReload', 'sgRange'];
  const p = panel(isSg ? '🌟 특수업그레이드! (라이플 강화 선택)' : '🌟 특수업그레이드! (산탄 강화 선택)', true, 'bg-battle');
  p.style.cssText += 'width:338px!important;padding:16px 12px 14px!important;';
  const sub = el('div', '', '1개를 선택하면 Lv.1 획득 후 이번 스테이지에서 계속 강화할 수 있어요!');
  sub.style.cssText = 'font-size:10.5px;font-weight:bold;color:#181226;margin-bottom:8px;word-break:keep-all;';
  p.appendChild(sub);

  ids.forEach(cid => {
    const u = UPG.find(x => x.id === cid); if (!u) return;
    const card = el('div', 'card');
    card.style.cssText = 'display:flex;align-items:center;gap:8px;padding:8px 10px;margin-bottom:6px;cursor:pointer;text-align:left;';
    const ic9 = upgIconCanvas(u), src = ic9 ? U(ic9) : '';
    const icHtml = src ? `<img src="${src}" style="width:32px;height:32px;object-fit:contain;flex-shrink:0">` : `<span style="font-size:22px">${u.emoji || '✨'}</span>`;
    card.innerHTML = `${icHtml}<div style="flex:1;min-width:0"><div style="font-size:12px;font-weight:bold;color:#c23b75">${u.name} <span style="color:#181226;font-size:10px">(Lv.1 ~ 4)</span></div><div style="font-size:9.5px;color:#3d2817;line-height:1.25;word-break:keep-all">${u.d(0)}</div></div>`;
    card.onclick = () => {
      sfx('lvl'); vib(35);
      S.crossSkill = cid;
      S.up[cid] = 1;
      closePop();
      showPlaceBanner(`🌟 ${u.name} 해금!`);
      if (S.pend > 0) openLevelUp(); else backToPlay();
    };
    p.appendChild(card);
  });
  openPop(p);
}
function applyEvo(key) {   // 플레이어가 직접 선택해야 진화
  S.evo = key; S.pend--; closePop();
  S.bomb = .9; S.flash = .45; S.shake = .25; sfx('rescue');
  for (let i = 0; i < 7; i++) S.ps.push({ x: S.px, y: S.py, vx: 0, vy: 0, l: .5 + i * .08, m: .5 + i * .08, c: RAINBOW[i], s: 50 + i * 24, k: 'ring' });
  burst(S.px, S.py, 30, true);
  showPlaceBanner('✨ ' + weaponTitle());
  if (S._sw) { swapWpn(); S._sw = false; }
  else if (key === 'ABCD' && S.mode === 'endless' && !S.dualWpn) {   /* ✨ 첫 주무기 ABCD 궁극 합체 → 반대 계열 무기 봉인 해제 */
    S.dualWpn = true; S.mainWpn2 = S.mainWpn === 'gun' ? 'brush' : 'gun'; S.job2 = ''; S.evo2 = '';
    if (S.mainWpn2 === 'gun') { S.ammo = null; S.reload = 0; }
    S.bomb = 1.1; S.flash = .5; sfx('rescue'); setTimeout(() => showPlaceBanner('✨ 반대 계열 무기 봉인 해제!'), 900);
  }
  if (S.pend > 0) openLevelUp(); else backToPlay();
}
function weaponTitle() {   // 직접 선택해 진화한 S.evo 만 합체 무기명으로 표시 (자동 합체 없음)
  const T_ = JT(); if (!S || !S.job) return isBrushRun() ? T_.brBase : T_.base;
  const pre = JPRE();
  return (S.evo && T_[pre][S.evo]) || ({ shotgun: T_.jobS, rifle: T_.jobR, twin: T_.jobTw, arrow: T_.jobAr })[S.job];
}

const BR_PART_ICON = { twA: 'brush_red', twB: 'brush_yellow', twC: 'brush_green', twD: 'brush_purple' };
/* 코믹 아이콘 시트(3행x5열) 1:1 매핑: 시트 파일이 없으면 null → 기존 아이콘/이모지로 폴백 */
const IC1_MAP = { cotton: 0, heart: 1, boots: 2, magnet: 3, sun: 4, music: 5, expUp: 6, earlyMag: 7, flashlight: 8, palette: 9, macaron: 10, cape: 11, jobTwin: 12, jobArrow: 13, infDmg: 14, infFire: 14, infBless: 14 };
const IC2_MAP = { sgA: 0, sgB: 1, sgC: 2, sgD: 3, rfA: 4, rfC: 5, rfD: 6, arA: 7, arB: 8, arC: 9, arD: 10, twA: 11, twC: 12, twD: 13 };
const IC3_MAP = { preReload: 0, preFire: 1, preBrushDmg: 2, preBrushSpd: 3, jobShotgun: 4, jobRifle: 5, sgKnock: 6, sgCount: 7, sgReload: 8, rfTurn: 9, rfB: 10, twCombo: 11, twSize: 12, twRange: 13, sgRange: 13, rfRange: 13, arRange: 13, arCrit: 14 };
const UPI_FALLBACK = { rfB: 'up_tank', sgCount: 'up_multishot', sgKnock: 'up_damage', twSize: 'up_damage', arCrit: 'up_damage', preBrushDmg: 'up_damage',
  sgReload: 'up_reload_aim', rfTurn: 'up_reload_aim', preReload: 'up_reload_aim',
  rfRate: 'up_firerate', twRate: 'up_firerate', twCombo: 'up_firerate', arRate: 'up_firerate', preFire: 'up_firerate', preBrushSpd: 'up_firerate',
  sgRange: 'up_speed', rfRange: 'up_speed', rfSpeed: 'up_damage', twRange: 'up_speed', arRange: 'up_speed', arSpeed: 'up_damage' };
const upgIconCanvas = u => {
  const id = u.id, pick = (arr, i) => (arr && arr[i]) || null;
  const comic = pick(A.comicIc3, IC3_MAP[id]) || (u.evoKey ? pick(A.comicIc2, 14) : null) || pick(A.comicIc2, IC2_MAP[id]) || pick(A.comicIc1, IC1_MAP[id]);
  if (comic) return comic;
  if (BR_PART_ICON[id] && A.wpn[BR_PART_ICON[id]]) return A.wpn[BR_PART_ICON[id]];
  if (UPI_FALLBACK[id] && A.upi[UPI_FALLBACK[id]]) return A.upi[UPI_FALLBACK[id]];
  if ((id === 'jobShotgun' || id === 'jobRifle') && (A.part[id === 'jobShotgun' ? 'shotgun' : 'rifle'] || A.wpn.gun)) return A.part[id === 'jobShotgun' ? 'shotgun' : 'rifle'] || A.wpn.gun;
  return A.upi[UPI[id]] || (u.part && (A.upi[ATL_PARTS[id].up] || A.part[id])) || null;
};
const upgEmoji = u => u.emoji || (u.part ? ATL_PARTS[u.id].emoji : u.id === 'tank' ? '🪣' : u.id === 'reloadaim' ? '🔁' : '');

/* ---- 전투: 파츠/탄창 스탯 ---- */
function atlStat() {   // 주무기 계열은 레벨업 전직 트리(S.job) 기준 · 공방 영구 패시브(탄창·펌프·그립·스프링·신발)는 그대로
  return { sg: gJ() === 'shotgun' ? 1 : 0, rf: gJ() === 'rifle' ? 1 : 0, gr: 0, xl: atlLv('tankxl'), bb: 0, boot: atlLv('sponge'),
    pump: atlLv('pump'), grip: atlLv('grip'), spring: atlLv('reload') };
}
function atlAmmoMax() { const a = atlStat(); return 6 + (gJ() === 'rifle' ? 4 : 0) + 6 * a.xl + 3 * S.up.tank + (gJ() === 'rifle' && S.up.rfB ? 10 * S.up.rfB : 0) + (gJ() === 'rifle' && (S.up.rfD | 0) > 0 ? 2 * (S.up.rfD | 0) : 0); }
// 자동 사격: 선회 → 조준각 일치 → 발사(탄창 소모) → 탄창이 비면 재장전

/* ================================================================
 * 🖌️ 대왕 붓 — 두 번째 주무기 (기본 견습 붓 → 전직 ① 부유하는 쌍붓 / ② 무지개 붓활)
 * ================================================================ */
const BR_TIP = -Math.PI / 2;   // brush1~4.png 는 손잡이 6시 · 붓솔 12시 (위쪽)를 향함
const BR_COL = ['#ff6b6b', '#ffd43b', '#69db7c', '#4dabf7', '#b197fc'];   // 빨·노·초·파·보
const brEase = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
const brAng = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
const brEv = (x, y) => { const ev = (bJ() === 'twin' || bJ() === 'arrow') ? (bE() || '') : ''; return ev.includes(x) && ev.includes(y); };
const brFull = () => (bJ() === 'twin' || bJ() === 'arrow') && (bE() || '') === 'ABCD';
const brCrit = (extra = 0) => Math.random() * 100 < ((TUNE.critRate || 0) + 3 * atlP('luck') + (S.cafe === 'cake' ? 10 : 0) + (S.moving ? 5 * (S.up.boots | 0) : 0) + extra);
function brDmg() { return Math.max(.1, stat().dmg * (1 + .15 * (S.up.preBrushDmg | 0))); }
function brSplash(x, y, n, spd = 90) {   // 동글동글 물감 방울 + 바닥 얼룩
  for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(30, spd); S.ps.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 25, l: rnd(.35, .6), m: .6, c: pick(PASTEL), s: rnd(3, 5), k: 'drop', g: 220 }); }
}
function brKillEbu(x, y, rad) {   // 휘두르는 궤적에 닿은 적 어둠 투사체 → 파스텔 물방울로 정화
  const L = S.ebu; if (!L.length) return;
  for (const q of L) if (q.l > 0 && Math.hypot(q.x - x, q.y - y) < rad + q.r) { q.l = 0; brSplash(q.x, q.y, 6, 110); S.ps.push({ x: q.x, y: q.y, vx: 0, vy: 0, l: .25, m: .25, c: '#fff', s: 16, k: 'ring' }); }
}
/* ---------- 쌍붓: 포즈 (tbEase/tbPose 곡선: 0~.12 돌진 · .12~.44 베기 · .44~1 복귀 — 직전 위치에서 이어짐) ---------- */
const brN = () => bJ() === 'twin' ? 2 : 1;
const brSc = () => 1 + .18 * (S.up.twSize | 0);   /* 쌍붓 거대화: 이미지 크기 + 찌르기 타격 폭 */
function brFacing() {
  return S.moving ? S.mvAng : (S.face * Math.PI / 4);
}
function brHome(i, n, c) {
  const bob = Math.sin(T * 2.4 + i * 1.7) * 3.2;
  const vx = (S && S.pvx) || 0, vy = (S && S.pvy) || 0;
  if (n === 5) { const a = T * 3.2 + i * TAU / 5; return { x: c.x + Math.cos(a) * 44, y: c.y - 16 + Math.sin(a) * 28, tip: -Math.PI / 2 + Math.cos(a) * 0.18, front: Math.sin(a) > 0 }; }
  const fa = brFacing(), back = fa + Math.PI, perp = fa + Math.PI / 2;
  const side = n === 1 ? 0 : (i ? 1 : -1);
  // 이동 시 공기 저항으로 한 박자 늦게 끌려오는 관성 오프셋 + 붓 중심축 좌우 살랑거림
  const dragX = clamp(-vx * 0.085, -14, 14), dragY = clamp(-vy * 0.065, -10, 10);
  const bx = c.x + Math.cos(back) * 18 + Math.cos(perp) * side * 14 + dragX;
  const by = c.y - 26 + Math.sin(back) * 12 + Math.sin(perp) * side * 8 + bob + dragY;
  const sway = Math.sin(T * 2.6 + i * 2.1) * 0.14 + clamp(vx * 0.0018, -0.24, 0.24);
  const inFront = Math.sin(fa) < -0.25;
  return { x: bx, y: by, tip: -Math.PI / 2 + side * 0.18 + sway, front: inFront };
}
function brSE(an, i, n, c) {
  const R = an.R, L = an.L, rho = Math.max(12, R - L / 2), a = an.a, side = n === 1 ? (an.alt ? 1 : -1) : (i % 2 ? 1 : -1);
  const at = (th, rr = rho) => ({ x: c.x + Math.cos(th) * rr, y: c.y + Math.sin(th) * rr, tip: th });
  if (an.k === 'D') { const ps = f => ({ x: c.x + Math.cos(a) * f - Math.sin(a) * .1 * R * side, y: c.y + Math.sin(a) * f + Math.cos(a) * .1 * R * side, tip: a }); return { s: ps(R * .25), e: ps(rho), line: [R * .25, rho], at: u => ps(R * .25 + (rho - R * .25) * brEase(u)) }; }
  if (an.k === 'B') { const t0 = n === 5 ? a + i * TAU / 5 : a + (side > 0 ? Math.PI : 0), t1 = t0 + TAU * an.reps; return { s: at(t0), e: at(t1), arc: [t0, t1], rho, at: u => at(t0 + (t1 - t0) * brEase(u)) }; }
  let t0, t1;
  if (n === 1) [t0, t1] = an.alt ? [a - .9, a + .9] : [a + .9, a - .9];
  else if (n === 5) { const off = (i - 2) * .5; [t0, t1] = [a + off + .55, a + off - .55]; }
  else [t0, t1] = side < 0 ? [a - .8, a + .8] : [a + .8, a - .8];
  const r = an.reps;
  return { s: at(t0), e: at(t1), arc: [t0, t1], rho, at: u => { const x = u * r, ph = x >= r ? 1 : x - Math.floor(x); return at(t0 + (t1 - t0) * brEase(ph)); } };
}
function brPoseFn(an, i, n, c, home, from) {
  const se = brSE(an, i, n, c), mix = (A, B, k) => ({ x: A.x + (B.x - A.x) * k, y: A.y + (B.y - A.y) * k, tip: brAng(A.tip, B.tip, k) });
  const off = (an.stagger && i > 0) ? (an.stagger * i) : 0;
  return uu => {
    const u = Math.max(0, uu - off);
    if (u <= 0) return from || home;
    if (u < .12) return mix(from || home, se.s, brEase(u / .12));
    if (u < .44) return se.at((u - .12) / .32);
    return mix(se.e, home, brEase(Math.min(1, (u - .44) / .56)));
  };
}
function brReach() { const U = S.up; return 148 * (1 + .15 * (U.twRange | 0)) * (1 + .08 * (U.twRate | 0)) * (TUNE.rangeMul || 1); }
function brNextKind() {
  const U = S.up, b = S.br, st = ++b.step; if (bJ() !== 'twin') return 'N';
  const cdC = brEv('C', 'D') ? 4 : 5;
  if ((U.twD | 0) > 0 && st % 6 === 0) return 'D';
  if ((U.twC | 0) > 0 && st % cdC === 0) return 'C';
  if ((U.twB | 0) > 0 && st % 4 === 0) return 'B';
  if ((U.twA | 0) > 0 && st % 3 === 0) return 'A';
  return 'N';
}
function brStart(kind) {
  const s = S, b = s.br, U = s.up, n = brN(), sc = brSc(), maxR = brReach();
  const tg = nearest(maxR + 30) || s.target; // 최대 사거리 내에서 가장 근접한 적 우선 포착
  const a = tg ? Math.atan2(tg.y - s.py, tg.x - s.px) : s.aim;
  const distToTg = tg ? Math.hypot(tg.x - s.px, tg.y - s.py) : maxR * 0.7;
  const R = (kind === 'B') ? maxR : clamp(distToTg + (tg ? tg.r : 12) + 10, 48, maxR), L = 82 * sc;
  let reps = 1, dur = .46, mult = 1, stun = 0, lvl = 1;
  if (kind === 'A') { reps = 2; dur = .72; mult = 1.3; lvl = U.twA | 0; stun = .8 + .2 * lvl; }
  else if (kind === 'B') { reps = brEv('B', 'C') ? 2 : 1; dur = .6 * reps; mult = 1.1; lvl = U.twB | 0; if (brEv('A', 'B')) stun = .8; }
  else if (kind === 'C') { reps = brEv('A', 'C') ? 6 : 4; dur = .22 * reps + .1; mult = brEv('C', 'D') ? 1.2 : .8; lvl = U.twC | 0; if (brEv('A', 'C')) stun = .3; }
  else if (kind === 'D') { dur = .4; mult = 1.7; lvl = U.twD | 0; }
  if (kind !== 'N') mult *= 1 + .25 * (lvl - 1) * (kind === 'C' && brEv('C', 'D') ? 1.2 : 1);
  if (n === 5) { mult *= .72; if (kind === 'N') dur = .52; }
  if (n === 2) mult *= 0.85;
  // 쌍붓(n===2) 일반 콤보(N) 또는 대쉬(D)일 때 두 번째 붓이 0.28 주기 뒤에 엇박자로 연속 공격!
  const stagger = (n === 2 && (kind === 'N' || kind === 'D')) ? 0.28 : 0;
  if (stagger > 0) dur += 0.14;
  const an = { k: kind, a, R, L, t: 0, dur, reps, mult, stun, stagger, alt: (b.step % 2) === 0, hit: new Map(), n, sc, dashed: 0, ho: b.bp ? b.bp.map(q => q && { ...q }) : null };
  b.an = an; b.la = an;
  const c = { x: s.px, y: s.py };
  for (let i = 0; i < n; i++) {
    const se = brSE(an, i, n, c);
    const delayT = stagger * i * dur;
    b.slashes.push({ x: s.px, y: s.py, arc: se.arc, rho: se.rho, line: se.line, a, t0: b.t + delayT, dur: dur - delayT, life: dur + .55, sc, seed: rnd(0, 9), col: i, k: kind, n, rainbow: kind === 'C' || n === 5 });
  }
  if (b.slashes.length > 24) b.slashes.splice(0, b.slashes.length - 24);
  sfx('shoot'); setTimeout(() => sfx('hit'), 60);
  if (stagger > 0) setTimeout(() => { if (S && state === 'play') { sfx('shoot'); setTimeout(() => sfx('hit'), 55); } }, Math.round(stagger * dur * 1000));
  if (kind === 'D') { an.dash = { left: brEv('B', 'D') ? 110 : 55, ang: a }; s.inv = Math.max(s.inv || 0, .15); }
}
function brHitEnemy(e, an, mult, x, y) {
  const s = S, U = s.up, maxR = Math.max(60, brReach());
  const hitDist = Math.max(0, Math.hypot(e.x - s.px, e.y - s.py) - e.r * 0.5);
  const distRatio = clamp((hitDist - 40) / Math.max(20, maxR - 40), 0, 1);
  const distMul = 1.5 - 1.0 * distRatio; // 초근접(40px 이하) 150% ~ 최대 사거리 끝 50%
  const dmg = brDmg() * 2.2 * mult * an.mult * distMul, crit = brCrit(3 * (U.twRange | 0) + 4 * (U.twB | 0));
  paintE(e, crit ? dmg * 2 : dmg);
  if (crit) { burst(e.x, e.y, 8, true); addSplat(e.x, e.y, 18, 2); }
  const dx = e.x - s.px, dy = e.y - s.py, d = Math.hypot(dx, dy) || 1, kn = 200 * (1 + .35 * (U.twKnock | 0)) * (1 + .12 * (U.twSize | 0)) * (an.k === 'D' ? 1.3 : 1);
  if (!e.boss) { e.kx += dx / d * kn; e.ky += dy / d * kn; }
  if (an.stun && !e.boss) e.stunT = Math.max(e.stunT || 0, an.stun);
  brSplash(x, y, 4, 100); addSplat(x, y, 10, 1);
  if (S.t - (e.dbAt || -9) > .1) { e.dbAt = S.t; spawnHitDebris(e, x, y); }
  sfx('hit');
}
function brSwingHit(an, c, fns, n) {
  const rawU = an.t / an.dur;
  for (let i = 0; i < n; i++) {
    const off = (an.stagger && i > 0) ? (an.stagger * i) : 0;
    const u = rawU - off;
    if (u < .12 || u > .44) continue;
    const rep = an.reps > 1 ? Math.min(an.reps - 1, Math.floor((u - .12) / .32 * an.reps)) : 0;
    const hitKey = an.stagger ? (i * 10 + rep) : rep; // 엇박자 쌍붓일 때는 왼붓(1타)·오른붓(2타) 각각 다단히트 판정!
    const P = fns[i](rawU); if (!P) continue;
    const hl = an.L / 2, ex = Math.cos(P.tip) * hl, ey = Math.sin(P.tip) * hl, hw = 15 * an.sc;
    if (Math.random() < .55) S.ps.push({ x: P.x + ex, y: P.y + ey, vx: Math.cos(P.tip) * rnd(20, 80) + rnd(-20, 20), vy: Math.sin(P.tip) * rnd(20, 80) + rnd(-30, 0), l: rnd(.3, .5), m: .5, c: pick(PASTEL), s: rnd(2.5, 4.5), k: 'drop', g: 200 });
    brKillEbu(P.x, P.y, hl + hw * .6); brKillEbu(P.x + ex, P.y + ey, hw);
    for (const e of S.en) {
      if (e.dead) continue;
      if (an.hit.get(e) === hitKey) continue;
      let hit = false;
      for (const f of [-1, -.5, 0, .5, 1]) { const px = P.x + ex * f, py = P.y + ey * f; if (Math.hypot(e.x - px, e.y - py) < e.r + hw) { hit = true; break; } }
      if (!hit && an.k === 'B' && Math.hypot(e.x - c.x, e.y - c.y) < an.R * .8 + e.r) hit = true;
      if (hit) { an.hit.set(e, hitKey); brHitEnemy(e, an, 1, e.x, e.y); }
    }
  }
}
/* ---------- 부유하는 쌍붓: 교차 찌르기 (카르마 성검 폼 s.kSwd 이식 · out → hold → back) ---------- */
/* ---------- 부유하는 쌍붓: 번갈아 찌르기 (카르마 성검 폼 s.kSwd 이식 · out → hold → back) + 4대 특수 파츠 ---------- */
const BR_SLOW = [.35, .5, .65];
function brZig(x0, y0, x1, y1) {   /* 🟡 리얼 불규칙 분기 번개 아크 (재귀 분기 + 잔가지 전격) */
  const b = S.br;
  const mkArc = (ax, ay, bx, by, disp, depth) => {
    const pts = [{ x: ax, y: ay }, { x: bx, y: by }];
    for (let d = 0; d < depth; d++) {
      const next = [pts[0]];
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i], p1 = pts[i + 1];
        const mx = (p0.x + p1.x) * 0.5, my = (p0.y + p1.y) * 0.5;
        const ang = Math.atan2(p1.y - p0.y, p1.x - p0.x) + Math.PI / 2;
        const off = rnd(-disp, disp) * Math.pow(0.55, d);
        next.push({ x: mx + Math.cos(ang) * off, y: my + Math.sin(ang) * off }, p1);
      }
      pts.splice(0, pts.length, ...next);
    }
    return pts;
  };
  const mainPts = mkArc(x0, y0, x1, y1, 18, 3);
  const branches = [];
  for (let k = 1; k < mainPts.length - 1; k++) {
    if (Math.random() < 0.38) {
      const p = mainPts[k];
      const ba = Math.atan2(y1 - y0, x1 - x0) + rnd(-1.1, 1.1);
      const bl = rnd(14, 28);
      branches.push(mkArc(p.x, p.y, p.x + Math.cos(ba) * bl, p.y + Math.sin(ba) * bl, 7, 2));
    }
  }
  b.zz.push({ pts: mainPts, branches, t: .22, life: .22 });
  if (b.zz.length > 45) b.zz.shift();
}
function brPzSeg(q, x, y) {
  const vx = q.x1 - q.x0, vy = q.y1 - q.y0, L2 = vx * vx + vy * vy || 1, k = clamp(((x - q.x0) * vx + (y - q.y0) * vy) / L2, 0, 1);
  return Math.hypot(x - (q.x0 + vx * k), y - (q.y0 + vy * k));
}
function brPzAt() { return null; }
function brPz() { }
function brJellyCoat(centerE, lv, x, y) {   /* 🟣 보라 젤리 코팅: 적 몸에 달라붙어 극심한 둔화 + 레벨당 주변 적 전염 */
  const slowRates = [0.50, 0.65, 0.80];
  const slowVal = slowRates[clamp(lv - 1, 0, 2)];
  const spreadR = lv === 1 ? 0 : (lv === 2 ? 58 : 86);
  const applyJelly = target => {
    if (!target || target.dead || target.bonus) return;
    target.jellyT = 3.0;
    target.jellySlow = slowVal;
    target.jellySeed = rnd(0, 10);
    target.slowT = Math.max(target.slowT || 0, 3.0);
    target.slowMul = Math.min(target.slowMul || 1, 1 - slowVal);
    for (let k = 0; k < 5; k++) {
      S.ps.push({ x: target.x + rnd(-10, 10), y: target.y + rnd(-10, 10), vx: rnd(-28, 28), vy: rnd(-35, -8), l: .38, m: .38, c: k % 2 ? '#b197fc' : '#d0bfff', s: rnd(3, 5), k: 'drop', g: 140 });
    }
  };
  if (centerE) applyJelly(centerE);
  if (spreadR > 0) {
    for (const o of S.en) {
      if (o !== centerE && !o.dead && !o.bonus && Math.hypot(o.x - x, o.y - y) < spreadR + o.r) applyJelly(o);
    }
  }
}
function brChain(x, y, from, cnt, via) {
  const list = S.en.filter(e => !e.dead && !e.bonus && e !== from && Math.hypot(e.x - x, e.y - y) < 145 * (1 + .15 * (S.up.twB | 0))).sort((p, q) => Math.hypot(p.x - x, p.y - y) - Math.hypot(q.x - x, q.y - y)).slice(0, cnt);
  for (const e of list) { brZig(x, y, e.x, e.y); brZigHit(e, 1, via); }
  return list.length;
}
function brZigLine(x, y, a, len) {
  const x1 = x + Math.cos(a) * len, y1 = y + Math.sin(a) * len; brZig(x, y, x1, y1);
  for (const e of S.en) if (!e.dead && !e.bonus && brPzSeg({ x0: x, y0: y, x1, y1 }, e.x, e.y) < 20 + e.r) brZigHit(e, .8, 'line');
}
function brZigHit(e, k = 1, via = '') {
  if (e.dead) return;
  paintE(e, brDmg() * .8 * k);
  for (let i = 0; i < 3; i++) S.ps.push({ x: e.x, y: e.y - 4, vx: rnd(-70, 70), vy: rnd(-70, 70), l: .2, m: .2, c: '#ffe066', s: rnd(6, 10), k: 'line' });
  if (brEv('B', 'D') && e.jellyT > 0) { e.jellyEl = 2.0; }
}
function brBomb() { }
function brBlow() { }
function brPzBurst() { }
function brThrust(side, tg, o = {}) {
  if (!tg || !isFinite(tg.x) || !isFinite(tg.y)) return;
  const s = S, b = s.br, w = b.sw[side], lat = (side ? 1 : -1) * 10;
  const a0 = (tg.x === s.px && tg.y === s.py) ? s.aim : Math.atan2(tg.y - s.py, tg.x - s.px);
  const hx = s.px + Math.cos(a0 + Math.PI / 2) * lat, hy = s.py - 3 + Math.sin(a0 + Math.PI / 2) * lat;
  const ang = (tg.x === hx && tg.y === hy) ? a0 : Math.atan2(tg.y - hy, tg.x - hx);
  const rawLen = Math.hypot(tg.x - hx, tg.y - hy) + (tg.r || 16) * .4;
  const len = clamp(isFinite(rawLen) ? rawLen : 60, 44, Math.max(60, brReach()));
  Object.assign(w, { ph: 'out', t: 0, ang, len, off: 0, hit: false, hits: new Set(), mult: o.mult || 1, stun: 0, lat });
}
function brWave(x, y, ang, pr, dm, o = {}) {   /* 🟢 바람에 불규칙하게 휘날리는 다양한 크기의 나뭇잎 검기 */
  const b = S.br;
  const leafSz = rnd(0.68, 1.38);
  const leafCol = pick(['#69db7c', '#8ce99a', '#51cf66', '#96f2d7', '#a9e34b']);
  b.pd.push(Object.assign({
    k: 'leafWave', x, y, ang, v: rnd(235, 315) * (1 + .12 * (S.up.twC | 0)), l: rnd(.72, .92), m: .85, dmg: dm,
    hit: new Set(), r: 16 * leafSz, pierce: pr, zt: 0,
    leafSz, leafCol, rot: rnd(0, TAU), rotSpd: rnd(-9, 9),
    swayFreq: rnd(7, 13), swayAmp: rnd(28, 56), swayPh: rnd(0, TAU)
  }, o));
}
function brImpact(w, side) {
  const s = S, b = s.br, U = s.up, sc = brSc(), ca = Math.cos(w.ang), sa = Math.sin(w.ang);
  const hx = s.px + Math.cos(w.ang + Math.PI / 2) * w.lat, hy = s.py - 3 + Math.sin(w.ang + Math.PI / 2) * w.lat, tx = hx + ca * w.len, ty = hy + sa * w.len;
  b.tr.push({ x0: hx, y0: hy, x1: tx, y1: ty, t0: b.t, life: .55 });
  const an = { k: 'T', mult: w.mult, stun: w.flurry ? 0.22 : 0 }, hitL = [];
  const padW = (w.flurry ? 22 : 16) * sc;
  if (w.flurry) { // 파바바박! 전방 풍압 충격파 + 바람 궤적
    s.ps.push({ x: tx, y: ty, vx: 0, vy: 0, l: .24, m: .24, c: '#fff3bf', s: 36 * sc, k: 'ring' });
    for (let k = -1; k <= 1; k++) { const wa = w.ang + k * 0.28; s.ps.push({ x: hx + ca * 18, y: hy + sa * 18, vx: Math.cos(wa) * 320, vy: Math.sin(wa) * 320, l: .18, m: .18, c: '#ffffff', s: 14, k: 'line' }); }
    s.shake = Math.max(s.shake, 0.06);
  }
  for (const e of s.en) {
    if (e.dead) continue;
    const u2 = (e.x - hx) * ca + (e.y - hy) * sa, pp = Math.abs(-(e.x - hx) * sa + (e.y - hy) * ca);
    if (u2 > -10 && u2 < w.len + 18 + e.r && pp < padW + e.r * .8) {
      w.hits.add(e); hitL.push(e); brHitEnemy(e, an, 1, e.x, e.y);
      if (w.flurry && !e.boss) { e.kx += ca * 260; e.ky += sa * 260; } // 파바바박 추가 넉백!
    }
  }
  brSplash(tx, ty, 9, 120); addSplat(tx, ty, 16, 2); sfx('shoot'); sfx('hit');
  const lvA = U.twA | 0, lvB = U.twB | 0, lvC = U.twC | 0, lvD = U.twD | 0;
  if (lvA > 0 && side === 1 && hitL.length) {
    /* 🔴 [A] 오른붓: 실제 타격 범위(R)와 1:1로 일치하는 수채화 물감 폭발 */
    const bx = hitL[0].x, by = hitL[0].y, R = 56 + lvA * 18, dm = brDmg() * 1.85 * (1 + .35 * (lvA - 1));
    for (const o of s.en) if (!o.dead && !o.bonus && Math.hypot(o.x - bx, o.y - by) < R + o.r) paintE(o, dm);
    const P_ROSE = ['#ff7597', '#ff9ebb', '#ffb3c6', '#ffc8dd', '#ffe5ec'];
    // 1) 중심부 + 실제 판정 반경(R) 외곽 전체를 채우는 수채화 연무 구름 (총 13개)
    s.ps.push({ x: bx, y: by - 4, vx: 0, vy: 0, l: .48, m: .48, c: 'rgba(255, 117, 151, 0.45)', s: R * 0.72, k: 'mist' });
    const ringCnt = 12;
    for (let i = 0; i < ringCnt; i++) {
      const a = (i / ringCnt) * TAU + rnd(-0.15, 0.15);
      const life = 0.46, targetDist = R * rnd(0.62, 0.85), v = targetDist / life;
      s.ps.push({ x: bx, y: by - 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: life, m: life, c: P_ROSE[i % P_ROSE.length], s: R * 0.34, k: 'mist' });
    }
    // 2) 실제 범위(R) 경계선까지 정확히 뻗어 나가는 물감 비말 + 별가루 24개
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * TAU + rnd(-0.12, 0.12);
      const life = rnd(0.38, 0.52), v = (R * rnd(0.85, 1.05)) / life;
      s.ps.push({ x: bx, y: by - 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 18, l: life, m: life, c: P_ROSE[k % P_ROSE.length], s: rnd(3.4, 5.8), k: k % 4 === 0 ? 'star' : 'drop', g: 95, rot: rnd(0, TAU), rt: rnd(-5, 5) });
      if (k % 3 === 0) s.ps.push({ x: bx, y: by - 4, vx: Math.cos(a) * (R / 0.22), vy: Math.sin(a) * (R / 0.22), l: .22, m: .22, c: '#ff8fab', s: rnd(9, 14), k: 'line' });
    }
    s.shake = Math.max(s.shake, 0.08); sfx('hit');
    if (brEv('A', 'B')) brChain(bx, by, hitL[0], 3, 'blow');
    if (brEv('A', 'C')) for (let k = 0; k < 4; k++) { const a = w.ang + (k - 1.5) * .32; b.pd.push({ k: 'drop', x: bx, y: by, vx: Math.cos(a) * 190, vy: Math.sin(a) * 190, l: .4, m: .4, dmg: dm * .35, hit: new Set(hitL), r: 13, c: '#ff85a1' }); }
    if (brEv('A', 'D')) brJellyCoat(hitL[0], Math.max(lvD, 1), bx, by);
  }
  if (lvB > 0 && hitL.length) { const e0 = hitL[0]; brChain(e0.x, e0.y, e0, lvB + 1, 'stab'); }   /* 🟡 [B] 리얼 분기 번개 연쇄 */
  if (lvC > 0) {   /* 🟢 [C] 바람에 휘날리는 불규칙 나뭇잎 검기 (잎사귀 수 & 관통 증가) */
    const dm = brDmg() * .9, pr = lvC + 1, leafCnt = lvC + 1;
    for (let k = 0; k < leafCnt; k++) brWave(tx, ty, w.ang + rnd(-0.34, 0.34), pr, dm);
  }
  if (lvD > 0 && side === 0) brJellyCoat(hitL[0] || null, lvD, tx, ty);   /* 🟣 [D] 왼붓: 적 몸에 보라 젤리 코팅 (+업글 시 주변 전염) */
}

function brPdStep(dt) {
  const b = S.br;
  for (const p of b.pd) {
    p.l -= dt;
    if (p.k === 'drop') { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .93; p.vy *= .93; }
    else {
      // 바람에 팔랑이며 불규칙하게 휘날리는 나뭇잎 비행 궤적
      p.swayPh = (p.swayPh || 0) + (p.swayFreq || 9) * dt;
      p.rot = (p.rot || 0) + (p.rotSpd || 5) * dt;
      const perp = p.ang + Math.PI / 2;
      const flutter = Math.sin(p.swayPh) * (p.swayAmp || 36);
      p.x += (Math.cos(p.ang) * p.v + Math.cos(perp) * flutter) * dt;
      p.y += (Math.sin(p.ang) * p.v + Math.sin(perp) * flutter) * dt;
      brKillEbu(p.x, p.y, 14);
      if (brEv('B', 'C')) { p.zt -= dt; if (p.zt <= 0) { p.zt = .16; const e = S.en.find(o => !o.dead && !o.bonus && Math.hypot(o.x - p.x, o.y - p.y) < 85); if (e) { brZig(p.x, p.y, e.x, e.y); brZigHit(e, .6, 'wave'); } } }
    }
    for (const e of S.en) {
      if (e.dead || p.hit.has(e) || p.l <= 0) continue;
      if (Math.hypot(e.x - p.x, e.y - p.y) < e.r + p.r) {
        p.hit.add(e); const cr = brCrit(); paintE(e, p.dmg * (cr ? 2 : 1)); brSplash(e.x, e.y, 3, 90);
        if (p.k === 'drop') p.l = 0;
        else {
          if (brEv('C', 'D') && (S.up.twD | 0) > 0) brJellyCoat(e, S.up.twD | 0, e.x, e.y);
          if (brEv('B', 'C')) brChain(e.x, e.y, e, 2, 'wave');
          if (--p.pierce <= 0) p.l = 0;
        }
      }
    }
  }
  b.pd = b.pd.filter(p => p.l > 0);
  if (b.pd.length > 140) b.pd.splice(0, b.pd.length - 140);
}
function brFxStep(dt) {
  const b = S.br;
  for (const e of S.en) {
    if (e.dead) continue;
    if (e.jellyT > 0) {
      e.jellyT -= dt;
      e.slowT = Math.max(e.slowT || 0, 0.25);
      e.slowMul = Math.min(e.slowMul || 1, 1 - (e.jellySlow || 0.5));
      if (e.jellyEl > 0) {
        e.jellyEl -= dt; e.jellyElTk = (e.jellyElTk || 0) - dt;
        if (e.jellyElTk <= 0) { e.jellyElTk = 0.35; paintE(e, brDmg() * 0.45); brZig(e.x - 10, e.y - 18, e.x + 10, e.y + 4); }
      }
    }
  }
  for (const z of b.zz) z.t -= dt;
  b.zz = b.zz.filter(z => z.t > 0);
}

/* ---------- ABCD: 🌈 오색 붓의 만화경 군단 (카르마 크림슨 광선검 s.kBl 상태머신: 사출 → 회전 베기 → X자 관통, 사이클마다 색 순환) ---------- */
function brLegionStep(dt) {
  const s = S, b = s.br, c = { x: s.px, y: s.py - 10 }, KS = 276;
  const B = b.lg || (b.lg = { ph: 0, t: 0, phi: -Math.PI / 2, r: 115, psi: Array(5).fill(-Math.PI / 2), pos: [], tr: [[], [], [], [], []], rep: 0, w: Array.from({ length: 5 }, () => ({ hit: new Map(), seen: new Set(), zt: 0 })), col: 0, wt: 0, pt: 0 });
  const calm = B.ph === 0 && !nearest(320);   /* 적이 없으면 1패턴 대기 상태 유지 */
  if (!calm) B.t += dt;
  const ph = B.ph, t = B.t, col = B.col, fin = col === 4;
  const next = n => { if (n === 1 && B.ph === 0) B.rep = 0; B.ph = n; B.t = 0; for (const w of B.w) w.seen.clear(); sfx(n === 3 ? 'shoot' : 'swing'); };
  if (ph === 0) { B.phi += .5 * dt; B.r = 115; if (t >= 1.0) next(1); }
  else if (ph === 1) { B.r = t < .05 ? 115 : t < .1 ? 115 - 10 * ((t - .05) / .05) : t < .2 ? 105 + (KS - 105) * ((t - .1) / .1) : t < .32 ? KS : KS - (KS - 115) * Math.min(1, (t - .32) / .15); if (t >= .47) next(2); }
  else if (ph === 2) { B.phi += 5.5 * dt; B.r = 115; if (t >= 1.2) next(3); }
  else { const NE = -KS * .62; B.r = t < .05 ? 115 : t < .175 ? 115 + (NE - 115) * ((t - .05) / .125) : t < .295 ? NE : NE + (115 - NE) * Math.min(1, (t - .295) / .175); if (t >= .47) { if (B.rep === 0) { B.rep = 1; next(1); } else { next(0); B.col = (B.col + 1) % 5; if (b.lgBanner !== B.col) { b.lgBanner = B.col; } } } }
  const mulD = (col === 0 || fin) ? 2.2 : 1, Ln = 44 * brSc();
  B.wt -= dt; B.pt -= dt; const emitW = B.wt <= 0 && (col === 2 || fin) && ph > 0, emitP = B.pt <= 0 && (col === 3 || fin) && ph > 0;
  if (emitW) B.wt = .2; if (emitP) B.pt = .13;
  for (let i = 0; i < 5; i++) {
    const phi = B.phi + i * TAU / 5, tgt = ph === 0 ? -Math.PI / 2 : ph === 1 ? phi : ph === 2 ? phi + Math.PI / 2 : phi + Math.PI;
    const d = ((tgt - B.psi[i] + Math.PI * 3) % TAU) - Math.PI, mx = 63 * dt; B.psi[i] += clamp(d, -mx, mx);
    const x = c.x + Math.cos(phi) * B.r, y = c.y + Math.sin(phi) * B.r, ux = Math.cos(B.psi[i]), uy = Math.sin(B.psi[i]);
    B.pos[i] = { x, y, a: B.psi[i], phi };
    { const tr = B.tr[i]; tr.push({ x: x - ux * 12, y: y - uy * 12, t: .25 }); for (const q of tr) q.t -= dt; while (tr.length && tr[0].t <= 0) tr.shift(); }
    const w = B.w[i], x1 = x + ux * Ln, y1 = y + uy * Ln, seg = { x0: x, y0: y, x1, y1 }, slash = ph === 0 || ph === 2;
    for (let d2 = 0; d2 <= Ln; d2 += 14) brKillEbu(x + ux * d2, y + uy * d2, 12);
    w.zt -= dt;
    for (const e of s.en) {
      if (e.dead || e.bonus || brPzSeg(seg, e.x, e.y) >= e.r + 8 * brSc()) continue;
      let hit = false;
      if (slash) { if (b.t - (w.hit.get(e) ?? -9) >= .2) { w.hit.set(e, b.t); hit = true; } } else if (!w.seen.has(e)) { w.seen.add(e); hit = true; }
      if (!hit) continue;
      paintE(e, brDmg() * (slash ? .55 : 1.5) * mulD * (brCrit() ? 2 : 1)); brSplash(e.x, e.y, 3, 100); if (!(S.t - (e.dbAt || -9) < .1)) { e.dbAt = S.t; spawnHitDebris(e, e.x, e.y); }
      if ((col === 0 || fin) && e.brBomb) brBlow(e, 'lg', B.psi[i]);              /* 🔴 물감폭탄 즉시 기폭 */
      if ((col === 1 || fin) && w.zt <= 0) { w.zt = .25; brChain(e.x, e.y, e, 3 + rint(0, 1), 'lg'); }   /* 🟡 지그재그 연쇄 3~4마리 */
    }
    if (w.hit.size > 300) w.hit.clear();
    if (emitW) brWave(x1, y1, B.psi[i], 3, brDmg() * .8 * (fin ? 2.2 : 1), { pid: null, l: .55, m: .55 });   /* 🟢 지속 초록 검기 */
    if (emitP) brPz(x, y, x1, y1, { w: 20, slow: .5, dot: true, l: 2.4, m: 2.4 });                          /* 🟣 광역 보라 장판 + 도트 */
  }
}
function brThrStep(dt, st) {
  const s = S, b = s.br, U = s.up, n = 2, c = { x: s.px, y: s.py }, reach = brReach(), sc = brSc();
  b.an = null; b.fns = null;
  if (!b.sw || b.sw.length < 2) b.sw = [0, 1].map(() => ({ ph: 'idle', t: 0, ang: 0, off: 0, len: 0, bl: 1, hits: new Set(), mult: 1, stun: 0, hit: false, lat: 0 }));
  if (!b.pd) b.pd = []; if (!b.tr) b.tr = []; if (!b.zz) b.zz = []; if (!b.pz) b.pz = []; if (!b.bombs) b.bombs = [];

  /* 번갈아 찌르기 + ⚡ 왕복 4연속 난무 (2회 왕복 후 기 모으듯 움츠렸다가 파바바박! 4연타 + 풍압·넉백) */
  b.cd = (b.cd || 0) - dt;
  if (b.chargeT > 0) b.chargeT = Math.max(0, b.chargeT - dt);
  const tg = nearest(reach + 24), lvCb = U.twCombo | 0;
  if (b.cd <= 0 && tg) {
    const idx = b.tc | 0;
    // 2회 왕복(4타)이 끝난 직후(idx % 8 === 4) 기 모으기(0.22초 움츠림) 발동!
    if (lvCb > 0 && idx % 8 === 4 && !b.charged) {
      b.charged = true; b.chargeT = 0.22; b.cd = 0.22;
      sfx('swing');
      s.ps.push({ x: c.x, y: c.y - 6, vx: 0, vy: 0, l: .22, m: .22, c: '#ffe066', s: 38, k: 'ring' });
    } else {
      const fl = lvCb > 0 && idx % 8 >= 4;
      if (idx % 8 !== 4) b.charged = false;
      b.tc = idx + 1;
      b.side = 1 - (b.side == null ? 1 : b.side);
      brThrust(b.side, tg, { mult: fl ? 1 + .2 * lvCb : 1, flurry: fl });
      const base = Math.max(.14, st.fi * .95 / (1 + .15 * (U.preBrushSpd | 0)) / (1 + .22 * (U.twRate | 0)) / (1 + .08 * (U.twCombo | 0) + .08 * (U.twRange | 0)));
      b.cd = fl ? Math.max(.065, base * .45) : base;
    }
  }

  /* 붓별 상태머신 (out 0.17초 곡선 비행 → hold → back 0.22초 유려한 회수) */
  if (!b.hilts) b.hilts = [[], []];
  for (let side = 0; side < 2; side++) {
    const w = b.sw[side]; if (!w || w.ph === 'idle') continue;
    w.t += dt;
    const ca = Math.cos(w.ang), sa = Math.sin(w.ang);
    const hx = s.px + Math.cos(w.ang + Math.PI / 2) * w.lat, hy = s.py - 3 + Math.sin(w.ang + Math.PI / 2) * w.lat;
    if (w.ph === 'out') {
      const p = clamp(w.t / .17, 0, 1);
      // 출발 시 살짝 뒤로 당겼다가 가속해 꽂히는 백스윙 + 이징 곡선
      const ease = p < .2 ? (-0.08 * Math.sin((p / .2) * Math.PI)) : brEase((p - .2) / .8);
      w.off = w.len * ease;
      w.curve = Math.sin(p * Math.PI) * (side ? 16 : -16); // 바깥쪽으로 부드럽게 휘어 들어가는 욘두 화살 궤적
      if (!w.hit && p >= .78) { w.hit = true; brImpact(w, side); }
      if (w.t >= .17) { w.ph = 'back'; w.t = 0; w.off = w.len; w.curve = 0; }
    } else {
      const p = clamp(w.t / .22, 0, 1);
      w.off = w.len * (1 - brEase(p));
      w.curve = Math.sin(p * Math.PI) * (side ? -14 : 14); // 돌아올 때도 반대 곡선을 그리며 복귀
      if (w.t >= .22) { w.ph = 'idle'; w.curve = 0; }
    }
    if (w.ph === 'out' || w.ph === 'hold') for (let d = 0; d <= Math.max(0, w.off); d += 14) brKillEbu(hx + ca * d, hy + sa * d, 12);
  }

  /* 포즈 및 손잡이 꼬리(6시 폼멜) 궤적 기록 — 견습 붓과 동일하게 바라보는 방향의 등 뒤에 나란히 짝을 맞춰 부유 + 관성 */
  const Ln = 56 * sc, poses = [], hiltDist = 25 * sc;
  if (!b.lag) b.lag = [];
  for (let i = 0; i < n; i++) {
    const rawHome = brHome(i, 2, c);
    if (!b.lag[i] || Math.hypot(rawHome.x - b.lag[i].x, rawHome.y - b.lag[i].y) > 160) {
      b.lag[i] = { x: rawHome.x, y: rawHome.y, tip: rawHome.tip };
    } else {
      const lg = b.lag[i], k = Math.min(1, dt * 6.5);
      lg.x += (rawHome.x - lg.x) * k;
      lg.y += (rawHome.y - lg.y) * k;
      lg.tip = brAng(lg.tip, rawHome.tip, k);
    }
    const home = { x: b.lag[i].x, y: b.lag[i].y, tip: b.lag[i].tip, front: rawHome.front };
    let P = home; const w = b.sw[i], act = w.ph !== 'idle';
    w.bl += ((act ? 0 : 1) - w.bl) * Math.min(1, dt * (act ? 18 : 9));
    if (act) {
      const ca = Math.cos(w.ang), sa = Math.sin(w.ang);
      const nx = -sa, ny = ca, cv = w.curve || 0;
      const hx = s.px + nx * w.lat, hy = s.py - 3 + ny * w.lat, o = w.off - Ln * .5 + 12;
      const ax = hx + ca * o + nx * cv, ay = hy + sa * o + ny * cv, bl = w.bl;
      const tiltAng = w.ang + (cv * 0.018) * (w.ph === 'out' ? 1 : -0.6);
      P = { x: ax + (home.x - ax) * bl, y: ay + (home.y - ay) * bl, tip: brAng(tiltAng, home.tip, bl) };
    }
    poses.push({ x: P.x, y: P.y, tip: P.tip, front: act || !!home.front, u: 0, i });

    // 손잡이 맨 아래 폼멜 좌표 기록 (이동 중일 때만 꼬리 생성, 정지 시 서서히 소멸)
    const tr = b.hilts[i];
    const px = P.x - Math.cos(P.tip) * hiltDist, py = P.y - Math.sin(P.tip) * hiltDist;
    const lastPt = tr[tr.length - 1];
    const tailLife = 0.13 + (U.twRate | 0) * 0.045; // 기본 짧게 시작, 공속 업글마다 잔상이 길어짐
    if (act || (lastPt && Math.hypot(px - lastPt.x, py - lastPt.y) > 2.5)) {
      tr.push({ x: px, y: py, t: tailLife, life: tailLife });
    }
    for (const q of tr) q.t -= dt;
    while (tr.length && tr[0].t <= 0) tr.shift();
  }
  b.pose = poses; b.n = n;
  brPdStep(dt); brFxStep(dt);
  if (brFull()) brLegionStep(dt); else b.lg = null;
}
function drawBrFx(cx, cy) {   // 욘두 화살 스타일 손잡이 끝 단일 빛꼬리 잔상 · 특수 파츠 이펙트
  const b = S.br; if (!b || (S.mainWpn !== 'brush' && !dualOn()) || bJ() !== 'twin') return;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // 1) 쌍붓 손잡이 맨 아래 폼멜 끝점만 따라가는 은은한 파스텔 색변환 빛꼬리 리본
  const lerpHex = (h1, h2, t) => {
    const c1 = parseInt(h1.slice(1), 16), c2 = parseInt(h2.slice(1), 16);
    const r = Math.round(((c1 >> 16) & 255) * (1 - t) + ((c2 >> 16) & 255) * t);
    const g = Math.round(((c1 >> 8) & 255) * (1 - t) + ((c2 >> 8) & 255) * t);
    const bl = Math.round((c1 & 255) * (1 - t) + (c2 & 255) * t);
    return `rgb(${r},${g},${bl})`;
  };
  for (let i = 0; i < 2; i++) {
    const tr = (b.hilts && b.hilts[i]) || [];
    for (let k = 1; k < tr.length; k++) {
      const p0 = tr[k - 1], p1 = tr[k];
      if (Math.hypot(p1.x - p0.x, p1.y - p0.y) > 90) continue;
      const f = clamp(p1.t / p1.life, 0, 1);
      // 시간(T)과 꼬리 위치(k)에 따라 파스텔 8색이 은은하게 물들며 변함
      const phase = (T * 1.4 + i * 3.7 + k * 0.28) % PASTEL.length;
      const idx0 = Math.floor(phase) % PASTEL.length, idx1 = (idx0 + 1) % PASTEL.length;
      const pastelCol = lerpHex(PASTEL[idx0], PASTEL[idx1], phase - Math.floor(phase));
      // 바깥쪽 반투명 파스텔 외광 꼬리
      ctx.globalAlpha = 0.38 * f;
      ctx.strokeStyle = pastelCol;
      ctx.lineWidth = 4.2 * f + 0.5;
      ctx.beginPath(); ctx.moveTo(p0.x - cx, p0.y - cy); ctx.lineTo(p1.x - cx, p1.y - cy); ctx.stroke();
      // 안쪽 반투명 흰색 코어 꼬리
      ctx.globalAlpha = 0.48 * f;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4 * f + 0.2;
      ctx.beginPath(); ctx.moveTo(p0.x - cx, p0.y - cy); ctx.lineTo(p1.x - cx, p1.y - cy); ctx.stroke();
    }
  }
  /* 🔴 시한 물감폭탄 (점멸 주기 점점 빨라짐) */
  for (const bm of (b.bombs || [])) {
    const e = bm.e; if (!e) continue; const on = Math.sin(bm.ph * TAU) > -.2, x = e.x - cx, y = e.y - e.r * .5 - cy;
    ctx.globalAlpha = on ? .95 : .35; ctx.fillStyle = on ? '#ff3b3b' : '#a02020'; ctx.beginPath(); ctx.arc(x, y, 7, 0, TAU); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.stroke();
    if (on) { ctx.globalAlpha = .25; ctx.fillStyle = '#ff6b6b'; ctx.beginPath(); ctx.arc(x, y, 12, 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1; ctx.fillStyle = '#fff'; ctx.fillRect(x - 1, y - 11, 2, 4);
  }
  /* 물방울 · 🟢 바람에 휘날리는 리얼 나뭇잎 검기 (잎꼭지 + 물결 잎가장자리 + 2톤 명암 + 곁잎맥) */
  for (const p of (b.pd || [])) {
    const k = clamp(p.l / p.m, 0, 1), x = p.x - cx, y = p.y - cy; ctx.globalAlpha = Math.min(1, k * 2.5);
    if (p.k === 'drop') { ctx.fillStyle = p.c || PASTEL[(p.col | 0) % 8]; ctx.beginPath(); ctx.arc(x, y, 5 + 3 * k, 0, TAU); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke(); }
    else {
      const sz = (p.leafSz || 1) * (0.85 + 0.15 * k);
      ctx.save(); ctx.translate(x, y); ctx.rotate(p.rot || p.ang); ctx.scale(sz, sz);

      // 1) 뒤쪽 잎꼭지(줄기)
      ctx.strokeStyle = '#5c4028'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(-14, 1.5); ctx.quadraticCurveTo(-11, 0.5, -8.5, 0); ctx.stroke();

      // 2) 자연스러운 물결 굴곡이 있는 잎사귀 외곽 패스
      const leafPath = () => {
        ctx.beginPath();
        ctx.moveTo(-9, 0);
        ctx.bezierCurveTo(-6, -5.5, -2, -7.8, 2, -6.5);
        ctx.bezierCurveTo(6, -5.2, 9.5, -2.5, 13.5, 0);
        ctx.bezierCurveTo(9.5, 2.5, 6, 5.2, 2, 6.5);
        ctx.bezierCurveTo(-2, 7.8, -6, 5.5, -9, 0);
        ctx.closePath();
      };

      // 3) 잎사귀 베이스 채우기 + 아래쪽 절반 진한 잎음영
      ctx.fillStyle = p.leafCol || '#69db7c';
      leafPath(); ctx.fill();
      ctx.save(); leafPath(); ctx.clip();
      ctx.fillStyle = 'rgba(43, 138, 62, 0.28)';
      ctx.fillRect(-10, 0, 25, 10);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.beginPath(); ctx.ellipse(-1, -2.8, 5.5, 1.6, -0.15, 0, TAU); ctx.fill();
      ctx.restore();

      // 4) 코코아-그린 외곽선
      ctx.lineWidth = 1.25; ctx.strokeStyle = '#2b5e2e';
      leafPath(); ctx.stroke();

      // 5) 중앙 주잎맥 + 좌우 곁잎맥 3쌍
      ctx.strokeStyle = '#d3f9d8'; ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(-8.5, 0); ctx.quadraticCurveTo(2, -0.4, 11.5, 0);
      ctx.moveTo(-4, 0); ctx.lineTo(-1, -3.5);
      ctx.moveTo(0.5, 0); ctx.lineTo(3.8, -3.8);
      ctx.moveTo(4.8, 0); ctx.lineTo(7.5, -2.6);
      ctx.moveTo(-3.5, 0); ctx.lineTo(-0.5, 3.4);
      ctx.moveTo(1.2, 0); ctx.lineTo(4.2, 3.5);
      ctx.stroke();

      ctx.restore();
    }
  }
  /* 🟡 리얼 불규칙 분기 번개 아크 (메인 줄기 + 잔가지 방전) */
  ctx.lineJoin = 'round';
  for (const z of (b.zz || [])) {
    const f = clamp(z.t / z.life, 0, 1);
    const drawStrand = (pts, wOuter, wInner, al) => {
      if (!pts || pts.length < 2) return;
      ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q.x - cx, q.y - cy) : ctx.moveTo(q.x - cx, q.y - cy));
      ctx.globalAlpha = 0.78 * f * al; ctx.strokeStyle = '#ffd43b'; ctx.lineWidth = wOuter; ctx.stroke();
      ctx.globalAlpha = 0.95 * f * al; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = wInner; ctx.stroke();
    };
    drawStrand(z.pts, 3.6, 1.3, 1);
    for (const br of (z.branches || [])) drawStrand(br, 2.0, 0.8, 0.75);
  }
  /* 🌈 오색 붓의 만화경 군단 (5자루 · 패턴 색 순환) */
  const B = b.lg;
  if (B && B.pos.length && brFull()) {
    const TC = ['#ff3b5c', '#ffd43b', '#69db7c', '#b197fc', null], col = B.col, tcol = TC[col];
    for (let i = 0; i < 5; i++) {
      const tr = B.tr[i];
      for (let k = 1; k < tr.length; k++) {
        const a = tr[k - 1], q = tr[k], al = Math.max(0, q.t / .25); if (Math.hypot(q.x - a.x, q.y - a.y) > 300) continue;
        ctx.globalAlpha = al * .6; ctx.strokeStyle = tcol || RAINBOW[(i + k) % 7]; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(a.x - cx, a.y - cy); ctx.lineTo(q.x - cx, q.y - cy); ctx.stroke();
        ctx.globalAlpha = al * .9; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke();
      }
    }
    const img = A.wpn[BR_LG_IMG[col]] || A.wpn.brush_basic || A.wpn.sword;
    for (const q of B.pos) brSprite(q.x - cx, q.y - cy, q.a, brSc(), tcol || '#ffffff', 1, true, img);
  }
  ctx.restore();
}
function twinStep(dt, st) {
  if (bJ() === 'twin') return brThrStep(dt, st);   /* 쌍붓 전직: 교차 찌르기 */
  const s = S, b = s.br, n = brN(), c = { x: s.px, y: s.py };
  if (!b.bp) b.bp = [];
  if (b.an) {
    const an = b.an; an.t += dt;
    if (an.dash && an.dashed < an.dash.left && an.t < .3) { const stp = Math.min(an.dash.left - an.dashed, an.dash.left * dt / .15); s.px = clamp(s.px + Math.cos(an.dash.ang) * stp, -MAP_HALF, MAP_HALF); s.py = clamp(s.py + Math.sin(an.dash.ang) * stp, -MAP_HALF, MAP_HALF); an.dashed += stp; s.inv = Math.max(s.inv || 0, .16); c.x = s.px; c.y = s.py; }
    if (an.t >= an.dur) {
      b.an = null; b.fns = null;
      if (an.k === 'D') { if (brEv('A', 'D')) b.queue = 'A'; else if (brEv('B', 'D')) b.queue = 'B'; }
    }
  }
  if (!b.an) {
    b.cd -= dt;
    const kind = b.queue || null;
    if (kind) { b.queue = null; brStart(kind); }
    else if (s.target && b.cd <= 0 && Math.hypot(s.target.x - s.px, s.target.y - s.py) < brReach() + s.target.r + 20) {
      const k = brNextKind(); brStart(k);
      b.cd = Math.max(.15, st.fi * 1.42 / (1 + .15 * (s.up.preBrushSpd | 0)) / (1 + .22 * (s.up.twRate | 0)));
    }
  }
  const poses = [], fns = [];
  if (!b.lag1) b.lag1 = [];
  const rawProg = b.an ? clamp(b.an.t / Math.max(0.01, b.an.dur), 0, 1) : 0;
  for (let i = 0; i < n; i++) {
    const rawHome = brHome(i, n, c);
    if (!b.lag1[i] || Math.hypot(rawHome.x - b.lag1[i].x, rawHome.y - b.lag1[i].y) > 160) b.lag1[i] = { x: rawHome.x, y: rawHome.y, tip: rawHome.tip };
    else { const lg = b.lag1[i], k = Math.min(1, dt * 6.5); lg.x += (rawHome.x - lg.x) * k; lg.y += (rawHome.y - lg.y) * k; lg.tip = brAng(lg.tip, rawHome.tip, k); }
    const home = { x: b.lag1[i].x, y: b.lag1[i].y, tip: b.lag1[i].tip, front: rawHome.front };
    let P = home, fn = null;
    const off = (b.an && b.an.stagger && i > 0) ? (b.an.stagger * i) : 0;
    if (b.an) { fn = brPoseFn(b.an, i, n, c, home, b.an.ho && b.an.ho[i]); P = fn(b.an.t / b.an.dur); }
    const activeSwing = !!fn && ((b.an.t / b.an.dur) > off);
    fns.push(fn); poses.push({ x: P.x, y: P.y, tip: P.tip, front: activeSwing || !!home.front, u: Math.max(0, (b.an ? b.an.t / b.an.dur : 0) - off), i });
    b.bp[i] = { x: P.x, y: P.y, tip: P.tip };
  }
  b.fns = fns; b.pose = poses; b.n = n;
  if (b.an) brSwingHit(b.an, c, fns, n);
  else if (n === 5) for (const q of poses) brKillEbu(q.x + Math.cos(q.tip) * 18, q.y + Math.sin(q.tip) * 18, 14);   // 오색 부유붓: 공전 방어
}
/* ---------- 붓활 ---------- */
const brArR = () => (S.mode === 'forest' ? FOREST_BAL.range.arrow : 1) * 220 * (1 + .15 * (S.up.arRange | 0)) * (1 + .25 * (S.up.arD | 0)) * (1 + .06 * (S.up.arSpeed | 0)) * (TUNE.rangeMul || 1);
const brArSet = () => brFull() ? 'final' : (S.up.arD | 0) > 0 ? 'thunder' : (S.up.arC | 0) > 0 ? 'crystal' : (S.up.arB | 0) > 0 ? 'star' : (S.up.arA | 0) > 0 ? 'flower' : 'basic';
function brArrow(x, y, ang, o = {}) {
  const U = S.up, R = brArR(), lvC = U.arC | 0, lvD = U.arD | 0, pierce = lvC > 0 ? lvC + 1 + (brEv('A', 'C') ? 2 : 0) : 1;
  const spM = (1 + .2 * (U.arSpeed | 0)) * (1 + .08 * (U.arRate | 0) + .10 * (U.arB | 0) + .12 * lvC) * (1 + .12 * lvC) * (1 + .18 * lvD) * (lvD > 0 && brEv('A', 'D') ? 1.25 : 1) * (lvD > 0 && brEv('B', 'D') ? 1.25 : 1);
  S.br.ar.push(Object.assign({ x, y, ang, sp: 265 * spM, trav: 0, R, hops: 24, straight: false, pierce, hits: new Set(), tg: null, turn: 0, age: 0, dm: 1, stain: false, dmg: brDmg() * 2.3 * (1 + .08 * (U.arSpeed | 0)) * (1 + .20 * lvD), col: rint(0, 4), sky: 0, set: brArSet(), cell: 0, pt: 0, lx: x, ly: y }, o));
}
function brArVolley(tg, st) {
  const s = S, U = s.up, b = s.br, A_ = (U.arA | 0), n = 1 + (A_ > 0 ? A_ + (brEv('A', 'B') ? 2 : 0) + (brEv('A', 'D') ? 1 : 0) : 0);
  b.vol = (b.vol || 0) + 1;
  const bowZ = 68 - Math.sin(T * 3.5) * 3;
  const bowAng = b.bowA != null ? b.bowA : Math.atan2(tg.y - s.py, tg.x - s.px);
  const bx0 = s.px + Math.cos(bowAng) * 10, by0 = s.py + Math.sin(bowAng) * 6;
  const base = Math.atan2(tg.y - by0, tg.x - bx0), spread = clamp(.30 - .02 * n, .18, .3), obs = brArR() * 1.3;
  const list = s.en.filter(e => !e.dead && !e.bonus && Math.hypot(e.x - s.px, e.y - s.py) < obs).sort((p, q) => Math.hypot(p.x - s.px, p.y - s.py) - Math.hypot(q.x - s.px, q.y - s.py));
  const homing = (U.arB | 0) > 0;
  for (let k = 0; k < n; k++) {
    const a = base + (k - (n - 1) / 2) * spread, o = { col: (b.vol + k) % 5, z0: bowZ, cell: rint(0, 8) };
    if (homing) { o.tg = list[k % Math.max(1, list.length)] || tg; o.turn = 2.2 * (1 + .4 * ((U.arB | 0) - 1)) * (brEv('B', 'C') ? 2 : 1) * (brEv('B', 'D') ? 1.5 : 1); }
    brArrow(bx0, by0, o.tg ? Math.atan2(o.tg.y - by0, o.tg.x - bx0) : a, o);
  }
  b.rel = .18; sfx('shoot');
}
function brLand(a, x, y) {
  if (brTri() === 'ACD' && !a.sky) brTriFx(['boom'], x, y, null, a.dmg, a.ang);   /* ACD: 소멸 지점 소닉붐 */
  const b = S.br, r = (36 + (a.big || 0)) * (1 + .10 * (S.up.arRange | 0));
  const blobs = [];
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * TAU + rnd(-0.4, 0.4), dist = i === 0 ? 0 : rnd(0.25, 0.85) * r;
    blobs.push({
      dx: Math.cos(ang) * dist, dy: Math.sin(ang) * dist * 0.65,
      rx: rnd(9, 15) * (i === 0 ? 1.2 : 1), ry: rnd(6, 10) * (i === 0 ? 1.2 : 1),
      rot: rnd(0, TAU), col: PASTEL[(a.col + i * 2) % PASTEL.length]
    });
  }
  const dl = 2.2 * (1 + .15 * (S.up.arA | 0));   /* 수채화 장판 지속 +15%/Lv */
  b.drops.push({ x, y, r, l: dl, m: dl, col: a.col, dmg: a.dmg * .24, tk: 0, ang: a.ang, blobs, set: a.set, cell: a.cell, myth: a.myth });
  brSplash(x, y, 4, 65);
  if (Math.random() < 0.55) addSplat(x, y, 16, 1);
  sfx('hit');
}
function arrowStep(dt, st) {
  const s = S, b = s.br, U = s.up, R = brArR();
  const tg = s.target;
  b.bowA = b.bowA == null ? s.aim : brAng(b.bowA, tg ? Math.atan2(tg.y - s.py, tg.x - s.px) : (s.moving ? s.mvAng : b.bowA), Math.min(1, 9 * dt));
  b.rel = Math.max(0, (b.rel || 0) - dt);
  const fSlow = 1;   /* 숲길 연사 보정은 FOREST_BAL.w.arrow.fiMul (stat 래퍼) 에서 처리 */
  const iv = Math.max(s.mode === 'forest' ? .42 : .15, st.fi * 0.94 * fSlow / (1 + .25 * (U.arRate | 0)) / (1 + .15 * (U.preBrushSpd | 0)));
  b.cd -= dt;
  const canFire = tg && (s.mode !== 'forest' || tg.y >= FOREST_BAL.shootMinY);
  b.pull = canFire ? clamp(1 - Math.max(0, b.cd) / iv, 0, 1) : Math.max(0, (b.pull || 0) - dt * 3);
  if (canFire && b.cd <= 0) { brArVolley(tg, st); b.cd = iv; b.pull = 0; }
  const crit0 = 7 * (U.arCrit | 0) + 4 * (U.arC | 0);
  for (const a of b.ar) {
    if (a.sky > 0) {
      a.skyT += dt;
      if (a.skyT >= a.sky) {
        a.done = true;
        const col = RAINBOW[a.col % 7];
        s.ps.push({ x: a.x, y: a.y, vx: 0, vy: 0, l: .26, m: .26, c: '#ffffff', s: 24, k: 'ring' });
        s.ps.push({ x: a.x, y: a.y, vx: 0, vy: 0, l: .36, m: .36, c: col, s: 36, k: 'ring' });
        for (let j = 0; j < 6; j++) { const sa = rnd(0, TAU), sv = rnd(55, 130); s.ps.push({ x: a.x, y: a.y - 2, vx: Math.cos(sa) * sv, vy: Math.sin(sa) * sv - 25, l: .28, m: .28, c: j % 2 ? '#ffffff' : col, s: rnd(8, 13), k: 'line' }); }
        for (const e of s.en) if (!e.dead && Math.hypot(e.x - a.x, e.y - a.y) < e.r + 22) { const cr = brCrit(crit0); paintE(e, a.dmg * (cr ? 2 : 1)); brSplash(e.x, e.y, 4, 90); }
        brLand(a, a.x, a.y);
      }
      continue;
    }
    // 적과 부딪힌 뒤 살짝 위로 퉁! 튕겨 바닥으로 툭 떨어지는 바운스 연출
    if (a.bouncing) {
      a.bt += dt;
      a.x += a.bvx * dt; a.y += a.bvy * dt;
      a.ang += a.bspin * dt;
      const p = clamp(a.bt / 0.28, 0, 1);
      a.hz = (1 - p) * 14 + Math.sin(p * Math.PI) * 18;
      if (p >= 1) { a.done = true; brLand(a, a.x, a.y); }
      continue;
    }
    a.age += dt;
    if (a.tg && !a.tg.dead && a.turn && a.age < 1.4) { const want = Math.atan2(a.tg.y - a.y, a.tg.x - a.x); a.ang = brAng(a.ang, want, Math.min(1, a.turn * dt)); }
    const stp = a.sp * dt; a.x += Math.cos(a.ang) * stp; a.y += Math.sin(a.ang) * stp; a.trav += stp;
    const pr = clamp(a.trav / a.R, 0, 1);
    const z0 = a.z0 || 0;
    a.hz = a.straight ? z0 * (1 - pr) : z0 * (1 - pr) + Math.sin(pr * Math.PI) * a.hops;   /* 머리 위 활(z0)에서 목표까지 직선 사선 비행 */
    if (s.ebu && s.ebu.length && !a.done && !a.bouncing) {
      for (const q of s.ebu) {
        if (!(q.l > 0)) continue;
        if (Math.hypot(a.x - q.x, a.y - q.y) < q.r + 9) {
          q.l = 0;
          const mx = (a.x + q.x) * 0.5, my = (a.y + q.y) * 0.5;
          sfx('shoot');
          for (let i = 0; i < 8; i++) {
            const ang2 = (i / 8) * TAU + rnd(-0.2, 0.2), v = rnd(45, 115);
            s.ps.push({ x: mx, y: my, vx: Math.cos(ang2) * v, vy: Math.sin(ang2) * v - 22, l: rnd(.35, .55), m: .55, c: pick(PASTEL), s: rnd(3, 5), k: 'drop', g: 180 });
          }
          s.ps.push({ x: mx, y: my, vx: 0, vy: 0, l: .24, m: .24, c: '#ffffff', s: 14, k: 'ring' });
          s.ps.push({ x: mx, y: my, vx: 0, vy: 0, l: .32, m: .32, c: pick(PASTEL), s: 22, k: 'ring' });
          s.ps.push({ x: mx, y: my - 4, vx: 0, vy: -24, l: .45, m: .45, c: '#ff7eb3', s: 11, k: 'txt', txt: '퐁!' });
          if (a.hits.size + 1 >= a.pierce) {
            a.bouncing = true; a.bt = 0;
            a.bvx = -Math.cos(a.ang) * 32 + rnd(-18, 18); a.bvy = 26 + rnd(0, 14);
            a.bspin = (Math.random() < .5 ? 1 : -1) * 9;
          }
          break;
        }
      }
    }
    if (Math.random() < .5) s.ps.push({ x: a.x, y: a.y - a.hz, vx: rnd(-10, 10), vy: rnd(-10, 10), l: .3, m: .3, c: BR_COL[a.col], s: rnd(2, 3.5), k: 'drop', g: 60 });
    if ((U.arB | 0) > 0 && Math.random() < .8) s.ps.push({ x: a.x + rnd(-3, 3), y: a.y - a.hz + rnd(-3, 3), vx: rnd(-14, 14), vy: rnd(-14, 14), l: .45, m: .45, c: Math.random() < .5 ? '#ffd43b' : '#fff3bf', s: rnd(1.5, 3), k: 'drop', g: 20 });   /* ⭐ 황금 별가루 궤적 */
    if (brEv('C', 'D') && (U.arD | 0) > 0) { a.pt += stp; if (a.pt >= 14) { a.pt = 0; const pr_ = b.prism || (b.prism = []); pr_.push({ x0: a.lx, y0: a.ly, x1: a.x, y1: a.y, l: 1.6, m: 1.6, tk: 0, col: a.col }); a.lx = a.x; a.ly = a.y; if (pr_.length > 160) pr_.splice(0, pr_.length - 160); } }   /* CD: 프리즘 빛줄기 잔상 */
    for (const e of s.en) {
      if (e.dead || a.hits.has(e)) continue;
      if (Math.hypot(e.x - a.x, e.y - a.y) < e.r + 9) {
        a.hits.add(e); const cr = brCrit(crit0); paintE(e, a.dmg * a.dm * (cr ? 2 : 1)); { const tri = brTri(); if (tri) brTriFx(BR_TRI_FX[tri], e.x, e.y, e, a.dmg * a.dm, a.ang); }
        if ((U.arC | 0) > 0) { a.dm *= 1.08; s.ps.push({ x: e.x, y: e.y, vx: 0, vy: 0, l: .3, m: .3, c: '#7fe9ff', s: 26, k: 'ring' }); }
        if ((U.arD | 0) > 0) {
          const lvD = U.arD | 0, cRad = 145 + 20 * lvD, cCnt = lvD + 2;
          e.brShkT = Math.max(e.brShkT || 0, 1.8); e.brShkTk = 0;
          const arcs = s.en.filter(o => !o.dead && !o.bonus && o !== e && Math.hypot(o.x - e.x, o.y - e.y) < cRad).sort((p, q) => Math.hypot(p.x - e.x, p.y - e.y) - Math.hypot(q.x - e.x, q.y - e.y)).slice(0, cCnt);
          for (const o of arcs) { brZig(e.x, e.y, o.x, o.y); paintE(o, a.dmg * (0.45 + 0.1 * lvD)); o.brShkT = Math.max(o.brShkT || 0, 1.8); o.brShkTk = 0; }
        }
        if (cr) { burst(e.x, e.y, 8, true); addSplat(e.x, e.y, 18, 2); }
        if (!e.boss && !(e.trapT > 0)) {
          const km = (TUNE.knockMul ?? 1.0) * (1 + .15 * (U.arC | 0));
          e.kx += Math.cos(a.ang) * 58 * km; e.ky += Math.sin(a.ang) * 58 * km;
          e.stunT = Math.max(e.stunT || 0, 0.16);
        }
        brSplash(e.x, e.y - 6, 5, 95);
        if (a.turn > 0 && a.hits.size < a.pierce) {
          const nx = s.en.filter(o => !o.dead && !o.bonus && !a.hits.has(o) && Math.hypot(o.x - a.x, o.y - a.y) < 280).sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y))[0];
          a.tg = nx || null; // 주변에 다음 적이 없으면 유턴하지 않고 그대로 직진!
          if (nx) { a.turn = Math.max(a.turn, brEv('B', 'C') ? 4.8 : 3.2); a.age = 0; }
        }
        sfx('hit');
        // 관통 한도에 도달하면 박히지 않고 툭! 튕겨 오른 뒤 바로 앞 바닥으로 떨어짐
        if (a.hits.size >= a.pierce && a.straight) {   /* ⚡ 소닉붐 무지개 고리를 터뜨리며 꽂힘 */
          for (let j = 0; j < 4; j++) s.ps.push({ x: a.x, y: a.y, vx: 0, vy: 0, l: .28 + j * .06, m: .28 + j * .06, c: RAINBOW[(j * 2 + a.col) % 7], s: 14 + j * 9, k: 'ring' });
          a.done = true; brLand(a, a.x, a.y); break;
        }
        if (a.hits.size >= a.pierce) {
          a.bouncing = true; a.bt = 0;
          a.bvx = -Math.cos(a.ang) * 32 + rnd(-18, 18);
          a.bvy = 26 + rnd(0, 14);
          a.bspin = (Math.random() < .5 ? 1 : -1) * 9;
          break;
        }
      }
    }
    if (!a.done && !a.bouncing && a.trav >= a.R) { a.done = true; brLand(a, a.x, a.y); }
  }
  b.ar = b.ar.filter(a => !a.done);
  prismStep(dt);
  brArTimers(dt);
  if (bE() === 'ABCD') brGiantStep(dt);
  for (const e of s.en) {
    if (e.brStainT > 0) { e.brStainT -= dt; e.brStainTk -= dt; if (e.brStainTk <= 0 && !e.dead) { e.brStainTk = .5; const m = e.brStainMul; e.brStainMul = 1; paintE(e, e.brStainDmg || .05); e.brStainMul = m; e.stains && e.stains.length < 6 && e.stains.push({ ox: rnd(-.3, .3), oy: rnd(-.3, .3), r: rnd(3, 5), col: pick(PASTEL) }); } }
  }
}
/* ---------- 3단 합체 전용 효과 + ABCD 카르마 신궁 패시브(한 바퀴 회전 → 거대 황금 반사 화살) ---------- */
const brGiantImg = () => (A.wpn.arrows && A.wpn.arrows.final && A.wpn.arrows.final[0]) || null;
const brTri = () => { const e = bE() || ''; return bJ() === 'arrow' && e.length === 3 ? e : ''; };
const BR_TRI_FX = { ABC: ['frost'], ABD: ['bolt'], ACD: ['boom'], BCD: ['nebula'] };
function brArFx() {   /* 화살 전용 임시 리스트 초기화 */
  const b = S.br; if (!b.zz) b.zz = []; if (!b.pz) b.pz = []; if (!b.bolts) b.bolts = []; if (!b.gar) b.gar = []; return b;
}
function brTriFx(list, x, y, tgt, dmg, ang) {
  const s = S, b = brArFx();
  const inR = r => s.en.filter(o => !o.dead && !o.bonus && Math.hypot(o.x - x, o.y - y) < r + o.r);
  const slow = (e, t) => { if (!(e.slowT > 0) || (e.slowMul || 1) > .5) { e.slowT = Math.max(e.slowT || 0, t); e.slowMul = .5; } };
  for (const k of list) {
    if (k === 'frost') {   /* ABC 🌸⭐💎 만년설 꽃잎 서리폭발: r52 · 광역 ×0.45 · 2.0초 50% 둔화 */
      for (const o of inR(52)) { paintE(o, dmg * .45); slow(o, 2.0); }
      for (let j = 0; j < 12; j++) { const a = rnd(0, TAU), v = rnd(60, 140); s.ps.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: .5, m: .5, c: j % 2 ? '#ffb3d9' : '#7fe9ff', s: rnd(2.5, 4.5), k: 'drop', g: 40 }); }
      s.ps.push({ x, y, vx: 0, vy: 0, l: .3, m: .3, c: '#bff3ff', s: 52, k: 'ring' }); s.ps.push({ x, y, vx: 0, vy: 0, l: .38, m: .38, c: '#ffb3d9', s: 40, k: 'ring' });
    } else if (k === 'bolt') {   /* ABD 🌸⭐⚡ 벚꽃 구름 연쇄 낙뢰: 황금 낙뢰 r55 · ×0.55 · 주변 3마리 번개 연쇄 */
      b.bolts.push({ x, y, t: .32, life: .32 });
      for (const o of inR(55)) paintE(o, dmg * .55);
      if (tgt) brChain(tgt.x, tgt.y, tgt, 3, 'arrow'); else brChain(x, y, null, 3, 'arrow');
      s.ps.push({ x, y, vx: 0, vy: 0, l: .25, m: .25, c: '#ffe066', s: 55, k: 'ring' });
    } else if (k === 'boom') {   /* ACD 🌸💎⚡ 프리즘 꽃폭탄 소닉붐: r68 · ×0.65 · 강한 넉백 · 0.7초 기절 */
      for (const o of inR(68)) {
        paintE(o, dmg * .65);
        if (!o.boss) { const d = Math.hypot(o.x - x, o.y - y) || 1, dx = (o.x - x) / d, dy = (o.y - y) / d; o.kx = (o.kx || 0) + dx * 380; o.ky = (o.ky || 0) + dy * 380; o.stunT = Math.max(o.stunT || 0, .7); }
      }
      for (let j = 0; j < 4; j++) s.ps.push({ x, y, vx: 0, vy: 0, l: .28 + j * .06, m: .28 + j * .06, c: RAINBOW[(j * 2) % 7], s: 22 + j * 16, k: 'ring' });
      brSplash(x, y, 10, 130);
    } else if (k === 'nebula' && tgt) {   /* BCD ⭐💎⚡ 성운 빙결 뇌전창: 50% 빙결 둔화 + 감전 · 미니 낙뢰 + 아이스 프리즘 링 */
      slow(tgt, 2.0); tgt.brShkT = 2.0; tgt.brShkTk = 0;
      b.bolts.push({ x, y, t: .22, life: .22, mini: 1 });
      s.ps.push({ x, y, vx: 0, vy: 0, l: .3, m: .3, c: '#7fe9ff', s: 30, k: 'ring' }); s.ps.push({ x, y, vx: 0, vy: 0, l: .36, m: .36, c: '#e0f9ff', s: 20, k: 'ring' });
    }
  }
}
function brGiantStep(dt) {
  const s = S, b = brArFx(), R = brArR(), zc = s.camZ || 1, vhx = W / 2 / zc, vhy = H / 2 / zc;
  const G = b.gi || (b.gi = { ph: 0, t: 0, cd: 2.2, ang: -Math.PI / 2, pull: 0, fade: 0 });
  if (G.ph === 0) {
    G.pull = 0; G.fade = 0; G.cd -= dt;
    if (G.cd <= 0 && nearest(R * 1.3)) { G.ph = 1; G.t = 0; G.ang = -Math.PI / 2; sfx('swing'); }
  } else if (G.ph === 1) {
    // 1단계(0.60초): 12시(-PI/2)에서 시작해 360도 한 바퀴 회전하며 적 방향(want)으로 자연스럽게 이어짐 + 주변 탄환 삭제
    G.t += dt;
    const k = clamp(G.t / 0.60, 0, 1);
    const tg = nearest(R * 1.3);
    const want = tg ? Math.atan2(tg.y - s.py, tg.x - s.px) : (b.bowA ?? s.aim);
    let endAng = want;
    while (endAng < -Math.PI / 2 + Math.PI * 1.5) endAng += TAU;
    const ease = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    G.ang = -Math.PI / 2 + (endAng - (-Math.PI / 2)) * ease;
    const tipX = s.px + Math.cos(G.ang) * 44, tipY = s.py - 8 + Math.sin(G.ang) * 44;
    brKillEbu(s.px, s.py - 8, 58);
    if (Math.random() < .8) s.ps.push({ x: tipX + rnd(-5, 5), y: tipY + rnd(-5, 5), vx: rnd(-14, 14), vy: rnd(-14, 14), l: .3, m: .3, c: '#ffe066', s: rnd(2, 4), k: 'drop', g: 0 });
    if (G.t >= 0.60) { G.ph = 2; G.t = 0; G.pull = 0; G.fade = 0; sfx('click'); }
  } else if (G.ph === 2) {
    // 2단계(0.66초): 한 바퀴 돈 그 자리에서 장궁이 나타나며 0.42초 동안 시위를 부드럽게 당기고, 0.24초 만작 진동 후 발사!
    G.t += dt;
    G.fade = clamp(G.t / 0.14, 0, 1);
    const rawPull = clamp(G.t / 0.42, 0, 1);
    G.pull = 1 - Math.pow(1 - rawPull, 2.2); // 처음엔 스윽 당기다 끝에서 팽팽해지는 장궁 장력 곡선
    const tg = nearest(R * 1.3);
    const want = tg ? Math.atan2(tg.y - s.py, tg.x - s.px) : (b.bowA ?? s.aim);
    G.ang = brAng(G.ang, want, Math.min(1, 16 * dt));
    if (G.t >= 0.66) {
      G.ph = 0; G.cd = 3.4; G.pull = 0; G.fade = 0;
      const a = G.ang, x0 = s.px + Math.cos(a) * 20, y0 = s.py - 8 + Math.sin(a) * 14;
      b.gar.push({ x: x0, y: y0, ang: a, vx: Math.cos(a) * 1960, vy: Math.sin(a) * 1960, rc: 0, l: 5.5, hits: new Map(), dmg: brDmg() * 1.7 * (1 + .25 * (s.up.arD | 0)) * 3.5, t: 0, tr: [{ x: x0, y: y0, t: .16 }] });
      sfx('shoot'); sfx('bomb');
      for (let j = 0; j < 3; j++) s.ps.push({ x: x0, y: y0, vx: 0, vy: 0, l: .25 + j * .07, m: .25 + j * .07, c: '#ffd43b', s: 24 + j * 14, k: 'ring' });
    }
  }
  if (!s.lightTrails) s.lightTrails = [];
  for (const g of b.gar) {
    const ox = g.x, oy = g.y;
    g.t += dt; g.l -= dt; g.x += g.vx * dt; g.y += g.vy * dt;
    if (!g.tr) g.tr = [];
    if (!g.seen) g.seen = new Set();
    g.tr.push({ x: g.x, y: g.y, t: .22 });
    for (const q of g.tr) q.t -= dt; while (g.tr.length && g.tr[0].t <= 0) g.tr.shift();

    // 지나간 궤적에 어둠을 밝히는 황금 빛 잔상 세그먼트 기록 (1.8초 유지)
    if (Math.hypot(g.x - ox, g.y - oy) > 2) {
      s.lightTrails.push({ x0: ox, y0: oy, x1: g.x, y1: g.y, l: 1.8, m: 1.8, r: 46 });
      if (s.lightTrails.length > 260) s.lightTrails.shift();
    }

    const lx = s.camX - vhx + 4, rx = s.camX + vhx - 4, ty = s.camY - vhy + 4, by = s.camY + vhy - 4;
    if (g.rc < 10) {   /* 화면 테두리 당구공 반사 (최대 10회) */
      let hitW = false;
      if (g.x < lx || g.x > rx) { g.vx = -g.vx; g.x = clamp(g.x, lx, rx); hitW = true; }
      if (g.y < ty || g.y > by) { g.vy = -g.vy; g.y = clamp(g.y, ty, by); hitW = true; }
      if (hitW) {
        g.rc++; g.seen.clear(); g.ang = Math.atan2(g.vy, g.vx);
        s.ps.push({ x: g.x, y: g.y, vx: 0, vy: 0, l: .3, m: .3, c: '#ffd43b', s: 34, k: 'ring' });
        s.ps.push({ x: g.x, y: g.y, vx: 0, vy: 0, l: .22, m: .22, c: '#fff', s: 20, k: 'ring' });
        sfx('hit');
      }
    } else if (g.x < lx - 40 || g.x > rx + 40 || g.y < ty - 40 || g.y > by + 40) g.l = 0;

    if (Math.random() < .9) s.ps.push({ x: g.x, y: g.y, vx: rnd(-12, 12), vy: rnd(-12, 12), l: .35, m: .35, c: Math.random() < .5 ? '#ffd43b' : '#fff3bf', s: rnd(2, 4), k: 'drop', g: 0 });
    brKillEbu(g.x, g.y, 18);

    for (const e of s.en) {
      if (e.dead || brPzSeg({ x0: ox, y0: oy, x1: g.x, y1: g.y }, e.x, e.y) >= e.r + 16) continue;
      if (g.seen.has(e)) continue;
      g.seen.add(e); // 한 번 관통한 적은 통과하고 다음 목표를 추적!
      const cr = brCrit(7 * (s.up.arCrit | 0)); paintE(e, g.dmg * (cr ? 2 : 1)); brSplash(e.x, e.y, 6, 110); if (cr) addSplat(e.x, e.y, 18, 2);
      if (!e.boss && !(e.trapT > 0)) {
        const km = TUNE.knockMul ?? 1.0;
        e.kx += Math.cos(g.ang) * 95 * km; e.ky += Math.sin(g.ang) * 95 * km;
        e.stunT = Math.max(e.stunT || 0, 0.22);
      }
      brTriFx(['frost', 'bolt', 'boom'], e.x, e.y, e, g.dmg, g.ang);
      s.ps.push({ x: e.x, y: e.y, vx: 0, vy: 0, l: .3, m: .3, c: '#ffd43b', s: 30, k: 'ring' }); sfx('hit');

    }
  }
  b.gar = b.gar.filter(g => g.l > 0);
  if (s.lightTrails.length) {
    for (const lt of s.lightTrails) lt.l -= dt;
    s.lightTrails = s.lightTrails.filter(lt => lt.l > 0);
  }
}
function brArTimers(dt) {
  const b = brArFx();
  for (const z of b.zz) z.t -= dt; b.zz = b.zz.filter(z => z.t > 0);
  for (const z of b.bolts) z.t -= dt; b.bolts = b.bolts.filter(z => z.t > 0);
  for (const e of S.en) if (e.brShkT > 0) { e.brShkT -= dt; e.brShkTk -= dt; if (e.brShkTk <= 0 && !e.dead) { e.brShkTk = .4; paintE(e, brDmg() * .3); if (Math.random() < .6) brZig(e.x - 6, e.y - 24, e.x + 3, e.y + 2); } }
}
function prismStep(dt) {
  const b = S.br; if (!b.prism || !b.prism.length) return;
  for (const q of b.prism) {
    q.l -= dt; q.tk -= dt;
    if (q.tk <= 0) { q.tk = .3; for (const e of S.en) if (!e.dead && !e.bonus && brPzSeg(q, e.x, e.y) < 10 + e.r * .5) paintE(e, brDmg() * .22); }
  }
  b.prism = b.prism.filter(q => q.l > 0);
}
function dropsStep(dt) {
  const b = S.br; if (!b.drops.length) return;
  for (const d of b.drops) {
    d.l -= dt; d.tk -= dt;
    if (d.tk <= 0) { d.tk = .35; for (const e of S.en) if (!e.dead && !e.bonus && Math.hypot(e.x - d.x, e.y - d.y) < d.r + e.r * .6) paintE(e, d.dmg); }
  }
  b.drops = b.drops.filter(d => d.l > 0);
}
function brushStep(dt, st) {
  const s = S, b = s.br; b.t = (b.t || 0) + dt; if (b.cd == null) b.cd = 0; if (!b.ar) b.ar = [];
  if (!dualOn()) { s.ammo = null; s.reload = 0; }   /* 듀얼: 총 탄창 유지 */
  const arrow = bJ() === 'arrow', obs = arrow ? brArR() * 1.3 : brReach() + 60, prev = s.target;
  s.target = nearest(obs) || nearestDangerProj(obs);
  const want = s.target ? Math.atan2(s.target.y - s.py, s.target.x - s.px) : (s.moving ? s.mvAng : null);
  if (want != null) { const diff = Math.atan2(Math.sin(want - s.aim), Math.cos(want - s.aim)); s.aim += clamp(diff, -9 * dt, 9 * dt); }
  if (arrow) arrowStep(dt, st); else twinStep(dt, st);
  dropsStep(dt);
  for (const e of s.en) if (!arrow && e.brStainT > 0) e.brStainT -= dt;
  b.slashes = b.slashes.filter(q => b.t - q.t0 < q.life);
}
/* ---------- 렌더링 ---------- */
const brTintCache = new Map();
function brTinted(img, col) {   // 무지개 색조 입힌 붓 스프라이트 (캐시)
  if (!img || !col) return img;
  let m = brTintCache.get(img); if (!m) brTintCache.set(img, m = {});
  if (m[col]) return m[col];
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = .42; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height);
  return m[col] = c;
}
const BR_LG_IMG = ['brush_red', 'brush_yellow', 'brush_green', 'brush_purple', 'brush_final'];
function brImg(i, n) {   // 견습=brush_basic · 쌍붓 왼=brush_left 오른=brush_right
  const w = A.wpn, f = w.brush_basic || w.sword;
  if (n === 1) return f;
  return (i ? w.brush_right : w.brush_left) || f;
}
function brSprite(x, y, tip, sc, col, al = 1, glow = false, img0 = null) {
  const img = img0 || A.wpn.brush_basic || A.wpn.sword, Ln = 56 * sc;
  ctx.save(); ctx.translate(x, y); ctx.rotate(tip - BR_TIP); ctx.globalAlpha = al;
  if (glow) { const g = ctx.createRadialGradient(Math.cos(BR_TIP) * Ln * .4, Math.sin(BR_TIP) * Ln * .4, 0, Math.cos(BR_TIP) * Ln * .4, Math.sin(BR_TIP) * Ln * .4, 16 * sc); g.addColorStop(0, col + 'cc'); g.addColorStop(1, col + '00'); ctx.fillStyle = g; ctx.fillRect(-Ln, -Ln, Ln * 2, Ln * 2); }
  if (img) { const k = Ln / Math.max(img.width, img.height); ctx.drawImage(img, -img.width * k / 2, -img.height * k / 2, img.width * k, img.height * k); }
  else { ctx.rotate(BR_TIP); ctx.fillStyle = '#b07a4a'; ctx.fillRect(-Ln / 2, -2, Ln * .6, 4); ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(Ln * .22, 0, Ln * .26, 6 * sc, 0, 0, TAU); ctx.fill(); }
  ctx.restore();
}
function drawBrushes(cx, cy, front) {
  const b = S.br; if (!b || !b.pose || (S.mainWpn !== 'brush' && !dualOn()) || bJ() === 'arrow') return;
  const sc = brSc(), n = b.n;
  for (const q of b.pose) {
    if (!!q.front !== front) continue;
    const x = q.x - cx, y = q.y - cy, fn = b.fns && b.fns[q.i], img = brImg(q.i, n);
    if (fn && q.u > .1 && q.u < .62) for (let g = 3; g >= 1; g--) { const P = fn(q.u - g * .04); brSprite(P.x - cx, P.y - cy, P.tip, sc, '#ffb3d9', .14 * (4 - g), false, img); }
    brSprite(x, y, q.tip, sc, '#ffffff', 1, false, img);
  }
}
function drawSlashes(cx, cy) {   // 화면에 직접 스윽 그은 듯한 불규칙 붓털 갈라짐 & 테이퍼 붓자국
  const b = S.br; if (!b) return;
  drawBrFx(cx, cy);
  if (!b.slashes.length) return;
  ctx.save(); ctx.lineCap = 'round';
  for (const q of b.slashes) {
    const age = b.t - q.t0, u = age / q.dur, rev = clamp((u - .10) / .34, 0, 1), fade = clamp((q.life - age) / .45, 0, 1);
    if (rev <= 0) continue;
    const X = q.x - cx, Y = q.y - cy, sd = q.seed || 1;
    const mainCol = PASTEL[Math.floor(sd * 3) % PASTEL.length];
    const subCol = PASTEL[(Math.floor(sd * 3) + 2) % PASTEL.length];

    // 1) 부드러운 수채화 물감 밑바탕 (중간은 도톰, 끝으로 갈수록 뾰족하게 가늘어짐)
    if (q.arc) {
      const [t0, t1] = q.arc, STEPS = 12;
      for (let j = 0; j < STEPS; j++) {
        const f0 = (j / STEPS) * rev, f1 = ((j + 1) / STEPS) * rev;
        if (f1 <= f0) continue;
        const mid = (f0 + f1) * 0.5;
        // 붓터치 테이퍼: 시작 0.45 → 중간 1.15 → 끝 0.15로 갈수록 붓끝처럼 가늘어짐
        const taper = mid < 0.25 ? (0.45 + mid * 2.8) : Math.max(0.12, 1.15 * (1 - Math.pow((mid - 0.25) / 0.75, 1.4)));
        const wob = Math.sin(j * 1.9 + sd * 4) * 2.4;
        ctx.strokeStyle = j % 3 === 0 ? subCol : mainCol;
        ctx.globalAlpha = 0.26 * fade;
        ctx.lineWidth = 17 * q.sc * taper;
        ctx.beginPath();
        ctx.arc(X, Y, q.rho + wob, t0 + (t1 - t0) * f0, t0 + (t1 - t0) * f1, t1 < t0);
        ctx.stroke();
      }

      // 2) 실제 붓모 가닥처럼 갈라지는 불규칙 붓결 스트로크 6가닥 (각 가닥마다 시작·끝 길이와 굵기가 다름)
      for (let h = 0; h < 6; h++) {
        const hSeed = sd * 13.7 + h * 4.3;
        const rOff = (h - 2.5) * 4.2 * q.sc + Math.sin(hSeed) * 2.5;
        const startLag = (Math.abs(Math.sin(hSeed * 1.7)) * 0.14);
        const endCut = 1 - (Math.abs(Math.cos(hSeed * 2.3)) * 0.22); // 가닥마다 끝나는 지점이 불규칙하게 갈라짐
        const subSegs = 8;
        ctx.strokeStyle = h === 2 ? '#ffffff' : (h % 2 === 0 ? mainCol : subCol);
        for (let s2 = 0; s2 < subSegs; s2++) {
          const p0 = startLag + (s2 / subSegs) * (endCut - startLag) * rev;
          const p1 = startLag + ((s2 + 1) / subSegs) * (endCut - startLag) * rev;
          if (p1 <= p0) continue;
          const prog = (p0 + p1) * 0.5 / Math.max(0.1, endCut);
          const wTap = Math.max(0.15, Math.sin(Math.min(1, prog) * Math.PI * 0.85 + 0.25));
          ctx.globalAlpha = (h === 2 ? 0.35 : 0.42) * fade * (1 - prog * 0.45);
          ctx.lineWidth = (1.6 + (h % 3) * 1.1) * q.sc * wTap;
          ctx.beginPath();
          ctx.arc(X, Y, q.rho + rOff, t0 + (t1 - t0) * p0, t0 + (t1 - t0) * p1, t1 < t0);
          ctx.stroke();
        }
      }

      // 3) 붓을 휘두르며 톡톡 튄 불규칙 미세 물감 방울 7개
      for (let k = 0; k < 7; k++) {
        const kSeed = sd * 7.1 + k * 3.1;
        const f = clamp(0.15 + ((k * 0.13 + Math.abs(Math.sin(kSeed)) * 0.1) * rev), 0, rev);
        const an = t0 + (t1 - t0) * f;
        const rr = q.rho + Math.sin(kSeed * 2.4) * 16 * q.sc;
        const dotR = (1.1 + (k % 3) * 0.9) * q.sc;
        ctx.globalAlpha = 0.52 * fade;
        ctx.fillStyle = k % 2 === 0 ? mainCol : '#ffffff';
        ctx.beginPath(); ctx.arc(X + Math.cos(an) * rr, Y + Math.sin(an) * rr, dotR, 0, TAU); ctx.fill();
      }
    }
  }
  ctx.restore();
}
function brArCell(set, cell) {
  const ar = A.wpn.arrows || {}, ev = (S && bE()) || '';
  if (ev === 'ABCD' && ar.final && ar.final.length) return ar.final[0];
  if (ev.length >= 2) {
    const map = { A: 'flower', B: 'star', C: 'crystal', D: 'thunder' };
    const merged = [];
    for (const ch of ev) { const arr = ar[map[ch]]; if (arr && arr.length) merged.push(...arr); }
    if (merged.length) return merged[(cell | 0) % merged.length];
  }
  const sh = ar[set] || ar.basic;
  if (!sh || !sh.length) return null;
  return sh[(cell | 0) % sh.length] || sh[0] || null;
}
function brDrawCv(cv, L) { const k = L / Math.max(cv.width, cv.height); ctx.drawImage(cv, -cv.width * k / 2, -cv.height * k / 2, cv.width * k, cv.height * k); }
function brBowImg() {
  const bw = A.wpn.bows || {}, U = S.up, ev = bE() || '';
  if (ev === 'ABCD' && bw.final) return bw.final;
  const map = { A: 'flower', B: 'star', C: 'crystal', D: 'thunder' };
  const parts = Array.from(ev).map(c => map[c]).filter(Boolean);
  if (parts.length >= 2) {
    const key = parts.join('+');
    if (bw[key]) return bw[key];
  }
  if ((U.arD | 0) > 0 && bw.thunder) return bw.thunder;
  if ((U.arC | 0) > 0 && bw.crystal) return bw.crystal;
  if ((U.arB | 0) > 0 && bw.star) return bw.star;
  if ((U.arA | 0) > 0 && bw.flower) return bw.flower;
  return bw.basic || null;
}
function drawBrushWorld(cx, cy) {   // 다색 파스텔 물감 흩뿌림 장판 · 포물선 붓화살
  const b = S.br; if (!b) return;
  ctx.save();
  ctx.lineCap = 'round';
  for (const d of b.drops) {
    const k = clamp(d.l / d.m, 0, 1), x = d.x - cx, y = d.y - cy, fade = Math.min(1, k * 1.8);
    // 여러 파스텔톤 물감 덩어리가 각각 다른 색으로 바닥에 흩어진 모습
    for (const bl of (d.blobs || [])) {
      ctx.save();
      ctx.translate(x + bl.dx, y + bl.dy); ctx.rotate(bl.rot);
      ctx.scale(1, bl.ry / Math.max(1, bl.rx));
      const g = ctx.createRadialGradient(0, 0, bl.rx * 0.15, 0, 0, bl.rx * 1.15);
      g.addColorStop(0, bl.col);
      g.addColorStop(0.65, bl.col);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalAlpha = 0.36 * fade;
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, bl.rx * 1.15, 0, TAU); ctx.fill();
      ctx.restore();
    }
    // 바닥에 툭 떨어져 누운 붓화살 (서서히 투명해지며 소멸)
    ctx.globalAlpha = fade;
    ctx.save(); ctx.translate(x + 2, y + 2); const dcv = brArCell(d.set, d.cell);
    if (dcv) { ctx.rotate(d.ang * 0.35 - 0.25 - dcv._rot); brDrawCv(dcv, 38); }
    else { ctx.rotate(d.ang * 0.35 - 0.25);
    ctx.fillStyle = '#b07a4a'; ctx.fillRect(-10, -1.3, 14, 2.6);
    ctx.fillStyle = BR_COL[d.col % 5]; ctx.beginPath(); ctx.ellipse(7, 0, 5.5, 3, 0, 0, TAU); ctx.fill();
    ctx.lineWidth = 0.8; ctx.strokeStyle = '#6e4f3a'; ctx.stroke(); }
    ctx.restore();
  }
  for (const a of (b.ar || [])) {
    const x = a.x - cx, y = a.y - cy;
    if (a.sky > 0) {
      const k = clamp(a.skyT / a.sky, 0, 1);
      const col = RAINBOW[a.col % 7];
      const tilt = a.tilt || -0.14;
      const fallDist = 260, len = 85;
      const headX = x + Math.sin(tilt) * (1 - k) * fallDist;
      const headY = y - Math.cos(tilt) * (1 - k) * fallDist;
      const tailX = headX + Math.sin(tilt) * len;
      const tailY = headY - Math.cos(tilt) * len;

      // 1) 바닥 착지 예고 빛 고리 (레이저가 다가올수록 선명하게 수렴)
      ctx.save();
      ctx.globalAlpha = 0.25 + 0.45 * k;
      ctx.strokeStyle = col; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(x, y, 14 * (1.3 - k * 0.6), 7 * (1.3 - k * 0.6), 0, 0, TAU); ctx.stroke();

      // 2) 외곽 파스텔 글로우 레이저 빔
      const lg = ctx.createLinearGradient(tailX, tailY, headX, headY);
      lg.addColorStop(0, 'rgba(255,255,255,0)');
      lg.addColorStop(0.55, col);
      lg.addColorStop(1, '#ffffff');
      ctx.globalAlpha = 0.72 * Math.min(1, k * 3);
      ctx.strokeStyle = lg; ctx.lineWidth = 6.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(tailX, tailY); ctx.lineTo(headX, headY); ctx.stroke();

      // 3) 중심 순백색 고휘도 레이저 코어 + 선단 빛방울
      ctx.globalAlpha = 0.95 * Math.min(1, k * 3);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo((tailX + headX) * 0.5, (tailY + headY) * 0.5); ctx.lineTo(headX, headY); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(headX, headY, 3.2, 0, TAU); ctx.fill();
      ctx.restore();
      continue;
    }
    const hz = a.hz != null ? a.hz : Math.sin(clamp(a.trav / a.R, 0, 1) * Math.PI) * a.hops;
    ctx.globalAlpha = .22; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(x, y + 4, 5, 2.2, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
    ctx.save(); ctx.translate(x, y - hz); const acv = brArCell(a.set, a.cell);
    if (acv) { ctx.rotate(a.ang - acv._rot); brDrawCv(acv, 41); }
    else { ctx.rotate(a.ang);
    ctx.fillStyle = '#b07a4a'; ctx.fillRect(-10, -1.3, 14, 2.6);
    ctx.fillStyle = BR_COL[a.col]; ctx.beginPath(); ctx.ellipse(7, 0, 6, 3.2, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#6e4f3a'; ctx.lineWidth = .8; ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(5, -1.5, 3, 1); }
    ctx.restore();
  }
  if (bJ() === 'arrow') {   /* 3단 합체 · ABCD 이펙트 */
    ctx.lineJoin = 'round';
    for (const z of (b.zz || [])) { const f = clamp(z.t / z.life, 0, 1); ctx.beginPath(); z.pts.forEach((q, i) => i ? ctx.lineTo(q.x - cx, q.y - cy) : ctx.moveTo(q.x - cx, q.y - cy)); ctx.globalAlpha = .9 * f; ctx.strokeStyle = '#ffd43b'; ctx.lineWidth = 3.4; ctx.stroke(); ctx.globalAlpha = f; ctx.strokeStyle = '#fffbe0'; ctx.lineWidth = 1.2; ctx.stroke(); }
    for (const z of (b.bolts || [])) {   // 황금 낙뢰 줄기
      const f = clamp(z.t / z.life, 0, 1), x = z.x - cx, y = z.y - cy, top = y - (z.mini ? 90 : 220); ctx.beginPath(); ctx.moveTo(x + 8, top);
      const n = 7; for (let i = 1; i <= n; i++) ctx.lineTo(x + (i === n ? 0 : (i % 2 ? -1 : 1) * rnd(6, 14)), top + (y - top) * i / n);
      ctx.globalAlpha = .55 * f; ctx.strokeStyle = '#ffd43b'; ctx.lineWidth = z.mini ? 4 : 8; ctx.stroke(); ctx.globalAlpha = f; ctx.strokeStyle = '#fff'; ctx.lineWidth = z.mini ? 1.4 : 2.4; ctx.stroke();
    }
    for (const g of (b.gar || [])) {   // 당근 특공대 카르마 초월 신궁: 단일 황금 빛의 화살 + 반사 궤적
      ctx.save(); ctx.lineCap = 'round';
      const tr = g.tr || [];
      for (let i = 1; i < tr.length; i++) {
        const p0 = tr[i - 1], p1 = tr[i], f = clamp(p1.t / .16, 0, 1);
        if (Math.hypot(p1.x - p0.x, p1.y - p0.y) > 450) continue;
        ctx.globalAlpha = 0.42 * f; ctx.strokeStyle = '#ffd43b'; ctx.lineWidth = 4.5 * f;
        ctx.beginPath(); ctx.moveTo(p0.x - cx, p0.y - cy - 8); ctx.lineTo(p1.x - cx, p1.y - cy - 8); ctx.stroke();
        ctx.globalAlpha = 0.75 * f; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6 * f;
        ctx.beginPath(); ctx.moveTo(p0.x - cx, p0.y - cy - 8); ctx.lineTo(p1.x - cx, p1.y - cy - 8); ctx.stroke();
      }
      ctx.globalAlpha = 1; ctx.translate(g.x - cx, g.y - cy - 8); ctx.rotate(g.ang);
      ctx.lineJoin = 'miter'; ctx.lineCap = 'butt';
      ctx.strokeStyle = 'rgba(255,207,51,.28)'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-38, 0); ctx.lineTo(48, 0); ctx.stroke();   /* 블러 대신 반투명 덧선 */
      ctx.strokeStyle = '#ffd43b'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(-38, 0); ctx.lineTo(48, 0); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(-36, 0); ctx.lineTo(48, 0); ctx.stroke();
      ctx.fillStyle = '#ffd43b';
      ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(-43, -4.2); ctx.lineTo(-39, 0); ctx.lineTo(-43, 4.2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd43b';
      ctx.beginPath(); ctx.moveTo(68, 0); ctx.lineTo(49, -4.4); ctx.lineTo(44, 0); ctx.lineTo(49, 4.4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(62, 0); ctx.lineTo(50, -2.0); ctx.lineTo(47, 0); ctx.lineTo(50, 2.0); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}
function drawBow(x, y) {   // 머리 위 무지개 붓활 (양끝에 파스텔 붓모 장식 + 시위에서 실제 화살 당김)
  const b = S.br; if (!b || (S.mainWpn !== 'brush' && !dualOn()) || bJ() !== 'arrow') return;
  const a = b.bowA == null ? S.aim : b.bowA, pull = b.pull || 0, rel = b.rel || 0;
  const Gc = b.gi && b.gi.ph > 0 ? b.gi : null;
  if (Gc) {
    const drawKarmaArrow = (ox, oy, vibY = 0) => {
      ctx.lineJoin = 'miter'; ctx.lineCap = 'butt';
      // 1) 날씬하고 긴 황금 빛줄기 화살대 (두께 2.4px)
      ctx.strokeStyle = '#ffd43b'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(ox - 38, oy + vibY); ctx.lineTo(ox + 48, oy + vibY); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(ox - 36, oy + vibY); ctx.lineTo(ox + 48, oy + vibY); ctx.stroke();

      // 2) 뒤쪽 날씬한 V자 꼬리 깃
      ctx.fillStyle = '#ffd43b';
      ctx.beginPath();
      ctx.moveTo(ox - 30, oy + vibY);
      ctx.lineTo(ox - 43, oy + vibY - 4.2);
      ctx.lineTo(ox - 39, oy + vibY);
      ctx.lineTo(ox - 43, oy + vibY + 4.2);
      ctx.closePath(); ctx.fill();

      // 3) 앞쪽 날씬하고 예리한 긴 다이아몬드 마름모 화살촉 (폭 8.4px · 길이 24px)
      ctx.fillStyle = '#ffd43b';
      ctx.beginPath();
      ctx.moveTo(ox + 68, oy + vibY);
      ctx.lineTo(ox + 49, oy + vibY - 4.4);
      ctx.lineTo(ox + 44, oy + vibY);
      ctx.lineTo(ox + 49, oy + vibY + 4.4);
      ctx.closePath(); ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(ox + 62, oy + vibY);
      ctx.lineTo(ox + 50, oy + vibY - 2.0);
      ctx.lineTo(ox + 47, oy + vibY);
      ctx.lineTo(ox + 50, oy + vibY + 2.0);
      ctx.closePath(); ctx.fill();
    };

    ctx.save(); ctx.translate(x, y - 4);
    ctx.fillStyle = 'rgba(255,207,51,.13)'; ctx.beginPath(); ctx.arc(0, 0, 40, 0, TAU); ctx.fill();   /* 블러 대신 반투명 원 */
    if (Gc.ph === 1) {
      // 1단계: 12시 방향에서 출발해 한 바퀴 회전하며 2단계 시작 위치(ox = 22)와 정확히 맞닿음
      ctx.rotate(Gc.ang);
      drawKarmaArrow(22, 0, 0);
    } else {
      // 2단계: 길고 우아한 황금 장궁(H = 66) + 시위가 당겨지며 화살이 뒤로 후퇴 후 진동!
      const p = Gc.pull || 0;
      const vibX = p >= 0.96 ? Math.sin(T * 145) * 1.4 : 0;
      const vibY = p >= 0.96 ? Math.cos(T * 130) * 1.1 : 0;
      ctx.rotate(Gc.ang);

      const H_ = 66; // 길고 우아하게 뻗은 장궁(Longbow) 반높이
      const tipX = -16 - p * 4; // 시위를 당길수록 활 양끝도 살짝 뒤로 휘어지는 탄성
      const ctrlX = 24 - p * 3;
      const gripX = ctrlX * 0.58;
      const sx = tipX - p * 26 + vibX; // p=0(일자 시위) → p=1(팽팽하게 당겨짐)

      // 장궁 본체와 십자 문양은 부드럽게 페이드인
      ctx.save();
      ctx.globalAlpha = Gc.fade != null ? Gc.fade : 1;

      // 은은한 조준 원형 가이드
      ctx.save();
      ctx.globalAlpha *= 0.22; ctx.strokeStyle = '#fff9db'; ctx.lineWidth = 1.0;
      ctx.beginPath(); ctx.arc(gripX, 0, 38, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.arc(gripX, 0, 24, 0, TAU); ctx.stroke();
      ctx.restore();

      // 1) 길고 우아한 S자 리커브 장궁 활대 (슬림 3.6px)
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#f59f00'; ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.moveTo(tipX, -H_);
      ctx.bezierCurveTo(tipX + 2, -H_ * 0.76, ctrlX, -H_ * 0.44, gripX, 0);
      ctx.bezierCurveTo(ctrlX, H_ * 0.44, tipX + 2, H_ * 0.76, tipX, H_);
      ctx.stroke();
      ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 2.0; ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.8; ctx.stroke();

      // 2) 장궁 양끝 하얀 시위 고리 구슬
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(tipX, -H_, 2.1, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(tipX, H_, 2.1, 0, TAU); ctx.fill();

      // 3) 시위 당김 선 (p=0 일자에서 시작 → 뒤로 V자로 당겨짐)
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(tipX, -H_); ctx.lineTo(sx, vibY); ctx.lineTo(tipX, H_); ctx.stroke();

      // 4) 활 중앙 십자(+) 성물 문양 링 (반지름 10px)
      ctx.fillStyle = 'rgba(255, 224, 102, 0.20)';
      ctx.beginPath(); ctx.arc(gripX, 0, 10, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#ffd43b'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(gripX, 0, 10, 0, TAU); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.arc(gripX, 0, 10, 0, TAU); ctx.stroke();
      ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(gripX - 9, 0); ctx.lineTo(gripX + 9, 0);
      ctx.moveTo(gripX, -9); ctx.lineTo(gripX, 9);
      ctx.stroke();
      ctx.restore();

      // 5) 시위에 메겨진 날씬한 황금 화살 (p=0 일 때 1단계 회전 끝 위치 ox=22 와 완벽 일치 → 시위와 함께 뒤로 당겨짐!)
      drawKarmaArrow(sx + 38, 0, vibY);
    }
    ctx.restore();
  }
  ctx.save(); ctx.translate(x, y - 68 + Math.sin(T * 3.5) * 3); ctx.rotate(a); ctx.globalAlpha = .92;
  const bi = brBowImg();
  if (bi) {
    const ev = bE() || '', evLen = ev.length;
    const bowSz = brFull() ? 116 : (evLen >= 2 ? 108 : 103);
    const k = bowSz / Math.max(bi.width, bi.height);
    const dw = bi.width * k, dh = bi.height * k;
    const tipY = dh * 0.42;
    const anchorX = -dw * 0.28;
    const sx = anchorX - pull * 19 + rel * 11;

    // 1) 활 양끝(anchorX, ±tipY)에서 시위 중앙(sx, 0)까지 V자 활시위 당김
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(110, 79, 58, 0.55)'; ctx.lineWidth = 3.0;
    ctx.beginPath(); ctx.moveTo(anchorX, -tipY); ctx.lineTo(sx, 0); ctx.lineTo(anchorX, tipY); ctx.stroke();
    ctx.strokeStyle = brFull() ? '#fff9db' : '#ffffff'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(anchorX, -tipY); ctx.lineTo(sx, 0); ctx.lineTo(anchorX, tipY); ctx.stroke();

    // 2) 활 본체 스프라이트 (모든 활 동일 수직 정렬 + 탄성 압축)
    ctx.save();
    ctx.scale(1 + pull * 0.06 - rel * 0.05, 1 - pull * 0.04 + rel * 0.04);
    ctx.drawImage(bi, Math.round(-dw / 2), Math.round(-dh / 2), Math.round(dw), Math.round(dh));
    ctx.restore();

    // 3) 시위 중앙에 메겨진 화살(+35% 확대) & 조합별 발사 반동 파동
    if (pull > .08) {
      const acv = brArCell(brArSet(), (S.br.vol | 0) % 9);
      ctx.save(); ctx.translate(sx + 20, 0);
      if (acv) { ctx.rotate(-acv._rot); brDrawCv(acv, 43); }
      else { ctx.fillStyle = '#b07a4a'; ctx.fillRect(-20, -1.6, 40, 3.2); }
      ctx.restore();
    }
    if (rel > 0) {
      const rf = rel / .18;
      ctx.globalAlpha = rf;
      ctx.strokeStyle = brFull() ? RAINBOW[Math.floor(T * 20) % 7] : (evLen >= 2 ? '#ffe066' : '#ffffff');
      ctx.lineWidth = brFull() ? 3.0 : 2.5;
      ctx.beginPath(); ctx.arc(anchorX + 14, 0, 12 + (1 - rf) * 15, -.85, .85); ctx.stroke();
      if (evLen >= 3) {
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(anchorX + 14, 0, 7 + (1 - rf) * 10, -.7, .7); ctx.stroke();
      }
    }
    ctx.restore(); return;
  }

  /* 활 스프라이트가 없을 때의 도형 폴백 (무지개 활채 + 양끝 붓모) */
  const H_ = 23, bend = 10 - pull * 4 + rel * 12;
  const bpath = () => { ctx.beginPath(); ctx.moveTo(-6, -H_); ctx.bezierCurveTo(bend + 6, -H_ * .55, bend + 6, H_ * .55, -6, H_); };
  const bg = ctx.createLinearGradient(0, -H_, 0, H_); RAINBOW.forEach((c, i) => bg.addColorStop(i / 6, c));
  ctx.lineCap = 'round'; ctx.strokeStyle = '#6e4f3a'; ctx.lineWidth = 6.5; bpath(); ctx.stroke();
  ctx.strokeStyle = bg; ctx.lineWidth = 4.2; bpath(); ctx.stroke();
  for (const [dir, tipCol] of [[-1, '#ff85b3'], [1, '#74c0fc']]) {
    ctx.save(); ctx.translate(-6, dir * H_); ctx.rotate(dir * 2.25);
    ctx.fillStyle = '#d4a359'; ctx.fillRect(-2, -2.2, 4, 4.4);
    ctx.fillStyle = tipCol; ctx.beginPath(); ctx.moveTo(2, -2.5); ctx.quadraticCurveTo(9, -3.5, 13, 0); ctx.quadraticCurveTo(9, 3.5, 2, 2.5); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 1; ctx.strokeStyle = '#6e4f3a'; ctx.stroke();
    ctx.restore();
  }

  // 빛의 활시위 & 시위에 메겨진 붓 화살
  const sx = -6 - pull * 13 + rel * 9;
  ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(-6, -H_); ctx.lineTo(sx, 0); ctx.lineTo(-6, H_); ctx.stroke();
  if (pull > .1) {
    ctx.fillStyle = '#b07a4a'; ctx.fillRect(sx, -1.2, 16, 2.4);
    ctx.fillStyle = BR_COL[(S.br.vol | 0) % 5]; ctx.beginPath(); ctx.ellipse(sx + 18, 0, 5, 3, 0, 0, TAU); ctx.fill();
    ctx.lineWidth = 0.8; ctx.strokeStyle = '#6e4f3a'; ctx.stroke();
  }
  if (rel > 0) {
    ctx.globalAlpha = rel / .18; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(sx + 8, 0, 8 + (1 - rel / .18) * 10, -.8, .8); ctx.stroke();
  }
  ctx.restore();
}
function atlFire(dt, st) {
  const s = S, a = st.a, U = s.up, BASE_TURN = 7;
  const sgR = U.sgRange | 0, rfR = U.rfRange | 0;
  const ev = (a.sg || a.rf) ? (gE() || '') : '', E = (x, y) => ev.includes(x) && ev.includes(y);
  const sgBMul = a.sg ? (1 + .15 * (U.sgB | 0)) : 1;
  const rngMul = (TUNE.rangeMul || 1) * (a.sg ? .363 * (1 + .35 * sgR) * sgBMul * (s.mode === 'forest' ? FOREST_BAL.range.shotgun : 1) : a.rf ? .81 * (1 + .15 * rfR) * (1 + .06 * (U.rfSpeed | 0)) * (s.mode === 'forest' ? FOREST_BAL.range.rifle : 1) : (s.mode === 'forest' ? FOREST_BAL.range.rifle : 1));
  const scanMul = a.sg ? rngMul * 1.5 : rngMul;
  const prevTg = s.target;
  s.target = nearest(300 * scanMul) || nearestDangerProj(300 * scanMul);
  const want = s.target ? Math.atan2(s.target.y - s.py, s.target.x - s.px) : (s.moving ? s.mvAng : null);
  const turn = BASE_TURN * (1 + .05 * a.grip + .1 * U.reloadaim + .32 * (U.rfTurn | 0));
  let diff = 0; if (want != null) { diff = Math.atan2(Math.sin(want - s.aim), Math.cos(want - s.aim)); s.aim += clamp(diff, -turn * dt, turn * dt); diff = Math.atan2(Math.sin(want - s.aim), Math.cos(want - s.aim)); }
  const amax = atlAmmoMax(); if (s.ammo == null) { s.ammo = amax; s.ammoMax = amax; }
  if (amax > s.ammoMax) { s.ammo += amax - s.ammoMax; } s.ammoMax = amax; s.ammo = Math.min(s.ammo, amax);
  const rfRelBonus = (1 + .12 * (U.rfRate | 0) + .10 * (U.rfTurn | 0) + .15 * (U.rfB | 0));
  const relSpd = (1 + .05 * a.spring + .12 * atlP('fire') + .04 * (U.infFire | 0) + .1 * s.up.reloadaim + .35 * (U.sgReload | 0)) * rfRelBonus * (s.musicT > 0 ? 1.25 + .1 * U.music : 1) * (a.rf && E('A', 'B') ? 2 : 1) * (1 + .2 * (U.preReload | 0)) * (1 + .1 * (U.permReload | 0)) * (1 + .08 * (U.sgCount | 0) + .10 * (U.sgC | 0));
  const stationary = !s.moving && Math.hypot(s.pvx, s.pvy) < 12;
  const sprayFire = a.rf && stationary && (U.rfD | 0) > 0;
  if (s.reload > 0) {
    if (s.tacRel && (s.target || sprayFire) && s.ammo > 0) { s.reload = 0; s.tacRel = false; }   /* 전술 재장전 중 적 접근 시 남은 탄환 즉시 사격! */
    else { s.reload -= dt * relSpd; if (s.reload <= 0) { s.reload = 0; s.tacRel = false; s.ammo = amax; sfx('pick'); } }
  } else if (!s.target && !sprayFire && s.ammo < amax && !(s.sgQ && s.sgQ.length)) {
    s.reloadMax = tv('reloadSec') * (s.mode === 'forest' ? FOREST_BAL.reloadMul : 1); s.reload = s.reloadMax; s.tacRel = true;   /* 사거리 내 적이 없으면 최대 탄환 준비를 위해 자동 재장전 */
  }
  s.fireT -= dt;
  const bspd = 200 * (TUNE.buSpdMul || 1) * (1 + .2 * (U.preFire | 0)) * (a.sg ? 1.5 * (1 + .12 * sgR + .08 * (U.sgC | 0)) * (1 + .08 * (U.rfRate | 0)) : a.rf ? 2.0 * (1 + .22 * (U.rfSpeed | 0)) * (1 + .08 * (U.rfRate | 0) + .12 * (U.rfA | 0) + .10 * (U.rfC | 0)) : 1);
  const volley = (tg) => {
    const base0 = tg ? Math.atan2(tg.y - s.py, tg.x - s.px) : s.aim;
    const A_ = a.sg ? U.sgA | 0 : 0, B_ = a.sg ? U.sgB | 0 : 0, D_ = a.sg ? U.sgD | 0 : 0, pA = a.rf ? U.rfA | 0 : 0, pC = a.rf ? U.rfC | 0 : 0, pD = a.rf ? U.rfD | 0 : 0;
    const n = a.sg ? 3 + 2 * (U.sgCount | 0) : (st.shots + 2 * (U.sgCount | 0));   /* 교차 스킬: 라이플도 sgCount 선택 시 다발 발사 적용 */
    const fSpread = (a.sg && s.mode === 'forest') ? FOREST_BAL.spread : 1;   /* 산탄 사거리 확장 대가: 탄퍼짐 각도 +22% */
    const baseSpread = (a.sg || (U.sgCount | 0) > 0) ? Math.min(0.66, (0.18 + 0.045 * n) * fSpread) / (1 + 0.12 * sgR) : 0;
    const sp = n > 1 ? (baseSpread ? baseSpread / (n - 1) : .14) : 0;
    const fLife = s.mode === 'forest' ? (a.sg ? FOREST_BAL.range.shotgun : FOREST_BAL.range.rifle) : 1;
    const life = (a.sg ? .363 * (1 + .35 * sgR) * sgBMul : a.rf ? .90 * (1 + .15 * rfR) * (1 + .06 * (U.rfSpeed | 0)) : 1.1) * (a.sg ? (1 + .06 * (U.rfSpeed | 0)) : (1 + .35 * sgR)) * fLife;
    let dm = st.dmg * (a.sg ? 1.15 * (1 + .08 * (U.rfSpeed | 0)) : a.rf ? 1.1 * (1 + .08 * (U.rfSpeed | 0)) : 1); dm *= 1 + .45 * A_;
    const gold = pD > 0 && stationary; if (gold) dm *= [1.4, 1.75, 2.1][pD - 1];
    const isFirstCrit = (U.rfTurn | 0) > 0 && s.firstShot;
    if (isFirstCrit) s.firstShot = false;
    const rbwSeq = (a.rf && ev.length >= 3 && E('B', 'D')) ? (s.rbwIdx = ((s.rbwIdx || 0) + 1) % 7) : -1;
    const evf = ev ? { rbw: a.rf && E('A', 'B'), rbwSeq, prism: a.rf && E('A', 'C'), rail: a.rf && E('A', 'D') && stationary, split: a.rf && E('B', 'C'), stack: a.rf && E('C', 'D'),
      shock: false, kn2: false, multi: false, acc: a.sg && E('B', 'C'), trapAll: a.sg && E('B', 'D'), baby: a.sg && E('B', 'D'), pop15: a.sg && E('C', 'D'), chain: a.sg && ev.includes('B') && ev.includes('C') && ev.includes('D') } : null;
    if (evf && evf.rail) dm *= 2.5;
    for (let k = 0; k < n; k++) {
      const rfSpread = a.rf ? ((stationary && E('B', 'D')) ? rnd(-0.13, 0.13) : rnd(-0.06, 0.06)) : 0;
      const an = base0 + (k - (n - 1) / 2) * sp + (a.rf ? rfSpread : rnd(-.02, .02));
      s.bu.push({ x: s.px + Math.cos(an) * 12, y: s.py + Math.sin(an) * 12, vx: Math.cos(an) * bspd, vy: Math.sin(an) * bspd, l: life, dmg: dm, img: rint(0, Math.max(0, (A.bubble.length || 8) - 1)),
        sz: (1 + .12 * a.xl) * (1 + .3 * A_), hr: 5 * (1 + .3 * A_), bub: false, pl: pA ? pA + 1 : (a.rf && s.mode === 'forest' ? FOREST_BAL.rifleBasePierce : 1), bn: a.sg ? B_ : pC, rf: !!a.rf, sg: !!a.sg,
        kn: (a.sg ? 1.15 : 1) * (1 + .45 * (U.sgKnock | 0)) * (evf && evf.kn2 ? 2 : 1), knWave: U.sgKnock | 0,
        stn: (TUNE.stunDur ?? .22) + ((U.sgKnock | 0) > 0 ? .05 + .06 * (U.sgKnock | 0) : 0), cage: (evf && evf.trapAll) ? Math.max(D_, 1) : D_, gold, big: A_ > 0, evf, rail: !!(evf && evf.rail),
        forceCrit: isFirstCrit, rfSpdLv: U.rfSpeed | 0, rfRngLv: rfR, ox: s.px, oy: s.py });
    }
    if (a.sg && A_ > 0 && E('A', 'C')) {
      const gt = nearestEx(300 * rngMul, s.lastGrTg) || s.target; if (gt) { s.lastGrTg = gt; lobSg(gt, A_); }
    }
  };
  if (!s.sgQ) s.sgQ = [];
  if (s.sgQ.length) {
    for (const q of s.sgQ) { q.t -= dt; if (q.t <= 0) { q.done = true; if (s.target) { const tg2 = nearestEx(300 * rngMul, s.lastTg) || s.target; s.lastTg = tg2; volley(tg2); s.muzzle = .08; sfx('shoot'); } } }
    s.sgQ = s.sgQ.filter(q => !q.done);
  }
  const gunInView = !s.target || s.mode !== 'forest' || s.target.y >= FOREST_BAL.shootMinY;
  if ((s.target || sprayFire) && gunInView && s.fireT <= 0 && !(s.reload > 0) && s.ammo > 0 && (sprayFire || Math.abs(diff) < .14)) {
    const evBD = a.rf && stationary && E('B', 'D'), evAD = a.rf && E('A', 'D');
    const freeAmmo = (evBD && Math.random() < .5) || (evAD && Math.random() < .35);
    s.fireT = st.fi / (a.rf && E('A', 'B') ? 1.4 : 1) / (evBD ? 1.5 : 1) / (a.rf && stationary && (U.rfD | 0) > 0 ? 1 + .15 * (U.rfD | 0) : 1); s.muzzle = .08; sfx('shoot'); if (!freeAmmo) s.ammo--;
    s.lastTg = s.target; volley();
    if (a.sg && E('A', 'C')) { const fx_ = s.px + Math.cos(s.aim) * 34, fy_ = s.py + Math.sin(s.aim) * 34; s.ps.push({ x: fx_, y: fy_, vx: 0, vy: 0, l: .35, m: .35, c: '#ffd0ea', s: 40, k: 'ring' }, { x: fx_, y: fy_, vx: 0, vy: 0, l: .5, m: .5, c: '#c8e7ff', s: 62, k: 'ring' }); }
    const nb = a.sg ? (U.sgC | 0) : 0; for (let i = 1; i <= nb; i++) s.sgQ.push({ t: .09 * i }); s.fireT += nb * .09;
    if (s.ammo <= 0) { s.reloadMax = tv('reloadSec') * (s.mode === 'forest' ? FOREST_BAL.reloadMul : 1); s.reload = s.reloadMax; s.tacRel = false; }
  }
}
function nearestEx(maxd, ex) {   // ex 를 제외한 가장 가까운 적 (분산 조준)
  let best = null, bd = maxd * maxd;
  for (const e of S.en) { if (e.dead || e === ex) continue; const d = (e.x - S.px) ** 2 + (e.y - S.py) ** 2; if (d < bd) { bd = d; best = e; } }
  return best;
}
const sgEv = (x, y) => { const ev = (gJ() === 'shotgun') ? (gE() || '') : ''; return ev.includes(x) && ev.includes(y); };
function lobSg(tg, L, o) {   // 🔵 왕방울 유탄: 포물선으로 던지는 무지개 왕방울
  const fl = { chain: sgEv('A', 'B') ? 3 : 0, trapAll: sgEv('A', 'D'), slowPud: sgEv('A', 'D'), evf: { pop15: sgEv('C', 'D'), baby: sgEv('B', 'D'), chain: (gE() || '').includes('B') && (gE() || '').includes('C') && (gE() || '').includes('D') } };
  S.gr.push(Object.assign({ x: S.px, y: S.py, tx: tg.x, ty: tg.y, t: 0, T: .75, L, rb: true, hh: 96, r: 54 + 8 * L, pl: 3, pr: 38 + 4 * L, dm: 1, pm: 1 }, fl, o || {}));
  sfx('shoot');
}
function grenBoom(g, st) {   // 유탄 착지 폭발 (+장판, AB 연쇄 바운스, AD 일괄 감옥)
  const s = S, L = g.L, r = g.r || 50 + 6 * L, dm = st.dmg * (3 + .6 * L) * (g.dm || 1), hit = new Set();
  sfx('bomb'); s.shake = Math.max(s.shake, .12); burst(g.tx, g.ty, g.rb ? 26 : 18, true); addSplat(g.tx, g.ty, 26 + (g.r || 50) * .3, 3);
  if (g.rb) for (let i = 0; i < 7; i++) s.ps.push({ x: g.tx, y: g.ty, vx: 0, vy: 0, l: .3 + i * .04, m: .3 + i * .04, c: RAINBOW[i], s: r * (.5 + i * .08), k: 'ring' });
  else s.ps.push({ x: g.tx, y: g.ty, vx: 0, vy: 0, l: .4, m: .4, c: '#ffd27a', s: r, k: 'ring' });
  for (const e of s.en) if (!e.dead && Math.hypot(e.x - g.tx, e.y - g.ty) < r + e.r) {
    hit.add(e); paintE(e, dm);
    if (!e.boss) { const gx = e.x - g.tx, gy = e.y - g.ty, gd = Math.hypot(gx, gy) || 1, gk = 110 * (1 + .10 * L); e.kx += gx / gd * gk; e.ky += gy / gd * gk; }   /* 왕방울 폭발 넉백 (+10%/Lv) */
    if (g.trapAll && !e.boss && !(e.trapT > 0)) { e.trapT = 1.4; e.trapLv = Math.max(1, s.up.sgD | 0); e.trapEvf = g.evf || null; e.trapGen = 0; e.stunT = Math.max(e.stunT || 0, 1.4); }
  }
  s.pu.push({ x: g.tx, y: g.ty, l: g.pl || 3 + .4 * L, m: g.pl || 3 + .4 * L, r: (g.pr || 34 + 3 * L) * (g.pm || 1), tick: 0, L, rb: g.rb, slow: g.slowPud });
  if (g.chain > 0) {   // 🏀 AB: 착지 후 240px 내 다른 적에게 포물선 바운스 (폭발 ×0.8 · 장판 ×0.75)
    let best = null, bd = 240 * 240;
    for (const e of s.en) { if (e.dead || hit.has(e)) continue; const d = (e.x - g.tx) ** 2 + (e.y - g.ty) ** 2; if (d < bd) { bd = d; best = e; } }
    if (best) s.gr.push(Object.assign({}, g, { x: g.tx, y: g.ty, tx: best.x, ty: best.y, t: 0, T: .55, hh: 64, chain: g.chain - 1, dm: (g.dm || 1) * .8, pm: (g.pm || 1) * .75, gone: false, cx: g.tx, cy: g.ty }));
  }
}
function bulletBounce(b, e) {   // 산탄 통통방울(다음 적을 향해 유도로 통통 튀어 연쇄 명중) / 라이플 도탄
  const sp = Math.hypot(b.vx, b.vy) || 1;
  S.ps.push({ x: b.x, y: b.y, vx: 0, vy: 0, l: .28, m: .28, c: b.rf ? '#ffe27a' : '#a8e6ff', s: 20, k: 'ring' });
  if (b.rf || b.sg) {
    const maxR = b.rf ? 360 : 230;
    let best = null, bd = maxR * maxR;
    for (const o of S.en) {
      if (o.dead || o === e) continue;
      if (b.hs && b.hs.get(o) > S.t) continue;
      const d = (o.x - b.x) ** 2 + (o.y - b.y) ** 2;
      if (d < bd) { bd = d; best = o; }
    }
    if (best) {
      const an = Math.atan2(best.y - b.y, best.x - b.x);
      b.vx = Math.cos(an) * sp; b.vy = Math.sin(an) * sp;
      if (b.sg) b.hopT = 0; // 다음 적을 향해 다시 포물선 점프 시작!
      return;
    }
  }
  let nx = b.x - e.x, ny = b.y - e.y; const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
  const dot = b.vx * nx + b.vy * ny; b.vx -= 2 * dot * nx; b.vy -= 2 * dot * ny;
  if (b.vx * nx + b.vy * ny < 0) { b.vx = nx * sp; b.vy = ny * sp; }
  b.x = e.x + nx * (e.r + (b.hr || 5) + 2); b.y = e.y + ny * (e.r + (b.hr || 5) + 2);
}
function cagePop(e, lv, st) {   // 비눗방울 파열: 광역 물감 피해 + 주변 모두 이동속도 둔화 (+ 합체 효과: 범위 1.5배 / 새끼 방울)
  const s = S, evf = e.trapEvf || null, gen = e.trapGen || 0, mem = e.trapMem || null, sl = [.30, .45, .60][lv - 1] || .3;
  let r = ([40, 55, 70][lv - 1] || 40) * (1 + .10 * lv); if (evf && evf.pop15) r *= 1.5; if (mem && mem.length) r = Math.max(r, 64);
  sfx('hit');
  for (let i = 0; i < 20; i++) { const a = rnd(0, TAU), v = rnd(50, 150); s.ps.push({ x: e.x, y: e.y - 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, l: rnd(.4, .7), m: .7, c: `hsl(${rint(160, 300)},90%,82%)`, s: rnd(2, 4), k: 'sq' }); }
  s.ps.push({ x: e.x, y: e.y, vx: 0, vy: 0, l: .4, m: .4, c: '#bfe9ff', s: r, k: 'ring' });
  if (mem) for (const o of mem) { o.trapT = 0; o.trapLink = null; }
  e.trapMem = null; e.trapEvf = null; e.trapBig = 0;
  for (const o of s.en) if (!o.dead && Math.hypot(o.x - e.x, o.y - e.y) < r + o.r) { paintE(o, st.dmg * (o === e ? 2.5 + .5 * lv : 1.4 + .2 * lv)); o.slowT = 2.2; o.slowMul = 1 - sl; }
  if (evf && evf.baby) spawnBabies(e, gen, evf, st);
}
function cageHit(e, b, st) {   // 비눗방울 감옥 명중 (AD: 인접 최대 3마리 한 거품에 포획)
  const lv = b.cage, evf = b.evf || null;
  e.trapEvf = evf; e.trapGen = b.gen || 0;
  if (e.boss) { paintE(e, b.dmg * 1.5); cagePop(e, lv, st); return; }
  if (e.trapT > 0) return;
  e.trapT = 1.4; e.trapLv = lv; e.stunT = Math.max(e.stunT || 0, 1.4);
  if (evf && evf.multi) {
    e.trapMem = []; e.trapBig = 1.6;
    for (const o of S.en) { if (e.trapMem.length >= 2) break; if (o === e || o.dead || o.boss || o.trapT > 0) continue; if (Math.hypot(o.x - e.x, o.y - e.y) < 56 + o.r) { o.trapT = 1.4; o.trapLv = 0; o.trapLink = e; o.stunT = Math.max(o.stunT || 0, 1.4); e.trapMem.push(o); } }
  }
}
function spawnBabies(e, gen, evf, st) {   // 새끼 비눗방울 3개 사방 분열 (2세대까지)
  if (gen >= 2) return;
  for (let i = 0; i < 3; i++) {
    const an = rnd(0, TAU) + i * TAU / 3, sp = 190;
    S.bu.push({ x: e.x + Math.cos(an) * 10, y: e.y + Math.sin(an) * 10, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, l: .6, dmg: .6 * st.dmg, img: rint(0, Math.max(0, (A.bubble.length || 8) - 1)), sz: .55, hr: 5, bub: false, pl: 1, bn: 0, rf: false, kn: .5, stn: .1,
      cage: (evf.chain && gen + 1 < 2) ? 1 : 0, gen: gen + 1, slow: true, baby: true, evf, hs: new Map([[e, S.t + .5]]) });
  }
}
function prismSeg(b) {   // 프리즘 굴절 레이저: 은은하고 날렵한 빛 잔상
  if (!(b.evf && b.evf.prism) || b.sx == null) return;
  if (Math.hypot(b.x - b.sx, b.y - b.sy) > 8 && S.prism.length < 60) S.prism.push({ x1: b.sx, y1: b.sy, x2: b.x, y2: b.y, l: .18, tk: 0 });
  b.sx = b.x; b.sy = b.y;
}
function onBounce(b, e, st) {   // 튕김 시점 합체 효과 모음
  const f = b.evf, s = S; prismSeg(b);
  if (b.sg && b.bn > 0 && !(f && f.acc)) { const an0 = Math.atan2(b.vy, b.vx), sp0 = Math.min(760, Math.hypot(b.vx, b.vy) * 1.10); b.vx = Math.cos(an0) * sp0; b.vy = Math.sin(an0) * sp0; }   /* 기본 통통방울도 바운스마다 탄속 +10% (BC 합체는 아래 x1.25 유지) */
  if (b.rf && (s.up.rfC | 0) > 0 && !(f && f.stack)) b.dmg *= 1 + .10 * (s.up.rfC | 0);   /* 라이플 도탄마다 데미지 증폭 (CD 합체는 x1.35 유지) */
  if (!f) return;
  if (f.stack) {   // 당구왕: 반사마다 데미지 +35% 중첩 + 황금 스파크
    b.dmg *= 1.35; s.ps.push({ x: b.x, y: b.y, vx: 0, vy: 0, l: .3, m: .3, c: '#ffd24a', s: 24, k: 'ring' });
    for (let i = 0; i < 10; i++) s.ps.push({ x: b.x, y: b.y, vx: rnd(-90, 90), vy: rnd(-90, 90), l: .4, m: .4, c: Math.random() < .5 ? '#ffd24a' : '#fff2b0', s: 3, k: 'sq' });
  }
  if (f.split && !b.clone) {   // 무지개 도탄 거미줄: 본체와 다른 각도(25도 이상 차이)의 2순위 적을 향해 분열
    const mainAng = Math.atan2(b.vy, b.vx), sp = Math.hypot(b.vx, b.vy) || 1;
    let best = null, bd = 380 * 380;
    for (const o of s.en) {
      if (o.dead || o === e || (b.hs && b.hs.has(o))) continue;
      const candAng = Math.atan2(o.y - b.y, o.x - b.x);
      const diff = Math.abs(Math.atan2(Math.sin(candAng - mainAng), Math.cos(candAng - mainAng)));
      if (diff < 0.45) continue; // 본체 탄환이 노린 방향(±25도 이내)은 제외하고 다른 적 선택
      const d = (o.x - b.x) ** 2 + (o.y - b.y) ** 2;
      if (d < bd) { bd = d; best = o; }
    }
    const an = best ? Math.atan2(best.y - b.y, best.x - b.x) : (mainAng + (Math.random() < .5 ? 0.65 : -0.65));
    s.bu.push(Object.assign({}, b, { x: b.x + Math.cos(an) * 8, y: b.y + Math.sin(an) * 8, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, l: 1.1, clone: true, bn: 1, pl: 1, hs: e ? new Map([[e, s.t + .5]]) : new Map(), evf: Object.assign({}, f, { split: false, rbw: true }), sx: b.x, sy: b.y }));
  }
  if (f.shock) {   // 왕방울 슈퍼볼: 48px 충격파 고리 + 광역 채색 + 강한 넉백
    s.ps.push({ x: b.x, y: b.y, vx: 0, vy: 0, l: .35, m: .35, c: '#ffb3d9', s: 48, k: 'ring' }, { x: b.x, y: b.y, vx: 0, vy: 0, l: .5, m: .5, c: '#b8e6ff', s: 64, k: 'ring' });
    for (const o of s.en) { if (o.dead) continue; const dx = o.x - b.x, dy = o.y - b.y, d = Math.hypot(dx, dy) || 1; if (d < 48 + o.r) { paintE(o, st.dmg * 1.1); if (!o.boss) { o.kx += dx / d * 240; o.ky += dy / d * 240; o.stunT = Math.max(o.stunT || 0, .28); } } }
  }
  if (f.acc) {   // 탁구공 소나기: 유도 바운스마다 탄속 1.25배 가속
    const an = Math.atan2(b.vy, b.vx); let sp = Math.min(760, Math.hypot(b.vx, b.vy) * 1.25); b.vx = Math.cos(an) * sp; b.vy = Math.sin(an) * sp;
  }
}
function evoTick(dt, st) {   // 프리즘 잔상 조각에 닿은 적에게 지속 채색 피해
  const s = S; if (!s.prism) s.prism = [];
  for (const g of s.prism) {
    g.l -= dt; g.tk -= dt;
    if (g.tk <= 0) {
      g.tk = .12;
      for (const e of s.en) { if (!e.dead && Math.hypot(e.x - g.x, e.y - g.y) < 13 + e.r) paintE(e, .1 * st.dmg); }
    }
  }
  s.prism = s.prism.filter(g => g.l > 0);
}
const flashR = () => (S && S.mode === 'endless' ? 195 + ((S.up.flashlight | 0) - 1) * 25 : 185 + ((S.up.flashlight | 0) - 1) * 20);
function supportTick(dt, st) {   // 동화풍 서포트 패시브: 풍선 바람 파동 · 반창고 보호막 · 오르골 버프 · 솜사탕 방석
  const s = S, U = s.up;
  s.musicT = Math.max(0, (s.musicT || 0) - dt);
  if (s.sugarT > 0) { s.sugarT = Math.max(0, s.sugarT - dt); if (s.sugarT <= 0) { s.sugarStage = 0; s.macC = 0; } if (Math.random() < dt * (8 + 4 * (s.sugarStage | 0))) s.ps.push({ x: s.px + rnd(-10, 10), y: s.py + 8, vx: rnd(-20, 20), vy: rnd(-30, -8), l: .4, m: .4, c: pick(['#ff9ad0', '#ffd27a', '#9ae6ff', '#c9b8ff']), s: 3, k: 'sq' }); }
  if ((U.flashlight | 0) > 0) {   /* 🔦 손전등 빛줄기(40°) 안 적 표시 (무한 모드는 +20% 둔화 추가) */
    const R = flashR(), half = 20 * Math.PI / 180, cone = DCH.cone(s.px, s.py, s.aim, R, half);
    for (const e of s.en) {
      e.inCone = false; if (e.dead) continue;
      const dx = e.x - s.px, dy = e.y - s.py, d = Math.hypot(dx, dy); if (d > R + e.r + 6) continue;
      if (cone) e.inCone = DCH.circleHitsCone(cone, e.x, e.y, e.r);
      else { let da = Math.atan2(dy, dx) - s.aim; da = Math.atan2(Math.sin(da), Math.cos(da)); e.inCone = d < e.r + 6 || Math.abs(da) < half + Math.atan2(e.r, Math.max(d, 1)); }
      if (e.inCone && s.mode === 'endless') { e.slowT = Math.max(e.slowT || 0, 0.25); e.slowMul = Math.min(e.slowMul || 1, 0.8); }
    }
    DCH.free(cone);
  }
  if (U.music > 0) {
    s.musicCd = (s.musicCd ?? 11) - dt;
    if (s.musicCd <= 0) {
      s.musicCd = 11; s.musicT = 3 + .4 * (U.music - 1); sfx('heal');
      s.ps.push({ x: s.px, y: s.py - 28, vx: 0, vy: 0, l: .6, m: .6, c: '#ffd6f0', s: 44, k: 'ring' }); s.ps.push({ x: s.px, y: s.py - 28, vx: 0, vy: 0, l: .9, m: .9, c: '#c9b8ff', s: 64, k: 'ring' });
      for (let i = 0; i < 6; i++) s.ps.push({ x: s.px + rnd(-16, 16), y: s.py - 30, vx: rnd(-26, 26), vy: rnd(-48, -24), l: 1.1, m: 1.1, c: RAINBOW[i], s: 13, k: 'txt', txt: i % 2 ? '♬' : '♪' });
    }
  }
  if (U.magnet > 0) {
    s.windCd = (s.windCd ?? 6) - dt;
    if (s.windCd <= 0) {
      s.windCd = 6; const R = 64 + 10 * U.magnet;
      s.ps.push({ x: s.px, y: s.py, vx: 0, vy: 0, l: .45, m: .45, c: '#cfeeff', s: R, k: 'ring' });
      for (const e of s.en) { if (e.dead || e.boss) continue; const dx = e.x - s.px, dy = e.y - s.py, d = Math.hypot(dx, dy) || 1; if (d < R + e.r) { e.kx += dx / d * 260; e.ky += dy / d * 260; e.stunT = Math.max(e.stunT || 0, .25); } }
    }
  }
  if (U.heart > 0 && !(s.shield > 0)) {
    s.bandCd = (s.bandCd ?? 25) - dt;
    if (s.bandCd <= 0) { s.shield = 1; s.bandCd = 25 - 2 * (U.heart - 1); sfx('heal'); burst(s.px, s.py, 8, false); }
  }
  if (!s.cot) s.cot = [];
  if (U.cotton > 0) {
    const L_ = U.cotton; s.cotT = (s.cotT || 0) - dt;
    if (s.moving && s.cotT <= 0 && s.cot.length < 40) { s.cotT = .32; s.cot.push({ x: s.px, y: s.py + 12, l: 3 + .5 * L_, m: 3 + .5 * L_, r: 20 + 3 * L_, tick: 0, L: L_, seed: Math.random() * 100 }); }
  }
  for (const p of s.cot) {
    p.l -= dt; p.tick -= dt;
    if (p.tick <= 0) { p.tick = .25; for (const e of s.en) if (!e.dead && Math.hypot(e.x - p.x, e.y - p.y) < p.r + e.r * .6) { paintE(e, .1 * (1 + .2 * p.L) * st.dmg); e.cotT = .4; } }
  }
  s.cot = s.cot.filter(p => p.l > 0);
  evoTick(dt, st);
}
// 유탄 · 물감 장판 · 비눗방울 · 발자국 (전투 중 매 프레임)
function atlTick(dt, st) {
  const s = S, a = st.a;
  if (!s.gr) { s.gr = []; s.pu = []; s.paw = []; s.grT = 1.5; s.pawT = 0; s.shd = 0; }
  if (a.gr && s.target) { s.grT -= dt; if (s.grT <= 0) { s.grT = Math.max(2.2, 4.4 - .45 * a.gr); s.gr.push({ x: s.px, y: s.py, tx: s.target.x, ty: s.target.y, t: 0, T: .75, L: a.gr }); sfx('shoot'); } }
  for (const g of s.gr) {
    g.t += dt; const k = Math.min(1, g.t / g.T); g.cx = g.x + (g.tx - g.x) * k; g.cy = g.y + (g.ty - g.y) * k; g.h = Math.sin(k * Math.PI) * (g.hh || 46);
    if (k >= 1 && !g.gone) { g.gone = true; grenBoom(g, st); }
  }
  s.gr = s.gr.filter(g => !g.gone);
  { const gA = a.sg ? (s.up.sgA | 0) : 0;   /* 🔵 왕방울: 주기적 무지개 유탄 (AC 합체는 점사마다 투척) */
    if (gA > 0 && s.target && !sgEv('A', 'C')) { s.sgGrT = (s.sgGrT ?? 1.2) - dt; if (s.sgGrT <= 0) { s.sgGrT = [3.6, 2.9, 2.2][gA - 1] * (1 - .08 * gA); lobSg(s.target, gA); } } }
  for (const p of s.pu) {
    p.l -= dt; p.tick -= dt;
    if (p.slow) for (const e of s.en) if (!e.dead && Math.hypot(e.x - p.x, e.y - p.y) < p.r + e.r) { e.slowT = Math.max(e.slowT || 0, .5); e.slowMul = .5; }
    if (p.tick <= 0) { p.tick = .35; for (const e of s.en) if (!e.dead && Math.hypot(e.x - p.x, e.y - p.y) < p.r + e.r) paintE(e, .5 * st.dmg * (1 + .1 * p.L) * (p.dm || 1)); }
  }
  s.pu = s.pu.filter(p => p.l > 0);
  if (a.boot && s.moving) { s.pawT -= dt; if (s.pawT <= 0) { s.pawT = .3; s.paw.push({ x: s.px, y: s.py + 14, l: 2.4, m: 2.4, a: s.mvAng, tick: 0, L: a.boot, h: rint(0, 360), flip: s.paw.length & 1 }); } }
  for (const p of s.paw) {
    p.l -= dt; p.tick -= dt;
    if (p.tick <= 0) { p.tick = .25; for (const e of s.en) if (!e.dead && Math.hypot(e.x - p.x, e.y - p.y) < 16 + e.r) paintE(e, .35 * st.dmg * (1 + .2 * p.L)); }
  }
  s.paw = s.paw.filter(p => p.l > 0);
  for (const e of s.en) {   // 비눗방울에 갇힌 적 → 팡!
    if (!(e.trapT > 0)) continue; e.trapT -= dt; e.stunT = Math.max(e.stunT || 0, .1);
    if (e.trapT <= 0 || e.dead) {
      if (e.dead) continue; if (e.trapLink) { e.trapLink = null; continue; } if (e.trapLv) { const lv = e.trapLv; e.trapLv = 0; cagePop(e, lv, st); continue; }
      sfx('hit'); burst(e.x, e.y, 16, true); s.ps.push({ x: e.x, y: e.y, vx: 0, vy: 0, l: .35, m: .35, c: '#bfe9ff', s: 40, k: 'ring' });
      const pb = Math.max(1, a.bb); for (const o of s.en) if (!o.dead && Math.hypot(o.x - e.x, o.y - e.y) < 40 + o.r) paintE(o, st.dmg * (o === e ? 3 + .5 * pb : 1.5));
    }
  }
  const fr = s.hpMax ? 1 - clamp(s.hp / s.hpMax, 0, 1) : 0; s.shd += (fr - s.shd) * clamp(2 * dt, 0, 1);
}
/* ---- 전투 그리기: 발자국 / 장판 / 유탄, 붉은 조준 화살표, 재장전 게이지, 하단 그림자 침식 ---- */
function drawAtlWorld(cx, cy, floorOnly) {
  const s = S; if (!s.pu) return;
  if (floorOnly) {
    // 🟣 보라 파스텔 스프레이 장판 (경계선 없이 은은하게 분사된 안개 느낌 · 점멸 제거)
    if (s.br && s.br.pz && s.br.pz.length) {
      ctx.save();
      for (const q of s.br.pz) {
        const k = clamp(q.l / q.m, 0, 1), fade = Math.min(1, k * 2.2), ex = q.el > 0;
        for (const nd of (q.nodes || [])) {
          const sx = nd.x - cx, sy = nd.y - cy, r = nd.r * 1.15;
          ctx.save(); ctx.translate(sx, sy); ctx.scale(1.15, 0.68);
          const g = ctx.createRadialGradient(0, 0, r * 0.08, 0, 0, r);
          g.addColorStop(0, `rgba(145, 108, 245, ${0.44 * fade})`);
          g.addColorStop(0.52, `rgba(182, 156, 252, ${0.28 * fade})`);
          g.addColorStop(1, 'rgba(182, 156, 252, 0)');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
          ctx.restore();
        }
        // 스프레이로 흩뿌려진 미세 파스텔 분무 점들 (점멸 없이 은은하게 유지)
        for (const sp of (q.sparks || [])) {
          ctx.globalAlpha = 0.55 * fade;
          ctx.fillStyle = ex ? '#ffe066' : '#e5dbff';
          ctx.beginPath(); ctx.arc(sp.x - cx, sp.y - cy, sp.sz * 0.75, 0, TAU); ctx.fill();
        }
      }
      ctx.restore();
    }
    for (const p of s.pu) { const im = A.fx.puddle, sx = p.x - cx, sy = p.y - cy, al = clamp(p.l / 1, 0, 1) * .85; ctx.save(); ctx.globalAlpha = al;
      if (im) { const w = p.r * 2, h = w * im.height / im.width; ctx.drawImage(im, Math.round(sx - w / 2), Math.round(sy - h / 2), Math.round(w), Math.round(h)); } else { ctx.fillStyle = `hsla(${(T * 60) % 360},85%,70%,.6)`; ctx.beginPath(); ctx.ellipse(sx, sy, p.r, p.r * .6, 0, 0, TAU); ctx.fill(); }
      if (p.rb) { ctx.globalAlpha = al * .75; ctx.lineWidth = 2; for (let i = 0; i < 7; i++) { ctx.strokeStyle = RAINBOW[i]; ctx.beginPath(); ctx.ellipse(sx, sy, p.r * (1 - i * .09), p.r * .6 * (1 - i * .09), 0, 0, TAU); ctx.stroke(); } }
      ctx.restore(); }
    for (const p of s.paw) { const im = A.fx.paw, sx = p.x - cx, sy = p.y - cy; ctx.save(); ctx.globalAlpha = clamp(p.l / .8, 0, 1) * .8; ctx.translate(sx, sy); ctx.rotate(p.a + Math.PI / 2);
      if (im) { const h = 16, w = im.width * h / im.height; ctx.drawImage(im, Math.round(-w / 2 + (p.flip ? 4 : -4)), -h / 2, Math.round(w), h); } else { ctx.fillStyle = `hsl(${p.h},85%,65%)`; ctx.fillRect(-3 + (p.flip ? 4 : -4), -4, 6, 8); } ctx.restore(); }
    for (const p of (s.cot || [])) {   // ☁️ 솜사탕 방석: 겹침 없는 폭신한 파스텔 구름 + 설탕 결정 반짝임
      const age = (p.m || 3) - p.l;
      const pop = age < 0.22 ? (0.6 + 0.52 * Math.sin((age / 0.22) * Math.PI * 0.65)) : 1;
      const sx = p.x - cx, sy = p.y - cy, R = p.r * pop;
      const al = clamp(p.l / 0.7, 0, 1) * 0.92;
      const puffs = [[0, 0.04, 0.64], [-0.58, 0.12, 0.46], [0.58, 0.10, 0.48], [-0.34, -0.26, 0.44], [0.32, -0.26, 0.45], [0, -0.34, 0.46], [-0.26, 0.26, 0.40], [0.28, 0.25, 0.40]];
      ctx.save(); ctx.globalAlpha = al;

      // 1) 바닥 부드러운 그림자
      ctx.fillStyle = 'rgba(190, 110, 160, 0.22)';
      ctx.beginPath(); ctx.ellipse(sx, sy + R * 0.26, R * 0.98, R * 0.48, 0, 0, TAU); ctx.fill();

      // 2) 외곽선(코코아 핑크)을 먼저 한 겹 그려 내부 겹침선 완전 제거
      ctx.fillStyle = '#d474a6';
      for (let i = 0; i < puffs.length; i++) {
        const [lx, ly, ls] = puffs[i], w = 1 + 0.05 * Math.sin(T * 3.2 + p.seed + i);
        ctx.beginPath(); ctx.ellipse(sx + lx * R, sy + ly * R * 0.62, R * ls * w + 1.6, R * ls * 0.66 * w + 1.3, 0, 0, TAU); ctx.fill();
      }

      // 3) 파스텔 핑크-크림 그라데이션 속살 채우기
      const cg = ctx.createRadialGradient(sx - R * 0.15, sy - R * 0.25, R * 0.1, sx, sy, R * 1.05);
      cg.addColorStop(0, '#fff7fb'); cg.addColorStop(0.55, '#ffd4ea'); cg.addColorStop(1, '#ffb3da');
      ctx.fillStyle = cg;
      for (let i = 0; i < puffs.length; i++) {
        const [lx, ly, ls] = puffs[i], w = 1 + 0.05 * Math.sin(T * 3.2 + p.seed + i);
        ctx.beginPath(); ctx.ellipse(sx + lx * R, sy + ly * R * 0.62, R * ls * w, R * ls * 0.66 * w, 0, 0, TAU); ctx.fill();
      }

      // 4) 상단 폭신한 흰색 크림 하이라이트 & 반짝이는 설탕 결정 4개
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath(); ctx.ellipse(sx - R * 0.18, sy - R * 0.24, R * 0.34, R * 0.13, -0.2, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(sx + R * 0.26, sy - R * 0.16, R * 0.18, R * 0.08, 0.2, 0, TAU); ctx.fill();
      for (let k = 0; k < 4; k++) {
        const sp = (T * 1.4 + p.seed + k * 0.25) % 1;
        const kx = sx + Math.cos(p.seed + k * 2.1) * R * 0.55;
        const ky = sy + Math.sin(p.seed + k * 1.7) * R * 0.25 - sp * 10;
        const sa = Math.sin(sp * Math.PI);
        ctx.globalAlpha = al * sa * 0.95; ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(kx - 2), Math.round(ky), 5, 1.5); ctx.fillRect(Math.round(kx), Math.round(ky - 2), 1.5, 5);
      }
      ctx.restore();
    }
    return;
  }
  for (const g of s.gr) if (g.rb) {   // 무지개 왕방울 유탄
    const sx = g.cx - cx, sy = g.cy - cy - g.h, R = 9 + (g.L || 1) * 1.5 + Math.sin(T * 14) * .8;
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(g.cx - cx, g.cy - cy, 7, 3, 0, 0, TAU); ctx.fill();
    ctx.save(); ctx.translate(sx, sy); const gg = ctx.createRadialGradient(-R * .3, -R * .3, 1, 0, 0, R); gg.addColorStop(0, 'rgba(255,255,255,.7)'); gg.addColorStop(.7, 'rgba(190,225,255,.35)'); gg.addColorStop(1, 'rgba(255,170,230,.55)');
    ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill();
    ctx.lineWidth = 2.2; for (let i = 0; i < 7; i++) { const a0 = T * 5 + i * TAU / 7; ctx.strokeStyle = RAINBOW[i]; ctx.beginPath(); ctx.arc(0, 0, R - 1, a0, a0 + TAU / 7 + .05); ctx.stroke(); }
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-R * .35, -R * .38, R * .2, 0, TAU); ctx.fill(); ctx.restore();
  }
  for (const g of s.gr) { if (g.rb) continue; const sx = g.cx - cx, sy = g.cy - cy - g.h, im = A.fx.bomb; ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(g.cx - cx, g.cy - cy, 6, 3, 0, 0, TAU); ctx.fill();
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(g.t * 9); if (im) { const h = 16, w = im.width * h / im.height; ctx.drawImage(im, -w / 2, -h / 2, w, h); } else { ctx.fillStyle = '#ff9a3c'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, TAU); ctx.fill(); } ctx.restore(); }
}
function drawAtlPlayerUnder(x, y) {   // 발밑: 햇살 오라 · 금빛 고정사격 진 · 희미한 붉은 방향 화살표
  if (S.up.sun > 0) {
    const R = 75 + 16 * S.up.sun, g = ctx.createRadialGradient(x, y + 17, 4, x, y + 17, R);
    g.addColorStop(0, 'rgba(255,226,120,.34)'); g.addColorStop(.7, 'rgba(255,200,90,.14)'); g.addColorStop(1, 'rgba(255,200,90,0)');
    ctx.save(); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y + 17, R, R * .6, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,224,110,.55)'; for (let i = 0; i < 10; i++) { const a = T * .8 + i * TAU / 10, rr = R * .78; ctx.beginPath(); ctx.arc(x + Math.cos(a) * rr, y + 17 + Math.sin(a) * rr * .6, 2.2, 0, TAU); ctx.fill(); } ctx.restore();
  }
  if (gJ() === 'rifle' && S.up.rfD > 0 && !S.moving && Math.hypot(S.pvx, S.pvy) < 12) {
    ctx.save(); ctx.strokeStyle = 'rgba(255,210,74,.3)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(x, y + 17, 30, 16, 0, 0, TAU); ctx.stroke(); ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, y + 17, 30, 16, 0, 0, TAU); ctx.stroke();
    ctx.setLineDash([6, 4]); ctx.lineDashOffset = -T * 24; ctx.strokeStyle = '#fff2b0'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.ellipse(x, y + 17, 22, 11.5, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#fff2b0'; for (let i = 0; i < 4; i++) { const a = T * 1.6 + i * TAU / 4; ctx.fillRect(Math.round(x + Math.cos(a) * 30) - 1, Math.round(y + 17 + Math.sin(a) * 16) - 1, 3, 3); } ctx.restore();
  }
  const s = S, a = s.aim, rx = 26, ry = 14, px = x + Math.cos(a) * rx, py = y + 17 + Math.sin(a) * ry, ang = Math.atan2(Math.sin(a) * ry, Math.cos(a) * rx);
  ctx.save(); ctx.globalAlpha = s.target ? .5 : .3; ctx.strokeStyle = 'rgba(255,60,60,.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(x, y + 17, rx, ry, 0, 0, TAU); ctx.stroke();
  ctx.translate(px, py); ctx.rotate(ang); ctx.fillStyle = '#ff3b3b'; ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(-4, -6); ctx.lineTo(-1, 0); ctx.lineTo(-4, 6); ctx.closePath(); ctx.fill(); ctx.restore();
  // 🎯 라이플 조준 선회 업글(rfTurn > 0) 시 타겟까지 반투명 파스텔 레이저 포인터 연결
  if (gJ() === 'rifle' && (S.up.rfTurn | 0) > 0 && s.target && !s.target.dead) {
    ctx.save(); ctx.globalAlpha = 0.42; ctx.strokeStyle = s.firstShot ? '#ff5ca8' : '#7fd4ff'; ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 4]); ctx.lineDashOffset = -T * 30;
    ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * 18, y + 4 + Math.sin(a) * 14); ctx.lineTo(x + (s.target.x - s.px), y + (s.target.y - s.py)); ctx.stroke();
    ctx.restore();
  }
}
function drawAtlPlayerOver(x, y) {
   // 머리 위 남은 탄환 파스텔 도트 + 재장전 무지개 링
  const s = S, gy = y + 18 - Math.round(56 * CHAR_SCALE) - 8;
  if (s.musicT > 0) { ctx.save(); ctx.font = '14px DungGeunMo,sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; for (let i = 0; i < 2; i++) { const nx = x + (i ? 14 : -14), ny = gy - 14 - Math.abs(Math.sin(T * 6 + i * 2)) * 5; ctx.strokeText(i ? '♬' : '♪', nx, ny); ctx.fillStyle = i ? '#a78bfa' : '#ff6fb0'; ctx.fillText(i ? '♬' : '♪', nx, ny); } ctx.restore(); }
  // 1) 재장전 중일 때: 기존 원형 무지개 재장전 게이지 표시
  if (s.reload > 0 && s.reloadMax) {
    const p = clamp(1 - s.reload / s.reloadMax, 0, 1), r = 9;
    ctx.save(); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(40,20,60,.55)'; ctx.beginPath(); ctx.arc(x, gy, r, 0, TAU); ctx.stroke();
    ctx.lineWidth = 3; ctx.lineCap = 'butt';
    for (let i = 0; i < 7; i++) { const a0 = -Math.PI / 2 + i * TAU / 7, a1 = a0 + TAU / 7, f = clamp((p * 7 - i), 0, 1); if (f <= 0) continue; ctx.strokeStyle = RAINBOW[i]; ctx.beginPath(); ctx.arc(x, gy, r, a0, a0 + (a1 - a0) * f + .02); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillRect(Math.round(x - 1), Math.round(gy - 1), 2, 2); ctx.restore();
    return;
  }
  if (isBrushRun() && !dualOn()) return;   // 붓 주무기: 탄창 도트 없음
  // 2) 사격 대기/전투 중일 때: 머리 위 작은 만화 외곽선 원 + 파스텔 물감 탄환 도트
  const max = s.ammoMax || 6, cur = s.ammo == null ? max : s.ammo;
  const PER = max > 12 ? 10 : 6, rows = Math.ceil(max / PER);
  const gap = 6.5, r = 2.4;
  ctx.save();
  for (let i = 0; i < max; i++) {
    const row = Math.floor(i / PER), col = i % PER;
    const rowCnt = row === rows - 1 ? (max - row * PER) : PER;
    const dx = x + (col - (rowCnt - 1) / 2) * gap;
    const dy = gy - (rows - 1 - row) * 6.5;
    const filled = i < cur;
    ctx.beginPath(); ctx.arc(dx, dy, r, 0, TAU);
    ctx.fillStyle = filled ? PASTEL[i % PASTEL.length] : 'rgba(30, 20, 43, 0.35)';
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = '#6e4f3a';
    ctx.stroke();
    // 채워진 탄환에 작은 흰색 반짝임 하이라이트
    if (filled) { ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(Math.round(dx - 1), Math.round(dy - 1), 1, 1); }
  }
  ctx.restore();
}
function drawHpShadow() {   // HP 가 줄수록 화면 하단 테두리에서 그림자 안개가 부드럽게 차오른다
  const s = S, f = s.shd || 0; if (f < .01) return;
  const hmax = 50 + 250 * Math.pow(f, 1.1), g = ctx.createLinearGradient(0, H - hmax, 0, H);
  g.addColorStop(0, 'rgba(12,6,24,0)'); g.addColorStop(.55, `rgba(12,6,24,${.35 + .3 * f})`); g.addColorStop(1, `rgba(6,2,14,${.7 + .25 * f})`);
  ctx.save(); ctx.fillStyle = g;
  for (let x = 0; x < W; x += 6) { const w1 = Math.sin(T * 1.4 + x * .045) * 10 + Math.sin(T * .8 + x * .11) * 6, top = H - hmax - w1 * (.5 + f); ctx.fillRect(x, Math.round(top), 6, H - top); }
  ctx.restore();
}
/* ---- 무지개 물감 공방 (4대 영구 패시브 · 완성 일러스트 좌표 100% 매칭) ---- */
const ATL_COST_1 = [8, 14, 20, 28, 35];   /* ⚠ 첨부본에서 값이 비어 있어 임시값 채움 — 원하는 Lv.0→1 … Lv.4→5 비용으로 수정 */
const ATL_COST_2 = [5, 9, 13, 18, 22];   /* ⚠ 위와 동일(임시값) */
const ATL_PASSIVES = [
  { id: 'atk',  cx: .206, cy: .284, max: 5, colors: ['red'],              cost: lv => [ATL_COST_1[lv] || 35] },
  { id: 'fire', cx: .794, cy: .284, max: 5, colors: ['orange', 'yellow'], cost: lv => [ATL_COST_2[lv] || 22, ATL_COST_2[lv] || 22] },
  { id: 'luck', cx: .206, cy: .646, max: 5, colors: ['green', 'blue'],    cost: lv => [ATL_COST_2[lv] || 22, ATL_COST_2[lv] || 22] },
  { id: 'move', cx: .794, cy: .646, max: 5, colors: ['indigo', 'violet'], cost: lv => [ATL_COST_2[lv] || 22, ATL_COST_2[lv] || 22] }
];
const atlStageCap = () => clamp((OPT.clearedStage || 0) + 1, 1, 5);   // 1스테이지: 최대 Lv.1 · 2스테이지 해금: Lv.2 … 5스테이지: Lv.5
const ATL_PTXT = {
  ko: {
    title: '무지개 물감 공방', up: '✨ 업그레이드', max: 'MAX 달성!', lockBtn: '🔒 스테이지 클리어 필요',
    lockMsg: st => `🔒 STAGE ${st} 클리어 후 Lv.${st + 1} 해금!`, near: '물감 가루가 부족해요!', done: '강화 완료! ✨',
    cName: ['빨강', '주황', '노랑', '초록', '파랑', '남색', '보라'],
    name: { atk: '💥 채색 화력', fire: '⚡ 고압 연사', luck: '🍀 행운의 물감 팡!', move: '👟 튼튼한 탐험 장비' },
    desc: {
      atk:  lv => `모든 무기 기본 채색 공격력 +15%/Lv (현재 +${lv * 15}% → +${Math.min(5, lv + 1) * 15}%)`,
      fire: lv => `기본 연사 & 재장전 속도 +12%/Lv (현재 +${lv * 12}% → +${Math.min(5, lv + 1) * 12}%)`,
      luck: lv => `치명타 +4%/Lv · 별 경험치 +8%/Lv (현재 +${lv * 4}% / +${lv * 8}%)`,
      move: lv => `이동속도 +6%/Lv · Lv.3 시작 보호막 · Lv.5 최대체력 +1`
    }
  },
  jp: {
    title: '虹色絵の具工房', up: '✨ アップグレード', max: 'MAX達成！', lockBtn: '🔒 ステージクリア必要',
    lockMsg: st => `🔒 STAGE ${st} クリアで Lv.${st + 1} 解放！`, near: '絵の具の粉が足りません！', done: '強化完了！✨',
    cName: ['赤', 'オレンジ', '黄', '緑', '青', '藍', '紫'],
    name: { atk: '💥 彩色火力', fire: '⚡ 高圧連射', luck: '🍀 幸運の絵の具パン！', move: '👟 丈夫な探検装備' },
    desc: {
      atk:  lv => `全武器の基本塗り攻撃力 +15%/Lv (現在 +${lv * 15}%)`,
      fire: lv => `基本連射＆リロード速度 +12%/Lv (現在 +${lv * 12}%)`,
      luck: lv => `クリティカル +4%/Lv・星EXP +8%/Lv (現在 +${lv * 4}% / +${lv * 8}%)`,
      move: lv => `移動速度 +6%/Lv・Lv.3開始バリア・Lv.5最大HP+1`
    }
  },
  en: {
    title: 'Rainbow Paint Atelier', up: '✨ UPGRADE', max: 'MAXED!', lockBtn: '🔒 Clear Stage First',
    lockMsg: st => `🔒 Clear STAGE ${st} to unlock Lv.${st + 1}!`, near: 'Not enough paint dust!', done: 'Upgraded! ✨',
    cName: ['Red', 'Orange', 'Yellow', 'Green', 'Blue', 'Indigo', 'Violet'],
    name: { atk: '💥 Paint Power', fire: '⚡ Rapid Pressure', luck: '🍀 Lucky Splash!', move: '👟 Explorer Gear' },
    desc: {
      atk:  lv => `Base paint damage +15%/Lv (Now +${lv * 15}% → +${Math.min(5, lv + 1) * 15}%)`,
      fire: lv => `Fire & reload speed +12%/Lv (Now +${lv * 12}% → +${Math.min(5, lv + 1) * 12}%)`,
      luck: lv => `Crit +4%/Lv · Star EXP +8%/Lv (Now +${lv * 4}% / +${lv * 8}%)`,
      move: lv => `Move speed +6%/Lv · Lv.3 Start Shield · Lv.5 Max HP +1`
    }
  }
};
let ATL_SEL = 'atk';
function atlData() {
  const s = ABC_SAVE;
  if (!s.atelier || typeof s.atelier !== 'object') s.atelier = {};
  const a = s.atelier;
  for (const k of ['atk', 'fire', 'luck', 'move']) a[k] = clamp(Math.floor(+a[k] || 0), 0, 5);
  return a;
}
function atelierPopup(flashMsg) {
  const T_ = ATL_PTXT[OPT.lang] || ATL_PTXT.ko, a = atlData(), cap = atlStageCap();
  const p = panel(`${T_.title} (최대 Lv.${cap})`, true, 'bg-paint');
  p.style.cssText += 'width:340px!important;padding:16px 14px 14px!important;';

  // 상단 7색 물감 보유량 바
  const dust = el('div', '');
  dust.style.cssText = 'display:flex;gap:3px;justify-content:center;margin:2px 0 8px;';
  const dustPills = ISL_PAINT.map((c, i) => {
    const pill = el('span', '', String((ABC_SAVE.islandPaint && ABC_SAVE.islandPaint[c]) | 0));
    pill.style.cssText = `flex:1;background:${ISL_COL[i]};color:#fff;font-size:10.5px;font-weight:bold;text-align:center;padding:3px 0;border-radius:8px;border:2px solid #181226;box-shadow:2px 2px 0 #181226;text-shadow:0 1px 0 rgba(0,0,0,.6);`;
    dust.appendChild(pill);
    return pill;
  });
  p.appendChild(dust);

  // 2x2 코믹 카드 그리드 (4대 패시브)
  const grid = el('div', '');
  grid.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-bottom:8px;';
  const cardBg = ['#ffe6f0', '#fff4d6', '#e6f8ec', '#eef5ff'];
  const cardEls = [];

  ATL_PASSIVES.forEach((sl, idx) => {
    const card = el('div', '');
    card.style.cssText = `padding:8px 6px;border-radius:12px;background:${cardBg[idx]};border:3px solid #181226;cursor:pointer;text-align:center;transition:box-shadow .16s ease, transform .12s ease;`;
    const ic = A.upi && A.upi[ATL4[sl.id].icon];
    const icHtml = ic ? `<img src="${U(ic)}" style="width:32px;height:32px;object-fit:contain;filter:drop-shadow(1px 2px 0 #181226)">` : `<div style="font-size:24px">${ATL4[sl.id].emoji}</div>`;
    const lvBadge = el('div', '');
    lvBadge.style.cssText = 'display:inline-block;margin-top:3px;padding:1px 7px;border-radius:6px;background:#181226;font-size:10px;font-weight:bold;';
    card.innerHTML = `${icHtml}<div style="font-size:11px;font-weight:bold;color:#181226;margin-top:2px">${T_.name[sl.id]}</div>`;
    card.appendChild(lvBadge);
    card.onclick = () => {
      if (ATL_SEL === sl.id) return;
      sfx('click');
      ATL_SEL = sl.id;
      syncView(true);
    };
    grid.appendChild(card);
    cardEls.push({ sl, card, lvBadge });
  });
  p.appendChild(grid);

  // 선택된 패시브 상세 설명 & 비용 박스 (고정 높이로 창 크기 흔들림 방지)
  const infoBox = el('div', '');
  infoBox.style.cssText = 'height:92px;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:6px 10px;margin-bottom:8px;border-radius:12px;background:#ffffff;border:2.5px solid #181226;box-shadow:3px 4px 0 #181226;text-align:center;line-height:1.28;transition:opacity .16s ease, transform .16s ease;';
  p.appendChild(infoBox);

  const upBtn = el('button', '');
  upBtn.style.cssText = 'width:86%;padding:9px 12px;border-radius:12px;border:3px solid #181226;box-shadow:4px 5px 0 #181226;font-size:13px;font-weight:bold;cursor:pointer;font-family:inherit;transition:background .16s ease, transform .1s ease;';
  p.appendChild(upBtn);

  function showMsg(txt) {
    const m = el('div', '', txt);
    m.style.cssText = 'position:absolute;left:50%;top:46%;transform:translate(-50%,-50%);padding:8px 16px;border-radius:12px;background:#181226;color:#ffe066;border:2.5px solid #fff;font-size:12.5px;font-weight:bold;z-index:10;white-space:nowrap;pointer-events:none;';
    p.appendChild(m);
    setTimeout(() => m.remove(), 1100);
  }

  function syncView(animate) {
    ISL_PAINT.forEach((c, i) => { dustPills[i].textContent = String((ABC_SAVE.islandPaint && ABC_SAVE.islandPaint[c]) | 0); });
    cardEls.forEach(({ sl, card, lvBadge }) => {
      const lv = a[sl.id] | 0, stLocked = lv >= cap && lv < sl.max, sel = ATL_SEL === sl.id;
      card.style.boxShadow = sel ? '0 0 0 3px #ff5ca8, 4px 5px 0 #181226' : '3px 4px 0 #181226';
      card.style.transform = sel ? 'translateY(-1px)' : 'none';
      lvBadge.style.color = stLocked ? '#ff85b3' : '#ffe066';
      lvBadge.textContent = `${stLocked ? '🔒 ' : ''}Lv.${lv} / ${sl.max}`;
    });

    const curSl = ATL_PASSIVES.find(x => x.id === ATL_SEL) || ATL_PASSIVES[0];
    const lv = a[curSl.id] | 0, maxed = lv >= curSl.max, stLocked = !maxed && lv >= cap;
    const costs = maxed ? [] : curSl.cost(lv);
    const costTxt = maxed ? T_.max : stLocked ? T_.lockMsg(cap) : curSl.colors.map((c, idx) => {
      const ci = ISL_PAINT.indexOf(c), need = costs[idx], have = (ABC_SAVE.islandPaint && ABC_SAVE.islandPaint[c]) | 0;
      return `${T_.cName[ci]} ×${need} (보유 ${have})`;
    }).join(' · ');

    const applyText = () => {
      infoBox.innerHTML = `<div style="font-size:12px;font-weight:bold;color:#c23b75;margin-bottom:3px">${T_.name[curSl.id]} <span style="color:#181226">Lv.${lv} → ${maxed ? 'MAX' : 'Lv.' + (lv + 1)}</span></div>`
        + `<div style="font-size:10.5px;color:#3d2817;word-break:keep-all;margin-bottom:5px">${T_.desc[curSl.id](lv)}</div>`
        + `<div style="display:inline-block;padding:2px 10px;border-radius:8px;background:#fff8dc;border:2px solid #181226;font-size:10.5px;font-weight:bold;color:${maxed ? '#2b8a3e' : stLocked ? '#7c3aed' : '#c0392b'}">${costTxt}</div>`;
      if (animate) { infoBox.style.opacity = '1'; infoBox.style.transform = 'translateY(0)'; }
    };

    if (animate) {
      infoBox.style.opacity = '0';
      infoBox.style.transform = 'translateY(4px)';
      setTimeout(applyText, 110);
    } else {
      applyText();
    }

    const canBuy = !maxed && !stLocked && curSl.colors.every((c, idx) => ((ABC_SAVE.islandPaint && ABC_SAVE.islandPaint[c]) | 0) >= costs[idx]);
    upBtn.textContent = maxed ? 'MAX' : stLocked ? T_.lockBtn : T_.up;
    upBtn.style.background = canBuy ? '#ff7aa8' : '#cbd5e1';
    upBtn.style.color = canBuy ? '#fff' : '#475569';
    upBtn.onclick = () => {
      if (maxed) return;
      if (stLocked) { sfx('hit'); showMsg(T_.lockMsg(cap)); return; }
      const s2 = islSave();
      if (!canBuy) { sfx('hit'); showMsg(T_.near); return; }
      curSl.colors.forEach((c, idx) => { s2.islandPaint[c] -= costs[idx]; });
      a[curSl.id] = lv + 1;
      saveGame(); sfx('lvl'); vib([20, 30, 40]);
      syncView(true);
      showMsg(T_.done);
    };
  }

  syncView(false);
  if (flashMsg) showMsg(flashMsg);
  p.appendChild(closeBtn());
  openPop(p);
}

/* ---- 스토리 만화컷 뷰어 ---- */
const ST_T = {
  ko: { gal: '📖 스토리 다시보기', pro: '프롤로그', soon: '준비중입니다', view: '보기', next: '다음 ▶', skip: 'SKIP ▶▶', close: '닫기', end: '끝' },
  jp: { gal: '📖 ストーリーをもう一度', pro: 'プロローグ', soon: '準備中です', view: '見る', next: '次へ ▶', skip: 'SKIP ▶▶', close: '閉じる', end: '終わり' },
  en: { gal: '📖 Story Replay', pro: 'Prologue', soon: 'Coming soon', view: 'View', next: 'Next ▶', skip: 'SKIP ▶▶', close: 'Close', end: 'End' }
};
const STT = () => ST_T[OPT.lang] || ST_T.ko;
const PROLOGUE_CUTS = {   // 페이지별 컷 다각형 꼭짓점 (이미지 영역 기준 0~1 정규화 좌표)
  1: [
    [[0.03, 0.03], [0.97, 0.03], [0.97, 0.56], [0.03, 0.56]],
    [[0.03, 0.58], [0.49, 0.58], [0.49, 0.97], [0.03, 0.97]],
    [[0.51, 0.58], [0.97, 0.58], [0.97, 0.97], [0.51, 0.97]]
  ],
  2: [
    [[0.03, 0.03], [0.55, 0.03], [0.41, 0.49], [0.03, 0.49]],
    [[0.57, 0.03], [0.97, 0.03], [0.97, 0.49], [0.43, 0.49]],
    [[0.03, 0.51], [0.60, 0.51], [0.45, 0.97], [0.03, 0.97]],
    [[0.62, 0.51], [0.97, 0.51], [0.97, 0.97], [0.47, 0.97]]
  ],
  3: [
    [[0.03, 0.03], [0.54, 0.03], [0.41, 0.49], [0.03, 0.49]],
    [[0.56, 0.03], [0.97, 0.03], [0.97, 0.49], [0.43, 0.49]],
    [[0.03, 0.51], [0.53, 0.51], [0.65, 0.97], [0.03, 0.97]],
    [[0.55, 0.51], [0.97, 0.51], [0.97, 0.97], [0.67, 0.97]]
  ],
  4: [
    [[0.03, 0.03], [0.49, 0.03], [0.49, 0.34], [0.03, 0.34]],
    [[0.51, 0.03], [0.97, 0.03], [0.97, 0.34], [0.51, 0.34]],
    [[0.03, 0.36], [0.58, 0.36], [0.53, 0.49], [0.59, 0.52], [0.51, 0.66], [0.03, 0.66]],
    [[0.60, 0.36], [0.97, 0.36], [0.97, 0.66], [0.53, 0.66], [0.61, 0.52], [0.55, 0.49]],
    [[0.03, 0.68], [0.49, 0.68], [0.49, 0.97], [0.03, 0.97]],
    [[0.51, 0.68], [0.97, 0.68], [0.97, 0.97], [0.51, 0.97]]
  ],
  5: [
    [[0.03, 0.03], [0.97, 0.03], [0.97, 0.33], [0.03, 0.33]],
    [[0.03, 0.35], [0.97, 0.35], [0.97, 0.65], [0.03, 0.65]],
    [[0.03, 0.67], [0.97, 0.67], [0.97, 0.97], [0.03, 0.97]]
  ],
  6: [
    [[0.03, 0.03], [0.56, 0.03], [0.41, 0.49], [0.03, 0.49]],
    [[0.58, 0.03], [0.97, 0.03], [0.97, 0.49], [0.43, 0.49]],
    [[0.03, 0.51], [0.47, 0.51], [0.53, 0.97], [0.03, 0.97]],
    [[0.49, 0.51], [0.97, 0.51], [0.97, 0.97], [0.55, 0.97]]
  ],
  7: [
    [[0.03, 0.03], [0.56, 0.03], [0.47, 0.34], [0.03, 0.34]],
    [[0.58, 0.03], [0.97, 0.03], [0.97, 0.34], [0.49, 0.34]],
    [[0.03, 0.36], [0.42, 0.36], [0.42, 0.66], [0.03, 0.66]],
    [[0.44, 0.36], [0.97, 0.36], [0.97, 0.66], [0.44, 0.66]],
    [[0.03, 0.68], [0.49, 0.68], [0.49, 0.97], [0.03, 0.97]],
    [[0.51, 0.68], [0.97, 0.68], [0.97, 0.97], [0.51, 0.97]]
  ],
  8: [
    [[0.03, 0.03], [0.49, 0.03], [0.49, 0.46], [0.03, 0.46]],
    [[0.51, 0.03], [0.97, 0.03], [0.97, 0.46], [0.51, 0.46]],
    [[0.03, 0.48], [0.38, 0.48], [0.38, 0.97], [0.03, 0.97]],
    [[0.40, 0.48], [0.97, 0.48], [0.97, 0.97], [0.40, 0.97]]
  ],
  9: [
    [[0.03, 0.03], [0.49, 0.03], [0.49, 0.34], [0.03, 0.34]],
    [[0.51, 0.03], [0.97, 0.03], [0.97, 0.34], [0.51, 0.34]],
    [[0.03, 0.36], [0.40, 0.36], [0.40, 0.66], [0.03, 0.66]],
    [[0.42, 0.36], [0.97, 0.36], [0.97, 0.66], [0.42, 0.66]],
    [[0.03, 0.68], [0.49, 0.68], [0.49, 0.97], [0.03, 0.97]],
    [[0.51, 0.68], [0.97, 0.68], [0.97, 0.97], [0.51, 0.97]]
  ]
};
const STORY = { pages: null, loading: null, idx: 0, cut: 1, t0: 0, auto: false, chap: 0, raf: 0 };
const FORGE_TREES = [
  { key: 'frost', name: '❄️ 서리 결계', cost: new Array(3, 2, 1),
    a: { id: 'frostCocytus', ic: 0, name: '코큐토스 영구 동토', desc: '주변 적을 빙결시키고 타격 시 6방향 고드름 파편 방사' },
    b: { id: 'frostChronos', ic: 1, name: '크로노스 시간 영역', desc: '범위 내 적·적 탄환을 75% 감속 + 주기적 시간 파동 탄막 소거' } },
  { key: 'aqua', name: '🫧 아쿠아 회전 병기', cost: new Array(3, 1, 2),
    a: { id: 'aquaSaw', ic: 2, name: '아쿠아 플라즈마 톱날', desc: '고속 공전하며 닿는 어둠 탄환을 터뜨려 지우는 방어 톱날' },
    b: { id: 'aquaTornado', ic: 3, name: '아쿠아 회오리 차크람', desc: '전방으로 날아가 적을 끌어모아 채색하는 왕복 물회오리' } },
  { key: 'star', name: '💫 별빛 차크람', cost: new Array(1, 3, 2),
    a: { id: 'starPong', ic: 4, name: '유성 핑퐁 차크람', desc: '벽과 적 사이를 무한 가속 도탄하며 별빛 분신을 남기는 원반' },
    b: { id: 'starHole', ic: 5, name: '은하수 특이점 블랙홀', desc: '정지 후 주변 적과 적 탄환을 빨아들여 무지개 중력 대폭발' } },
  { key: 'squad', name: '🧚 하늘 지원 편대', cost: new Array(2, 3, 1),
    a: { id: 'squadBee', ic: 6, name: '무지개 꿀벌 편대', desc: '적 머리 위를 맴돌며 통통 튀는 7색 물감 방울 연속 투하' },
    b: { id: 'squadDrone', ic: 7, name: '별빛 요정 드론 편대', desc: '회전·추적 요정 드론이 레이저와 유도 마력탄을 자동 사격' } },
  { key: 'carrot', name: '🥕 파스텔 당근 병기', cost: new Array(1, 2, 3),
    a: { id: 'carrotNuke', ic: 8, name: '전술 왕당근 미사일', desc: '조준원 후 하늘에서 초대형 왕당근이 수직 낙하해 대폭발' },
    b: { id: 'carrotAegis', ic: 9, name: '당근 이지스 포드', desc: '양옆 날개 포드에서 유도 미니 당근 12~32발 일제 포격' } },
  { key: 'thunder', name: '⚡ 천둥 번개', cost: new Array(2, 1, 3),
    a: { id: 'thunderJudge', ic: 10, name: '종말의 심판 뇌격', desc: '보스 우선 3연속 거대 황금 번개 + 8방향 지면 전류파' },
    b: { id: 'thunderCloud', ic: 11, name: '쌍극 먹구름 펫', desc: '적 탄환을 요격해 정전기를 모으고 연쇄 무지개 번개 방출' } }
];
let FORGE_IDX = 0, FORGE_LIT = [false, false, false], FORGE_PICK = 'a';

/* 💎 보석 동굴 제단: 재련소 / 네온 보석 채굴 선택 메뉴 */
function caveMenuPopup() {
  const p = panel('💎 보석 동굴', true, 'bg-crystal');
  p.style.width = '330px';
  const tip = el('div', '', '무엇을 할까요? 보석을 채굴하거나 신비한 마법을 연성할 수 있어요!');
  tip.style.cssText = 'margin:2px 4px 10px;text-align:center;font-weight:800;font-size:13px;line-height:1.45;color:#fff3bf;text-shadow:1px 1px 0 #181226;';
  p.appendChild(tip);
  const card = (ic, name, desc, c1, c2, fn) => {
    const b = el('div', '', `<div style="font-size:34px;line-height:1;flex:0 0 auto;filter:drop-shadow(2px 2px 0 #181226)">${ic}</div><div style="flex:1;min-width:0;text-align:left"><div style="font-size:16px;font-weight:900;color:#181226">${name}</div><div style="margin-top:3px;font-size:11.5px;font-weight:700;line-height:1.4;color:#3a2f55">${desc}</div></div>`);
    b.style.cssText = `display:flex;align-items:center;gap:12px;margin:0 4px 11px;padding:13px 14px;border-radius:16px;border:3px solid #181226;background:linear-gradient(135deg,${c1},${c2});box-shadow:4px 4px 0 #181226;cursor:pointer;transition:transform .12s ease;touch-action:manipulation;`;
    b.onpointerdown = () => { b.style.transform = 'translate(2px,2px) scale(.98)'; };
    b.onpointerup = b.onpointerleave = () => { b.style.transform = ''; };
    b.onclick = () => { sfx('click'); fn(); };
    return b;
  };
  p.appendChild(card('🔮', '보석 연성 재련소', '파랑·남색·보라 물감병을 주입해 12종의 특수 마법을 연성·해금해요', '#e9d5ff', '#c4b5fd', () => { closePop(); forgePopup(); }));
  p.appendChild(card('⛏️', '네온 보석 채굴 (미니게임)', '네온 곡괭이로 보석 광석을 캐서 7색 물감 가루와 마법가루를 획득해요!', '#fff3bf', '#ffd6a5', () => { closePop(); neonMine(); }));
  p.appendChild(closeBtn());
  openPop(p);
}

function forgePopup(initMsg) {
  const s = islSave();
  if (!ABC_SAVE.forgeUnlocked || typeof ABC_SAVE.forgeUnlocked !== 'object') ABC_SAVE.forgeUnlocked = {};
  const gemKeys = ['blue', 'indigo', 'violet'], gemNames = ['파랑', '남색', '보라'], gemCols = ['#38bdf8', '#818cf8', '#c084fc'];

  if (!document.getElementById('abc-forge-css')) {
    const st = document.createElement('style'); st.id = 'abc-forge-css';
    st.textContent = `
      @keyframes fgPulse { 0%,100% { transform:translate(-50%,-50%) scale(1); } 50% { transform:translate(-50%,-50%) scale(1.1); } }
      .fg-panel { width:344px!important; padding:14px 13px 13px!important; }
      .fg-panel h2 { background:linear-gradient(135deg,#6366f1 0%,#a855f7 100%)!important; letter-spacing:.5px; }
      .fg-board { position:relative; width:276px; height:316px; margin:2px auto 6px; background-size:100% 100%; background-repeat:no-repeat; transition:filter .25s ease; }
      .fg-board.lit { filter:drop-shadow(0 0 14px rgba(255,212,59,.9)); }
      .fg-fx-cv { position:absolute; inset:0; width:100%; height:100%; pointer-events:none; z-index:15; }
      .fg-center { position:absolute; left:50%; top:49.5%; transform:translate(-50%,-50%); width:86px; height:86px; border-radius:50%; display:flex; align-items:center; justify-content:center; z-index:3; transition:transform .2s ease; }
      .fg-center.lit { transform:translate(-50%,-50%) scale(1.06); }
      .fg-gem { position:absolute; width:50px; height:50px; border-radius:50%; transform:translate(-50%,-50%); cursor:pointer; display:flex; flex-direction:column; align-items:center; justify-content:center; z-index:4; transition:filter .2s ease, transform .15s ease; }
      .fg-gem.off { filter:grayscale(.55) opacity(.68); }
      .fg-gem.off:hover { filter:grayscale(.2) opacity(.95); }
      .fg-gem.on { animation:fgPulse 1.5s ease-in-out infinite; }
      .fg-gem span { position:absolute; bottom:-14px; padding:1px 7px; border-radius:999px; background:rgba(24,18,38,.92); color:#fff; font-size:9px; font-weight:bold; white-space:nowrap; border:1.5px solid rgba(255,255,255,.85); box-shadow:0 2px 0 #181226; }
      .fg-nav { position:absolute; top:49.5%; transform:translateY(-50%); width:30px; height:30px; border-radius:50%; background:linear-gradient(180deg,#fff3bf 0%,#ffd43b 100%); border:2.5px solid #181226; box-shadow:0 3px 0 #181226; font-size:11px; font-weight:bold; color:#181226; cursor:pointer; z-index:6; display:flex; align-items:center; justify-content:center; }
      .fg-nav:active { transform:translateY(-45%) scale(.93); }
      .fg-opt { padding:7px 8px; border-radius:13px; border:2.5px solid #181226; cursor:pointer; text-align:left; transition:all .15s ease; height:86px; box-sizing:border-box; display:flex; flex-direction:column; justify-content:space-between; }
    `;
    document.head.appendChild(st);
  }

  const p = panel('💎 보석 동굴 재련소', true, 'bg-crystal');
  p.classList.add('fg-panel');

  const bar = el('div', '');
  bar.style.cssText = 'display:flex;gap:6px;justify-content:center;margin:0 0 4px;';
  const gemPills = gemKeys.map(() => {
    const tag = el('span', '');
    tag.style.cssText = 'flex:1;padding:3px 6px;border-radius:999px;background:#ffffff;color:#181226;font-size:10px;font-weight:bold;border:2px solid #181226;box-shadow:0 2px 0 #181226;display:flex;align-items:center;justify-content:center;gap:3px;';
    bar.appendChild(tag);
    return tag;
  });
  p.appendChild(bar);

  const board = el('div', 'fg-board');
  if (A.ui.forge_alchemy_frame) board.style.backgroundImage = `url(${U(A.ui.forge_alchemy_frame)})`;
  else { board.style.background = '#faf6ff'; board.style.border = '3px solid #181226'; board.style.borderRadius = '16px'; }

  const prevB = el('button', 'fg-nav', '◀'); prevB.style.left = '8px';
  const nextB = el('button', 'fg-nav', '▶'); nextB.style.right = '8px';
  board.append(prevB, nextB);

  const fxCv = document.createElement('canvas');
  fxCv.className = 'fg-fx-cv'; fxCv.width = 276; fxCv.height = 316;
  board.appendChild(fxCv);

  const center = el('div', 'fg-center');
  board.appendChild(center);

  const gemCoords = [['20.3%', '17.5%'], ['79.7%', '17.5%'], ['50%', '82.8%']];
  const gemEls = gemKeys.map((gk, idx) => {
    const gEl = el('div', 'fg-gem off');
    gEl.style.left = gemCoords[idx][0]; gEl.style.top = gemCoords[idx][1];
    const gCv = A.forgeGems && A.forgeGems[idx];
    if (gCv) { const im = new Image(); im.src = U(gCv); im.style.cssText = 'width:38px;height:38px;object-fit:contain;'; gEl.appendChild(im); }
    else gEl.innerHTML = `<div style="font-size:22px">💎</div>`;
    const lbl = el('span', '');
    gEl.appendChild(lbl);
    board.appendChild(gEl);
    return { gEl, lbl };
  });
  p.appendChild(board);

  const treeTitle = el('div', '');
  treeTitle.style.cssText = 'font-size:11.5px;font-weight:bold;color:#181226;margin-bottom:5px;display:flex;align-items:center;justify-content:center;gap:6px;';
  p.appendChild(treeTitle);

  const optRow = el('div', '');
  optRow.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-bottom:7px;transition:opacity .15s ease;';
  const optCards = ['a', 'b'].map(side => {
    const c = el('div', 'fg-opt');
    optRow.appendChild(c);
    return { side, el: c };
  });
  p.appendChild(optRow);

  const actBtn = el('button', '');
  actBtn.style.cssText = 'width:92%;padding:9px 14px;border-radius:999px;border:3px solid #181226;box-shadow:0 4px 0 #181226;font-size:12.5px;font-weight:bold;cursor:pointer;font-family:inherit;transition:all .15s ease;white-space:nowrap;';
  p.appendChild(actBtn);

  function showMsg(txt) {
    const m = el('div', '', txt);
    m.style.cssText = 'position:absolute;left:50%;top:66%;transform:translate(-50%,-50%);padding:7px 15px;border-radius:999px;background:rgba(24,18,38,.94);color:#ffe066;border:2px solid #fff;font-size:11.5px;font-weight:bold;z-index:25;white-space:nowrap;pointer-events:none;box-shadow:0 4px 12px rgba(0,0,0,.35);';
    p.appendChild(m);
    setTimeout(() => m.remove(), 1300);
  }

  let fgAlive = true;
  const gx = fxCv.getContext('2d');
  const gPts = [[276 * 0.203, 316 * 0.175], [276 * 0.797, 316 * 0.175], [276 * 0.50, 316 * 0.828]];
  const cx0 = 276 * 0.50, cy0 = 316 * 0.495;
  const pOff = document.createElement('canvas'); pOff.width = 138; pOff.height = 158;
  const pOffCtx = pOff.getContext('2d');
  const pImgData = pOffCtx.createImageData(138, 158);
  let activeFxList = [];

  function createGoldenImplosion(ox, oy) {
    const streaks = [], dust = [];
    // 1) 바깥에서 중심 코어로 빨려 들어가는 가느다란 픽셀 빛줄기 26가닥
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * TAU + rnd(-0.12, 0.12);
      streaks.push({
        a, r0: rnd(26, 56), len: rnd(5, 11),
        delay: rnd(0, 0.18), dur: rnd(0.45, 0.62)
      });
    }
    // 2) 주변에서 소용돌이치며 빨려 들어가는 1px 별빛 입자 38개
    for (let i = 0; i < 38; i++) {
      const a = rnd(0, TAU), r0 = rnd(18, 58);
      dust.push({
        a, r0, va: (Math.random() < 0.5 ? 1 : -1) * rnd(0.8, 2.2),
        delay: rnd(0, 0.15), dur: rnd(0.48, 0.68), bright: Math.random() < 0.45
      });
    }
    return { t: 0, maxT: 1.05, ox, oy, streaks, dust };
  }

  function triggerGoldenShatter() {
    activeFxList.push(createGoldenImplosion(69, 78));
    // 0.62초 동안 중심 한 점으로 응축되었다가 폭발과 함께 재탄생
    center.style.transition = 'transform 0.58s cubic-bezier(.4,0,.8,.6), filter 0.58s ease-in';
    center.style.transform = 'translate(-50%,-50%) scale(0.12)';
    center.style.filter = 'brightness(2.8) drop-shadow(0 0 16px #ffd43b)';
    setTimeout(() => {
      if (!center) return;
      center.style.transition = 'transform 0.42s cubic-bezier(.2,1.4,.4,1), filter 0.42s ease-out';
      center.style.transform = 'translate(-50%,-50%) scale(1.08)';
      center.style.filter = 'brightness(1.15) drop-shadow(0 0 12px #ffd43b)';
      setTimeout(() => { if (center) { center.style.transform = 'translate(-50%,-50%) scale(1)'; center.style.filter = ''; } }, 440);
    }, 620);
  }

  let prevNow = performance.now();
  function fgLoop(now) {
    if (!fgAlive || !document.body.contains(fxCv)) return;
    requestAnimationFrame(fgLoop);
    const dt = Math.min(0.05, (now - prevNow) / 1000); prevNow = now;
    gx.clearRect(0, 0, 276, 316);
    gx.imageSmoothingEnabled = false;
    const t = now / 1000;
    const allOn = FORGE_LIT[0] && FORGE_LIT[1] && FORGE_LIT[2];

    for (let i = 0; i < 3; i++) {
      if (!FORGE_LIT[i]) continue;
      const [sx, sy] = gPts[i];
      gx.save();
      gx.strokeStyle = gemCols[i];
      gx.lineWidth = allOn ? 3.2 : 2.0;
      gx.globalAlpha = allOn ? 0.85 : 0.55;
      gx.setLineDash([6, 6]);
      gx.lineDashOffset = -t * 48;
      gx.beginPath(); gx.moveTo(sx, sy); gx.lineTo(cx0, cy0); gx.stroke();
      gx.setLineDash([]);
      for (let k = 0; k < 3; k++) {
        const prog = (t * 1.1 + k / 3 + i * 0.2) % 1;
        const px = sx + (cx0 - sx) * prog, py = sy + (cy0 - sy) * prog;
        gx.globalAlpha = Math.sin(prog * Math.PI);
        gx.fillStyle = '#ffffff';
        gx.beginPath(); gx.arc(px, py, allOn ? 3.2 : 2.2, 0, TAU); gx.fill();
      }
      gx.restore();
    }

    if (allOn) {
      gx.save(); gx.translate(cx0, cy0);
      const pulse = 0.75 + 0.25 * Math.sin(t * 5);
      const radG = gx.createRadialGradient(0, 0, 12, 0, 0, 66);
      radG.addColorStop(0, `rgba(255, 243, 191, ${0.55 * pulse})`);
      radG.addColorStop(0.65, `rgba(192, 132, 252, ${0.32 * pulse})`);
      radG.addColorStop(1, 'rgba(255, 255, 255, 0)');
      gx.fillStyle = radG; gx.beginPath(); gx.arc(0, 0, 66, 0, TAU); gx.fill();

      gx.save(); gx.rotate(t * 0.9);
      gx.strokeStyle = '#ffd43b'; gx.lineWidth = 2.4;
      gx.setLineDash([10, 6]); gx.beginPath(); gx.arc(0, 0, 56, 0, TAU); gx.stroke();
      gx.setLineDash([]);
      gx.restore();

      gx.save(); gx.rotate(-t * 1.4);
      gx.strokeStyle = 'rgba(255, 255, 255, 0.85)'; gx.lineWidth = 1.6;
      for (let tri = 0; tri < 2; tri++) {
        gx.beginPath();
        for (let v = 0; v < 3; v++) {
          const a = (v * TAU / 3) + tri * (Math.PI / 3);
          v ? gx.lineTo(Math.cos(a) * 44, Math.sin(a) * 44) : gx.moveTo(Math.cos(a) * 44, Math.sin(a) * 44);
        }
        gx.closePath(); gx.stroke();
      }
      gx.restore(); gx.restore();
    }

    // 정품 pixelfx implosion(수축 링 + 광선 흡입 → 임계 폭발) 금빛 픽셀 버퍼 렌더링
    if (activeFxList.length) {
      const buf = pImgData.data;
      buf.fill(0);
      const putPx = (px, py, r, g, b, a) => {
        const ix = Math.round(px), iy = Math.round(py);
        if (ix < 0 || iy < 0 || ix >= 138 || iy >= 158) return;
        const o = (iy * 138 + ix) * 4;
        if (a > buf[o + 3]) { buf[o] = r; buf[o + 1] = g; buf[o + 2] = b; buf[o + 3] = a; }
      };
      const putRing = (ox, oy, rad, r, g, b, a, thick) => {
        if (rad < 1) return;
        const steps = Math.max(36, Math.round(rad * 7));
        for (let s = 0; s < steps; s++) {
          const ang = (s / steps) * TAU, c = Math.cos(ang), sn = Math.sin(ang);
          for (let w = 0; w < (thick || 1); w++) putPx(ox + c * (rad + w * 0.6), oy + sn * (rad + w * 0.6), r, g, b, a);
        }
      };

      for (let i = activeFxList.length - 1; i >= 0; i--) {
        const fx = activeFxList[i];
        fx.t += dt;
        if (fx.t >= fx.maxT) { activeFxList.splice(i, 1); continue; }

        const boomT = 0.62;
        if (fx.t < boomT) {
          // [1단계: 0.00 ~ 0.62초] 바깥에서 중심으로 수축하는 이중 픽셀 원 + 광선 흡입 + 중심 코어 성장
          const k = fx.t / boomT;
          const easeIn = k * k;
          const rOuter = 54 * (1 - easeIn * 0.88);
          const rInner = 34 * (1 - easeIn * 0.85);
          putRing(fx.ox, fx.oy, rOuter, 255, 248, 210, Math.round(235 * Math.min(1, k * 3)), 1);
          putRing(fx.ox, fx.oy, rInner, 255, 200, 60, Math.round(210 * Math.min(1, k * 3)), 1);

          // 중심 빛 코어 성장
          const coreR = 1.5 + easeIn * 4.5;
          for (let cy = -6; cy <= 6; cy++) for (let cx = -6; cx <= 6; cx++) {
            const d = Math.hypot(cx, cy);
            if (d <= coreR) putPx(fx.ox + cx, fx.oy + cy, 255, 252, 235, 255);
            else if (d <= coreR + 3) putPx(fx.ox + cx, fx.oy + cy, 255, 212, 59, Math.round(140 * (1 - (d - coreR) / 3)));
          }

          // 안쪽으로 빨려 들어가는 가느다란 광선 줄기
          for (const st of fx.streaks) {
            if (fx.t < st.delay) continue;
            const sk = clamp((fx.t - st.delay) / st.dur, 0, 1);
            const rHead = st.r0 * (1 - sk * sk);
            const len = st.len * (1 - sk * 0.5);
            for (let l = 0; l <= len; l++) {
              const rr = rHead + l;
              const fade = (1 - l / (len + 1));
              putPx(fx.ox + Math.cos(st.a) * rr, fx.oy + Math.sin(st.a) * rr, 255, fade > 0.5 ? 250 : 210, fade > 0.5 ? 225 : 70, Math.round(240 * fade));
            }
          }

          // 수축하는 1px 금빛 입자
          for (const pt of fx.dust) {
            if (fx.t < pt.delay) continue;
            const dk = clamp((fx.t - pt.delay) / pt.dur, 0, 1);
            const rr = pt.r0 * (1 - dk * dk);
            const ang = pt.a + pt.va * dk;
            const px = fx.ox + Math.cos(ang) * rr, py = fx.oy + Math.sin(ang) * rr;
            if (pt.bright) putPx(px, py, 255, 253, 235, 255);
            else putPx(px, py, 255, 208, 55, 230);
          }
        } else {
          // [2단계: 0.62 ~ 1.05초] 임계 붕괴 후 선명한 이중 원형 파동 + 방사형 픽셀 스파크 폭발
          const ek = (fx.t - boomT) / (fx.maxT - boomT);
          const easeOut = 1 - Math.pow(1 - ek, 2.4);
          const al = Math.round(255 * (1 - ek));
          const r1 = 6 + easeOut * 44;
          const r2 = 4 + easeOut * 30;
          putRing(fx.ox, fx.oy, r1, 255, 252, 230, al, ek < 0.35 ? 2 : 1);
          putRing(fx.ox, fx.oy, r2, 255, 212, 59, Math.round(al * 0.85), 1);

          // 중심에서 바깥으로 뻗는 방사형 픽셀 광선
          for (let s = 0; s < 16; s++) {
            const ang = (s / 16) * TAU + 0.15;
            const rStart = 4 + easeOut * 14, rEnd = 10 + easeOut * 38;
            for (let rr = rStart; rr <= rEnd; rr++) {
              putPx(fx.ox + Math.cos(ang) * rr, fx.oy + Math.sin(ang) * rr, 255, 245, 195, al);
            }
          }
        }
      }

      // 은은한 황금빛 글로우 오버레이 (영상 속 보라빛 글로우의 금빛 버전)
      const topFx = activeFxList[activeFxList.length - 1];
      const glowR = topFx.t < 0.62 ? (28 + (topFx.t / 0.62) * 32) : (64 * (1 - (topFx.t - 0.62) / 0.43));
      if (glowR > 4) {
        gx.save();
        const gg = gx.createRadialGradient(cx0, cy0, 2, cx0, cy0, glowR);
        gg.addColorStop(0, 'rgba(255, 250, 215, 0.65)');
        gg.addColorStop(0.5, 'rgba(255, 212, 59, 0.32)');
        gg.addColorStop(1, 'rgba(255, 180, 20, 0)');
        gx.fillStyle = gg;
        gx.beginPath(); gx.arc(cx0, cy0, glowR, 0, TAU); gx.fill();
        gx.restore();
      }

      pOffCtx.putImageData(pImgData, 0, 0);
      gx.drawImage(pOff, 0, 0, 276, 316);
    }
  }
  function syncForge(animate) {
    const tr = FORGE_TREES[FORGE_IDX];
    const allLit = FORGE_LIT[0] && FORGE_LIT[1] && FORGE_LIT[2];

    gemKeys.forEach((gk, idx) => {
      const pillCv = A.ui.forge_pills && A.ui.forge_pills[idx];
      if (pillCv) {
        gemPills[idx].style.cssText = `flex:1;height:30px;background:url(${U(pillCv)}) center/100% 100% no-repeat;border:none;box-shadow:none;display:flex;align-items:center;justify-content:center;padding-left:14px;font-size:10px;font-weight:bold;color:#181226;`;
        gemPills[idx].innerHTML = `${gemNames[idx]} <b>${s.islandPaint[gk] | 0}병</b>`;
      } else {
        gemPills[idx].innerHTML = `<i style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${gemCols[idx]};border:1.2px solid #181226"></i>${gemNames[idx]} <b>${s.islandPaint[gk] | 0}병</b>`;
      }
    });

    board.classList.toggle('lit', allLit);
    center.classList.toggle('lit', allLit);
    const activeBranch = tr[FORGE_PICK] || tr.a;
    const cIc = A.forgeIc && A.forgeIc[activeBranch.ic];
    center.innerHTML = cIc
      ? `<img src="${U(cIc)}" style="width:62px;height:62px;object-fit:contain;filter:drop-shadow(0 3px 0 rgba(24,18,38,.35));">`
      : `<b style="font-size:12px;color:#181226">${tr.name}</b>`;

    gemKeys.forEach((gk, idx) => {
      const lit = FORGE_LIT[idx], need = tr.cost[idx], have = s.islandPaint[gk] | 0;
      const { gEl, lbl } = gemEls[idx];
      gEl.className = 'fg-gem ' + (lit ? 'on' : 'off');
      gEl.style.filter = lit ? `drop-shadow(0 0 10px ${gemCols[idx]})` : '';
      lbl.textContent = lit ? '✨ 완료' : `${gemNames[idx]} ×${need}`;
      lbl.style.borderColor = lit ? gemCols[idx] : 'rgba(255,255,255,.75)';
      gEl.onclick = () => {
        if (lit) { FORGE_LIT[idx] = false; sfx('click'); syncForge(false); return; }
        if (have < need) { sfx('hit'); showMsg(`${gemNames[idx]} 물감병이 부족해요! (${have}/${need})`); return; }
        FORGE_LIT[idx] = true;
        sfx('pick'); vib(25);
        syncForge(false);
        showMsg(FORGE_LIT.every(Boolean) ? '✨ 연성진 점등 완료! 아래 강화 버튼을 누르세요!' : `${gemNames[idx]} 보석 장착!`);
      };
    });

    const renderBottom = () => {
      treeTitle.innerHTML = `<span>${tr.name}</span><span style="padding:1px 8px;border-radius:999px;background:${allLit ? '#fff3bf' : '#f1f5f9'};border:1.5px solid #181226;font-size:9.5px;color:${allLit ? '#d97706' : '#64748b'}">${allLit ? '★ 연성 준비 완료' : '소켓 3곳 터치 주입'}</span>`;
    

      optCards.forEach(({ side, el: c }) => {
        const br = tr[side], unlocked = !!ABC_SAVE.forgeUnlocked[br.id], picked = FORGE_PICK === side;
        const bIc = A.forgeIc && A.forgeIc[br.ic];
        const cardCv = A.ui.forge_cards && A.ui.forge_cards[br.ic];
        c.style.height = '98px';
        if (cardCv) {
          c.style.background = `url(${U(cardCv)}) center/100% 100% no-repeat`;
          c.style.border = 'none';
          c.style.padding = '11px 19px 10px';
          c.style.boxShadow = 'none';
          c.style.filter = picked ? 'drop-shadow(0 0 7px #ff5ca8) brightness(1.03)' : 'none';
        } else {
          c.style.background = unlocked ? 'linear-gradient(180deg,#f0fdf4 0%,#dcfce7 100%)' : picked ? 'linear-gradient(180deg,#fff5f9 0%,#ffe4f0 100%)' : '#ffffff';
          c.style.boxShadow = picked ? '0 0 0 2.5px #ff5ca8, 0 3px 0 #181226' : '0 3px 0 #181226';
        }
        c.innerHTML = `<div style="display:flex;align-items:center;gap:3px">`
          + (bIc ? `<img src="${U(bIc)}" style="width:18px;height:18px;object-fit:contain;flex-shrink:0">` : '')
          + `<b style="font-size:9.3px;color:#181226;line-height:1.12;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${br.name}</b></div>`
          + `<div style="font-size:7.8px;color:#3d2817;line-height:1.18;word-break:keep-all">${br.desc}</div>`
          + `<div style="display:flex;justify-content:flex-end"><span style="font-size:7.8px;font-weight:bold;padding:1px 7px;border-radius:999px;background:${unlocked ? '#16a34a' : picked ? '#ec4899' : '#64748b'};color:#fff">${unlocked ? '✔ 해금됨' : picked ? '선택됨' : '선택'}</span></div>`;
        c.onclick = () => {
          if (FORGE_PICK === side) return;
          sfx('click');
          FORGE_PICK = side;
          syncForge(false);
        };
      });

      const curBr = tr[FORGE_PICK], curDone = !!ABC_SAVE.forgeUnlocked[curBr.id];
      const btnCv = A.ui.forge_btns && A.ui.forge_btns[curDone ? 1 : 0];
      actBtn.textContent = curDone ? `✔ ${curBr.name} 연성 완료!` : allLit ? `✨ ${curBr.name} 연성 시작!` : `🔒 3대 보석 소켓을 먼저 주입하세요`;
      if (btnCv) {
        actBtn.style.background = `url(${U(btnCv)}) center/100% 100% no-repeat`;
        actBtn.style.border = 'none';
        actBtn.style.boxShadow = 'none';
        actBtn.style.height = '44px';
        actBtn.style.paddingTop = curDone ? '14px' : '9px';
        actBtn.style.color = '#ffffff';
        actBtn.style.textShadow = '-1.2px -1.2px 0 #181226, 1.2px -1.2px 0 #181226, -1.2px 1.2px 0 #181226, 1.2px 1.2px 0 #181226';
        actBtn.style.filter = (!curDone && !allLit) ? 'grayscale(.7) opacity(.75)' : 'none';
      } else {
        actBtn.style.background = curDone ? 'linear-gradient(180deg,#4ade80 0%,#16a34a 100%)' : allLit ? 'linear-gradient(180deg,#ff85b3 0%,#e04885 100%)' : '#e2e8f0';
        actBtn.style.color = (curDone || allLit) ? '#ffffff' : '#64748b';
      }

      actBtn.onclick = () => {
        if (curDone) { sfx('click'); showMsg('이미 연성이 완료된 마법이에요!'); return; }
        if (!allLit) { sfx('hit'); showMsg('먼저 위 파랑·남색·보라 보석 소켓을 주입해 주세요!'); return; }
        if (!gemKeys.every((gk, idx) => (s.islandPaint[gk] | 0) >= tr.cost[idx])) {
          sfx('hit'); showMsg('보유한 물감병이 부족해요!'); return;
        }
        gemKeys.forEach((gk, idx) => { s.islandPaint[gk] -= tr.cost[idx]; });
        ABC_SAVE.forgeUnlocked[curBr.id] = true;
        FORGE_LIT = [false, false, false];
        saveGame(); sfx('bomb'); sfx('rescue'); vib(60);
        triggerGoldenShatter();
        syncForge(false);
        setTimeout(() => { if (fgAlive) showMsg(`🎉 [${curBr.name}] 연성 재련 성공!`); }, 450);
      };
      if (animate) optRow.style.opacity = '1';
    };

    if (animate) {
      optRow.style.opacity = '0';
      setTimeout(renderBottom, 110);
    } else {
      renderBottom();
    }
  }

  prevB.onclick = () => { sfx('click'); FORGE_IDX = (FORGE_IDX + FORGE_TREES.length - 1) % FORGE_TREES.length; FORGE_LIT = [false, false, false]; FORGE_PICK = 'a'; syncForge(true); };
  nextB.onclick = () => { sfx('click'); FORGE_IDX = (FORGE_IDX + 1) % FORGE_TREES.length; FORGE_LIT = [false, false, false]; FORGE_PICK = 'a'; syncForge(true); };


  syncForge(false);
  if (initMsg) showMsg(initMsg);
  p.appendChild(closeBtn(() => { fgAlive = false; FORGE_LIT = [false, false, false]; caveMenuPopup(); }));
  openPop(p);
  prevNow = performance.now();
  requestAnimationFrame(fgLoop);
}

function storyLoad() {
  if (STORY.pages && STORY.pages.length) return Promise.resolve(STORY.pages);
  if (STORY.loading) return STORY.loading;
  return STORY.loading = (async () => {
    const pages = [];
    for (let p = 1; p <= 20; p++) {
      let foundInPage = 0;
      for (let c = 1; c <= 15; c++) {
        const im = await loadImg(`${BASE}story/prologue_${p}-${c}.png`);
        if (!im) break;
        pages.push(im);
        foundInPage++;
      }
      if (!foundInPage) break;
    }
    STORY.loading = null;
    if (pages.length) { STORY.pages = pages; LOG.ok.push(`story/prologue_1-1 ~ 총 ${pages.length}컷 로드 완료`); }
    else LOG.miss.push('story/prologue_1-1.png (파일 없음)');
    return pages;
  })();
}
const storyCuts = () => PROLOGUE_CUTS[STORY.idx + 1] || [[[0, 0], [1, 0], [1, 1], [0, 1]]];
function storyUI() {
  if (!document.getElementById('story-css')) {
    const st = document.createElement('style'); st.id = 'story-css';
    st.textContent = `#s-story{position:absolute;inset:0;background:#0d0a14;z-index:60;display:none;pointer-events:auto;user-select:none;touch-action:manipulation}#s-story.on{display:block}
#s-story canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.st-b{position:absolute;padding:7px 12px;border-radius:12px;background:rgba(255,159,198,.95);color:#fff;border:2px solid #fff;font-size:13px;text-shadow:0 1px 0 #b3456d;cursor:pointer;box-shadow:0 3px 0 rgba(60,20,50,.5)}.st-b:active{transform:translateY(3px);box-shadow:none}
#st-skip{right:10px;top:calc(10px + env(safe-area-inset-top,0px))}#st-next{right:50%;transform:translateX(50%);bottom:calc(14px + env(safe-area-inset-bottom,0px));padding:9px 22px;font-size:15px}#st-next:active{transform:translateX(50%) translateY(3px)}
#st-cnt{left:12px;top:calc(14px + env(safe-area-inset-top,0px));color:#fff;font-size:12px;text-shadow:0 1px 3px #000}
.st-gal{display:flex;align-items:center;justify-content:center;gap:8px;margin:10px 0}.st-gal .ar{width:38px;height:38px;border-radius:50%;background:#ff9fc6;color:#fff;border:3px solid #fff;display:flex;align-items:center;justify-content:center;font-size:18px;cursor:pointer;box-shadow:0 3px 0 #b3456d}.st-gal .ar:active{transform:translateY(3px);box-shadow:none}
.st-gal .ch{flex:1;padding:16px 6px;border-radius:10px;background:#fffdf7;border:3px solid #c9a775;font-size:17px;color:#63391d;cursor:pointer}`;
    document.head.appendChild(st);
  }
  let sc = document.getElementById('s-story');
  if (!sc) {
    sc = el('div', ''); sc.id = 's-story'; ui.appendChild(sc);
    const c = document.createElement('canvas'); c.width = 720; c.height = 1280; c.id = 'st-cv'; sc.appendChild(c);
    sc.appendChild(el('div', 'st-b', '')).id = 'st-skip'; sc.appendChild(el('div', 'st-b', '')).id = 'st-next'; sc.appendChild(el('div', '', '')).id = 'st-cnt';
    const go = ev => { ev && ev.stopPropagation(); sfx('click'); storyNext(); };
    sc.addEventListener('click', go); sc.querySelector('#st-next').addEventListener('click', go);
    sc.querySelector('#st-skip').addEventListener('click', ev => { ev.stopPropagation(); sfx('click'); storyEnd(); });
    addEventListener('keydown', e => { if (!sc.classList.contains('on')) return; if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter') { e.preventDefault(); storyNext(); } });
  }
  return sc;
}
// 컷 다각형을 clip() 해서 열린 컷만 선명하게, 아직 안 열린 컷은 어두운 톤으로 덮는다 (새로 열리는 컷은 0.22초 페이드인)
function storyDraw() {
  const sc = document.getElementById('s-story'); if (!sc || !sc.classList.contains('on') || !STORY.pages) { STORY.raf = 0; return; }
  const c = sc.querySelector('#st-cv'), g = c.getContext('2d'), im = STORY.pages[STORY.idx];
  g.clearRect(0, 0, c.width, c.height); g.fillStyle = '#0d0a14'; g.fillRect(0, 0, c.width, c.height);
  const f = clamp((performance.now() - STORY.t0) / 450, 0, 1); // 0.45초 동안 부드럽게 페이드인
  const ease = 1 - Math.pow(1 - f, 3);
  if (STORY.prevIdx != null && STORY.prevIdx !== STORY.idx && f < 1 && STORY.pages[STORY.prevIdx]) {
    const pim = STORY.pages[STORY.prevIdx], psc = Math.min(c.width / pim.naturalWidth, c.height / pim.naturalHeight);
    const pw = pim.naturalWidth * psc, ph = pim.naturalHeight * psc;
    g.save(); g.globalAlpha = 1 - ease; g.imageSmoothingEnabled = true;
    g.drawImage(pim, (c.width - pw) / 2, (c.height - ph) / 2, pw, ph); g.restore();
  }
  const sc2 = Math.min(c.width / im.naturalWidth, c.height / im.naturalHeight), iw = im.naturalWidth * sc2, ih = im.naturalHeight * sc2;
  g.save(); g.globalAlpha = ease; g.imageSmoothingEnabled = true;
  g.drawImage(im, (c.width - iw) / 2, (c.height - ih) / 2, iw, ih); g.restore();
  STORY.raf = requestAnimationFrame(storyDraw);
}
async function openStory(auto) {
  const pages = await storyLoad(); STORY.auto = !!auto;
  if (!pages.length) { if (auto) { ABC_SAVE.storySeen = 1; saveGame(); goLobby(); } else infoPopup(STT().gal, STT().soon); return; }
  closePop(); const sc = storyUI(), t = STT(); STORY.idx = 0; STORY.prevIdx = null; STORY.t0 = performance.now(); storyShow(); sc.classList.add('on');
  sc.querySelector('#st-skip').textContent = auto ? t.skip : t.close; if (!STORY.raf) STORY.raf = requestAnimationFrame(storyDraw);
}
function storyShow() {
  const sc = storyUI(), t = STT(), n = STORY.pages.length, last = STORY.idx >= n - 1;
  sc.querySelector('#st-cnt').textContent = `${STORY.idx + 1} / ${n}`;
  sc.querySelector('#st-next').textContent = last ? (STORY.auto ? 'START ▶' : t.end) : t.next;
}
function storyNext() {
  if (STORY.idx < STORY.pages.length - 1) { STORY.prevIdx = STORY.idx; STORY.idx++; STORY.t0 = performance.now(); storyShow(); }
  else { storyEnd(); }
}
function storyEnd() {
  const sc = storyUI(); sc.classList.remove('on');
  if (STORY.auto) { ABC_SAVE.storySeen = 1; saveGame(); STORY.auto = false; goLobby(); } else storyGallery(STORY.chap);
}
function storyGallery(i) {
  STORY.chap = i = clamp(i | 0, 0, 5); const t = STT(), p = panel(t.gal, true), names = [t.pro, 'ST.1', 'ST.2', 'ST.3', 'ST.4', 'ST.5'];
  const row = el('div', 'st-gal'), L_ = el('div', 'ar', '◀'), R_ = el('div', 'ar', '▶'), ch = el('div', 'ch', names[i]);
  L_.addEventListener('click', () => { sfx('click'); storyGallery((i + 5) % 6); }); R_.addEventListener('click', () => { sfx('click'); storyGallery((i + 1) % 6); });
  row.append(L_, ch, R_); p.appendChild(row);
  if (i === 0) { ch.addEventListener('click', () => { sfx('click'); openStory(false); }); p.appendChild(kc('select', 70, () => openStory(false))); }
  else p.appendChild(el('p', '', t.soon));
  p.appendChild(closeBtn()); openPop(p);
}
function startFlow() {   // START: 새 게임이면 프롤로그 만화컷 자동 재생, 아니면 바로 로비
  if ((!ABC_SAVE.storySeen && !HAD_SAVE) || QS.has('story')) openStory(true); else goLobby();
}

/* ================================================================
 * 9. 메인 루프 & 부팅
 * ================================================================ */
/* ---- 로비·마을 공통 하단 6탭 내비게이션 독 (치이포케 스타일) ---- */
const DOCK = { el: null, ready: false, icons: [], bar: null, badge: null, btns: [] };
async function initBottomDock() {
  if (DOCK.ready) return; DOCK.ready = true;
  const [icIm, dkIm] = await Promise.all([
    loadImg(BASE + 'for_UI/nav_icons_sheet.png'),
    loadImg(BASE + 'for_UI/nav_dock_sheet.png')
  ]);
  if (icIm) {
    const cw = Math.floor(icIm.naturalWidth / 3), ch = Math.floor(icIm.naturalHeight / 2);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) {
      const cv = cnv(cw, ch); cv.getContext('2d').drawImage(icIm, c * cw, r * ch, cw, ch, 0, 0, cw, ch);
      DOCK.icons.push(islTrim(islKey(cv, true)));
    }
  }
  if (dkIm) {
    const w = dkIm.naturalWidth, h = dkIm.naturalHeight, bh = Math.floor(h * 0.45);
    const c1 = cnv(w, bh); c1.getContext('2d').drawImage(dkIm, 0, 0, w, bh, 0, 0, w, bh);
    DOCK.bar = islTrim(islKey(c1, true));
    const c2 = cnv(w, h - bh); c2.getContext('2d').drawImage(dkIm, 0, bh, w, h - bh, 0, 0, w, h - bh);
    DOCK.badge = islTrim(islKey(c2, true));
  }
  renderBottomDock();
}
function renderBottomDock() {
  const UI = document.getElementById('ui'); if (!UI) return;
  if (!DOCK.el) {
    const st = document.createElement('style');
    st.textContent = `
      #abc-dock{position:absolute;left:4px;right:4px;bottom:4px;height:62px;display:none;align-items:flex-end;justify-content:space-around;padding:0 6px 5px;box-sizing:border-box;z-index:55;pointer-events:auto;user-select:none;touch-action:manipulation;}
      #abc-dock .dk-tab{flex:1;height:52px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;cursor:pointer;position:relative;pointer-events:auto;transition:transform .12s cubic-bezier(.3,1.7,.5,1);}
      #abc-dock .dk-tab:active{transform:translateY(2px) scale(.93);}
      #abc-dock .dk-tab img{width:30px;height:30px;object-fit:contain;pointer-events:none;}
      #abc-dock .dk-tab span{font-size:10px;font-weight:bold;color:#6e4f3a;text-shadow:0 1px 0 #fff;line-height:1;white-space:nowrap;}
      #abc-dock .dk-tab.act::after{content:'';position:absolute;bottom:-2px;width:18px;height:3px;border-radius:2px;background:#ff7aa8;}
      #abc-dock .dk-hero{flex:1.25;height:68px;margin-top:-12px;display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;position:relative;transition:transform .12s cubic-bezier(.3,1.7,.5,1);}
      #abc-dock .dk-hero:active{transform:translateY(2px) scale(.94);}
      #abc-dock .dk-hero img{width:36px;height:36px;object-fit:contain;margin-top:4px;pointer-events:none;}
      #abc-dock .dk-hero span{font-size:10.5px;font-weight:bold;color:#c23b75;text-shadow:0 1px 0 #fff;line-height:1;margin-top:1px;}
    `;
    document.head.appendChild(st);
    DOCK.el = el('div', ''); DOCK.el.id = 'abc-dock';
    UI.appendChild(DOCK.el);
  }
  const box = DOCK.el; box.innerHTML = ''; DOCK.btns = [];
  if (DOCK.bar) {
    box.style.backgroundImage = `url(${U(DOCK.bar)})`;
    box.style.backgroundSize = '100% 100%';
    box.style.backgroundColor = 'transparent';
  } else {
    box.style.background = 'rgba(255,253,245,.96)';
    box.style.border = '2.5px solid #6e4f3a';
    box.style.borderRadius = '14px';
  }
  const T_ = ({
    ko: ['토낑이 집', '친구 수첩', '채색 모험!', '물감 공방', '동화 마을', '물감 머신'],
    jp: ['おうち', 'ともだち帳', 'いろどり冒険！', '絵の具工房', 'おとぎ村', '絵の具マシン'],
    en: ['Home', 'Friends', 'Paint Quest!', 'Atelier', 'Village', 'Machine']
  })[OPT.lang] || ['토낑이 집', '친구 수첩', '채색 모험!', '물감 공방', '동화 마을', '물감 머신'];
  const items = [
    { key: 'lobby',  ic: 0, em: '🏠', fn: () => { if (state !== 'lobby') goLobby(); } },
    { key: 'book',   ic: 1, em: '📖', fn: () => dollPopup() },
    { key: 'battle', ic: 2, em: '🎨', hero: true, fn: () => weaponPopup() },
    { key: 'craft',  ic: 3, em: '🛠️', fn: () => atelierPopup() },
    { key: 'town',   ic: 4, em: '🏡', fn: () => { if (state !== 'island') goIsland(false); } },
    { key: 'mach',   ic: 5, em: '🧪', fn: () => machinePopup() }
  ];
  items.forEach((it, idx) => {
    const b = el('div', it.hero ? 'dk-hero' : 'dk-tab');
    if (it.hero && DOCK.badge) {
      b.style.backgroundImage = `url(${U(DOCK.badge)})`;
      b.style.backgroundSize = 'contain';
      b.style.backgroundPosition = 'center';
      b.style.backgroundRepeat = 'no-repeat';
    }
    const ic = DOCK.icons[it.ic];
    if (ic) { const im = new Image(); im.src = U(ic); b.appendChild(im); }
    else { const em = el('div', '', it.em); em.style.fontSize = it.hero ? '24px' : '20px'; b.appendChild(em); }
    b.appendChild(el('span', '', T_[idx]));
    let lastTap = 0;
    const fire = ev => { ev.stopPropagation(); if (ev.cancelable) ev.preventDefault(); const n = performance.now(); if (n - lastTap < 220) return; lastTap = n; startBgm(); sfx('click'); it.fn(); };
    b.addEventListener('pointerdown', fire);
    b.addEventListener('click', fire);
    box.appendChild(b);
    DOCK.btns.push({ key: it.key, el: b });
  });
}
function tickBottomDock() {
  if (!DOCK.ready) initBottomDock();
  if (!DOCK.el) return;
  const UI = document.getElementById('ui');
  if (UI && UI.lastElementChild !== DOCK.el) UI.appendChild(DOCK.el);
  DOCK.el.style.zIndex = '90';
  const popOn = (document.getElementById('pop') || {}).classList.contains('on');
  const showDock = (state === 'lobby' || state === 'island') && !popOn && !ISL.fish;
  DOCK.el.style.display = showDock ? 'flex' : 'none';
  if (!showDock) return;
  DOCK.btns.forEach(b => {
    const act = (b.key === 'lobby' && state === 'lobby') || (b.key === 'town' && state === 'island');
    b.el.classList.toggle('act', act);
  });
}

let last = performance.now(), _curPx = PX;
function syncDynPx() {
  const want = (state === 'play' && PERF.lod >= 1) ? 1.5 : PX;
  if (want === _curPx) return;
  _curPx = want;
  cv.width = Math.round(W * want);
  cv.height = Math.round(H * want);
}
function frame(now) {
  requestAnimationFrame(frame);
  const rawMs = now - last; PERF.upd(rawMs);
  const rawDt = Math.min(.05, rawMs / 1000); last = now;
  const spd = TUNE.gameSpd || 1;
  T += rawDt * spd;
  try {
    nipTick();
    if (state === 'island') esTick();
    tickBottomDock();
    const fb = document.getElementById('forest-btns');
    if (fb) {
      const vis = state === 'play' && !$('#pop').classList.contains('on');
      fb.style.display = vis ? 'block' : 'none';
      if (vis && S) {
        const op = S.t < 3.5 ? (0.30 + 0.65 * (0.5 + 0.5 * Math.sin(S.t * 7.5))) : ((S.fbL || S.fbR) ? 0.85 : 0.30);
        fb.style.opacity = op.toFixed(2);
      }
    }
  } catch (e) { }
  try {
    if (state === 'island') islandUpdate(rawDt);
    if (state === 'play' && S) {
      if (!isFinite(S.px) || !isFinite(S.py)) { S.px = 0; S.py = 0; S.pvx = 0; S.pvy = 0; }
      const steps = spd > 1 ? Math.ceil(spd) : 1;
      const sdt = (rawDt * spd) / steps;
      for (let i = 0; i < steps; i++) if (state === 'play') sim(sdt);
    }
    bgmUpdate();
    render();
  } catch (err) { console.error('[ABC frame error]', err); }
}
(async function boot() {
  requestAnimationFrame(frame);
  await loadAll(p => { $('#lbar').style.width = (p * 100) + '%'; });
  console.log('[ABC] 로드됨:', LOG.ok); if (LOG.miss.length) console.warn('[ABC] 없는 에셋(도형/자동탐색 폴백 사용):', LOG.miss);
  if (DEBUG && LOG.miss.length) $('#lmsg').textContent = '누락 ' + LOG.miss.length + '개 (콘솔 참고)';
  $('#loading').remove(); goTitle();
})();
if (DEBUG) window.__abc = { get S() { return S; }, startBattle, goLobby, goTitle, A, LOG, get state() { return state; }, sim };
if (DEBUG) Object.assign(window.__abc, { ABC_SAVE, STAGES, I18N, OPT, SAFE, vib, ensureStage, useStage, saveGame, winGame, paintE });
if (DEBUG) Object.defineProperty(window.__abc, 'CUR_STAGE', { get: () => CUR_STAGE });
if (DEBUG) Object.assign(window.__abc, { BONUS, BONUS_KEYS, spawnBonus, bonusReward, machinePopup, dollPopup, chatPush, ambient, tokFaceKey, bossIntro, drawBossHud, TYPES, MAP_HALF, lobbyTouch, tigerFull, startFlow, storyGallery, atelierPopup, openLevelUp, atlStat, openStory, startBattle, goIsland, ISL, islandUpdate, islDefaultMap, islApplyMap, islLoadMap, islMapImages, islBlocked, loadIslandAssets, islRescued, render });
})();
