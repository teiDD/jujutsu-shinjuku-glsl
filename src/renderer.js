// Pure WebGL2 Ping-Pong MRT Renderer for Jujutsu Shinjuku Street Duel (Zero Three.js!)
// Pass 1A: Lean Street-Level Shinjuku + 3D Four-Armed Boss + Jujutsu 7-Move VFX -> FBO_A
// Pass 1B: Dedicated tiny ~90-line shader per active Ten Shadows Shikigami (depth-tested ping-pong!)
// Pass 2:  G-Pen Black Ink Contours + 45-deg Screentone + Character Cel Shading + Speedlines + AgX
import commonCitySrc from './shaders/common_city.glsl?raw';
import cityBossTemplateSrc from './shaders/shinjuku_city_boss.frag.glsl?raw';
import postFragSrc from './shaders/manga_post.frag.glsl?raw';
import { getShikigamiShaderSource } from './shaders/shikigami_shaders.js';

const cityBossFragSrc = cityBossTemplateSrc.replace('// __INCLUDE_COMMON_CITY__', commonCitySrc);

const FULLSCREEN_VS = `#version 300 es
precision highp float;
void main() {
  vec2 p = vec2((gl_VertexID == 1) ? 3.0 : -1.0, (gl_VertexID == 2) ? 3.0 : -1.0);
  gl_Position = vec4(p, 0.0, 1.0);
}`;

function compileShader(gl, type, src, label) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(s) || 'Unknown shader compile error';
    gl.deleteShader(s);
    throw new Error(`[GLSL ${label}] ${log}`);
  }
  return s;
}

function createProgram(gl, vsSrc, fsSrc, label) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc, `${label}:VS`);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc, `${label}:FS`);
  const p = gl.createProgram();
  gl.attachShader(p, vs);
  gl.attachShader(p, fs);
  gl.linkProgram(p);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(p) || 'Unknown link error';
    gl.deleteProgram(p);
    throw new Error(`[GLSL Link ${label}] ${log}`);
  }
  return p;
}

function makeTex(gl, w, h) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}

function createTarget(gl, w, h) {
  const tAl = makeTex(gl, w, h);
  const tND = makeTex(gl, w, h);
  const tVI = makeTex(gl, w, h);
  const fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tAl, 0);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, tND, 0);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT2, gl.TEXTURE_2D, tVI, 0);
  gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1, gl.COLOR_ATTACHMENT2]);
  const st = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
  if (st !== gl.FRAMEBUFFER_COMPLETE) throw new Error(`MRT FBO incomplete: 0x${st.toString(16)}`);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { fbo, tAl, tND, tVI };
}

function destroyTarget(gl, tgt) {
  if (!tgt) return;
  gl.deleteFramebuffer(tgt.fbo);
  gl.deleteTexture(tgt.tAl);
  gl.deleteTexture(tgt.tND);
  gl.deleteTexture(tgt.tVI);
}

export function createShinjukuRenderer(canvas) {
  const gl = canvas.getContext('webgl2', {
    antialias: false,
    alpha: false,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false,
  });
  if (!gl) throw new Error('WebGL2 context unavailable');

  const vao = gl.createVertexArray();
  const progCity = createProgram(gl, FULLSCREEN_VS, cityBossFragSrc, 'ShinjukuCityBoss');
  const progPost = createProgram(gl, FULLSCREEN_VS, postFragSrc, 'MangaPost');

  // Lazy-compiled cache for each tiny per-shikigami shader (codes 7..15)
  const shikiCache = new Map();
  function getShikiProgram(code) {
    if (shikiCache.has(code)) return shikiCache.get(code);
    const src = getShikigamiShaderSource(code);
    if (!src) return null;
    const prog = createProgram(gl, FULLSCREEN_VS, src, `Shikigami_${code}`);
    const entry = {
      prog,
      uPrevAlbedo: gl.getUniformLocation(prog, 'uPrevAlbedo'),
      uPrevNormDepth: gl.getUniformLocation(prog, 'uPrevNormDepth'),
      uPrevVfxId: gl.getUniformLocation(prog, 'uPrevVfxId'),
      uResolution: gl.getUniformLocation(prog, 'uResolution'),
      uTime: gl.getUniformLocation(prog, 'uTime'),
      uCamOffset: gl.getUniformLocation(prog, 'uCamOffset'),
      uSkillPhase: gl.getUniformLocation(prog, 'uSkillPhase'),
      uPersistent: gl.getUniformLocation(prog, 'uPersistent'),
    };
    shikiCache.set(code, entry);
    return entry;
  }

  const uC = {
    uResolution: gl.getUniformLocation(progCity, 'uResolution'),
    uTime: gl.getUniformLocation(progCity, 'uTime'),
    uCamOffset: gl.getUniformLocation(progCity, 'uCamOffset'),
    uBossState: gl.getUniformLocation(progCity, 'uBossState'),
    uCraters: gl.getUniformLocation(progCity, 'uCraters'),
    uSlashPlane: gl.getUniformLocation(progCity, 'uSlashPlane'),
    uSlashState: gl.getUniformLocation(progCity, 'uSlashState'),
    uActiveSkill: gl.getUniformLocation(progCity, 'uActiveSkill'),
    uSkillPhase: gl.getUniformLocation(progCity, 'uSkillPhase'),
    uSkillColor: gl.getUniformLocation(progCity, 'uSkillColor'),
    uPersistent: gl.getUniformLocation(progCity, 'uPersistent'),
  };

  const uP = {
    uAlbedoLit: gl.getUniformLocation(progPost, 'uAlbedoLit'),
    uNormalDepth: gl.getUniformLocation(progPost, 'uNormalDepth'),
    uVfxId: gl.getUniformLocation(progPost, 'uVfxId'),
    uResolution: gl.getUniformLocation(progPost, 'uResolution'),
    uTime: gl.getUniformLocation(progPost, 'uTime'),
    uDebugMode: gl.getUniformLocation(progPost, 'uDebugMode'),
    uPersistent: gl.getUniformLocation(progPost, 'uPersistent'),
    uSpeedlines: gl.getUniformLocation(progPost, 'uSpeedlines'),
    uSkillColor: gl.getUniformLocation(progPost, 'uSkillColor'),
  };

  let tgtA = null;
  let tgtB = null;
  let rtW = 0;
  let rtH = 0;
  let resScale = 0.85;

  function ensureSize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const cw = Math.max(320, Math.floor(window.innerWidth * dpr));
    const ch = Math.max(200, Math.floor(window.innerHeight * dpr));
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }
    const tw = Math.max(320, Math.floor(cw * resScale));
    const th = Math.max(200, Math.floor(ch * resScale));
    if (tw === rtW && th === rtH && tgtA && tgtB) return;

    rtW = tw;
    rtH = th;
    destroyTarget(gl, tgtA);
    destroyTarget(gl, tgtB);
    tgtA = createTarget(gl, rtW, rtH);
    tgtB = createTarget(gl, rtW, rtH);
  }

  function runShikiPass(code, srcTgt, dstTgt, state) {
    const sh = getShikiProgram(code);
    if (!sh) return srcTgt;
    gl.bindFramebuffer(gl.FRAMEBUFFER, dstTgt.fbo);
    gl.viewport(0, 0, rtW, rtH);
    gl.useProgram(sh.prog);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, srcTgt.tAl);
    gl.uniform1i(sh.uPrevAlbedo, 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, srcTgt.tND);
    gl.uniform1i(sh.uPrevNormDepth, 1);

    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, srcTgt.tVI);
    gl.uniform1i(sh.uPrevVfxId, 2);

    gl.uniform2f(sh.uResolution, rtW, rtH);
    gl.uniform1f(sh.uTime, state.time);
    gl.uniform4fv(sh.uCamOffset, state.camOffset);
    gl.uniform4fv(sh.uSkillPhase, state.skillPhase);
    gl.uniform4fv(sh.uPersistent, state.persistent);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return dstTgt;
  }

  function render(state) {
    ensureSize();
    gl.bindVertexArray(vao);

    // ---- Pass 1A: Street-Level Shinjuku + 3D Boss + Jujutsu VFX -> tgtA ----
    gl.bindFramebuffer(gl.FRAMEBUFFER, tgtA.fbo);
    gl.viewport(0, 0, rtW, rtH);
    gl.useProgram(progCity);
    gl.uniform2f(uC.uResolution, rtW, rtH);
    gl.uniform1f(uC.uTime, state.time);
    gl.uniform4fv(uC.uCamOffset, state.camOffset);
    gl.uniform4fv(uC.uBossState, state.bossState);
    gl.uniform4fv(uC.uCraters, state.craters);
    gl.uniform4fv(uC.uSlashPlane, state.slashPlane);
    gl.uniform4fv(uC.uSlashState, state.slashState);
    gl.uniform1i(uC.uActiveSkill, state.activeSkill);
    gl.uniform4fv(uC.uSkillPhase, state.skillPhase);
    gl.uniform3fv(uC.uSkillColor, state.skillColor);
    gl.uniform4fv(uC.uPersistent, state.persistent);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    let cur = tgtA;
    let alt = tgtB;

    // ---- Pass 1B-1: Persistent Full-Body Mahoraga (if active!) ----
    if (state.persistent[1] > 0.01) {
      cur = runShikiPass(7, cur, alt, state);
      alt = (cur === tgtA) ? tgtB : tgtA;
    }

    // ---- Pass 1B-2: Active Ten Shadows 3D Shikigami (codes 8..15) ----
    if (state.activeSkill >= 8 && state.activeSkill <= 15 && state.skillPhase[2] > 0.005) {
      cur = runShikiPass(state.activeSkill, cur, alt, state);
    }

    // ---- Pass 2: G-Pen Ink Outlines, Screentone, Character Cel Shading, Speedlines, AgX ----
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(progPost);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, cur.tAl);
    gl.uniform1i(uP.uAlbedoLit, 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, cur.tND);
    gl.uniform1i(uP.uNormalDepth, 1);

    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, cur.tVI);
    gl.uniform1i(uP.uVfxId, 2);

    gl.uniform2f(uP.uResolution, canvas.width, canvas.height);
    gl.uniform1f(uP.uTime, state.time);
    gl.uniform1i(uP.uDebugMode, state.debugMode);
    gl.uniform4fv(uP.uPersistent, state.persistent);
    gl.uniform4fv(uP.uSpeedlines, state.speedlines);
    gl.uniform3fv(uP.uSkillColor, state.skillColor);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  return { render, setResScale: (s) => { resScale = Math.max(0.5, Math.min(1.0, s)); rtW = 0; }, getSize: () => ({ w: rtW, h: rtH }) };
}
