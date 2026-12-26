window.ABC_MANIFEST = {
  base: 'img/pixel/',
  mapHalf: 1000,
  charScale: 1.4,
  lobbyFps: 9,
  standFps: 8,
  walkFps: 12,

  /* ------------------------------------------------------------------
   * [추가] 스테이지 1~5 는 game.js 의 STAGE_PRESETS 에 기본 내장 (img/pixel/map/st.N, img/pixel/character/st.N 자동 로드). 아래는 선택적 덮어쓰기용입니다. stageLock:true 를 최상위에 두면 이전 스테이지 클리어 후 해금.
   *  - floor      : 바닥 타일  (기본 'map/st.N/stage.N.png')
   *  - decals     : 데칼 이름 배열 (생략 시 files['map/st.N object'] 목록 사용)
   *  - animals    : { 종류: 'animal-xxx.png' | {file,size,r,need,speed,exp,ai} }  (생략 시 files['animals/st.N'] 의 animal-*.png 자동 인식)
   *                 ai = 행동 패턴 chick / caterpillar / bee / cat / dog / pig / cow (새 종류의 기본값은 cat)
   *  - spawn      : [[종류, 가중치, 등장 시작 초], ...]   - goalTime : 생존 목표(=보스 출현) 초
   *  - boss       : { kinds:[후보], size, r, need, speed } - reward   : 첫 클리어 시 무지개 물감(2배)
   * ------------------------------------------------------------------ */
  /* [추가] 선택 옵션: bossEye(필드 보스 눈 위치 비율 [[x,y],..]), bossHudEye(좌상단 초상화 눈), chat{bottom,px,ps}(대사창 위치), bottleNeed(물감병 7개 필요 물감) */
  stages: {
    // 2: {
    //   name: { ko: '노을 사막', en: 'Sunset Desert', jp: 'ゆうやけさばく' },
    //   theme: { color: '#ffd27a' },
    //   floor: 'map/st.2/stage.2.png',
    //   animals: { chick: 'animal-fox.png', cat: 'animal-lizard.png', cow: { file: 'animal-camel.png', size: 130, need: 24 } },
    //   goalTime: 180
    // }
  },

  // 실제 img/pixel/ 폴더 안의 .jpg 타이틀 파일 2장 정확히 연결!
  title: {
    bg: ['img/pixel/ABC start page base.jpg'],
    logo: ['img/pixel/ABC start_eng.jpg']
  },

  files: {
    'MOV_pix/lobby': [
      'lobby0/ezgif-frame-001.png', 'lobby0/ezgif-frame-002.png', 'lobby0/ezgif-frame-003.png',
      'lobby0/ezgif-frame-004.png', 'lobby0/ezgif-frame-005.png', 'lobby0/ezgif-frame-006.png',
      'lobby0/ezgif-frame-007.png', 'lobby0/ezgif-frame-008.png', 'lobby0/ezgif-frame-009.png',
      'lobby0/ezgif-frame-010.png', 'lobby0/ezgif-frame-011.png', 'lobby0/ezgif-frame-012.png',
      'lobby0/ezgif-frame-013.png', 'lobby0/ezgif-frame-014.png'
    ],
    'MOV_pix/walk with weapon/east': ['frame_000.png','frame_001.png','frame_002.png','frame_003.png','frame_004.png','frame_005.png','frame_006.png','frame_007.png'],
    'MOV_pix/walk with weapon/west': ['frame_000.png','frame_001.png','frame_002.png','frame_003.png','frame_004.png','frame_005.png','frame_006.png','frame_007.png'],
    'MOV_pix/walk with weapon/south': ['frame_000.png','frame_001.png','frame_002.png','frame_003.png','frame_004.png','frame_005.png','frame_006.png','frame_007.png'],
    'MOV_pix/walk with weapon/north': ['frame_000.png','frame_001.png','frame_002.png','frame_003.png','frame_004.png','frame_005.png','frame_006.png','frame_007.png'],
    'MOV_pix/walk with weapon/south-east': ['frame_000.png','frame_001.png','frame_002.png','frame_003.png','frame_004.png','frame_005.png','frame_006.png','frame_007.png'],
    'MOV_pix/walk with weapon/south-west': ['frame_000.png','frame_001.png','frame_002.png','frame_003.png','frame_004.png','frame_005.png','frame_006.png','frame_007.png'],
    'MOV_pix/walk with weapon/north-east': ['frame_000.png','frame_001.png','frame_002.png','frame_003.png','frame_004.png','frame_005.png','frame_006.png','frame_007.png'],
    'MOV_pix/walk with weapon/north-west': ['frame_000.png','frame_001.png','frame_002.png','frame_003.png','frame_004.png','frame_005.png','frame_006.png','frame_007.png'],
    'MOV_pix/stand/down': ['1.png','2.png','3.png','4.png','5.png','6.png','7.png','8.png','9.png','10.png','11.png','12.png'],
    'MOV_pix/stand/up': ['1.png','2.png','3.png','4.png','5.png','6.png','7.png','8.png','9.png','10.png','11.png','12.png'],
    'MOV_pix/stand/left': ['1.png','2.png','3.png','4.png','5.png','6.png','7.png','8.png','9.png','10.png','11.png','12.png'],
    'MOV_pix/stand/right': ['1.png','2.png','3.png','4.png','5.png','6.png','7.png','8.png','9.png','10.png','11.png','12.png'],
    'MOV_pix/stand/left down': ['1.png','2.png','3.png','4.png','5.png','6.png','7.png','8.png','9.png','10.png','11.png','12.png'],
    'MOV_pix/stand/left up': ['1.png','2.png','3.png','4.png','5.png','6.png','7.png','8.png','9.png','10.png','11.png','12.png'],
    'MOV_pix/stand/right down': ['1.png','2.png','3.png','4.png','5.png','6.png','7.png','8.png','9.png','10.png','11.png','12.png'],
    'MOV_pix/stand/right up': ['1.png','2.png','3.png','4.png','5.png','6.png','7.png','8.png','9.png','10.png','11.png','12.png'],
    'map': ['st.1/stage.1 (4).png'],
    'map/st.1 object': [
      'clover1.png', 'clover2.png', 'dirt1.png', 'dirt2.png', 'dirt3.png', 'dirt4.png',
      'footprint1.png', 'footprint2.png', 'footprint3.png', 'footprint4.png',
      'paint dirt1.png', 'paint dirt2.png', 'paint foot1.png', 'paint foot2.png',
      'paint1.png', 'paint2.png', 'paint3.png', 'paint4.png', 'rock1.png', 'rock2.png'
    ],
    'animals/st.1': [
      'animal-bee.png', 'animal-cat.png', 'animal-caterpillar.png',
      'animal-chick.png', 'animal-cow.png', 'animal-dog.png', 'animal-pig.png'
    ],
    'weapon/bubble': [
      'chroma-piece_0_0.png', 'chroma-piece_0_1.png', 'chroma-piece_0_2.png', 'chroma-piece_0_3.png',
      'chroma-piece_1_0.png', 'chroma-piece_1_1.png', 'chroma-piece_1_2.png', 'chroma-piece_1_3.png'
    ]
  }
};
