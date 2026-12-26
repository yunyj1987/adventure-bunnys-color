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
const loadImg = p => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = enc(p) + '?v=' + Date.now(); });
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
async function loadAnimalSprite(n, kind, hint) {
  const dirs = ['character/st.' + n, 'animals/st.' + n];
  const names = [hint, 'animal-' + kind + '.png', kind + '.png', 'animal_' + kind + '.png', 'animal-' + kind + '.PNG', kind + '.PNG'].filter((v, i, a) => v && a.indexOf(v) === i);
  for (const d of dirs) for (const nm of names) { const i = await loadImg(BASE + d + '/' + nm); if (i) { LOG.ok.push(d + '/' + nm); return chroma(fromImg(i), 'global'); } }   // 초록 크로마키 global 자동 제거
  LOG.miss.push('character/st.' + n + '/' + kind); return null;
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

/* ================================================================
 * [추가] 스테이지 데이터 테이블 STAGES (1~5단계 확장형)
 *  - 스테이지 1은 기본 내장(기존 에셋 로더 사용). 2~5는 manifest.js 의 `stages: { 2: {...} }` 만 추가하면 자동 등록.
 *  - 항목: name{ko,en,jp} · theme{color,dark} · floor · decalDir/decals · animalDir/animals · spawn[[kind,weight,unlockSec]]
 *          goalTime(생존 목표=보스 출현 시간) · boss{kinds,size,r,need,speed} · swarm · reward(클리어 시 무지개 물감)
 *  - 동물 spec 은 'animal-xxx.png' 문자열 또는 {file,size,r,need,speed,exp,ai} (ai: 기존 행동 패턴 chick/caterpillar/bee/cat/dog/pig/cow)
 * ================================================================ */
const TYPES_BASE = JSON.parse(JSON.stringify(TYPES));
const STAGE_MAX = 5;
const STAGE_THEME = ['#a5e57f', '#c4a8ff', '#8fd8ff', '#ffb36b', '#e6f4ff'];
const STAGE_LOCK = !!M.stageLock;   // manifest 에 stageLock:true 를 두면 '이전 스테이지 클리어' 후 해금 (기본: 1~5 모두 선택 가능)
/* 스테이지별 기본 몬스터/보스 (manifest.stages[N] 으로 덮어쓰기 가능). ai = 기존 행동 패턴 chick/caterpillar/bee/cat/dog/pig/cow */
const STAGE_PRESETS = {
  1: { name: { ko: '파스텔 초원', en: 'Pastel Meadow', jp: 'パステルそうげん' }, boss: 'cat', swarm: 'chick', animals: {
    sheep: { ai: 'dog', size: 72, r: 22, need: 7, speed: 48, exp: 3 } } },   // 기존 7종(TYPES) + 양
  2: { name: { ko: '깊은 버섯 숲', en: 'Deep Mushroom Forest', jp: 'ふかいキノコのもり' }, boss: 'fox', swarm: 'deer', animals: {
    deer: { ai: 'chick', size: 56, r: 17, need: 3, speed: 70, exp: 1 }, hedgehog: { ai: 'caterpillar', size: 52, r: 16, need: 3, speed: 62, exp: 1 },
    fox: { ai: 'bee', size: 58, r: 17, need: 4, speed: 62, exp: 2 }, owl: { ai: 'bee', size: 56, r: 16, need: 4, speed: 64, exp: 2 },
    raccoon: { ai: 'cat', size: 62, r: 19, need: 6, speed: 52, exp: 2 }, koala: { ai: 'dog', size: 64, r: 20, need: 6, speed: 50, exp: 2 },
    hog: { ai: 'pig', size: 104, r: 34, need: 14, speed: 31, exp: 4 }, panda: { ai: 'cow', size: 116, r: 38, need: 18, speed: 26, exp: 5 } } },
  3: { name: { ko: '반짝이는 물감 해변', en: 'Sparkling Paint Beach', jp: 'きらきら絵の具ビーチ' }, boss: 'parrot', swarm: 'beaver', animals: {
    beaver: { ai: 'chick', size: 54, r: 16, need: 3, speed: 72, exp: 1 }, crab: { ai: 'caterpillar', size: 58, r: 18, need: 3, speed: 64, exp: 1 },
    fish: { ai: 'bee', size: 56, r: 16, need: 4, speed: 66, exp: 2 }, parrot: { ai: 'cat', size: 62, r: 18, need: 6, speed: 54, exp: 3 },
    octopus: { ai: 'cat', size: 76, r: 22, need: 8, speed: 48, exp: 3 }, turtle: { ai: 'dog', size: 90, r: 28, need: 12, speed: 34, exp: 4 },
    lobster: { ai: 'pig', size: 92, r: 30, need: 13, speed: 34, exp: 4 }, whale: { ai: 'cow', size: 124, r: 42, need: 22, speed: 24, exp: 6 } } },
  4: { name: { ko: '노을빛 사바나', en: 'Sunset Savanna', jp: 'ゆうやけサバンナ' }, boss: 'giraffe', swarm: 'monkey', animals: {
    monkey: { ai: 'chick', size: 56, r: 17, need: 4, speed: 72, exp: 2 }, zebra: { ai: 'bee', size: 70, r: 20, need: 6, speed: 60, exp: 2 },
    lion: { ai: 'dog', size: 72, r: 22, need: 8, speed: 52, exp: 3 }, tiger: { ai: 'cat', size: 72, r: 22, need: 9, speed: 56, exp: 4 },
    giraffe: { ai: 'dog', size: 104, r: 30, need: 10, speed: 46, exp: 4 }, hippo: { ai: 'pig', size: 112, r: 36, need: 16, speed: 30, exp: 5 },
    rhino: { ai: 'pig', size: 108, r: 36, need: 16, speed: 32, exp: 5 }, elephant: { ai: 'cow', size: 124, r: 42, need: 22, speed: 24, exp: 6 } } },
  5: { name: { ko: '신비의 설산 성역', en: 'Mystic Snow Sanctuary', jp: 'しんぴのせつざんせいいき' }, boss: 'tiger', swarm: 'penguin', animals: {
    penguin: { ai: 'chick', size: 54, r: 16, need: 4, speed: 72, exp: 2 }, snowbunny: { ai: 'chick', size: 52, r: 16, need: 4, speed: 74, exp: 2 },
    seal: { ai: 'caterpillar', size: 62, r: 19, need: 5, speed: 62, exp: 2 }, reindeer: { ai: 'bee', size: 70, r: 21, need: 6, speed: 62, exp: 3 },
    narwhal: { ai: 'cat', size: 72, r: 22, need: 8, speed: 52, exp: 3 }, alpaca: { ai: 'dog', size: 72, r: 22, need: 8, speed: 52, exp: 3 },
    polar: { ai: 'pig', size: 108, r: 35, need: 16, speed: 32, exp: 5 }, walrus: { ai: 'cow', size: 120, r: 40, need: 20, speed: 25, exp: 6 } } }
};
const STAGES = [];
let CUR_STAGE = null;
function buildStages() {
  const ms = M.stages || {};
  for (let n = 1; n <= STAGE_MAX; n++) {
    const m = ms[n] || {}, pr = STAGE_PRESETS[n], key = m.key || ('st.' + n);
    const an = {};
    if (n === 1) for (const [k, f] of Object.entries(Object.assign({}, ANIMAL_FILES, M.animals || {}))) an[k] = { file: f };
    for (const [k, v] of Object.entries(pr.animals || {})) an[k] = Object.assign({}, an[k] || {}, v);   // 프리셋 동물(스테이지 1 = 양 추가)
    for (const [k, v] of Object.entries(m.animals || {})) an[k] = Object.assign({}, an[k] || {}, typeof v === 'string' ? { file: v } : v);
    const types = {}, spec = {};
    for (const [k, o] of Object.entries(an)) {
      spec[k] = o.file || null;
      const stats = {}; for (const f of ['size', 'r', 'need', 'speed', 'exp', 'ai']) if (o[f] !== undefined) stats[f] = o[f];
      types[k] = Object.assign({}, TYPES_BASE[k] || { size: 60, r: 18, need: 4, speed: 55, exp: 2, ai: 'cat' }, stats);
    }
    const kinds = Object.keys(spec), order = kinds.slice().sort((a, b) => types[a].need - types[b].need);
    const boss = Object.assign({ kind: m.boss && m.boss.kind || pr.boss, size: 132, r: 46, need: 110, speed: 24 }, m.boss);
    const others = order.filter(k => k !== boss.kind);
    const swarm = m.swarm || pr.swarm;
    const st = {
      id: n, key,
      name: Object.assign({}, pr.name, m.name),
      theme: Object.assign({ color: STAGE_THEME[n - 1], dark: '#0b0a14' }, m.theme),
      floors: m.floor ? [m.floor] : (n === 1 ? ['map/st.1/stage1.png', 'map/st.1/stage.1 (4).png'] : [`map/${key}/stage${n}.png`, `map/${key}/stage.${n}.png`]),
      decalDir: m.decalDir || ('map/' + key + ' object'),
      decalNames: m.decals || (n === 1 ? DECAL_NAMES.slice() : stageDecalNames(n)),
      animals: spec, types, order, swarm, boss,
      subBoss: [0, 1, 2, 3].map(i => others[i % Math.max(1, others.length)] || boss.kind),   // 소스테이지 X-1~X-4 중간보스 (X-5 는 스테이지 보스)
      poolFn: n === 1 ? ((t, sub) => {   // ← 스테이지 1: 사용자님의 기존 등장 규칙 그대로
        const pool = [['chick', 1.4], ['caterpillar', 1.2]];
        if (t > 10 || sub >= 2) pool.push(['bee', 1.2]);
        if (t > 20 || sub >= 2) pool.push(['cat', 1.0]);
        if (t > 30 || sub >= 3) pool.push(['pig', 0.9]);
        if (t > 40 || sub >= 4) pool.push(['dog', 1.0]);
        if (t > 45 || sub >= 4) pool.push(['sheep', 0.8]);
        if (t > 55 || sub >= 5) pool.push(['cow', 0.7]);
        return pool;
      }) : ((t, sub) => order.map((k, i) => [k, Math.max(.6, 1.4 - .15 * i), i]).filter(([k, w, i]) => i < 2 || t > 10 * (i - 1) || sub >= i - 2).map(([k, w]) => [k, w])),
      goalTime: QS.get('boss') ? BOSS_T : (m.goalTime || BOSS_T),
      reward: m.reward !== undefined ? m.reward : 10 * n,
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
/* 스테이지 2~5 에셋은 선택 시점에 지연 로딩 (스테이지 1 은 loadAll 이 채움): 바닥 / 발자국+오브젝트 / 동물 */
async function ensureStage(st) {
  if (st.assets) return st.ok;
  const a = { floor: null, decals: {}, animals: {} }, jobs = [];
  jobs.push((async () => { for (const f of st.floors) { const c = await loadSprite(f, null); if (c) { a.floor = c; break; } } })());
  for (const n of st.decalNames) jobs.push(loadSprite(st.decalDir + '/' + n + '.png', 'global').then(c => { if (c) a.decals[n] = c; }));
  for (const [k, f] of Object.entries(st.animals)) jobs.push(loadAnimalSprite(st.id, k, f).then(c => { if (c) a.animals[k] = c; }));
  await Promise.all(jobs);
  if (!a.floor) a.floor = themeTile(st.theme.color);
  st.assets = a; st.ok = Object.keys(a.animals).length > 0;
  return st.ok;
}
/* 전투 시작 직전: 선택된 스테이지의 에셋/몬스터 스탯/데칼 목록을 게임 전역에 연결 */
function useStage(st) {
  CUR_STAGE = st; const a = st.assets;
  for (const k of Object.keys(TYPES)) delete TYPES[k];
  for (const [k, v] of Object.entries(TYPES_BASE)) TYPES[k] = Object.assign({}, v);
  for (const [k, v] of Object.entries(st.types)) TYPES[k] = Object.assign({}, v);
  if (a) { A.floor = a.floor || A.floor; A.decals = a.decals; A.animals = a.animals; }
  DECAL_NAMES.length = 0; DECAL_NAMES.push(...st.decalNames);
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
    'settings', 'settings_language', 'settings_language_kor', 'settings_language_jap', 'settings_language_eng', 'settings_sound', 'settings_vibration', 'settings_joypad'])
    jobs.push(T(loadSprite('for_UI/' + n + '.png')).then(c => A.ui[n] = c));
  jobs.push(T(loadSprite('weapon/paint gun.png')).then(c => A.wpn.gun = c));
  jobs.push(T(loadSprite('weapon/paint sword.png')).then(c => A.wpn.sword = c));
  jobs.push(T(loadSprite('upgrade_icon/paint pencil.png')).then(c => A.upg.pencil = c));
  jobs.push(T(loadSprite('upgrade_icon/paint spray.png')).then(c => A.upg.spray = c));
  for (const n of ['exp', 'hp+1', 'magnet', 'boost', 'bome']) jobs.push(T(loadSprite('map_item/' + n + '.png')).then(c => A.items[n] = c));
  const bn = []; for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) bn.push(`chroma-piece_${r}_${c}.png`);
  jobs.push(T(Promise.all(bn.map(n => loadSprite('weapon/bubble/' + n))).then(l => A.bubble = l.filter(Boolean))));
  jobs.push(T(loadSprite('map/st.1/stage1.png', null).then(c => c || loadSprite('map/st.1/stage.1 (4).png', null))).then(c => A.floor = c));
  for (const n of DECAL_NAMES) jobs.push(T(loadSprite('map/st.1 object/' + n + '.png', 'global')).then(c => { if (c) A.decals[n] = c; }));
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
  // 인게임 프로필용 상황별 얼굴 표정 6종 로드 (img/origin/캐릭터얼굴/)
  A.faces = {};
  for (const fn of ['normal', 'fight', 'happy', 'hurt', 'danger', 'veryhappy']) {
    jobs.push(T(loadSprite('../origin/캐릭터얼굴/' + fn + '.png')).then(c => { if (c) A.faces[fn] = c; }));
  }
  
A.stageBanners = {};
  for (let st = 1; st <= 5; st++) {
    jobs.push(T(loadSprite(`stage/stage${st}.png`)).then(c => { if (c) A.stageBanners[st] = c; }));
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
  if (src) { e = new Image(); e.src = src; e.alt = name; } else { e = el('div', 'fbtn', ((L().label || {})[name]) || LABEL[name] || name); }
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
cv.addEventListener('pointermove', e => { if (joy.on && e.pointerId === joy.id) { [joy.x, joy.y] = lpos(e); } });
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
  if (!s.discoveredBonus || typeof s.discoveredBonus !== 'object') s.discoveredBonus = {};
  if (!s.unlockedPartners || typeof s.unlockedPartners !== 'object') s.unlockedPartners = {};
  if (!raw) {   // 첫 실행: 기존 ABC_OPT.colorLv 를 이어받는다 (마이그레이션)
    s.colorLv = clamp(OPT.colorLv || 0, 0, 4);
    if (s.colorLv > 0) s.stages[1] = { clear: true, clears: s.colorLv, best: 0 };
  }
  return s;
}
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
    tokName: '토낑', bossName: ['어둠 고양이', '어둠 여우', '어둠 앵무새', '어둠 기린', '어둠 호랑이'],
    friendNames: ['고양이', '여우', '앵무새', '기린', '백호'],
    bonusNames: { bunny: '보너스 토끼', squirrel: '보너스 다람쥐', hamster: '보너스 햄스터', unicorn: '유니콘', dragon: '드래곤' },
    roar: ['그르르르……', '그르르르… 어둠을 흩뿌려주마…', '그르르르… 물감 따위에 지지 않아…', '그르르르… 사바나의 밤은 끝나지 않아…', '그르르르… 만년설의 그림자를 맛보아라…'],
    bossTok: ['색을 돌려받을 시간이야! 물감 한 방 받아라!', '어둠 따위, 무지개로 물들여 줄 거야!', '물감은 지지 않아! 바다의 빛을 되찾자!', '사바나의 노을을 다시 켜 줄게!', '이게 마지막이야! 설산을 온 세상의 색으로 채우자!'],
    bossPure: ['냥… 고마워! 이제 어둠에서 벗어났어~', '여우도 이제 웃을 수 있어! 구해줘서 고마워!', '앵무~ 고마워요, 토낑! 이제 자유예요!', '키가 커서 몰랐네… 정말 고마워!', '어흥… 고마워! 이제 함께 싸울게!'],
    bossPureTok: ['정화 성공! 다음 모험도 함께 가자!', '와아, 친구가 늘었어!', '반짝반짝 색이 돌아왔다!', '이제 노을이 다시 빛나겠지?', '모두의 색을 되찾았어! 해냈다!'],
    chat: {
      start: ['색을 되찾으러 출발!', '물감총 준비 완료! 가 보자!', '어둠 속에서도 무지개는 반짝일 거야!'],
      hurt: ['아야! 아직 괜찮아!', '으읏, 조심해야지!', '어둠이 점점 강해져…'],
      danger: ['체력이 위험해! 버텨야 해!', '아직 쓰러질 순 없어…!'],
      heal: ['하트 덕분에 힘이 나!', '고마워, 무지개 하트!'],
      bomb: ['폭탄이다! 한꺼번에 정화!', '펑! 색이 번졌어!'],
      bonusSeen: ['앗, 반짝이는 동물이다! 잡아야 해!', '풀컬러 동물 발견! 도망가기 전에!'],
      rare: ['전설의 동물이 나타났어!! 놓치지 마!', '저건… 엄청 귀한 친구야!']
    },
    bonusGet: { bunny: '경험치 폭탄 + 슈퍼 자석!', squirrel: '로비 물감 +60 · 8초 연사/이속 부스트!', hamster: '하트 회복 + 정화 충격파!', unicorn: '마법가루 +300 · 레벨업 · 15초 안개 제거!', dragon: '마법가루 +500 · 전체 정화 · 보스 25% 타격!' },
    alertBonus: n => `✨ ${n} 출현!`,
    mach: { title: '물감 머신', hint: '병을 채우고, 마법가루로 히든 동물을 동료로 만들어요', dust: '마법가루', unseen: '아직 만나지 못했어요', soon: '업데이트 예정이에요',
      need: (h, c) => `마법가루가 부족해요 (${h}/${c})`, done: '이미 동료가 되었어요!', got: '동료가 되었어요! ✨', tap: n => `${n} · 눌러서 동료 해금`, bottles: p => `물감 ${p}` },
    doll: { title: '동료 도감', count: n => `구출한 동료 ${n}/5`, hint: '스테이지 보스를 정화하면 동료가 돼요', locked: '???' },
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
    tokName: 'トッキン', bossName: ['かげネコ', 'かげキツネ', 'かげオウム', 'かげキリン', 'かげトラ'],
    friendNames: ['ネコ', 'キツネ', 'オウム', 'キリン', 'びゃっこ'],
    bonusNames: { bunny: 'ボーナスうさぎ', squirrel: 'ボーナスリス', hamster: 'ボーナスハムスター', unicorn: 'ユニコーン', dragon: 'ドラゴン' },
    roar: ['ぐるるる……', 'ぐるるる… 闇をまき散らしてやる…', 'ぐるるる… 絵の具なんかに負けない…', 'ぐるるる… サバンナの夜は終わらない…', 'ぐるるる… 万年雪の影を味わえ…'],
    bossTok: ['色を取り戻す時間だよ！絵の具をくらえ！', '闇なんて、虹で染めてやる！', '絵の具は負けない！海の光を取り戻そう！', 'サバンナの夕焼けをもう一度灯すよ！', 'これが最後！雪山を世界の色でいっぱいにしよう！'],
    bossPure: ['にゃ… ありがとう！闇から抜け出せたよ〜', 'キツネも笑えるよ！助けてくれてありがとう！', 'オウム〜 ありがとう、トッキン！自由だよ！', '背が高くて気づかなかった… 本当にありがとう！', 'がおー… ありがとう！いっしょに戦うよ！'],
    bossPureTok: ['じょうぶつ成功！次の冒険もいっしょに行こう！', 'わぁ、ともだちが増えた！', 'キラキラ色がもどった！', 'これで夕焼けがまた輝くね！', 'みんなの色を取り戻した！やったー！'],
    chat: {
      start: ['色を取り戻しに出発！', '絵の具ガン準備OK！行こう！', '闇の中でも虹はきらめくよ！'],
      hurt: ['いたっ！まだ大丈夫！', 'うぅ、気をつけなきゃ！', '闇がだんだん強くなってる…'],
      danger: ['体力がピンチ！がんばらなきゃ！', 'まだ倒れられない…！'],
      heal: ['ハートで元気が出た！', 'ありがとう、にじいろハート！'],
      bomb: ['ばくだんだ！まとめてじょうぶつ！', 'ぼんっ！色が広がった！'],
      bonusSeen: ['あっ、キラキラの動物だ！つかまえなきゃ！', 'フルカラーの動物発見！逃げられる前に！'],
      rare: ['伝説の動物があらわれた！！逃がさないで！', 'あれは… すごくレアな子だよ！']
    },
    bonusGet: { bunny: '経験値ボム＋スーパー磁石！', squirrel: 'ロビー絵の具+60・8秒連射/速度アップ！', hamster: 'ハート回復＋じょうぶつ衝撃波！', unicorn: '魔法の粉+300・レベルアップ・15秒霧消し！', dragon: '魔法の粉+500・全体じょうぶつ・ボス25%ダメージ！' },
    alertBonus: n => `✨ ${n} 出現！`,
    mach: { title: '絵の具マシン', hint: 'びんを満たして、魔法の粉でかくし動物を仲間にしよう', dust: '魔法の粉', unseen: 'まだ出会っていません', soon: 'アップデート予定です',
      need: (h, c) => `魔法の粉がたりません (${h}/${c})`, done: 'すでに仲間です！', got: '仲間になりました！✨', tap: n => `${n} ・タップで仲間にする`, bottles: p => `絵の具 ${p}` },
    doll: { title: '仲間図鑑', count: n => `助けた仲間 ${n}/5`, hint: 'ステージボスをじょうぶつすると仲間になるよ', locked: '???' },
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
    roar: ['Grrrrrr……', 'Grrrrrr… I\'ll scatter the darkness…', 'Grrrrrr… Paint won\'t beat me…', 'Grrrrrr… The savanna night never ends…', 'Grrrrrr… Taste the shadow of the eternal snow…'],
    bossTok: ['Time to take the colors back! Eat paint!', 'I\'ll dye your darkness with rainbows!', 'Paint never loses! Let\'s bring back the sea\'s glow!', 'I\'ll light the savanna sunset again!', 'This is the last one! Let\'s fill the snow with color!'],
    bossPure: ['Meow… Thank you! I\'m free from the darkness~', 'Even a fox can smile again! Thanks for saving me!', 'Squawk~ Thank you, Tokking! I\'m free!', 'I\'m so tall I didn\'t notice… Thank you!', 'Roar… Thank you! I\'ll fight with you now!'],
    bossPureTok: ['Purified! Let\'s go on the next adventure together!', 'Yay, a new friend!', 'The sparkly colors are back!', 'The sunset will shine again, right?', 'We got everyone\'s colors back! We did it!'],
    chat: {
      start: ['Off to bring the colors back!', 'Paint gun ready! Let\'s go!', 'Even in the dark, rainbows sparkle!'],
      hurt: ['Ouch! I\'m still fine!', 'Ugh, be careful!', 'The darkness is getting stronger…'],
      danger: ['HP is low! Hang in there!', 'I can\'t fall yet…!'],
      heal: ['The heart gives me strength!', 'Thanks, Rainbow Heart!'],
      bomb: ['A bomb! Purify them all!', 'Boom! Colors everywhere!'],
      bonusSeen: ['A sparkly animal! Catch it!', 'A full-color animal! Before it runs away!'],
      rare: ['A legendary animal appeared!! Don\'t let it go!', 'That one is super rare!']
    },
    bonusGet: { bunny: 'EXP bomb + super magnet!', squirrel: 'Lobby paint +60 · 8s rapid fire/speed boost!', hamster: 'Heal + purify shockwave!', unicorn: 'Magic dust +300 · Level up · 15s fog cleared!', dragon: 'Magic dust +500 · Purify all · 25% boss damage!' },
    alertBonus: n => `✨ ${n} appeared!`,
    mach: { title: 'PAINT MACHINE', hint: 'Fill the bottles and turn hidden animals into partners with magic dust', dust: 'Magic dust', unseen: 'Not discovered yet', soon: 'Coming in a future update',
      need: (h, c) => `Not enough magic dust (${h}/${c})`, done: 'Already your partner!', got: 'New partner unlocked! ✨', tap: n => `${n} · tap to unlock partner`, bottles: p => `Paint ${p}` },
    doll: { title: 'FRIEND BOOK', count: n => `Friends rescued ${n}/5`, hint: 'Purify a stage boss to make a friend', locked: '???' },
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
    d.addEventListener('click', () => { startBgm(); sfx('click'); h.id === 'gun' ? weaponPopup() : h.id === 'machine' ? machinePopup() : h.id === 'doll' ? dollPopup() : infoPopup(...L().info[h.id]); });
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
  g.addEventListener('click', stageSelectPopup); o1.appendChild(g);
  if (!A.wpn.gun) o1.appendChild(el('div', '', '🔫'));
  o1.appendChild(el('div', '', t.gunName)); o1.appendChild(kc('select', 70, stageSelectPopup));
  const o2 = el('div', 'opt locked'); const s = new Image(); s.className = 'pic'; s.src = U(A.wpn.sword) || ''; if (!A.wpn.sword) s.style.display = 'none';
  o2.appendChild(s); if (!A.wpn.sword) o2.appendChild(el('div', '', '🖌️'));
  o2.appendChild(el('div', '', t.swordName)); o2.appendChild(el('div', '', t.locked));
  row.append(o1, o2); p.append(row, closeBtn()); openPop(p);
}

let SEL_STAGE = 1;
if (typeof OPT.clearedStage !== 'number') OPT.clearedStage = 0;

function stageSelectPopup() {
  closePop();
  const maxUnlock = QS.has('unlock') ? 5 : clamp((OPT.clearedStage || 0) + 1, 1, 5);
  const pop = $('#pop'); pop.innerHTML = ''; pop.classList.add('on');

  const wrap = el('div', 'st-cascade-wrap');
  for (let st = 1; st <= 5; st++) {
    const unlocked = st <= maxUnlock;
    const item = el('div', 'st-banner-item' + (unlocked ? '' : ' locked'));
    const ban = A.stageBanners && A.stageBanners[st];
    if (ban) {
      const im = new Image(); im.src = U(ban) || '';
      item.appendChild(im);
    } else {
      const fb = el('div', '', `STAGE ${st}`);
      Object.assign(fb.style, { padding: '12px', background: '#fff8eb', border: '3px solid #5a3f26', borderRadius: '12px', textAlign: 'center', fontWeight: 'bold' });
      item.appendChild(fb);
    }
    if (unlocked) {
      item.onclick = () => {
        sfx('click');
        SEL_STAGE = st;
        ABC_SAVE.curStage = st; saveGame();
        startBattle();
      };
    }
    wrap.appendChild(item);
  }
  const back = closeBtn(weaponPopup);
  back.style.marginTop = '6px';
  wrap.appendChild(back);

  pop.appendChild(wrap);
  requestAnimationFrame(() => requestAnimationFrame(() => wrap.classList.add('open')));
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

const SUB_FOG = new Array(0, 0, 260, 210, 170, 135);
const SUB_BOSS_KIND = new Array('', 'bee', 'cat', 'dog', 'pig', 'cow');

function newSession() {
  S = { t: 0, subStage: 1, stageBannerT: 2.5, px: 0, py: 0, pvx: 0, pvy: 0, face: 2, moving: false, walkT: 0, standT: 0, mvAng: Math.PI / 2, aim: Math.PI / 2, target: null,
    camX: 0, camY: 0, camZ: TUNE.zoomNormal,
    hp: 3, hpMax: 3, inv: 0, boost: 0, exp: 0, lvl: 1, need: 5, pend: 0, kills: 0,
    en: [], bu: [], it: [], pc: [], sp: [], rg: [], ps: [], dec: genDecals(1),
    up: { pencil: 0, spray: 0, gun: 0, heart: 0, boots: 0, magnet: 0 },
    fireT: .3, pencilT: 1.5, sprayT: 2, spawnT: .6, burstT: 28, shake: 0, hurtF: 0, bomb: 0, flash: 0,
    boss: null, bossWarn: 0, bossSpawned: false, bossShow: false, bossPaint: 0, over: null, overT: 0, shown: false, muzzle: 0, pickFx: null,
    chatQ: [], chat: null, lastAmb: -99, mood: null, idleT: 0, bonusT: QS.has('bonus') ? 4 : rnd(28, 45), rapidT: 0, fogOffT: 0, introDone: false, bossChatLen: 0 };
  joy.on = false;
}
function startBattle() {   // [변경] 선택 스테이지 에셋 준비(2~5는 지연 로딩) 후 전투 시작
  const st = curStageObj();
  if (st.assets) { launchBattle(st); return; }
  ensureStage(st).then(ok => { if (!ok) { ABC_SAVE.curStage = 1; saveGame(); console.warn('[ABC] stage ' + st.id + ' 몬스터 에셋 없음 → 스테이지 1로 시작'); launchBattle(STAGES[0]); } else launchBattle(st); });
}
function launchBattle(st) { useStage(st); closePop(); newSession(); state = 'play'; applyColorStage(); show('s-hud'); buildHud(); startBgm(); }

function buildHud() {
  const s = $('#pause-slot'); s.innerHTML = ''; s.appendChild(kc('pause', 34, pauseGame));
}
function pauseGame() { if (state !== 'play') return; state = 'paused'; joy.on = false; pausePopup(); }
function resumeGame() { closePop(); state = 'play'; }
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
  let best = null, bd = maxd * maxd;
  for (const e of S.en) { if (e.dead) continue; const d = (e.x - S.px) ** 2 + (e.y - S.py) ** 2; if (d < bd) { bd = d; best = e; } }
  return best;
}
function burst(x, y, n, rainbow = true) {
  for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(30, 120);
    S.ps.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, l: rnd(.4, .8), m: .8, c: rainbow ? `hsl(${rint(0, 360)},90%,72%)` : pick(PASTEL), s: rnd(2, 4), k: 'sq' }); }
}
function spawn(kind, x, y, o = {}) {
  const T = TYPES[kind]; if (!T || !(A.animals[kind] || o.img)) return null;   // 실제 PNG가 없으면 출현시키지 않음 (임시 도형 X)
  const e = { kind, x, y, vx: 0, vy: 0, r: T.r, size: T.size, need: T.need, paint: 0, speed: T.speed, exp: T.exp, t: rnd(0, 6), wob: rnd(0, TAU),
    img: A.animals[kind], flip: 1, flash: 0, dead: false, dyT: 0, cd: rnd(1, 3), st: 'walk', stT: 0, boss: false, kx: 0, ky: 0, orb: 0, od: Math.random() < .5 ? 1 : -1, ang: 0 };
  Object.assign(e, o); S.en.push(e); return e;
}
function ringPos(dmin = 400, dmax = 440) { const a = rnd(0, TAU), d = rnd(dmin, dmax); return [S.px + Math.cos(a) * d, S.py + Math.sin(a) * d]; }

/* ---- 채색 / 정화 ---- */
function paintE(e, hits) {
  if (e.dead) return;
  if (e.bonus) bonusHit(e, hits);   // [추가] 보너스 동물: 맞을 때마다 마법가루
  e.paint = Math.min(100, e.paint + 100 * hits / e.need); e.flash = .18;
  if (e.boss) S.bossPaint = e.paint;
  if (e.paint >= 100) purify(e);
}
function purify(e) {
  e.dead = true; e.dyT = .85; e.paint = 100; S.kills++;
  burst(e.x, e.y, e.boss ? 45 : 14); sfx('pure');
  if (e.boss) {
    S.boss = null; S.bossShow = false;
    if (S.subStage < 5) {
      S.subStage++; S.t = 0; S.bossSpawned = false; S.bossWarn = 0; S.stageBannerT = 3.0; growDecals(S.subStage);
      S.bomb = 1.0; S.flash = 0.5; sfx('lvl');
      for (const m of S.en) if (!m.dead) { m.dead = true; m.dyT = 0.85; m.paint = 100; }
      return;
    }
    bossClearChat(e); winGame(); return;
  }
  if (e.bonus) { bonusReward(e); return; }   // [추가] 보너스 동물 대박 보상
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
    case 'dust': ABC_SAVE.magicDust += it.v; markSave(); break;   // [추가] 마법가루
    case 'hp+1': if (S.hp < S.hpMax) S.hp++; burst(S.px, S.py, 8); setMood('heart', 1.3); ambient('heal'); break;
    case 'magnet': for (const i of S.it) if (i.type === 'exp') i.pull = true; sfx('bomb'); break;
    case 'boost': S.boost = 6; burst(S.px, S.py, 16); break;
    case 'bome': vib([30, 30, 70]); setMood('smug', 1.2); ambient('bomb'); S.bomb = 1; S.flash = .5; S.shake = .3; sfx('bomb');
      for (const e of S.en) if (!e.dead && Math.abs(e.x - S.px) < W / 2 + 24 && Math.abs(e.y - S.py) < H / 2 + 24) paintE(e, e.need * .5); break;
  }
}
function hurt() {
  if (S.inv > 0 || S.boost > 0 || S.over) return;
  S.hp--; S.inv = 1.4; S.shake = .25; S.hurtF = .35; sfx('hurt'); vib(45); ambient(S.hp <= 1 ? 'danger' : 'hurt');
  if (S.hp <= 0) { S.hp = 0; S.over = 'fail'; S.overT = 0; }
}
function winGame() {
  const curSt = (CUR_STAGE && CUR_STAGE.id) || SEL_STAGE || 1;
  OPT.clearedStage = Math.max(OPT.clearedStage || 0, curSt);
  OPT.colorLv = Math.min(4, OPT.clearedStage);
  saveOpt(); applyColorStage();
  if (typeof ABC_SAVE !== 'undefined' && typeof CUR_STAGE !== 'undefined') {
    const id = CUR_STAGE.id, rec = ABC_SAVE.stages[id] || (ABC_SAVE.stages[id] = { clear: false, clears: 0, best: 0 });
    ABC_SAVE.paint += CUR_STAGE.reward * (rec.clear ? 1 : 2); rec.clear = true; rec.clears = (rec.clears || 0) + 1; rec.best = Math.max(rec.best || 0, Math.floor(S.t));
    ABC_SAVE.colorLv = OPT.colorLv; if (typeof saveGame === 'function') saveGame();
  }
  S.over = 'clear'; S.overT = S.bossChatLen ? -S.bossChatLen : 0; S.bomb = 1.2;   // 보스 정화 대화가 끝난 뒤 결과창 S.flash = .6; sfx('bomb');
  for (const e of S.en) if (!e.dead) { e.dead = true; e.dyT = .5; e.paint = 100; burst(e.x, e.y, 6); }
}

/* ---- 레벨업 ---- */
function openLevelUp() {
  state = 'levelup'; joy.on = false; sfx('lvl'); setMood('wink', 1.2);
  const av = UPG.filter(u => S.up[u.id] < u.max); shuffle(av);
  let ch = av.slice(0, 3);
  if (S.lvl <= 4 && S.up.pencil + S.up.spray === 0 && !ch.some(c => c.id === 'pencil' || c.id === 'spray') && ch.length) ch[ch.length - 1] = pick(av.filter(c => c.id === 'pencil' || c.id === 'spray'));
  const p = panel(L().lvlTitle + S.lvl, true);
  if (A.ui.lv_up) {
    p.style.backgroundImage = `url(${U(A.ui.lv_up)})`;
    p.style.minHeight = Math.round(300 * A.ui.lv_up.height / A.ui.lv_up.width) + 'px';
  }
  p.appendChild(el('p', '', L().lvlSub));
  for (const u of ch) {
    const lv = S.up[u.id]; const c = el('div', 'card'); const ic = el('div', 'ic');
    const src = u.icon && (u.icon === 'gun' ? U(A.wpn.gun) : U(A.upg[u.icon]));
    if (src) { const i = new Image(); i.src = src; ic.appendChild(i); } else ic.textContent = u.emoji || (u.icon === 'pencil' ? '✏️' : u.icon === 'spray' ? '💨' : '🔫');
    const tx = el('div', '', `<b>${u.name}</b><span>${u.d(lv)}</span><em>${lv ? 'Lv.' + lv + ' → Lv.' + (lv + 1) : L().newTag}</em>`);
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
  { const rec = ABC_SAVE.stages[CUR_STAGE.id] || (ABC_SAVE.stages[CUR_STAGE.id] = { clear: false, clears: 0, best: 0 }); rec.best = Math.max(rec.best || 0, Math.floor(S.t)); saveGame(); }   // [추가] 최고 생존 기록 저장
  const p = panel(); const ban = clear ? A.ui.clear_painted : A.ui.fail_faded;
  if (ban) { const i = new Image(); i.src = U(ban); i.className = 'banner'; p.appendChild(i); }
  else p.appendChild(el('div', 'bigtxt', clear ? L().clearText : L().failText));
  const m = Math.floor(S.t / 60), s = Math.floor(S.t % 60);
  p.appendChild(el('div', 'stats', L().resStat(m, String(s).padStart(2, '0'), S.kills, S.lvl)));
  const r = el('div', 'row'); r.append(kc('retry', 110, startBattle), kc('home', 110, goLobby)); p.appendChild(r);
  openPop(p);
}

/* ================================================================
 * 7. 전투 — 시뮬레이션
 * ================================================================ */
const stat = () => ({ dmg: 1 + .25 * S.up.gun, fi: Math.max(.22, .6 - .07 * S.up.gun) * (S.rapidT > 0 ? .5 : 1), shots: 1 + Math.floor(S.up.gun / 3), spd: TUNE.maxSpd * (1 + .1 * S.up.boots) * (S.boost > 0 ? 1.6 : 1) * (S.rapidT > 0 ? 1.25 : 1), mag: 78 + 26 * S.up.magnet });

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
   let nearCnt = 0;
  for (const e of s.en) if (!e.dead && Math.hypot(e.x - s.px, e.y - s.py) < 150) nearCnt++;
  const baseZ = (s.bossShow || s.en.length > 35) ? TUNE.zoomBoss : TUNE.zoomNormal;
  const crisisMul = nearCnt >= 5 ? Math.min(1.22, 1 + (nearCnt - 4) * 0.025) : 1;
  const targetZ = baseZ * crisisMul;
  s.camZ += (targetZ - s.camZ) * clamp(4.5 * dt, 0, 1);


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
  bonusLogic(dt); metaTick(dt);   // [추가] 보너스 동물 / 표정·대사·타이머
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
  // 아이템 (공중 점프 후 유도탄처럼 가속 흡수 + 머리 위 표시 + 원형 파동)
  const mag = st.mag;
  for (const it of s.it) {
    it.t += dt;
    if (it.vy) { it.oy += it.vy * dt; it.vy += 140 * dt; if (it.vy > 0 && it.oy >= 0) { it.oy = 0; it.vy = 0; } }
    const dx = s.px - it.x, dy = s.py - it.y, d = Math.hypot(dx, dy) || 1;
    if (!it.homing && (it.pull || d < mag)) {
      it.homing = true; it.ht = 0; it.vy = -85; // 흡수 시작 시 공중으로 살짝 퐁! 뜸
    }
    if (it.homing) {
      it.ht += dt;
      if (it.ht > 0.11) { // 공중에 뜬 직후 유도탄처럼 가속 돌진
        const sp = Math.min(540, 220 + it.ht * 950);
        it.x += dx / d * sp * dt; it.y += dy / d * sp * dt;
      }
    }
    if (d < 24 && (!it.homing || it.ht > 0.12)) {
      pickup(it);
      s.pickFx = { type: it.type, t: 0.65, max: 0.65 }; // 캐릭터 머리 위 반투명 획득 표시
      s.happyT = 0.7;
      s.ps.push({ x: s.px, y: s.py, vx: 0, vy: 0, l: 0.35, m: 0.35, c: '#fff5b8', s: 28, k: 'ring' }); // 캐릭터 절반 크기 원형 파동
      it.gone = true;
      if (s.over) break;
    } else if (it.type !== 'exp' && it.t > 24) it.gone = true;
  }
  s.it = s.it.filter(i => !i.gone);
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
  const sub = s.subStage || 1;
  s.burstT -= dt;
  if (s.burstT <= 0 && !s.boss) {
    s.burstT = Math.max(18, 30 - sub * 2);
    const cnt = 12 + sub * 3;
    for (let i = 0; i < cnt; i++) { const a = i / cnt * TAU, d = 390; spawn(CUR_STAGE.swarm, s.px + Math.cos(a) * d, s.py + Math.sin(a) * d); }
  }
  s.spawnT -= dt;
  const aliveCount = s.en.filter(e => !e.dead).length;
  // 몬스터 사망 속도에 연동: 필드에 몬스터가 적으면 스폰 쿨타임을 대폭 단축해 끊임없이 쏟아짐
  const minTarget = 12 + sub * 6;
  if (aliveCount < minTarget && s.spawnT > 0.16) s.spawnT = 0.16;
  if (s.spawnT > 0) return;

  const t = s.t;
  s.spawnT = Math.max(.22, (1.05 - sub * 0.1 - t * .005)) * (s.boss ? 1.5 : 1);
  if (aliveCount >= 120) return;

  const pool = CUR_STAGE.poolFn(t, sub);   // [변경] 스테이지별 등장 규칙 (스테이지 1 = 기존 규칙 그대로)
  for (let i = pool.length - 1; i >= 0; i--) if (!A.animals[pool[i][0]]) pool.splice(i, 1);
  if (!pool.length) return;

  let r = Math.random() * pool.reduce((a, p) => a + p[1], 0), kind = pool[0][0];
  for (const p of pool) { if ((r -= p[1]) <= 0) { kind = p[0]; break; } }
  const [x, y] = ringPos();
  if (kind === CUR_STAGE.swarm) { const n = rint(4, 7); for (let i = 0; i < n; i++) spawn(kind, x + rnd(-30, 30), y + rnd(-30, 30)); }
  else if (kind === 'caterpillar') { const n = rint(4, 6), a = rnd(0, TAU); for (let i = 0; i < n; i++) spawn('caterpillar', x + Math.cos(a) * i * 20, y + Math.sin(a) * i * 20); }
  else spawn(kind, x, y);
}

function bossLogic(dt) {
  const s = S, sub = s.subStage || 1;
  const subBossTime = QS.has('boss') ? BOSS_T : (45 + sub * 10); // 1-1: 55초 ~ 1-5: 95초마다 보스 출현
  if (!s.bossSpawned && s.t >= subBossTime) { s.bossSpawned = true; s.bossWarn = 2; showWarn(true); sfx('warn'); vib([80, 40, 80, 40, 120]); setMood('shock', 1.8); }   // [복구] 보스 경고 진동
  if (s.bossWarn > 0) {
    s.bossWarn -= dt;
    if (s.bossWarn <= 0) {
      showWarn(false);
      const kind = bossKindFor(sub);   // [변경] X-5 = 스테이지 보스(1:cat 2:fox 3:parrot 4:giraffe 5:tiger), X-1~4 = 중간보스
      const bossNeed = 65 + sub * 25; // 소스테이지가 깊어질수록 보스 체력 상승
      const bn = BOSS_NAMES[CUR_STAGE.id - 1], bd = sub >= 5 && A.boss && A.boss[bn];   // [추가] 스테이지 보스(X-5): 그림자/정화 전용 스프라이트
      if (bd && bd.shadow) {
        TYPES.boss_x = TYPES.boss_x || { size: 190, r: 46, need: 100, speed: 30, exp: 0 };
        s.boss = spawn('boss_x', s.px, s.py - 340, { boss: true, img: bd.shadow, pure: bd.pure || null, bossName: bn, size: 150 + sub * 8, r: 46, need: bossNeed, speed: 28 + sub * 2, exp: 0, bPat: 0 });
        if (s.boss) bossIntro();
      } else
      s.boss = kind ? spawn(kind, s.px, s.py - 340, { boss: true, size: 150 + sub * 8, r: 46, need: bossNeed, speed: 28 + sub * 2, exp: 0, bPat: 0 }) : null;
      if (!s.boss) { winGame(); return; }
      s.bossShow = true; s.bossPaint = 0;
    }
  }
}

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

function enemies(dt) {
  const s = S;
  for (const e of s.en) {
    if (e.dead) continue;
    if (e.bonus) { bonusMove(e, dt); continue; }   // [추가] 보너스 동물: 추적 없이 당구공 반사 도주
    e.t += dt; e.flash = Math.max(0, e.flash - dt); e.cd -= dt; e.stT += dt;
    const dx = s.px - e.x, dy = s.py - e.y, d = Math.hypot(dx, dy) || 1;
    let ux = dx / d, uy = dy / d, sp = e.speed;

    if (e.boss) {
      // 보스 전용 3가지 복합 패턴 순환 (1: 고속 돌진 -> 2: 광역 충격파 링 -> 3: 부하 몬스터 원형 소환)
      if (e.cd <= 0) {
        e.bPat = ((e.bPat || 0) + 1) % 3;
        if (e.bPat === 0) { e.st = 'dash'; e.stT = 0; e.ang = Math.atan2(dy, dx); e.cd = 3.2; sfx('warn'); }
        else if (e.bPat === 1) { e.st = 'walk'; s.rg.push({ x: e.x, y: e.y, r: e.r, max: 185, hit: false }); e.cd = 3.5; sfx('bomb'); }
        else { e.st = 'walk'; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; spawn(CUR_STAGE.swarm, e.x + Math.cos(a) * 75, e.y + Math.sin(a) * 75); } e.cd = 4.2; }
      }
      if (e.st === 'dash') {
        if (e.stT < 0.35) { sp = 0; } // 돌진 전 살짝 웅크림
        else if (e.stT < 1.05) { sp = 195; ux = Math.cos(e.ang); uy = Math.sin(e.ang); }
        else { e.st = 'walk'; }
      }
    } else {
      switch ((TYPES[e.kind] && TYPES[e.kind].ai) || e.kind) {
        case 'chick': { const a = Math.sin(e.t * 6 + e.wob) * .35, c = Math.cos(a), sn = Math.sin(a); [ux, uy] = [ux * c - uy * sn, ux * sn + uy * c]; break; }
        case 'caterpillar': { const w = Math.sin(e.t * 3 + e.wob) * .9; [ux, uy] = [ux - uy * w, uy + ux * w]; const l = Math.hypot(ux, uy); ux /= l; uy /= l; break; }
        case 'bee':
          if (e.st === 'walk') { sp *= .8; if (e.stT > 1.4 && d < 260) { e.st = 'tele'; e.stT = 0; } }
          else if (e.st === 'tele') { sp = 0; if (e.stT > .45) { e.st = 'dash'; e.stT = 0; e.ang = Math.atan2(dy, dx); } }
          else { sp = 270; ux = Math.cos(e.ang); uy = Math.sin(e.ang); if (e.stT > .6) { e.st = 'walk'; e.stT = 0; } }
          break;
        case 'pig': if (e.st === 'walk') { if (e.cd <= 0) { e.st = 'rush'; e.stT = 0; } } else { sp *= 2.8; if (e.stT > .9) { e.st = 'walk'; e.cd = rnd(3, 4.5); } } break;
        case 'cow': if (e.cd <= 0) { e.cd = rnd(4, 5.5); s.rg.push({ x: e.x, y: e.y, r: e.r, max: 100, hit: false }); } break;
        case 'cat': { const w = Math.sin(e.t * 2 + e.wob) * .25; [ux, uy] = [ux - uy * w, uy + ux * w]; const l = Math.hypot(ux, uy); ux /= l; uy /= l; break; }
        case 'dog': if (d > 200) sp *= 1.25; break;
      }
    }
    sp *= TUNE.enSpdMul;
    const tvx = ux * sp, tvy = uy * sp;
    const tk = clamp(TUNE.enTurn * (1 - TUNE.enInertia * 0.85) * dt, 0.04, 1);
    e.vx = (e.vx || 0) + (tvx - (e.vx || 0)) * tk;
    e.vy = (e.vy || 0) + (tvy - (e.vy || 0)) * tk;
    e.x += e.kx * dt; e.y += e.ky * dt; e.kx *= .82; e.ky *= .82;
    e.x += e.vx * dt; e.y += e.vy * dt;
    if (Math.abs(ux) > .2) e.flip = ux > 0 ? 1 : -1;
    if (d < e.r + 7) hurt();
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
/* 바닥 데칼: 일반 오브젝트는 맵 전체에 일정 밀도, 검은 그림자 발자국(footprint)은 소스테이지(S.subStage 1~5)가 오를수록 비중↑ */
const DECAL_SIZE = { clover: 22, dirt: 30, footprint: 20, 'paint dirt': 38, 'paint foot': 24, paint: 40, rock: 28 };
const FOOT_FRAC = [0, .15, .30, .50, .75, .92];   // X-1 15% · X-2 30% · X-3 50% · X-4 75% · X-5 거의 바닥 전체
const isFoot = n => n.startsWith('footprint');
function mkDecal(n, extra) {
  const g = n.replace(/\d+$/, ''), x = rnd(-MAP_HALF, MAP_HALF), y = rnd(-MAP_HALF, MAP_HALF);
  return Object.assign({ n, x, y, s: (DECAL_SIZE[g] || 28) * rnd(1.0, 3.0), rot: g === 'footprint' || g === 'paint foot' ? rnd(0, TAU) : rnd(-.3, .3), fl: Math.random() < .5, a: g === 'footprint' ? .85 : 1 }, extra);
}
function footTarget(sub, nOther) { const f = FOOT_FRAC[clamp(sub || 1, 1, 5)]; return Math.round(nOther * f / (1 - f)); }
function genDecals(sub = 1) {
  const names = DECAL_NAMES.filter(n => A.decals[n]); if (!names.length) return [];
  const foot = names.filter(isFoot), other = names.filter(n => !isFoot(n)), out = [];
  const nOther = other.length ? (M.decalCount || 170) : 0;
  for (let i = 0; i < nOther; i++) out.push(mkDecal(pick(other)));
  const nFoot = foot.length ? (other.length ? footTarget(sub, nOther) : (M.decalCount || 170)) : 0;
  for (let i = 0; i < nFoot; i++) out.push(mkDecal(pick(foot)));
  return out;
}
/* 소스테이지가 넘어갈 때: 기존 데칼은 그대로 두고 발자국만 부드럽게 페이드인하며 추가 */
function growDecals(sub) {
  if (!S || !S.dec) return;
  const names = DECAL_NAMES.filter(n => A.decals[n]), foot = names.filter(isFoot), nOther = S.dec.filter(d => !isFoot(d.n)).length;
  if (!foot.length || !nOther) return;
  const want = footTarget(sub, nOther), have = S.dec.length - nOther;
  for (let i = have; i < want; i++) S.dec.push(mkDecal(pick(foot), { fi: T + rnd(0, 1.4) }));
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
    ctx.globalAlpha = d.fi ? d.a * clamp((T - d.fi) / 1.6, 0, 1) : d.a; ctx.drawImage(c, -w / 2, -h / 2, w, h); ctx.restore();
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

function drawEnemy(e, cx, cy) {
  const sx = e.x - cx, sy = e.y - cy;
  if (sx < -110 || sx > W + 110 || sy < -110 || sy > H + 110) return;
  const img = e.img, k = e.size / Math.max(img.width, img.height), w = img.width * k, h = img.height * k;
  const deadProg = e.dead ? clamp(1 - e.dyT / 0.85, 0, 1) : 0;
  const bob = e.dead ? -Math.sin(Math.min(1, deadProg * 1.5) * Math.PI) * 6 : -Math.abs(Math.sin(e.t * 7)) * 2;
  const shake = e.st === 'tele' ? Math.sin(e.t * 60) * 2 : 0;
  const dw = Math.round(w), dh = Math.round(h);

  ctx.save();
  ctx.translate(Math.round(sx + shake), Math.round(sy + bob));
  ctx.fillStyle = 'rgba(0,0,0,.22)';
  ctx.beginPath(); ctx.ellipse(0, h / 2 - 1, w * .4, 4, 0, 0, TAU); ctx.fill();

  if (e.dead) {
    // 100% 정화 완료: 본연의 화사한 원색 모습으로 부드럽게 페이드아웃
    ctx.globalAlpha = clamp(1 - deadProg * 1.15, 0, 1);
    ctx.scale(e.flip, 1);
    ctx.drawImage(e.pure || img, -dw / 2, -dh / 2, dw, dh);   // 보스는 정화 100% 시 컬러(pure) 모습으로 변신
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

  // 타오르는 검은 불꽃 오라 (어두울수록 강하게 일렁이고, 정화될수록 점점 약해짐)
  const rem = clamp(1 - e.paint / 100, 0, 1);
  if (rem > 0.05) {
    const flamePow = Math.pow(rem, 0.7);
    const cnt = Math.max(3, Math.round((e.boss ? 16 : 9) * flamePow));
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

  ctx.scale(e.flip, 1);
  ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
  const isSB = !!e.pure;   // [추가] 전용 그림자 스프라이트 보스: 정화될수록 컬러 모습이 비치고, 붉게 빛나는 눈
  if (isSB) {
    const pp = clamp(e.paint / 100, 0, 1);
    if (pp > .05) { ctx.globalAlpha = pp * pp * .6; ctx.drawImage(e.pure, -dw / 2, -dh / 2, dw, dh); }
    const eyes = M.bossEye || [[-.13, -.2], [.13, -.2]], pulse = .65 + .35 * Math.sin(e.t * 7), er = Math.max(3, w * .035), ea = (1 - pp * .7) * pulse;
    for (const [ex, ey] of eyes) {
      const gx = ex * w, gy = ey * h, gg = ctx.createRadialGradient(gx, gy, 0, gx, gy, er * 3.2);
      gg.addColorStop(0, `rgba(255,60,60,${ea})`); gg.addColorStop(1, 'rgba(255,0,0,0)');
      ctx.globalAlpha = 1; ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(gx, gy, er * 3.2, 0, TAU); ctx.fill();
      ctx.fillStyle = `rgba(255,230,230,${ea})`; ctx.fillRect(Math.round(gx - er / 2), Math.round(gy - er / 3), Math.round(er), Math.max(2, Math.round(er * .6)));
    }
    ctx.globalAlpha = 1;
  }

  // 비선형 그림자 마스크: 50% 정화되어도 그림자 농도 약 71% 유지(색은 30%만 복원), 100% 직전까지 어둠 유지
  const darkAlpha = Math.pow(rem, 0.5);
  const restored = 1 - darkAlpha;
  const stg = Math.min(9, Math.floor(restored * 10));
  const flick = e.paint > 0 ? .04 * Math.sin(e.t * 18) : 0;
  ctx.globalAlpha = clamp(darkAlpha + flick, 0, 1);
  if (!isSB) ctx.drawImage(sil(img, STAGE_C[stg]), -dw / 2, -dh / 2, dw, dh);

  if (e.flash > 0) {
    ctx.globalAlpha = Math.min(.55, e.flash * 3.2);
    ctx.drawImage(sil(img, '#ffffff'), -dw / 2, -dh / 2, dw, dh);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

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
  const z = (S && S.camZ) || 1, vw = W / z, vh = H / z;
  for (const it of S.it) {
    const sx = it.x - cx, sy = it.y - cy + it.oy;
    // 시야 배율(camZ)에 맞춰 화면 내 아이템 누락 없이 전부 표시
    if (sx < -40 || sx > vw + 40 || sy < -40 || sy > vh + 40) continue;
    const bob = Math.sin(it.t * 5) * 2, img = A.items[it.type], fl = it.type !== 'exp' && it.t > 19 && Math.floor(it.t * 6) % 2 === 0;
    if (fl) continue;
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(sx, sy + 8 - it.oy * 0.5, 6, 2.5, 0, 0, TAU); ctx.fill();
    if (img) {
      const zsz = it.type === 'exp' ? 18 : 22, k = zsz / Math.max(img.width, img.height);
      ctx.drawImage(img, Math.round(sx - img.width * k / 2), Math.round(sy - img.height * k / 2 + bob), Math.round(img.width * k), Math.round(img.height * k));
    } else {
      ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText({ exp: '⭐', 'hp+1': '❤️', magnet: '🧲', boost: '⚡', bome: '💣' }[it.type], sx, sy + 5 + bob);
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
    const a = clamp(p.l / p.m, 0, 1), sx = p.x - cx, sy = p.y - cy;
    if (p.k === 'ring') {
      const rad = (1 - a) * p.s + 4;
      ctx.save(); ctx.globalAlpha = a * 0.75; ctx.strokeStyle = p.c; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(sx, sy, rad, 0, TAU); ctx.stroke(); ctx.restore();
      continue;
    }
    ctx.globalAlpha = p.k === 'mist' ? a * .5 : a; ctx.fillStyle = p.c;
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


/* ================================================================
 * [추가] 보스(전용 스프라이트·컷인 HUD·대사) / 풀컬러 보너스 동물 / 마법가루 / 물감 머신 / 동료 도감 / 토낑 표정 16종
 * ================================================================ */
const BOSS_NAMES = ['cat', 'fox', 'parrot', 'giraffe', 'tiger'];
const FRIEND_FOLDERS = ['Chibi_cat', 'Chibi_fox', 'Chibi_parrot', 'Chibi_giraffe', 'Chibi_white_tiger'];
const TOK_FACES = ['normal', 'fight', 'serious', 'happy', 'hurt', 'danger', 'veryhappy', 'heart', 'curious', 'sleepy', 'wink', 'pout', 'shy', 'shock', 'smug', 'touched'];
const BONUS_KEYS = ['bunny', 'squirrel', 'hamster', 'unicorn', 'dragon'];
const BONUS = {   // size/r: 크기, need: 정화에 필요한 명중, dust: 1회 명중당 마법가루, spd: 속도 배율(일반 몬스터의 2배 기준)
  bunny: { size: 62, r: 20, need: 7, dust: 12, spd: 1.0, rare: false }, squirrel: { size: 58, r: 18, need: 7, dust: 12, spd: 1.1, rare: false },
  hamster: { size: 56, r: 18, need: 7, dust: 12, spd: 1.1, rare: false }, unicorn: { size: 84, r: 26, need: 16, dust: 40, spd: 1.15, rare: true },
  dragon: { size: 100, r: 30, need: 26, dust: 60, spd: 1.2, rare: true }
};
const BONUS_COST = { bunny: 1000, squirrel: 1000, hamster: 1000, unicorn: 3000, dragon: 3000 };   // 동료 해금에 필요한 마법가루
const BOTTLES = ['red', 'orange', 'yellow', 'green', 'blue', 'indigo', 'violet'];
const BOTTLE_NEED = M.bottleNeed || [20, 60, 120, 200, 300, 450, 650];   // 보유 무지개 물감이 이 값 이상이면 병이 채워짐
const BONUS_EMOJI = { bunny: '🐰', squirrel: '🐿️', hamster: '🐹', unicorn: '🦄', dragon: '🐉' };

function cropBust(c) {   // 어깨 위 상반신(얼굴~어깨)만 확대 크롭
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
    ld('boss_cutin/boss' + (i + 1) + '_shadow.png', c => A.bossCut[i + 1] = cropBust(c));
  });
  for (const k of BONUS_KEYS) { ld('animals/bonus/animal-bonus-' + k + '.png', c => A.bonus[k] = c); ld('animals/bonus/lock_' + k + '.png', c => A.bonusLock[k] = c); }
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
  const i = CUR_STAGE.id - 1, t = L(), s = S; s.chatQ = []; s.chat = null;
  chatPush([{ box: 1, name: t.bossName[i], img: A.bossCut[i + 1], text: t.roar[i], dur: 2.0, vib: [60, 30, 100] },
    { box: 1, name: t.tokName, img: A.tok && (A.tok.serious || A.tok.fight || A.tok.normal), text: t.bossTok[i], dur: 2.4 }]);
  setMood('serious', 4.6); s.lastAmb = T;
}
function bossClearChat(e) {
  if (!e || !e.pure) return;
  const i = CUR_STAGE.id - 1, t = L(), s = S; s.chatQ = []; s.chat = null;
  chatPush([{ box: 1, name: t.friendNames[i], img: A.chibi[i + 1] || A.bossCut[i + 1], text: t.bossPure[i], dur: 2.2 },
    { box: 1, name: t.tokName, img: A.tok && (A.tok.touched || A.tok.happy || A.tok.normal), text: t.bossPureTok[i], dur: 2.2 }]);
  s.bossChatLen = 4.6; setMood('touched', 5);
}
function wrapText(txt, maxW) {
  const out = []; let line = '';
  const toks = OPT.lang === 'en' ? (txt.match(/\S+\s*/g) || []) : Array.from(txt);
  for (const tk of toks) { if (ctx.measureText(line + tk).width > maxW && line) { out.push(line.trimEnd()); line = tk; } else line += tk; }
  if (line) out.push(line.trimEnd()); return out;
}
function drawChat() {
  const c = S && S.chat; if (!c) return;
  const box = A.ui['chat_box' + c.box], C = M.chat || {}, bw = 344, bh = box ? Math.round(bw * box.height / box.width) : 66;
  const bx = Math.round((W - bw) / 2), by = Math.round(H - (C.bottom || 152) - bh);
  const a = clamp(c.t / .18, 0, 1) * clamp((c.dur - c.t) / .25, 0, 1);
  ctx.save(); ctx.globalAlpha = a; ctx.translate(0, Math.round((1 - a) * 10));
  if (box) ctx.drawImage(box, bx, by, bw, bh);
  else { ctx.fillStyle = c.box === 1 ? '#fff4e0' : '#eef6ff'; rr(bx, by, bw, bh, 10); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#5a3f26'; ctx.stroke(); }
  const ps = C.ps || Math.min(54, bh - 14), px = bx + (C.px || 14), py = by + Math.round((bh - ps) / 2);
  if (c.img) {
    ctx.save(); rr(px, py, ps, ps, 8); ctx.clip(); ctx.fillStyle = '#e8edff'; ctx.fillRect(px, py, ps, ps);
    const k = Math.max(ps / c.img.width, ps / c.img.height), dw = c.img.width * k, dh = c.img.height * k;
    ctx.drawImage(c.img, Math.round(px + (ps - dw) / 2), Math.round(py + (ps - dh) / 2), Math.round(dw), Math.round(dh)); ctx.restore();
    rr(px, py, ps, ps, 8); ctx.lineWidth = 2; ctx.strokeStyle = '#5a3f26'; ctx.stroke();
  }
  const tx = px + ps + 10, tw = bx + bw - 16 - tx;
  ctx.textAlign = 'left'; ctx.font = '11px DungGeunMo,sans-serif'; ctx.fillStyle = c.box === 1 ? '#b0306a' : '#3a6aa0'; ctx.fillText(c.name || '', tx, by + Math.round(bh / 2) - 16);
  ctx.font = '12px DungGeunMo,sans-serif'; ctx.fillStyle = '#3d2817';
  const ls = wrapText(c.text || '', tw); ls.slice(0, 3).forEach((l, i) => ctx.fillText(l, tx, by + Math.round(bh / 2) - 2 + i * 15));
  ctx.restore();
}
function metaTick(dt) {
  const s = S;
  s.idleT = (!s.moving && !s.target) ? s.idleT + dt : 0;
  if (s.rapidT > 0) s.rapidT -= dt; if (s.fogOffT > 0) s.fogOffT -= dt;
  if (!s.introDone && s.t > 1) { s.introDone = true; ambient('start'); }
}

/* ---- 보스 컷인 HUD (좌상단): 상반신 초상화 + 칠흑→파스텔 무지개 정화 게이지 ---- */
function drawBossHud(s) {
  const e = s.boss, cut = A.bossCut && A.bossCut[CUR_STAGE.id]; if (!e || !e.pure || !cut) return false;
  const x = 8, y = 58, sz = 56, tt = T, p = clamp(s.bossPaint / 100, 0, 1);
  ctx.save();
  let g = ctx.createRadialGradient(x + sz / 2, y + sz / 2, sz * .3, x + sz / 2, y + sz / 2, sz * .95);   // 검은 오오라
  g.addColorStop(0, `rgba(0,0,0,${.85 - p * .6})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(x - 16, y - 16, sz + 32, sz + 32);
  ctx.save(); rr(x, y, sz, sz, 8); ctx.clip(); ctx.fillStyle = '#0a0610'; ctx.fillRect(x, y, sz, sz);
  const k = Math.max(sz / cut.width, sz / cut.height), dw = cut.width * k, dh = cut.height * k;
  ctx.drawImage(cut, Math.round(x + (sz - dw) / 2), Math.round(y), Math.round(dw), Math.round(dh));
  const eyes = M.bossHudEye || [[.36, .36], [.64, .36]], pulse = .6 + .4 * Math.sin(tt * 7), ea = (1 - p * .8) * pulse;   // 붉게 일렁이는 눈빛
  for (const [ex, ey] of eyes) { const gx = x + ex * sz, gy = y + ey * sz, gg = ctx.createRadialGradient(gx, gy, 0, gx, gy, 9); gg.addColorStop(0, `rgba(255,50,50,${ea})`); gg.addColorStop(1, 'rgba(255,0,0,0)'); ctx.fillStyle = gg; ctx.fillRect(gx - 9, gy - 9, 18, 18); }
  g = ctx.createRadialGradient(x + sz / 2, y + sz / 2, sz * .35, x + sz / 2, y + sz / 2, sz * .75); g.addColorStop(0, 'rgba(120,0,20,0)'); g.addColorStop(1, `rgba(120,0,20,${.45 * (1 - p) * (.7 + .3 * pulse)})`);
  ctx.fillStyle = g; ctx.fillRect(x, y, sz, sz); ctx.restore();
  rr(x, y, sz, sz, 8); ctx.lineWidth = 3; ctx.strokeStyle = p > .99 ? '#fff' : `rgba(${Math.round(90 + 120 * (1 - p) * pulse)},30,50,1)`; ctx.stroke();
  const bx = x + sz + 8, bw = 312 - bx, by = y + 26, bh = 16, nm = L().bossName[CUR_STAGE.id - 1];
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
  const r = Math.random(), k = r < .02 ? 'dragon' : r < .06 ? 'unicorn' : pick(['bunny', 'squirrel', 'hamster']);
  return A.bonus[k] ? k : BONUS_KEYS.find(x => A.bonus[x] && !BONUS[x].rare);
}
function spawnBonus(k) {
  const img = A.bonus && A.bonus[k]; if (!img) return null;
  const B = BONUS[k], a = rnd(0, TAU), d = rnd(330, 380), lim = MAP_HALF - 40;
  const x = clamp(S.px + Math.cos(a) * d, -lim, lim), y = clamp(S.py + Math.sin(a) * d, -lim, lim);
  const ang = Math.floor(Math.random() * 4) * Math.PI / 2 + Math.PI / 4 + rnd(-.18, .18), sp = 130 * B.spd;   // 일반 몬스터의 2배 속도 대각선 질주
  const e = { kind: 'bonus_' + k, bonus: k, rare: B.rare, x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, r: B.r, size: B.size, need: B.need, paint: 0, speed: 0, exp: 0, t: 0, wob: rnd(0, TAU),
    img, flip: 1, flash: 0, dead: false, dyT: 0, cd: 99, st: 'walk', stT: 0, boss: false, kx: 0, ky: 0, orb: 0, od: 1, ang: 0, life: 18, seen: false };
  S.en.push(e); return e;
}
function bonusLogic(dt) {
  const s = S; if (s.bossWarn > 0 || s.boss || s.over) return;
  s.bonusT -= dt; if (s.bonusT > 0) return;
  s.bonusT = rnd(40, 60);
  if (s.en.some(e => e.bonus && !e.dead)) return;
  spawnBonus(bonusPick());
}
function bonusMove(e, dt) {
  e.t += dt; e.flash = Math.max(0, e.flash - dt); e.life -= dt;
  e.x += e.vx * dt; e.y += e.vy * dt;
  const lim = MAP_HALF - 24;   // 맵 외곽 경계에서 당구공처럼 반사
  if (e.x > lim) { e.x = lim; e.vx = -Math.abs(e.vx); } else if (e.x < -lim) { e.x = -lim; e.vx = Math.abs(e.vx); }
  if (e.y > lim) { e.y = lim; e.vy = -Math.abs(e.vy); } else if (e.y < -lim) { e.y = -lim; e.vy = Math.abs(e.vy); }
  if (Math.abs(e.vx) > 1) e.flip = e.vx > 0 ? 1 : -1;
  if (!e.seen) {
    const z = S.camZ || 1;
    if (Math.abs(e.x - S.px) < W / 2 / z + 10 && Math.abs(e.y - S.py) < H / 2 / z + 10) {
      e.seen = true; ABC_SAVE.discoveredBonus[e.bonus] = true; saveGame();   // 발견 → 영구 기록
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
  switch (k) {
    case 'bunny':
      for (let i = 0; i < 22; i++) addItem('exp', e.x + rnd(-60, 60), e.y + rnd(-60, 60), 3);
      for (const it of s.it) if (it.type === 'exp') it.pull = true; break;
    case 'squirrel': ABC_SAVE.paint += 60; s.rapidT = 8; markSave(); break;
    case 'hamster':
      if (s.hp < s.hpMax) s.hp++;
      for (let i = 0; i < 3; i++) s.ps.push({ x: e.x, y: e.y, vx: 0, vy: 0, l: .45 + i * .12, m: .45 + i * .12, c: '#ffd0f0', s: 34 + i * 14, k: 'ring' });
      for (const m of s.en.slice()) if (!m.dead && !m.boss && !m.bonus && Math.hypot(m.x - e.x, m.y - e.y) < 260) paintE(m, m.need);
      break;
    case 'unicorn':
      for (let i = 0; i < 6; i++) { addItem('dust', e.x + rnd(-30, 30), e.y + rnd(-30, 30), 50); s.it[s.it.length - 1].pull = true; }
      s.fogOffT = 15; if (state === 'play') gainExp(Math.max(0, s.need - s.exp)); break;
    case 'dragon':
      for (let i = 0; i < 10; i++) { addItem('dust', e.x + rnd(-40, 40), e.y + rnd(-40, 40), 50); s.it[s.it.length - 1].pull = true; }
      for (const m of s.en.slice()) if (!m.dead && !m.boss && !m.bonus) paintE(m, m.need);
      if (s.boss && !s.boss.dead) paintE(s.boss, s.boss.need * .25); break;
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

/* ---- 로비 팝업: 물감 머신기 (4x4) / 토끼 인형 동료 도감 ---- */
function mcell(src, emoji, cls, onclick) {
  const c = el('div', 'mcell' + (cls ? ' ' + cls : ''));
  if (src) { const im = new Image(); im.src = U(src); c.appendChild(im); } else c.textContent = emoji || '';
  if (onclick) c.addEventListener('click', onclick); return c;
}
function machinePopup(msg) {
  const t = L().mach, p = panel(t.title, true), bx = A.ui.machine_box;
  if (bx) { p.style.backgroundImage = `url(${U(bx)})`; p.style.minHeight = Math.round(300 * bx.height / bx.width) + 'px'; }
  p.classList.add('machine');
  const st = el('div', 'mstatus', msg || t.hint), grid = el('div', 'mgrid');
  for (let i = 0; i < 7; i++) {   // 상단 2줄: 물감병 7 + 마법가루 플라스크
    const on = ABC_SAVE.paint >= BOTTLE_NEED[i];
    grid.appendChild(mcell(on ? A.ui['bottle_' + BOTTLES[i]] : A.ui.bottle_empty, on ? '🧪' : '⚗️', on ? '' : 'dim', () => { sfx('click'); st.textContent = t.bottles(`${ABC_SAVE.paint}/${BOTTLE_NEED[i]}`); }));
  }
  const fl = mcell(A.ui.bottle_empty, '🧪', 'flask'); const cnt = el('span', 'cnt', '✨' + ABC_SAVE.magicDust); fl.appendChild(cnt);
  fl.addEventListener('click', () => { sfx('click'); st.textContent = `${t.dust} ${ABC_SAVE.magicDust}`; }); grid.appendChild(fl);
  for (const k of BONUS_KEYS) {   // 하단 2줄: 히든 동물 5 + 업데이트 예정 3
    const seen = !!ABC_SAVE.discoveredBonus[k], mine = !!ABC_SAVE.unlockedPartners[k], nm = L().bonusNames[k], cost = BONUS_COST[k];
    grid.appendChild(mcell(seen ? A.bonus[k] : A.bonusLock[k], seen ? BONUS_EMOJI[k] : '🔒', (seen ? '' : 'dim ') + (mine ? 'done' : ''), () => {
      sfx('click');
      if (!seen) { st.textContent = t.unseen; return; }
      if (mine) { st.textContent = t.done; return; }
      if (ABC_SAVE.magicDust >= cost) { ABC_SAVE.magicDust -= cost; ABC_SAVE.unlockedPartners[k] = true; saveGame(); sfx('lvl'); vib([40, 30, 80]); machinePopup(`${nm} — ${t.got}`); }
      else st.textContent = `${nm} · ${t.need(ABC_SAVE.magicDust, cost)}`;
    }));
  }
  for (let i = 0; i < 3; i++) grid.appendChild(mcell(A.mystery[i], '❔', 'dim', () => { sfx('click'); st.textContent = t.soon; }));
  p.append(grid, st, closeBtn()); openPop(p);
}
function dollPopup() {
  const t = L().doll, p = panel(L().info.doll[0], true); p.style.width = '336px';
  const wrap = el('div', 'friends'); let n = 0;
  for (let i = 1; i <= 5; i++) {
    const ok = !!(ABC_SAVE.stages[i] && ABC_SAVE.stages[i].clear) || (OPT.clearedStage || 0) >= i; if (ok) n++;
    const f = el('div', 'fr' + (ok ? ' on' : '')), img = A.friend && A.friend[i];
    if (img) { const im = new Image(); im.src = U(img); if (!ok) im.style.filter = 'brightness(0.08)'; f.appendChild(im); }
    else { const em = el('div', 'fem', ['🐱', '🦊', '🦜', '🦒', '🐯'][i - 1]); if (!ok) em.style.filter = 'brightness(0.08)'; f.appendChild(em); }
    f.appendChild(el('span', '', ok ? L().friendNames[i - 1] : t.locked)); wrap.appendChild(f);
  }
  p.append(wrap, el('p', '', t.count(n) + '<br>' + t.hint), closeBtn()); openPop(p);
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
  const r = sz / 2 - 14, hy = cy - 8;
  ctx.save(); ctx.beginPath(); ctx.arc(cx, hy, r, 0, TAU); ctx.clip();
  ctx.fillStyle = '#e8edff'; ctx.fillRect(cx - r, hy - r, r * 2, r * 2);
  const fImg = pickFaceImg();
  if (fImg) {
    const k = (r * 2.15) / Math.max(fImg.width, fImg.height);
    const dw = Math.round(fImg.width * k), dh = Math.round(fImg.height * k);
    ctx.drawImage(fImg, Math.round(cx - dw / 2), Math.round(hy - dh / 2 - 3), dw, dh);
  }
  ctx.restore();
}
function seg(cx, cy, r, s, e, col, a) {
  ctx.save(); ctx.globalAlpha = a; ctx.lineCap = 'round';
  ctx.strokeStyle = '#1e1630'; ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(cx, cy, r, Math.min(s, e), Math.max(s, e)); ctx.stroke();
  ctx.strokeStyle = col; ctx.lineWidth = 10; ctx.stroke(); ctx.restore();
}
function fan(cx, cy, r, a0, dir, cb) {
  const span = Math.PI / 2, gap = 0.085;
  const sg1 = (span - gap * 2) / 3;
  for (let i = 0; i < 3; i++) { const s = a0 + dir * i * (sg1 + gap); cb(i, s, s + dir * sg1, r); }
  const r2 = r + 16, sg2 = (span - gap * 3) / 4;
  for (let j = 0; j < 4; j++) { const s = a0 + dir * j * (sg2 + gap); cb(3 + j, s, s + dir * sg2, r2); }
}
function drawHud() {
  const s = S;
  if (s.happyT > 0) s.happyT = Math.max(0, s.happyT - 0.016);
  // 최상단 경험치 바
  ctx.fillStyle = '#c9bfe8'; ctx.fillRect(0, 0, W, 13);
  const g = ctx.createLinearGradient(0, 0, W, 0); ['#ffb3c7', '#ffd9a8', '#fff3a8', '#b8f0c4', '#a8dcff', '#c9b8ff'].forEach((c, i) => g.addColorStop(i / 5, c));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W * clamp(s.exp / s.need, 0, 1), 13);
  ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillRect(0, 1, W * clamp(s.exp / s.need, 0, 1), 3);
  ctx.font = '10px DungGeunMo,sans-serif'; ctx.textAlign = 'left'; ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.fillStyle = '#5a4a8a'; ctx.strokeText('Lv.' + s.lvl, 5, 10); ctx.fillText('Lv.' + s.lvl, 5, 10);
  // 생존 타이머 + 소스테이지 표시
  const m = Math.floor(s.t / 60), sec = Math.floor(s.t % 60), tx = `${m}:${String(sec).padStart(2, '0')}`;
  ctx.fillStyle = '#ffadc9'; rr(W / 2 - 32, 17, 64, 20, 10); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke();
  ctx.font = '14px DungGeunMo,sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#c25a86'; ctx.lineWidth = 3; ctx.strokeText(tx, W / 2, 32); ctx.fillText(tx, W / 2, 32);

  const sub = s.subStage || 1;
  ctx.font = '11px DungGeunMo,sans-serif'; ctx.fillStyle = '#fff9d6'; ctx.strokeStyle = '#4a3560'; ctx.lineWidth = 3;
  const subLabel = `STAGE ${CUR_STAGE.id}-${sub}` + (sub >= 2 ? ' · 그림자 안개' : '');
  ctx.strokeText(subLabel, W / 2, 50); ctx.fillText(subLabel, W / 2, 50);
  if (s.stageBannerT > 0) {
    s.stageBannerT -= 0.016;
    ctx.save(); ctx.globalAlpha = Math.min(1, s.stageBannerT);
    ctx.font = '24px DungGeunMo,sans-serif'; ctx.fillStyle = '#ffd27a'; ctx.strokeStyle = '#2a183b'; ctx.lineWidth = 4;
    ctx.strokeText(`STAGE ${CUR_STAGE.id}-${sub}`, W / 2, 130); ctx.fillText(`STAGE ${CUR_STAGE.id}-${sub}`, W / 2, 130);
    if (sub >= 2) {
      ctx.font = '14px DungGeunMo,sans-serif'; ctx.fillStyle = '#d4b8ff';
      ctx.strokeText(sub === 5 ? '⚠ 짙은 그림자 안개 구역!' : '그림자 안개가 깊어집니다…', W / 2, 152);
      ctx.fillText(sub === 5 ? '⚠ 짙은 그림자 안개 구역!' : '그림자 안개가 깊어집니다…', W / 2, 152);
    }
    ctx.restore();
  }
  // 좌하단: 토낑 얼굴 + 2배 확대된 2줄 무지개 부채꼴 체력
  const fx = 66, fy = H - 72, fs = 104, fr = fs / 2 - 2;
  fan(fx, fy - 8, fr, -Math.PI / 2, 1, (i, a, b, rad) => {
    if (i >= s.hpMax) { seg(fx, fy - 8, rad, a, b, '#ffffff', .1); return; }
    seg(fx, fy - 8, rad, a, b, RAINBOW[i], i < s.hp ? 1 : .13);
  });
  headInFrame(fx, fy, fs);
  faceAt(fx, fy, fs, A.ui.face);
  // 좌상단: 2배 확대된 보스 정화 게이지
  if (s.bossShow && s.boss && !drawBossHud(s)) {
    if (!bossFace && A.ui.face) bossFace = tint(A.ui.face, '#4a1f6b', .55);
    const bx = 66, by = 92, filled = s.bossPaint / 100 * 7;
    fan(bx, by - 8, fr, Math.PI / 2, -1, (i, a, b, rad) => {
      const f = clamp(filled - i, 0, 1); seg(bx, by - 8, rad, a, b, RAINBOW[i], .12 + .88 * f);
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

function drawShadowFog(cx, cy) {
  const sub = S.subStage || 1, fogR = SUB_FOG[sub];
  if (!fogR || S.fogOffT > 0) return; // 1-1은 그림자 안개 없음 (유니콘 보상: 15초간 제거)
  const z = S.camZ || 1;
  const px = (S.px - cx) * z, py = (S.py - cy) * z; // 화면상 플레이어 중심 좌표
  const rInner = fogR * 0.55 * z, rOuter = fogR * z;
  const maxDim = sub === 5 ? 0.96 : (0.45 + (sub - 2) * 0.16); // 1-5는 거의 칠흑 같은 어둠(96%)
  ctx.save();
  const g = ctx.createRadialGradient(px, py, rInner, px, py, rOuter);
  g.addColorStop(0, 'rgba(10, 6, 20, 0)');
  g.addColorStop(0.7, `rgba(10, 6, 20, ${maxDim * 0.65})`);
  g.addColorStop(1, `rgba(10, 6, 20, ${maxDim})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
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
  drawShadowFog(cx, cy); // 그림자 안개 시야 제한 오버레이
  drawBombFx(); drawHud(); drawBonusArrows(); drawChat();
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
if (DEBUG) Object.assign(window.__abc, { ABC_SAVE, STAGES, I18N, OPT, SAFE, vib, ensureStage, useStage, saveGame, winGame, paintE });
if (DEBUG) Object.defineProperty(window.__abc, 'CUR_STAGE', { get: () => CUR_STAGE });
if (DEBUG) Object.assign(window.__abc, { BONUS, BONUS_KEYS, spawnBonus, bonusReward, machinePopup, dollPopup, chatPush, ambient, tokFaceKey, bossIntro, drawBossHud, TYPES, MAP_HALF });
})();
