/*
 * all_carrot_weapons.js  —  당근 특공대(궁금하면? 아케이드) 무기·전투 메커니즘 전체 추출본
 *
 * 원본: App.jsx (현재 v145 기준). 무기·궁극기와 직접 관련된 구간만 줄 범위 그대로 발췌했습니다.
 * 이 파일은 "읽고 검토/백업/이식"용 모음집이며, 단독 실행용이 아닙니다.
 *  - 전역 상태(s, p, SRC, RAW, VW/VH, snd, tx, mapView 등)와 맵·몬스터 AI·상점 UI·사운드 엔진은 포함하지 않았습니다.
 *  - 'drawRun 발췌'와 'stepRun 발췌'는 큰 함수의 일부라서 문법 검증이 가능하도록 __ 로 시작하는 래퍼 함수로 감쌌습니다.
 *  - 캐릭터·무기 스프라이트 이미지(base64 데이터 URI)는 용량 때문에 제외했습니다.
 *  - pixelfx 연동: 이 파일의 'tbarc' 이펙트 루프가 window.__pixelfx (프로젝트의 src/bridge.js → src/pixelfx.js) 를 사용합니다.
 *    (래퍼/브리지 파일과 src/fx 이펙트 소스는 별도 파일이므로 이 모음에는 포함되지 않았습니다.)
 *
 * 목차
 *  1. 무기 정의 테이블 — WEAPONS(이름·아이콘·설명) / GOD(신화 진화 매핑) / STARTERS  [App.jsx 783-802]
 *  2. 패시브 옵션 PASSIVES  [App.jsx 891-896]
 *  3. 레벨별 효과 텍스트 EFX / STAR / OTHER (Lv.20 효과·다단 콤보·진화 선택지 설명)  [App.jsx 898-999]
 *  4. 레벨업 카드 효과 코드 upCodes (레벨 → 효과 키 매핑)  [App.jsx 1001-1020]
 *  5. 레벨별 성장 데이터 — tier / WCOL / bigMul / lerpLv / 사거리표 / P[id](lv) (무기별 dmg·cd·R·관통·유도·콤보 등)  [App.jsx 1022-1061]
 *  6. 궁극기 분류 ULTN / 일시정지 상세 정보 detailLines  [App.jsx 1062-1107]
 *  7. 진화·신화(MYTH)·카르마 비용 및 시너지 데이터 / costOf  [App.jsx 1108-1155]
 *  8. 이동속도 계산 pMaxSpd (세라핌 추진 대쉬 거리와 연동)  [App.jsx 1237-1237]
 *  9. 전투 공용 — burst / popNum / srcClass / bossTypeMul / damage (지연 폭발 '저장 피해' 포함)  [App.jsx 1569-1653]
 *  10. 무기 보조 로직 — 신화 드릴·롱기누스·약화·코큐토스 고드름·광역 폭격·핑퐁 가속·차크람 3종  [App.jsx 1654-1849]
 *  11. 타겟팅 헬퍼 alive / nearest / densest / angDiff / inView  [App.jsx 1850-1859]
 *  12. fireWeapons — 모든 무기의 발사·휘두르기·다단 콤보·투사체 궤적·유도·관통·반사 (세라핌 블레이드 콤보 머신 포함)  [App.jsx 1860-2857]
 *  13. 프리즘 레이저 탄환 소거 laserErase  [App.jsx 3967-3970]
 *  14. 궁극기 상태머신 ultTick — 무적·시간정지 해제 폭발·분신/드론 연타·핵·성검 낙하·카르마 폼·로즈 궁극기  [App.jsx 3982-4216]
 *  15. 궁극기 발동 useUlt (무기별 궁극기 분기)  [App.jsx 4217-4258]
 *  16. 신화 무기 10초 체험 startTrial / trialTick  [App.jsx 4260-4277]
 *  17. stepRun 내 무기 호출 순서 (trialTick → fireWeapons → ultTick → later 큐)  [App.jsx 3562-3568]
 *  18. stepRun 내 플레이어 투사체(s.shots) 이동·충돌·관통·반사·유도 처리  [App.jsx 3604-3751]
 *  19. 렌더링 헬퍼 dot / oval / shapeOf / KCOL  [App.jsx 4451-4455]
 *  20. 카르마·신화 무기 렌더링 — 마법진·핵당근·전기폭풍·신궁·5자루 광선검·롱기누스·기가드릴·쌍극 뇌운·이지스 포드  [App.jsx 4456-4729]
 *  21. 기(Ki) 오오라 시스템 (로즈 궁극기·각성 연출)  [App.jsx 4760-4787]
 *  22. 로즈 커맨더 궁극기·빔 렌더링 drawRult / drawBeamSystem / drawBeamRose2  [App.jsx 4824-4934]
 *  23. 인페르노 궤적·화염 보텍스·로즈 궁극기 상시 연출 drawITrail / drawInfVortex / drawDult  [App.jsx 4935-4985]
 *  24. 드론 렌더링 drawDrone  [App.jsx 4986-5036]
 *  25. 세라핌 블레이드 — 검 포즈·콤보 모션·검 스프라이트 렌더링 (tbEase / tbSE / tbPose / drawBlade, 이전 위치에서 이어지는 포즈)  [App.jsx 5037-5088]
 *  26. 도끼·화염·장판 렌더링 drawAxe / drawFlame / drawPlasmaZone / drawZone  [App.jsx 6069-6195]
 *  27. 차크람·특이점·투사체 렌더링 chakShape / drawSingularity / drawProjectile / drawLonginus / drawProj0  [App.jsx 6214-6481]
 *  28. 시간정지 칼자국 표식 drawMarks  [App.jsx 6825-6830]
 *  29. drawRun 발췌 A — 무기 월드 렌더링 (황금 사슬·뇌운·이지스 포드·지뢰)  [App.jsx 6856-6886]
 *  30. drawRun 발췌 B — 자기장·낙뢰 잔상·장판·인페르노 궤적  [App.jsx 6901-6943]
 *  31. drawRun 발췌 C — 투사체·약화/불씨 표식·벌·드론·궁극기·톱날 체인·카르마 뒷면·표식  [App.jsx 6987-7067]
 *  32. drawRun 발췌 D — 카르마 전면 + 궁극기 연출 (불바다·황금 전사·핵·성검 낙하 등)  [App.jsx 7069-7158]
 *  33. drawRun 발췌 E — 무기·궁극기 이펙트 루프 s.fx (참격·타격·폭발·번개·pixelfx 'tbarc' 연동 포함) + 파티클  [App.jsx 7159-7565]
 */

// ====================================================================================================
// 1. 무기 정의 테이블 — WEAPONS(이름·아이콘·설명) / GOD(신화 진화 매핑) / STARTERS
// (원본 App.jsx 783~802줄)
// ====================================================================================================
const WEAPONS = {
  blaster: { icon: "🔫", name: tx("권총", "Pistol", "ピストル"), desc: tx("가까운 적에게 자동 사격", "Auto-fires at the nearest foe", "近くの敵を自動射撃") },
  sword: { icon: "🗡️", name: tx("칼", "Blade", "ソード"), desc: tx("가까운 적을 향해 검으로 빠르게 찌르기", "Quick sword thrusts at close foes", "近くの敵へ剣で素早く突く") },
  bow: { icon: "🏹", name: tx("화살", "Arrow", "弓矢"), desc: tx("멀리 있는 적까지 관통 사격", "Long-range piercing shots", "遠くの敵まで貫通射撃") },
  blade: { icon: "🪚", name: tx("회전 톱날", "Orbit Saws", "回転ノコ"), desc: tx("주위를 돌며 베기", "Saws circle around you", "周りを回って切る") },
  bolt: { icon: "⚡", name: tx("낙뢰", "Lightning", "落雷"), desc: tx("무작위 적에게 번개", "Strikes random foes", "ランダムな敵に雷") },
  field: { icon: "🌀", name: tx("슬로우 자기장", "Slow Field", "スロー磁場"), desc: tx("다가오는 적을 느리게 만듦", "Slows foes that come close", "近づく敵を鈍足化") },
  lance: { icon: "🔱", name: tx("관통창", "Pierce Lance", "貫通槍"), desc: tx("가까운 몬스터를 향해 자동으로 던지는 관통창", "Auto-thrown at the nearest foe, piercing", "近くの敵へ自動で投げる貫通槍") },
  boomerang: { icon: "🪃", name: tx("부메랑", "Boomerang", "ブーメラン"), desc: tx("멀리 날아가 한 마리씩 맞히고 돌아옴", "Flies far, hits one foe, then returns", "遠くへ飛び1体ずつ当てて戻る") },
  bomb: { icon: "🥕", name: tx("당근 폭탄", "Carrot Bomb", "ニンジン爆弾"), desc: tx("당근 모양 폭탄을 직접 던짐", "Hurl carrot-shaped bombs", "ニンジン型の爆弾を投げる") },
  fire: { icon: "🍾", name: tx("화염병", "Molotov", "火炎瓶"), desc: tx("던져서 바닥에 불을 붙임", "Thrown bottle sets the ground ablaze", "投げて地面に火をつける") },
  twinblade: { hide: 1, icon: "🗡️", name: tx("세라핌 블레이드", "Seraphim Blades", "セラフィムブレード"), desc: tx("가장 가까운 적을 자동 조준하는 순수 근접 콤보: 2연타 → 크로스 슬래시 → 스핀 슬래시 → 더블 슬래시 → 추진. 닿는 적 탄환은 삭제", "Auto-aimed pure melee combo: 2 slashes, Cross Slash, Spin Slash, Double Slash, Thrust. Deletes enemy bullets they touch", "最寄りの敵を自動照準する純近接コンボ：2連斬→クロス→スピン→ダブルスラッシュ→突進。触れた敵弾を消す"), },
  drone: { hide: 1, icon: "🛸", name: tx("드론", "Drone", "ドローン"), desc: tx("추적 드론은 적을 쫓아 분홍 탄환을 쏘고, 회전 드론은 주위를 돌며 바깥으로 사격", "Chasing drones hunt foes with pink shots; orbiting drones circle you and fire outward", "追跡ドローンは敵を追ってピンクの弾を撃ち、周回ドローンは周囲を回って外側へ射撃") },
  bee: { icon: "🐝", name: tx("꿀벌 친구들", "Bee Friends", "ミツバチ仲間"), desc: tx("적을 찾아가 쏘는 벌들", "Bees hunt and sting foes", "敵を探して刺すハチ") },
  // 신의 무기: 기본무기 3종 풀업글 후 70P로 진화
  valkyrie: { god: 1, icon: "🚀", name: tx("발키리 캐논", "Valkyrie Cannon", "ヴァルキリーキャノン"), desc: tx("붉은 잔상의 관통 머신건 연사 + 2.2초마다 유도 미사일 6발 폭격 / 궁극기: 핵폭탄 투하(3초 맵 전체 잔열 & 적 탄환 무력화)", "Red-trail piercing machine gun + 6 homing missiles every 2.2s / Ult: nuke (3s map-wide scorch & bullet nullify)", "赤い残像の貫通マシンガン＋2.2秒ごとに誘導ミサイル6発／必殺：核爆弾（3秒間マップ全体に残熱＆敵弾無効）") },
  cheonwoo: { god: 1, icon: "🌟", name: tx("천우신궁", "Heavenly Bow", "天佑神弓"), desc: tx("유도·관통 빛의 화살 연사 + 2.5초마다 번개 화살비(1초 기절) / 궁극기: 8초 신선 변신(공속 2배 폭증 & 탄환 소멸 결계)", "Homing piercing light arrows + lightning arrow rain every 2.5s (1s stun) / Ult: 8s Sage form (2x attack speed & bullet-erasing barrier)", "誘導貫通の光の矢連射＋2.5秒ごとに雷の矢の雨（1秒スタン）／必殺：8秒仙人化（攻速2倍＆弾消去結界）") },
  stormbreaker: { god: 1, icon: "⚡", name: tx("무한검제", "Unlimited Blade Works", "無限剣製"), desc: tx("무수한 푸른빛 검 투하 + 1.8초마다 거대 황금 참격파 / 궁극기: 초대형 성검 낙하(3초 맵 전체 감전 & 탄환 무력화) + 10초 황금 전사 변신", "Endless blue swords + giant golden slash every 1.8s / Ult: giant holy sword (3s map shock & bullet nullify) + 10s Golden Warrior", "無数の青い剣＋1.8秒ごとに巨大な黄金斬撃波／必殺：超巨大聖剣落下（3秒間マップ全体感電＆敵弾無効）＋10秒黄金の戦士に変身") },
  karma: { god: 1, icon: "🌌", name: tx("카르마 (초월 등급)", "KARMA (Transcendent)", "カルマ（超越級）"), desc: tx("3대 신화 무기가 융합된 궁극 병기. 궁극기마다 캐논 ➔ 성검 ➔ 신궁 폼으로 변신하며 초월 궁극기 발동 [캐논 폼 전용: 5연장 크림슨 광선검] [성검 폼 전용: 회전 전기 폭풍(탄환 삭제 · 적 포획 회전 · 외곽 투척)] [신궁 폼: 2초마다 시침 회전 방어 ➔ 황금 활 조준 ➔ 5연쇄 직선 관통 저격]", "Ultimate weapon fused from the 3 mythics. Each ultimate cycles Cannon ➔ Holy Sword ➔ Divine Bow forms [Cannon form only: 5 crimson light blades] [Sword form only: Rotating Electric Storm (deletes bullets · captures & spins foes · final fling)] [Bow form: every 2s clock-hand sweep ➔ golden bow aim ➔ 5-chain piercing snipe]", "3大神話武器が融合した究極兵器。必殺技ごとにキャノン➔聖剣➔神弓へ変身 [キャノン形態専用：5連真紅光線剣] [聖剣形態専用：回転電気嵐（弾消去・敵捕獲回転・外周投擲）] [神弓形態：2秒毎に 時針回転防御 ➔ 黄金弓照準 ➔ 5連鎖直線貫通狙撃]") },
};
// (원본 App.jsx 804~805줄)
const GOD = { blaster: "valkyrie", bow: "cheonwoo", sword: "stormbreaker" }, GOD_COST = 70;
const STARTERS = ["blaster", "bow", "sword"];

// ====================================================================================================
// 2. 패시브 옵션 PASSIVES
// (원본 App.jsx 891~896줄)
// ====================================================================================================
const PASSIVES = {
  speed: { icon: "👟", max: 10, name: tx("이동 속도", "Move Speed", "移動速度"), desc: tx("+6%", "+6%", "+6%") },
  haste: { icon: "⏩", max: 10, name: tx("공격 속도", "Attack Speed", "攻撃速度"), desc: tx("재사용 대기 -4%", "Cooldowns -4%", "待ち時間 -4%") },
  magnet: { icon: "🧲", max: 10, name: tx("자석", "Magnet", "磁石"), desc: tx("획득 범위 +20%", "Pickup range +20%", "回収範囲 +20%") },
  heal: { icon: "💊", max: Infinity, name: tx("응급 치료", "First Aid", "応急手当"), desc: tx("체력 40% 회복", "Restore 40% HP", "HPを40%回復") },
};

// ====================================================================================================
// 3. 레벨별 효과 텍스트 EFX / STAR / OTHER (Lv.20 효과·다단 콤보·진화 선택지 설명)
// (원본 App.jsx 898~999줄)
// ====================================================================================================
const EFX = {
  dmg: tx("피해량 증가", "More damage", "ダメージ増加"),
  bigdmg: tx("특별 강화: 피해량 대폭 증가", "Special: big damage boost", "特別強化：ダメージ大幅アップ"),
  reach: tx("찌르기 길이 증가", "Longer thrusts", "突きが長くなる"),
  sdir: tx("연속 찌르기 +1 (같은 방향으로 한 번 더)", "+1 chained thrust in the same direction", "連続突き+1（同じ方向へもう一突き）"),
  tbCleave: tx("3타 크로스 슬래시: 양검이 X자로 교차하며 베기 (황금빛)", "Hit 3 Cross Slash: both swords cross in an X (gold)", "3撃目クロススラッシュ：双剣がX字に交差（黄金）"),
  tbRange: tx("사정거리 증가 (+25px)", "Range +25px", "射程+25px"),
  tbSpin: tx("4타 스핀 슬래시: 사정거리만큼 360도 회전 베기", "Hit 4 Spin Slash: a 360 degree sweep", "4撃目スピンスラッシュ：360度回転斬り"),
  tbStun: tx("3타 크로스 슬래시 적중 시 기절", "Cross Slash stuns", "クロススラッシュで気絶"),
  tbDouble: tx("5타 더블 슬래시: X자 교차 2×2 = 4연타 (붉은 참격)", "Hit 5 Double Slash: 2x2 = 4 hits (red)", "5撃目ダブルスラッシュ：2×2=4連撃（赤）"),
  tbDouble2: tx("더블 슬래시 교차 +1회 (2×3 = 6연타)", "Double Slash +1 cross (2x3 = 6 hits)", "ダブルスラッシュ交差+1回（6連撃）"),
  tbThrust: tx("6타 추진: 100px 대쉬 찌르기 (0.2초 무적, 관통·강한 넉백)", "Hit 6 Thrust: 100px dash (0.2s invulnerable, pierce, big knockback)", "6撃目突進：100pxダッシュ突き（0.2秒無敵・貫通）"),
  tbFinal: tx("최종 각성: 공격 속도 2배 (콤보 모션·재정비 대기 모두 2배 빠르게)", "Final: attack speed x2 (combo motion and regroup)", "最終覚醒：攻撃速度2倍（コンボ・再整備とも）"),
  arrows: tx("화살 +1", "+1 arrow", "矢+1"),
  bullets: tx("탄알 +1", "+1 bullet", "弾+1"),
  homing: tx("유도탄 추가 (화살마다 다른 적을 노림)", "Homing (each arrow picks a different foe)", "誘導弾（矢ごとに別の敵を狙う）"),
  head: tx("2% 확률 헤드샷(일반 몬스터 즉사, 엘리트·중간 보스·진 보스는 3배 피해)", "2% headshot: instant kill on normal foes, 3x damage vs elites and bosses", "2%でヘッドショット（通常敵は即死、エリート・ボスは3倍ダメージ）"),
  swordFinal: tx("최종: 레이피어로 변신 — 마구 찌르기 (궁극기: 황금 레이피어 난무)", "Final: becomes a rapier — flurry of thrusts (Ult: golden rapier flurry)", "最終：レイピアに変身、連続突き（必殺技：黄金レイピア乱舞）"),
  bowFinal: tx("최종: 화살 2배 (궁극기: 5초간 폭발 화살비 + 황금 유도 화살 일제 사격)", "Final: double arrows (Ult: 5s explosive arrow rain + golden homing volley)", "最終：矢が2倍（必殺技：3秒間の爆発矢の雨）"),
  gunFinal: tx("최종: 관통 게틀링건 (궁극기: 양손 게틀링으로 회전하며 폭발탄 난사)", "Final: piercing Gatling (Ult: spin with dual Gatlings firing explosive rounds)", "最終：貫通ガトリング（必殺技：二丁ガトリングで回転しながら爆発弾乱射）"),
  ice: tx("최종 선택: 얼음창 (맞은 적 슬로우)", "Final pick: Ice lance (slows foes)", "最終選択：氷の槍（命中した敵を鈍足化）"),
  flame: tx("최종 선택: 불꽃창 (착화, 지속 화상 피해)", "Final pick: Flame lance (ignites foes)", "最終選択：炎の槍（着火し継続ダメージ）"),
  bombMine: tx("최종 선택: 당근 소이 지뢰 — 이동 경로에 붉은 화염 지뢰를 최대 30개 매설한다. 10초 안에 밟지 않으면 소멸. 적 접근 시 폭발하여 주변 적 탄환을 지우고 3초간 화상 지속 피해를 입힌다.", "Final pick: Carrot Incendiary Mines — lays up to 30 red fire mines that vanish after 10s; they explode when foes approach, erase nearby enemy bullets and burn foes for 3s.", "最終選択：ニンジン焼夷地雷—移動経路に赤い火炎地雷を最大30個埋設。10秒踏まれないと消滅。敵が近づくと爆発し、周囲の敵弾を消して3秒間火傷。"),
  bombNuke: tx("최종 선택: 초대형 전술 당근 — 탐색 500px 안에서 보스 → 엘리트 → 밀집 지점 순으로 조준해 전술 당근 미사일을 수직 낙하. 반경 147px 대폭발(피해 650%) 후 2.5초간 화염 장판(0.25초마다 피해 40%)을 남긴다.", "Final pick: Mega Tactical Carrot — within 500px it targets boss → elite → densest cluster and drops a tactical carrot missile: 147px blast (650% dmg) plus a 2.5s fire field (40% dmg every 0.25s).", "最終選択：超大型戦術ニンジン—探索500px内でボス→エリート→密集地の順に狙い、ミサイルを垂直落下。半径147pxの大爆発（ダメージ650%）後、2.5秒の火炎フィールド（0.25秒ごとに40%）を残す。"),
  bombAegis: tx("최종 선택: 당근 이지스 포드 — 탐색 480px 안에서 1.5초마다 양옆 포드(각 6발)로 유도 미사일 12발 발사. 서로 다른 적을 추적(350px 안 보스는 전탄 락온), 발당 피해 60%, 반경 65px 폭발", "Final pick: Carrot Aegis Pod — every 1.5s fires 12 homing missiles (6 per pod) at foes within 480px, each tracking a different foe (all lock a boss within 350px); 60% dmg each, 65px blast", "最終選択：ニンジンイージスポッド—探索480px内で1.5秒ごとに両側ポッド（各6発）から誘導ミサイル12発、別々の敵を追尾（350px内のボスには全弾ロック）、1発ごと60%ダメージ、半径65px爆発"),
  count: tx("톱날 +1", "+1 saw", "ノコ+1"),
  range: tx("범위 증가", "Bigger reach", "範囲拡大"),
  sparks: tx("불꽃 방출", "Sparks fly", "火花が散る"),
  strikes: tx("낙뢰 +1", "+1 strike", "落雷+1"),
  chain: tx("번개 연쇄 증가", "More chain lightning", "雷の連鎖アップ"),
  fieldRange: tx("자기장 범위 증가", "Bigger field", "磁場が広がる"),
  fieldSlow: tx("둔화 효과 강화", "Stronger slow", "鈍足効果アップ"),
  fieldTick: tx("자기장 안의 적에게 지속 피해", "Foes inside take damage", "磁場内の敵に継続ダメージ"),
  stun: tx("최종 선택: 범위 안의 적을 확률로 1초 기절", "Final pick: foes inside may be stunned for 1s", "最終選択：範囲内の敵を確率で1秒スタン"),
  slowPlus: tx("최종 선택: 슬로우 대폭 강화", "Final pick: much stronger slow", "最終選択：スロー大幅強化"),
  thunderZone: tx("최종 선택: 뇌전의 감전 지대 — 0.5초마다 무작위 적 1곳에 푸른 벼락을 연발로 내리꽂아 반경 76px 감전 장판을 남긴다. 장판은 이동속도 50% 감소, 주기적 경직.", "Final pick: Shock Zone — a blue bolt every 0.5s on a random foe leaves a 76px shock field (50% slow, periodic stagger).", "最終選択：雷電の感電地帯—0.5秒ごとにランダムな敵1か所へ青い雷を連発し、半径76pxの感電フィールドを残す（移動50%減、定期硬直）。"),
  thunderGiant: tx("최종 선택: 천벌의 거대 뇌격 — 가장 강한 적(보스 우선) 머리 위에 굵은 황금 벼락을 내리꽂아 반경 211px 광역을 강타한다.", "Final pick: Heaven's Wrath — a thick golden bolt on the strongest foe (boss first) smashes a 211px area.", "最終選択：天罰の巨大雷撃—最強の敵（ボス優先）の頭上に太い黄金の雷を落とし、半径211pxを強打する。"),
  thunderCloud: tx("최종 선택: 뇌운 펫 — 머리 위 먹구름이 초근접 호위. 우선순위: ① 77px 안으로 다가온 적 탄환 요격·소멸 ② 가장 가까운 보스 ③ 가장 가까운 일반 몬스터(154px), 0.127초마다 강력한 벼락.", "Final pick: Thunder Cloud pet — a close-guard cloud overhead. Priority: 1) intercept enemy bullets within 77px 2) nearest boss 3) nearest mob (154px), a strong bolt every 0.127s.", "最終選択：雷雲ペット—頭上の黒雲が至近距離を護衛。優先順位：①77px以内の敵弾を迎撃・消滅 ②最も近いボス ③最も近い雑魚（154px）、0.127秒ごとに強力な雷。"),
  sawPlasma: tx("최종 선택: 기가 플라즈마 실드 — 푸른 톱날 8개가 반경 110px을 초고속 공전, 0.15초 다단히트, 적 탄환 파괴 (톱날 데미지는 절반)", "Final pick: Giga Plasma Shield — 8 blue saws orbit at 110px, 0.15s hits, destroy enemy bullets (half saw damage)", "最終選択：ギガプラズマシールド—青い刃8枚が高速公転、0.15秒連続ヒット、敵弾を破壊（刃のダメージは半分）"),
  sawDim: tx("최종 선택: 차원 절단기 — 보라색 거대 톱날 5개, 1.25초마다 반경 240px까지 팽창·수축, 맞은 적 50% 감속", "Final pick: Dimension Cutter — 5 big purple saws, orbit expands to 240px every 1.25s, hit foes 50% slower", "最終選択：次元切断機—紫の巨大ノコ5枚、1.25秒ごとに半径240pxまで膨張・収縮、命中した敵を50%減速"),
  sawTwin: tx("최종 선택: 트윈 기어 분쇄기 — 시계 방향 3개, 반시계 방향 3개의 중장갑 톱날이 역회전하며 닿는 적을 튕겨내지 않고 묵직하게 갈아버린다. (역회전 톱날 공격력 +20%)", "Final pick: Twin Gear Crusher — 3 clockwise + 3 counter-clockwise heavy saws grind foes without knockback. (+20% damage)", "最終選択：ツインギア粉砕機—時計回り3枚＋反時計回り3枚の重装ノコが逆回転して削る。（攻撃力+20%）"),
  chakPong: tx("최종 선택: 무한 핑퐁 차크람 — 1.5초마다 차크람 1개가 초고속 직선 비행하며 3초간 적들 사이와 화면 테두리를 당구공처럼 무한 핑퐁 도탄한다.", "Final pick: Infinite Pong Chakram — one chakram every 1.5s ricochets between foes and screen edges for 3s.", "最終選択：無限ピンポンチャクラム—1.5秒ごとに1枚が超高速で飛び、3秒間敵と画面端の間を跳ね回る。"),
  chakHole: tx("최종 선택: 블랙홀 차크람 — 거대 중력 차크람이 느리게 날아가며 점점 커지고, 최대 크기가 되면 2초 뒤 대폭발한다. 범위 안 적은 30% 감속되며 중심으로 빨려 든다.", "Final pick: Black Hole Chakram — a slow chakram grows as it flies, then explodes 2s after reaching full size. Foes inside are 30% slower and sucked in.", "最終選択：ブラックホールチャクラム—ゆっくり飛びながら巨大化し、最大サイズから2秒後に大爆発。範囲内の敵は30%減速し中心へ吸い込まれる。"),
  chakLight: tx("최종 선택: 체인 라이트닝 차크람 — 전격 차크람 3개를 부채꼴 방사형으로 왕복 투척하여, 차크람 사이를 잇는 삼각형 고압 전류 그물로 적들을 연쇄 감전시킨다.", "Final pick: Chain Lightning Chakram — 3 shock chakrams fan out and return, linked by a triangular high-voltage web that chain-shocks foes.", "最終選択：チェーンライトニングチャクラム—電撃チャクラム3枚を扇状に往復投擲し、三角形の高圧電流網で敵を連鎖感電させる。"),
  beeHornet: tx("최종 선택: 살인말벌 군단 — 말벌 12마리가 적(보스 우선)에게 달라붙어 2.2초간 0.18초 간격 연타 후 폭발, 반경 85px 적에게 점성 독액(2.5초 이동 -25%, 받는 피해 +10%). 1.0초 뒤 재소환.", "Final pick: Killer Hornet Legion — 12 hornets cling to foes (boss first) for 2.2s of 0.18s hits, then burst: 85px sticky venom (-25% speed, +10% damage taken, 2.5s). Respawn after 1.0s.", "最終選択：キラーホーネット軍団—12匹が敵（ボス優先）に張り付き2.2秒間0.18秒間隔で連打後に爆発、半径85pxに粘着毒（2.5秒間 移動-25%・被ダメ+10%）。1.0秒後に再召喚。"),
  fieldWeak: tx("최종 선택: 약점 노출 지대 (반경 180px) — 범위 내 적 이동 20% 감소, 범위 내의 적에게 가하는 피해 +20% 상승, 1초마다 전기 스파크 2회", "Final pick: Weak Point Zone (180px radius) — foes inside 20% slower, +20% damage dealt to them, 2 sparks per second", "最終選択：弱点露出地帯（半径180px）—範囲内の敵 移動20%減、範囲内の敵への与ダメージ+20%、1秒ごとに電気スパーク2回"),
  fieldFrost: tx("최종 선택: 절대영도 오라 (반경 170px) — 80% 감속(모든 장판 중 최강), 2초 머물면 1.5초 빙결, 처치 시 얼음 파편 4방향", "Final pick: Absolute Zero Aura (170px radius) — 80% slow (strongest field), freeze after 2s for 1.5s, ice shards on kill", "最終選択：絶対零度オーラ（半径170px）—80%減速（最強）、2秒留まると1.5秒凍結、撃破時に氷の破片4方向"),
  fieldTime: tx("최종 선택: 시간 왜곡 필드 (반경 190px) — 필드 안 적 이동속도 20% 감소, 필드 안 적 탄환 50% 감속, 내 무기 재사용 대기 -10%(공격속도 약 +11%). 자체 피해는 일반 필드의 20%(유틸 전용)", "Final pick: Time Warp Field (190px radius) — foes inside move 20% slower, enemy bullets inside 50% slower, my weapon cooldowns -10% (~+11% attack speed). Own damage is 20% of a normal field (utility zone)", "最終選択：時間歪曲フィールド（半径190px）—内側の敵の移動-20%、敵弾-50%、自分の武器クールダウン-10%（攻撃速度約+11%）。自身のダメージは通常フィールドの20%（ユーティリティ専用）"),
  fireTornado: tx("최종 선택: 불사조의 화염 회오리 — 2.2초마다 플레이어 위치에서 화염 회오리 2개가 생성되어 서서히 바깥으로 이동하며 커진다. 범위 안 적은 이동속도 30% 감소, 잡몹은 아주 약하게 끌려온다.", "Final pick: Phoenix Firestorm — every 2.2s two fire tornadoes spawn at you, drift outward and grow. Foes inside are 30% slower; mobs are weakly pulled.", "最終選択：不死鳥の火炎旋風—2.2秒ごとにプレイヤー位置から火炎旋風2つが発生し外へ移動しながら拡大。範囲内の敵は移動30%減、雑魚は弱く引き寄せられる。"),
  fireMeteor: tx("최종 선택: 메테오 스트라이크 — 0.8초마다 밀집 지점(보스 우선)에 메테오 1발, 반경 70px 폭발(넉백 없음)로 적 이동속도 30% 감소 + 60px 용암 장판 3초", "Final pick: Meteor Strike — a meteor every 0.8s on dense spots (boss first), 70px blast with no knockback, foes 30% slower + 60px lava pool for 3s", "最終選択：メテオストライク—0.8秒ごとに密集地点（ボス優先）へメテオ1発、半径70pxの爆発（ノックバックなし）で敵30%減速＋60pxの溶岩フィールド3秒"),
  fireBurst: tx("최종 선택: 폭렬 화염탄 — 0.55초마다 마그마탄 1발(피해 절반), 명중 시 반경 70px 폭발(넉백 없음) + 불장판, 최대 4번 연쇄 도탄", "Final pick: Blast Magma — 1 magma shot per 0.55s (half damage), 70px blasts (no knockback) and fire, up to 4 bounces", "最終選択：爆裂火炎弾—0.55秒ごとにマグマ弾1発（ダメージ半減）、命中で半径70pxの爆発（ノックバックなし）＋炎フィールド、最大4回連鎖跳弾"),
  fireSteps: tx("최종: 토끼가 걷는 자리마다 불 발자국이 남음 (2.5초)", "Final: the rabbit leaves flaming footprints (2.5s)", "最終：歩いた場所に炎の足跡（2.5秒）"),
  rangSplit: tx("최종 선택: 분열 — 맞히면 약한 차크람 2개로 갈라짐", "Final pick: split — on hit, 2 weaker chakrams", "最終選択：分裂—命中で弱いチャクラム2枚に"),
  beeSpeed: tx("최종: 이동속도 3배의 자폭벌", "Final: 3× speed kamikaze bees", "最終：移動3倍の自爆バチ"),
  beeAcid: tx("최종 선택: 염산충 — 돌진·자폭, 직격·장판 피해 1.5배, 반경 40px 염산 장판 2초, 1.0초 뒤 재소환", "Final pick: Acid bug — suicide dash, 1.5x damage, 40px acid pool for 2s, respawns after 1.0s", "最終選択：酸虫—突進して自爆、ダメージ1.5倍、半径40pxの酸だまり2秒、1.0秒後に再召喚"),
  beeBlast: tx("최종 선택: 폭파충 — 돌진·자폭, 반경 80px 폭발+강한 넉백, 1.0초 뒤 재소환", "Final pick: Blast bug — suicide dash, 80px explosion with strong knockback, respawns after 1.0s", "最終選択：爆破虫—突進して自爆、半径80pxの爆発＋強いノックバック、1.0秒後に再召喚"),
  longinus: tx("최종 선택: 롱기누스의 창 — 예비 반동 후 음속을 돌파하며 날렵한 붉은 창이 초고속으로 직선 발사되어 모든 적을 관통하고, 보스에게 박혀 큰 넉백과 추가 피해를 준다.", "Final pick: Spear of Longinus — after a wind-up, a sleek red spear breaks the sound barrier, pierces every foe and sticks into bosses with heavy knockback.", "最終選択：ロンギヌスの槍—予備動作の後、音速を超えて鋭い赤い槍が直進し全ての敵を貫通、ボスには突き刺さり強いノックバックと追加ダメージ。"),
  drill: tx("최종 선택: 기간틱 드릴 — 1초마다 느리지만 거대한 드릴 1발. 일반 적은 꿰뚫고, 골렘·보스에게 박혀 0.025초마다 다단히트하며 틱마다 피해가 +8%씩 누적 증폭된다.", "Final pick: Gigantic Drill — one big slow drill per second. Pierces normal foes; sticks into golems/bosses and hits every 0.025s, each tick +8% stronger.", "最終選択：ギガンティックドリル—1秒ごとに遅いが巨大なドリル1発。通常の敵は貫通し、ゴーレム・ボスには刺さって0.025秒ごとに多段ヒット、ティックごとに+8%ずつ増幅。"),
  sawPurge: tx("최종 선택: 회전속도 -20%, 닿은 적 탄환 삭제", "Final pick: spin -20%, saws delete enemy bullets", "最終選択：回転速度-20%、敵の弾を消す"),
  sawFast: tx("최종 선택: 회전속도 ×1.2 + 넉백", "Final pick: spin ×1.2 + knockback", "最終選択：回転速度×1.2＋ノックバック"),
  fieldSteal: tx("최종: 자기장 안의 적에게서 약간의 흡혈", "Final: slight lifesteal from foes in the field", "最終：磁場内の敵から少し吸血"),
  knock: tx("최종 선택: 톱날이 적을 밀쳐냄", "Final pick: saws knock foes back", "最終選択：ノコが敵を弾き飛ばす"),
  pulse: tx("최종 선택: 톱날 회전 범위가 커졌다 작아졌다 함", "Final pick: saw orbit pulses wide and narrow", "最終選択：ノコの回転範囲が伸び縮みする"),
  wide: tx("최종 선택: 화염 범위 대폭 확대", "Final pick: much wider flames", "最終選択：炎の範囲を大幅拡大"),
  purge: tx("최종 선택: 불길이 적의 탄환을 삭제", "Final pick: flames erase enemy bullets", "最終選択：炎が敵の弾を消す"),
  rangSlow: tx("최종 선택: 맞은 적을 둔화", "Final pick: hits slow foes", "最終選択：当てた敵を鈍足化"),
  rangPierce: tx("최종 선택: 관통", "Final pick: pierces foes", "最終選択：貫通"),
  acid: tx("최종: 이동속도 3배, 염산을 뿌리는 자폭벌", "Final: 3× speed kamikaze bees spray acid", "最終：移動3倍、酸を撒く自爆バチ"),
  dir: tx("창 +2발 (몬스터 방향으로 방사형 동시 발사)", "+2 lances (radial volley toward foes)", "槍+2本（敵の方向へ放射状に同時発射）"),
  size: tx("창이 커짐", "Bigger lances", "槍が大きくなる"),
  twin: tx("쌍창 발사", "Twin lances", "二本同時発射"),
  rangs: tx("부메랑 +1", "+1 boomerang", "ブーメラン+1"),
  rangBig: tx("부메랑이 커짐", "Bigger boomerangs", "ブーメランが大きくなる"),
  rangFinal: tx("최종: 차크람으로 변신, 사거리·피해 증가", "Final: becomes a chakram, longer range, more damage", "最終：射程アップ、少し小さく、ダメージ増"),
  bombs: tx("당근 폭탄 +1", "+1 carrot bomb", "ニンジン爆弾+1"),
  bombBig: tx("폭발 범위 증가", "Bigger blast", "爆発範囲アップ"),
  cluster: tx("최종: 폭발 후 연쇄 소폭발", "Final: cluster mini-blasts", "最終：連鎖小爆発"),
  pools: tx("화염병 +1", "+1 molotov", "火炎瓶+1"),
  poolBig: tx("불꽃 범위 증가", "Bigger flames", "炎の範囲アップ"),
  burnHot: tx("더 뜨거운 불꽃(피해 증가)", "Hotter flames (more damage)", "より熱い炎（ダメージ増）"),
  bees: tx("꿀벌 +1", "+1 bee", "ハチ+1"),
  droneT: tx("추적 드론 +1기", "+1 chasing drone", "追跡ドローン+1機"),
  droneO: tx("회전 드론 +1기", "+1 orbiting drone", "周回ドローン+1機"),
  drone3: tx("드론 1기당 3발 부채꼴 사격", "3-shot fan per drone", "1機あたり3発扇状射撃"),
  drone5: tx("드론 1기당 5발 부채꼴 사격", "5-shot fan per drone", "1機あたり5発扇状射撃"),
  droneAegis: tx("최종 선택: 아이기스 스파크 — 회전 드론은 반경 50px 분홍 자기장으로 적 탄환을 소거(드론당 1.0초 쿨)하며 5발 방사(22.0) 유지, 추적 드론은 0.75초마다 최대 3마리에게 전격(75.0)+주변 2마리 연쇄(45.0), 0.5초간 −30% 감전 둔화. 슬로우 시너지 +25%", "Final pick: Aegis Spark — orbiting drones erase enemy bullets inside a 50px pink field (1.0s each) and keep the 5-shot fan (22.0); chasing drones zap up to 3 foes every 0.75s (75.0) with 2 chains (45.0) and a 0.5s −30% shock slow. Slow synergy +25%", "最終選択：イージススパーク — 周回機は半径50pxのピンク磁場で敵弾を消去（機ごと1.0秒）、5発扇状(22.0)は維持。追跡機は0.75秒ごとに最大3体へ電撃(75.0)＋連鎖2体(45.0)、0.5秒−30%感電鈍足。スローシナジー+25%"),
  dronePrism: tx("최종 선택: 프리즘 레이저 매트릭스 — 회전 드론은 1.2초 ON / 1.8초 OFF로 맵 끝까지 관통하는 직선 레이저(0.2초마다 42.0), 추적 드론은 0.85초마다 5연발 관통 레이저(최대 3마리, 발당 72.0). 슬로우 시너지 +25%", "Final pick: Prism Laser Matrix — orbiting drones fire map-length piercing lasers 1.2s ON / 1.8s OFF (42.0 every 0.2s); chasing drones fire 5-bolt piercing lasers every 0.85s (up to 3 foes, 72.0 each). Slow synergy +25%", "最終選択：プリズムレーザーマトリクス — 周回機は1.2秒ON/1.8秒OFFのマップ端まで貫通する直線レーザー（0.2秒ごと42.0）、追跡機は0.85秒ごとに5連発貫通レーザー（最大3体、1発72.0）。スローシナジー+25%"),
  droneInferno: tx("최종 선택: 플라즈마 인페르노 — 회전 드론은 1.5초 ON / 1.5초 OFF 부채꼴(130px·45°) 화염(0.25초마다 48.0 + 화상 2초 0.5초마다 35.0), 추적 드론은 0.8초마다 3발 폭발탄(직격 58.0 + 반경 55px 광역 35.0). 슬로우 시너지 +25%", "Final pick: Plasma Inferno — orbiting drones breathe a 130px/45° flame 1.5s ON / 1.5s OFF (48.0 every 0.25s + burn 35.0 every 0.5s for 2s); chasing drones fire 3 explosive shots every 0.8s (58.0 direct + 35.0 in 55px). Slow synergy +25%", "最終選択：プラズマインフェルノ — 周回機は1.5秒ON/1.5秒OFFの扇状火炎（130px・45°、0.25秒ごと48.0＋火傷2秒間0.5秒ごと35.0）、追跡機は0.8秒ごとに3発爆発弾（直撃58.0＋半径55pxに35.0）。スローシナジー+25%"),
  beeFast: tx("벌이 더 빠르고 강해짐", "Faster, stronger bees", "ハチが速く強くなる"),
};
const STAR = { sword: { step: "sdir", ten: "reach", fin: "swordFinal" }, bow: { step: "arrows", ten: "homing", fin: "bowFinal" }, blaster: { step: "bullets", ten: "head", fin: "gunFinal" } };
const OTHER = {
  blade: { every: "count", ten: ["sparks", "range"], fin: [], choice: ["sawPlasma", "sawDim", "sawTwin"] },
  bolt: { every: "strikes", ten: ["chain"], fin: [], choice: ["thunderZone", "thunderGiant", "thunderCloud"] },
  field: { every: "fieldRange", alt: "fieldSlow", ten: ["fieldTick"], fin: [], choice: ["fieldWeak", "fieldFrost", "fieldTime"] },
  lance: { every: "size", ten: ["dir"], fin: ["dir"], choice: ["longinus", "drill"] },
  boomerang: { every: "rangs", ten: ["rangBig"], fin: ["rangFinal"], choice: ["chakPong", "chakHole", "chakLight"] },
  bomb: { every: "bombs", alt: "bombBig", ten: ["bombBig"], fin: [], choice: ["bombMine", "bombNuke", "bombAegis"] },
  fire: { every: "pools", alt: "poolBig", ten: ["burnHot"], fin: [], choice: ["fireTornado", "fireMeteor", "fireBurst"] },
  drone: { every: null, ten: [], fin: [], choice: ["droneAegis", "dronePrism", "droneInferno"] },
  bee: { every: "bees", alt: "beeFast", ten: ["beeFast"], fin: [], choice: ["beeAcid", "beeBlast", "beeHornet"] },
};

// ====================================================================================================
// 4. 레벨업 카드 효과 코드 upCodes (레벨 → 효과 키 매핑)
// (원본 App.jsx 1001~1020줄)
// ====================================================================================================
function upCodes(id, lv, pick) {
  const out = [];
  if (id === "twinblade") return ({ 4: ["tbCleave"], 7: ["tbRange"], 10: ["tbSpin"], 12: ["tbRange"], 13: ["tbStun"], 16: ["tbDouble"], 18: ["tbDouble2"], 19: ["tbThrust"], 20: ["tbFinal"] })[lv] ?? ["dmg"];
  if (id === "drone") { if (lv === 20) return pick ? [pick] : ["dmg"]; if ([4, 7, 14, 19].includes(lv)) out.push("droneO"); if ([11, 17].includes(lv)) out.push("droneT"); if (lv === 8) out.push("drone3"); if (lv === 16) out.push("drone5"); return out.length ? out : ["dmg"]; }
  if (STAR[id]) {
    const c = STAR[id];
    if (lv === 20) return [c.fin];
    if (lv === 10) return [c.ten, "dmg"];
    if (lv % 3 === 0) out.push(c.step);
  } else {
    const c = OTHER[id];
    const noCommon = lv === 20 && (id === "lance" || id === "bolt" || id === "field" || id === "blade" || id === "bomb" || id === "fire" || id === "boomerang"); // 최종 선택 설명에는 고유 문구만 (Lv.20은 실제 개수가 늘지 않으므로 톱날/당근폭탄 +1 표기 삭제)
    if (lv % 4 === 0 && !noCommon) out.push(c.every);
    else if (c.alt && lv % 4 === 2) out.push(c.alt);
    if (lv === 10) out.push(...c.ten);
    if (lv === 20) { if (!noCommon) out.push(...c.fin); if (pick) out.push(pick); }
  }
  if (lv === 5 || lv === 15) out.push("bigdmg");
  return out.length ? [...new Set(out)] : ["dmg"];
}

// ====================================================================================================
// 5. 레벨별 성장 데이터 — tier / WCOL / bigMul / lerpLv / 사거리표 / P[id](lv) (무기별 dmg·cd·R·관통·유도·콤보 등)
// (원본 App.jsx 1022~1061줄)
// ====================================================================================================
const tier = (lv) => (lv >= 20 ? 3 : lv >= 10 ? 2 : lv >= 5 ? 1 : 0);
const WCOL = {
  blaster: ["#fff3b0", "#ffd24a", "#ff8a3d", "#ff4fd8"],
  sword: ["#ffffff", "#9be7ff", "#7aa8ff", "#ffcf4a"],
  bow: ["#f1e2b8", "#8fd3ff", "#ffb347", "#ff5a36"],
  blade: ["#e6ebff", "#9be7ff", "#ffd24a", "#ff6a3d"],
  bolt: ["#fff27a", "#9be7ff", "#c58bff", "#ff6adf"],
  field: ["#7fe3ff", "#6fb8ff", "#b58bff", "#ff6aa8"],
  lance: ["#7fe3ff", "#7fffd4", "#ffd24a", "#ff7ad9"],
  boomerang: ["#ffe08a", "#ffb347", "#ff7a3d", "#ff4f8a"],
  bomb: ["#ffb347", "#ff8a3d", "#ff5a36", "#ff2d6a"],
  fire: ["#ffb347", "#ff8a1f", "#ff5a1f", "#c06bff"],
  bee: ["#ffe14d", "#ffd24a", "#ffb300", "#ff8f1f"],
  drone: ["#ff6fd8", "#ff6fd8", "#ff6fd8", "#ff6fd8"],
  twinblade: ["#ffc94a", "#ffc94a", "#ffae2e", "#ff8a1f"],
  valkyrie: ["#ffb347", "#ffb347", "#ff8a3d", "#ff5a36"], cheonwoo: ["#fff6c8", "#fff6c8", "#ffe96b", "#ffe96b"], stormbreaker: ["#9be7ff", "#9be7ff", "#c58bff", "#c58bff"], karma: ["#e5e4e2", "#e5e4e2", "#e5e4e2", "#e5e4e2"],
};
const wcol = (id, lv) => WCOL[id][tier(lv)];
const bigMul = (lv) => 1 + (lv >= 5 ? 0.3 : 0) + (lv >= 15 ? 0.3 : 0);
const AUXD = 0.5; // 보조 무기는 기본 무기보다 약하게
const lerpLv = (a, b, lv) => a + (b - a) * (Math.min(20, Math.max(1, lv)) - 1) / 19; // Lv.1 → Lv.20 선형 보간
const R_GUN = [290, 370, 450, 520], R_BOW = [310, 390, 475, 550], R_SWORD = [110, 165, 220, 280]; // 기본Lv.1 / 기본Lv.20 / 신화 / 초월 폼 사거리(px)
const BOW_KNOCK = 60; // 활 계열 기본 넉백(아주 약간)
const szm = (s) => 1 + (s.sizeUp || 0); // 거대화 당근 공격 크기 배율
const P = {
  twinblade: (lv) => { const dn = [2, 3, 5, 6, 8, 9, 11, 14, 15, 17].filter((l) => lv >= l).length, steps = [1, 2]; if (lv >= 4) steps.push(3); if (lv >= 10) steps.push(4); if (lv >= 16) steps.push(5); if (lv >= 19) steps.push(6); return { cd: lerpLv(1.0, 0.45, lv), dmg: 9 * (1 + 0.22 * dn), R: lv >= 12 ? 150 : lv >= 7 ? 125 : 100, S: 0.7, steps, rep: lv >= 18 ? 3 : 2, stun: lv >= 13, auto: true, asp: lv >= 20 ? 2 : 1, mul: [0, 1, 1, 2.2, 0.55, 1.2, 2.4], kn: [0, 60, 60, 150, 110, 70, 260] }; },
  blaster: (lv) => ({ shots: lv >= 20 ? 1 : 1 + Math.floor(lv / 3), cd: lv >= 20 ? 0.07 : 0.6, dmg: (10 + lv * 2.6) * bigMul(lv) * (lv >= 20 ? 0.058 : 1.4), head: lv >= 10 ? 0.02 : 0, gatling: lv >= 20, pierce: lv >= 20 ? 4 : lv >= 10 ? 3 : 2, rng: lerpLv(290, 370, lv) }),
  sword: (lv) => { const hits = lv >= 20 ? 10 : 1 + Math.floor(lv / 3), gap = lv >= 20 ? 0.06 : 0.08; return { hits, gap, arc: 0.7, len: lerpLv(110, 165, lv), cd: (lv >= 20 ? 1.2 : 0.9) + (hits - 1) * gap + 0.3, dmg: (16 + lv * 5) * bigMul(lv) * (lv >= 20 ? 0.8 : 1.15), knock: lv >= 20 ? 230 : 110, trident: lv >= 20 }; },
  bow: (lv) => ({ shots: (1 + Math.floor(lv / 3)) * (lv >= 20 ? 2 : 1), cd: 0.85, dmg: (12 + lv * 3.5) * bigMul(lv) * (lv >= 20 ? 1 : 0.35), pierce: lv >= 20 ? 2 : 1, rng: lerpLv(310, 390, lv), homing: lv >= 10, final: lv >= 20 }),
  blade: (lv, pk) => { const pl = lv >= 20 && pk === "sawPlasma", di = lv >= 20 && pk === "sawDim", tw = lv >= 20 && pk === "sawTwin"; return { plasma: pl, dim: di, twin: tw, chain: false, n: tw ? 6 : pl ? 8 : di ? 5 : 2 + Math.floor(lv / 4), R: pl ? 110 : di ? 100 : tw ? 125 : (52 + Math.floor(lv / 10) * 14) * 1.5, dmg: (8 + lv * 3) * bigMul(lv) * AUXD * (pl ? 0.4 : di ? 1.6 : tw ? 3.06 : 1), sparks: lv >= 10, spinK: pl ? 2.4 : di ? 1.5 : 1 }; },
  bolt: (lv, pk) => { const zn = lv >= 20 && pk === "thunderZone", gi = lv >= 20 && pk === "thunderGiant", cl = lv >= 20 && pk === "thunderCloud", base = (20 + lv * 6) * bigMul(lv) * AUXD; return { n: 1 + Math.floor(lv / 4), cd: zn ? 0.5 : gi ? 2.2 : 1.7, base, dmg: base, chain: lv >= 20 ? 4 : lv >= 10 ? 2 : 0, zn, gi, cl, fin: zn || gi || cl, zeus: false, storm: false }; },
  field: (lv, pk) => { const w = lv >= 20 && pk === "fieldWeak", f = lv >= 20 && pk === "fieldFrost", t = lv >= 20 && pk === "fieldTime"; return { weak: w, frost: f, time: t, R: w ? 180 : f ? 170 : t ? 190 : (62 + lv * 4.5) * 1.5, slowF: w ? 0.8 : f ? 0.2 : t ? 0.8 : Math.max(0.18, 0.72 - lv * 0.028), tick: lv >= 10 ? (5 + lv * 1.8) * bigMul(lv) * AUXD * 0.6 * (t ? 0.2 : 1) : 0, shard: (12 + lv * 2.5) * bigMul(lv) * AUXD * 1.2 * (t ? 0.2 : 1) }; },
  lance: (lv, pk) => ({ lng: lv >= 20 && pk === "longinus", drill: lv >= 20 && pk === "drill", n: lv >= 20 ? (pk === "longinus" ? 1 : 5) : lv >= 10 ? 3 : 1, cd: lv >= 20 && pk === "longinus" ? 3.12 : lv >= 20 && pk === "drill" ? 1.1 : 2.4, dmg: (16 + lv * 5.5) * bigMul(lv) * AUXD * 2.7 * (lv >= 20 && pk === "longinus" ? 4.4 : 1), r: lv >= 20 && pk === "longinus" ? 3 : (8 + Math.floor(lv / 4) * 1.5) * 0.3, back: lv >= 10, sides: lv >= 20, twin: lv >= 20 }),
  boomerang: (lv, pk) => { const base = (15 + lv * 4.6) * bigMul(lv) * AUXD, fin = lv >= 20, pp = fin && pk === "chakPong", hh = fin && pk === "chakHole", ll = fin && pk === "chakLight"; return { pp, hh, ll, chak: fin, base, n: ll ? 3 : pp ? 2 : hh ? 1 : 1 + Math.floor(lv / 4), cd: pp ? 1.5 : hh ? 5.4 : ll ? 1.6 : 1.75, range: ll ? 340 : fin ? 470 : 300, dmg: pp ? base * 1.6 : ll ? base * 0.98 : hh ? base * 0.75 : base * (fin ? 1.5 : 1), r: (lv >= 10 ? 7.5 : 5) * (fin ? 0.85 : 1), pierce: false, slow: false }; },
  bomb: (lv, pk) => { const mi = lv >= 20 && pk === "bombMine", tc = lv >= 20 && pk === "bombNuke", ae = lv >= 20 && pk === "bombAegis", fn = mi || tc || ae; return { n: 1 + Math.floor(lv / 4), cd: mi ? 9 : tc ? 2.4 : ae ? 1.5 : lv >= 20 ? 2.9 : 2.1, dmg: (30 + lv * 8) * bigMul(lv) * AUXD * (lv >= 20 && !fn ? 1.4 : 1), R: 50 + Math.floor(lv / 4) * 5 + (lv >= 10 ? 14 : 0), missile: lv >= 20 && !fn, mi, tc, ae, final: fn }; },
  fire: (lv, pk) => { const tor = lv >= 20 && pk === "fireTornado", met = lv >= 20 && pk === "fireMeteor", bur = lv >= 20 && pk === "fireBurst"; return { tor, met, bur, final: tor || met || bur, fd: (30 + lv * 8) * bigMul(lv) * AUXD * 0.8, n: 1 + Math.floor(lv / 4), cd: tor ? 2.2 : met ? 0.8 : bur ? 0.55 : 3.2, R: 36 + lv * 1.5, dur: 3.2 + (lv >= 10 ? 1 : 0), dmg: (7 + lv * 2.4) * bigMul(lv) * (lv >= 10 ? 1.3 : 1) * (lv >= 20 ? 1.15 : 1) * AUXD, steps: false, ice: false }; },
  valkyrie: () => ({}), cheonwoo: () => ({}), stormbreaker: () => ({}), karma: () => ({}),
  drone: (lv, pk) => { const f = lv >= 20, ae = f && pk === "droneAegis", pr = f && pk === "dronePrism", inf = f && pk === "droneInferno"; return { aegis: ae, prism: pr, inferno: inf, T: lv >= 17 ? 4 : lv >= 11 ? 3 : 2, O: (lv >= 4 ? 1 : 0) + (lv >= 7 ? 1 : 0) + (lv >= 14 ? 1 : 0) + (lv >= 19 ? 1 : 0), fan: lv >= 16 ? 5 : lv >= 8 ? 3 : 1, dmg: f ? 22 : (15 + lv * 3) * 0.3, cd: 0.8, pierce: 0, n: (lv >= 17 ? 4 : lv >= 11 ? 3 : 2) + (lv >= 4 ? 1 : 0) + (lv >= 7 ? 1 : 0) + (lv >= 14 ? 1 : 0) + (lv >= 19 ? 1 : 0), pass: f ? 0.25 : 0.15 }; },
  bee: (lv, pk) => { const ac = lv >= 20 && pk === "beeAcid", bl = lv >= 20 && pk === "beeBlast", ho = lv >= 20 && pk === "beeHornet"; return { acid: ac, blast: bl, horn: ho, kami: ac || bl, n: ho ? 12 : 2 + Math.floor(lv / 4), dmg: (8 + lv * 2.8) * bigMul(lv) * AUXD * (lv >= 20 ? 1.5 : 1) * (ac ? 1.5 : 1), speed: ac || bl ? 780 : ho ? 520 : 190 + (lv >= 10 ? 70 : 0), cd: 0.45 }; },
};

// ====================================================================================================
// 6. 궁극기 분류 ULTN / 일시정지 상세 정보 detailLines
// (원본 App.jsx 1062~1107줄)
// ====================================================================================================
const ULTN = tx("궁극기", "Ultimate", "必殺技"), ETCN = tx("기타(화상·분열 등)", "Other (burn, splits…)", "その他");
function detailLines(s, id, lang) { // 일시정지 상세 정보: 무기 업그레이드/능력치 또는 플레이어 스탯
  const T = (a, b, c) => ({ ko: a, en: b, ja: c })[lang], out = [], row = (k, v) => out.push({ k, v }), head = (h) => out.push({ h });
  const hasteMul = Math.pow(0.96, s.passives.haste) * (s.weapons.field >= 20 && s.wpick.field === "fieldTime" ? (s.wmyth && s.wmyth.field ? 0.85 : 0.9) : 1);
  const f1 = (v) => (Math.round(v * 100) / 100).toString();
  if (id !== "player" && s.wmyth && s.wmyth[id] && MYTH[id] && MYTH[id][s.wpick[id]]) { const M0 = MYTH[id][s.wpick[id]]; head(`${M0.icon} ${M0.name[lang]} (MYTHIC)`); out.push({ k: M0.desc[lang], v: "" }); }
  if (id === "player") {
    head(T("플레이어 스탯", "Player stats", "ステータス"));
    row(T("공격력", "Attack power", "攻撃力"), `${Math.round(s.p.atk * 100)}%`);
    row(T("체력", "HP", "HP"), `${Math.ceil(s.p.hp)} / ${s.p.max}`);
    row(T("공격 속도(재사용 단축)", "Attack speed (cooldown cut)", "攻撃速度（待ち時間短縮）"), `-${Math.round((1 - hasteMul) * 100)}%  (Lv.${s.passives.haste})`);
    row(T("이동 속도", "Move speed", "移動速度"), `+${Math.round((1 + 0.06 * s.passives.speed) * (1 + (s.moveUp || 0)) * 100 - 100)}%  (Lv.${s.passives.speed})`);
    row(T("자석 범위", "Magnet range", "磁石範囲"), `+${s.passives.magnet * 20}%  (Lv.${s.passives.magnet})`);
    row(T("치명타 확률 / 피해량", "Crit chance / damage", "会心率 / ダメージ"), `${Math.round(s.critC * 100)}% / ${Math.round(s.critD * 100)}%`);
    row(T("경험치 획득", "XP gain", "経験値"), `${Math.round((s.xpMul + (s.xpBonus || 0)) * 100)}%`);
    row(T("레벨 / 스테이지", "Level / Stage", "レベル / ステージ"), `Lv.${s.level} / ${s.stage}`);
    row(T("처치 수", "Kills", "撃破数"), `${s.kills}`);
    row(T("궁극기 게이지", "Ultimate gauge", "必殺ゲージ"), `${Math.round((s.rage / RAGE_MAX) * 100)}%`);
    row(T("보유 포인트", "Points", "ポイント"), `${s.bank}P`);
    return out;
  }
  const w = WEAPONS[id], lv = s.weapons[id], q = P[id] ? P[id](lv, s.wpick[id]) : {}, st = STAR[id], ot = OTHER[id];
  head(`${w.icon} ${w.name[lang]}  Lv.${lv}${lv >= MAX_WEAPON ? " (MAX)" : ` / ${MAX_WEAPON}`}`);
  row(T("설명", "About", "説明"), w.desc[lang]);
  if (typeof q.cd === "number") row(T("발동 속도(쿨타임)", "Cooldown", "発動間隔"), `${f1(q.cd * hasteMul)}${T("초", "s", "秒")}  (${T("기본", "base", "基本")} ${f1(q.cd)})`);
  if (typeof q.dmg === "number") row(T("공격력(1회)", "Damage per hit", "ダメージ"), `${Math.round(q.dmg * s.p.atk)}`);
  const cnt = q.n ?? q.shots ?? q.arrows; if (typeof cnt === "number" && cnt > 0) row(T("개수/발수", "Count", "数"), `${cnt}`);
  const rng = q.len ?? q.rng ?? q.range ?? q.R; if (typeof rng === "number") row(T("사거리/범위", "Range / radius", "射程・範囲"), `${Math.round(rng)}px`);
  if (q.pierce != null) row(T("관통", "Pierce", "貫通"), q.pierce === true ? "∞" : `${q.pierce}`);
  const share = (s.dmgBy?.[id] ?? 0) / (Object.values(s.dmgBy ?? {}).reduce((a, b) => a + b, 0) || 1);
  row(T("지금까지 피해 비중", "Damage share so far", "ここまでのダメージ割合"), `${(share * 100).toFixed(1)}%`);
  head(T("업그레이드 상태", "Upgrades", "アップグレード"));
  const mark = (ok) => (ok ? "✅" : "🔒"), name = (k) => (EFX[k] ? EFX[k][lang] : null);
  if (st) {
    if (name(st.step)) row(T("레벨업마다", "Each level", "レベル毎"), name(st.step));
    if (name(st.ten)) row(`${mark(lv >= 10)} Lv.10`, name(st.ten));
    if (name(st.fin)) row(`${mark(lv >= 20)} Lv.20`, name(st.fin));
  } else if (ot) {
    if (name(ot.every)) row(T("레벨업마다", "Each level", "レベル毎"), name(ot.every));
    if (ot.alt && name(ot.alt)) row(`${mark(lv >= 5)} Lv.5`, name(ot.alt));
    for (const k of ot.ten ?? []) if (name(k)) row(`${mark(lv >= 10)} Lv.10`, name(k));
    for (const k of ot.fin ?? []) if (name(k)) row(`${mark(lv >= 20)} Lv.20`, name(k));
    if (ot.choice) row(`${mark(lv >= 20 && !!s.wpick[id])} Lv.20`, s.wpick[id] && name(s.wpick[id]) ? name(s.wpick[id]) : T("최종 진화를 선택하지 않았습니다", "No final evolution chosen yet", "最終進化は未選択"));
  }
  return out;
}

// ====================================================================================================
// 7. 진화·신화(MYTH)·카르마 비용 및 시너지 데이터 / costOf
// (원본 App.jsx 1108~1155줄)
// ====================================================================================================
const MAX_WEAPON = 20, MAX_SLOTS = 5, SPECIAL_RATE = 0.18, RAGE_MAX = 100;
const START_PTS = 2, BOSS_PTS = 10, COST_STAR = 2, COST_FINAL = 20, COST_SUB_FINAL = 12; // 레벨업 포인트 / 보스 처치 포인트 / 기본 무기 강화 / 기본 무기 최종 진화
const KARMA_COST = 60, KARMA_PARTS = ["valkyrie", "stormbreaker", "cheonwoo"];
const karmaOk = (s) => (s.stage >= 201 || s.test) && !s.karma && KARMA_PARTS.every((id) => s.weapons[id]);
const MYTH_COST = 45;
const MYTH = {
  lance: {
    longinus: { icon: "🔱", name: tx("진·롱기누스의 창", "True Longinus Lance", "真・ロンギヌスの槍"), desc: tx("신화 각성: 2배 크기의 진홍 포크 창. 투척 전 진홍·청백 전류가 창을 감싸며 떨리고, 2배 속도·데미지 ×10으로 발사되며 보스에게 2배 넉백 (쿨타임 ×1.5)", "Mythic: a 2× crimson fork lance crackling with crimson/cyan lightning while charging; thrown 2× faster for ×10 damage with 2× boss knockback (cooldown ×1.5)", "神話覚醒：2倍サイズの真紅の槍。投擲前に電流が走り、2倍速・ダメージ×10で発射、ボスに2倍ノックバック（CT×1.5）") },
    drill: { icon: "🌀", name: tx("천원돌파 기가드릴", "Heaven-Piercing Giga Drill", "天元突破ギガドリル"), desc: tx("신화 각성: 1.5배 크기의 황금 2단 원뿔 드릴. 정지 상태에서 시동 후 1.5초간 네온 그린 나선 불꽃과 함께 가속, 회전 속도에 비례해 다단히트가 늘고, 타격 후 방향을 유지한 채 화면 밖으로 초고속 관통", "Mythic: a 1.5× golden two-stage cone drill. Revs up from standstill with neon-green spiral flames over 1.5s; hit rate scales with spin, then rockets off-screen in its heading after the strike", "神話覚醒：1.5倍サイズの黄金2段円錐ドリル。停止から始動し1.5秒かけてネオングリーンの螺旋炎と共に加速、回転に比例して多段ヒット増加、命中後は進路を保ち画面外へ超高速貫通") },
  },
  boomerang: {
    chakPong: { icon: "🌀", name: tx("가속 핑퐁 차크람", "Accelerating Ping-Pong Chakram", "加速ピンポンチャクラム"), desc: tx("신화 각성: 쿨 0.9초, 크기 1.26배로 4초간 튕긴다. 기본 부메랑 속도의 55%로 출발해, 몬스터를 관통하거나 벽·장애물에 반사될 때마다 속도가 +2%씩 복리로 상승(상한 기본 부메랑의 220%, 약 70회). 빠를수록 회전이 빨라지고 보라·시안 잔상이 선명해진다. 5번 튕길 때마다 홀로그램 분신(2.5초, 최대 3개) 생성. 데미지 ×3.2", "Mythic: CD 0.9s, 1.26× size, bounces for 4s. Starts at 55% of the base boomerang speed; every enemy pierced or wall/obstacle bounce adds +2% compounding speed (cap 220% of base boomerang, ~70 hits). Spins faster and its purple/cyan afterimage sharpens as it speeds up. Every 5 bounces spawns a hologram clone (2.5s, max 3). Damage ×3.2", "神話覚醒：CD0.9秒、サイズ1.26倍で4秒間跳ね返る。基本ブーメラン速度の55%で出発し、敵を貫通または壁・障害物で反射するたびに速度が+2%複利で上昇(上限は基本ブーメランの220%、約70回)。速いほど回転が速まり紫・シアンの残像が鮮明に。5回跳ねるごとにホログラム分身(2.5秒・最大3)。ダメージ×3.2") },
    chakHole: { icon: "🕳️", name: tx("초신성 특이점 블랙홀", "Supernova Singularity", "超新星特異点ブラックホール"), desc: tx("신화 각성: 쿨 2.8초, 1.2초간 팽창하며 날아가 최대 크기(×1.3)에서 정확히 2초 정지, 적과 적 탄환을 흡입(흡인력 +50%)·삭제한 뒤 0.25초 간격 중력 충격파 2연속 대폭발, 이후 2.5초 50% 감속. 데미지 ×2.2", "Mythic: CD 2.8s, expands for 1.2s, holds at max size (×1.3) for exactly 2s sucking in foes (+50% pull) and deleting enemy bullets, then two gravity shockwaves 0.25s apart and a 2.5s 50% slow. Damage ×2.2", "神話覚醒：CD2.8秒、1.2秒膨張しながら飛び最大サイズ(×1.3)でちょうど2秒停止、敵と敵弾を吸引(吸引力+50%)・消去した後0.25秒間隔の重力衝撃波2連発、その後2.5秒50%鈍足。ダメージ×2.2") },
    chakLight: { icon: "⚡", name: tx("뇌신 제우스의 만화경 링", "Zeus' Kaleidoscope Ring", "雷神ゼウスの万華鏡リング"), desc: tx("신화 각성: 쿨 1.4초, 1.5배 크기 황금·전기청 원반이 3.2초간 벽·적에 튕기며, 170px 안 모든 적에게 0.15초마다 지그재그 번개(맞은 적은 감속되며 원반 쪽으로 끌려옴). 일반 몹은 0.3초 감전 경직, 적이 적을 땐(보스 1:1) 번개 ×1.5. 데미지 ×2.4", "Mythic: CD 1.4s, a 1.5× gold/electric-blue disc bounces off walls and foes for 3.2s, zapping every foe within 170px with zigzag lightning every 0.15s (struck foes are slowed and pulled toward the disc). Normal mobs are staggered 0.3s; with few foes (boss 1:1) lightning ×1.5. Damage ×2.4", "神話覚醒：CD1.4秒、1.5倍の黄金・電青円盤が3.2秒間壁や敵に跳ね返り、170px内の全敵に0.15秒ごとジグザグ雷(命中した敵は鈍足化し円盤へ引き寄せられる)。通常敵は0.3秒感電硬直、敵が少ない時(ボス1:1)は雷×1.5。ダメージ×2.4") },
  },
  field: {
    fieldWeak: { icon: "🎯", name: tx("절대 약점 간파 영역", "Absolute Weak-Point Domain", "絶対弱点看破領域"), desc: tx("신화 각성: 영구 오라 반경 ×1.25, 진홍·황금 스캔 연출과 영역 안 적에게 붉은 약점 표식. 받는 피해 +35%(기존 +20%), 영역 안 적 대상 치명타 확률 +15%p. 틱 데미지 ×2.2", "Mythic: permanent aura, radius ×1.25, crimson/gold scan visuals and red weak-point marks on foes inside. Damage taken +35% (was +20%), +15% crit chance against them. Tick ×2.2", "神話覚醒：常時オーラ半径×1.25、真紅・黄金のスキャン演出と領域内の敵に赤い弱点マーク。被ダメ+35%(従来+20%)、領域内の敵へのクリ率+15%p。ティック×2.2") },
    fieldFrost: { icon: "🧊", name: tx("코큐토스 영구 동토", "Cocytus Eternal Tundra", "コキュートス永久凍土"), desc: tx("신화 각성: 반경 ×1.25, 적 이동 −80%, 1.8초마다 1.5초 빙결. 빙결된 적을 때리거나 처치하면 고드름 6발(적별 쿨 0.5초, 0.6초 관통 비행)이 방사형으로 퍼지며 빙결을 전파. 눈보라·육각 얼음결정 연출. 지속·고드름 ×2.3", "Mythic: radius ×1.25, foes −80% speed, frozen for 1.5s every 1.8s. Hitting or killing a frozen foe releases 6 radial icicles (0.5s per-foe cooldown, 0.6s piercing flight) that spread freeze. Snowstorm and hexagonal ice-crystal visuals. DoT & icicles ×2.3", "神話覚醒：半径×1.25、敵移動-80%、1.8秒ごとに1.5秒凍結。凍結した敵への攻撃・撃破で氷柱6発(敵ごとCD0.5秒・0.6秒貫通飛行)が放射状に拡散し凍結を伝播。吹雪と六角氷結晶の演出。継続・氷柱×2.3") },
    fieldTime: { icon: "⏳", name: tx("크로노스 시간 지배 영역", "Chronos Time Dominion", "クロノス時間支配領域"), desc: tx("신화 각성: 반경 ×1.3, 적 이동 −30%, 적 탄환 −75%, 내 공격속도 +15%. 2초마다 황금 시간 파동이 경계까지 퍼지며 감속된 탄환을 삭제하고 일반 몹을 바깥으로 밀어낸다. 황금·청색 톱니바퀴와 로마 숫자 연출. 자체 지속 피해 ×2.0", "Mythic: radius ×1.3, foes −30% speed, enemy bullets −75%, my attack speed +15%. Every 2s a golden time-wave expands to the border, deleting slowed bullets and pushing normal mobs outward. Gold/blue clockwork gears and Roman numerals. Own DoT ×2.0", "神話覚醒：半径×1.3、敵移動-30%、敵弾-75%、自分の攻撃速度+15%。2秒ごとに黄金の時間波が境界まで広がり、鈍足の弾を消去し通常敵を外へ押し出す。黄金・青の歯車とローマ数字の演出。自身の継続ダメージ×2.0") },
  },
  fire: {
    fireTornado: { icon: "🔵", name: tx("청염의 불사조 대폭풍", "Azure Phoenix Superstorm", "蒼炎の不死鳥大嵐"), desc: tx("신화 각성: 쿨 1.8초. 청백(#00E5FF/#FFFFFF) 플라즈마 회오리 2개가 좌·우 전방에서 생성돼 3.5초간 앞으로 커지며 회전(바닥 불 없음), 화면을 가로지르는 거대한 푸른 불사조 화염 환영이 보스·엘리트를 우선 조준해 관통. 회오리 안 적 이동 −40%. 데미지 ×2.8", "Mythic: CD 1.8s. Two blue-white (#00E5FF/#FFFFFF) plasma tornadoes spawn left and right ahead, growing forward for 3.5s with no floor fire, while a giant blue phoenix flame phantom pierces across the screen, prioritising bosses and elites. Foes inside −40% speed. Damage ×2.8", "神話覚醒：CD1.8秒。青白(#00E5FF/#FFFFFF)のプラズマ竜巻2本が左右前方に生成され3.5秒間前進しながら拡大(床の炎なし)、画面を横切る巨大な青い不死鳥の炎の幻影がボス・エリートを優先して貫通。竜巻内の敵は移動-40%。ダメージ×2.8") },
    fireMeteor: { icon: "☄️", name: tx("아마겟돈 유성우 폭격", "Armageddon Meteor Barrage", "アルマゲドン流星雨爆撃"), desc: tx("신화 각성: 쿨 2.25초. 가장 강한 적(보스 우선)에게 메인 유성 + 반경 130px에 0.1초 간격 파편 유성 3개. 용암 균열 지면 3.0초(이동 −50%), 주황 경고 링 없음. 데미지 ×9.6", "Mythic: CD 2.25s. A main meteor on the strongest foe (boss first) plus 3 fragment meteors within 130px at 0.1s intervals. Lava-crack ground for 3.0s (−50% speed), no orange warning ring. Damage ×9.6", "神話覚醒：CD2.25秒。最強の敵(ボス優先)にメイン隕石＋半径130px内に0.1秒間隔で破片隕石3つ。溶岩亀裂の地面3.0秒(移動-50%)、橙の警告リングなし。ダメージ×9.6") },
    fireBurst: { icon: "🌋", name: tx("헬파이어 연쇄 용암탄", "Hellfire Chain Lava Bomb", "ヘルファイア連鎖溶岩弾"), desc: tx("신화 각성: 쿨 1.65초. 검은 마그마 껍질의 용암탄이 명중하면 수직 용암 기둥(0.4초 지속 타격) + 3방향 부채꼴 소형 화염탄 3발(2차 폭발) 생성, 용암 장판 2.5초. 데미지 ×6.4", "Mythic: CD 1.65s. A black magma-shell lava bomb spawns a vertical lava pillar (0.4s sustained hits) on impact plus 3 flame bomblets in a 3-way fan with secondary blasts; lava zone 2.5s. Damage ×6.4", "神話覚醒：CD1.65秒。黒いマグマ殻の溶岩弾が命中すると垂直の溶岩柱(0.4秒継続ヒット)＋3方向扇状の小火炎弾3発(二次爆発)を生成、溶岩床2.5秒。ダメージ×6.4") },
  },
  bee: {
    beeAcid: { icon: "☣️", name: tx("맹독 여왕의 부식 군단", "Venom Queen's Corrosion Legion", "猛毒女王の腐食軍団"), desc: tx("신화 각성: 재소환 1.0초. 독 장판 3.5초·반경 ×1.35, 장판 안 적 이동 −30%. 중독된 적이 죽으면 반경 85px 미니 독 폭발이 일어나 독을 퍼뜨린다. 돌진·장판 데미지 ×2.4", "Mythic: respawn 1.0s. Poison zone lasts 3.5s, radius ×1.35, foes inside −30% speed. A poisoned foe's death triggers an 85px mini poison blast that spreads poison. Charge & DoT ×2.4", "神話覚醒：再召喚1.0秒。毒床3.5秒・半径×1.35、中の敵は移動-30%。毒状態の敵が死ぬと半径85pxのミニ毒爆発が起き毒を拡散。突進・床ダメージ×2.4") },
    beeBlast: { icon: "💥", name: tx("황금 연쇄 폭파 특공대", "Golden Chain-Blast Commandos", "黄金連鎖爆破特攻隊"), desc: tx("신화 각성: 재소환 1.0초. 자폭 반경 ×1.35·넉백 강화. 피격된 적 최대 4마리에게 '황금 폭탄 불씨'가 붙어 1.0초 뒤(또는 사망 시) 반경 85px로 폭발. 주 폭발 ×2.5, 불씨 폭발은 45%", "Mythic: respawn 1.0s. Self-destruct radius ×1.35 with stronger knockback. Up to 4 hit foes get a 'golden bomb ember' that detonates after 1.0s (or on death) in 85px. Primary ×2.5, ember blast 45%", "神話覚醒：再召喚1.0秒。自爆半径×1.35・ノックバック強化。被弾した敵最大4体に『黄金爆弾の火種』が付き1.0秒後(または死亡時)半径85pxで爆発。主爆発×2.5、火種爆発は45%") },
    beeHornet: { icon: "🗡️", name: tx("암살자 장수말벌 편대", "Assassin Hornet Squadron", "暗殺者オオスズメバチ編隊"), desc: tx("신화 각성: 말벌 18마리(기존 12), 재소환 1.0초. 적(보스 우선)에 달라붙어 2.2초간 0.14초 간격으로 드릴 공격 후 자폭, 110px 안에 3.0초 점성 독액(이동 −35%, 받는 피해 +18%). 드릴·폭발 ×2.5", "Mythic: 18 hornets (was 12), respawn 1.0s. They stick to a foe (boss first), drilling every 0.14s for 2.2s, then self-destruct leaving 110px sticky venom for 3.0s (−35% speed, +18% damage taken). Drill & blast ×2.5", "神話覚醒：スズメバチ18匹(従来12)、再召喚1.0秒。敵(ボス優先)に張り付き2.2秒間0.14秒間隔でドリル攻撃後に自爆、110px内に3.0秒の粘着毒液(移動-35%・被ダメ+18%)。ドリル・爆発×2.5") },
  },
  bolt: {
    thunderZone: { icon: "🏛️", name: tx("천둥의 신전 번개 네트워크", "Thunder Temple Lightning Network", "雷の神殿稲妻ネットワーク"), desc: tx("신화 각성: 쿨 0.4초로 무작위 적에게 낙뢰. 감전 지대 3.5초·반경 ×1.25(황금/백색), 280px 안의 지대끼리 황금 전류 사슬(3.5초)로 연결되어 사슬을 건너는 적에게 피해·감속·경직. 50% 감속·주기 경직 유지. 데미지 ×2.3", "Mythic: CD 0.4s random-foe strikes. Shock zones last 3.5s, radius ×1.25 (gold/white); zones within 280px link by golden current chains (3.5s) that damage, slow and stagger anything crossing. Keeps 50% slow and periodic stagger. Damage ×2.3", "神話覚醒：CD0.4秒でランダムな敵に落雷。感電地帯は3.5秒・半径×1.25(黄金/白)、280px以内の地帯同士が黄金の電流チェーン(3.5秒)で連結し、横切る敵にダメージ・鈍足・硬直。50%鈍足と周期硬直は維持。ダメージ×2.3") },
    thunderGiant: { icon: "⚖️", name: tx("종말의 심판 기둥 뇌격", "Doomsday Judgment Pillar", "終末の審判柱落雷"), desc: tx("신화 각성: 쿨 2.2초로 가장 강한 적(보스 우선)에게 0.18초 간격 3연속 낙뢰(두께 ×1.3, 황금 나선 전기 고리). 3번째 타격 시 8방향 지그재그 지면 전류파가 0.5초간 반경 220px까지 퍼진다. 데미지 ×2.6", "Mythic: CD 2.2s, 3 consecutive drops 0.18s apart on the strongest foe (boss first), ×1.3 thick with spiral golden electric rings. The 3rd hit sends 8-way zigzag ground current waves out to 220px over 0.5s. Damage ×2.6", "神話覚醒：CD2.2秒、最強の敵(ボス優先)に0.18秒間隔で3連続落雷(太さ×1.3・黄金の螺旋電気リング)。3発目で8方向ジグザグ地走電流波が0.5秒で半径220pxまで拡散。ダメージ×2.6") },
    thunderCloud: { icon: "☁️", name: tx("쌍극 뇌운", "Dipole Stormcloud", "双極雷雲"), desc: tx("신화 각성: 크기 +15% 펫 구름. 백운: 100px 안 적 탄환 요격(0.127초 간격), 요격마다 정전기 +1(최대 15스택). 오른쪽 변신 버튼(5초 게이지가 차면 스택이 덜 차도 사용 가능)으로 흑운 변신: 150px 안 적에게 노란 번개(0.127초 간격, 번개 ×3.0), 스택당 피해·연사 +2%(최대 +30%). 흑운은 5초 뒤 자동 복귀하며 스택 초기화, 이후 다시 5초 쿨타임", "Mythic: a +15% size pet cloud. White: intercepts enemy bullets within 100px (every 0.127s), +1 static charge each (max 15). Use the transform button on the right (once its 5s gauge is full, even with fewer stacks) to turn black: yellow lightning on foes within 150px (every 0.127s, bolt ×3.0), +2% damage and fire rate per stack (max +30%). Black lasts 5s then reverts automatically, stacks reset, then a new 5s cooldown", "神話覚醒：サイズ+15%のペット雲。白雲：100px内の敵弾を迎撃(0.127秒間隔)し静電気+1(最大15)。右側の変身ボタン(5秒ゲージが満タンならスタックが少なくても可)で黒雲へ：150px内の敵へ黄色い雷(0.127秒間隔、雷×3.0)、スタックごとにダメージ・連射+2%(最大+30%)。黒雲は5秒で自動復帰しスタックはリセット、その後再び5秒のクールタイム") },
  },
  blade: {
    sawPlasma: { icon: "🛡️", name: tx("절대 방어 아크 리액터", "Absolute Arc Reactor", "絶対防御アークリアクター"), desc: tx("신화 각성: 플라즈마 톱날 10개가 반경 115px을 공전하며 청록(#00F0FF) 플라즈마 체인으로 서로 이어져 고리를 이룬다. 체인과 톱날이 적 탄환을 삭제하고 다단히트 데미지 ×2.0", "Mythic: 10 plasma saws orbit at 115px, linked by cyan (#00F0FF) plasma chains into a ring. Chains and saws erase enemy bullets. Multi-hit damage ×2.0", "神話覚醒：プラズマ鋸10枚が半径115pxを公転し、青緑(#00F0FF)のプラズマチェーンで環状に連結。チェーンと鋸が敵弾を消去。多段ヒットダメージ×2.0") },
    sawDim: { icon: "🌌", name: tx("공간 붕괴 톱니 파동", "Spatial Collapse Sawwave", "空間崩壊ノコギリ波動"), desc: tx("신화 각성: 보라·마젠타(#D500F9) 톱날 6개가 1.25초 주기로 110→250px 팽창·수축하며, 최대 반경에서 6방향 초승달 공간 참격(0.8초, 380px)을 발사. 적중 시 50% 감속. 데미지 ×2.5", "Mythic: 6 purple/magenta (#D500F9) saws pulse 110→250px every 1.25s; at max radius they fire 6 crescent space-slashes (0.8s, 380px) that slow foes 50%. Damage ×2.5", "神話覚醒：紫・マゼンタ(#D500F9)の鋸6枚が1.25秒周期で110→250px膨張・収縮し、最大半径で6方向の三日月空間斬(0.8秒・380px)を発射。命中で50%鈍足。ダメージ×2.5") },
    sawTwin: { icon: "⚙️", name: tx("오버드라이브 초고속 분쇄기", "Overdrive Grinder", "オーバードライブ超高速粉砕機"), desc: tx("신화 각성: 회전 ×1.5, 안쪽 80px 시계 3개·중간 130px 반시계 4개·바깥 180px 시계 4개(총 11개) 3단 역회전. 붉은·황금 열기, 넉백 없음, 적중 시 붉은 마찰 불꽃 파편이 70px 안에 0.3초간 추가 관통 피해. 데미지 ×3.2", "Mythic: spin ×1.5, three counter-rotating tiers (80px ×3 cw, 130px ×4 ccw, 180px ×4 cw = 11 saws), red/gold heat glow, no knockback; hits shower friction sparks dealing extra piercing damage within 70px for 0.3s. Damage ×3.2", "神話覚醒：回転×1.5、内側80px時計3枚・中間130px反時計4枚・外側180px時計4枚(計11枚)の3段逆回転。赤・金の熱光、ノックバックなし、命中で赤い摩擦火花が70px内に0.3秒の追加貫通ダメージ。ダメージ×3.2") },
  },
  bomb: {
    bombMine: { icon: "💣", name: tx("클러스터 지옥불 지뢰밭", "Cluster Hellfire Minefield", "クラスター地獄火地雷原"), desc: tx("신화 각성: 0.45초마다 스마트 지뢰 매설(최대 35개, 10초). 3초 뒤 반경 180px 안 가장 가까운 적을 향해 점프·추적 후 자폭. 폭발은 적 탄환을 지우고 3초 화염 장판 + 90px 안에 미니 당근 4발(0.25초 뒤 폭발, 본폭발 35%). 데미지 ×2.2", "Mythic: lays a smart mine every 0.45s (max 35, 10s). After 3s each hops toward the nearest foe within 180px and self-detonates, erasing bullets, leaving a 3s fire patch and 4 mini carrot bomblets within 90px (0.25s fuse, 35% damage). Damage ×2.2", "神話覚醒：0.45秒ごとにスマート地雷を設置(最大35個・10秒)。3秒後、180px内の最寄りの敵へ跳ねて追尾し自爆。敵弾を消去し3秒の炎床＋90px内にミニ人参4発(0.25秒後爆発・35%)。ダメージ×2.2") },
    bombNuke: { icon: "☢️", name: tx("궤도 핵융합 당근 폭격", "Orbital Fusion Carrot Strike", "軌道核融合ニンジン爆撃"), desc: tx("신화 각성: 쿨 3.0초, ×1.4 크기의 핵융합 당근이 떨어진 뒤 0.2초 간격 서브 미사일 3발 추가 낙하. 화면 흔들림·버섯구름 충격파, 반경 ×1.3 푸른 플라즈마 장판 3.5초(적 이동 −25%, 받는 피해 +15%). 데미지 ×2.4", "Mythic: CD 3.0s, a ×1.4 fusion carrot drops followed by 3 sub-missiles at 0.2s gaps. Screen shake, mushroom-cloud shockwave, ×1.3 blue plasma zone for 3.5s (foes −25% speed, +15% damage taken). Damage ×2.4", "神話覚醒：CD3.0秒、×1.4サイズの核融合ニンジンが落下後、0.2秒間隔でサブミサイル3発。画面揺れ・キノコ雲衝撃波、半径×1.3の青いプラズマ床3.5秒(敵移動-25%・被ダメ+15%)。ダメージ×2.4") },
    bombAegis: { icon: "🚀", name: tx("발키리 당근 전술 포격대", "Valkyrie Carrot Battery", "ヴァルキリーニンジン砲撃隊"), desc: tx("신화 각성: 포드 4기(크기 +10%)에서 각 8발, 총 32발의 호밍 미니 미사일(최대 2.5초 유도)을 포물선으로 발사. 푸른·주황 이중 점화 섬광, 발사 후 0.4초 만에 포드 소멸. 미사일당 데미지 ×2.2", "Mythic: 4 pods (+10% size) fire 8 homing mini-missiles each (32 total, up to 2.5s guidance) in parabolic arcs with a blue/orange double ignition flash; pods fade 0.4s after firing. Per-missile damage ×2.2", "神話覚醒：ポッド4基(サイズ+10%)から各8発、計32発の誘導ミニミサイル(最大2.5秒)を放物線で発射。青・橙の二重点火フラッシュ、発射0.4秒後にポッド消滅。1発ダメージ×2.2") },
  },
};
const mythOk = (s, id) => (!!s.weapons.karma || !!s.test) && (s.weapons[id] ?? 0) >= MAX_WEAPON && !!MYTH[id] && !!MYTH[id][s.wpick[id]] && !(s.wmyth && s.wmyth[id]);
const costOf = (c) => (c.id === "myth" ? MYTH_COST : c.id === "karma" ? KARMA_COST : c.id === "god" || c.id === "godHub" ? GOD_COST : c.type === "weapon" ? (STARTERS.includes(c.id) || c.id === "drone" || c.id === "twinblade" ? (c.next >= MAX_WEAPON ? COST_FINAL : COST_STAR) : (c.next >= MAX_WEAPON ? COST_SUB_FINAL : 1)) : c.id === "trade" ? 0 : 1);

// ====================================================================================================
// 8. 이동속도 계산 pMaxSpd (세라핌 추진 대쉬 거리와 연동)
// (원본 App.jsx 1237~1237줄)
// ====================================================================================================
const pMaxSpd = (s) => 132 * (1 + 0.06 * s.passives.speed) * (1 + (s.moveUp || 0)) * (s.ult.sage > 0 ? 1.3 : 1) * (s.ult.gold > 0 ? 1.25 : 1) * (s.karma && s.karma.form === 2 ? 1.3 : 1) * (s.karma ? 1.2 : 1);

// ====================================================================================================
// 9. 전투 공용 — burst / popNum / srcClass / bossTypeMul / damage (지연 폭발 '저장 피해' 포함)
// (원본 App.jsx 1569~1653줄)
// ====================================================================================================
function burst(s, x, y, n, color, speed = 100, size = 3, life = 0.45) {
  for (let i = 0; i < n && s.parts.length < 320; i++) {
    const a = Math.random() * Math.PI * 2, v = speed * (0.35 + Math.random() * 0.65), l = life * (0.6 + Math.random() * 0.4);
    s.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: l, life: l, size: size * (0.6 + Math.random() * 0.8), color });
  }
}
function popNum(s, x, y, txt, col, crit) {
  if (s.nums.length < 28) s.nums.push({ x: x + (Math.random() - 0.5) * 10, y, txt, col, crit, t: 0.7, life: 0.7 });
}
// ── 보스 공통 규칙: 610px 초과 슈퍼아머(-50%) + 전투 타입 상성 ──
const BOSS_ROLE = { wolfLord: "melee", glacier: "melee", core: "ranged", kraken: "ranged", wyvern: "hybrid", scorpKing: "hybrid" };
const MELEE_SRC = new Set(["sword", "stormbreaker", "blade", "twinblade"]), RANGED_SRC = new Set(["blaster", "bow", "bolt", "boomerang", "bomb", "fire", "bee", "drone", "lance", "valkyrie", "cheonwoo"]);
function srcClass(s, src) { if (src === "karma") return s.karma && s.karma.form === 1 ? "melee" : "ranged"; return MELEE_SRC.has(src) ? "melee" : RANGED_SRC.has(src) ? "ranged" : null; }
const SA_DIST = 610;
function bossSA(s, e) { return e.type === "boss" && Math.hypot(e.x - s.p.x, e.y - s.p.y) > SA_DIST; } // 플레이어-보스 중심 직선거리 610px 초과 시에만 (이하 즉시 해제)
function bossTypeMul(s, e, src) { const r = BOSS_ROLE[e.kind]; if (!r || r === "hybrid") return 1; const c = srcClass(s, src); return r === "melee" && c === "ranged" ? 1.2 : r === "ranged" && c === "melee" ? 1.25 : 1; }
function damage(s, e, amount, col = "#ffffff", crit = false, quiet = false, tag = "") {
  if (!RAW && (SRC === "blade" || SRC === "bee" || SRC === "drone" || SRC === "sword")) snd(SRC === "blade" ? "sawhit" : SRC === "bee" || SRC === "drone" ? "bee" : "slash");
  if (e.hp <= 0 || e.hidden) return;
  if (e.golem && e.gcd > 0) return;
  const cc = (s.critC > 0 ? s.critC : 0) + (e.weakT > s.t ? (e.weakC ?? 0.15) : 0), rolled = !crit && cc > 0 && Math.random() < cc; // 치명타 스탯: 모든 무기 공격에 적용
  if (rolled) crit = true;
  let dealt = RAW ? amount : e.golem ? 1 : amount * s.p.atk * (crit ? (rolled ? s.critD : 2) : 1) * (s.ult.sage > 0 ? 2 : 1) * Math.min(AMP_CAP, (e.vulnT > 0 ? (e.vulnM ?? 1.3) : 1) * (e.bleed > 0 ? 1.5 : 1)); // 출혈 중인 적은 받는 피해 1.5배
  if (!RAW && s.char === "rose" && e.slow > 0) dealt *= (s.weapons.drone >= 20 ? 1.25 : 1.15); // 로즈 커맨더 고유 패시브: 둔화된 적에게 피해 +15%(드론 Lv.20: +25%)
  if (!RAW && e.type === "boss") { dealt *= bossTypeMul(s, e, SRC); if (bossSA(s, e)) dealt *= 0.5; }
  if (s.tstop > 0 && !e.golem && !RAW) { // 크로노스 스톱: 피해를 저장하고 칼자국만 남긴다
    e.stored = (e.stored ?? 0) + dealt; e.flash = 0.1; e.marks ??= []; if (e.marks.length < 7) e.marks.push({ a: Math.random() * 3.14, c: Math.random() < 0.5 ? "#ff3355" : "#4db8ff" });
    return;
  }
  if (e.golem) e.gcd = GOLEM_GAP;
  else { s.dmgBy ??= {}; s.dmgBy[SRC] = (s.dmgBy[SRC] ?? 0) + Math.min(dealt, Math.max(0, e.hp)); }
  e.hp -= dealt; e.flash = 0.1;
  if (e.hasShat && !(e.frozenT > s.t)) e.hasShat = false; // 빙결이 풀리면 잠금 초기화
  if (e.frozenT > s.t && !e.hasShat && s.wmyth && s.wmyth.field && !RAW) { // 코큐토스: 빙결 후 최초 1회 피격 시에만 고드름 6발(+빙결 전파)
    e.hasShat = true; e.shatHit = s.t; cocyShards(s, e);
    const ex = e.x, ey = e.y;
    for (const o of s.enemies) if (o !== e && o.hp > 0 && !o.hidden && Math.hypot(o.x - ex, o.y - ey) < 80 + o.r && o.type !== "boss") { o.stun = Math.max(o.stun || 0, 0.8); o.frozenT = s.t + 0.8; }
    s.fx.push({ kind: "ring", x: ex, y: ey, r: 60, t: 0.3, life: 0.3, color: "#bfefff" });
  }
  if (e.hp <= 0 && e.onDie) { const f = e.onDie; e.onDie = null; f(); }
  if (s.dpm && !RAW) s.dpm.d += Math.min(dealt, Math.max(0, e.hp + dealt));
  if ((s.points?.vamp ?? 0) > 0 && (s.vampT ?? 0) <= 0 && !RAW) { s.vampT = 0.5; s.p.hp = Math.min(s.p.max, s.p.hp + vampHeal(s)); } // 흡혈: 0.5초마다 최대 1회, 상한 초당 최대체력 2.5%
  if (!quiet) {
    if (s.fx.length < 240) s.fx.push({ kind: "hit", x: e.x, y: e.y, t: 0.22, life: 0.22, color: col, a: Math.random() * 6.28, big: crit || !!tag });
    burst(s, e.x, e.y, crit || tag ? 5 : 4, col, crit || tag ? 120 : 110, crit || tag ? 2.4 : 2.6, 0.3);
    popNum(s, e.x, e.y - e.r, tag === "head" ? "HEADSHOT!" : Math.max(1, Math.round(dealt)), crit || tag ? "#ffd43b" : "#ffffff", crit || !!tag);
  }
  if (e.hp > 0) return;
  const big = e.type === "boss";
  s.kills++;
  if (e.elite && s.eliteOn) { s.eliteOn = false; s.gems.forEach((g) => { g.pull = true; }); popNum(s, e.x, e.y - e.r - 8, "ELITE DOWN", "#ffd43b", true); advanceStage(s); }
  if (e.frozenT > s.t && s.wmyth && s.wmyth.field && !RAW) { if (e.shatHit !== s.t) cocyShards(s, e); } // 코큐토스: 빙결 사망 시 얼음이 깨지며 6발 (최초 피격으로 즉사했다면 이미 나갔으므로 중복 없음)
  else if (e.inFrost && s.t - e.inFrost < 0.2) { // 절대영도: 처치 지점에서 얼음 파편 4방향
    const a0 = Math.random() * 6.28;
    for (let k = 0; k < 4; k++) { const a = a0 + (k * Math.PI) / 2; s.shots.push({ x: e.x, y: e.y, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, life: 0.5, seen: new Set([e]), r: 4, pierce: 4, kind: "shard", dmg: s.frostD, col: "#bfefff", trail: true }); }
  }
  if (e.xp > 0 && !s.test) s.gems.push(clampDrop(s, { x: e.x, y: e.y, v: e.xp * (1 + 0.06 * (s.stage - 1)) * (phaseOf(s.stage) > 1 ? 2.5 ** (phaseOf(s.stage) - 1) : 1) }));
  s.rage = Math.min(RAGE_MAX, s.rage + (big ? 3.75 : e.heavy ? 0.5 : 0.125) * ultMul(s));
  if (e.split) { // 분열: 자폭 새끼 3마리
    const a0 = Math.random() * 6.28;
    for (let k = 0; k < 3; k++) {
      const a = a0 + (k * Math.PI * 2) / 3, mh = Math.max(4, e.max * 0.22);
      s.enemies.push({ x: e.x, y: e.y, flash: 0, sawT: 0, kx: Math.cos(a) * 220, ky: Math.sin(a) * 220, slow: 0, type: "mob", id: "mini", ai: "kami", look: "bug", fur: e.fur, shots: 0, ph: e.ph, hp: mh, max: mh, spd: 92 + Math.min(30, s.stage), dmg: 0, r: 7, xp: 0, arm: 0.7 });
    }
  }
  s.fx.push({ kind: "pop", x: e.x, y: e.y, r: e.r, t: 0.3, life: 0.3 });
  burst(s, e.x, e.y, big ? 46 : 12, e.fur ?? FURC[e.type] ?? "#e0a13a", big ? 240 : 140, big ? 4.5 : 3.2, big ? 0.8 : 0.55);
  burst(s, e.x, e.y, big ? 20 : 5, "#ffffff", big ? 200 : 100, 2, 0.4);
  if (!big) return;
  const mid = !!e.mid, ph0 = phaseOf(s.stage), pts = bossPts(mid, ph0), nh = bossNoHit(mid, ph0);
  snd("win"); s.bank += pts; s.bossFinish = 1.0; s.reward = "boss"; s.rewardPts = pts; // ① 포인트·당근 자석 ② 업그레이드 창 자동 오픈 ③ 창을 닫으면 이동
  s.shake = 0.9; s.fx.push({ kind: "ring", x: e.x, y: e.y, r: 180, t: 0.6, life: 0.6, color: "#ffd43b" });
  const other = s.enemies.find((v) => v !== e && v.type === "boss" && v.hp > 0);
  if (other) { s.boss = other; return; }
  s.boss = null; s.foeShots = []; s.warns = []; s.hz = []; s.waves = []; s.ghosts = []; for (const v of s.enemies) if (v.pil || v.cocoon || v.mini) v.hp = 0;
  if (!s.bossHit && nh > 0) { s.bank += nh; s.rewardPts += nh; popNum(s, s.p.x, s.p.y - 36, `NO HIT +${nh}P`, "#ffd43b", true); s.fx.push({ kind: "ring", x: s.p.x, y: s.p.y, r: 120, t: 0.6, life: 0.6, color: "#ffd43b" }); }
  s.later = s.later.filter((ev) => !ev.boss);
  s.p.hp = Math.min(s.p.max, s.p.hp + s.p.max * 0.4);
  s.gems.forEach((g) => { g.pull = true; });
  if (!mid && s.stage % STAGES_PER_MAP === 0) { // 메인 보스: 남은 적 정리 후 출구 활성화
    s.enemies.forEach((v) => { v.hp = 0; });
    s.meteors = []; s.shots = [];
    s.portal = mkPortal(s, e); s.banner = 3; s.bannerKind = null;
  } else advanceStage(s);
}

// ====================================================================================================
// 10. 무기 보조 로직 — 신화 드릴·롱기누스·약화·코큐토스 고드름·광역 폭격·핑퐁 가속·차크람 3종
// (원본 App.jsx 1654~1849줄)
// ====================================================================================================
const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
let RAW = false; // 시간 정지 해제 시 저장 피해를 그대로 적용
let SRC = "etc"; // 지금 피해를 주는 무기 (결과 화면의 무기별 피해 비율용)
const tagAll = (s, src) => { for (const ev of s.later) if (!ev.src && !ev.boss) ev.src = src; for (const z of s.zones) if (!z.src) z.src = src; for (const b of s.shots) if (!b.src) b.src = src; };
const mythField = (s, q) => { if (!(s.wmyth && s.wmyth.field)) return q; if (q.weak) { q.R *= 1.25; q.tick *= 2.2; q.shard *= 2.2; q.my = true; } else if (q.frost) { q.R *= 1.25; q.tick *= 2.3; q.shard *= 2.3; q.my = true; } else if (q.time) { q.R *= 1.3; q.slowF = 0.7; q.tick *= 2.0; q.shard *= 2.0; q.my = true; } return q; };
const MYTHK = { dDmg: 1, dTick: 0.7, dG: 1.6, dVmax: 820 };
function mythDrillStep(s, b, dt) { // 천원돌파 기가드릴: 일반 몹은 35% 크기로 관통, 엘리트·보스에 박히면 '둥!×3' 3단 거대화 분쇄 → 소닉붐 돌파
  const M = b.mdr, heavy = (e) => e.type === "boss" || e.heavy || e.golem, ux = Math.cos(M.ang), uy = Math.sin(M.ang);
  M.t += dt; b.life -= dt;
  const ST = [null, { tg: 0.65, pk: 0.75, slow: 0.4, dm: 0.9, amp: 2.5, ring: 52, col: "#ffd24a", spin: 30 }, { tg: 0.85, pk: 0.98, slow: 0.7, dm: 1.3, amp: 3.5, ring: 72, col: "#ffe36b", spin: 46 }, { tg: 1.0, pk: 1.15, slow: 1.0, dm: 1.9, amp: 5, ring: 100, col: "#00ff66", spin: 70 }];
  let target = 0.35, slowP = 0.2, dm = 0.5, spinK = 12, stage = 0;
  const unjit = (e) => { if (e.jx) { e.x -= e.jx; e.y -= e.jy; e.jx = e.jy = 0; } };
  if (M.gr) {
    const g = M.gr; g.T = (g.T ?? 0) + dt; unjit(g.e);
    if (!alive(g.e)) { M.gr = null; M.stg = 0; }
    else if (g.T >= 1.6) { // 피니시: 소닉붐 돌파
      M.gr = null; M.exit = true; M.xt = 0; M.stg = 3; s.shake = Math.max(s.shake, 0.3); snd("mdrBoom");
      for (const dl of [0, 0.1, 0.2]) s.later.push({ t: dl, run: () => s.fx.push({ kind: "dsonic", x: b.x, y: b.y, a: M.ang, t: 0.4, life: 0.4 }) });
    } else {
      stage = g.T < 0.45 ? 1 : g.T < 0.9 ? 2 : 3; const S = ST[stage];
      if (stage !== M.stg) { M.stg = stage; M.ts = 0; s.fx.push({ kind: "ring", x: b.x, y: b.y, r: S.ring, t: 0.3, life: 0.3, color: S.col }); if (stage === 3) s.fx.push({ kind: "ring", x: b.x, y: b.y, r: S.ring * 0.7, t: 0.3, life: 0.3, color: "#ffffff" }); burst(s, b.x, b.y, 6 + stage * 3, stage === 3 ? "#00ff66" : "#ffe36b", 200, 1.8, 0.25); s.shake = Math.max(s.shake, 0.08 + 0.06 * stage); snd("evolve"); }
      target = S.tg; slowP = S.slow; dm = S.dm; spinK = S.spin;
      const ge = g.e; ge.jx = (Math.random() - 0.5) * 2 * S.amp; ge.jy = (Math.random() - 0.5) * 2 * S.amp; ge.x += ge.jx; ge.y += ge.jy; b.x = ge.x + g.ox + (Math.random() - 0.5) * 2 * S.amp * 0.6; b.y = ge.y + g.oy + (Math.random() - 0.5) * 2 * S.amp * 0.6;
    }
  }
  if (M.exit) { target = 1.0; slowP = 1; dm = 1.9; spinK = 80; M.xt += dt; b.x += ux * 3000 * dt; b.y += uy * 3000 * dt; if (M.xt > 1.1) b.life = 0; }
  else if (!M.gr) { M.stg = 0; const k = Math.min(1, M.t / 1.0), e3 = k * k * (3 - 2 * k), sp = 20 + (MYTHK.dVmax - 20) * e3; b.x += ux * sp * dt; b.y += uy * sp * dt; }
  M.ts = (M.ts ?? 0) + dt;
  const S = M.stg ? ST[M.stg] : null;
  M.sz = S && !M.exit ? target + (S.pk - S.tg) * Math.max(0, 1 - M.ts / 0.12) ** 2 : target; M.k = M.sz;
  M.spin += dt * spinK;
  const sz = M.sz, iv = 1 / (4 + 22 * Math.min(1, sz)); M.tk -= dt;
  const SC = 0.4015 * sz, ax = b.x - ux * 58 * SC, ay = b.y - uy * 58 * SC, bx = b.x + ux * 65 * SC, by = b.y + uy * 65 * SC, vx = bx - ax, vy = by - ay, L2 = vx * vx + vy * vy || 1;
  { // 플라즈마 제트 파티클 (수명 0.18~0.30초, 성장 단계(크기)에 비례해 굵고 많아짐)
    const nzx = b.x - ux * 118 * SC, nzy = b.y - uy * 118 * SC; M.jet ??= [];
    for (let i = M.jet.length - 1; i >= 0; i--) { const q = M.jet[i]; q.t += dt; if (q.t >= q.life) M.jet.splice(i, 1); else { q.x += q.vx * dt; q.y += q.vy * dt; } }
    M.jacc = (M.jacc ?? 0) + dt * (60 + 240 * sz);
    while (M.jacc >= 1 && M.jet.length < 140) { M.jacc -= 1; const sp = (120 + 320 * sz) * (0.7 + Math.random() * 0.6), sa = M.ang + Math.PI + (Math.random() - 0.5) * 0.4; M.jet.push({ x: nzx + (Math.random() - 0.5) * 5 * sz, y: nzy + (Math.random() - 0.5) * 5 * sz, vx: Math.cos(sa) * sp, vy: Math.sin(sa) * sp, t: 0, life: 0.18 + Math.random() * 0.12, sz: (1.4 + 3.6 * sz) * (0.7 + Math.random() * 0.6) }); }
    if (M.jacc > 4) M.jacc = 0;
  }
  let n = 0;
  while (M.tk <= 0 && n++ < 3) {
    M.tk += iv; let any = false, px = b.x + ux * 60 * SC, py = b.y + uy * 60 * SC;
    for (const e of s.enemies) {
      if (!alive(e)) continue;
      const k2 = Math.max(0, Math.min(1, ((e.x - ax) * vx + (e.y - ay) * vy) / L2));
      if (Math.hypot(e.x - (ax + vx * k2), e.y - (ay + vy * k2)) > e.r + 18 * SC * 1.5 + 3) continue;
      e.slow = Math.max(e.slow, 0.25); e.slowF = Math.min(e.slow > 0 && e.slowF != null ? e.slowF : 1, Math.max(0, 1 - slowP));
      if (heavy(e)) {
        if (!M.gr && !M.exit && !M.seenH.has(e)) { M.seenH.add(e); M.gr = { e, T: 0, ox: b.x - e.x, oy: b.y - e.y }; M.stg = 0; M.ts = 0; }
        if ((M.gr && M.gr.e === e) || M.exit) { damage(s, e, b.dmg * MYTHK.dTick * dm, "#ffcf6a", false, true); any = true; px = e.x + (b.x - e.x) * 0.4; py = e.y + (b.y - e.y) * 0.4; }
      } else { damage(s, e, b.dmg * MYTHK.dTick * dm, "#ffcf6a", false, true); e.drillT = 0.15; e.drillD = b.dmg * 0.02; e.drillN = 0.1; any = true; }
    }
    if (any) { // 금속 마찰 스파크: 작고 가늘고 짧게 (시야 방해 없이)
      const cnt = M.stg === 3 || M.exit ? 3 : 2;
      for (let q2 = 0; q2 < cnt; q2++) burst(s, px, py, 1, q2 % 2 ? "#ffffff" : "#ffd86b", 230, 1.1, 0.15 + Math.random() * 0.1);
      if (Math.random() < 0.3) snd("mdrHit");
    }
  }
}
function segHit(b, e) { // 롱기누스: 창 전체 길이(꼬리~창끝)를 따라 가느다란 판정
  const sp = Math.hypot(b.vx, b.vy) || 1, ux = b.vx / sp, uy = b.vy / sp;
  const sx = b.px ?? b.x, sy = b.py ?? b.y, ax = sx - ux * (b.myth ? 117 : 66), ay = sy - uy * (b.myth ? 117 : 66), L = (b.myth ? 247 : 160) + Math.hypot(b.x - sx, b.y - sy); // 이번 프레임 이동 경로까지 선분으로 검사
  let t = ((e.x - ax) * ux + (e.y - ay) * uy); t = Math.max(0, Math.min(L, t));
  return Math.hypot(e.x - (ax + ux * t), e.y - (ay + uy * t)) < e.r + b.r;
}
function setVuln(e, m, t) { // 약화: 누적 없이 지속시간 갱신 + 단일 최대값 덮어쓰기
  if (!(e.vulnT > 0)) { e.vulnM = m; e.vulnT = t; } else { e.vulnM = Math.max(e.vulnM ?? 1, m); e.vulnT = Math.max(e.vulnT, t); }
}
const AMP_CAP = 2.0; // 약화×출혈 등 받는 피해 증폭의 총 상한
function cocyShards(s, e) { // 코큐토스 고드름 6발 — 화면 내 동시 48개 상한
  let n = 0; for (const b of s.shots) if (b.cocy) n++;
  const room = Math.max(0, 48 - n), a0 = Math.random() * 6.28;
  for (let k = 0; k < Math.min(6, room); k++) { const a = a0 + (k * Math.PI) / 3; s.shots.push({ x: e.x, y: e.y, vx: Math.cos(a) * 500, vy: Math.sin(a) * 500, life: 0.6, seen: new Set([e]), r: 5, pierce: 99, kind: "shard", dmg: s.frostD ?? 10, col: "#bfefff", trail: true, cocy: true }); }
}
function dcToggle(s) { // 쌍극 뇌운 수동 변신 (5초 게이지가 찬 뒤에만): 백운→흑운 (정전기 스택당 +2%, 최대 +30%)
  const c = s.dcloud; if (!c || c.g < 5) return false;
  if (c.black) { c.black = false; c.chg = 0; c.bonus = 0; } else { c.black = true; c.bt = 0; c.bonus = Math.min(0.3, c.chg * 0.02); }
  c.g = 0; c.fl = 0.15; return true;
}
function smartTarget(s, range, R) { // 광역 폭격 조준: 보스(진/중간) 우선 → 폭발 반경 안 몬스터 수(엘리트 +3점 가중) 최대 밀집 중심
  const p = s.p, r2 = range * range;
  if (s.boss && alive(s.boss) && dist2(s.boss, p) < r2) return s.boss;
  const vis = s.enemies.filter((e) => alive(e) && dist2(e, p) < r2); if (!vis.length) return null;
  const cand = vis.length > 70 ? vis.slice(0, 70) : vis, R2 = R * R; let best = null, bs = -1;
  for (const e of cand) { let sc = 0; for (const o of vis) if (dist2(o, e) < R2) sc += o.heavy || o.elite || o.mid ? 4 : 1; if (sc > bs) { bs = sc; best = e; } }
  return best;
}
function blast(s, x, y, R, dmg, col, kb = 0, noShake = false, vis = null) { // 공통 폭발: 충격파 링 이펙트 + 범위 피해 + 넉백 (vis="mine": 지뢰 전용 0.22초 폭발 비주얼)
  R *= 1 + (s.sizeUp || 0);
  if (vis === "mine") { const n = 8 + Math.floor(Math.random() * 5); s.fx.push({ kind: "mineboom", x, y, r: R, t: 0.22, life: 0.22, sp: Array.from({ length: n }, (_, i) => ({ a: (i / n) * 6.2832 + Math.random() * 0.4, l: 0.25 + Math.random() * 0.3, c: ["#FF3B1D", "#FF9E00", "#FFE875"][i % 3] })) }); }
  else { s.fx.push({ kind: "boom", x, y, r: R, t: 0.35, life: 0.35, col }); burst(s, x, y, 3, col, 130, 2.2, 0.2); }
  for (const e of s.enemies) if (alive(e) && Math.hypot(e.x - x, e.y - y) < R + e.r) {
    damage(s, e, dmg, col);
    if (kb) { const d = Math.hypot(e.x - x, e.y - y) || 1; e.kx += ((e.x - x) / d) * kb; e.ky += ((e.y - y) / d) * kb; }
  }
  if (!noShake) s.shake = Math.max(s.shake, 0.15);
}
function pongAccel(b) { // 가속 핑퐁 폭주: 관통/반사 1회마다 속도 ×1.02 (복리), 상한 vmax(=시작 속도의 400% = 기본 부메랑의 200%)
  const sp = Math.hypot(b.vx, b.vy); if (!(sp > 0) || !(b.vmax > 0) || sp >= b.vmax) return;
  const f = Math.min(b.vmax, sp * 1.02) / sp; b.vx *= f; b.vy *= f;
}
function chakStep(s, b, dt) { // 새 차크람 3종 (핑퐁 / 블랙홀 / 체인 라이트닝)
  const p = s.p, zz = s.zoom || 1, hw = 185 / zz, hh = 275 / zz;
  const spark = (x, y, c) => { s.fx.push({ kind: "boom", x, y, r: 35, t: 0.25, life: 0.25 }); burst(s, x, y, 5, c, 150, 2.2, 0.25); };
  const pbounce = () => {
    if (!b.mp) return; b.nb++; pongAccel(b);
    if (!b.holo) {
      if (b.nb % 5 === 0 && s.shots.filter((o) => o.holo && o.life > 0).length < 3) {
        const a = Math.random() * 6.283, sp = Math.hypot(b.vx, b.vy);
        s.shots.push({ x: b.x, y: b.y, life: 2.5, seen: new Set(), r: b.r, pierce: 9999, kind: "chakP", chk: true, mp: true, holo: true, vmax: b.vmax, nb: 0, ht: new Map(), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, dmg: b.dmg * 0.6, col: "#ff00aa" });
        s.fx.push({ kind: "ring", x: b.x, y: b.y, r: 50, t: 0.35, life: 0.35, color: "#ff00aa" });
      }
    }
  };
  if (b.kind === "phx") { // 불사조 화염 환영
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    for (const e of s.enemies) if (alive(e) && !b.ht.has(e) && dist2(e, b) < (e.r + b.r) ** 2) { b.ht.add(e); damage(s, e, b.dmg, "#7ff6ff"); burst(s, e.x, e.y, 4, "#00e5ff", 150, 2.2, 0.3); }
    if (Math.random() < 0.6) burst(s, b.x, b.y, 1, "#aef6ff", 120, 2.6, 0.4);
  } else if (b.kind === "dslash") { // 공간 참격 (초승달)
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    for (const e of s.enemies) if (alive(e) && !b.ht.has(e) && dist2(e, b) < (e.r + b.r) ** 2) { b.ht.add(e); damage(s, e, b.dmg, "#e27bff"); if (!e.golem) { e.slow = 2; e.slowF = Math.min(e.slow > 0 && e.slowF ? e.slowF : 1, 0.5); } burst(s, e.x, e.y, 3, "#D500F9", 140, 2, 0.25); }
  } else if (b.kind === "chakK") { // 제우스의 만화경 링
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; b.arcT -= dt;
    let wall = false;
    if (b.x < p.x - hw) { b.x = p.x - hw; b.vx = Math.abs(b.vx); wall = true; } else if (b.x > p.x + hw) { b.x = p.x + hw; b.vx = -Math.abs(b.vx); wall = true; }
    if (b.y < p.y - hh) { b.y = p.y - hh; b.vy = Math.abs(b.vy); wall = true; } else if (b.y > p.y + hh) { b.y = p.y + hh; b.vy = -Math.abs(b.vy); wall = true; }
    if (wall) spark(b.x, b.y, b.col);
    const R = b.r * 2.2 + 4;
    for (const e of s.enemies) if (alive(e) && dist2(e, b) < (e.r + R) ** 2 && (b.ht.get(e) ?? 0) <= s.t) {
      b.ht.set(e, s.t + 0.25); damage(s, e, b.dmg, b.col); spark(b.x, b.y, "#00e5ff");
      const a = Math.atan2(b.y - e.y, b.x - e.x) + (Math.random() - 0.5) * 0.8, sp = Math.hypot(b.vx, b.vy); b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp;
      break;
    }
    b.tk -= dt;
    if (b.tk <= 0) {
      b.tk = 0.15; b.arcs = []; b.arcT = 0.15;
      const tg = s.enemies.filter((e) => alive(e) && dist2(e, b) < (170 + e.r) ** 2), solo = tg.length <= 2;
      for (const e of tg) {
        damage(s, e, b.lnD * (solo ? 1.5 : 1), "#ffe45c", false, true);
        if (e.type !== "boss" && !e.heavy && !e.golem) e.stun = Math.max(e.stun || 0, 0.3);
        e.slow = Math.max(e.slow, 0.6); e.slowF = Math.min(e.slow > 0 && e.slowF != null ? e.slowF : 1, 0.5);
        if (e.type !== "boss" && !e.heavy && !e.golem) { const dx = b.x - e.x, dy = b.y - e.y, d = Math.hypot(dx, dy) || 1, v = Math.min(Math.max(0, d - 12), 26); e.x += dx / d * v; e.y += dy / d * v; }
        b.arcs.push({ x: e.x, y: e.y });
      }
      if (tg.length) burst(s, b.x, b.y, 3, "#00e5ff", 120, 2, 0.2);
    }
  } else if (b.kind === "chakP") {
    if (b.mp) { const rt = Math.max(0, Math.min(1, (Math.hypot(b.vx, b.vy) - 308) / 924)); b.rot = (b.rot ?? 0) + dt * (10 + 26 * rt); }
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; let wall = false;
    if (b.x < p.x - hw) { b.x = p.x - hw; b.vx = Math.abs(b.vx); wall = true; } else if (b.x > p.x + hw) { b.x = p.x + hw; b.vx = -Math.abs(b.vx); wall = true; }
    if (b.y < p.y - hh) { b.y = p.y - hh; b.vy = Math.abs(b.vy); wall = true; } else if (b.y > p.y + hh) { b.y = p.y + hh; b.vy = -Math.abs(b.vy); wall = true; }
    if (wall) { spark(b.x, b.y, b.col); pbounce(); }
    for (const e of s.enemies) if (alive(e) && dist2(e, b) < (e.r + b.r * 1.6) ** 2 && (b.ht.get(e) ?? 0) <= s.t) {
      b.ht.set(e, s.t + 0.12); damage(s, e, b.dmg, b.col); spark(b.x, b.y, b.col); pbounce();
      const c = s.enemies.filter((o) => o !== e && alive(o) && dist2(o, b) < 300 ** 2);
      if (c.length) { const o = c[Math.floor(Math.random() * c.length)], a = Math.atan2(o.y - b.y, o.x - b.x), sp = Math.hypot(b.vx, b.vy); b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp; }
      break;
    }
  } else if (b.kind === "chakB") { // 블랙홀: 날아가며 점점 커지다 최대 크기에서 2초 뒤 대폭발. 범위 안 적은 30% 감속 + 흡입
    b.gt += dt; const gr = Math.min(1, b.gt / (b.gdur || 2)); b.r = b.r0 + (b.r1 - b.r0) * gr; const MM = b.my ? 1.3 : 1, RR = 204 * MM * (0.4 + 0.6 * gr), RD = 114 * MM * (0.4 + 0.6 * gr);
    if (b.my && s.foeShots.length) s.foeShots = s.foeShots.filter((f) => (f.x - b.x) ** 2 + (f.y - b.y) ** 2 > (RR * 0.9) ** 2);
    if (b.mode === "fly" && b.my) { // 유도: 최대 밀집 지역을 찾아 곡선 이동
      b.rt = (b.rt ?? 0) - dt; if (b.rt <= 0) { b.rt = 0.15; const d = densest(s, b, 700); if (d) { b.tx = d.x; b.ty = d.y; } }
      if (b.tx !== undefined) { const sp = Math.hypot(b.vx, b.vy) || 256, cur = Math.atan2(b.vy, b.vx); let da = Math.atan2(b.ty - b.y, b.tx - b.x) - cur; da = Math.atan2(Math.sin(da), Math.cos(da)); const na = cur + Math.max(-4 * dt, Math.min(4 * dt, da)); b.vx = Math.cos(na) * sp; b.vy = Math.sin(na) * sp; }
    }
    if (b.mode === "fly") { b.x += b.vx * dt; b.y += b.vy * dt; if (gr >= 1 || (b.rmax && Math.hypot(b.x - b.sx, b.y - b.sy) >= b.rmax)) { b.mode = "hold"; b.vx = b.vy = 0; b.hold = 2; b.life = 99; } } else b.hold -= dt;
    b.tk -= dt;
    for (const e of s.enemies) if (alive(e)) {
      const dx = b.x - e.x, dy = b.y - e.y, d = Math.hypot(dx, dy) || 1;
      if (d < RR + e.r) { e.slowF = e.slow > 0 ? Math.min(e.slowF ?? 1, 0.7) : 0.7; e.slow = 0.2; if (e.type !== "boss" && !e.heavy && !e.golem && d > 4) { const v = Math.min(d, 75 * (b.my ? 1.5 : 1) * dt); e.x += (dx / d) * v; e.y += (dy / d) * v; } }
    }
    if (b.tk <= 0) { b.tk = 0.15; for (const e of s.enemies) if (alive(e) && dist2(e, b) < (RD + e.r) ** 2) damage(s, e, b.tickD, "#b46bff", false, true); burst(s, b.x, b.y, 2, "#b46bff", 100, 2, 0.2); }
    if (b.mode === "hold" && b.hold <= 0) {
      if (b.my) {
        const x = b.x, y = b.y, R = 180 * 1.3, shock = () => { blast(s, x, y, R, b.endD, "#ffb02e", 0); s.fx.push({ kind: "ring", x, y, r: R, t: 0.5, life: 0.5, color: "#d9a6ff" }); s.shake = Math.max(s.shake, 0.5); for (const e of s.enemies) if (alive(e) && Math.hypot(e.x - x, e.y - y) < R + e.r && e.type !== "boss") { const d = Math.hypot(e.x - x, e.y - y) || 1; e.kx = (e.kx || 0) + (e.x - x) / d * 260; e.ky = (e.ky || 0) + (e.y - y) / d * 260; } };
        shock(); s.later.push({ t: 0.25, run: () => { shock(); for (const e of s.enemies) if (alive(e) && Math.hypot(e.x - x, e.y - y) < R + 60) { e.slowF = 0.5; e.slow = Math.max(e.slow, 2.5); } } });
      } else blast(s, b.x, b.y, 180, b.endD, "#b46bff", 0);
      b.life = 0;
    }
  } else if (b.kind === "chakL") {
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; b.arcT -= dt;
    if (!b.ret && Math.hypot(b.x - b.sx, b.y - b.sy) > 400) b.ret = true;
    if (b.ret) { const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy) || 1; b.vx = (dx / d) * 520; b.vy = (dy / d) * 520; if (d < 16) b.life = 0; }
    for (const e of s.enemies) if (alive(e) && dist2(e, b) < (e.r + b.r * 1.6) ** 2 && (b.ht.get(e) ?? 0) <= s.t) { b.ht.set(e, s.t + 0.3); damage(s, e, b.dmg, b.col); }
    b.tk -= dt;
    if (b.tk <= 0) {
      b.tk = 0.15; b.arcs = []; b.arcT = 0.15; const shock = (e) => { damage(s, e, b.lnD, "#9be7ff", false, true); if (e.type !== "boss" && !e.heavy) { e.slow = 0.3; e.slowF = 0.5; } };
      for (const o of b.grp) if (o !== b && o.life > 0 && b.gi < o.gi) {
        const dx = o.x - b.x, dy = o.y - b.y, l2 = dx * dx + dy * dy || 1;
        for (const e of s.enemies) if (alive(e)) { const t = Math.max(0, Math.min(1, ((e.x - b.x) * dx + (e.y - b.y) * dy) / l2)); if (Math.hypot(e.x - (b.x + dx * t), e.y - (b.y + dy * t)) < e.r + 6) shock(e); }
      }
      let n = 0; for (const e of s.enemies) if (n < 4 && alive(e) && dist2(e, b) < (130 + e.r) ** 2) { n++; shock(e); b.arcs.push({ x: e.x, y: e.y }); burst(s, e.x, e.y, 2, "#bfeaff", 90, 1.8, 0.2); }
    }
  }
}

// ====================================================================================================
// 11. 타겟팅 헬퍼 alive / nearest / densest / angDiff / inView
// (원본 App.jsx 1850~1859줄)
// ====================================================================================================
const alive = (e) => e.hp > 0 && !e.hidden;
const nearest = (s, n, range = 280) => s.enemies.filter((e) => alive(e) && dist2(e, s.p) < range ** 2).sort((a, b) => dist2(a, s.p) - dist2(b, s.p)).slice(0, n);
const densest = (s, from, range = 520) => { // 몬스터 최대 밀집 지점 (이웃 수가 가장 많은 적 주변의 무게중심)
  const v = s.enemies.filter((e) => alive(e) && dist2(e, from) < range ** 2).slice(0, 70); let bc = 0, bx = 0, by = 0;
  for (const e of v) { let c = 0, sx = 0, sy = 0; for (const o of v) if (dist2(o, e) < 130 * 130) { c++; sx += o.x; sy += o.y; } if (c > bc) { bc = c; bx = sx / c; by = sy / c; } }
  return bc ? { x: bx, y: by, n: bc } : null;
};
const angDiff = (a, b) => { const d = a - b; return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); };
const inView = (s, e) => Math.abs(e.x - s.p.x) < 200 / (s.zoom || 1) && Math.abs(e.y - s.p.y) < 290 / (s.zoom || 1);


// ====================================================================================================
// 12. fireWeapons — 모든 무기의 발사·휘두르기·다단 콤보·투사체 궤적·유도·관통·반사 (세라핌 블레이드 콤보 머신 포함)
// (원본 App.jsx 1860~2857줄)
// ====================================================================================================
function fireWeapons(s, dt) {
  const p = s.p, haste = Math.pow(0.96, s.passives.haste) * (s.hasteT > 0 ? 0.5 : 1) * (s.ult.sage > 0 ? 0.55 : 1) * (s.weapons.field >= 20 && s.wpick.field === "fieldTime" ? (s.wmyth && s.wmyth.field ? 0.85 : 0.9) : 1);
  const ready = (id, cd) => {
    s.cd[id] = (s.cd[id] ?? 0.2) - dt;
    if (s.cd[id] > 0) return false;
    s.cd[id] = cd * haste; return true;
  };
  const SZ = szm(s);
  const shoot = (o) => { snd(cur === "valkyrie" ? "vLaser" : cur === "karma" && s.karma && s.karma.form === 0 ? "kLaser" : cur === "blaster" ? "laser" : "shot"); return s.shots.push({ x: p.x, y: p.y, life: 1.1, seen: new Set(), r: 4, pierce: 1, kind: "bullet", ...o, ...(s.sizeUp ? { r: (o.r ?? 4) * (1 + s.sizeUp) } : {}) }); };
  const explode = (x, y, R, dmg, col) => {
    R *= SZ;
    s.fx.push({ kind: "boom", x, y, r: R, t: 0.35, life: 0.35 });
    burst(s, x, y, 12, col, 170, 3.2, 0.45);
    for (const e of s.enemies) if (alive(e) && Math.hypot(e.x - x, e.y - y) < R + e.r) damage(s, e, dmg, col);
    s.shake = Math.max(s.shake, 0.15);
  };
  let cur = null;
  for (const [id, lv] of Object.entries(s.weapons)) {
    sndFx(s); if (cur) tagAll(s, cur); cur = id; SRC = id;
    const q = P[id](lv, s.wpick[id]), col = wcol(id, lv), tr = tier(lv);
    if (s.wmyth && s.wmyth[id]) { q.myth = true; if (id === "lance") { if (q.lng) { q.cd *= 1.5; q.dmg *= 12; q.r *= 2.6; } else if (q.drill) { q.dmg *= MYTHK.dDmg * 1.6; q.cd *= 2 / 1.1; } } else if (id === "boomerang") { if (q.pp) { q.cd = 0.9; q.dmg *= 3.2; q.base *= 3.2; q.mp = true; } else if (q.hh) { q.cd = 2.8; q.dmg *= 2.2; q.base *= 2.2; q.my = true; } else if (q.ll) { q.cd = 1.4; q.dmg *= 2.4; q.base *= 2.4; q.mk = true; } } else if (id === "bomb") { if (q.mi) q.dmg *= 2.2; else if (q.tc) { q.cd = 3.0; q.dmg *= 2.4; } else if (q.ae) q.dmg *= 2.2; } else if (id === "blade") { if (q.plasma) { q.n = 10; q.R = 115; q.dmg *= 2.0; } else if (q.dim) { q.n = 6; q.dmg *= 2.5; } else if (q.twin) { q.n = 11; q.dmg *= 3.2; q.spinK *= 1.5; } } else if (id === "bolt") { if (q.zn) { q.cd = 0.4; q.base *= 2.3; q.dmg *= 2.3; q.mz = true; } else if (q.gi) { q.cd = 2.2; q.base *= 2.6; q.dmg *= 2.6; q.mg = true; } else if (q.cl) { q.base *= 3.0; q.dmg *= 3.0; q.mc = true; } } else if (id === "bee") { if (q.acid) q.dmg *= 2.4; else if (q.blast) q.dmg *= 2.5; else if (q.horn) { q.n = 18; q.dmg *= 2.5; } } else if (id === "fire") { if (q.tor) { q.cd = 1.8; q.fd *= 2.8; q.dmg *= 2.8; } else if (q.met) { q.cd = 2.25; q.fd *= 9.6; q.dmg *= 9.6; } else if (q.bur) { q.cd = 1.65; q.fd *= 6.4; q.dmg *= 6.4; } } else if (id === "field") mythField(s, q); }
    if (id === "blaster" && ready(id, q.cd)) {
      const [target] = nearest(s, 1, q.rng);
      if (!target) { s.cd[id] = 0.1; continue; }
      const base = Math.atan2(target.y - p.y, target.x - p.x), c = Math.cos(base), sn = Math.sin(base);
      if (q.gatling) {
        const a = base + (Math.random() - 0.5) * 0.26; // 살짝 흩어지는 난사
        shoot({ vx: Math.cos(a) * 560, vy: Math.sin(a) * 560, dmg: q.dmg, r: 2.7, kind: "bullet", col, head: q.head, trail: true, life: q.rng / 560, pierce: q.pierce });
        for (let k = 0; k < 2; k++) { const a2 = base + (Math.random() - 0.5) * 0.34; shoot({ vx: Math.cos(a2) * 560, vy: Math.sin(a2) * 560, dmg: q.dmg, r: 2.7, kind: "bullet", col, head: q.head, trail: false, life: q.rng / 560, pierce: q.pierce }); }
        s.fx.push({ kind: "muzzle", x: p.x + c * 16, y: p.y + sn * 16, a: base, t: 0.06, life: 0.06, color: col });
        if (Math.random() < 0.4) burst(s, p.x + c * 16, p.y + sn * 16, 1, "#ffd24a", 90, 2, 0.2);
        continue;
      }
      for (let i = 0; i < q.shots; i++) {
        const a = base + (i - (q.shots - 1) / 2) * 0.13;
        shoot({ vx: Math.cos(a) * 340, vy: Math.sin(a) * 340, dmg: q.dmg, r: 3 + tr * 0.6, kind: "bullet", col, head: q.head, trail: tr >= 1, life: q.rng / 340, pierce: q.pierce });
      }
      s.fx.push({ kind: "muzzle", x: p.x + c * 14, y: p.y + sn * 14, a: base, t: 0.1, life: 0.1, color: col });
      burst(s, p.x + c * 14, p.y + sn * 14, 2 + tr, col, 90, 2, 0.2);
    }
    if (id === "sword" && s.ult.axe > 0) { // 궁극기: 황금 레이피어 난무 (보스 우선, 넉백 없음, 3배 출혈, 풍압으로 탄환 삭제)
      s.axeT = (s.axeT ?? 0) - dt;
      if (s.axeT <= 0) {
        s.axeT = 0.045; const R = 215, dm = (20 + lv * 4) * 1.5 * 0.6;
        const bossNear = s.boss && alive(s.boss) && Math.hypot(s.boss.x - p.x, s.boss.y - p.y) < R + s.boss.r ? s.boss : null;
        let tg = bossNear;
        if (!tg) { const pool = s.enemies.filter((e) => alive(e) && Math.hypot(e.x - p.x, e.y - p.y) < R + e.r); if (pool.length) tg = pool[Math.floor(Math.random() * pool.length)]; }
        const a = (tg ? Math.atan2(tg.y - p.y, tg.x - p.x) : Math.random() * 6.283) + (Math.random() - 0.5) * 0.3;
        const ca = Math.cos(a), sa = Math.sin(a), ox = (Math.random() - 0.5) * 26, oy = (Math.random() - 0.5) * 26, x0 = p.x + ox, y0 = p.y + oy; // 찌르는 위치를 조금씩 흩뜨림
        for (const e of s.enemies) {
          if (!alive(e)) continue;
          const t = Math.max(0, Math.min(R, (e.x - x0) * ca + (e.y - y0) * sa));
          if (Math.hypot(e.x - (x0 + ca * t), e.y - (y0 + sa * t)) > e.r + 9) continue;
          damage(s, e, dm, "#ffd24a", false, true); if (s.fx.length < 200) s.fx.push({ kind: "kslash", x: e.x, y: e.y, a: Math.random() * 3.14, len: e.r * 1.6 + 14, t: 0.16, life: 0.16, col: "#bff6ff" });
          if (e.hp > 0) { e.bleed = 3; e.bleedD = Math.max(e.bleedD || 0, dm * 0.16 * 3); e.bleedT = Math.min(e.bleedT || 0.5, 0.5); e.bleedSrc = "sword"; } // 넉백 없음
        }
        s.fx.push({ kind: "stab", a, len: R, t: 0.22, life: 0.22, color: "#ffd24a", tier: 3, tri: true, ox, oy, wind: true });
        burst(s, x0 + ca * R * 0.9, y0 + sa * R * 0.9, 2, "#ffe48a", 100, 2.2, 0.25);
        if (s.foeShots.length) s.foeShots = s.foeShots.filter((b) => { // 풍압: 찌르는 선 주변과 몸 근처의 탄환 삭제
          const tt = Math.max(0, Math.min(R, (b.x - x0) * ca + (b.y - y0) * sa));
          return Math.hypot(b.x - (x0 + ca * tt), b.y - (y0 + sa * tt)) > 46 && Math.hypot(b.x - p.x, b.y - p.y) > 70;
        });
      }
      continue;
    }
    if (id === "twinblade") { // 세라핌 블레이드: 순수 근접 콤보 사이클 (2연타 → 헤비 클리브 → 스핀 → 더블 슬래시 → 추진) → 짧은 재정비
      const T = (s.tb ??= { n: 0, an: null, slow: 1 }); p.tb = T; T.S = q.S; T.R = q.R * SZ;
      const R = q.R * SZ, sc = Math.max(0.3, Math.min(1, haste)) / q.asp, PAL_G = ["#E65100", "#FF6F00", "#FFB300", "#FFF8D6"], PAL_R = ["#7F0000", "#D50000", "#FF4D4D", "#FFE5E5"];
      if (T.an) { T.an.t += dt; if (T.an.t >= T.an.dur) T.an = null; }
      const inR = (e) => alive(e) && Math.hypot(e.x - p.x, e.y - p.y) <= R + e.r;
      const clearBullets = (test) => { if (s.foeShots.length) s.foeShots = s.foeShots.filter((b) => !test(b.x - p.x, b.y - p.y, 4)); };
      const startStep = (k) => {
        let a = Math.atan2(p.fy || 0, p.fx || 0); if (!p.fx && !p.fy) a = Math.PI / 2;
        if (q.auto) { let bd = 1e9, tg = null; for (const e of s.enemies) { if (!inR(e)) continue; const d = Math.hypot(e.x - p.x, e.y - p.y); if (d < bd) { bd = d; tg = e; } } if (tg) a = Math.atan2(tg.y - p.y, tg.x - p.x); }
        const dur = (k === 3 ? 0.55 : k === 4 ? 0.5 : k === 5 ? q.rep * 0.55 : 0.3) * sc, ca = Math.cos(a), sa = Math.sin(a), x0 = p.x, y0 = p.y;
        T.an = { k, t: 0, dur, a, R, r: q.rep };
        const kn = q.kn[k], mul = q.mul[k], red = k === 5, col2 = red ? "#ff4d4d" : col;
        const inZone = (dx, dy, pad) => { // 이 단계의 판정 영역(적 탄환 삭제에도 같이 쓴다)
          const d = Math.hypot(dx, dy);
          if (k === 4) return d <= R + pad;
          if (k === 6) { const al = dx * Math.cos(a) + dy * Math.sin(a), ac = Math.abs(-dx * Math.sin(a) + dy * Math.cos(a)); return al > -pad - 10 && al <= 110 + R * 0.3 + pad && ac <= 30 + pad; }
          let da = Math.atan2(dy, dx) - a; da = Math.atan2(Math.sin(da), Math.cos(da));
          return d <= R + pad && (d < pad + 14 || Math.abs(da) <= (k === 3 ? 1.1 : k === 5 ? 1.2 : 0.95));
        };
        const zone = (m) => {
          const ox = k === 6 ? x0 : p.x, oy = k === 6 ? y0 : p.y; let any = false;
          for (const e of s.enemies) {
            if (!alive(e)) continue; const dx = e.x - ox, dy = e.y - oy;
            if (!inZone(dx, dy, e.r)) continue; any = true;
            damage(s, e, q.dmg * m, col2);
            if (e.type !== "boss") { const d = Math.hypot(dx, dy) || 1, kd = k === 6 ? [ca, sa] : [dx / d, dy / d]; e.kx += kd[0] * kn; e.ky += kd[1] * kn; }
            if (e.type !== "boss" && !e.heavy && !e.golem) e.stun = Math.max(e.stun || 0, k === 3 && q.stun ? 1.2 : 0.25); // 경직(헤비 클리브 Lv.13+는 기절)
          }
          clearBullets((dx, dy, pad) => inZone(dx - (ox - p.x), dy - (oy - p.y), pad));
          if (any && (k === 3 || k === 5 || k === 6)) s.hs = Math.max(s.hs || 0, 0.07);
          burst(s, k === 4 ? p.x : p.x + ca * R * 0.45, k === 4 ? p.y : p.y + sa * R * 0.45, 4 + (k >= 3 ? 3 : 0), col2, 130, 2.6, 0.3);
        };
        if (k === 6) s.later.push({ t: 0.12 * dur, run: () => { const dd = 100 * (1 + Math.min(1, Math.max(0, pMaxSpd(s) / 132 - 1) / 0.76)); p.dash = { vx: ca * dd / 0.15, vy: sa * dd / 0.15, t: 0.15 }; /* 대쉬 거리: 기본 100px, 이동 속도 풀업(+76%) 시 200px */ p.fx = ca; p.fy = sa; s.kinv = Math.max(s.kinv || 0, 0.2); } }); // 추진: 휘두름 시작과 동시에 0.15초간 100px 실제 대쉬 + 0.2초 무적
        const hit = (f, m) => s.later.push({ t: f * dur, run: () => zone(m) });
        if (k === 4) { hit(0.2, mul); hit(0.3, mul); hit(0.4, mul); }
        else if (k === 5) { for (let c = 0; c < q.rep; c++) { const f = 0.12 + 0.32 * (c + 0.5) / q.rep; hit(f, mul); hit(f + 0.01, mul); } }
        else if (k === 3) { hit(0.28, mul / 2); hit(0.285, mul / 2); } // X자 교차: 두 검이 만나는 순간 2회 타격
        else hit(k === 6 ? 0.26 : 0.28, mul);
        const PF = ["", "melee/sword-slash", "melee/sword-slash", "melee/double-slash", "melee/spin-slash", "melee/double-slash", "melee/thrust"][k];
        const nfx = k === 5 ? q.rep : 1, STK = { "melee/sword-slash": 0.06, "melee/double-slash": 0.1, "melee/spin-slash": 0.17, "melee/thrust": 0.07 }; // strike: 이펙트 안에서 "맞는 순간"의 시각
        const GEO = { "melee/sword-slash": [6, -26, R / 76], "melee/double-slash": [34, -23, R / 90], "melee/spin-slash": [0, -17, R / 50], "melee/thrust": [42, -20, R / 73] }[PF]; // 이펙트의 시각적 중심(로컬)과 크기
        for (let c = 0; c < nfx; c++) { // 이펙트 시작 시각 = 타격 시각 - strike: 검이 가장 크게 휘두르는 프레임에 이펙트의 타격 순간이 정확히 겹친다
          const hitT = (k === 5 ? 0.12 + 0.32 * (c + 0.5) / q.rep : k === 4 ? 0.3 : k === 6 ? 0.26 : 0.28) * dur, fd = k === 5 ? 0.3 * sc : dur;
          s.fx.push({ kind: "tbarc", k, a, R, S: q.S, t: 1.2, life: 1.2, hitT, strike: STK[PF], fs: hitT - 0.28 * fd, dur: fd, color: col2, pf: PF, flip: k === 2, pal: red ? PAL_R : PAL_G, sc: GEO[2] * (k === 5 ? 1.5 : 1), po: k === 5 ? { thin: 0.5 } : undefined, cc: [GEO[0], GEO[1]], d: k === 4 ? 0 : R * 0.45 });
        }
        snd("slash");
      };
      if (T.cyc) {
        const C = T.cyc;
        const early = !!T.an && T.an.k === 5 && C.steps[C.i] === 6 && T.an.t >= T.an.dur * 0.44; // 5타 베기가 끝나는 즉시 6타 추진 (회수 모션 대기 없음)
        if (!T.an || early) { if (!early && C.gap > 0) C.gap -= dt; else if (C.i < C.steps.length) { startStep(C.steps[C.i++]); C.gap = early ? 0 : 0.04; } else { T.cyc = null; s.cd[id] = q.cd * haste / q.asp; } }
      } else if (ready(id, q.cd / q.asp)) { if (!s.enemies.some(inR)) s.cd[id] = 0.1; else T.cyc = { steps: q.steps, i: 0, gap: 0 }; }
      continue;
    }
    if (id === "sword" && ready(id, q.cd)) {
      const [target] = nearest(s, 1, q.len + 50);
      if (!target) { s.cd[id] = 0.1; continue; }
      s.slashN++;
      if (false) {
        const a0 = Math.atan2(target.y - p.y, target.x - p.x);
        s.fx.push({ kind: "spin", a0, len: q.len, t: 0.8, life: 0.8, turns: 2, color: col });
        for (let h = 0; h < 8; h++) s.later.push({ t: 0.06 + h * 0.1, run: () => {
          for (const e of s.enemies) {
            if (!alive(e)) continue;
            const dd = Math.hypot(e.x - p.x, e.y - p.y);
            if (dd > q.len + e.r + 8) continue;
            damage(s, e, q.dmg * 0.55, col);
            if (e.type !== "boss") { e.kx += ((e.x - p.x) / (dd || 1)) * 150; e.ky += ((e.y - p.y) / (dd || 1)) * 150; }
          }
          const a = a0 + (h / 8) * Math.PI * 4; burst(s, p.x + Math.cos(a) * q.len, p.y + Math.sin(a) * q.len, 3, col, 90, 2.6, 0.3);
        } });
        continue;
      }
      const swing = (h) => { // 검으로 찌르기: 좁은 직선 범위, 높은 피해
        const [tg] = nearest(s, 1, q.len + 60); // 찌를 때마다 가까운 적을 향해 다시 조준(유도)
        const a = (tg ? Math.atan2(tg.y - p.y, tg.x - p.x) : Math.atan2(p.fy, p.fx)) + (q.trident ? (Math.random() - 0.5) * 0.3 : 0), ca = Math.cos(a), sa = Math.sin(a);
        s.fx.push({ kind: "stab", a, len: q.len, t: 0.3, life: 0.3, color: col, tier: tr, tri: !!q.trident });
        s.later.push({ t: 0.07, run: () => {
          for (const e of s.enemies) {
            if (!alive(e)) continue;
            const dx = e.x - p.x, dy = e.y - p.y, along = dx * ca + dy * sa, across = Math.abs(-dx * sa + dy * ca);
            if (along < -e.r || along > q.len * SZ + e.r || across > e.r + (q.trident ? 4.5 : 5.6) * SZ) continue;
            e.kx += ca * q.knock; e.ky += sa * q.knock;
            damage(s, e, q.dmg * 1.8, col);
          }
          burst(s, p.x + ca * q.len, p.y + sa * q.len, 3 + tr, col, 110, 2.6, 0.3);
        } });
      };
      swing(0);
      for (let h = 1; h < q.hits; h++) s.later.push({ t: h * q.gap, run: () => swing(h) }); // 같은 방향으로 연속 베기(다음 공격은 이 연속 동작이 끝난 뒤에만)
    }
    if (id === "bow" && ready(id, q.cd)) {
      const found = nearest(s, Math.max(1, q.shots), q.rng);
      if (!found.length) { s.cd[id] = 0.1; continue; }
      s.volleyN++;
      const base = Math.atan2(found[0].y - p.y, found[0].x - p.x);
      for (let i = 0; i < q.shots; i++) {
        let a, tgt = null;
        if (q.homing) { // 유도탄: 화살마다 서로 다른 적을 노린다
          tgt = found[i % found.length];
          a = Math.atan2(tgt.y - p.y, tgt.x - p.x) + (i >= found.length ? (i % 2 ? 1 : -1) * 0.1 * Math.ceil((i - found.length + 1) / 2) : 0);
        } else a = base + (i - (q.shots - 1) / 2) * 0.11;
        shoot({ vx: Math.cos(a) * 540, vy: Math.sin(a) * 540, dmg: q.dmg, pierce: q.pierce, r: 5, kind: "arrow", col, bleed: true, homing: q.homing, tgt, trail: tr >= 1, life: q.rng / 540, knock: BOW_KNOCK });
      }
      s.fx.push({ kind: "muzzle", x: p.x + Math.cos(base) * 12, y: p.y + Math.sin(base) * 12, a: base, t: 0.1, life: 0.1, color: col });
    }
    if (id === "blade") { // 회전 톱날 (최종: 플라즈마 실드 / 차원 절단기 / 체인소우 런처)
      s.spinK = q.spinK;
      let R = q.R;
      if (q.dim && q.myth) { const u = (s.t % 1.25) / 1.25; R = 110 + 140 * Math.sin(Math.PI * u); } else if (q.dim) { const ph = s.t % 2; if (ph >= 1.25) R = 100 + 140 * Math.sin(Math.PI * (ph - 1.25) / 0.75); } // 1.25초마다 0.75초 팽창
      const fireSl = !!(q.dim && q.myth) && (s.t % 1.25) / 1.25 >= 0.5 && !s.slashed; if (fireSl) s.slashed = true; else if (q.dim && q.myth && R <= 130 && (s.t % 1.25) / 1.25 < 0.5) s.slashed = false; /* 1주기 1회 잠금: 반경 130px 이하로 수축해야 해제 */ s.sawLink = !!(q.plasma && q.myth);
      s.sawR = R; s.sawDraw = [];
      const hitR = (q.twin ? 17 : q.dim ? 22 : q.plasma ? 15 : 14) * SZ, hitCd = q.twin ? 0.25 : q.plasma ? 0.15 : q.sparks ? 0.3 : 0.4;
      const colv = q.plasma ? (q.myth ? "#00F0FF" : "#4fb8ff") : q.dim ? (q.myth ? "#D500F9" : "#b46bff") : col;
      if (q.chain) {
        while (s.sawS.length < q.n) s.sawS.push({ st: "orbit", x: p.x, y: p.y, t: 0 });
        s.sawS.length = q.n; s.sawL -= dt;
        if (s.sawL <= 0) { // 0.8초마다 1개 사출 (보스/엘리트 우선)
          const idle = s.sawS.find((v) => v.st === "orbit"), cand = s.enemies.filter((e) => alive(e) && dist2(e, p) < 460 ** 2);
          if (idle && cand.length) {
            const pri = cand.filter((e) => e.type === "boss" || e.heavy), pool = pri.length ? pri : cand;
            pool.sort((a, b) => dist2(a, p) - dist2(b, p)); idle.st = "out"; idle.tg = pool[0]; idle.tx = pool[0].x; idle.ty = pool[0].y; s.sawL = 0.8 * haste;
          } else s.sawL = 0.1;
        }
      } else s.sawS = [];
      for (let i = 0; i < q.n; i++) {
        if (q.twin && i === 0) s.twW = (s.twW || 0) + dt * 2.4;
        let my = null; if (q.twin && q.myth) { const tier = i < 3 ? 0 : i < 7 ? 1 : 2, cnt = [3, 4, 4][tier], idx = i - [0, 3, 7][tier]; my = { a: (tier === 1 ? -1 : 1) * s.spin * (tier === 2 ? 1.25 : 1) + Math.PI * 2 * idx / cnt + tier * 0.4, R: [80, 130, 180][tier], tier }; }
        const inner = my ? my.tier !== 1 : i < 3, a = my ? my.a : q.twin ? (inner ? s.spin : -s.spin) + (Math.PI * 2 * (i % 3)) / 3 + (inner ? 0 : 0.5) : s.spin + (Math.PI * 2 * i) / q.n, Ri = my ? my.R : q.twin ? (inner ? 105 + 45 * Math.sin(s.twW || 0) : 105 - 45 * Math.sin(s.twW || 0)) : R, ox = p.x + Math.cos(a) * Ri, oy = p.y + Math.sin(a) * Ri;
        let x = ox, y = oy, hitHere = true;
        const sw = q.chain ? s.sawS[i] : null;
        if (sw) {
          if (sw.st === "orbit") { sw.x = ox; sw.y = oy; }
          else if (sw.st === "out") {
            if (sw.tg && alive(sw.tg)) { sw.tx = sw.tg.x; sw.ty = sw.tg.y; }
            const dx = sw.tx - sw.x, dy = sw.ty - sw.y, d = Math.hypot(dx, dy) || 1, v = Math.min(d, 720 * dt);
            sw.x += (dx / d) * v; sw.y += (dy / d) * v;
            if (d < 14) { sw.st = "stay"; sw.t = 1.0; sw.k = 0; }
          } else if (sw.st === "stay") {
            sw.t -= dt; sw.k -= dt; hitHere = false;
            if (sw.k <= 0) { sw.k = 0.1; for (const e of s.enemies) if (alive(e) && dist2(e, sw) < (60 + e.r) ** 2) damage(s, e, q.dmg * 0.4, colv, false, true); burst(s, sw.x, sw.y, 2, "#ffb0a0", 120, 2.4, 0.25); }
            if (sw.t <= 0) sw.st = "back";
          } else if (sw.st === "back") {
            const dx = ox - sw.x, dy = oy - sw.y, d = Math.hypot(dx, dy) || 1, v = Math.min(d, 800 * dt);
            sw.x += (dx / d) * v; sw.y += (dy / d) * v; if (d < 14) sw.st = "orbit";
          }
          x = sw.x; y = sw.y;
        }
        s.sawDraw.push({ x, y, col: q.twin ? (inner ? "#ff2a45" : "#e8c860") : colv, dir: q.twin && !inner ? -1 : 1, big: q.dim ? 1.7 : q.twin ? 1.2 : 1, orb: !sw || sw.st === "orbit", a, R: Ri, stay: !!sw && sw.st === "stay", chain: q.chain });
        if (q.sparks && Math.random() < 0.5) burst(s, x, y, 1, colv, 60, 2.2, 0.3);
        if (fireSl) { const sa = Math.atan2(y - p.y, x - p.x); s.shots.push({ x, y, life: 0.65, seen: new Set(), r: 24, pierce: 9999, kind: "dslash", chk: true, vx: Math.cos(sa) * 475, vy: Math.sin(sa) * 475, dmg: q.dmg, col: "#D500F9", ht: new Set() }); }
        if (q.plasma && s.foeShots.length) { const n0 = s.foeShots.length; s.foeShots = s.foeShots.filter((b) => (b.x - x) ** 2 + (b.y - y) ** 2 > 24 ** 2); if (s.foeShots.length < n0) snd("deflect"); } // 탄막 파괴
        if (!hitHere) continue;
        for (const e of s.enemies) {
          if (e.sawT <= 0 && alive(e) && (e.x - x) ** 2 + (e.y - y) ** 2 < (e.r + hitR) ** 2) {
            e.sawT = hitCd * haste; damage(s, e, q.dmg, colv);
            if (q.plasma) { const d = Math.hypot(e.x - p.x, e.y - p.y) || 1; e.kx += ((e.x - p.x) / d) * 130; e.ky += ((e.y - p.y) / d) * 130; }
            if (q.dim) { e.slow = 2; e.slowF = 0.5; }
            if (q.twin && q.myth) { burst(s, x, y, 6, "#ff3b2a", 200, 2.6, 0.3); burst(s, x, y, 3, "#ffd24a", 220, 2.2, 0.3); const hx = e.x, hy = e.y; for (let k = 1; k <= 3; k++) s.later.push({ t: k * 0.1, run: () => { for (const o of s.enemies) if (alive(o) && Math.hypot(o.x - hx, o.y - hy) < 70 + o.r) damage(s, o, q.dmg * 0.18, "#ff6a3a", false, true); } }); }
            if (q.sparks) burst(s, x, y, 5, "#ffd24a", 150, 2.4, 0.35);
          }
        }
      }
    }
    if (id === "blade" && q.plasma && q.myth && s.sawDraw.length > 2) { // 플라즈마 체인: 인접 톱날 사이 선분이 탄환 삭제
      const D = s.sawDraw; if (s.foeShots.length) for (let i = 0; i < D.length; i++) { const A = D[i], B = D[(i + 1) % D.length], dx = B.x - A.x, dy = B.y - A.y, l2 = dx * dx + dy * dy || 1; s.foeShots = s.foeShots.filter((f) => { const u = Math.max(0, Math.min(1, ((f.x - A.x) * dx + (f.y - A.y) * dy) / l2)); return Math.hypot(f.x - (A.x + dx * u), f.y - (A.y + dy * u)) > 8; }); }
    }
    if (id === "bolt" && q.fin) {
      if (q.mz) { // 신화: 번개 사슬 단계
        s.chains = (s.chains ?? []).filter((c) => (c.t -= dt) > 0);
        for (const c of s.chains) { c.tk -= dt; if (c.tk > 0) continue; c.tk = 0.25; const dx = c.x2 - c.x1, dy = c.y2 - c.y1, l2 = dx * dx + dy * dy || 1;
          for (const e of s.enemies) if (alive(e)) { const u = Math.max(0, Math.min(1, ((e.x - c.x1) * dx + (e.y - c.y1) * dy) / l2)); if (Math.hypot(e.x - (c.x1 + dx * u), e.y - (c.y1 + dy * u)) < e.r + 8) { damage(s, e, q.base * 0.14, "#ffd700", false, true); e.slow = 0.4; e.slowF = Math.min(e.slow > 0 && e.slowF ? e.slowF : 1, 0.5); if (e.type !== "boss" && !e.heavy) e.stun = Math.max(e.stun || 0, 0.25); } } }
      }
      if (q.cl && q.mc) { // 신화: 쌍극 뇌운 — 5초 백운(탄환 요격·정전기 충전) ↔ 5초 흑운(번개 사냥), 0.4초 크로스페이드
        const c = s.dcloud ??= { x: p.x, y: p.y - 44, vx: 0, vy: 0, fl: 0, g: 5, bt: 0, bk: 0, chg: 0, bonus: 0, black: false };
        const tx0 = p.x, ty0 = p.y - 44 + Math.sin(s.t * 3) * 3;
        c.vx += ((tx0 - c.x) * 38 - c.vx * 7) * dt; c.vy += ((ty0 - c.y) * 38 - c.vy * 7) * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.fl = Math.max(0, c.fl - dt);
        c.g = Math.min(5, c.g + dt); // 변신 쿨타임 게이지 (5초)
        if (c.black) { c.bt += dt; if (c.bt >= 5) { c.black = false; c.chg = 0; c.bonus = 0; c.g = 0; c.fl = 0.15; } } // 흑운 5초 지속 후 자동 복귀 → 정전기 초기화 + 5초 쿨타임
        c.bk = Math.max(0, Math.min(1, c.bk + (c.black ? dt : -dt) / 0.4));
        const bonus = c.black ? c.bonus : 0;
        if (ready("dcloud", 0.127 / (1 + bonus))) {
          const RG = 100, RB = 150;
          if (!c.black) { // 백운: 100px 안 적 탄환 요격 → 정전기 +1
            let bl = null, bd = RG; for (const b of s.foeShots) { const d = Math.hypot(b.x - p.x, b.y - p.y); if (d < bd) { bd = d; bl = b; } }
            if (bl) { s.foeShots = s.foeShots.filter((b) => b !== bl); c.fl = 0.15; c.chg = Math.min(15, c.chg + 1); s.fx.push({ kind: "cloudbolt", x1: c.x, y1: c.y + 11, x2: bl.x, y2: bl.y, t: 0.22, life: 0.22, c1: "#7CE8FF", c2: "#FFFFFF" }); burst(s, bl.x, bl.y, 4, "#bdf3ff", 130, 2, 0.25); } else s.cd.dcloud = 0.05;
          } else { // 흑운: 150px 안 적 번개 (정전기 보너스: 피해·연사)
            const pool = s.enemies.filter((e) => alive(e) && dist2(e, p) < (RB + e.r) ** 2);
            const tg = s.boss && alive(s.boss) && pool.includes(s.boss) ? s.boss : pool.sort((a, b) => dist2(a, p) - dist2(b, p))[0];
            if (tg) { damage(s, tg, q.base * 3.5 * (1 + bonus), "#FFE600"); c.fl = 0.15; s.fx.push({ kind: "cloudbolt", x1: c.x, y1: c.y + 11, x2: tg.x, y2: tg.y, t: 0.22, life: 0.22, c1: "#FFE600", c2: "#FFFDE0" }); burst(s, tg.x, tg.y, 5, "#FFE600", 150, 2, 0.25); } else s.cd.dcloud = 0.05;
          }
        }
      } else if (q.cl) { // 뇌운 펫: 관성 추적 + 근접 자동 저격
        const c = s.cloud ??= { x: p.x, y: p.y - 40, vx: 0, vy: 0, fl: 0 };
        const tx0 = p.x, ty0 = p.y - 40 + Math.sin(s.t * 3) * 3; // 머리 바로 위 상공
        c.vx += ((tx0 - c.x) * 38 - c.vx * 7) * dt; c.vy += ((ty0 - c.y) * 38 - c.vy * 7) * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.fl = Math.max(0, c.fl - dt);
        if (ready("cloud", 0.127)) {
          const RG = 154; // 인식 사거리, 탄환 요격은 그 50%
          let bl = null, bd = RG * 0.5; for (const b of s.foeShots) { const d = Math.hypot(b.x - p.x, b.y - p.y); if (d < bd) { bd = d; bl = b; } } // 1순위: 요격 범위 안 적 탄환
          if (bl) { s.foeShots = s.foeShots.filter((b) => b !== bl); c.fl = 0.15; s.fx.push({ kind: "cloudbolt", x1: c.x, y1: c.y + 8, x2: bl.x, y2: bl.y, t: 0.22, life: 0.22 }); burst(s, bl.x, bl.y, 5, "#b9a6ff", 140, 2, 0.25); }
          else {
            const pool = s.enemies.filter((e) => alive(e) && dist2(e, p) < (RG + e.r) ** 2);
            const tg = s.boss && alive(s.boss) && pool.includes(s.boss) ? s.boss : pool.sort((a, b) => dist2(a, p) - dist2(b, p))[0]; // 2순위 보스, 3순위 가장 가까운 일반 몬스터
            if (tg) { damage(s, tg, q.base * 3.5, "#9b7bff"); c.fl = 0.15; s.fx.push({ kind: "cloudbolt", x1: c.x, y1: c.y + 8, x2: tg.x, y2: tg.y, t: 0.22, life: 0.22 }); burst(s, tg.x, tg.y, 4, "#b9a6ff", 130, 2, 0.25); }
            else s.cd.cloud = 0.05;
          }
        }
      } else if (q.zn) { // 뇌전의 감전 지대
        if (ready(id, q.cd)) {
          const v = s.enemies.filter((e) => alive(e) && dist2(e, p) < 410 ** 2); if (!v.length) { s.cd[id] = 0.1; continue; }
          if (q.mz) { const t = v[Math.floor(Math.random() * v.length)], x = t.x, y = t.y, R = 95;
            s.fx.push({ kind: "bolt", x, y, t: 0.7, life: 0.7, color: "#ffd700", tier: 3 }); blast(s, x, y, R, q.base * 0.85, "#ffd700", 0);
            s.zones.push({ x, y, r: R, t: 3.5, life: 3.5, dmg: q.base * 0.25, tick: 0.5, every: 0.5, col: "#ffd700", elec: true, gold: true, slow: 0.5, stunT: 0.25, src: id });
            s.chains ??= []; for (const z of s.zones) if (z.gold && z.t > 0.6 && (z.x !== x || z.y !== y) && Math.hypot(z.x - x, z.y - y) < 280) { s.chains.push({ x1: x, y1: y, x2: z.x, y2: z.y, t: Math.min(3.5, z.t), tk: 0.1 }); } if (s.chains.length > 60) s.chains.splice(0, s.chains.length - 60);
          } else
          for (const t of [v[Math.floor(Math.random() * v.length)]]) { const x = t.x, y = t.y; s.fx.push({ kind: "bolt", x, y, t: 0.7, life: 0.7, color: "#6bbcff", tier: tr }); blast(s, x, y, 76, q.base * 0.85, "#6bbcff", 0); s.zones.push({ x, y, r: 76, t: 2, life: 2, dmg: q.base * 0.25, tick: 0.5, every: 0.5, col: "#6bbcff", elec: true, slow: 0.5, stunT: 0.25, src: id }); }
          if (s.zones.length > 150) s.zones.splice(0, s.zones.length - 150);
        }
      } else if (q.gi) { // 천벌의 거대 뇌격
        if (ready(id, q.cd)) {
          const v = s.enemies.filter((e) => alive(e) && dist2(e, p) < 470 ** 2); if (!v.length) { s.cd[id] = 0.2; continue; }
          const tg = s.boss && alive(s.boss) ? s.boss : v.filter((e) => e.heavy).sort((a, b) => b.max - a.max)[0] ?? v.sort((a, b) => b.max - a.max)[0];
          const x = tg.x, y = tg.y;
          if (q.mg) {
            for (let k = 0; k < 3; k++) s.later.push({ t: k * 0.18, run: () => {
              s.fx.push({ kind: "bolt", x, y, t: 0.8, life: 0.8, color: "#ffd24a", tier: 3, big: true, bw: 2.25 * 1.3 }); s.fx.push({ kind: "spiral", x, y, t: 0.5, life: 0.5 });
              blast(s, x, y, 211, q.base * 4.8 * 0.7, "#ffd24a", 0); s.shake = Math.max(s.shake, 0.25); burst(s, x, y, 14, "#fff3c4", 200, 3, 0.4);
              if (k === 2) {
                s.fx.push({ kind: "gwave", x, y, t: 0.5, life: 0.5, R: 220 }); s.shake = Math.max(s.shake, 0.5); const hit = new Set();
                for (let j = 1; j <= 5; j++) s.later.push({ t: j * 0.1, run: () => { const Rk = 220 * j / 5; for (const e of s.enemies) if (alive(e) && !hit.has(e)) { const dx = e.x - x, dy = e.y - y, d = Math.hypot(dx, dy); if (d > Rk + 10) continue; const an = Math.atan2(dy, dx), df = Math.abs(((an + Math.PI / 8) % (Math.PI / 4) + Math.PI / 4) % (Math.PI / 4) - Math.PI / 8); if (d * Math.sin(df) < e.r + 22) { hit.add(e); damage(s, e, q.base * 1.4, "#ffe27a"); } } } });
              }
            } });
          } else {
          s.fx.push({ kind: "bolt", x, y, t: 0.8, life: 0.8, color: "#ffd24a", tier: 3, big: true, bw: 2.25 });
          blast(s, x, y, 211, q.base * 4.8, "#ffd24a", 0); s.shake = Math.max(s.shake, 0.18); burst(s, x, y, 16, "#fff3c4", 200, 3, 0.4); }
        }
      }
    } else if (id === "bolt" && q.storm && ready(id, q.cd)) { // 뇌신의 폭풍: 초고속 벼락비 + 튕기는 전류
      const zz = s.zoom || 1;
      for (let i = 0; i < 8; i++) {
        const x = p.x + ((Math.random() * 2 - 1) * 170) / zz, y = p.y + ((Math.random() * 2 - 1) * 250) / zz;
        s.later.push({ t: i * 0.035, run: () => {
          s.fx.push({ kind: "bolt", x, y, t: 0.7, life: 0.7, color: col, tier: tr }); burst(s, x, y, 8, col, 150, 3, 0.4);
          const near = s.enemies.filter((e) => alive(e) && Math.hypot(e.x - x, e.y - y) < 40 + e.r);
          for (const e of near) damage(s, e, q.dmg, col);
          let from = near[0] ?? null; const hit = new Set(near);
          for (let c = 0; c < q.chain && from; c++) { // 전류가 튕김
            const nx = s.enemies.filter((v) => alive(v) && !hit.has(v) && dist2(v, from) < 140 ** 2).sort((a, b) => dist2(a, from) - dist2(b, from))[0];
            if (!nx) break; hit.add(nx);
            s.fx.push({ kind: "arc", x: from.x, y: from.y, x2: nx.x, y2: nx.y, t: 0.2, life: 0.2, color: col }); damage(s, nx, q.dmg * 0.7, col); from = nx;
          }
        } });
      }
    } else if (id === "bolt" && ready(id, q.cd)) {
      const pool = s.enemies.filter((e) => alive(e) && dist2(e, p) < 300 ** 2);
      for (let i = 0; i < q.n && pool.length; i++) {
        const [e] = pool.splice(Math.floor(Math.random() * pool.length), 1);
        s.fx.push({ kind: "bolt", x: e.x, y: e.y, t: 0.7, life: 0.7, color: col, tier: tr, big: q.zeus });
        burst(s, e.x, e.y, q.zeus ? 16 : 8, col, 150, 3, 0.4);
        damage(s, e, q.dmg, col);
        const SR = q.zeus ? 80 : 46; // 낙뢰 스플래시
        if (q.zeus) { s.elec.push({ x: e.x, y: e.y, r: 58, t: 3, life: 3, hold: true, dmg: q.dmg * 0.1, hit: new Set(), tk: 0 }); if (s.elec.length > 40) s.elec.shift(); }
        s.fx.push({ kind: "ring", x: e.x, y: e.y, r: SR, t: 0.25, life: 0.25, color: col });
        for (const o of s.enemies) if (o !== e && alive(o) && dist2(o, e) < (SR + o.r) ** 2) damage(s, o, q.dmg * 0.6, col);
        let from = e;
        const hit = new Set([e]);
        for (let c = 0; c < q.chain; c++) {
          const next = s.enemies.filter((v) => alive(v) && !hit.has(v) && dist2(v, from) < 95 ** 2).sort((a, b) => dist2(a, from) - dist2(b, from))[0];
          if (!next) break;
          hit.add(next);
          s.fx.push({ kind: "arc", x: from.x, y: from.y, x2: next.x, y2: next.y, t: 0.22, life: 0.22, color: col });
          damage(s, next, q.dmg * 0.6, col);
          from = next;
        }
      }
    }
    if (id === "field") {
      s.fieldT = (s.fieldT ?? 0) - dt;
      const tick = q.tick > 0 && s.fieldT <= 0;
      if (tick) s.fieldT = 0.5;
      let inF = 0;
      for (const e of s.enemies) {
        if (!alive(e)) continue;
        const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1;
        if (d > q.R + e.r) { if (e.fz > 0) e.fz = 0; continue; }
        inF++;
        e.slow = 0.2; e.slowF = q.slowF;
        if (q.weak) { const inner = d <= q.R * 0.5; setVuln(e, q.my ? (inner ? 1.35 : 1.28) : 1.2, 0.25); if (q.my) { e.weakT = s.t + 0.3; e.weakC = inner ? 0.15 : 0.12; } } // 신화: 안쪽 0~0.5R 100%(+35%/치확+15%p) · 바깥 0.5R~R 약 80%(+28%/+12%p)
        if (q.frost) { // 2초 이상 머물면 1.5초 빙결
          e.inFrost = s.t; s.frostD = q.shard; e.fz = (e.fz ?? 0) + dt;
          if (e.fz >= (q.my ? 1.8 : 2) && e.type !== "boss") { e.stun = Math.max(e.stun || 0, 1.5); e.frozenT = s.t + 1.5; e.fz = -1.5; s.fx.push({ kind: "ring", x: e.x, y: e.y, r: e.r + 10, t: 0.3, life: 0.3, color: "#bfefff" }); }
        }
        if (tick) { damage(s, e, q.tick, col, false, true); if (Math.random() < 0.4) burst(s, e.x, e.y, 1, col, 60, 2, 0.3); }
      }
      if (q.time && q.my) { // 크로노스: 2초마다 황금 시간 파동
        s.twT = (s.twT ?? 1) - dt;
        if (s.twT <= 0) { s.twT = 2; const R0 = q.R; s.fx.push({ kind: "timewave", t: 0.6, life: 0.6, R: R0, x: p.x, y: p.y });
          for (let j = 1; j <= 6; j++) s.later.push({ t: j * 0.1, run: () => { const Rj = R0 * j / 6; s.foeShots = s.foeShots.filter((b) => Math.hypot(b.x - p.x, b.y - p.y) > Rj); for (const e of s.enemies) if (alive(e) && e.type !== "boss" && !e.heavy && !e.golem) { const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1; if (d < Rj + 20 && d > Rj - 40) { e.kx = (e.kx || 0) + dx / d * 200; e.ky = (e.ky || 0) + dy / d * 200; } } } }); }
      }
      if (q.weak) { s.sparkT -= dt; if (s.sparkT <= 0) { s.sparkT = 1; const inside = s.enemies.filter((e) => alive(e) && Math.hypot(e.x - p.x, e.y - p.y) < q.R + e.r); for (let k = 0; k < 2 && inside.length; k++) { const [e] = inside.splice(Math.floor(Math.random() * inside.length), 1); damage(s, e, Math.max(q.tick, 8) * 2.5, "#c58bff"); s.fx.push({ kind: "arc", x: e.x, y: e.y - 40, x2: e.x, y2: e.y, t: 0.2, life: 0.2, color: "#e2c2ff" }); } } }
      if (false && tick && q.steal && inF && p.hp < p.max) { const h = p.max * 0.002 * Math.min(5, inF); p.hp = Math.min(p.max, p.hp + h); if (Math.random() < 0.5) popNum(s, p.x, p.y - 24, `+${Math.max(1, Math.round(h))}`, "#7dff9a", false); }
    }
    if (id === "lance" && (q.lng && q.myth ? !s.shots.some((o) => o.lng && o.life > 0) : ready(id, q.cd))) { // 가장 가까운 몬스터를 향해 자동 투척, 발수가 늘면 방사형으로 동시 발사
      const LR = q.lng ? 520 : q.drill ? 460 : 350, [near1] = nearest(s, 1, LR), target = q.lng && s.boss && alive(s.boss) && dist2(s.boss, p) < LR ** 2 ? s.boss : near1; // 롱기누스: 보스가 있으면 보스 우선
      const base = target ? Math.atan2(target.y - p.y, target.x - p.x) : Math.atan2(p.fy, p.fx);
      if (q.lng) { // 롱기누스의 창: 기존의 20% 속도, 모든 적 관통, 관통마다 +10%(최대 300%)
        shoot({ vx: 0, vy: 0, lvx: Math.cos(base) * 2012, lvy: Math.sin(base) * 2012, wind: 0.45, wind0: 0.45, hold: 1, ang0: base, dmg: q.dmg, dmg0: q.dmg, hits: 0, pierce: 9999, r: q.r, kind: "longinus", lng: true, myth: !!q.myth, col: "#c4162e", trail: false, life: 0.5 + 520 / 2012 });
        s.fx.push({ kind: "muzzle", x: p.x + Math.cos(base) * 18, y: p.y + Math.sin(base) * 18, a: base, t: 0.12, life: 0.12, color: "#ff4d4d" });
        if (q.myth) { s.fx.push({ kind: "ring", x: p.x + Math.cos(base) * 14, y: p.y + Math.sin(base) * 14, r: 36, t: 0.3, life: 0.3, color: "#9fe6ff" }); for (let i = 0; i < 3; i++) s.fx.push({ kind: "arc", x: p.x + Math.cos(base) * 14, y: p.y + Math.sin(base) * 14, x2: p.x + Math.cos(base) * 14 + (Math.random() - 0.5) * 70, y2: p.y + Math.sin(base) * 14 + (Math.random() - 0.5) * 70, t: 0.18, life: 0.18, color: i % 2 ? "#ff3a55" : "#cfeeff" }); burst(s, p.x + Math.cos(base) * 14, p.y + Math.sin(base) * 14, 8, "#9fe6ff", 140, 2.2, 0.3); }
      } else if (q.drill && q.myth) { // 천원돌파 기가드릴: 정지 시동 → 1.5초 가속
        const cand = s.enemies.filter((e) => alive(e) && dist2(e, p) < 460 ** 2), tg2 = s.boss && alive(s.boss) && dist2(s.boss, p) < 460 ** 2 ? s.boss : cand.filter((e) => e.heavy).sort((a, b) => b.hp - a.hp)[0] ?? cand.sort((a, b) => b.hp - a.hp)[0] ?? near1, a = tg2 ? Math.atan2(tg2.y - p.y, tg2.x - p.x) : base;
        shoot({ x: p.x + Math.cos(a) * 38, y: p.y + Math.sin(a) * 38, vx: 0, vy: 0, dmg: q.dmg, pierce: 9999, r: 10, kind: "mdrill", mdr: { t: 0, spin: 0, k: 0, ang: a, tk: 0, seenH: new Set(), gr: null, exit: false, xt: 0 }, col: "#ffd24a", trail: false, life: 12 });
        snd("mdrHit");
      } else if (q.drill) { // 기간틱 드릴: 2배 크기, 보스(없으면 가장 가까운 적) 방향으로 1발씩 연속 사출
        const tg2 = s.boss && alive(s.boss) && dist2(s.boss, p) < 460 ** 2 ? s.boss : near1, a = tg2 ? Math.atan2(tg2.y - p.y, tg2.x - p.x) : base;
        shoot({ vx: Math.cos(a) * 210, vy: Math.sin(a) * 210, dmg: q.dmg, pierce: 99, left: 99, r: 16.8, kind: "drill", drill: true, col: "#ffb347", trail: false, life: 460 / 210 });
      } else for (let i = 0; i < q.n; i++) {
        const a = base + (i - (q.n - 1) / 2) * 0.34;
        shoot({ vx: Math.cos(a) * 460, vy: Math.sin(a) * 460, dmg: q.dmg, pierce: 99, r: q.r, kind: "lance", col, trail: tr >= 1, life: 350 / 460 });
      }
    }
    if (id === "boomerang" && ready(id, q.cd)) {
      const tgs = nearest(s, Math.max(1, q.n), q.pp ? 350 : q.hh || q.ll ? 400 : 300), target = tgs[0];
      const base = target ? Math.atan2(target.y - p.y, target.x - p.x) : Math.atan2(p.fy, p.fx);
      const aimAt = (i, def) => (tgs.length > 1 && tgs[i % tgs.length] ? Math.atan2(tgs[i % tgs.length].y - p.y, tgs[i % tgs.length].x - p.x) + (i >= tgs.length ? 0.25 * (i % 2 ? 1 : -1) : 0) : def); // 발마다 다른 적을 조준
      const bossT = s.boss && alive(s.boss) ? s.boss : null;
      if (q.pp) { // 무한 핑퐁: 초고속 2발, 3초간 도탄
        const t0 = bossT ?? tgs[0];
        for (let i = 0; i < 1; i++) { const a = t0 ? Math.atan2(t0.y - p.y, t0.x - p.x) : Math.random() * 6.283; const sp = q.mp ? 308 : 1232; shoot({ vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, dmg: q.dmg, pierce: 9999, r: q.r * 1.25 * (q.mp ? 1.4 * 0.9 : 1), kind: "chakP", chk: true, ht: new Map(), col: q.mp ? "#00f0ff" : "#ffb02e", life: q.mp ? 4 : 3, mp: !!q.mp, nb: 0, vmax: q.mp ? 1232 : 0, v0: sp }); }
      } else if (q.hh) { // 블랙홀: 느린 거대 차크람 → 정지 → 흡입 → 대폭발
        const dn = q.my ? densest(s, p) : null, t0 = dn ?? bossT ?? tgs[0], a = t0 ? Math.atan2(t0.y - p.y, t0.x - p.x) : Math.atan2(p.fy, p.fx);
        const sp = q.my ? 256 : 154; shoot({ vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, dmg: q.dmg, pierce: 9999, r: q.r * 0.7, r0: q.r * 0.7, r1: q.r * 2.4 * (q.my ? 1.3 : 1), my: !!q.my, gdur: q.my ? 1.2 : 2, gt: 0, kind: "chakB", chk: true, mode: "fly", fd: 0, sx: p.x, sy: p.y, rmax: 400, tickD: q.base * 0.75, endD: q.base * 4.5, col: "#b46bff", life: 8 });
      } else if (q.ll && q.mk) { // 신화: 제우스의 만화경 링
        const t0 = bossT ?? tgs[0], a = t0 ? Math.atan2(t0.y - p.y, t0.x - p.x) : Math.atan2(p.fy, p.fx);
        shoot({ vx: Math.cos(a) * 430, vy: Math.sin(a) * 430, dmg: q.dmg, pierce: 9999, r: q.r * 1.5, kind: "chakK", chk: true, mk: true, ht: new Map(), col: "#ffd700", life: 3.2, lnD: q.base * 0.65, tk: 0.1, arcs: [], arcT: 0 });
      } else if (q.ll) { // 체인 라이트닝: 60° 부채꼴 3발 왕복 + 전류 그물
        const t0 = bossT ?? tgs[0], b0 = t0 ? Math.atan2(t0.y - p.y, t0.x - p.x) : Math.atan2(p.fy, p.fx), grp = [];
        for (let k = -1; k <= 1; k++) { const a = b0 + k * 0.5236; shoot({ vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, dmg: q.dmg, pierce: 9999, r: q.r * 1.2, kind: "chakL", chk: true, ht: new Map(), sx: p.x, sy: p.y, ret: false, tk: 0.05, lnD: q.base * 0.65, col: "#4db8ff", life: 8, arcs: [], arcT: 0 }); grp.push(s.shots[s.shots.length - 1]); }
        grp.forEach((b, gi) => { b.grp = grp; b.gi = gi; });
      }
      else for (let i = 0; i < q.n; i++) {
        const a = aimAt(i, base + (i - (q.n - 1) / 2) * 0.7);
        shoot({ vx: Math.cos(a) * 560, vy: Math.sin(a) * 560, dmg: q.dmg, pierce: q.pierce ? 9999 : 1, r: q.r, kind: "rang", chak: q.chak, col, life: 6, bt: 0, sx: p.x, sy: p.y, range: q.range, rpierce: q.pierce, trail: tr >= 1 });
      }
    }
    if (id === "bomb" && q.mi && q.myth) { // 신화: 클러스터 지옥불 지뢰밭
      s.mines ??= []; s.mineT = (s.mineT ?? 0.45) - dt;
      if (s.mineT <= 0) { s.mineT = 0.45; const a = Math.random() * 6.283, r = Math.random() * 34; s.mines.push({ x: p.x + Math.cos(a) * r, y: p.y + 8 + Math.sin(a) * r, t: 0, sm: true }); if (s.mines.length > 35) s.mines.shift(); }
      const boomL = [];
      for (const m of s.mines) {
        m.t += dt;
        if (m.t > 3) {
          if (!m.tg || !alive(m.tg)) { m.tg = null; let bd = 180 ** 2; for (const e of s.enemies) if (alive(e)) { const d = dist2(e, m); if (d < bd) { bd = d; m.tg = e; } } }
          if (m.tg) { const dx = m.tg.x - m.x, dy = m.tg.y - m.y, d = Math.hypot(dx, dy) || 1, v = Math.min(d, 300 * dt); m.x += dx / d * v; m.y += dy / d * v; m.ch = true; if (d < m.tg.r + 16) m.boom = true; } else m.ch = false;
        }
        if (s.enemies.some((e) => alive(e) && Math.hypot(e.x - m.x, e.y - m.y) < 40)) m.boom = true;
        if (m.boom) boomL.push(m);
      }
      s.mines = s.mines.filter((m) => m.t < 10 && !m.boom);
      for (const m of boomL) {
        const x = m.x, y = m.y, R = 156;
        blast(s, x, y, R, q.dmg * 1.1, "#ff1e3c", 0, false, "mine"); s.foeShots = s.foeShots.filter((b) => Math.hypot(b.x - x, b.y - y) > R);
        for (const e of s.enemies) if (alive(e) && Math.hypot(e.x - x, e.y - y) < R + e.r) { e.burn = 3; e.burnD = q.dmg * 0.35; e.burnT = 0; e.burnEvery = 0.3; e.burnSrc = SRC; }
        s.zones.push({ x, y, r: 110, t: 3, life: 3, dmg: q.dmg * 0.3, tick: 0.3, every: 0.3, col: "#ff5a1f", lava: true, src: "bomb" }); if (s.zones.length > 150) s.zones.splice(0, s.zones.length - 150);
        for (let i = 0; i < 4; i++) { const a = Math.random() * 6.283, r = 30 + Math.random() * 60, bx = x + Math.cos(a) * r, by = y + Math.sin(a) * r; s.fx.push({ kind: "throw", item: "carrot", sx: x, sy: y, x: bx, y: by, t: 0.25, life: 0.25, color: col, R: 40 }); s.later.push({ t: 0.25, run: () => blast(s, bx, by, 46, q.dmg * 1.1 * 0.35, "#ff8a3d", 0, false, "mine") }); }
      }
      continue;
    }
    if (id === "bomb" && q.mi) { // 당근 소이 지뢰: 50px 이동마다 / 정지 시 0.7초마다 매설, 최대 12개
      s.mines ??= []; const ls = s.mineLast ?? (s.mineLast = { x: p.x, y: p.y }); s.mineT = (s.mineT ?? 0.7) - dt;
      const put = (x, y) => { s.mines.push({ x, y, t: 0 }); if (s.mines.length > 30) s.mines.shift(); };
      if (Math.hypot(p.x - ls.x, p.y - ls.y) >= 50) { ls.x = p.x; ls.y = p.y; put(p.x, p.y + 8); s.mineT = 0.7; }
      else if (!p.moving && s.mineT <= 0) { s.mineT = 0.7; const a = Math.random() * 6.283, r = Math.random() * 60; put(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r); }
      for (const m of s.mines) m.t += dt;
      s.mines = s.mines.filter((m) => m.t < 10); // 10초 동안 아무도 밟지 않으면 소멸
      const hit = s.mines.filter((m) => s.enemies.some((e) => alive(e) && Math.hypot(e.x - m.x, e.y - m.y) < 55));
      if (hit.length) {
        s.mines = s.mines.filter((m) => !hit.includes(m));
        for (const m of hit) { blast(s, m.x, m.y, 156, q.dmg * 1.1, "#ff1e3c", 0, false, "mine"); s.foeShots = s.foeShots.filter((b) => Math.hypot(b.x - m.x, b.y - m.y) > 156); for (const e of s.enemies) if (alive(e) && Math.hypot(e.x - m.x, e.y - m.y) < 156 + e.r) { e.burn = 3; e.burnD = q.dmg * 0.35; e.burnT = 0; e.burnEvery = 0.3; e.burnSrc = SRC; } }
      }
      continue;
    }
    if (id === "bomb" && q.final) {
      if (!ready(id, q.cd)) continue;
      const near = nearest(s, 1, 520);
      if (q.tc && q.myth) { // 신화: 궤도 핵융합 당근 폭격
        const vis = s.enemies.filter((e) => alive(e) && dist2(e, p) < 500 ** 2);
        if (!vis.length) { s.cd[id] = 0.2; continue; }
        const pt = smartTarget(s, 500, 273 * (1 + (s.sizeUp || 0))) ?? vis[0];
        const strike = (x, y, main, delay) => s.later.push({ t: delay, run: () => {
          const sc = main ? 1.4 : 0.8, R = (main ? 210 : 120) * 1.3 * (main ? 1 : 1);
          s.fx.push({ kind: "tactic", x, y, t: main ? 0.75 : 0.5, life: main ? 0.75 : 0.5, sc, blue: 1 });
          s.later.push({ t: main ? 0.75 : 0.5, src: id, run: () => {
            s.fx.push({ kind: "scorch", x, y, r: R, t: 2.2, life: 2.2, faint: 1 }); s.fx.push({ kind: "boom", x, y, r: R, t: 0.5, life: 0.5 });
            s.fx.push({ kind: "ring", x, y, r: R * 1.1, t: 0.55, life: 0.55, color: "#4db8ff" }); s.fx.push({ kind: "ring", x, y, r: R * 0.7, t: 0.4, life: 0.4, color: "#ff9a3d" });
            burst(s, x, y, 16, "#4db8ff", 260, 3.4, 0.4); burst(s, x, y, 12, "#ffb347", 240, 3.4, 0.4); s.shake = Math.max(s.shake, main ? 0.7 : 0.3);
            if (main) s.fx.push({ kind: "mush", x, y, r: R, t: 1, life: 1 });
            for (const e of s.enemies) if (alive(e) && Math.hypot(e.x - x, e.y - y) < R + e.r) damage(s, e, q.dmg * (main ? 6.5 : 2.2), "#7fd0ff");
            if (main) { s.zones.push({ x, y, r: R, t: 3.5, life: 3.5, dmg: q.dmg * 0.4, tick: 0.25, every: 0.25, col: "#4db8ff", lava: true, blue: true, soft: 0.28, slow: 0.75, vuln: 1.15, src: "bomb" }); if (s.zones.length > 150) s.zones.splice(0, s.zones.length - 150); }
          } });
        } });
        strike(pt.x, pt.y, true, 0);
        for (let k = 1; k <= 3; k++) { const a = Math.random() * 6.283, r = 40 + Math.random() * 80, bx = pt.x + Math.cos(a) * r, by = pt.y + Math.sin(a) * r; strike(bx, by, false, 0.75 + k * 0.2 - 0.5); }
      } else if (q.tc) { // 초대형 전술 당근: 보스 → 엘리트 → 밀집지 순으로 조준
        const vis = s.enemies.filter((e) => alive(e) && dist2(e, p) < 500 ** 2);
        if (!vis.length) { s.cd[id] = 0.2; continue; }
        const pt = smartTarget(s, 500, 147 * (1 + (s.sizeUp || 0))) ?? vis[0];
        const x = pt.x, y = pt.y;
        s.fx.push({ kind: "tactic", x, y, t: 0.94, life: 0.94 });
        s.later.push({ t: 0.94, src: id, run: () => {
          s.fx.push({ kind: "scorch", x, y, r: 147, t: 4, life: 4 });
          s.fx.push({ kind: "boom", x, y, r: 147, t: 0.5, life: 0.5 }); s.fx.push({ kind: "boom", x, y, r: 91, t: 0.4, life: 0.4 }); burst(s, x, y, 14, "#ffd24a", 240, 3.4, 0.35); s.shake = Math.max(s.shake, 0.45);
          for (const e of s.enemies) if (alive(e) && Math.hypot(e.x - x, e.y - y) < 147 + e.r) { damage(s, e, q.dmg * 6.5, "#ffd24a"); }
          s.zones.push({ x, y, r: 147, t: 2.5, life: 2.5, dmg: q.dmg * 0.4, tick: 0.25, every: 0.25, col: "#ff3b2a", lava: true, soft: 0.45, src: "bomb" }); if (s.zones.length > 150) s.zones.splice(0, s.zones.length - 150);
        } });
      } else if (q.ae) {
        let pool = s.enemies.filter((e) => alive(e) && dist2(e, p) < 480 ** 2);
        if (!pool.length) { s.cd[id] = 0.2; continue; }
        const boss = s.boss && alive(s.boss) && dist2(s.boss, p) < 480 ** 2 ? s.boss : null, lock = boss && Math.hypot(boss.x - p.x, boss.y - p.y) < 350; // 근접 보스 락온
        for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
        s.aegisT = s.t; s.aegisCd = q.myth ? 0.4 / 0.2 * 0 + Math.max(0.5, q.cd * haste) : q.cd * haste; s.fx.push({ kind: "podflash", t: 0.1, life: 0.1 }); if (q.myth) s.later.push({ t: 0.06, run: () => s.fx.push({ kind: "podflash", t: 0.1, life: 0.1, blue: 1 }) });
        const NM = q.myth ? 32 : 12, PER = q.myth ? 8 : 6;
        for (let i = 0; i < NM; i++) { // 왼쪽 포드 + 오른쪽 포드
          const pod = Math.floor(i / PER), side = i < NM / 2 ? -1 : 1, ro = q.myth && pod % 2 === 1 ? 1 : 0, kk = i % PER, HF = PER, tg = lock ? boss : boss && pool.length < 6 ? boss : pool[i % pool.length];
          const ang = (side < 0 ? Math.PI : 0) + (kk - (HF - 1) / 2) * (q.myth ? 0.2 : 0.36) * (side < 0 ? -1 : 1);
          shoot({ x: p.x + side * 26, y: p.y - 8 + ro * 22 + (kk - (HF - 1) / 2) * (q.myth ? 1.6 : 3), vx: Math.cos(ang) * 260, vy: Math.sin(ang) * 260 - (q.myth ? 130 : 40),  kind: "aegis", boomOnHit: true, bR: 65, dmg: q.dmg * 0.6, r: 5, homing: true, tgt: tg, hr: 900, turn: 5.5, acc: 700, vmax: 520, smoke: true, col: q.myth ? "#4db8ff" : "#ff8a3d", life: q.myth ? 2.5 : 3 });
        }
      }
      continue;
    }
    if (id === "bomb" && ready(id, q.cd)) {
      const pool = s.enemies.filter((e) => alive(e) && dist2(e, p) < 260 ** 2);
      if (!pool.length) { s.cd[id] = 0.2; continue; }
      for (let i = 0; i < (q.missile ? Math.ceil(q.n / 2) : q.n); i++) {
        let best = pool[Math.floor(Math.random() * pool.length)], bc = -1;
        for (let k = 0; k < 6; k++) {
          const c = pool[Math.floor(Math.random() * pool.length)]; let n = 0;
          for (const o of pool) if (dist2(o, c) < 70 * 70) n++;
          if (n > bc) { bc = n; best = c; }
        }
        const x = best.x, y = best.y;
        if (q.missile) { // 최종: 느리지만 폭발이 큰 거대 당근 미사일
          const R = q.R * 1.7;
          s.fx.push({ kind: "missile", sx: p.x, sy: p.y, x, y, t: 2.4, life: 2.4, color: col, R });
          s.later.push({ t: 2.4, run: () => {
            for (const e of s.enemies) if (alive(e) && Math.hypot(e.x - x, e.y - y) < R + e.r) damage(s, e, q.dmg * 2.4, col);
            s.fx.push({ kind: "cblast", x, y, r: R, t: 0.8, life: 0.8, seed: Math.random() * 6.28 }); s.fx.push({ kind: "scorch", x, y, r: R, t: 4, life: 4 });
            burst(s, x, y, 10, "#ffd43b", 220, 3, 0.6); burst(s, x, y, 8, "#7ddc4a", 200, 3, 0.6); s.shake = Math.max(s.shake, 0.25);
          } });
          continue;
        }
        s.fx.push({ kind: "throw", item: "carrot", sx: p.x, sy: p.y, x, y, t: 0.5, life: 0.5, color: col, R: q.R });
        s.later.push({ t: 0.5, run: () => explode(x, y, q.R, q.dmg, col) });
      }
    }
    if (id === "fire" && q.steps) { // 최종: 걷는 자리마다 불 발자국 (토끼 크기에 비례, 2.5초)
      const ls = s.lastFoot ?? (s.lastFoot = { x: p.x, y: p.y });
      if (Math.hypot(p.x - ls.x, p.y - ls.y) > 20) {
        ls.x = p.x; ls.y = p.y;
        s.zones.push({ x: p.x, y: p.y + 9, r: RABBIT_R * 1.1, t: 2.5, life: 2.5, dmg: q.dmg * (q.ice ? 0.35 : 0.9), tick: 0.1, col: q.ice ? "#58b8ff" : col, foot: true, freeze: q.ice });
        if (s.zones.length > 90) s.zones.splice(0, s.zones.length - 90);
      }
    }
    if (id === "fire" && q.final) {
      if (!ready(id, q.cd)) continue;
      const fR = q.met ? 500 : q.bur ? 420 : 240, vis = s.enemies.filter((e) => alive(e) && dist2(e, p) < fR ** 2);
      const fB = s.boss && alive(s.boss) && dist2(s.boss, p) < fR ** 2 ? s.boss : null; // 탐색 범위 안의 보스만
      if (!vis.length) { s.cd[id] = 0.2; continue; }
      if (q.tor && q.myth) { // 신화: 청염의 불사조 대폭풍
        const tg = fB ?? vis.filter((e) => e.heavy).sort((a, b) => dist2(a, p) - dist2(b, p))[0] ?? nearest(s, 1, 240)[0] ?? vis[0], fa = Math.atan2(tg.y - p.y, tg.x - p.x), ux = Math.cos(fa), uy = Math.sin(fa);
        for (const sd of [-1, 1]) { const ox = -uy * sd * 70 + ux * 50, oy = ux * sd * 70 + uy * 50; s.zones.push({ x: p.x + ox, y: p.y + oy, r: 50, t: 3.5, life: 3.5, dmg: q.fd * 0.5, tick: 0.25, every: 0.25, col: "#00e5ff", tor: true, blue: true, slow: 0.6, vx: ux * 96, vy: uy * 96, grow: 40, pull: 0.1, src: "fire" }); }
        s.shots.push({ x: p.x, y: p.y, life: 1.1, seen: new Set(), r: 62, pierce: 9999, kind: "phx", chk: true, vx: ux * 880, vy: uy * 880, dmg: q.fd * 2, col: "#00e5ff", ht: new Set() });
        s.fx.push({ kind: "ring", x: p.x, y: p.y, r: 90, t: 0.4, life: 0.4, color: "#00e5ff" }); s.shake = Math.max(s.shake, 0.2);
      } else if (q.tor) { // 불사조의 화염 회오리: 서로 다른 무작위 적 3명
        const a0 = Math.random() * 6.283;
        for (let i = 0; i < 2; i++) { const a = a0 + i * Math.PI; s.zones.push({ x: p.x, y: p.y, r: 50, t: 3, life: 3, dmg: q.fd * 0.5, tick: 0.25, every: 0.25, col: "#ff4a1a", tor: true, slow: 0.7, vx: Math.cos(a) * 46, vy: Math.sin(a) * 46, grow: 32, pull: 0.1, src: "fire" }); }
        s.fx.push({ kind: "boom", x: p.x, y: p.y, r: 70, t: 0.3, life: 0.3, col: "#ff6a1f" });
      } else if (q.met && q.myth) { // 신화: 아마겟돈 유성우
        const tg = smartTarget(s, fR, 85 * (1 + (s.sizeUp || 0))) ?? vis[0];
        const meteor = (x, y, main, delay) => s.later.push({ t: delay, run: () => {
          s.fx.push({ kind: "meteorfall", x, y, t: 0.6, life: 0.6 });
          s.later.push({ t: 0.6, run: () => { const R = main ? 85 : 55; blast(s, x, y, R, q.fd * (main ? 1.6 : 0.7), "#ff7a1f", 0); for (const o of s.enemies) if (alive(o) && Math.hypot(o.x - x, o.y - y) < R + o.r) { o.slowF = o.slow > 0 ? Math.min(o.slowF ?? 1, 0.5) : 0.5; o.slow = Math.max(o.slow, 3); } burst(s, x, y, main ? 16 : 8, "#ffb347", 220, 3.4, 0.5); s.shake = Math.max(s.shake, main ? 0.4 : 0.15); s.zones.push({ x, y, r: main ? 80 : 45, t: 3, life: 3, dmg: q.fd * (main ? 0.4 : 0.2), tick: 0.3, every: 0.3, col: "#ff5a1f", lava: true, slow: 0.5, src: "fire" }); } });
        } });
        meteor(tg.x, tg.y, true, 0);
        for (let k = 1; k <= 3; k++) { const a = Math.random() * 6.283, r = 40 + Math.random() * 90; meteor(tg.x + Math.cos(a) * r, tg.y + Math.sin(a) * r, false, k * 0.1); }
      } else if (q.met) { // 메테오 스트라이크: 밀집 지점(또는 보스) 2곳
        const spots = []; const tg1 = smartTarget(s, fR, 70 * (1 + (s.sizeUp || 0))); if (tg1) spots.push({ x: tg1.x, y: tg1.y });
        for (const sp of spots) {
          const x = sp.x, y = sp.y;
          s.fx.push({ kind: "meteorfall", x, y, t: 0.6, life: 0.6 });
          s.later.push({ t: 0.6, run: () => { blast(s, x, y, 70, q.fd * 1.6, "#ff7a1f", 0, true); for (const o of s.enemies) if (alive(o) && Math.hypot(o.x - x, o.y - y) < 70 + o.r) { o.slowF = o.slow > 0 ? Math.min(o.slowF ?? 1, 0.7) : 0.7; o.slow = Math.max(o.slow, 2); } burst(s, x, y, 14, "#ffb347", 220, 3.4, 0.5); s.zones.push({ x, y, r: 60, vfade: 1.3, t: 3, life: 3, dmg: q.fd * 0.4, tick: 0.3, every: 0.3, col: "#ff5a1f", lava: true, src: "fire" }); } });
        }
      } else if (q.bur) { // 폭렬 화염탄: 마그마 탄환 2발
        const [t0] = nearest(s, 1, 420); if (!t0) { s.cd[id] = 0.2; continue; }
        const base = Math.atan2(t0.y - p.y, t0.x - p.x);
        for (let k = 0; k < 1; k++) { const a = base; shoot({ vx: Math.cos(a) * 560, vy: Math.sin(a) * 560, kind: "magma", magma: true, mm: !!q.myth, dmg: q.fd * 0.325, dmg2: q.fd * 0.15, r: 8, pierce: 1, life: 1.6, col: "#ff6a1f", trail: true }); }
        s.fx.push({ kind: "muzzle", x: p.x + Math.cos(base) * 14, y: p.y + Math.sin(base) * 14, a: base, t: 0.1, life: 0.1, color: "#ff8a3d" });
      }
      s.zones.length > 150 && s.zones.splice(0, s.zones.length - 150);
      continue;
    }
    if (id === "fire" && ready(id, q.cd)) { // 화염병을 던져 바닥에 불을 붙인다
      const pool = s.enemies.filter((e) => alive(e) && dist2(e, p) < 240 ** 2);
      if (!pool.length) { s.cd[id] = 0.2; continue; }
      for (let i = 0; i < q.n; i++) {
        const t = pool[Math.floor(Math.random() * pool.length)], x = t.x, y = t.y;
        s.fx.push({ kind: "throw", item: "bottle", sx: p.x, sy: p.y, x, y, t: 0.5, life: 0.5, color: col, R: q.R });
        s.later.push({ t: 0.5, run: () => {
          s.fx.push({ kind: "boom", x, y, r: q.R * 0.7, t: 0.3, life: 0.3 }); burst(s, x, y, 10, "#ffb347", 140, 3, 0.45);
          s.zones.push({ x, y, r: q.R, t: q.dur, life: q.dur, dmg: q.dmg, tick: 0.1, col, purge: q.purge });
          if (s.zones.length > 90) s.zones.splice(0, s.zones.length - 90);
        } });
      }
    }
    if (id === "karma") { // 초월자 영구 패시브: 5자루 크림슨 광선검 4단계 콤보 (폼·궁극기와 무관)
      const KB = 3465, adv = dt / haste, TAU = Math.PI * 2, kf0 = s.karma ? s.karma.form : 0;
      if (kf0 !== 0) s.kBl = null;
      else {
      const B = (s.kBl ??= { ph: 0, t: 0, phi: -Math.PI / 2, r: 115, psi: Array(5).fill(-Math.PI / 2), pos: [], tr: [[], [], [], [], []], rep: 0, w: Array.from({ length: 5 }, () => ({ hit: new Map(), seen: new Set() })), pp: [] });
      B.t += adv; const ph = B.ph, t = B.t;
      const next = (n) => { if (n === 1 && B.ph === 0) B.rep = 0; B.ph = n; B.t = 0; for (const w of B.w) w.seen.clear(); snd(n === 1 ? "slash" : n === 3 ? "stab" : "slash", "karma"); };
      if (ph === 0) { B.phi += 0.5 * adv; B.r = 115; if (t >= 1.0) next(1); }
      else if (ph === 1) { B.r = t < 0.05 ? 115 : t < 0.1 ? 115 - 10 * ((t - 0.05) / 0.05) : t < 0.2 ? 105 + 275 * ((t - 0.1) / 0.1) : t < 0.32 ? 380 : 380 - 265 * Math.min(1, (t - 0.32) / 0.15); if (t >= 0.47) next(2); }
      else if (ph === 2) { B.phi += 5.5 * adv; B.r = 115; if (t >= 1.2) next(3); }
      else { B.r = t < 0.05 ? 115 : t < 0.175 ? 115 - 515 * ((t - 0.05) / 0.125) : t < 0.295 ? -400 : -400 + 515 * Math.min(1, (t - 0.295) / 0.175); if (t >= 0.47) { if (B.rep === 0) { B.rep = 1; next(1); } else next(0); } }
      B.pp = B.pp.filter((o) => (o.t -= dt) > 0);
      for (let i = 0; i < 5; i++) {
        const phi = B.phi + (i * TAU) / 5, tgt = ph === 0 ? -Math.PI / 2 : ph === 1 ? phi : ph === 2 ? phi + Math.PI / 2 : phi + Math.PI;
        let d = ((tgt - B.psi[i] + Math.PI * 3) % TAU) - Math.PI, mx = 63 * adv; B.psi[i] += Math.max(-mx, Math.min(mx, d));
        const x = p.x + Math.cos(phi) * B.r, y = p.y + Math.sin(phi) * B.r, ux = Math.cos(B.psi[i]), uy = Math.sin(B.psi[i]);
        B.pos[i] = { x, y, a: B.psi[i], phi };
        { const tr = B.tr[i]; tr.push({ x: x - ux * 15, y: y - uy * 15, t: 0.25 }); for (const q of tr) q.t -= dt; while (tr.length && tr[0].t <= 0) tr.shift(); }
        if (ph === 2 && B.pp.length < 60) B.pp.push({ x: p.x, y: p.y, r: B.r, a0: phi - 0.55, a1: phi, t: 0.12, life: 0.12 });
        const w = B.w[i], tx = x + ux * 62, ty = y + uy * 62, vx = tx - x, vy = ty - y, L2 = vx * vx + vy * vy || 1;
        const near = (ex, ey) => { const k = Math.max(0, Math.min(1, ((ex - x) * vx + (ey - y) * vy) / L2)); return Math.hypot(ex - (x + vx * k), ey - (y + vy * k)); };
        const slash = ph === 0 || ph === 2;
        for (const e of s.enemies) if (alive(e) && near(e.x, e.y) < e.r + 6) {
          if (slash) { if (s.t - (w.hit.get(e) ?? -9) >= 0.2) { w.hit.set(e, s.t); damage(s, e, KB * 0.3, "#ff1e42"); } }
          else if (!w.seen.has(e)) { w.seen.add(e); damage(s, e, KB * 0.9, "#ff5a6e"); burst(s, e.x, e.y, 3, "#ff1e42", 120, 2, 0.2); }
        }
        if (w.hit.size > 300) w.hit.clear();
        if (s.foeShots.length) { const n0 = s.foeShots.length; s.foeShots = s.foeShots.filter((b) => { if (near(b.x, b.y) < 9) { burst(s, b.x, b.y, 2, "#ff1e42", 90, 1.6, 0.2); return false; } return true; }); if (s.foeShots.length < n0) snd("deflect", "karma"); }
      }
      }
    }
    if (id === "karma") { // 카르마: 현재 폼의 기본 공격 + 특수 공격 (궁극기를 쓰기 전까지 유지)
      const kf = Math.max(0, s.karma ? s.karma.form : 0), bossT = () => (s.boss && alive(s.boss) ? s.boss : null);
      const vis = () => s.enemies.filter((e) => alive(e) && inView(s, e));
      s.kPods ??= [];
      if (kf !== 1) s.kSt = null; if (kf !== 2) s.kSn = null;
      s.kLn = (s.kLn || []).filter((l) => (l.t -= dt) > 0);
      if (kf === 0) { // 캐논 폼: 블래스터 레이저 + 드라군 빔 포드
        if (ready("karmaA", 0.05)) { // 발사 패턴 맞교환: 카르마 캐논은 (구) 발키리의 난사(무작위 산탄)·0.05초 주기
          const [t0] = nearest(s, 1, R_GUN[3]);
          if (t0) { const base = Math.atan2(t0.y - p.y, t0.x - p.x) + (Math.random() - 0.5) * 0.12; for (let k = 0; k < 3; k++) { const a = base + (k ? (Math.random() - 0.5) * 0.3 : 0); shoot({ vx: Math.cos(a) * 1300, vy: Math.sin(a) * 1300, dmg: 3465, r: 3, pierce: 99999, kind: "laser", col: "#ff2a55", life: R_GUN[3] / 1300 }); } }
          else s.cd.karmaA = 0.1;
        }
        if (!s.kPods.length && ready("karmaB", 1.8) && s.enemies.some(alive)) {
          for (let k = 0; k < 6; k++) { const a = Math.atan2(-p.fy, -p.fx) + (k - 2.5) * 0.4; snd("dragoon"); s.kPods.push({ x: p.x + Math.cos(a) * 10, y: p.y + Math.sin(a) * 10, ph: "out", t: 0, wp: null, shotT: 0.05 + k * 0.03, ang: a, trail: [] }); }
        }
        for (const d of s.kPods) {
          let tx, ty, sp;
          if (d.ph === "out") {
            d.t += dt;
            if (!d.wp || Math.hypot(d.wp.x - d.x, d.wp.y - d.y) < 12) { const v = vis(), tg = bossT() ?? (v.length ? v[Math.floor(Math.random() * v.length)] : null), a = Math.random() * 6.283, rr = 70 + Math.random() * 50; d.wp = tg ? { x: tg.x + Math.cos(a) * rr, y: tg.y + Math.sin(a) * rr } : { x: p.x + Math.cos(a) * 140, y: p.y + Math.sin(a) * 140 }; }
            tx = d.wp.x; ty = d.wp.y; sp = 1500;
            d.shotT -= dt;
            if (d.shotT <= 0) { d.shotT = 0.2; const tg = bossT() ?? s.enemies.filter(alive).sort((a, b) => dist2(a, d) - dist2(b, d))[0]; if (tg && dist2(tg, d) < 640 ** 2) { damage(s, tg, 5280, "#ff2a55"); s.fx.push({ kind: "klaser", x1: d.x, y1: d.y, x2: tg.x, y2: tg.y, t: 0.12, life: 0.12 }); } }
            if (d.t >= 1.1) d.ph = "ret";
          } else { tx = p.x; ty = p.y; sp = 1900; if (Math.hypot(tx - d.x, ty - d.y) < 16) d.gone = true; }
          const dx = tx - d.x, dy = ty - d.y, dd = Math.hypot(dx, dy) || 1, st = Math.min(dd, sp * dt);
          d.x += (dx / dd) * st; d.y += (dy / dd) * st; d.ang = Math.atan2(dy, dx);
          d.trail.push({ x: d.x, y: d.y, t: 0.18 }); for (const g of d.trail) g.t -= dt; d.trail = d.trail.filter((g) => g.t > 0);
        }
        s.kPods = s.kPods.filter((d) => !d.gone);
      } else if (kf === 1) { // 성검 폼: 홍련·창공 쌍검 4단계 찌르기 + 차원 일섬
        s.kSwd ??= [{ ph: "idle", t: 0, ang: 0, off: 0 }, { ph: "idle", t: 0, ang: 0, off: 0 }];
        const SR = R_SWORD[3];
        { // 회전 전기 폭풍(플라즈마 볼텍스): 생성 0.4s ➔ 유지 3.0s ➔ 공백 1.5s
          const ST = (s.kSt ??= { ph: 0, t: 0, tk: 0, R: 0, cap: new Set() }), TK = 47250 * 0.12, imm = (e) => e.type === "boss" || e.heavy || e.golem;
          ST.t += dt;
          if (ST.ph === 0 && ST.t >= 0.4) { ST.ph = 1; ST.t = 0; ST.tk = 0; snd("deflect", "karma"); }
          else if (ST.ph === 1 && ST.t >= 6.0) {
            for (const e of ST.cap) if (alive(e)) { const a = e.kth ?? 0; damage(s, e, TK * 3.5, "#ffffff"); e.kx += Math.cos(a) * 1500; e.ky += Math.sin(a) * 1500; e.stun = 0; burst(s, e.x, e.y, 4, "#00e5ff", 160, 2, 0.25); }
            s.fx.push({ kind: "ring", x: p.x, y: p.y, r: 190, t: 0.3, life: 0.3, color: "#00e5ff" }); s.shake = Math.max(s.shake, 0.3); snd("boom", "karma");
            ST.cap.clear(); ST.ph = 2; ST.t = 0;
          } else if (ST.ph === 2 && ST.t >= 1.5) { ST.ph = 0; ST.t = 0; }
          const R = ST.ph === 0 ? 135 * Math.min(1, ST.t / 0.4) : ST.ph === 1 ? 135 : 0; ST.R = R;
          if (R > 0) {
            if (s.foeShots.length) { const n0 = s.foeShots.length; s.foeShots = s.foeShots.filter((b) => { if (Math.hypot(b.x - p.x, b.y - p.y) <= R) { burst(s, b.x, b.y, 2, "#00e5ff", 100, 1.6, 0.2); return false; } return true; }); if (s.foeShots.length < n0) snd("deflect", "karma"); }
            if (ST.ph === 1) {
              for (const e of s.enemies) if (alive(e) && !imm(e) && !ST.cap.has(e) && Math.hypot(e.x - p.x, e.y - p.y) < R) { ST.cap.add(e); e.kro = 75 + Math.random() * 15; e.kth = Math.atan2(e.y - p.y, e.x - p.x); }
              for (const e of ST.cap) if (alive(e)) { e.kth += 2.6 * dt; const tx = p.x + Math.cos(e.kth) * e.kro, ty = p.y + Math.sin(e.kth) * e.kro, f = Math.min(1, dt * 9); e.x += (tx - e.x) * f; e.y += (ty - e.y) * f; e.stun = Math.max(e.stun || 0, 0.15); e.kx = 0; e.ky = 0; }
              ST.tk += dt;
              if (ST.tk >= 0.15) { ST.tk -= 0.15; for (const e of s.enemies) if (alive(e) && (imm(e) ? Math.hypot(e.x - p.x, e.y - p.y) < R + e.r : ST.cap.has(e))) damage(s, e, TK, "#00e5ff"); }
            }
          }
        }
        if (ready("karmaA", 1 / 6)) { // 교차 지르기: 한쪽 검은 꽂힌 채 머물다가 반대 손이 찌를 때 회수
          const [t0] = nearest(s, 1, SR + 45);
          if (t0) {
            s.kSide = 1 - (s.kSide ?? 1); const nw = s.kSwd[s.kSide], old = s.kSwd[1 - s.kSide];
            if (old.ph === "out" || old.ph === "hold") { old.ph = "back"; old.t = 0; }
            nw.ph = "out"; nw.t = 0; nw.ang = Math.atan2(t0.y - p.y, t0.x - p.x); nw.hit = false; nw.off = 0;
          } else s.cd.karmaA = 0.05;
        }
        for (let side = 0; side < 2; side++) {
          const w = s.kSwd[side]; if (w.ph === "idle") continue;
          w.t += dt; const ca = Math.cos(w.ang), sa = Math.sin(w.ang), cc = side ? "#00e5ff" : "#ff2a55";
          if (w.ph === "out") {
            w.off = SR * Math.min(1, w.t / 0.05);
            if (!w.hit) {
              w.hit = true; snd("stab"); const tipx = p.x + ca * SR, tipy = p.y + sa * SR;
              for (const e of s.enemies) if (alive(e)) { const u2 = (e.x - p.x) * ca + (e.y - p.y) * sa; if (u2 > -10 && u2 < SR + 12 + e.r && Math.abs(-(e.x - p.x) * sa + (e.y - p.y) * ca) < 18 + e.r) damage(s, e, 47250, cc); }
              s.fx.push({ kind: "boom", x: tipx, y: tipy, r: 34, t: 0.25, life: 0.25, col: cc }); burst(s, tipx, tipy, 8, cc, 170, 2.6, 0.2);
            }
            if (w.t >= 0.05) { w.ph = "hold"; w.t = 0; }
          } else if (w.ph === "hold") { w.off = SR; if (w.t > 0.2 && !nearest(s, 1, SR + 60)[0]) { w.ph = "back"; w.t = 0; } } // 찌를 적이 사라지면 뻗은 채 멈추지 않고 즉시 회수 → 플레이어 곁 부유 자세로
          else { w.off = SR * Math.max(0, 1 - w.t / 0.1); if (w.t >= 0.1) w.ph = "idle"; }
          if ((w.ph === "out" || w.ph === "hold") && s.foeShots.length) s.foeShots = s.foeShots.filter((b) => { const u2 = (b.x - p.x) * ca + (b.y - p.y) * sa; return !(u2 > -10 && u2 < SR + 8 && Math.abs(-(b.x - p.x) * sa + (b.y - p.y) * ca) < 22); });
        }
        if (ready("karmaB", 3.0) && s.enemies.some(alive)) {
          for (let i = 0; i < 14; i++) { const x = p.x + (Math.random() * 2 - 1) * 170, y = p.y + (Math.random() * 2 - 1) * 260, a = Math.random() * 3.1416; s.later.push({ t: i * 0.012, src: id, run: () => s.fx.push({ kind: "kslash", x, y, a, len: 520, t: 0.35, life: 0.35, col: i % 2 ? "#ffffff" : "#4db8ff" }) }); }
          s.later.push({ t: 0.08, src: id, run: () => { for (const e of s.enemies) if (alive(e) && inView(s, e)) damage(s, e, 19250, "#9be7ff"); s.shake = Math.max(s.shake, 0.4); s.fx.push({ kind: "ring", x: p.x, y: p.y, r: 360, t: 0.35, life: 0.35, color: "#9be7ff" }); } });
        }
      } else { // 신궁 폼: 8방향 유도 빛의 화살 + 연속 낙뢰
        if (ready("karmaA", 0.24) && s.enemies.some(alive)) {
          const bt = bossT(), a0 = s.t * 3;
          for (let k = 0; k < 8; k++) { const a = a0 + (k * Math.PI) / 4; shoot({ vx: Math.cos(a) * 930, vy: Math.sin(a) * 930, dmg: 3825, pierce: 9999, r: 5.5, kind: "light", col: "#ffd700", homing: true, tgt: bt, hr: R_BOW[3], turn: 22.5, trail: true, life: R_BOW[3] / 930, knock: BOW_KNOCK }); }
          s.fx.push({ kind: "ring", x: p.x, y: p.y, r: 38, t: 0.2, life: 0.2, color: "#ffd700" });
        }
        { // 시침 회전 방어 ➔ 황금 활 조준 ➔ 5연쇄 직선 관통 저격 (2.0초 주기)
          const BA = 3825, L = 135;
          if (!s.kSn && s.enemies.some(alive)) { s.kSn = { ph: 1, t: 0, pa: -Math.PI / 2, ang: -Math.PI / 2, seen: new Set(), life: 0 }; snd("slash", "karma"); }
          const Q = s.kSn;
          if (Q) {
            Q.t += dt; Q.life += dt;
            const segD = (px, py, x1, y1, x2, y2) => { const vx = x2 - x1, vy = y2 - y1, L2 = vx * vx + vy * vy || 1, k = Math.max(0, Math.min(1, ((px - x1) * vx + (py - y1) * vy) / L2)); return Math.hypot(px - (x1 + vx * k), py - (y1 + vy * k)); };
            if (Q.ph === 1) {
              Q.ang = -Math.PI / 2 + Math.min(1, Q.t / 0.35) * Math.PI * 2;
              for (let k = 0; k <= 2; k++) {
                const a = Q.pa + ((Q.ang - Q.pa) * k) / 2, tx = p.x + Math.cos(a) * L, ty = p.y + Math.sin(a) * L;
                for (const e of s.enemies) if (alive(e) && !Q.seen.has(e) && segD(e.x, e.y, p.x, p.y, tx, ty) < e.r + 6) { Q.seen.add(e); damage(s, e, BA * 4, "#ffd700"); burst(s, e.x, e.y, 3, "#ffd700", 130, 2, 0.2); }
                if (s.foeShots.length) s.foeShots = s.foeShots.filter((b) => { if (segD(b.x, b.y, p.x, p.y, tx, ty) < 10) { burst(s, b.x, b.y, 2, "#ffd700", 90, 1.6, 0.2); return false; } return true; });
              }
              Q.pa = Q.ang;
              if (Q.t >= 0.35) {
                const v = s.enemies.filter((e) => alive(e) && dist2(e, p) < R_BOW[3] ** 2), bs = bossT() && dist2(bossT(), p) < R_BOW[3] ** 2 ? bossT() : null; let tg = bs || null; if (!tg) for (const e of v) if (!tg || e.hp > tg.hp) tg = e;
                if (!tg) s.kSn = null; else { Q.ph = 2; Q.t = 0; Q.tg = tg; Q.aim = Math.atan2(tg.y - p.y, tg.x - p.x); }
              }
            } else if (Q.ph === 2) {
              if (alive(Q.tg)) Q.aim = Math.atan2(Q.tg.y - p.y, Q.tg.x - p.x);
              if (Q.t >= 1.0) {
                const v = vis().filter((e) => e !== Q.tg); for (let i = v.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [v[i], v[j]] = [v[j], v[i]]; }
                const al = s.enemies.filter(alive), order = [Q.tg, ...v.slice(0, 14)]; for (let i = 0; order.length < 15; i++) order.push(al[i % al.length] ?? Q.tg);
                Q.order = order; Q.hits = 0; Q.x = p.x; Q.y = p.y; Q.fa = Q.aim; Q.pass = new Set(); Q.ph = 3; Q.t = 0; snd("stab", "karma"); s.fx.push({ kind: "sonic", x: p.x + Math.cos(Q.aim) * 30, y: p.y + Math.sin(Q.aim) * 30, a: Q.aim, col: "#ffd23f", t: 0.32, life: 0.32 });
              }
            } else {
              let bud = 5600 * dt;
              for (let it = 0; it < 8 && s.kSn && bud > 0; it++) {
                let cur = Q.order[Q.hits]; if (!alive(cur)) { const al = s.enemies.filter(alive); cur = al.length ? al[Math.floor(Math.random() * al.length)] : null; Q.order[Q.hits] = cur; }
                if (!cur || Q.life > 4) { s.kSn = null; break; }
                const dx = cur.x - Q.x, dy = cur.y - Q.y, d = Math.hypot(dx, dy) || 1, mv = Math.min(bud, d), nx = Q.x + (dx / d) * mv, ny = Q.y + (dy / d) * mv; Q.fa = Math.atan2(dy, dx);
                for (const e of s.enemies) if (alive(e) && e !== cur && !Q.pass.has(e) && segD(e.x, e.y, Q.x, Q.y, nx, ny) < e.r + 6) { Q.pass.add(e); damage(s, e, BA, "#fff1a8"); }
                if (s.foeShots.length) s.foeShots = s.foeShots.filter((b) => segD(b.x, b.y, Q.x, Q.y, nx, ny) >= 10);
                s.kLn.push({ x1: Q.x, y1: Q.y, x2: nx, y2: ny, t: 0.5 });
                Q.x = nx; Q.y = ny; bud -= mv;
                if (d <= mv + cur.r) {
                  damage(s, cur, BA * 5, "#ffd700"); burst(s, cur.x, cur.y, 6, "#ffd700", 190, 2.4, 0.25); s.fx.push({ kind: "boom", x: cur.x, y: cur.y, r: 28, t: 0.2, life: 0.2, col: "#ffd700" });
                  Q.hits++; Q.pass.clear(); s.fx.push({ kind: "kring", x: cur.x, y: cur.y, r: 30, t: 0.22, life: 0.22 });
                  if (Q.hits >= 15) { s.fx.push({ kind: "ring", x: cur.x, y: cur.y, r: 120, t: 0.3, life: 0.3, color: "#ffd700" }); s.kSn = null; }
                }
              }
            }
          }
        }
        if (ready("karmaB", 1.8)) {
          const v = vis(); for (let i = v.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [v[i], v[j]] = [v[j], v[i]]; }
          v.slice(0, 5).forEach((tg, i) => { let x = tg.x, y = tg.y; s.later.push({ t: i * 0.2, src: id, run: () => { if (alive(tg)) { x = tg.x; y = tg.y; } s.fx.push({ kind: "zig", x, y, t: 0.4, life: 0.4 }); blast(s, x, y, 95, 7312.5, "#ffd700", 0); for (const e of s.enemies) if (alive(e) && Math.hypot(e.x - x, e.y - y) < 95 + e.r && e.type !== "boss" && !e.heavy) e.stun = Math.max(e.stun || 0, 1); } }); });
        }
      }
    }
    if (id === "valkyrie") { // 발키리 캐논: 관통 게틀링 + 등에서 유도미사일
      if (ready(id, 0.07)) { // 발사 패턴 맞교환: 발키리는 (구) 카르마 캐논의 3연 부채꼴·0.07초 주기
        const [target] = nearest(s, 1, R_GUN[2]);
        if (!target) s.cd[id] = 0.1;
        else {
          const base = Math.atan2(target.y - p.y, target.x - p.x), c = Math.cos(base), sn = Math.sin(base);
          for (let k = -1; k <= 1; k++) { const a = base + k * 0.131, cc = Math.cos(a), ss = Math.sin(a); shoot({ x: p.x + cc * 20, y: p.y + ss * 20, ox: p.x + cc * 20, oy: p.y + ss * 20, vx: cc * 680, vy: ss * 680, dmg: 2800, r: 3.8, kind: "bullet", long: true, col: "#ff3b3b", head: 0, trail: true, life: R_GUN[2] / 680 - 20 / 680, pierce: 6 }); }
          s.fx.push({ kind: "muzzle", x: p.x + c * 18, y: p.y + sn * 18, a: base, t: 0.06, life: 0.06, color: "#ffd24a" });
        }
      }
      s.missT = (s.missT ?? 0) - dt;
      if (s.missT <= 0 && s.enemies.some(alive)) {
        s.missT = 2.2 * haste; // 2.2초마다 등 뒤 포드에서 유도 미사일 6발, 흰 연기 궤적
        for (let k = 0; k < 6; k++) {
          const back = Math.atan2(-p.fy, -p.fx) + (k - 2.5) * 0.32 + (Math.random() - 0.5) * 0.2, side = k < 3 ? -1 : 1;
          shoot({ x: p.x + Math.cos(back) * 8, y: p.y + Math.sin(back) * 8 - 6, vx: Math.cos(back) * 150, vy: Math.sin(back) * 150 - 40, dmg: 8400, r: 5, kind: "missile", col: "#ff8a3d", blast: true, blastR: 64, homing: true, acc: 640, vmax: 470, hr: 640, turn: 6, trail: true, smoke: true, life: 2.6 });
        }
        burst(s, p.x - p.fx * 10, p.y - p.fy * 10, 6, "#ffd2a0", 80, 2.4, 0.4);
      }
    }
    if (id === "cheonwoo") { // 2.5초마다 하늘에서 번개 화살비 → 십자 충격파 + 일반 적 1초 기절
      s.cwT = (s.cwT ?? 1) - dt;
      if (s.cwT <= 0 && s.enemies.some(alive)) {
        s.cwT = 2.5 * haste;
        const zz = s.zoom || 1, hw = 190 / zz, hh = 280 / zz;
        for (let i = 0; i < 16; i++) {
          const x = p.x + (Math.random() * 2 - 1) * hw, y = p.y + (Math.random() * 2 - 1) * hh;
          s.later.push({ t: i * 0.04, src: id, run: () => {
            s.fx.push({ kind: "skyarrow", x, y, t: 0.3, life: 0.3, color: "#ffe96b" });
            s.later.push({ t: 0.3, src: id, run: () => {
              s.fx.push({ kind: "bolt", x, y, t: 0.7, life: 0.7, color: "#fff27a", tier: 3 }); s.fx.push({ kind: "cross", x, y, t: 0.45, life: 0.45 }); burst(s, x, y, 8, "#fff27a", 150, 3, 0.4);
              for (const e of s.enemies) if (alive(e) && Math.hypot(e.x - x, e.y - y) < 52 + e.r) { damage(s, e, 4939, "#fff27a"); if (e.type !== "boss" && !e.heavy) e.stun = 1; }
            } });
          } });
        }
      }
    }
    if (id === "cheonwoo" && ready(id, s.ult.sage > 0 ? 0.065 : 0.13)) { // 천우신궁
      const found = nearest(s, 3, R_BOW[2]);
      if (!found.length) s.cd[id] = 0.1;
      else {
        s.godN = (s.godN ?? 0) + 1;
        const n = s.ult.sage > 0 ? 3 : 1;
        for (let k = 0; k < n; k++) {
          const tg = found[k % found.length], a = Math.atan2(tg.y - p.y, tg.x - p.x) + (k - (n - 1) / 2) * 0.18;
          shoot({ vx: Math.cos(a) * 680, vy: Math.sin(a) * 680, dmg: 5269, pierce: 3, r: 5.5, kind: "light", col: "#fff6c8", homing: true, tgt: tg, hr: R_BOW[2], turn: 8, trail: true, life: R_BOW[2] / 680, knock: BOW_KNOCK });
        }
        s.fx.push({ kind: "muzzle", x: p.x, y: p.y, a: Math.atan2(found[0].y - p.y, found[0].x - p.x), t: 0.08, life: 0.08, color: "#ffe96b" });
        s.rainGodT = (s.rainGodT ?? 1) - 0.13; // (기본 연사 주기마다 갱신, 아래에서 2.5초 타이머 사용)
        if (false) {
          const zz = s.zoom || 1, hw = 190 / zz, hh = 280 / zz;
          for (let i = 0; i < 24; i++) {
            const x = p.x + (Math.random() * 2 - 1) * hw, y = p.y + (Math.random() * 2 - 1) * hh;
            s.later.push({ t: i * 0.045, run: () => {
              s.fx.push({ kind: "skyarrow", x, y, t: 0.3, life: 0.3, color: "#ffe96b" });
              s.later.push({ t: 0.3, run: () => {
                s.fx.push({ kind: "bolt", x, y, t: 0.7, life: 0.7, color: "#fff27a", tier: 3 }); burst(s, x, y, 8, "#fff27a", 150, 3, 0.4);
                for (const e of s.enemies) if (alive(e) && Math.hypot(e.x - x, e.y - y) < 48 + e.r) { damage(s, e, 4939, "#fff27a"); if (e.type !== "boss") e.stun = 1; }
              } });
            } });
          }
        }
      }
    }
    if (id === "stormbreaker") { // 무한검제: 회전 도끼 + 무수한 검 투척 (크기는 토끼만큼)
      s.ubT = (s.ubT ?? 0) - dt; s.uaT = (s.uaT ?? 0) - dt;
      const tg = nearest(s, 8, R_SWORD[2]);
      if (s.ubT <= 0 && tg.length) {
        s.ubT = 0.06 * haste * (s.ult.gold > 0 ? 0.5 : 1);
        for (let k = 0; k < 2; k++) {
          const t = tg[Math.floor(Math.random() * tg.length)], ang0 = Math.random() * 6.28, rr = 26 + Math.random() * 34;
          const x = p.x + Math.cos(ang0) * rr, y = p.y + Math.sin(ang0) * rr - 8, a = Math.atan2(t.y - y, t.x - x) + (Math.random() - 0.5) * 0.1;
          shoot({ x, y, vx: Math.cos(a) * 780, vy: Math.sin(a) * 780, dmg: 3810, pierce: 1, r: 10, kind: "swordS", col: "#bfe6ff", life: R_SWORD[2] / 780 + 0.05, trail: false, knock: BOW_KNOCK });
        }
        if (s.parts.length < 240) burst(s, p.x, p.y - 8, 1, "#bfe6ff", 60, 2, 0.25);
      }
      if (s.uaT <= 0 && tg.length) { // 1.8초마다 전방으로 거대한 황금 반달 참격파
        s.uaT = 1.8 * haste * (s.ult.gold > 0 ? 0.5 : 1);
        const t = tg[0], a = Math.atan2(t.y - p.y, t.x - p.x);
        for (let k = 0; k < 8; k++) { const a2 = a + (k * Math.PI) / 4; shoot({ vx: Math.cos(a2) * 520, vy: Math.sin(a2) * 520, dmg: 3856, pierce: 99999, r: 32, kind: "crescent", col: "#ffd24a", life: R_SWORD[2] / 520 }); } // 8방향 동시 발사
        s.fx.push({ kind: "ring", x: p.x, y: p.y, r: 60, t: 0.3, life: 0.3, color: "#ffd24a" });
      }
    }
    if (id === "bee") {
      const BEES = id === "drone" ? (s.drones ??= []) : s.bees;
      while (BEES.length < q.n) BEES.push({ x: p.x, y: p.y, hit: 0, a: Math.random() * 6.28, face: 0, vx: 0, vy: 0, tg: null, last: null, dead: 0 });
      while (BEES.length > q.n) BEES.pop();
      // 타겟을 잃으면 멈추지 않고 맵 전체에서 가장 가까운 적을 즉시 재탐색
      const pickT = (b) => { // 다른 벌이 이미 노리는 적은 피해서 각자 다른 대상을 고른다 (남는 적이 없을 때만 겹침 허용)
        const claimed = new Set(); for (const o of BEES) if (o !== b && o.dead <= 0 && o.tg && alive(o.tg)) claimed.add(o.tg);
        const BRG = q.horn ? 460 : q.kami ? 390 : 310; let best = null, bd = BRG ** 2, any = null, ad = BRG ** 2;
        for (const e of s.enemies) { if (!alive(e) || e === b.last) continue; const d = dist2(e, b); if (d < ad) { ad = d; any = e; } if (!claimed.has(e) && d < bd) { bd = d; best = e; } }
        if (q.horn && s.boss && alive(s.boss) && dist2(s.boss, b) < BRG ** 2) return s.boss; // 살인말벌: 보스 최우선
        return best ?? any ?? (b.last && alive(b.last) ? b.last : null);
      };
      const rez = 1.0; // 3종 모두 재소환 1.0초
      const hornBoom = (b) => { // 살인말벌 자폭: 반경 85px에 점성 독액 (2.5초 이동 -25%, 받는 피해 +10%)
        const HR = (q.myth ? 110 : 85) * SZ, HS = q.myth ? 0.65 : 0.75, HT = q.myth ? 3 : 2.5, HV = q.myth ? 1.18 : 1.1;
        s.fx.push({ kind: "boom", x: b.x, y: b.y, r: HR, t: 0.35, life: 0.35, col: "#b8ff3a" }); burst(s, b.x, b.y, 14, "#b8ff3a", 170, 3, 0.4);
        for (const o of s.enemies) if (alive(o) && dist2(o, b) < (HR + o.r) ** 2) { if (q.myth) damage(s, o, q.dmg * 1.5, "#b8ff3a", false, true); o.slowF = o.slow > 0 ? Math.min(o.slowF ?? 1, HS) : HS; o.slow = Math.max(o.slow, HT); setVuln(o, HV, HT); }
        b.st = null; b.sk = null; b.tg = null; b.last = null; b.dead = 1.0;
      };
      BEES.forEach((b, i) => {
        if (b.dead > 0) { b.dead -= dt; if (b.dead <= 0) { b.x = p.x + Math.cos(i * 2.1) * 20; b.y = p.y + Math.sin(i * 2.1) * 20; b.vx = b.vy = 0; b.tg = null; } return; }
        b.hit -= dt; b.a += dt * 2.2;
        if (q.horn && b.st === "stick") { // 달라붙어 2.2초간 0.18초 간격 연타 → 폭발 + 점성 독액
          const sk = b.sk;
          if (!sk || !alive(sk)) { hornBoom(b); return; }
          b.stT -= dt; b.x = sk.x + b.ox; b.y = sk.y + b.oy;
          if (b.hit <= 0) { b.hit = q.myth ? 0.14 : 0.18; damage(s, sk, q.dmg * 0.75, "#ffd43b", false, true); burst(s, b.x, b.y, 2, "#ffd43b", 110, 2, 0.2); }
          if (b.stT <= 0) hornBoom(b);
          return;
        }
        if (!b.tg || !alive(b.tg) || (!q.horn && BEES.some((o, j) => j < i && o.dead <= 0 && o.tg === b.tg) && s.enemies.length > BEES.length)) b.tg = pickT(b); // 겹치면 재선택
        const tg = b.tg;
        if (!tg) { // 적이 하나도 없을 때만 플레이어 주변을 맴돈다
          const tx = p.x + Math.cos(b.a + i * 2.1) * 38, ty = p.y + Math.sin(b.a + i * 2.1) * 38, dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy) || 1, v = Math.min(d, q.speed * 0.5 * dt);
          b.x += (dx / d) * v; b.y += (dy / d) * v; b.face = Math.atan2(dy, dx); return;
        }
        if (q.kami) { // 염산충 / 폭파충: 돌진 후 자폭
          const dx = tg.x - b.x, dy = tg.y - b.y, d = Math.hypot(dx, dy) || 1, v = Math.min(d, q.speed * dt);
          b.x += (dx / d) * v; b.y += (dy / d) * v; b.face = Math.atan2(dy, dx);
          if (d < tg.r + 6) {
            if (q.blast) {
              const BR = (q.myth ? 108 : 80) * SZ, KB = q.myth ? 720 : 480, hitL = [];
              s.fx.push({ kind: "boom", x: b.x, y: b.y, r: BR, t: 0.4, life: 0.4 }); s.fx.push({ kind: "ring", x: b.x, y: b.y, r: BR, t: 0.4, life: 0.4, color: q.myth ? "#ffd24a" : "#ff8a3d" }); burst(s, b.x, b.y, 26, q.myth ? "#ffd24a" : "#ff8a3d", 260, 3.6, 0.6); s.shake = Math.max(s.shake, 0.35);
              for (const o of s.enemies) if (alive(o) && dist2(o, b) < (BR + o.r) ** 2) { const od = Math.hypot(o.x - b.x, o.y - b.y) || 1; o.kx += ((o.x - b.x) / od) * KB; o.ky += ((o.y - b.y) / od) * KB; damage(s, o, q.dmg * 3.6, "#ff8a3d", false, true); hitL.push(o); }
              if (q.myth) for (const o of hitL.sort((a, c) => dist2(a, b) - dist2(c, b)).slice(0, 4)) {
                let done = false; const bm = () => { if (done) return; done = true; o.onDie = null; o.ember = 0; const ex = o.x, ey = o.y; s.fx.push({ kind: "boom", x: ex, y: ey, r: 85, t: 0.35, life: 0.35 }); s.fx.push({ kind: "ring", x: ex, y: ey, r: 85, t: 0.35, life: 0.35, color: "#ffd24a" }); burst(s, ex, ey, 14, "#ffd24a", 200, 3, 0.4);
                  for (const w of s.enemies) if (alive(w) && Math.hypot(w.x - ex, w.y - ey) < 85 + w.r) damage(s, w, q.dmg * 3.6 * 0.45, "#ffd24a", false, true); };
                o.ember = s.t + 1; o.onDie = bm; s.later.push({ t: 1, run: bm });
              }
            } else {
              damage(s, tg, q.dmg * 1.8, "#9dff3a", false, true);
              if (q.myth) {
                const D = q.dmg * 0.4 * 3, pb = (x, y) => { s.fx.push({ kind: "boom", x, y, r: 85, t: 0.35, life: 0.35, col: "#9dff3a" }); s.fx.push({ kind: "ring", x, y, r: 85, t: 0.35, life: 0.35, color: "#9dff3a" }); burst(s, x, y, 12, "#9dff3a", 180, 3, 0.4); for (const o of s.enemies) if (alive(o) && Math.hypot(o.x - x, o.y - y) < 85 + o.r) { damage(s, o, D, "#9dff3a", false, true); if (!o.onDie) o.onDie = () => pb(o.x, o.y); } };
                s.zones.push({ x: b.x, y: b.y, r: 40 * 1.35, t: 3.5, life: 3.5, dmg: q.dmg * 0.4, tick: 0.1, every: 0.25, col: "#9dff3a", acid: true, slow: 0.7, mark: (o) => { if (!o.onDie) o.onDie = () => pb(o.x, o.y); } });
              } else s.zones.push({ x: b.x, y: b.y, r: 40, t: 2, life: 2, dmg: q.dmg * 0.4, tick: 0.1, every: 0.25, col: "#9dff3a", acid: true });
              s.fx.push({ kind: "boom", x: b.x, y: b.y, r: 50, t: 0.3, life: 0.3 }); burst(s, b.x, b.y, 14, "#9dff3a", 160, 3, 0.5);
            }
            b.dead = rez; b.tg = null; b.last = null;
          }
          return;
        }
        if (q.horn) { // 살인말벌: 목표(보스 우선)로 돌진해 달라붙는다
          const dx = tg.x - b.x, dy = tg.y - b.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, dt * 7);
          b.vx += ((dx / d) * q.speed - b.vx) * k; b.vy += ((dy / d) * q.speed - b.vy) * k;
          b.x += b.vx * dt; b.y += b.vy * dt; b.face = Math.atan2(b.vy, b.vx);
          if (d < tg.r + 7) { b.st = "stick"; b.sk = tg; b.stT = 2.2; b.hit = 0; b.ox = b.x - tg.x; b.oy = b.y - tg.y; }
          return;
        }
        // 일반 꿀벌: 드론처럼 접근해 일정 거리에서 맴돌며 독침 발사
        const dx0 = b.x - tg.x, dy0 = b.y - tg.y, d0 = Math.hypot(dx0, dy0) || 1, hov = 62 + (i % 3) * 8;
        const ang = Math.atan2(dy0, dx0) + dt * 1.4 * (i % 2 ? 1 : -1);
        const tx = tg.x + Math.cos(ang) * hov, ty = tg.y + Math.sin(ang) * hov, mx = tx - b.x, my = ty - b.y, md = Math.hypot(mx, my) || 1, mv = Math.min(md, q.speed * dt);
        b.x += (mx / md) * mv; b.y += (my / md) * mv; b.face = Math.atan2(tg.y - b.y, tg.x - b.x);
        if (b.hit <= 0 && d0 < 150) {
          b.hit = q.cd * haste; const a = b.face + (Math.random() - 0.5) * 0.06;
          shoot({ x: b.x, y: b.y, vx: Math.cos(a) * 560, vy: Math.sin(a) * 560, dmg: q.dmg, r: 2, kind: "sting", col: id === "drone" ? "#ff6fd8" : "#ffffff", life: 0.6, pierce: 1 });
          burst(s, b.x + Math.cos(a) * 8, b.y + Math.sin(a) * 8, 1, id === "drone" ? "#ff6fd8" : "#ffffff", 50, 1.4, 0.15);
        }
      });
    }
    if (id === "drone" && !s.rult) { // 로즈 커맨더 드론 편대: 추적(T) + 회전(O)
      const D = (s.drones ??= []), PK = "#ff6fd8", mk = (k) => ({ k, x: p.x, y: p.y, hit: Math.random() * 0.3, a: Math.random() * 6.28, face: 0, tg: null, ac: 0, lt: 0, lh: 0 });
      const cnt = (k) => D.filter((d) => d.k === k).length;
      while (cnt("T") < q.T) D.push(mk("T")); while (cnt("O") < q.O) D.push(mk("O"));
      for (const k of ["T", "O"]) while (cnt(k) > (k === "T" ? q.T : q.O)) { for (let i = D.length - 1; i >= 0; i--) if (D[i].k === k) { D.splice(i, 1); break; } }
      const rank = (e) => (e.type === "boss" && !e.mid ? 0 : e.mid || e.elite ? 1 : e.slow > 0 ? 2 : 3);
      const pickTg = (b, R, n) => s.enemies.filter((e) => alive(e) && dist2(e, b) < (R + e.r) ** 2).sort((x, y) => rank(x) - rank(y) || dist2(x, b) - dist2(y, b)).slice(0, n);
      const withSrc = (fn) => { const pv = SRC; SRC = "drone"; fn(); SRC = pv; };
      const dl = s.weapons.drone, TI = dl >= 20 ? 4 : dl >= 15 ? 3 : dl >= 10 ? 2 : dl >= 5 ? 1 : 0, DET = [220, 240, 260, 280, 300][TI], LEASH = [250, 270, 290, 310, 330][TI], RNG = [110, 120, 130, 140, 160][TI]; // 레벨별 탐지/최대이탈/사거리 (모두 플레이어 중심 기준)
      const U = s.dult && s.dult.t > 0 && dl >= 20 ? s.dult : null, UF = U;
      const fan = (b, ang, dmg, extra) => { const n = q.fan, st = n >= 5 ? 0.2 : 0.26; for (let k = 0; k < n; k++) { const a2 = ang + (k - (n - 1) / 2) * st; shoot({ x: b.x, y: b.y, vx: Math.cos(a2) * 520, vy: Math.sin(a2) * 520, dmg, r: 2.4, kind: "sting", col: PK, life: RNG / 520, pierce: 1, ...extra }); } };
      const slowE = (e, f, t) => { e.slowF = e.slow > 0 ? Math.min(e.slowF ?? 1, f) : f; e.slow = Math.max(e.slow, t); };
      const nT = D.filter((d) => d.k === "T"), nO = D.filter((d) => d.k === "O");
      const infFlame = (b, force) => {
          if (force) b.on = true; else { b.lt = (b.lt + dt) % 3; b.on = b.lt < 1.5; } b.lh -= dt; // 1.5초 ON / 1.5초 OFF (궁극기 중에는 상시 ON)
          { const FP = (b.fp ??= []);
            if (b.on) { let n = Math.floor(120 * dt + Math.random()); while (n-- > 0 && FP.length < 170) { const a2 = b.face + (Math.random() - 0.5) * 0.785, v = 250 + Math.random() * 90; FP.push({ ox: b.x, oy: b.y, x: b.x + Math.cos(b.face) * 9, y: b.y + Math.sin(b.face) * 9, vx: Math.cos(a2) * v, vy: Math.sin(a2) * v, l: 0, L: 0.6, w: Math.random() * 6.28 }); }
              if (Math.random() < 0.7 && FP.length < 190) { const a2 = b.face + (Math.random() - 0.5) * 1.3, v = 90 + Math.random() * 110; FP.push({ ox: b.x, oy: b.y, x: b.x + Math.cos(b.face) * 12, y: b.y + Math.sin(b.face) * 12, vx: Math.cos(a2) * v, vy: Math.sin(a2) * v, l: 0, L: 0.5 + Math.random() * 0.5, e: 1, w: Math.random() * 6.28, c: Math.random() }); } }
            for (const f of FP) { f.l += dt; f.x += f.vx * dt; f.y += f.vy * dt; if (f.e) { f.x += Math.cos(f.w + f.l * 18) * 14 * dt; f.y += Math.sin(f.w * 1.7 + f.l * 15) * 14 * dt; } else { f.vx *= 1 - 0.4 * dt; f.vy *= 1 - 0.4 * dt; } }
            b.fp = FP.filter((f) => f.l < f.L && (f.e || Math.hypot(f.x - f.ox, f.y - f.oy) < 132)); }
          if (b.on && b.lh <= 0) { b.lh = 0.25; withSrc(() => { for (const e of s.enemies) { if (!alive(e)) continue; const dx = e.x - b.x, dy = e.y - b.y, d = Math.hypot(dx, dy); if (d > 130 + e.r) continue; let da = Math.atan2(dy, dx) - b.face; da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) > 0.393 + Math.min(0.5, e.r / Math.max(d, 1))) continue; damage(s, e, 48, "#ff8ae0", false, true); if (e.hp > 0) { e.burn = 2; e.burnD = 35; e.burnT = 0.5; e.burnEvery = 0.5; e.burnSrc = "drone"; } } }); }
      };
      if (UF) { // 궁극기 대형: 8기 전원 (P) V자 날개 편대 / (I) 플레이어 주변 회전 + 화염 방사
        const fa = (p.fx || p.fy) ? Math.atan2(p.fy, p.fx) : Math.PI / 2, ca = Math.cos(fa), sa = Math.sin(fa);
        D.forEach((b, j) => {
          if (b.st) return; let tx, ty;
          if (U.k === "P") { const side = j % 2 ? 1 : -1, rk = (j >> 1) + 1; const th = [28, 45, 62, 80][rk - 1] * Math.PI / 180, aa = fa + Math.PI + side * th; tx = p.x + Math.cos(aa) * 95; ty = p.y + Math.sin(aa) * 95; b.face = fa; } // 캐릭터 등 뒤 좌·우 호(반경 95, 뒤쪽 기준 28~80°)에 4기씩
          else if (U.k === "A") { const aa = (U.ang ?? 0) + j * 2 * Math.PI / D.length; tx = p.x + Math.cos(aa) * 210; ty = p.y + Math.sin(aa) * 210; b.face = aa + Math.PI / 2; b.rigid = true; if (U.el >= 0.5) { b.x = tx; b.y = ty; } } // 8각별 꼭짓점(반경 210, 45° 간격)에 정렬·회전
          else { const aa = (U.ang ?? 0) + j * Math.PI / 4, RR = U.Rr ?? 100; tx = p.x + Math.cos(aa) * RR; ty = p.y + Math.sin(aa) * RR; b.face = aa + Math.PI / 2; b.fa = b.face; b.rigid = true; if (U.el >= 0.25) { b.x = tx; b.y = ty; } } // 인페르노 볼텍스: 플레이어 중심 회전(반경 100→150), 8기 45° 간격
          const k2 = Math.min(1, dt * (U.k === "A" ? 14 : 9)); b.x += (tx - b.x) * k2; b.y += (ty - b.y) * k2;
          if (U.k === "P" && b.k === "O" && b.on) { laserErase(s, b.x, b.y, Math.cos(fa), Math.sin(fa), 1000, 6); b.lh -= dt; while (b.lh <= 0) { b.lh += 0.2; const lc = Math.cos(fa), ls = Math.sin(fa); withSrc(() => { for (const e of s.enemies) { if (!alive(e)) continue; const ex = e.x - b.x, ey = e.y - b.y, al = ex * lc + ey * ls, ac = Math.abs(-ex * ls + ey * lc); if (al > -e.r * 0.5 && ac < e.r + 14) damage(s, e, 42, PK, false, true); } }); } } // 궁극기 V자 편대의 보조 레이저(ON 상태로 발동 시)도 0.2초마다 42 피해
        });
      }
      nO.forEach((b, i) => {
        if (UF) return; b.ph = (b.ph ?? s.t * 1.7) + dt * 1.7 * (U && U.k === "A" ? 2.5 : 1); b.a = b.ph + (i * Math.PI * 2) / nO.length; const OR = q.aegis ? 100 + 30 * (0.5 - 0.5 * Math.cos((s.t % 1.25) / 1.25 * 6.2832)) : 50 * (q.prism || q.inferno ? 1.35 : 1); b.x = p.x + Math.cos(b.a) * OR; b.y = p.y + Math.sin(b.a) * OR; b.face = b.a; b.hit -= dt; b.ac -= dt; // Lv20 공전 반경 +35%
        if (U && U.k === "A") { (b.tr ??= []).push({ x: b.x, y: b.y }); if (b.tr.length > 16) b.tr.shift(); for (const e of s.enemies) if (alive(e) && !(e.dcd > s.t) && Math.hypot(e.x - b.x, e.y - b.y) < e.r + 10) { e.dcd = s.t + 0.4; damage(s, e, 120, PK, false, true); if (e.type !== "boss") { const dd = Math.hypot(e.x - b.x, e.y - b.y) || 1; e.kx += ((e.x - b.x) / dd) * 220; e.ky += ((e.y - b.y) / dd) * 220; } burst(s, b.x, b.y, 4, PK, 120, 2, 0.3); } } else if (b.tr) b.tr = null;
        if (UF) return;
        if (q.prism) {
          b.lt = (b.lt + dt) % 3; b.on = b.lt < 1.2; b.lh -= dt;
          if (b.on) { laserErase(s, b.x, b.y, Math.cos(b.face), Math.sin(b.face), 1000, 6); b.lh = Math.min(b.lh, 0.05); while (b.lh <= 0) { b.lh += 0.05; const ca = Math.cos(b.face), sa = Math.sin(b.face); withSrc(() => { for (const e of s.enemies) { if (!alive(e)) continue; const dx = e.x - b.x, dy = e.y - b.y, al = dx * ca + dy * sa, ac = Math.abs(-dx * sa + dy * ca); if (al > -e.r * 0.5 && ac < e.r + 14) { /* 0.05초 다단히트(총합 동일) + 판정 폭 최대 */ damage(s, e, 10.5, PK, false, true); if (s.t - (e.dpn ?? -1) > 0.3) { e.dpn = s.t; popNum(s, e.x, e.y - e.r, Math.max(1, Math.round(42 * 0.3 / 0.2 * s.p.atk)), "#ff8ae0", false); } if (!(e.lhx > s.t)) { e.lhx = s.t + 0.1; s.fx.push({ kind: "dpix", x: e.x + (Math.random() - 0.5) * e.r, y: e.y + (Math.random() - 0.5) * e.r, t: 0.18, life: 0.18, sd: Math.random() * 1000 }); } } } }); } } else b.lh = 0;
        } else if (q.inferno) {
          infFlame(b, false);
        } else {
          if (b.hit <= 0 && s.enemies.some((e) => alive(e) && dist2(e, b) < 330 ** 2)) { b.hit = q.cd * haste; fan(b, b.face, q.dmg); }
          if (q.aegis && b.ac <= 0 && s.foeShots.some((f) => Math.hypot(f.x - b.x, f.y - b.y) < 50)) { for (const f of s.foeShots) if (Math.hypot(f.x - b.x, f.y - b.y) < 50) { s.fx.push({ kind: "dripple", x: f.x, y: f.y, t: 0.15, life: 0.15 }); s.fx.push({ kind: "arc", x: b.x, y: b.y, x2: f.x, y2: f.y, t: 0.15, life: 0.15, color: "#FF1493", lw: 4, sb: 8, cw: 2, core: "#FFFFFF", lt: true }); burst(s, f.x, f.y, 4, "#ff69b4", 120, 1.6, 0.25); } s.foeShots = s.foeShots.filter((f) => Math.hypot(f.x - b.x, f.y - b.y) >= 50); b.ac = 1.0; s.fx.push({ kind: "ring", x: b.x, y: b.y, r: 50, t: 0.3, life: 0.3, color: PK }); burst(s, b.x, b.y, 6, PK, 120, 2, 0.3); }
        }
      });
      const dpS = (e) => Math.hypot(e.x - p.x, e.y - p.y);
      nT.forEach((b, i) => {
        b.hit -= dt;
        if (UF) return;
        const dp = Math.hypot(b.x - p.x, b.y - p.y);
        if (b.ret || dp > LEASH) { // 강제 복귀 (Hard Leash): 최대 이탈 거리를 넘으면 즉시 타겟을 끊고 플레이어 반경 60px 내로 1.8배 속도 복귀
          b.ret = true; b.tg = null; const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy) || 1, v = Math.min(d, 240 * 1.8 * dt); b.x += (dx / d) * v; b.y += (dy / d) * v; b.face = Math.atan2(dy, dx); if (d <= 60) b.ret = false; return;
        }
        b.rt = (b.rt ?? 0) - dt;
        if (!b.tg || !alive(b.tg) || dpS(b.tg) > DET + b.tg.r || b.rt <= 0) { // 플레이어와 가까운 순 정렬 → 30px 이내 동급이면 보스>중간보스·엘리트>슬로우>일반
          b.rt = 0.35; const cl = new Set(nT.filter((o) => o !== b && o.tg && alive(o.tg)).map((o) => o.tg));
          let L = s.enemies.filter((e) => alive(e) && dpS(e) < DET + e.r).sort((x, y) => dpS(x) - dpS(y)); const L2 = L.filter((e) => !cl.has(e)); if (L2.length) L = L2;
          if (L.length) { const d0 = dpS(L[0]); b.tg = L.filter((e) => dpS(e) <= d0 + 30).sort((x, y) => rank(x) - rank(y) || dpS(x) - dpS(y))[0]; } else b.tg = null;
        }
        const tg = b.tg;
        if (!tg) { const ang = s.t * 1.2 + i * 2.1, tx = p.x + Math.cos(ang) * 72, ty = p.y + Math.sin(ang) * 72, dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy) || 1, v = Math.min(d, 300 * dt); b.x += (dx / d) * v; b.y += (dy / d) * v; b.face = Math.atan2(dy, dx); return; }
        const dx0 = b.x - tg.x, dy0 = b.y - tg.y, d0 = Math.hypot(dx0, dy0) || 1, ang = Math.atan2(dy0, dx0) + dt * 1.2 * (i % 2 ? 1 : -1); // 목표 중심 40px 밀착
        const tx = tg.x + Math.cos(ang) * 40, ty = tg.y + Math.sin(ang) * 40, mx = tx - b.x, my = ty - b.y, md = Math.hypot(mx, my) || 1, mv = Math.min(md, 300 * dt);
        b.x += (mx / md) * mv; b.y += (my / md) * mv; b.face = Math.atan2(tg.y - b.y, tg.x - b.x);
        if (b.hit > 0 || d0 > 52) return; // 40px 근접 상태에서만 사격
        if (q.aegis) {
          b.hit = 0.75 * haste;
          const hit = pickTg(b, 190, 3);
          withSrc(() => { for (const e of hit) { damage(s, e, 75, PK, false, true); slowE(e, 0.7, 0.5); e.shockT = s.t + 0.5; s.fx.push({ kind: "arc", x: b.x, y: b.y, x2: e.x, y2: e.y, t: 0.18, life: 0.18, color: "#FF1493", lw: 5, sb: 8, cw: 1.5, core: "#FFF0F8", lt: true }); s.fx.push({ kind: "arc", x: b.x, y: b.y, x2: e.x, y2: e.y, t: 0.16, life: 0.16, color: "#00FFFF", lw: 3, cw: 1, core: "#E0FFFF" });
            const ch = s.enemies.filter((o) => o !== e && alive(o) && !hit.includes(o) && dist2(o, e) < (80 + o.r) ** 2).sort((u, v) => dist2(u, e) - dist2(v, e)).slice(0, 2);
            for (const o of ch) { damage(s, o, 45, PK, false, true); slowE(o, 0.7, 0.5); o.shockT = s.t + 0.5; s.fx.push({ kind: "arc", x: e.x, y: e.y, x2: o.x, y2: o.y, t: 0.18, life: 0.18, color: "#FF1493", lw: 5, sb: 8, cw: 1.5, core: "#FFF0F8", lt: true }); } } });
        } else if (q.prism) {
          b.hit = 0.85 * haste;
          for (let k = 0; k < 5; k++) s.later.push({ t: k * 0.06, src: "drone", run: () => { const t2 = alive(tg) ? tg : null, a0 = t2 ? Math.atan2(t2.y - b.y, t2.x - b.x) : b.face; // 라이플식 5연발 니들 (관통 3, 72, 사거리 260)
            shoot({ x: b.x + Math.cos(a0) * 8, y: b.y + Math.sin(a0) * 8, vx: Math.cos(a0) * 700, vy: Math.sin(a0) * 700, dmg: 72, r: 2.5, kind: "needle", col: "#ff1493", life: 260 / 700, pierce: 3 });
            s.fx.push({ kind: "ring", x: b.x, y: b.y, r: 6, t: 0.1, life: 0.1, color: "#ff69b4", lw: 1.5 }); } });
        } else if (q.inferno) {
          b.hit = 0.8 * haste; withSrc(() => { for (let k = -1; k <= 1; k++) { const a2 = b.face + k * 0.26; shoot({ x: b.x, y: b.y, vx: Math.cos(a2) * 480, vy: Math.sin(a2) * 480, dmg: 58, r: 4, kind: "sting", col: "#ff8ae0", life: RNG / 480, pierce: 1, dboom: [55, 35] }); } });
        } else { b.hit = q.cd * haste; fan(b, b.face, q.dmg); }
      });
    }
  }
  if (cur) tagAll(s, cur);
  SRC = "etc";
}


// ====================================================================================================
// 13. 프리즘 레이저 탄환 소거 laserErase
// (원본 App.jsx 3967~3970줄)
// ====================================================================================================
function laserErase(s, x, y, ca, sa, len, hw) { // 프리즘 레이저에 닿은 적 탄환 삭제
  if (!s.foeShots.length) return; const n0 = s.foeShots.length;
  s.foeShots = s.foeShots.filter((b) => { const dx = b.x - x, dy = b.y - y, al = dx * ca + dy * sa, ac = Math.abs(-dx * sa + dy * ca); const hit = al > -10 && al < len && ac < hw + (b.r || 4); if (hit) s.fx.push({ kind: "dpix", x: b.x, y: b.y, t: 0.25, life: 0.25, sd: Math.random() * 1000 }); return !hit; });
}

// ====================================================================================================
// 14. 궁극기 상태머신 ultTick — 무적·시간정지 해제 폭발·분신/드론 연타·핵·성검 낙하·카르마 폼·로즈 궁극기
// (원본 App.jsx 3982~4216줄)
// ====================================================================================================
function ultTick(s, dt) {
  SRC = "ult";
  const u = s.ult, p = s.p, lv = (id) => s.weapons[id] ?? 0, zz = s.zoom || 1, hw = 190 / zz, hh = 280 / zz;
  const onScreen = () => s.enemies.filter((e) => alive(e) && Math.abs(e.x - p.x) < hw && Math.abs(e.y - p.y) < hh);
  const boom = (x, y, R, dmg, col) => {
    s.fx.push({ kind: "boom", x, y, r: R, t: 0.3, life: 0.3, col }); burst(s, x, y, 8, col, 160, 3, 0.4);
    for (const e of s.enemies) if (alive(e) && Math.hypot(e.x - x, e.y - y) < R + e.r) damage(s, e, dmg, col);
  };
  for (const k of ["gun", "axe", "rain", "sage", "sea", "gold"]) if (u[k] > 0) u[k] = Math.max(0, u[k] - dt);
  if (s.rult) { // 로즈 커맨더 Lv1~19 궁극기 상태 머신
    const R = s.rult, lvl = s.weapons.drone ?? 1, base = P.drone(lvl, undefined).dmg, rb = (e, mult) => { const c = (R.rb.get(e) ?? 0) + 1; R.rb.set(e, c); return mult * (c > 1 ? 0.5 : 1); };
    R.t += dt; R.sh -= dt; if (R.sh > 0) { s.foeShots = []; s.warns = []; }
    if (R.t >= 0.3 && R.t < 6) R.ang += dt * 3.4;
    R.d.forEach((d, i) => {
      if (d.st === "orb") {
        const an = R.ang + (i * Math.PI) / 6; d.a = an; d.fa = an; d.x = p.x + Math.cos(an) * 95; d.y = p.y + Math.sin(an) * 95;
        if (R.t >= 0.3 && R.t < 6) { d.tk -= dt; while (d.tk <= 0) { d.tk += 0.15; s.shots.push({ x: d.x + Math.cos(an) * 10, y: d.y + Math.sin(an) * 10, vx: Math.cos(an) * 560, vy: Math.sin(an) * 560, life: 280 / 560, seen: new Set(), r: 3, pierce: 2, kind: "rtrace", dmg: base * 0.45, col: "#ff2a85", src: "drone" }); s.fx.push({ kind: "dcross", x: d.x + Math.cos(an) * 12, y: d.y + Math.sin(an) * 12, t: 0.09, life: 0.09 }); } }
        if (R.t >= 0.3) { // 공전 접촉: 탄환 삭제 + 약한 피해 + 넉백
          if (s.foeShots.length) { const n0 = s.foeShots.length; s.foeShots = s.foeShots.filter((b) => { const q = (b.x - d.x) ** 2 + (b.y - d.y) ** 2 > (12 + (b.r || 4)) ** 2; if (!q) s.fx.push({ kind: "dpix", x: b.x, y: b.y, t: 0.25, life: 0.25, sd: Math.random() * 1000 }); return q; }); if (s.foeShots.length < n0) snd("deflect"); }
          d.ct = d.ct || new Map();
          for (const e of s.enemies) { if (!alive(e) || Math.hypot(e.x - d.x, e.y - d.y) > e.r + 11 || s.t < (d.ct.get(e) ?? 0)) continue; d.ct.set(e, s.t + 0.4);
            damage(s, e, base * 0.6, "#ffb6dc", false, true); if (s.t - (e.dpn ?? -1) > 0.15) { e.dpn = s.t; popNum(s, e.x, e.y - e.r, Math.max(1, Math.round(base * 0.6 * s.p.atk)), "#ffd6ea", false); }
            const dx = e.x - p.x, dy = e.y - p.y, dd = Math.hypot(dx, dy) || 1; e.kx += (dx / dd) * 160; e.ky += (dy / dd) * 160; s.fx.push({ kind: "dcross", x: d.x, y: d.y, t: 0.12, life: 0.12 }); }
        }
        if (R.t >= 7) { d.st = "fly"; d.sx = d.x; d.sy = d.y; }
      } else if (d.st === "fly") {
        const vx = Math.cos(d.a) * 750, vy = Math.sin(d.a) * 750; d.x += vx * dt; d.y += vy * dt; d.dist += 750 * dt; d.tr.push({ x: d.x, y: d.y }); if (d.tr.length > 16) d.tr.shift();
        let boom = d.dist >= 380;
        for (const e of s.enemies) { if (!alive(e) || d.hit.has(e) || Math.hypot(e.x - d.x, e.y - d.y) > e.r + 9) continue; d.hit.add(e);
          damage(s, e, base * 2.5, "#ffa6d2", false, true); if (s.t - (e.dpn ?? -1) > 0.15) { e.dpn = s.t; popNum(s, e.x, e.y - e.r, Math.max(1, Math.round(base * 2.5 * s.p.atk)), "#ffd6ea", false); }
          if (e.type === "boss" || e.elite || e.mid || d.hit.size >= 2) boom = true; }
        if (boom) { d.st = "dead"; s.fx.push({ kind: "rblast", x: d.x, y: d.y, r: 95, t: 0.6, life: 0.6, sd: Math.random() * 1000 }); s.shake = Math.max(s.shake, 0.12);
          for (const e of s.enemies) { if (!alive(e)) continue; const dx = e.x - d.x, dy = e.y - d.y, dd = Math.hypot(dx, dy); if (dd < 95 + e.r) { const m = rb(e, 6.5); damage(s, e, base * m, "#ffb6dc", false, true); if (s.t - (e.dpn ?? -1) > 0.15) { e.dpn = s.t; popNum(s, e.x, e.y - e.r, Math.max(1, Math.round(base * m * s.p.atk)), "#ffd6ea", false); } e.kx += (dx / (dd || 1)) * 200; e.ky += (dy / (dd || 1)) * 200; } } }
      }
    });
    if (R.d.every((d) => d.st === "dead")) { // 기존 드론 편대 복귀
      for (const d of s.drones ?? []) { d.x = p.x + (Math.random() - 0.5) * 24; d.y = p.y + (Math.random() - 0.5) * 24; d.vx2 = undefined; d.tg = null; d.ret = false; }
      s.fx.push({ kind: "dgather", x: p.x, y: p.y, t: 0.5, life: 0.5, sd: Math.random() * 1000 }); s.rult = null;
    }
  }
  if (s.itrail && s.itrail.length) { // 인페르노 화염 궤적: 2.0초 소멸, 0.25초마다 45 피해 + 화상 (겹친 구간 중복 피해 없음)
    for (const g of s.itrail) g.t -= dt; s.itrail = s.itrail.filter((g) => g.t > 0); s.itk = (s.itk ?? 0) - dt;
    if (s.itk <= 0) { s.itk = 0.25; for (const e of s.enemies) { if (!alive(e)) continue; if (!s.itrail.some((g) => Math.hypot(e.x - g.x, e.y - g.y) < g.r + e.r * 0.5)) continue; damage(s, e, 45, "#ff5a3a", false, true); if (s.t - (e.dpn ?? -1) > 0.25) { e.dpn = s.t; popNum(s, e.x, e.y - e.r, Math.max(1, Math.round(45 * s.p.atk)), "#ffd6ea", false); } e.burn = 2; e.burnD = 45; e.burnEvery = 0.5; e.burnSrc = "ult"; if (!(e.burnT > 0)) e.burnT = 0.5; } }
  }
  if (s.dult && s.dult.t > 0) { // 블레이드 세라핌 궁극기 (6.0초)
    const D = s.dult, PK = "#ff69b4"; D.t -= dt; D.el += dt; D.sh -= dt; D.tk -= dt; if (D.sh > 0) { s.foeShots = []; s.warns = []; }
    const fa = (p.fx || p.fy) ? Math.atan2(p.fy, p.fx) : Math.PI / 2, slowE = (e, f, t) => { e.slowF = e.slow > 0 ? Math.min(e.slowF ?? 1, f) : f; e.slow = Math.max(e.slow, t); };
    if (D.k === "A") { // 아이기스 스파크 궁극기 — 8각별 마법진 (6.0초 4단계): 1 정렬·페이드인 / 2 가속회전·전맵 흡인·강제 빙결 / 3 급정지·릴레이 낙뢰 / 4 팽창·대폭발·얼음 파쇄
      const el = D.el, R = 210; if (D.ang === undefined) { D.ang = 0; D.fz = new Set(); D.li = 0; D.lst = null; }
      if (D.sh > 0) s.kinv = Math.max(s.kinv, 0.2); // 초반 3초 무적 + 탄막 소거(상단 D.sh)
      if (el >= 1 && el < 4) { // 2단계: 가속 회전 + 전 맵 흡인(초기 이속의 50% → 점차 가속) + 보스 포함 강제 빙결
        const u = (el - 1) / 3; D.ang += (1.2 + 10 * u * u) * dt;
        for (const e of s.enemies) { if (!alive(e) || e.pil || e.cocoon) continue; e.stun = Math.max(e.stun || 0, 0.3); e.slow = Math.max(e.slow, 0.3); e.ice = true; D.fz.add(e);
          const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1, stop = 45 + e.r; if (d > stop) { const v = Math.max(e.spd || 0, 40) * (0.5 + 1.5 * u) * dt, m = Math.min(v, d - stop); e.x += dx / d * m; e.y += dy / d * m; } }
        if (Math.random() < dt * 14) s.fx.push({ kind: "dpix", x: p.x + (Math.random() - 0.5) * 300, y: p.y + (Math.random() - 0.5) * 300, t: 0.3, life: 0.3, sd: Math.random() * 1000 });
      }
      if (el >= 4 && el < 5) { // 3단계: 급정지 + 1초간 순차 릴레이 낙뢰(1마리 1발, interval = 1.0s / 대상 수, 무작위 순서)
        if (!D.lst) { D.lst = s.enemies.filter((e) => alive(e) && Math.hypot(e.x - p.x, e.y - p.y) < R + e.r + 20); for (let i = D.lst.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [D.lst[i], D.lst[j]] = [D.lst[j], D.lst[i]]; } }
        for (const e of s.enemies) if (alive(e) && e.ice) { e.stun = Math.max(e.stun || 0, 0.3); e.slow = Math.max(e.slow, 0.3); }
        const due = Math.min(D.lst.length, Math.floor((el - 4) * D.lst.length) + 1);
        while (D.li < due) { const e = D.lst[D.li++]; if (!alive(e)) continue; const sx = e.x + (Math.random() - 0.5) * 36, sy = e.y - 320;
          s.fx.push({ kind: "arc", x: sx, y: sy, x2: e.x, y2: e.y, t: 0.25, life: 0.25, color: "#2979FF", lw: 10, cw: 3, core: "#FFFFFF", lt: true, sb: 12 }); s.fx.push({ kind: "arc", x: sx, y: sy, x2: e.x, y2: e.y, t: 0.18, life: 0.18, color: "#00E5FF", lw: 4, cw: 1.5, core: "#FFFFFF", lt: true });
          s.fx.push({ kind: "dcross", x: e.x, y: e.y, t: 0.18, life: 0.18 }); damage(s, e, 320, "#00e5ff", false, true); e.shockT = s.t + 0.4; burst(s, e.x, e.y, 5, Math.random() < 0.5 ? "#00e5ff" : "#ffffff", 140, 2, 0.35);
          if (s.t - (e.dpn ?? -1) > 0.1) { e.dpn = s.t; popNum(s, e.x, e.y - e.r, Math.round(320 * (e.slow > 0 ? 1.25 : 1)), "#80d8ff", false); } s.shake = Math.max(s.shake, 0.04); }
      }
      if (el >= 5 && el < 6) { for (const e of s.enemies) if (alive(e) && e.ice) { e.stun = Math.max(e.stun || 0, 0.3); e.slow = Math.max(e.slow, 0.3); } }
      if (D.t <= 0 && !D.boom) { D.boom = true; // 6.0초: 마법진 대폭발 + 얼음 파쇄 (반경 230, 1,400 광역 + 넉백 240, 둔화 시 +25%는 damage()의 로즈 패시브)
        s.fx.push({ kind: "mcboom", x: p.x, y: p.y, r: R, t: 0.7, life: 0.7, ang: D.ang }); s.fx.push({ kind: "gcur", x: p.x, y: p.y, r: R, t: 1.2, life: 1.2, sd: Math.random() * 1000 }); s.shake = Math.max(s.shake, 0.125);
        for (const e of D.fz) if (alive(e) || e.ice) { s.fx.push({ kind: "ishat", x: e.x, y: e.y, r: e.r, t: 0.8, life: 0.8, sd: Math.random() * 1000 }); }
        for (const e of s.enemies) { if (!alive(e)) continue; const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1; if (d < 230 + e.r) { damage(s, e, 1400, "#80d8ff", false, true); if (s.t - (e.dpn ?? -1) > 0.05) { e.dpn = s.t; popNum(s, e.x, e.y - e.r, Math.round(1400 * (e.slow > 0 ? 1.25 : 1)), "#e0f7fa", true); } e.kx += dx / d * 240; e.ky += dy / d * 240; } }
        for (const e of D.fz) { e.ice = false; if (e.stun > 0) e.stun = 0; } for (const bd of s.drones ?? []) bd.rigid = false;
      }
    } else if (D.k === "P") { // 세라핌 저지먼트 빔: 0.06초 다단히트(총 100타) 45 + 지속 넉백 + 감전(이속 -60%), 보스 면역 무시
      const ca = Math.cos(fa), sa = Math.sin(fa), cx = p.x + ca * 45, cy = p.y + sa * 45; D.cx = cx; D.cy = cy; D.fa = fa;
      while (D.tk <= 0) {
        D.tk += 0.06;
        for (const e of s.enemies) { if (!alive(e)) continue; const dx = e.x - cx, dy = e.y - cy, al = dx * ca + dy * sa, ac = Math.abs(-dx * sa + dy * ca); if (al > -20 && al < 1400 + e.r && ac < 60 + e.r) {
          damage(s, e, e.slow > 0 && Math.random() < 0.3 ? 90 : 45, "#ff2a85", false, true); if (s.t - (e.dpn ?? -1) > 0.2) { e.dpn = s.t; popNum(s, e.x, e.y - e.r, Math.max(1, Math.round(45 * s.p.atk)), "#ff8ae0", false); }
          if (e.hp > 0) { e.x += ca * 2.5; e.y += sa * 2.5; e.slowF = 0.4; e.slow = Math.max(e.slow, 0.25); e.shockT = s.t + 0.2; if (Math.random() < 0.35) burst(s, e.x, e.y, 2, "#ff8ae0", 110, 1.8, 0.25); } } }
        laserErase(s, cx, cy, ca, sa, 1400, 55);
        s.shake = Math.max(s.shake, 0.1); // = BEAMFX_ROSE.shakeAmplitude(2.0) × 0.05
      }
      D.kb = (D.kb ?? 0) - dt; if (D.kb <= 0) { D.kb = 0.2; for (const e of s.enemies) { if (!alive(e)) continue; const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1; if (d > 95 + e.r * 0.5) continue; e.kx += (dx / d) * 240; e.ky += (dy / d) * 240; damage(s, e, 10, "#ff8ae0", false, true); } } // 역풍 방어막: 반경 95px 내 모든 적을 0.2초마다 강도 240으로 밀어냄(피해 10)
      D.fr = (D.fr ?? 0) - dt; if (D.fr <= 0) { D.fr = 0.07; const bx = p.x + (p.fx || 0) * 8, by = p.y + 13; burst(s, bx, by, 2, Math.random() < 0.5 ? "#ffb6dc" : "#ffffff", 80, 1.6, 0.3); if (Math.random() < 0.5) s.fx.push({ kind: "dpix", x: bx, y: by, t: 0.25, life: 0.25, sd: Math.random() * 1000 }); } // 땅을 긁는 마찰 스파크·먼지
    } else if (D.k === "I") { // 인페르노 볼텍스 & 과열 자폭 (6.0초): 0~1.5 가속·확장 / 1.5~5.0 화염 토네이도 돌진 + 화염 궤적 / 5.0~6.0 폭발 + 과열 드론 자폭
      const el = D.el, u1 = Math.min(1, el / 1.5), BURN = (o) => { o.burn = 2; o.burnD = 45; o.burnEvery = 0.5; o.burnSrc = "ult"; if (!(o.burnT > 0)) o.burnT = 0.5; };
      const dmgN = (e, a, col) => { damage(s, e, a, col, false, true); if (s.t - (e.dpn ?? -1) > 0.15) { e.dpn = s.t; popNum(s, e.x, e.y - e.r, Math.max(1, Math.round(a * s.p.atk)), "#ffd6ea", false); } };
      if (D.sh > 0) s.kinv = Math.max(s.kinv || 0, 0.2);
      D.ang = (D.ang ?? 0) + (3 + 5 * u1) * dt; D.Rr = 100 + 50 * u1; D.Rt = el < 1.5 ? 150 * u1 : el < 5 ? 150 : 0;
      for (const b of s.drones ?? []) { if (el < 0.1) b.fp = []; b.heat = el < 4 ? 0 : el < 5 ? el - 4 : (b.st === "gone" || b.st === "fly" ? 1 : 1); }
      D.hk = (D.hk ?? 0) - dt;
      if (el >= 1.5 && el < 5) {
        if (D.hk <= 0) { D.hk = 0.15; for (const e of s.enemies) { if (!alive(e)) continue; const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1; if (d > D.Rt + e.r) continue; dmgN(e, 95, "#ff5a3a"); e.kx += (dx / d) * 80; e.ky += (dy / d) * 80; BURN(e); } }
        s.itrail ??= []; const lt = s.itrail[s.itrail.length - 1];
        if (!lt || Math.hypot(lt.x - p.x, lt.y - p.y) >= 20) { s.itrail.push({ x: p.x, y: p.y, r: D.Rr / 2, t: 2, life: 2 }); if (s.itrail.length > 220) s.itrail.shift(); }
      }
      if (el >= 5 && !D.ex) { D.ex = 1; D.bh = new Map(); D.Rt = 0;
        s.fx.push({ kind: "iboom", x: p.x, y: p.y, r: 260, t: 0.8, life: 0.8, sd: Math.random() * 1000 }); burst(s, p.x, p.y, 36, "#ff3d00", 320, 3, 0.7); burst(s, p.x, p.y, 20, "#ff2a85", 260, 2.6, 0.6); s.shake = Math.max(s.shake, 0.18);
        for (const e of s.enemies) { if (!alive(e)) continue; const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1; if (d > 260 + e.r) continue; const bn = e.burn > 0; dmgN(e, 950 + (bn ? 400 : 0), bn ? "#fff0f5" : "#ff5a3a"); if (bn) { e.burn = 0; s.fx.push({ kind: "dpix", x: e.x, y: e.y, t: 0.3, life: 0.3 }); } e.kx += (dx / d) * 220; e.ky += (dy / d) * 220; }
        for (const b of s.drones ?? []) { const ang = Math.atan2(b.y - p.y, b.x - p.x); b.st = "fly"; b.fa = ang; b.fd = 0; b.heat = 1; b.trI = []; b.rigid = true; b.face = ang; b.fp = []; }
      }
      for (const b of s.drones ?? []) { // 회전 드론 접촉 탄환 삭제 (직전 위치→현재 위치 선분 기준으로 고속 회전 시 통과 방지)
        const px0 = b.cpx ?? b.x, py0 = b.cpy ?? b.y; b.cpx = b.x; b.cpy = b.y; if (b.hide || !s.foeShots.length) continue;
        const sx = b.x - px0, sy = b.y - py0, sl = sx * sx + sy * sy || 1;
        s.foeShots = s.foeShots.filter((f) => { const tt = Math.max(0, Math.min(1, ((f.x - px0) * sx + (f.y - py0) * sy) / sl)), dx = f.x - (px0 + sx * tt), dy = f.y - (py0 + sy * tt), hit = dx * dx + dy * dy < 16 * 16; if (hit) s.fx.push({ kind: "dripple", x: f.x, y: f.y, t: 0.15, life: 0.15 }); return !hit; }); }
      for (const b of s.drones ?? []) { // 과열 드론: 직선 돌진(비유도) 800px/s, 최대 420px, 적 접촉/최대 거리에서 자폭(r95, 450)
        if (b.trI && b.trI.length) { for (const q of b.trI) q.l += dt; while (b.trI.length && b.trI[0].l > 0.45) b.trI.shift(); }
        if (b.st !== "fly") continue;
        const stp = 800 * dt; b.x += Math.cos(b.fa) * stp; b.y += Math.sin(b.fa) * stp; b.fd += stp; (b.trI ??= []).push({ x: b.x, y: b.y, l: 0 });
        let hit = b.fd >= 420; if (!hit) for (const e of s.enemies) if (alive(e) && Math.hypot(e.x - b.x, e.y - b.y) < e.r + 16) { hit = true; break; }
        if (hit) { b.st = "gone"; b.hide = true; s.fx.push({ kind: "pflame", x: b.x, y: b.y, r: 95, t: 0.45, life: 0.45, sd: Math.random() * 1000 }); burst(s, b.x, b.y, 14, "#ff3d00", 220, 2.6, 0.5); burst(s, b.x, b.y, 6, "#fff0f5", 160, 2, 0.4); s.shake = Math.max(s.shake, 0.06);
          for (const e of s.enemies) { if (!alive(e)) continue; if (Math.hypot(e.x - b.x, e.y - b.y) > 95 + e.r) continue; let a = 450; if (e.type === "boss" || e.mid) { const c = D.bh.get(e) ?? 0; D.bh.set(e, c + 1); if (c > 0) a = 225; } dmgN(e, a, "#ff5a3a"); } }
      }
      if (D.t <= 0 && !D.end) { D.end = 1; s.shake = Math.max(s.shake, 0.125);
        for (const b of s.drones ?? []) { b.st = null; b.hide = false; b.heat = 0; b.rigid = false; b.fa = undefined; b.trI = []; b.fp = []; b.x = p.x + (Math.random() - 0.5) * 30; b.y = p.y + (Math.random() - 0.5) * 30; b.vx2 = undefined; b.tg = null; b.ret = false; }
        s.fx.push({ kind: "dgather", x: p.x, y: p.y, t: 0.5, life: 0.5, sd: Math.random() * 1000 }); }
    }
    if (D.t <= 0) s.dult = null;
  }
  if (s.tstop > 0) { // 크로노스 스톱 해제: 저장된 피해가 일제히 폭발
    s.tstop -= dt;
    if (s.tstop <= 0) {
      s.tstop = 0; RAW = true; snd("clock");
      for (const e of s.enemies) if (e.stored > 0 && e.hp > 0) { damage(s, e, e.stored, "#9be7ff"); e.stored = 0; e.marks = null; }
      RAW = false; s.shake = 1.0; s.fx.push({ kind: "ring", x: p.x, y: p.y, r: 720, t: 0.6, life: 0.6, color: "#ffffff" }); s.fx.push({ kind: "ring", x: p.x, y: p.y, r: 480, t: 0.5, life: 0.5, color: "#4db8ff" });
      for (let i = 0; i < 10; i++) s.fx.push({ kind: "kslash", x: p.x + (Math.random() * 2 - 1) * 170, y: p.y + (Math.random() * 2 - 1) * 260, a: Math.random() * 3.14, len: 520, t: 0.4, life: 0.4, col: i % 2 ? "#ffffff" : "#4db8ff" });
    }
  }
  if (u.karma > 0 && s.kd) { // 카르마 초월 궁극기: 6초간 맵 장악 + 탄환/예고 장판 무력화
    u.karma -= dt; const kd = s.kd; kd.el += dt; kd.tk -= dt; s.foeShots = []; s.warns = []; s.meteors = [];
    if (kd.type === 0) { // 오비탈 위성 레이저 폭격: 보스(없으면 밀집지) 추적
      while (kd.tk <= 0) {
        kd.tk += 0.15; const vv = onScreen(); let tg = s.boss && alive(s.boss) ? s.boss : null;
        if (!tg && vv.length) { let bc = -1; for (const e of vv.slice(0, 30)) { let c = 0; for (const o of vv) if (Math.hypot(o.x - e.x, o.y - e.y) < 130) c++; if (c > bc) { bc = c; tg = e; } } }
        const x = tg ? tg.x + (tg.type === "boss" ? (Math.random() - 0.5) * 50 : 0) : p.x + (Math.random() * 2 - 1) * hw, y = tg ? tg.y + (tg.type === "boss" ? (Math.random() - 0.5) * 50 : 0) : p.y + (Math.random() * 2 - 1) * hh;
        s.fx.push({ kind: "kpillar", x, y, t: 0.45, life: 0.45 });
        s.later.push({ t: 0.1, src: "ult", run: () => { boom(x, y, 115, 11088, "#ff2a55"); s.shake = Math.max(s.shake, 0.4); s.zones.push({ x, y, r: 80, t: 1.5, life: 1.5, dmg: 1848, tick: 0.2, every: 0.25, col: "#ff2a55", elec: true, slow: 0.55, src: "ult" }); if (s.zones.length > 150) s.zones.splice(0, s.zones.length - 150); } });
      }
    }
    if (kd.type === 2) { // 개기일식: 황금 번개 화살의 폭우
      while (kd.tk <= 0) { kd.tk += 0.025; const x = p.x + (Math.random() * 2 - 1) * hw, y = p.y + (Math.random() * 2 - 1) * hh; s.fx.push({ kind: "skyarrow", x, y, t: 0.25, life: 0.25, color: "#ffd24a" }); s.later.push({ t: 0.25, src: "ult", run: () => boom(x, y, 45, 1912.5, "#ffd24a") }); }
    }
    if (u.karma <= 0) { u.karma = 0; s.kd = null; }
  }
  if (u.gs > 0 || u.sea > 0) s.foeShots = []; // 감전·불바다 동안 새 탄환도 무력화
  if (u.sage > 0) s.foeShots = s.foeShots.filter((b) => Math.hypot(b.x - p.x, b.y - p.y) > 160); // 신선 황금 결계(반경 160)
  // 화살: 맵 전체에 3초간 폭발 화살비
  if (u.rain > 0) {
    s.rainH = (s.rainH ?? 0) - dt; // 황금 꼬리의 유도 화살 일제 사격
    while (s.rainH <= 0) { s.rainH += 0.09; for (let k = 0; k < 6; k++) { const a = Math.random() * 6.283; s.shots.push({ x: p.x, y: p.y - 6, vx: Math.cos(a) * 420, vy: Math.sin(a) * 420, life: 1.5, seen: new Set(), r: 5, pierce: 3, kind: "light", col: "#ffd24a", homing: true, hr: 800, turn: 7, trail: true, dmg: 30 + lv("bow") * 4 }); } }
    s.rainT = (s.rainT ?? 0) - dt;
    while (s.rainT <= 0) {
      s.rainT += 0.045; const dmg = 46 + lv("bow") * 7;
      const x = p.x + (Math.random() * 2 - 1) * hw, y = p.y + (Math.random() * 2 - 1) * hh;
      s.fx.push({ kind: "skyarrow", x, y, t: 0.3, life: 0.3, color: "#ff8a3d" });
      s.later.push({ t: 0.3, run: () => boom(x, y, 54, dmg, "#ff8a3d") });
    }
  }
  // 권총: 양손 게틀링을 쥐고 360° 회전하며 폭발탄 난사
  if (u.gun > 0) {
    s.gunA = (s.gunA ?? 0) + dt * 8.5; s.gunT = (s.gunT ?? 0) - dt;
    while (s.gunT <= 0) {
      s.gunT += 0.045;
      for (const side of [0, Math.PI]) for (let k = 0; k < 4; k++) { // 탄알 4배
        const a = s.gunA + side + (Math.random() - 0.5) * (k ? 0.3 : 0.06);
        s.shots.push({ x: p.x + Math.cos(a) * 16, y: p.y + Math.sin(a) * 16, vx: Math.cos(a) * 560, vy: Math.sin(a) * 560, life: 0.75, seen: new Set(), r: 4.5, pierce: 5, kind: "laser", th: 6.5, dmg: 22 + lv("blaster") * 2.2, col: "#ff2a2a", trail: k === 0, blast: k === 0, blastR: 40 });
      }
      s.fx.push({ kind: "muzzle", x: p.x + Math.cos(s.gunA) * 20, y: p.y + Math.sin(s.gunA) * 20, a: s.gunA, t: 0.05, life: 0.05, color: "#ffd24a", big: true });
      s.fx.push({ kind: "muzzle", x: p.x - Math.cos(s.gunA) * 20, y: p.y - Math.sin(s.gunA) * 20, a: s.gunA + Math.PI, t: 0.05, life: 0.05, color: "#ffd24a", big: true });
    }
  }
  if (u.gs > 0) { // 무한검제 궁극기
    u.gs -= dt; const el = 4 - u.gs, zz = s.zoom || 1, hw = 250 / zz, hh = 370 / zz;
    if (!s.gsHit && el >= 0.9) {
      s.gsHit = true; s.shake = 1.8; s.fx.push({ kind: "boom", x: s.gsAt.x, y: s.gsAt.y, r: 280, t: 0.6, life: 0.6, col: "#ffd700" }); s.fx.push({ kind: "boom", x: s.gsAt.x, y: s.gsAt.y, r: 180, t: 0.5, life: 0.5, col: "#fff3a0" });
      s.fx.push({ kind: "ring", x: p.x, y: p.y, r: 420, t: 0.7, life: 0.7, color: "#bfe6ff" });
      for (const e of s.enemies) if (alive(e) && Math.abs(e.x - p.x) < hw + e.r && Math.abs(e.y - p.y) < hh + e.r) {
        damage(s, e, 11794, "#bfe6ff"); e.stun = Math.max(e.stun || 0, 1.6);
        s.fx.push({ kind: "arc", x: p.x, y: p.y - 40, x2: e.x, y2: e.y, t: 0.3, life: 0.3, color: "#e6faff" });
      }
      s.foeShots = [];
    }
    if (el >= 0.9) { // 작은 검의 비
      s.gsT -= dt;
      while (s.gsT <= 0) {
        s.gsT += 0.05;
        const x = p.x + (Math.random() * 2 - 1) * hw, y = p.y + (Math.random() * 2 - 1) * hh;
        s.fx.push({ kind: "fsword", x, y, t: 0.3, life: 0.3, color: "#bfe6ff" });
        s.later.push({ t: 0.3, run: () => {
          burst(s, x, y, 4, "#bfe6ff", 120, 2.6, 0.3);
          for (const e of s.enemies) if (alive(e) && Math.hypot(e.x - x, e.y - y) < 44 + e.r) damage(s, e, 2041, "#bfe6ff");
        } });
      }
    }
    if (u.gs <= 0) u.gs = 0;
  }
  // 발키리 캐논: 핵폭탄 낙하 → 폭발 → 3초 불바다
  if (u.nuke > 0) {
    u.nuke -= dt;
    if (u.nuke <= 0) {
      u.nuke = 0; const { x, y } = s.nukeAt; s.shake = 1.4;
      s.fx.push({ kind: "nuke", x, y, t: 1.6, life: 1.6 });
      for (const e of s.enemies) {
        if (!alive(e)) continue;
        const dx = e.x - x, dy = e.y - y, dd = Math.hypot(dx, dy) || 1;
        if (dd < 800) damage(s, e, 260 + lv("valkyrie") * 4, "#ffb347");
        e.kx += (dx / dd) * (e.type === "boss" ? 120 : 900); e.ky += (dy / dd) * (e.type === "boss" ? 120 : 900);
      }
      s.foeShots = []; u.sea = 3; s.seaT = 0;
    }
  }
  if (u.sea > 0) {
    s.seaT -= dt;
    if (s.seaT <= 0) { s.seaT = 0.3; for (const e of onScreen()) { damage(s, e, 26, "#ff7a1f", false, true); if (Math.random() < 0.3) burst(s, e.x, e.y, 2, "#ffb347", 90, 2.6, 0.4); } }
  }
  // 스톰브레이커: 던져진 회전 도끼
  const th = s.thrown;
  if (th) {
    th.ang += dt * 16;
    const near = s.enemies.filter((e) => alive(e)).sort((a, b) => dist2(a, th) - dist2(b, th))[0];
    const go = (tx, ty, sp) => { const dx = tx - th.x, dy = ty - th.y, d = Math.hypot(dx, dy) || 1, v = Math.min(d, sp * dt); th.x += (dx / d) * v; th.y += (dy / d) * v; return d; };
    if (th.st === "out") {
      if (go(th.tx, th.ty, 600) < 16) { th.st = "stay"; th.stay = 6; th.tick = 0; }
    } else if (th.st === "stay") {
      th.stay -= dt; th.tick -= dt;
      if (near && dist2(near, th) < 300 ** 2) go(near.x, near.y, 95);
      if (th.tick <= 0) {
        th.tick = 0.1;
        for (const e of s.enemies) if (alive(e) && Math.hypot(e.x - th.x, e.y - th.y) < 86 + e.r) { damage(s, e, 24 + lv("stormbreaker") * 0.2, "#9be7ff", false, true); if (Math.random() < 0.2) s.fx.push({ kind: "arc", x: th.x, y: th.y, x2: e.x, y2: e.y, t: 0.18, life: 0.18, color: "#9be7ff" }); }
        const a = Math.random() * 6.28; burst(s, th.x + Math.cos(a) * 70, th.y + Math.sin(a) * 70, 2, "#9be7ff", 90, 2.6, 0.3);
      }
      if (th.stay <= 0) th.st = "back";
    } else if (go(p.x, p.y, 640) < 22) s.thrown = null;
  }
}

// ====================================================================================================
// 15. 궁극기 발동 useUlt (무기별 궁극기 분기)
// (원본 App.jsx 4217~4258줄)
// ====================================================================================================
// 분노 궁극기: 보유한 무기마다 화면 전체 공격 (게이지가 가득 차면 버튼으로 발동)
function useUlt(s, only) {
  SRC = "ult";
  if (s.over || s.pending > 0 || s.rage < RAGE_MAX - 1e-9) return false;
  const p = s.p, u = s.ult, lv = (id) => (only && id !== only ? 0 : s.weapons[id] ?? 0);
  let used = false;
  if (lv("sword")) { u.axe = 5; s.axeA = 0; used = true; } // 거대 도끼 태풍
  if (lv("bow")) { u.rain = 5; used = true; } // 3초 폭발 화살비
  if (lv("blaster")) { u.gun = 6.5; used = true; } // 양손 게틀링 회전 난사
  if (lv("valkyrie")) { u.nuke = 1.4; s.nukeAt = s.boss && alive(s.boss) ? { x: s.boss.x, y: s.boss.y } : { x: p.x, y: p.y }; used = true; }
  if (lv("karma")) { // 카르마: 궁극기마다 다음 폼으로 변신 + 초월 궁극기
    const k = s.karma; k.form = (k.form + 1) % 3; used = true;
    s.kinv = 3; u.karma = k.form === 1 ? 8 : 6; s.foeShots = []; s.warns = []; s.meteors = []; s.kPods = []; s.kSwd = null; s.kBl = null; s.kSt = null; s.kSn = null; s.kLn = [];
    s.kd = { type: k.form, el: 0, tk: 0, tp: 0, sx: p.x, sy: p.y - 190 };
    snd(k.form === 0 ? "orbital" : k.form === 1 ? "tstop" : "choir");
    if (k.form === 0) { s.shake = 0.6; s.fx.push({ kind: "ring", x: p.x, y: p.y, r: 320, t: 0.7, life: 0.7, color: "#ff2a55" }); }
    else if (k.form === 1) { s.tstop = 8; s.shake = 0.8; s.fx.push({ kind: "ring", x: p.x, y: p.y, r: 640, t: 0.9, life: 0.9, color: "#4db8ff" }); }
    else { s.shake = 1.0; s.fx.push({ kind: "ring", x: p.x, y: p.y, r: 700, t: 0.9, life: 0.9, color: "#ffd24a" }); }
  }
  if (lv("drone") >= 1 && lv("drone") < 20) { // 로즈 커맨더 Lv1~19 궁극기: 12기 소환 → 개틀링 → 차징 → 직선 자폭 (Lv20 궁극기와 별도 상태 머신)
    used = true; for (const f of s.foeShots.slice(0, 60)) s.fx.push({ kind: "dpix", x: f.x, y: f.y, t: 0.5, life: 0.5 }); s.foeShots = []; s.warns = [];
    s.rult = { t: 0, sh: 3, ang: 0, old: (s.drones ?? []).map((d) => ({ x: d.x, y: d.y })), rb: new Map(), d: Array.from({ length: 12 }, (_, i) => ({ k: "O", x: p.x + Math.cos((i * Math.PI) / 6) * 95, y: p.y + Math.sin((i * Math.PI) / 6) * 95, a: (i * Math.PI) / 6, st: "orb", tk: 0.3 + (i % 4) * 0.0375, hit: new Set(), tr: [], dist: 0, face: 0, hold: 0, rigid: true, noTrail: true })) };
  }
  if (lv("drone") >= 20 && s.wpick.drone) { // 블레이드 세라핌 궁극기: 선택한 Lv20 진화 트리에 따라 6초간 전개 + 3초간 적 탄환 무력화
    const k = s.wpick.drone === "droneAegis" ? "A" : s.wpick.drone === "dronePrism" ? "P" : "I"; used = true;
    s.dult = { k, t: 6, el: 0, tk: 0, sh: 3, n: 0, tz: 0 }; s.foeShots = []; s.warns = [];
    s.fx.push({ kind: "dwave", x: p.x, y: p.y, r: 450, t: 0.7, life: 0.7 });
  }
  if (lv("cheonwoo")) { u.sage = 8; used = true; s.fx.push({ kind: "pillar", x: p.x, y: p.y, t: 1.0, life: 1.0 }); }
  if (lv("stormbreaker")) { // 초대형 검 낙하 → 맵 전체 감전 + 검의 비
    u.gs = 4; s.gsHit = false; s.gsT = 0; u.gold = 10; used = true;
    s.gsAt = s.boss && alive(s.boss) ? { x: s.boss.x, y: s.boss.y } : { x: p.x, y: p.y }; // 발동 순간의 고정 좌표
  }
  if (used && (lv("valkyrie") || lv("cheonwoo") || lv("stormbreaker") || lv("karma"))) { // 신화 궁극기: 발동과 동시에 맵의 모든 적 탄환 삭제
    s.foeShots = []; s.fx.push({ kind: "ring", x: p.x, y: p.y, r: 340, t: 0.6, life: 0.6, color: "#ffffff" });
  }
  if (!used) return false;
  if (!lv("karma")) snd("ult");
  s.rage = 0; s.shake = Math.max(s.shake, 0.5); s.banner = 1.6; s.bannerKind = "ult";
  s.fx.push({ kind: "ring", x: p.x, y: p.y, r: 220, t: 0.5, life: 0.5, color: "#ff5ad8" });
  return true;
}

// ====================================================================================================
// 16. 신화 무기 10초 체험 startTrial / trialTick
// (원본 App.jsx 4260~4277줄)
// ====================================================================================================
// 부활 보너스: 신화 무기 10초 체험 (궁극기 1회)
function startTrial(s, id) {
  const tr = s.trial; if (!tr) return;
  tr.pick = false; tr.id = id; tr.t = 10; tr.had = (s.weapons[id] ?? 0) > 0; tr.rage0 = s.rage; tr.lv0 = s.weapons[id] ?? 0;
  s.weapons[id] = 20; s.rage = RAGE_MAX; s.thrown = null;
  s.fx.push({ kind: "ring", x: s.p.x, y: s.p.y, r: 200, t: 0.6, life: 0.6, color: "#ffd43b" });
}
function trialTick(s, dt) {
  const tr = s.trial; if (!tr || tr.pick) return;
  tr.t -= dt;
  if (tr.t <= 0) {
    if (tr.stash) { s.weapons = tr.stash; s.karma = tr.kk ?? null; if (s.karma) s.karma.form = tr.kf0; s.kPods = []; s.kThr = null; }
    else if (tr.had) s.weapons[tr.id] = tr.lv0; else delete s.weapons[tr.id];
    s.thrown = null; s.ult.axe = 0; s.ult.nuke = 0; s.ult.sage = 0; s.ult.gs = 0;
    if (tr.id === "karma") { s.ult.karma = 0; s.kd = null; s.kinv = Math.min(s.kinv, 0); if (s.tstop > 0) s.tstop = 0.001; }
    s.rage = Math.min(tr.rage0, RAGE_MAX); s.trial = null;
  }
}

// ====================================================================================================
// 17. stepRun 내 무기 호출 순서 (trialTick → fireWeapons → ultTick → later 큐)
// (원본 App.jsx 3562~3568줄)
// ====================================================================================================
function __stepRun_weaponCalls(s, dt) {
  trialTick(s, dt);
  SRC = "etc";
  fireWeapons(s, dt);
  ultTick(s, dt);
  SRC = "etc";
  for (const ev of s.later) { if (s.freezeT > 0 && (!ev.src || ev.boss)) continue; ev.t -= dt; if (ev.t <= 0) { ev.done = true; SRC = ev.src ?? "etc"; ev.run(); if (ev.src) tagAll(s, ev.src); SRC = "etc"; } }
  s.later = s.later.filter((ev) => !ev.done);
}

// ====================================================================================================
// 18. stepRun 내 플레이어 투사체(s.shots) 이동·충돌·관통·반사·유도 처리
// (원본 App.jsx 3604~3751줄)
// ====================================================================================================
function __stepRun_playerShots(s, dt, frozen) {
  for (const b of s.shots) {
    SRC = b.src ?? "etc";
    if (b.stuck) { // 롱기누스: 보스에 박힌 채 따라다니며 1초간 서서히 사라진다
      if (b.myth && b.fade - dt <= 0 && b.fade > 0) { const bx = b.x, by = b.y; for (let i = 0; i < 14; i++) burst(s, bx + (Math.random() - 0.5) * 120, by + (Math.random() - 0.5) * 120, 1, i % 2 ? "#ff2a48" : "#ffffff", 50, 1.6, 0.5); s.fx.push({ kind: "ring", x: bx, y: by, r: 50, t: 0.35, life: 0.35, color: "#ffffff" }); }
      b.fade -= dt; const se = b.stuck.e; b.x = se.x + b.stuck.ox; b.y = se.y + b.stuck.oy;
      if (Math.random() < 0.2) burst(s, b.x + (Math.random() - 0.5) * 40, b.y + (Math.random() - 0.5) * 40, 1, "#ff3a55", 40, 1.1, 0.15); // 아주 작고 희미한 전기 스파크
      if (b.fade <= 0) b.life = 0;
      continue;
    }
    if (b.chk) { chakStep(s, b, dt); continue; }
    if (b.fuse != null) { // 벙커버스터: 박힌 뒤 0.4초 후 폭발
      b.fuse -= dt; if (b.anchor) { b.x = b.anchor.e.x + b.anchor.ox; b.y = b.anchor.e.y + b.anchor.oy; }
      if (b.fuse <= 0) { blast(s, b.x, b.y, 150, b.bdmg, "#ff8a3d", 520); s.shake = Math.max(s.shake, 0.45); b.life = 0; }
      continue;
    }
    if (b.mdr) { mythDrillStep(s, b, dt); continue; }
    if (b.drill && b.gr) {
      const g = b.gr; g.t -= dt; g.n -= dt; b.life -= dt * 0.3;
      if (g.n <= 0 && alive(g.e)) { snd("drill"); g.n = 0.025; damage(s, g.e, b.dmg * 0.084 * Math.pow(1.08, (g.k = (g.k ?? -1) + 1)), "#ffcf6a", false, true); g.e.drillT = 0.15; burst(s, b.x + Math.cos(b.fang) * 26, b.y + Math.sin(b.fang) * 26, 3, "#ffd24a", 170, 2, 0.22); }
      if (Math.random() < 0.25) burst(s, b.x + Math.cos(b.fang) * 26, b.y + Math.sin(b.fang) * 26, 2, Math.random() < 0.5 ? "#ffe36b" : "#ff9a3d", 150, 1.8, 0.2);
      if (g.t <= 0 || !alive(g.e)) { b.vx = b.svx; b.vy = b.svy; b.gr = null; b.life = 0; }
      continue;
    }
    if (b.lng && (b.wind > 0 || b.hold > 0)) { // 투척 예비 동작: 0.45초간 30px 당겨진 뒤, 1초간 목표를 찾듯 조준하고 발사
      let ea = 1;
      if (b.wind > 0) { b.wind -= dt; const k = Math.min(1, 1 - b.wind / b.wind0); ea = k * (2 - k); }
      else {
        b.hold -= dt; let tg = null, bd = 520 * 520;
        if (s.boss && alive(s.boss)) tg = s.boss;
        else for (const e of s.enemies) { if (!alive(e)) continue; const d2 = dist2(p, e); if (d2 < bd) { bd = d2; tg = e; } }
        if (tg) { let da = Math.atan2(tg.y - p.y, tg.x - p.x) - b.ang0; da = Math.atan2(Math.sin(da), Math.cos(da)); b.ang0 += da * Math.min(1, dt * 9); }
        else b.ang0 += Math.sin(s.t * 7) * dt * 0.8; // 적이 없으면 두리번거린다
      }
      const c = Math.cos(b.ang0), sn = Math.sin(b.ang0), tr = b.wind <= 0 ? Math.sin(s.t * 60) * 0.8 : 0;
      b.x = p.x + c * (18 - 30 * ea) - sn * tr; b.y = p.y + sn * (18 - 30 * ea) + c * tr; b.vx = c * 1e-3; b.vy = sn * 1e-3; b.px = b.x; b.py = b.y;
      if (b.wind <= 0 && b.hold <= 0) { b.vx = c * (b.myth ? 4024 : 2012); b.vy = sn * (b.myth ? 4024 : 2012); b.fly = 0; s.fx.push({ kind: "sonic", x: b.x, y: b.y, a: b.ang0, t: 0.35, life: 0.35 }); s.shake = Math.max(s.shake, 0.12); }
      continue;
    }
    if (b.lng) { b.px = b.x; b.py = b.y; b.fly = (b.fly ?? 0) + dt; }
    if (b.lng && Math.hypot(b.x - p.x, b.y - p.y) > 700) b.life = 0;
    if (b.kind === "chakS" && !b.mini && !b.spawned && (b.spawnNow || Math.hypot(b.x - b.sx, b.y - b.sy) > 250)) { // 분열: 미니 차크람 3개
      b.spawned = true; b.life = 0; b.pierce = 0; const a0 = Math.atan2(b.vy, b.vx);
      for (let k = 0; k < 3; k++) { const a = a0 + (k * Math.PI * 2) / 3 + 0.5; s.shots.push({ x: b.x, y: b.y, vx: Math.cos(a) * 480, vy: Math.sin(a) * 480, life: 0.32, seen: new Set(), r: b.r * 0.7, pierce: 1, kind: "chakM", mini: true, col: b.col, dmg: b.dmg * 0.5, trail: true }); }
      burst(s, b.x, b.y, 6, b.col, 120, 2.4, 0.3); continue;
    }
    if (b.kind === "rang") {
      if (!b.ret && Math.hypot(b.x - b.sx, b.y - b.sy) > b.range) { b.ret = true; b.seen = new Set(); }
      if (b.ret) {
        const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy) || 1;
        b.vx = (dx / d) * 520; b.vy = (dy / d) * 520;
        if (d < 16) b.life = 0;
      }
      b.bt += dt;
    }
    if (b.homing) {
      let best = b.tgt && alive(b.tgt) && !b.seen.has(b.tgt) ? b.tgt : null, bd = (b.hr ?? 260) ** 2;
      if (!best) for (const e of s.enemies) { if (!alive(e) || b.seen.has(e)) continue; const d2 = dist2(b, e); if (d2 < bd) { bd = d2; best = e; } }
      let sp = Math.hypot(b.vx, b.vy); const ca = Math.atan2(b.vy, b.vx);
      if (b.acc) sp = Math.min(b.vmax, sp + b.acc * dt);
      let na = ca;
      if (best) {
        let da = Math.atan2(best.y - b.y, best.x - b.x) - ca;
        da = Math.atan2(Math.sin(da), Math.cos(da));
        const tn = (b.turn ?? 9) * dt;
        na = ca + Math.max(-tn, Math.min(tn, da));
      }
      b.vx = Math.cos(na) * sp; b.vy = Math.sin(na) * sp;
    }
    if (b.kind === "bunker" && Math.hypot(b.x - b.sx, b.y - b.sy) > 420) { b.fang = Math.atan2(b.vy, b.vx); b.fuse = 0.4; b.stop = true; b.vx = b.vy = 0; continue; }
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    if (b.napalm) { // 0.12초마다 소형 폭발 + 폭 80px 화염 장판(2.5초)
      b.nt -= dt;
      while (b.nt <= 0) {
        b.nt += 0.12; blast(s, b.x, b.y, 30, b.dmg, "#ff8a3d", 0);
        s.zones.push({ x: b.x, y: b.y, r: 40, t: 2.5, life: 2.5, dmg: b.dmg2, tick: 0.3, every: 0.3, col: "#ff6a1f", src: b.src, nap: true });
      }
      if (s.zones.length > 150) s.zones.splice(0, s.zones.length - 150);
    }
    if (b.smoke && s.parts.length < 330) s.parts.push({ x: b.x, y: b.y, vx: 0, vy: 0, t: 0.55, life: 0.55, size: 3.6, color: "#ffffff" });
    if (b.trail && s.parts.length < 260 && Math.random() < 0.7) s.parts.push({ x: b.x, y: b.y, vx: 0, vy: 0, t: 0.22, life: 0.22, size: b.kind === "arrow" ? 2.2 : b.r * 0.7, color: b.col });
    for (const e of s.enemies) {
      if (b.pierce <= 0 || b.stop) break;
      if (alive(e) && !b.seen.has(e) && (b.lng ? segHit(b, e) : dist2(b, e) < (e.r + b.r) ** 2)) {
        if (b.drill && !(e.type === "boss" || e.heavy || e.golem)) burst(s, e.x, e.y, 3, Math.random() < 0.5 ? "#ffb347" : "#ffe36b", 190, 2, 0.2);
        if (b.drill && (e.type === "boss" || e.heavy || e.golem)) { // 엘리트·보스에게는 박혀서 0.05초마다 분쇄
          b.seen.add(e); b.left--; b.svx = b.vx; b.svy = b.vy; b.fang = Math.atan2(b.vy, b.vx); b.vx = 0; b.vy = 0; b.gr = { e, t: 0.55, n: 0 }; break;
        }
        if (b.magma) { // 마그마탄: 폭발 + 불장판 + 최대 4번 도탄
          b.seen.add(e); blast(s, e.x, e.y, 70, b.dmg, "#ff6a1f", 0);
          if (b.mm) { // 신화: 수직 용암 기둥 + 3방향 소형 화염탄
            const hx = e.x, hy = e.y, ba = Math.atan2(b.vy, b.vx);
            s.fx.push({ kind: "lpillar", x: hx, y: hy, t: 0.4, life: 0.4 });
            for (let j = 1; j <= 4; j++) s.later.push({ t: j * 0.1, run: () => { for (const o of s.enemies) if (alive(o) && Math.hypot(o.x - hx, o.y - hy) < 48 + o.r) damage(s, o, b.dmg * 0.35, "#ff8a3d", false, true); } });
            s.zones.push({ x: hx, y: hy, r: 70, t: 2.5, life: 2.5, dmg: b.dmg2, tick: 0.3, every: 0.3, col: "#ff5a1f", lava: true, src: b.src });
            for (const da of [-0.75, 0, 0.75]) { const bx = hx + Math.cos(ba + da) * 110, by = hy + Math.sin(ba + da) * 110; s.fx.push({ kind: "throw", item: "bottle", sx: hx, sy: hy, x: bx, y: by, t: 0.3, life: 0.3, color: "#ff6a1f", R: 40 }); s.later.push({ t: 0.3, run: () => { blast(s, bx, by, 52, b.dmg * 0.55, "#ff8a3d", 0); burst(s, bx, by, 8, "#ffb347", 170, 3, 0.4); s.fx.push({ kind: "ring", x: bx, y: by, r: 55, t: 0.3, life: 0.3, color: "#ff7a1f" }); } }); }
          }
          s.zones.push({ x: e.x, y: e.y, r: 60, t: 1.4, life: 1.4, dmg: b.dmg2, tick: 0.3, every: 0.3, col: "#ff5a1f", src: b.src });
          b.bn = (b.bn || 0) + 1; let nx = null, nd = 220 * 220;
          for (const o of s.enemies) if (alive(o) && !b.seen.has(o)) { const d2 = dist2(o, e); if (d2 < nd) { nd = d2; nx = o; } }
          if (nx && b.bn <= 4) { const a = Math.atan2(nx.y - e.y, nx.x - e.x); b.vx = Math.cos(a) * 560; b.vy = Math.sin(a) * 560; b.x = e.x; b.y = e.y; b.life = Math.max(b.life, 0.8); } else b.life = 0;
          break;
        }
        if (b.boomOnHit) { blast(s, b.x, b.y, b.bR, b.dmg, b.col, 0); b.life = 0; b.pierce = 0; b.seen.add(e); break; }
        if (b.lng && e.type === "boss") { // 보스: 1회 3배 피해 후 반쯤 관통해 박힘
          b.seen.add(e); damage(s, e, b.dmg * 3, "#ff4d5a");
          const sp0 = Math.hypot(b.vx, b.vy) || 1, ux = b.vx / sp0, uy = b.vy / sp0, depth = Math.min(89, e.r * 1.9);
          b.fang = Math.atan2(uy, ux); b.x = e.x + ux * (depth - e.r - 48); b.y = e.y + uy * (depth - e.r - 48);
          b.stuck = { e, ox: b.x - e.x, oy: b.y - e.y }; b.fade = 1; b.vx = ux * 1e-3; b.vy = uy * 1e-3; b.stop = true;
          e.fkx = (e.fkx || 0) + ux * (b.myth ? 780 : 390); e.fky = (e.fky || 0) + uy * (b.myth ? 780 : 390); // 보스에게도 보통 넉백
          s.shake = Math.max(s.shake, 0.3); s.fx.push({ kind: "ring", x: e.x + ux * (depth - e.r), y: e.y + uy * (depth - e.r), r: 46, t: 0.3, life: 0.3, color: "#ff4d5a" });
          break;
        }
        b.seen.add(e); b.pierce--; if (b.kind === "needle") s.fx.push({ kind: "ring", x: e.x, y: e.y, r: 16, t: 0.28, life: 0.28, color: "#ff69b4", lw: 1.6 });
        if (b.knock && e.type !== "boss") { const sp0 = Math.hypot(b.vx, b.vy) || 1; e.kx += (b.vx / sp0) * b.knock; e.ky += (b.vy / sp0) * b.knock; }
        if (b.lng && e.type !== "boss" && !e.golem && Math.random() < 0.01) { // 1% 즉사 (보스 제외)
          damage(s, e, e.hp / s.p.atk + 1, "#ff4d5a", false, true); popNum(s, e.x, e.y - e.r, "☠ KO!", "#ff4d5a", true);
        } else if (b.head && Math.random() < b.head) {
          if (e.type === "boss" || e.heavy || e.elite || e.mid || e.golem) damage(s, e, b.dmg * 3, "#ff4d6d", false, false, "head"); /* 엘리트 이상은 즉사 없이 3배 피해 */
          else damage(s, e, e.hp / s.p.atk + 1, "#ff4d6d", false, false, "head");
        } else damage(s, e, b.dmg, b.col);
        if (b.ice) { e.slow = 1.6; e.slowF = 0.42; }
        if (b.flame) { e.burn = 3; e.burnD = b.dmg * 0.22; e.burnT = 0; e.burnSrc = SRC; }
        if (b.rslow) { e.slow = 1.5; e.slowF = 0.5; }
        if (b.bleed && e.hp > 0) { e.bleed = 3; e.bleedD = b.dmg * 0.16; e.bleedT = 0.5; e.bleedSrc = SRC; }
        if (b.kind === "chakC") { // 연쇄 차크람: 250px 안의 다른 적에게 최대 3번 튕김
          const nx = b.bn < 3 ? s.enemies.filter((v) => alive(v) && !b.seen.has(v) && dist2(v, b) < 250 ** 2).sort((a, c) => dist2(a, b) - dist2(c, b))[0] : null;
          if (nx) { b.bn++; b.dmg *= 1.1; const a = Math.atan2(nx.y - b.y, nx.x - b.x); b.vx = Math.cos(a) * 620; b.vy = Math.sin(a) * 620; b.pierce = 1; s.fx.push({ kind: "arc", x: b.x, y: b.y, x2: nx.x, y2: nx.y, t: 0.12, life: 0.12, color: b.col }); }
          else b.life = 0;
          break;
        }
        if (b.kind === "chakS" && !b.mini) { b.left--; if (b.left <= 0) b.stop = true; }
        if (b.lng) { b.hits++; b.dmg = b.dmg0 * Math.min(3, 1 + 0.1 * b.hits); }
        if (b.kind === "bunker" && (e.type === "boss" || e.heavy || b.pierce <= 0)) { // 보스·엘리트 또는 3명째 관통: 즉시 박힘
          b.fang = Math.atan2(b.vy, b.vx); b.fuse = 0.4; b.stop = true; b.vx = b.vy = 0;
          if (e.type === "boss" || e.heavy) b.anchor = { e, ox: b.x - e.x, oy: b.y - e.y };
          break;
        }
        if (b.kind === "rang" && b.pierce <= 0 && !b.ret) { b.ret = true; b.pierce = 1; b.seen = new Set(); } // 한 마리 맞히면 돌아온다
        if (b.dboom) { const BR = b.dboom[0]; s.fx.push({ kind: "pflame", x: b.x, y: b.y, r: BR, t: 0.45, life: 0.45, al: 0.5, sd: Math.random() * 1000 }); for (const o of s.enemies) if (o !== e && alive(o) && dist2(o, b) < (BR + o.r) ** 2) damage(s, o, b.dboom[1], "#ff8ae0", false, true); }
        if (b.blast) {
          const BR = b.blastR ?? 36;
          s.fx.push({ kind: "boom", x: b.x, y: b.y, r: BR, t: 0.3, life: 0.3 });
          burst(s, b.x, b.y, 8, "#ff8a3d", 150, 3, 0.4);
          for (const o of s.enemies) if (o !== e && alive(o) && dist2(o, b) < (BR + o.r) ** 2) damage(s, o, b.dmg * 0.5, "#ff8a3d");
        }
      }
    }
  }
}

// ====================================================================================================
// 19. 렌더링 헬퍼 dot / oval / shapeOf / KCOL
// (원본 App.jsx 4451~4455줄)
// ====================================================================================================
const dot = (ctx, x, y, r, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
const oval = (ctx, x, y, rx, ry, color, rot = 0) => { ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); ctx.fill(); };
const shapeOf = (ctx, pts, color) => { ctx.fillStyle = color; ctx.beginPath(); pts.forEach(([x, y], i) => ctx[i ? "lineTo" : "moveTo"](x, y)); ctx.fill(); };

const KCOL = ["#ff2a55", "#ff2a55", "#00e5ff", "#ffd700"];

// ====================================================================================================
// 20. 카르마·신화 무기 렌더링 — 마법진·핵당근·전기폭풍·신궁·5자루 광선검·롱기누스·기가드릴·쌍극 뇌운·이지스 포드
// (원본 App.jsx 4456~4729줄)
// ====================================================================================================
function drawKarmaBack(ctx, s) { // 등 뒤 반투명 네온 회전 마법진 (폼마다 색·문양이 바뀐다)
  const p = s.p, f = Math.max(0, s.karma.form ?? 0), col = KCOL[f + 1];
  ctx.save(); ctx.translate(p.x, p.y - 4); ctx.globalAlpha = 0.36; ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 1.6; ctx.shadowColor = col; ctx.shadowBlur = 8;
  ctx.rotate(s.t * 0.6);
  const circ = (r) => { ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.3); ctx.stroke(); };
  if (f === 0) { // 조준경 + 기어
    circ(36); circ(24); ctx.beginPath(); for (let i = 0; i < 32; i++) { const a = (i * Math.PI) / 16, r = i % 2 ? 38 : 44; ctx[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.stroke();
    ctx.beginPath(); for (const a of [0, 1.5708, 3.1416, 4.7124]) { ctx.moveTo(Math.cos(a) * 14, Math.sin(a) * 14); ctx.lineTo(Math.cos(a) * 52, Math.sin(a) * 52); } ctx.stroke();
  } else if (f === 1) { // 육망성 + 쌍검
    circ(40); circ(33); for (const off of [-Math.PI / 2, Math.PI / 2]) { ctx.beginPath(); for (let i = 0; i <= 3; i++) { const a = off + (i * Math.PI * 2) / 3; ctx[i ? "lineTo" : "moveTo"](Math.cos(a) * 38, Math.sin(a) * 38); } ctx.stroke(); }
    for (const sg of [-1, 1]) { ctx.save(); ctx.rotate(sg * 0.7); ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(3, 14); ctx.lineTo(-3, 14); ctx.closePath(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-8, 14); ctx.lineTo(8, 14); ctx.stroke(); ctx.restore(); }
  } else { // 태양 광휘 + 룬
    circ(38); circ(30); circ(14); ctx.beginPath(); for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8, r0 = 16, r1 = i % 2 ? 28 : 46; ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); } ctx.stroke();
    for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; ctx.save(); ctx.translate(Math.cos(a) * 34, Math.sin(a) * 34); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(-2, -3); ctx.lineTo(2, 0); ctx.lineTo(-2, 3); ctx.stroke(); ctx.restore(); }
  }
  ctx.restore();
}
function drawNukeCarrot(ctx, px, py) { // 뚱뚱한 전술 핵당근 (탄두가 아래)
  ctx.globalAlpha = 1; ctx.save(); ctx.translate(px, py);
      ctx.globalCompositeOperation = "lighter"; drawFlame(ctx, 0, -40, 46 + Math.random() * 14, 12, 0, FIRE); ctx.globalCompositeOperation = "source-over";
      ctx.scale(1.3, 1.3); ctx.rotate(Math.PI / 2);
      for (const [a0, a1, a2] of [[-8, -22, 0], [0, -26, -4], [8, -22, 0]]) shapeOf(ctx, [[-28, a0 * 0.3], [-46, a1], [-52, a1 + 7], [-40, a2 * 0.3 + (a0 > 0 ? 3 : -3)]], a0 === 0 ? "#2f9e3a" : "#3fbf4a");
      for (const sg of [-1, 1]) shapeOf(ctx, [[-28, sg * 4], [-48, sg * 12], [-52, sg * 6], [-40, sg * 1]], "#48c957");
      const g = ctx.createLinearGradient(0, -15, 0, 15); g.addColorStop(0, "#ffa63a"); g.addColorStop(0.55, "#f07a14"); g.addColorStop(1, "#b9490a");
      ctx.shadowColor = "#ff8a1f"; ctx.shadowBlur = 12; shapeOf(ctx, [[-30, -9], [-22, -15], [12, -14], [34, -6], [42, 0], [34, 6], [12, 14], [-22, 15], [-30, 9]], g); ctx.shadowBlur = 0;
      ctx.strokeStyle = "#7a3206"; ctx.lineWidth = 1.8; ctx.lineJoin = "round";
      for (const xx of [-20, -11, -2, 7, 16, 25]) { const h = xx < 20 ? 13.5 : 8 - (xx - 25) * 0.1; ctx.beginPath(); ctx.moveTo(xx, -h); ctx.quadraticCurveTo(xx + 4, 0, xx, h); ctx.stroke(); }
      ctx.strokeStyle = "rgba(255,225,150,0.55)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-22, -10); ctx.lineTo(30, -4); ctx.stroke();
      shapeOf(ctx, [[40, -6], [56, 0], [40, 6]], "#9aa3b2"); shapeOf(ctx, [[40, -6], [56, 0], [47, -1]], "#d8dde6");
      ctx.strokeStyle = "#444b5a"; ctx.lineWidth = 1.6; for (const xx of [42, 47]) { ctx.beginPath(); ctx.moveTo(xx, -5 + (xx - 40) * 0.6); ctx.lineTo(xx, 5 - (xx - 40) * 0.6); ctx.stroke(); }
      dot(ctx, 54, 0, 2, "#ff3030"); dot(ctx, 36, 0, 1.6, "#d8dde6");
      ctx.restore();
}
function drawKarmaStorm(ctx, s) { // 회전 전기 폭풍: 나선형 흰 바람 회오리 + 고압 전류
  const S = s.kSt; if (!S || S.R <= 0) return; const R = S.R, t = s.t, p = s.p, N = 14;
  ctx.save(); ctx.translate(p.x, p.y); ctx.lineCap = "round"; ctx.lineJoin = "round";
  const g = ctx.createRadialGradient(0, 0, R * 0.1, 0, 0, R); g.addColorStop(0, "rgba(235,248,255,0.12)"); g.addColorStop(0.7, "rgba(200,235,255,0.07)"); g.addColorStop(1, "rgba(200,235,255,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.2832); ctx.fill();
  for (let m = 0; m < 3; m++) { ctx.globalAlpha = 0.07; ctx.strokeStyle = "#e8f6ff"; ctx.lineWidth = 16; const a0 = t * 4 + m * 2.1; ctx.beginPath(); for (let j = 0; j <= 16; j++) { const f = j / 16, rr = R * (0.15 + 0.8 * f), a = a0 - f * 2.4; j ? ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.stroke(); }
  const arm = (i, f) => { const a = t * 6.5 + (i * 6.2832) / N - f * (2.3 + (i % 3) * 0.35), rr = R * (0.08 + 0.92 * f); return [Math.cos(a) * rr, Math.sin(a) * rr, a, rr]; };
  for (let i = 0; i < N; i++) {
    ctx.strokeStyle = i % 2 ? "#ffffff" : "#d6f1ff"; ctx.lineWidth = i % 3 ? 1.6 : 2.4;
    for (let j = 0; j < 14; j++) { const f0 = j / 14, f1 = (j + 1) / 14, A = arm(i, f0), B = arm(i, f1); ctx.globalAlpha = Math.sin(Math.PI * Math.min(1, f0 * 1.05)) * 0.55 + 0.05; ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.stroke(); }
  }
  ctx.globalAlpha = 1; ctx.shadowColor = "#00F0FF"; ctx.shadowBlur = 9;
  for (let k = 0; k < 9; k++) {
    const i = (Math.random() * N) | 0; let f = 0.25 + Math.random() * 0.75; ctx.strokeStyle = Math.random() < 0.55 ? "#00F0FF" : "#FFFFFF"; ctx.lineWidth = 1.3 + Math.random() * 1.2; ctx.beginPath();
    let A = arm(i, f); ctx.moveTo(A[0], A[1]);
    for (let j = 0; j < 3; j++) { f = Math.min(1, f + 0.05 + Math.random() * 0.05); A = arm(i, f); ctx.lineTo(A[0] + (Math.random() - 0.5) * 16, A[1] + (Math.random() - 0.5) * 16); }
    ctx.stroke();
  }
  ctx.restore();
}
function drawKarmaBow(ctx, s) { // 신궁 폼 특수기: 시침 화살 / 황금 활 / 저격 잔상
  ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round";
  for (const l of s.kLn || []) { const al = Math.max(0, l.t / 0.5); ctx.globalAlpha = al * 0.45; ctx.strokeStyle = "#ffd23f"; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(l.x1, l.y1); ctx.lineTo(l.x2, l.y2); ctx.stroke(); ctx.globalAlpha = al; ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.1; ctx.stroke(); }
  const Q = s.kSn, p = s.p;
  const arrow = (x, y, a, len, k) => { // 빛의 화살: 그라데이션 샤프트 + 깃 + 미늘 화살촉
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.globalAlpha = 1;
    const g = ctx.createLinearGradient(0, 0, len, 0); g.addColorStop(0, "rgba(255,210,63,0.15)"); g.addColorStop(0.45, "#ffd23f"); g.addColorStop(1, "#ffffff");
    ctx.shadowColor = "#ffcf33"; ctx.shadowBlur = 20 * k; ctx.strokeStyle = g; ctx.lineWidth = 7 * k; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len, 0); ctx.stroke();
    ctx.shadowBlur = 0; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.2 * k; ctx.beginPath(); ctx.moveTo(6 * k, 0); ctx.lineTo(len, 0); ctx.stroke();
    for (const sg of [-1, 1]) { shapeOf(ctx, [[0, 0], [-13 * k, sg * 10 * k], [8 * k, sg * 8 * k], [18 * k, sg * 2.4 * k]], "rgba(255,226,120,0.85)"); shapeOf(ctx, [[10 * k, 0], [2 * k, sg * 7 * k], [24 * k, sg * 2 * k]], "rgba(255,255,255,0.7)"); }
    ctx.shadowColor = "#ffcf33"; ctx.shadowBlur = 16 * k;
    shapeOf(ctx, [[len + 28 * k, 0], [len + 3 * k, -10 * k], [len - 10 * k, -3.5 * k], [len - 10 * k, 3.5 * k], [len + 3 * k, 10 * k]], "#ffd23f");
    ctx.shadowBlur = 0; shapeOf(ctx, [[len + 20 * k, 0], [len + 2 * k, -5 * k], [len - 4 * k, 0], [len + 2 * k, 5 * k]], "#ffffff");
    ctx.restore();
  };
  const bow = (a, pull, al) => { // 반투명 황금 장궁: 가는 끝으로 뻗는 곡선 활채 + 장식 그립
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(a); ctx.globalAlpha = al;
    const path = () => { ctx.beginPath(); ctx.moveTo(-34, -88); ctx.bezierCurveTo(14, -62, 14, 62, -34, 88); };
    ctx.shadowColor = "#ffcf33"; ctx.shadowBlur = 24; ctx.strokeStyle = "rgba(255,200,40,0.35)"; ctx.lineWidth = 16; path(); ctx.stroke();
    ctx.shadowBlur = 0; ctx.strokeStyle = "rgba(255,210,63,0.8)"; ctx.lineWidth = 8; path(); ctx.stroke();
    ctx.strokeStyle = "rgba(255,247,200,0.95)"; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(-31, -85); ctx.bezierCurveTo(16, -60, 16, 60, -31, 85); ctx.stroke();
    for (const sg of [-1, 1]) { ctx.strokeStyle = "rgba(255,247,200,0.9)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-34, sg * 88); ctx.lineTo(-46, sg * 100); ctx.stroke(); dot(ctx, -47, sg * 101, 3.2, "#fff"); for (const o of [-34, -52, -70]) { ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(o * 0.4 + 3, sg * (-o) * 0.9); ctx.lineTo(o * 0.4 + 9, sg * (-o) * 0.9); ctx.stroke(); } }
    shapeOf(ctx, [[8, -17], [3, -22], [-4, -17], [-4, 17], [3, 22], [8, 17]], "rgba(255,225,120,0.85)"); shapeOf(ctx, [[5, -10], [0, 0], [5, 10], [2, 0]], "rgba(255,255,255,0.9)"); dot(ctx, 1, 0, 3.2, "#fff6c0");
    ctx.shadowColor = "#fff"; ctx.shadowBlur = 8; ctx.strokeStyle = "rgba(255,255,255,0.95)"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-34, -88); ctx.lineTo(-pull, 0); ctx.lineTo(-34, 88); ctx.stroke();
    ctx.restore();
  };
  if (Q) {
    if (Q.ph === 1) {
      ctx.globalAlpha = 0.22; const gr = ctx.createRadialGradient(p.x, p.y, 10, p.x, p.y, 135); gr.addColorStop(0, "rgba(255,210,63,0.05)"); gr.addColorStop(1, "rgba(255,210,63,0.5)"); ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.arc(p.x, p.y, 135, -Math.PI / 2, Q.ang); ctx.closePath(); ctx.fill();
      arrow(p.x, p.y, Q.ang, 105, 0.5);
    } else if (Q.ph === 2) {
      const a = Q.aim, f = Math.min(1, Q.t / 1.0), pull = 6 + 36 * f;
      bow(a, pull, 0.6 + 0.2 * f); arrow(p.x - Math.cos(a) * pull, p.y - Math.sin(a) * pull, a, 112, 1);
      ctx.globalAlpha = 0.25 * f; ctx.strokeStyle = "#fff6c0"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, 100 - 40 * f, 0, 6.2832); ctx.stroke();
    } else if (Q.ph === 3) arrow(Q.x - Math.cos(Q.fa) * 80, Q.y - Math.sin(Q.fa) * 80, Q.fa, 80, 1);
  }
  ctx.restore();
}
function drawKarmaBlades(ctx, s) { // 5자루 순수 에너지 광선검 (진홍 네온 + 순백 코어)
  const B = s.kBl; if (!B || !B.pos.length) return;
  ctx.save(); ctx.lineCap = "round";
  for (const o of B.pp) { ctx.globalAlpha = Math.max(0, o.t / o.life) * 0.22; ctx.strokeStyle = "#ff1e42"; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(o.x, o.y, Math.abs(o.r), o.a0, o.a1); ctx.stroke(); }
  for (const tr of B.tr) for (let k = 1; k < tr.length; k++) {
    const a = tr[k - 1], b = tr[k], al = Math.max(0, b.t / 0.25); if (Math.hypot(b.x - a.x, b.y - a.y) > 300) continue;
    ctx.globalAlpha = al * 0.55; ctx.strokeStyle = "#FF1E42"; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.globalAlpha = al * 0.9; ctx.strokeStyle = "#FFFFFF"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  for (const b of B.pos) {
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.a); ctx.globalAlpha = 1; ctx.shadowColor = "#FF1E42"; ctx.shadowBlur = 14;
    shapeOf(ctx, [[6, -5], [48, -4.6], [66, 0], [48, 4.6], [6, 5]], "#FF1E42");
    ctx.shadowBlur = 0; shapeOf(ctx, [[8, -2], [48, -1.8], [60, 0], [48, 1.8], [8, 2]], "#FFFFFF");
    ctx.strokeStyle = "#FF1E42"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(6, -10); ctx.lineTo(6, 10); ctx.moveTo(-14, 0); ctx.lineTo(6, 0); ctx.stroke();
    ctx.strokeStyle = "#FFFFFF"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(6, -9); ctx.lineTo(6, 9); ctx.moveTo(-13, 0); ctx.lineTo(6, 0); ctx.stroke();
    dot(ctx, -15, 0, 2.4, "#fff"); ctx.restore();
  }
  ctx.restore();
}
function drawKarmaFront(ctx, s) { // 백금 네온 발광 테두리 + 폼별 무장(드라군 포드 / 쌍검)
  const p = s.p, f = Math.max(0, s.karma.form ?? 0);
  if (f === 0 && s.kPods) for (const d of s.kPods) { // 쐐기형 드라군 포드 + 붉은 잔상
    ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.strokeStyle = "#ff2a55"; ctx.lineWidth = 3; ctx.lineCap = "round";
    for (let i = 1; i < d.trail.length; i++) { ctx.globalAlpha = (d.trail[i].t / 0.18) * 0.4; ctx.beginPath(); ctx.moveTo(d.trail[i - 1].x, d.trail[i - 1].y); ctx.lineTo(d.trail[i].x, d.trail[i].y); ctx.stroke(); }
    ctx.restore();
    ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.ang ?? 0); ctx.shadowColor = "#ff2a55"; ctx.shadowBlur = 8;
    shapeOf(ctx, [[10, 0], [-6, -5], [-3, 0], [-6, 5]], "#ff2a55"); shapeOf(ctx, [[6, 0], [-3, -2.4], [-2, 0], [-3, 2.4]], "#fff"); ctx.restore();
  }
  if (f === 1) { // 홍련(왼손)·창공(오른손) 쌍검: 찌른 검은 다음 교차까지 전방에 고정
    const rest = Math.atan2(p.fy, p.fx);
    s.kIdl ??= [1, 1]; const dtv = Math.min(0.1, Math.max(0, s.t - (s.kIdlT ?? s.t))); s.kIdlT = s.t;
    for (const side of [0, 1]) {
      const w = s.kSwd && s.kSwd[side], act = w && w.ph !== "idle", col = side ? "#00e5ff" : "#ff2a55";
      // 대기 중엔 양옆(±28px)에 수직으로 떠서 sin 주기로 부유·은은히 자전, 공격 시 손/전방으로 날아가고 끝나면 복귀
      const target = act ? 0 : 1; s.kIdl[side] += (target - s.kIdl[side]) * Math.min(1, dtv * (act ? 14 : 4)); const bl = s.kIdl[side];
      const ph0 = s.t * 2.1 + side * Math.PI, hover = Math.sin(ph0) * 4.5, sway = Math.sin(s.t * 1.3 + side * 1.7) * 0.14, spinW = 0.62 + 0.38 * Math.cos(s.t * 1.8 + side * 2.2);
      const iX = p.x + (side ? 28 : -28), iY = p.y - 8 + hover, iA = -Math.PI / 2 + sway;
      const lat = (side ? 1 : -1) * 10, hx = p.x + Math.cos(rest + 1.5708) * lat, hy = p.y - 3 + Math.sin(rest + 1.5708) * lat;
      let ax = hx, ay = hy, aa = rest;
      if (act) { const off = w.off; ax = hx + Math.cos(w.ang) * off; ay = hy + Math.sin(w.ang) * off; aa = w.ang; }
      const dA = Math.atan2(Math.sin(iA - aa), Math.cos(iA - aa)), X = ax + (iX - ax) * bl, Y = ay + (iY - ay) * bl, ANG = aa + dA * bl;
      const swA = act ? (w.ph === "out" ? Math.min(1, 0.35 + w.t / 0.04) : w.ph === "back" ? Math.max(0, 1 - w.t / 0.1) : 1) : 1; ctx.globalAlpha = swA;
      if (act && w.ph === "out") { ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.5; ctx.strokeStyle = col; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(X + Math.cos(ANG) * 40, Y + Math.sin(ANG) * 40); ctx.stroke(); ctx.restore(); }
      ctx.save(); ctx.translate(X, Y); ctx.rotate(ANG); const wsc = 1 - bl + bl * spinW; ctx.scale(1, wsc); ctx.shadowColor = col; ctx.shadowBlur = 10;
      shapeOf(ctx, [[-2, -3], [34, -2.6], [48, 0], [34, 2.6], [-2, 3]], col); shapeOf(ctx, [[0, -1], [40, -0.8], [40, 0.8], [0, 1]], "#fff");
      if (bl > 0.05) { // 3D 자전 느낌: 칼날 광택 반사가 훑고 지나감
        ctx.shadowBlur = 0; ctx.globalAlpha = swA * bl * (0.4 + 0.5 * Math.max(0, Math.sin(s.t * 3.4 + side))); ctx.fillStyle = "#fff"; const gx = 4 + ((s.t * 26 + side * 17) % 40); ctx.fillRect(gx, -2.2, 3, 4.4); ctx.globalAlpha = swA; }
      ctx.fillStyle = col; ctx.fillRect(-6, -7, 4, 14); ctx.fillRect(-14, -1.6, 8, 3.2); ctx.restore(); ctx.globalAlpha = 1;
    }
  }
}
function drawLonginusVec(ctx) { // 진홍색 두 갈래 포크 창날 + 이중 나선 자루 (길이 178, 창끝 +96)
  ctx.save(); ctx.lineCap = "round"; ctx.shadowColor = "#ff1e42"; ctx.shadowBlur = 5;
  ctx.strokeStyle = "#ff1e42"; ctx.lineWidth = 1.8;
  for (const sg of [1, -1]) { ctx.beginPath(); for (let x = -82; x <= 34; x += 2) { const y = sg * 2.6 * Math.sin(x * 0.32); ctx[x === -82 ? "moveTo" : "lineTo"](x, y); } ctx.stroke(); }
  ctx.shadowBlur = 0; ctx.strokeStyle = "#7a0c20"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-82, 0); ctx.lineTo(34, 0); ctx.stroke();
  ctx.fillStyle = "#ff1e42"; ctx.fillRect(-84, -3.2, 5, 6.4); ctx.fillRect(30, -4, 5, 8);
  ctx.shadowBlur = 6; for (const sg of [1, -1]) { // 두 갈래 포크 창날
    shapeOf(ctx, [[34, 0], [42, sg * 11], [64, sg * 11.5], [96, sg * 4.2], [66, sg * 6.4], [46, sg * 5], [40, sg * 1]], "#ff1e42");
    ctx.shadowBlur = 0; ctx.strokeStyle = "#ffd0d8"; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(46, sg * 8); ctx.lineTo(90, sg * 5); ctx.stroke(); ctx.shadowBlur = 6;
  }
  ctx.restore();
}
function drawMythSpear(ctx, ghost, m = 1, aura = 0) { // 진·롱기누스: m=0 두 갈래 평행 창날(1단계) → 0.33 교차(2) → 0.66 팽팽한 나선(3) → 1 단일 원뿔 창끝(4), aura>0 = 5단계 진홍 에너지 실선 오라 (길이 -84 ~ +100)
  if (ghost) { ctx.strokeStyle = ghost; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(-84, 0); ctx.lineTo(46, 0); ctx.stroke(); ctx.beginPath(); ctx.moveTo(50, 0); ctx.lineTo(100, 0); ctx.stroke(); return; }
  const T = performance.now() / 1000, ss = (a, b, x) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
  const k4 = ss(0.66, 1, m), turns = 1.7 * ss(0.12, 0.7, m) * (1 - 0.35 * k4); // 교차 → 나선 꼬임 → 합체
  ctx.lineJoin = "round"; ctx.lineCap = "round";
  ctx.shadowColor = "#FF2A55"; ctx.shadowBlur = 7; // 창 본체 자체의 은은한 발광 (배경 박스 글로우 없음)
  const sg0 = ctx.createLinearGradient(-84, 0, 16, 0); sg0.addColorStop(0, "#7a0c20"); sg0.addColorStop(1, "#d81e3a");
  shapeOf(ctx, [[-86, -0.9], [16, -3.3], [16, 3.3], [-86, 0.9]], sg0);
  ctx.shadowBlur = 0;
  for (let x = -82; x < 14; x += 3.3) { const w = 0.9 + ((x + 84) / 100) * 2.4; ctx.strokeStyle = "#4a0814"; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(x, -w); ctx.lineTo(x + 2.2, w); ctx.stroke(); ctx.strokeStyle = "rgba(255,176,186,0.8)"; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(x + 1.2, -w); ctx.lineTo(x + 3.4, w); ctx.stroke(); }
  const hr = Math.max(0, 1 - m); // helixRadius: 진행률에 비례해 0으로 흡수 (m=1 → 매듭 완전 소멸)
  const rh = 0.9 + 2.4 * m, rg = ctx.createLinearGradient(14, 0, 52, 0); rg.addColorStop(0, "#d81e3a"); rg.addColorStop(1, "#e8213f"); // 자루에서 창끝으로 이어지는 중심 축 (합체할수록 굵어져 매끈하게 연결)
  shapeOf(ctx, [[14, -rh], [52, -rh], [52, rh], [14, rh]], rg);
  if (hr > 0.02) for (let pass = 0; pass < 2; pass++) for (const sg of [1, -1]) { // 이중 나선 (진행률에 비례해 폭이 줄어듦)
    ctx.beginPath(); for (let x = 14; x <= 48; x += 1) { const y = sg * hr * (3 + (x - 14) * 0.2) * Math.sin((x - 14) * (0.34 + 0.16 * m)); ctx[x === 14 ? "moveTo" : "lineTo"](x, y); }
    if (pass === 0) { ctx.strokeStyle = "#3a0610"; ctx.lineWidth = 4.6; ctx.stroke(); }
    else { ctx.shadowColor = "#FF2A55"; ctx.shadowBlur = 5; ctx.strokeStyle = sg > 0 ? "#e8213f" : "#c4162e"; ctx.lineWidth = 3; ctx.stroke(); ctx.shadowBlur = 0; ctx.strokeStyle = "rgba(255,170,182,0.85)"; ctx.lineWidth = 0.9; ctx.stroke(); }
  }
  const sh = 8 * hr; // 어깨 마름모: 진행률에 비례해 사라짐
  if (sh > 0.4) { shapeOf(ctx, [[40, 0], [49, -sh], [57, 0], [49, sh]], "#b4162f"); ctx.strokeStyle = "#3a0610"; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(40, 0); ctx.lineTo(49, -sh); ctx.lineTo(57, 0); ctx.lineTo(49, sh); ctx.closePath(); ctx.stroke(); }
  const N = 22, X0 = 48, X1 = 100; ctx.shadowColor = "#FF2A55"; ctx.shadowBlur = 6; // 두 갈래 창날 (교차·꼬임·합체)
  for (const sg of [1, -1]) {
    const up = [], dn = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N, x = X0 + (X1 - X0) * u, A = (8.2 * (1 - 0.55 * u)) * (1 - k4), yc = sg * A * Math.cos(6.2832 * turns * u), hw = (2.7 + (3.3 - 2.7) * k4 + (rh - 0.9) * 0.0) * (1 - u) + 0.25;
      up.push([x, yc - hw]); dn.push([x, yc + hw]);
    }
    const g = ctx.createLinearGradient(X0, 0, X1, sg * 8); g.addColorStop(0, "#a8142b"); g.addColorStop(0.5, "#f02a4a"); g.addColorStop(1, "#ff7a8e");
    shapeOf(ctx, up.concat(dn.reverse()), g);
    ctx.shadowBlur = 0; ctx.strokeStyle = "rgba(255,214,220,0.85)"; ctx.lineWidth = 0.7; ctx.beginPath(); up.forEach(([x, y], i) => ctx[i ? "lineTo" : "moveTo"](x, y + 1)); ctx.stroke(); ctx.shadowBlur = 6;
  }
  ctx.shadowBlur = 0;
  if (m > 0.9) { ctx.strokeStyle = "rgba(255,200,212," + (0.9 * (m - 0.9) * 10) + ")"; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(98, 0); ctx.stroke(); } // 합체 창끝의 가느다란 밝은 코어 광택
  dot(ctx, -87, 0, 2.3, "#ff6b80"); dot(ctx, -87, 0, 1, "#fff");
}
function drawMythLonginus(ctx, b, ang) { // 진·롱기누스: 반동 중 전류 스파크·미세 진동 / 비행 중 화려한 이중 색 잔상
  const tt = performance.now() / 1000, A = b.stuck ? Math.max(0, b.fade) : 1, charge = b.wind > 0 || b.hold > 0;
  ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.fang ?? ang); ctx.scale(1.3, 1.3);
  ctx.globalAlpha = A;
  if (!charge && !b.stuck) {
    const f = Math.min(1, (b.fly ?? 0) / 0.03);
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (let k = 1; k <= 7; k++) { ctx.save(); ctx.translate(-k * 62, 0); ctx.globalAlpha = f * (0.5 - k * 0.062); drawMythSpear(ctx, k % 2 ? "#ff2a48" : "#9fe6ff"); ctx.restore(); }
    for (const [y, c, w] of [[-5, "#ff2a48", 2], [0, "#ffffff", 1.2], [5, "#7fdcff", 2]]) { const g = ctx.createLinearGradient(-90, 0, -560, 0); g.addColorStop(0, c); g.addColorStop(1, "rgba(0,0,0,0)"); ctx.globalAlpha = f * 0.7; ctx.strokeStyle = g; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(-86, y); ctx.lineTo(-560, y * 1.8); ctx.stroke(); }
    ctx.restore();
  }
  let mm = 1, au = 0; // 투척 반동(0.45초) 동안 ease-in(t³)으로 1→4단계 말림, 정점·비행 중엔 5단계(에너지 오라)
  if (b.wind > 0) { const kk = Math.min(1, 1 - b.wind / (b.wind0 || 0.45)); mm = kk * kk * kk; } else au = 0;
  drawMythSpear(ctx, null, mm, au);
  ctx.restore();
}
function drawMythDrill(ctx, b) { // 천원돌파 기가드릴: 황금 2단 원뿔 나선 드릴 + 네온 그린 나선 추진 불꽃
  const M = b.mdr, k = M.k ?? 0, spin = M.spin;
  if (M.jet && M.jet.length) { // 플라즈마 제트 파티클: 흰색 → #00FF88 → #059669, 가산 합성
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (const q of M.jet) { const u = q.t / q.life; ctx.globalAlpha = Math.max(0, 1 - u) * 0.9; ctx.fillStyle = u < 0.25 ? "#FFFFFF" : u < 0.6 ? "#00FF88" : "#059669"; ctx.beginPath(); ctx.arc(q.x, q.y, Math.max(0.6, q.sz * (1 - u * 0.6)), 0, 6.3); ctx.fill(); }
    ctx.restore();
  }
  ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(M.ang); ctx.scale(0.4015 * (M.sz ?? 0.35), 0.4015 * 1.5 * (M.sz ?? 0.35));
  if (M.gr) ctx.translate((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6);
  ctx.save(); ctx.globalCompositeOperation = "lighter"; // 노즐 후광 (고정 꼬리 리본은 제거 — 실시간 플라즈마 제트로 대체)
  ctx.globalAlpha = 0.35 + 0.5 * k; const hg = ctx.createRadialGradient(-118, 0, 2, -118, 0, 34); hg.addColorStop(0, "rgba(255,255,255,0.9)"); hg.addColorStop(0.5, "rgba(0,255,136,0.5)"); hg.addColorStop(1, "rgba(5,150,105,0)"); ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(-118, 0, 34, 0, 6.3); ctx.fill();
  ctx.restore();
  const body = () => { ctx.beginPath(); ctx.moveTo(-100, -40); ctx.lineTo(-6, -24); ctx.lineTo(-6, -34); ctx.lineTo(118, 0); ctx.lineTo(-6, 34); ctx.lineTo(-6, 24); ctx.lineTo(-100, 40); ctx.closePath(); };
  // 하단 림 (바닥 구멍 테두리)
  const rg = ctx.createLinearGradient(0, -38, 0, 38); rg.addColorStop(0, "#7a5600"); rg.addColorStop(0.35, "#f2c53a"); rg.addColorStop(0.7, "#c8961c"); rg.addColorStop(1, "#5e4200");
  ctx.fillStyle = rg; ctx.beginPath(); ctx.moveTo(-118, -30); ctx.lineTo(-100, -40); ctx.lineTo(-100, 40); ctx.lineTo(-118, 30); ctx.closePath(); ctx.fill(); ctx.strokeStyle = "#0a0700"; ctx.lineWidth = 2; ctx.stroke();
  const bg = ctx.createLinearGradient(0, -40, 0, 40); bg.addColorStop(0, "#6b4a00"); bg.addColorStop(0.18, "#d9a521"); bg.addColorStop(0.42, "#ffe27a"); bg.addColorStop(0.7, "#d9a521"); bg.addColorStop(1, "#5e4200");
  ctx.save(); body(); ctx.fillStyle = bg; ctx.fill(); ctx.clip();
  const ph = (spin * 9) % 36;
  for (let n = -4; n < 11; n++) { const x0 = -150 + n * 36 + ph; ctx.strokeStyle = "#4f3600"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x0, -44); ctx.lineTo(x0 + 34, 44); ctx.stroke(); ctx.strokeStyle = "rgba(255,244,170,0.9)"; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(x0 + 4, -44); ctx.lineTo(x0 + 38, 44); ctx.stroke(); }
  ctx.strokeStyle = "rgba(60,38,0,0.85)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-6, -34); ctx.lineTo(-6, 34); ctx.stroke(); ctx.fillStyle = "rgba(255,236,150,0.55)"; ctx.fillRect(-6, -34, 4, 10); ctx.fillRect(-6, 24, 4, 10);
  ctx.restore();
  body(); ctx.strokeStyle = "#0a0700"; ctx.lineWidth = 2.4; ctx.lineJoin = "round"; ctx.stroke();
  ctx.fillStyle = "#120d00"; ctx.beginPath(); ctx.ellipse(-118, 0, 7, 26, 0, 0, 6.3); ctx.fill(); ctx.strokeStyle = "#0a0700"; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.3 + 0.6 * k; ctx.fillStyle = "#00ff66"; ctx.beginPath(); ctx.ellipse(-119, 0, 4, 18, 0, 0, 6.3); ctx.fill(); ctx.restore();
  ctx.strokeStyle = "rgba(255,255,230,0.7)"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-6, -29); ctx.lineTo(112, -2); ctx.stroke();
  ctx.restore();
}
function drawDipoleCloud(ctx, c) { // 쌍극 뇌운: 흰 구름(정전기 충전) ↔ 검은 폭풍구름(바깥 윤곽만 금빛 발광), 크로스페이드
  const bk = c.bk, chg = c.chg ?? 0, T = performance.now() / 1000;
  const shape = () => { ctx.beginPath(); for (const [dx, dy, r] of [[-10, 2, 8], [10, 2, 8], [0, -3, 11], [-5, -6, 7], [6, -5, 7], [0, 3, 9]]) { ctx.moveTo(dx + r, dy); ctx.arc(dx, dy, r, 0, 6.2832); } };
  ctx.save(); ctx.translate(c.x, c.y); ctx.scale(1.15, 1.15);
  ctx.globalAlpha = 0.25; oval(ctx, 0, 20, 15, 4, "#000"); ctx.globalAlpha = 1;
  if (bk < 1) { // 백운
    ctx.save(); ctx.globalAlpha = 1 - bk; ctx.shadowColor = "#7CE8FF"; ctx.shadowBlur = 10 + chg * 1.4;
    const g = ctx.createRadialGradient(0, -3, 2, 0, 0, 22); g.addColorStop(0, "#FFFFFF"); g.addColorStop(1, "#DDF2FF"); ctx.fillStyle = g; shape(); ctx.fill(); ctx.shadowBlur = 0;
    if (chg > 0) { ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = (1 - bk) * Math.min(0.7, (chg / 15) * 0.7); const gg = ctx.createRadialGradient(0, 0, 2, 0, 0, 26); gg.addColorStop(0, "rgba(160,240,255,0.9)"); gg.addColorStop(1, "rgba(124,232,255,0)"); ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(0, 0, 26, 0, 6.3); ctx.fill(); ctx.globalCompositeOperation = "source-over"; }
    ctx.strokeStyle = "#7CE8FF"; ctx.lineWidth = 1; ctx.globalAlpha = (1 - bk) * 0.85;
    const ns = 1 + Math.floor(chg / 3); for (let i = 0; i < ns; i++) { if (Math.random() > 0.35 + chg * 0.04) continue; const a = Math.random() * 6.28, r0 = 8 + Math.random() * 6; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0 * 0.75); ctx.lineTo(Math.cos(a) * (r0 + 8) + (Math.random() - 0.5) * 5, Math.sin(a) * (r0 + 8) * 0.75 + (Math.random() - 0.5) * 5); ctx.stroke(); }
    ctx.restore();
  }
  if (bk > 0) { // 흑운: 먹색 뭉게구름 본체는 항상 선명 (내부 황색 섬광 없음) + 바깥 윤곽에만 은은한 금빛 발광
    ctx.save(); ctx.globalAlpha = bk; ctx.shadowColor = "#FFD700"; ctx.shadowBlur = 8 + 2 * Math.sin(T * 6) + (c.fl > 0 ? 2 : 0);
    const g = ctx.createRadialGradient(0, -3, 2, 0, 0, 22); g.addColorStop(0, "#3A3F4B"); g.addColorStop(1, "#181B22"); ctx.fillStyle = g; shape(); ctx.fill(); ctx.shadowBlur = 0;
    ctx.strokeStyle = "#FFD700"; ctx.lineWidth = 1; ctx.globalAlpha = bk * (0.3 + 0.2 * Math.sin(T * 9));
    for (const [x0, y0, x1, y1, x2, y2] of [[-3, -8, -1, -2, -5, 4], [4, -7, 2, -1, 6, 5], [0, -10, 1, -4, -1, 1]]) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
    ctx.restore();
  }
  ctx.restore();
}
function drawAegisPods(ctx, s) { // 이지스 포드: 날개형 장갑 미사일 포드 2기 (발사 반동 → 서서히 투명 → 발사 직전 재전개)
  const p = s.p, cd = Math.max(0.4, s.aegisCd ?? 1.5), u = Math.max(0, Math.min(1.2, (s.t - (s.aegisT ?? s.t - cd * 0.8)) / cd));
  const al = u < 0.12 ? 1 : u < 0.5 ? 1 - (u - 0.12) / 0.38 : u < 0.78 ? 0 : Math.min(1, (u - 0.78) / 0.2);
  if (al <= 0.02) return;
  const rec = u < 0.12 ? 3 * (1 - u / 0.12) : 0, fl = u < 0.1 ? 1 - u / 0.1 : 0, dep = u > 0.78 ? Math.min(1, (u - 0.78) / 0.2) : 1;
  const MY = !!(s.wmyth && s.wmyth.bomb), PS = MY ? 1.1 : 1;
  for (const [sd, ro] of MY ? [[-1, 0], [1, 0], [-1, 1], [1, 1]] : [[-1, 0], [1, 0]]) {
    ctx.save(); ctx.globalAlpha = al; ctx.translate(p.x + sd * (12 + 14 * dep), p.y - 6 + ro * 22); ctx.scale(sd * PS, PS); ctx.translate(-rec, 0);
    ctx.shadowColor = "#ff6b00"; ctx.shadowBlur = 6; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(0, 5); ctx.lineTo(4, -5); ctx.lineTo(16, -13); ctx.lineTo(32, -19); ctx.lineTo(36, -13); ctx.lineTo(26, -3); ctx.lineTo(13, 6); ctx.lineTo(4, 9); ctx.closePath();
    ctx.fillStyle = "#2B3440"; ctx.fill(); ctx.strokeStyle = "#FF6B00"; ctx.lineWidth = 1.6; ctx.stroke(); ctx.shadowBlur = 0;
    ctx.strokeStyle = "#FF6B00"; ctx.lineWidth = 0.8; ctx.globalAlpha = al * 0.7; ctx.beginPath(); ctx.moveTo(4, 2); ctx.lineTo(28, -10); ctx.stroke(); ctx.globalAlpha = al;
    dot(ctx, 34, -15, 2, "#FF6B00");
    for (let i = 0; i < 6; i++) { // 날개 각도를 따라 일렬로 배열된 6개 발사구 해치
      const hx = 7 + i * 4.3, hy = -1 - i * 1.9; dot(ctx, hx, hy, 2, "#0d1118"); ctx.strokeStyle = "#FF6B00"; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.arc(hx, hy, 2, 0, 6.3); ctx.stroke();
      if (fl > 0) { ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = fl; dot(ctx, hx, hy, 3.5 + fl * 3, "#ffb347"); dot(ctx, hx, hy, 1.8 + fl * 1.5, "#ff3b2a"); ctx.restore(); }
    }
    ctx.restore();
  }
}

// ====================================================================================================
// 21. 기(Ki) 오오라 시스템 (로즈 궁극기·각성 연출)
// (원본 App.jsx 4760~4787줄)
// ====================================================================================================
const EffectPreset_Aura = Object.freeze({ name: "Aura", defaultPalette: Object.freeze({ outerColor: "#FF9800", midColor: "#FFE600", coreColor: "#FFFDE0" }), scale: 1, intensity: 1, tintAlpha: 0.25 });
const AURA_PALETTES = { default: EffectPreset_Aura.defaultPalette, roseInfernoUlt: { outerColor: "#FF3D00", midColor: "#FF2A85", coreColor: "#FFF5FA" }, rosePrism: { outerColor: "#FF1493", midColor: "#FF69B4", coreColor: "#FFF0F8" }, roseAegis: { outerColor: "#0A9CD9", midColor: "#19D9FF", coreColor: "#E8FBFF" }, roseInferno: { outerColor: "#FF5500", midColor: "#FF8A1F", coreColor: "#FFF1D6" }, roseAegisUlt: { outerColor: "#2979FF", midColor: "#00E5FF", coreColor: "#FFFFFF" } };
const AuraEffectSystem = (() => {
  const rg = (c, a) => { const n = parseInt(c.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }, rn = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  const cf = (c) => ({ pal: { ...EffectPreset_Aura.defaultPalette, ...(c.palette || {}) }, sc: c.scale ?? 1, it: c.intensity ?? 1, ta: c.tintAlpha ?? EffectPreset_Aura.tintAlpha }); let tmp = null;
  return {
    // st: {x, y(발밑), h(캐릭터 높이), t, f(0~1 페이드)}
    back(ctx, c0, st) { const { pal, sc, it } = cf(c0), { x, y, h, t, f } = st, H = h * sc; ctx.save();
      // 레이어 2: 지면 압력 파동 링 (테두리 선 없는 그라데이션 페이드) + 지면 스파크
      ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.36); ctx.globalCompositeOperation = "lighter";
      for (let k = 0; k < 3; k++) { const ph = (t * 1.5 * it + k / 3) % 1, r = (14 + 58 * ph) * sc, g = ctx.createRadialGradient(0, 0, Math.max(0, r - 13), 0, 0, r + 13); g.addColorStop(0, rg(pal.outerColor, 0)); g.addColorStop(0.5, rg(pal.midColor, 0.55 * (1 - ph) * f)); g.addColorStop(1, rg(pal.outerColor, 0)); ctx.fillStyle = g; ctx.fillRect(-r - 14, -r - 14, 2 * r + 28, 2 * r + 28); }
      ctx.restore(); ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < 12; i++) { const ph = (t * 1.9 * it + rn(i) + i / 12) % 1, a = rn(i * 3.1) * 6.2832, r = (8 + 54 * ph) * sc, sx = x + Math.cos(a) * r, sy = y + Math.sin(a) * r * 0.36 - ph * 8, z = 2 + (i & 1); ctx.globalAlpha = (1 - ph) * f; ctx.fillStyle = i % 3 ? pal.midColor : pal.coreColor; ctx.fillRect(sx - z / 2, sy - z / 2, z, z); }
      // 레이어 1: 후면 메인 기 불꽃 — 발밑 좌우에서 머리 위 꼭대기로 모이는 날카로운 불꽃 혀 (outer → mid → core)
      const tongue = (i, wS, hS, col, al, blur) => { const side = i % 2 ? 1 : -1, bx = x + side * (10 + 12 * rn(i + 7)) * sc * wS, tipx = x + side * (2 + 8 * rn(i + 3)) * sc + Math.sin(t * 9 * it + i * 1.7) * 4 * sc, hh = H * (0.95 + 0.45 * rn(i + 11)) * hS * (0.86 + 0.14 * Math.sin(t * 17 * it + i * 2.3)), ty = y - hh, k1 = Math.sin(t * 13 * it + i) * 6 * sc, k2 = Math.cos(t * 11 * it + i * 1.3) * 6 * sc, bw = (7 + 6 * rn(i + 19)) * sc * wS;
        ctx.globalAlpha = al * f; ctx.fillStyle = col; ctx.shadowColor = pal.outerColor; ctx.shadowBlur = blur; ctx.beginPath(); ctx.moveTo(bx - bw, y); ctx.bezierCurveTo(bx - bw * 1.2 + k1, y - hh * 0.35, tipx - side * 9 * sc + k2, y - hh * 0.72, tipx, ty); ctx.bezierCurveTo(tipx + side * 5 * sc - k1, y - hh * 0.66, bx + bw * 1.1 - k2, y - hh * 0.3, bx + bw, y); ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0; };
      const N = Math.round(8 * it); for (let i = 0; i < N; i++) tongue(i, 1.15, 1.0, pal.outerColor, 0.5, 15); for (let i = 0; i < N; i++) tongue(i + 20, 0.85, 0.82, pal.midColor, 0.62, 0); for (let i = 0; i < Math.max(4, N - 2); i++) tongue(i + 40, 0.5, 0.6, pal.coreColor, 0.7, 0);
      ctx.restore(); },
    // 레이어 3: 본체 광원 동화 — 외곽 역광 글로우(shadowBlur 12) + 반투명 midColor 오버레이(tintAlpha). draw(ctx)는 스프라이트를 (0,0) 기준으로 그리는 콜백.
    bodyGlow(ctx, c0, st, drawSprite, w, hgt, ox, oy) { const { pal, ta } = cf(c0), f = st.f; ctx.save(); ctx.shadowColor = pal.outerColor; ctx.shadowBlur = 12 * f; drawSprite(ctx); ctx.restore();
      if (!tmp) tmp = document.createElement("canvas"); const W = Math.ceil(w), Hh = Math.ceil(hgt); if (tmp.width !== W || tmp.height !== Hh) { tmp.width = W; tmp.height = Hh; } const g = tmp.getContext("2d"); g.clearRect(0, 0, W, Hh); g.save(); g.translate(ox, oy); drawSprite(g); g.restore(); g.globalCompositeOperation = "source-atop"; g.globalAlpha = ta * f; g.fillStyle = pal.midColor; g.fillRect(0, 0, W, Hh); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; ctx.drawImage(tmp, -ox, -oy); },
    // 레이어 4: 전면 얇은 수직 기류 스트릭(alpha 0.35) + 솟구치는 마름모/사각 스파크 (본체를 가리지 않음)
    front(ctx, c0, st) { const { pal, sc, it } = cf(c0), { x, y, h, t, f } = st, H = h * sc * 1.25; ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.lineCap = "round";
      for (let i = 0; i < 9; i++) { const ph = (t * 1.2 * it + rn(i * 2.7) + i / 9) % 1, sx = x + (rn(i * 5.3) * 2 - 1) * 20 * sc, len = (16 + 12 * rn(i)) * sc, yy = y - ph * H; ctx.globalAlpha = 0.35 * f * Math.min(1, (1 - ph) * 3); ctx.strokeStyle = i % 2 ? pal.coreColor : pal.midColor; ctx.lineWidth = 1 + (i & 1); ctx.beginPath(); ctx.moveTo(sx, yy); ctx.lineTo(sx + Math.sin(t * 6 + i) * 2, yy + len); ctx.stroke(); }
      for (let i = 0; i < 12; i++) { const ph = (t * 1.5 * it + rn(i * 4.1) + i / 12) % 1, sx = x + (rn(i * 7.7) * 2 - 1) * 22 * sc + Math.sin(ph * 9 + i) * 3, yy = y - 4 - ph * H * 1.05, z = (2 + (i % 2)) * 1; ctx.globalAlpha = f * (1 - ph) * 0.9; ctx.fillStyle = i % 3 ? pal.midColor : pal.coreColor; ctx.save(); ctx.translate(sx, yy); ctx.rotate(i % 2 ? 0.785 : 0); ctx.fillRect(-z / 2, -z / 2, z, z); ctx.restore(); }
      ctx.restore(); },
  };
})();

// ====================================================================================================
// 22. 로즈 커맨더 궁극기·빔 렌더링 drawRult / drawBeamSystem / drawBeamRose2
// (원본 App.jsx 4824~4934줄)
// ====================================================================================================
const dq0inf = (s) => (s.weapons.drone ?? 0) >= 20 && s.wpick.drone === "droneInferno" || (s.dult && s.dult.k === "I");
function drawRult(ctx, s) { // Lv1~19 궁극기 연출 (단색 원 금지: 픽셀 사각형·테이퍼 리본·방사 그라데이션만)
  const R = s.rult, p = s.p, t = R.t, T = s.t; ctx.save(); ctx.imageSmoothingEnabled = false;
  const rn = (n) => { const v = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return v - Math.floor(v); }, PX = ["#FF1493", "#FF85C2", "#FFFFFF", "#FFB6DC"];
  if (t < 0.9) R.old.forEach((o, i) => { for (let q = 0; q < 16; q++) { const an = rn(i * 31 + q) * 6.2832, d = 6 + t * 70 * (0.4 + rn(i * 17 + q * 3)), sz = q % 3 === 0 ? 4 : 3; ctx.globalAlpha = Math.max(0, 1 - t / 0.9); ctx.fillStyle = PX[q % 4]; ctx.fillRect(Math.round(o.x + Math.cos(an) * d - sz / 2), Math.round(o.y + Math.sin(an) * d - sz / 2), sz, sz); } }); // 기존 드론 디졸브
  if (t < 0.32) for (let i = 0; i < 12; i++) { const u = Math.min(1, t / 0.3), a2 = (i * Math.PI) / 6, cx = p.x + Math.cos(a2) * 95, cy = p.y + Math.sin(a2) * 95; for (let q = 0; q < 10; q++) { const an = rn(i * 13 + q) * 6.2832, r = (34 + 20 * rn(q + i)) * (1 - u * u); ctx.globalAlpha = 0.4 + 0.6 * u; ctx.fillStyle = PX[q % 4]; ctx.fillRect(Math.round(cx + Math.cos(an) * r - 2), Math.round(cy + Math.sin(an) * r - 2), 4, 4); } } // 디지털 조립
  const chg = t >= 6 && t < 7 ? (t - 6) : -1;
  R.d.forEach((d, i) => {
    if (d.st === "dead") return;
    if (d.st === "orb" && t >= 0.3) {
      if (chg >= 0) { // 1.0초 차징: 파스텔 방사 오오라(12→30px) + 유선형 불꽃 아크 + 픽셀 불티 + 비유도 예고선
        const rad = 12 + 18 * chg, g = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, rad); g.addColorStop(0, "rgba(255,240,246,0.9)"); g.addColorStop(0.5, "rgba(255,179,217,0.45)"); g.addColorStop(1, "rgba(255,133,192,0)");
        ctx.save(); ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(d.x - rad, d.y - rad, rad * 2, rad * 2); ctx.restore();
        ctx.save(); ctx.strokeStyle = "rgba(255,182,193,0.25)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x + Math.cos(d.a) * 380, d.y + Math.sin(d.a) * 380); ctx.stroke(); ctx.restore();
        ctx.save(); ctx.lineCap = "round"; ctx.strokeStyle = "#FFB6DC"; ctx.lineWidth = 1.4; for (let q = 0; q < 3; q++) { const bx = d.x + (q - 1) * 7, sw = Math.sin(T * 9 + q * 2 + i) * 3; ctx.globalAlpha = 0.5 + 0.3 * Math.sin(T * 7 + q); ctx.beginPath(); ctx.moveTo(bx, d.y + 6); ctx.quadraticCurveTo(bx + sw, d.y - 8 - 6 * chg, bx - sw * 0.5, d.y - 14 - 12 * chg); ctx.stroke(); } ctx.restore();
        ctx.globalAlpha = 0.9; for (let q = 0; q < 4; q++) { const ph = (T * 2.2 + q * 0.27 + i * 0.11) % 1; ctx.fillStyle = PX[(q + i) % 4]; ctx.fillRect(Math.round(d.x + (rn(i * 9 + q) - 0.5) * 18), Math.round(d.y - ph * 26), 3, 3); }
      }
      drawDrone(ctx, d, T, i, s);
    } else if (d.st === "fly") {
      // 연속 테이퍼드 리본 잔상(#FFA6D2 → #FFD6EA → 투명) + 유선형 스파크 선분
      const H = d.tr; if (H.length > 1) { const hd = H[H.length - 1], tl = H[0], g = ctx.createLinearGradient(hd.x, hd.y, tl.x, tl.y); g.addColorStop(0, "rgba(255,166,210,0.95)"); g.addColorStop(0.45, "rgba(255,214,234,0.55)"); g.addColorStop(1, "rgba(255,214,234,0)");
        const nx = -Math.sin(d.a), ny = Math.cos(d.a), n = H.length; ctx.save(); ctx.globalCompositeOperation = "source-over"; ctx.fillStyle = g; ctx.beginPath(); for (let q = 0; q < n; q++) { const w = 7 * (q / (n - 1)); (q ? ctx.lineTo : ctx.moveTo).call(ctx, H[q].x + nx * w, H[q].y + ny * w); } for (let q = n - 1; q >= 0; q--) { const w = 7 * (q / (n - 1)); ctx.lineTo(H[q].x - nx * w, H[q].y - ny * w); } ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "#FFE6F3"; ctx.lineWidth = 1; ctx.lineCap = "round"; for (let q = -1; q <= 1; q++) { ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.moveTo(hd.x - Math.cos(d.a) * 4 + nx * q * 6, hd.y - Math.sin(d.a) * 4 + ny * q * 6); ctx.lineTo(tl.x + nx * q * 3, tl.y + ny * q * 3); ctx.stroke(); } ctx.restore(); }
      const ag = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, 26); ag.addColorStop(0, "rgba(255,240,246,0.8)"); ag.addColorStop(0.5, "rgba(255,179,217,0.35)"); ag.addColorStop(1, "rgba(255,133,192,0)"); ctx.save(); ctx.globalCompositeOperation = "source-over"; ctx.fillStyle = ag; ctx.fillRect(d.x - 26, d.y - 26, 52, 52); ctx.restore();
      drawDrone(ctx, d, T, i, s);
    }
  });
  ctx.restore();
}
// ===== 공용 고에너지 메가 빔 이펙트 시스템 (BeamEffectSystem) =====
// 팔레트/크기 변수만 바꿔 다른 캐릭터·무기에서도 재사용: drawBeamSystem(ctx, cfg, st), beamBackwash(ctx, cfg, st)
const BEAMFX_ROSE = { palette: { coreWhite: "#FFFFFF", brightGlow: ["#FF69B4", "#FF99CC"], midShade: ["#FF1493", "#D6006E"], darkShadow: ["#6A0DAD", "#4B0082"] }, beamWidth: 130, originScale: 1.0, recoilIntensity: 1.0, shakeAmplitude: 2.0 };
const bfxRGBA = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
function drawBeamSystem(ctx, cfg, st) { // st: {x,y,ang,t,fin(0~1),len,px,py(캐릭터 위치)}
  const P = cfg.palette, B = cfg.beamWidth, os = cfg.originScale, rc = cfg.recoilIntensity, { x, y, ang, t, fin } = st, LEN = st.len ?? 1400, hwAt = (xx) => (B / 2) * (1 + 0.22 * Math.exp(-xx / 140)), wob = (xx, k) => 1 + 0.1 * Math.sin(xx * 0.05 - t * 26 + k) + 0.07 * Math.sin(xx * 0.13 - t * 41 + k * 2.3) + 0.04 * Math.sin(xx * 0.31 - t * 63 + k * 4);
  const rn = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round";
  // ── 모듈 C-2/3 : 지면 압력 파동 + 반동 충격파 아크 (캐릭터 기준, 빔 뒤쪽에 먼저 깔림) ──
  if (st.px !== undefined) { ctx.save(); ctx.translate(st.px, st.py + 13); ctx.scale(1, 0.38);
    for (let k = 0; k < 3; k++) { const ph = (t * 1.6 * rc + k / 3) % 1, r = 16 + 78 * ph, g = ctx.createRadialGradient(0, 0, Math.max(0, r - 14), 0, 0, r + 14); g.addColorStop(0, "rgba(255,20,147,0)"); g.addColorStop(0.5, bfxRGBA(P.brightGlow[0], 0.5 * (1 - ph) * fin)); g.addColorStop(1, "rgba(255,20,147,0)"); ctx.fillStyle = g; ctx.fillRect(-r - 16, -r - 16, 2 * r + 32, 2 * r + 32); }
    ctx.restore();
    for (let k = 0; k < 3; k++) { const ph = ((t / 0.18) + k * 0.7) % 3.3 / 3.3, rr = 24 + 150 * ph * rc, g = ctx.createRadialGradient(st.px, st.py, Math.max(0, rr - 12), st.px, st.py, rr + 12); g.addColorStop(0, "rgba(255,105,180,0)"); g.addColorStop(0.5, bfxRGBA(P.brightGlow[1], 0.34 * (1 - ph) * fin)); g.addColorStop(1, "rgba(255,105,180,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(st.px, st.py, rr + 12, ang + Math.PI - 1.7, ang + Math.PI + 1.7); ctx.arc(st.px, st.py, Math.max(0, rr - 12), ang + Math.PI + 1.7, ang + Math.PI - 1.7, true); ctx.closePath(); ctx.fill(); } }
  ctx.translate(x, y); ctx.rotate(ang);
  // ── 모듈 B : 유체형 다중 음영 스트림 (직사각형 금지, 일렁이는 폴리곤 레이어) ──
  const layer = (k, wmul, col, a) => { ctx.beginPath(); const n = Math.ceil(LEN / 16); for (let i = 0; i <= n; i++) { const xx = i * 16, w = hwAt(xx) * wmul * wob(xx, k); i ? ctx.lineTo(xx, -w) : ctx.moveTo(xx, -w); } for (let i = n; i >= 0; i--) { const xx = i * 16, w = hwAt(xx) * wmul * wob(xx + 40, k + 1.7); ctx.lineTo(xx, w); } ctx.closePath(); ctx.globalAlpha = a * fin; ctx.fillStyle = col; ctx.fill(); };
  ctx.globalCompositeOperation = "source-over";
  layer(0, 1.0, bfxRGBA(P.darkShadow[0], 0.5), 1); layer(1, 0.86, bfxRGBA(P.darkShadow[1], 0.55), 1); layer(2, 0.7, bfxRGBA(P.midShade[1], 0.6), 1); layer(3, 0.55, bfxRGBA(P.midShade[0], 0.7), 1);
  { const g = ctx.createLinearGradient(0, -B * 0.5, 0, B * 0.5); g.addColorStop(0, "rgba(255,20,147,0)"); g.addColorStop(0.5, bfxRGBA(P.brightGlow[0], 0.28)); g.addColorStop(1, "rgba(255,20,147,0)"); ctx.globalAlpha = fin; ctx.fillStyle = g; ctx.fillRect(0, -B * 0.5, 700, B); }
  // 고속 유체 덩어리(1,200px/s 이상): 어두운 음영 골 먼저(source-over) → 밝은 에너지 덩어리(lighter)
  const chunk = (n, dark) => { const sp = 1200 + rn(n * 1.3) * 900, ln = 50 + rn(n * 2.1) * 110, xx = (t * sp + rn(n * 3.7) * LEN) % (LEN + ln), hw = hwAt(xx) * 0.8, yy = (rn(n * 4.9) * 2 - 1) * hw, th = (dark ? 8 : 4) + rn(n * 5.3) * (dark ? 12 : 7), col = dark ? (n % 2 ? P.midShade[0] : P.darkShadow[n % 3 ? 0 : 1]) : (n % 3 ? P.brightGlow[n % 2] : P.coreWhite); ctx.globalAlpha = (dark ? 0.55 : 0.8) * fin; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx - ln * 0.35, yy - th); ctx.lineTo(xx - ln, yy - th * 0.15 + (rn(n) - 0.5) * 3); ctx.lineTo(xx - ln * 0.4, yy + th); ctx.closePath(); ctx.fill(); };
  for (let n = 0; n < 26; n++) chunk(n + 100, true); ctx.globalCompositeOperation = "lighter"; for (let n = 0; n < 34; n++) chunk(n, false);
  // 날카로운 전류 갈래: 불규칙하게 꺾이는 고압 스파크(백색 코어 + 발광 글로우)
  for (let n = 0; n < 5; n++) { const x0 = Math.random() * 520, len = 140 + Math.random() * 260; let xx = x0, yy = (Math.random() * 2 - 1) * hwAt(x0) * 0.6; const pts = [[xx, yy]]; while (xx < x0 + len) { xx += 20 + Math.random() * 36; yy = Math.max(-hwAt(xx) * 0.85, Math.min(hwAt(xx) * 0.85, yy + (Math.random() - 0.5) * 38)); pts.push([xx, yy]); }
    for (const [col, lw, al] of [[P.brightGlow[0], 3, 0.55], [P.coreWhite, 1.5, 0.95]]) { ctx.globalAlpha = al * fin; ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); pts.forEach(([a, b], q) => (q ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.stroke(); } }
  // ── 모듈 A : 발사 시작점 대폭발 분출 (뾰족한 불꽃 갈래 + 수렴 코어) ──
  ctx.globalCompositeOperation = "source-over";
  const spike = (L, w, col, a0, a) => { ctx.globalAlpha = a * fin; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(Math.cos(a0 - w) * 8 * os, Math.sin(a0 - w) * 8 * os); ctx.lineTo(Math.cos(a0 - w * 0.25) * L * 0.6, Math.sin(a0 - w * 0.25) * L * 0.6); ctx.lineTo(Math.cos(a0) * L, Math.sin(a0) * L); ctx.lineTo(Math.cos(a0 + w * 0.3) * L * 0.55, Math.sin(a0 + w * 0.3) * L * 0.55); ctx.lineTo(Math.cos(a0 + w) * 8 * os, Math.sin(a0 + w) * 8 * os); ctx.closePath(); ctx.fill(); };
  for (let q = 0; q < 14; q++) { const a0 = (Math.random() - 0.5) * 4.0 + (Math.random() < 0.3 ? 0 : 0), L = (40 + Math.random() * 90) * os * (1 - Math.abs(a0) / 3.2 * 0.5); spike(L, 0.16 + Math.random() * 0.14, q % 2 ? P.darkShadow[q % 4 < 2 ? 0 : 1] : P.midShade[q % 4 < 2 ? 0 : 1], a0, 0.8); }
  ctx.globalCompositeOperation = "lighter"; for (let q = 0; q < 9; q++) { const a0 = (Math.random() - 0.5) * 2.2; spike((36 + Math.random() * 70) * os, 0.12 + Math.random() * 0.1, q % 3 ? P.brightGlow[q & 1] : P.coreWhite, a0, 0.85); }
  { const pr = (40 + 4 * Math.sin(t * 28) + 1.5 * Math.sin(t * 61)) * os, g = ctx.createRadialGradient(0, 0, 0, 0, 0, pr); g.addColorStop(0, bfxRGBA(P.coreWhite, 1)); g.addColorStop(0.3, bfxRGBA(P.brightGlow[1], 0.92)); g.addColorStop(0.62, bfxRGBA(P.midShade[0], 0.55)); g.addColorStop(1, bfxRGBA(P.midShade[0], 0)); ctx.globalAlpha = fin; ctx.fillStyle = g; ctx.fillRect(-pr, -pr, pr * 2, pr * 2); }
  // ── 모듈 C-1 : 역방향 에너지 폭풍 (조준 반대 방향, 유선형 바람 줄기 + 불꽃 파편) ──
  ctx.rotate(Math.PI); for (let q = 0; q < 12; q++) { const a0 = (Math.random() - 0.5) * 1.5, r0 = 10 * os + Math.random() * 20, L = (60 + Math.random() * 170) * rc; ctx.globalAlpha = (0.55 + Math.random() * 0.4) * fin; ctx.strokeStyle = q % 3 ? P.brightGlow[q & 1] : P.coreWhite; ctx.lineWidth = 1.5 + Math.random() * 2.5; ctx.beginPath(); ctx.moveTo(Math.cos(a0) * r0, Math.sin(a0) * r0); ctx.lineTo(Math.cos(a0) * (r0 + L), Math.sin(a0) * (r0 + L)); ctx.stroke(); }
  ctx.globalCompositeOperation = "source-over"; for (let q = 0; q < 5; q++) spike((50 + Math.random() * 80) * rc, 0.2 + Math.random() * 0.15, q % 2 ? P.midShade[0] : P.brightGlow[0], (Math.random() - 0.5) * 1.6, 0.7);
  for (let q = 0; q < 14; q++) { const a0 = (Math.random() - 0.5) * 1.8, r = (30 + Math.random() * 150) * rc, z = 2 + (q % 2); ctx.globalAlpha = (0.5 + Math.random() * 0.5) * fin; ctx.fillStyle = q % 2 ? P.brightGlow[0] : P.coreWhite; ctx.save(); ctx.translate(Math.cos(a0) * r, Math.sin(a0) * r); ctx.rotate(Math.random() * 3); ctx.fillRect(-z / 2, -z / 2, z, z); ctx.restore(); }
  ctx.restore();
}
// ===== [레이저1] 프리셋: 이전 세라핌 저지먼트 빔(강렬한 다중 음영 플라즈마 분출)을 원본 그대로 보존. 다른 캐릭터/무기에서 팔레트·크기만 바꿔 호출. 수정 금지 =====
const BeamPreset_Laser1 = Object.freeze({ name: "Laser1", cfg: Object.freeze({ ...BEAMFX_ROSE, palette: Object.freeze({ ...BEAMFX_ROSE.palette }) }), draw: drawBeamSystem }), Laser1 = BeamPreset_Laser1;
// ===== 로즈 커맨더 전용 융합 레이저(구버전의 부드러운 그라데이션 + 신버전의 은은한 음영 파동 + 원형 유선 역풍). [레이저1]과 완전히 별개 =====
const BEAMFX_ROSE2 = { palette: { coreWhite: "#FFFFFF", brightGlow: ["#FF69B4", "#FF99CC"], midShade: ["#FF1493", "#C2185B"], darkShadow: ["#C2185B", "#9C27B0"] }, beamWidth: 104, originScale: 0.6, recoilIntensity: 1.0, shakeAmplitude: 2.0 };
function drawBeamRose2(ctx, cfg, st) {
  const P = cfg.palette, B = cfg.beamWidth, os = cfg.originScale, rc = cfg.recoilIntensity, { x, y, ang, t, fin } = st, LEN = st.len ?? 1400, hwAt = (xx) => (B / 2) * (1 + 0.2 * Math.exp(-xx / 140)), wob = (xx) => 1 + 0.035 * Math.sin(xx * 0.05 - t * 20) + 0.025 * Math.sin(xx * 0.13 - t * 33);
  const rn = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round";
  // 지면 압력 파동 + 반동 충격파 아크 (레이저1과 동일)
  if (st.px !== undefined) { ctx.save(); ctx.translate(st.px, st.py + 13); ctx.scale(1, 0.38);
    for (let k = 0; k < 3; k++) { const ph = (t * 1.6 * rc + k / 3) % 1, r = 16 + 78 * ph, g = ctx.createRadialGradient(0, 0, Math.max(0, r - 14), 0, 0, r + 14); g.addColorStop(0, "rgba(255,20,147,0)"); g.addColorStop(0.5, bfxRGBA(P.brightGlow[0], 0.5 * (1 - ph) * fin)); g.addColorStop(1, "rgba(255,20,147,0)"); ctx.fillStyle = g; ctx.fillRect(-r - 16, -r - 16, 2 * r + 32, 2 * r + 32); }
    ctx.restore();
    for (let k = 0; k < 3; k++) { const ph = ((t / 0.18) + k * 0.7) % 3.3 / 3.3, rr = 24 + 150 * ph * rc, g = ctx.createRadialGradient(st.px, st.py, Math.max(0, rr - 12), st.px, st.py, rr + 12); g.addColorStop(0, "rgba(255,105,180,0)"); g.addColorStop(0.5, bfxRGBA(P.brightGlow[1], 0.3 * (1 - ph) * fin)); g.addColorStop(1, "rgba(255,105,180,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(st.px, st.py, rr + 12, ang + Math.PI - 1.7, ang + Math.PI + 1.7); ctx.arc(st.px, st.py, Math.max(0, rr - 12), ang + Math.PI + 1.7, ang + Math.PI - 1.7, true); ctx.closePath(); ctx.fill(); } }
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  const R0 = hwAt(0), domeP = () => { ctx.beginPath(); const n = Math.ceil(LEN / 16); ctx.moveTo(-R0, 0); for (let k = 1; k <= 12; k++) { const ph = Math.PI - (k / 12) * Math.PI / 2; ctx.lineTo(R0 * Math.cos(ph), -R0 * Math.sin(ph)); } for (let i = 1; i <= n; i++) { const xx = i * 16; ctx.lineTo(xx, -hwAt(xx) * wob(xx)); } for (let i = n; i >= 1; i--) { const xx = i * 16; ctx.lineTo(xx, hwAt(xx) * wob(xx + 40)); } for (let k = 12; k >= 1; k--) { const ph = Math.PI - (k / 12) * Math.PI / 2; ctx.lineTo(R0 * Math.cos(ph), R0 * Math.sin(ph)); } ctx.closePath(); }; // 밑동: 코어 구체 뒤를 반원 돔으로 감싸고(폭 0→풀폭) 이어서 기둥으로 뻗는 단일 닫힌 채움 도형
  ctx.save(); domeP(); ctx.clip();
  // 베이스: 경계 없는 부드러운 발광 그라데이션 (순백 → 네온핑크 → 투명 마젠타)
  { domeP();
    const g = ctx.createLinearGradient(0, -B * 0.62, 0, B * 0.62); g.addColorStop(0, "rgba(255,20,147,0)"); g.addColorStop(0.24, "rgba(255,20,147,0.45)"); g.addColorStop(0.38, "rgba(255,105,180,0.85)"); g.addColorStop(0.5, "rgba(255,255,255,1)"); g.addColorStop(0.62, "rgba(255,105,180,0.85)"); g.addColorStop(0.76, "rgba(255,20,147,0.45)"); g.addColorStop(1, "rgba(255,20,147,0)"); ctx.globalAlpha = 0.95 * fin; ctx.fillStyle = g; ctx.fill(); }
  // 은은한 다중 음영 파동: 로즈 마젠타/연보라 조각(alpha 0.25~0.35)을 잘게 쪼개 빛의 농도 차가 물결치듯
  ctx.globalCompositeOperation = "source-over";
  for (let n = 0; n < 46; n++) { const sp = 1200 + rn(n * 1.3) * 900, ln = 28 + rn(n * 2.1) * 60, xx = (t * sp + rn(n * 3.7) * LEN) % (LEN + ln), hw = hwAt(xx) * 0.78, yy = (rn(n * 4.9) * 2 - 1) * hw, th = 3 + rn(n * 5.3) * 8; ctx.globalAlpha = (0.25 + 0.1 * rn(n * 7.1)) * fin; ctx.fillStyle = n % 2 ? P.darkShadow[0] : P.darkShadow[1]; ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx - ln * 0.35, yy - th); ctx.lineTo(xx - ln, yy + (rn(n) - 0.5) * 2); ctx.lineTo(xx - ln * 0.4, yy + th); ctx.closePath(); ctx.fill(); }
  ctx.globalCompositeOperation = "lighter";
  for (let n = 0; n < 26; n++) { const sp = 1300 + rn(n * 1.9) * 900, ln = 40 + rn(n * 2.7) * 90, xx = (t * sp + rn(n * 3.1) * LEN) % (LEN + ln), yy = (rn(n * 4.3) * 2 - 1) * hwAt(xx) * 0.6, th = 2 + rn(n * 5.9) * 4; ctx.globalAlpha = 0.3 * fin; ctx.fillStyle = n % 3 ? P.brightGlow[n & 1] : P.coreWhite; ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx - ln * 0.35, yy - th); ctx.lineTo(xx - ln, yy); ctx.lineTo(xx - ln * 0.4, yy + th); ctx.closePath(); ctx.fill(); }
  for (let n = 0; n < 3; n++) { const x0 = Math.random() * 520, len = 140 + Math.random() * 240; let xx = x0, yy = (Math.random() * 2 - 1) * hwAt(x0) * 0.5; const pts = [[xx, yy]]; while (xx < x0 + len) { xx += 20 + Math.random() * 36; yy = Math.max(-hwAt(xx) * 0.8, Math.min(hwAt(xx) * 0.8, yy + (Math.random() - 0.5) * 30)); pts.push([xx, yy]); }
    for (const [col, lw, al] of [[P.brightGlow[0], 2.5, 0.35], [P.coreWhite, 1.2, 0.7]]) { ctx.globalAlpha = al * fin; ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); pts.forEach(([a, b], q) => (q ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.stroke(); } }
  ctx.restore(); ctx.globalCompositeOperation = "lighter"; // (밑동 테두리 stroke 없음)
  // 발사구 코어 불꽃: 갈래 크기 60%, lighter + 반투명(0.5~0.7)
  const spike = (L, w, col, a0, a) => { ctx.globalAlpha = a * fin; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(Math.cos(a0 - w) * 8 * os, Math.sin(a0 - w) * 8 * os); ctx.lineTo(Math.cos(a0 - w * 0.25) * L * 0.6, Math.sin(a0 - w * 0.25) * L * 0.6); ctx.lineTo(Math.cos(a0) * L, Math.sin(a0) * L); ctx.lineTo(Math.cos(a0 + w * 0.3) * L * 0.55, Math.sin(a0 + w * 0.3) * L * 0.55); ctx.lineTo(Math.cos(a0 + w) * 8 * os, Math.sin(a0 + w) * 8 * os); ctx.closePath(); ctx.fill(); };
  for (let q = 0; q < 14; q++) { const a0 = (Math.random() - 0.5) * 4.0; spike((40 + Math.random() * 90) * os * (1 - Math.abs(a0) / 3.2 * 0.5), 0.16 + Math.random() * 0.14, q % 2 ? P.darkShadow[q % 4 < 2 ? 0 : 1] : P.midShade[q % 4 < 2 ? 0 : 1], a0, 0.5 + Math.random() * 0.2); }
  for (let q = 0; q < 9; q++) spike((36 + Math.random() * 70) * os, 0.12 + Math.random() * 0.1, q % 3 ? P.brightGlow[q & 1] : P.coreWhite, (Math.random() - 0.5) * 2.2, 0.5 + Math.random() * 0.2);
  { const pr = (40 + 4 * Math.sin(t * 28) + 1.5 * Math.sin(t * 61)) * Math.max(os, 0.85), g = ctx.createRadialGradient(0, 0, 0, 0, 0, pr); g.addColorStop(0, bfxRGBA(P.coreWhite, 1)); g.addColorStop(0.3, bfxRGBA(P.brightGlow[1], 0.92)); g.addColorStop(0.62, bfxRGBA(P.midShade[0], 0.55)); g.addColorStop(1, bfxRGBA(P.midShade[0], 0)); ctx.globalAlpha = fin; ctx.fillStyle = g; ctx.fillRect(-pr, -pr, pr * 2, pr * 2); }
  ctx.restore();
  // ── 역방향 기류: 직선 폐기 → 캐릭터 양옆을 반원형으로 휘감아 등 뒤로 흘러가는 유선형 바람 띠 (반경 55~85) ──
  if (st.px !== undefined) {
    const dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx, px = st.px, py = st.py, S = [x, y];
    const curve = (sg, k) => { const R = 55 + k * 5.5, F = (f, s) => [px + dx * f + nx * sg * s, py + dy * f + ny * sg * s], p0 = [x, y], p1 = F(48, R * 0.9), p2 = F(-4, R * 1.2), p3 = F(-R * 1.5 - 55, R * 0.55); return (u) => { const v = 1 - u, a = v * v * v, b = 3 * v * v * u, c = 3 * v * u * u, d = u * u * u; return [a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]]; }; };
    ctx.save(); ctx.globalCompositeOperation = "source-over";
    for (const sg of [-1, 1]) for (let k = 0; k < 6; k++) { const fn = curve(sg, k), win = 0.42, a = ((t * 1.7 * rc + k * 0.19 + (sg > 0 ? 0.5 : 0)) % (1 + win)) - win, th = 2 + (k % 4) * 1.0 + 1; const pts = []; for (let i = 0; i <= 18; i++) { const u = a + win * (i / 18); if (u < 0 || u > 1) continue; const [qx, qy] = fn(u), [rx, ry] = fn(Math.min(1, u + 0.01)), [sx0, sy0] = fn(Math.max(0, u - 0.01)), tx = rx - sx0, ty = ry - sy0, tl = Math.hypot(tx, ty) || 1, w = th * Math.sin(Math.PI * (i / 18)) * (1 - u * 0.4); pts.push([qx, qy, -ty / tl * w, tx / tl * w]); }
      if (pts.length < 3) continue; ctx.globalAlpha = fin; ctx.fillStyle = k % 2 ? "rgba(255,240,248,0.55)" : "rgba(255,105,180,0.4)"; ctx.beginPath(); pts.forEach(([qx, qy, ox, oy], i) => (i ? ctx.lineTo(qx + ox, qy + oy) : ctx.moveTo(qx + ox, qy + oy))); for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i][0] - pts[i][2], pts[i][1] - pts[i][3]); ctx.closePath(); ctx.fill(); }
    for (let q = 0; q < 16; q++) { const sg = q & 1 ? 1 : -1, fn = curve(sg, q % 6), u = (t * 1.15 * rc + q / 16 + rn(q) * 0.2) % 1, [qx, qy] = fn(u), [rx, ry] = fn(Math.min(1, u + 0.02)), z = 2.5 + (q % 2); ctx.globalAlpha = fin * (1 - u * 0.7); ctx.fillStyle = q % 2 ? "#FFF0F8" : "#FF69B4"; ctx.save(); ctx.translate(qx, qy); ctx.rotate(Math.atan2(ry - qy, rx - qx) + 0.785); ctx.fillRect(-z / 2, -z / 2, z, z); ctx.restore(); ctx.strokeStyle = q % 2 ? "rgba(255,240,248,0.5)" : "rgba(255,105,180,0.45)"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(qx, qy); const [tx0, ty0] = fn(Math.max(0, u - 0.05)); ctx.lineTo(tx0, ty0); ctx.stroke(); }
    ctx.restore(); }
  ctx.restore();
}
const fr01 = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

// ====================================================================================================
// 23. 인페르노 궤적·화염 보텍스·로즈 궁극기 상시 연출 drawITrail / drawInfVortex / drawDult
// (원본 App.jsx 4935~4985줄)
// ====================================================================================================
function drawITrail(ctx, s) { // 인페르노 화염 궤적: 용암 그라데이션 바닥 + 작은 불꽃 혀 + 불티 (세그먼트별 2초 페이드)
  const t = s.t; ctx.save();
  s.itrail.forEach((g, i) => { const k = Math.max(0, g.t / g.life), R = g.r * 1.05; ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
    const gr = ctx.createRadialGradient(g.x, g.y, 0, g.x, g.y, R); gr.addColorStop(0, `rgba(255,236,230,${0.55 * k})`); gr.addColorStop(0.25, `rgba(255,42,133,${0.5 * k})`); gr.addColorStop(0.6, `rgba(255,61,0,${0.38 * k})`); gr.addColorStop(0.85, `rgba(110,10,0,${0.18 * k})`); gr.addColorStop(1, "rgba(110,10,0,0)");
    ctx.fillStyle = gr; ctx.fillRect(g.x - R, g.y - R, R * 2, R * 2);
    if (i % 2 === 0) { ctx.globalCompositeOperation = "lighter"; for (let q = 0; q < 3; q++) { const sd = i * 7 + q, a0 = fr01(sd) * 6.2832, rr = fr01(sd + 3) * g.r * 0.7, bx = g.x + Math.cos(a0) * rr, by = g.y + Math.sin(a0) * rr * 0.8, ph = (t * 1.6 + fr01(sd + 9)) % 1, h = (10 + 14 * fr01(sd + 5)) * (1 - ph) * k + 2, w = 4 + 3 * fr01(sd + 6), sw = Math.sin(t * 9 + sd) * 2;
      ctx.globalAlpha = 0.7 * k * (1 - ph); ctx.fillStyle = q % 2 ? "#FF7A3D" : "#FF2A85"; ctx.beginPath(); ctx.moveTo(bx - w, by); ctx.lineTo(bx + sw, by - h - ph * 10); ctx.lineTo(bx + w, by); ctx.closePath(); ctx.fill(); }
      const ph2 = (t * 0.9 + fr01(i)) % 1; ctx.globalAlpha = 0.9 * k * (1 - ph2); ctx.fillStyle = "#FFD0C0"; ctx.fillRect(g.x + (fr01(i + 2) - 0.5) * g.r * 1.2, g.y - ph2 * 34 + (fr01(i + 4) - 0.5) * 10, 2, 2); } });
  ctx.restore();
}
function infRibbon(ctx, pts, wf) { // 점열 중심선 + 폭 함수 → 테이퍼 리본 다각형
  const n = pts.length, L = [], R = []; for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, w = wf(i / (n - 1)) / 2, nx = -dy / d * w, ny = dx / d * w; L.push([pts[i][0] + nx, pts[i][1] + ny]); R.push([pts[i][0] - nx, pts[i][1] - ny]); }
  ctx.beginPath(); L.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); for (let i = n - 1; i >= 0; i--) ctx.lineTo(R[i][0], R[i][1]); ctx.closePath(); ctx.fill();
}
function drawInfVortex(ctx, s) { // 화염 토네이도(백분홍 중심 → 네온 마젠타 → 주황빛 적색 외곽) + 과열 드론 광원/궤적
  const D = s.dult, p = s.p, t = s.t, Rt = D.Rt ?? 0, al = Math.min(1, D.el / 1.5); ctx.save(); ctx.globalCompositeOperation = "lighter";
  if (Rt > 4) { ctx.save(); ctx.translate(p.x, p.y); ctx.globalAlpha = al; ctx.globalCompositeOperation = "source-over";
    const R = Rt * 1.12, g = ctx.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, "rgba(255,245,250,0.85)"); g.addColorStop(0.25, "rgba(255,42,133,0.6)"); g.addColorStop(0.6, "rgba(255,61,0,0.42)"); g.addColorStop(1, "rgba(255,61,0,0)"); ctx.fillStyle = g; ctx.fillRect(-R, -R, R * 2, R * 2);
    const blob = (x, y, ang, L, W, c0, c1, c2, a) => { ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(L, W); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, c0); g.addColorStop(0.5, c1); g.addColorStop(1, c2); ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2); ctx.restore(); };
    const flow = (q, rate, sp) => { const ph = (t * rate + fr01(q)) % 1, a = fr01(q + 9) * 6.2832 + t * (sp + 2 * fr01(q + 3)) * (1 - 0.45 * ph) + ph * 2.4, rad = Rt * (0.1 + 0.9 * ph); return { ph, a, x: Math.cos(a) * rad, y: Math.sin(a) * rad, env: Math.sin(Math.PI * Math.min(1, 0.08 + ph * 0.92)) }; };
    ctx.globalCompositeOperation = "source-over"; // 하단: 어두운 열기 층(크림슨·오렌지·다크 마젠타 불길 덩어리)
    for (let q = 0; q < 26; q++) { const f = flow(q, 0.5, 6), sz = Rt * (0.2 + 0.12 * fr01(q + 4)) * f.env, cc = q % 3 === 0 ? "90,10,70" : q % 2 ? "180,20,40" : "255,61,0", a0 = q % 3 === 0 ? 0.4 : q % 2 ? 0.45 : 0.4; blob(f.x, f.y, f.a + 1.57 + 0.5, sz * 1.7, sz * 0.75, `rgba(${cc},${a0})`, `rgba(${cc},${a0 * 0.45})`, `rgba(${cc},0)`, al); }
    ctx.globalCompositeOperation = "lighter"; // 상단: 고온 발광 층(네온 마젠타 · 황금 오렌지 · 순백 코어)
    for (let q = 0; q < 44; q++) { const f = flow(q + 40, 0.75, 8), wh = q % 4 === 0, sz = Rt * (0.1 + 0.1 * fr01(q + 44)) * f.env, k2 = wh ? 0.45 : 1, rr = wh ? 0.45 : 1, cc = wh ? "255,245,250" : q % 2 ? "255,42,133" : "255,145,0"; blob(f.x * rr, f.y * rr, f.a + 1.57 + 0.5, sz * 1.6 * k2 + 2, sz * 0.7 * k2 + 1.5, `rgba(${cc},0.75)`, `rgba(${cc},0.3)`, `rgba(${cc},0)`, al * (1 - f.ph * 0.4)); }
    for (let q = 0; q < 40; q++) { const ph = (t * 0.95 + fr01(q + 120)) % 1, a = fr01(q + 130) * 6.2832 + t * 3.2, R0 = Rt * (0.85 + 0.15 * fr01(q + 140)) + ph * 40, tg = ph * 95 * (q % 2 ? 1 : 0.8), x = Math.cos(a) * R0 - Math.sin(a) * tg, y = Math.sin(a) * R0 + Math.cos(a) * tg, z = 1.5 + 1.5 * fr01(q + 150); // 원심력 불티(접선 방향 사출)
      ctx.save(); ctx.translate(x, y); ctx.rotate(0.785 + a); ctx.globalAlpha = al * (1 - ph); ctx.fillStyle = q % 2 ? "#FF9A4D" : "#FF5FA8"; ctx.fillRect(-z / 2, -z, z, z * 2); ctx.restore(); }
    ctx.restore(); }
  for (const b of s.drones ?? []) { // 드론 쌍날개 잔상(주황/핑크) + 과열 광원
    const tr = b.trI; if (tr && tr.length > 1) { const pts = tr.map((q) => [q.x, q.y]), ls = tr.map((q) => 1 - q.l / 0.45); for (const [col, wm, am] of [["#FF3D00", 1, 0.55], ["#FF2A85", 0.6, 0.7], ["#FFF0F5", 0.25, 0.9]]) { ctx.globalAlpha = am; ctx.fillStyle = col; infRibbon(ctx, pts, (u) => 20 * wm * Math.max(0, ls[Math.min(ls.length - 1, Math.round(u * (ls.length - 1)))]) * (0.2 + 0.8 * u)); } }
    if (b.hide) continue; const hv = b.heat ?? 0, gr = 18 + 20 * hv; const g2 = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, gr); g2.addColorStop(0, `rgba(255,240,245,${0.35 + 0.55 * hv})`); g2.addColorStop(0.5, `rgba(255,${61 + 100 * (1 - hv) | 0},${hv > 0 ? 60 : 0},${0.25 + 0.4 * hv})`); g2.addColorStop(1, "rgba(255,61,0,0)"); ctx.globalAlpha = 1; ctx.fillStyle = g2; ctx.fillRect(b.x - gr, b.y - gr, gr * 2, gr * 2);
  }
  ctx.restore();
}
function drawDult(ctx, s) { // 블레이드 세라핌 궁극기 상시 연출
  const D = s.dult, p = s.p, t = s.t, fin = Math.min(1, D.el / 0.3, D.t / 0.4); ctx.save();
  if (D.k === "A") { // 8각별 마법진: 이중 외곽 발광 원(210/192) + 엇갈린 두 정사각형(꼭짓점 8개) — 시안 글로우 위에 순백 코어선
    const el = D.el, fa0 = Math.max(0, Math.min(1, (el - 0.15) / 0.85)), beat = el < 1 ? Math.sin(Math.min(1, el) * Math.PI) : 0, wind = el >= 5 ? Math.min(1, el - 5) : 0, sc = 1 + 0.08 * beat + 0.1 * wind, A0 = Math.min(1, fa0 * (D.t > 0.25 ? 1 : D.t / 0.25)), glow = 1 + 0.5 * beat + 0.6 * wind + (el >= 4 && el < 5 ? 0.2 * Math.sin(el * 40) : 0);
    ctx.save(); ctx.translate(p.x, p.y); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = A0;
    { const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 215 * sc); g.addColorStop(0, "rgba(0,229,255,0)"); g.addColorStop(0.7, `rgba(0,229,255,${0.06 * glow})`); g.addColorStop(0.93, `rgba(41,121,255,${0.22 * glow})`); g.addColorStop(1, "rgba(41,121,255,0)"); ctx.fillStyle = g; ctx.fillRect(-220 * sc, -220 * sc, 440 * sc, 440 * sc); }
    ctx.lineJoin = "round"; const path = () => { for (const R of [210, 192]) { ctx.moveTo(R * sc, 0); ctx.arc(0, 0, R * sc, 0, 6.2832); } for (const o of [0, Math.PI / 4]) { for (let i = 0; i < 4; i++) { const a2 = D.ang + o + i * Math.PI / 2, x = Math.cos(a2) * 192 * sc, y = Math.sin(a2) * 192 * sc; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.closePath(); } };
    ctx.shadowColor = "#00E5FF"; ctx.shadowBlur = 16 * glow; ctx.strokeStyle = "#00E5FF"; ctx.lineWidth = 5 * Math.min(1.6, glow); ctx.beginPath(); path(); ctx.stroke(); ctx.shadowBlur = 0;
    ctx.strokeStyle = "#FFFFFF"; ctx.lineWidth = 2; ctx.beginPath(); path(); ctx.stroke(); ctx.restore();
    if (el >= 1 && el < 4) { ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.lineCap = "round"; for (const b of s.drones ?? []) { ctx.globalAlpha = 0.18; ctx.strokeStyle = "#80D8FF"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(p.x, p.y); ctx.stroke(); } ctx.restore(); }
  } else if (D.k === "I") { drawInfVortex(ctx, s);
  } else if (D.k === "P" && D.cx !== undefined) {
    const ca = Math.cos(D.fa), sa = Math.sin(D.fa), LEN = 1400, wf = Math.min(1, D.el / 0.35, D.t / 0.3), cx = D.cx, cy = D.cy, W0 = 75, W1 = 57.5, wAt = (x) => x >= 320 ? W1 : W0 - (W0 - W1) * (x / 320) * (x / 320 * -1 + 2);
    ctx.save(); ctx.globalAlpha = 0.7 * fin; for (const b of s.drones ?? []) { if (b.dead > 0) continue; ctx.strokeStyle = "#ff69b4"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(cx, cy); ctx.stroke(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 1; ctx.stroke(); } ctx.restore();
    drawBeamRose2(ctx, BEAMFX_ROSE2, { x: cx, y: cy, ang: D.fa, t, fin: Math.min(fin, wf), len: LEN, px: p.x, py: p.y }); // 공용 빔 이펙트 시스템
  }
  ctx.restore();
}

// ====================================================================================================
// 24. 드론 렌더링 drawDrone
// (원본 App.jsx 4986~5036줄)
// ====================================================================================================
const DCELL = [2, 1, 0, 7, 6, 5, 4, 3]; // 시계 8방위(우, 우하, 하, 좌하, 좌, 좌상, 상, 우상) → 스프라이트 셀
function drawDrone(ctx, b, t, i, s) { // 8방향 도트 스프라이트 + 관성·사인파 곡선 비행 + 호버링/그림자 + 레벨/진화별 궤적·외형
  if (!DSPR_OK) { drawDroneOld(ctx, b, t, i); return; }
  const lv = s.weapons.drone ?? 1, pk = lv >= 20 ? s.wpick.drone : null, th = pk === "droneAegis" ? "A" : pk === "dronePrism" ? "P" : pk === "droneInferno" ? "I" : null;
  const big = lv >= 10, sc = big ? 1.1 : 1, isT = b.k === "T", dt = Math.min(0.05, Math.max(0, t - (b.vt ?? t))); b.vt = t;
  // 비행: 논리 좌표를 스프링(관성·감쇠)으로 추종 + 느린 사인파 유영
  if (b.vx2 === undefined || Math.hypot(b.vx2 - b.x, b.vy2 - b.y) > 140) { b.vx2 = b.x; b.vy2 = b.y; b.vvx = 0; b.vvy = 0; b.hd = b.face ?? Math.PI / 2; b.th = []; }
  const W2 = 24, ZZ = 0.85; for (let n = 0; n < 2; n++) { const h = dt / 2; b.vvx += ((b.x - b.vx2) * W2 * W2 - 2 * ZZ * W2 * b.vvx) * h; b.vvy += ((b.y - b.vy2) * W2 * W2 - 2 * ZZ * W2 * b.vvy) * h; b.vx2 += b.vvx * h; b.vy2 += b.vvy * h; }
  if (b.rigid) { b.vx2 = b.x; b.vy2 = b.y; b.vvx = 0; b.vvy = 0; }
  const spd = Math.hypot(b.vvx, b.vvy), tgA = b.fa !== undefined ? b.fa : spd > 28 ? Math.atan2(b.vvy, b.vvx) : (b.face ?? Math.PI / 2); let da = tgA - b.hd; da = Math.atan2(Math.sin(da), Math.cos(da)); b.hd += da * Math.min(1, dt * 9);
  const hov = -7 + Math.sin(t * 3.1 + i * 1.3) * 1.7, X = b.vx2 + Math.sin(t * 1.9 + i * 2.1) * 1.6, Y = b.vy2 + hov + Math.cos(t * 1.5 + i * 1.7) * 1.2;
  if (b.fa !== undefined) b.hd = b.fa;
  const hd = b.hd, hx = Math.cos(hd), hy = Math.sin(hd), nx = -hy, ny = hx, cell = DCELL[((Math.round(hd / (Math.PI / 4)) % 8) + 8) % 8];
  // 궤적 기록 (최근 10~15프레임, 추적 드론은 1.5배)
  const NMAX = isT ? 18 : 12, H = b.th; if (!H.length || Math.hypot(H[H.length - 1].x - X, H[H.length - 1].y - Y) > 0.8) { H.push({ x: X, y: Y }); if (H.length > NMAX) H.shift(); } else if (H.length > 1 && dt > 0) H.shift();
  ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round";
  // 그림자
  ctx.globalAlpha = 0.2 - 0.04 * Math.sin(t * 3.1 + i * 1.3); oval(ctx, b.vx2, b.vy2 + 9, 11 * sc, 3.4 * sc, "#000000"); ctx.globalAlpha = 1;
  // 이동 궤적
  const n = H.length, seg = (off, col, a0, w0, jit) => { for (let j = 1; j < n; j++) { const u = j / n, pa = H[j - 1], pb = H[j]; ctx.globalAlpha = a0 * u; ctx.strokeStyle = typeof col === "function" ? col(j) : col; ctx.lineWidth = Math.max(0.4, w0 * u); ctx.beginPath(); ctx.moveTo(pa.x + nx * off + (jit ? (Math.random() - 0.5) * jit : 0), pa.y + ny * off + (jit ? (Math.random() - 0.5) * jit : 0)); ctx.lineTo(pb.x + nx * off + (jit ? (Math.random() - 0.5) * jit : 0), pb.y + ny * off + (jit ? (Math.random() - 0.5) * jit : 0)); ctx.stroke(); } };
  if (n > 1 && !b.noTrail) {
    if (th === "A") { ctx.shadowColor = "#19D9FF"; ctx.shadowBlur = 6; seg(-5, "#19D9FF", 0.85, 2, 0); seg(5, "#19D9FF", 0.85, 2, 0); ctx.shadowBlur = 0; seg(-5, "#FFFFFF", 0.7, 0.8, 0); seg(5, "#FFFFFF", 0.7, 0.8, 0); }
    else if (th === "P") { ctx.shadowColor = "#FF007F"; ctx.shadowBlur = 6; seg(-5, "#FF007F", 0.85, 2, 0); seg(5, "#FF007F", 0.85, 2, 0); ctx.shadowBlur = 0; seg(-5, "#FFFFFF", 0.7, 0.8, 0); seg(5, "#FFFFFF", 0.7, 0.8, 0); }
    else if (th === "I") { ctx.shadowColor = "#FF5500"; ctx.shadowBlur = 6; seg(-5, "#FF5500", 0.85, 2, 0); seg(5, "#FF5500", 0.85, 2, 0); ctx.shadowBlur = 0; seg(-5, "#FFD6A0", 0.7, 0.8, 0); seg(5, "#FFD6A0", 0.7, 0.8, 0); }
    else if (big) { seg(-9 * sc, "#FF69B4", 0.5, 1.6, 0); seg(9 * sc, "#FF69B4", 0.5, 1.6, 0); }
    else seg(0, "#FFB6C1", 0.35, 1.7, 0);
  }
  ctx.globalAlpha = 1;
  // 진화 오라(기체 뒤)
  if (th) { const gc = th === "A" ? ["rgba(0,255,255,", "rgba(255,20,147,"] : th === "P" ? ["rgba(255,255,255,", "rgba(255,0,127,"] : ["rgba(255,120,30,", "rgba(255,40,90,"]; for (let k2 = 0; k2 < 2; k2++) { const gx = X + (k2 ? 3 : -3), g = ctx.createRadialGradient(gx, Y, 0, gx, Y, 22 * sc); g.addColorStop(0, gc[k2] + "0.32)"); g.addColorStop(1, gc[k2] + "0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(gx, Y, 22 * sc, 0, 6.2832); ctx.fill(); } }
  // 추적 드론: 기체 뒤 추진 불꽃
  if (isT) { const fl = (spd > 28 ? 11 : 6) * (0.8 + 0.2 * Math.sin(t * 40 + i)), fx0 = X - hx * 12 * sc, fy0 = Y - hy * 12 * sc + 1; ctx.save(); ctx.translate(fx0, fy0); ctx.rotate(hd + Math.PI); const fc = th === "I" ? ["#ff5500", "#ff9a40"] : th === "A" ? ["#19d9ff", "#ffb3ec"] : ["#ff4fd8", "#ffd3f0"]; ctx.globalAlpha = 0.55; ctx.fillStyle = fc[0]; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(fl * 0.3, -3, fl, 0); ctx.quadraticCurveTo(fl * 0.3, 3, 0, 0); ctx.fill(); ctx.globalAlpha = 0.85; ctx.fillStyle = fc[1]; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(fl * 0.2, -1.6, fl * 0.6, 0); ctx.quadraticCurveTo(fl * 0.2, 1.6, 0, 0); ctx.fill(); ctx.restore(); }
  // 본체 스프라이트 (도트 선명)
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high"; const img = dTint(th), W3 = DCW * sc, H3 = DCH * sc; ctx.drawImage(img, cell * DCW * DK, 0, DCW * DK, DCH * DK, Math.round(X - W3 / 2), Math.round(Y - H3 / 2), Math.round(W3), Math.round(H3));
  // 회전 드론: 천천히 도는 반투명 오비트 링 (위성 병기)
  if (!isT) { ctx.save(); ctx.translate(X, Y + 1); ctx.rotate(t * 0.9 + i); ctx.strokeStyle = "#FFD3EE"; ctx.lineWidth = 1.2; ctx.globalAlpha = 0.45; ctx.setLineDash([7, 5]); ctx.lineDashOffset = -t * 18; ctx.beginPath(); ctx.ellipse(0, 0, 21 * sc, 9 * sc, 0, 0, 6.2832); ctx.stroke(); ctx.restore(); }
  // 진화별 전용 파츠
  if (th === "P" && isT) { const aim = b.tg && alive(b.tg) ? Math.atan2(b.tg.y - b.y, b.tg.x - b.x) : b.face ?? hd; ctx.save(); ctx.translate(X, Y); ctx.rotate(aim); ctx.fillStyle = "rgba(255,0,127,0.16)"; ctx.strokeStyle = "rgba(255,110,185,0.6)"; ctx.lineWidth = 1; ctx.globalAlpha = 0.8 + 0.2 * Math.sin(t * 12); ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(54, -12); ctx.lineTo(54, 12); ctx.closePath(); ctx.fill(); ctx.restore(); }
  if (th === "I") for (const sd of [-1, 1]) for (let k2 = 0; k2 < 3; k2++) { const ph = (t * 3.2 + k2 / 3 + i * 0.2 + (sd > 0 ? 0.5 : 0)) % 1, ex = X + nx * sd * 15 * sc + hx * (-3 - ph * 7), ey = Y + ny * sd * 15 * sc + hy * (-3 - ph * 7) - ph * 3; ctx.globalAlpha = (1 - ph) * 0.8; dot(ctx, ex, ey, 2.2 * (1 - ph * 0.6), k2 % 2 ? "#FF69B4" : "#FF8A1F"); }
  ctx.restore();
}
function drawDroneOld(ctx, b, t, i) { // 로즈 커맨더 드론: 흰 돔 + 검은 하부 + 분홍 렌즈, 좌우 포드, 하부 분홍 추진광
  const bob = Math.sin(t * 5 + i * 2) * 1.5, x = b.x, y = b.y + bob, tl = Math.max(-0.25, Math.min(0.25, Math.cos(b.face ?? 0) * 0.2)), pu = 0.6 + 0.4 * Math.sin(t * 9 + i);
  ctx.save(); ctx.translate(x, y); ctx.rotate(tl);
  ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.35 * pu; oval(ctx, 0, 6.5, 4.5, 2, "#ff6fd8"); ctx.globalAlpha = 0.6 * pu; oval(ctx, 0, 6, 2.2, 1.1, "#ffe0f6"); ctx.restore();
  oval(ctx, -9.5, 1.2, 3, 3.6, "#2a2330"); oval(ctx, 9.5, 1.2, 3, 3.6, "#2a2330"); dot(ctx, -9.5, 1.2, 1.4, "#ff4fd8"); dot(ctx, 9.5, 1.2, 1.4, "#ff4fd8");
  oval(ctx, 0, 2.6, 8.2, 3.4, "#2a2330"); oval(ctx, 0, -0.6, 8, 4.7, "#1b1722"); oval(ctx, 0, -0.9, 7.2, 4.1, "#eef0f7");
  ctx.strokeStyle = "#ff4fd8"; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.ellipse(0, -0.5, 5.2, 2.7, 0, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  oval(ctx, -2.4, -3, 2.6, 1, "#ffffff80"); dot(ctx, 0, -0.3, 2, "#2a2330"); dot(ctx, 0, -0.3, 1.3, "#ff4fd8"); ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.5 * pu; dot(ctx, 0, -0.3, 2.6, "#ff9ae6"); ctx.restore(); dot(ctx, 0.4, -0.7, 0.5, "#fff");
  ctx.restore();
}

// ====================================================================================================
// 25. 세라핌 블레이드 — 검 포즈·콤보 모션·검 스프라이트 렌더링 (tbEase / tbSE / tbPose / drawBlade, 이전 위치에서 이어지는 포즈)
// (원본 App.jsx 5037~5088줄)
// ====================================================================================================
const tbEase = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
const tbAng = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
function tbSE(k, side, a, R, S, c, an) { // 활성 쌍검의 시작/끝 자세. k: 1 왼검 · 2 오른검 · 3 헤비 클리브 · 4 스핀 · 5 더블 슬래시(X 반복) · 6 추진. side -1 좌 / +1 우
  if ((k === 1 && side > 0) || (k === 2 && side < 0)) return null;
  const Lb = 73 * S, rho = Math.max(12, R - Lb / 2 - 2), ca = Math.cos(a), sa = Math.sin(a);
  const at = (th, rr = rho) => ({ x: c.x + Math.cos(th) * rr, y: c.y + Math.sin(th) * rr, tip: th });
  if (k === 6) { const ps = (f) => ({ x: c.x + ca * f - sa * 0.1 * R * side, y: c.y + sa * f + ca * 0.1 * R * side, tip: a }); return { s: ps(R * 0.25), e: ps(rho), at: (u) => ps(R * 0.25 + (rho - R * 0.25) * tbEase(u)) }; }
  if (k === 4) { const t0 = a + (side > 0 ? Math.PI : 0); return { s: at(t0), e: at(t0 + Math.PI * 2), at: (u) => at(t0 + Math.PI * 2 * tbEase(u)) }; }
  const [t0, t1] = k === 1 ? [a + 0.9, a - 0.9] : k === 2 ? [a - 0.9, a + 0.9] : side < 0 ? [a - 0.8, a + 0.8] : [a + 0.8, a - 0.8];
  if (k === 5 || k === 3) { const r = k === 3 ? 1 : an ? an.r : 2; return { s: at(t0), e: at(t1), at: (u) => { const x = u * r, ph = x >= r ? 1 : x - Math.floor(x); return at(t0 + (t1 - t0) * tbEase(ph)); } }; }
  return { s: at(t0), e: at(t1), at: (u) => at(t0 + (t1 - t0) * tbEase(u)) };
}
function tbPose(an, side, c, S, home, from) { // 공격 진행도 u에 따른 검 자세: 0~0.12 돌진 · 0.12~0.44 베기 · 0.44~1 복귀
  const se = tbSE(an.k, side, an.a, an.R, S, c, an); if (!se) return null;
  const mix = (A, B, k) => ({ x: A.x + (B.x - A.x) * k, y: A.y + (B.y - A.y) * k, tip: tbAng(A.tip, B.tip, k) });
  return (uu) => { uu = Math.max(0, uu); if (uu < 0.12) return mix(from || home, se.s, tbEase(uu / 0.12)); if (uu < 0.44) return se.at((uu - 0.12) / 0.32); return mix(se.e, home, tbEase((uu - 0.44) / 0.56)); };
}
function tbSprite(ci, side) { const L = BLW_META[ci]; if (L.length === 2) return { m: L[side < 0 ? 0 : 1], h: L[side < 0 ? 0 : 1], real: true }; const own = (ci === 0) === (side < 0); return own ? { m: L[0], h: L[0], real: true } : { m: BLW_META[6][side < 0 ? 0 : 1], h: L[0], real: false }; }
function drawBlade(ctx, p, t) { // 블레이드 세라핌: 정지 8방향 + 걸을 때 내딛는 발 시트(A/B) 교차 · 등 뒤에 떠 있는 쌍검(호흡 보빙) · 공격 시 날아가 베고 복귀
  const V = (p.fx || p.fy) ? view8(p.fx, p.fy) : view8(0, 1), k = V.k, ci = [0, 5, 6, 7, 4, 3, 2, 1][k], mv = !!p.moving;
  oval(ctx, p.x, p.y + 14, 12, 4, "#00000040");
  const fr = BLK.ok ? BLK.dirs[k] : null;
  if (!fr?.length && !BLS_OK) { dot(ctx, p.x, p.y - 8, 10, "#ff8a1f"); return; }
  const ph = mv ? Math.floor(t * 8) % 4 : -1, row = ph === 0 ? 1 : ph === 2 ? 2 : 0, M = BLS_META[row][ci] ?? BLS_META[0][ci], bob = mv ? Math.abs(Math.sin(t * 8 * Math.PI / 2)) * 1.2 : Math.sin(t * 2) * 0.4;
  const tb = p.tb, an = tb && tb.an, S = tb ? tb.S : 0.7, c = { x: p.x, y: p.y }, back = ci >= 1 && ci <= 3, bl = [];
  for (const side of [-1, 1]) {
    const sp = tbSprite(ci, side), m = sp.m, hb = Math.sin(t * 2.2 + (side > 0 ? 1.7 : 0)) * 1.7, home = { x: p.x + sp.h[4], y: p.y + 16 + sp.h[5] + hb - bob * 0.5, tip: m[6] + Math.PI };
    if (an && p._la !== an) { p._la = an; an.ho = p._bp ? { ...p._bp } : null; } // 새 동작은 직전 칼 위치에서 이어서 시작(회수 없이 연결)
    const fn = an ? tbPose(an, side, c, S, home, an.ho && an.ho[side]) : null;
    if (!sp.real && !fn) continue;
    bl.push({ side, m, fn, home, u: an ? an.t / an.dur : 0, front: back || !!fn });
  }
  const put = (b) => {
    const draw = (P, al) => { ctx.save(); ctx.globalAlpha = al; ctx.translate(P.x, P.y); ctx.rotate(P.tip - b.m[6] - Math.PI); ctx.drawImage(BLW_IMG, b.m[0], b.m[1], b.m[2] * BLS_K, b.m[3] * BLS_K, -b.m[2] * S / 2, -b.m[3] * S / 2, b.m[2] * S, b.m[3] * S); ctx.restore(); };
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
    if (b.fn && b.u > 0.02 && b.u < 0.7) { // 얇고 반투명한 선형 리본 잔상: 칼끝 쪽 점들을 이어 꼬리처럼 끈다
      const half = 73 * S * 0.5 * 0.85, pts = []; for (let g = 0; g <= 9; g++) { const P = b.fn(Math.max(0, b.u - g * 0.022)); pts.push([P.x + Math.cos(P.tip) * half, P.y + Math.sin(P.tip) * half]); }
      ctx.lineCap = "round"; for (let g = 0; g < 9; g++) { ctx.globalAlpha = 0.5 * (1 - g / 9); ctx.strokeStyle = "#ffb300"; ctx.lineWidth = 3.2 * (1 - g / 10); ctx.beginPath(); ctx.moveTo(pts[g][0], pts[g][1]); ctx.lineTo(pts[g + 1][0], pts[g + 1][1]); ctx.stroke(); } ctx.globalAlpha = 1;
    }
    if (b.fn && b.u > 0.1 && b.u < 0.62) for (let g = 3; g >= 1; g--) draw(b.fn(b.u - g * 0.04), 0.14 * (4 - g));
    const pose = b.fn ? b.fn(b.u) : b.home; draw(pose, 1); (p._bp ??= {})[b.side] = { x: pose.x, y: pose.y, tip: pose.tip }; ctx.restore();
  };
  for (const b of bl) if (!b.front) put(b);
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
  if (fr?.length) { // 8방향 걷기 프레임: 이동 중엔 해당 방향 프레임 순환, 멈추면 첫 프레임
    const W = (p._bw ??= { m: false, t0: t }); if (mv && !W.m) W.t0 = t; W.m = mv;
    const im = fr[mv ? Math.floor((t - W.t0) * BLK_FPS) % fr.length : 0], w = im.naturalWidth * BLK.sc, h = im.naturalHeight * BLK.sc;
    ctx.drawImage(im, p.x - w / 2, p.y + 16 - BLK.ab * BLK.sc, w, h);
  } else ctx.drawImage(BLS_IMG, M[0], M[1], M[2] * BLS_K, M[3] * BLS_K, p.x - M[4], p.y + 16 - M[5] - bob, M[2], M[3]);
  ctx.restore();
  for (const b of bl) if (b.front) put(b);
}

// ====================================================================================================
// 26. 도끼·화염·장판 렌더링 drawAxe / drawFlame / drawPlasmaZone / drawZone
// (원본 App.jsx 6069~6195줄)
// ====================================================================================================
function drawAxe(ctx, L, col) { // +x 방향 손잡이, 날은 +y쪽(시계 방향 회전 시 날이 앞서간다)
  ctx.scale(1, -1);
  ctx.fillStyle = "#5a3418"; ctx.fillRect(-8, -2.6, L * 0.98, 5.2); // 자루
  ctx.fillStyle = "#7a4a22"; ctx.fillRect(-8, -2.6, L * 0.98, 1.6);
  ctx.fillStyle = "#2c2c36"; for (let n = 0; n < 4; n++) ctx.fillRect(L * 0.1 + n * 5, -2.8, 2.2, 5.6); // 감은 가죽
  dot(ctx, -9, 0, 4, "#b8923f");
  const A = L, hx = A * 0.7;
  // 뒤쪽 뿔과 윗 창끝
  shapeOf(ctx, [[hx + 2, 3], [hx - 6, A * 0.12], [hx + A * 0.2, 3]], "#7e8aa0");
  shapeOf(ctx, [[hx + A * 0.3 - 2, -3], [hx + A * 0.3 + 2, 3], [A * 1.14, 0]], "#aab6c8");
  // 넓은 날 (바깥 곡선이 날카로운 날)
  ctx.beginPath(); ctx.moveTo(hx + 2, -3); ctx.lineTo(hx - A * 0.1, -A * 0.3);
  ctx.quadraticCurveTo(hx + A * 0.1, -A * 0.66, hx + A * 0.42, -A * 0.38); ctx.lineTo(hx + A * 0.3, -3); ctx.closePath();
  const g = ctx.createLinearGradient(0, -A * 0.6, 0, 0); g.addColorStop(0, "#f4f8ff"); g.addColorStop(0.55, "#b9c6dc"); g.addColorStop(1, "#6f7c94");
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = col; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(hx - A * 0.1, -A * 0.3); ctx.quadraticCurveTo(hx + A * 0.1, -A * 0.66, hx + A * 0.42, -A * 0.38); ctx.stroke(); // 날
  ctx.strokeStyle = "#fff"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(hx - A * 0.06, -A * 0.3); ctx.quadraticCurveTo(hx + A * 0.1, -A * 0.6, hx + A * 0.38, -A * 0.37); ctx.stroke();
  ctx.strokeStyle = "#5c6880"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(hx + 4, -4); ctx.lineTo(hx + A * 0.06, -A * 0.22); ctx.stroke(); // 문양선
  dot(ctx, hx + A * 0.1, -6, 2, "#c9a35a");
}
function drawFlame(ctx, x, y, h, w, sway, cols) {
  for (let k = 0; k < 3; k++) {
    const sc = [1, 0.66, 0.36][k], hh = h * sc, ww = w * sc, sx = sway * sc;
    ctx.fillStyle = cols[k]; ctx.beginPath(); ctx.moveTo(x - ww, y);
    ctx.quadraticCurveTo(x - ww * 1.05 + sx * 0.4, y - hh * 0.55, x + sx, y - hh);
    ctx.quadraticCurveTo(x + ww * 1.05 + sx * 0.4, y - hh * 0.55, x + ww, y);
    ctx.closePath(); ctx.fill();
  }
}
const FIRE = ["#d22a08", "#ff8a1f", "#ffe36b"], ACID = ["#2f7d12", "#8fe03a", "#eaff9a"];
const EMB = {};
function embSpr(key, c0, c1, c2) { // 중심 백열 → 중간색 → 투명 가장자리 그라데이션 불꽃 점 (한 번만 생성해 재사용)
  if (EMB[key] || typeof document === "undefined") return EMB[key];
  const c = document.createElement("canvas"); c.width = c.height = 32; const x = c.getContext("2d"), g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, c0); g.addColorStop(0.3, c1); g.addColorStop(0.7, c2); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return (EMB[key] = c);
}
const EMB_SET = () => [embSpr("hot", "#FFFBE6", "rgba(255,140,200,0.95)", "rgba(255,40,130,0.45)"), embSpr("org", "#FFF3C4", "rgba(255,160,50,0.95)", "rgba(255,70,10,0.45)"), embSpr("pnk", "#FFF5FA", "rgba(255,105,180,0.95)", "rgba(210,30,120,0.45)")];
function drawPlasmaZone(ctx, z, t) { // 분홍 플라즈마 화염 장판: 테두리 없는 타원형 마젠타 용암 + 다색 그라데이션 불꽃
  const fade = Math.min(1, z.t / 0.6), rx = z.r, ry = z.r * 0.7; ctx.save(); ctx.globalAlpha = fade;
  const g = ctx.createRadialGradient(z.x, z.y, 0, z.x, z.y, rx); g.addColorStop(0, "rgba(255,120,190,0.36)"); g.addColorStop(0.55, "rgba(220,20,110,0.22)"); g.addColorStop(1, "rgba(220,20,110,0)");
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(z.x, z.y, rx, ry, 0, 0, 6.2832); ctx.fill();
  const S = EMB_SET(); if (S[0]) for (let i = 0; i < 18; i++) { const ph = (t * 0.9 + i * 0.37) % 1, ang = i * 2.399 + Math.floor(t * 0.9 + i * 0.37) * 1.7, rr = (0.2 + 0.75 * ((i * 0.618) % 1)) * 0.92, x = z.x + Math.cos(ang) * rx * rr, y = z.y + Math.sin(ang) * ry * rr - ph * 36, r = (3.2 + (i % 4) * 1.1) * (1 - ph * 0.55), fl = 0.75 + 0.25 * Math.sin(t * 17 + i * 3.1); ctx.globalAlpha = fade * (1 - ph) * 0.95 * fl; ctx.drawImage(S[i % 3 === 1 ? 1 : i % 3 === 2 ? 0 : 2], x - r, y - r, r * 2, r * 2); }
  ctx.restore();
}
function drawZone(ctx, z, t) {
  if (z.plasma) return drawPlasmaZone(ctx, z, t);
  const fade = Math.min(1, z.t / 0.6) * (z.vfade ? Math.max(0, 1 - ((z.life ?? 3) - z.t) / z.vfade) : 1); // vfade: 시각만 N초에 걸쳐 사라짐(피해 지속시간은 그대로)
  ctx.save();
  if (z.tor) { // 불사조의 화염 회오리: 나선으로 감겨 올라가는 깔때기형 토네이도
    const R = z.r, H = R * 1.3; ctx.globalCompositeOperation = "lighter";
    for (let w = 0; w < 7; w++) {
      ctx.beginPath(); ctx.strokeStyle = w % 2 ? (z.blue ? "#00E5FF" : "#ffb347") : (z.blue ? "#FFFFFF" : "#ff5a1f"); ctx.lineWidth = 3.2 - w * 0.25; ctx.globalAlpha = (0.55 - w * 0.04) * fade;
      for (let j = 0; j <= 24; j++) { const h = j / 24, rr = R * (0.18 + 0.82 * h), a = t * 11 + w * 0.9 + h * 7.5, x = z.x + Math.cos(a) * rr, y = z.y - h * H + Math.sin(a) * rr * 0.32; j ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke();
    }
    for (let n = 0; n < 34; n++) { const h = ((t * 1.9 + n / 34) % 1), rr = R * (0.15 + 0.85 * h) * (0.8 + 0.3 * hash(n, 4)), a = t * 12 + n * 0.62 + h * 6, x = z.x + Math.cos(a) * rr, y = z.y - h * H + Math.sin(a) * rr * 0.32, back = Math.sin(a) < 0; ctx.globalAlpha = (1 - h * 0.7) * (back ? 0.5 : 0.95) * fade; dot(ctx, x, y, 6.5 - h * 4, h < 0.35 ? (z.blue ? "#E6FFFF" : "#ffe27a") : h < 0.7 ? (z.blue ? "#7fdcff" : "#ff9a2b") : "#e0400f"); }
    ctx.globalAlpha = 0.5 * fade; const cg = ctx.createRadialGradient(z.x, z.y - H * 0.35, 2, z.x, z.y - H * 0.35, R * 0.7); cg.addColorStop(0, `${z.blue ? "rgba(200,250,255,0.7)" : "rgba(255,240,170,0.7)"}`); cg.addColorStop(1, `${z.blue ? "rgba(0,150,255,0)" : "rgba(255,90,20,0)"}`); ctx.fillStyle = cg; ctx.beginPath(); ctx.ellipse(z.x, z.y - H * 0.35, R * 0.55, H * 0.45, 0, 0, 6.3); ctx.fill();
    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = z.blue ? 0 : 0.28 * fade; ctx.fillStyle = "#2a1008"; ctx.beginPath(); ctx.ellipse(z.x, z.y + 4, R * 0.55, R * 0.16, 0, 0, 6.3); ctx.fill();
    ctx.restore(); return;
  }
  if (z.elec) { // 지직거리는 전류 장판 (반투명)
    ctx.globalAlpha = 0.1 * fade; dot(ctx, z.x, z.y, z.r, z.col); ctx.globalCompositeOperation = "lighter"; ctx.lineJoin = "round"; ctx.strokeStyle = z.col;
    for (let n = 0; n < 6; n++) { const a = Math.random() * 6.283, L = z.r * (0.5 + Math.random() * 0.5); ctx.globalAlpha = (0.35 + Math.random() * 0.4) * fade; ctx.lineWidth = 1.3; ctx.beginPath(); let x = z.x, y = z.y; ctx.moveTo(x, y); for (let m = 1; m <= 5; m++) { x = z.x + Math.cos(a) * L * m / 5 + (Math.random() - 0.5) * 12; y = z.y + Math.sin(a) * L * m / 5 + (Math.random() - 0.5) * 12; ctx.lineTo(x, y); } ctx.stroke(); }
    ctx.globalAlpha = 0.4 * fade; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 6.3); ctx.stroke(); ctx.restore(); return;
  }
  if (z.lava) { // 용암 균열 데칼: 쩍 갈라진 지면 + 새어 나오는 붉은 용암빛
    const sf = z.soft ?? 1, R = z.r, seed = z.x * 0.13 + z.y * 0.071, pulse = 0.65 + 0.35 * Math.sin(t * 5 + seed), grow = Math.min(1, ((z.life ?? 3) - z.t) / 0.18 + 0.05);
    ctx.translate(z.x, z.y); ctx.scale(1, 0.85);
    const cg = ctx.createRadialGradient(0, 0, R * 0.05, 0, 0, R); cg.addColorStop(0, "rgba(60,14,6,0.75)"); cg.addColorStop(0.65, "rgba(35,12,8,0.55)"); cg.addColorStop(1, "rgba(35,12,8,0)");
    ctx.globalAlpha = fade * sf; ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.3); ctx.fill();
    const cracks = [];
    for (let n = 0; n < 9; n++) {
      const a0 = (n * 6.2832) / 9 + hash(n, seed) * 0.5, L = R * (0.62 + 0.36 * hash(n, seed + 3)) * grow, pts = [[0, 0]]; let a = a0, x = 0, y = 0;
      for (let m = 1; m <= 6; m++) { a += (hash(n * 7 + m, seed) - 0.5) * 0.9; x += Math.cos(a) * (L / 6); y += Math.sin(a) * (L / 6); pts.push([x, y]); }
      cracks.push(pts);
      if (n % 2 === 0) { const [bx, by] = pts[3], ba = a0 + (hash(n, 5) > 0.5 ? 0.8 : -0.8); cracks.push([[bx, by], [bx + Math.cos(ba) * L * 0.22, by + Math.sin(ba) * L * 0.22], [bx + Math.cos(ba + 0.4) * L * 0.38, by + Math.sin(ba + 0.4) * L * 0.38]]); }
    }
    const trace = () => { for (const pts of cracks) { ctx.beginPath(); pts.forEach(([x, y], i) => ctx[i ? "lineTo" : "moveTo"](x, y)); ctx.stroke(); } };
    ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.strokeStyle = "#140604"; ctx.lineWidth = 7; ctx.globalAlpha = 0.85 * fade * sf; trace();
    ctx.globalCompositeOperation = "lighter"; ctx.shadowColor = z.blue ? "#2a8cff" : "#ff4a10"; ctx.shadowBlur = 10; ctx.strokeStyle = z.blue ? "#2f8fe8" : "#e03a0c"; ctx.lineWidth = 4.2; ctx.globalAlpha = (0.55 + 0.35 * pulse) * fade * sf; trace();
    ctx.shadowBlur = 0; ctx.strokeStyle = z.blue ? "#d6f3ff" : "#ffd36b"; ctx.lineWidth = 1.5; ctx.globalAlpha = (0.5 + 0.4 * pulse) * fade * sf; trace();
    ctx.globalAlpha = 0.2 * pulse * fade * sf; dot(ctx, 0, 0, R * 0.35, z.blue ? "#3aa0ff" : "#ff5a1f");
    ctx.restore(); return;
  }
  if (z.foot) { // 불 발자국
    const blue = z.freeze, c1 = blue ? "#7fd0ff" : "#ff9a3d", c2 = blue ? "#e0f6ff" : "#ffe27a";
    ctx.globalAlpha = 0.28 * fade; dot(ctx, z.x, z.y, z.r * 1.15, c1);
    ctx.globalCompositeOperation = "lighter";
    for (let n = 0; n < 3; n++) { const fx = z.x + (n - 1) * z.r * 0.5, h = z.r * (0.9 + 0.5 * Math.abs(Math.sin(t * 9 + n * 2 + z.x))); ctx.globalAlpha = 0.85 * fade; shapeOf(ctx, [[fx - z.r * 0.3, z.y + 3], [fx, z.y - h], [fx + z.r * 0.3, z.y + 3]], c1); ctx.globalAlpha = 0.9 * fade; shapeOf(ctx, [[fx - z.r * 0.14, z.y + 3], [fx, z.y - h * 0.55], [fx + z.r * 0.14, z.y + 3]], c2); }
    ctx.restore(); return;
  }
  if (z.elec) { // 번개 잔상
    ctx.globalAlpha = 0.35 * fade; dot(ctx, z.x, z.y, z.r, z.gold ? "#ffe27a" : "#9be7ff");
    ctx.globalAlpha = fade; ctx.strokeStyle = "#e6faff"; ctx.lineWidth = 2; ctx.lineJoin = "round";
    const fr = Math.floor(t * 18);
    for (let j = 0; j < 3; j++) {
      let x = z.x, y = z.y, a = hash(fr, j + z.x) * 6.28;
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let n = 0; n < 4; n++) { a += (hash(fr + n, j) - 0.5) * 2.2; x += Math.cos(a) * z.r * 0.3; y += Math.sin(a) * z.r * 0.3; ctx.lineTo(x, y); }
      ctx.stroke();
    }
    ctx.restore(); return;
  }
  const cols = z.acid ? ACID : FIRE;
  const g = ctx.createRadialGradient(z.x, z.y, 2, z.x, z.y, z.r * 1.1);
  g.addColorStop(0, z.acid ? "rgba(170,255,70,.6)" : "rgba(255,190,60,.6)"); g.addColorStop(0.65, z.acid ? "rgba(90,200,20,.28)" : "rgba(255,80,10,.3)"); g.addColorStop(1, "rgba(255,60,0,0)");
  ctx.globalAlpha = fade; ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(z.x, z.y + 3, z.r * 1.1, z.r * 0.95, 0, 0, 6.3); ctx.fill();
  ctx.fillStyle = z.acid ? "rgba(30,60,10,.35)" : "rgba(40,10,0,.35)"; ctx.beginPath(); ctx.ellipse(z.x, z.y + 4, z.r * 0.8, z.r * 0.6, 0, 0, 6.3); ctx.fill(); // 그을린 바닥
  if (z.purge) { ctx.strokeStyle = "#ffe9a8"; ctx.lineWidth = 2; ctx.globalAlpha = 0.6 * fade; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 6.3); ctx.stroke(); ctx.setLineDash([]); }
  const n = Math.max(9, Math.round(z.r / 3.6)), items = [];
  for (let i = 0; i < n; i++) {
    const ang = i * 2.399, rr = z.r * 0.9 * Math.sqrt((i + 0.5) / n);
    items.push({ x: z.x + Math.cos(ang) * rr, y: z.y + Math.sin(ang) * rr * 0.78, i, rr });
  }
  items.sort((a, b) => a.y - b.y);
  ctx.globalAlpha = 0.95 * fade;
  for (const f of items) {
    const ph = t * 9 + f.i * 1.7, h = (13 + 15 * (1 - (f.rr / z.r) * 0.5)) * (0.72 + 0.28 * Math.sin(ph)) * (0.55 + 0.45 * fade), w = h * 0.34;
    drawFlame(ctx, f.x, f.y, h, w, Math.sin(ph * 0.7) * 4, cols);
  }
  ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.9 * fade;
  for (let i = 0; i < 9; i++) {
    const up = (t * 46 + i * 19) % 52, x = z.x + Math.cos(i * 2.1 + z.x) * z.r * 0.75 + Math.sin(t * 3 + i) * 5, y = z.y + Math.sin(i * 1.7) * z.r * 0.45 - up;
    ctx.globalAlpha = Math.max(0, 1 - up / 52) * fade; dot(ctx, x, y, 2.3 - up * 0.02, z.acid ? "#d8ff7a" : "#ffc34a");
  }
  ctx.restore();
}

// ====================================================================================================
// 27. 차크람·특이점·투사체 렌더링 chakShape / drawSingularity / drawProjectile / drawLonginus / drawProj0
// (원본 App.jsx 6214~6481줄)
// ====================================================================================================
function chakShape(ctx, R, col) { // 날카로운 톱니가 달린 차크람
  ctx.fillStyle = "#e7edf5"; ctx.beginPath();
  for (let n = 0; n < 16; n++) { const a = (n / 16) * Math.PI * 2, rr = n % 2 ? R * 0.82 : R * 1.12; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  ctx.closePath(); ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 1.6; ctx.stroke();
  dot(ctx, 0, 0, R * 0.5, "#00000055"); dot(ctx, 0, 0, R * 0.38, "#7d8699"); dot(ctx, 0, 0, R * 0.18, col);
}
const FXSC = new Set(["hit", "muzzle", "boom", "cblast", "bolt", "skyarrow"]); // 공격 이펙트 75%
function drawSingularity(ctx, b, tt, R) { // 초신성 특이점 블랙홀: 칠흑 코어 + 광륜 + 3D 강착 원반 + 중력 렌즈 아치 + 흡인 스트릭 + 시공간 맥동 (원점 = 블랙홀 중심)
  const Rc = R * 0.42, Ro = Rc * 3.4, hold = b.mode === "hold", Rp = hold ? 204 : Math.max(Ro * 1.15, R * 3.4), tilt = -0.28, rn = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  ctx.save(); ctx.lineCap = "round";
  // 시공간 맥동: 안쪽으로 수축하는 아주 옅은 보랏빛 중력파 링
  for (let k = 0; k < 3; k++) { const ph = (tt * 0.9 + k / 3) % 1; ctx.globalAlpha = 1 - ph; ctx.strokeStyle = "rgba(138,43,226,0.25)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 0, Rp * (1 - ph) + Rc * 1.2, (Rp * (1 - ph) + Rc * 1.2) * 0.9, 0, 0, 6.2832); ctx.stroke(); }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = "lighter";
  // 중력 렌즈: 원반 뒤쪽 빛이 코어 위·아래 테두리를 따라 휘는 보라·분홍 아치
  for (const sg of [-1, 1]) for (const [rr, w, col] of [[1.28, 5, "rgba(179,136,255,0.35)"], [1.2, 2.2, "rgba(255,133,194,0.7)"]]) { ctx.strokeStyle = col; ctx.lineWidth = w * (R / 20 > 1.6 ? 1.6 : R / 20 + 0.2); ctx.beginPath(); ctx.arc(0, 0, Rc * rr, sg < 0 ? -2.75 : 0.39, sg < 0 ? -0.39 : 2.75); ctx.stroke(); }
  ctx.restore(); ctx.save();
  const disk = (front) => { ctx.save(); ctx.rotate(tilt); ctx.scale(1, 0.36); if (front) { ctx.beginPath(); ctx.rect(-Ro * 1.2, 0, Ro * 2.4, Ro * 1.3); ctx.clip(); }
    const f0 = Rc * 1.02 / Ro, g = ctx.createRadialGradient(0, 0, 0, 0, 0, Ro); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(f0, "rgba(0,0,0,0)"); g.addColorStop(f0 + 0.001, "#FFFFFF"); g.addColorStop(f0 + (1 - f0) * 0.16, "#FFB6D9"); g.addColorStop(f0 + (1 - f0) * 0.4, "#FF2A85"); g.addColorStop(f0 + (1 - f0) * 0.58, "rgba(255,158,0,0.85)"); g.addColorStop(f0 + (1 - f0) * 0.8, "rgba(74,0,114,0.7)"); g.addColorStop(1, "rgba(26,0,51,0)");
    ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, Ro, 0, 6.2832); ctx.fill(); // 겹겹의 띠: 반경을 달리한 두 번째 층
    const g2 = ctx.createRadialGradient(0, 0, 0, 0, 0, Ro * 0.78); g2.addColorStop(0, "rgba(0,0,0,0)"); g2.addColorStop(Math.min(0.95, f0 / 0.78), "rgba(0,0,0,0)"); g2.addColorStop(Math.min(0.96, f0 / 0.78 + 0.01), "rgba(255,230,245,0.55)"); g2.addColorStop(0.55, "rgba(255,42,133,0.35)"); g2.addColorStop(1, "rgba(123,31,162,0)"); ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(0, 0, Ro * 0.78, 0, 6.2832); ctx.fill();
    // 나선 기류선(40가닥): 바깥에서 중심으로 휘며 빨려 들어가는 고속 회전
    const cols = ["#FFFFFF", "#FFB6D9", "#FF2A85", "#FF9E00", "#B388FF"];
    for (let i = 0; i < 40; i++) { const sp = 2.2 + 1.8 * rn(i + 3), a0 = (i / 40) * 6.2832 + tt * sp * (1.4 - 0.9 * ((i % 5) / 5)), rO = Ro * (0.55 + 0.4 * rn(i + 9)), rI = Rc * (1.15 + 0.5 * rn(i + 21)); ctx.strokeStyle = cols[i % 5]; ctx.lineWidth = 1 + 1.5 * rn(i + 40); ctx.globalAlpha = 0.25 + 0.5 * rn(i + 60);
      ctx.beginPath(); for (let u = 0; u <= 1.001; u += 0.125) { const r = rO + (rI - rO) * u, th = a0 + u * 1.1; (u ? ctx.lineTo : ctx.moveTo).call(ctx, Math.cos(th) * r, Math.sin(th) * r); } ctx.stroke(); }
    ctx.restore(); };
  disk(false);
  // 사건의 지평선: 칠흑 코어 + 광륜(백색-청백 → 마젠타-바이올렛)
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; ctx.fillStyle = "#000000"; ctx.beginPath(); ctx.arc(0, 0, Rc, 0, 6.2832); ctx.fill();
  ctx.globalCompositeOperation = "lighter"; { const g = ctx.createRadialGradient(0, 0, 0, 0, 0, Rc * 1.7), q0 = 0.97 / 1.7; g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(q0, "rgba(0,0,0,0)"); g.addColorStop(q0 + 0.001, "rgba(255,255,255,1)"); g.addColorStop(q0 + (1 - q0) * 0.12, "#E0F7FA"); g.addColorStop(q0 + (1 - q0) * 0.3, "rgba(255,20,147,0.8)"); g.addColorStop(q0 + (1 - q0) * 0.6, "rgba(123,31,162,0.4)"); g.addColorStop(1, "rgba(123,31,162,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, Rc * 1.7, 0, 6.2832); ctx.fill(); }
  ctx.globalCompositeOperation = "source-over"; ctx.save(); ctx.globalAlpha = 0.9; disk(true); ctx.restore(); // 원반 앞쪽 절반이 코어를 가로지른다
  // 흡인 스트릭: 외곽에서 나선 가속하며 사건의 지평선으로 빨려 드는 별빛 줄기
  ctx.globalCompositeOperation = "lighter"; const sc = ["#FFFFFF", "#FF85C2", "#B388FF"];
  for (let i = 0; i < 26; i++) { const ph = (tt * (0.55 + 0.25 * rn(i + 5)) + rn(i)) % 1, th0 = rn(i + 11) * 6.2832, pos = (u) => { const e = Math.pow(1 - u, 1.7), r = Rc * 1.15 + (Rp - Rc * 1.15) * e; return [Math.cos(th0 + u * 2.6) * r, Math.sin(th0 + u * 2.6) * r]; }, [x1, y1] = pos(ph), [x0, y0] = pos(Math.max(0, ph - 0.05)); ctx.globalAlpha = Math.min(1, ph * 3) * (1 - ph * 0.3); ctx.strokeStyle = sc[i % 3]; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
  ctx.restore(); }
function drawProjectile(ctx, b) { // 투사체 크기 75% (창·독침은 이미 작게 만들어져 그대로)
  const sc = b.kind === "lance" || b.kind === "sting" || b.kind === "swordS" || b.kind === "axeS" || b.kind === "longinus" || b.kind === "mdrill" || b.kind === "crescent" || b.kind === "dslash" || b.kind === "phx" || b.kind === "tbwave" ? 1 : 0.75;
  ctx.save(); ctx.translate(b.x, b.y); ctx.scale(sc, sc); ctx.translate(-b.x, -b.y);
  drawProj0(ctx, b);
  ctx.restore();
}
function drawLonginus(ctx) { // 그림 참고: 이미지 좌표(창끝이 위, 길이 2100)를 진행방향으로 눕혀 그린다
  const OUT = "#3a0a0c", RED = "#b01e1a", DK = "#8a1512", PK = "#d63a5c", OR = "#e0824a";
  const mir = (pts) => pts.map(([x, y]) => [1622 - x, y]);
  const arm = [[762, 42], [712, 400], [696, 448], [712, 490], [696, 520], [790, 590], [820, 610], [790, 560], [735, 490], [724, 462], [740, 440]];
  const poly = (pts, fill) => { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 12; ctx.lineJoin = "round"; ctx.stroke(); };
  // 자루: 끝으로 갈수록 가늘어지는 나선 꼬임
  const hw = (y) => 8 + 22 * Math.max(0, 1 - (y - 800) / 1340);
  ctx.beginPath(); ctx.moveTo(810 - hw(800), 800); ctx.lineTo(810 - 8, 2140); ctx.lineTo(810 + 8, 2140); ctx.lineTo(810 + hw(800), 800); ctx.closePath();
  ctx.fillStyle = DK; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 12; ctx.stroke();
  ctx.lineCap = "round";
  for (let y = 800, st = 34; y < 2120; y += st, st = Math.max(16, st * 0.985)) {
    const w = hw(y);
    ctx.strokeStyle = OUT; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(810 - w, y + 22); ctx.lineTo(810 + w, y - 8); ctx.stroke();
    ctx.strokeStyle = OR; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(810 - w, y + 22); ctx.lineTo(810 + w, y - 8); ctx.stroke();
  }
  // 두 갈래가 꼬이며 자루로 이어지는 매듭
  for (const [sg, c] of [[1, RED], [-1, PK]]) {
    const path = () => { ctx.beginPath(); for (let y = 560; y <= 830; y += 6) { const k = (y - 560) / 270, x = 810 + sg * Math.sin(k * 11 + 0.3) * (40 - 14 * k); y === 560 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } };
    ctx.lineCap = "round"; ctx.strokeStyle = OUT; ctx.lineWidth = 34; path(); ctx.stroke(); ctx.strokeStyle = c; ctx.lineWidth = 20; path(); ctx.stroke();
    ctx.strokeStyle = OR; ctx.lineWidth = 5; path(); ctx.stroke();
  }
  poly(arm, PK); poly(mir(arm), RED);
  ctx.strokeStyle = OR; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(718, 470); ctx.quadraticCurveTo(740, 540, 800, 580); ctx.moveTo(904, 470); ctx.quadraticCurveTo(882, 540, 822, 580); ctx.stroke();
}
function drawProj0(ctx, b) {
  const sp = Math.hypot(b.vx, b.vy) || 1, ux = b.vx / sp, uy = b.vy / sp, ang = Math.atan2(b.vy, b.vx);
  ctx.lineCap = "round";
  if (b.kind === "lance") { // 진짜 창: 나무 자루 + 강철 창날 + 술
    const sc = b.big ? 0.85 : 0.36 * Math.max(1, (b.r * 2) / 8), ice = b.ice, fl = b.flame;
    if (b.big) { ctx.globalAlpha = 0.3; dot(ctx, b.x, b.y, 26, "#ffd24a"); ctx.globalAlpha = 1; }
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(ang); ctx.scale(sc, sc);
    ctx.globalAlpha = 0.28; ctx.fillStyle = b.col; ctx.beginPath(); ctx.ellipse(-16, 0, 30, 5.5, 0, 0, 6.3); ctx.fill(); ctx.globalAlpha = 1;
    ctx.fillStyle = "#8a5a2b"; ctx.fillRect(-46, -1.9, 50, 3.8); ctx.fillStyle = "#5a3818"; ctx.fillRect(-46, -1.9, 50, 1.2);
    ctx.fillStyle = "#c9a35a"; ctx.fillRect(-46, -2.6, 4, 5.2); ctx.fillRect(2, -2.8, 3, 5.6);
    shapeOf(ctx, [[2, -1.5], [-12, -5], [-8, 0], [-12, 5], [2, 1.5]], "#ff4d6d"); // 술
    shapeOf(ctx, [[3, -2.4], [11, -6.2], [36, 0], [11, 6.2], [3, 2.4]], ice ? "#c9f6ff" : fl ? "#ffcf8a" : "#e8eef6");
    ctx.strokeStyle = ice ? "#4fc3ff" : fl ? "#ff6a1f" : "#8fa0b8"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(5, 0); ctx.lineTo(34, 0); ctx.stroke();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(10, -1.6); ctx.lineTo(30, -0.2); ctx.stroke();
    if (ice) { shapeOf(ctx, [[14, -5], [18, -12], [21, -4]], "#9fe8ff"); shapeOf(ctx, [[14, 5], [18, 12], [21, 4]], "#9fe8ff"); dot(ctx, 36, 0, 5, "#bff4ff55"); }
    if (fl) { ctx.globalCompositeOperation = "lighter"; ctx.rotate(-Math.PI / 2); drawFlame(ctx, 0, -4, 26 + Math.random() * 6, 7, 0, FIRE); ctx.rotate(Math.PI / 2); ctx.globalCompositeOperation = "source-over"; }
    ctx.restore();
  } else if (b.kind === "swordS") { // 투척 검 (토끼 크기)
    { const tx0 = b.x - ux * 26, ty0 = b.y - uy * 26, gr = ctx.createLinearGradient(tx0, ty0, b.x - ux * 70, b.y - uy * 70); gr.addColorStop(0, "rgba(255,255,255,0.42)"); gr.addColorStop(1, "rgba(255,255,255,0)"); ctx.strokeStyle = gr; ctx.lineWidth = 3; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(tx0, ty0); ctx.lineTo(b.x - ux * 70, b.y - uy * 70); ctx.stroke(); ctx.lineCap = "butt"; } /* 손잡이 끝 하얀 검기 잔상 */
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(ang);
    shapeOf(ctx, [[-14, -3], [16, -1.8], [26, 0], [16, 1.8], [-14, 3]], "#eef6ff"); ctx.strokeStyle = "#8fb6d8"; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(22, 0); ctx.stroke();
    ctx.fillStyle = "#c9a35a"; ctx.fillRect(-17, -7, 4, 14); ctx.fillStyle = "#6b3f1f"; ctx.fillRect(-26, -1.8, 9, 3.6);
    ctx.restore();
  } else if (b.kind === "axeS") { // 회전하며 날아가는 도끼 (토끼 크기)
    ctx.save(); ctx.translate(b.x, b.y); ctx.globalAlpha = 0.3; dot(ctx, 0, 0, 24, b.col); ctx.globalAlpha = 1; ctx.rotate(b.life * 15); drawAxe(ctx, 28, "#9be7ff"); ctx.restore();
  } else if (b.kind === "mdrill") { drawMythDrill(ctx, b);
  } else if (b.kind === "drill") { // 기간틱 드릴: 뾰족한 은·금 원뿔 + 회전 나선 + 마찰 불꽃
    const tt = performance.now() / 1000;
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.fang ?? ang); if (b.gr) ctx.translate((Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 2), (Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 2)); ctx.scale(3.36, 3.36);
    ctx.fillStyle = "#59627a"; ctx.fillRect(-14, -3.2, 7, 6.4); ctx.fillStyle = "#8b94a8"; ctx.fillRect(-14, -3.2, 7, 1.4);
    ctx.save(); ctx.beginPath(); ctx.moveTo(-7, -5.5); ctx.lineTo(19, 0); ctx.lineTo(-7, 5.5); ctx.closePath(); ctx.clip();
    ctx.fillStyle = "#e9edf5"; ctx.fillRect(-8, -6, 30, 6); ctx.fillStyle = "#e0a92a"; ctx.fillRect(-8, 0, 30, 6);
    ctx.strokeStyle = "#6b4a14"; ctx.lineWidth = 1.2; const ph = (tt * 26) % 5;
    for (let n = -1; n < 6; n++) { const x0 = -7 + n * 5 + ph; ctx.beginPath(); ctx.moveTo(x0, -6); ctx.lineTo(x0 + 3.5, 6); ctx.stroke(); }
    ctx.restore(); ctx.strokeStyle = "#fff6d0"; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(-7, -5.5); ctx.lineTo(19, 0); ctx.lineTo(-7, 5.5); ctx.stroke();
    ctx.globalCompositeOperation = "lighter"; ctx.strokeStyle = "#cfe6ff"; ctx.lineWidth = 0.6; for (let n = 0; n < 3; n++) { const pp = (tt * 3 + n / 3) % 1; ctx.globalAlpha = (1 - pp) * 0.7; ctx.beginPath(); ctx.ellipse(-6 + pp * 22, 0, 2.5, 6.5 - pp * 2, 0, 0, 6.3); ctx.stroke(); }
    ctx.restore();
    if (b.gr || Math.random() < 0.35) { const bx = b.x + Math.cos(b.fang ?? ang) * 87, by = b.y + Math.sin(b.fang ?? ang) * 87; ctx.save(); ctx.globalCompositeOperation = "lighter"; for (let n = 0; n < 4; n++) { const a = (b.fang ?? ang) + (Math.random() - 0.5) * 2.4, L = 6 + Math.random() * 14; ctx.strokeStyle = Math.random() < 0.5 ? "#ff9a3d" : "#ffe36b"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(a) * L, by + Math.sin(a) * L); ctx.stroke(); } ctx.restore(); }
  } else if (b.kind === "arrow") {
    if (b.crit || b.burn) { ctx.globalAlpha = 0.4; dot(ctx, b.x, b.y, b.crit ? 11 : 9, b.crit ? "#ffd43b" : b.col); ctx.globalAlpha = 1; }
    ctx.strokeStyle = "#6b4a2a"; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(b.x - ux * 17, b.y - uy * 17); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.strokeStyle = "#f4f4f4"; ctx.lineWidth = 2;
    for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(b.x - ux * 17, b.y - uy * 17); ctx.lineTo(b.x - ux * 12 - uy * 4 * k, b.y - uy * 12 + ux * 4 * k); ctx.stroke(); }
    shapeOf(ctx, [[b.x + ux * 7, b.y + uy * 7], [b.x - uy * 3.6, b.y + ux * 3.6], [b.x + uy * 3.6, b.y - ux * 3.6]], b.col);
  } else if (b.kind === "rtrace") { // 개틀링 예광탄: 길이 12, 두께 2 선형 그라데이션 스트릭
    ctx.lineCap = "round"; const g = ctx.createLinearGradient(b.x - ux * 12, b.y - uy * 12, b.x + ux * 3, b.y + uy * 3); g.addColorStop(0, "rgba(255,42,133,0)"); g.addColorStop(0.55, "#FF2A85"); g.addColorStop(1, "#FFF0F8");
    ctx.globalAlpha = 0.35; ctx.strokeStyle = "#FF2A85"; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.moveTo(b.x - ux * 10, b.y - uy * 10); ctx.lineTo(b.x + ux * 2, b.y + uy * 2); ctx.stroke(); ctx.globalAlpha = 1; ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(b.x - ux * 12, b.y - uy * 12); ctx.lineTo(b.x + ux * 3, b.y + uy * 3); ctx.stroke();
  } else if (b.kind === "needle") { // 프리즘 라이플 니들: 마젠타 외곽 글로우 + 백색 중심선 + 잔상 꼬리
    ctx.lineCap = "round"; ctx.strokeStyle = "#ff1493"; ctx.lineWidth = 2; ctx.globalAlpha = 0.28; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - ux * 34, b.y - uy * 34); ctx.stroke();
    ctx.globalAlpha = 0.55; ctx.lineWidth = 4.2; ctx.beginPath(); ctx.moveTo(b.x + ux * 7, b.y + uy * 7); ctx.lineTo(b.x - ux * 7, b.y - uy * 7); ctx.stroke();
    ctx.globalAlpha = 1; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(b.x + ux * 7, b.y + uy * 7); ctx.lineTo(b.x - ux * 7, b.y - uy * 7); ctx.stroke();
  } else if (b.kind === "sting") { // 아주 작고 날카로운 하얀 독침
    const SC0 = b.col ?? "#ffffff"; ctx.strokeStyle = SC0; ctx.lineWidth = SC0 === "#ffffff" ? 1.2 : 2.2; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - ux * 12, b.y - uy * 12); ctx.stroke();
    ctx.globalAlpha = 1; shapeOf(ctx, [[b.x + ux * 6, b.y + uy * 6], [b.x - ux * 3 - uy * 1.3, b.y - uy * 3 + ux * 1.3], [b.x - ux * 3 + uy * 1.3, b.y - uy * 3 - ux * 1.3]], SC0); if (SC0 !== "#ffffff") { ctx.globalAlpha = 0.9; dot(ctx, b.x, b.y, 1.6, "#ffffff"); ctx.globalAlpha = 1; }
  } else if (b.kind === "light") { // 천우신궁: 빛의 화살
    ctx.globalAlpha = 0.12; dot(ctx, b.x, b.y, 8, "#ffe96b"); ctx.globalAlpha = 0.3; ctx.strokeStyle = "#fff6c8"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - ux * 34, b.y - uy * 34); ctx.stroke();
    ctx.globalAlpha = 1; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - ux * 24, b.y - uy * 24); ctx.stroke();
    shapeOf(ctx, [[b.x + ux * 11, b.y + uy * 11], [b.x - uy * 4.5, b.y + ux * 4.5], [b.x + uy * 4.5, b.y - ux * 4.5]], "#fffbe0");
  } else if (b.kind === "missile") { // 유도 미사일
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(ang);
    ctx.globalCompositeOperation = "lighter"; ctx.rotate(-Math.PI / 2); drawFlame(ctx, 0, -6, 16 + Math.random() * 6, 3.6, 0, FIRE); ctx.rotate(Math.PI / 2); ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#d9dde6"; ctx.fillRect(-7, -2.6, 13, 5.2); shapeOf(ctx, [[6, -2.6], [12, 0], [6, 2.6]], "#ff4d3a"); shapeOf(ctx, [[-7, -2.6], [-11, -6], [-4, -2.6]], "#8b94a8"); shapeOf(ctx, [[-7, 2.6], [-11, 6], [-4, 2.6]], "#8b94a8");
    ctx.restore();
  } else if (b.kind === "rang") {
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.bt * 18);
    ctx.globalAlpha = 0.3; dot(ctx, 0, 0, b.r + 7, b.col); ctx.globalAlpha = 1;
    if (b.chak) { // 차크람: 날카로운 톱니가 달린 둥근 날
      const R = b.r * 2.2 + 4; ctx.fillStyle = "#e7edf5"; ctx.beginPath();
      for (let n = 0; n < 16; n++) { const a = (n / 16) * Math.PI * 2, rr = n % 2 ? R * 0.82 : R * 1.12; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      ctx.closePath(); ctx.fill(); ctx.strokeStyle = b.col; ctx.lineWidth = 1.6; ctx.stroke();
      dot(ctx, 0, 0, R * 0.5, "#00000055"); dot(ctx, 0, 0, R * 0.38, "#7d8699"); dot(ctx, 0, 0, R * 0.18, b.col);
      ctx.restore(); return;
    }
    ctx.lineJoin = "round"; ctx.strokeStyle = "#7a4a1a"; ctx.lineWidth = b.r * 0.8 + 3; ctx.beginPath(); ctx.moveTo(-b.r * 1.5, b.r); ctx.lineTo(0, -b.r * 0.4); ctx.lineTo(b.r * 1.5, b.r); ctx.stroke();
    ctx.strokeStyle = b.col; ctx.lineWidth = b.r * 0.8; ctx.stroke(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.restore();
  } else if (b.kind === "chakK") { // 제우스의 만화경 링
    const tt = performance.now() / 1000, R = b.r * 2.2 + 4;
    if (b.arcT > 0) { ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.lineJoin = "round"; for (const a of b.arcs) for (const [lw, c] of [[4, "#00e5ff"], [1.6, "#fff7b0"]]) { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(b.x, b.y); const dx = a.x - b.x, dy = a.y - b.y, l = Math.hypot(dx, dy) || 1; for (let i = 1; i < 7; i++) { const o = (Math.random() - 0.5) * 16; ctx.lineTo(b.x + dx * i / 7 - dy / l * o, b.y + dy * i / 7 + dx / l * o); } ctx.lineTo(a.x, a.y); ctx.stroke(); } ctx.restore(); }
    ctx.save(); ctx.translate(b.x, b.y);
    ctx.globalAlpha = 0.28; dot(ctx, 0, 0, R * 1.5, "#ffd700"); ctx.globalAlpha = 0.35; ctx.strokeStyle = "#00e5ff"; ctx.lineWidth = 1.2; ctx.setLineDash([6, 8]); ctx.beginPath(); ctx.arc(0, 0, 170, 0, 6.3); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
    ctx.rotate(tt * 6);
    for (let i = 0; i < 12; i++) { const a0 = (i / 12) * 6.2832, a1 = ((i + 1) / 12) * 6.2832; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R, a0, a1); ctx.closePath(); ctx.fillStyle = i % 2 ? "#00e5ff" : "#ffd700"; ctx.fill(); }
    ctx.rotate(-tt * 11); for (let i = 0; i < 6; i++) { const a0 = (i / 6) * 6.2832; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R * 0.62, a0, a0 + 0.5236); ctx.closePath(); ctx.fillStyle = i % 2 ? "#ffd700" : "#00b8d4"; ctx.fill(); }
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.3); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, R * 0.62, 0, 6.3); ctx.stroke();
    dot(ctx, 0, 0, R * 0.22, "#fff"); ctx.restore();
  } else if (b.kind === "chakP" || b.kind === "chakB" || b.kind === "chakL") { // 새 차크람 3종
    const tt = performance.now() / 1000, R = b.r * 2.2 + 4;
    if (b.kind === "chakL" && b.grp) {
      ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.lineJoin = "round";
      const zig = (x1, y1, x2, y2) => { const n = 7, dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1; ctx.beginPath(); ctx.moveTo(x1, y1); for (let i = 1; i < n; i++) { const o = (Math.random() - 0.5) * 12; ctx.lineTo(x1 + dx * i / n - dy / l * o, y1 + dy * i / n + dx / l * o); } ctx.lineTo(x2, y2); ctx.stroke(); };
      for (const o of b.grp) if (o !== b && o.life > 0 && b.gi < o.gi) for (const [lw, c] of [[3, "#4db8ff"], [1.2, "#fff"]]) { ctx.strokeStyle = c; ctx.lineWidth = lw; zig(b.x, b.y, o.x, o.y); }
      if (b.arcT > 0) for (const a of b.arcs) { ctx.strokeStyle = "#9be7ff"; ctx.lineWidth = 2; zig(b.x, b.y, a.x, a.y); }
      ctx.restore();
    }
    ctx.save(); ctx.translate(b.x, b.y);
    if (b.kind === "chakB") { drawSingularity(ctx, b, tt, R); ctx.restore(); } else {
    if (b.kind === "chakB") {
      if (b.mode === "hold") for (let k = 0; k < 3; k++) { const ph = (tt * 1.1 + k / 3) % 1; ctx.globalAlpha = 0.5 * (1 - ph); ctx.strokeStyle = "#b46bff"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, 204 * (1 - ph) + 10, 0, 6.3); ctx.stroke(); }
      ctx.globalAlpha = 0.45; dot(ctx, 0, 0, R * 1.35, "#2a0a4a"); ctx.globalAlpha = 1;
    } else if (b.mp) { const ph = Math.sin(tt * 14) > 0, gc = ph ? "#00f0ff" : "#ff00aa"; ctx.globalAlpha = (b.holo ? 0.3 : 0.5); dot(ctx, 0, 0, R + 10, gc); ctx.globalAlpha = 1; }
    else { ctx.globalAlpha = 0.3; dot(ctx, 0, 0, R + 6, b.col); ctx.globalAlpha = 1; }
    if (b.kind === "chakB" && b.my) { // 강착 원반
      ctx.save(); ctx.scale(1, 0.38); ctx.rotate(tt * 3); for (let i = 0; i < 4; i++) { ctx.globalAlpha = 0.7 - i * 0.12; ctx.strokeStyle = i % 2 ? "#ffd34d" : "#c06bff"; ctx.lineWidth = 5 - i; ctx.beginPath(); ctx.arc(0, 0, R * (1.4 + i * 0.32), 0, 6.3); ctx.stroke(); } ctx.restore(); ctx.globalAlpha = 1;
    }
    if (b.mp && b.holo) ctx.globalAlpha = 0.55;
    const prt = b.kind === "chakP" && b.mp ? Math.max(0, Math.min(1, (Math.hypot(b.vx, b.vy) - 308) / 924)) : 0, rot0 = b.kind === "chakP" && b.mp ? (b.rot ?? 0) : tt * (b.kind === "chakB" && b.mode === "hold" ? 36 : 18);
    if (prt > 0.02) { ctx.save(); ctx.globalCompositeOperation = "lighter"; for (let i = 1; i <= 3; i++) { ctx.save(); ctx.rotate(rot0 - i * (0.35 + 0.5 * prt)); ctx.globalAlpha = (b.holo ? 0.55 : 1) * prt * (0.55 - i * 0.13); chakShape(ctx, R, i % 2 ? "#b46bff" : "#00f0ff"); ctx.restore(); } ctx.restore(); }
    ctx.rotate(rot0); chakShape(ctx, R, b.mp ? (Math.sin(tt * 14) > 0 ? "#00f0ff" : "#ff00aa") : b.col);
    if (b.mp) dot(ctx, 0, 0, R * 0.3, "#ffffff");
    if (b.kind === "chakB") dot(ctx, 0, 0, R * 0.3, b.my ? "#000" : "#1a0530");
    ctx.restore(); }
  } else if (b.kind === "chakC" || b.kind === "chakS" || b.kind === "chakM") {
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.life * 18); ctx.globalAlpha = 0.3; dot(ctx, 0, 0, b.r * 2.2 + 7, b.col); ctx.globalAlpha = 1; chakShape(ctx, b.r * 2.2 + 4, b.col); ctx.restore();
  } else if (b.kind === "shard") { // 얼음 파편
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(ang); shapeOf(ctx, [[10, 0], [-6, -4], [-3, 0], [-6, 4]], "#e6f9ff"); ctx.strokeStyle = "#7fd0ff"; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
  } else if (b.kind === "longinus") { // 롱기누스의 창: 참고 그림대로 두 갈래 창끝 + 꼬인 가는 자루 (길이 178)
    const A = b.stuck ? Math.max(0, b.fade) : 1;
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.fang ?? ang);
    ctx.globalAlpha = A;
    if (b.stuck) { /* 박힌 뒤에는 잔상 없음 */ }
    else if (b.wind > 0 || b.hold > 0) { /* 당기는 동안 앞쪽 실선 없음 */ }
    else for (let k = 4; k >= 1; k--) { // 절제된 잔상 4개
      ctx.globalAlpha = Math.min(1, (b.fly ?? 0) / 0.04) * (0.34 - k * 0.06);
      ctx.strokeStyle = "#ff3a4a"; ctx.lineWidth = 7 - k; ctx.beginPath(); ctx.moveTo(-82 - k * 45, 0); ctx.lineTo(90 - k * 45, 0); ctx.stroke();
    }
    ctx.globalAlpha = A;
    ctx.globalAlpha = A; if (b.myth) { ctx.restore(); drawMythLonginus(ctx, b, ang); return; } ctx.scale(0.5, 0.5); drawLonginusVec(ctx);
    ctx.restore();
  } else if (b.kind === "napalm") { // 초고속 당근 소이탄
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(ang);
    ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.5; ctx.strokeStyle = "#ff8a3d"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(-46, 0); ctx.stroke(); ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
    shapeOf(ctx, [[-10, -5], [8, -4], [18, 0], [8, 4], [-10, 5]], "#ff7a1f"); shapeOf(ctx, [[-10, 0], [-18, -5], [-14, 0], [-18, 5]], "#3fbf4a"); dot(ctx, 12, 0, 2.2, "#ffe36b");
    ctx.restore();
  } else if (b.kind === "bunker") { // 철갑 당근 미사일 (박히면 깜빡임)
    const bl = b.fuse != null && Math.floor(b.fuse * 24) % 2 === 0;
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.fang ?? ang);
    if (b.fuse == null) { ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.5; ctx.strokeStyle = "#ffb347"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(-56, 0); ctx.stroke(); ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1; }
    shapeOf(ctx, [[-12, -5.5], [10, -4.5], [26, 0], [10, 4.5], [-12, 5.5]], bl ? "#ff3a2a" : "#e8691a"); shapeOf(ctx, [[18, -2.4], [26, 0], [18, 2.4]], "#8b94a8");
    ctx.strokeStyle = "#8a3a0a"; ctx.lineWidth = 1.2; for (const xx of [-4, 4]) { ctx.beginPath(); ctx.moveTo(xx, -4); ctx.lineTo(xx + 1.5, 4); ctx.stroke(); }
    shapeOf(ctx, [[-12, 0], [-22, -6], [-17, 0], [-22, 6]], "#3fbf4a");
    ctx.restore();
  } else if (b.kind === "aegis") { // 미니 당근 유도 미사일
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(ang);
    shapeOf(ctx, [[-7, -3], [5, -2.6], [12, 0], [5, 2.6], [-7, 3]], "#ff8a1f"); shapeOf(ctx, [[-7, 0], [-13, -4], [-10, 0], [-13, 4]], "#3fbf4a"); dot(ctx, -9, 0, 1.6, "#ffe9a0");
    ctx.restore();
  } else if (b.kind === "phx") { // 거대한 푸른 불사조 화염 환영
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(ang); ctx.globalCompositeOperation = "lighter"; const fl = Math.sin(performance.now() / 70) * 6;
    for (const [sc, c, al] of [[1.15, "#00b8ff", 0.28], [1, "#00e5ff", 0.5], [0.62, "#ffffff", 0.7]]) {
      ctx.fillStyle = c; ctx.globalAlpha = al; ctx.beginPath(); ctx.moveTo(70 * sc, 0); ctx.quadraticCurveTo(30 * sc, -22 * sc, -10 * sc, -34 * sc);
      ctx.quadraticCurveTo(-30 * sc, -110 * sc - fl, -70 * sc, -118 * sc); ctx.quadraticCurveTo(-34 * sc, -62 * sc, -52 * sc, -14 * sc); ctx.lineTo(-120 * sc - fl, 0); ctx.lineTo(-52 * sc, 14 * sc);
      ctx.quadraticCurveTo(-34 * sc, 62 * sc, -70 * sc, 118 * sc); ctx.quadraticCurveTo(-30 * sc, 110 * sc + fl, -10 * sc, 34 * sc); ctx.quadraticCurveTo(30 * sc, 22 * sc, 70 * sc, 0); ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 0.9; dot(ctx, 52, 0, 6, "#ffffff");
    ctx.restore();
  } else if (b.kind === "magma" && b.mm) { // 검은 마그마 껍질 용암탄
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(ang); ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.5; ctx.strokeStyle = "#ff5a1f"; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(-40, 0); ctx.stroke();
    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1; dot(ctx, 0, 0, 10, "#ff6a1f"); dot(ctx, 0, 0, 9, "#0d0907"); dot(ctx, -1, -1, 6.5, "#241512");
    ctx.strokeStyle = "#ff7a1f"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-6, -3); ctx.lineTo(-1, 0); ctx.lineTo(-4, 5); ctx.moveTo(2, -6); ctx.lineTo(4, -1); ctx.lineTo(8, 1); ctx.stroke();
    ctx.restore();
  } else if (b.kind === "magma") { // 불타는 마그마 탄환
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(ang); ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.5; ctx.strokeStyle = "#ff7a1f"; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(-34, 0); ctx.stroke();
    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1; dot(ctx, 0, 0, 8, "#7a1d08"); dot(ctx, 0, 0, 6.2, "#ff6a1f"); dot(ctx, 1, 0, 3.2, "#ffe27a");
    ctx.restore();
  } else if (b.kind === "tbwave") { // 세라핌 블레이드 검기: n=초승달형 관통 검기, x=십자 충격파, h=횡 충격파
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(ang); const w = b.sw ?? 1; ctx.shadowColor = "#ff9a1f"; ctx.shadowBlur = 14; ctx.lineCap = "round";
    const lens = (L, W, phi) => { ctx.save(); ctx.rotate(phi); ctx.beginPath(); ctx.moveTo(-L, 0); ctx.quadraticCurveTo(0, -W, L, 0); ctx.quadraticCurveTo(0, W, -L, 0); ctx.closePath(); ctx.fillStyle = b.col; ctx.globalAlpha = 0.9; ctx.fill(); ctx.globalAlpha = 1; ctx.scale(0.8, 0.45); ctx.fillStyle = "#fff8e0"; ctx.fill(); ctx.restore(); };
    if (b.wk === "x") { lens(64 * w, 10, 0.78); lens(64 * w, 10, -0.78); }
    else if (b.wk === "h") { for (const [lw, c2] of [[14, "#ff8a1f"], [8, b.col], [3, "#fff8e0"]]) { ctx.strokeStyle = c2; ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(-70, 0, 82 * w, -0.95, 0.95); ctx.stroke(); } }
    else { for (const [lw, c2] of [[9, "#ff8a1f"], [5, b.col], [2, "#fff8e0"]]) { ctx.strokeStyle = c2; ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(-14 * w, 0, 30 * w, -0.95, 0.95); ctx.stroke(); } }
    ctx.restore();
  } else if (b.kind === "crescent" || b.kind === "dslash") { // 초승달 검기: 큰 바깥 원호 + 안쪽에서 파고드는 작은 원호
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(ang); const cc = b.col ?? "#ffd700", ds = b.kind === "dslash", gold = !ds && !/^#(4d|00)/i.test(cc);
    ctx.shadowColor = gold ? "#ffd700" : cc; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.arc(0, 0, 40, -1.25, 1.25); ctx.arc(-20, 0, 50.07, 0.8607, -0.8607, true); ctx.closePath();
    ctx.fillStyle = gold ? "#fff6c8" : ds ? "#f2c2ff" : "#e8f8ff"; ctx.fill(); ctx.strokeStyle = gold ? "#ffd700" : cc; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.shadowBlur = 0; ctx.globalAlpha = 0.9; ctx.strokeStyle = "#fff"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, 36, -0.9, 0.9); ctx.stroke();
    ctx.restore();
  } else if (b.kind === "laser") { // 블래스터 레이저: 흰 중심 + 붉은 네온 테두리
    ctx.save(); ctx.lineCap = "round"; ctx.shadowColor = b.col; ctx.shadowBlur = 8; ctx.strokeStyle = b.col; ctx.lineWidth = b.th ?? 4; ctx.beginPath(); ctx.moveTo(b.x - ux * 50, b.y - uy * 50); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.shadowBlur = 0; ctx.strokeStyle = "#fff"; ctx.lineWidth = (b.th ?? 4) * 0.4; ctx.stroke(); ctx.restore();
  } else if (b.kind === "bullet") { // 진짜 탄환: 황동 탄피 + 구리 탄두 + 예광
    ctx.globalAlpha = 0.5; ctx.strokeStyle = b.col; ctx.lineWidth = b.long ? 3.2 : 1.8; ctx.beginPath(); ctx.moveTo(b.x - ux * 3, b.y - uy * 3); { const TL = b.long ? 80 : 22, tl = b.ox !== undefined ? Math.min(TL, Math.hypot(b.x - b.ox, b.y - b.oy) + 3) : TL; ctx.lineTo(b.x - ux * tl, b.y - uy * tl); } ctx.stroke();
    ctx.globalAlpha = 1; ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(ang);
    ctx.fillStyle = "#e3b94e"; ctx.fillRect(-8, -2.5, 8, 5); ctx.fillStyle = "#b58a28"; ctx.fillRect(-8, -2.5, 1.6, 5); ctx.fillStyle = "#f6dc8a"; ctx.fillRect(-7, -2.5, 6, 1.2);
    ctx.fillStyle = "#c46a2b"; ctx.beginPath(); ctx.moveTo(0, -2.5); ctx.quadraticCurveTo(6.5, -2.4, 8, 0); ctx.quadraticCurveTo(6.5, 2.4, 0, 2.5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffd9a8"; ctx.fillRect(1.5, -1.8, 4, 0.9);
    ctx.restore();
  } else if (b.kind === "wave") {
    ctx.globalAlpha = 0.4; ctx.strokeStyle = b.col; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.arc(b.x - ux * 9, b.y - uy * 9, 17, ang - 1.1, ang + 1.1); ctx.stroke();
    ctx.globalAlpha = 1; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(b.x - ux * 9, b.y - uy * 9, 17, ang - 1.0, ang + 1.0); ctx.stroke();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(b.x - ux * 9, b.y - uy * 9, 17, ang - 0.9, ang + 0.9); ctx.stroke();
  } else {
    ctx.globalAlpha = 0.35; ctx.strokeStyle = b.col; ctx.lineWidth = b.r * 1.9;
    ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - ux * 16, b.y - uy * 16); ctx.stroke();
    ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.1; dot(ctx, b.x, b.y, b.r * 2.2, b.col); ctx.restore();
    ctx.globalAlpha = 0.28; dot(ctx, b.x, b.y, b.r + 2.5, b.col); ctx.globalAlpha = 1;
    dot(ctx, b.x, b.y, b.r + 1, b.col); dot(ctx, b.x, b.y, b.r * 0.5, "#fff");
  }
}

// ====================================================================================================
// 28. 시간정지 칼자국 표식 drawMarks
// (원본 App.jsx 6825~6830줄)
// ====================================================================================================
function drawMarks(ctx, s) { // 시간 정지 중 적 몸 위의 칼자국 잔상
  if (!(s.tstop > 0)) return;
  ctx.save(); ctx.lineCap = "round"; ctx.globalCompositeOperation = "lighter";
  for (const e of s.enemies) if (e.marks && e.hp > 0) for (const m of e.marks) { const L = e.r * 1.7; ctx.strokeStyle = m.c; ctx.globalAlpha = 0.85; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(e.x - Math.cos(m.a) * L, e.y - Math.sin(m.a) * L); ctx.lineTo(e.x + Math.cos(m.a) * L, e.y + Math.sin(m.a) * L); ctx.stroke(); }
  ctx.restore();
}

// ====================================================================================================
// 29. drawRun 발췌 A — 무기 월드 렌더링 (황금 사슬·뇌운·이지스 포드·지뢰)
// (원본 App.jsx 6856~6886줄)
// ====================================================================================================
function __drawRun_A(ctx, s, p) {
  if (s.chains && s.chains.length && s.wmyth && s.wmyth.bolt) { // 황금 전류 사슬
    ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.lineJoin = "round";
    for (const c of s.chains) { const dx = c.x2 - c.x1, dy = c.y2 - c.y1, l = Math.hypot(dx, dy) || 1, fa = Math.min(1, c.t / 0.5), pts = []; for (let i = 0; i <= 8; i++) { const o = i === 0 || i === 8 ? 0 : (Math.random() - 0.5) * 12; pts.push([c.x1 + dx * i / 8 - dy / l * o, c.y1 + dy * i / 8 + dx / l * o]); }
      for (const [lw, col, al] of [[5, "#ffd700", 0.35], [1.8, "#fff6c0", 0.95]]) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.globalAlpha = al * fa; ctx.beginPath(); pts.forEach(([x, y], i) => ctx[i ? "lineTo" : "moveTo"](x, y)); ctx.stroke(); } }
    ctx.restore();
  }
  if (s.dcloud && s.weapons.bolt >= 20 && s.wpick.bolt === "thunderCloud" && s.wmyth && s.wmyth.bolt) drawDipoleCloud(ctx, s.dcloud);
  if (s.weapons.bomb >= 20 && s.wpick.bomb === "bombAegis") drawAegisPods(ctx, s);
  for (const m of s.mines ?? []) { // 당근 소이 지뢰: 0.14초 바운스 착지 → 점멸 LED + 회전 점선 센서 링
    const age = m.t ?? 1, drop = age < 0.08 ? 1 - age / 0.08 : 0, yo = -14 * drop * drop, land = age >= 0.08 && age < 0.14 ? (age - 0.08) / 0.06 : age >= 0.14 ? 1 : 0;
    const sc = age < 0.08 ? 1.25 : age < 0.14 ? (land < 0.5 ? 1.25 - (0.37 * land) / 0.5 : 0.88 + 0.12 * ((land - 0.5) / 0.5)) : 1;
    const sm = !!m.sm, rr = sm ? 40 : 55;
    if (age >= 0.08) { // 센서 링: 얇은 회전 점선 (시계방향)
      ctx.save(); ctx.globalAlpha = Math.min(1, (age - 0.08) / 0.15); ctx.strokeStyle = sm ? "rgba(255,110,40,0.4)" : "rgba(255,75,75,0.35)"; ctx.lineWidth = 1.2; ctx.setLineDash([4, 6]); ctx.lineDashOffset = -s.t * 12; ctx.beginPath(); ctx.arc(m.x, m.y, rr, 0, 6.2832); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
    }
    if (age >= 0.08 && age < 0.22) { const u = (age - 0.08) / 0.14; ctx.save(); ctx.globalAlpha = 0.4 * (1 - u); ctx.strokeStyle = "rgba(255,180,120,1)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(m.x, m.y + 6, 4 + 12 * u, 0, 6.2832); ctx.stroke(); ctx.restore(); }
    const ledOn = m.ch ? Math.floor(age / 0.05) % 2 === 0 : (age % 0.5) < 0.25, ledC = m.ch ? "#FFEA00" : "#FF2A2A";
    if (sm) { // 스마트 지뢰: 붉은 플라즈마 코어, 추격 시 주황 추진기
      const hy = m.ch ? -Math.abs(Math.sin(m.t * 14)) * 7 : 0;
      ctx.save(); ctx.translate(m.x, m.y + hy + yo); ctx.scale(sc, sc);
      if (m.ch) { ctx.globalCompositeOperation = "lighter"; shapeOf(ctx, [[-3.5, 6], [0, 6 + 8 + Math.random() * 5], [3.5, 6]], "#ff9a1f"); ctx.globalCompositeOperation = "source-over"; }
      dot(ctx, 0, 0, 7.5, "#2a2f3a"); ctx.strokeStyle = "#ff3b2a"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(0, 0, 7.5, 0, 6.3); ctx.stroke();
      ctx.shadowColor = "#ff1e3c"; ctx.shadowBlur = 10; dot(ctx, 0, 0, 3.6 + 0.8 * Math.sin(s.t * 12 + m.x), "#ff2a3c"); ctx.shadowBlur = 0; dot(ctx, -1, -1, 1.2, "#ffd0d6");
      if (ledOn) { ctx.shadowColor = ledC; ctx.shadowBlur = 7; dot(ctx, 0, -9.5, 1.8, ledC); ctx.shadowBlur = 0; }
      ctx.restore(); continue;
    }
    ctx.save(); ctx.translate(m.x, m.y + yo); ctx.scale(sc, sc);
    ctx.shadowColor = "#ff1e3c"; ctx.shadowBlur = 8; shapeOf(ctx, [[0, 9], [-5.5, -5], [5.5, -5]], "#ff1e3c"); dot(ctx, -2.5, -7, 2.6, "#37c05a"); dot(ctx, 2.5, -7, 2.6, "#37c05a"); ctx.shadowBlur = 0;
    if (ledOn) { ctx.shadowColor = ledC; ctx.shadowBlur = 7; dot(ctx, 0, -1, 2, ledC); ctx.shadowBlur = 0; } else dot(ctx, 0, -1, 1.4, "#7a1a1a");
    ctx.restore();
  }
}

// ====================================================================================================
// 30. drawRun 발췌 B — 자기장·낙뢰 잔상·장판·인페르노 궤적
// (원본 App.jsx 6901~6943줄)
// ====================================================================================================
function __drawRun_B(ctx, s, p) {
  if (s.weapons.field) { // 슬로우 자기장: 그라데이션 돔 + 룬 고리 + 퍼지는 파동 + 떠다니는 빛
    const lv = s.weapons.field, q = mythField(s, P.field(lv, s.wpick.field)), col = q.weak ? (q.my ? "#ff3355" : "#b46bff") : q.frost ? "#dff6ff" : q.time ? "#ffd24a" : wcol("field", lv), R = q.R, T = s.t;
    ctx.save(); ctx.translate(p.x, p.y);
    const g = ctx.createRadialGradient(0, 0, R * 0.15, 0, 0, R); g.addColorStop(0, col + "00"); g.addColorStop(0.7, col + "14"); g.addColorStop(1, col + "42");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
    ctx.globalCompositeOperation = "lighter";
    const wv = (T * 0.45) % 1; ctx.globalAlpha = 0.28 * (1 - wv); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, R * (0.2 + 0.8 * wv), 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 0.75; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 0.35; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, R - 5, 0, Math.PI * 2); ctx.stroke();
    ctx.save(); ctx.rotate(T * 0.35); ctx.globalAlpha = 0.5; ctx.lineWidth = 1.4;
    for (let n = 0; n < 24; n++) { const a = (n / 24) * Math.PI * 2, l = n % 6 === 0 ? 9 : 4; ctx.beginPath(); ctx.moveTo(Math.cos(a) * (R - 5), Math.sin(a) * (R - 5)); ctx.lineTo(Math.cos(a) * (R - 5 - l), Math.sin(a) * (R - 5 - l)); ctx.stroke(); }
    ctx.restore();
    ctx.save(); ctx.rotate(-T * 0.6); ctx.globalAlpha = 0.5; ctx.lineWidth = 2; ctx.strokeStyle = "#ffffff";
    for (let n = 0; n < 3; n++) { const a0 = (n / 3) * Math.PI * 2; ctx.beginPath(); ctx.arc(0, 0, R * 0.72, a0, a0 + 0.7); ctx.stroke(); }
    if (q.weak && q.my) { ctx.strokeStyle = "#ffd24a"; ctx.globalAlpha = 0.5; ctx.lineWidth = 1.2; ctx.setLineDash([4, 6]); ctx.beginPath(); ctx.arc(0, 0, R * 0.5, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); } else { ctx.strokeStyle = col; ctx.globalAlpha = 0.4; ctx.setLineDash([2, 7]); ctx.beginPath(); ctx.arc(0, 0, R * 0.52, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); }
    ctx.restore();
    for (let n = 0; n < 9; n++) { const a = T * (0.5 + (n % 3) * 0.12) + n * 0.7, rr = R * (0.35 + 0.6 * ((n * 0.37 + T * 0.1) % 1)); ctx.globalAlpha = 0.5 + 0.4 * Math.sin(T * 4 + n); dot(ctx, Math.cos(a) * rr, Math.sin(a) * rr, 1.6, "#ffffff"); }
    if (q.weak) { // 보라색 전자기 표식
      ctx.strokeStyle = q.my ? "#ffd24a" : "#e2c2ff"; if (q.my) { ctx.globalAlpha = 0.5; ctx.lineWidth = 1.5; const sw = (T * 1.4) % 6.2832; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R, sw - 0.5, sw); ctx.closePath(); ctx.fillStyle = "rgba(255,51,85,0.25)"; ctx.fill(); ctx.stroke(); } ctx.lineWidth = 2; for (let n = 0; n < 6; n++) { const a = T * 0.8 + (n * Math.PI) / 3, cx = Math.cos(a) * R * 0.62, cy = Math.sin(a) * R * 0.62; ctx.globalAlpha = 0.55 + 0.3 * Math.sin(T * 5 + n); ctx.beginPath(); ctx.moveTo(cx - 6, cy - 6); ctx.lineTo(cx + 6, cy + 6); ctx.moveTo(cx + 6, cy - 6); ctx.lineTo(cx - 6, cy + 6); ctx.stroke(); }
      ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.ellipse(0, 0, R * 0.3, R * 0.17, T * 0.5, 0, 6.3); ctx.stroke(); dot(ctx, 0, 0, 3, "#fff");
    } else if (q.frost) { // 눈보라와 얼음 결정
      if (q.my) { ctx.strokeStyle = "#9be7ff"; ctx.lineWidth = 1.6; ctx.globalAlpha = 0.6; for (const [rr, rot] of [[R * 0.9, T * 0.2], [R * 0.55, -T * 0.3]]) { ctx.beginPath(); for (let k = 0; k <= 6; k++) { const a = rot + k * Math.PI / 3; ctx[k ? "lineTo" : "moveTo"](Math.cos(a) * rr, Math.sin(a) * rr); } ctx.stroke(); } for (let n = 0; n < 26; n++) { const sx = ((n * 53 + T * 70) % (R * 2)) - R, sy = ((n * 97 + T * 90) % (R * 2)) - R; if (sx * sx + sy * sy < R * R) { ctx.globalAlpha = 0.8; dot(ctx, sx, sy, 1.8, "#ffffff"); } } }
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.6; for (let n = 0; n < 7; n++) { const a = -T * 0.5 + (n * Math.PI * 2) / 7, cx = Math.cos(a) * R * 0.66, cy = Math.sin(a) * R * 0.66; ctx.globalAlpha = 0.7; ctx.save(); ctx.translate(cx, cy); ctx.rotate(T + n); for (let m = 0; m < 3; m++) { ctx.rotate(Math.PI / 3); ctx.beginPath(); ctx.moveTo(-7, 0); ctx.lineTo(7, 0); ctx.stroke(); } ctx.restore(); }
      for (let n = 0; n < 14; n++) { const sx = ((n * 53 + T * 40) % (R * 2)) - R, sy = ((n * 97 + T * 55) % (R * 2)) - R; if (sx * sx + sy * sy < R * R) { ctx.globalAlpha = 0.7; dot(ctx, sx, sy, 1.5, "#ffffff"); } }
    } else if (q.time) { // 황금 톱니바퀴 + 푸른 파동
      const gear = (r, teeth, rot, c) => { ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.beginPath(); for (let k = 0; k < teeth * 2; k++) { const a = rot + (k * Math.PI) / teeth, rr = k % 2 ? r * 0.88 : r * 1.06; ctx[k ? "lineTo" : "moveTo"](Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); ctx.stroke(); };
      ctx.globalAlpha = 0.6; gear(R * 0.55, 14, T * 0.6, "#ffd24a"); gear(R * 0.32, 9, -T * 0.9, "#ffe98a");
      if (q.my) { ctx.save(); ctx.rotate(T * 0.15); ctx.fillStyle = "#ffe98a"; ctx.font = "bold 12px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.globalAlpha = 0.85; ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"].forEach((tt, i) => { const a = i * Math.PI / 6 - Math.PI / 2; ctx.save(); ctx.translate(Math.cos(a) * R * 0.86, Math.sin(a) * R * 0.86); ctx.rotate(a + Math.PI / 2); ctx.fillText(tt, 0, 0); ctx.restore(); }); ctx.restore(); gear(R * 0.75, 20, -T * 0.4, "#4db8ff"); }
      ctx.strokeStyle = "#7fd0ff"; ctx.globalAlpha = 0.45; ctx.beginPath(); ctx.arc(0, 0, R * (0.25 + 0.7 * ((T * 0.7) % 1)), 0, 6.3); ctx.stroke();
      ctx.strokeStyle = "#ffd24a"; ctx.globalAlpha = 0.8; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(T * 2) * R * 0.26, Math.sin(T * 2) * R * 0.26); ctx.stroke();
    }
    ctx.restore();
  }
  for (const z of s.elec) { // 낙뢰 전기 잔상 (2초)
    const k = Math.min(1, z.t / 0.5), fl = 0.6 + 0.4 * Math.sin(s.t * 40 + z.x);
    ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.16 * k; dot(ctx, z.x, z.y, z.r, "#7fdcff");
    ctx.globalAlpha = 0.6 * k * fl; ctx.strokeStyle = "#bff3ff"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2); ctx.stroke();
    const sd = Math.floor(s.t * 14);
    for (let n = 0; n < 5; n++) { const a = n * 1.256 + hash(sd, n) * 1.2, r1 = z.r * (0.55 + hash(n, sd) * 0.45); ctx.beginPath(); ctx.moveTo(z.x, z.y); ctx.lineTo(z.x + Math.cos(a + 0.3) * r1 * 0.5, z.y + Math.sin(a + 0.3) * r1 * 0.5 + 3); ctx.lineTo(z.x + Math.cos(a) * r1, z.y + Math.sin(a) * r1); ctx.stroke(); }
    ctx.globalAlpha = k; dot(ctx, z.x, z.y, 3, "#fff"); ctx.restore();
  }
  for (const z of s.zones) drawZone(ctx, z, s.t);
  if (s.itrail && s.itrail.length) drawITrail(ctx, s);
}

// ====================================================================================================
// 31. drawRun 발췌 C — 투사체·약화/불씨 표식·벌·드론·궁극기·톱날 체인·카르마 뒷면·표식
// (원본 App.jsx 6987~7067줄)
// ====================================================================================================
function __drawRun_C(ctx, s, p) {
  for (const b of s.shots) drawProjectile(ctx, b);
  for (const e of s.enemies) if (e.weakT > s.t && e.hp > 0) { ctx.save(); ctx.strokeStyle = "#ff3355"; ctx.lineWidth = 1.6; ctx.globalAlpha = 0.9; const rr = e.r + 3; ctx.beginPath(); ctx.arc(e.x, e.y, rr, 0, 6.3); ctx.moveTo(e.x - rr - 4, e.y); ctx.lineTo(e.x - rr + 4, e.y); ctx.moveTo(e.x + rr - 4, e.y); ctx.lineTo(e.x + rr + 4, e.y); ctx.moveTo(e.x, e.y - rr - 4); ctx.lineTo(e.x, e.y - rr + 4); ctx.moveTo(e.x, e.y + rr - 4); ctx.lineTo(e.x, e.y + rr + 4); ctx.stroke(); dot(ctx, e.x, e.y, 2, "#ffd24a"); ctx.restore(); }
  for (const e of s.enemies) if (e.ember > s.t && e.hp > 0) { ctx.save(); ctx.globalCompositeOperation = "lighter"; const pu = 0.6 + 0.4 * Math.sin(s.t * 24); ctx.globalAlpha = 0.8; dot(ctx, e.x, e.y - e.r * 0.2, 6 + 3 * pu, "#ffb020"); ctx.globalAlpha = 0.9; dot(ctx, e.x, e.y - e.r * 0.2, 3, "#fff3b0"); ctx.strokeStyle = "#ffd24a"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 4 + 3 * pu, 0, 6.3); ctx.stroke(); ctx.restore(); }
  for (const b of s.bees) {
    if (b.dead > 0) continue;
    const wing = Math.sin(s.t * 60 + b.a) * 0.5 + 0.5;
    const bq = P.bee(s.weapons.bee ?? 1, s.wpick.bee), body = bq.acid ? "#9dff3a" : bq.blast ? "#e8452c" : bq.horn ? "#262626" : "#ffd43b", stripe = bq.acid ? "#1d5a10" : bq.blast ? "#4a0d05" : bq.horn ? "#ffcf3a" : "#2a1a14", bs = bq.blast ? 1.6 : bq.horn ? 1.2 : 1;
    ctx.save(); ctx.translate(b.x, b.y); ctx.scale(bs, bs); ctx.translate(-b.x, -b.y);
    if (bq.acid || bq.blast) { ctx.globalAlpha = 0.35 + 0.2 * Math.sin(s.t * 12); dot(ctx, b.x, b.y, 9, bq.acid ? "#9dff3a" : "#ff6a2a"); }
    ctx.globalAlpha = 0.7; oval(ctx, b.x - 3, b.y - 5, 4, 2.2 + wing * 2, "#e6f6ff", -0.4); oval(ctx, b.x + 3, b.y - 5, 4, 2.2 + wing * 2, "#e6f6ff", 0.4); ctx.globalAlpha = 1;
    oval(ctx, b.x, b.y, 6, 4.2, body); ctx.fillStyle = stripe; ctx.fillRect(b.x - 2.5, b.y - 3.6, 1.8, 7.2); ctx.fillRect(b.x + 1, b.y - 3.6, 1.8, 7.2); dot(ctx, b.x + 5, b.y - 0.5, 1.2, bq.horn ? "#ff3b3b" : "#2a1a14");
    if (bq.horn) shapeOf(ctx, [[b.x - 6, b.y - 1], [b.x - 11, b.y], [b.x - 6, b.y + 1]], "#ffcf3a");
    ctx.restore();
  }
  { const dq = s.weapons.drone ? P.drone(s.weapons.drone, s.wpick.drone) : null;
    (s.drones ?? []).forEach((b) => { if (!dq || (s.dult && s.dult.t > 0 && s.dult.k === "I") || (b.k !== "O" && !(s.dult && s.dult.k === "I"))) return; const fa = b.face ?? 0;
      if (dq.aegis) { ctx.save(); const ph = 0.5 - 0.5 * Math.cos((s.t / 3) * 6.2832 + b.a * 0.3), rdy = !(b.ac > 0); // 3초 주기 점멸 / 쿨타임 중 테두리 알파 0.1
        const dg = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, 50); dg.addColorStop(0, "rgba(0,176,255,0.03)"); dg.addColorStop(1, "rgba(79,195,247,0.28)"); ctx.globalAlpha = 0.3 + 0.7 * ph; ctx.fillStyle = dg; ctx.beginPath(); ctx.arc(b.x, b.y, 50, 0, 6.2832); ctx.fill();
        ctx.globalAlpha = rdy ? 0.35 : 0.1; ctx.strokeStyle = "#4FC3F7"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(b.x, b.y, 50, 0, 6.2832); ctx.stroke(); ctx.restore(); }
      if (dq.prism && b.on) { // 가변 두께 레이저: 1.5px 조준선 → 0.25초 최대(글로우 10 + 코어 3) → 1.0~1.2초 다시 1.5px
        const tt = b.lt, ca = Math.cos(fa), sa = Math.sin(fa), ez = (x) => x * x * (3 - 2 * x), up = ez(Math.min(1, tt / 0.25)), dn = tt > 1 ? ez((tt - 1) / 0.2) : 0, wv = up * (1 - dn);
        const gw = (1.5 + 8.5 * wv) * 0.8, cw = (1.2 + 1.8 * wv) * 0.8, al = 0.4 + 0.6 * wv, LEN = 1000; ctx.save(); ctx.lineCap = "round";
        ctx.shadowColor = "#FF1493"; ctx.shadowBlur = 12; ctx.strokeStyle = "#FF007F"; ctx.lineWidth = gw; ctx.globalAlpha = al * 0.9; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x + ca * LEN, b.y + sa * LEN); ctx.stroke(); ctx.shadowBlur = 0;
        ctx.strokeStyle = "#FFF0F7"; ctx.lineWidth = cw; ctx.globalAlpha = Math.min(1, al + 0.1); ctx.stroke();
        const sd = Math.floor(s.t / 0.11) + (b.a * 7 | 0), rn = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
        if (((s.t / 0.11) % 1) < 0.65 && wv > 0.3) { ctx.strokeStyle = "rgba(255,130,195,0.35)"; ctx.lineWidth = 1; for (let sg = 0; sg < 2; sg++) { ctx.beginPath(); ctx.moveTo(b.x + ca * 14, b.y + sa * 14); for (let d = 14; d < 340; d += 20) { const off = (rn(sd * 13 + d + sg * 7) - 0.5) * 2 * (gw * 0.5 + 5); ctx.lineTo(b.x + ca * d - sa * off, b.y + sa * d + ca * off); } ctx.stroke(); } }
        const pu = 5.5 + 1.5 * Math.sin(s.t * 26 + b.a); ctx.globalAlpha = 0.9; dot(ctx, b.x + ca * 9, b.y + sa * 9, pu, "#FF69B4"); ctx.globalAlpha = 1; dot(ctx, b.x + ca * 9, b.y + sa * 9, pu * 0.45, "#FFFFFF"); ctx.restore(); }
      if ((dq.inferno || (s.dult && s.dult.k === "I")) && b.fp) { // 플라즈마 화염 방사: 핑크-화이트 코어 → 네온 핑크 → 마젠타-오렌지 소멸 + 불티
        ctx.save();
        const S = EMB_SET();
        for (const f of b.fp) { const lf = f.l / f.L;
          if (f.e) { ctx.globalAlpha = (1 - lf) * 0.95; const r = 2 + f.c * 1.8; if (S[0]) ctx.drawImage(S[f.c < 0.5 ? 0 : 1], f.x - r, f.y - r, r * 2, r * 2); continue; }
          const tr = Math.min(1, Math.hypot(f.x - f.ox, f.y - f.oy) / 130), fl = 0.8 + 0.2 * Math.sin(f.w + f.l * 30);
          if (!S[0]) continue;
          if (tr < 0.2) { ctx.globalAlpha = 0.9 * fl; ctx.drawImage(S[0], f.x - 5, f.y - 5, 10, 10); }
          else if (tr < 0.85) { const m = (tr - 0.2) / 0.65, r = 6 + 5 * m; ctx.globalAlpha = (0.7 - 0.3 * m) * fl; ctx.drawImage(S[m < 0.3 ? 0 : m < 0.7 ? 2 : 1], f.x - r, f.y - r, r * 2, r * 2); }
          else { const m = (tr - 0.85) / 0.15, r = 11 - 3 * m; ctx.globalAlpha = 0.7 * (1 - m) * fl; ctx.drawImage(S[1], f.x - r, f.y - r, r * 2, r * 2); } }
        ctx.restore(); }
    }); }
  if (s.drones && s.drones.length && dq0inf(s)) for (const e of s.enemies) if (e.burn > 0 && (e.burnSrc === "drone" || e.burnSrc === "ult") && e.hp > 0) { ctx.save(); for (let k2 = 0; k2 < 3; k2++) { const ph = (s.t * 1.6 + k2 / 3 + e.x * 0.01) % 1; ctx.globalAlpha = (1 - ph) * 0.9; dot(ctx, e.x + Math.sin(ph * 9 + k2 * 2) * e.r * 0.6, e.y - ph * (e.r + 14), 1.4 + (1 - ph) * 1.2, k2 % 2 ? "#FF8A1F" : "#FF69B4"); } ctx.restore(); }
  { ctx.save(); ctx.lineCap = "round"; ctx.strokeStyle = "#FF8AC8"; ctx.lineWidth = 1.2; for (const e of s.enemies) if (e.shockT > s.t && e.hp > 0) { ctx.globalAlpha = 0.5 + 0.5 * Math.random(); for (let k2 = 0; k2 < 3; k2++) { const an = Math.random() * 6.2832, r0 = e.r * (0.7 + Math.random() * 0.5), r1 = r0 + 4 + Math.random() * 6; ctx.beginPath(); ctx.moveTo(e.x + Math.cos(an) * r0, e.y + Math.sin(an) * r0); ctx.lineTo(e.x + Math.cos(an + 0.35) * (r0 + r1) / 2, e.y + Math.sin(an + 0.35) * (r0 + r1) / 2); ctx.lineTo(e.x + Math.cos(an + 0.1) * r1, e.y + Math.sin(an + 0.1) * r1); ctx.stroke(); } } ctx.restore(); }
  if (s.dult && s.dult.t > 0) drawDult(ctx, s);
  if (s.rult) drawRult(ctx, s);
  (s.drones ?? []).forEach((b, i) => { if (b.dead > 0 || b.hide) return; if (s.rult && s.rult.t > 0.15) return; drawDrone(ctx, b, s.t, i, s); });
  for (const b of s.foeShots) { // 크기는 그대로, 흰 테두리와 맥동하는 밝은 심으로 더 잘 보이게
    if (b.shape) { drawFoeShape(ctx, b, s.t); continue; }
    const pu = 0.5 + 0.5 * Math.sin(s.t * 14 + b.x * 0.1);
    circle(b.x, b.y, b.big ? 12 : 9, "#12000a"); if (b.big) circle(b.x, b.y, 10, "#ffffff"); circle(b.x, b.y, 7, "#ffffff"); circle(b.x, b.y, 5.8, "#2a0008"); circle(b.x, b.y, 4.8, b.col ?? "#ff2f55");
    ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.3 + 0.3 * pu; circle(b.x, b.y, 4.8, "#ff9aa8"); ctx.restore(); circle(b.x, b.y, 2.2, "#fff");
  }
  for (const h of s.hz ?? []) if (h.kind === "ink") drawHz(ctx, h, s.t);
  for (const w of s.waves ?? []) { ctx.save(); ctx.strokeStyle = w.col ?? "#FF4500"; ctx.lineWidth = 3; ctx.shadowColor = w.col ?? "#FF4500"; ctx.shadowBlur = 8; ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, 6.2832); ctx.stroke(); ctx.restore(); }
  if (s.weapons.blade) {
    const lv = s.weapons.blade, tr = tier(lv);
    for (const d of s.sawDraw) {
      const sc = d.big, x = d.x, y = d.y;
      if (d.orb) { // 실제 톱날이 남기는 모션 블러: 지나온 자리에 점점 옅어지는 톱날 잔상
        const stp = 0.15;
        for (let g = 5; g >= 1; g--) {
          const ga = d.a - (d.dir ?? 1) * g * stp, gx = p.x + Math.cos(ga) * d.R, gy = p.y + Math.sin(ga) * d.R;
          ctx.globalAlpha = 0.42 * (1 - (g - 1) / 5.5); ctx.fillStyle = d.col; ctx.beginPath();
          for (let k = 0; k < 12; k++) { const r = (k % 2 ? 6 : 11 + tr) * sc * (1 - g * 0.05), q2 = s.spin * 4 - g * 0.5 + (Math.PI * k) / 6; ctx[k ? "lineTo" : "moveTo"](gx + Math.cos(q2) * r, gy + Math.sin(q2) * r); }
          ctx.closePath(); ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      if (lv >= 20) { ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.16; dot(ctx, x, y, 12.5 * sc, d.col); ctx.restore(); }
      if (d.stay) { ctx.globalAlpha = 0.18; dot(ctx, x, y, 60, d.col); ctx.globalAlpha = 1; }
      if (d.chain && !d.orb) { ctx.globalAlpha = 0.4; ctx.strokeStyle = d.col; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(x, y); ctx.stroke(); ctx.globalAlpha = 1; }
      ctx.fillStyle = d.col; ctx.strokeStyle = "#46507a"; ctx.lineWidth = 1.5; ctx.beginPath();
      for (let k = 0; k < 12; k++) { const r = (k % 2 ? 6 : 11 + tr) * sc, q2 = s.spin * (d.stay ? 9 : 4) + (Math.PI * k) / 6; ctx[k ? "lineTo" : "moveTo"](x + Math.cos(q2) * r, y + Math.sin(q2) * r); }
      ctx.closePath(); ctx.fill(); ctx.stroke(); dot(ctx, x, y, 3 * sc, "#46507a");
    }
  }
  if (s.sawLink && s.weapons.blade && s.sawDraw.length > 2) { // 플라즈마 체인 고리
    const D = s.sawDraw; ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.lineJoin = "round";
    for (const [lw, c, al] of [[6, "#00F0FF", 0.25], [2, "#00F0FF", 0.95], [0.8, "#ffffff", 0.9]]) { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.globalAlpha = al; ctx.beginPath(); D.forEach((d, i) => { if (i) ctx.lineTo(d.x, d.y); else ctx.moveTo(d.x, d.y); }); ctx.closePath(); ctx.stroke(); }
    ctx.restore();
  }
  if (s.karma) drawKarmaBack(ctx, s);
  drawMarks(ctx, s);
}

// ====================================================================================================
// 32. drawRun 발췌 D — 카르마 전면 + 궁극기 연출 (불바다·황금 전사·핵·성검 낙하 등)
// (원본 App.jsx 7069~7158줄)
// ====================================================================================================
function __drawRun_D(ctx, s, p) {
  if (s.karma) { drawKarmaFront(ctx, s); drawKarmaBlades(ctx, s); drawKarmaStorm(ctx, s); drawKarmaBow(ctx, s); }
  if (s.kinv > 0 && !(s.dult && (s.dult.k === "A" || s.dult.k === "I"))) { ctx.save(); ctx.globalAlpha = Math.min(1, s.kinv) * (0.55 + 0.2 * Math.sin(s.t * 12)); ctx.strokeStyle = "#ffd24a"; ctx.lineWidth = 3; ctx.shadowColor = "#ffd24a"; ctx.shadowBlur = 12; ctx.beginPath(); ctx.arc(p.x, p.y - 6, 27, 0, 6.3); ctx.stroke(); ctx.beginPath(); ctx.arc(p.x, p.y - 6, 32, s.t * 3, s.t * 3 + 2.2); ctx.stroke(); ctx.restore(); }
  if (p.inv > 0.9) { ctx.globalAlpha = 0.3 + 0.2 * Math.sin(s.t * 14); ctx.strokeStyle = "#ffe98a"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(p.x, p.y, 24, 0, Math.PI * 2); ctx.stroke(); ctx.fillStyle = "#fff6c4"; ctx.globalAlpha *= 0.4; ctx.fill(); ctx.globalAlpha = 1; }
  { // 궁극기 연출
    const u = s.ult;
    if (u.sea > 0) { // 불바다
      const fade = Math.min(1, u.sea / 0.6), z = s.zoom || 1, hw = 190 / z, hh = 280 / z;
      ctx.save(); ctx.globalAlpha = 0.28 * fade; ctx.fillStyle = "#ff5a1f"; ctx.fillRect(p.x - hw - 10, p.y - hh - 10, hw * 2 + 20, hh * 2 + 20);
      ctx.globalAlpha = 0.9 * fade;
      for (let gx = Math.floor((p.x - hw) / 34); gx <= Math.floor((p.x + hw) / 34); gx++) for (let gy = Math.floor((p.y - hh) / 30); gy <= Math.floor((p.y + hh) / 30); gy++) {
        const hs = hash(gx, gy); if (hs < 0.35) continue;
        const ph = s.t * 9 + hs * 20; drawFlame(ctx, gx * 34 + hs * 20, gy * 30 + hash(gy, gx) * 20, (14 + 18 * hs) * (0.7 + 0.3 * Math.sin(ph)), 7 + 4 * hs, Math.sin(ph * 0.7) * 4, FIRE);
      }
      ctx.restore();
    }
    if (u.gs > 0) { // 초대형 검 낙하 + 맵 전체 감전
      const el = 4 - u.gs, cx = s.gsAt.x, cy = s.gsAt.y, k = Math.min(1, el / 0.9), ease = k * k;
      const tipY = cy - (1 - ease) * 760, fade = el > 2.2 ? Math.max(0, 1 - (el - 2.2) / 0.8) : 1;
      if (el < 0.9) { ctx.globalAlpha = 0.25 + 0.3 * k; ctx.strokeStyle = "#ffd700"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(cx, cy, 60 * k + 10, 18 * k + 4, 0, 0, 6.3); ctx.stroke(); }
      ctx.save(); ctx.translate(cx, tipY); ctx.globalAlpha = fade; ctx.lineJoin = "round"; ctx.lineCap = "round"; // 빛의 성검: 폭 좁은 장검 + 황금 네온 기하 손잡이
      ctx.shadowColor = "#ffd700"; ctx.shadowBlur = 18;
      ctx.fillStyle = "#ffffff"; ctx.strokeStyle = "#ffd700"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(-8, -40); ctx.lineTo(-7, -320); ctx.lineTo(0, -338); ctx.lineTo(7, -320); ctx.lineTo(8, -40); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.shadowBlur = 0; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(0, -326); ctx.stroke();
      ctx.shadowBlur = 14; ctx.strokeStyle = "#ffd700"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-60, -346); ctx.lineTo(-22, -340); ctx.lineTo(0, -352); ctx.lineTo(22, -340); ctx.lineTo(60, -346); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-60, -346); ctx.lineTo(-52, -356); ctx.moveTo(60, -346); ctx.lineTo(52, -356); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -352); ctx.lineTo(0, -410); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -418); ctx.lineTo(7, -410); ctx.lineTo(0, -402); ctx.lineTo(-7, -410); ctx.closePath(); ctx.stroke();
      ctx.restore();
      if (el >= 0.9 && el < 2.6) { // 감전: 칼끝에서 사방으로 번개
        ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.lineJoin = "round";
        const fl = Math.max(0, 1 - (el - 0.9) / 1.7);
        if (el < 1.3) { ctx.globalAlpha = 0.55 * (1.3 - el) / 0.4; ctx.fillStyle = "#e6faff"; ctx.fillRect(cx - VW, cy - VH, VW * 2, VH * 2); }
        ctx.globalAlpha = 0.9 * fl; ctx.strokeStyle = "#cfefff"; ctx.lineWidth = 2.4;
        for (let n = 0; n < 9; n++) { let x = cx, y = cy - 6, a = Math.random() * 6.28; ctx.beginPath(); ctx.moveTo(x, y); for (let m = 0; m < 7; m++) { a += (Math.random() - 0.5) * 1.6; x += Math.cos(a) * 55; y += Math.sin(a) * 55; ctx.lineTo(x, y); } ctx.stroke(); }
        ctx.restore();
      }
    }
    if (u.nuke > 0) { // 낙하하는 핵폭탄
      const { x, y } = s.nukeAt, f = u.nuke / 1.4, by = y - f * 520;
      ctx.save(); ctx.globalAlpha = 0.25 + 0.2 * Math.sin(s.t * 20); ctx.strokeStyle = "#ff2d4a"; ctx.lineWidth = 3; ctx.setLineDash([8, 6]); ctx.beginPath(); ctx.arc(x, y, 330 * (1 - f * 0.5), 0, 6.3); ctx.stroke(); ctx.setLineDash([]);
      ctx.globalAlpha = 0.35; oval(ctx, x, y + 6, 26 * (1 - f * 0.6), 9 * (1 - f * 0.6), "#000"); ctx.globalAlpha = 1;
      ctx.translate(x, by); ctx.scale(1.5, 1.5);
      shapeOf(ctx, [[-9, -26], [9, -26], [11, 8], [0, 26], [-11, 8]], "#4a5568"); shapeOf(ctx, [[-9, -26], [-2, -26], [-3, 18], [-11, 8]], "#7b8798");
      shapeOf(ctx, [[-11, -26], [-20, -34], [-9, -20]], "#2f3947"); shapeOf(ctx, [[11, -26], [20, -34], [9, -20]], "#2f3947");
      ctx.fillStyle = "#ffd43b"; ctx.fillRect(-10, -6, 20, 5); ctx.fillStyle = "#222"; ctx.fillRect(-10, -3, 20, 2);
      ctx.restore();
    }
    if (u.axe > 0) { // 황금 레이피어 난무: 사정거리 안내 링
      ctx.save(); ctx.translate(p.x, p.y); ctx.globalAlpha = 0.22 + 0.08 * Math.sin(s.t * 12); ctx.strokeStyle = "#ffd24a"; ctx.lineWidth = 1.5; ctx.setLineDash([6, 8]); ctx.beginPath(); ctx.arc(0, 0, 215, 0, 6.3); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
    }
    if (u.karma > 0 && s.kd) { // 카르마 초월 궁극기 장악 연출
      const kd = s.kd, fade = Math.min(1, u.karma / 0.6, kd.el / 0.2);
      ctx.save();
      if (kd.type === 1) { // 별빛 + 황금 시계 톱니 마법진 (시간 정지)
        for (let i = 0; i < 70; i++) { ctx.globalAlpha = (0.3 + 0.5 * hash(i, Math.floor(s.t * 3) % 5)) * fade; dot(ctx, p.x + (hash(i, 1) - 0.5) * 520, p.y + (hash(i, 2) - 0.5) * 780, 1.2 + hash(i, 3) * 1.4, "#cfe6ff"); }
        ctx.translate(p.x, p.y); ctx.strokeStyle = "#ffd24a"; ctx.globalAlpha = 0.4 * fade; ctx.lineWidth = 2;
        for (const [R, dir, teeth] of [[190, 1, 24], [120, -1, 16]]) { ctx.save(); ctx.rotate(s.t * 0.7 * dir); ctx.beginPath(); for (let i = 0; i < teeth * 2; i++) { const a = (i * Math.PI) / teeth, r = i % 2 ? R - 10 : R + 4; ctx[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.stroke(); ctx.restore(); }
        ctx.beginPath(); ctx.arc(0, 0, 70, 0, 6.3); ctx.stroke(); for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6 + s.t * 0.3; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 62, Math.sin(a) * 62); ctx.lineTo(Math.cos(a) * 78, Math.sin(a) * 78); ctx.stroke(); }
      } else if (kd.type === 2) { // 개기일식: 검은 태양 + 황금 코로나
        ctx.fillStyle = `rgba(20,10,0,${0.35 * fade})`; ctx.fillRect(p.x - 400, p.y - 500, 800, 1000);
        const sx = kd.sx, sy = kd.sy, pul = 1 + 0.04 * Math.sin(s.t * 6);
        ctx.globalCompositeOperation = "lighter"; ctx.strokeStyle = "#ffd24a"; ctx.lineCap = "round";
        for (const [r, lw, al] of [[62, 10, 0.25], [58, 5, 0.6], [54, 2, 1]]) { ctx.globalAlpha = al * fade; ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(sx, sy, r * pul, 0, 6.3); ctx.stroke(); }
        for (let i = 0; i < 28; i++) { const a = (i * Math.PI * 2) / 28 + s.t * 0.4, l = 14 + 22 * hash(i, Math.floor(s.t * 5) % 4); ctx.globalAlpha = 0.6 * fade; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx + Math.cos(a) * 64, sy + Math.sin(a) * 64); ctx.lineTo(sx + Math.cos(a) * (64 + l), sy + Math.sin(a) * (64 + l)); ctx.stroke(); }
        ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = fade; dot(ctx, sx, sy, 52 * pul, "#000");
      }
      ctx.restore();
    }
    if (u.gun > 0) { // 양손 게틀링 (360° 회전)
      const a = s.gunA ?? 0;
      for (const side of [0, Math.PI]) {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(a + side);
        ctx.fillStyle = "#3b4252"; ctx.fillRect(8, -5, 22, 10); ctx.fillStyle = "#6b7488"; for (let n = -1; n <= 1; n++) ctx.fillRect(28, n * 3 - 1, 14, 2.4);
        ctx.fillStyle = "#ffb347"; ctx.fillRect(10, -7, 6, 3); ctx.restore();
      }
    }
    if (u.sage > 0) { // 신선 변신: 구름 + 후광
      ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.35 + 0.15 * Math.sin(s.t * 8); dot(ctx, p.x, p.y - 4, 34, "#ffe96b"); ctx.globalAlpha = 0.9; ctx.strokeStyle = "#fff6c8"; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(p.x, p.y - 26, 14, 0, 6.3); ctx.stroke();
      ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 0.95;
      for (const [dx, r] of [[-12, 9], [0, 12], [12, 9], [-5, 7], [6, 7]]) dot(ctx, p.x + dx, p.y + 18 + Math.sin(s.t * 5 + dx) * 1.5, r, "#ffffff"); ctx.restore();
    }
    if (s.thrown) { // 던져진 스톰브레이커
      const th = s.thrown;
      ctx.save(); ctx.translate(th.x, th.y);
      if (th.st === "stay") { ctx.globalAlpha = 0.3; dot(ctx, 0, 0, 86, "#9be7ff"); ctx.globalAlpha = 0.9; ctx.strokeStyle = "#e6faff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 86, 0, 6.3); ctx.stroke(); }
      ctx.rotate(th.ang); ctx.globalAlpha = 1; drawAxe(ctx, 62, "#9be7ff"); ctx.rotate(Math.PI); drawAxe(ctx, 62, "#9be7ff"); ctx.restore();
    }
  }
}

// ====================================================================================================
// 33. drawRun 발췌 E — 무기·궁극기 이펙트 루프 s.fx (참격·타격·폭발·번개·pixelfx 'tbarc' 연동 포함) + 파티클
// (원본 App.jsx 7159~7565줄)
// ====================================================================================================
function __drawRun_E(ctx, s, p) {
  for (const f of s.fx) {
    const fsc = FXSC.has(f.kind); if (fsc) { const fs = f.big ? (f.bw ?? 1.7) : 0.75; ctx.save(); ctx.translate(f.x, f.y); ctx.scale(fs, fs); ctx.translate(-f.x, -f.y); }
    const k = f.t / f.life; ctx.globalAlpha = Math.min(1, k); ctx.lineCap = "round"; ctx.lineJoin = "round";
    if (f.kind === "dpix") { // 소거되는 적 탄환: 핑크·화이트 정사각형 픽셀 파편
      const u = 1 - k; ctx.globalAlpha = k; for (let q = 0; q < 6; q++) { const an = q * 1.047 + f.x * 0.13, r = 4 + u * 20; ctx.fillStyle = q % 2 ? "#FF1493" : "#FFFFFF"; ctx.fillRect(Math.round(f.x + Math.cos(an) * r - 1.5), Math.round(f.y + Math.sin(an) * r - 1.5), 3, 3); }
    } else if (f.kind === "dcross") { // 노즐 십자 빛 갈래 섬광
      ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = k; ctx.strokeStyle = "#FFF0F8"; ctx.lineWidth = 1.2; ctx.lineCap = "round"; const L = 4 + 5 * k; ctx.beginPath(); ctx.moveTo(f.x - L, f.y); ctx.lineTo(f.x + L, f.y); ctx.moveTo(f.x, f.y - L); ctx.lineTo(f.x, f.y + L); ctx.stroke(); ctx.globalCompositeOperation = "source-over";
    } else if (f.kind === "rblast") { // 파스텔 핑크·화이트 방사 섬광 + 빛 갈래 + 스파크 선분 + 픽셀 파편 (단색 원 없음)
      const u = 1 - k, e1 = 1 - (1 - u) * (1 - u), R0 = f.r * (0.35 + 0.65 * e1); ctx.save(); ctx.globalCompositeOperation = "lighter";
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, R0); g.addColorStop(0, `rgba(255,240,246,${(0.9 * k).toFixed(3)})`); g.addColorStop(0.45, `rgba(255,179,217,${(0.45 * k).toFixed(3)})`); g.addColorStop(1, "rgba(255,133,192,0)"); ctx.fillStyle = g; ctx.fillRect(f.x - R0, f.y - R0, R0 * 2, R0 * 2);
      const rn = (n) => { const v = Math.sin((f.sd + n) * 12.9898) * 43758.5453; return v - Math.floor(v); };
      ctx.globalAlpha = k; for (let q = 0; q < 10; q++) { const an = q * 0.6283 + rn(q) * 0.3, L = R0 * (0.7 + 0.5 * rn(q + 9)), w = 0.1; ctx.fillStyle = q % 2 ? "rgba(255,214,234,0.85)" : "rgba(255,255,255,0.9)"; ctx.beginPath(); ctx.moveTo(f.x + Math.cos(an) * 6, f.y + Math.sin(an) * 6); ctx.lineTo(f.x + Math.cos(an - w) * L * 0.3, f.y + Math.sin(an - w) * L * 0.3); ctx.lineTo(f.x + Math.cos(an) * L, f.y + Math.sin(an) * L); ctx.lineTo(f.x + Math.cos(an + w) * L * 0.3, f.y + Math.sin(an + w) * L * 0.3); ctx.closePath(); ctx.fill(); }
      ctx.strokeStyle = "#FFD6EA"; ctx.lineWidth = 1.3; ctx.lineCap = "round"; for (let q = 0; q < 14; q++) { const an = rn(q + 20) * 6.2832, r0 = R0 * (0.5 + 0.4 * rn(q + 30)), r1 = r0 + 8 + 14 * k; ctx.beginPath(); ctx.moveTo(f.x + Math.cos(an) * r0, f.y + Math.sin(an) * r0); ctx.lineTo(f.x + Math.cos(an) * r1, f.y + Math.sin(an) * r1); ctx.stroke(); }
      ctx.restore(); ctx.globalAlpha = k; for (let q = 0; q < 14; q++) { const an = rn(q + 40) * 6.2832, r = R0 * (0.3 + 0.8 * rn(q + 50)) * (0.6 + 0.4 * u); ctx.fillStyle = q % 3 === 0 ? "#FFFFFF" : q % 3 === 1 ? "#FF85C2" : "#FF1493"; ctx.fillRect(Math.round(f.x + Math.cos(an) * r - 1.5), Math.round(f.y + Math.sin(an) * r - 1.5), 3, 3); }
    } else if (f.kind === "dgather") { // 복귀: 플레이어 곁으로 응집하는 정사각형 픽셀
      const u = 1 - k, ease = u * u; ctx.globalAlpha = k + 0.2; for (let q = 0; q < 36; q++) { const sd = Math.sin((f.sd + q) * 12.9898) * 43758.5453, an = (sd - Math.floor(sd)) * 6.2832, r = (36 + 28 * ((q * 0.37) % 1)) * (1 - ease); ctx.fillStyle = q % 3 === 0 ? "#FFFFFF" : q % 3 === 1 ? "#FF85C2" : "#FF1493"; ctx.fillRect(Math.round(f.x + Math.cos(an) * r - 2), Math.round(f.y + Math.sin(an) * r - 2), 4, 4); }
    } else if (f.kind === "dripple") { // 탄환 소거 방전 원
      const u = 1 - k; ctx.lineWidth = 1.6; ctx.strokeStyle = "#00FFFF"; ctx.globalAlpha = k; ctx.beginPath(); ctx.arc(f.x, f.y, 3 + 9 * u, 0, 6.2832); ctx.stroke(); ctx.strokeStyle = "#FF69B4"; ctx.beginPath(); ctx.arc(f.x, f.y, 2 + 6 * u, 0, 6.2832); ctx.stroke(); ctx.globalAlpha = k; dot(ctx, f.x, f.y, 2.2 * k + 0.5, "#ffffff");
    } else if (f.kind === "pflame") { // 플라즈마 화염 폭발: 경계 없는 그라데이션 섬광 + 불규칙 불꽃 다각형(어두운 음영 조각) + 유선형 스트릭 + 불티
      const AL = f.al ?? 1, u = 1 - k, R0 = f.r, rn = (n) => { const v = Math.sin((f.sd + n) * 12.9898) * 43758.5453; return v - Math.floor(v); }, ex = Math.min(1, u * 3.2), fade = Math.min(1, k * 1.6);
      ctx.save(); ctx.globalCompositeOperation = "source-over";
      for (let q = 0; q < 10; q++) { const a0 = (q / 10) * 6.2832 + rn(q) * 0.5, L = R0 * (0.55 + 0.45 * rn(q + 20)) * ex, w = 0.2 + 0.12 * rn(q + 30), dark = q % 2 === 1; // 어두운 음영 조각
        ctx.globalAlpha = AL * 0.85 * fade; ctx.fillStyle = dark ? (q % 4 === 1 ? "#B0005B" : "#5A007A") : "#FF85C2"; ctx.beginPath(); ctx.moveTo(f.x + Math.cos(a0 - w) * R0 * 0.12, f.y + Math.sin(a0 - w) * R0 * 0.12); ctx.lineTo(f.x + Math.cos(a0 - w * 0.2) * L * 0.62, f.y + Math.sin(a0 - w * 0.2) * L * 0.62); ctx.lineTo(f.x + Math.cos(a0) * L, f.y + Math.sin(a0) * L); ctx.lineTo(f.x + Math.cos(a0 + w * 0.3) * L * 0.6, f.y + Math.sin(a0 + w * 0.3) * L * 0.6); ctx.lineTo(f.x + Math.cos(a0 + w) * R0 * 0.12, f.y + Math.sin(a0 + w) * R0 * 0.12); ctx.closePath(); ctx.fill(); }
      for (let q = 0; q < 9; q++) { const a0 = rn(q + 50) * 6.2832, L = R0 * (0.35 + 0.4 * rn(q + 60)) * ex, w = 0.16 + 0.1 * rn(q + 70); // 밝은 핑크-화이트 갈래
        ctx.globalAlpha = AL * 0.9 * fade; ctx.fillStyle = q % 2 ? "#FFF0F7" : "#FF85C2"; ctx.beginPath(); ctx.moveTo(f.x + Math.cos(a0 - w) * 4, f.y + Math.sin(a0 - w) * 4); ctx.lineTo(f.x + Math.cos(a0) * L, f.y + Math.sin(a0) * L); ctx.lineTo(f.x + Math.cos(a0 + w) * 4, f.y + Math.sin(a0 + w) * 4); ctx.closePath(); ctx.fill(); }
      ctx.globalCompositeOperation = "lighter"; const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, R0 * (0.35 + 0.65 * ex)); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.3, "rgba(255,105,180,0.85)"); g.addColorStop(0.65, "rgba(255,20,147,0.5)"); g.addColorStop(1, "rgba(255,69,0,0)"); ctx.globalAlpha = AL * Math.min(1, k * 2.2); ctx.fillStyle = g; ctx.fillRect(f.x - R0, f.y - R0, R0 * 2, R0 * 2);
      ctx.lineCap = "round"; for (let q = 0; q < 8; q++) { const a0 = rn(q + 80) * 6.2832, r1 = R0 * (0.25 + 0.9 * u), len = 10 + 8 * rn(q + 90); ctx.globalAlpha = AL * k; ctx.strokeStyle = q % 2 ? "#FFFFFF" : "#FF69B4"; ctx.lineWidth = 1.5 + rn(q + 95); ctx.beginPath(); ctx.moveTo(f.x + Math.cos(a0) * r1, f.y + Math.sin(a0) * r1); ctx.lineTo(f.x + Math.cos(a0) * (r1 + len), f.y + Math.sin(a0) * (r1 + len)); ctx.stroke(); }
      ctx.globalCompositeOperation = "source-over"; for (let q = 0; q < 14; q++) { const a0 = rn(q + 100) * 6.2832, r1 = R0 * (0.2 + 0.85 * rn(q + 110)) * Math.sqrt(u), z = 2 + (q % 2); ctx.globalAlpha = AL * k; ctx.fillStyle = q % 2 ? "#FF9E5A" : "#FF69B4"; ctx.save(); ctx.translate(f.x + Math.cos(a0) * r1, f.y + Math.sin(a0) * r1 + u * 6); ctx.rotate(0.785 + q); ctx.fillRect(-z / 2, -z / 2, z, z); ctx.restore(); }
      ctx.restore();
    } else if (f.kind === "iboom") { // 인페르노 5.0초 피니시: 경계 없는 다층 방사형 섬광 + 비정형 화염 파편 + 열파 스트릭 + 불티
      const u = 1 - k, R0 = f.r, rn = (n) => { const v = Math.sin((f.sd + n) * 12.9898) * 43758.5453; return v - Math.floor(v); }, eo = 1 - (1 - Math.min(1, u * 1.15)) ** 3, fade = Math.min(1, k * 1.7);
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      { const R = R0 * (0.3 + 0.75 * eo), g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, R); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.25, "rgba(255,171,0,0.9)"); g.addColorStop(0.6, "rgba(255,20,147,0.55)"); g.addColorStop(1, "rgba(255,61,0,0)"); ctx.globalAlpha = Math.min(1, k * 2); ctx.fillStyle = g; ctx.fillRect(f.x - R, f.y - R, R * 2, R * 2); }
      { const R = R0 * 0.55 * Math.min(1, u * 4), g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, R + 1); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.5, "rgba(255,200,120,0.6)"); g.addColorStop(1, "rgba(255,61,0,0)"); ctx.globalAlpha = Math.max(0, 1 - u * 2.2); ctx.fillStyle = g; ctx.fillRect(f.x - R, f.y - R, R * 2, R * 2); }
      for (let q = 0; q < 26; q++) { const a0 = rn(q) * 6.2832, d = R0 * (0.08 + 0.9 * rn(q + 7)) * eo, cx = f.x + Math.cos(a0) * d, cy = f.y + Math.sin(a0) * d, sz = (8 + 20 * rn(q + 14)) * (0.5 + 0.5 * k), n = 5 + (q % 3), dark = q % 4 === 1; // 비정형 플라즈마 불꽃 덩어리
        ctx.globalCompositeOperation = dark ? "source-over" : "lighter"; ctx.globalAlpha = (dark ? 0.7 : 0.85) * fade; ctx.fillStyle = dark ? "#8A0F3A" : q % 3 === 0 ? "#FFE3C0" : q % 3 === 1 ? "#FF7A1A" : "#FF2A85"; ctx.beginPath();
        for (let i = 0; i < n; i++) { const aa = a0 + (i / n) * 6.2832 + rn(q * 9 + i) * 0.6, rr = sz * (0.35 + 0.9 * rn(q * 5 + i + 30)); ctx.lineTo(cx + Math.cos(aa) * rr, cy + Math.sin(aa) * rr * 0.8); } ctx.closePath(); ctx.fill(); }
      ctx.globalCompositeOperation = "lighter"; ctx.lineCap = "round";
      for (let q = 0; q < 24; q++) { const a0 = rn(q + 200) * 6.2832, r1 = R0 * (0.15 + 0.95 * eo * (0.5 + 0.5 * rn(q + 210))), len = 25 + 35 * rn(q + 220); ctx.globalAlpha = fade; ctx.strokeStyle = q % 2 ? "#FFB070" : "#FF5FA8"; ctx.lineWidth = 1.5 + 1.5 * rn(q + 230); ctx.beginPath(); ctx.moveTo(f.x + Math.cos(a0) * r1, f.y + Math.sin(a0) * r1); ctx.lineTo(f.x + Math.cos(a0) * (r1 + len), f.y + Math.sin(a0) * (r1 + len)); ctx.stroke(); }
      for (let q = 0; q < 44; q++) { const a0 = rn(q + 300) * 6.2832, d = R0 * (0.1 + 1.0 * rn(q + 310)) * Math.sqrt(eo), z = 1.5 + 1.5 * rn(q + 320); ctx.globalAlpha = fade; ctx.fillStyle = q % 2 ? "#FFD39A" : "#FF6FB0"; ctx.fillRect(f.x + Math.cos(a0) * d - z / 2, f.y + Math.sin(a0) * d - z / 2 + u * 14, z, z); }
      ctx.restore();
    } else if (f.kind === "mcboom") { // 마법진 대폭발: 팽창하며 사라지는 8각별 + 방사 섬광(경계 없는 그라데이션) + 빛 갈래
      const u = 1 - k, sc = 1 + 1.3 * u; ctx.save(); ctx.translate(f.x, f.y); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = k;
      { const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 230 * (0.4 + 0.9 * u)); g.addColorStop(0, "rgba(255,255,255,0.95)"); g.addColorStop(0.35, "rgba(0,229,255,0.55)"); g.addColorStop(0.7, "rgba(41,121,255,0.25)"); g.addColorStop(1, "rgba(41,121,255,0)"); ctx.fillStyle = g; ctx.globalAlpha = k * 0.9; ctx.fillRect(-300, -300, 600, 600); ctx.globalAlpha = k; }
      for (let q = 0; q < 16; q++) { const a0 = q / 16 * 6.2832 + f.ang, L = 230 * (0.6 + 1.0 * u) * (0.6 + 0.4 * ((q * 7) % 5) / 4); ctx.fillStyle = q % 2 ? "#FFFFFF" : "#80D8FF"; ctx.beginPath(); ctx.moveTo(Math.cos(a0 - 0.05) * 80 * u, Math.sin(a0 - 0.05) * 80 * u); ctx.lineTo(Math.cos(a0) * L, Math.sin(a0) * L); ctx.lineTo(Math.cos(a0 + 0.05) * 80 * u, Math.sin(a0 + 0.05) * 80 * u); ctx.closePath(); ctx.fill(); }
      ctx.shadowColor = "#00E5FF"; ctx.shadowBlur = 16; ctx.strokeStyle = "#00E5FF"; ctx.lineWidth = 5; ctx.beginPath(); for (const R of [210, 192]) { ctx.moveTo(R * sc, 0); ctx.arc(0, 0, R * sc, 0, 6.2832); } for (const o of [0, Math.PI / 4]) { for (let i = 0; i < 4; i++) { const a2 = f.ang + o + i * Math.PI / 2, x = Math.cos(a2) * 192 * sc, y = Math.sin(a2) * 192 * sc; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.closePath(); } ctx.stroke(); ctx.shadowBlur = 0; ctx.strokeStyle = "#FFFFFF"; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
    } else if (f.kind === "ishat") { // 얼음 파쇄: 날카로운 청백 삼각형/마름모 파편이 사방으로
      const u = 1 - k, rn2 = (n) => { const v = Math.sin((f.sd + n) * 12.9898) * 43758.5453; return v - Math.floor(v); }; ctx.save(); ctx.globalAlpha = k;
      for (let q = 0; q < 16; q++) { const a0 = rn2(q) * 6.2832, d = (20 + 90 * rn2(q + 30)) * u + f.r * 0.3, x = f.x + Math.cos(a0) * d, y = f.y + Math.sin(a0) * d + 40 * u * u, z = 3 + 5 * rn2(q + 60); ctx.fillStyle = q % 3 === 0 ? "#FFFFFF" : q % 3 === 1 ? "#80D8FF" : "#00E5FF"; ctx.save(); ctx.translate(x, y); ctx.rotate(rn2(q + 90) * 6.2832 + u * 4); ctx.beginPath(); if (q % 2) { ctx.moveTo(0, -z); ctx.lineTo(z * 0.5, 0); ctx.lineTo(0, z); ctx.lineTo(-z * 0.5, 0); } else { ctx.moveTo(-z, z * 0.6); ctx.lineTo(z, z * 0.3); ctx.lineTo(0, -z); } ctx.closePath(); ctx.fill(); ctx.restore(); } ctx.restore();
    } else if (f.kind === "gcur") { // 바닥 잔류 전류: 1.2초간 지직거리는 지그재그 전류선(#00E5FF/#FFFFFF), 서서히 소멸
      ctx.save(); ctx.translate(f.x, f.y); ctx.globalCompositeOperation = "lighter"; ctx.lineCap = "round"; ctx.lineJoin = "round";
      for (let q = 0; q < 22; q++) { let a0 = Math.random() * 6.2832, r0 = Math.random() * f.r * 0.9, x = Math.cos(a0) * r0, y = Math.sin(a0) * r0 * 0.5; const pts = [[x, y]]; for (let w = 0; w < 6; w++) { x += (Math.random() - 0.5) * 46; y += (Math.random() - 0.5) * 24; pts.push([x, y]); }
        for (const [col, lw, al] of [["#00E5FF", 2.5, 0.6], ["#FFFFFF", 1, 0.9]]) { ctx.globalAlpha = al * k * (Math.random() < 0.7 ? 1 : 0.3); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); pts.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.stroke(); } } ctx.restore();
    } else if (f.kind === "ddonut") { // 도넛형 핑크·오렌지 충격파 (불투명도 높임)
      const u = 1 - k, rr = f.r * (0.2 + 0.8 * Math.sqrt(u)); ctx.globalAlpha = 0.4 * k; ctx.fillStyle = "#FF6A3D"; ctx.beginPath(); ctx.arc(f.x, f.y, rr, 0, 6.2832); ctx.arc(f.x, f.y, rr * 0.55, 0, 6.2832, true); ctx.fill();
      ctx.lineWidth = 10 * k + 2; ctx.strokeStyle = "#FF8A1F"; ctx.globalAlpha = Math.min(1, 0.95 * k + 0.25); ctx.beginPath(); ctx.arc(f.x, f.y, rr, 0, 6.2832); ctx.stroke(); ctx.lineWidth = 5 * k + 1; ctx.strokeStyle = "#FF2FD0"; ctx.globalAlpha = Math.min(1, k + 0.2); ctx.beginPath(); ctx.arc(f.x, f.y, rr * 0.86, 0, 6.2832); ctx.stroke(); ctx.lineWidth = 1.5; ctx.strokeStyle = "#FFF1D6"; ctx.globalAlpha = k; ctx.beginPath(); ctx.arc(f.x, f.y, rr, 0, 6.2832); ctx.stroke();
    } else if (f.kind === "dwave") { // 탄막 소거 충격파: 반경 0→450, 두께 4→1 페이드
      const u = 1 - k, rr = f.r * (1 - (1 - u) ** 2); ctx.strokeStyle = "#FF69B4"; ctx.lineWidth = 4 - 3 * u; ctx.globalAlpha = Math.min(1, k * 1.2); ctx.beginPath(); ctx.arc(f.x, f.y, rr, 0, 6.2832); ctx.stroke();
    } else if (f.kind === "dmark") { // 낙하 예고 링
      ctx.strokeStyle = "rgba(255,51,153,0.4)"; ctx.fillStyle = "rgba(255,51,153,0.08)"; ctx.lineWidth = 1.5; const rr = f.r * (0.55 + 0.45 * (1 - k)); ctx.beginPath(); ctx.arc(f.x, f.y, rr, 0, 6.2832); ctx.fill(); ctx.stroke(); ctx.globalAlpha = 0.5; dot(ctx, f.x, f.y, 2, "#ff69b4");
      const u = 1 - k, hy = f.y - 320 * k; ctx.strokeStyle = "#ff2a85"; ctx.globalAlpha = 0.7; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(f.x, hy - 70); ctx.lineTo(f.x, hy); ctx.stroke(); ctx.strokeStyle = "#fff0f7"; ctx.lineWidth = 2.5; ctx.globalAlpha = 0.95; ctx.stroke(); ctx.globalAlpha = 1; dot(ctx, f.x, hy, 7, "#ff2a85"); dot(ctx, f.x, hy, 3.5, "#fff0f7"); void u;
    } else if (f.kind === "dblast") { // 착탄 폭발: 백색-핑크 → 마젠타-오렌지, 반경 85 팽창
      const u = 1 - k, rr = f.r * (0.25 + 0.75 * Math.min(1, u * 2.2)); ctx.save(); ctx.globalCompositeOperation = "lighter"; const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, rr); g.addColorStop(0, "rgba(255,240,247," + (0.9 * k).toFixed(3) + ")"); g.addColorStop(0.4, "rgba(255,42,133," + (0.55 * k).toFixed(3) + ")"); g.addColorStop(1, "rgba(255,85,0,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y, rr, 0, 6.2832); ctx.fill(); ctx.restore();
    } else if (f.kind === "ring" && f.lw) {
      const rr = f.r * (0.3 + 0.8 * (1 - k)); ctx.strokeStyle = f.color; ctx.lineWidth = f.lw; ctx.shadowColor = f.color; ctx.shadowBlur = 6; ctx.beginPath(); ctx.arc(f.x, f.y, rr, 0, Math.PI * 2); ctx.stroke(); ctx.shadowBlur = 0;
    } else if (f.kind === "tentacle") {
      const dx = f.x2 - f.x, dy = f.y2 - f.y, L = Math.hypot(dx, dy) || 1, u = 1 - k, ext = Math.min(1, u * 3), ang = Math.atan2(dy, dx), nx = -dy / L, ny = dx / L; ctx.lineCap = "round"; ctx.strokeStyle = "#7E22CE"; ctx.lineWidth = f.w * 0.6; ctx.beginPath(); for (let n = 0; n <= 16; n++) { const q = (n / 16) * ext, wv = Math.sin(q * 9 + u * 14) * 6 * (1 - q); ctx[n ? "lineTo" : "moveTo"](f.x + dx * q + nx * wv, f.y + dy * q + ny * wv); } ctx.stroke(); ctx.fillStyle = "#E9D5FF"; for (let n = 1; n < 12; n++) { const q = (n / 12) * ext; ctx.beginPath(); ctx.arc(f.x + dx * q + nx * f.w * 0.15, f.y + dy * q + ny * f.w * 0.15, 3, 0, 6.2832); ctx.fill(); }
    } else if (f.kind === "spike") {
      const u = 1 - k, h2 = 30 * Math.min(1, u * 4); ctx.fillStyle = "#7DD3FC"; ctx.strokeStyle = "#FFFFFF"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(f.x - 9, f.y + 6); ctx.lineTo(f.x - 2, f.y - h2); ctx.lineTo(f.x + 3, f.y - h2 * 0.5); ctx.lineTo(f.x + 9, f.y + 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (f.kind === "ring") {
      const rr = f.r * (1.1 - k * 0.6), c = f.color ?? "#ffcf4a";
      ctx.globalAlpha = Math.min(1, k) * 0.35; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(f.x, f.y, rr, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = Math.min(1, k); ctx.strokeStyle = c; ctx.lineWidth = 8; ctx.stroke();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(f.x, f.y, rr * 0.94, 0, Math.PI * 2); ctx.stroke();
    } else if (f.kind === "slash") {
      const L = f.len * (0.78 + 0.3 * (1 - k)), dx = Math.cos(f.a), dy = Math.sin(f.a), px = -dy, py = dx, hw = f.w * 0.26 * k + 1.2;
      const pt = (u, v) => [p.x + dx * u + px * v, p.y + dy * u + py * v];
      ctx.fillStyle = f.color; ctx.globalAlpha = 0.4 * k; ctx.beginPath();
      [pt(12, 0), pt(L * 0.45, hw * 1.6), pt(L, 0), pt(L * 0.45, -hw * 1.6)].forEach(([x, y], i) => ctx[i ? "lineTo" : "moveTo"](x, y)); ctx.closePath(); ctx.fill();
      const line = (w, c, al, from = 12) => { const [x1, y1] = pt(from, 0), [x2, y2] = pt(L, 0); ctx.globalAlpha = al * k; ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
      line(6 * k + 1.5, f.color, 0.95); line(2.4 * k + 0.8, "#fff", 1);
      if (f.tier >= 2) line(1.6, f.tier >= 3 ? "#ffd1ff" : "#cfe6ff", 0.8, L * 0.3);
    } else if (f.kind === "swing") { // 칼을 휘두르는 호 + 칼날
      const u = 1 - k, dir = f.flip ? -1 : 1, span = 2.0 * (f.sweep ?? 1), pr = Math.min(1, u * 1.7);
      const head = f.a + dir * (-span / 2 + span * pr), tail = f.a + dir * (-span / 2 + span * Math.max(0, pr - 0.6)), L = f.len;
      ctx.save(); ctx.translate(p.x, p.y);
      ctx.globalAlpha = 0.5 * k; ctx.fillStyle = f.color; ctx.beginPath(); ctx.arc(0, 0, L * 0.98, tail, head, dir < 0); ctx.arc(0, 0, L * 0.6, head, tail, dir > 0); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 0.9 * k; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, L * 0.98, tail, head, dir < 0); ctx.stroke();
      ctx.rotate(head); ctx.globalAlpha = Math.min(1, k * 1.6);
      if (f.axe) { ctx.save(); if (dir < 0) ctx.scale(1, -1); drawAxe(ctx, L, f.color); ctx.restore(); }
      else {
        shapeOf(ctx, [[10, -3], [L * 0.86, -4.5], [L + 5, 0], [L * 0.86, 4.5], [10, 3]], "#eef4ff");
        ctx.strokeStyle = f.color; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(L * 0.95, 0); ctx.stroke();
        ctx.fillStyle = "#ffd43b"; ctx.fillRect(7, -8, 4, 16); ctx.fillStyle = "#7a3b2a"; ctx.fillRect(-8, -2.5, 15, 5);
      }
      ctx.restore();
    } else if (f.kind === "tbarc") { // 세라핌 블레이드 베기 연출: pixelfx 브리지(window.__pixelfx)가 있으면 픽셀 참격, 없으면 금/주황 곡선 잔상
      const el0 = f.life - f.t, B = typeof window !== "undefined" ? window.__pixelfx : null, te = el0 - (f.hitT - f.strike), el = el0 - f.fs;
      if (B && f.pf) {
        if (te >= 0) { // 이펙트의 시각적 중심을 "플레이어 중심 + 공격 방향 × 사거리 0.45"(스핀은 플레이어 중심)에 맞춘다
          const fl = f.flip, ang = fl ? f.a + Math.PI : f.a, fxs = fl ? -1 : 1, cs = Math.cos(ang), sn = Math.sin(ang), k0 = f.sc ?? 1;
          const tx = p.x + Math.cos(f.a) * f.d, ty = p.y + Math.sin(f.a) * f.d, ox = f.cc[0] * k0, oy = f.cc[1] * k0;
          const X = tx - (ox * fxs * cs - oy * sn), Y = ty - (ox * fxs * sn + oy * cs);
          if (!f.h) f.h = B.spawn(f.pf, { x: X, y: Y, angle: ang, flip: fl, scale: k0, palette: f.pal, ...f.po });
          f.h.set({ x: X, y: Y }); f.h.advanceTo(te); ctx.save(); ctx.globalAlpha = 1; B.draw(ctx, f.h); ctx.restore();
        }
      } else if (el >= 0) {
        const uu = el / f.dur, sw = tbEase((uu - 0.12) / 0.32), fade = Math.max(0, 1 - Math.max(0, el - f.dur * 0.45) / (f.dur * 0.9)), c0 = { x: p.x, y: p.y }, ca = Math.cos(f.a), sa = Math.sin(f.a), rho = f.R * 0.93, wd = (f.k === 5 ? 0.5 : 1) * (0.8 + f.S * 0.5), A = f.a;
        if (sw > 0 && fade > 0) {
          ctx.save(); ctx.lineCap = "round"; ctx.shadowColor = "#ff9a1f"; ctx.shadowBlur = 12;
          const arc = (t0, t1, rr = rho) => { const sp = t1 - t0, n = 5; for (let g = 0; g < n; g++) { const ga = t0 + sp * (g / n), gb = t0 + sp * ((g + 1) / n); ctx.globalAlpha = fade * (0.15 + 0.85 * (g + 1) / n); for (const [lw, col2] of [[11 * wd, f.k === 5 ? "#d50000" : "#ff8a1f"], [6 * wd, f.color], [2.2 * wd, "#fff8e0"]]) { ctx.strokeStyle = col2; ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(c0.x, c0.y, rr, Math.min(ga, gb), Math.max(ga, gb)); ctx.stroke(); } } };
          if (f.k === 1) arc(A + 0.9, A + 0.9 - 1.8 * sw);
          else if (f.k === 2) arc(A - 0.9, A - 0.9 + 1.8 * sw);
          else if (f.k === 3) { arc(A - 1.0, A - 1.0 + 0.95 * sw); arc(A + 1.0, A + 1.0 - 0.95 * sw); }
          else if (f.k === 4) arc(A, A + Math.PI * 2 * sw);
          else if (f.k === 5) { arc(A - 0.8, A - 0.8 + 1.6 * sw); arc(A + 0.8, A + 0.8 - 1.6 * sw); }
          else { for (const [lw, col2] of [[12 * wd, "#ff8a1f"], [6 * wd, f.color], [2.4 * wd, "#fff8e0"]]) { ctx.globalAlpha = fade; ctx.strokeStyle = col2; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(c0.x + ca * 10, c0.y + sa * 10); ctx.lineTo(c0.x + ca * f.R * (0.35 + 0.65 * sw), c0.y + sa * f.R * (0.35 + 0.65 * sw)); ctx.stroke(); } }
          ctx.restore();
        }
      }
    } else if (f.kind === "stab") { // 검으로 찌르기
      const u = 1 - k, reach = f.len * (u < 0.3 ? Math.sin((u / 0.3) * Math.PI / 2) : 1 - ((u - 0.3) / 0.7) * 0.9), bl = f.len * 0.8, hx = Math.max(8, reach - bl);
      ctx.save(); ctx.translate(p.x + (f.ox || 0), p.y + (f.oy || 0)); ctx.rotate(f.a);
      for (const [sh, al] of [[-22, 0.12], [-11, 0.22]]) { ctx.globalAlpha = al * k; shapeOf(ctx, [[hx + 4 + sh, -4], [reach - 14 + sh, -4.5], [reach + sh, 0], [reach - 14 + sh, 4.5], [hx + 4 + sh, 4]], f.color); }
      ctx.globalAlpha = Math.min(1, k * 2);
      ctx.fillStyle = "#6b3f1f"; ctx.fillRect(hx - 12, -2.6, 13, 5.2); dot(ctx, hx - 13, 0, 3.4, "#c9a35a");
      if (f.tri) { // 황금 레이피어: 가는 금빛 칼날 + 컵 모양 가드
        shapeOf(ctx, [[hx + 6, -1.9], [reach - 6, -1.1], [reach + 3, 0], [reach - 6, 1.1], [hx + 6, 1.9]], "#ffe58a");
        shapeOf(ctx, [[hx + 6, 0], [reach - 6, 0], [reach + 3, 0], [reach - 6, 1.1], [hx + 6, 1.9]], "#e0a92a");
        ctx.strokeStyle = "#fff8d6"; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(hx + 8, -0.6); ctx.lineTo(reach - 2, -0.3); ctx.stroke();
        ctx.strokeStyle = "#d9a520"; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(hx + 4, 0, 7.5, -1.6, 1.6); ctx.stroke();
        ctx.strokeStyle = "#fff0a8"; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(hx + 4, 0, 7.5, -1.4, 1.4); ctx.stroke();
        ctx.fillStyle = "#f2c14e"; ctx.fillRect(hx + 1, -1.3, 5, 2.6); dot(ctx, hx - 1, 0, 3.6, "#ffd966"); dot(ctx, hx - 1, 0, 1.6, "#fff4c2");
        if (f.wind) { ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.lineCap = "round"; ctx.strokeStyle = "#00e5ff"; ctx.globalAlpha = 0.55 * k; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(hx, 0); ctx.lineTo(reach + 36, 0); ctx.stroke(); ctx.strokeStyle = "#e8ffff"; ctx.globalAlpha = 0.9 * k; ctx.lineWidth = 2; ctx.stroke(); ctx.restore(); }
        if (f.wind) { ctx.globalAlpha = 0.5 * k; ctx.strokeStyle = "#fff6cf"; ctx.lineWidth = 1.2; for (const n of [0.4, 0.65, 0.9]) for (const sg of [-1, 1]) { ctx.beginPath(); ctx.arc(reach * n - 14, sg * 3, 17, sg < 0 ? -1.1 : 0.4, sg < 0 ? -0.4 : 1.1); ctx.stroke(); } ctx.globalAlpha = 1; }
      } else {
      shapeOf(ctx, [[hx + 3, -4.2], [reach - 16, -5], [reach, 0], [reach - 16, 5], [hx + 3, 4.2]], "#eef4ff");
      shapeOf(ctx, [[hx + 3, 0], [reach - 16, 0], [reach, 0], [reach - 16, 5], [hx + 3, 4.2]], "#b9c6dc");
      ctx.strokeStyle = f.color; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(hx + 3, -4.2); ctx.lineTo(reach - 16, -5); ctx.lineTo(reach, 0); ctx.stroke();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(hx + 8, 0); ctx.lineTo(reach - 8, 0); ctx.stroke();
      ctx.fillStyle = "#ffd43b"; ctx.fillRect(hx, -9, 4.2, 18); dot(ctx, hx + 2, -9, 2.2, "#ffd43b"); dot(ctx, hx + 2, 9, 2.2, "#ffd43b");
      }
      if (u > 0.2 && u < 0.5) { ctx.globalAlpha = (0.5 - u) * 3; ctx.strokeStyle = f.color; ctx.lineWidth = 1.6; for (let n = 0; n < 6; n++) { const a = n * 1.05 + 0.3; ctx.beginPath(); ctx.moveTo(reach + Math.cos(a) * 5, Math.sin(a) * 5); ctx.lineTo(reach + Math.cos(a) * 15, Math.sin(a) * 15); ctx.stroke(); } }
      ctx.restore();
    } else if (f.kind === "spin") { // 도끼 360° 회전: 가는 호 잔상 + 불꽃
      const u = 1 - k, ang = f.a0 + u * f.turns * Math.PI * 2, L = f.len;
      ctx.save(); ctx.translate(p.x, p.y);
      for (let n = 0; n < 3; n++) { ctx.globalAlpha = (0.55 - n * 0.16) * Math.min(1, k * 2); ctx.strokeStyle = n ? f.color : "#fff"; ctx.lineWidth = 3 - n * 0.7; ctx.beginPath(); ctx.arc(0, 0, L * (1.0 - n * 0.08), ang - 0.9 + n * 0.25, ang - 0.08 * n); ctx.stroke(); }
      ctx.globalAlpha = Math.min(1, k * 3); ctx.save(); ctx.rotate(ang); drawAxe(ctx, L, f.color); ctx.restore();
      ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.7 * k; dot(ctx, Math.cos(ang - 0.15) * L * 1.0, Math.sin(ang - 0.15) * L * 1.0, 5, f.color);
      ctx.restore();
    } else if (f.kind === "missile") { // 초대형 전술 핵당근: 하늘에서 수직 낙하
      const px = f.x, py = f.y - 300 * k;
      ctx.globalAlpha = 0.16; ctx.strokeStyle = "#ff8a1f"; ctx.lineWidth = 2; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.arc(f.x, f.y, f.R, 0, 6.3); ctx.stroke(); ctx.setLineDash([]);
      drawNukeCarrot(ctx, px, py);
      if (s.parts.length < 260) s.parts.push({ x: px + (Math.random() - 0.5) * 12, y: py - 46, vx: 0, vy: 0, t: 0.5, life: 0.5, size: 5, color: "#ffb347" });
    } else if (f.kind === "cblast") { // 당근 미사일 폭발: 투명한 고리 + 당근 조각 + 잎
      const u = 1 - k, R = f.r;
      ctx.save(); ctx.translate(f.x, f.y);
      { const fb = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 0.75 * Math.min(1, u * 3) + 1); fb.addColorStop(0, "rgba(255,246,200,0.95)"); fb.addColorStop(0.45, "rgba(255,140,30,0.7)"); fb.addColorStop(1, "rgba(110,28,0,0)"); ctx.globalAlpha = Math.min(1, k * 1.7); ctx.fillStyle = fb; ctx.beginPath(); ctx.arc(0, 0, R * 0.75 * Math.min(1, u * 3) + 1, 0, 6.3); ctx.fill(); }
      ctx.globalAlpha = k * 0.7; ctx.strokeStyle = "#fff2c4"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, R * Math.min(1, u * 3.4) * 1.05, 0, 6.3); ctx.stroke();
      ctx.globalAlpha = k * 0.12; dot(ctx, 0, 0, R * Math.min(1, u * 3), "#ffd9a0");
      ctx.globalAlpha = k * 0.9; ctx.strokeStyle = "#ffb347"; ctx.lineWidth = 5 * k + 1; ctx.beginPath(); ctx.arc(0, 0, R * Math.min(1, u * 2.4), 0, 6.3); ctx.stroke();
      ctx.strokeStyle = "#fff6d0"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, 0, R * Math.min(1, u * 2.4) * 0.94, 0, 6.3); ctx.stroke();
      ctx.globalAlpha = k;
      for (let n = 0; n < 12; n++) {
        const a = f.seed + (n * Math.PI * 2) / 12, r0 = R * u * 0.5, r1 = R * (0.35 + u * 0.65);
        ctx.strokeStyle = n % 3 === 0 ? "#ffe36b" : "#ff9a3d"; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.stroke();
      }
      for (let n = 0; n < 9; n++) {
        const a = f.seed * 2 + n * 0.7, d = R * (0.2 + 0.8 * Math.sqrt(u)) * (0.6 + 0.4 * ((n * 37) % 10) / 10);
        ctx.save(); ctx.translate(Math.cos(a) * d, Math.sin(a) * d - Math.sin(u * Math.PI) * 14); ctx.rotate(u * 10 + n); shapeOf(ctx, [[-4, -3], [4, -3], [0, 6]], n % 3 ? "#ff8a1f" : "#3fbf4a"); ctx.restore();
      }
      ctx.restore();
    } else if (f.kind === "pods") { // 이지스 포드: 플레이어 양옆으로 펼쳐지는 로켓 포드
      const u = 1 - k, ex = Math.min(1, u * 4), P0 = s.p;
      ctx.save(); ctx.globalAlpha = Math.min(1, k * 2.2);
      for (const sd of [-1, 1]) { // 6연장 로켓 포드 (2열 x 3단 발사관)
        ctx.save(); ctx.translate(P0.x + sd * (12 + 18 * ex), P0.y - 8);
        ctx.fillStyle = "#4a5470"; ctx.fillRect(-8, -13, 16, 26); ctx.strokeStyle = "#232a3c"; ctx.lineWidth = 1.2; ctx.strokeRect(-8, -13, 16, 26);
        ctx.fillStyle = "#6b7694"; ctx.fillRect(-8, -13, 16, 3); ctx.fillStyle = "#ffb347"; ctx.fillRect(-8, 10, 16, 3);
        for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) { const tx0 = -4 + c * 8, ty0 = -7 + r * 7, fired = u > 0.12 + r * 0.04; dot(ctx, tx0, ty0, 3, "#10131e"); dot(ctx, tx0, ty0, 2.2, fired ? "#ff8a3d" : "#ffb347"); if (!fired) dot(ctx, tx0, ty0, 1, "#3fbf4a"); }
        ctx.restore();
      }
      ctx.restore();
    } else if (f.kind === "scorch") { // 폭발 후 그을음 + 잔불
      const R = f.r, al = Math.min(1, k * 2.5) * (f.faint ? 0.35 : 1), tt = s.t;
      ctx.save(); ctx.translate(f.x, f.y); ctx.scale(1, 0.82);
      const sg = ctx.createRadialGradient(0, 0, R * 0.1, 0, 0, R); sg.addColorStop(0, "rgba(20,8,4,0.7)"); sg.addColorStop(0.7, "rgba(30,14,8,0.5)"); sg.addColorStop(1, "rgba(30,14,8,0)");
      ctx.globalAlpha = al; ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.3); ctx.fill();
      ctx.globalCompositeOperation = "lighter";
      for (let n = 0; n < 16; n++) { const a = hash(n, f.x) * 6.28, d = R * (0.2 + 0.7 * hash(n + 3, f.y)), fl = 0.5 + 0.5 * Math.sin(tt * (4 + n % 3) + n * 1.7); ctx.globalAlpha = al * fl * 0.8; dot(ctx, Math.cos(a) * d, Math.sin(a) * d, 2 + hash(n, 9) * 3, n % 3 ? "#ff6a1f" : "#ffd36b"); }
      if (k > 0.35) for (let n = 0; n < 7; n++) { const a = hash(n + 9, f.x) * 6.28, d = R * (0.3 + 0.55 * hash(n, f.y)); ctx.globalAlpha = al * 0.55; drawFlame(ctx, Math.cos(a) * d, Math.sin(a) * d, 12 + 8 * Math.abs(Math.sin(tt * 9 + n * 2)), 5, Math.sin(tt * 7 + n) * 2, FIRE); }
      ctx.restore();
    } else if (f.kind === "kring") { // 신궁 저격 적중 충격 링 (작고 얇게)
      const u = 1 - k, R = f.r * (0.2 + 0.8 * u);
      ctx.globalAlpha = k * 0.95; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(f.x, f.y, R, 0, 6.3); ctx.stroke();
      ctx.globalAlpha = k * 0.75; ctx.strokeStyle = "#ffd23f"; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(f.x, f.y, R * 0.78, 0, 6.3); ctx.stroke();
    } else if (f.kind === "meteorfall") { // 하늘에서 떨어지는 거대 운석 (경고 표시 없음)
      const u = 1 - k, e2 = 1 - u * u, x0 = f.x - 140 * e2, y0 = f.y - 520 * e2, L = Math.hypot(140, 520), tx = -140 / L, ty = -520 / L, nx = -ty, ny = tx, MR = 30;
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      for (const [w, len, c, al] of [[1.15, 250, "#c01c08", 0.5], [0.85, 200, "#ff6a1f", 0.6], [0.5, 150, "#ffd36b", 0.75]]) { ctx.globalAlpha = al; ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x0 + nx * MR * w, y0 + ny * MR * w); ctx.quadraticCurveTo(x0 + tx * len * 0.5 + nx * MR * w * 0.9 + Math.sin(u * 40) * 4, y0 + ty * len * 0.5 + ny * MR * w * 0.9, x0 + tx * len, y0 + ty * len); ctx.quadraticCurveTo(x0 + tx * len * 0.5 - nx * MR * w * 0.9, y0 + ty * len * 0.5 - ny * MR * w * 0.9, x0 - nx * MR * w, y0 - ny * MR * w); ctx.closePath(); ctx.fill(); }
      for (let n = 0; n < 8; n++) { const d = 40 + hash(n, Math.floor(u * 30)) * 190, o = (hash(n + 5, Math.floor(u * 30)) - 0.5) * 50; ctx.globalAlpha = 0.8; dot(ctx, x0 + tx * d + nx * o, y0 + ty * d + ny * o, 2 + hash(n, 2) * 2.5, "#ffb347"); }
      ctx.restore(); ctx.save(); ctx.translate(x0, y0); ctx.rotate(u * 5);
      const pts = []; for (let i = 0; i < 13; i++) { const a = (i / 13) * 6.2832, r = MR * (0.78 + 0.42 * hash(i, 7)); pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
      ctx.globalAlpha = 1; ctx.shadowColor = "#ff5a1f"; ctx.shadowBlur = 22;
      const rg = ctx.createRadialGradient(-8, -8, 3, 0, 0, MR * 1.2); rg.addColorStop(0, "#7a5440"); rg.addColorStop(0.6, "#3a251c"); rg.addColorStop(1, "#1b0e0a"); shapeOf(ctx, pts, rg); ctx.shadowBlur = 0;
      ctx.strokeStyle = "#120805"; ctx.lineWidth = 2; ctx.beginPath(); pts.forEach(([x, y], i) => ctx[i ? "lineTo" : "moveTo"](x, y)); ctx.closePath(); ctx.stroke();
      ctx.strokeStyle = "rgba(255,160,90,0.4)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, MR * 0.8, 3.5, 4.7); ctx.stroke();
      ctx.globalCompositeOperation = "lighter"; ctx.strokeStyle = "#ff7a1f"; ctx.lineWidth = 2.2; ctx.shadowColor = "#ff5a1f"; ctx.shadowBlur = 8;
      for (let n = 0; n < 4; n++) { let cx = (hash(n, 11) - 0.5) * 16, cy = (hash(n, 12) - 0.5) * 16; ctx.beginPath(); ctx.moveTo(cx, cy); for (let m = 0; m < 3; m++) { cx += (hash(n, m + 20) - 0.5) * 18; cy += (hash(n, m + 30) - 0.5) * 18; ctx.lineTo(cx, cy); } ctx.stroke(); }
      ctx.restore();
    } else if (f.kind === "kbeam") { // 오메가 호라이즌: 화면을 가로지르는 붉은 플라즈마 빔
      const w = 60 * (k < 0.85 ? 1 : 0.4 + (k / 0.85) * 0.6) * Math.min(1, (1 - k) * 8 + 0.2);
      ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.a); ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = Math.min(1, k * 1.4) * 0.55; ctx.fillStyle = "#ff1a3c"; ctx.fillRect(0, -w, 1500, w * 2);
      ctx.globalAlpha = Math.min(1, k * 1.6); ctx.fillStyle = "#ff8a9a"; ctx.fillRect(0, -w * 0.5, 1500, w); ctx.fillStyle = "#fff"; ctx.fillRect(0, -w * 0.18, 1500, w * 0.36); ctx.restore();
    } else if (f.kind === "tactic") { // 전술 당근: 붉은 십자 조준원 → 수직 낙하
      const el = 1 - k, aim = el < 0.467;
      ctx.save();
      if (aim) { const pu = 0.5 + 0.5 * Math.sin(el * 60); ctx.strokeStyle = "#ff2d2d"; ctx.lineWidth = 2.5; ctx.globalAlpha = 0.5 + 0.4 * pu; ctx.beginPath(); ctx.arc(f.x, f.y, 147, 0, 6.3); ctx.stroke(); ctx.beginPath(); ctx.arc(f.x, f.y, 147 * (1 - el / 0.467 * 0.55), 0, 6.3); ctx.stroke(); ctx.beginPath(); ctx.moveTo(f.x - 215, f.y); ctx.lineTo(f.x + 215, f.y); ctx.moveTo(f.x, f.y - 215); ctx.lineTo(f.x, f.y + 215); ctx.stroke(); }
      else { const fk = (el - 0.467) / 0.533, yy = f.y - 520 * (1 - (2 * fk + fk * fk) / 3); /* 50% 속도로 등장해 100%까지 가속 */ ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.35; ctx.fillStyle = "#ffb347"; ctx.fillRect(f.x - 9, yy - 190, 18, 190); ctx.globalCompositeOperation = "source-over"; ctx.save(); ctx.translate(f.x, yy); ctx.scale(f.sc || 1, f.sc || 1); if (f.blue) { ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.5; ctx.strokeStyle = "#4db8ff"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 38 + 6 * Math.sin(el * 50), 0, 6.3); ctx.stroke(); ctx.strokeStyle = "#ff9a3d"; ctx.beginPath(); ctx.arc(0, 0, 54 - 6 * Math.sin(el * 50), 0, 6.3); ctx.stroke(); ctx.globalCompositeOperation = "source-over"; } drawNukeCarrot(ctx, 0, 0); ctx.restore(); }
      ctx.restore();
    } else if (f.kind === "mush") { // 버섯구름
      const u = 1 - k; ctx.save(); ctx.translate(f.x, f.y); ctx.globalCompositeOperation = "lighter";
      const st = f.r * 0.9 * Math.min(1, u * 2.5), hd = f.r * (0.35 + 0.45 * u);
      ctx.globalAlpha = k * 0.2; ctx.fillStyle = "#ff9a3d"; ctx.fillRect(-7, -st, 14, st);
      ctx.globalAlpha = k * 0.2; dot(ctx, 0, -st, hd * 0.8, "#ff7a2a"); ctx.globalAlpha = k * 0.2; dot(ctx, 0, -st, hd * 0.5, "#7fd0ff"); ctx.globalAlpha = k * 0.3; dot(ctx, 0, -st, hd * 0.2, "#ffffff");
      ctx.restore();
    } else if (f.kind === "sonic") { // 소닉붐: 진홍색 원뿔 충격파 링
      const el = 1 - k; ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.a); ctx.globalCompositeOperation = "lighter"; ctx.strokeStyle = f.col ?? "#ff1e42"; ctx.lineCap = "round";
      for (let i = 0; i < 3; i++) { const r = (16 + el * 120 + i * 18) * 0.3; ctx.globalAlpha = Math.max(0, (1 - el)) * (0.8 - i * 0.2); ctx.lineWidth = 3 - i * 0.7; ctx.beginPath(); ctx.arc(0, 0, r, -0.95, 0.95); ctx.stroke(); }
      ctx.globalAlpha = (1 - el) * 0.5; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, el * 21, 0, 6.3); ctx.stroke(); ctx.restore();
    } else if (f.kind === "cloudbolt") { // 뇌운의 벼락 줄기
      ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.lineJoin = "round"; const n = 6;
      for (const [lw, c] of [[4, f.c1 ?? "#8d6bff"], [1.6, f.c2 ?? "#e6dcff"]]) { ctx.globalAlpha = k; ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(f.x1, f.y1); for (let i = 1; i < n; i++) ctx.lineTo(f.x1 + (f.x2 - f.x1) * i / n + (Math.random() - 0.5) * 14, f.y1 + (f.y2 - f.y1) * i / n + (Math.random() - 0.5) * 14); ctx.lineTo(f.x2, f.y2); ctx.stroke(); }
      ctx.restore();
    } else if (f.kind === "klaser") { // 드라군 빔
      ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = k; ctx.strokeStyle = "#ff2a55"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(f.x1, f.y1); ctx.lineTo(f.x2, f.y2); ctx.stroke(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
    } else if (f.kind === "kpillar") { // 궤도 레이저 기둥
      const w = 30 * (0.5 + k * 0.5);
      ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.5 * k; ctx.fillStyle = "#ff1a3c"; ctx.fillRect(f.x - w, f.y - 900, w * 2, 900); ctx.globalAlpha = Math.min(1, k * 1.5); ctx.fillStyle = "#ff8a9a"; ctx.fillRect(f.x - w * 0.5, f.y - 900, w, 900); ctx.fillStyle = "#fff"; ctx.fillRect(f.x - w * 0.18, f.y - 900, w * 0.36, 900); ctx.restore();
    } else if (f.kind === "kslash") { // 크로노스 아레나: 푸른 직선 베기
      ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.a); ctx.globalCompositeOperation = "lighter";
      const L = f.len ?? 330; ctx.globalAlpha = k; ctx.strokeStyle = f.col ?? "#4db8ff"; ctx.lineWidth = 7 * k + 1; ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(L, 0); ctx.stroke(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
    } else if (f.kind === "zig") { // 황금 지그재그 번개
      ctx.globalCompositeOperation = "lighter"; const fr = Math.floor(f.x + f.y);
      for (const [lw, col] of [[6, "#ffd24a"], [2, "#fff"]]) { ctx.globalAlpha = k; ctx.strokeStyle = col; ctx.lineWidth = lw * k + 0.8; ctx.beginPath(); let x = f.x, y = f.y - 420; ctx.moveTo(x, y); for (let n = 1; n <= 9; n++) { y = f.y - 420 + (n * 420) / 9; x = n === 9 ? f.x : f.x + (hash(fr + n, 3) - 0.5) * 60; ctx.lineTo(x, y); } ctx.stroke(); }
      ctx.globalCompositeOperation = "source-over";
    } else if (f.kind === "pillar") { // 솟구치는 황금 기둥
      const u = 1 - k, w = 26 * (1 - u * 0.6);
      ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.7 * k; const gr = ctx.createLinearGradient(0, f.y - 600, 0, f.y + 20); gr.addColorStop(0, "#fff6c8"); gr.addColorStop(1, "#ffd24a");
      ctx.fillStyle = gr; ctx.fillRect(f.x - w, f.y - 600, w * 2, 620); ctx.globalCompositeOperation = "source-over";
    } else if (f.kind === "cross") { // 황금빛 십자 충격파
      const u = 1 - k, L = 70 * Math.min(1, u * 3);
      ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = k; ctx.strokeStyle = "#ffe27a"; ctx.lineWidth = 8 * k + 1.5;
      ctx.beginPath(); ctx.moveTo(f.x - L, f.y); ctx.lineTo(f.x + L, f.y); ctx.moveTo(f.x, f.y - L); ctx.lineTo(f.x, f.y + L); ctx.stroke();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.5 * k; ctx.stroke(); ctx.globalCompositeOperation = "source-over";
    } else if (f.kind === "hit") { // 타격 이펙트
      const u = 1 - k, big = f.big ? 0.8 : 1;
      ctx.save(); ctx.translate(f.x, f.y); ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = k * 0.9; dot(ctx, 0, 0, (4 + u * 12) * big, "#fff");
      ctx.strokeStyle = f.color; ctx.lineWidth = 2.2 * big; ctx.beginPath();
      for (let n = 0; n < 7; n++) { const a = f.a + (n * Math.PI * 2) / 7, r0 = (4 + u * 6) * big, r1 = (10 + u * 20) * big * (n % 2 ? 0.7 : 1); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); }
      ctx.stroke(); ctx.restore();
    } else if (f.kind === "nuke") { // 핵폭발
      const u = 1 - k;
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = Math.max(0, 1 - u * 2.5) * 0.9; dot(ctx, f.x, f.y, 90 + u * 700, "#fff");
      for (let n = 0; n < 3; n++) { ctx.globalAlpha = Math.max(0, 1 - u) * 0.8; ctx.strokeStyle = n ? "#ff8a3d" : "#ffe9a8"; ctx.lineWidth = 14 - n * 4; ctx.beginPath(); ctx.arc(f.x, f.y, (u * 760) * (1 - n * 0.18), 0, 6.3); ctx.stroke(); }
      ctx.restore();
      ctx.globalAlpha = Math.max(0, 1 - u * 0.9); const rise = u * 90;
      dot(ctx, f.x, f.y - rise * 0.4, 36 + u * 30, "#8a3a12"); ctx.fillStyle = "#b8501c"; ctx.fillRect(f.x - 12 - u * 6, f.y - rise, 24 + u * 12, rise * 0.9);
      dot(ctx, f.x, f.y - rise, 40 + u * 38, "#ff7a2f"); dot(ctx, f.x - 22, f.y - rise + 10, 26 + u * 18, "#ff9a3d"); dot(ctx, f.x + 24, f.y - rise + 8, 26 + u * 18, "#ff9a3d"); dot(ctx, f.x, f.y - rise - 8, 26 + u * 20, "#ffe36b");
    } else if (f.kind === "throw") { // 던져진 당근 폭탄 / 화염병
      const u = 1 - k, px = f.sx + (f.x - f.sx) * u, py = f.sy + (f.y - f.sy) * u, hgt = 70 * Math.sin(Math.PI * u);
      ctx.globalAlpha = 0.18; ctx.strokeStyle = f.item === "bottle" ? "#ff7a1f" : "#ff8a1f"; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(f.x, f.y, f.R, 0, 6.3); ctx.stroke(); ctx.setLineDash([]);
      ctx.globalAlpha = 0.25; oval(ctx, px, py + 2, 6, 3, "#000"); ctx.globalAlpha = 1;
      ctx.save(); ctx.translate(px, py - hgt); ctx.rotate(u * 13);
      if (f.item === "bottle") {
        oval(ctx, 0, 2, 5, 8, "#7fe0b0"); ctx.fillStyle = "#7fe0b0"; ctx.fillRect(-2, -10, 4, 6); oval(ctx, 0, 4, 3, 5, "#ff9a3d");
        dot(ctx, 0, -12, 3.2 + Math.sin(u * 60), "#ffd43b"); dot(ctx, 0, -12, 1.8, "#ff5a1f");
      } else {
        shapeOf(ctx, [[-6, -8], [6, -8], [0, 12]], "#ff8a1f"); ctx.strokeStyle = "#c2560f"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-3, -3); ctx.lineTo(2, -3); ctx.moveTo(-2, 2); ctx.lineTo(1.5, 2); ctx.stroke();
        shapeOf(ctx, [[0, -8], [-5, -16], [-1, -12], [0, -18], [2, -12], [6, -15]], "#3fbf4a"); dot(ctx, 0, -19, 2.2 + Math.sin(u * 50), "#ffd43b");
      }
      ctx.restore();
    } else if (f.kind === "muzzle") {
      ctx.fillStyle = f.color; ctx.translate(f.x, f.y); ctx.rotate(f.a);
      shapeOf(ctx, [[0, 0], [8 + 10 * k, -4], [20 * k + 8, 0], [8 + 10 * k, 4]], f.color); dot(ctx, 0, 0, 5 * k + 2, "#fff");
      ctx.rotate(-f.a); ctx.translate(-f.x, -f.y);
    } else if (f.kind === "bolt") { // 가늘고 갈라지는 번개 + 바닥 잔상
      const el = (1 - k) * f.life, strike = el < 0.2, fa = strike ? 1 : Math.max(0, 1 - (el - 0.2) / (f.life - 0.2 || 1));
      const sd = Math.floor(f.x * 7 + f.y * 13), top = f.y - 330, N = 10, pts = [];
      for (let n = 0; n <= N; n++) { const u = n / N, jx = (hash(sd, n) - 0.5) * 2 * 26 * (1 - u * 0.85); pts.push([f.x + (1 - u) * 22 + jx * (n === N ? 0 : 1), top + (f.y - top) * u]); }
      const path = (arr) => { ctx.beginPath(); arr.forEach(([x, y], i2) => ctx[i2 ? "lineTo" : "moveTo"](x, y)); };
      const forks = [3, 6].map((at, n) => { const [bx, by] = pts[at], dir = n ? 1 : -1, out = [[bx, by]]; for (let m = 1; m <= 3; m++) out.push([bx + dir * m * 13 + (hash(sd + 9, m + at) - 0.5) * 10, by + m * 17]); return out; });
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      if (strike) {
        const fl = 0.75 + 0.25 * Math.sin(el * 90);
        ctx.globalAlpha = 0.32 * fl; ctx.strokeStyle = f.color; ctx.lineWidth = 5; path(pts); ctx.stroke(); for (const fk of forks) { ctx.lineWidth = 3; path(fk); ctx.stroke(); }
        ctx.globalAlpha = fl; ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.8; path(pts); ctx.stroke(); ctx.lineWidth = 1; for (const fk of forks) { path(fk); ctx.stroke(); }
        ctx.globalAlpha = 0.9; dot(ctx, f.x, f.y, 7, "#fff"); ctx.strokeStyle = f.color; ctx.lineWidth = 1.5;
        for (let n = 0; n < 8; n++) { const a = n * 0.785 + sd; ctx.beginPath(); ctx.moveTo(f.x + Math.cos(a) * 6, f.y + Math.sin(a) * 6); ctx.lineTo(f.x + Math.cos(a) * (14 + (n % 2) * 8), f.y + Math.sin(a) * (14 + (n % 2) * 8)); ctx.stroke(); }
      } else { // 잔상: 희미한 번개 자국 + 지면의 그을음
        ctx.globalAlpha = 0.28 * fa; ctx.strokeStyle = f.color; ctx.lineWidth = 1; path(pts.slice(5)); ctx.stroke();
        ctx.globalAlpha = 0.35 * fa; dot(ctx, f.x, f.y, 11 + (1 - fa) * 6, f.color);
        ctx.globalAlpha = 0.5 * fa; ctx.lineWidth = 1.2;
        for (let n = 0; n < 5; n++) { const a = n * 1.26 + sd, r0 = 6, r1 = 15 + (n % 2) * 9; ctx.beginPath(); ctx.moveTo(f.x + Math.cos(a) * r0, f.y + Math.sin(a) * r0 * 0.7); ctx.lineTo(f.x + Math.cos(a + 0.2) * r1, f.y + Math.sin(a + 0.2) * r1 * 0.7); ctx.stroke(); }
      }
      ctx.restore();
    } else if (f.kind === "timewave") { // 황금 시간 파동
      ctx.save(); ctx.translate(f.x, f.y); ctx.globalCompositeOperation = "lighter"; const u = 1 - k, R = f.R * u;
      ctx.globalAlpha = k * 0.8; ctx.strokeStyle = "#ffd24a"; ctx.lineWidth = 6 * k + 1; ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.3); ctx.stroke();
      ctx.globalAlpha = k * 0.6; ctx.strokeStyle = "#7fd0ff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, R * 0.92, 0, 6.3); ctx.stroke(); ctx.restore();
    } else if (f.kind === "lpillar") { // 수직 용암 기둥
      ctx.save(); ctx.translate(f.x, f.y); ctx.globalCompositeOperation = "lighter"; const u = 1 - k, hh = 230 * Math.min(1, u * 6), w = 22 * (0.6 + 0.4 * k);
      ctx.globalAlpha = k * 0.6; ctx.fillStyle = "#ff3a0a"; ctx.fillRect(-w, -hh, w * 2, hh); ctx.globalAlpha = k * 0.85; ctx.fillStyle = "#ff9a2a"; ctx.fillRect(-w * 0.55, -hh, w * 1.1, hh); ctx.globalAlpha = k; ctx.fillStyle = "#fff0b0"; ctx.fillRect(-w * 0.2, -hh, w * 0.4, hh);
      ctx.restore();
    } else if (f.kind === "dsonic") { // 원뿔형 소닉붐 링 (네온 그린 + 순백)
      ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.a); ctx.globalCompositeOperation = "lighter"; ctx.lineCap = "round"; const u = 1 - k;
      for (let i = 0; i < 3; i++) { const x = u * 150 + i * 26 - 20, h = 22 + i * 12 + u * 30; ctx.globalAlpha = k * (0.9 - i * 0.2); ctx.strokeStyle = i % 2 ? "#ffffff" : "#00ff66"; ctx.lineWidth = 2.2 - i * 0.4; ctx.beginPath(); ctx.moveTo(x - h * 0.9, -h); ctx.quadraticCurveTo(x + 6, -h * 0.3, x + h * 0.7, 0); ctx.quadraticCurveTo(x + 6, h * 0.3, x - h * 0.9, h); ctx.stroke(); }
      ctx.restore();
    } else if (f.kind === "spiral") { // 황금 나선 전기 고리
      ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.translate(f.x, f.y); const u = 1 - k;
      for (let i = 0; i < 7; i++) { const yy = -260 * (1 - u) + i * 38 * 0 - i * 30 + 130 * u * 0, ph = (u * 3 + i * 0.5) * 6.28; ctx.globalAlpha = k * 0.8; ctx.strokeStyle = i % 2 ? "#ffd700" : "#fff3a0"; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.ellipse(0, -i * 34 * k, 26 + 6 * Math.sin(ph), 8, 0, 0, 6.3); ctx.stroke(); }
      ctx.restore();
    } else if (f.kind === "gwave") { // 지면 전류파 8방향
      ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.translate(f.x, f.y); ctx.scale(1, 0.85); ctx.lineJoin = "round"; const u = 1 - k, L = f.R * Math.min(1, u * 1.6);
      for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4; for (const [lw, c] of [[4, "#ffd700"], [1.5, "#fff"]]) { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.globalAlpha = k; ctx.beginPath(); ctx.moveTo(0, 0); for (let m = 1; m <= 8; m++) { const d = L * m / 8, o = (m % 2 ? 1 : -1) * 9; ctx.lineTo(Math.cos(a) * d - Math.sin(a) * o, Math.sin(a) * d + Math.cos(a) * o); } ctx.stroke(); } }
      ctx.restore();
    } else if (f.kind === "dlaser") {
      ctx.save(); ctx.lineCap = "round"; ctx.strokeStyle = "#ff3fc8"; ctx.lineWidth = (f.w ?? 3) * 2.6; ctx.globalAlpha = 0.6 * k; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x2, f.y2); ctx.stroke(); ctx.strokeStyle = "#ffffff"; ctx.lineWidth = f.w ?? 3; ctx.globalAlpha = 0.9 * k; ctx.stroke(); ctx.restore();
    } else if (f.kind === "arc") {
      const pts = [[f.x, f.y]];
      for (let i = 1; i < 4; i++) { const u = i / 4; pts.push([f.x + (f.x2 - f.x) * u + (Math.random() - 0.5) * 18, f.y + (f.y2 - f.y) * u + (Math.random() - 0.5) * 18]); }
      pts.push([f.x2, f.y2]);
      if (f.lt) ctx.globalCompositeOperation = "lighter"; ctx.strokeStyle = f.color; ctx.lineWidth = f.lw ?? 7; if (f.lw) { ctx.shadowColor = f.color; ctx.shadowBlur = f.sb ?? 10; } ctx.globalAlpha = 0.5 * k; ctx.beginPath(); pts.forEach(([x, y], i) => ctx[i ? "lineTo" : "moveTo"](x, y)); ctx.stroke(); ctx.shadowBlur = 0;
      ctx.strokeStyle = f.core ?? "#fff"; ctx.lineWidth = f.cw ?? 2.2; ctx.globalAlpha = k; ctx.beginPath(); pts.forEach(([x, y], i) => ctx[i ? "lineTo" : "moveTo"](x, y)); ctx.stroke(); ctx.globalCompositeOperation = "source-over";
    } else if (f.kind === "bombdrop") {
      const u = 1 - k, by = f.y - 170 * k;
      ctx.globalAlpha = 0.2 + 0.3 * u; dot(ctx, f.x, f.y, 8 + u * 16, "#000");
      ctx.globalAlpha = 1; dot(ctx, f.x, by, 9, "#2a2a33"); dot(ctx, f.x - 3, by - 3, 3, "#6b6b7a"); dot(ctx, f.x + 4, by - 11, 3, f.color); ctx.strokeStyle = "#7a4a1a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(f.x, by - 8); ctx.lineTo(f.x + 4, by - 11); ctx.stroke();
    } else if (f.kind === "rage") {
      ctx.globalAlpha = k * 0.22; ctx.fillStyle = "#fff"; ctx.fillRect(p.x - 200, p.y - 290, 400, 580);
      for (const l of f.lines) {
        const prog = Math.min(1, ((1 - k) - l.d) / 0.28); if (prog <= 0) continue;
        const dx = Math.cos(l.a), dy = Math.sin(l.a), cx = p.x - dy * l.o, cy = p.y + dx * l.o, L = 460, x1 = cx - dx * L, y1 = cy - dy * L, x2 = x1 + dx * 2 * L * prog, y2 = y1 + dy * 2 * L * prog;
        ctx.globalAlpha = Math.min(1, k * 1.6); ctx.strokeStyle = "#e08cff"; ctx.lineWidth = 9 * k + 3; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      }
    } else if (f.kind === "fsword") { // 떨어지는 작은 검
    const u = 1 - k, yy = f.y - (1 - u) * 240;
    ctx.globalAlpha = 0.25 * u; dot(ctx, f.x, f.y, 20 * u, f.color); ctx.globalAlpha = 1;
    ctx.save(); ctx.translate(f.x, yy); ctx.rotate(Math.PI / 2);
    shapeOf(ctx, [[0, -3], [30, -1.6], [38, 0], [30, 1.6], [0, 3]], "#eaf4ff"); ctx.fillStyle = "#c9a35a"; ctx.fillRect(-2, -7, 4, 14); ctx.fillRect(-10, -2, 9, 4);
    ctx.restore();
  } else if (f.kind === "skyarrow") {
      const y = f.y - 20 - 360 * (1 - k); ctx.strokeStyle = f.color; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(f.x, y + 26); ctx.lineTo(f.x, y); ctx.stroke();
      shapeOf(ctx, [[f.x, y - 8], [f.x - 5, y + 3], [f.x + 5, y + 3]], "#fff");
    } else if (f.kind === "rain") {
      const el = f.life - f.t;
      for (const a of f.arrows) {
        const u = (el - a.dl) / 0.3; if (u < 0) continue;
        const ax = f.x + a.ox, ay = f.y + a.oy;
        if (u > 1) { const g = (u - 1) * 3; if (g < 1) { ctx.globalAlpha = 1 - g; circle(ax, ay, 6 + g * 12, "#ff8a3d"); } continue; }
        const y = ay - 300 * (1 - u); ctx.globalAlpha = 1; ctx.strokeStyle = f.color; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(ax, y - 22); ctx.lineTo(ax, y); ctx.stroke();
        shapeOf(ctx, [[ax, y + 8], [ax - 4, y - 2], [ax + 4, y - 2]], "#fff");
      }
    } else if (f.kind === "streak") {
      ctx.lineCap = "butt"; ctx.strokeStyle = "#ffd1d8"; ctx.lineWidth = f.w * k; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x2, f.y2); ctx.stroke();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 4 * k; ctx.stroke();
    } else if (f.kind === "flame") {
      for (const [len, half, col] of [[f.len, f.half, "#ff7a1f"], [f.len * 0.75, f.half * 0.7, "#ffd43b"], [f.len * 0.45, f.half * 0.4, "#fff2a8"]]) {
        ctx.fillStyle = col; ctx.globalAlpha = 0.8 * k; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.arc(f.x, f.y, len, f.a - half, f.a + half); ctx.closePath(); ctx.fill();
      }
    } else if (f.kind === "mineboom") { // 지뢰 폭발 0.22초: 백색 코어(0~0.07초) + 이중 충격파 링 + 날카로운 불꽃 선, 연기 없음
      const u = 1 - f.t / f.life, e = 1 - (1 - u) * (1 - u), R = f.r * 0.3; /* 이펙트만 30% (판정 반경 불변) */
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      if (f.t > f.life - 0.07) { const cu = (f.life - f.t) / 0.07; ctx.globalAlpha = 1 - cu * 0.6; ctx.fillStyle = "#FFFFFF"; ctx.beginPath(); ctx.arc(f.x, f.y, R * 0.45 * (0.6 + 0.4 * cu), 0, 6.2832); ctx.fill(); ctx.globalAlpha = 0.8 * (1 - cu * 0.5); ctx.fillStyle = "#FFF066"; ctx.beginPath(); ctx.arc(f.x, f.y, R * 0.3 * (0.6 + 0.4 * cu), 0, 6.2832); ctx.fill(); }
      for (const [col, k] of [["#FF5500", 1], ["#FFB800", 0.82]]) { ctx.globalAlpha = Math.max(0, 1 - u); ctx.strokeStyle = col; ctx.lineWidth = 2.5 - 2 * u; ctx.beginPath(); ctx.arc(f.x, f.y, Math.max(1, R * e * k), 0, 6.2832); ctx.stroke(); }
      ctx.lineCap = "round"; for (const q of f.sp ?? []) { const r0 = R * (0.2 + 0.7 * e), r1 = r0 + R * q.l * (1 - u); ctx.globalAlpha = Math.max(0, 1 - u * 1.1); ctx.strokeStyle = q.c; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(f.x + Math.cos(q.a) * r0, f.y + Math.sin(q.a) * r0); ctx.lineTo(f.x + Math.cos(q.a) * r1, f.y + Math.sin(q.a) * r1); ctx.stroke(); }
      ctx.restore();
    } else if (f.kind === "boom") { // 시인성 좋은 폭발: 충격파 링 + 아주 옅고 짧은 섬광 + 불꽃 파편 9개
      const el = (1 - k) * f.life, R = f.r, ur = Math.min(1, el / 0.16), er = 1 - (1 - ur) ** 3, uu = 1 - k;
      ctx.save(); ctx.translate(f.x, f.y);
      if (el < 0.12) { ctx.globalAlpha = 0.25 * (1 - el / 0.12); dot(ctx, 0, 0, R * (0.35 + 0.4 * er), f.col ?? "#ffd9a0"); }
      ctx.globalAlpha = Math.max(0, 1 - uu * 1.1); ctx.strokeStyle = f.col ?? "#ffb347"; ctx.lineWidth = Math.max(0.8, 6 * (1 - uu)); ctx.beginPath(); ctx.arc(0, 0, R * er, 0, 6.3); ctx.stroke();
      ctx.globalAlpha = Math.max(0, 1 - uu * 1.3) * 0.9; ctx.strokeStyle = "#fff4d0"; ctx.lineWidth = Math.max(0.6, 2 * (1 - uu)); ctx.beginPath(); ctx.arc(0, 0, R * er * 0.93, 0, 6.3); ctx.stroke();
      if (el < 0.2) {
        const pp = el / 0.2, sd = (f.x * 12.9898 + f.y * 78.233) % 6.28; ctx.lineWidth = 1.8; ctx.lineCap = "round";
        for (let n = 0; n < 9; n++) {
          const a = sd + (n * Math.PI * 2) / 9 + (n % 2 ? 0.12 : -0.12), r1 = R * (0.2 + 0.85 * (1 - (1 - pp) ** 2)) * (n % 3 === 0 ? 1 : 0.8), len = (7 + (n % 3) * 3) * (1 - pp);
          ctx.globalAlpha = 1 - pp; ctx.strokeStyle = n % 2 ? "#ffe36b" : "#fff";
          ctx.beginPath(); ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.lineTo(Math.cos(a) * (r1 + len), Math.sin(a) * (r1 + len)); ctx.stroke();
        }
      }
      ctx.restore();
    }
    else { ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (2 - k), 0, Math.PI * 2); ctx.stroke(); }
    ctx.globalAlpha = 1;
    if (fsc) ctx.restore();
  }
  for (const q of s.parts) {
    const k = q.t / q.life; ctx.globalAlpha = Math.min(1, k * 1.4);
    dot(ctx, q.x, q.y, q.size * (0.5 + 0.5 * k), q.color); dot(ctx, q.x, q.y, q.size * 0.35 * k, "#fff");
  }
}
