// Procedural Web Audio API sound effects for Jujutsu Hand Arena & all 9 Ten Shadows Shikigami.
export function createSound() {
  let ctx = null;
  let noiseBuf = null;
  let muted = false;

  function ensure() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      const len = ctx.sampleRate * 2;
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(c, type, f0, f1, dur, vol = 0.25, delay = 0) {
    const t = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(18, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.02, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function noise(c, dur, filterType, f0, f1, vol = 0.22, q = 1.5, delay = 0) {
    const t = c.currentTime + delay;
    const src = c.createBufferSource(); src.buffer = noiseBuf;
    const flt = c.createBiquadFilter(); flt.type = filterType; flt.Q.value = q;
    flt.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) flt.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.015, dur * 0.15));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(flt).connect(g).connect(c.destination);
    src.start(t); src.stop(t + dur + 0.02);
  }

  const api = {
    wake() { ensure(); },
    get muted() { return muted; },
    set muted(v) { muted = Boolean(v); },

    blackFlash() {
      const c = ensure(); if (!c) return;
      tone(c, 'sawtooth', 1200, 95, 0.14, 0.22);
      tone(c, 'sine', 150, 30, 0.42, 0.48, 0.02);
      noise(c, 0.26, 'bandpass', 2400, 420, 0.34, 2.5, 0.01);
      tone(c, 'square', 680, 1800, 0.09, 0.12, 0.03);
    },
    redFire() {
      const c = ensure(); if (!c) return;
      tone(c, 'sawtooth', 620, 220, 0.2, 0.16);
      noise(c, 0.2, 'bandpass', 1800, 600, 0.18, 2.0);
    },
    redHit() { api.redBlast(); },
    redBlast() {
      const c = ensure(); if (!c) return;
      tone(c, 'sine', 240, 32, 0.65, 0.5);
      tone(c, 'sawtooth', 420, 68, 0.45, 0.2);
      noise(c, 0.55, 'lowpass', 1800, 140, 0.36, 1.2);
    },
    purpleFire() { api.purpleBlast(); },
    purpleBlast() {
      const c = ensure(); if (!c) return;
      tone(c, 'sine', 180, 52, 1.05, 0.45);
      tone(c, 'triangle', 540, 130, 0.9, 0.22, 0.03);
      tone(c, 'sawtooth', 92, 42, 1.1, 0.22, 0.05);
      noise(c, 0.95, 'bandpass', 1400, 260, 0.34, 2.0, 0.02);
    },
    bloodFire() { api.piercingBlood(); },
    piercingBlood() {
      const c = ensure(); if (!c) return;
      tone(c, 'sawtooth', 1600, 280, 0.22, 0.22);
      tone(c, 'sine', 95, 36, 0.38, 0.36);
      noise(c, 0.58, 'bandpass', 3600, 950, 0.38, 4.2);
      noise(c, 0.35, 'highpass', 2200, 1200, 0.18, 1.0, 0.04);
    },
    voidOpen() { api.unlimitedVoid(); },
    unlimitedVoid() {
      const c = ensure(); if (!c) return;
      tone(c, 'sine', 130, 28, 1.5, 0.52);
      tone(c, 'sine', 528, 1056, 1.2, 0.14, 0.06);
      tone(c, 'triangle', 792, 1584, 1.35, 0.11, 0.12);
      tone(c, 'sine', 1320, 660, 1.6, 0.09, 0.18);
      noise(c, 1.1, 'bandpass', 600, 2600, 0.16, 3.0, 0.05);
    },
    dismantle(heavy = false) {
      const c = ensure(); if (!c) return;
      tone(c, 'sawtooth', heavy ? 2600 : 2100, heavy ? 190 : 340, heavy ? 0.18 : 0.11, heavy ? 0.22 : 0.14);
      noise(c, heavy ? 0.24 : 0.14, 'highpass', 2800, 720, heavy ? 0.34 : 0.24, 2.2);
      if (heavy) {
        tone(c, 'sine', 140, 26, 0.45, 0.46, 0.02);
        tone(c, 'triangle', 920, 140, 0.25, 0.16, 0.01);
      }
    },
    mahoragaWheel() {
      const c = ensure(); if (!c) return;
      tone(c, 'square', 220, 75, 0.07, 0.28);
      noise(c, 0.07, 'bandpass', 1400, 500, 0.32, 3.5);
      tone(c, 'sine', 196, 194, 1.3, 0.28, 0.04);
      tone(c, 'triangle', 392 * 1.41, 392 * 1.40, 0.95, 0.15, 0.04);
      tone(c, 'sine', 587, 582, 0.75, 0.10, 0.05);
    },
    mahoragaSummon() {
      const c = ensure(); if (!c) return;
      tone(c, 'sine', 64, 34, 1.4, 0.45);
      noise(c, 0.95, 'lowpass', 360, 900, 0.22, 1.4);
      setTimeout(() => api.mahoragaWheel(), 280);
    },
    mahoragaSlash() {
      const c = ensure(); if (!c) return;
      tone(c, 'sawtooth', 880, 120, 0.22, 0.24);
      tone(c, 'sine', 140, 38, 0.36, 0.42);
      noise(c, 0.28, 'bandpass', 2000, 380, 0.3, 2.0);
    },

    // ---- 8 New Ten Shadows Shikigami Procedural SFX ----
    divineDogs() {
      const c = ensure(); if (!c) return;
      tone(c, 'sawtooth', 340, 140, 0.24, 0.2);
      noise(c, 0.2, 'bandpass', 2200, 620, 0.32, 2.2, 0.08);
      noise(c, 0.22, 'bandpass', 2600, 540, 0.34, 2.2, 0.28);
      tone(c, 'sine', 160, 42, 0.3, 0.35, 0.1);
    },
    nue() {
      const c = ensure(); if (!c) return;
      tone(c, 'triangle', 1450, 680, 0.32, 0.18);
      noise(c, 0.38, 'highpass', 3200, 650, 0.38, 2.4, 0.16);
      tone(c, 'sawtooth', 980, 82, 0.34, 0.26, 0.18);
      tone(c, 'sine', 130, 26, 0.55, 0.48, 0.2);
    },
    maxElephant() {
      const c = ensure(); if (!c) return;
      tone(c, 'sawtooth', 190, 520, 0.28, 0.22);
      tone(c, 'sawtooth', 520, 260, 0.35, 0.2, 0.25);
      noise(c, 0.95, 'bandpass', 1400, 420, 0.38, 1.1, 0.18);
      tone(c, 'sine', 110, 34, 0.7, 0.42, 0.2);
    },
    toad() {
      const c = ensure(); if (!c) return;
      tone(c, 'sine', 110, 175, 0.18, 0.3);
      tone(c, 'sawtooth', 850, 180, 0.14, 0.22, 0.15);
      tone(c, 'sine', 140, 28, 0.42, 0.46, 0.24);
      noise(c, 0.26, 'lowpass', 1200, 180, 0.32, 1.2, 0.24);
    },
    greatSerpent() {
      const c = ensure(); if (!c) return;
      noise(c, 0.45, 'highpass', 3600, 1800, 0.22, 3.0);
      tone(c, 'sine', 85, 30, 0.85, 0.48, 0.08);
      tone(c, 'sawtooth', 260, 65, 0.55, 0.22, 0.18);
      noise(c, 0.4, 'lowpass', 1400, 160, 0.35, 1.0, 0.22);
    },
    rabbitEscape() {
      const c = ensure(); if (!c) return;
      for (let i = 0; i < 7; i++) {
        tone(c, 'triangle', 320 + (i % 3) * 140, 620 + i * 45, 0.09, 0.13, i * 0.09);
        noise(c, 0.07, 'bandpass', 1800, 700, 0.14, 2.0, i * 0.09 + 0.02);
      }
    },
    piercingOx() {
      const c = ensure(); if (!c) return;
      tone(c, 'sawtooth', 95, 58, 0.55, 0.32);
      tone(c, 'sine', 135, 24, 0.65, 0.54, 0.22);
      noise(c, 0.48, 'lowpass', 1600, 140, 0.42, 1.0, 0.22);
    },
    roundDeer() {
      const c = ensure(); if (!c) return;
      tone(c, 'sine', 440, 660, 1.1, 0.16);
      tone(c, 'sine', 660, 990, 1.1, 0.13, 0.12);
      tone(c, 'triangle', 880, 1320, 1.0, 0.11, 0.24);
      noise(c, 0.7, 'bandpass', 2400, 4200, 0.12, 3.5, 0.06);
    },

    chargeTick(pitch = 320) {
      const c = ensure(); if (!c) return;
      tone(c, 'sine', pitch, pitch * 1.18, 0.11, 0.07);
    },
    golemHit(heavy = false) {
      const c = ensure(); if (!c) return;
      tone(c, 'sine', heavy ? 110 : 145, 36, heavy ? 0.28 : 0.15, heavy ? 0.32 : 0.18);
      noise(c, heavy ? 0.22 : 0.11, 'lowpass', heavy ? 1100 : 850, 180, heavy ? 0.26 : 0.14, 1.0);
    },
    golemShatter() {
      const c = ensure(); if (!c) return;
      tone(c, 'sine', 95, 22, 0.9, 0.55);
      noise(c, 0.85, 'lowpass', 1500, 120, 0.44, 0.9);
      for (let i = 0; i < 4; i++) noise(c, 0.25, 'bandpass', 900 - i * 140, 220, 0.22, 1.8, 0.1 + i * 0.11);
    },
  };
  return api;
}
