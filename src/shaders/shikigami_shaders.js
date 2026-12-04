// ============================================================================
// shikigami_shaders.js — 9 Ultra-Lean, Dedicated GLSL ES 3.00 Subpass Shaders
// (One ~90-line shader per Ten Shadows Shikigami — ZERO ANGLE/FXC unroll blowup!)
// Each composites exact 3D depth-occluded SDF geometry + authentic manga colors
// (from the 6 uploaded manga reference sheets) + volumetric attack VFX onto FBO_A!
// ============================================================================

const SHIKI_HEADER = `#version 300 es
precision highp float;
precision highp int;

uniform sampler2D uPrevAlbedo;
uniform sampler2D uPrevNormDepth;
uniform sampler2D uPrevVfxId;

uniform vec2 uResolution;
uniform float uTime;
uniform vec4 uCamOffset;
uniform vec4 uSkillPhase;    // x=prog 0..1, y=age, z=env 0..1, w=extra (mahoraga scale/angle)
uniform vec4 uPersistent;    // y=mahoraga scale, z=wheelAngle

layout(location = 0) out vec4 outAlbedoLit;
layout(location = 1) out vec4 outNormalDepth;
layout(location = 2) out vec4 outVfxId;

const float PI  = 3.14159265359;
const float TAU = 6.28318530718;
const vec3 SUN_DIR = normalize(vec3(0.55, 0.72, 0.42));

uint pcgHash(uint v) {
    uint state = v * 747796405u + 2891336453u;
    uint word = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
    return (word >> 22u) ^ word;
}
float hash12(vec2 p) {
    uvec2 q = uvec2(ivec2(floor(p)));
    return float(pcgHash(q.x ^ pcgHash(q.y + 374761393u))) * (1.0 / 4294967296.0);
}
float vnoise2(vec2 p) {
    vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);
}
mat2 rot2(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / max(k, 1e-4); return min(a, b) - h * h * k * 0.25; }
float sdBox(vec3 p, vec3 b) { vec3 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0); }
float sdRoundBox(vec3 p, vec3 b, float r) { vec3 q = abs(p) - (b - vec3(r)); return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r; }
float sdEllipsoid(vec3 p, vec3 r) { vec3 pr = p / r; float k0 = length(pr), k1 = length(pr / r); return k0 * (k0 - 1.0) / max(k1, 1e-5); }
float sdCapsule(vec3 p, vec3 a, vec3 b, float r) { vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0); return length(pa - ba * h) - r; }
float sdCone(vec3 p, vec3 a, vec3 b, float ra, float rb) { vec3 ba = b - a; float h = clamp(dot(p - a, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0); return length((p - a) - ba * h) - mix(ra, rb, h); }
float sdTorus(vec3 p, vec2 t) { vec2 q = vec2(length(p.xy) - t.x, p.z); return length(q) - t.y; }

vec2 iBox(vec3 ro, vec3 rd, vec3 bMin, vec3 bMax) {
    vec3 invR = 1.0 / (rd + sign(rd + 1e-7) * 1e-7);
    vec3 t0 = (bMin - ro) * invR, t1 = (bMax - ro) * invR;
    vec3 tmin = min(t0, t1), tmax = max(t0, t1);
    return vec2(max(max(tmin.x, tmin.y), tmin.z), min(min(tmax.x, tmax.y), tmax.z));
}

float distRaySeg(vec3 ro, vec3 rd, vec3 a, vec3 b, out float tRay, out float uSeg) {
    vec3 ba = b - a, oa = ro - a;
    float bb = max(dot(ba, ba), 1e-5), rb = dot(rd, ba);
    float den = max(bb - rb * rb, 1e-5);
    tRay = max(0.0, (rb * dot(oa, ba) - bb * dot(oa, rd)) / den);
    uSeg = clamp((dot(oa, ba) + tRay * rb) / bb, 0.0, 1.0);
    return length((ro + rd * tRay) - (a + ba * uSeg));
}

vec3 unpackHdr(vec3 c) { vec3 cl = clamp(c, 0.0, 0.975); return cl / max(vec3(1.0) - cl, vec3(0.025)); }
`;

const SHIKI_MAIN_FOOTER = `
vec3 calcNormal(vec3 p, float eps) {
    vec2 e = vec2(1.0, -1.0) * 0.5773 * eps;
    return normalize(
        e.xyy * mapShiki(p + e.xyy).x +
        e.yyx * mapShiki(p + e.yyx).x +
        e.yxy * mapShiki(p + e.yxy).x +
        e.xxx * mapShiki(p + e.xxx).x
    );
}

void main() {
    vec2 uvTex = gl_FragCoord.xy / uResolution;
    vec2 uv = (2.0 * gl_FragCoord.xy - uResolution.xy) / uResolution.y;

    vec4 prevAl = texture(uPrevAlbedo, uvTex);
    vec4 prevND = texture(uPrevNormDepth, uvTex);
    vec4 prevVI = texture(uPrevVfxId, uvTex);
    float prevT = (prevND.a >= 0.996) ? 140.0 : (exp2(prevND.a * 7.2) - 1.0);

    float sway = sin(uTime * 0.55) * 0.18;
    vec3 ro = vec3(sway, 3.65, 15.4) + uCamOffset.xyz;
    vec3 ta = vec3(0.0, 4.55, -2.5);
    float focal = 1.46 + uCamOffset.w;
    vec3 cw = normalize(ta - ro);
    vec3 cu = normalize(cross(cw, vec3(0.0, 1.0, 0.0)));
    vec3 cv = cross(cu, cw);
    vec3 rd = normalize(uv.x * cu + uv.y * cv + focal * cw);

    vec3 bMin, bMax;
    shikiBounds(bMin, bMax);
    vec2 bb = iBox(ro, rd, bMin, bMax);

    float tHit = -1.0;
    float matId = 0.0;
    if (bb.y > 0.0 && bb.x < prevT) {
        float t = max(0.05, bb.x);
        float tEnd = min(prevT, bb.y);
        for (int i = 0; i < 64; i++) {
            vec2 h = mapShiki(ro + rd * t);
            if (h.x < max(0.008, t * 0.00075)) {
                tHit = t;
                matId = h.y;
                break;
            }
            t += h.x * 0.88;
            if (t > tEnd) break;
        }
    }

    vec3 prevHdr = unpackHdr(prevVI.rgb);
    vec3 extraVfx = shikiVFX(ro, rd, (tHit > 0.0 ? tHit : prevT), uv);

    if (tHit > 0.0) {
        vec3 p = ro + rd * tHit;
        vec3 n = calcNormal(p, max(0.009, tHit * 0.0007));
        float ndl = max(dot(n, SUN_DIR), 0.0);
        float rim = pow(1.0 - max(dot(n, -rd), 0.0), 3.0);
        vec3 albedo, emis;
        shadeShiki(matId, p, n, ndl, albedo, emis);
        float litVal = clamp(0.24 + 0.76 * ndl + rim * 0.16, 0.0, 1.0);
        vec3 totalHdr = emis + extraVfx;
        outAlbedoLit   = vec4(clamp(albedo, 0.0, 1.0), litVal);
        outNormalDepth = vec4(n * 0.5 + 0.5, clamp(log2(1.0 + tHit) / 7.2, 0.0, 1.0));
        outVfxId       = vec4(totalHdr / (1.0 + totalHdr), clamp(0.83 + fract(matId * 0.173) * 0.16, 0.83, 0.99));
    } else {
        vec3 totalHdr = prevHdr + extraVfx;
        outAlbedoLit   = prevAl;
        outNormalDepth = prevND;
        outVfxId       = vec4(totalHdr / (1.0 + totalHdr), prevVI.a);
    }
}
`;

// ---- 1. 玉犬・渾 (Divine Dogs — Twin 3D Black & White Wolves + Cross Slash!) ----
const BODY_DIVINE_DOGS = `
void shikiBounds(out vec3 bMin, out vec3 bMax) {
    bMin = vec3(-8.5, -0.5, -4.5); bMax = vec3(8.5, 6.8, 10.5);
}
vec2 mapShiki(vec3 p) {
    float prog = uSkillPhase.x;
    vec2 res = vec2(1e5, 0.0);
    for (int w = 0; w < 2; w++) {
        float fw = (w == 0) ? -1.0 : 1.0;
        float u = clamp((prog - float(w) * 0.10) / 0.90, 0.0, 1.0);
        // Both black & white wolves bound heroically right across the foreground street toward Boss!
        vec3 pos = vec3(fw * (4.4 - u * 4.8), 1.35 + sin(u * PI) * 2.1, 6.8 - u * 5.2);
        vec3 q = p - pos;
        float dBnd = length(q) - 3.1;
        if (dBnd > 0.35) { res.x = min(res.x, dBnd); continue; }
        q.xz = rot2(fw * 0.52) * q.xz;
        vec3 qs = vec3(abs(q.x), q.y, q.z);
        float dB = sdEllipsoid(q, vec3(0.75, 0.78, 1.68));
        float dH = sdCone(q, vec3(0.0, 0.48, 1.2), vec3(0.0, 0.38, 2.45), 0.56, 0.18);
        float dE = sdCone(qs, vec3(0.30, 0.78, 1.15), vec3(0.46, 1.55, 1.02), 0.20, 0.04);
        float dLF = sdCapsule(qs, vec3(0.42, -0.2, 0.92), vec3(0.48, -1.15, 1.55), 0.19);
        float dLB = sdCapsule(qs, vec3(0.42, -0.2, -0.92), vec3(0.48, -1.15, -1.55), 0.19);
        float dT = sdCone(q, vec3(0.0, 0.28, -1.45), vec3(0.0, 0.85, -2.75), 0.26, 0.06);
        float dW = smin(dB, min(dH, min(dE, min(dLF, min(dLB, dT)))), 0.15);
        if (dW < res.x) res = vec2(dW, (w == 0) ? 1.0 : 2.0);
        float dEye = length(qs - vec3(0.24, 0.62, 1.68)) - 0.11;
        if (dEye < res.x) res = vec2(dEye, 3.0);
    }
    return res;
}
void shadeShiki(float m, vec3 p, vec3 n, float ndl, out vec3 al, out vec3 em) {
    em = vec3(0.0);
    if (m < 1.5) al = vec3(0.07, 0.07, 0.10);
    else if (m < 2.5) al = vec3(0.96, 0.95, 0.92);
    else { al = vec3(1.0, 0.85, 0.18); em = vec3(2.5, 1.9, 0.2); }
}
vec3 shikiVFX(vec3 ro, vec3 rd, float sceneT, vec2 uv) {
    vec3 v = vec3(0.0);
    float prog = uSkillPhase.x, env = uSkillPhase.z;
    for (int s = 0; s < 2; s++) {
        float dir = (s == 0) ? 0.65 : -0.65;
        float pS = clamp((prog - float(s) * 0.16) / 0.70, 0.0, 1.0);
        vec2 p2 = rot2(dir) * (uv - vec2(0.0, 0.04));
        float arc = abs(p2.y - 0.12 * sin(p2.x * 3.0));
        float mask = smoothstep(0.55, 0.0, abs(p2.x - (pS * 1.1 - 0.55)));
        float sl = (exp(-arc * 55.0) * 2.2 + exp(-arc * 18.0) * 0.7) * mask * sin(pS * PI);
        v += ((s == 0) ? vec3(1.2, 1.6, 2.5) : vec3(2.6, 2.0, 0.8)) * sl * env;
    }
    return v;
}
`;

// ---- 2. 鵺 (Nue — Image 2! Rust-Orange Shaggy Wings + Bone-White Skull Mask + Teeth + 3 Bolts!) ----
const BODY_NUE = `
void shikiBounds(out vec3 bMin, out vec3 bMax) {
    bMin = vec3(-11.5, 3.2, -1.5); bMax = vec3(11.5, 12.2, 7.5);
}
vec2 mapShiki(vec3 p) {
    float prog = uSkillPhase.x, age = uSkillPhase.y;
    float pop = max(0.12, smoothstep(0.0, 0.15, prog) * (1.0 - smoothstep(0.84, 1.0, prog)));
    vec3 pos = vec3(-4.5 + prog * 9.0, 7.5 - sin(prog * PI) * 0.9, 3.4);
    vec3 q = (p - pos) / pop;
    q.xz = rot2(-0.15 + prog * 0.3) * q.xz;
    vec3 qs = vec3(abs(q.x), q.y, q.z);
    vec2 res = vec2(1e5, 0.0);

    float flap = sin(age * 15.0) * 0.52;
    vec3 qw = qs - vec3(0.95, 0.3, 0.0);
    qw.xy = rot2(flap) * qw.xy;
    float dTorso = sdEllipsoid(q, vec3(1.35, 1.25, 1.48));
    float dWing  = sdEllipsoid(qw - vec3(2.35, 0.15, -0.15), vec3(2.75, 0.42, 1.32));
    float tuft   = 0.15 * abs(sin(qs.x * 4.5 + qs.y * 5.0));
    float dBody  = smin(dTorso, dWing, 0.35) - tuft * 0.55;
    if (dBody < res.x) res = vec2(dBody, 1.0); // Rust-Orange shaggy feathers!

    // Bone-White Owl Skull Face Mask (Image 2!)
    float dMask = sdEllipsoid(q - vec3(0.0, 0.20, 1.35), vec3(0.92, 1.0, 0.62));
    if (dMask < res.x) res = vec2(dMask, 2.0);
    // Deep black eye sockets + staring white iris ring + black pupil
    float dSock = sdEllipsoid(qs - vec3(0.38, 0.24, 1.84), vec3(0.26, 0.24, 0.16));
    if (dSock < res.x) res = vec2(dSock, 3.0);
    float dIris = length(qs - vec3(0.38, 0.24, 1.98)) - 0.12;
    if (dIris < res.x) res = vec2(dIris, 2.0);
    float dPup  = length(qs - vec3(0.38, 0.24, 2.06)) - 0.055;
    if (dPup < res.x) res = vec2(dPup, 3.0);
    // Bared jagged white teeth under mask (Image 2!)
    float dJaw = sdRoundBox(q - vec3(0.0, -0.74, 1.48), vec3(0.52, 0.24, 0.24), 0.05);
    if (dJaw < res.x) res = vec2(dJaw, 4.0);
    return vec2(res.x * pop, res.y);
}
void shadeShiki(float m, vec3 p, vec3 n, float ndl, out vec3 al, out vec3 em) {
    em = vec3(0.0);
    if (m < 1.5) al = vec3(0.84, 0.34, 0.14);      // Authentic Image-2 Rust-Orange!
    else if (m < 2.5) al = vec3(0.97, 0.96, 0.94); // Bone-White Skull Mask
    else if (m < 3.5) al = vec3(0.04, 0.04, 0.06); // Pitch-Black Eye Hollows
    else {
        float g = step(0.80, abs(sin(p.x * 20.0)));
        al = mix(vec3(0.97, 0.96, 0.94), vec3(0.05, 0.05, 0.07), g);
    }
}
vec3 shikiVFX(vec3 ro, vec3 rd, float sceneT, vec2 uv) {
    vec3 v = vec3(0.0);
    float prog = uSkillPhase.x, age = uSkillPhase.y, env = uSkillPhase.z;
    vec3 nueP = vec3(-4.5 + prog * 9.0, 6.8 - sin(prog * PI) * 0.9, 3.4);
    vec3 bossCtr = vec3(0.0, 4.1, -1.5);
    for (int b = 0; b < 3; b++) {
        vec3 topP = nueP + vec3((float(b) - 1.0) * 1.5, 0.0, 0.0);
        vec3 botP = bossCtr + vec3((float(b) - 1.0) * 0.9, 0.3, 0.5);
        float tRay, uSeg;
        float d = distRaySeg(ro, rd, topP, botP, tRay, uSeg);
        float zig = (hash12(vec2(floor(uSeg * 12.0), float(b) * 5.0 + floor(age * 20.0))) - 0.5) * 1.1;
        float dJ = abs(d + zig * sin(uSeg * PI));
        if (tRay < sceneT + 2.0) {
            v += vec3(3.3, 2.3, 0.55) * (exp(-dJ * 12.0) * 4.6 + exp(-dJ * 3.8) * 1.05) * env;
        }
    }
    return v;
}
`;

// ---- 3. 満象 (Max Elephant — Giant Slate Elephant + Curved Ivory Tusks + Pressurized Water Torrent!) ----
const BODY_MAX_ELEPHANT = `
void shikiBounds(out vec3 bMin, out vec3 bMax) {
    bMin = vec3(-0.8, -0.3, -1.2); bMax = vec3(10.8, 6.8, 9.8);
}
vec2 mapShiki(vec3 p) {
    float prog = uSkillPhase.x;
    float pop = max(0.12, smoothstep(0.0, 0.16, prog) * (1.0 - smoothstep(0.84, 1.0, prog)));
    vec3 q = (p - vec3(5.2, 0.0, 4.4)) / pop;
    q.xz = rot2(0.88) * q.xz;
    vec3 qs = vec3(abs(q.x), q.y, q.z);
    vec2 res = vec2(1e5, 0.0);

    float dBody = sdEllipsoid(q - vec3(0.0, 2.65, -0.3), vec3(1.85, 1.65, 2.35));
    float dHead = sdEllipsoid(q - vec3(0.0, 3.35, 1.85), vec3(1.32, 1.32, 1.35));
    float dEar  = sdEllipsoid(qs - vec3(1.68, 3.45, 1.35), vec3(1.25, 1.35, 0.28));
    float dLegF = sdCapsule(qs, vec3(1.05, 0.1, 1.05), vec3(1.05, 2.0, 1.05), 0.48);
    float dLegB = sdCapsule(qs, vec3(1.05, 0.1, -1.25), vec3(1.05, 2.0, -1.25), 0.48);
    float dTr1  = sdCone(q, vec3(0.0, 2.95, 2.85), vec3(0.0, 2.55, 4.25), 0.44, 0.28);
    float dTr2  = sdCone(q, vec3(0.0, 2.55, 4.25), vec3(0.0, 3.45, 4.95), 0.28, 0.22);
    float dEle  = smin(dBody, smin(dHead, min(dEar, min(dLegF, min(dLegB, smin(dTr1, dTr2, 0.25)))), 0.25), 0.3);
    if (dEle < res.x) res = vec2(dEle, 1.0);
    float dTusk = sdCone(qs, vec3(0.62, 2.45, 2.65), vec3(0.85, 3.15, 4.25), 0.20, 0.04);
    if (dTusk < res.x) res = vec2(dTusk, 2.0);
    float dEye = length(qs - vec3(0.85, 3.65, 2.65)) - 0.13;
    if (dEye < res.x) res = vec2(dEye, 3.0);
    return vec2(res.x * pop, res.y);
}
void shadeShiki(float m, vec3 p, vec3 n, float ndl, out vec3 al, out vec3 em) {
    em = vec3(0.0);
    if (m < 1.5) al = vec3(0.25, 0.30, 0.42);
    else if (m < 2.5) al = vec3(0.96, 0.95, 0.91);
    else { al = vec3(1.0, 0.84, 0.2); em = vec3(2.4, 1.8, 0.2); }
}
vec3 shikiVFX(vec3 ro, vec3 rd, float sceneT, vec2 uv) {
    float age = uSkillPhase.y, env = uSkillPhase.z;
    vec3 nozzle = vec3(1.8, 3.3, 1.8), bossCtr = vec3(0.0, 4.1, -1.5);
    float tRay, uSeg;
    float d = distRaySeg(ro, rd, nozzle, bossCtr, tRay, uSeg);
    if (tRay >= sceneT + 2.0) return vec3(0.0);
    float turb = vnoise2(vec2(uSeg * 10.0 - age * 16.0, d * 2.5)) * 0.42;
    float jet = exp(-max(0.0, d - (0.32 + uSeg * 0.65 + turb * 0.35)) * 3.8) * 2.8;
    float splash = exp(-length((ro + rd * tRay) - bossCtr) * 0.65) * 2.0;
    return (vec3(0.28, 1.65, 3.0) * jet + vec3(1.9, 2.4, 2.8) * splash) * env;
}
`;

// ---- 4. 蝦蟇 (Toad — Image 4! Vivid Emerald Green + Big White Eyes w/ Horiz Pupils + White Wings + Whipping Tongue!) ----
const BODY_TOAD = `
void shikiBounds(out vec3 bMin, out vec3 bMax) {
    bMin = vec3(0.2, -0.3, 1.2); bMax = vec3(8.8, 4.8, 9.8);
}
vec2 mapShiki(vec3 p) {
    float prog = uSkillPhase.x, age = uSkillPhase.y;
    float pop = max(0.12, smoothstep(0.0, 0.16, prog) * (1.0 - smoothstep(0.84, 1.0, prog)));
    vec3 q = (p - vec3(4.5, 0.0, 5.8)) / pop;
    q.xz = rot2(0.72) * q.xz;
    vec3 qs = vec3(abs(q.x), q.y, q.z);
    vec2 res = vec2(1e5, 0.0);

    float dTorso = sdEllipsoid(q - vec3(0.0, 1.25, -0.15), vec3(1.68, 1.18, 1.78));
    float dSnout = sdEllipsoid(q - vec3(0.0, 1.50, 1.05), vec3(1.42, 0.74, 1.18));
    float dThigh = sdEllipsoid(qs - vec3(1.55, 0.72, -0.45), vec3(0.68, 0.65, 1.05));
    float dFrog  = smin(dTorso, smin(dSnout, dThigh, 0.28), 0.32);
    if (dFrog < res.x) res = vec2(dFrog, 1.0); // Vivid Emerald Green Toad (Image 4!)

    // Huge bulging WHITE EYEBALLS (Image 4!)
    float dEye = length(qs - vec3(0.78, 2.42, 0.92)) - 0.50;
    if (dEye < res.x) res = vec2(dEye, 2.0);
    // Iconic BLACK HORIZONTAL RECTANGULAR PUPIL (━ Image 4!)
    float dPup = sdBox(qs - vec3(0.86, 2.44, 1.38), vec3(0.25, 0.088, 0.14));
    if (dPup < res.x) res = vec2(dPup, 3.0);
    // Iconic WHITE FEATHERED WINGS sprouting from Toad's back (Image 4!)
    float flap = sin(age * 10.0) * 0.24;
    vec3 qw = qs - vec3(0.95, 2.30, -0.55);
    qw.xy = rot2(-0.55 + flap) * qw.xy;
    float dWing = sdEllipsoid(qw - vec3(0.78, 0.58, 0.0), vec3(0.98, 0.24, 0.68));
    if (dWing < res.x) res = vec2(dWing, 2.0);
    return vec2(res.x * pop, res.y);
}
void shadeShiki(float m, vec3 p, vec3 n, float ndl, out vec3 al, out vec3 em) {
    em = vec3(0.0);
    if (m < 1.5) al = vec3(0.28, 0.66, 0.14);      // Authentic Image-4 Vivid Toad Green!
    else if (m < 2.5) al = vec3(0.97, 0.96, 0.94); // Pure White Eyeballs & Wings!
    else al = vec3(0.04, 0.04, 0.06);              // Black Horizontal Frog Pupil!
}
vec3 shikiVFX(vec3 ro, vec3 rd, float sceneT, vec2 uv) {
    float prog = uSkillPhase.x, age = uSkillPhase.y, env = uSkillPhase.z;
    float ext = prog < 0.42 ? prog / 0.42 : max(0.0, 1.0 - (prog - 0.42) / 0.45);
    if (ext <= 0.04) return vec3(0.0);
    vec3 mouth = vec3(3.4, 1.45, 4.6), tip = mix(mouth, vec3(0.0, 4.1, -1.5), ext);
    float tRay, uSeg;
    float d = distRaySeg(ro, rd, mouth, tip, tRay, uSeg);
    if (tRay >= sceneT + 1.5) return vec3(0.0);
    float whip = sin(uSeg * PI * 2.0 - age * 18.0) * 0.22 * sin(uSeg * PI);
    return vec3(3.0, 0.26, 0.52) * exp(-abs(d + whip) * 5.2) * 3.2 * env;
}
`;

// ---- 5. 大蛇 (Great Serpent — Image 3! Stark White Head + Black Forehead Crest + Yellow Slit Eyes + Dark Green Striped Coils!) ----
const BODY_GREAT_SERPENT = `
void shikiBounds(out vec3 bMin, out vec3 bMax) {
    bMin = vec3(-6.8, -0.4, -7.8); bMax = vec3(6.8, 12.2, 6.2);
}
vec2 mapShiki(vec3 p) {
    float prog = uSkillPhase.x, age = uSkillPhase.y;
    float rise = max(0.12, smoothstep(0.0, 0.26, prog) * (1.0 - smoothstep(0.82, 1.0, prog)));
    vec3 q = p - vec3(0.0, 0.0, -1.5);
    vec2 res = vec2(1e5, 0.0);

    // Massive dark slate-green muscular coils wrapping around Boss!
    float yMax = 8.4 * rise;
    float yCl  = clamp(q.y, 0.0, yMax);
    float cAng = yCl * 0.95 - age * 4.0;
    float rad  = 3.45 - 0.08 * yCl;
    vec3 cPos  = vec3(cos(cAng) * rad, yCl, sin(cAng) * rad);
    float dCoil = (length(q - cPos) - (0.94 - 0.03 * yCl)) * 0.68;
    if (dCoil < res.x) res = vec2(dCoil, 1.0);

    // HUGE STARK-WHITE VIPER HEAD (Image 3!) towering prominently right beside Boss inside full camera frame!
    vec3 hPos = vec3(-3.1, 5.2 * rise + 0.6, 3.4);
    vec3 qh = (p - hPos) / rise;
    float dHBnd = length(qh) - 3.3;
    if (dHBnd < 0.4) {
        qh.xz = rot2(-0.32) * qh.xz;
        qh.yz = rot2(0.24) * qh.yz;
        vec3 qhs = vec3(abs(qh.x), qh.y, qh.z);
        float dCran = sdEllipsoid(qh, vec3(1.28, 0.94, 1.78));
        float dSn   = sdCone(qh, vec3(0.0, -0.05, 0.55), vec3(0.0, -0.18, 2.45), 1.08, 0.58);
        float dHead = smin(dCran, dSn, 0.25) * rise;
        if (dHead < res.x) res = vec2(dHead, 2.0);
        // Sharp YELLOW-GOLD SLIT EYES (Image 3!)
        float dEye = sdEllipsoid(qhs - vec3(0.78, 0.14, 1.24), vec3(0.18, 0.26, 0.18)) * rise;
        if (dEye < res.x) res = vec2(dEye, 3.0);
    } else {
        res.x = min(res.x, dHBnd * rise);
    }
    return res;
}
void shadeShiki(float m, vec3 p, vec3 n, float ndl, out vec3 al, out vec3 em) {
    em = vec3(0.0);
    if (m < 1.5) {
        // Dark slate-green body w/ bold black manga stripes (Image 3!)
        float st = step(0.74, abs(sin(p.y * 2.5 + p.x * 1.4)));
        al = mix(vec3(0.18, 0.34, 0.30), vec3(0.04, 0.05, 0.06), st);
    } else if (m < 2.5) {
        // Pure White Viper Head + Iconic Black Forehead Crest Sigil (Image 3!)
        float prog = uSkillPhase.x;
        float rise = max(0.12, smoothstep(0.0, 0.26, prog) * (1.0 - smoothstep(0.82, 1.0, prog)));
        vec2 fp = vec2(p.x + 3.1, p.y - (5.2 * rise + 0.95));
        float ring = abs(length(fp * vec2(1.15, 1.0)) - 0.32);
        float flame = abs(fp.x) + max(0.0, 0.3 - fp.y) * 0.6;
        float crest = max(step(ring, 0.09), step(flame, 0.12) * step(0.22, fp.y) * step(fp.y, 0.72));
        al = mix(vec3(0.97, 0.96, 0.94), vec3(0.04, 0.04, 0.06), crest * step(0.10, n.z));
    } else {
        al = vec3(1.0, 0.88, 0.22);
        em = vec3(2.2, 1.75, 0.22);
    }
}
vec3 shikiVFX(vec3 ro, vec3 rd, float sceneT, vec2 uv) { return vec3(0.0); }
`;

// ---- 6. 脱兎 (Rabbit Escape — 12 3D Hopping White Shadow Rabbits w/ Ruby Eyes!) ----
const BODY_RABBIT_ESCAPE = `
void shikiBounds(out vec3 bMin, out vec3 bMax) {
    bMin = vec3(-9.5, -0.3, -4.5); bMax = vec3(9.5, 7.8, 11.0);
}
vec2 mapShiki(vec3 p) {
    float prog = uSkillPhase.x, age = uSkillPhase.y;
    float pop = max(0.12, smoothstep(0.0, 0.15, prog) * (1.0 - smoothstep(0.84, 1.0, prog)));
    vec2 res = vec2(1e5, 0.0);
    for (int k = 0; k < 12; k++) {
        float fk = float(k);
        float a = fk * (TAU / 12.0) + age * (2.4 + mod(fk, 3.0) * 0.55);
        float rad = 2.6 + mod(fk * 1.17, 3.5);
        float hop = abs(sin(age * 9.0 + fk * 1.7)) * 2.0;
        vec3 rPos = vec3(cos(a) * rad, 0.55 + mod(fk, 4.0) * 0.85 + hop, 3.8 + sin(a) * rad * 0.85);
        vec3 q = (p - rPos) / pop;
        float dBnd = (length(q) - 1.48) * pop;
        if (dBnd > 0.25) { res.x = min(res.x, dBnd); continue; }
        q.xz = rot2(-a) * q.xz;
        vec3 qs = vec3(abs(q.x), q.y, q.z);
        float dB = sdEllipsoid(q, vec3(0.48, 0.42, 0.62));
        float dH = length(q - vec3(0.0, 0.36, 0.40)) - 0.35;
        float dE = sdCone(qs, vec3(0.15, 0.55, 0.36), vec3(0.24, 1.28, 0.26), 0.12, 0.045);
        float dR = min(smin(dB, dH, 0.12), dE) * pop;
        if (dR < res.x) res = vec2(dR, 1.0);
        float dEye = (length(qs - vec3(0.17, 0.42, 0.72)) - 0.072) * pop;
        if (dEye < res.x) res = vec2(dEye, 2.0);
    }
    return res;
}
void shadeShiki(float m, vec3 p, vec3 n, float ndl, out vec3 al, out vec3 em) {
    em = vec3(0.0);
    if (m < 1.5) al = vec3(0.97, 0.96, 0.94);
    else { al = vec3(0.95, 0.12, 0.22); em = vec3(2.8, 0.22, 0.30); }
}
vec3 shikiVFX(vec3 ro, vec3 rd, float sceneT, vec2 uv) { return vec3(0.0); }
`;

// ---- 7. 貫牛 (Piercing Ox — Image 6! Jet-Black Muscular Bull + White Forehead Talisman + White Horns!) ----
const BODY_PIERCING_OX = `
void shikiBounds(out vec3 bMin, out vec3 bMax) {
    bMin = vec3(-13.0, -0.3, -6.5); bMax = vec3(11.0, 6.2, 10.0);
}
vec2 mapShiki(vec3 p) {
    float prog = uSkillPhase.x, age = uSkillPhase.y;
    float pop = max(0.12, smoothstep(0.0, 0.14, prog) * (1.0 - smoothstep(0.84, 1.0, prog)));
    vec3 pos = mix(vec3(-7.6, 0.0, 5.8), vec3(4.8, 0.0, -1.8), smoothstep(0.0, 0.82, prog));
    pos.y += abs(sin(age * 16.0)) * 0.28;
    vec3 q = (p - pos) / pop;
    q.xz = rot2(-1.05) * q.xz;
    vec3 qs = vec3(abs(q.x), q.y, q.z);
    vec2 res = vec2(1e5, 0.0);

    float dRump = sdEllipsoid(q - vec3(0.0, 2.15, -0.75), vec3(1.55, 1.45, 1.98));
    float dHump = sdEllipsoid(q - vec3(0.0, 2.68,  0.95), vec3(1.72, 1.58, 1.42));
    float dHead = sdRoundBox(q - vec3(0.0, 1.88,  2.48), vec3(0.90, 0.90, 1.08), 0.36);
    float st    = sin(age * 18.0) * 0.45;
    float dLF   = sdCapsule(qs, vec3(0.95, 1.4, 1.15), vec3(1.05, 0.05, 1.45 + st), 0.39);
    float dLB   = sdCapsule(qs, vec3(0.95, 1.4, -1.35), vec3(1.05, 0.05, -1.65 - st), 0.37);
    float dBull = min(smin(dRump, smin(dHump, dHead, 0.32), 0.35), min(dLF, dLB));
    if (dBull < res.x) res = vec2(dBull, 1.0); // Solid Jet-Black Muscular Bull (Image 6!)

    // Iconic WHITE FOREHEAD TALISMAN BAND (ofuda) & WHITE MUZZLE BAND (Image 6!)
    float dTal  = sdRoundBox(q - vec3(0.0, 2.40, 3.22), vec3(0.64, 0.35, 0.34), 0.06);
    float dMuz  = sdRoundBox(q - vec3(0.0, 1.24, 3.42), vec3(0.56, 0.28, 0.25), 0.08);
    if (min(dTal, dMuz) < res.x) res = vec2(min(dTal, dMuz), 2.0);
    // Sweeping Curved WHITE BULL HORNS (Image 6!)
    float dH1 = sdCone(qs, vec3(0.75, 2.34, 2.68), vec3(1.88, 2.58, 3.18), 0.25, 0.14);
    float dH2 = sdCone(qs, vec3(1.88, 2.58, 3.18), vec3(2.18, 3.60, 3.58), 0.14, 0.03);
    float dHorns = smin(dH1, dH2, 0.12);
    if (dHorns < res.x) res = vec2(dHorns, 3.0);
    float dEye = length(qs - vec3(0.64, 2.00, 3.38)) - 0.15;
    if (dEye < res.x) res = vec2(dEye, 3.0);
    return vec2(res.x * pop, res.y);
}
void shadeShiki(float m, vec3 p, vec3 n, float ndl, out vec3 al, out vec3 em) {
    em = vec3(0.0);
    if (m < 1.5) al = vec3(0.05, 0.05, 0.07); // Jet-black manga bull (ベタ黒)
    else if (m < 2.5) {
        float g = step(0.74, vnoise2(p.xy * 11.0));
        al = mix(vec3(0.96, 0.95, 0.91), vec3(0.07, 0.07, 0.09), g);
    } else al = vec3(0.97, 0.96, 0.94);
}
vec3 shikiVFX(vec3 ro, vec3 rd, float sceneT, vec2 uv) {
    float prog = uSkillPhase.x, env = uSkillPhase.z;
    // Keep shockwave dust BEHIND the bull so its jet-black manga body stays crisp!
    vec3 wakeP = mix(vec3(-9.5, 1.0, 7.2), vec3(2.0, 1.0, -0.5), smoothstep(0.0, 0.82, prog));
    float tP = max(0.0, dot(wakeP - ro, rd));
    if (tP >= sceneT + 0.5) return vec3(0.0);
    float r = length((ro + rd * tP) - wakeP);
    return vec3(2.8, 0.95, 0.22) * exp(-abs(r - (1.4 + prog * 3.8)) * 3.0) * 1.15 * env;
}
`;

// ---- 8. 円鹿 (Round Deer — Image 5! Giant Towering Pure-White 4-Eyed Stag + Huge Palmate Antlers + Beads!) ----
const BODY_ROUND_DEER = `
void shikiBounds(out vec3 bMin, out vec3 bMax) {
    bMin = vec3(-0.8, -0.4, -3.5); bMax = vec3(11.2, 11.2, 8.8);
}
vec2 mapShiki(vec3 p) {
    float prog = uSkillPhase.x;
    float pop = max(0.08, smoothstep(0.0, 0.18, prog) * (1.0 - smoothstep(0.84, 1.0, prog)));
    vec3 q = p - vec3(4.6, -4.5 * (1.0 - pop), 2.2);
    q.xz = rot2(0.28) * q.xz; // face prominently toward camera/player so all 4 eyes & antlers read clearly!
    vec3 qs = vec3(abs(q.x), q.y, q.z);
    vec2 res = vec2(1e5, 0.0);

    // Towering body pushed slightly behind the long descending white head (Image 5!)
    float dHump = sdEllipsoid(q - vec3(0.0, 5.85, -1.65), vec3(1.85, 2.05, 2.15));
    float dLegF = sdCone(qs, vec3(1.42, 0.0, -0.15), vec3(1.52, 5.45, -0.35), 0.38, 0.72);
    float dLegB = sdCone(qs, vec3(1.25, 0.0, -2.55), vec3(1.35, 5.05, -2.45), 0.35, 0.65);
    // Elongated narrow sacred stag face clearly IN FRONT of shoulders (Image 5!)
    float dHead = sdCone(q, vec3(0.0, 6.45, 0.35), vec3(0.0, 4.15, 2.15), 0.92, 0.42);
    float dEar  = sdCone(qs, vec3(0.68, 6.55, 0.45), vec3(1.28, 7.45, 0.42), 0.22, 0.05);
    float dDeer = smin(dHump, smin(dHead, min(dLegF, min(dLegB, dEar)), 0.32), 0.38);
    // GIGANTIC WIDE-SPREADING BRANCHING WHITE PALMATE ANTLERS (Image 5!)
    float dA0 = sdCone(qs, vec3(0.55, 6.55, 0.55), vec3(3.45, 7.75, 0.55), 0.16, 0.10);
    float dA1 = sdCone(qs, vec3(2.25, 7.25, 0.58), vec3(3.05, 8.65, 0.62), 0.12, 0.04);
    float dA2 = sdCone(qs, vec3(2.95, 7.55, 0.58), vec3(4.15, 8.45, 0.62), 0.11, 0.04);
    float dA3 = sdCone(qs, vec3(3.35, 7.72, 0.58), vec3(4.35, 7.35, 0.70), 0.10, 0.04);
    dDeer = min(dDeer, min(min(dA0, dA1), min(dA2, dA3)));
    if (dDeer < res.x) res = vec2(dDeer, 1.0);

    // ICONIC FOUR STACKED EYES prominently on front of elongated white face! (Image 5!)
    float dE1 = sdEllipsoid(qs - vec3(0.42, 5.75, 1.38), vec3(0.13, 0.22, 0.12));
    float dE2 = sdEllipsoid(qs - vec3(0.36, 5.15, 1.72), vec3(0.11, 0.19, 0.11));
    if (min(dE1, dE2) < res.x) res = vec2(min(dE1, dE2), 2.0);
    // Beaded sacred collar necklace right under muzzle (Image 5!)
    float dB = min(
        length(q - vec3(0.0, 3.65, 2.05)) - 0.26,
        min(length(qs - vec3(0.48, 3.78, 1.92)) - 0.25, length(qs - vec3(0.95, 3.94, 1.72)) - 0.24)
    );
    if (dB < res.x) res = vec2(dB, 3.0);
    return res;
}
void shadeShiki(float m, vec3 p, vec3 n, float ndl, out vec3 al, out vec3 em) {
    em = vec3(0.0);
    if (m < 1.5) al = mix(vec3(0.72, 0.74, 0.76), vec3(0.97, 0.97, 0.95), smoothstep(1.8, 3.2, p.y));
    else if (m < 2.5) { al = vec3(0.10, 0.42, 0.32); em = vec3(0.25, 1.35, 0.85); }
    else { al = vec3(0.86, 0.98, 0.92); em = vec3(0.35, 1.5, 1.05); }
}
vec3 shikiVFX(vec3 ro, vec3 rd, float sceneT, vec2 uv) {
    float prog = uSkillPhase.x, age = uSkillPhase.y, env = uSkillPhase.z;
    vec3 ctr = vec3(2.4, 4.6, 0.8);
    float tP = max(0.0, dot(ctr - ro, rd));
    if (tP >= sceneT + 4.5) return vec3(0.0);
    vec3 cp = ro + rd * tP - ctr;
    float r = length(cp), ang = atan(cp.y, cp.x);
    float w1 = exp(-abs(r - prog * 13.5) * 2.0) * 2.4;
    float w2 = exp(-abs(r - max(0.0, prog - 0.22) * 12.0) * 2.4) * 2.0;
    float pet = 0.55 + 0.45 * cos(ang * 8.0 - age * 2.5);
    return (vec3(0.35, 2.85, 1.85) * w1 * pet + vec3(1.6, 2.6, 1.1) * w2) * env;
}
`;

// ---- 9. 八握剣異戒神将・魔虚羅 (Full Muscular White Mahoraga + 4 Head-Wings + Teeth + Sword + Rotating Golden Wheel!) ----
const BODY_MAHORAGA = `
void shikiBounds(out vec3 bMin, out vec3 bMax) {
    bMin = vec3(-10.5, -0.4, -3.5); bMax = vec3(1.2, 13.5, 8.2);
}
vec2 mapShiki(vec3 pWorld) {
    float sc = max(0.08, uPersistent.y);
    vec3 p = (pWorld - vec3(-5.0, -3.5 * (1.0 - sc), 2.6)) / sc;
    p.xz = rot2(-0.48) * p.xz;
    vec3 ps = vec3(abs(p.x), p.y, p.z);
    vec2 res = vec2(1e5, 0.0);

    // Dark hakama waistcloth
    float dHak = sdCone(p, vec3(0.0, 0.0, 0.0), vec3(0.0, 3.1, 0.0), 1.72, 1.15);
    if (dHak < res.x) res = vec2(dHak, 1.0);

    // Muscular white torso, broad delts, arms, swept-back eyeless skull + 4 HEAD WINGS! (Image 7!)
    float dTor = sdEllipsoid(p - vec3(0.0, 4.7, 0.0), vec3(1.65, 1.85, 1.15));
    float dPec = sdEllipsoid(ps - vec3(0.72, 5.25, 0.65), vec3(0.75, 0.58, 0.58));
    float dDlt = sdEllipsoid(ps - vec3(1.95, 5.65, 0.0), vec3(0.78, 0.68, 0.72));
    float sway = sin(uTime * 2.8) * 0.22;
    float dAL  = min(sdCapsule(p, vec3(-1.9, 5.5, 0.0), vec3(-2.6, 4.0, 0.55), 0.42),
                     sdCapsule(p, vec3(-2.6, 4.0, 0.55), vec3(-2.1, 3.5 + sway, 1.65), 0.36));
    float dAR  = min(sdCapsule(p, vec3( 1.9, 5.5, 0.0), vec3( 2.55, 4.2, 0.75), 0.42),
                     sdCapsule(p, vec3( 2.55, 4.2, 0.75), vec3( 1.85, 4.6 - sway, 1.95), 0.36));
    float dSkull = smin(sdEllipsoid(p - vec3(0.0, 7.15, 0.25), vec3(0.68, 0.85, 1.05)),
                        sdCone(p, vec3(0.0, 7.45, -0.25), vec3(0.0, 6.65, -2.65), 0.62, 0.18), 0.25);
    // FOUR ICONIC WHITE FEATHERED WINGS SWEPT GRACEFULLY BACK FROM SIDES OF HEAD (Image 7!)
    float dWU = sdCone(ps, vec3(0.55, 7.42, 0.25), vec3(2.45, 7.85, -1.65), 0.36, 0.06);
    float dWL = sdCone(ps, vec3(0.52, 6.95, 0.22), vec3(2.20, 6.25, -1.45), 0.32, 0.05);
    float dBody = smin(dTor, smin(dPec, dDlt, 0.25), 0.25);
    dBody = min(dBody, min(min(dAL, dAR), min(dSkull, min(dWU, dWL))));
    if (dBody < res.x) res = vec2(dBody, 2.0);

    // Exposed grimacing teeth (Image 7!)
    float dTeeth = sdRoundBox(p - vec3(0.0, 6.72, 1.14), vec3(0.38, 0.18, 0.15), 0.04);
    if (dTeeth < res.x) res = vec2(dTeeth, 3.0);
    // Black chest harness & hanging beads (Image 7!)
    float dBelt = min(sdTorus((p - vec3(0.0, 4.45, 0.35)).xzy, vec2(1.42, 0.09)), length(ps - vec3(0.85, 4.35, 1.12)) - 0.18);
    if (dBelt < res.x) res = vec2(dBelt, 1.0);
    // Sword of Extermination on right forearm!
    float dSword = sdCone(p, vec3(1.85, 4.6 - sway, 1.95), vec3(1.45, 4.9 - sway, 4.65), 0.22, 0.03);
    if (dSword < res.x) res = vec2(dSword, 4.0);

    // ROTATING 8-SPOKED GOLDEN DHARMA WHEEL ABOVE HEAD (Image 7!)
    vec3 qw = p - vec3(0.0, 9.6, -0.3);
    qw.yz = rot2(0.18) * qw.yz;
    qw.xy = rot2(uPersistent.z) * qw.xy;
    float dRO = sdTorus(qw, vec2(2.35, 0.18));
    float dRI = sdTorus(qw, vec2(0.68, 0.12));
    float ang = atan(qw.y, qw.x);
    float sec = TAU / 8.0;
    float aMod = mod(ang + sec * 0.5, sec) - sec * 0.5;
    vec3 qs = vec3(length(qw.xy) * cos(aMod), length(qw.xy) * sin(aMod), qw.z);
    float dSpoke = sdCapsule(qs, vec3(0.65, 0.0, 0.0), vec3(2.85, 0.0, 0.0), 0.095);
    float dOrb   = length(qs - vec3(2.92, 0.0, 0.0)) - 0.28;
    float dWheel = min(min(dRO, dRI), min(dSpoke, dOrb));
    if (dWheel < res.x) res = vec2(dWheel, 5.0);
    return vec2(res.x * sc, res.y);
}
void shadeShiki(float m, vec3 p, vec3 n, float ndl, out vec3 al, out vec3 em) {
    em = vec3(0.0);
    if (m < 1.5) al = vec3(0.10, 0.10, 0.13);
    else if (m < 2.5) al = vec3(0.96, 0.95, 0.92);
    else if (m < 3.5) {
        float g = step(0.82, abs(sin(p.x * 26.0)));
        al = mix(vec3(0.97, 0.96, 0.94), vec3(0.05, 0.05, 0.07), g);
    } else if (m < 4.5) {
        al = vec3(1.0, 0.94, 0.72); em = vec3(1.8, 1.45, 0.65);
    } else {
        al = vec3(0.94, 0.72, 0.22); em = vec3(0.75, 0.48, 0.06) * (0.35 + 0.65 * ndl);
    }
}
vec3 shikiVFX(vec3 ro, vec3 rd, float sceneT, vec2 uv) { return vec3(0.0); }
`;

const BODIES = {
  7: BODY_MAHORAGA,
  8: BODY_DIVINE_DOGS,
  9: BODY_NUE,
  10: BODY_MAX_ELEPHANT,
  11: BODY_TOAD,
  12: BODY_GREAT_SERPENT,
  13: BODY_RABBIT_ESCAPE,
  14: BODY_PIERCING_OX,
  15: BODY_ROUND_DEER,
};

export function getShikigamiShaderSource(code) {
  const body = BODIES[code];
  if (!body) return null;
  return SHIKI_HEADER + '\n' + body + '\n' + SHIKI_MAIN_FOOTER;
}
