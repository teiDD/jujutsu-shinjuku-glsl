// Lightweight 30Hz MediaPipe Hand Sign Tracker for Jujutsu Hand Arena.
// Uses BOTH MediaPipe `worldLandmarks` (undistorted 3D metric coordinates) & `landmarks` (2D screen space)
// + `handedness` for accurate palm-normal, hand orientation, and zero downward-fist Dekopin misfires!
// Supports TWO clean collision-free modes:
//   Mode 1 ('jujutsu'):     7 Jujutsu Kaisen combat techniques (黒閃, 赫, 茈, 穿血, 解, 無量空処, 魔虚羅)
//   Mode 2 ('ten_shadows'): All 9 Ten Shadows shadow-puppet hand signs (玉犬, 鵺, 満象, 蝦蟇, 大蛇, 脱兎, 貫牛, 円鹿, 魔虚羅)
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';

export const TECHNIQUES = [
  { key: '1', id: 'black_flash', pose: 'fist', emoji: '✊', sign: 'グーを前に突き出す', name: '黒閃', sub: 'Black Flash', colour: '#ff2448', desc: 'グーを構えて前に突き出すと黒紅の稲妻が炸裂！' },
  { key: '2', id: 'red', pose: 'point_up', emoji: '☝️', sign: '上準備→前差し出し', name: '術式反転「赫」', sub: 'Red', colour: '#ff3b30', desc: '人差し指を上に立てて準備→前に差し出して発射！' },
  { key: '3', id: 'purple', pose: 'flick_prep', emoji: '👌', sign: 'デコピン用意→弾く', name: '虚式「茈」', sub: 'Hollow Purple', colour: '#b855ff', desc: '拳を上げ親指で中指/人差し指を抑えて準備→弾いて発射！' },
  { key: '4', id: 'blood', pose: 'prayer', emoji: '🙏', sign: '合掌 / 👍', name: '赤血操術「穿血」', sub: 'Piercing Blood', colour: '#e60a28', desc: '両手のひらを合わせて百斂圧縮→高圧の血弾を射出！' },
  { key: '5', id: 'dismantle', pose: 'slash', emoji: '✋', sign: 'パーでスラッシュ', name: '解・空間斬撃', sub: 'Dismantle', colour: '#f2d99d', desc: 'パー(✋)を素早く薙ぐと、その角度で空間ごと両断！' },
  { key: '6', id: 'void', pose: 'cross_void', emoji: '🤞', sign: '指交差 / ✌️', name: '領域展開「無量空処」', sub: 'Unlimited Void', colour: '#7cc8ff', desc: '宇宙空間へ反転し完全停止＆ダメ2倍' },
  { key: '7', id: 'mahoraga', pose: 'two_fists_stagger', emoji: '👊👊', sign: '拳を前後に構える', name: '布瑠部由良由良・魔虚羅', sub: 'Mahoraga', colour: '#ffd268', desc: '両拳を前後に構えて召喚（ゆらゆら＆法輪回転）！' },
];

export const TEN_SHADOWS_TECHNIQUES = [
  { key: '1', id: 'divine_dogs', pose: 'ts_dogs', emoji: '🐺', sign: '親指耳＋横向き犬', name: '玉犬・渾', sub: 'Divine Dogs', colour: '#eef4ff', desc: '親指を耳・指を横へ伸ばす犬の影絵 → 双狼の連撃！' },
  { key: '2', id: 'nue', pose: 'ts_nue', emoji: '🦅', sign: '手首交差で翼を開く', name: '鵺', sub: 'Nue', colour: '#ffc44d', desc: '両手首を交差して翼を広げる影絵 → 雷鳥の落雷！' },
  { key: '3', id: 'max_elephant', pose: 'ts_elephant', emoji: '🐘', sign: '両手を横に重ね伸ばす', name: '満象', sub: 'Max Elephant', colour: '#52c8ff', desc: '両手を水平に重ねて鼻を伸ばす影絵 → 高圧水流放出！' },
  { key: '4', id: 'toad', pose: 'ts_toad', emoji: '🐸', sign: '両手で菱形◇を作る', name: '蝦蟇', sub: 'Toad', colour: '#66d97a', desc: '親指同士を下・人差指同士を上で菱形◇ → 舌の叩きつけ！' },
  { key: '5', id: 'great_serpent', pose: 'ts_serpent', emoji: '🐍', sign: '4指揃え斜め上の蛇頭', name: '大蛇', sub: 'Great Serpent', colour: '#9ee8c4', desc: '片手4本指をピタッと揃えて斜め上へ → 巨大蛇が地中から強襲！' },
  { key: '6', id: 'rabbit_escape', pose: 'ts_rabbit', emoji: '🐇', sign: 'ウサギ耳ピース', name: '脱兎', sub: 'Rabbit Escape', colour: '#fff8ec', desc: 'ウサギ耳の影絵（ピース／重ね耳） → 無数の式神ウサギ乱舞！' },
  { key: '7', id: 'piercing_ox', pose: 'ts_ox', emoji: '🐂', sign: '片手グー＋片手角交差', name: '貫牛', sub: 'Piercing Ox', colour: '#ff7b4a', desc: '片手グーにもう片手を角のように重ねる → 直線猛突進！' },
  { key: '8', id: 'round_deer', pose: 'ts_deer', emoji: '🦌', sign: '下パー上向き＋上カップ', name: '円鹿', sub: 'Round Deer', colour: '#88ffd6', desc: '平たい手のひらを下に・上で丸く受ける → 反転術式の浄化波！' },
  { key: '9', id: 'mahoraga', pose: 'ts_mahoraga', emoji: '☸️', sign: '両拳を前後に構える', name: '魔虚羅', sub: 'Mahoraga', colour: '#ffd268', desc: '両拳を前後に構える → 八握剣異戒神将魔虚羅 召喚！' },
];

export const ALL_TECHNIQUES = [...TECHNIQUES, ...TEN_SHADOWS_TECHNIQUES];
export const TECH_BY_ID = Object.fromEntries(ALL_TECHNIQUES.map((t) => [t.id, t]));
export const TECH_BY_POSE = Object.fromEntries(ALL_TECHNIQUES.map((t) => [t.pose, t]));

const BONES = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20], [0, 17],
];
const TIPS = [4, 8, 12, 16, 20];

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, (a.z ?? 0) - (b.z ?? 0));
function cosAngle(a, b, c) {
  const ux = a.x - b.x, uy = a.y - b.y, uz = (a.z ?? 0) - (b.z ?? 0);
  const vx = c.x - b.x, vy = c.y - b.y, vz = (c.z ?? 0) - (b.z ?? 0);
  const ul = Math.hypot(ux, uy, uz) || 1e-5, vl = Math.hypot(vx, vy, vz) || 1e-5;
  return -(ux * vx + uy * vy + uz * vz) / (ul * vl);
}

const isFistLike = (h) => Boolean(h) && (h.pose === 'fist' || (h.idx < 0.46 && h.mid < 0.46 && h.ring < 0.46 && h.pinky < 0.46));
const isOpenLike = (h) => Boolean(h) && (h.pose === 'open_palm' || h.openScore >= 0.50);

// Extract undistorted 3D metric features from `worldLandmarks` + 2D layout features from `landmarks`!
function analyzeHand(lm, wlm, handedness = 'Right', prevPose = 'none') {
  const m = wlm && wlm.length === 21 ? wlm : lm;
  const wrist = m[0], midMcp = m[9];
  const scale = Math.max(0.03, dist3(wrist, midMcp));

  const ext = (mcp, pip, tip) => {
    const ratio = dist3(m[tip], wrist) / Math.max(dist3(m[pip], wrist), 1e-4);
    const straight = cosAngle(m[mcp], m[pip], m[tip]);
    return clamp((ratio - 0.94) / 0.56, 0, 1) * 0.52 + clamp((straight - 0.12) / 0.78, 0, 1) * 0.48;
  };
  const idx = ext(5, 6, 8);
  const mid = ext(9, 10, 12);
  const ring = ext(13, 14, 16);
  const pinky = ext(17, 18, 20);

  const thumbOut = clamp((dist3(m[4], m[17]) / scale - 0.84) / 0.65, 0, 1);
  const thumbStraight = clamp((cosAngle(m[2], m[3], m[4]) - 0.25) / 0.65, 0, 1);
  const thumb = thumbOut * 0.62 + thumbStraight * 0.38;

  // Hand orientation in undistorted 3D world space (y increases downward in MediaPipe worldLandmarks too)
  const handUpY = (m[0].y - m[9].y) / scale;     // > +0.3 = hand pointing UP, < -0.22 = hand pointing DOWNWARD!
  const handHorizX = (m[9].x - m[0].x) / scale;  // horizontal direction (+right or -left in raw webcam coords)
  const isDownwardHand = handUpY < -0.18;

  // Palm facing normal z-component using (wrist -> idxMcp) x (wrist -> pinkyMcp) + handedness!
  const ax = m[5].x - m[0].x, ay = m[5].y - m[0].y;
  const bx = m[17].x - m[0].x, by = m[17].y - m[0].y;
  const crossZ = ax * by - ay * bx;
  const palmFacingSign = handedness === 'Left' ? -1 : 1;
  const palmFacing = (crossZ * palmFacingSign) / (scale * scale); // > 0 = palm facing camera, < 0 = back of hand

  const thumbAboveIdx = (m[5].y - m[4].y) / scale;
  const thumbUp = clamp((m[2].y - m[4].y) / (scale * 0.72), 0, 1);

  const idxVecY = (m[5].y - m[8].y) / scale;
  const idxVecX = Math.abs(m[8].x - m[5].x) / scale;
  const idxForwardZ = ((m[5].z ?? 0) - (m[8].z ?? 0)) / scale;
  const midForwardZ = ((m[9].z ?? 0) - (m[12].z ?? 0)) / scale;

  // True 3D metric pinch & finger-tightness metrics (NO 4:3 aspect distortion!)
  const idxPinchDist = dist3(m[4], m[8]) / scale;
  const midTipPinch = dist3(m[4], m[12]) / scale;
  const thumbToMidPip = dist3(m[4], m[10]) / scale;
  const thumbToIdxPip = dist3(m[4], m[6]) / scale;
  // Average gap between adjacent extended fingertips (tiny when fingers are pressed flat together like Great Serpent!)
  const fingerSpread = (dist3(m[8], m[12]) + dist3(m[12], m[16]) + dist3(m[16], m[20])) / (3 * scale);

  const up = (v, keep) => v > (keep ? 0.48 : 0.62);
  const dn = (v, keep) => v < (keep ? 0.46 : 0.38);

  const keepFlick = prevPose === 'flick_prep';
  const keepPointUp = prevPose === 'point_up';

  // ---- Jujutsu Mode Single-Hand Classification (with downward-fist Dekopin bug COMPLETELY FIXED!) ----
  const isPointUp = up(idx, keepPointUp)
    && idxVecY >= (keepPointUp ? 0.38 : 0.50)
    && idxVecY >= idxVecX * 0.85
    && dn(mid, keepPointUp) && dn(ring, keepPointUp) && dn(pinky, keepPointUp)
    && (keepPointUp || midTipPinch >= 0.38);

  // Downward-facing fist OR tightly closed fist NEVER enters Dekopin!
  const allCurledTight = idx < 0.36 && mid < 0.36 && ring < 0.36 && pinky < 0.36;

  // Classic middle-finger Dekopin (ONLY when hand is NOT pointing downward AND NOT a tight clenched fist!)
  const thumbPressingMidTip = !isDownwardHand
    && midTipPinch < (keepFlick ? 0.62 : 0.44)
    && mid < (keepFlick ? 0.66 : 0.58)
    && (
      keepFlick
      || (!allCurledTight && (idx > 0.38 || ring > 0.38 || pinky > 0.38))
      || (palmFacing > -0.05 && midTipPinch < 0.34 && midTipPinch < thumbToMidPip * 0.92 && midTipPinch < thumbToIdxPip * 0.92)
    );

  // Index-thumb Dekopin (👌 style — also requires non-downward hand & other fingers clearly raised!)
  const isIdxFlickPrep = !isDownwardHand
    && idxPinchDist < (keepFlick ? 0.62 : 0.46)
    && (keepFlick ? (mid + ring + pinky > 0.90) : (mid > 0.48 && ring > 0.42));

  let pose = 'neutral';
  let flickMode = null;

  if (isPointUp) {
    pose = 'point_up';
  } else if (isDownwardHand && idx < 0.45 && mid < 0.45 && ring < 0.45 && pinky < 0.45) {
    // Downward-pointing fist cleanly registers as 'fist' (NEVER Dekopin!)
    pose = 'fist';
  } else if (thumbPressingMidTip || isIdxFlickPrep) {
    pose = 'flick_prep';
    flickMode = (thumbPressingMidTip && midTipPinch <= idxPinchDist + 0.06) ? 'middle' : 'index';
  } else if (up(thumb, prevPose === 'shaka') && up(pinky, prevPose === 'shaka') && dn(idx, prevPose === 'shaka') && dn(mid, prevPose === 'shaka') && dn(ring, prevPose === 'shaka')) {
    pose = 'shaka';
  } else if (
    thumbStraight > (prevPose === 'thumbs_up' ? 0.52 : 0.66)
    && thumbUp > (prevPose === 'thumbs_up' ? 0.54 : 0.68)
    && thumbAboveIdx > (prevPose === 'thumbs_up' ? 0.30 : 0.44)
    && dn(idx, prevPose === 'thumbs_up') && dn(mid, prevPose === 'thumbs_up') && dn(ring, prevPose === 'thumbs_up') && dn(pinky, prevPose === 'thumbs_up')
  ) {
    pose = 'thumbs_up';
  } else if (dn(idx, prevPose === 'fist') && dn(mid, prevPose === 'fist') && dn(ring, prevPose === 'fist') && dn(pinky, prevPose === 'fist')) {
    pose = 'fist';
  } else if (up(idx, prevPose === 'cross_void') && up(mid, prevPose === 'cross_void') && dn(ring, prevPose === 'cross_void') && dn(pinky, prevPose === 'cross_void')) {
    pose = 'cross_void';
  } else if (idx > 0.60 && mid > 0.60 && ring > 0.56 && pinky > 0.52) {
    pose = 'open_palm';
  } else {
    pose = 'neutral';
  }

  // 2D image-plane coordinates (mirrored X for screen matching)
  const palmX = 1 - (lm[0].x + lm[5].x + lm[9].x + lm[13].x + lm[17].x) / 5;
  const palmY = (lm[0].y + lm[5].y + lm[9].y + lm[13].y + lm[17].y) / 5;
  const wristX = 1 - lm[0].x, wristY = lm[0].y;
  const tipX = 1 - (lm[8].x + lm[12].x) * 0.5;
  const tipY = (lm[8].y + lm[12].y) * 0.5;
  const thumbTipX = 1 - lm[4].x, thumbTipY = lm[4].y;
  const idxTipX = 1 - lm[8].x, idxTipY = lm[8].y;
  const openScore = (idx + mid + ring + pinky) * 0.25;

  let minX = 1, maxX = 0, minY = 1, maxY = 0;
  for (let i = 0; i < lm.length; i++) {
    if (lm[i].x < minX) minX = lm[i].x;
    if (lm[i].x > maxX) maxX = lm[i].x;
    if (lm[i].y < minY) minY = lm[i].y;
    if (lm[i].y > maxY) maxY = lm[i].y;
  }
  const fistSpan = Math.hypot(maxX - minX, maxY - minY);
  // 2D hand direction vector (wrist -> mid fingertip, mirrored X, Y upward)
  const dir2X = (1 - lm[12].x) - wristX;
  const dir2Y = wristY - lm[12].y;
  const dir2Len = Math.hypot(dir2X, dir2Y) || 1e-4;

  return {
    pose, flickMode, palmX, palmY, wristX, wristY, tipX, tipY, thumbTipX, thumbTipY, idxTipX, idxTipY,
    dir2X: dir2X / dir2Len, dir2Y: dir2Y / dir2Len,
    openScore, fistSpan, scale, handUpY, handHorizX, isDownwardHand, palmFacing, fingerSpread,
    idx, mid, ring, pinky, thumb, thumbUp, thumbAboveIdx,
    idxVecY, idxVecX, idxForwardZ, midForwardZ, idxPinchDist, midTipPinch, lm,
  };
}

// ---- Dedicated Ten Shadows (十種影法術) 9-Shikigami Shadow-Puppet Classifier ----
// Cleanly separates all 9 shadow-puppet hand signs from the canonical chart!
function classifyTenShadows(hands, stablePose) {
  if (!hands.length) return 'none';

  // ---- TWO-HAND SHADOW PUPPETS (Mahoraga, Piercing Ox, Toad, Nue, Round Deer, Max Elephant, Rabbit, Dogs) ----
  if (hands.length >= 2) {
    const a = hands[0], b = hands[1];
    const palmDist = Math.hypot(a.palmX - b.palmX, a.palmY - b.palmY);
    const wristDist = Math.hypot(a.wristX - b.wristX, a.wristY - b.wristY);
    const tipDist = Math.hypot(a.tipX - b.tipX, a.tipY - b.tipY);
    const thumbTipDist = Math.hypot(a.thumbTipX - b.thumbTipX, a.thumbTipY - b.thumbTipY);
    const idxTipDist = Math.hypot(a.idxTipX - b.idxTipX, a.idxTipY - b.idxTipY);
    const dy = Math.abs(a.palmY - b.palmY);
    const dx = Math.abs(a.palmX - b.palmX);

    // 9. 魔虚羅 (Mahoraga): BOTH hands are clenched fists held upward / staggered front & back!
    if (isFistLike(a) && isFistLike(b)) {
      const big = Math.max(a.fistSpan, b.fistSpan);
      const small = Math.max(0.04, Math.min(a.fistSpan, b.fistSpan));
      const sizeRatio = big / small;
      const zDiff = Math.abs((a.lm[0].z ?? 0) - (b.lm[0].z ?? 0));
      const was = stablePose === 'ts_mahoraga';
      const staggered = sizeRatio >= (was ? 1.06 : 1.12) || zDiff >= 0.032 || dy >= 0.055 || palmDist < 0.24;
      return staggered ? 'ts_mahoraga' : 'two_fists_flat';
    }

    // 7. 貫牛 (Piercing Ox): ONE clenched fist underneath + ONE non-fist hand crossing above like bull horns!
    if ((isFistLike(a) && !isFistLike(b)) || (!isFistLike(a) && isFistLike(b))) {
      const fistH = isFistLike(a) ? a : b;
      const hornH = isFistLike(a) ? b : a;
      if (palmDist < 0.34 && hornH.palmY <= fistH.palmY + 0.08) {
        return 'ts_ox';
      }
    }

    // 6. 脱兎 (Rabbit Escape): Either hand clearly showing rabbit-ears V (idx + mid up, ring + pinky curled)
    if (a.pose === 'cross_void' || b.pose === 'cross_void') {
      return 'ts_rabbit';
    }

    // 4. 蝦蟇 (Toad): Diamond frame ◇ — both thumbs touch at bottom AND both index/middle tips touch at top!
    const thumbsBelowIdx = ((a.thumbTipY + b.thumbTipY) * 0.5) > ((a.idxTipY + b.idxTipY) * 0.5) + 0.04;
    if (
      thumbTipDist < (stablePose === 'ts_toad' ? 0.17 : 0.13)
      && idxTipDist < (stablePose === 'ts_toad' ? 0.19 : 0.15)
      && thumbsBelowIdx
      && palmDist > 0.09
    ) {
      return 'ts_toad';
    }

    // 2. 鵺 (Nue): Crossed-wrist bird wings — wrists close together, open fingertips fanned WIDE left & right!
    const fannedApart = tipDist > wristDist + 0.13 && Math.abs(a.tipX - b.tipX) > 0.24;
    const thumbsNearCenter = thumbTipDist < 0.22 || wristDist < 0.22;
    if (isOpenLike(a) && isOpenLike(b) && wristDist < 0.26 && fannedApart && thumbsNearCenter) {
      return 'ts_nue';
    }

    // 8. 円鹿 (Round Deer): Stacked vertically (upper hand cupped/open above a flat horizontal lower palm!)
    const upper = a.palmY < b.palmY ? a : b;
    const lower = a.palmY < b.palmY ? b : a;
    const lowerFlat = Math.abs(lower.dir2X) > Math.abs(lower.dir2Y) * 1.15 && lower.openScore >= 0.42;
    const upperCurvedUp = upper.openScore >= 0.26 && upper.dir2Y > -0.25;
    if (dy >= 0.075 && dx <= 0.24 && lowerFlat && upperCurvedUp) {
      return 'ts_deer';
    }

    // 3. 満象 (Max Elephant): Both hands layered horizontally pointing the SAME sideways direction (long trunk!)
    const sameSideways = (a.dir2X * b.dir2X > 0.45) && Math.abs(a.dir2X) > Math.abs(a.dir2Y) * 1.1 && Math.abs(b.dir2X) > Math.abs(b.dir2Y) * 1.1;
    if (palmDist < 0.26 && sameSideways && a.openScore >= 0.42 && b.openScore >= 0.42) {
      return 'ts_elephant';
    }

    // 1. 玉犬 (Divine Dogs — 2-hand overlapped dog head: thumb ear sticking UP + horizontal snout!)
    const dogHand = [a, b].find((h) => Math.abs(h.dir2X) > Math.abs(h.dir2Y) * 1.15 && h.thumbUp > 0.45 && h.idx > 0.45 && h.mid > 0.45);
    if (dogHand && palmDist < 0.30) {
      return 'ts_dogs';
    }
  }

  // ---- SINGLE-HAND SHADOW PUPPETS (Great Serpent, Divine Dogs 1-hand, Rabbit Escape 1-hand) ----
  const h = hands[0];
  // 6. 脱兎 (Rabbit Escape — 1-hand bunny ears V-sign!)
  if (h.pose === 'cross_void') return 'ts_rabbit';

  // 1. 玉犬 (Divine Dogs — 1-hand horizontal dog head: fingers extended sideways + thumb sticking straight UP as ear!)
  const isHorizSnout = Math.abs(h.dir2X) > Math.abs(h.dir2Y) * 1.25;
  if (isHorizSnout && h.idx > 0.55 && h.mid > 0.55 && h.thumbUp > 0.52 && h.thumbAboveIdx > 0.14) {
    return 'ts_dogs';
  }

  // 5. 大蛇 (Great Serpent — 4 fingers pressed tightly together flat like a sleek blade angled diagonally upward!)
  const isDiagonal = h.dir2Y > 0.22 && Math.abs(h.dir2X) > 0.24;
  if (h.idx > 0.62 && h.mid > 0.62 && h.ring > 0.58 && h.pinky > 0.54 && h.fingerSpread < (stablePose === 'ts_serpent' ? 0.42 : 0.33) && isDiagonal) {
    return 'ts_serpent';
  }

  // 9. 魔虚羅 1-hand fallback (🤙)
  if (h.pose === 'shaka') return 'ts_mahoraga';

  return 'neutral';
}

export function createHandTracker({ video, canvas, badgeEl, onStatus, onSlash, onPunch, onRedFire, onPurpleFlick }) {
  const ctx = canvas.getContext('2d');
  let landmarker = null;
  let stream = null;
  let active = false;
  let loading = false;
  let lastInferMs = 0;
  let lastVideoTime = -1;
  let cachedHands = [];

  let mode = 'jujutsu'; // 'jujutsu' | 'ten_shadows'
  let stablePose = 'none';
  let candPose = 'none';
  let candTime = 0;
  let synthPose = null;

  let skillLocked = false;
  let lockLabel = '';
  let lockColor = '#f2d99d';
  let chargingKind = null;
  let chargeReady = false;
  let unlockGrace = 0;

  let redBaseSpan = 0, redPrepHeld = 0, redFireViz = null;
  let activeFlickMode = 'middle', purplePrepHeld = 0, purpleMinPinch = 0.4, purpleBaseExt = 0.25, purpleFlickViz = null;
  let prepHandPos = null;

  const trail = [];
  let slashCd = 0, lastTrailSec = 0, openSteadyTime = 0, lastSlashViz = null, liveSpeed = 0, fastMoveHold = 0;
  const fistTrail = [];
  let punchCd = 0, lastFistSec = 0, fistSteadyTime = 0, lastPunchViz = null;

  function clearMotion() {
    trail.length = 0; fistTrail.length = 0;
    liveSpeed = 0; fastMoveHold = 0; openSteadyTime = 0; fistSteadyTime = 0;
  }

  function setMode(nextMode) {
    mode = nextMode === 'ten_shadows' ? 'ten_shadows' : 'jujutsu';
    stablePose = 'none'; candPose = 'none'; candTime = 0;
    clearMotion();
    redPrepHeld = 0; purplePrepHeld = 0; prepHandPos = null;
  }

  function setLocked(locked, label = '', color = '#f2d99d') {
    if (skillLocked && !locked) {
      unlockGrace = 0.28;
      clearMotion();
      candPose = stablePose; candTime = 0;
    }
    skillLocked = Boolean(locked);
    lockLabel = label; lockColor = color;
    if (skillLocked) { clearMotion(); redPrepHeld = 0; purplePrepHeld = 0; prepHandPos = null; }
  }

  function setCharging(kind = null, ready = false) {
    const prev = chargingKind;
    chargingKind = kind; chargeReady = Boolean(ready);
    if (kind) clearMotion();
    if (kind !== 'red') { redPrepHeld = 0; redBaseSpan = 0; }
    if (kind !== 'purple') { purplePrepHeld = 0; purpleMinPinch = 0.4; purpleBaseExt = 0.25; }
    if (!kind) prepHandPos = null;
    if (prev && !kind) unlockGrace = Math.max(unlockGrace, 0.16);
  }

  async function probeAsset(url, forbidHtml = true) {
    try {
      const r = await fetch(url, { method: 'HEAD' });
      if (!r.ok) return false;
      const ct = (r.headers.get('content-type') || '').toLowerCase();
      if (forbidHtml && ct.includes('text/html')) return false;
      return true;
    } catch {
      return false;
    }
  }

  async function loadModel() {
    if (landmarker) return landmarker;
    onStatus?.('MediaPipe モデル読込中...');

    const wasmBases = [];
    if (await probeAsset('./mediapipe/wasm/vision_wasm_internal.js', true)) {
      wasmBases.push('./mediapipe/wasm');
    }
    wasmBases.push(
      'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.32/wasm',
      'https://unpkg.com/@mediapipe/tasks-vision@0.10.32/wasm',
    );

    const modelPaths = [];
    if (await probeAsset('./mediapipe/hand_landmarker.task', true)) {
      modelPaths.push('./mediapipe/hand_landmarker.task');
    }
    modelPaths.push(
      'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
    );

    let err0 = null;
    for (const wasmBase of wasmBases) {
      let vision;
      try {
        vision = await FilesetResolver.forVisionTasks(wasmBase);
      } catch (e) {
        err0 = e;
        continue;
      }
      for (const modelAssetPath of modelPaths) {
        for (const delegate of ['GPU', 'CPU']) {
          try {
            landmarker = await HandLandmarker.createFromOptions(vision, {
              baseOptions: { modelAssetPath, delegate },
              runningMode: 'VIDEO',
              numHands: 2,
              minHandDetectionConfidence: 0.48,
              minHandPresenceConfidence: 0.40,
              minTrackingConfidence: 0.36,
            });
            return landmarker;
          } catch (e) { err0 = e; }
        }
      }
    }
    throw err0 ?? new Error('MediaPipe init failed');
  }

  async function start() {
    if (active || loading) return true;
    loading = true;
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Webカメラが利用できません');
      const [s] = await Promise.all([
        navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 320 }, height: { ideal: 240 }, frameRate: { ideal: 30 }, facingMode: 'user' }, audio: false }),
        loadModel(),
      ]);
      stream = s;
      video.srcObject = stream;
      await video.play();
      active = true;
      lastVideoTime = -1;
      onStatus?.('カメラ起動！ 上部タブで「呪術バトル / 十種影法術」を切替可能');
      return true;
    } catch (err) {
      stop();
      const msg = err?.name === 'NotAllowedError'
        ? 'カメラ許可が拒否されました。ブラウザで許可してから再試行してください。'
        : err?.name === 'NotFoundError'
          ? 'Webカメラが見つかりませんでした（キーボード 1〜9 や画面ボタンでも遊べます）'
          : `カメラエラー: ${err?.message ?? err}`;
      onStatus?.(msg, true);
      return false;
    } finally {
      loading = false;
    }
  }

  function stop() {
    active = false;
    if (stream) { for (const tr of stream.getTracks()) tr.stop(); stream = null; }
    video.srcObject = null;
    cachedHands = [];
    stablePose = 'none'; candPose = 'none'; candTime = 0;
    clearMotion();
  }

  function drawPip(hands, pose) {
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    if (stream && video.readyState >= 2) {
      ctx.save();
      ctx.translate(w, 0); ctx.scale(-1, 1);
      ctx.drawImage(video, 0, 0, w, h);
      ctx.restore();
      ctx.fillStyle = skillLocked ? 'rgba(12, 8, 28, 0.42)' : 'rgba(8, 6, 20, 0.24)';
      ctx.fillRect(0, 0, w, h);
    } else {
      ctx.fillStyle = '#0d091c';
      ctx.fillRect(0, 0, w, h);
    }

    const tech = TECH_BY_POSE[pose];
    const col = skillLocked ? lockColor : (tech?.colour ?? '#f2d99d');
    for (const hand of hands) {
      const lm = hand.lm;
      if (!lm) continue;
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.2;
      ctx.shadowColor = col;
      ctx.shadowBlur = 7;
      ctx.beginPath();
      for (const [a, b] of BONES) {
        ctx.moveTo((1 - lm[a].x) * w, lm[a].y * h);
        ctx.lineTo((1 - lm[b].x) * w, lm[b].y * h);
      }
      ctx.stroke();
      for (let i = 0; i < lm.length; i++) {
        const tip = TIPS.includes(i);
        ctx.fillStyle = tip ? '#fff6dc' : col;
        ctx.beginPath();
        ctx.arc((1 - lm[i].x) * w, lm[i].y * h, tip ? 3.2 : 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
      if (mode === 'jujutsu' && (chargingKind === 'purple' || hand.pose === 'flick_prep')) {
        const fingerIdx = (hand.flickMode ?? activeFlickMode) === 'middle' ? 12 : 8;
        ctx.strokeStyle = '#d488ff';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc((1 - (lm[4].x + lm[fingerIdx].x) * 0.5) * w, ((lm[4].y + lm[fingerIdx].y) * 0.5) * h, 11, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (mode === 'jujutsu' && trail.length >= 2) {
      ctx.save();
      ctx.strokeStyle = liveSpeed > 0.55 ? 'rgba(246, 214, 142, 0.92)' : 'rgba(246, 214, 142, 0.45)';
      ctx.lineWidth = liveSpeed > 0.55 ? 4 : 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      trail.forEach((p, idx) => { if (idx === 0) ctx.moveTo(p.x * w, p.y * h); else ctx.lineTo(p.x * w, p.y * h); });
      ctx.stroke();
      ctx.restore();
    }
    if (lastSlashViz && lastSlashViz.ttl > 0) {
      const a = Math.min(1, lastSlashViz.ttl / 0.35);
      ctx.save(); ctx.strokeStyle = `rgba(245, 214, 143, ${a})`; ctx.lineWidth = 5 * a; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(lastSlashViz.x0 * w, lastSlashViz.y0 * h); ctx.lineTo(lastSlashViz.x1 * w, lastSlashViz.y1 * h); ctx.stroke(); ctx.restore();
    }
    for (const ringViz of [
      lastPunchViz && { ...lastPunchViz, rgb: '255, 24, 68' },
      redFireViz && { ...redFireViz, rgb: '255, 68, 48' },
      purpleFlickViz && { ...purpleFlickViz, rgb: '192, 92, 255' },
    ]) {
      if (!ringViz || ringViz.ttl <= 0) continue;
      const a = Math.min(1, ringViz.ttl / 0.4), rad = (1.15 - a * 0.7) * 44;
      ctx.save(); ctx.strokeStyle = `rgba(${ringViz.rgb}, ${a})`; ctx.lineWidth = 4 * a;
      ctx.beginPath(); ctx.arc(ringViz.x * w, ringViz.y * h, rad, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }

    if (badgeEl) {
      if (skillLocked) {
        badgeEl.style.setProperty('--c', lockColor);
        badgeEl.innerHTML = `<span class="em">⏳</span><span>発動中: ${lockLabel}</span>`;
      } else if (mode === 'ten_shadows') {
        if (pose === 'two_fists_flat') {
          badgeEl.style.setProperty('--c', '#ffd268');
          badgeEl.innerHTML = `<span class="em">☸️</span><span>両拳を前後にずらすと魔虚羅！</span>`;
        } else if (tech) {
          badgeEl.style.setProperty('--c', tech.colour);
          badgeEl.innerHTML = `<span class="em">${tech.emoji}</span><span>影絵認識: ${tech.name}</span>`;
        } else {
          badgeEl.style.setProperty('--c', '#b4aec8');
          badgeEl.innerHTML = `<span class="em">🌑</span><span>十種影法術の影絵を結ぶ</span>`;
        }
      } else if (chargingKind === 'red') {
        badgeEl.style.setProperty('--c', '#ff3b30');
        badgeEl.innerHTML = `<span class="em">☝️</span><span>${chargeReady ? '赫 準備OK！指を前に差し出して発射' : '赫 準備中（指を上）...'}</span>`;
      } else if (chargingKind === 'purple') {
        badgeEl.style.setProperty('--c', '#c05cff');
        badgeEl.innerHTML = `<span class="em">👌</span><span>${chargeReady ? '茈 準備OK！弾いて発射！' : '茈 デコピン用意中...'}</span>`;
      } else if (chargingKind === 'mahoraga') {
        badgeEl.style.setProperty('--c', '#ffd268');
        badgeEl.innerHTML = `<span class="em">👊👊</span><span>布瑠部由良由良（前後拳構え）...</span>`;
      } else if (pose === 'two_fists_flat') {
        badgeEl.style.setProperty('--c', '#ffd268');
        badgeEl.innerHTML = `<span class="em">👊👊</span><span>両拳を前後にずらして構えると魔虚羅！</span>`;
      } else if (pose === 'fist') {
        badgeEl.style.setProperty('--c', '#ff2448');
        badgeEl.innerHTML = `<span class="em">✊</span><span>黒閃 構え — 前に突き出せ！</span>`;
      } else if (tech) {
        badgeEl.style.setProperty('--c', tech.colour);
        badgeEl.innerHTML = `<span class="em">${tech.emoji}</span><span>${tech.name}</span>`;
      } else if (pose === 'open_palm') {
        badgeEl.style.setProperty('--c', '#f2d99d');
        badgeEl.innerHTML = `<span class="em">✋</span><span>パー: 速く振ると「解」/ 待機</span>`;
      } else {
        badgeEl.style.setProperty('--c', '#b4aec8');
        badgeEl.innerHTML = `<span class="em">👁️</span><span>印をはっきり結ぶ（1術式ずつ）</span>`;
      }
    }
  }

  function checkRedForwardFire(hand, stepDt) {
    if (skillLocked || chargingKind !== 'red' || !hand) return false;
    if (hand.pose === 'point_up') {
      redPrepHeld += stepDt;
      prepHandPos = { x: hand.palmX, y: hand.palmY };
      redBaseSpan = redBaseSpan === 0 ? hand.fistSpan : Math.min(redBaseSpan, hand.fistSpan * 0.96 + redBaseSpan * 0.04);
      return false;
    }
    if (redPrepHeld < 0.16) return false;
    const otherFingersCurled = hand.mid < 0.54 && hand.ring < 0.54 && hand.pinky < 0.54;
    if (!otherFingersCurled) return false;
    const pointedForward = hand.idxVecY <= 0.36 && (hand.idxForwardZ >= 0.08 || hand.idx >= 0.38 || hand.fistSpan >= redBaseSpan * 1.06);
    const thrustForward = redBaseSpan > 0.05 && hand.fistSpan >= redBaseSpan * 1.22 && hand.fistSpan >= 0.16;
    if (pointedForward || thrustForward) {
      redFireViz = { x: hand.palmX, y: hand.palmY, ttl: 0.42 };
      redPrepHeld = 0; redBaseSpan = 0; prepHandPos = null;
      clearMotion(); onRedFire?.();
      return true;
    }
    return false;
  }

  function checkPurpleFlickFire(hand, stepDt) {
    if (skillLocked || chargingKind !== 'purple' || !hand) return false;
    if (hand.pose === 'flick_prep') {
      purplePrepHeld += stepDt;
      prepHandPos = { x: hand.palmX, y: hand.palmY };
      if (hand.flickMode) activeFlickMode = hand.flickMode;
      const curPinch = activeFlickMode === 'middle' ? hand.midTipPinch : hand.idxPinchDist;
      const curExt = activeFlickMode === 'middle' ? hand.mid : hand.idx;
      purpleMinPinch = purplePrepHeld <= stepDt * 1.5 ? curPinch : Math.min(purpleMinPinch, curPinch);
      purpleBaseExt = purplePrepHeld <= stepDt * 1.5 ? curExt : Math.min(purpleBaseExt, curExt);
      return false;
    }
    if (purplePrepHeld < 0.14) return false;
    const midSnap = activeFlickMode === 'middle'
      && hand.midTipPinch >= Math.max(0.56, purpleMinPinch + 0.22)
      && (hand.mid >= 0.44 || hand.mid >= purpleBaseExt + 0.20 || hand.midForwardZ >= 0.10 || hand.openScore >= 0.48);
    const idxSnap = activeFlickMode === 'index'
      && hand.idxPinchDist >= Math.max(0.58, purpleMinPinch + 0.22)
      && (hand.idx >= 0.44 || hand.idx >= purpleBaseExt + 0.20 || hand.openScore >= 0.50);
    const openSnap = hand.pose === 'open_palm' && hand.midTipPinch >= 0.65 && hand.idxPinchDist >= 0.65;
    if (midSnap || idxSnap || openSnap) {
      purpleFlickViz = { x: hand.tipX, y: hand.tipY, ttl: 0.45 };
      purplePrepHeld = 0; prepHandPos = null;
      clearMotion(); onPurpleFlick?.();
      return true;
    }
    return false;
  }

  function trackOpenPalmSlash(hand, nowSec, stepDt) {
    if (skillLocked || chargingKind || unlockGrace > 0) { trail.length = 0; liveSpeed = 0; openSteadyTime = 0; return false; }
    const isOpen = hand && (hand.pose === 'open_palm' || (hand.openScore >= 0.56 && hand.pose === 'neutral'));
    if (!isOpen) { openSteadyTime = 0; if (nowSec - lastTrailSec > 0.08) { trail.length = 0; liveSpeed = 0; } return false; }
    openSteadyTime += stepDt;
    if (openSteadyTime < 0.07) return false;
    const x = hand.palmX * 0.45 + hand.tipX * 0.55, y = hand.palmY * 0.45 + hand.tipY * 0.55;
    trail.push({ x, y, t: nowSec }); lastTrailSec = nowSec;
    while (trail.length > 0 && nowSec - trail[0].t > 0.26) trail.shift();
    if (trail.length < 2) { liveSpeed = 0; return false; }
    const p1 = trail[trail.length - 1];
    let best = null, maxSpd = 0, pathLen = 0;
    for (let i = trail.length - 2; i >= 0; i--) {
      const p0 = trail[i];
      pathLen += Math.hypot(trail[i + 1].x - p0.x, trail[i + 1].y - p0.y);
      const dtSpan = p1.t - p0.t;
      if (dtSpan < 0.028) continue;
      const straight = Math.hypot(p1.x - p0.x, p1.y - p0.y), speed = straight / dtSpan, linearity = straight / Math.max(pathLen, 1e-4);
      if (speed > maxSpd) maxSpd = speed;
      if (straight >= 0.135 && speed >= 0.84 && linearity >= 0.70) { if (!best || straight > best.straight) best = { p0, p1, straight, speed }; }
    }
    liveSpeed = maxSpd;
    if (best && slashCd <= 0) {
      const { p0, straight, speed } = best;
      const mapU = (v) => clamp((v - 0.14) / 0.72, 0.05, 0.95), mapV = (v) => clamp(1 - (v - 0.14) / 0.72, 0.06, 0.94);
      let ax = mapU(p0.x), ay = mapV(p0.y), bx = mapU(p1.x), by = mapV(p1.y);
      const ux = bx - ax, uy = by - ay, ul = Math.hypot(ux, uy) || 1;
      ax = clamp(ax - (ux / ul) * 0.22, 0.02, 0.98); ay = clamp(ay - (uy / ul) * 0.22, 0.03, 0.97);
      bx = clamp(bx + (ux / ul) * 0.22, 0.02, 0.98); by = clamp(by + (uy / ul) * 0.22, 0.03, 0.97);
      lastSlashViz = { x0: p0.x, y0: p0.y, x1: p1.x, y1: p1.y, ttl: 0.45 };
      slashCd = 0.5; clearMotion();
      onSlash?.({ ax, ay, bx, by, angle: Math.atan2(by - ay, bx - ax), speed, heavy: speed >= 1.55 || straight >= 0.25 });
      return true;
    }
    return maxSpd > 0.62;
  }

  function trackFistPunch(hand, nowSec, stepDt) {
    if (skillLocked || chargingKind || unlockGrace > 0) { fistTrail.length = 0; fistSteadyTime = 0; return; }
    const isFist = hand && hand.pose === 'fist' && hand.openScore < 0.30;
    if (!isFist) { fistSteadyTime = 0; if (nowSec - lastFistSec > 0.08) fistTrail.length = 0; return; }
    fistSteadyTime += stepDt;
    if (fistSteadyTime < 0.10) return;
    fistTrail.push({ span: hand.fistSpan, x: hand.palmX, y: hand.palmY, t: nowSec }); lastFistSec = nowSec;
    while (fistTrail.length > 0 && nowSec - fistTrail[0].t > 0.28) fistTrail.shift();
    if (punchCd > 0 || fistTrail.length < 2) return;
    const p1 = fistTrail[fistTrail.length - 1];
    let best = null;
    for (let i = fistTrail.length - 2; i >= 0; i--) {
      const p0 = fistTrail[i], dtSpan = p1.t - p0.t;
      if (dtSpan < 0.028) continue;
      const ratio = p1.span / Math.max(p0.span, 0.05), rate = (ratio - 1.0) / dtSpan;
      if (ratio >= 1.24 && rate >= 1.15 && p1.span >= 0.17) { if (!best || ratio > best.ratio) best = { ratio, rate, p1 }; }
    }
    if (best) {
      lastPunchViz = { x: p1.x, y: p1.y, ttl: 0.42 };
      punchCd = 0.55; clearMotion();
      onPunch?.({ ratio: best.ratio, rate: best.rate, heavy: best.ratio >= 1.44 || best.rate >= 2.2 });
    }
  }

  function update(dt) {
    slashCd = Math.max(0, slashCd - dt); punchCd = Math.max(0, punchCd - dt);
    fastMoveHold = Math.max(0, fastMoveHold - dt); unlockGrace = Math.max(0, unlockGrace - dt);
    if (lastSlashViz) { lastSlashViz.ttl = Math.max(0, lastSlashViz.ttl - dt); if (lastSlashViz.ttl <= 0) lastSlashViz = null; }
    if (lastPunchViz) { lastPunchViz.ttl = Math.max(0, lastPunchViz.ttl - dt); if (lastPunchViz.ttl <= 0) lastPunchViz = null; }
    if (redFireViz) { redFireViz.ttl = Math.max(0, redFireViz.ttl - dt); if (redFireViz.ttl <= 0) redFireViz = null; }
    if (purpleFlickViz) { purpleFlickViz.ttl = Math.max(0, purpleFlickViz.ttl - dt); if (purpleFlickViz.ttl <= 0) purpleFlickViz = null; }

    let raw = 'none';
    if (synthPose) {
      raw = synthPose;
      drawPip([], stablePose);
    } else if (active && landmarker && video.readyState >= 2) {
      const now = performance.now();
      if (video.currentTime !== lastVideoTime && now - lastInferMs >= 33) {
        const inferDt = Math.min(0.1, (now - lastInferMs) / 1000 || 0.033);
        lastVideoTime = video.currentTime; lastInferMs = now;
        try {
          const res = landmarker.detectForVideo(video, now);
          const lms = res?.landmarks ?? [];
          const wlms = res?.worldLandmarks ?? [];
          const hds = res?.handedness ?? res?.handednesses ?? [];
          cachedHands = lms.map((lm, i) => analyzeHand(lm, wlms[i], hds[i]?.[0]?.categoryName ?? 'Right', stablePose));
        } catch { /* skip frame */ }

        if (mode === 'jujutsu') {
          const nowSec = now * 0.001;
          let fast = false;
          let primary = cachedHands[0] ?? null;
          if (cachedHands.length >= 2) {
            if (prepHandPos && (chargingKind === 'red' || chargingKind === 'purple')) {
              const d0 = Math.hypot(cachedHands[0].palmX - prepHandPos.x, cachedHands[0].palmY - prepHandPos.y);
              const d1 = Math.hypot(cachedHands[1].palmX - prepHandPos.x, cachedHands[1].palmY - prepHandPos.y);
              primary = d0 <= d1 ? cachedHands[0] : cachedHands[1];
            } else {
              primary = (cachedHands[0].pose !== 'open_palm' && cachedHands[0].pose !== 'neutral') ? cachedHands[0] : cachedHands[1];
            }
          }
          let firedTwoStage = false;
          if (chargingKind === 'red' && primary) firedTwoStage = checkRedForwardFire(primary, inferDt);
          else if (chargingKind === 'purple' && primary) firedTwoStage = checkPurpleFlickFire(primary, inferDt);

          if (!firedTwoStage && !chargingKind && !skillLocked) {
            if (cachedHands.length === 1) {
              fast = trackOpenPalmSlash(cachedHands[0], nowSec, inferDt);
              trackFistPunch(cachedHands[0], nowSec, inferDt);
            } else if (cachedHands.length >= 2) {
              const a = cachedHands[0], b = cachedHands[1];
              const twoDist = Math.hypot(a.palmX - b.palmX, a.palmY - b.palmY);
              const twoSeal = (isFistLike(a) && isFistLike(b)) || twoDist < 0.32;
              if (!twoSeal) {
                const openH = a.openScore >= b.openScore ? a : b;
                const fistH = a.openScore <= b.openScore ? a : b;
                fast = trackOpenPalmSlash(openH, nowSec, inferDt);
                trackFistPunch(fistH, nowSec, inferDt);
              } else clearMotion();
            } else if (nowSec - lastTrailSec > 0.10) clearMotion();
            if (fast) fastMoveHold = 0.16;
          }
        }
      }

      if (mode === 'ten_shadows') {
        raw = classifyTenShadows(cachedHands, stablePose);
      } else if (fastMoveHold > 0 || (lastSlashViz && lastSlashViz.ttl > 0.2)) {
        raw = 'open_palm';
      } else if (cachedHands.length === 0) {
        raw = 'none';
      } else if (cachedHands.length === 1) {
        const p = cachedHands[0].pose;
        if (p === 'shaka') raw = 'two_fists_stagger';
        else if (p === 'thumbs_up') raw = 'prayer';
        else raw = p;
      } else {
        const a = cachedHands[0], b = cachedHands[1];
        const dist = Math.hypot(a.palmX - b.palmX, a.palmY - b.palmY);
        if (isFistLike(a) && isFistLike(b)) {
          const bigSpan = Math.max(a.fistSpan, b.fistSpan), smallSpan = Math.max(0.04, Math.min(a.fistSpan, b.fistSpan));
          const sizeRatio = bigSpan / smallSpan, zDiff = Math.abs((a.lm[0].z ?? 0) - (b.lm[0].z ?? 0));
          const dy = Math.abs(a.palmY - b.palmY), dx = Math.abs(a.palmX - b.palmX);
          const wasStagger = stablePose === 'two_fists_stagger';
          const staggered = sizeRatio >= (wasStagger ? 1.07 : 1.13) || zDiff >= (wasStagger ? 0.025 : 0.038) || (dy >= (wasStagger ? 0.055 : 0.075) && dx <= 0.44) || dist < 0.22;
          raw = staggered ? 'two_fists_stagger' : 'two_fists_flat';
        } else if (dist < 0.24 && isOpenLike(a) && isOpenLike(b)) {
          raw = 'prayer';
        } else {
          const main = (a.pose !== 'open_palm' && a.pose !== 'neutral') ? a : b;
          if (main.pose === 'shaka') raw = 'two_fists_stagger';
          else if (main.pose === 'thumbs_up') raw = dist < 0.34 ? 'neutral' : 'prayer';
          else raw = main.pose;
        }
      }
      drawPip(cachedHands, stablePose);
    }

    if (raw === stablePose) {
      candPose = raw; candTime = 0;
    } else {
      const need = (raw === 'open_palm' || raw === 'none' || raw === 'neutral' || raw === 'two_fists_flat') ? 0.07 : 0.15;
      if (raw === candPose) {
        candTime += dt;
        if (candTime >= need) { stablePose = raw; candTime = 0; }
      } else {
        candPose = raw; candTime = 0;
      }
    }
    return stablePose;
  }

  return {
    get active() { return active || Boolean(synthPose); },
    get loading() { return loading; },
    get pose() { return stablePose; },
    get mode() { return mode; },
    start,
    stop,
    update,
    setMode,
    setLocked,
    setCharging,
    clearMotion,
    inject(pose) { synthPose = pose; },
    clearInject() { synthPose = null; stablePose = 'none'; },
  };
}
