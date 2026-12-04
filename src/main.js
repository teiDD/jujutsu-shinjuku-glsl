// 人外魔境・新宿決戦 — Street-Level Pure GLSL ES 3.00 Duel + All 9 Sculpted Ten Shadows Shikigami
// Keeps all MediaPipe worldLandmarks hand-sign recognition (7 Jujutsu + 9 Ten Shadows),
// strict single-skill exclusivity, Web Audio SFX, Boss HP/recoil/damage popups, and pure 2-pass WebGL2 GLSL!
import { createShinjukuRenderer } from './renderer.js';
import { createSound } from './sound.js';
import { createHandTracker, TECHNIQUES, TEN_SHADOWS_TECHNIQUES, TECH_BY_ID, TECH_BY_POSE } from './hands.js';

const canvas = document.getElementById('gl');
const renderer = createShinjukuRenderer(canvas);
const sound = createSound();

// DOM references
const fpsEl = document.getElementById('fps');
const comboEl = document.getElementById('combo');
const cityLbl = document.getElementById('city-lbl');
const cityPct = document.getElementById('city-pct');
const cityFill = document.getElementById('city-fill');
const dmgLayer = document.getElementById('dmg-layer');
const mangaBox = document.getElementById('manga-box');
const mangaTitle = document.getElementById('manga-title');
const mangaSub = document.getElementById('manga-sub');
const statusEl = document.getElementById('status');
const chargeWrap = document.getElementById('charge-wrap');
const chargeLbl = document.getElementById('charge-lbl');
const chargeFill = document.getElementById('charge-fill');
const modeJujutsuBtn = document.getElementById('mode-jujutsu');
const modeShadowsBtn = document.getElementById('mode-shadows');
const dock = document.getElementById('dock');
const camBtn = document.getElementById('cam-btn');
const sndBtn = document.getElementById('snd-btn');
const dbgBtn = document.getElementById('dbg-btn');
const rstBtn = document.getElementById('rst-btn');
const camPip = document.getElementById('cam-pip');
const camVideo = document.getElementById('cam-video');
const camOv = document.getElementById('cam-ov');
const camPose = document.getElementById('cam-pose');

const SKILL_CODE = {
  black_flash: 1,
  red: 2,
  purple: 3,
  blood: 4,
  dismantle: 5,
  void: 6,
  mahoraga: 7,
  divine_dogs: 8,
  nue: 9,
  max_elephant: 10,
  toad: 11,
  great_serpent: 12,
  rabbit_escape: 13,
  piercing_ox: 14,
  round_deer: 15,
};

const SKILL_LOCKS = {
  black_flash: 1.05,
  red: 1.25,
  purple: 1.75,
  blood: 1.20,
  dismantle: 1.08,
  void: 1.35,
  mahoraga: 1.45,
  divine_dogs: 1.25,
  nue: 1.35,
  max_elephant: 1.45,
  toad: 1.25,
  great_serpent: 1.40,
  rabbit_escape: 1.35,
  piercing_ox: 1.25,
  round_deer: 1.45,
};

const SKILL_META = {
  black_flash:   { rgb: [1.0, 0.12, 0.24], jp: '黒閃 ―― 空間の歪み', sub: 'BLACK FLASH', dmg: 1180, hitLbl: '黒閃!!', impact: true, speed: 1.0, crater: [0.0, 4.0, -24.0, 4.5] },
  red:           { rgb: [1.0, 0.20, 0.14], jp: '術式反転「赫」', sub: 'REVERSAL RED', dmg: 1350, hitLbl: '術式反転「赫」!!', impact: false, speed: 0.85, crater: [10.0, 8.0, -28.0, 5.0] },
  purple:        { rgb: [0.76, 0.28, 1.0], jp: '虚式「茈」', sub: 'HOLLOW PURPLE', dmg: 2400, hitLbl: '虚式「茈」!!', impact: true, speed: 1.0, crater: [-2.0, 7.0, -34.0, 7.2] },
  blood:         { rgb: [0.95, 0.08, 0.18], jp: '赤血操術「穿血」', sub: 'PIERCING BLOOD', dmg: 1050, hitLbl: '穿血!!', impact: false, speed: 0.78, crater: null },
  dismantle:     { rgb: [0.96, 0.86, 0.60], jp: '解 ―― 世界を断つ斬撃', sub: 'WORLD CLEAVE', dmg: 1420, hitLbl: '解・空間両断!!', impact: true, speed: 0.95, crater: null },
  void:          { rgb: [0.38, 0.78, 1.0], jp: '領域展開「無量空処」', sub: 'UNLIMITED VOID', dmg: 800, hitLbl: '無量空処・情報過多!', impact: false, speed: 0.65, crater: null },
  mahoraga:      { rgb: [1.0, 0.78, 0.26], jp: '布瑠部由良由良・魔虚羅', sub: 'MAHORAGA', dmg: 1580, hitLbl: '退魔の剣!!', impact: true, speed: 0.9, crater: [-12.0, 9.0, -28.0, 4.8] },
  divine_dogs:   { rgb: [0.85, 0.92, 1.0], jp: '十種影法術 ―― 玉犬・渾', sub: 'DIVINE DOGS', dmg: 980, hitLbl: '玉犬・渾!!', impact: false, speed: 0.75, crater: null },
  nue:           { rgb: [1.0, 0.62, 0.20], jp: '十種影法術 ―― 鵺', sub: 'NUE THUNDER', dmg: 1120, hitLbl: '鵺・雷撃!!', impact: false, speed: 0.85, crater: null },
  max_elephant:  { rgb: [0.24, 0.78, 1.0], jp: '十種影法術 ―― 満象', sub: 'MAX ELEPHANT', dmg: 1080, hitLbl: '満象・奔流!!', impact: false, speed: 0.72, crater: null },
  toad:          { rgb: [0.32, 0.86, 0.28], jp: '十種影法術 ―― 蝦蟇', sub: 'TOAD LASH', dmg: 860, hitLbl: '蝦蟇・舌縛打!!', impact: false, speed: 0.55, crater: null },
  great_serpent: { rgb: [0.28, 0.78, 0.56], jp: '十種影法術 ―― 大蛇', sub: 'GREAT SERPENT', dmg: 1040, hitLbl: '大蛇・咬砕!!', impact: false, speed: 0.72, crater: null },
  rabbit_escape: { rgb: [0.98, 0.96, 0.92], jp: '十種影法術 ―― 脱兎', sub: 'RABBIT ESCAPE', dmg: 820, hitLbl: '脱兎・乱舞!', impact: false, speed: 0.5, crater: null },
  piercing_ox:   { rgb: [1.0, 0.45, 0.16], jp: '十種影法術 ―― 貫牛', sub: 'PIERCING OX', dmg: 1280, hitLbl: '貫牛・猛突進!!', impact: true, speed: 0.98, crater: [14.0, 6.0, -24.0, 5.2] },
  round_deer:    { rgb: [0.36, 0.98, 0.74], jp: '十種影法術 ―― 円鹿', sub: 'ROUND DEER', dmg: 960, hitLbl: '円鹿・反転浄化!!', impact: false, speed: 0.48, crater: null },
};

const DEBUG_LABELS = ['🖋 マンガ', '✏️ 線画のみ', '🧭 法線', '🏙 ID色分け', '📏 深度/トーン'];

// Game, Boss & Lock State
const MAX_HP = 10000;
let bossHp = MAX_HP;
let bossKills = 0;
let bossReviveT = 0;
let bossHitFlash = 0;
let bossRecoil = 0;
let bossRecoilVel = 0;
let bossDeathBreak = 0;

let arenaMode = 'jujutsu';
let debugMode = 0;
let cards = new Map();
const cooldowns = Object.fromEntries(Object.keys(SKILL_LOCKS).map((k) => [k, 0]));
const activeLock = { id: null, rem: 0 };
let activeCharge = { id: null, pose: null, t: 0, max: 1, grace: 0 };
let tsHold = { pose: null, t: 0 };
let needReleasePose = null;
let voidHold = 0;
let mahoHold = 0;
let chargeSoundAcc = 0;

let statusTimer = 0;
let hitCount = 0;
let comboDecay = 0;

// Persistent GLSL Shader Uniform State
const bossState = new Float32Array([1.0, 0.0, 0.0, 0.0]);
const craters = new Float32Array(24);
let craterWriteIdx = 0;
const slashPlane = new Float32Array([0.45, 0.85, 0.25, 11.5]);
const slashState = new Float32Array([0, 0, 0.45, 0]);
const camOffset = new Float32Array(4);
const skillPhase = new Float32Array(4);
const skillColor = new Float32Array([1.0, 0.15, 0.28]);
const persistent = new Float32Array(4);
const speedlines = new Float32Array(4);

let curSkillId = null;
let curSkillCode = 0;
let curSkillAge = 0;
let curSkillDur = 1.0;
let curSkillHitFired = false;
let shakeAmt = 0;
let fovPunch = 0;
let impactFlashT = 0;
let speedlineT = 0;
let chromaT = 0;
let voidTtl = 0;
let mahoragaTtl = 0;
let slashSlideTarget = 0;
let slashGlowT = 0;
let chargeLevel = 0;

function toast(msg, err = false, dur = 2.6) {
  statusEl.textContent = msg;
  statusEl.classList.toggle('err', err);
  statusEl.classList.remove('hidden');
  statusTimer = dur;
}

function setMangaPanel(title, sub) {
  mangaTitle.textContent = title;
  mangaSub.textContent = sub;
  mangaBox.classList.remove('flash');
  void mangaBox.offsetWidth;
  mangaBox.classList.add('flash');
}

function updateBossBar() {
  const pct = Math.max(0, Math.min(100, (bossHp / MAX_HP) * 100));
  cityPct.textContent = `${Math.max(0, Math.round(bossHp)).toLocaleString()} / ${MAX_HP.toLocaleString()}`;
  cityFill.style.width = `${pct.toFixed(1)}%`;
  if (bossHp <= 0) cityLbl.textContent = `特級呪霊・祓除完了（撃破 ${bossKills}）`;
  else if (voidTtl > 0) cityLbl.textContent = '無量空処 展開中（ダメ2倍）';
  else if (mahoragaTtl > 0) cityLbl.textContent = '魔虚羅 顕現中 ── 特級呪霊';
  else cityLbl.textContent = '特級呪霊・両面呪骸';
}

function spawnDamagePopup(label, dmg, colorHex = '#f7f6f0') {
  const el = document.createElement('div');
  el.className = 'dmg-pop';
  el.style.left = `${46 + (Math.random() - 0.5) * 14}%`;
  el.style.top = `${34 + (Math.random() - 0.5) * 10}%`;
  el.style.color = colorHex;
  el.innerHTML = `<span class="dlbl">${label}</span>${dmg.toLocaleString()}`;
  dmgLayer.appendChild(el);
  setTimeout(() => el.remove(), 980);
}

function hitBoss(dmg, label, colorHex, heavy = false) {
  if (bossHp <= 0) return;
  const mult = voidTtl > 0 ? 2 : 1;
  const finalDmg = Math.round(dmg * mult);
  bossHp = Math.max(0, bossHp - finalDmg);
  bossHitFlash = 1.0;
  bossRecoilVel = (Math.random() < 0.5 ? -1 : 1) * (heavy ? 5.6 : 3.6);

  hitCount += 1;
  comboDecay = 3.2;
  comboEl.innerHTML = `${hitCount}<small>HIT</small>`;
  comboEl.classList.remove('hidden');
  comboEl.classList.remove('pop');
  void comboEl.offsetWidth;
  comboEl.classList.add('pop');

  spawnDamagePopup(label, finalDmg, colorHex);

  if (bossHp <= 0) {
    bossKills += 1;
    bossReviveT = 2.6;
    sound.golemShatter?.();
    setMangaPanel('特級呪霊 ―― 祓除完了', `EXORCISED × ${bossKills}`);
    toast(`特級呪霊を祓除！（撃破数 ${bossKills}）まもなく再顕現...`, false, 2.5);
  }
  updateBossBar();
}

function addCrater(x, y, z, r) {
  const idx = (craterWriteIdx % 6) * 4;
  craters[idx] = x + (Math.random() - 0.5) * 3.0;
  craters[idx + 1] = Math.max(2.5, y + (Math.random() - 0.5) * 2.0);
  craters[idx + 2] = z + (Math.random() - 0.5) * 3.0;
  craters[idx + 3] = r;
  craterWriteIdx += 1;
}

function isSkillBusy() {
  return activeLock.rem > 0;
}

function refreshDockLocks() {
  const locked = isSkillBusy();
  for (const [id, el] of cards) {
    el.classList.toggle('casting', locked && activeLock.id === id);
    el.classList.toggle('locked', locked && activeLock.id !== id);
  }
}

function beginSkillLock(id) {
  const tech = TECH_BY_ID[id];
  activeLock.id = id;
  activeLock.rem = SKILL_LOCKS[id] ?? 1.2;
  cooldowns[id] = (SKILL_LOCKS[id] ?? 1.2) + 0.15;
  activeCharge = { id: null, pose: null, t: 0, max: 1, grace: 0 };
  tsHold = { pose: null, t: 0 };
  voidHold = 0;
  mahoHold = 0;
  chargeLevel = 0;
  chargeWrap.classList.add('hidden');
  hands.setCharging(null, false);
  hands.setLocked(true, tech?.name ?? id, tech?.colour ?? '#ff2448');
  refreshDockLocks();
}

function clearSkillLock() {
  activeLock.id = null;
  activeLock.rem = 0;
  hands.setLocked(false);
  refreshDockLocks();
}

function rebuildDock() {
  dock.innerHTML = '';
  cards = new Map();
  const list = arenaMode === 'ten_shadows' ? TEN_SHADOWS_TECHNIQUES : TECHNIQUES;
  for (const t of list) {
    const btn = document.createElement('button');
    btn.className = 'card';
    btn.dataset.id = t.id;
    btn.style.setProperty('--c', t.colour);
    btn.title = t.desc;
    btn.innerHTML = `<span class="k">${t.key}</span><span class="emo">${t.emoji}</span><span class="nm">${t.name}</span><span class="sg">${t.sign}</span>`;
    btn.addEventListener('click', () => trigger(t.id));
    dock.appendChild(btn);
    cards.set(t.id, btn);
  }
}

function setArenaMode(mode) {
  arenaMode = mode === 'ten_shadows' ? 'ten_shadows' : 'jujutsu';
  modeJujutsuBtn.classList.toggle('on', arenaMode === 'jujutsu');
  modeJujutsuBtn.setAttribute('aria-selected', String(arenaMode === 'jujutsu'));
  modeShadowsBtn.classList.toggle('on', arenaMode === 'ten_shadows');
  modeShadowsBtn.setAttribute('aria-selected', String(arenaMode === 'ten_shadows'));
  activeCharge = { id: null, pose: null, t: 0, max: 1, grace: 0 };
  tsHold = { pose: null, t: 0 };
  chargeWrap.classList.add('hidden');
  hands.setCharging(null, false);
  hands.setMode(arenaMode);
  rebuildDock();
  refreshDockLocks();
  if (!isSkillBusy()) {
    setMangaPanel(
      arenaMode === 'ten_shadows' ? '十種影法術 ―― 影の調伏' : '人外魔境・新宿決戦',
      arenaMode === 'ten_shadows' ? 'TEN SHADOWS · 9 SHIKIGAMI' : 'SHINJUKU SHOWDOWN'
    );
  }
  toast(arenaMode === 'ten_shadows' ? '🌑 十種影法術モード（3D式神 9体 / キー 1〜9）' : '⚔️ 呪術バトルモード（7技 / キー 1〜7）', false, 2.2);
}

function playSkillSfx(id) {
  sound.wake?.();
  if (id === 'black_flash') sound.blackFlash?.();
  else if (id === 'red') sound.redFire?.();
  else if (id === 'purple') sound.purpleFire?.();
  else if (id === 'blood') sound.bloodFire?.();
  else if (id === 'dismantle') sound.dismantle?.();
  else if (id === 'void') sound.voidOpen?.();
  else if (id === 'mahoraga') sound.mahoragaSummon?.();
  else if (id === 'divine_dogs') sound.divineDogs?.();
  else if (id === 'nue') sound.nue?.();
  else if (id === 'max_elephant') sound.maxElephant?.();
  else if (id === 'toad') sound.toad?.();
  else if (id === 'great_serpent') sound.greatSerpent?.();
  else if (id === 'rabbit_escape') sound.rabbitEscape?.();
  else if (id === 'piercing_ox') sound.piercingOx?.();
  else if (id === 'round_deer') sound.roundDeer?.();
}

function trigger(id, opts = {}) {
  const tech = TECH_BY_ID[id];
  const meta = SKILL_META[id];
  if (!tech || !meta || isSkillBusy()) return false;

  beginSkillLock(id);

  curSkillId = id;
  curSkillCode = SKILL_CODE[id] ?? 0;
  curSkillAge = 0;
  curSkillDur = SKILL_LOCKS[id] ?? 1.25;
  curSkillHitFired = false;

  skillColor[0] = meta.rgb[0];
  skillColor[1] = meta.rgb[1];
  skillColor[2] = meta.rgb[2];

  playSkillSfx(id);
  setMangaPanel(meta.jp, meta.sub);

  speedlineT = Math.max(speedlineT, meta.speed);
  chromaT = Math.max(chromaT, meta.impact ? 0.92 : 0.42);
  shakeAmt = Math.max(shakeAmt, meta.impact ? 0.95 : 0.48);
  fovPunch = Math.max(fovPunch, meta.impact ? 0.12 : 0.05);

  if (id === 'dismantle') {
    const ang = Number.isFinite(opts.angle) ? opts.angle : (Math.random() - 0.5) * 0.85;
    slashState[2] = ang;
    const nx = -Math.sin(ang) * 0.72;
    const ny = Math.cos(ang) * 0.72;
    const nz = 0.25;
    const inv = 1 / Math.hypot(nx, ny, nz);
    slashPlane[0] = nx * inv;
    slashPlane[1] = ny * inv;
    slashPlane[2] = nz * inv;
    slashPlane[3] = (14.0 * slashPlane[1]) + (-32.0 * slashPlane[2]);
    slashSlideTarget = Math.min(4.2, slashSlideTarget + 1.5);
    slashGlowT = 1.0;
  } else if (id === 'void') {
    voidTtl = 7.5;
  } else if (id === 'mahoraga') {
    mahoragaTtl = 12.0;
  }

  updateBossBar();
  return true;
}

function resetArena() {
  bossHp = MAX_HP;
  bossReviveT = 0;
  bossDeathBreak = 0;
  bossRecoil = 0;
  bossRecoilVel = 0;
  bossHitFlash = 0;
  craters.fill(0);
  craterWriteIdx = 0;
  slashSlideTarget = 0;
  slashState[0] = 0;
  slashState[1] = 0;
  slashGlowT = 0;
  voidTtl = 0;
  mahoragaTtl = 0;
  hitCount = 0;
  comboEl.classList.add('hidden');
  curSkillId = null;
  curSkillCode = 0;
  clearSkillLock();
  updateBossBar();
  setMangaPanel('人外魔境・新宿決戦', 'SHINJUKU SHOWDOWN');
  toast('特級呪霊が復活し、新宿の街並みを修復しました', false, 1.8);
}

const hands = createHandTracker({
  video: camVideo,
  canvas: camOv,
  badgeEl: camPose,
  onStatus: (m, err) => toast(m, err),
  onSlash: (slash) => {
    if (arenaMode !== 'jujutsu' || isSkillBusy() || activeCharge.id) return;
    trigger('dismantle', { angle: slash.angle, heavy: slash.heavy });
  },
  onPunch: (punch) => {
    if (arenaMode !== 'jujutsu' || isSkillBusy() || activeCharge.id) return;
    trigger('black_flash', { heavy: punch.heavy });
  },
  onRedFire: () => {
    if (arenaMode !== 'jujutsu' || isSkillBusy() || activeCharge.id !== 'red') return;
    needReleasePose = 'point_up';
    trigger('red');
  },
  onPurpleFlick: () => {
    if (arenaMode !== 'jujutsu' || isSkillBusy() || activeCharge.id !== 'purple') return;
    needReleasePose = 'flick_prep';
    trigger('purple');
  },
});

function stepHandTechniques(dt, pose) {
  for (const k in cooldowns) cooldowns[k] = Math.max(0, cooldowns[k] - dt);

  if (activeLock.rem > 0) {
    activeLock.rem = Math.max(0, activeLock.rem - dt);
    if (activeLock.rem <= 0) clearSkillLock();
    return;
  }

  if (needReleasePose) {
    if (pose !== needReleasePose) needReleasePose = null;
    else return;
  }

  const activeTech = TECH_BY_POSE[pose] ?? null;
  for (const [id, el] of cards) {
    el.classList.toggle('ready', Boolean(activeTech && activeTech.id === id));
  }

  if (arenaMode === 'ten_shadows') {
    const shiki = activeTech && TEN_SHADOWS_TECHNIQUES.some((t) => t.id === activeTech.id) ? activeTech : null;
    if (shiki && cooldowns[shiki.id] <= 0) {
      if (tsHold.pose !== pose) tsHold = { pose, t: 0 };
      tsHold.t += dt;
      const need = shiki.id === 'mahoraga' ? 0.44 : 0.36;
      const pct = Math.min(1, tsHold.t / need);
      chargeLevel = pct;
      const meta = SKILL_META[shiki.id];
      if (meta) { skillColor[0] = meta.rgb[0]; skillColor[1] = meta.rgb[1]; skillColor[2] = meta.rgb[2]; }
      chargeWrap.classList.remove('hidden');
      chargeFill.style.width = `${(pct * 100).toFixed(0)}%`;
      chargeFill.style.background = shiki.colour;
      chargeLbl.textContent = `${shiki.emoji} 十種影法術「${shiki.name}」召喚中...`;
      if (tsHold.t >= need) {
        needReleasePose = pose;
        tsHold = { pose: null, t: 0 };
        chargeWrap.classList.add('hidden');
        trigger(shiki.id);
      }
    } else if (tsHold.pose) {
      tsHold = { pose: null, t: 0 };
      chargeLevel = 0;
      chargeWrap.classList.add('hidden');
    }
    return;
  }

  const chargeMap = {
    point_up: {
      id: 'red', max: 0.65, manualFire: true,
      label: '術式反転「赫」準備中（指を上）...',
      readyLabel: '☝️ 赫 準備OK！指を前に差し出して発射！',
      colour: '#ff3b30', pitch: 360,
    },
    flick_prep: {
      id: 'purple', max: 0.85, manualFire: true,
      label: '虚式「茈」デコピン用意（蒼＋赫 融合）...',
      readyLabel: '👌 茈 準備OK！デコピンで弾いて発射！',
      colour: '#b855ff', pitch: 280,
    },
    prayer: {
      id: 'blood', max: 0.65, manualFire: false,
      label: '赤血操術「百斂」圧縮中...',
      readyLabel: '赤血操術「穿血」発射！',
      colour: '#e60a28', pitch: 480,
    },
  };
  const wantCharge = chargeMap[pose];

  if (activeCharge.id) {
    const spec = chargeMap[activeCharge.pose];
    if (pose === activeCharge.pose) {
      activeCharge.grace = 0;
      activeCharge.t = Math.min(activeCharge.max, activeCharge.t + dt);
      const pct = Math.min(1, activeCharge.t / activeCharge.max);
      const ready = pct >= 0.42;
      chargeLevel = pct;
      const meta = SKILL_META[spec.id];
      if (meta) { skillColor[0] = meta.rgb[0]; skillColor[1] = meta.rgb[1]; skillColor[2] = meta.rgb[2]; }
      hands.setCharging(spec.id, ready);
      chargeWrap.classList.remove('hidden');
      chargeFill.style.width = `${(pct * 100).toFixed(0)}%`;
      chargeFill.style.background = spec.colour;
      chargeLbl.textContent = ready && spec.manualFire ? spec.readyLabel : spec.label;
      chargeSoundAcc += dt;
      if (chargeSoundAcc >= (pct >= 1 ? 0.32 : 0.16)) {
        chargeSoundAcc = 0;
        sound.chargeTick?.(spec.pitch + pct * 260);
      }
      if (!spec.manualFire && pct >= 1) {
        needReleasePose = activeCharge.pose;
        trigger(activeCharge.id);
      }
      return;
    } else if (!spec.manualFire && pose === 'open_palm' && activeCharge.t / activeCharge.max >= 0.45) {
      trigger(activeCharge.id);
      return;
    } else {
      activeCharge.grace += dt;
      if (activeCharge.grace >= (spec.manualFire ? 0.34 : 0.18)) {
        activeCharge = { id: null, pose: null, t: 0, max: 1, grace: 0 };
        chargeLevel = 0;
        chargeWrap.classList.add('hidden');
        hands.setCharging(null, false);
      }
      return;
    }
  } else if (wantCharge && cooldowns[wantCharge.id] <= 0) {
    activeCharge = { id: wantCharge.id, pose, t: 0, max: wantCharge.max, grace: 0 };
    chargeSoundAcc = 0;
    hands.setCharging(wantCharge.id, false);
    return;
  }

  if (pose === 'cross_void' && cooldowns.void <= 0) {
    voidHold += dt;
    if (voidHold >= 0.38) { needReleasePose = 'cross_void'; trigger('void'); return; }
  } else voidHold = 0;

  if (pose === 'two_fists_stagger' && cooldowns.mahoraga <= 0) {
    mahoHold += dt;
    const pct = Math.min(1, mahoHold / 0.42);
    chargeLevel = pct;
    skillColor[0] = 1.0; skillColor[1] = 0.78; skillColor[2] = 0.26;
    hands.setCharging('mahoraga', pct >= 0.5);
    chargeWrap.classList.remove('hidden');
    chargeFill.style.width = `${(pct * 100).toFixed(0)}%`;
    chargeFill.style.background = '#ffd268';
    chargeLbl.textContent = '👊👊 布瑠部由良由良（前後拳構え）...';
    if (mahoHold >= 0.42) { needReleasePose = 'two_fists_stagger'; trigger('mahoraga'); return; }
  } else if (mahoHold > 0) {
    mahoHold = 0;
    chargeLevel = 0;
    if (!activeCharge.id) { chargeWrap.classList.add('hidden'); hands.setCharging(null, false); }
  }
}

modeJujutsuBtn.addEventListener('click', () => setArenaMode('jujutsu'));
modeShadowsBtn.addEventListener('click', () => setArenaMode('ten_shadows'));

camBtn.addEventListener('click', async () => {
  sound.wake?.();
  if (hands.active) {
    hands.stop();
    camBtn.classList.remove('on');
    camBtn.innerHTML = '<span class="dot"></span>カメラ手印: OFF';
    camPip.classList.add('hidden');
    chargeWrap.classList.add('hidden');
    chargeLevel = 0;
    return;
  }
  camBtn.innerHTML = '<span class="dot"></span>起動中...';
  const ok = await hands.start();
  if (ok) {
    camBtn.classList.add('on');
    camBtn.innerHTML = '<span class="dot"></span>カメラ手印: ON';
    camPip.classList.remove('hidden');
  } else {
    camBtn.innerHTML = '<span class="dot"></span>カメラ手印: OFF';
  }
});

sndBtn.addEventListener('click', () => {
  sound.muted = !sound.muted;
  sndBtn.textContent = sound.muted ? '🔇 音OFF' : '🔊 音ON';
});

dbgBtn.addEventListener('click', () => {
  debugMode = (debugMode + 1) % DEBUG_LABELS.length;
  dbgBtn.textContent = DEBUG_LABELS[debugMode];
  toast(`DEBUG_MODE = ${debugMode} (${DEBUG_LABELS[debugMode]})`, false, 1.6);
});

rstBtn.addEventListener('click', resetArena);

window.addEventListener('keydown', (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  sound.wake?.();
  if (e.code === 'Tab') {
    e.preventDefault();
    setArenaMode(arenaMode === 'jujutsu' ? 'ten_shadows' : 'jujutsu');
    return;
  }
  if (e.code === 'KeyD') {
    debugMode = (debugMode + 1) % DEBUG_LABELS.length;
    dbgBtn.textContent = DEBUG_LABELS[debugMode];
    toast(`DEBUG_MODE = ${debugMode} (${DEBUG_LABELS[debugMode]})`, false, 1.6);
    return;
  }
  if (e.code === 'KeyR') { resetArena(); return; }
  if (e.code === 'KeyM') { sndBtn.click(); return; }
  const idx = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9'].indexOf(e.code);
  const list = arenaMode === 'ten_shadows' ? TEN_SHADOWS_TECHNIQUES : TECHNIQUES;
  if (idx >= 0 && idx < list.length) trigger(list[idx].id);
});

let dragStart = null;
canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || isSkillBusy()) return;
  sound.wake?.();
  dragStart = { x: e.clientX, y: e.clientY, t: performance.now() };
});
window.addEventListener('pointerup', (e) => {
  if (!dragStart) return;
  const dx = e.clientX - dragStart.x;
  const dy = e.clientY - dragStart.y;
  const dt = performance.now() - dragStart.t;
  dragStart = null;
  if (!isSkillBusy() && Math.hypot(dx, dy) > 65 && dt < 550) {
    trigger('dismantle', { angle: Math.atan2(-dy, dx) });
  }
});

rebuildDock();
updateBossBar();

let prevT = performance.now();
let elapsed = 0;
let fpsAcc = 0, fpsCnt = 0;

function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, Math.max(0.001, (now - prevT) * 0.001));
  prevT = now;
  elapsed += dt;

  fpsAcc += dt;
  fpsCnt += 1;
  if (fpsAcc >= 0.45) {
    fpsEl.textContent = `${Math.round(fpsCnt / fpsAcc)} FPS · GLSL`;
    fpsAcc = 0;
    fpsCnt = 0;
  }

  if (statusTimer > 0) {
    statusTimer -= dt;
    if (statusTimer <= 0) statusEl.classList.add('hidden');
  }
  if (comboDecay > 0) {
    comboDecay -= dt;
    if (comboDecay <= 0) {
      hitCount = 0;
      comboEl.classList.add('hidden');
    }
  }

  // Boss spring recoil & auto-revive
  bossHitFlash = Math.max(0, bossHitFlash - dt * 3.8);
  bossRecoilVel += (-bossRecoil * 42.0 - bossRecoilVel * 9.5) * dt;
  bossRecoil = Math.max(-1.2, Math.min(1.2, bossRecoil + bossRecoilVel * dt));
  if (bossHp <= 0) {
    bossDeathBreak = Math.min(1.0, bossDeathBreak + dt * 2.2);
    bossReviveT -= dt;
    if (bossReviveT <= 0) {
      bossHp = MAX_HP;
      bossDeathBreak = 0;
      updateBossBar();
      toast('特級呪霊が再び顕現した！', false, 1.8);
    }
  } else {
    bossDeathBreak = Math.max(0, bossDeathBreak - dt * 3.0);
  }
  bossState[0] = bossHp / MAX_HP;
  bossState[1] = bossHitFlash;
  bossState[2] = bossRecoil;
  bossState[3] = bossDeathBreak;

  const pose = hands.update(dt);
  stepHandTechniques(dt, pose);

  if (curSkillId) {
    curSkillAge += dt;
    const prog = Math.min(1, curSkillAge / Math.max(0.2, curSkillDur));
    const env = Math.sin(prog * Math.PI);
    const meta = SKILL_META[curSkillId];
    const tech = TECH_BY_ID[curSkillId];

    if (!curSkillHitFired && prog >= 0.34) {
      curSkillHitFired = true;
      if (meta.impact) impactFlashT = 0.11;
      if (meta.crater) addCrater(meta.crater[0], meta.crater[1], meta.crater[2], meta.crater[3]);
      hitBoss(meta.dmg, meta.hitLbl, tech?.colour || '#f7f6f0', meta.impact);
    }

    skillPhase[0] = prog;
    skillPhase[1] = curSkillAge;
    skillPhase[2] = env;

    if (curSkillAge >= curSkillDur) {
      curSkillId = null;
      curSkillCode = 0;
      skillPhase[0] = 0;
      skillPhase[2] = 0;
    }
  }
  skillPhase[3] = chargeLevel;

  if (voidTtl > 0) voidTtl = Math.max(0, voidTtl - dt);
  if (mahoragaTtl > 0) mahoragaTtl = Math.max(0, mahoragaTtl - dt);
  persistent[0] += ((voidTtl > 0 ? 1 : 0) - persistent[0]) * Math.min(1, dt * 4.5);
  persistent[1] += ((mahoragaTtl > 0 ? 1 : 0) - persistent[1]) * Math.min(1, dt * 3.8);
  persistent[2] += dt * (mahoragaTtl > 0 ? 0.9 : 0.0);
  if (impactFlashT > 0) impactFlashT = Math.max(0, impactFlashT - dt);
  persistent[3] = impactFlashT > 0 ? Math.min(1, impactFlashT / 0.09) : 0;

  slashState[0] += (slashSlideTarget - slashState[0]) * Math.min(1, dt * 5.2);
  slashGlowT = Math.max(0, slashGlowT - dt * 1.15);
  slashState[1] = slashGlowT;
  slashState[3] = curSkillCode === 5 ? skillPhase[0] : 0;

  shakeAmt = Math.max(0, shakeAmt - dt * 3.4);
  fovPunch = Math.max(0, fovPunch - dt * 0.48);
  camOffset[0] = (Math.random() - 0.5) * shakeAmt * 0.65;
  camOffset[1] = (Math.random() - 0.5) * shakeAmt * 0.45;
  camOffset[2] = -fovPunch * 3.5;
  camOffset[3] = fovPunch;

  speedlineT = Math.max(0, speedlineT - dt * 1.35);
  chromaT = Math.max(0, chromaT - dt * 2.0);
  speedlines[0] = speedlineT;
  speedlines[1] = 0.0;
  speedlines[2] = 0.04;
  speedlines[3] = chromaT;

  renderer.render({
    time: elapsed,
    debugMode,
    camOffset,
    bossState,
    craters,
    slashPlane,
    slashState,
    activeSkill: curSkillCode,
    skillPhase,
    skillColor,
    persistent,
    speedlines,
  });
}

requestAnimationFrame(loop);

window.shinjuku = {
  trigger,
  setArenaMode,
  setDebugMode: (m) => { debugMode = ((m | 0) % 5 + 5) % 5; dbgBtn.textContent = DEBUG_LABELS[debugMode]; },
  resetArena,
  getState: () => ({
    arenaMode,
    debugMode,
    bossHp,
    bossKills,
    hitCount,
    curSkillId,
    locked: isSkillBusy(),
    voidActive: voidTtl > 0,
    mahoragaActive: mahoragaTtl > 0,
  }),
};
