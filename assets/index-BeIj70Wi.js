(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))n(e);new MutationObserver(e=>{for(let t of e)if(t.type===`childList`)for(let e of t.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&n(e)}).observe(document,{childList:!0,subtree:!0});function t(e){let t={};return e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t}function n(e){if(e.ep)return;e.ep=!0;let n=t(e);fetch(e.href,n)}})();var e=`// ============================================================================
// common_city.glsl — Shared PCG Hashes, Exact SDF Primitives, Street-Level
// Nishi-Shinjuku Battle Avenue, Iconic Skyscrapers, Overpass & Live Destruction
// (Zero sine hashes — 100% shader-art-coding GLSL ES 3.00 compliant!)
// ============================================================================

const float PI  = 3.14159265359;
const float TAU = 6.28318530718;
const float PARCEL = 4.6;
const float MAX_DIST = 140.0;
const vec3 SUN_DIR = normalize(vec3(0.55, 0.72, 0.42));

uint pcgHash(uint v) {
    uint state = v * 747796405u + 2891336453u;
    uint word = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
    return (word >> 22u) ^ word;
}

uvec3 pcg3d(uvec3 v) {
    v = v * 1664525u + 1013904223u;
    v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
    v ^= v >> 16u;
    v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
    return v;
}

float hash12(vec2 p) {
    uvec3 h = pcg3d(uvec3(ivec2(floor(p)), 17));
    return float(h.x) * (1.0 / 4294967296.0);
}

vec3 hash32(vec2 p) {
    uvec3 h = pcg3d(uvec3(ivec2(floor(p)), 91));
    return vec3(h) * (1.0 / 4294967296.0);
}

float hash13(vec3 p) {
    uvec3 h = pcg3d(uvec3(ivec3(floor(p))));
    return float(h.x) * (1.0 / 4294967296.0);
}

float vnoise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash12(i);
    float b = hash12(i + vec2(1.0, 0.0));
    float c = hash12(i + vec2(0.0, 1.0));
    float d = hash12(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float vnoise3(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    vec3 u = f * f * (3.0 - 2.0 * f);
    float n000 = hash13(i);
    float n100 = hash13(i + vec3(1.0, 0.0, 0.0));
    float n010 = hash13(i + vec3(0.0, 1.0, 0.0));
    float n110 = hash13(i + vec3(1.0, 1.0, 0.0));
    float n001 = hash13(i + vec3(0.0, 0.0, 1.0));
    float n101 = hash13(i + vec3(1.0, 0.0, 1.0));
    float n011 = hash13(i + vec3(0.0, 1.0, 1.0));
    float n111 = hash13(i + vec3(1.0, 1.0, 1.0));
    return mix(
        mix(mix(n000, n100, u.x), mix(n010, n110, u.x), u.y),
        mix(mix(n001, n101, u.x), mix(n011, n111, u.x), u.y),
        u.z
    );
}

float fbm2(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 3; i++) {
        v += a * vnoise2(p);
        p = p * 2.03 + vec2(17.3, 9.1);
        a *= 0.5;
    }
    return v;
}

mat2 rot2(float a) {
    float c = cos(a), s = sin(a);
    return mat2(c, -s, s, c);
}

float smin(float a, float b, float k) {
    float h = max(k - abs(a - b), 0.0) / max(k, 1e-4);
    return min(a, b) - h * h * k * 0.25;
}

float sdBox(vec3 p, vec3 b) {
    vec3 q = abs(p) - b;
    return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0);
}

float sdRoundBox(vec3 p, vec3 b, float r) {
    vec3 q = abs(p) - (b - vec3(r));
    return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
}

float sdEllipsoid(vec3 p, vec3 r) {
    vec3 pr = p / r;
    float k0 = length(pr);
    float k1 = length(pr / r);
    return k0 * (k0 - 1.0) / max(k1, 1e-5);
}

float sdCapsule(vec3 p, vec3 a, vec3 b, float r) {
    vec3 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
    return length(pa - ba * h) - r;
}

float sdCone(vec3 p, vec3 a, vec3 b, float ra, float rb) {
    vec3 ba = b - a;
    float h = clamp(dot(p - a, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
    float r = mix(ra, rb, h);
    return length((p - a) - ba * h) - r;
}

float sdTorus(vec3 p, vec2 t) {
    vec2 q = vec2(length(p.xy) - t.x, p.z);
    return length(q) - t.y;
}

float sdPyramidCrown(vec3 p, vec2 hw, float h) {
    float dBox = sdBox(p - vec3(0.0, h * 0.5, 0.0), vec3(hw.x, h * 0.5, hw.y));
    float s1 = (abs(p.x) / max(hw.x, 0.01) + p.y / max(h, 0.01) - 1.0) * min(hw.x, h) * 0.68;
    float s2 = (abs(p.z) / max(hw.y, 0.01) + p.y / max(h, 0.01) - 1.0) * min(hw.y, h) * 0.68;
    return max(dBox, max(s1, s2));
}

float facadeWindowMask(vec2 uv, vec2 fill, vec2 footprint) {
    fill = clamp(fill, 0.0, 1.0);
    vec2 w = max(footprint, vec2(0.0001));
    vec2 a = uv + 0.5 * fill + 0.5 * w;
    vec2 b = uv + 0.5 * fill - 0.5 * w;
    vec2 ia = floor(a) * fill + min(fract(a), fill);
    vec2 ib = floor(b) * fill + min(fract(b), fill);
    vec2 cov = clamp((ia - ib) / w, 0.0, 1.0);
    return cov.x * cov.y;
}

vec2 iBox(vec3 ro, vec3 rd, vec3 bMin, vec3 bMax, out vec3 outN) {
    vec3 invR = 1.0 / (rd + sign(rd + 1e-7) * 1e-7);
    vec3 t0 = (bMin - ro) * invR;
    vec3 t1 = (bMax - ro) * invR;
    vec3 tmin = min(t0, t1);
    vec3 tmax = max(t0, t1);
    float tn = max(max(tmin.x, tmin.y), tmin.z);
    float tf = min(min(tmax.x, tmax.y), tmax.z);
    outN = -sign(rd) * step(tmin.yzx, tmin.xyz) * step(tmin.zxy, tmin.xyz);
    return vec2(tn, tf);
}

// Spatial Cleave shear on background skyscrapers
vec3 applySlashShear(vec3 p, out float cutEdge) {
    cutEdge = 0.0;
    if (uSlashState.x < 0.001 && uSlashState.y < 0.001) return p;
    float sd = dot(p, uSlashPlane.xyz) - uSlashPlane.w;
    cutEdge = exp(-abs(sd) * 3.0) * uSlashState.y;
    if (sd > 0.0 && uSlashState.x > 0.001) {
        vec3 tang = normalize(cross(uSlashPlane.xyz, vec3(0.0, 0.0, 1.0) + vec3(0.01, 0.0, 0.0)));
        p -= tang * uSlashState.x;
        p.y += uSlashState.x * 0.18;
    }
    return p;
}

// Persistent blast craters carved into street & buildings
float craterSubtraction(vec3 p, out float craterGlow) {
    float bestCarve = -1e5;
    craterGlow = 0.0;
    for (int i = 0; i < 6; i++) {
        float rad = uCraters[i].w;
        if (rad <= 0.05) continue;
        vec3 dp = p - uCraters[i].xyz;
        float dist = length(dp);
        if (dist < rad + 2.0) {
            float jag = (vnoise3(p * 1.1) - 0.5) * 0.7;
            float carve = -(dist - (rad + jag));
            if (carve > bestCarve) bestCarve = carve;
            craterGlow = max(craterGlow, exp(-abs(dist - rad) * 1.9));
        }
    }
    return bestCarve;
}

// ----------------------------------------------------------------------------
// Street-Level Nishi-Shinjuku Hero Landmarks (framed dramatically behind the duel!)
// Avenue runs along X in [-10.5, +10.5], Z from +22 toward -26!
// ----------------------------------------------------------------------------
vec3 mapShinjukuHero(vec3 pWorld) {
    float cutEdge;
    vec3 p = applySlashShear(pWorld, cutEdge);
    vec3 res = vec3(1e5, 0.0, 0.0);

    // 1. SHINJUKU PARK TOWER (Left-Center Hero — 3 stepped triangular-pyramid-crown spires!)
    if (p.z < -16.0 && p.z > -46.0 && p.x < 6.0 && p.x > -28.0) {
        vec3 q = p - vec3(-10.5, 0.0, -32.0);
        q.xz = rot2(0.22) * q.xz;
        float dA = min(
            sdBox(q - vec3( 2.8, 12.5, -0.4), vec3(2.0, 12.5, 2.0)),
            sdPyramidCrown(q - vec3( 2.8, 25.0, -0.4), vec2(2.0, 2.0), 4.2)
        );
        float dB = min(
            sdBox(q - vec3(-0.2, 10.0,  0.2), vec3(1.85, 10.0, 1.85)),
            sdPyramidCrown(q - vec3(-0.2, 20.0,  0.2), vec2(1.85, 1.85), 3.8)
        );
        float dC = min(
            sdBox(q - vec3(-3.0,  7.8,  0.7), vec3(1.75, 7.8, 1.75)),
            sdPyramidCrown(q - vec3(-3.0, 15.6,  0.7), vec2(1.75, 1.75), 3.4)
        );
        float dPT = min(dA, min(dB, dC));
        if (dPT < res.x) res = vec3(dPT, 0.62, 0.19);
    }

    // 2. TOKYO METROPOLITAN GOVERNMENT BUILDING (Right-Center Twin Gothic Spires!)
    if (p.z < -20.0 && p.z > -54.0 && p.x > -4.0 && p.x < 28.0) {
        vec3 q = p - vec3(10.2, 0.0, -36.0);
        q.xz = rot2(-0.20) * q.xz;
        float dBase = sdBox(q - vec3(0.0, 9.0, 0.0), vec3(4.2, 9.0, 2.6));
        vec3 qt = vec3(abs(q.x) - 1.9, q.y, q.z);
        float dTwin = sdBox(qt - vec3(0.0, 21.5, 0.0), vec3(1.45, 7.5, 1.9));
        float dCap  = sdBox(qt - vec3(0.0, 29.5, 0.0), vec3(0.95, 0.9, 1.4));
        float dGov = min(dBase, min(dTwin, dCap));
        if (dGov < res.x) res = vec3(dGov, 0.64, 0.37);
    }

    // 3. CENTER-FAR SHINJUKU HIGH-RISE BACKDROP TOWERS (framing center horizon behind opponent!)
    if (p.z < -26.0 && p.z > -64.0 && abs(p.x) < 20.0) {
        vec3 q1 = p - vec3(-1.8, 0.0, -45.0);
        float d1 = min(
            sdBox(q1 - vec3(0.0, 14.5, 0.0), vec3(3.6, 14.5, 3.2)),
            sdBox(q1 - vec3(0.0, 29.8, 0.0), vec3(2.2, 1.2, 2.0))
        );
        vec3 q2 = p - vec3(5.8, 0.0, -52.0);
        float d2 = sdBox(q2 - vec3(0.0, 17.5, 0.0), vec3(3.4, 17.5, 3.0));
        float dBg = min(d1, d2);
        if (dBg < res.x) res = vec3(dBg, 0.44, 0.53);
    }

    // 4. SHUTO EXPRESSWAY OVERPASS CROSSING HIGH BEHIND THE DUEL (Z = -21, Y = 7.4!)
    if (abs(p.z + 21.0) < 3.5 && p.y < 10.5) {
        vec3 q = p - vec3(0.0, 7.2, -21.0);
        float dDeck = sdBox(q, vec3(60.0, 0.55, 2.1));
        float dRail = sdBox(vec3(q.x, q.y - 0.72, abs(q.z) - 1.98), vec3(60.0, 0.34, 0.14));
        float dPier = sdBox(vec3(abs(q.x) - 12.2, p.y - 3.6, q.z), vec3(0.85, 3.6, 0.85));
        float dOvp = min(min(dDeck, dRail), dPier);
        if (dOvp < res.x) res = vec3(dOvp, 0.75, 0.91);
    }

    // 5. SIDEWALK CURBS & SHINJUKU STREETLAMPS flanking the battle avenue
    if (p.z > -20.0 && p.z < 20.0 && abs(p.x) > 8.2 && abs(p.x) < 12.5 && p.y < 6.5) {
        float sx = abs(p.x) - 9.4;
        float dCurb = sdBox(vec3(sx - 1.2, p.y - 0.16, 0.0), vec3(1.2, 0.16, 22.0));
        float zRep = mod(p.z + 4.5, 9.0) - 4.5;
        float dPole = sdCapsule(vec3(sx, p.y, zRep), vec3(0.0, 0.0, 0.0), vec3(0.0, 5.2, 0.0), 0.11);
        float dArm  = sdCapsule(vec3(sx, p.y, zRep), vec3(0.0, 5.1, 0.0), vec3(-1.1, 5.2, 0.0), 0.08);
        float dSt = min(dCurb, min(dPole, dArm));
        if (dSt < res.x) res = vec3(dSt, 0.76, 0.88);
    }

    // Carve persistent destruction craters into background buildings!
    float cg;
    float carve = craterSubtraction(pWorld, cg);
    if (carve > res.x) {
        res.x = carve;
        res.y = 0.95;
    }
    return res;
}

// Fast 2D Grid DDA for Towering Street-Flanking Shinjuku Skyscrapers!
bool isAvenueCleared(vec2 cell) {
    vec2 wp = (cell + 0.5) * PARCEL;
    // Wide open Shinjuku avenue + clear sightline to Park Tower, Met Gov Twin Towers & Overpass!
    if (abs(wp.x) < 12.2 && wp.y > -64.0 && wp.y < 32.0) return true;
    if (wp.y < -18.0 && wp.y > -64.0 && abs(wp.x) < 28.0) return true;
    return false;
}

float traceShinjukuDDA(vec3 ro, vec3 rd, float maxT, out vec3 outN, out float outId, out float outMat) {
    outN = vec3(0.0, 1.0, 0.0);
    outId = 0.0;
    outMat = 0.22;

    // Street ground plane (with crater depressions!)
    float tFloor = (rd.y < -0.0005) ? -ro.y / rd.y : maxT;
    float bestT = (tFloor > 0.0 && tFloor < maxT) ? tFloor : maxT;
    bool hitFloor = (tFloor > 0.0 && tFloor < maxT);

    float tStart = 0.05;
    if (ro.y > 38.0) {
        if (rd.y >= -0.001) return -1.0;
        tStart = max(0.05, (38.0 - ro.y) / rd.y);
    }
    if (tStart >= maxT) return -1.0;

    vec3 p0 = ro + rd * tStart;
    vec2 mapPos = floor(p0.xz / PARCEL);
    vec2 rdXZ = rd.xz;
    vec2 deltaDist = abs(vec2(PARCEL) / (rdXZ + sign(rdXZ + 1e-7) * 1e-7));
    vec2 stepDir = sign(rdXZ);
    vec2 sideDist = ((mapPos + step(0.0, rdXZ)) * PARCEL - p0.xz) / (rdXZ + sign(rdXZ + 1e-7) * 1e-7);

    float tCur = tStart;
    for (int i = 0; i < 52; i++) {
        if (tCur > bestT) break;
        float tNext = tStart + min(sideDist.x, sideDist.y);

        if (!isAvenueCleared(mapPos)) {
            vec2 wp = (mapPos + 0.5) * PARCEL;
            vec3 h3 = hash32(mapPos);
            bool isSideSt = (mod(mapPos.y + 100.0, 5.0) < 0.5);
            if (!isSideSt) {
                // Tall towering Shinjuku office slabs flanking both sides of the battle canyon!
                float bH = 11.0 + h3.x * h3.x * 26.0;
                vec2 hw = vec2(1.45 + h3.y * 0.55, 1.45 + h3.z * 0.55);
                vec3 bMin = vec3(wp.x - hw.x, 0.0, wp.y - hw.y);
                vec3 bMax = vec3(wp.x + hw.x, bH,  wp.y + hw.y);
                vec3 nBox;
                vec2 hitB = iBox(ro, rd, bMin, bMax, nBox);
                if (hitB.y > max(0.05, hitB.x) && hitB.x < bestT) {
                    float tHit = max(0.05, hitB.x);
                    vec3 hp = ro + rd * tHit;
                    float cg;
                    if (craterSubtraction(hp, cg) < 0.0) {
                        bestT = tHit;
                        outN = nBox;
                        outId = hash12(mapPos + vec2(3.0, 11.0));
                        outMat = 0.42;
                        hitFloor = false;
                        break;
                    }
                }
            }
        }

        if (sideDist.x < sideDist.y) {
            sideDist.x += deltaDist.x;
            mapPos.x += stepDir.x;
        } else {
            sideDist.y += deltaDist.y;
            mapPos.y += stepDir.y;
        }
        tCur = tNext;
    }

    if (bestT < maxT) {
        if (hitFloor) {
            outN = vec3(0.0, 1.0, 0.0);
            outId = 0.04;
            outMat = 0.14;
        }
        return bestT;
    }
    return -1.0;
}
`,t=`#version 300 es
precision highp float;
precision highp int;

// ============================================================================
// SHINJUKU STREET DUEL — Pass 1A (Lean ANGLE/D3D11-Safe City + 3D Boss + Jujutsu VFX)
// ============================================================================

uniform vec2 uResolution;
uniform float uTime;
uniform vec4 uCamOffset;
uniform vec4 uBossState;     // x=hpRatio, y=hitFlash, z=recoilLean, w=deathBreak
uniform vec4 uCraters[6];
uniform vec4 uSlashPlane;
uniform vec4 uSlashState;
uniform int  uActiveSkill;
uniform vec4 uSkillPhase;
uniform vec3 uSkillColor;
uniform vec4 uPersistent;

layout(location = 0) out vec4 outAlbedoLit;
layout(location = 1) out vec4 outNormalDepth;
layout(location = 2) out vec4 outVfxId;

// __INCLUDE_COMMON_CITY__

// ----------------------------------------------------------------------------
// 3D RAYMARCHED MANGA BOSS: 四腕特級呪霊・両面呪骸 (at (0, 0, -1.5), H ~7.2m)
// ----------------------------------------------------------------------------
vec2 mapBoss(vec3 pWorld) {
    if (uBossState.w > 0.92) return vec2(1e5, 0.0);
    float breath = sin(uTime * 2.4) * 0.10;
    float lean = uBossState.z;
    vec3 p = pWorld - vec3(lean * 0.65, breath, -1.5 - abs(lean) * 1.3);
    p.yz = rot2(abs(lean) * 0.22) * p.yz;
    p.xz = rot2(lean * 0.16) * p.xz;

    vec2 res = vec2(1e5, 0.0);
    vec3 ps = vec3(abs(p.x), p.y, p.z);

    // Pleated dark samurai hakama
    float dHak = sdCone(p, vec3(0.0, 0.05, 0.0), vec3(0.0, 2.75, 0.0), 1.65, 1.02);
    if (dHak < res.x) res = vec2(dHak, 10.0);

    // Muscular bare torso + broad cursed shoulders
    float dTorso = sdEllipsoid(p - vec3(0.0, 4.15, 0.0), vec3(1.38, 1.55, 0.95));
    float dChest = sdEllipsoid(ps - vec3(0.55, 4.65, 0.48), vec3(0.62, 0.52, 0.48));
    float dShld  = sdEllipsoid(ps - vec3(1.55, 5.05, -0.05), vec3(0.75, 0.56, 0.68));
    float dBody  = smin(dTorso, smin(dChest, dShld, 0.2), 0.22);

    // Four Menacing Arms
    float armS = sin(uTime * 2.2) * 0.15;
    float dU1 = sdCapsule(ps, vec3(1.55, 4.95, 0.0), vec3(2.45, 3.85 + armS, 0.55), 0.36);
    float dU2 = sdCapsule(ps, vec3(2.45, 3.85 + armS, 0.55), vec3(2.05, 4.35 + armS, 1.65), 0.31);
    float dUF = length(ps - vec3(2.02, 4.4 + armS, 1.82)) - 0.42;
    float dL1 = sdCapsule(ps, vec3(1.32, 3.75, -0.15), vec3(2.15, 2.75 - armS, 0.45), 0.32);
    float dL2 = sdCapsule(ps, vec3(2.15, 2.75 - armS, 0.45), vec3(1.15, 2.95 - armS, 1.35), 0.27);
    dBody = min(dBody, min(min(dU1, min(dU2, dUF)), min(dL1, dL2)));

    // Head + iconic bony half-face mask
    float dNeck = sdCapsule(p, vec3(0.0, 5.2, -0.05), vec3(0.0, 5.85, 0.05), 0.42);
    float dHead = sdEllipsoid(p - vec3(0.0, 6.28, 0.12), vec3(0.68, 0.84, 0.72));
    float dMask = sdEllipsoid(p - vec3(0.32, 6.32, 0.48), vec3(0.45, 0.62, 0.46));
    dBody = smin(dBody, smin(dNeck, smin(dHead, dMask, 0.12), 0.15), 0.15);
    if (dBody < res.x) res = vec2(dBody, 11.0);

    // Crimson obi sash
    float dObi = sdRoundBox(p - vec3(0.0, 2.78, 0.0), vec3(1.18, 0.36, 0.88), 0.14);
    if (dObi < res.x) res = vec2(dObi, 12.0);

    // Spiky swept-back manga hair
    float dHair = sdEllipsoid(p - vec3(0.0, 6.78, -0.14), vec3(0.76, 0.58, 0.78));
    if (dHair < res.x) res = vec2(dHair, 13.0);

    // 4 Glowing Crimson Eyes (upper + lower pairs!)
    float dEyeU = sdEllipsoid(ps - vec3(0.28, 6.42, 0.78), vec3(0.14, 0.065, 0.08));
    float dEyeL = sdEllipsoid(ps - vec3(0.32, 6.18, 0.76), vec3(0.11, 0.05, 0.07));
    if (min(dEyeU, dEyeL) < res.x) res = vec2(min(dEyeU, dEyeL), 14.0);

    // Twin curved oni horns
    float dHorn = sdCone(ps, vec3(0.55, 6.75, -0.05), vec3(1.18, 7.65, -0.25), 0.18, 0.03);
    if (dHorn < res.x) res = vec2(dHorn, 15.0);

    return res;
}

vec3 calcBossNormal(vec3 p, float eps) {
    vec2 e = vec2(1.0, -1.0) * 0.5773 * eps;
    return normalize(
        e.xyy * mapBoss(p + e.xyy).x +
        e.yyx * mapBoss(p + e.yyx).x +
        e.yxy * mapBoss(p + e.yxy).x +
        e.xxx * mapBoss(p + e.xxx).x
    );
}

vec3 calcCityNormal(vec3 p, float eps) {
    vec2 e = vec2(1.0, -1.0) * 0.5773 * eps;
    return normalize(
        e.xyy * mapShinjukuHero(p + e.xyy).x +
        e.yyx * mapShinjukuHero(p + e.yyx).x +
        e.yxy * mapShinjukuHero(p + e.yxy).x +
        e.xxx * mapShinjukuHero(p + e.xxx).x
    );
}

float traceBoss(vec3 ro, vec3 rd, float maxT, out float outMat) {
    outMat = 0.0;
    vec3 nDum;
    vec2 bb = iBox(ro, rd, vec3(-4.2, -0.3, -5.2), vec3(4.2, 8.6, 2.6), nDum);
    if (bb.y < 0.0 || bb.x > maxT) return -1.0;

    float t = max(0.05, bb.x);
    float tEnd = min(maxT, bb.y);
    for (int i = 0; i < 56; i++) {
        vec2 h = mapBoss(ro + rd * t);
        if (h.x < max(0.01, t * 0.0008)) {
            outMat = h.y;
            return t;
        }
        t += h.x * 0.9;
        if (t > tEnd) break;
    }
    return -1.0;
}

float traceHeroCity(vec3 ro, vec3 rd, float maxT, out vec2 outMatId) {
    outMatId = vec2(0.0);
    vec3 nDum;
    vec2 bb = iBox(ro, rd, vec3(-36.0, -0.5, -62.0), vec3(36.0, 44.0, 22.0), nDum);
    if (bb.y < 0.0 || bb.x > maxT) return -1.0;

    float t = max(0.05, bb.x);
    float tEnd = min(maxT, bb.y);
    for (int i = 0; i < 64; i++) {
        vec3 h = mapShinjukuHero(ro + rd * t);
        if (h.x < max(0.016, t * 0.0012)) {
            outMatId = h.yz;
            return t;
        }
        t += h.x * 0.94;
        if (t > tEnd) break;
    }
    return -1.0;
}

float distRaySeg(vec3 ro, vec3 rd, vec3 a, vec3 b, out float tRay, out float uSeg) {
    vec3 ba = b - a;
    vec3 oa = ro - a;
    float bdotb = max(dot(ba, ba), 1e-5);
    float rdotb = dot(rd, ba);
    float denom = max(bdotb - rdotb * rdotb, 1e-5);
    tRay = max(0.0, (rdotb * dot(oa, ba) - bdotb * dot(oa, rd)) / denom);
    uSeg = clamp((dot(oa, ba) + tRay * rdotb) / bdotb, 0.0, 1.0);
    return length((ro + rd * tRay) - (a + ba * uSeg));
}

// Jujutsu 7-Technique Volumetric VFX (Ten Shadows VFX are rendered in Pass 1B!)
vec3 computeJujutsuVFX(vec3 ro, vec3 rd, float sceneT, vec2 uv) {
    vec3 vfx = vec3(0.0);
    float prog   = uSkillPhase.x;
    float age    = uSkillPhase.y;
    float env    = uSkillPhase.z;
    float charge = uSkillPhase.w;
    vec3 bossCtr = vec3(0.0, 4.1, -1.5);

    if (charge > 0.02) {
        vec3 cPos = vec3(0.0, 3.2, 8.2);
        float tP = max(0.0, dot(cPos - ro, rd));
        if (tP < sceneT + 1.0) {
            float r = length((ro + rd * tP) - cPos);
            float ring = exp(-abs(r - (0.65 + (1.0 - charge) * 2.2)) * 4.0) * charge;
            vfx += uSkillColor * (ring * 2.5 + exp(-r * 1.4) * charge * 1.3);
        }
    }

    if (uPersistent.x > 0.01) {
        float v = uPersistent.x;
        vec2 vp = uv - vec2(0.0, 0.16);
        float vr = length(vp);
        float va = atan(vp.y, vp.x);
        float ring = exp(-abs(vr - 0.36) * 28.0) * 3.0 + exp(-abs(vr - 0.38) * 9.0) * 0.9;
        float streams = pow(0.5 + 0.5 * sin(va * 24.0 + uTime * 3.0 - vr * 14.0), 8.0) * smoothstep(0.32, 0.9, vr);
        float stars = smoothstep(0.985, 1.0, hash12(floor(uv * 165.0 + uTime * 0.2))) * smoothstep(0.34, 0.65, vr);
        vfx += (vec3(0.28, 0.70, 1.85) * ring + vec3(0.42, 0.82, 1.45) * streams * 0.5 + vec3(1.5) * stars) * v;
    }

    if (uActiveSkill <= 0 || uActiveSkill > 6 || env <= 0.005) return vfx;

    if (uActiveSkill == 1) {
        // BLACK FLASH
        float tP = max(0.0, dot(bossCtr - ro, rd));
        if (tP < sceneT + 3.0) {
            vec3 cp = ro + rd * tP - bossCtr;
            float r = length(cp);
            float ang = atan(cp.y, cp.x);
            float jag = abs(sin(ang * 8.0 + fbm2(vec2(ang * 3.0, age * 16.0)) * 7.5));
            float bolts = exp(-jag * 15.0) * smoothstep(7.5 * prog + 1.5, 0.5, r) * smoothstep(0.4, 1.3, r);
            float shock = exp(-abs(r - prog * 9.5) * 2.2) * (1.0 - prog);
            vfx += vec3(2.9, 0.14, 0.26) * (bolts * 2.4 + shock * 2.6) * env;
            vfx += vec3(2.5, 1.9, 1.8) * exp(-abs(r - 1.35) * 3.8) * env;
        }
    } else if (uActiveSkill == 2) {
        // REVERSAL RED
        vec3 ctr = mix(vec3(0.0, 3.6, 8.5), bossCtr, smoothstep(0.0, 0.42, prog));
        float tP = max(0.0, dot(ctr - ro, rd));
        if (tP < sceneT + 2.5) {
            float r = length((ro + rd * tP) - ctr);
            float core = exp(-r * 1.4) * 4.5;
            float ring1 = exp(-abs(r - (1.0 + prog * 10.0)) * 2.0) * 2.6;
            vfx += (vec3(3.3, 0.18, 0.14) * ring1 + vec3(3.6, 1.5, 0.9) * core) * env;
        }
    } else if (uActiveSkill == 3) {
        // HOLLOW PURPLE
        vec3 ctr = mix(vec3(0.0, 3.8, 10.5), vec3(0.0, 4.2, -16.0), smoothstep(0.05, 0.95, prog));
        float tP = max(0.0, dot(ctr - ro, rd));
        if (tP < sceneT + 4.5) {
            vec3 cp = ro + rd * tP - ctr;
            float r = length(cp);
            float ang = atan(cp.y, cp.x);
            float rad = 2.6 + sin(prog * PI) * 1.1;
            float rim = exp(-abs(r - rad) * 2.2) * 4.0;
            float cres = pow(max(0.0, cos(ang * 3.0 - age * 9.0)), 6.0) * exp(-abs(r - rad * 1.3) * 2.4) * 2.5;
            vfx += (vec3(1.85, 0.35, 3.6) * (rim + cres) + vec3(2.8, 2.2, 3.5) * exp(-abs(r - rad * 0.86) * 4.2) * 2.4) * env;
        }
    } else if (uActiveSkill == 4) {
        // PIERCING BLOOD
        vec3 pA = vec3(0.0, 3.4, 11.5);
        vec3 pB = mix(pA, vec3(0.0, 4.2, -18.0), smoothstep(0.0, 0.3, prog));
        float tRay, uSeg;
        float d = distRaySeg(ro, rd, pA, pB, tRay, uSeg);
        if (tRay < sceneT + 2.0) {
            vfx += (vec3(3.4, 0.12, 0.22) * exp(-d * 1.8) * 2.3 + vec3(3.3, 1.9, 1.7) * exp(-d * 6.5) * 4.5) * env;
        }
    } else if (uActiveSkill == 5) {
        // DISMANTLE
        float ang = uSlashState.z;
        vec2 n2 = vec2(-sin(ang), cos(ang));
        vec2 t2 = vec2(cos(ang), sin(ang));
        vec2 p2 = uv - vec2(0.0, 0.04);
        float dLine = abs(dot(p2, n2));
        float along = dot(p2, t2);
        float sweep = smoothstep(prog * 3.2 - 1.5, prog * 3.2 - 1.0, -along);
        float blade = exp(-dLine * 64.0) * 4.6 + exp(-dLine * 16.0) * 1.8;
        vfx += vec3(2.9, 2.55, 1.95) * blade * env * (0.4 + 0.6 * sweep);
    }

    return vfx;
}

void main() {
    vec2 fragCoord = gl_FragCoord.xy;
    vec2 uv = (2.0 * fragCoord - uResolution.xy) / uResolution.y;

    float sway = sin(uTime * 0.55) * 0.18;
    vec3 ro = vec3(sway, 3.65, 15.4) + uCamOffset.xyz;
    vec3 ta = vec3(0.0, 4.55, -2.5);
    float focal = 1.46 + uCamOffset.w;

    vec3 cw = normalize(ta - ro);
    vec3 cu = normalize(cross(cw, vec3(0.0, 1.0, 0.0)));
    vec3 cv = cross(cu, cw);
    vec3 rd = normalize(uv.x * cu + uv.y * cv + focal * cw);

    // 1. Boss
    float bossMat;
    float tBoss = traceBoss(ro, rd, MAX_DIST, bossMat);

    // 2. Hero Shinjuku Landmarks
    float curMax = (tBoss > 0.0) ? tBoss : MAX_DIST;
    vec2 heroMatId;
    float tHero = traceHeroCity(ro, rd, curMax, heroMatId);
    if (tHero > 0.0) curMax = tHero;

    // 3. Street Floor & Flanking Shinjuku Skyscrapers (2D DDA)
    vec3 ddaN;
    float ddaId, ddaMat;
    float tDDA = traceShinjukuDDA(ro, rd, curMax, ddaN, ddaId, ddaMat);

    float tHit = -1.0;
    vec3 n = vec3(0.0, 1.0, 0.0);
    vec3 albedo = vec3(0.965, 0.960, 0.942);
    float shadedLit = 1.0;
    float idHash = 0.0;
    float logDepth = 1.0;
    vec3 solidEmissive = vec3(0.0);

    if (tDDA > 0.0) {
        tHit = tDDA;
        n = ddaN;
        vec3 p = ro + rd * tHit;
        logDepth = clamp(log2(1.0 + tHit) / 7.2, 0.0, 1.0);
        float fp = 2.0 * tHit / (uResolution.y * focal) / max(abs(dot(n, rd)), 0.18);
        float ndl = max(dot(n, SUN_DIR), 0.0);
        idHash = clamp(ddaId * 0.56 + 0.02, 0.02, 0.58);

        if (ddaMat < 0.18) {
            // Fast analytical contact shadow under Boss on Shinjuku asphalt!
            float bSh = mix(0.18, 1.0, smoothstep(1.2, 3.8, length((p.xz - vec2(-0.5, -1.7)) * vec2(1.0, 0.85))));
            float centerLine = step(abs(p.x), 0.14) * step(0.45, fract(p.z * 0.28));
            float crosswalk = step(abs(p.z - 6.8), 1.65) * step(0.45, fract(p.x * 0.85)) * step(abs(p.x), 8.8);
            float curbDist = step(8.9, abs(p.x));
            float cracks = smoothstep(0.76, 0.88, fbm2(p.xz * 0.65));
            float streetTone = mix(0.48, 0.92, max(centerLine, max(crosswalk, curbDist * 0.7)));
            streetTone = mix(streetTone, 0.08, cracks * 0.65);
            shadedLit = clamp(streetTone * bSh, 0.04, 1.0);
        } else {
            vec2 fac = vec2(abs(n.x) > abs(n.z) ? p.z : p.x, p.y);
            float win = facadeWindowMask(fac / vec2(0.85, 1.1), vec2(0.62, 0.58), vec2(fp / 0.85, fp / 1.1) * 1.4);
            float baseLit = clamp(0.16 + 0.84 * ndl, 0.0, 1.0);
            shadedLit = (baseLit > 0.45) ? mix(baseLit, 0.16, win * 0.82) : mix(baseLit, 0.58, win * 0.35);
        }
    } else if (tHero > 0.0) {
        tHit = tHero;
        vec3 p = ro + rd * tHit;
        n = calcCityNormal(p, max(0.015, tHit * 0.0009));
        logDepth = clamp(log2(1.0 + tHit) / 7.2, 0.0, 1.0);
        float fp = 2.0 * tHit / (uResolution.y * focal) / max(abs(dot(n, rd)), 0.18);
        float ndl = max(dot(n, SUN_DIR), 0.0);
        float matTag = heroMatId.x;
        idHash = clamp(heroMatId.y * 0.56 + 0.04, 0.04, 0.60);

        float cutEdge;
        vec3 pCut = applySlashShear(p, cutEdge);
        if (cutEdge > 0.02) solidEmissive += vec3(3.2, 2.8, 1.9) * cutEdge;

        if (matTag > 0.92) {
            float cracks = smoothstep(0.68, 0.86, fbm2(p.xy * 1.3 + p.z));
            shadedLit = 0.08 + 0.14 * ndl;
            solidEmissive += uSkillColor * cracks * 1.8;
        } else if (matTag > 0.72) {
            shadedLit = clamp(0.24 + 0.72 * ndl, 0.0, 1.0);
        } else if (n.y < 0.65) {
            vec2 fac = vec2(abs(n.x) > abs(n.z) ? pCut.z : pCut.x, pCut.y);
            float win = facadeWindowMask(fac / vec2(0.62, 1.05), vec2(0.58, 0.70), vec2(fp / 0.62, fp / 1.05) * 1.4);
            float baseLit = clamp(0.18 + 0.82 * ndl, 0.0, 1.0);
            shadedLit = (baseLit > 0.45) ? mix(baseLit, 0.15, win * 0.84) : mix(baseLit, 0.55, win * 0.32);
        } else {
            shadedLit = clamp(0.84 * ndl + 0.16, 0.0, 1.0);
        }
    } else if (tBoss > 0.0) {
        tHit = tBoss;
        vec3 p = ro + rd * tHit;
        n = calcBossNormal(p, max(0.01, tHit * 0.0008));
        logDepth = clamp(log2(1.0 + tHit) / 7.2, 0.0, 1.0);
        float ndl = max(dot(n, SUN_DIR), 0.0);
        float rim = pow(1.0 - max(dot(n, -rd), 0.0), 3.0);

        // Authentic Boss Manga Colors (sleek Sukuna-style thin arm/wrist rings + white kimono collar!)
        if (bossMat < 10.5) albedo = vec3(0.11, 0.11, 0.14);
        else if (bossMat < 11.5) {
            float armRing = step(0.88, abs(sin(p.x * 7.5 + p.y * 2.5))) * step(1.45, abs(p.x));
            float chestV  = step(abs(abs(p.x) - (p.y - 2.6) * 0.42), 0.12) * step(2.8, p.y) * step(p.y, 5.2);
            albedo = mix(vec3(0.95, 0.92, 0.89), vec3(0.07, 0.06, 0.09), max(armRing, chestV));
            if (uBossState.x < 0.75) {
                float crk = abs(sin(p.x * 5.2 + p.y * 3.8)) + abs(sin(p.z * 4.5 - p.y * 5.0));
                if (crk < (1.0 - uBossState.x) * 0.25) solidEmissive += vec3(2.4, 0.2, 0.28);
            }
        } else if (bossMat < 12.5) albedo = vec3(0.58, 0.09, 0.14);
        else if (bossMat < 13.5) albedo = vec3(0.14, 0.11, 0.15);
        else if (bossMat < 14.5) { albedo = vec3(0.96, 0.12, 0.18); solidEmissive += vec3(2.8, 0.22, 0.28); }
        else albedo = vec3(0.88, 0.84, 0.78);

        if (uBossState.y > 0.05) solidEmissive += vec3(1.8, 0.25, 0.35) * uBossState.y;
        shadedLit = clamp(0.22 + 0.78 * ndl + rim * 0.18, 0.0, 1.0);
        idHash = clamp(0.66 + fract(bossMat * 0.137) * 0.16, 0.66, 0.82);
    }

    vec3 vfxHdr = solidEmissive + computeJujutsuVFX(ro, rd, (tHit > 0.0 ? tHit : MAX_DIST), uv);
    vec3 vfxPacked = vfxHdr / (1.0 + vfxHdr);

    outAlbedoLit   = vec4(clamp(albedo, 0.0, 1.0), clamp(shadedLit, 0.0, 1.0));
    outNormalDepth = vec4(n * 0.5 + 0.5, logDepth);
    outVfxId       = vec4(vfxPacked, idHash);
}
`,n=`#version 300 es
precision highp float;
precision highp int;

// ============================================================================
// SHINJUKU STREET DUEL — Pass 2 (G-Pen Ink Outlines, 45-deg Manga Screentone
// for B&W Shinjuku, Crisp Manga Cel Shading for 3D Boss & All 9 Shikigami,
// Speedlines, Impact-Frame Inversion, Selective HDR Bloom & AgX Tonemapping)
// ============================================================================

uniform sampler2D uAlbedoLit;
uniform sampler2D uNormalDepth;
uniform sampler2D uVfxId;

uniform vec2 uResolution;
uniform float uTime;
uniform int  uDebugMode;     // 0 Beauty | 1 Lineart | 2 Normals | 3 ObjectID | 4 Depth/Tone
uniform vec4 uPersistent;    // x = Void domain, y = Mahoraga, z = wheelAngle, w = impactInvert
uniform vec4 uSpeedlines;    // x = intensity, y = focalX, z = focalY, w = chromaShock
uniform vec3 uSkillColor;

out vec4 fragColor;

const vec3 PAPER_WHITE = vec3(0.968, 0.962, 0.946);
const vec3 INDIA_INK   = vec3(0.032, 0.032, 0.045);

uint pcgHash(uint v) {
    uint state = v * 747796405u + 2891336453u;
    uint word = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
    return (word >> 22u) ^ word;
}

float hash12(vec2 p) {
    uvec2 q = uvec2(ivec2(floor(p)));
    return float(pcgHash(q.x ^ pcgHash(q.y + 374761393u))) * (1.0 / 4294967296.0);
}

vec3 tonemapAgX(vec3 val) {
    val = max(val, vec3(0.0));
    const mat3 agxMat = mat3(
        0.842479062253094, 0.0423282422610123, 0.0423756549057051,
        0.0784335999999992, 0.878468636469772, 0.0784336,
        0.0792237451477643, 0.0791661274605434, 0.879142973793104
    );
    const mat3 agxInv = mat3(
         1.19687900512017, -0.0528968517574562, -0.0529716355144438,
        -0.0980208811401368, 1.15190312990417, -0.0980434501171241,
        -0.0990297440797205, -0.0989611768448433, 1.15107367264116
    );
    val = agxMat * val;
    val = clamp(log2(max(val, vec3(1e-6))), -12.47393, 4.026069);
    val = (val + 12.47393) / (4.026069 + 12.47393);
    vec3 x2 = val * val;
    vec3 x4 = x2 * x2;
    val = +15.5 * x4 * x2 - 40.14 * x4 * val + 31.96 * x4 - 6.868 * x2 * val + 0.4298 * x2 + 0.1191 * val - 0.00232;
    val = agxInv * val;
    return clamp(val, 0.0, 1.0);
}

vec3 unpackHdr(vec3 c) {
    vec3 cl = clamp(c, 0.0, 0.975);
    return cl / max(vec3(1.0) - cl, vec3(0.025));
}

// 45-deg Ben-Day halftone screentone + architectural pen cross-hatching
float mangaScreentone(vec2 fragCoord, float tone) {
    vec2 r = mat2(0.7071, -0.7071, 0.7071, 0.7071) * fragCoord;
    vec2 cell = fract(r / 4.2) - 0.5;
    float dDot = length(cell);
    float hatch = smoothstep(0.32, 0.48, abs(fract(r.x / 3.4) - 0.5));
    float dotMask = smoothstep(0.18, 0.25, dDot + (tone - 0.34) * 1.15);
    if (tone < 0.18) return 0.0;
    if (tone < 0.36) return mix(0.0, dotMask * hatch, smoothstep(0.15, 0.28, tone));
    if (tone < 0.62) return mix(dotMask, 1.0, smoothstep(0.42, 0.62, tone));
    return 1.0;
}

float mangaSpeedlines(vec2 uv, vec2 focal, float intensity) {
    if (intensity <= 0.01) return 0.0;
    vec2 d = uv - focal;
    float r = length(d);
    float ang = atan(d.y, d.x);
    float spoke1 = hash12(vec2(floor(ang * 92.0), floor(uTime * 18.0)));
    float spoke2 = hash12(vec2(floor(ang * 46.0 + 13.0), floor(uTime * 14.0)));
    float spikes = smoothstep(0.66, 0.92, spoke1) * smoothstep(0.38 + spoke2 * 0.26, 0.88, r);
    return spikes * intensity;
}

void main() {
    vec2 fragCoord = gl_FragCoord.xy;
    vec2 texel = 1.0 / uResolution;
    vec2 uv = fragCoord * texel;
    vec2 suv = (2.0 * fragCoord - uResolution) / uResolution.y;

    float chroma = uSpeedlines.w * 0.008;
    vec2 dirC = normalize(suv + vec2(1e-5)) * chroma * length(suv);

    vec4 alC = texture(uAlbedoLit, uv);
    vec4 ndC = texture(uNormalDepth, uv);
    vec4 viC = texture(uVfxId, uv);

    vec3  albedo = alC.rgb;
    float litVal = alC.a;
    vec3  nC     = ndC.rgb * 2.0 - 1.0;
    float depthC = ndC.a;
    float idC    = viC.a;
    bool isSky   = (depthC >= 0.996);
    bool isChar  = (idC >= 0.64);

    // DEBUG MODES (shader-art-coding convention!)
    if (uDebugMode == 2) { fragColor = vec4(ndC.rgb, 1.0); return; }
    if (uDebugMode == 3) {
        vec3 colId = vec3(hash12(vec2(idC * 255.0, 1.0)), hash12(vec2(idC * 255.0, 7.0)), hash12(vec2(idC * 255.0, 19.0)));
        fragColor = vec4(isSky ? vec3(0.95) : colId, 1.0);
        return;
    }
    if (uDebugMode == 4) { fragColor = vec4(vec3(1.0 - depthC, litVal, isChar ? 1.0 : 0.2), 1.0); return; }

    // ------------------------------------------------------------------------
    // 1. Bold G-Pen Manga Ink Edge Detection (thicker crisp lines on Boss & Shikigami!)
    // ------------------------------------------------------------------------
    float edgeN = 0.0, edgeD = 0.0, edgeI = 0.0;
    float stepPx = isChar ? 1.35 : 1.0;
    vec2 offs[4];
    offs[0] = vec2( texel.x * stepPx, 0.0);
    offs[1] = vec2(-texel.x * stepPx, 0.0);
    offs[2] = vec2(0.0,  texel.y * stepPx);
    offs[3] = vec2(0.0, -texel.y * stepPx);

    for (int i = 0; i < 4; i++) {
        vec4 ndS = texture(uNormalDepth, uv + offs[i]);
        vec4 viS = texture(uVfxId, uv + offs[i]);
        edgeN = max(edgeN, length(nC - (ndS.rgb * 2.0 - 1.0)));
        edgeD = max(edgeD, abs(depthC - ndS.a));
        edgeI = max(edgeI, step(0.022, abs(idC - viS.a)));
    }

    float horizonFade = isChar ? 1.0 : smoothstep(0.99, 0.78, depthC);
    float lineNormal  = smoothstep(isChar ? 0.34 : 0.28, isChar ? 0.68 : 0.56, edgeN);
    float lineDepth   = smoothstep(isChar ? 0.009 : 0.014, isChar ? 0.024 : 0.032, edgeD);
    float lineId      = edgeI * (isChar ? 0.92 : 0.72 * smoothstep(0.92, 0.60, depthC));
    float inkLine     = clamp(max(max(lineNormal, lineDepth), lineId), 0.0, 1.0) * horizonFade;

    if (uDebugMode == 1) {
        fragColor = vec4(mix(PAPER_WHITE, INDIA_INK, inkLine), 1.0);
        return;
    }

    // ------------------------------------------------------------------------
    // 2. B&W Shinjuku Manga Shading vs Crisp Colored-Manga 3D Characters!
    // ------------------------------------------------------------------------
    vec3 baseCol;
    if (isSky) {
        baseCol = PAPER_WHITE;
    } else if (isChar) {
        // Jump-manga crisp 3-band cel shading + fine cross-hatch in deep shadow + bold black ink contours!
        float cel = 0.42 + 0.34 * smoothstep(0.28, 0.34, litVal) + 0.28 * smoothstep(0.66, 0.72, litVal);
        // Subtle manga pen cross-hatching inside dark shadow bands of characters
        vec2 r = mat2(0.7071, -0.7071, 0.7071, 0.7071) * fragCoord;
        float hatch = smoothstep(0.30, 0.46, abs(fract(r.x / 3.8) - 0.5));
        float shadowHatch = (litVal < 0.35) ? mix(0.72, 1.0, hatch) : 1.0;
        baseCol = albedo * cel * shadowHatch;
        // Bold hand-inked black G-pen contour outline around Boss & all 9 Shikigami!
        baseCol = mix(baseCol, INDIA_INK, inkLine * 0.95);
    } else {
        // Monochrome Shinjuku street & skyscrapers with 45-deg halftone screentone!
        float mTone = mangaScreentone(fragCoord, litVal);
        float farHaze = smoothstep(0.78, 0.985, depthC);
        float finalTone = mix(mTone, 1.0, farHaze * 0.88);
        finalTone *= (1.0 - inkLine * 0.92);
        baseCol = mix(INDIA_INK, PAPER_WHITE, clamp(finalTone, 0.0, 1.0));
        float grain = (hash12(fragCoord * 0.75) - 0.5) * 0.02;
        baseCol = clamp(baseCol + grain, 0.0, 1.0);
    }

    // ------------------------------------------------------------------------
    // 3. Unlimited Void Domain Cosmic Inversion
    // ------------------------------------------------------------------------
    if (uPersistent.x > 0.01) {
        float v = uPersistent.x;
        vec3 cosmicBase = mix(vec3(0.02, 0.03, 0.09), vec3(0.07, 0.15, 0.30), 1.0 - dot(baseCol, vec3(0.333)));
        vec3 cyanEdge = vec3(0.32, 0.85, 1.48) * inkLine * 0.95;
        baseCol = mix(baseCol, cosmicBase + cyanEdge, v * (isChar ? 0.55 : 0.92));
    }

    // ------------------------------------------------------------------------
    // 4. Selective-Color HDR Cursed Energy & 9-Tap Bloom Breakthrough!
    // ------------------------------------------------------------------------
    vec3 vfxCenter = vec3(
        unpackHdr(texture(uVfxId, uv + dirC).rgb).r,
        unpackHdr(viC.rgb).g,
        unpackHdr(texture(uVfxId, uv - dirC).rgb).b
    );

    vec3 bloom = vec3(0.0);
    vec2 bStep = texel * 3.6;
    bloom += unpackHdr(texture(uVfxId, uv + vec2(-bStep.x, -bStep.y)).rgb) * 0.075;
    bloom += unpackHdr(texture(uVfxId, uv + vec2( 0.0,     -bStep.y)).rgb) * 0.125;
    bloom += unpackHdr(texture(uVfxId, uv + vec2( bStep.x, -bStep.y)).rgb) * 0.075;
    bloom += unpackHdr(texture(uVfxId, uv + vec2(-bStep.x,  0.0    )).rgb) * 0.125;
    bloom += vfxCenter * 0.20;
    bloom += unpackHdr(texture(uVfxId, uv + vec2( bStep.x,  0.0    )).rgb) * 0.125;
    bloom += unpackHdr(texture(uVfxId, uv + vec2(-bStep.x,  bStep.y)).rgb) * 0.075;
    bloom += unpackHdr(texture(uVfxId, uv + vec2( 0.0,      bStep.y)).rgb) * 0.125;
    bloom += unpackHdr(texture(uVfxId, uv + vec2( bStep.x,  bStep.y)).rgb) * 0.075;

    vec2 wStep = texel * 9.0;
    vec3 halo = 0.25 * (
        unpackHdr(texture(uVfxId, uv + vec2(-wStep.x, -wStep.y)).rgb) +
        unpackHdr(texture(uVfxId, uv + vec2( wStep.x, -wStep.y)).rgb) +
        unpackHdr(texture(uVfxId, uv + vec2(-wStep.x,  wStep.y)).rgb) +
        unpackHdr(texture(uVfxId, uv + vec2( wStep.x,  wStep.y)).rgb)
    );

    vec3 totalVfx = vfxCenter + bloom * 0.62 + halo * 0.38;
    float vfxEnergy = max(totalVfx.r, max(totalVfx.g, totalVfx.b));

    vec3 baseLin = pow(clamp(baseCol, 0.0, 1.0), vec3(2.2));
    float suppressPaper = smoothstep(0.10, 1.5, vfxEnergy) * (isChar ? 0.35 : 0.62);
    vec3 compLin = baseLin * (1.0 - suppressPaper) + totalVfx;

    vec3 mappedVfx = tonemapAgX(compLin * 1.06);
    vec3 mappedSrgb = pow(clamp(mappedVfx, 0.0, 1.0), vec3(1.0 / 2.2));
    vec3 finalCol = mix(baseCol, mappedSrgb, smoothstep(0.02, 0.18, vfxEnergy));
    if (isChar) {
        // Keep bold hand-inked G-pen character outlines crisp even through bloom!
        finalCol = mix(finalCol, INDIA_INK, inkLine * 0.88);
    }

    // ------------------------------------------------------------------------
    // 5. Manga Speedlines (集中線) & Impact-Frame Inversion!
    // ------------------------------------------------------------------------
    float spd = mangaSpeedlines(suv, uSpeedlines.yz, uSpeedlines.x);
    finalCol = mix(finalCol, INDIA_INK, spd * 0.88);

    if (uPersistent.w > 0.05) {
        float lumInv = dot(finalCol, vec3(0.299, 0.587, 0.114));
        vec3 invCol = mix(PAPER_WHITE, INDIA_INK, step(0.45, lumInv));
        invCol = mix(invCol, uSkillColor * 1.2, smoothstep(0.6, 2.2, vfxEnergy) * 0.65);
        finalCol = mix(finalCol, invCol, uPersistent.w);
    }

    float vig = smoothstep(1.42, 0.72, length(suv * vec2(0.72, 1.0)));
    finalCol *= mix(0.89, 1.0, vig);

    float dither = (hash12(fragCoord + fract(uTime) * 60.0) - 0.5) / 255.0;
    fragColor = vec4(clamp(finalCol + dither, 0.0, 1.0), 1.0);
}
`,r=`#version 300 es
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
`,i=`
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
`,a={7:`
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
`,8:`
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
`,9:`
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
`,10:`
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
`,11:`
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
`,12:`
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
`,13:`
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
`,14:`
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
`,15:`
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
`};function o(e){let t=a[e];return t?r+`
`+t+`
`+i:null}var s=t.replace(`// __INCLUDE_COMMON_CITY__`,e),c=`#version 300 es
precision highp float;
void main() {
  vec2 p = vec2((gl_VertexID == 1) ? 3.0 : -1.0, (gl_VertexID == 2) ? 3.0 : -1.0);
  gl_Position = vec4(p, 0.0, 1.0);
}`;function l(e,t,n,r){let i=e.createShader(t);if(e.shaderSource(i,n),e.compileShader(i),!e.getShaderParameter(i,e.COMPILE_STATUS)){let t=e.getShaderInfoLog(i)||`Unknown shader compile error`;throw e.deleteShader(i),Error(`[GLSL ${r}] ${t}`)}return i}function u(e,t,n,r){let i=l(e,e.VERTEX_SHADER,t,`${r}:VS`),a=l(e,e.FRAGMENT_SHADER,n,`${r}:FS`),o=e.createProgram();if(e.attachShader(o,i),e.attachShader(o,a),e.linkProgram(o),e.deleteShader(i),e.deleteShader(a),!e.getProgramParameter(o,e.LINK_STATUS)){let t=e.getProgramInfoLog(o)||`Unknown link error`;throw e.deleteProgram(o),Error(`[GLSL Link ${r}] ${t}`)}return o}function d(e,t,n){let r=e.createTexture();return e.bindTexture(e.TEXTURE_2D,r),e.texImage2D(e.TEXTURE_2D,0,e.RGBA8,t,n,0,e.RGBA,e.UNSIGNED_BYTE,null),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),r}function f(e,t,n){let r=d(e,t,n),i=d(e,t,n),a=d(e,t,n),o=e.createFramebuffer();e.bindFramebuffer(e.FRAMEBUFFER,o),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,r,0),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT1,e.TEXTURE_2D,i,0),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT2,e.TEXTURE_2D,a,0),e.drawBuffers([e.COLOR_ATTACHMENT0,e.COLOR_ATTACHMENT1,e.COLOR_ATTACHMENT2]);let s=e.checkFramebufferStatus(e.FRAMEBUFFER);if(s!==e.FRAMEBUFFER_COMPLETE)throw Error(`MRT FBO incomplete: 0x${s.toString(16)}`);return e.bindFramebuffer(e.FRAMEBUFFER,null),{fbo:o,tAl:r,tND:i,tVI:a}}function ee(e,t){t&&(e.deleteFramebuffer(t.fbo),e.deleteTexture(t.tAl),e.deleteTexture(t.tND),e.deleteTexture(t.tVI))}function p(e){let t=e.getContext(`webgl2`,{antialias:!1,alpha:!1,depth:!1,stencil:!1,powerPreference:`high-performance`,preserveDrawingBuffer:!1});if(!t)throw Error(`WebGL2 context unavailable`);let r=t.createVertexArray(),i=u(t,c,s,`ShinjukuCityBoss`),a=u(t,c,n,`MangaPost`),l=new Map;function d(e){if(l.has(e))return l.get(e);let n=o(e);if(!n)return null;let r=u(t,c,n,`Shikigami_${e}`),i={prog:r,uPrevAlbedo:t.getUniformLocation(r,`uPrevAlbedo`),uPrevNormDepth:t.getUniformLocation(r,`uPrevNormDepth`),uPrevVfxId:t.getUniformLocation(r,`uPrevVfxId`),uResolution:t.getUniformLocation(r,`uResolution`),uTime:t.getUniformLocation(r,`uTime`),uCamOffset:t.getUniformLocation(r,`uCamOffset`),uSkillPhase:t.getUniformLocation(r,`uSkillPhase`),uPersistent:t.getUniformLocation(r,`uPersistent`)};return l.set(e,i),i}let p={uResolution:t.getUniformLocation(i,`uResolution`),uTime:t.getUniformLocation(i,`uTime`),uCamOffset:t.getUniformLocation(i,`uCamOffset`),uBossState:t.getUniformLocation(i,`uBossState`),uCraters:t.getUniformLocation(i,`uCraters`),uSlashPlane:t.getUniformLocation(i,`uSlashPlane`),uSlashState:t.getUniformLocation(i,`uSlashState`),uActiveSkill:t.getUniformLocation(i,`uActiveSkill`),uSkillPhase:t.getUniformLocation(i,`uSkillPhase`),uSkillColor:t.getUniformLocation(i,`uSkillColor`),uPersistent:t.getUniformLocation(i,`uPersistent`)},m={uAlbedoLit:t.getUniformLocation(a,`uAlbedoLit`),uNormalDepth:t.getUniformLocation(a,`uNormalDepth`),uVfxId:t.getUniformLocation(a,`uVfxId`),uResolution:t.getUniformLocation(a,`uResolution`),uTime:t.getUniformLocation(a,`uTime`),uDebugMode:t.getUniformLocation(a,`uDebugMode`),uPersistent:t.getUniformLocation(a,`uPersistent`),uSpeedlines:t.getUniformLocation(a,`uSpeedlines`),uSkillColor:t.getUniformLocation(a,`uSkillColor`)},h=null,g=null,_=0,v=0,te=.85;function ne(){let n=Math.min(window.devicePixelRatio||1,1.5),r=Math.max(320,Math.floor(window.innerWidth*n)),i=Math.max(200,Math.floor(window.innerHeight*n));(e.width!==r||e.height!==i)&&(e.width=r,e.height=i);let a=Math.max(320,Math.floor(r*te)),o=Math.max(200,Math.floor(i*te));a===_&&o===v&&h&&g||(_=a,v=o,ee(t,h),ee(t,g),h=f(t,_,v),g=f(t,_,v))}function re(e,n,r,i){let a=d(e);return a?(t.bindFramebuffer(t.FRAMEBUFFER,r.fbo),t.viewport(0,0,_,v),t.useProgram(a.prog),t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,n.tAl),t.uniform1i(a.uPrevAlbedo,0),t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,n.tND),t.uniform1i(a.uPrevNormDepth,1),t.activeTexture(t.TEXTURE2),t.bindTexture(t.TEXTURE_2D,n.tVI),t.uniform1i(a.uPrevVfxId,2),t.uniform2f(a.uResolution,_,v),t.uniform1f(a.uTime,i.time),t.uniform4fv(a.uCamOffset,i.camOffset),t.uniform4fv(a.uSkillPhase,i.skillPhase),t.uniform4fv(a.uPersistent,i.persistent),t.drawArrays(t.TRIANGLES,0,3),r):n}function ie(n){ne(),t.bindVertexArray(r),t.bindFramebuffer(t.FRAMEBUFFER,h.fbo),t.viewport(0,0,_,v),t.useProgram(i),t.uniform2f(p.uResolution,_,v),t.uniform1f(p.uTime,n.time),t.uniform4fv(p.uCamOffset,n.camOffset),t.uniform4fv(p.uBossState,n.bossState),t.uniform4fv(p.uCraters,n.craters),t.uniform4fv(p.uSlashPlane,n.slashPlane),t.uniform4fv(p.uSlashState,n.slashState),t.uniform1i(p.uActiveSkill,n.activeSkill),t.uniform4fv(p.uSkillPhase,n.skillPhase),t.uniform3fv(p.uSkillColor,n.skillColor),t.uniform4fv(p.uPersistent,n.persistent),t.drawArrays(t.TRIANGLES,0,3);let o=h,s=g;n.persistent[1]>.01&&(o=re(7,o,s,n),s=o===h?g:h),n.activeSkill>=8&&n.activeSkill<=15&&n.skillPhase[2]>.005&&(o=re(n.activeSkill,o,s,n)),t.bindFramebuffer(t.FRAMEBUFFER,null),t.viewport(0,0,e.width,e.height),t.useProgram(a),t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,o.tAl),t.uniform1i(m.uAlbedoLit,0),t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,o.tND),t.uniform1i(m.uNormalDepth,1),t.activeTexture(t.TEXTURE2),t.bindTexture(t.TEXTURE_2D,o.tVI),t.uniform1i(m.uVfxId,2),t.uniform2f(m.uResolution,e.width,e.height),t.uniform1f(m.uTime,n.time),t.uniform1i(m.uDebugMode,n.debugMode),t.uniform4fv(m.uPersistent,n.persistent),t.uniform4fv(m.uSpeedlines,n.speedlines),t.uniform3fv(m.uSkillColor,n.skillColor),t.drawArrays(t.TRIANGLES,0,3)}return{render:ie,setResScale:e=>{te=Math.max(.5,Math.min(1,e)),_=0},getSize:()=>({w:_,h:v})}}function m(){let e=null,t=null,n=!1;function r(){if(n)return null;if(!e){let n=window.AudioContext||window.webkitAudioContext;if(!n)return null;e=new n;let r=e.sampleRate*2;t=e.createBuffer(1,r,e.sampleRate);let i=t.getChannelData(0);for(let e=0;e<r;e++)i[e]=Math.random()*2-1}return e.state===`suspended`&&e.resume().catch(()=>{}),e}function i(e,t,n,r,i,a=.25,o=0){let s=e.currentTime+o,c=e.createOscillator(),l=e.createGain();c.type=t,c.frequency.setValueAtTime(n,s),r!==n&&c.frequency.exponentialRampToValueAtTime(Math.max(18,r),s+i),l.gain.setValueAtTime(1e-4,s),l.gain.linearRampToValueAtTime(a,s+Math.min(.02,i*.2)),l.gain.exponentialRampToValueAtTime(1e-4,s+i),c.connect(l).connect(e.destination),c.start(s),c.stop(s+i+.02)}function a(e,n,r,i,a,o=.22,s=1.5,c=0){let l=e.currentTime+c,u=e.createBufferSource();u.buffer=t;let d=e.createBiquadFilter();d.type=r,d.Q.value=s,d.frequency.setValueAtTime(i,l),a!==i&&d.frequency.exponentialRampToValueAtTime(Math.max(40,a),l+n);let f=e.createGain();f.gain.setValueAtTime(1e-4,l),f.gain.linearRampToValueAtTime(o,l+Math.min(.015,n*.15)),f.gain.exponentialRampToValueAtTime(1e-4,l+n),u.connect(d).connect(f).connect(e.destination),u.start(l),u.stop(l+n+.02)}let o={wake(){r()},get muted(){return n},set muted(e){n=!!e},blackFlash(){let e=r();e&&(i(e,`sawtooth`,1200,95,.14,.22),i(e,`sine`,150,30,.42,.48,.02),a(e,.26,`bandpass`,2400,420,.34,2.5,.01),i(e,`square`,680,1800,.09,.12,.03))},redFire(){let e=r();e&&(i(e,`sawtooth`,620,220,.2,.16),a(e,.2,`bandpass`,1800,600,.18,2))},redHit(){o.redBlast()},redBlast(){let e=r();e&&(i(e,`sine`,240,32,.65,.5),i(e,`sawtooth`,420,68,.45,.2),a(e,.55,`lowpass`,1800,140,.36,1.2))},purpleFire(){o.purpleBlast()},purpleBlast(){let e=r();e&&(i(e,`sine`,180,52,1.05,.45),i(e,`triangle`,540,130,.9,.22,.03),i(e,`sawtooth`,92,42,1.1,.22,.05),a(e,.95,`bandpass`,1400,260,.34,2,.02))},bloodFire(){o.piercingBlood()},piercingBlood(){let e=r();e&&(i(e,`sawtooth`,1600,280,.22,.22),i(e,`sine`,95,36,.38,.36),a(e,.58,`bandpass`,3600,950,.38,4.2),a(e,.35,`highpass`,2200,1200,.18,1,.04))},voidOpen(){o.unlimitedVoid()},unlimitedVoid(){let e=r();e&&(i(e,`sine`,130,28,1.5,.52),i(e,`sine`,528,1056,1.2,.14,.06),i(e,`triangle`,792,1584,1.35,.11,.12),i(e,`sine`,1320,660,1.6,.09,.18),a(e,1.1,`bandpass`,600,2600,.16,3,.05))},dismantle(e=!1){let t=r();t&&(i(t,`sawtooth`,e?2600:2100,e?190:340,e?.18:.11,e?.22:.14),a(t,e?.24:.14,`highpass`,2800,720,e?.34:.24,2.2),e&&(i(t,`sine`,140,26,.45,.46,.02),i(t,`triangle`,920,140,.25,.16,.01)))},mahoragaWheel(){let e=r();e&&(i(e,`square`,220,75,.07,.28),a(e,.07,`bandpass`,1400,500,.32,3.5),i(e,`sine`,196,194,1.3,.28,.04),i(e,`triangle`,392*1.41,548.8,.95,.15,.04),i(e,`sine`,587,582,.75,.1,.05))},mahoragaSummon(){let e=r();e&&(i(e,`sine`,64,34,1.4,.45),a(e,.95,`lowpass`,360,900,.22,1.4),setTimeout(()=>o.mahoragaWheel(),280))},mahoragaSlash(){let e=r();e&&(i(e,`sawtooth`,880,120,.22,.24),i(e,`sine`,140,38,.36,.42),a(e,.28,`bandpass`,2e3,380,.3,2))},divineDogs(){let e=r();e&&(i(e,`sawtooth`,340,140,.24,.2),a(e,.2,`bandpass`,2200,620,.32,2.2,.08),a(e,.22,`bandpass`,2600,540,.34,2.2,.28),i(e,`sine`,160,42,.3,.35,.1))},nue(){let e=r();e&&(i(e,`triangle`,1450,680,.32,.18),a(e,.38,`highpass`,3200,650,.38,2.4,.16),i(e,`sawtooth`,980,82,.34,.26,.18),i(e,`sine`,130,26,.55,.48,.2))},maxElephant(){let e=r();e&&(i(e,`sawtooth`,190,520,.28,.22),i(e,`sawtooth`,520,260,.35,.2,.25),a(e,.95,`bandpass`,1400,420,.38,1.1,.18),i(e,`sine`,110,34,.7,.42,.2))},toad(){let e=r();e&&(i(e,`sine`,110,175,.18,.3),i(e,`sawtooth`,850,180,.14,.22,.15),i(e,`sine`,140,28,.42,.46,.24),a(e,.26,`lowpass`,1200,180,.32,1.2,.24))},greatSerpent(){let e=r();e&&(a(e,.45,`highpass`,3600,1800,.22,3),i(e,`sine`,85,30,.85,.48,.08),i(e,`sawtooth`,260,65,.55,.22,.18),a(e,.4,`lowpass`,1400,160,.35,1,.22))},rabbitEscape(){let e=r();if(e)for(let t=0;t<7;t++)i(e,`triangle`,320+t%3*140,620+t*45,.09,.13,t*.09),a(e,.07,`bandpass`,1800,700,.14,2,t*.09+.02)},piercingOx(){let e=r();e&&(i(e,`sawtooth`,95,58,.55,.32),i(e,`sine`,135,24,.65,.54,.22),a(e,.48,`lowpass`,1600,140,.42,1,.22))},roundDeer(){let e=r();e&&(i(e,`sine`,440,660,1.1,.16),i(e,`sine`,660,990,1.1,.13,.12),i(e,`triangle`,880,1320,1,.11,.24),a(e,.7,`bandpass`,2400,4200,.12,3.5,.06))},chargeTick(e=320){let t=r();t&&i(t,`sine`,e,e*1.18,.11,.07)},golemHit(e=!1){let t=r();t&&(i(t,`sine`,e?110:145,36,e?.28:.15,e?.32:.18),a(t,e?.22:.11,`lowpass`,e?1100:850,180,e?.26:.14,1))},golemShatter(){let e=r();if(e){i(e,`sine`,95,22,.9,.55),a(e,.85,`lowpass`,1500,120,.44,.9);for(let t=0;t<4;t++)a(e,.25,`bandpass`,900-t*140,220,.22,1.8,.1+t*.11)}}};return o}var h=typeof self<`u`?self:{};function g(e,t){e:{for(var n=[`CLOSURE_FLAGS`],r=h,i=0;i<n.length;i++)if((r=r[n[i]])==null){n=null;break e}n=r}return(e=n&&n[e])??t}function _(){throw Error(`Invalid UTF8`)}function v(e,t){return t=String.fromCharCode.apply(null,t),e==null?t:e+t}var te,ne,re=typeof TextDecoder<`u`,ie,ae=typeof TextEncoder<`u`;function oe(e){if(ae)e=(ie||=new TextEncoder).encode(e);else{let n=0,r=new Uint8Array(3*e.length);for(let i=0;i<e.length;i++){var t=e.charCodeAt(i);if(t<128)r[n++]=t;else{if(t<2048)r[n++]=t>>6|192;else{if(t>=55296&&t<=57343){if(t<=56319&&i<e.length){let a=e.charCodeAt(++i);if(a>=56320&&a<=57343){t=1024*(t-55296)+a-56320+65536,r[n++]=t>>18|240,r[n++]=t>>12&63|128,r[n++]=t>>6&63|128,r[n++]=63&t|128;continue}i--}t=65533}r[n++]=t>>12|224,r[n++]=t>>6&63|128}r[n++]=63&t|128}}e=n===r.length?r:r.subarray(0,n)}return e}function se(e){h.setTimeout((()=>{throw e}),0)}var ce,le=g(610401301,!1),ue=g(748402147,!0);function de(){var e=h.navigator;return(e&&=e.userAgent)?e:``}var fe=h.navigator;function pe(e){return pe[` `](e),e}ce=fe&&fe.userAgentData||null,pe[` `]=function(){};var me={},he=null;function y(e){let t=e.length,n=3*t/4;n%3?n=Math.floor(n):`=.`.indexOf(e[t-1])!=-1&&(n=`=.`.indexOf(e[t-2])==-1?n-1:n-2);let r=new Uint8Array(n),i=0;return function(e,t){function n(t){for(;r<e.length;){let t=e.charAt(r++),n=he[t];if(n!=null)return n;if(!/^[\s\xa0]*$/.test(t))throw Error(`Unknown base64 encoding at char: `+t)}return t}b();let r=0;for(;;){let e=n(-1),r=n(0),i=n(64),a=n(64);if(a===64&&e===-1)break;t(e<<2|r>>4),i!=64&&(t(r<<4&240|i>>2),a!=64&&t(i<<6&192|a))}}(e,(function(e){r[i++]=e})),i===n?r:r.subarray(0,i)}function b(){if(!he){he={};var e=`ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789`.split(``),t=[`+/=`,`+/`,`-_=`,`-_.`,`-_`];for(let n=0;n<5;n++){let r=e.concat(t[n].split(``));me[n]=r;for(let e=0;e<r.length;e++){let t=r[e];he[t]===void 0&&(he[t]=e)}}}}var ge=typeof Uint8Array<`u`,_e=(!!(le&&ce&&ce.brands.length>0)||de().indexOf(`Trident`)==-1&&de().indexOf(`MSIE`)==-1)&&typeof btoa==`function`,ve=/[-_.]/g,ye={"-":`+`,_:`/`,".":`=`};function be(e){return ye[e]||``}function xe(e){if(!_e)return y(e);e=ve.test(e)?e.replace(ve,be):e,e=atob(e);let t=new Uint8Array(e.length);for(let n=0;n<e.length;n++)t[n]=e.charCodeAt(n);return t}function Se(e){return ge&&e!=null&&e instanceof Uint8Array}var Ce={};function we(){return Ee||=new x(null,Ce)}function Te(e){Oe(Ce);var t=e.g;return(t=t==null||Se(t)?t:typeof t==`string`?xe(t):null)==null?t:e.g=t}var x=class{h(){return new Uint8Array(Te(this)||0)}constructor(e,t){if(Oe(t),this.g=e,e!=null&&e.length===0)throw Error(`ByteString should be constructed with non-empty values`)}},Ee,De;function Oe(e){if(e!==Ce)throw Error(`illegal external caller`)}function ke(e,t){e.__closure__error__context__984382||={},e.__closure__error__context__984382.severity=t}function Ae(e){return ke(e=Error(e),`warning`),e}function je(e,t){if(e!=null){var n=De??={},r=n[e]||0;r>=t||(n[e]=r+1,ke(e=Error(),`incident`),se(e))}}function Me(){return typeof BigInt==`function`}var Ne=typeof Symbol==`function`&&typeof Symbol()==`symbol`;function Pe(e,t,n=!1){return typeof Symbol==`function`&&typeof Symbol()==`symbol`?n&&Symbol.for&&e?Symbol.for(e):e==null?Symbol():Symbol(e):t}var Fe=Pe(`jas`,void 0,!0),Ie=Pe(void 0,`0di`),Le=Pe(void 0,`1oa`),Re=Pe(void 0,Symbol()),ze=Pe(void 0,`0ub`),Be=Pe(void 0,`0ubs`),Ve=Pe(void 0,`0ubsb`),He=Pe(void 0,`0actk`),Ue=Pe(`m_m`,`Pa`,!0),We=Pe(),Ge={Ga:{value:0,configurable:!0,writable:!0,enumerable:!1}},Ke=Object.defineProperties,S=Ne?Fe:`Ga`,qe,Je=[];function Ye(e,t){Ne||S in e||Ke(e,Ge),e[S]|=t}function C(e,t){Ne||S in e||Ke(e,Ge),e[S]=t}function Xe(e){return Ye(e,34),e}function Ze(e){return Ye(e,8192),e}C(Je,7),qe=Object.freeze(Je);var Qe={};function $e(e,t){return t===void 0?e.h!==et&&!!(2&e.v[S]):!!(2&t)&&e.h!==et}var et={};function tt(e,t){if(e!=null){if(typeof e==`string`)e=e?new x(e,Ce):we();else if(e.constructor!==x){if(Se(e))e=e.length?new x(new Uint8Array(e),Ce):we();else{if(!t)throw Error();e=void 0}}}return e}var nt=class{constructor(e,t,n){this.g=e,this.h=t,this.l=n}next(){let e=this.g.next();return e.done||(e.value=this.h.call(this.l,e.value)),e}[Symbol.iterator](){return this}},rt=Object.freeze({});function it(e,t,n){let r=128&t?0:-1,i=e.length;var a;(a=!!i)&&(a=(a=e[i-1])!=null&&typeof a==`object`&&a.constructor===Object);let o=i+(a?-1:0);for(t=128&t?1:0;t<o;t++)n(t-r,e[t]);if(a){e=e[i-1];for(let t in e)!isNaN(t)&&n(+t,e[t])}}var at={};function ot(e){return 128&e?at:void 0}function st(e){return e.Na=!0,e}var ct=st((e=>typeof e==`number`)),lt=st((e=>typeof e==`string`)),ut=st((e=>typeof e==`boolean`)),dt=typeof h.BigInt==`function`&&typeof h.BigInt(0)==`bigint`;function ft(e){var t=e;if(lt(t)){if(!/^\s*(?:-?[1-9]\d*|0)?\s*$/.test(t))throw Error(String(t))}else if(ct(t)&&!Number.isSafeInteger(t))throw Error(String(t));return dt?BigInt(e):e=ut(e)?e?`1`:`0`:lt(e)?e.trim()||`0`:String(e)}var pt=st((e=>dt?e>=ht&&e<=_t:e[0]===`-`?vt(e,mt):vt(e,gt))),mt=(-(2**53-1)).toString(),ht=dt?BigInt(-(2**53-1)):void 0,gt=(2**53-1).toString(),_t=dt?BigInt(2**53-1):void 0;function vt(e,t){if(e.length>t.length)return!1;if(e.length<t.length||e===t)return!0;for(let n=0;n<e.length;n++){let r=e[n],i=t[n];if(r>i)return!1;if(r<i)return!0}}var yt=typeof Uint8Array.prototype.slice==`function`,bt,w=0,T=0;function xt(e){let t=e>>>0;w=t,T=(e-t)/4294967296>>>0}function St(e){if(e<0){xt(-e);let[t,n]=jt(w,T);w=t>>>0,T=n>>>0}else xt(e)}function Ct(e){let t=bt||=new DataView(new ArrayBuffer(8));t.setFloat32(0,+e,!0),T=0,w=t.getUint32(0,!0)}function wt(e,t){let n=4294967296*t+(e>>>0);return Number.isSafeInteger(n)?n:Dt(e,t)}function Tt(e,t){return ft(Me()?BigInt.asUintN(64,(BigInt(t>>>0)<<BigInt(32))+BigInt(e>>>0)):Dt(e,t))}function Et(e,t){return Me()?ft(BigInt.asIntN(64,(BigInt.asUintN(32,BigInt(t))<<BigInt(32))+BigInt.asUintN(32,BigInt(e)))):ft(kt(e,t))}function Dt(e,t){if(e>>>=0,(t>>>=0)<=2097151)var n=``+(4294967296*t+e);else Me()?n=``+(BigInt(t)<<BigInt(32)|BigInt(e)):(e=(0xffffff&e)+6777216*(n=0xffffff&(e>>>24|t<<8))+6710656*(t=t>>16&65535),n+=8147497*t,t*=2,e>=1e7&&(n+=e/1e7>>>0,e%=1e7),n>=1e7&&(t+=n/1e7>>>0,n%=1e7),n=t+Ot(n)+Ot(e));return n}function Ot(e){return e=String(e),`0000000`.slice(e.length)+e}function kt(e,t){if(0x80000000&t){if(Me())e=``+(BigInt(0|t)<<BigInt(32)|BigInt(e>>>0));else{let[n,r]=jt(e,t);e=`-`+Dt(n,r)}}else e=Dt(e,t);return e}function At(e){if(e.length<16)St(Number(e));else if(Me())e=BigInt(e),w=Number(e&BigInt(0xffffffff))>>>0,T=Number(e>>BigInt(32)&BigInt(0xffffffff));else{let t=+(e[0]===`-`);T=w=0;let n=e.length;for(let r=t,i=(n-t)%6+t;i<=n;r=i,i+=6){let t=Number(e.slice(r,i));T*=1e6,w=1e6*w+t,w>=4294967296&&(T+=Math.trunc(w/4294967296),T>>>=0,w>>>=0)}if(t){let[e,t]=jt(w,T);w=e,T=t}}}function jt(e,t){return t=~t,e?e=1+~e:t+=1,[e,t]}function Mt(e){return Array.prototype.slice.call(e)}var Nt=typeof BigInt==`function`?BigInt.asIntN:void 0,Pt=typeof BigInt==`function`?BigInt.asUintN:void 0,Ft=Number.isSafeInteger,It=Number.isFinite,Lt=Math.trunc,Rt=ft(0);function zt(e){if(e!=null&&typeof e!=`number`)throw Error(`Value of float/double field must be a number, found ${typeof e}: ${e}`);return e}function Bt(e){return e==null||typeof e==`number`?e:e===`NaN`||e===`Infinity`||e===`-Infinity`?Number(e):void 0}function Vt(e){if(e!=null&&typeof e!=`boolean`){var t=typeof e;throw Error(`Expected boolean but got ${t==`object`?e?Array.isArray(e)?`array`:t:`null`:t}: ${e}`)}return e}function Ht(e){return e==null||typeof e==`boolean`?e:typeof e==`number`?!!e:void 0}var Ut=/^-?([1-9][0-9]*|0)(\.[0-9]+)?$/;function Wt(e){switch(typeof e){case`bigint`:return!0;case`number`:return It(e);case`string`:return Ut.test(e);default:return!1}}function Gt(e){if(e==null)return e;if(typeof e==`string`&&e)e=+e;else if(typeof e!=`number`)return;return It(e)?0|e:void 0}function Kt(e){if(e==null)return e;if(typeof e==`string`&&e)e=+e;else if(typeof e!=`number`)return;return It(e)?e>>>0:void 0}function qt(e){let t=e.length;return(e[0]===`-`?t<20||t===20&&e<=`-9223372036854775808`:t<19||t===19&&e<=`9223372036854775807`)?e:(At(e),kt(w,T))}function Jt(e){if(e=Lt(e),!Ft(e)){St(e);var t=w,n=T;(e=0x80000000&n)&&(n=~n>>>0,(t=1+~t>>>0)==0&&(n=n+1>>>0)),e=typeof(t=wt(t,n))==`number`?e?-t:t:e?`-`+t:t}return e}function Yt(e){var t=Lt(Number(e));return Ft(t)?String(t):((t=e.indexOf(`.`))!==-1&&(e=e.substring(0,t)),qt(e))}function Xt(e){var t=Lt(Number(e));return Ft(t)?ft(t):((t=e.indexOf(`.`))!==-1&&(e=e.substring(0,t)),Me()?ft(Nt(64,BigInt(e))):ft(qt(e)))}function Zt(e){return Ft(e)?e=ft(Jt(e)):(e=Lt(e),Ft(e)?e=String(e):(St(e),e=kt(w,T)),e=ft(e)),e}function Qt(e){let t=typeof e;return e==null?e:t===`bigint`?ft(Nt(64,e)):Wt(e)?t===`string`?Xt(e):Zt(e):void 0}function $t(e){if(typeof e!=`string`)throw Error();return e}function en(e){if(e!=null&&typeof e!=`string`)throw Error();return e}function tn(e){return e==null||typeof e==`string`?e:void 0}function nn(e,t,n,r){return e!=null&&e[Ue]===Qe?e:Array.isArray(e)?((r=(n=0|e[S])|32&r|2&r)!==n&&C(e,r),new t(e)):(n?2&r?((e=t[Ie])||(Xe((e=new t).v),e=t[Ie]=e),t=e):t=new t:t=void 0,t)}function rn(e,t,n){if(t)e:{if(!Wt(t=e))throw Ae(`int64`);switch(typeof t){case`string`:t=Xt(t);break e;case`bigint`:t=ft(Nt(64,t));break e;default:t=Zt(t)}}else t=Qt(e);return(e=t)??(n?Rt:void 0)}var an={},on=function(){try{return pe(new class extends Map{constructor(){super()}}),!1}catch{return!0}}(),sn=class{constructor(){this.g=new Map}get(e){return this.g.get(e)}set(e,t){return this.g.set(e,t),this.size=this.g.size,this}delete(e){return e=this.g.delete(e),this.size=this.g.size,e}clear(){this.g.clear(),this.size=this.g.size}has(e){return this.g.has(e)}entries(){return this.g.entries()}keys(){return this.g.keys()}values(){return this.g.values()}forEach(e,t){return this.g.forEach(e,t)}[Symbol.iterator](){return this.entries()}},cn=on?(Object.setPrototypeOf(sn.prototype,Map.prototype),Object.defineProperties(sn.prototype,{size:{value:0,configurable:!0,enumerable:!0,writable:!0}}),sn):class extends Map{constructor(){super()}};function ln(e){return e}function un(e){if(2&e.J)throw Error(`Cannot mutate an immutable Map`)}var dn=class extends cn{constructor(e,t,n=ln,r=ln){super(),this.J=0|e[S],this.K=t,this.S=n,this.fa=this.K?fn:r;for(let i=0;i<e.length;i++){let a=e[i],o=n(a[0],!1,!0),s=a[1];t?s===void 0&&(s=null):s=r(a[1],!1,!0,void 0,void 0,this.J),super.set(o,s)}}V(e){return Ze(Array.from(super.entries(),e))}clear(){un(this),super.clear()}delete(e){return un(this),super.delete(this.S(e,!0,!1))}entries(){if(this.K){var e=super.keys();e=new nt(e,pn,this)}else e=super.entries();return e}values(){if(this.K){var e=super.keys();e=new nt(e,dn.prototype.get,this)}else e=super.values();return e}forEach(e,t){this.K?super.forEach(((n,r,i)=>{e.call(t,i.get(r),r,i)})):super.forEach(e,t)}set(e,t){return un(this),(e=this.S(e,!0,!1))==null?this:t==null?(super.delete(e),this):super.set(e,this.fa(t,!0,!0,this.K,!1,this.J))}Ma(e){let t=this.S(e[0],!1,!0);e=e[1],e=this.K?e===void 0?null:e:this.fa(e,!1,!0,void 0,!1,this.J),super.set(t,e)}has(e){return super.has(this.S(e,!1,!1))}get(e){e=this.S(e,!1,!1);let t=super.get(e);if(t!==void 0){var n=this.K;return n?((n=this.fa(t,!1,!0,n,this.ra,this.J))!==t&&super.set(e,n),n):t}}[Symbol.iterator](){return this.entries()}};function fn(e,t,n,r,i,a){return e=nn(e,r,n,a),i&&(e=Pn(e)),e}function pn(e){return[e,this.get(e)]}var mn;function hn(){return mn||=new dn(Xe([]),void 0,void 0,void 0,an)}function gn(e){return Re?e[Re]:void 0}function _n(e,t){for(let n in e)!isNaN(n)&&t(e,+n,e[n])}dn.prototype.toJSON=void 0;var vn=class{},yn={Ka:!0};function bn(e,t){t<100||je(Be,1)}function xn(e,t,n,r){let i=r!==void 0;r=!!r;var a,o=Re;!i&&Ne&&o&&(a=e[o])&&_n(a,bn),o=[];var s=e.length;let c;a=0xffffffff;let l=!1,u=!!(64&t),d=u?128&t?0:-1:void 0;1&t||(c=s&&e[s-1],typeof c==`object`&&c&&c.constructor===Object?a=--s:c=void 0,!u||128&t||i||(l=!0,a=a-d+d)),t=void 0;for(var f=0;f<s;f++){let i=e[f];if(i!=null&&(i=n(i,r))!=null){if(u&&f>=a){let e=f-d;(t??={})[e]=i}else o[f]=i}}if(c)for(let e in c){if((s=c[e])==null||(s=n(s,r))==null)continue;let i;f=+e,u&&!Number.isNaN(f)&&(i=f+d)<a?o[i]=s:(t??={})[e]=s}return t&&(l?o.push(t):o[a]=t),i&&Re&&(e=gn(e))&&e instanceof vn&&(o[Re]=function(e){let t=new vn;return _n(e,((e,n,r)=>{t[n]=Mt(r)})),t.da=e.da,t}(e)),o}function Sn(e){return e[0]=Cn(e[0]),e[1]=Cn(e[1]),e}function Cn(e){switch(typeof e){case`number`:return Number.isFinite(e)?e:``+e;case`bigint`:return pt(e)?Number(e):``+e;case`boolean`:return+!!e;case`object`:if(Array.isArray(e)){var t=0|e[S];return e.length===0&&1&t?void 0:xn(e,t,Cn)}if(e!=null&&e[Ue]===Qe)return En(e);if(e instanceof x){if((t=e.g)==null)e=``;else if(typeof t==`string`)e=t;else{if(_e){for(var n=``,r=0,i=t.length-10240;r<i;)n+=String.fromCharCode.apply(null,t.subarray(r,r+=10240));n+=String.fromCharCode.apply(null,r?t.subarray(r):t),t=btoa(n)}else{n===void 0&&(n=0),b(),n=me[n],r=Array(Math.floor(t.length/3)),i=n[64]||``;let e=0,l=0;for(;e<t.length-2;e+=3){var a=t[e],o=t[e+1],s=t[e+2],c=n[a>>2];a=n[(3&a)<<4|o>>4],o=n[(15&o)<<2|s>>6],s=n[63&s],r[l++]=c+a+o+s}switch(c=0,s=i,t.length-e){case 2:s=n[(15&(c=t[e+1]))<<2]||i;case 1:t=t[e],r[l]=n[t>>2]+n[(3&t)<<4|c>>4]+s+i}t=r.join(``)}e=e.g=t}return e}return e instanceof dn?e=e.size===0?void 0:e.V(Sn):void 0}return e}var wn,Tn;function En(e){return xn(e=e.v,0|e[S],Cn)}function Dn(e,t){return On(e,t[0],t[1])}function On(e,t,n,r=0){if(e==null){var i=32;n?(e=[n],i|=128):e=[],t&&(i=-0xffc001&i|(1023&t)<<14)}else{if(!Array.isArray(e))throw Error(`narr`);if(i=0|e[S],ue&&1&i)throw Error(`rfarr`);if(2048&i&&!(2&i)&&function(){if(ue)throw Error(`carr`);je(He,5)}(),256&i)throw Error(`farr`);if(64&i)return(i|r)!==i&&C(e,i|r),e;if(n&&(i|=128,n!==e[0]))throw Error(`mid`);e:{i|=64;var a=(n=e).length;if(a){var o=a-1;let e=n[o];if(typeof e==`object`&&e&&e.constructor===Object){if((o-=t=128&i?0:-1)>=1024)throw Error(`pvtlmt`);for(var s in e)(a=+s)<o&&(n[a+t]=e[s],delete e[s]);i=-0xffc001&i|(1023&o)<<14;break e}}if(t){if((s=Math.max(t,a-(128&i?0:-1)))>1024)throw Error(`spvt`);i=-0xffc001&i|(1023&s)<<14}}}return C(e,64|i|r),e}function kn(e,t){if(typeof e!=`object`)return e;if(Array.isArray(e)){var n=0|e[S];return e.length===0&&1&n?void 0:An(e,n,t)}if(e!=null&&e[Ue]===Qe)return Mn(e);if(e instanceof dn){if(2&(t=e.J))return e;if(!e.size)return;if(n=Xe(e.V()),e.K)for(e=0;e<n.length;e++){let r=n[e],i=r[1];i=typeof i!=`object`||!i?void 0:i!=null&&i[Ue]===Qe?Mn(i):Array.isArray(i)?An(i,0|i[S],!!(32&t)):void 0,r[1]=i}return n}return e instanceof x?e:void 0}function An(e,t,n){return 2&t||(!n||4096&t||16&t?e=Nn(e,t,!1,n&&!(16&t)):(Ye(e,34),4&t&&Object.freeze(e))),e}function jn(e,t,n){return e=new e.constructor(t),n&&(e.h=et),e.m=et,e}function Mn(e){let t=e.v,n=0|t[S];return $e(e,n)?e:Rn(e,t,n)?jn(e,t):Nn(t,n)}function Nn(e,t,n,r){return r??=!!(34&t),e=xn(e,t,kn,r),r=32,n&&(r|=2),C(e,t=0xffe0c1&t|r),e}function Pn(e){let t=e.v,n=0|t[S];return $e(e,n)?Rn(e,t,n)?jn(e,t,!0):new e.constructor(Nn(t,n,!1)):e}function Fn(e){if(e.h!==et)return!1;var t=e.v;return Ye(t=Nn(t,0|t[S]),2048),e.v=t,e.h=void 0,e.m=void 0,!0}function In(e){if(!Fn(e)&&$e(e,0|e.v[S]))throw Error()}function Ln(e,t){t===void 0&&(t=0|e[S]),32&t&&!(4096&t)&&C(e,4096|t)}function Rn(e,t,n){return!!(2&n)||!(!(32&n)||4096&n)&&(C(t,2|n),e.h=et,!0)}var zn=ft(0),Bn={};function E(e,t,n,r,i){if((t=Vn(e.v,t,n,i))!==null||r&&e.m!==et)return t}function Vn(e,t,n,r){if(t===-1)return null;let i=t+(n?0:-1),a=e.length-1,o,s;if(!(a<1+(n?0:-1))){if(i>=a){if(o=e[a],typeof o==`object`&&o&&o.constructor===Object)n=o[t],s=!0;else{if(i!==a)return;n=o}}else n=e[i];if(r&&n!=null){if((r=r(n))==null)return r;if(!Object.is(r,n))return s?o[t]=r:e[i]=r,r}return n}}function D(e,t,n,r){In(e),O(e=e.v,0|e[S],t,n,r)}function O(e,t,n,r,i){let a=n+(i?0:-1);var o=e.length-1;if(o>=1+(i?0:-1)&&a>=o){let i=e[o];if(typeof i==`object`&&i&&i.constructor===Object)return i[n]=r,t}return a<=o?(e[a]=r,t):(r!==void 0&&(n>=(o=(t??=0|e[S])>>14&1023||536870912)?r!=null&&(e[o+(i?0:-1)]={[n]:r}):e[a]=r),t)}function Hn(){return rt===void 0?2:4}function Un(e,t,n,r,i){let a=e.v,o=0|a[S];r=$e(e,o)?1:r,i=!!i||r===3,r===2&&Fn(e)&&(a=e.v,o=0|a[S]);let s=(e=Gn(a,t))===qe?7:0|e[S],c=Kn(s,o);var l=!(4&c);if(l){4&c&&(e=Mt(e),s=0,c=cr(c,o),o=O(a,o,t,e));let r=0,i=0;for(;r<e.length;r++){let t=n(e[r]);t!=null&&(e[i++]=t)}i<r&&(e.length=i),n=-513&(4|c),c=n&=-1025,c&=-4097}return c!==s&&(C(e,c),2&c&&Object.freeze(e)),Wn(e,c,a,o,t,r,l,i)}function Wn(e,t,n,r,i,a,o,s){let c=t;return a===1||a===4&&(2&t||!(16&t)&&32&r)?qn(t)||((t|=!e.length||o&&!(4096&t)||32&r&&!(4096&t||16&t)?2:256)!==c&&C(e,t),Object.freeze(e)):(a===2&&qn(t)&&(e=Mt(e),c=0,t=cr(t,r),r=O(n,r,i,e)),qn(t)||(s||(t|=16),t!==c&&C(e,t))),2&t||!(4096&t||16&t)||Ln(n,r),e}function Gn(e,t,n){return e=Vn(e,t,n),Array.isArray(e)?e:qe}function Kn(e,t){return 2&t&&(e|=2),1|e}function qn(e){return!!(2&e)&&!!(4&e)||!!(256&e)}function Jn(e){return tt(e,!0)}function Yn(e){e=Mt(e);for(let t=0;t<e.length;t++){let n=e[t]=Mt(e[t]);Array.isArray(n[1])&&(n[1]=Xe(n[1]))}return Ze(e)}function Xn(e,t,n,r){In(e),O(e=e.v,0|e[S],t,(r===`0`?Number(n)===0:n===r)?void 0:n)}function Zn(e,t,n){if(2&t)throw Error();let r=ot(t),i=Gn(e,n,r),a=i===qe?7:0|i[S],o=Kn(a,t);return(2&o||qn(o)||16&o)&&(o===a||qn(o)||C(i,o),i=Mt(i),a=0,o=cr(o,t),O(e,t,n,i,r)),o&=-13,o!==a&&C(i,o),i}function Qn(e,t){var n=oo;return tr($n(e=e.v),e,void 0,n)===t?t:-1}function $n(e){if(Ne)return e[Le]??(e[Le]=new Map);if(Le in e)return e[Le];let t=new Map;return Object.defineProperty(e,Le,{value:t}),t}function er(e,t,n,r,i){let a=$n(e),o=tr(a,e,t,n,i);return o!==r&&(o&&(t=O(e,t,o,void 0,i)),a.set(n,r)),t}function tr(e,t,n,r,i){let a=e.get(r);if(a!=null)return a;a=0;for(let e=0;e<r.length;e++){let o=r[e];Vn(t,o,i)!=null&&(a!==0&&(n=O(t,n,a,void 0,i)),a=o)}return e.set(r,a),a}function nr(e,t,n){let r=0|e[S],i=ot(r),a=Vn(e,n,i),o;if(a!=null&&a[Ue]===Qe){if(!$e(a))return Fn(a),a.v;o=a.v}else Array.isArray(a)&&(o=a);if(o){let e=0|o[S];2&e&&(o=Nn(o,e))}return o=Dn(o,t),o!==a&&O(e,r,n,o,i),o}function rr(e,t,n,r,i){let a=!1;if((r=Vn(e,r,i,(e=>{let r=nn(e,n,!1,t);return a=r!==e&&r!=null,r})))!=null)return a&&!$e(r)&&Ln(e,t),r}function k(e,t,n,r){let i=e.v,a=0|i[S];if((t=rr(i,a,t,n,r))==null)return t;if(a=0|i[S],!$e(e,a)){let o=Pn(t);o!==t&&(Fn(e)&&(i=e.v,a=0|i[S]),a=O(i,a,n,t=o,r),Ln(i,a))}return t}function ir(e,t,n,r,i,a,o,s){var c=$e(e,n);a=c?1:a,o=!!o||a===3,c=s&&!c,(a===2||c)&&Fn(e)&&(n=0|(t=e.v)[S]);var l=(e=Gn(t,i))===qe?7:0|e[S],u=Kn(l,n);if(s=!(4&u)){var d=e,f=n;let t=!!(2&u);t&&(f|=2);let i=!t,a=!0,o=0,s=0;for(;o<d.length;o++){let e=nn(d[o],r,!1,f);if(e instanceof r){if(!t){let t=$e(e);i&&=!t,a&&=t}d[s++]=e}}s<o&&(d.length=s),u|=4,u=a?-4097&u:4096|u,u=i?8|u:-9&u}if(u!==l&&(C(e,u),2&u&&Object.freeze(e)),c&&!(8&u||!e.length&&(a===1||a===4&&(2&u||!(16&u)&&32&n)))){for(qn(u)&&(e=Mt(e),u=cr(u,n),n=O(t,n,i,e)),r=e,c=u,l=0;l<r.length;l++)(d=r[l])!==(u=Pn(d))&&(r[l]=u);c|=8,C(e,u=c=r.length?4096|c:-4097&c)}return Wn(e,u,t,n,i,a,s,o)}function ar(e,t,n){let r=e.v;return ir(e,r,0|r[S],t,n,Hn(),!1,!0)}function or(e){return e??=void 0,e}function A(e,t,n,r,i){return D(e,n,r=or(r),i),r&&!$e(r)&&Ln(e.v),e}function sr(e,t,n,r){e:{var i=r=or(r);In(e);let a=e.v,o=0|a[S];if(i==null){let e=$n(a);if(tr(e,a,o,n)!==t)break e;e.set(n,0)}else o=er(a,o,n,t);O(a,o,t,i)}r&&!$e(r)&&Ln(e.v)}function cr(e,t){return-273&(2&t?2|e:-3&e)}function lr(e,t,n,r){var i=r;In(e),e=ir(e,r=e.v,0|r[S],n,t,2,!0),i??=new n,e.push(i),t=n=e===qe?7:0|e[S],(i=$e(i))?(n&=-9,e.length===1&&(n&=-4097)):n|=4096,n!==t&&C(e,n),i||Ln(r)}function ur(e,t,n){return Gt(E(e,t,void 0,n))}function j(e,t){return E(e,t,void 0,void 0,Bt)??0}function dr(e,t,n){if(n!=null){if(typeof n!=`number`||!It(n))throw Ae(`int32`);n|=0}D(e,t,n)}function M(e,t,n){D(e,t,zt(n))}function fr(e,t,n){Xn(e,t,en(n),``)}function pr(e,t,n){{In(e);let o=e.v,s=0|o[S];if(n==null)O(o,s,t);else{var r=e=n===qe?7:0|n[S],i=qn(e),a=i||Object.isFrozen(n);for(i||(e=0),a||=(n=Mt(n),r=0,e=cr(e,s),!1),e|=5,e|=(4&e?512&e?512:1024&e?1024:0:void 0)??1024,i=0;i<n.length;i++){let t=n[i],o=$t(t);Object.is(t,o)||(a&&=(n=Mt(n),r=0,e=cr(e,s),!1),n[i]=o)}e!==r&&(a&&(n=Mt(n),e=cr(e,s)),C(n,e)),O(o,s,t,n)}}}function mr(e,t,n){In(e),Un(e,t,tn,2,!0).push($t(n))}var hr=class{constructor(e,t,n){if(this.buffer=e,n&&!t)throw Error();this.g=t}};function gr(e,t){if(typeof e==`string`)return new hr(xe(e),t);if(Array.isArray(e))return new hr(new Uint8Array(e),t);if(e.constructor===Uint8Array)return new hr(e,!1);if(e.constructor===ArrayBuffer)return e=new Uint8Array(e),new hr(e,!1);if(e.constructor===x)return t=Te(e)||new Uint8Array,new hr(t,!0,e);if(e instanceof Uint8Array)return e=e.constructor===Uint8Array?e:new Uint8Array(e.buffer,e.byteOffset,e.byteLength),new hr(e,!1);throw Error()}function _r(e,t){let n,r=0,i=0,a=0,o=e.h,s=e.g;do n=o[s++],r|=(127&n)<<a,a+=7;while(a<32&&128&n);if(a>32)for(i|=(127&n)>>4,a=3;a<32&&128&n;a+=7)n=o[s++],i|=(127&n)<<a;if(Cr(e,s),!(128&n))return t(r>>>0,i>>>0);throw Error()}function vr(e){let t=0,n=e.g,r=n+10,i=e.h;for(;n<r;){let r=i[n++];if(t|=r,!(128&r))return Cr(e,n),!!(127&t)}throw Error()}function yr(e){let t=e.h,n=e.g,r=t[n++],i=127&r;if(128&r&&(r=t[n++],i|=(127&r)<<7,128&r&&(r=t[n++],i|=(127&r)<<14,128&r&&(r=t[n++],i|=(127&r)<<21,128&r&&(r=t[n++],i|=r<<28,128&r&&128&t[n++]&&128&t[n++]&&128&t[n++]&&128&t[n++]&&128&t[n++])))))throw Error();return Cr(e,n),i}function br(e){return yr(e)>>>0}function xr(e){var t=e.h;let n=e.g;var r=t[n],i=t[n+1];let a=t[n+2];return t=t[n+3],Cr(e,e.g+4),e=2*((i=(r|0|i<<8|a<<16|t<<24)>>>0)>>31)+1,r=i>>>23&255,i&=8388607,r==255?i?NaN:1/0*e:r==0?1401298464324817e-60*e*i:e*2**(r-150)*(i+8388608)}function Sr(e){return yr(e)}function Cr(e,t){if(e.g=t,t>e.l)throw Error()}function wr(e,t){if(t<0)throw Error();let n=e.g;if((t=n+t)>e.l)throw Error();return e.g=t,n}function Tr(e,t){if(t==0)return we();var n=wr(e,t);return e.Y&&e.j?n=e.h.subarray(n,n+t):(e=e.h,n=n===(t=n+t)?new Uint8Array:yt?e.slice(n,t):new Uint8Array(e.subarray(n,t))),n.length==0?we():new x(n,Ce)}var Er=[];function Dr(e,t,n,r){if(Ir.length){let i=Ir.pop();return i.o(r),i.g.init(e,t,n,r),i}return new Fr(e,t,n,r)}function Or(e){e.g.clear(),e.l=-1,e.h=-1,Ir.length<100&&Ir.push(e)}function kr(e){var t=e.g;if(t.g==t.l)return!1;e.m=e.g.g;var n=br(e.g);if(t=n>>>3,!((n&=7)>=0&&n<=5)||t<1)throw Error();return e.l=t,e.h=n,!0}function Ar(e){switch(e.h){case 0:e.h==0?vr(e.g):Ar(e);break;case 1:Cr(e=e.g,e.g+8);break;case 2:if(e.h!=2)Ar(e);else{var t=br(e.g);Cr(e=e.g,e.g+t)}break;case 5:Cr(e=e.g,e.g+4);break;case 3:for(t=e.l;;){if(!kr(e))throw Error();if(e.h==4){if(e.l!=t)throw Error();break}Ar(e)}break;default:throw Error()}}function jr(e,t,n){let r=e.g.l;var i=br(e.g);let a=(i=e.g.g+i)-r;if(a<=0&&(e.g.l=i,n(t,e,void 0,void 0,void 0),a=i-e.g.g),a)throw Error();return e.g.g=i,e.g.l=r,t}function Mr(e){var t=br(e.g),n=wr(e=e.g,t);if(e=e.h,re){var r,i=e;(r=ne)||(r=ne=new TextDecoder(`utf-8`,{fatal:!0})),t=n+t,i=n===0&&t===i.length?i:i.subarray(n,t);try{var a=r.decode(i)}catch(e){if(te===void 0){try{r.decode(new Uint8Array([128]))}catch{}try{r.decode(new Uint8Array([97])),te=!0}catch{te=!1}}throw!te&&(ne=void 0),e}}else{t=(a=n)+t,n=[];let s,c=null;for(;a<t;){var o=e[a++];o<128?n.push(o):o<224?a>=t?_():(s=e[a++],o<194||(192&s)!=128?(a--,_()):n.push((31&o)<<6|63&s)):o<240?a>=t-1?_():(s=e[a++],(192&s)!=128||o===224&&s<160||o===237&&s>=160||(192&(r=e[a++]))!=128?(a--,_()):n.push((15&o)<<12|(63&s)<<6|63&r)):o<=244?a>=t-2?_():(s=e[a++],(192&s)!=128||s-144+(o<<28)>>30||(192&(r=e[a++]))!=128||(192&(i=e[a++]))!=128?(a--,_()):(o=(7&o)<<18|(63&s)<<12|(63&r)<<6|63&i,o-=65536,n.push(55296+(o>>10&1023),56320+(1023&o)))):_(),n.length>=8192&&(c=v(c,n),n.length=0)}a=v(c,n)}return a}function Nr(e){let t=br(e.g);return Tr(e.g,t)}function Pr(e,t,n){var r=br(e.g);for(r=e.g.g+r;e.g.g<r;)n.push(t(e.g))}var Fr=class{constructor(e,t,n,r){if(Er.length){let i=Er.pop();i.init(e,t,n,r),e=i}else e=new class{constructor(e,t,n,r){this.h=null,this.j=!1,this.g=this.l=this.m=0,this.init(e,t,n,r)}init(e,t,n,{Y:r=!1,ea:i=!1}={}){this.Y=r,this.ea=i,e&&(e=gr(e,this.ea),this.h=e.buffer,this.j=e.g,this.m=t||0,this.l=n===void 0?this.h.length:this.m+n,this.g=this.m)}clear(){this.h=null,this.j=!1,this.g=this.l=this.m=0,this.Y=!1}}(e,t,n,r);this.g=e,this.m=this.g.g,this.h=this.l=-1,this.o(r)}o({ha:e=!1}={}){this.ha=e}},Ir=[];function Lr(e){return e?/^\d+$/.test(e)?(At(e),new Rr(w,T)):null:zr||=new Rr(0,0)}var Rr=class{constructor(e,t){this.h=e>>>0,this.g=t>>>0}},zr;function Br(e){return e?/^-?\d+$/.test(e)?(At(e),new Vr(w,T)):null:Hr||=new Vr(0,0)}var Vr=class{constructor(e,t){this.h=e>>>0,this.g=t>>>0}},Hr;function Ur(e,t,n){for(;n>0||t>127;)e.g.push(127&t|128),t=(t>>>7|n<<25)>>>0,n>>>=7;e.g.push(t)}function Wr(e,t){for(;t>127;)e.g.push(127&t|128),t>>>=7;e.g.push(t)}function Gr(e,t){if(t>=0)Wr(e,t);else{for(let n=0;n<9;n++)e.g.push(127&t|128),t>>=7;e.g.push(1)}}function Kr(e){var t=w;e.g.push(t>>>0&255),e.g.push(t>>>8&255),e.g.push(t>>>16&255),e.g.push(t>>>24&255)}function qr(e,t){t.length!==0&&(e.l.push(t),e.h+=t.length)}function Jr(e,t,n){Wr(e.g,8*t+n)}function Yr(e,t){return Jr(e,t,2),t=e.g.end(),qr(e,t),t.push(e.h),t}function Xr(e,t){var n=t.pop();for(n=e.h+e.g.length()-n;n>127;)t.push(127&n|128),n>>>=7,e.h++;t.push(n),e.h++}function Zr(e,t,n){Jr(e,t,2),Wr(e.g,n.length),qr(e,e.g.end()),qr(e,n)}function Qr(e,t,n,r){n!=null&&(t=Yr(e,t),r(n,e),Xr(e,t))}function $r(){let e=class{constructor(){throw Error()}};return Object.setPrototypeOf(e,e.prototype),e}var ei=$r(),ti=$r(),ni=$r(),ri=$r(),ii=$r(),ai=$r(),oi=$r(),si=$r(),ci=$r(),li=$r();function ui(e,t,n){var r=e.v;Re&&Re in r&&(r=r[Re])&&delete r[t.g],t.h?t.j(e,t.h,t.g,n,t.l):t.j(e,t.g,n,t.l)}var N=class{constructor(e,t){this.v=On(e,t,void 0,2048)}toJSON(){return En(this)}j(){var e=Zo,t=this.v,n=e.g,r=Re;if(Ne&&r&&t[r]?.[n]!=null&&je(ze,3),t=e.g,We&&Re&&We===void 0&&(r=(n=this.v)[Re])&&(r=r.da))try{r(n,t,yn)}catch(e){se(e)}return e.h?e.m(this,e.h,e.g,e.l):e.m(this,e.g,e.defaultValue,e.l)}clone(){let e=this.v,t=0|e[S];return Rn(this,e,t)?jn(this,e,!0):new this.constructor(Nn(e,t,!1))}};N.prototype[Ue]=Qe,N.prototype.toString=function(){return this.v.toString()};var di=class{constructor(e,t,n){this.g=e,this.h=t,e=ei,this.l=!!e&&n===e||!1}};function fi(e,t){return new di(e,t,ei)}function pi(e,t,n,r,i){Qr(e,n,Ti(t,r),i)}var mi=fi((function(e,t,n,r,i){return e.h===2&&(jr(e,nr(t,r,n),i),!0)}),pi),hi=fi((function(e,t,n,r,i){return e.h===2&&(jr(e,nr(t,r,n),i),!0)}),pi),gi=Symbol(),_i=Symbol(),vi=Symbol(),yi=Symbol(),bi=Symbol(),xi,Si;function Ci(e,t,n,r){var i=r[e];if(i)return i;(i={}).qa=r,i.T=function(e){switch(typeof e){case`boolean`:return wn||=[0,void 0,!0];case`number`:return e>0?void 0:e===0?Tn||=[0,void 0]:[-e,void 0];case`string`:return[0,e];case`object`:return e}}(r[0]);var a=r[1];let o=1;a&&a.constructor===Object&&(i.ba=a,typeof(a=r[++o])==`function`&&(i.ma=!0,xi??=a,Si??=r[o+1],a=r[o+=2]));let s={};for(;a&&Array.isArray(a)&&a.length&&typeof a[0]==`number`&&a[0]>0;){for(var c=0;c<a.length;c++)s[a[c]]=a;a=r[++o]}for(c=1;a!==void 0;){let e;typeof a==`number`&&(c+=a,a=r[++o]);var l=void 0;if(a instanceof di?e=a:(e=mi,o--),e?.l){a=r[++o],l=r;var u=o;typeof a==`function`&&(a=a(),l[u]=a),l=a}for(u=c+1,typeof(a=r[++o])==`number`&&a<0&&(u-=a,a=r[++o]);c<u;c++){let r=s[c];l?n(i,c,e,l,r):t(i,c,e,r)}}return r[e]=i}function wi(e){return Array.isArray(e)?e[0]instanceof di?e:[hi,e]:[e,void 0]}function Ti(e,t){return e instanceof N?e.v:Array.isArray(e)?Dn(e,t):void 0}function Ei(e,t,n,r){let i=n.g;e[t]=r?(e,t,n)=>i(e,t,n,r):i}function Di(e,t,n,r,i){let a=n.g,o,s;e[t]=(e,t,n)=>a(e,t,n,s||=Ci(_i,Ei,Di,r).T,o||=Oi(r),i)}function Oi(e){let t=e[vi];if(t!=null)return t;let n=Ci(_i,Ei,Di,e);return t=n.ma?(e,t)=>xi(e,t,n):(e,t)=>{for(;kr(t)&&t.h!=4;){var r=t.l,i=n[r];if(i==null){var a=n.ba;(a&&=a[r])&&(a=Ai(a))!=null&&(i=n[r]=a)}if(i==null||!i(t,e,r)){if(i=(a=t).m,Ar(a),a.ha)var o=void 0;else o=a.g.g-i,a.g.g=i,o=Tr(a.g,o);i=void 0,a=e,o&&((i=a[Re]??(a[Re]=new vn))[r]??(i[r]=[])).push(o)}}return(e=gn(e))&&(e.da=n.qa[bi]),!0},e[vi]=t,e[bi]=ki.bind(e),t}function ki(e,t,n,r){var i=this[_i];let a=this[vi],o=Dn(void 0,i.T),s=gn(e);if(s){var c=!1,l=i.ba;if(l){if(i=(t,n,i)=>{if(i.length!==0){if(l[n])for(let e of i){t=Dr(e);try{c=!0,a(o,t)}finally{Or(t)}}else r?.(e,n,i)}},t==null)_n(s,i);else if(s!=null){let e=s[t];e&&i(s,t,e)}if(c){let r=0|e[S];if(2&r&&2048&r&&!n?.Ka)throw Error();let i=ot(r),a=(t,a)=>{if(Vn(e,t,i)!=null){if(n?.Qa===1)return;throw Error()}a!=null&&(r=O(e,r,t,a,i)),delete s[t]};t==null?it(o,0|o[S],((e,t)=>{a(e,t)})):a(t,Vn(o,t,i))}}}}function Ai(e){let t=(e=wi(e))[0].g;if(e=e[1]){let n=Oi(e),r=Ci(_i,Ei,Di,e).T;return(e,i,a)=>t(e,i,a,r,n)}return t}function ji(e,t,n){e[t]=n.h}function Mi(e,t,n,r){let i,a,o=n.h;e[t]=(e,t,n)=>o(e,t,n,a||=Ci(gi,ji,Mi,r).T,i||=Ni(r))}function Ni(e){let t=e[yi];if(!t){let n=Ci(gi,ji,Mi,e);t=(e,t)=>Pi(e,t,n),e[yi]=t}return t}function Pi(e,t,n){it(e,0|e[S],((e,r)=>{if(r!=null){var i=function(e,t){var n=e[t];if(n)return n;if((n=e.ba)&&(n=n[t])){var r=(n=wi(n))[0].h;if(n=n[1]){let t=Ni(n),i=Ci(gi,ji,Mi,n).T;n=e.ma?Si(i,t):(e,n,a)=>r(e,n,a,i,t)}else n=r;return e[t]=n}}(n,e);i?i(t,r,e):e<500||je(Ve,3)}})),(e=gn(e))&&_n(e,((e,n,r)=>{for(qr(t,t.g.end()),e=0;e<r.length;e++)qr(t,Te(r[e])||new Uint8Array)}))}var Fi=ft(0);function Ii(e,t){if(Array.isArray(t)){var n=0|t[S];if(4&n)return t;for(var r=0,i=0;r<t.length;r++){let n=e(t[r]);n!=null&&(t[i++]=n)}return i<r&&(t.length=i),(e=-1537&(5|n))!==n&&C(t,e),2&e&&Object.freeze(t),t}}function Li(e,t,n){return new di(e,t,n)}function Ri(e,t,n){return new di(e,t,n)}function zi(e,t,n){O(e,0|e[S],t,n,ot(0|e[S]))}var Bi=fi((function(e,t,n,r,i){if(e.h!==2)return!1;if(e=Mt(e=jr(e,Dn([void 0,void 0],r),i)),i=ot(r=0|t[S]),2&r)throw Error();let a=Vn(t,n,i);if(a instanceof dn)2&a.J?(a=a.V(),a.push(e),O(t,r,n,a,i)):a.Ma(e);else if(Array.isArray(a)){var o=0|a[S];8192&o||C(a,o|=8192),2&o&&(a=Yn(a),O(t,r,n,a,i)),a.push(e)}else O(t,r,n,Ze([e]),i);return!0}),(function(e,t,n,r,i){if(t instanceof dn)t.forEach(((t,a)=>{Qr(e,n,Dn([a,t],r),i)}));else if(Array.isArray(t)){for(let a=0;a<t.length;a++){let o=t[a];Array.isArray(o)&&Qr(e,n,Dn(o,r),i)}Ze(t)}}));function Vi(e,t,n){(t=Bt(t))!=null&&(Jr(e,n,5),e=e.g,Ct(t),Kr(e))}function Hi(e,t,n){if(t=function(e){if(e==null)return e;let t=typeof e;if(t===`bigint`)return String(Nt(64,e));if(Wt(e)){if(t===`string`)return Yt(e);if(t===`number`)return Jt(e)}}(t),t!=null&&(typeof t==`string`&&Br(t),t!=null))switch(Jr(e,n,0),typeof t){case`number`:e=e.g,St(t),Ur(e,w,T);break;case`bigint`:n=BigInt.asUintN(64,t),n=new Vr(Number(n&BigInt(0xffffffff)),Number(n>>BigInt(32))),Ur(e.g,n.h,n.g);break;default:n=Br(t),Ur(e.g,n.h,n.g)}}function Ui(e,t,n){(t=Gt(t))!=null&&t!=null&&(Jr(e,n,0),Gr(e.g,t))}function Wi(e,t,n){(t=Ht(t))!=null&&(Jr(e,n,0),e.g.g.push(+!!t))}function Gi(e,t,n){(t=tn(t))!=null&&Zr(e,n,oe(t))}function Ki(e,t,n,r,i){Qr(e,n,Ti(t,r),i)}function qi(e,t,n){(t=t==null||typeof t==`string`||t instanceof x?t:void 0)!=null&&Zr(e,n,gr(t,!0).buffer)}function Ji(e,t,n){(t=Kt(t))!=null&&t!=null&&(Jr(e,n,0),Wr(e.g,t))}function Yi(e,t,n){return(e.h===5||e.h===2)&&(t=Zn(t,0|t[S],n),e.h==2?Pr(e,xr,t):t.push(xr(e.g)),!0)}var P=Li((function(e,t,n){return e.h===5&&(zi(t,n,xr(e.g)),!0)}),Vi,si),Xi=Ri(Yi,(function(e,t,n){if((t=Ii(Bt,t))!=null)for(let o=0;o<t.length;o++){var r=e,i=n,a=t[o];a!=null&&(Jr(r,i,5),r=r.g,Ct(a),Kr(r))}}),si),Zi=Ri(Yi,(function(e,t,n){if((t=Ii(Bt,t))!=null&&t.length){Jr(e,n,2),Wr(e.g,4*t.length);for(let r=0;r<t.length;r++)n=e.g,Ct(t[r]),Kr(n)}}),si),Qi=Li((function(e,t,n){return e.h===5&&(zi(t,n,(e=xr(e.g))===0?void 0:e),!0)}),Vi,si),$i=Li((function(e,t,n){return e.h===0?(zi(t,n,_r(e.g,Et)),e=!0):e=!1,e}),Hi,ai),ea=Li((function(e,t,n){return e.h===0?(zi(t,n,(e=_r(e.g,Et))===Fi?void 0:e),t=!0):t=!1,t}),Hi,ai),ta=Li((function(e,t,n){return e.h===0?(zi(t,n,_r(e.g,Tt)),e=!0):e=!1,e}),(function(e,t,n){if(t=function(e){if(e==null)return e;var t=typeof e;if(t===`bigint`)return String(Pt(64,e));if(Wt(e)){if(t===`string`)return t=Lt(Number(e)),Ft(t)&&t>=0?e=String(t):((t=e.indexOf(`.`))!==-1&&(e=e.substring(0,t)),(t=e[0]!==`-`&&((t=e.length)<20||t===20&&e<=`18446744073709551615`))||(At(e),e=Dt(w,T))),e;if(t===`number`)return(e=Lt(e))>=0&&Ft(e)||(St(e),e=wt(w,T)),e}}(t),t!=null&&(typeof t==`string`&&Lr(t),t!=null))switch(Jr(e,n,0),typeof t){case`number`:e=e.g,St(t),Ur(e,w,T);break;case`bigint`:n=BigInt.asUintN(64,t),n=new Rr(Number(n&BigInt(0xffffffff)),Number(n>>BigInt(32))),Ur(e.g,n.h,n.g);break;default:n=Lr(t),Ur(e.g,n.h,n.g)}}),oi),F=Li((function(e,t,n){return e.h===0&&(zi(t,n,yr(e.g)),!0)}),Ui,ri),na=Ri((function(e,t,n){return(e.h===0||e.h===2)&&(t=Zn(t,0|t[S],n),e.h==2?Pr(e,yr,t):t.push(yr(e.g)),!0)}),(function(e,t,n){if((t=Ii(Gt,t))!=null&&t.length){n=Yr(e,n);for(let n=0;n<t.length;n++)Gr(e.g,t[n]);Xr(e,n)}}),ri),ra=Li((function(e,t,n){return e.h===0&&(zi(t,n,(e=yr(e.g))===0?void 0:e),!0)}),Ui,ri),I=Li((function(e,t,n){return e.h===0&&(zi(t,n,vr(e.g)),!0)}),Wi,ti),ia=Li((function(e,t,n){return e.h===0&&(zi(t,n,!1===(e=vr(e.g))?void 0:e),!0)}),Wi,ti),aa=Ri((function(e,t,n){return e.h===2&&(e=Mr(e),Zn(t,0|t[S],n).push(e),!0)}),(function(e,t,n){if((t=Ii(tn,t))!=null)for(let o=0;o<t.length;o++){var r=e,i=n,a=t[o];a!=null&&Zr(r,i,oe(a))}}),ni),oa=Li((function(e,t,n){return e.h===2&&(zi(t,n,(e=Mr(e))===``?void 0:e),!0)}),Gi,ni),L=Li((function(e,t,n){return e.h===2&&(zi(t,n,Mr(e)),!0)}),Gi,ni),sa=function(e,t,n=ei){return new di(e,t,n)}((function(e,t,n,r,i){return e.h===2&&(r=Dn(void 0,r),Zn(t,0|t[S],n).push(r),jr(e,r,i),!0)}),(function(e,t,n,r,i){if(Array.isArray(t)){for(let a=0;a<t.length;a++)Ki(e,t[a],n,r,i);1&(e=0|t[S])||C(t,1|e)}})),R=fi((function(e,t,n,r,i,a){if(e.h!==2)return!1;let o=0|t[S];return er(t,o,a,n,ot(o)),jr(e,t=nr(t,r,n),i),!0}),Ki),ca=Li((function(e,t,n){return e.h===2&&(zi(t,n,Nr(e)),!0)}),qi,ci),la=Ri((function(e,t,n){return(e.h===0||e.h===2)&&(t=Zn(t,0|t[S],n),e.h==2?Pr(e,br,t):t.push(br(e.g)),!0)}),(function(e,t,n){if((t=Ii(Kt,t))!=null)for(let o=0;o<t.length;o++){var r=e,i=n,a=t[o];a!=null&&(Jr(r,i,0),Wr(r.g,a))}}),ii),ua=Li((function(e,t,n){return e.h===0&&(zi(t,n,(e=br(e.g))===0?void 0:e),!0)}),Ji,ii),da=Li((function(e,t,n){return e.h===0&&(zi(t,n,yr(e.g)),!0)}),(function(e,t,n){(t=Gt(t))!=null&&(t=parseInt(t,10),Jr(e,n,0),Gr(e.g,t))}),li),fa=class{constructor(e,t){var n=Aa;this.g=e,this.h=t,this.m=k,this.j=A,this.defaultValue=void 0,this.l=n.Oa==null?void 0:at}register(){pe(this)}};function pa(e,t){return new fa(e,t)}function ma(e,t){return(n,r)=>{{let a={ea:!0};r&&Object.assign(a,r),n=Dr(n,void 0,void 0,a);try{let r=new e,a=r.v;Oi(t)(a,n);var i=r}finally{Or(n)}}return i}}function ha(e){return function(){let t=new class{constructor(){this.l=[],this.h=0,this.g=new class{constructor(){this.g=[]}length(){return this.g.length}end(){let e=this.g;return this.g=[],e}}}};Pi(this.v,t,Ci(gi,ji,Mi,e)),qr(t,t.g.end());let n=new Uint8Array(t.h),r=t.l,i=r.length,a=0;for(let e=0;e<i;e++){let t=r[e];n.set(t,a),a+=t.length}return t.l=[n],n}}var ga=class extends N{constructor(e){super(e)}},_a=[0,oa,Li((function(e,t,n){return e.h===2&&(zi(t,n,(e=Nr(e))===we()?void 0:e),!0)}),(function(e,t,n){if(t!=null){if(t instanceof N){let r=t.Ra;r?(t=r(t),t!=null&&Zr(e,n,gr(t,!0).buffer)):je(Ve,3);return}if(Array.isArray(t))return void je(Ve,3)}qi(e,t,n)}),ci)],va,ya=globalThis.trustedTypes;function ba(e){var t;return va===void 0&&(va=function(){let e=null;if(!ya)return e;try{let t=e=>e;e=ya.createPolicy(`goog#html`,{createHTML:t,createScript:t,createScriptURL:t})}catch{}return e}()),e=(t=va)?t.createScriptURL(e):e,new class{constructor(e){this.g=e}toString(){return this.g+``}}(e)}function xa(e,...t){if(t.length===0)return ba(e[0]);let n=e[0];for(let r=0;r<t.length;r++)n+=encodeURIComponent(t[r])+e[r+1];return ba(n)}var Sa=[0,F,da,I,-1,na,da,-1,I],Ca=class extends N{constructor(e){super(e)}},wa=[0,I,L,I,da,-1,Ri((function(e,t,n){return(e.h===0||e.h===2)&&(t=Zn(t,0|t[S],n),e.h==2?Pr(e,Sr,t):t.push(yr(e.g)),!0)}),(function(e,t,n){if((t=Ii(Gt,t))!=null&&t.length){n=Yr(e,n);for(let n=0;n<t.length;n++)Gr(e.g,t[n]);Xr(e,n)}}),li),L,-1,[0,I,-1],da,I,-1],Ta=[0,3,I,-1,2,[0,[2],F,R,[0,Li((function(e,t,n){return e.h===0&&(zi(t,n,br(e.g)),!0)}),Ji,ii)]],[0,da,I,da,I,da,I,L,-1],[0,[3,4],L,-1,R,[0,F],R,[0,da]],[0]],Ea=[0,L,-2],Da=class extends N{constructor(e){super(e)}},Oa=[0],ka=[0,F,I,1,I,-4],Aa=class extends N{constructor(e){super(e,2)}},z={};z[336783863]=[0,L,I,-1,F,[0,[1,2,3,4,5,6,7,8,9],R,Oa,R,wa,R,Ea,R,ka,R,Sa,R,[0,L,-2],R,[0,L,da],R,Ta,R,[0,da,-1,I]],[0,L],I,[0,[1,3],[2,4],R,[0,na],-1,R,[0,aa],-1,sa,[0,L,-1]],L];var ja=[0,ea,-1,ia,-3,ea,na,oa,ra,ea,-1,ia,ra,ia,-2,oa];function B(e,t){mr(e,3,t)}function V(e,t){mr(e,4,t)}var Ma=class extends N{constructor(e){super(e,500)}o(e){return A(this,0,7,e)}},Na=[-1,{}],Pa=[0,L,1,Na],Fa=[0,L,aa,Na];function Ia(e,t){lr(e,1,Ma,t)}function H(e,t){mr(e,10,t)}function U(e,t){mr(e,15,t)}var La=class extends N{constructor(e){super(e,500)}o(e){return A(this,0,1001,e)}},Ra=[-500,sa,[-500,oa,-1,aa,-3,[-2,z,I],sa,_a,ra,-1,Pa,Fa,sa,[0,oa,ia],oa,ja,ra,aa,987,aa],4,sa,[-500,L,-1,[-1,{}],998,L],sa,[-500,L,aa,-1,[-2,{},I],997,aa,-1],ra,sa,[-500,L,aa,Na,998,aa],aa,ra,Pa,Fa,sa,[0,oa,-1,Na],aa,-2,ja,oa,-1,ia,[0,ia,ua],978,Na,sa,_a];La.prototype.g=ha(Ra);var za=ma(La,Ra),Ba=class extends N{constructor(e){super(e)}},Va=class extends N{constructor(e){super(e)}g(){return ar(this,Ba,1)}},Ha=[0,sa,[0,F,P,L,-1]],Ua=ma(Va,Ha),Wa=class extends N{constructor(e){super(e)}},Ga=class extends N{constructor(e){super(e)}},Ka=class extends N{constructor(e){super(e)}l(){return k(this,Wa,2)}g(){return ar(this,Ga,5)}},qa=ma(class extends N{constructor(e){super(e)}},[0,aa,na,Zi,[0,da,[0,F,-3],[0,P,-3],[0,F,-1,[0,sa,[0,F,-2]]],sa,[0,P,-1,L,P]],L,-1,$i,sa,[0,F,P],aa,$i]),Ja=class extends N{constructor(e){super(e)}},Ya=ma(class extends N{constructor(e){super(e)}},[0,sa,[0,P,-4]]),Xa=class extends N{constructor(e){super(e)}},Za=ma(class extends N{constructor(e){super(e)}},[0,sa,[0,P,-4]]),Qa=class extends N{constructor(e){super(e)}},$a=[0,F,-1,Zi,da],eo=class extends N{constructor(e){super(e)}};eo.prototype.g=ha([0,P,-4,$i]);var to=class extends N{constructor(e){super(e)}},no=ma(class extends N{constructor(e){super(e)}},[0,sa,[0,1,F,L,Ha],$i]),ro=class extends N{constructor(e){super(e)}},io=class extends N{constructor(e){super(e)}na(){return E(this,1,void 0,void 0,Jn)??we()}},ao=class extends N{constructor(e){super(e)}},oo=[1,2],so=ma(class extends N{constructor(e){super(e)}},[0,sa,[0,oo,R,[0,Zi],R,[0,ca],F,L],$i]),co=class extends N{constructor(e){super(e)}},lo=[0,L,F,P,aa,-1],uo=class extends N{constructor(e){super(e)}},fo=[0,I,-1],po=class extends N{constructor(e){super(e)}},mo=[1,2,3,4,5,6],ho=class extends N{constructor(e){super(e)}g(){return E(this,1,void 0,void 0,Jn)!=null}l(){return tn(E(this,2))!=null}},W=class extends N{constructor(e){super(e)}g(){return Ht(E(this,2))??!1}},go=[0,ca,L,[0,F,$i,-1],[0,ta,$i]],G=[0,go,I,[0,mo,R,ka,R,wa,R,Sa,R,Oa,R,Ea,R,Ta],da],_o=class extends N{constructor(e){super(e)}},vo=[0,G,P,-1,F],yo=pa(502141897,_o);z[502141897]=vo;var bo=ma(class extends N{constructor(e){super(e)}},[0,[0,da,-1,Xi,la],$a]),xo=class extends N{constructor(e){super(e)}},So=class extends N{constructor(e){super(e)}},Co=[0,G,P,[0,G],I],wo=pa(508968150,So);z[508968150]=[0,G,vo,Co,P,[0,[0,go]]],z[508968149]=Co;var To=class extends N{constructor(e){super(e)}l(){return k(this,co,2)}g(){D(this,2)}},Eo=[0,G,lo];z[478825465]=Eo;var Do=class extends N{constructor(e){super(e)}},Oo=class extends N{constructor(e){super(e)}},ko=class extends N{constructor(e){super(e)}},Ao=class extends N{constructor(e){super(e)}},jo=class extends N{constructor(e){super(e)}},Mo=[0,G,[0,G],Eo,-1],No=[0,G,P,F],Po=[0,G,P],Fo=[0,G,No,Po,P],Io=pa(479097054,jo);z[479097054]=[0,G,Fo,Mo],z[463370452]=Mo,z[464864288]=No;var Lo=pa(462713202,Ao);z[462713202]=Fo,z[474472470]=Po;var Ro=class extends N{constructor(e){super(e)}},zo=class extends N{constructor(e){super(e)}},Bo=class extends N{constructor(e){super(e)}},Vo=class extends N{constructor(e){super(e)}},Ho=[0,G,P,-1,F],Uo=[0,G,P,I];Vo.prototype.g=ha([0,G,Po,[0,G],vo,Co,Ho,Uo]);var Wo=class extends N{constructor(e){super(e)}},Go=pa(456383383,Wo);z[456383383]=[0,G,lo];var Ko=class extends N{constructor(e){super(e)}},qo=pa(476348187,Ko);z[476348187]=[0,G,fo];var Jo=class extends N{constructor(e){super(e)}},Yo=class extends N{constructor(e){super(e)}},Xo=[0,da,-1],Zo=pa(458105876,class extends N{constructor(e){super(e)}g(){let e;var t=this.v;let n=0|t[S];return e=$e(this,n),t=function(e,t,n,r){var i=Yo;!r&&Fn(e)&&(n=0|(t=e.v)[S]);var a=Vn(t,2);if(e=!1,a==null){if(r)return hn();a=[]}else if(a.constructor===dn){if(!(2&a.J)||r)return a;a=a.V()}else Array.isArray(a)?e=!!(2&a[S]):a=[];if(r){if(!a.length)return hn();e||(e=!0,Xe(a))}else e&&(e=!1,Ze(a),a=Yn(a));return!e&&32&n&&Ye(a,32),n=O(t,n,2,r=new dn(a,i,rn,void 0)),e||Ln(t,n),r}(this,t,n,e),!e&&Yo&&(t.ra=!0),t}});z[458105876]=[0,Xo,Bi,[!0,$i,[0,L,-1,aa]],[0,na,I,da]];var Qo=class extends N{constructor(e){super(e)}},$o=pa(458105758,Qo);z[458105758]=[0,G,L,Xo];var es=class extends N{constructor(e){super(e)}},ts=[0,Qi,-1,ia],ns=class extends N{constructor(e){super(e)}},rs=class extends N{constructor(e){super(e)}},is=[1,2];rs.prototype.g=ha([0,is,R,ts,R,[0,sa,ts]]);var as=class extends N{constructor(e){super(e)}},os=pa(443442058,as);z[443442058]=[0,G,L,F,P,aa,-1,I,P],z[514774813]=Ho;var ss=class extends N{constructor(e){super(e)}},cs=pa(516587230,ss);function ls(e,t){return t=t?t.clone():new co,e.displayNamesLocale===void 0?e.displayNamesLocale===void 0&&D(t,1):D(t,1,en(e.displayNamesLocale)),e.maxResults===void 0?`maxResults`in e&&D(t,2):dr(t,2,e.maxResults),e.scoreThreshold===void 0?`scoreThreshold`in e&&D(t,3):M(t,3,e.scoreThreshold),e.categoryAllowlist===void 0?`categoryAllowlist`in e&&D(t,4):pr(t,4,e.categoryAllowlist),e.categoryDenylist===void 0?`categoryDenylist`in e&&D(t,5):pr(t,5,e.categoryDenylist),t}function us(e){let t=Number(e);return Number.isSafeInteger(t)?t:String(e)}function ds(e,t=-1,n=``){return{categories:e.map((e=>({index:ur(e,1)??0??-1,score:j(e,2)??0,categoryName:tn(E(e,3))??``??``,displayName:tn(E(e,4))??``??``}))),headIndex:t,headName:n}}function fs(e){let t={classifications:ar(e,to,1).map((e=>ds(k(e,Va,4)?.g()??[],ur(e,2)??0,tn(E(e,3))??``)))};return function(e){return e==null?e:typeof e==`bigint`?(pt(e)?e=Number(e):(e=Nt(64,e),e=pt(e)?Number(e):String(e)),e):Wt(e)?typeof e==`number`?Jt(e):Yt(e):void 0}(E(e,2,void 0,void 0,Qt))!=null&&(t.timestampMs=us(E(e,2,void 0,void 0,Qt)??zn)),t}function ps(e){var t=Un(e,3,Bt,Hn()),n=Un(e,2,Gt,Hn()),r=Un(e,1,tn,Hn()),i=Un(e,9,tn,Hn());let a={categories:[],keypoints:[]};for(let e=0;e<t.length;e++)a.categories.push({score:t[e],index:n[e]??-1,categoryName:r[e]??``,displayName:i[e]??``});if((t=k(e,Ka,4)?.l())&&(a.boundingBox={originX:ur(t,1,Bn)??0,originY:ur(t,2,Bn)??0,width:ur(t,3,Bn)??0,height:ur(t,4,Bn)??0,angle:0}),k(e,Ka,4)?.g().length)for(let t of k(e,Ka,4).g())a.keypoints.push({x:E(t,1,void 0,Bn,Bt)??0,y:E(t,2,void 0,Bn,Bt)??0,score:E(t,4,void 0,Bn,Bt)??0,label:tn(E(t,3,void 0,Bn))??``});return a}function ms(e){let t=[];for(let n of ar(e,Xa,1))t.push({x:j(n,1)??0,y:j(n,2)??0,z:j(n,3)??0,visibility:j(n,4)??0});return t}function hs(e){let t=[];for(let n of ar(e,Ja,1))t.push({x:j(n,1)??0,y:j(n,2)??0,z:j(n,3)??0,visibility:j(n,4)??0});return t}function gs(e){return Array.from(e,(e=>e>127?e-256:e))}function _s(e,t){if(e.length!==t.length)throw Error(`Cannot compute cosine similarity between embeddings of different sizes (${e.length} vs. ${t.length}).`);let n=0,r=0,i=0;for(let a=0;a<e.length;a++)n+=e[a]*t[a],r+=e[a]*e[a],i+=t[a]*t[a];if(r<=0||i<=0)throw Error(`Cannot compute cosine similarity on embedding with 0 norm.`);return n/Math.sqrt(r*i)}var vs;z[516587230]=[0,G,Ho,Uo,P],z[518928384]=Uo;var ys=new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,10,1,8,0,65,0,253,15,253,98,11]);async function bs(e){if(e)return!0;if(vs===void 0)try{await WebAssembly.instantiate(ys),vs=!0}catch{vs=!1}return vs}async function xs(e,t,n){return{wasmLoaderPath:`${t}/${e}_${n=`wasm${n?`_module`:``}${await bs(n)?``:`_nosimd`}_internal`}.js`,wasmBinaryPath:`${t}/${e}_${n}.wasm`}}var Ss=class{};function Cs(){var e=navigator;return typeof OffscreenCanvas<`u`&&(!function(e=navigator){return(e=e.userAgent).includes(`Safari`)&&!e.includes(`Chrome`)}(e)||!!((e=e.userAgent.match(/Version\/([\d]+).*Safari/))&&e.length>=1&&Number(e[1])>=17))}async function ws(e){if(typeof importScripts!=`function`){let t=document.createElement(`script`);return t.src=e.toString(),t.crossOrigin=`anonymous`,new Promise(((e,n)=>{t.addEventListener(`load`,(()=>{e()}),!1),t.addEventListener(`error`,(e=>{n(e)}),!1),document.body.appendChild(t)}))}try{importScripts(e.toString())}catch(t){if(!(t instanceof TypeError))throw t;{let t=self.import;t?await t(e.toString()):await import(e.toString())}}}function Ts(e){return e.videoWidth===void 0?e.naturalWidth===void 0?e.displayWidth===void 0?[e.width,e.height]:[e.displayWidth,e.displayHeight]:[e.naturalWidth,e.naturalHeight]:[e.videoWidth,e.videoHeight]}function K(e,t,n){e.m||console.error(`No wasm multistream support detected: ensure dependency inclusion of :gl_graph_runner_internal_multi_input target`),n(t=e.i.stringToNewUTF8(t)),e.i._free(t)}function Es(e,t,n){if(!e.i.canvas)throw Error(`No OpenGL canvas configured.`);if(n?e.i._bindTextureToStream(n):e.i._bindTextureToCanvas(),!(n=e.i.canvas.getContext(`webgl2`)||e.i.canvas.getContext(`webgl`)))throw Error("Failed to obtain WebGL context from the provided canvas. `getContext()` should only be invoked with `webgl` or `webgl2`.");e.i.gpuOriginForWebTexturesIsBottomLeft&&n.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,!0),n.texImage2D(n.TEXTURE_2D,0,n.RGBA,n.RGBA,n.UNSIGNED_BYTE,t),e.i.gpuOriginForWebTexturesIsBottomLeft&&n.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,!1);let[r,i]=Ts(t);return!e.l||r===e.i.canvas.width&&i===e.i.canvas.height||(e.i.canvas.width=r,e.i.canvas.height=i),[r,i]}function Ds(e,t,n){e.m||console.error(`No wasm multistream support detected: ensure dependency inclusion of :gl_graph_runner_internal_multi_input target`);let r=new Uint32Array(t.length);for(let n=0;n<t.length;n++)r[n]=e.i.stringToNewUTF8(t[n]);t=e.i._malloc(4*r.length),e.i.HEAPU32.set(r,t>>2),n(t);for(let t of r)e.i._free(t);e.i._free(t)}function Os(e,t,n){e.i.simpleListeners=e.i.simpleListeners||{},e.i.simpleListeners[t]=n}function ks(e,t,n){let r=[];e.i.simpleListeners=e.i.simpleListeners||{},e.i.simpleListeners[t]=(e,t,i)=>{t?(n(r,i),r=[]):r.push(e)}}Ss.forVisionTasks=function(e,t=!1){return xs(`vision`,e??xa``,t)},Ss.forTextTasks=function(e,t=!1){return xs(`text`,e??xa``,t)},Ss.forGenAiTasks=function(e,t=!1){return xs(`genai`,e??xa``,t)},Ss.forAudioTasks=function(e,t=!1){return xs(`audio`,e??xa``,t)},Ss.isSimdSupported=function(e=!1){return bs(e)};async function As(e,t,n,r){return e=await(async(e,t,n,r,i)=>{if(t&&await ws(t),!self.ModuleFactory||n&&(await ws(n),!self.ModuleFactory))throw Error(`ModuleFactory not set.`);return self.Module&&i&&((t=self.Module).locateFile=i.locateFile,i.mainScriptUrlOrBlob&&(t.mainScriptUrlOrBlob=i.mainScriptUrlOrBlob)),i=await self.ModuleFactory(self.Module||i),self.ModuleFactory=self.Module=void 0,new e(i,r)})(e,n.wasmLoaderPath,n.assetLoaderPath,t,{locateFile:e=>e.endsWith(`.wasm`)?n.wasmBinaryPath.toString():n.assetBinaryPath&&e.endsWith(`.data`)?n.assetBinaryPath.toString():e}),await e.o(r),e}function js(e,t){let n=k(e.baseOptions,ho,1)||new ho;typeof t==`string`?(D(n,2,en(t)),D(n,1)):t instanceof Uint8Array&&(D(n,1,tt(t,!1)),D(n,2)),A(e.baseOptions,0,1,n)}function Ms(e){try{let t=e.H.length;if(t===1)throw Error(e.H[0].message);if(t>1)throw Error(`Encountered multiple errors: `+e.H.map((e=>e.message)).join(`, `))}finally{e.H=[]}}function q(e,t){e.C=Math.max(e.C,t)}function Ns(e,t){e.B=new Ma,fr(e.B,2,`PassThroughCalculator`),B(e.B,`free_memory`),V(e.B,`free_memory_unused_out`),H(t,`free_memory`),Ia(t,e.B)}function Ps(e,t){B(e.B,t),V(e.B,t+`_unused_out`)}function Fs(e){e.g.addBoolToStream(!0,`free_memory`,e.C)}var Is=class{constructor(e){this.g=e,this.H=[],this.C=0,this.g.setAutoRenderToScreen(!1)}l(e,t=!0){if(t){let t=e.baseOptions||{};if(e.baseOptions?.modelAssetBuffer&&e.baseOptions?.modelAssetPath)throw Error(`Cannot set both baseOptions.modelAssetPath and baseOptions.modelAssetBuffer`);if(!(k(this.baseOptions,ho,1)?.g()||k(this.baseOptions,ho,1)?.l()||e.baseOptions?.modelAssetBuffer||e.baseOptions?.modelAssetPath))throw Error(`Either baseOptions.modelAssetPath or baseOptions.modelAssetBuffer must be set`);if(function(e,t){let n=k(e.baseOptions,po,3);if(!n){var r=n=new po,i=new Da;sr(r,4,mo,i)}`delegate`in t&&(t.delegate===`GPU`?(t=n,r=new Ca,sr(t,2,mo,r)):(t=n,r=new Da,sr(t,4,mo,r))),A(e.baseOptions,0,3,n)}(this,t),t.modelAssetPath)return fetch(t.modelAssetPath.toString()).then((e=>{if(e.ok)return e.arrayBuffer();throw Error(`Failed to fetch model: ${t.modelAssetPath} (${e.status})`)})).then((e=>{try{this.g.i.FS_unlink(`/model.dat`)}catch{}this.g.i.FS_createDataFile(`/`,`model.dat`,new Uint8Array(e),!0,!1,!1),js(this,`/model.dat`),this.m(),this.L()}));if(t.modelAssetBuffer instanceof Uint8Array)js(this,t.modelAssetBuffer);else if(t.modelAssetBuffer)return async function(e){let t=[];for(var n=0;;){let{done:r,value:i}=await e.read();if(r)break;t.push(i),n+=i.length}if(t.length===0)return new Uint8Array;if(t.length===1)return t[0];e=new Uint8Array(n),n=0;for(let r of t)e.set(r,n),n+=r.length;return e}(t.modelAssetBuffer).then((e=>{js(this,e),this.m(),this.L()}))}return this.m(),this.L(),Promise.resolve()}L(){}ca(){let e;if(this.g.ca((t=>{e=za(t)})),!e)throw Error(`Failed to retrieve CalculatorGraphConfig`);return e}setGraph(e,t){this.g.attachErrorListener(((e,t)=>{this.H.push(Error(t))})),this.g.Ja(),this.g.setGraph(e,t),this.B=void 0,Ms(this)}finishProcessing(){this.g.finishProcessing(),Ms(this)}close(){this.B=void 0,this.g.closeGraph()}};function Ls(e,t){if(!e)throw Error(`Unable to obtain required WebGL resource: ${t}`);return e}Is.prototype.close=Is.prototype.close;var Rs=class{constructor(e,t,n,r){this.g=e,this.h=t,this.m=n,this.l=r}bind(){this.g.bindVertexArray(this.h)}close(){this.g.deleteVertexArray(this.h),this.g.deleteBuffer(this.m),this.g.deleteBuffer(this.l)}};function zs(e,t,n){let r=e.g;if(n=Ls(r.createShader(n),`Failed to create WebGL shader`),r.shaderSource(n,t),r.compileShader(n),!r.getShaderParameter(n,r.COMPILE_STATUS))throw Error(`Could not compile WebGL shader: ${r.getShaderInfoLog(n)}`);return r.attachShader(e.h,n),n}function Bs(e,t){let n=e.g,r=Ls(n.createVertexArray(),`Failed to create vertex array`);n.bindVertexArray(r);let i=Ls(n.createBuffer(),`Failed to create buffer`);n.bindBuffer(n.ARRAY_BUFFER,i),n.enableVertexAttribArray(e.O),n.vertexAttribPointer(e.O,2,n.FLOAT,!1,0,0),n.bufferData(n.ARRAY_BUFFER,new Float32Array([-1,-1,-1,1,1,1,1,-1]),n.STATIC_DRAW);let a=Ls(n.createBuffer(),`Failed to create buffer`);return n.bindBuffer(n.ARRAY_BUFFER,a),n.enableVertexAttribArray(e.L),n.vertexAttribPointer(e.L,2,n.FLOAT,!1,0,0),n.bufferData(n.ARRAY_BUFFER,new Float32Array(t?[0,1,0,0,1,0,1,1]:[0,0,0,1,1,1,1,0]),n.STATIC_DRAW),n.bindBuffer(n.ARRAY_BUFFER,null),n.bindVertexArray(null),new Rs(n,r,i,a)}function Vs(e,t){if(e.g){if(t!==e.g)throw Error(`Cannot change GL context once initialized`)}else e.g=t}function Hs(e,t,n,r){return Vs(e,t),e.h||(e.m(),e.D()),n?(e.u||(e.u=Bs(e,!0)),n=e.u):(e.A||(e.A=Bs(e,!1)),n=e.A),t.useProgram(e.h),n.bind(),e.l(),e=r(),n.g.bindVertexArray(null),e}function Us(e,t,n){return Vs(e,t),e=Ls(t.createTexture(),`Failed to create texture`),t.bindTexture(t.TEXTURE_2D,e),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,n??t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,n??t.LINEAR),t.bindTexture(t.TEXTURE_2D,null),e}function Ws(e,t,n){Vs(e,t),e.B||=Ls(t.createFramebuffer(),`Failed to create framebuffe.`),t.bindFramebuffer(t.FRAMEBUFFER,e.B),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,n,0)}function Gs(e){e.g?.bindFramebuffer(e.g.FRAMEBUFFER,null)}var Ks=class{H(){return`
  precision mediump float;
  varying vec2 vTex;
  uniform sampler2D inputTexture;
  void main() {
    gl_FragColor = texture2D(inputTexture, vTex);
  }
 `}m(){let e=this.g;if(this.h=Ls(e.createProgram(),`Failed to create WebGL program`),this.X=zs(this,`
  attribute vec2 aVertex;
  attribute vec2 aTex;
  varying vec2 vTex;
  void main(void) {
    gl_Position = vec4(aVertex, 0.0, 1.0);
    vTex = aTex;
  }`,e.VERTEX_SHADER),this.W=zs(this,this.H(),e.FRAGMENT_SHADER),e.linkProgram(this.h),!e.getProgramParameter(this.h,e.LINK_STATUS))throw Error(`Error during program linking: ${e.getProgramInfoLog(this.h)}`);this.O=e.getAttribLocation(this.h,`aVertex`),this.L=e.getAttribLocation(this.h,`aTex`)}D(){}l(){}close(){if(this.h){let e=this.g;e.deleteProgram(this.h),e.deleteShader(this.X),e.deleteShader(this.W)}this.B&&this.g.deleteFramebuffer(this.B),this.A&&this.A.close(),this.u&&this.u.close()}},qs=class extends Ks{H(){return`
  precision mediump float;
  uniform sampler2D backgroundTexture;
  uniform sampler2D maskTexture;
  uniform sampler2D colorMappingTexture;
  varying vec2 vTex;
  void main() {
    vec4 backgroundColor = texture2D(backgroundTexture, vTex);
    float category = texture2D(maskTexture, vTex).r;
    vec4 categoryColor = texture2D(colorMappingTexture, vec2(category, 0.0));
    gl_FragColor = mix(backgroundColor, categoryColor, categoryColor.a);
  }
 `}D(){let e=this.g;e.activeTexture(e.TEXTURE1),this.C=Us(this,e,e.LINEAR),e.activeTexture(e.TEXTURE2),this.j=Us(this,e,e.NEAREST)}m(){super.m();let e=this.g;this.P=Ls(e.getUniformLocation(this.h,`backgroundTexture`),`Uniform location`),this.U=Ls(e.getUniformLocation(this.h,`colorMappingTexture`),`Uniform location`),this.M=Ls(e.getUniformLocation(this.h,`maskTexture`),`Uniform location`)}l(){super.l();let e=this.g;e.uniform1i(this.M,0),e.uniform1i(this.P,1),e.uniform1i(this.U,2)}close(){this.C&&this.g.deleteTexture(this.C),this.j&&this.g.deleteTexture(this.j),super.close()}},Js=class extends Ks{H(){return`
  precision mediump float;
  uniform sampler2D maskTexture;
  uniform sampler2D defaultTexture;
  uniform sampler2D overlayTexture;
  varying vec2 vTex;
  void main() {
    float confidence = texture2D(maskTexture, vTex).r;
    vec4 defaultColor = texture2D(defaultTexture, vTex);
    vec4 overlayColor = texture2D(overlayTexture, vTex);
    // Apply the alpha from the overlay and merge in the default color
    overlayColor = mix(defaultColor, overlayColor, overlayColor.a);
    gl_FragColor = mix(defaultColor, overlayColor, confidence);
  }
 `}D(){let e=this.g;e.activeTexture(e.TEXTURE1),this.j=Us(this,e),e.activeTexture(e.TEXTURE2),this.C=Us(this,e)}m(){super.m();let e=this.g;this.M=Ls(e.getUniformLocation(this.h,`defaultTexture`),`Uniform location`),this.P=Ls(e.getUniformLocation(this.h,`overlayTexture`),`Uniform location`),this.I=Ls(e.getUniformLocation(this.h,`maskTexture`),`Uniform location`)}l(){super.l();let e=this.g;e.uniform1i(this.I,0),e.uniform1i(this.M,1),e.uniform1i(this.P,2)}close(){this.j&&this.g.deleteTexture(this.j),this.C&&this.g.deleteTexture(this.C),super.close()}};function Ys(e,t){switch(t){case 0:return e.g.find((e=>e instanceof Uint8Array));case 1:return e.g.find((e=>e instanceof Float32Array));case 2:return e.g.find((e=>typeof WebGLTexture<`u`&&e instanceof WebGLTexture));default:throw Error(`Type is not supported: ${t}`)}}function Xs(e){var t=Ys(e,1);if(!t){if(t=Ys(e,0))t=new Float32Array(t).map((e=>e/255));else{t=new Float32Array(e.width*e.height);let r=Qs(e);var n=ec(e);if(Ws(n,r,Zs(e)),`iPad Simulator;iPhone Simulator;iPod Simulator;iPad;iPhone;iPod`.split(`;`).includes(navigator.platform)||navigator.userAgent.includes(`Mac`)&&`document`in self&&`ontouchend`in self.document){n=new Float32Array(e.width*e.height*4),r.readPixels(0,0,e.width,e.height,r.RGBA,r.FLOAT,n);for(let e=0,r=0;e<t.length;++e,r+=4)t[e]=n[r]}else r.readPixels(0,0,e.width,e.height,r.RED,r.FLOAT,t)}e.g.push(t)}return t}function Zs(e){let t=Ys(e,2);if(!t){let n=Qs(e);t=tc(e);let r=Xs(e),i=$s(e);n.texImage2D(n.TEXTURE_2D,0,i,e.width,e.height,0,n.RED,n.FLOAT,r),nc(e)}return t}function Qs(e){if(!e.canvas)throw Error(`Conversion to different image formats require that a canvas is passed when initializing the image.`);return e.h||=Ls(e.canvas.getContext(`webgl2`),`You cannot use a canvas that is already bound to a different type of rendering context.`),e.h}function $s(e){if(e=Qs(e),!rc){if(e.getExtension(`EXT_color_buffer_float`)&&e.getExtension(`OES_texture_float_linear`)&&e.getExtension(`EXT_float_blend`))rc=e.R32F;else{if(!e.getExtension(`EXT_color_buffer_half_float`))throw Error(`GPU does not fully support 4-channel float32 or float16 formats`);rc=e.R16F}}return rc}function ec(e){return e.l||=new Ks,e.l}function tc(e){let t=Qs(e);t.viewport(0,0,e.width,e.height),t.activeTexture(t.TEXTURE0);let n=Ys(e,2);return n||(n=Us(ec(e),t,e.m?t.LINEAR:t.NEAREST),e.g.push(n),e.j=!0),t.bindTexture(t.TEXTURE_2D,n),n}function nc(e){e.h.bindTexture(e.h.TEXTURE_2D,null)}var rc,J=class{constructor(e,t,n,r,i,a,o){this.g=e,this.m=t,this.j=n,this.canvas=r,this.l=i,this.width=a,this.height=o,this.j&&--ic===0&&console.error(`You seem to be creating MPMask instances without invoking .close(). This leaks resources.`)}Fa(){return!!Ys(this,0)}ka(){return!!Ys(this,1)}R(){return!!Ys(this,2)}ja(){return(t=Ys(e=this,0))||(t=Xs(e),t=new Uint8Array(t.map((e=>Math.round(255*e)))),e.g.push(t)),t;var e,t}ia(){return Xs(this)}N(){return Zs(this)}clone(){let e=[];for(let t of this.g){let n;if(t instanceof Uint8Array)n=new Uint8Array(t);else if(t instanceof Float32Array)n=new Float32Array(t);else{if(!(t instanceof WebGLTexture))throw Error(`Type is not supported: ${t}`);{let e=Qs(this),t=ec(this);e.activeTexture(e.TEXTURE1),n=Us(t,e,this.m?e.LINEAR:e.NEAREST),e.bindTexture(e.TEXTURE_2D,n);let r=$s(this);e.texImage2D(e.TEXTURE_2D,0,r,this.width,this.height,0,e.RED,e.FLOAT,null),e.bindTexture(e.TEXTURE_2D,null),Ws(t,e,n),Hs(t,e,!1,(()=>{tc(this),e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT),e.drawArrays(e.TRIANGLE_FAN,0,4),nc(this)})),Gs(t),nc(this)}}e.push(n)}return new J(e,this.m,this.R(),this.canvas,this.l,this.width,this.height)}close(){this.j&&Qs(this).deleteTexture(Ys(this,2)),ic=-1}};J.prototype.close=J.prototype.close,J.prototype.clone=J.prototype.clone,J.prototype.getAsWebGLTexture=J.prototype.N,J.prototype.getAsFloat32Array=J.prototype.ia,J.prototype.getAsUint8Array=J.prototype.ja,J.prototype.hasWebGLTexture=J.prototype.R,J.prototype.hasFloat32Array=J.prototype.ka,J.prototype.hasUint8Array=J.prototype.Fa;var ic=250,ac={color:`white`,lineWidth:4,radius:6};function oc(e){return{...ac,fillColor:(e||={}).color,...e}}function sc(e,t){return e instanceof Function?e(t):e}function cc(e,t,n){return Math.max(Math.min(t,n),Math.min(Math.max(t,n),e))}function lc(e){if(!e.l)throw Error(`CPU rendering requested but CanvasRenderingContext2D not provided.`);return e.l}function uc(e){if(!e.j)throw Error(`GPU rendering requested but WebGL2RenderingContext not provided.`);return e.j}function dc(e,t,n){if(t.R())n(t.N());else{let r=t.ka()?t.ia():t.ja();e.m=e.m??new Ks;let i=uc(e);n((e=new J([r],t.m,!1,i.canvas,e.m,t.width,t.height)).N()),e.close()}}function fc(e,t,n,r){let i=function(e){return e.g||=new qs,e.g}(e),a=uc(e),o=Array.isArray(n)?new ImageData(new Uint8ClampedArray(n),1,1):n;Hs(i,a,!0,(()=>{(function(e,t,n,r){let i=e.g;if(i.activeTexture(i.TEXTURE0),i.bindTexture(i.TEXTURE_2D,t),i.activeTexture(i.TEXTURE1),i.bindTexture(i.TEXTURE_2D,e.C),i.texImage2D(i.TEXTURE_2D,0,i.RGBA,i.RGBA,i.UNSIGNED_BYTE,n),e.I&&function(e,t){if(e!==t)return!1;e=e.entries(),t=t.entries();for(let[n,r]of e){e=n;let i=r,a=t.next();if(a.done)return!1;let[o,s]=a.value;if(e!==o||i[0]!==s[0]||i[1]!==s[1]||i[2]!==s[2]||i[3]!==s[3])return!1}return!!t.next().done}(e.I,r))i.activeTexture(i.TEXTURE2),i.bindTexture(i.TEXTURE_2D,e.j);else{e.I=r;let t=Array(1024).fill(0);r.forEach(((e,n)=>{if(e.length!==4)throw Error(`Color at index ${n} is not a four-channel value.`);t[4*n]=e[0],t[4*n+1]=e[1],t[4*n+2]=e[2],t[4*n+3]=e[3]})),i.activeTexture(i.TEXTURE2),i.bindTexture(i.TEXTURE_2D,e.j),i.texImage2D(i.TEXTURE_2D,0,i.RGBA,256,1,0,i.RGBA,i.UNSIGNED_BYTE,new Uint8Array(t))}})(i,t,o,r),a.clearColor(0,0,0,0),a.clear(a.COLOR_BUFFER_BIT),a.drawArrays(a.TRIANGLE_FAN,0,4);let e=i.g;e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,null),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,null),e.activeTexture(e.TEXTURE2),e.bindTexture(e.TEXTURE_2D,null)}))}function pc(e,t,n,r){let i=uc(e),a=function(e){return e.h||=new Js,e.h}(e),o=Array.isArray(n)?new ImageData(new Uint8ClampedArray(n),1,1):n,s=Array.isArray(r)?new ImageData(new Uint8ClampedArray(r),1,1):r;Hs(a,i,!0,(()=>{var e=a.g;e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,t),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,a.j),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,o),e.activeTexture(e.TEXTURE2),e.bindTexture(e.TEXTURE_2D,a.C),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,s),i.clearColor(0,0,0,0),i.clear(i.COLOR_BUFFER_BIT),i.drawArrays(i.TRIANGLE_FAN,0,4),i.bindTexture(i.TEXTURE_2D,null),(e=a.g).activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,null),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,null),e.activeTexture(e.TEXTURE2),e.bindTexture(e.TEXTURE_2D,null)}))}var mc=class{constructor(e,t){typeof CanvasRenderingContext2D<`u`&&e instanceof CanvasRenderingContext2D||e instanceof OffscreenCanvasRenderingContext2D?(this.l=e,this.j=t):this.j=e}ya(e,t){if(e){var n=lc(this);t=oc(t),n.save();var r=n.canvas,i=0;for(let a of e)n.fillStyle=sc(t.fillColor,{index:i,from:a}),n.strokeStyle=sc(t.color,{index:i,from:a}),n.lineWidth=sc(t.lineWidth,{index:i,from:a}),(e=new Path2D).arc(a.x*r.width,a.y*r.height,sc(t.radius,{index:i,from:a}),0,2*Math.PI),n.fill(e),n.stroke(e),++i;n.restore()}}xa(e,t,n){if(e&&t){var r=lc(this);n=oc(n),r.save();var i=r.canvas,a=0;for(let o of t){r.beginPath(),t=e[o.start];let s=e[o.end];t&&s&&(r.strokeStyle=sc(n.color,{index:a,from:t,to:s}),r.lineWidth=sc(n.lineWidth,{index:a,from:t,to:s}),r.moveTo(t.x*i.width,t.y*i.height),r.lineTo(s.x*i.width,s.y*i.height)),++a,r.stroke()}r.restore()}}ua(e,t){let n=lc(this);t=oc(t),n.save(),n.beginPath(),n.lineWidth=sc(t.lineWidth,{}),n.strokeStyle=sc(t.color,{}),n.fillStyle=sc(t.fillColor,{}),n.moveTo(e.originX,e.originY),n.lineTo(e.originX+e.width,e.originY),n.lineTo(e.originX+e.width,e.originY+e.height),n.lineTo(e.originX,e.originY+e.height),n.lineTo(e.originX,e.originY),n.stroke(),n.fill(),n.restore()}va(e,t,n=[0,0,0,255]){this.l?function(e,t,n,r){let i=uc(e);dc(e,t,(t=>{fc(e,t,n,r),(t=lc(e)).drawImage(i.canvas,0,0,t.canvas.width,t.canvas.height)}))}(this,e,n,t):fc(this,e.N(),n,t)}wa(e,t,n){this.l?function(e,t,n,r){let i=uc(e);dc(e,t,(t=>{pc(e,t,n,r),(t=lc(e)).drawImage(i.canvas,0,0,t.canvas.width,t.canvas.height)}))}(this,e,t,n):pc(this,e.N(),t,n)}close(){this.g?.close(),this.g=void 0,this.h?.close(),this.h=void 0,this.m?.close(),this.m=void 0}};function hc(e,t){switch(t){case 0:return e.g.find((e=>e instanceof ImageData));case 1:return e.g.find((e=>typeof ImageBitmap<`u`&&e instanceof ImageBitmap));case 2:return e.g.find((e=>typeof WebGLTexture<`u`&&e instanceof WebGLTexture));default:throw Error(`Type is not supported: ${t}`)}}function gc(e){var t=hc(e,0);if(!t){t=vc(e);let n=yc(e),r=new Uint8Array(e.width*e.height*4);Ws(n,t,_c(e)),t.readPixels(0,0,e.width,e.height,t.RGBA,t.UNSIGNED_BYTE,r),Gs(n),t=new ImageData(new Uint8ClampedArray(r.buffer),e.width,e.height),e.g.push(t)}return t}function _c(e){let t=hc(e,2);if(!t){let n=vc(e);t=bc(e);let r=hc(e,1)||gc(e);n.texImage2D(n.TEXTURE_2D,0,n.RGBA,n.RGBA,n.UNSIGNED_BYTE,r),xc(e)}return t}function vc(e){if(!e.canvas)throw Error(`Conversion to different image formats require that a canvas is passed when initializing the image.`);return e.h||=Ls(e.canvas.getContext(`webgl2`),`You cannot use a canvas that is already bound to a different type of rendering context.`),e.h}function yc(e){return e.l||=new Ks,e.l}function bc(e){let t=vc(e);t.viewport(0,0,e.width,e.height),t.activeTexture(t.TEXTURE0);let n=hc(e,2);return n||(n=Us(yc(e),t),e.g.push(n),e.m=!0),t.bindTexture(t.TEXTURE_2D,n),n}function xc(e){e.h.bindTexture(e.h.TEXTURE_2D,null)}function Sc(e){let t=vc(e);return Hs(yc(e),t,!0,(()=>function(e,t){let n=e.canvas;if(n.width===e.width&&n.height===e.height)return t();let r=n.width,i=n.height;return n.width=e.width,n.height=e.height,e=t(),n.width=r,n.height=i,e}(e,(()=>{if(t.bindFramebuffer(t.FRAMEBUFFER,null),t.clearColor(0,0,0,0),t.clear(t.COLOR_BUFFER_BIT),t.drawArrays(t.TRIANGLE_FAN,0,4),!(e.canvas instanceof OffscreenCanvas))throw Error(`Conversion to ImageBitmap requires that the MediaPipe Tasks is initialized with an OffscreenCanvas`);return e.canvas.transferToImageBitmap()}))))}mc.prototype.close=mc.prototype.close,mc.prototype.drawConfidenceMask=mc.prototype.wa,mc.prototype.drawCategoryMask=mc.prototype.va,mc.prototype.drawBoundingBox=mc.prototype.ua,mc.prototype.drawConnectors=mc.prototype.xa,mc.prototype.drawLandmarks=mc.prototype.ya,mc.lerp=function(e,t,n,r,i){return cc(r*(1-(e-t)/(n-t))+i*(1-(n-e)/(n-t)),r,i)},mc.clamp=cc;var Cc=class{constructor(e,t,n,r,i,a,o){this.g=e,this.j=t,this.m=n,this.canvas=r,this.l=i,this.width=a,this.height=o,(this.j||this.m)&&--wc===0&&console.error(`You seem to be creating MPImage instances without invoking .close(). This leaks resources.`)}Ea(){return!!hc(this,0)}la(){return!!hc(this,1)}R(){return!!hc(this,2)}Ca(){return gc(this)}Ba(){var e=hc(this,1);return e||(_c(this),bc(this),e=Sc(this),xc(this),this.g.push(e),this.j=!0),e}N(){return _c(this)}clone(){let e=[];for(let t of this.g){let n;if(t instanceof ImageData)n=new ImageData(t.data,this.width,this.height);else if(t instanceof WebGLTexture){let e=vc(this),t=yc(this);e.activeTexture(e.TEXTURE1),n=Us(t,e),e.bindTexture(e.TEXTURE_2D,n),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,this.width,this.height,0,e.RGBA,e.UNSIGNED_BYTE,null),e.bindTexture(e.TEXTURE_2D,null),Ws(t,e,n),Hs(t,e,!1,(()=>{bc(this),e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT),e.drawArrays(e.TRIANGLE_FAN,0,4),xc(this)})),Gs(t),xc(this)}else{if(!(t instanceof ImageBitmap))throw Error(`Type is not supported: ${t}`);_c(this),bc(this),n=Sc(this),xc(this)}e.push(n)}return new Cc(e,this.la(),this.R(),this.canvas,this.l,this.width,this.height)}close(){this.j&&hc(this,1).close(),this.m&&vc(this).deleteTexture(hc(this,2)),wc=-1}};Cc.prototype.close=Cc.prototype.close,Cc.prototype.clone=Cc.prototype.clone,Cc.prototype.getAsWebGLTexture=Cc.prototype.N,Cc.prototype.getAsImageBitmap=Cc.prototype.Ba,Cc.prototype.getAsImageData=Cc.prototype.Ca,Cc.prototype.hasWebGLTexture=Cc.prototype.R,Cc.prototype.hasImageBitmap=Cc.prototype.la,Cc.prototype.hasImageData=Cc.prototype.Ea;var wc=250;function Tc(...e){return e.map((([e,t])=>({start:e,end:t})))}var Ec=function(e){return class extends e{Ja(){this.i._registerModelResourcesGraphService()}}}((Dc=class{constructor(e,t){this.l=!0,this.i=e,this.g=null,this.h=0,this.m=typeof this.i._addIntToInputStream==`function`,t===void 0?Cs()?this.i.canvas=new OffscreenCanvas(1,1):(console.warn(`OffscreenCanvas not supported and GraphRunner constructor glCanvas parameter is undefined. Creating backup canvas.`),this.i.canvas=document.createElement(`canvas`)):this.i.canvas=t}async initializeGraph(e){let t=await(await fetch(e)).arrayBuffer();e=!(e.endsWith(`.pbtxt`)||e.endsWith(`.textproto`)),this.setGraph(new Uint8Array(t),e)}setGraphFromString(e){this.setGraph(new TextEncoder().encode(e),!1)}setGraph(e,t){let n=e.length,r=this.i._malloc(n);this.i.HEAPU8.set(e,r),t?this.i._changeBinaryGraph(n,r):this.i._changeTextGraph(n,r),this.i._free(r)}configureAudio(e,t,n,r,i){this.i._configureAudio||console.warn(`Attempting to use configureAudio without support for input audio. Is build dep ":gl_graph_runner_audio" missing?`),K(this,r||`input_audio`,(r=>{K(this,i||=`audio_header`,(i=>{this.i._configureAudio(r,i,e,t??0,n)}))}))}setAutoResizeCanvas(e){this.l=e}setAutoRenderToScreen(e){this.i._setAutoRenderToScreen(e)}setGpuBufferVerticalFlip(e){this.i.gpuOriginForWebTexturesIsBottomLeft=e}ca(e){Os(this,`__graph_config__`,(t=>{e(t)})),K(this,`__graph_config__`,(e=>{this.i._getGraphConfig(e,void 0)})),delete this.i.simpleListeners.__graph_config__}attachErrorListener(e){this.i.errorListener=e}attachEmptyPacketListener(e,t){this.i.emptyPacketListeners=this.i.emptyPacketListeners||{},this.i.emptyPacketListeners[e]=t}addAudioToStream(e,t,n){this.addAudioToStreamWithShape(e,0,0,t,n)}addAudioToStreamWithShape(e,t,n,r,i){let a=4*e.length;this.h!==a&&(this.g&&this.i._free(this.g),this.g=this.i._malloc(a),this.h=a),this.i.HEAPF32.set(e,this.g/4),K(this,r,(e=>{this.i._addAudioToInputStream(this.g,t,n,e,i)}))}addGpuBufferToStream(e,t,n){K(this,t,(t=>{let[r,i]=Es(this,e,t);this.i._addBoundTextureToStream(t,r,i,n)}))}addBoolToStream(e,t,n){K(this,t,(t=>{this.i._addBoolToInputStream(e,t,n)}))}addDoubleToStream(e,t,n){K(this,t,(t=>{this.i._addDoubleToInputStream(e,t,n)}))}addFloatToStream(e,t,n){K(this,t,(t=>{this.i._addFloatToInputStream(e,t,n)}))}addIntToStream(e,t,n){K(this,t,(t=>{this.i._addIntToInputStream(e,t,n)}))}addUintToStream(e,t,n){K(this,t,(t=>{this.i._addUintToInputStream(e,t,n)}))}addStringToStream(e,t,n){K(this,t,(t=>{K(this,e,(e=>{this.i._addStringToInputStream(e,t,n)}))}))}addStringRecordToStream(e,t,n){K(this,t,(t=>{Ds(this,Object.keys(e),(r=>{Ds(this,Object.values(e),(i=>{this.i._addFlatHashMapToInputStream(r,i,Object.keys(e).length,t,n)}))}))}))}addProtoToStream(e,t,n,r){K(this,n,(n=>{K(this,t,(t=>{let i=this.i._malloc(e.length);this.i.HEAPU8.set(e,i),this.i._addProtoToInputStream(i,e.length,t,n,r),this.i._free(i)}))}))}addEmptyPacketToStream(e,t){K(this,e,(e=>{this.i._addEmptyPacketToInputStream(e,t)}))}addBoolVectorToStream(e,t,n){K(this,t,(t=>{let r=this.i._allocateBoolVector(e.length);if(!r)throw Error(`Unable to allocate new bool vector on heap.`);for(let t of e)this.i._addBoolVectorEntry(r,t);this.i._addBoolVectorToInputStream(r,t,n)}))}addDoubleVectorToStream(e,t,n){K(this,t,(t=>{let r=this.i._allocateDoubleVector(e.length);if(!r)throw Error(`Unable to allocate new double vector on heap.`);for(let t of e)this.i._addDoubleVectorEntry(r,t);this.i._addDoubleVectorToInputStream(r,t,n)}))}addFloatVectorToStream(e,t,n){K(this,t,(t=>{let r=this.i._allocateFloatVector(e.length);if(!r)throw Error(`Unable to allocate new float vector on heap.`);for(let t of e)this.i._addFloatVectorEntry(r,t);this.i._addFloatVectorToInputStream(r,t,n)}))}addIntVectorToStream(e,t,n){K(this,t,(t=>{let r=this.i._allocateIntVector(e.length);if(!r)throw Error(`Unable to allocate new int vector on heap.`);for(let t of e)this.i._addIntVectorEntry(r,t);this.i._addIntVectorToInputStream(r,t,n)}))}addUintVectorToStream(e,t,n){K(this,t,(t=>{let r=this.i._allocateUintVector(e.length);if(!r)throw Error(`Unable to allocate new unsigned int vector on heap.`);for(let t of e)this.i._addUintVectorEntry(r,t);this.i._addUintVectorToInputStream(r,t,n)}))}addStringVectorToStream(e,t,n){K(this,t,(t=>{let r=this.i._allocateStringVector(e.length);if(!r)throw Error(`Unable to allocate new string vector on heap.`);for(let t of e)K(this,t,(e=>{this.i._addStringVectorEntry(r,e)}));this.i._addStringVectorToInputStream(r,t,n)}))}addBoolToInputSidePacket(e,t){K(this,t,(t=>{this.i._addBoolToInputSidePacket(e,t)}))}addDoubleToInputSidePacket(e,t){K(this,t,(t=>{this.i._addDoubleToInputSidePacket(e,t)}))}addFloatToInputSidePacket(e,t){K(this,t,(t=>{this.i._addFloatToInputSidePacket(e,t)}))}addIntToInputSidePacket(e,t){K(this,t,(t=>{this.i._addIntToInputSidePacket(e,t)}))}addUintToInputSidePacket(e,t){K(this,t,(t=>{this.i._addUintToInputSidePacket(e,t)}))}addStringToInputSidePacket(e,t){K(this,t,(t=>{K(this,e,(e=>{this.i._addStringToInputSidePacket(e,t)}))}))}addProtoToInputSidePacket(e,t,n){K(this,n,(n=>{K(this,t,(t=>{let r=this.i._malloc(e.length);this.i.HEAPU8.set(e,r),this.i._addProtoToInputSidePacket(r,e.length,t,n),this.i._free(r)}))}))}addBoolVectorToInputSidePacket(e,t){K(this,t,(t=>{let n=this.i._allocateBoolVector(e.length);if(!n)throw Error(`Unable to allocate new bool vector on heap.`);for(let t of e)this.i._addBoolVectorEntry(n,t);this.i._addBoolVectorToInputSidePacket(n,t)}))}addDoubleVectorToInputSidePacket(e,t){K(this,t,(t=>{let n=this.i._allocateDoubleVector(e.length);if(!n)throw Error(`Unable to allocate new double vector on heap.`);for(let t of e)this.i._addDoubleVectorEntry(n,t);this.i._addDoubleVectorToInputSidePacket(n,t)}))}addFloatVectorToInputSidePacket(e,t){K(this,t,(t=>{let n=this.i._allocateFloatVector(e.length);if(!n)throw Error(`Unable to allocate new float vector on heap.`);for(let t of e)this.i._addFloatVectorEntry(n,t);this.i._addFloatVectorToInputSidePacket(n,t)}))}addIntVectorToInputSidePacket(e,t){K(this,t,(t=>{let n=this.i._allocateIntVector(e.length);if(!n)throw Error(`Unable to allocate new int vector on heap.`);for(let t of e)this.i._addIntVectorEntry(n,t);this.i._addIntVectorToInputSidePacket(n,t)}))}addUintVectorToInputSidePacket(e,t){K(this,t,(t=>{let n=this.i._allocateUintVector(e.length);if(!n)throw Error(`Unable to allocate new unsigned int vector on heap.`);for(let t of e)this.i._addUintVectorEntry(n,t);this.i._addUintVectorToInputSidePacket(n,t)}))}addStringVectorToInputSidePacket(e,t){K(this,t,(t=>{let n=this.i._allocateStringVector(e.length);if(!n)throw Error(`Unable to allocate new string vector on heap.`);for(let t of e)K(this,t,(e=>{this.i._addStringVectorEntry(n,e)}));this.i._addStringVectorToInputSidePacket(n,t)}))}attachBoolListener(e,t){Os(this,e,t),K(this,e,(e=>{this.i._attachBoolListener(e)}))}attachBoolVectorListener(e,t){ks(this,e,t),K(this,e,(e=>{this.i._attachBoolVectorListener(e)}))}attachIntListener(e,t){Os(this,e,t),K(this,e,(e=>{this.i._attachIntListener(e)}))}attachIntVectorListener(e,t){ks(this,e,t),K(this,e,(e=>{this.i._attachIntVectorListener(e)}))}attachUintListener(e,t){Os(this,e,t),K(this,e,(e=>{this.i._attachUintListener(e)}))}attachUintVectorListener(e,t){ks(this,e,t),K(this,e,(e=>{this.i._attachUintVectorListener(e)}))}attachDoubleListener(e,t){Os(this,e,t),K(this,e,(e=>{this.i._attachDoubleListener(e)}))}attachDoubleVectorListener(e,t){ks(this,e,t),K(this,e,(e=>{this.i._attachDoubleVectorListener(e)}))}attachFloatListener(e,t){Os(this,e,t),K(this,e,(e=>{this.i._attachFloatListener(e)}))}attachFloatVectorListener(e,t){ks(this,e,t),K(this,e,(e=>{this.i._attachFloatVectorListener(e)}))}attachStringListener(e,t){Os(this,e,t),K(this,e,(e=>{this.i._attachStringListener(e)}))}attachStringVectorListener(e,t){ks(this,e,t),K(this,e,(e=>{this.i._attachStringVectorListener(e)}))}attachProtoListener(e,t,n){Os(this,e,t),K(this,e,(e=>{this.i._attachProtoListener(e,n||!1)}))}attachProtoVectorListener(e,t,n){ks(this,e,t),K(this,e,(e=>{this.i._attachProtoVectorListener(e,n||!1)}))}attachAudioListener(e,t,n){this.i._attachAudioListener||console.warn(`Attempting to use attachAudioListener without support for output audio. Is build dep ":gl_graph_runner_audio_out" missing?`),Os(this,e,((e,n)=>{e=new Float32Array(e.buffer,e.byteOffset,e.length/4),t(e,n)})),K(this,e,(e=>{this.i._attachAudioListener(e,n||!1)}))}finishProcessing(){this.i._waitUntilIdle()}closeGraph(){this.i._closeGraph(),this.i.simpleListeners=void 0,this.i.emptyPacketListeners=void 0}},class extends Dc{get ga(){return this.i}pa(e,t,n){K(this,t,(t=>{let[r,i]=Es(this,e,t);this.ga._addBoundTextureAsImageToStream(t,r,i,n)}))}Z(e,t){Os(this,e,t),K(this,e,(e=>{this.ga._attachImageListener(e)}))}aa(e,t){ks(this,e,t),K(this,e,(e=>{this.ga._attachImageVectorListener(e)}))}})),Dc,Oc=class extends Ec{};async function Y(e,t,n){return async function(e,t,n,r){return As(e,t,n,r)}(e,n.canvas??(Cs()?void 0:document.createElement(`canvas`)),t,n)}function kc(e,t,n,r){if(e.U){let a=new eo;if(n?.regionOfInterest){if(!e.oa)throw Error(`This task doesn't support region-of-interest.`);var i=n.regionOfInterest;if(i.left>=i.right||i.top>=i.bottom)throw Error(`Expected RectF with left < right and top < bottom.`);if(i.left<0||i.top<0||i.right>1||i.bottom>1)throw Error(`Expected RectF values to be in [0,1].`);M(a,1,(i.left+i.right)/2),M(a,2,(i.top+i.bottom)/2),M(a,4,i.right-i.left),M(a,3,i.bottom-i.top)}else M(a,1,.5),M(a,2,.5),M(a,4,1),M(a,3,1);if(n?.rotationDegrees){if(n?.rotationDegrees%90!=0)throw Error(`Expected rotation to be a multiple of 90°.`);if(M(a,5,-Math.PI*n.rotationDegrees/180),n?.rotationDegrees%180!=0){let[e,r]=Ts(t);n=j(a,3)*r/e,i=j(a,4)*e/r,M(a,4,n),M(a,3,i)}}e.g.addProtoToStream(a.g(),`mediapipe.NormalizedRect`,e.U,r)}e.g.pa(t,e.X,r??performance.now()),e.finishProcessing()}function Ac(e,t,n){if(e.baseOptions?.g())throw Error(`Task is not initialized with image mode. 'runningMode' must be set to 'IMAGE'.`);kc(e,t,n,e.C+1)}function jc(e,t,n,r){if(!e.baseOptions?.g())throw Error(`Task is not initialized with video mode. 'runningMode' must be set to 'VIDEO'.`);kc(e,t,n,r)}function Mc(e,t,n,r){var i=t.data;let a=t.width,o=a*(t=t.height);if((i instanceof Uint8Array||i instanceof Float32Array)&&i.length!==o)throw Error(`Unsupported channel count: `+i.length/o);return e=new J([i],n,!1,e.g.i.canvas,e.P,a,t),r?e.clone():e}var Nc=class extends Is{constructor(e,t,n,r){super(e),this.g=e,this.X=t,this.U=n,this.oa=r,this.P=new Ks}l(e,t=!0){if(`runningMode`in e&&D(this.baseOptions,2,Vt(!!e.runningMode&&e.runningMode!==`IMAGE`)),e.canvas!==void 0&&this.g.i.canvas!==e.canvas)throw Error(`You must create a new task to reset the canvas.`);return super.l(e,t)}close(){this.P.close(),super.close()}};Nc.prototype.close=Nc.prototype.close;var Pc=class extends Nc{constructor(e,t){super(new Oc(e,t),`image_in`,`norm_rect_in`,!1),this.j={detections:[]},A(e=this.h=new _o,0,1,t=new W),M(this.h,2,.5),M(this.h,3,.3)}get baseOptions(){return k(this.h,W,1)}set baseOptions(e){A(this.h,0,1,e)}o(e){return`minDetectionConfidence`in e&&M(this.h,2,e.minDetectionConfidence??.5),`minSuppressionThreshold`in e&&M(this.h,3,e.minSuppressionThreshold??.3),this.l(e)}F(e,t){return this.j={detections:[]},Ac(this,e,t),this.j}G(e,t,n){return this.j={detections:[]},jc(this,e,n,t),this.j}m(){var e=new La;H(e,`image_in`),H(e,`norm_rect_in`),U(e,`detections`);let t=new Aa;ui(t,yo,this.h);let n=new Ma;fr(n,2,`mediapipe.tasks.vision.face_detector.FaceDetectorGraph`),B(n,`IMAGE:image_in`),B(n,`NORM_RECT:norm_rect_in`),V(n,`DETECTIONS:detections`),n.o(t),Ia(e,n),this.g.attachProtoVectorListener(`detections`,((e,t)=>{for(let t of e)e=qa(t),this.j.detections.push(ps(e));q(this,t)})),this.g.attachEmptyPacketListener(`detections`,(e=>{q(this,e)})),e=e.g(),this.setGraph(new Uint8Array(e),!0)}};Pc.prototype.detectForVideo=Pc.prototype.G,Pc.prototype.detect=Pc.prototype.F,Pc.prototype.setOptions=Pc.prototype.o,Pc.createFromModelPath=async function(e,t){return Y(Pc,e,{baseOptions:{modelAssetPath:t}})},Pc.createFromModelBuffer=function(e,t){return Y(Pc,e,{baseOptions:{modelAssetBuffer:t}})},Pc.createFromOptions=function(e,t){return Y(Pc,e,t)};var Fc=Tc([61,146],[146,91],[91,181],[181,84],[84,17],[17,314],[314,405],[405,321],[321,375],[375,291],[61,185],[185,40],[40,39],[39,37],[37,0],[0,267],[267,269],[269,270],[270,409],[409,291],[78,95],[95,88],[88,178],[178,87],[87,14],[14,317],[317,402],[402,318],[318,324],[324,308],[78,191],[191,80],[80,81],[81,82],[82,13],[13,312],[312,311],[311,310],[310,415],[415,308]),Ic=Tc([263,249],[249,390],[390,373],[373,374],[374,380],[380,381],[381,382],[382,362],[263,466],[466,388],[388,387],[387,386],[386,385],[385,384],[384,398],[398,362]),Lc=Tc([276,283],[283,282],[282,295],[295,285],[300,293],[293,334],[334,296],[296,336]),Rc=Tc([474,475],[475,476],[476,477],[477,474]),zc=Tc([33,7],[7,163],[163,144],[144,145],[145,153],[153,154],[154,155],[155,133],[33,246],[246,161],[161,160],[160,159],[159,158],[158,157],[157,173],[173,133]),Bc=Tc([46,53],[53,52],[52,65],[65,55],[70,63],[63,105],[105,66],[66,107]),Vc=Tc([469,470],[470,471],[471,472],[472,469]),Hc=Tc([10,338],[338,297],[297,332],[332,284],[284,251],[251,389],[389,356],[356,454],[454,323],[323,361],[361,288],[288,397],[397,365],[365,379],[379,378],[378,400],[400,377],[377,152],[152,148],[148,176],[176,149],[149,150],[150,136],[136,172],[172,58],[58,132],[132,93],[93,234],[234,127],[127,162],[162,21],[21,54],[54,103],[103,67],[67,109],[109,10]),Uc=[...Fc,...Ic,...Lc,...zc,...Bc,...Hc],Wc=Tc([127,34],[34,139],[139,127],[11,0],[0,37],[37,11],[232,231],[231,120],[120,232],[72,37],[37,39],[39,72],[128,121],[121,47],[47,128],[232,121],[121,128],[128,232],[104,69],[69,67],[67,104],[175,171],[171,148],[148,175],[118,50],[50,101],[101,118],[73,39],[39,40],[40,73],[9,151],[151,108],[108,9],[48,115],[115,131],[131,48],[194,204],[204,211],[211,194],[74,40],[40,185],[185,74],[80,42],[42,183],[183,80],[40,92],[92,186],[186,40],[230,229],[229,118],[118,230],[202,212],[212,214],[214,202],[83,18],[18,17],[17,83],[76,61],[61,146],[146,76],[160,29],[29,30],[30,160],[56,157],[157,173],[173,56],[106,204],[204,194],[194,106],[135,214],[214,192],[192,135],[203,165],[165,98],[98,203],[21,71],[71,68],[68,21],[51,45],[45,4],[4,51],[144,24],[24,23],[23,144],[77,146],[146,91],[91,77],[205,50],[50,187],[187,205],[201,200],[200,18],[18,201],[91,106],[106,182],[182,91],[90,91],[91,181],[181,90],[85,84],[84,17],[17,85],[206,203],[203,36],[36,206],[148,171],[171,140],[140,148],[92,40],[40,39],[39,92],[193,189],[189,244],[244,193],[159,158],[158,28],[28,159],[247,246],[246,161],[161,247],[236,3],[3,196],[196,236],[54,68],[68,104],[104,54],[193,168],[168,8],[8,193],[117,228],[228,31],[31,117],[189,193],[193,55],[55,189],[98,97],[97,99],[99,98],[126,47],[47,100],[100,126],[166,79],[79,218],[218,166],[155,154],[154,26],[26,155],[209,49],[49,131],[131,209],[135,136],[136,150],[150,135],[47,126],[126,217],[217,47],[223,52],[52,53],[53,223],[45,51],[51,134],[134,45],[211,170],[170,140],[140,211],[67,69],[69,108],[108,67],[43,106],[106,91],[91,43],[230,119],[119,120],[120,230],[226,130],[130,247],[247,226],[63,53],[53,52],[52,63],[238,20],[20,242],[242,238],[46,70],[70,156],[156,46],[78,62],[62,96],[96,78],[46,53],[53,63],[63,46],[143,34],[34,227],[227,143],[123,117],[117,111],[111,123],[44,125],[125,19],[19,44],[236,134],[134,51],[51,236],[216,206],[206,205],[205,216],[154,153],[153,22],[22,154],[39,37],[37,167],[167,39],[200,201],[201,208],[208,200],[36,142],[142,100],[100,36],[57,212],[212,202],[202,57],[20,60],[60,99],[99,20],[28,158],[158,157],[157,28],[35,226],[226,113],[113,35],[160,159],[159,27],[27,160],[204,202],[202,210],[210,204],[113,225],[225,46],[46,113],[43,202],[202,204],[204,43],[62,76],[76,77],[77,62],[137,123],[123,116],[116,137],[41,38],[38,72],[72,41],[203,129],[129,142],[142,203],[64,98],[98,240],[240,64],[49,102],[102,64],[64,49],[41,73],[73,74],[74,41],[212,216],[216,207],[207,212],[42,74],[74,184],[184,42],[169,170],[170,211],[211,169],[170,149],[149,176],[176,170],[105,66],[66,69],[69,105],[122,6],[6,168],[168,122],[123,147],[147,187],[187,123],[96,77],[77,90],[90,96],[65,55],[55,107],[107,65],[89,90],[90,180],[180,89],[101,100],[100,120],[120,101],[63,105],[105,104],[104,63],[93,137],[137,227],[227,93],[15,86],[86,85],[85,15],[129,102],[102,49],[49,129],[14,87],[87,86],[86,14],[55,8],[8,9],[9,55],[100,47],[47,121],[121,100],[145,23],[23,22],[22,145],[88,89],[89,179],[179,88],[6,122],[122,196],[196,6],[88,95],[95,96],[96,88],[138,172],[172,136],[136,138],[215,58],[58,172],[172,215],[115,48],[48,219],[219,115],[42,80],[80,81],[81,42],[195,3],[3,51],[51,195],[43,146],[146,61],[61,43],[171,175],[175,199],[199,171],[81,82],[82,38],[38,81],[53,46],[46,225],[225,53],[144,163],[163,110],[110,144],[52,65],[65,66],[66,52],[229,228],[228,117],[117,229],[34,127],[127,234],[234,34],[107,108],[108,69],[69,107],[109,108],[108,151],[151,109],[48,64],[64,235],[235,48],[62,78],[78,191],[191,62],[129,209],[209,126],[126,129],[111,35],[35,143],[143,111],[117,123],[123,50],[50,117],[222,65],[65,52],[52,222],[19,125],[125,141],[141,19],[221,55],[55,65],[65,221],[3,195],[195,197],[197,3],[25,7],[7,33],[33,25],[220,237],[237,44],[44,220],[70,71],[71,139],[139,70],[122,193],[193,245],[245,122],[247,130],[130,33],[33,247],[71,21],[21,162],[162,71],[170,169],[169,150],[150,170],[188,174],[174,196],[196,188],[216,186],[186,92],[92,216],[2,97],[97,167],[167,2],[141,125],[125,241],[241,141],[164,167],[167,37],[37,164],[72,38],[38,12],[12,72],[38,82],[82,13],[13,38],[63,68],[68,71],[71,63],[226,35],[35,111],[111,226],[101,50],[50,205],[205,101],[206,92],[92,165],[165,206],[209,198],[198,217],[217,209],[165,167],[167,97],[97,165],[220,115],[115,218],[218,220],[133,112],[112,243],[243,133],[239,238],[238,241],[241,239],[214,135],[135,169],[169,214],[190,173],[173,133],[133,190],[171,208],[208,32],[32,171],[125,44],[44,237],[237,125],[86,87],[87,178],[178,86],[85,86],[86,179],[179,85],[84,85],[85,180],[180,84],[83,84],[84,181],[181,83],[201,83],[83,182],[182,201],[137,93],[93,132],[132,137],[76,62],[62,183],[183,76],[61,76],[76,184],[184,61],[57,61],[61,185],[185,57],[212,57],[57,186],[186,212],[214,207],[207,187],[187,214],[34,143],[143,156],[156,34],[79,239],[239,237],[237,79],[123,137],[137,177],[177,123],[44,1],[1,4],[4,44],[201,194],[194,32],[32,201],[64,102],[102,129],[129,64],[213,215],[215,138],[138,213],[59,166],[166,219],[219,59],[242,99],[99,97],[97,242],[2,94],[94,141],[141,2],[75,59],[59,235],[235,75],[24,110],[110,228],[228,24],[25,130],[130,226],[226,25],[23,24],[24,229],[229,23],[22,23],[23,230],[230,22],[26,22],[22,231],[231,26],[112,26],[26,232],[232,112],[189,190],[190,243],[243,189],[221,56],[56,190],[190,221],[28,56],[56,221],[221,28],[27,28],[28,222],[222,27],[29,27],[27,223],[223,29],[30,29],[29,224],[224,30],[247,30],[30,225],[225,247],[238,79],[79,20],[20,238],[166,59],[59,75],[75,166],[60,75],[75,240],[240,60],[147,177],[177,215],[215,147],[20,79],[79,166],[166,20],[187,147],[147,213],[213,187],[112,233],[233,244],[244,112],[233,128],[128,245],[245,233],[128,114],[114,188],[188,128],[114,217],[217,174],[174,114],[131,115],[115,220],[220,131],[217,198],[198,236],[236,217],[198,131],[131,134],[134,198],[177,132],[132,58],[58,177],[143,35],[35,124],[124,143],[110,163],[163,7],[7,110],[228,110],[110,25],[25,228],[356,389],[389,368],[368,356],[11,302],[302,267],[267,11],[452,350],[350,349],[349,452],[302,303],[303,269],[269,302],[357,343],[343,277],[277,357],[452,453],[453,357],[357,452],[333,332],[332,297],[297,333],[175,152],[152,377],[377,175],[347,348],[348,330],[330,347],[303,304],[304,270],[270,303],[9,336],[336,337],[337,9],[278,279],[279,360],[360,278],[418,262],[262,431],[431,418],[304,408],[408,409],[409,304],[310,415],[415,407],[407,310],[270,409],[409,410],[410,270],[450,348],[348,347],[347,450],[422,430],[430,434],[434,422],[313,314],[314,17],[17,313],[306,307],[307,375],[375,306],[387,388],[388,260],[260,387],[286,414],[414,398],[398,286],[335,406],[406,418],[418,335],[364,367],[367,416],[416,364],[423,358],[358,327],[327,423],[251,284],[284,298],[298,251],[281,5],[5,4],[4,281],[373,374],[374,253],[253,373],[307,320],[320,321],[321,307],[425,427],[427,411],[411,425],[421,313],[313,18],[18,421],[321,405],[405,406],[406,321],[320,404],[404,405],[405,320],[315,16],[16,17],[17,315],[426,425],[425,266],[266,426],[377,400],[400,369],[369,377],[322,391],[391,269],[269,322],[417,465],[465,464],[464,417],[386,257],[257,258],[258,386],[466,260],[260,388],[388,466],[456,399],[399,419],[419,456],[284,332],[332,333],[333,284],[417,285],[285,8],[8,417],[346,340],[340,261],[261,346],[413,441],[441,285],[285,413],[327,460],[460,328],[328,327],[355,371],[371,329],[329,355],[392,439],[439,438],[438,392],[382,341],[341,256],[256,382],[429,420],[420,360],[360,429],[364,394],[394,379],[379,364],[277,343],[343,437],[437,277],[443,444],[444,283],[283,443],[275,440],[440,363],[363,275],[431,262],[262,369],[369,431],[297,338],[338,337],[337,297],[273,375],[375,321],[321,273],[450,451],[451,349],[349,450],[446,342],[342,467],[467,446],[293,334],[334,282],[282,293],[458,461],[461,462],[462,458],[276,353],[353,383],[383,276],[308,324],[324,325],[325,308],[276,300],[300,293],[293,276],[372,345],[345,447],[447,372],[352,345],[345,340],[340,352],[274,1],[1,19],[19,274],[456,248],[248,281],[281,456],[436,427],[427,425],[425,436],[381,256],[256,252],[252,381],[269,391],[391,393],[393,269],[200,199],[199,428],[428,200],[266,330],[330,329],[329,266],[287,273],[273,422],[422,287],[250,462],[462,328],[328,250],[258,286],[286,384],[384,258],[265,353],[353,342],[342,265],[387,259],[259,257],[257,387],[424,431],[431,430],[430,424],[342,353],[353,276],[276,342],[273,335],[335,424],[424,273],[292,325],[325,307],[307,292],[366,447],[447,345],[345,366],[271,303],[303,302],[302,271],[423,266],[266,371],[371,423],[294,455],[455,460],[460,294],[279,278],[278,294],[294,279],[271,272],[272,304],[304,271],[432,434],[434,427],[427,432],[272,407],[407,408],[408,272],[394,430],[430,431],[431,394],[395,369],[369,400],[400,395],[334,333],[333,299],[299,334],[351,417],[417,168],[168,351],[352,280],[280,411],[411,352],[325,319],[319,320],[320,325],[295,296],[296,336],[336,295],[319,403],[403,404],[404,319],[330,348],[348,349],[349,330],[293,298],[298,333],[333,293],[323,454],[454,447],[447,323],[15,16],[16,315],[315,15],[358,429],[429,279],[279,358],[14,15],[15,316],[316,14],[285,336],[336,9],[9,285],[329,349],[349,350],[350,329],[374,380],[380,252],[252,374],[318,402],[402,403],[403,318],[6,197],[197,419],[419,6],[318,319],[319,325],[325,318],[367,364],[364,365],[365,367],[435,367],[367,397],[397,435],[344,438],[438,439],[439,344],[272,271],[271,311],[311,272],[195,5],[5,281],[281,195],[273,287],[287,291],[291,273],[396,428],[428,199],[199,396],[311,271],[271,268],[268,311],[283,444],[444,445],[445,283],[373,254],[254,339],[339,373],[282,334],[334,296],[296,282],[449,347],[347,346],[346,449],[264,447],[447,454],[454,264],[336,296],[296,299],[299,336],[338,10],[10,151],[151,338],[278,439],[439,455],[455,278],[292,407],[407,415],[415,292],[358,371],[371,355],[355,358],[340,345],[345,372],[372,340],[346,347],[347,280],[280,346],[442,443],[443,282],[282,442],[19,94],[94,370],[370,19],[441,442],[442,295],[295,441],[248,419],[419,197],[197,248],[263,255],[255,359],[359,263],[440,275],[275,274],[274,440],[300,383],[383,368],[368,300],[351,412],[412,465],[465,351],[263,467],[467,466],[466,263],[301,368],[368,389],[389,301],[395,378],[378,379],[379,395],[412,351],[351,419],[419,412],[436,426],[426,322],[322,436],[2,164],[164,393],[393,2],[370,462],[462,461],[461,370],[164,0],[0,267],[267,164],[302,11],[11,12],[12,302],[268,12],[12,13],[13,268],[293,300],[300,301],[301,293],[446,261],[261,340],[340,446],[330,266],[266,425],[425,330],[426,423],[423,391],[391,426],[429,355],[355,437],[437,429],[391,327],[327,326],[326,391],[440,457],[457,438],[438,440],[341,382],[382,362],[362,341],[459,457],[457,461],[461,459],[434,430],[430,394],[394,434],[414,463],[463,362],[362,414],[396,369],[369,262],[262,396],[354,461],[461,457],[457,354],[316,403],[403,402],[402,316],[315,404],[404,403],[403,315],[314,405],[405,404],[404,314],[313,406],[406,405],[405,313],[421,418],[418,406],[406,421],[366,401],[401,361],[361,366],[306,408],[408,407],[407,306],[291,409],[409,408],[408,291],[287,410],[410,409],[409,287],[432,436],[436,410],[410,432],[434,416],[416,411],[411,434],[264,368],[368,383],[383,264],[309,438],[438,457],[457,309],[352,376],[376,401],[401,352],[274,275],[275,4],[4,274],[421,428],[428,262],[262,421],[294,327],[327,358],[358,294],[433,416],[416,367],[367,433],[289,455],[455,439],[439,289],[462,370],[370,326],[326,462],[2,326],[326,370],[370,2],[305,460],[460,455],[455,305],[254,449],[449,448],[448,254],[255,261],[261,446],[446,255],[253,450],[450,449],[449,253],[252,451],[451,450],[450,252],[256,452],[452,451],[451,256],[341,453],[453,452],[452,341],[413,464],[464,463],[463,413],[441,413],[413,414],[414,441],[258,442],[442,441],[441,258],[257,443],[443,442],[442,257],[259,444],[444,443],[443,259],[260,445],[445,444],[444,260],[467,342],[342,445],[445,467],[459,458],[458,250],[250,459],[289,392],[392,290],[290,289],[290,328],[328,460],[460,290],[376,433],[433,435],[435,376],[250,290],[290,392],[392,250],[411,416],[416,433],[433,411],[341,463],[463,464],[464,341],[453,464],[464,465],[465,453],[357,465],[465,412],[412,357],[343,412],[412,399],[399,343],[360,363],[363,440],[440,360],[437,399],[399,456],[456,437],[420,456],[456,363],[363,420],[401,435],[435,288],[288,401],[372,383],[383,353],[353,372],[339,255],[255,249],[249,339],[448,261],[261,255],[255,448],[133,243],[243,190],[190,133],[133,155],[155,112],[112,133],[33,246],[246,247],[247,33],[33,130],[130,25],[25,33],[398,384],[384,286],[286,398],[362,398],[398,414],[414,362],[362,463],[463,341],[341,362],[263,359],[359,467],[467,263],[263,249],[249,255],[255,263],[466,467],[467,260],[260,466],[75,60],[60,166],[166,75],[238,239],[239,79],[79,238],[162,127],[127,139],[139,162],[72,11],[11,37],[37,72],[121,232],[232,120],[120,121],[73,72],[72,39],[39,73],[114,128],[128,47],[47,114],[233,232],[232,128],[128,233],[103,104],[104,67],[67,103],[152,175],[175,148],[148,152],[119,118],[118,101],[101,119],[74,73],[73,40],[40,74],[107,9],[9,108],[108,107],[49,48],[48,131],[131,49],[32,194],[194,211],[211,32],[184,74],[74,185],[185,184],[191,80],[80,183],[183,191],[185,40],[40,186],[186,185],[119,230],[230,118],[118,119],[210,202],[202,214],[214,210],[84,83],[83,17],[17,84],[77,76],[76,146],[146,77],[161,160],[160,30],[30,161],[190,56],[56,173],[173,190],[182,106],[106,194],[194,182],[138,135],[135,192],[192,138],[129,203],[203,98],[98,129],[54,21],[21,68],[68,54],[5,51],[51,4],[4,5],[145,144],[144,23],[23,145],[90,77],[77,91],[91,90],[207,205],[205,187],[187,207],[83,201],[201,18],[18,83],[181,91],[91,182],[182,181],[180,90],[90,181],[181,180],[16,85],[85,17],[17,16],[205,206],[206,36],[36,205],[176,148],[148,140],[140,176],[165,92],[92,39],[39,165],[245,193],[193,244],[244,245],[27,159],[159,28],[28,27],[30,247],[247,161],[161,30],[174,236],[236,196],[196,174],[103,54],[54,104],[104,103],[55,193],[193,8],[8,55],[111,117],[117,31],[31,111],[221,189],[189,55],[55,221],[240,98],[98,99],[99,240],[142,126],[126,100],[100,142],[219,166],[166,218],[218,219],[112,155],[155,26],[26,112],[198,209],[209,131],[131,198],[169,135],[135,150],[150,169],[114,47],[47,217],[217,114],[224,223],[223,53],[53,224],[220,45],[45,134],[134,220],[32,211],[211,140],[140,32],[109,67],[67,108],[108,109],[146,43],[43,91],[91,146],[231,230],[230,120],[120,231],[113,226],[226,247],[247,113],[105,63],[63,52],[52,105],[241,238],[238,242],[242,241],[124,46],[46,156],[156,124],[95,78],[78,96],[96,95],[70,46],[46,63],[63,70],[116,143],[143,227],[227,116],[116,123],[123,111],[111,116],[1,44],[44,19],[19,1],[3,236],[236,51],[51,3],[207,216],[216,205],[205,207],[26,154],[154,22],[22,26],[165,39],[39,167],[167,165],[199,200],[200,208],[208,199],[101,36],[36,100],[100,101],[43,57],[57,202],[202,43],[242,20],[20,99],[99,242],[56,28],[28,157],[157,56],[124,35],[35,113],[113,124],[29,160],[160,27],[27,29],[211,204],[204,210],[210,211],[124,113],[113,46],[46,124],[106,43],[43,204],[204,106],[96,62],[62,77],[77,96],[227,137],[137,116],[116,227],[73,41],[41,72],[72,73],[36,203],[203,142],[142,36],[235,64],[64,240],[240,235],[48,49],[49,64],[64,48],[42,41],[41,74],[74,42],[214,212],[212,207],[207,214],[183,42],[42,184],[184,183],[210,169],[169,211],[211,210],[140,170],[170,176],[176,140],[104,105],[105,69],[69,104],[193,122],[122,168],[168,193],[50,123],[123,187],[187,50],[89,96],[96,90],[90,89],[66,65],[65,107],[107,66],[179,89],[89,180],[180,179],[119,101],[101,120],[120,119],[68,63],[63,104],[104,68],[234,93],[93,227],[227,234],[16,15],[15,85],[85,16],[209,129],[129,49],[49,209],[15,14],[14,86],[86,15],[107,55],[55,9],[9,107],[120,100],[100,121],[121,120],[153,145],[145,22],[22,153],[178,88],[88,179],[179,178],[197,6],[6,196],[196,197],[89,88],[88,96],[96,89],[135,138],[138,136],[136,135],[138,215],[215,172],[172,138],[218,115],[115,219],[219,218],[41,42],[42,81],[81,41],[5,195],[195,51],[51,5],[57,43],[43,61],[61,57],[208,171],[171,199],[199,208],[41,81],[81,38],[38,41],[224,53],[53,225],[225,224],[24,144],[144,110],[110,24],[105,52],[52,66],[66,105],[118,229],[229,117],[117,118],[227,34],[34,234],[234,227],[66,107],[107,69],[69,66],[10,109],[109,151],[151,10],[219,48],[48,235],[235,219],[183,62],[62,191],[191,183],[142,129],[129,126],[126,142],[116,111],[111,143],[143,116],[118,117],[117,50],[50,118],[223,222],[222,52],[52,223],[94,19],[19,141],[141,94],[222,221],[221,65],[65,222],[196,3],[3,197],[197,196],[45,220],[220,44],[44,45],[156,70],[70,139],[139,156],[188,122],[122,245],[245,188],[139,71],[71,162],[162,139],[149,170],[170,150],[150,149],[122,188],[188,196],[196,122],[206,216],[216,92],[92,206],[164,2],[2,167],[167,164],[242,141],[141,241],[241,242],[0,164],[164,37],[37,0],[11,72],[72,12],[12,11],[12,38],[38,13],[13,12],[70,63],[63,71],[71,70],[31,226],[226,111],[111,31],[36,101],[101,205],[205,36],[203,206],[206,165],[165,203],[126,209],[209,217],[217,126],[98,165],[165,97],[97,98],[237,220],[220,218],[218,237],[237,239],[239,241],[241,237],[210,214],[214,169],[169,210],[140,171],[171,32],[32,140],[241,125],[125,237],[237,241],[179,86],[86,178],[178,179],[180,85],[85,179],[179,180],[181,84],[84,180],[180,181],[182,83],[83,181],[181,182],[194,201],[201,182],[182,194],[177,137],[137,132],[132,177],[184,76],[76,183],[183,184],[185,61],[61,184],[184,185],[186,57],[57,185],[185,186],[216,212],[212,186],[186,216],[192,214],[214,187],[187,192],[139,34],[34,156],[156,139],[218,79],[79,237],[237,218],[147,123],[123,177],[177,147],[45,44],[44,4],[4,45],[208,201],[201,32],[32,208],[98,64],[64,129],[129,98],[192,213],[213,138],[138,192],[235,59],[59,219],[219,235],[141,242],[242,97],[97,141],[97,2],[2,141],[141,97],[240,75],[75,235],[235,240],[229,24],[24,228],[228,229],[31,25],[25,226],[226,31],[230,23],[23,229],[229,230],[231,22],[22,230],[230,231],[232,26],[26,231],[231,232],[233,112],[112,232],[232,233],[244,189],[189,243],[243,244],[189,221],[221,190],[190,189],[222,28],[28,221],[221,222],[223,27],[27,222],[222,223],[224,29],[29,223],[223,224],[225,30],[30,224],[224,225],[113,247],[247,225],[225,113],[99,60],[60,240],[240,99],[213,147],[147,215],[215,213],[60,20],[20,166],[166,60],[192,187],[187,213],[213,192],[243,112],[112,244],[244,243],[244,233],[233,245],[245,244],[245,128],[128,188],[188,245],[188,114],[114,174],[174,188],[134,131],[131,220],[220,134],[174,217],[217,236],[236,174],[236,198],[198,134],[134,236],[215,177],[177,58],[58,215],[156,143],[143,124],[124,156],[25,110],[110,7],[7,25],[31,228],[228,25],[25,31],[264,356],[356,368],[368,264],[0,11],[11,267],[267,0],[451,452],[452,349],[349,451],[267,302],[302,269],[269,267],[350,357],[357,277],[277,350],[350,452],[452,357],[357,350],[299,333],[333,297],[297,299],[396,175],[175,377],[377,396],[280,347],[347,330],[330,280],[269,303],[303,270],[270,269],[151,9],[9,337],[337,151],[344,278],[278,360],[360,344],[424,418],[418,431],[431,424],[270,304],[304,409],[409,270],[272,310],[310,407],[407,272],[322,270],[270,410],[410,322],[449,450],[450,347],[347,449],[432,422],[422,434],[434,432],[18,313],[313,17],[17,18],[291,306],[306,375],[375,291],[259,387],[387,260],[260,259],[424,335],[335,418],[418,424],[434,364],[364,416],[416,434],[391,423],[423,327],[327,391],[301,251],[251,298],[298,301],[275,281],[281,4],[4,275],[254,373],[373,253],[253,254],[375,307],[307,321],[321,375],[280,425],[425,411],[411,280],[200,421],[421,18],[18,200],[335,321],[321,406],[406,335],[321,320],[320,405],[405,321],[314,315],[315,17],[17,314],[423,426],[426,266],[266,423],[396,377],[377,369],[369,396],[270,322],[322,269],[269,270],[413,417],[417,464],[464,413],[385,386],[386,258],[258,385],[248,456],[456,419],[419,248],[298,284],[284,333],[333,298],[168,417],[417,8],[8,168],[448,346],[346,261],[261,448],[417,413],[413,285],[285,417],[326,327],[327,328],[328,326],[277,355],[355,329],[329,277],[309,392],[392,438],[438,309],[381,382],[382,256],[256,381],[279,429],[429,360],[360,279],[365,364],[364,379],[379,365],[355,277],[277,437],[437,355],[282,443],[443,283],[283,282],[281,275],[275,363],[363,281],[395,431],[431,369],[369,395],[299,297],[297,337],[337,299],[335,273],[273,321],[321,335],[348,450],[450,349],[349,348],[359,446],[446,467],[467,359],[283,293],[293,282],[282,283],[250,458],[458,462],[462,250],[300,276],[276,383],[383,300],[292,308],[308,325],[325,292],[283,276],[276,293],[293,283],[264,372],[372,447],[447,264],[346,352],[352,340],[340,346],[354,274],[274,19],[19,354],[363,456],[456,281],[281,363],[426,436],[436,425],[425,426],[380,381],[381,252],[252,380],[267,269],[269,393],[393,267],[421,200],[200,428],[428,421],[371,266],[266,329],[329,371],[432,287],[287,422],[422,432],[290,250],[250,328],[328,290],[385,258],[258,384],[384,385],[446,265],[265,342],[342,446],[386,387],[387,257],[257,386],[422,424],[424,430],[430,422],[445,342],[342,276],[276,445],[422,273],[273,424],[424,422],[306,292],[292,307],[307,306],[352,366],[366,345],[345,352],[268,271],[271,302],[302,268],[358,423],[423,371],[371,358],[327,294],[294,460],[460,327],[331,279],[279,294],[294,331],[303,271],[271,304],[304,303],[436,432],[432,427],[427,436],[304,272],[272,408],[408,304],[395,394],[394,431],[431,395],[378,395],[395,400],[400,378],[296,334],[334,299],[299,296],[6,351],[351,168],[168,6],[376,352],[352,411],[411,376],[307,325],[325,320],[320,307],[285,295],[295,336],[336,285],[320,319],[319,404],[404,320],[329,330],[330,349],[349,329],[334,293],[293,333],[333,334],[366,323],[323,447],[447,366],[316,15],[15,315],[315,316],[331,358],[358,279],[279,331],[317,14],[14,316],[316,317],[8,285],[285,9],[9,8],[277,329],[329,350],[350,277],[253,374],[374,252],[252,253],[319,318],[318,403],[403,319],[351,6],[6,419],[419,351],[324,318],[318,325],[325,324],[397,367],[367,365],[365,397],[288,435],[435,397],[397,288],[278,344],[344,439],[439,278],[310,272],[272,311],[311,310],[248,195],[195,281],[281,248],[375,273],[273,291],[291,375],[175,396],[396,199],[199,175],[312,311],[311,268],[268,312],[276,283],[283,445],[445,276],[390,373],[373,339],[339,390],[295,282],[282,296],[296,295],[448,449],[449,346],[346,448],[356,264],[264,454],[454,356],[337,336],[336,299],[299,337],[337,338],[338,151],[151,337],[294,278],[278,455],[455,294],[308,292],[292,415],[415,308],[429,358],[358,355],[355,429],[265,340],[340,372],[372,265],[352,346],[346,280],[280,352],[295,442],[442,282],[282,295],[354,19],[19,370],[370,354],[285,441],[441,295],[295,285],[195,248],[248,197],[197,195],[457,440],[440,274],[274,457],[301,300],[300,368],[368,301],[417,351],[351,465],[465,417],[251,301],[301,389],[389,251],[394,395],[395,379],[379,394],[399,412],[412,419],[419,399],[410,436],[436,322],[322,410],[326,2],[2,393],[393,326],[354,370],[370,461],[461,354],[393,164],[164,267],[267,393],[268,302],[302,12],[12,268],[312,268],[268,13],[13,312],[298,293],[293,301],[301,298],[265,446],[446,340],[340,265],[280,330],[330,425],[425,280],[322,426],[426,391],[391,322],[420,429],[429,437],[437,420],[393,391],[391,326],[326,393],[344,440],[440,438],[438,344],[458,459],[459,461],[461,458],[364,434],[434,394],[394,364],[428,396],[396,262],[262,428],[274,354],[354,457],[457,274],[317,316],[316,402],[402,317],[316,315],[315,403],[403,316],[315,314],[314,404],[404,315],[314,313],[313,405],[405,314],[313,421],[421,406],[406,313],[323,366],[366,361],[361,323],[292,306],[306,407],[407,292],[306,291],[291,408],[408,306],[291,287],[287,409],[409,291],[287,432],[432,410],[410,287],[427,434],[434,411],[411,427],[372,264],[264,383],[383,372],[459,309],[309,457],[457,459],[366,352],[352,401],[401,366],[1,274],[274,4],[4,1],[418,421],[421,262],[262,418],[331,294],[294,358],[358,331],[435,433],[433,367],[367,435],[392,289],[289,439],[439,392],[328,462],[462,326],[326,328],[94,2],[2,370],[370,94],[289,305],[305,455],[455,289],[339,254],[254,448],[448,339],[359,255],[255,446],[446,359],[254,253],[253,449],[449,254],[253,252],[252,450],[450,253],[252,256],[256,451],[451,252],[256,341],[341,452],[452,256],[414,413],[413,463],[463,414],[286,441],[441,414],[414,286],[286,258],[258,441],[441,286],[258,257],[257,442],[442,258],[257,259],[259,443],[443,257],[259,260],[260,444],[444,259],[260,467],[467,445],[445,260],[309,459],[459,250],[250,309],[305,289],[289,290],[290,305],[305,290],[290,460],[460,305],[401,376],[376,435],[435,401],[309,250],[250,392],[392,309],[376,411],[411,433],[433,376],[453,341],[341,464],[464,453],[357,453],[453,465],[465,357],[343,357],[357,412],[412,343],[437,343],[343,399],[399,437],[344,360],[360,440],[440,344],[420,437],[437,456],[456,420],[360,420],[420,363],[363,360],[361,401],[401,288],[288,361],[265,372],[372,353],[353,265],[390,339],[339,249],[249,390],[339,448],[448,255],[255,339]);function Gc(e){e.j={faceLandmarks:[],faceBlendshapes:[],facialTransformationMatrixes:[]}}var X=class extends Nc{constructor(e,t){super(new Oc(e,t),`image_in`,`norm_rect`,!1),this.j={faceLandmarks:[],faceBlendshapes:[],facialTransformationMatrixes:[]},this.outputFacialTransformationMatrixes=this.outputFaceBlendshapes=!1,A(e=this.h=new So,0,1,t=new W),this.A=new xo,A(this.h,0,3,this.A),this.u=new _o,A(this.h,0,2,this.u),dr(this.u,4,1),M(this.u,2,.5),M(this.A,2,.5),M(this.h,4,.5)}get baseOptions(){return k(this.h,W,1)}set baseOptions(e){A(this.h,0,1,e)}o(e){return`numFaces`in e&&dr(this.u,4,e.numFaces??1),`minFaceDetectionConfidence`in e&&M(this.u,2,e.minFaceDetectionConfidence??.5),`minTrackingConfidence`in e&&M(this.h,4,e.minTrackingConfidence??.5),`minFacePresenceConfidence`in e&&M(this.A,2,e.minFacePresenceConfidence??.5),`outputFaceBlendshapes`in e&&(this.outputFaceBlendshapes=!!e.outputFaceBlendshapes),`outputFacialTransformationMatrixes`in e&&(this.outputFacialTransformationMatrixes=!!e.outputFacialTransformationMatrixes),this.l(e)}F(e,t){return Gc(this),Ac(this,e,t),this.j}G(e,t,n){return Gc(this),jc(this,e,n,t),this.j}m(){var e=new La;H(e,`image_in`),H(e,`norm_rect`),U(e,`face_landmarks`);let t=new Aa;ui(t,wo,this.h);let n=new Ma;fr(n,2,`mediapipe.tasks.vision.face_landmarker.FaceLandmarkerGraph`),B(n,`IMAGE:image_in`),B(n,`NORM_RECT:norm_rect`),V(n,`NORM_LANDMARKS:face_landmarks`),n.o(t),Ia(e,n),this.g.attachProtoVectorListener(`face_landmarks`,((e,t)=>{for(let t of e)e=Za(t),this.j.faceLandmarks.push(ms(e));q(this,t)})),this.g.attachEmptyPacketListener(`face_landmarks`,(e=>{q(this,e)})),this.outputFaceBlendshapes&&(U(e,`blendshapes`),V(n,`BLENDSHAPES:blendshapes`),this.g.attachProtoVectorListener(`blendshapes`,((e,t)=>{if(this.outputFaceBlendshapes)for(let t of e)e=Ua(t),this.j.faceBlendshapes.push(ds(e.g()??[]));q(this,t)})),this.g.attachEmptyPacketListener(`blendshapes`,(e=>{q(this,e)}))),this.outputFacialTransformationMatrixes&&(U(e,`face_geometry`),V(n,`FACE_GEOMETRY:face_geometry`),this.g.attachProtoVectorListener(`face_geometry`,((e,t)=>{if(this.outputFacialTransformationMatrixes)for(let t of e)(e=k(e=bo(t),Qa,2))&&this.j.facialTransformationMatrixes.push({rows:ur(e,1)??0??0,columns:ur(e,2)??0??0,data:Un(e,3,Bt,Hn()).slice()??[]});q(this,t)})),this.g.attachEmptyPacketListener(`face_geometry`,(e=>{q(this,e)}))),e=e.g(),this.setGraph(new Uint8Array(e),!0)}};X.prototype.detectForVideo=X.prototype.G,X.prototype.detect=X.prototype.F,X.prototype.setOptions=X.prototype.o,X.createFromModelPath=function(e,t){return Y(X,e,{baseOptions:{modelAssetPath:t}})},X.createFromModelBuffer=function(e,t){return Y(X,e,{baseOptions:{modelAssetBuffer:t}})},X.createFromOptions=function(e,t){return Y(X,e,t)},X.FACE_LANDMARKS_LIPS=Fc,X.FACE_LANDMARKS_LEFT_EYE=Ic,X.FACE_LANDMARKS_LEFT_EYEBROW=Lc,X.FACE_LANDMARKS_LEFT_IRIS=Rc,X.FACE_LANDMARKS_RIGHT_EYE=zc,X.FACE_LANDMARKS_RIGHT_EYEBROW=Bc,X.FACE_LANDMARKS_RIGHT_IRIS=Vc,X.FACE_LANDMARKS_FACE_OVAL=Hc,X.FACE_LANDMARKS_CONTOURS=Uc,X.FACE_LANDMARKS_TESSELATION=Wc;var Kc=Tc([0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[0,17],[17,18],[18,19],[19,20]);function qc(e){e.gestures=[],e.landmarks=[],e.worldLandmarks=[],e.handedness=[]}function Jc(e){return e.gestures.length===0?{gestures:[],landmarks:[],worldLandmarks:[],handedness:[],handednesses:[]}:{gestures:e.gestures,landmarks:e.landmarks,worldLandmarks:e.worldLandmarks,handedness:e.handedness,handednesses:e.handedness}}function Yc(e,t=!0){let n=[];for(let i of e){var r=Ua(i);e=[];for(let n of r.g())r=t&&ur(n,1)!=null?ur(n,1)??0:-1,e.push({score:j(n,2)??0,index:r,categoryName:tn(E(n,3))??``??``,displayName:tn(E(n,4))??``??``});n.push(e)}return n}var Xc=class extends Nc{constructor(e,t){super(new Oc(e,t),`image_in`,`norm_rect`,!1),this.gestures=[],this.landmarks=[],this.worldLandmarks=[],this.handedness=[],A(e=this.j=new jo,0,1,t=new W),this.u=new Ao,A(this.j,0,2,this.u),this.D=new ko,A(this.u,0,3,this.D),this.A=new Oo,A(this.u,0,2,this.A),this.h=new Do,A(this.j,0,3,this.h),M(this.A,2,.5),M(this.u,4,.5),M(this.D,2,.5)}get baseOptions(){return k(this.j,W,1)}set baseOptions(e){A(this.j,0,1,e)}o(e){if(dr(this.A,3,e.numHands??1),`minHandDetectionConfidence`in e&&M(this.A,2,e.minHandDetectionConfidence??.5),`minTrackingConfidence`in e&&M(this.u,4,e.minTrackingConfidence??.5),`minHandPresenceConfidence`in e&&M(this.D,2,e.minHandPresenceConfidence??.5),e.cannedGesturesClassifierOptions){var t=new To,n=t,r=ls(e.cannedGesturesClassifierOptions,k(this.h,To,3)?.l());A(n,0,2,r),A(this.h,0,3,t)}else e.cannedGesturesClassifierOptions===void 0&&k(this.h,To,3)?.g();return e.customGesturesClassifierOptions?(A(n=t=new To,0,2,r=ls(e.customGesturesClassifierOptions,k(this.h,To,4)?.l())),A(this.h,0,4,t)):e.customGesturesClassifierOptions===void 0&&k(this.h,To,4)?.g(),this.l(e)}Ha(e,t){return qc(this),Ac(this,e,t),Jc(this)}Ia(e,t,n){return qc(this),jc(this,e,n,t),Jc(this)}m(){var e=new La;H(e,`image_in`),H(e,`norm_rect`),U(e,`hand_gestures`),U(e,`hand_landmarks`),U(e,`world_hand_landmarks`),U(e,`handedness`);let t=new Aa;ui(t,Io,this.j);let n=new Ma;fr(n,2,`mediapipe.tasks.vision.gesture_recognizer.GestureRecognizerGraph`),B(n,`IMAGE:image_in`),B(n,`NORM_RECT:norm_rect`),V(n,`HAND_GESTURES:hand_gestures`),V(n,`LANDMARKS:hand_landmarks`),V(n,`WORLD_LANDMARKS:world_hand_landmarks`),V(n,`HANDEDNESS:handedness`),n.o(t),Ia(e,n),this.g.attachProtoVectorListener(`hand_landmarks`,((e,t)=>{for(let t of e){e=Za(t);let n=[];for(let t of ar(e,Xa,1))n.push({x:j(t,1)??0,y:j(t,2)??0,z:j(t,3)??0,visibility:j(t,4)??0});this.landmarks.push(n)}q(this,t)})),this.g.attachEmptyPacketListener(`hand_landmarks`,(e=>{q(this,e)})),this.g.attachProtoVectorListener(`world_hand_landmarks`,((e,t)=>{for(let t of e){e=Ya(t);let n=[];for(let t of ar(e,Ja,1))n.push({x:j(t,1)??0,y:j(t,2)??0,z:j(t,3)??0,visibility:j(t,4)??0});this.worldLandmarks.push(n)}q(this,t)})),this.g.attachEmptyPacketListener(`world_hand_landmarks`,(e=>{q(this,e)})),this.g.attachProtoVectorListener(`hand_gestures`,((e,t)=>{this.gestures.push(...Yc(e,!1)),q(this,t)})),this.g.attachEmptyPacketListener(`hand_gestures`,(e=>{q(this,e)})),this.g.attachProtoVectorListener(`handedness`,((e,t)=>{this.handedness.push(...Yc(e)),q(this,t)})),this.g.attachEmptyPacketListener(`handedness`,(e=>{q(this,e)})),e=e.g(),this.setGraph(new Uint8Array(e),!0)}};function Zc(e){return{landmarks:e.landmarks,worldLandmarks:e.worldLandmarks,handednesses:e.handedness,handedness:e.handedness}}Xc.prototype.recognizeForVideo=Xc.prototype.Ia,Xc.prototype.recognize=Xc.prototype.Ha,Xc.prototype.setOptions=Xc.prototype.o,Xc.createFromModelPath=function(e,t){return Y(Xc,e,{baseOptions:{modelAssetPath:t}})},Xc.createFromModelBuffer=function(e,t){return Y(Xc,e,{baseOptions:{modelAssetBuffer:t}})},Xc.createFromOptions=function(e,t){return Y(Xc,e,t)},Xc.HAND_CONNECTIONS=Kc;var Qc=class extends Nc{constructor(e,t){super(new Oc(e,t),`image_in`,`norm_rect`,!1),this.landmarks=[],this.worldLandmarks=[],this.handedness=[],A(e=this.h=new Ao,0,1,t=new W),this.u=new ko,A(this.h,0,3,this.u),this.j=new Oo,A(this.h,0,2,this.j),dr(this.j,3,1),M(this.j,2,.5),M(this.u,2,.5),M(this.h,4,.5)}get baseOptions(){return k(this.h,W,1)}set baseOptions(e){A(this.h,0,1,e)}o(e){return`numHands`in e&&dr(this.j,3,e.numHands??1),`minHandDetectionConfidence`in e&&M(this.j,2,e.minHandDetectionConfidence??.5),`minTrackingConfidence`in e&&M(this.h,4,e.minTrackingConfidence??.5),`minHandPresenceConfidence`in e&&M(this.u,2,e.minHandPresenceConfidence??.5),this.l(e)}F(e,t){return this.landmarks=[],this.worldLandmarks=[],this.handedness=[],Ac(this,e,t),Zc(this)}G(e,t,n){return this.landmarks=[],this.worldLandmarks=[],this.handedness=[],jc(this,e,n,t),Zc(this)}m(){var e=new La;H(e,`image_in`),H(e,`norm_rect`),U(e,`hand_landmarks`),U(e,`world_hand_landmarks`),U(e,`handedness`);let t=new Aa;ui(t,Lo,this.h);let n=new Ma;fr(n,2,`mediapipe.tasks.vision.hand_landmarker.HandLandmarkerGraph`),B(n,`IMAGE:image_in`),B(n,`NORM_RECT:norm_rect`),V(n,`LANDMARKS:hand_landmarks`),V(n,`WORLD_LANDMARKS:world_hand_landmarks`),V(n,`HANDEDNESS:handedness`),n.o(t),Ia(e,n),this.g.attachProtoVectorListener(`hand_landmarks`,((e,t)=>{for(let t of e)e=Za(t),this.landmarks.push(ms(e));q(this,t)})),this.g.attachEmptyPacketListener(`hand_landmarks`,(e=>{q(this,e)})),this.g.attachProtoVectorListener(`world_hand_landmarks`,((e,t)=>{for(let t of e)e=Ya(t),this.worldLandmarks.push(hs(e));q(this,t)})),this.g.attachEmptyPacketListener(`world_hand_landmarks`,(e=>{q(this,e)})),this.g.attachProtoVectorListener(`handedness`,((e,t)=>{var n=this.handedness,r=n.push;let i=[];for(let t of e){e=Ua(t);let n=[];for(let t of e.g())n.push({score:j(t,2)??0,index:ur(t,1)??0??-1,categoryName:tn(E(t,3))??``??``,displayName:tn(E(t,4))??``??``});i.push(n)}r.call(n,...i),q(this,t)})),this.g.attachEmptyPacketListener(`handedness`,(e=>{q(this,e)})),e=e.g(),this.setGraph(new Uint8Array(e),!0)}};Qc.prototype.detectForVideo=Qc.prototype.G,Qc.prototype.detect=Qc.prototype.F,Qc.prototype.setOptions=Qc.prototype.o,Qc.createFromModelPath=function(e,t){return Y(Qc,e,{baseOptions:{modelAssetPath:t}})},Qc.createFromModelBuffer=function(e,t){return Y(Qc,e,{baseOptions:{modelAssetBuffer:t}})},Qc.createFromOptions=function(e,t){return Y(Qc,e,t)},Qc.HAND_CONNECTIONS=Kc;var $c=Tc([0,1],[1,2],[2,3],[3,7],[0,4],[4,5],[5,6],[6,8],[9,10],[11,12],[11,13],[13,15],[15,17],[15,19],[15,21],[17,19],[12,14],[14,16],[16,18],[16,20],[16,22],[18,20],[11,23],[12,24],[23,24],[23,25],[24,26],[25,27],[26,28],[27,29],[28,30],[29,31],[30,32],[27,31],[28,32]);function el(e){e.h={faceLandmarks:[],faceBlendshapes:[],poseLandmarks:[],poseWorldLandmarks:[],poseSegmentationMasks:[],leftHandLandmarks:[],leftHandWorldLandmarks:[],rightHandLandmarks:[],rightHandWorldLandmarks:[]}}function tl(e){try{if(!e.D)return e.h;e.D(e.h)}finally{Fs(e)}}function nl(e,t){e=Za(e),t.push(ms(e))}var Z=class extends Nc{constructor(e,t){super(new Oc(e,t),`input_frames_image`,null,!1),this.h={faceLandmarks:[],faceBlendshapes:[],poseLandmarks:[],poseWorldLandmarks:[],poseSegmentationMasks:[],leftHandLandmarks:[],leftHandWorldLandmarks:[],rightHandLandmarks:[],rightHandWorldLandmarks:[]},this.outputPoseSegmentationMasks=this.outputFaceBlendshapes=!1,A(e=this.j=new Vo,0,1,t=new W),this.I=new ko,A(this.j,0,2,this.I),this.W=new Ro,A(this.j,0,3,this.W),this.u=new _o,A(this.j,0,4,this.u),this.O=new xo,A(this.j,0,5,this.O),this.A=new zo,A(this.j,0,6,this.A),this.M=new Bo,A(this.j,0,7,this.M),M(this.u,2,.5),M(this.u,3,.3),M(this.O,2,.5),M(this.A,2,.5),M(this.A,3,.3),M(this.M,2,.5),M(this.I,2,.5)}get baseOptions(){return k(this.j,W,1)}set baseOptions(e){A(this.j,0,1,e)}o(e){return`minFaceDetectionConfidence`in e&&M(this.u,2,e.minFaceDetectionConfidence??.5),`minFaceSuppressionThreshold`in e&&M(this.u,3,e.minFaceSuppressionThreshold??.3),`minFacePresenceConfidence`in e&&M(this.O,2,e.minFacePresenceConfidence??.5),`outputFaceBlendshapes`in e&&(this.outputFaceBlendshapes=!!e.outputFaceBlendshapes),`minPoseDetectionConfidence`in e&&M(this.A,2,e.minPoseDetectionConfidence??.5),`minPoseSuppressionThreshold`in e&&M(this.A,3,e.minPoseSuppressionThreshold??.3),`minPosePresenceConfidence`in e&&M(this.M,2,e.minPosePresenceConfidence??.5),`outputPoseSegmentationMasks`in e&&(this.outputPoseSegmentationMasks=!!e.outputPoseSegmentationMasks),`minHandLandmarksConfidence`in e&&M(this.I,2,e.minHandLandmarksConfidence??.5),this.l(e)}F(e,t,n){let r=typeof t==`function`?{}:t;return this.D=typeof t==`function`?t:n,el(this),Ac(this,e,r),tl(this)}G(e,t,n,r){let i=typeof n==`function`?{}:n;return this.D=typeof n==`function`?n:r,el(this),jc(this,e,i,t),tl(this)}m(){var e=new La;H(e,`input_frames_image`),U(e,`pose_landmarks`),U(e,`pose_world_landmarks`),U(e,`face_landmarks`),U(e,`left_hand_landmarks`),U(e,`left_hand_world_landmarks`),U(e,`right_hand_landmarks`),U(e,`right_hand_world_landmarks`);let t=new Aa,n=new ga;fr(n,1,`type.googleapis.com/mediapipe.tasks.vision.holistic_landmarker.proto.HolisticLandmarkerGraphOptions`),function(e,t){if(t!=null){if(Array.isArray(t))D(e,2,xn(t,0,Cn));else{if(!(typeof t==`string`||t instanceof x||Se(t)))throw Error(`invalid value in Any.value field: `+t+` expected a ByteString, a base64 encoded string, a Uint8Array or a jspb array`);Xn(e,2,tt(t,!1),we())}}}(n,this.j.g());let r=new Ma;fr(r,2,`mediapipe.tasks.vision.holistic_landmarker.HolisticLandmarkerGraph`),lr(r,8,ga,n),B(r,`IMAGE:input_frames_image`),V(r,`POSE_LANDMARKS:pose_landmarks`),V(r,`POSE_WORLD_LANDMARKS:pose_world_landmarks`),V(r,`FACE_LANDMARKS:face_landmarks`),V(r,`LEFT_HAND_LANDMARKS:left_hand_landmarks`),V(r,`LEFT_HAND_WORLD_LANDMARKS:left_hand_world_landmarks`),V(r,`RIGHT_HAND_LANDMARKS:right_hand_landmarks`),V(r,`RIGHT_HAND_WORLD_LANDMARKS:right_hand_world_landmarks`),r.o(t),Ia(e,r),Ns(this,e),this.g.attachProtoListener(`pose_landmarks`,((e,t)=>{nl(e,this.h.poseLandmarks),q(this,t)})),this.g.attachEmptyPacketListener(`pose_landmarks`,(e=>{q(this,e)})),this.g.attachProtoListener(`pose_world_landmarks`,((e,t)=>{var n=this.h.poseWorldLandmarks;e=Ya(e),n.push(hs(e)),q(this,t)})),this.g.attachEmptyPacketListener(`pose_world_landmarks`,(e=>{q(this,e)})),this.outputPoseSegmentationMasks&&(V(r,`POSE_SEGMENTATION_MASK:pose_segmentation_mask`),Ps(this,`pose_segmentation_mask`),this.g.Z(`pose_segmentation_mask`,((e,t)=>{this.h.poseSegmentationMasks=[Mc(this,e,!0,!this.D)],q(this,t)})),this.g.attachEmptyPacketListener(`pose_segmentation_mask`,(e=>{this.h.poseSegmentationMasks=[],q(this,e)}))),this.g.attachProtoListener(`face_landmarks`,((e,t)=>{nl(e,this.h.faceLandmarks),q(this,t)})),this.g.attachEmptyPacketListener(`face_landmarks`,(e=>{q(this,e)})),this.outputFaceBlendshapes&&(U(e,`extra_blendshapes`),V(r,`FACE_BLENDSHAPES:extra_blendshapes`),this.g.attachProtoListener(`extra_blendshapes`,((e,t)=>{var n=this.h.faceBlendshapes;this.outputFaceBlendshapes&&(e=Ua(e),n.push(ds(e.g()??[]))),q(this,t)})),this.g.attachEmptyPacketListener(`extra_blendshapes`,(e=>{q(this,e)}))),this.g.attachProtoListener(`left_hand_landmarks`,((e,t)=>{nl(e,this.h.leftHandLandmarks),q(this,t)})),this.g.attachEmptyPacketListener(`left_hand_landmarks`,(e=>{q(this,e)})),this.g.attachProtoListener(`left_hand_world_landmarks`,((e,t)=>{var n=this.h.leftHandWorldLandmarks;e=Ya(e),n.push(hs(e)),q(this,t)})),this.g.attachEmptyPacketListener(`left_hand_world_landmarks`,(e=>{q(this,e)})),this.g.attachProtoListener(`right_hand_landmarks`,((e,t)=>{nl(e,this.h.rightHandLandmarks),q(this,t)})),this.g.attachEmptyPacketListener(`right_hand_landmarks`,(e=>{q(this,e)})),this.g.attachProtoListener(`right_hand_world_landmarks`,((e,t)=>{var n=this.h.rightHandWorldLandmarks;e=Ya(e),n.push(hs(e)),q(this,t)})),this.g.attachEmptyPacketListener(`right_hand_world_landmarks`,(e=>{q(this,e)})),e=e.g(),this.setGraph(new Uint8Array(e),!0)}};Z.prototype.detectForVideo=Z.prototype.G,Z.prototype.detect=Z.prototype.F,Z.prototype.setOptions=Z.prototype.o,Z.createFromModelPath=function(e,t){return Y(Z,e,{baseOptions:{modelAssetPath:t}})},Z.createFromModelBuffer=function(e,t){return Y(Z,e,{baseOptions:{modelAssetBuffer:t}})},Z.createFromOptions=function(e,t){return Y(Z,e,t)},Z.HAND_CONNECTIONS=Kc,Z.POSE_CONNECTIONS=$c,Z.FACE_LANDMARKS_LIPS=Fc,Z.FACE_LANDMARKS_LEFT_EYE=Ic,Z.FACE_LANDMARKS_LEFT_EYEBROW=Lc,Z.FACE_LANDMARKS_LEFT_IRIS=Rc,Z.FACE_LANDMARKS_RIGHT_EYE=zc,Z.FACE_LANDMARKS_RIGHT_EYEBROW=Bc,Z.FACE_LANDMARKS_RIGHT_IRIS=Vc,Z.FACE_LANDMARKS_FACE_OVAL=Hc,Z.FACE_LANDMARKS_CONTOURS=Uc,Z.FACE_LANDMARKS_TESSELATION=Wc;var rl=class extends Nc{constructor(e,t){super(new Oc(e,t),`input_image`,`norm_rect`,!0),this.j={classifications:[]},A(e=this.h=new Wo,0,1,t=new W)}get baseOptions(){return k(this.h,W,1)}set baseOptions(e){A(this.h,0,1,e)}o(e){return A(this.h,0,2,ls(e,k(this.h,co,2))),this.l(e)}sa(e,t){return this.j={classifications:[]},Ac(this,e,t),this.j}ta(e,t,n){return this.j={classifications:[]},jc(this,e,n,t),this.j}m(){var e=new La;H(e,`input_image`),H(e,`norm_rect`),U(e,`classifications`);let t=new Aa;ui(t,Go,this.h);let n=new Ma;fr(n,2,`mediapipe.tasks.vision.image_classifier.ImageClassifierGraph`),B(n,`IMAGE:input_image`),B(n,`NORM_RECT:norm_rect`),V(n,`CLASSIFICATIONS:classifications`),n.o(t),Ia(e,n),this.g.attachProtoListener(`classifications`,((e,t)=>{this.j=fs(no(e)),q(this,t)})),this.g.attachEmptyPacketListener(`classifications`,(e=>{q(this,e)})),e=e.g(),this.setGraph(new Uint8Array(e),!0)}};rl.prototype.classifyForVideo=rl.prototype.ta,rl.prototype.classify=rl.prototype.sa,rl.prototype.setOptions=rl.prototype.o,rl.createFromModelPath=function(e,t){return Y(rl,e,{baseOptions:{modelAssetPath:t}})},rl.createFromModelBuffer=function(e,t){return Y(rl,e,{baseOptions:{modelAssetBuffer:t}})},rl.createFromOptions=function(e,t){return Y(rl,e,t)};var il=class extends Nc{constructor(e,t){super(new Oc(e,t),`image_in`,`norm_rect`,!0),this.h=new Ko,this.embeddings={embeddings:[]},A(e=this.h,0,1,t=new W)}get baseOptions(){return k(this.h,W,1)}set baseOptions(e){A(this.h,0,1,e)}o(e){var t=this.h,n=k(this.h,uo,2);return n=n?n.clone():new uo,e.l2Normalize===void 0?`l2Normalize`in e&&D(n,1):D(n,1,Vt(e.l2Normalize)),e.quantize===void 0?`quantize`in e&&D(n,2):D(n,2,Vt(e.quantize)),A(t,0,2,n),this.l(e)}za(e,t){return Ac(this,e,t),this.embeddings}Aa(e,t,n){return jc(this,e,n,t),this.embeddings}m(){var e=new La;H(e,`image_in`),H(e,`norm_rect`),U(e,`embeddings_out`);let t=new Aa;ui(t,qo,this.h);let n=new Ma;fr(n,2,`mediapipe.tasks.vision.image_embedder.ImageEmbedderGraph`),B(n,`IMAGE:image_in`),B(n,`NORM_RECT:norm_rect`),V(n,`EMBEDDINGS:embeddings_out`),n.o(t),Ia(e,n),this.g.attachProtoListener(`embeddings_out`,((e,t)=>{e=so(e),this.embeddings=function(e){return{embeddings:ar(e,ao,1).map((e=>{let t={headIndex:ur(e,3)??0??-1,headName:tn(E(e,4))??``??``};var n=e.v;return rr(n,0|n[S],ro,Qn(e,1))===void 0?(n=new Uint8Array,t.quantizedEmbedding=k(e,io,Qn(e,2),void 0)?.na()?.h()??n):(e=Un(e=k(e,ro,Qn(e,1),void 0),1,Bt,Hn()),t.floatEmbedding=e.slice()),t})),timestampMs:us(E(e,2,void 0,void 0,Qt)??zn)}}(e),q(this,t)})),this.g.attachEmptyPacketListener(`embeddings_out`,(e=>{q(this,e)})),e=e.g(),this.setGraph(new Uint8Array(e),!0)}};il.cosineSimilarity=function(e,t){if(e.floatEmbedding&&t.floatEmbedding)e=_s(e.floatEmbedding,t.floatEmbedding);else{if(!e.quantizedEmbedding||!t.quantizedEmbedding)throw Error(`Cannot compute cosine similarity between quantized and float embeddings.`);e=_s(gs(e.quantizedEmbedding),gs(t.quantizedEmbedding))}return e},il.prototype.embedForVideo=il.prototype.Aa,il.prototype.embed=il.prototype.za,il.prototype.setOptions=il.prototype.o,il.createFromModelPath=function(e,t){return Y(il,e,{baseOptions:{modelAssetPath:t}})},il.createFromModelBuffer=function(e,t){return Y(il,e,{baseOptions:{modelAssetBuffer:t}})},il.createFromOptions=function(e,t){return Y(il,e,t)};var al=class{constructor(e,t,n){this.confidenceMasks=e,this.categoryMask=t,this.qualityScores=n}close(){this.confidenceMasks?.forEach((e=>{e.close()})),this.categoryMask?.close()}};function ol(e){let t=function(e){return ar(e,Ma,1)}(e.ca()).filter((e=>(tn(E(e,1))??``).includes(`mediapipe.tasks.TensorsToSegmentationCalculator`)));if(e.u=[],t.length>1)throw Error(`The graph has more than one mediapipe.tasks.TensorsToSegmentationCalculator.`);t.length===1&&(k(t[0],Aa,7)?.j()?.g()??new Map).forEach(((t,n)=>{e.u[Number(n)]=tn(E(t,1))??``}))}function sl(e){e.categoryMask=void 0,e.confidenceMasks=void 0,e.qualityScores=void 0}function cl(e){try{let t=new al(e.confidenceMasks,e.categoryMask,e.qualityScores);if(!e.j)return t;e.j(t)}finally{Fs(e)}}al.prototype.close=al.prototype.close;var ll=class extends Nc{constructor(e,t){super(new Oc(e,t),`image_in`,`norm_rect`,!1),this.u=[],this.outputCategoryMask=!1,this.outputConfidenceMasks=!0,this.h=new Qo,this.A=new Jo,A(this.h,0,3,this.A),A(e=this.h,0,1,t=new W)}get baseOptions(){return k(this.h,W,1)}set baseOptions(e){A(this.h,0,1,e)}o(e){return e.displayNamesLocale===void 0?`displayNamesLocale`in e&&D(this.h,2):D(this.h,2,en(e.displayNamesLocale)),`outputCategoryMask`in e&&(this.outputCategoryMask=e.outputCategoryMask??!1),`outputConfidenceMasks`in e&&(this.outputConfidenceMasks=e.outputConfidenceMasks??!0),super.l(e)}L(){ol(this)}segment(e,t,n){let r=typeof t==`function`?{}:t;return this.j=typeof t==`function`?t:n,sl(this),Ac(this,e,r),cl(this)}La(e,t,n,r){let i=typeof n==`function`?{}:n;return this.j=typeof n==`function`?n:r,sl(this),jc(this,e,i,t),cl(this)}Da(){return this.u}m(){var e=new La;H(e,`image_in`),H(e,`norm_rect`);let t=new Aa;ui(t,$o,this.h);let n=new Ma;fr(n,2,`mediapipe.tasks.vision.image_segmenter.ImageSegmenterGraph`),B(n,`IMAGE:image_in`),B(n,`NORM_RECT:norm_rect`),n.o(t),Ia(e,n),Ns(this,e),this.outputConfidenceMasks&&(U(e,`confidence_masks`),V(n,`CONFIDENCE_MASKS:confidence_masks`),Ps(this,`confidence_masks`),this.g.aa(`confidence_masks`,((e,t)=>{this.confidenceMasks=e.map((e=>Mc(this,e,!0,!this.j))),q(this,t)})),this.g.attachEmptyPacketListener(`confidence_masks`,(e=>{this.confidenceMasks=[],q(this,e)}))),this.outputCategoryMask&&(U(e,`category_mask`),V(n,`CATEGORY_MASK:category_mask`),Ps(this,`category_mask`),this.g.Z(`category_mask`,((e,t)=>{this.categoryMask=Mc(this,e,!1,!this.j),q(this,t)})),this.g.attachEmptyPacketListener(`category_mask`,(e=>{this.categoryMask=void 0,q(this,e)}))),U(e,`quality_scores`),V(n,`QUALITY_SCORES:quality_scores`),this.g.attachFloatVectorListener(`quality_scores`,((e,t)=>{this.qualityScores=e,q(this,t)})),this.g.attachEmptyPacketListener(`quality_scores`,(e=>{this.categoryMask=void 0,q(this,e)})),e=e.g(),this.setGraph(new Uint8Array(e),!0)}};ll.prototype.getLabels=ll.prototype.Da,ll.prototype.segmentForVideo=ll.prototype.La,ll.prototype.segment=ll.prototype.segment,ll.prototype.setOptions=ll.prototype.o,ll.createFromModelPath=function(e,t){return Y(ll,e,{baseOptions:{modelAssetPath:t}})},ll.createFromModelBuffer=function(e,t){return Y(ll,e,{baseOptions:{modelAssetBuffer:t}})},ll.createFromOptions=function(e,t){return Y(ll,e,t)};var ul=class{constructor(e,t,n){this.confidenceMasks=e,this.categoryMask=t,this.qualityScores=n}close(){this.confidenceMasks?.forEach((e=>{e.close()})),this.categoryMask?.close()}};ul.prototype.close=ul.prototype.close;var dl=class extends Nc{constructor(e,t){super(new Oc(e,t),`image_in`,`norm_rect_in`,!1),this.outputCategoryMask=!1,this.outputConfidenceMasks=!0,this.h=new Qo,this.u=new Jo,A(this.h,0,3,this.u),A(e=this.h,0,1,t=new W)}get baseOptions(){return k(this.h,W,1)}set baseOptions(e){A(this.h,0,1,e)}o(e){return`outputCategoryMask`in e&&(this.outputCategoryMask=e.outputCategoryMask??!1),`outputConfidenceMasks`in e&&(this.outputConfidenceMasks=e.outputConfidenceMasks??!0),super.l(e)}segment(e,t,n,r){let i=typeof n==`function`?{}:n;if(this.j=typeof n==`function`?n:r,this.qualityScores=this.categoryMask=this.confidenceMasks=void 0,n=this.C+1,r=new rs,t.keypoint&&t.scribble)throw Error(`Cannot provide both keypoint and scribble.`);if(t.keypoint){var a=new es;Xn(a,3,Vt(!0),!1),Xn(a,1,zt(t.keypoint.x),0),Xn(a,2,zt(t.keypoint.y),0),sr(r,1,is,a)}else{if(!t.scribble)throw Error(`Must provide either a keypoint or a scribble.`);{let e=new ns;for(a of t.scribble)Xn(t=new es,3,Vt(!0),!1),Xn(t,1,zt(a.x),0),Xn(t,2,zt(a.y),0),lr(e,1,es,t);sr(r,2,is,e)}}this.g.addProtoToStream(r.g(),`mediapipe.tasks.vision.interactive_segmenter.proto.RegionOfInterest`,`roi_in`,n),Ac(this,e,i);e:{try{let e=new ul(this.confidenceMasks,this.categoryMask,this.qualityScores);if(!this.j){var o=e;break e}this.j(e)}finally{Fs(this)}o=void 0}return o}m(){var e=new La;H(e,`image_in`),H(e,`roi_in`),H(e,`norm_rect_in`);let t=new Aa;ui(t,$o,this.h);let n=new Ma;fr(n,2,`mediapipe.tasks.vision.interactive_segmenter.InteractiveSegmenterGraphV2`),B(n,`IMAGE:image_in`),B(n,`ROI:roi_in`),B(n,`NORM_RECT:norm_rect_in`),n.o(t),Ia(e,n),Ns(this,e),this.outputConfidenceMasks&&(U(e,`confidence_masks`),V(n,`CONFIDENCE_MASKS:confidence_masks`),Ps(this,`confidence_masks`),this.g.aa(`confidence_masks`,((e,t)=>{this.confidenceMasks=e.map((e=>Mc(this,e,!0,!this.j))),q(this,t)})),this.g.attachEmptyPacketListener(`confidence_masks`,(e=>{this.confidenceMasks=[],q(this,e)}))),this.outputCategoryMask&&(U(e,`category_mask`),V(n,`CATEGORY_MASK:category_mask`),Ps(this,`category_mask`),this.g.Z(`category_mask`,((e,t)=>{this.categoryMask=Mc(this,e,!1,!this.j),q(this,t)})),this.g.attachEmptyPacketListener(`category_mask`,(e=>{this.categoryMask=void 0,q(this,e)}))),U(e,`quality_scores`),V(n,`QUALITY_SCORES:quality_scores`),this.g.attachFloatVectorListener(`quality_scores`,((e,t)=>{this.qualityScores=e,q(this,t)})),this.g.attachEmptyPacketListener(`quality_scores`,(e=>{this.categoryMask=void 0,q(this,e)})),e=e.g(),this.setGraph(new Uint8Array(e),!0)}};dl.prototype.segment=dl.prototype.segment,dl.prototype.setOptions=dl.prototype.o,dl.createFromModelPath=function(e,t){return Y(dl,e,{baseOptions:{modelAssetPath:t}})},dl.createFromModelBuffer=function(e,t){return Y(dl,e,{baseOptions:{modelAssetBuffer:t}})},dl.createFromOptions=function(e,t){return Y(dl,e,t)};var fl=class extends Nc{constructor(e,t){super(new Oc(e,t),`input_frame_gpu`,`norm_rect`,!1),this.j={detections:[]},A(e=this.h=new as,0,1,t=new W)}get baseOptions(){return k(this.h,W,1)}set baseOptions(e){A(this.h,0,1,e)}o(e){return e.displayNamesLocale===void 0?`displayNamesLocale`in e&&D(this.h,2):D(this.h,2,en(e.displayNamesLocale)),e.maxResults===void 0?`maxResults`in e&&D(this.h,3):dr(this.h,3,e.maxResults),e.scoreThreshold===void 0?`scoreThreshold`in e&&D(this.h,4):M(this.h,4,e.scoreThreshold),e.categoryAllowlist===void 0?`categoryAllowlist`in e&&D(this.h,5):pr(this.h,5,e.categoryAllowlist),e.categoryDenylist===void 0?`categoryDenylist`in e&&D(this.h,6):pr(this.h,6,e.categoryDenylist),this.l(e)}F(e,t){return this.j={detections:[]},Ac(this,e,t),this.j}G(e,t,n){return this.j={detections:[]},jc(this,e,n,t),this.j}m(){var e=new La;H(e,`input_frame_gpu`),H(e,`norm_rect`),U(e,`detections`);let t=new Aa;ui(t,os,this.h);let n=new Ma;fr(n,2,`mediapipe.tasks.vision.ObjectDetectorGraph`),B(n,`IMAGE:input_frame_gpu`),B(n,`NORM_RECT:norm_rect`),V(n,`DETECTIONS:detections`),n.o(t),Ia(e,n),this.g.attachProtoVectorListener(`detections`,((e,t)=>{for(let t of e)e=qa(t),this.j.detections.push(ps(e));q(this,t)})),this.g.attachEmptyPacketListener(`detections`,(e=>{q(this,e)})),e=e.g(),this.setGraph(new Uint8Array(e),!0)}};fl.prototype.detectForVideo=fl.prototype.G,fl.prototype.detect=fl.prototype.F,fl.prototype.setOptions=fl.prototype.o,fl.createFromModelPath=async function(e,t){return Y(fl,e,{baseOptions:{modelAssetPath:t}})},fl.createFromModelBuffer=function(e,t){return Y(fl,e,{baseOptions:{modelAssetBuffer:t}})},fl.createFromOptions=function(e,t){return Y(fl,e,t)};var pl=class{constructor(e,t,n){this.landmarks=e,this.worldLandmarks=t,this.segmentationMasks=n}close(){this.segmentationMasks?.forEach((e=>{e.close()}))}};function ml(e){e.landmarks=[],e.worldLandmarks=[],e.segmentationMasks=void 0}function hl(e){try{let t=new pl(e.landmarks,e.worldLandmarks,e.segmentationMasks);if(!e.u)return t;e.u(t)}finally{Fs(e)}}pl.prototype.close=pl.prototype.close;var gl=class extends Nc{constructor(e,t){super(new Oc(e,t),`image_in`,`norm_rect`,!1),this.landmarks=[],this.worldLandmarks=[],this.outputSegmentationMasks=!1,A(e=this.h=new ss,0,1,t=new W),this.A=new Bo,A(this.h,0,3,this.A),this.j=new zo,A(this.h,0,2,this.j),dr(this.j,4,1),M(this.j,2,.5),M(this.A,2,.5),M(this.h,4,.5)}get baseOptions(){return k(this.h,W,1)}set baseOptions(e){A(this.h,0,1,e)}o(e){return`numPoses`in e&&dr(this.j,4,e.numPoses??1),`minPoseDetectionConfidence`in e&&M(this.j,2,e.minPoseDetectionConfidence??.5),`minTrackingConfidence`in e&&M(this.h,4,e.minTrackingConfidence??.5),`minPosePresenceConfidence`in e&&M(this.A,2,e.minPosePresenceConfidence??.5),`outputSegmentationMasks`in e&&(this.outputSegmentationMasks=e.outputSegmentationMasks??!1),this.l(e)}F(e,t,n){let r=typeof t==`function`?{}:t;return this.u=typeof t==`function`?t:n,ml(this),Ac(this,e,r),hl(this)}G(e,t,n,r){let i=typeof n==`function`?{}:n;return this.u=typeof n==`function`?n:r,ml(this),jc(this,e,i,t),hl(this)}m(){var e=new La;H(e,`image_in`),H(e,`norm_rect`),U(e,`normalized_landmarks`),U(e,`world_landmarks`),U(e,`segmentation_masks`);let t=new Aa;ui(t,cs,this.h);let n=new Ma;fr(n,2,`mediapipe.tasks.vision.pose_landmarker.PoseLandmarkerGraph`),B(n,`IMAGE:image_in`),B(n,`NORM_RECT:norm_rect`),V(n,`NORM_LANDMARKS:normalized_landmarks`),V(n,`WORLD_LANDMARKS:world_landmarks`),n.o(t),Ia(e,n),Ns(this,e),this.g.attachProtoVectorListener(`normalized_landmarks`,((e,t)=>{this.landmarks=[];for(let t of e)e=Za(t),this.landmarks.push(ms(e));q(this,t)})),this.g.attachEmptyPacketListener(`normalized_landmarks`,(e=>{this.landmarks=[],q(this,e)})),this.g.attachProtoVectorListener(`world_landmarks`,((e,t)=>{this.worldLandmarks=[];for(let t of e)e=Ya(t),this.worldLandmarks.push(hs(e));q(this,t)})),this.g.attachEmptyPacketListener(`world_landmarks`,(e=>{this.worldLandmarks=[],q(this,e)})),this.outputSegmentationMasks&&(V(n,`SEGMENTATION_MASK:segmentation_masks`),Ps(this,`segmentation_masks`),this.g.aa(`segmentation_masks`,((e,t)=>{this.segmentationMasks=e.map((e=>Mc(this,e,!0,!this.u))),q(this,t)})),this.g.attachEmptyPacketListener(`segmentation_masks`,(e=>{this.segmentationMasks=[],q(this,e)}))),e=e.g(),this.setGraph(new Uint8Array(e),!0)}};gl.prototype.detectForVideo=gl.prototype.G,gl.prototype.detect=gl.prototype.F,gl.prototype.setOptions=gl.prototype.o,gl.createFromModelPath=function(e,t){return Y(gl,e,{baseOptions:{modelAssetPath:t}})},gl.createFromModelBuffer=function(e,t){return Y(gl,e,{baseOptions:{modelAssetBuffer:t}})},gl.createFromOptions=function(e,t){return Y(gl,e,t)},gl.POSE_CONNECTIONS=$c;var _l=[{key:`1`,id:`black_flash`,pose:`fist`,emoji:`✊`,sign:`グーを前に突き出す`,name:`黒閃`,sub:`Black Flash`,colour:`#ff2448`,desc:`グーを構えて前に突き出すと黒紅の稲妻が炸裂！`},{key:`2`,id:`red`,pose:`point_up`,emoji:`☝️`,sign:`上準備→前差し出し`,name:`術式反転「赫」`,sub:`Red`,colour:`#ff3b30`,desc:`人差し指を上に立てて準備→前に差し出して発射！`},{key:`3`,id:`purple`,pose:`flick_prep`,emoji:`👌`,sign:`デコピン用意→弾く`,name:`虚式「茈」`,sub:`Hollow Purple`,colour:`#b855ff`,desc:`拳を上げ親指で中指/人差し指を抑えて準備→弾いて発射！`},{key:`4`,id:`blood`,pose:`prayer`,emoji:`🙏`,sign:`合掌 / 👍`,name:`赤血操術「穿血」`,sub:`Piercing Blood`,colour:`#e60a28`,desc:`両手のひらを合わせて百斂圧縮→高圧の血弾を射出！`},{key:`5`,id:`dismantle`,pose:`slash`,emoji:`✋`,sign:`パーでスラッシュ`,name:`解・空間斬撃`,sub:`Dismantle`,colour:`#f2d99d`,desc:`パー(✋)を素早く薙ぐと、その角度で空間ごと両断！`},{key:`6`,id:`void`,pose:`cross_void`,emoji:`🤞`,sign:`指交差 / ✌️`,name:`領域展開「無量空処」`,sub:`Unlimited Void`,colour:`#7cc8ff`,desc:`宇宙空間へ反転し完全停止＆ダメ2倍`},{key:`7`,id:`mahoraga`,pose:`two_fists_stagger`,emoji:`👊👊`,sign:`拳を前後に構える`,name:`布瑠部由良由良・魔虚羅`,sub:`Mahoraga`,colour:`#ffd268`,desc:`両拳を前後に構えて召喚（ゆらゆら＆法輪回転）！`}],vl=[{key:`1`,id:`divine_dogs`,pose:`ts_dogs`,emoji:`🐺`,sign:`親指耳＋横向き犬`,name:`玉犬・渾`,sub:`Divine Dogs`,colour:`#eef4ff`,desc:`親指を耳・指を横へ伸ばす犬の影絵 → 双狼の連撃！`},{key:`2`,id:`nue`,pose:`ts_nue`,emoji:`🦅`,sign:`手首交差で翼を開く`,name:`鵺`,sub:`Nue`,colour:`#ffc44d`,desc:`両手首を交差して翼を広げる影絵 → 雷鳥の落雷！`},{key:`3`,id:`max_elephant`,pose:`ts_elephant`,emoji:`🐘`,sign:`両手を横に重ね伸ばす`,name:`満象`,sub:`Max Elephant`,colour:`#52c8ff`,desc:`両手を水平に重ねて鼻を伸ばす影絵 → 高圧水流放出！`},{key:`4`,id:`toad`,pose:`ts_toad`,emoji:`🐸`,sign:`両手で菱形◇を作る`,name:`蝦蟇`,sub:`Toad`,colour:`#66d97a`,desc:`親指同士を下・人差指同士を上で菱形◇ → 舌の叩きつけ！`},{key:`5`,id:`great_serpent`,pose:`ts_serpent`,emoji:`🐍`,sign:`4指揃え斜め上の蛇頭`,name:`大蛇`,sub:`Great Serpent`,colour:`#9ee8c4`,desc:`片手4本指をピタッと揃えて斜め上へ → 巨大蛇が地中から強襲！`},{key:`6`,id:`rabbit_escape`,pose:`ts_rabbit`,emoji:`🐇`,sign:`ウサギ耳ピース`,name:`脱兎`,sub:`Rabbit Escape`,colour:`#fff8ec`,desc:`ウサギ耳の影絵（ピース／重ね耳） → 無数の式神ウサギ乱舞！`},{key:`7`,id:`piercing_ox`,pose:`ts_ox`,emoji:`🐂`,sign:`片手グー＋片手角交差`,name:`貫牛`,sub:`Piercing Ox`,colour:`#ff7b4a`,desc:`片手グーにもう片手を角のように重ねる → 直線猛突進！`},{key:`8`,id:`round_deer`,pose:`ts_deer`,emoji:`🦌`,sign:`下パー上向き＋上カップ`,name:`円鹿`,sub:`Round Deer`,colour:`#88ffd6`,desc:`平たい手のひらを下に・上で丸く受ける → 反転術式の浄化波！`},{key:`9`,id:`mahoraga`,pose:`ts_mahoraga`,emoji:`☸️`,sign:`両拳を前後に構える`,name:`魔虚羅`,sub:`Mahoraga`,colour:`#ffd268`,desc:`両拳を前後に構える → 八握剣異戒神将魔虚羅 召喚！`}],yl=[..._l,...vl],bl=Object.fromEntries(yl.map(e=>[e.id,e])),xl=Object.fromEntries(yl.map(e=>[e.pose,e])),Sl=[[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]],Cl=[4,8,12,16,20],wl=(e,t,n)=>Math.max(t,Math.min(n,e)),Tl=(e,t)=>Math.hypot(e.x-t.x,e.y-t.y,(e.z??0)-(t.z??0));function El(e,t,n){let r=e.x-t.x,i=e.y-t.y,a=(e.z??0)-(t.z??0),o=n.x-t.x,s=n.y-t.y,c=(n.z??0)-(t.z??0),l=Math.hypot(r,i,a)||1e-5,u=Math.hypot(o,s,c)||1e-5;return-(r*o+i*s+a*c)/(l*u)}var Dl=e=>!!e&&(e.pose===`fist`||e.idx<.46&&e.mid<.46&&e.ring<.46&&e.pinky<.46),Ol=e=>!!e&&(e.pose===`open_palm`||e.openScore>=.5);function kl(e,t,n=`Right`,r=`none`){let i=t&&t.length===21?t:e,a=i[0],o=i[9],s=Math.max(.03,Tl(a,o)),c=(e,t,n)=>{let r=Tl(i[n],a)/Math.max(Tl(i[t],a),1e-4),o=El(i[e],i[t],i[n]);return wl((r-.94)/.56,0,1)*.52+wl((o-.12)/.78,0,1)*.48},l=c(5,6,8),u=c(9,10,12),d=c(13,14,16),f=c(17,18,20),ee=wl((Tl(i[4],i[17])/s-.84)/.65,0,1),p=wl((El(i[2],i[3],i[4])-.25)/.65,0,1),m=ee*.62+p*.38,h=(i[0].y-i[9].y)/s,g=(i[9].x-i[0].x)/s,_=h<-.18,v=i[5].x-i[0].x,te=i[5].y-i[0].y,ne=i[17].x-i[0].x,re=(v*(i[17].y-i[0].y)-te*ne)*(n===`Left`?-1:1)/(s*s),ie=(i[5].y-i[4].y)/s,ae=wl((i[2].y-i[4].y)/(s*.72),0,1),oe=(i[5].y-i[8].y)/s,se=Math.abs(i[8].x-i[5].x)/s,ce=((i[5].z??0)-(i[8].z??0))/s,le=((i[9].z??0)-(i[12].z??0))/s,ue=Tl(i[4],i[8])/s,de=Tl(i[4],i[12])/s,fe=Tl(i[4],i[10])/s,pe=Tl(i[4],i[6])/s,me=(Tl(i[8],i[12])+Tl(i[12],i[16])+Tl(i[16],i[20]))/(3*s),he=(e,t)=>e>(t?.48:.62),y=(e,t)=>e<(t?.46:.38),b=r===`flick_prep`,ge=r===`point_up`,_e=he(l,ge)&&oe>=(ge?.38:.5)&&oe>=se*.85&&y(u,ge)&&y(d,ge)&&y(f,ge)&&(ge||de>=.38),ve=!_&&de<(b?.62:.44)&&u<(b?.66:.58)&&(b||!(l<.36&&u<.36&&d<.36&&f<.36)&&(l>.38||d>.38||f>.38)||re>-.05&&de<.34&&de<fe*.92&&de<pe*.92),ye=!_&&ue<(b?.62:.46)&&(b?u+d+f>.9:u>.48&&d>.42),be=`neutral`,xe=null;_e?be=`point_up`:_&&l<.45&&u<.45&&d<.45&&f<.45?be=`fist`:ve||ye?(be=`flick_prep`,xe=ve&&de<=ue+.06?`middle`:`index`):be=he(m,r===`shaka`)&&he(f,r===`shaka`)&&y(l,r===`shaka`)&&y(u,r===`shaka`)&&y(d,r===`shaka`)?`shaka`:p>(r===`thumbs_up`?.52:.66)&&ae>(r===`thumbs_up`?.54:.68)&&ie>(r===`thumbs_up`?.3:.44)&&y(l,r===`thumbs_up`)&&y(u,r===`thumbs_up`)&&y(d,r===`thumbs_up`)&&y(f,r===`thumbs_up`)?`thumbs_up`:y(l,r===`fist`)&&y(u,r===`fist`)&&y(d,r===`fist`)&&y(f,r===`fist`)?`fist`:he(l,r===`cross_void`)&&he(u,r===`cross_void`)&&y(d,r===`cross_void`)&&y(f,r===`cross_void`)?`cross_void`:l>.6&&u>.6&&d>.56&&f>.52?`open_palm`:`neutral`;let Se=1-(e[0].x+e[5].x+e[9].x+e[13].x+e[17].x)/5,Ce=(e[0].y+e[5].y+e[9].y+e[13].y+e[17].y)/5,we=1-e[0].x,Te=e[0].y,x=1-(e[8].x+e[12].x)*.5,Ee=(e[8].y+e[12].y)*.5,De=1-e[4].x,Oe=e[4].y,ke=1-e[8].x,Ae=e[8].y,je=(l+u+d+f)*.25,Me=1,Ne=0,Pe=1,Fe=0;for(let t=0;t<e.length;t++)e[t].x<Me&&(Me=e[t].x),e[t].x>Ne&&(Ne=e[t].x),e[t].y<Pe&&(Pe=e[t].y),e[t].y>Fe&&(Fe=e[t].y);let Ie=Math.hypot(Ne-Me,Fe-Pe),Le=1-e[12].x-we,Re=Te-e[12].y,ze=Math.hypot(Le,Re)||1e-4;return{pose:be,flickMode:xe,palmX:Se,palmY:Ce,wristX:we,wristY:Te,tipX:x,tipY:Ee,thumbTipX:De,thumbTipY:Oe,idxTipX:ke,idxTipY:Ae,dir2X:Le/ze,dir2Y:Re/ze,openScore:je,fistSpan:Ie,scale:s,handUpY:h,handHorizX:g,isDownwardHand:_,palmFacing:re,fingerSpread:me,idx:l,mid:u,ring:d,pinky:f,thumb:m,thumbUp:ae,thumbAboveIdx:ie,idxVecY:oe,idxVecX:se,idxForwardZ:ce,midForwardZ:le,idxPinchDist:ue,midTipPinch:de,lm:e}}function Al(e,t){if(!e.length)return`none`;if(e.length>=2){let n=e[0],r=e[1],i=Math.hypot(n.palmX-r.palmX,n.palmY-r.palmY),a=Math.hypot(n.wristX-r.wristX,n.wristY-r.wristY),o=Math.hypot(n.tipX-r.tipX,n.tipY-r.tipY),s=Math.hypot(n.thumbTipX-r.thumbTipX,n.thumbTipY-r.thumbTipY),c=Math.hypot(n.idxTipX-r.idxTipX,n.idxTipY-r.idxTipY),l=Math.abs(n.palmY-r.palmY),u=Math.abs(n.palmX-r.palmX);if(Dl(n)&&Dl(r)){let e=Math.max(n.fistSpan,r.fistSpan)/Math.max(.04,Math.min(n.fistSpan,r.fistSpan)),a=Math.abs((n.lm[0].z??0)-(r.lm[0].z??0));return e>=(t===`ts_mahoraga`?1.06:1.12)||a>=.032||l>=.055||i<.24?`ts_mahoraga`:`two_fists_flat`}if(Dl(n)&&!Dl(r)||!Dl(n)&&Dl(r)){let e=Dl(n)?n:r,t=Dl(n)?r:n;if(i<.34&&t.palmY<=e.palmY+.08)return`ts_ox`}if(n.pose===`cross_void`||r.pose===`cross_void`)return`ts_rabbit`;let d=(n.thumbTipY+r.thumbTipY)*.5>(n.idxTipY+r.idxTipY)*.5+.04;if(s<(t===`ts_toad`?.17:.13)&&c<(t===`ts_toad`?.19:.15)&&d&&i>.09)return`ts_toad`;let f=o>a+.13&&Math.abs(n.tipX-r.tipX)>.24,ee=s<.22||a<.22;if(Ol(n)&&Ol(r)&&a<.26&&f&&ee)return`ts_nue`;let p=n.palmY<r.palmY?n:r,m=n.palmY<r.palmY?r:n,h=Math.abs(m.dir2X)>Math.abs(m.dir2Y)*1.15&&m.openScore>=.42,g=p.openScore>=.26&&p.dir2Y>-.25;if(l>=.075&&u<=.24&&h&&g)return`ts_deer`;let _=n.dir2X*r.dir2X>.45&&Math.abs(n.dir2X)>Math.abs(n.dir2Y)*1.1&&Math.abs(r.dir2X)>Math.abs(r.dir2Y)*1.1;if(i<.26&&_&&n.openScore>=.42&&r.openScore>=.42)return`ts_elephant`;if([n,r].find(e=>Math.abs(e.dir2X)>Math.abs(e.dir2Y)*1.15&&e.thumbUp>.45&&e.idx>.45&&e.mid>.45)&&i<.3)return`ts_dogs`}let n=e[0];if(n.pose===`cross_void`)return`ts_rabbit`;if(Math.abs(n.dir2X)>Math.abs(n.dir2Y)*1.25&&n.idx>.55&&n.mid>.55&&n.thumbUp>.52&&n.thumbAboveIdx>.14)return`ts_dogs`;let r=n.dir2Y>.22&&Math.abs(n.dir2X)>.24;return n.idx>.62&&n.mid>.62&&n.ring>.58&&n.pinky>.54&&n.fingerSpread<(t===`ts_serpent`?.42:.33)&&r?`ts_serpent`:n.pose===`shaka`?`ts_mahoraga`:`neutral`}function jl({video:e,canvas:t,badgeEl:n,onStatus:r,onSlash:i,onPunch:a,onRedFire:o,onPurpleFlick:s}){let c=t.getContext(`2d`),l=null,u=null,d=!1,f=!1,ee=0,p=-1,m=[],h=`jujutsu`,g=`none`,_=`none`,v=0,te=null,ne=!1,re=``,ie=`#f2d99d`,ae=null,oe=!1,se=0,ce=0,le=0,ue=null,de=`middle`,fe=0,pe=.4,me=.25,he=null,y=null,b=[],ge=0,_e=0,ve=0,ye=null,be=0,xe=0,Se=[],Ce=0,we=0,Te=0,x=null;function Ee(){b.length=0,Se.length=0,be=0,xe=0,ve=0,Te=0}function De(e){h=e===`ten_shadows`?`ten_shadows`:`jujutsu`,g=`none`,_=`none`,v=0,Ee(),le=0,fe=0,y=null}function Oe(e,t=``,n=`#f2d99d`){ne&&!e&&(se=.28,Ee(),_=g,v=0),ne=!!e,re=t,ie=n,ne&&(Ee(),le=0,fe=0,y=null)}function ke(e=null,t=!1){let n=ae;ae=e,oe=!!t,e&&Ee(),e!==`red`&&(le=0,ce=0),e!==`purple`&&(fe=0,pe=.4,me=.25),e||(y=null),n&&!e&&(se=Math.max(se,.16))}async function Ae(e,t=!0){try{let n=await fetch(e,{method:`HEAD`});if(!n.ok)return!1;let r=(n.headers.get(`content-type`)||``).toLowerCase();return!(t&&r.includes(`text/html`))}catch{return!1}}async function je(){if(l)return l;r?.(`MediaPipe モデル読込中...`);let e=[];await Ae(`./mediapipe/wasm/vision_wasm_internal.js`,!0)&&e.push(`./mediapipe/wasm`),e.push(`https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.32/wasm`,`https://unpkg.com/@mediapipe/tasks-vision@0.10.32/wasm`);let t=[];await Ae(`./mediapipe/hand_landmarker.task`,!0)&&t.push(`./mediapipe/hand_landmarker.task`),t.push(`https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`);let n=null;for(let r of e){let e;try{e=await Ss.forVisionTasks(r)}catch(e){n=e;continue}for(let r of t)for(let t of[`GPU`,`CPU`])try{return l=await Qc.createFromOptions(e,{baseOptions:{modelAssetPath:r,delegate:t},runningMode:`VIDEO`,numHands:2,minHandDetectionConfidence:.48,minHandPresenceConfidence:.4,minTrackingConfidence:.36}),l}catch(e){n=e}}throw n??Error(`MediaPipe init failed`)}async function Me(){if(d||f)return!0;f=!0;try{if(!navigator.mediaDevices?.getUserMedia)throw Error(`Webカメラが利用できません`);let[t]=await Promise.all([navigator.mediaDevices.getUserMedia({video:{width:{ideal:320},height:{ideal:240},frameRate:{ideal:30},facingMode:`user`},audio:!1}),je()]);return u=t,e.srcObject=u,await e.play(),d=!0,p=-1,r?.(`カメラ起動！ 上部タブで「呪術バトル / 十種影法術」を切替可能`),!0}catch(e){Ne();let t=e?.name===`NotAllowedError`?`カメラ許可が拒否されました。ブラウザで許可してから再試行してください。`:e?.name===`NotFoundError`?`Webカメラが見つかりませんでした（キーボード 1〜9 や画面ボタンでも遊べます）`:`カメラエラー: ${e?.message??e}`;return r?.(t,!0),!1}finally{f=!1}}function Ne(){if(d=!1,u){for(let e of u.getTracks())e.stop();u=null}e.srcObject=null,m=[],g=`none`,_=`none`,v=0,Ee()}function Pe(r,i){let a=t.width,o=t.height;c.clearRect(0,0,a,o),u&&e.readyState>=2?(c.save(),c.translate(a,0),c.scale(-1,1),c.drawImage(e,0,0,a,o),c.restore(),c.fillStyle=ne?`rgba(12, 8, 28, 0.42)`:`rgba(8, 6, 20, 0.24)`,c.fillRect(0,0,a,o)):(c.fillStyle=`#0d091c`,c.fillRect(0,0,a,o));let s=xl[i],l=ne?ie:s?.colour??`#f2d99d`;for(let e of r){let t=e.lm;if(t){c.save(),c.strokeStyle=l,c.lineWidth=2.2,c.shadowColor=l,c.shadowBlur=7,c.beginPath();for(let[e,n]of Sl)c.moveTo((1-t[e].x)*a,t[e].y*o),c.lineTo((1-t[n].x)*a,t[n].y*o);c.stroke();for(let e=0;e<t.length;e++){let n=Cl.includes(e);c.fillStyle=n?`#fff6dc`:l,c.beginPath(),c.arc((1-t[e].x)*a,t[e].y*o,n?3.2:1.7,0,Math.PI*2),c.fill()}if(h===`jujutsu`&&(ae===`purple`||e.pose===`flick_prep`)){let n=(e.flickMode??de)===`middle`?12:8;c.strokeStyle=`#d488ff`,c.lineWidth=2.5,c.beginPath(),c.arc((1-(t[4].x+t[n].x)*.5)*a,(t[4].y+t[n].y)*.5*o,11,0,Math.PI*2),c.stroke()}c.restore()}}if(h===`jujutsu`&&b.length>=2&&(c.save(),c.strokeStyle=be>.55?`rgba(246, 214, 142, 0.92)`:`rgba(246, 214, 142, 0.45)`,c.lineWidth=be>.55?4:2.2,c.lineCap=`round`,c.beginPath(),b.forEach((e,t)=>{t===0?c.moveTo(e.x*a,e.y*o):c.lineTo(e.x*a,e.y*o)}),c.stroke(),c.restore()),ye&&ye.ttl>0){let e=Math.min(1,ye.ttl/.35);c.save(),c.strokeStyle=`rgba(245, 214, 143, ${e})`,c.lineWidth=5*e,c.lineCap=`round`,c.beginPath(),c.moveTo(ye.x0*a,ye.y0*o),c.lineTo(ye.x1*a,ye.y1*o),c.stroke(),c.restore()}for(let e of[x&&{...x,rgb:`255, 24, 68`},ue&&{...ue,rgb:`255, 68, 48`},he&&{...he,rgb:`192, 92, 255`}]){if(!e||e.ttl<=0)continue;let t=Math.min(1,e.ttl/.4),n=(1.15-t*.7)*44;c.save(),c.strokeStyle=`rgba(${e.rgb}, ${t})`,c.lineWidth=4*t,c.beginPath(),c.arc(e.x*a,e.y*o,n,0,Math.PI*2),c.stroke(),c.restore()}n&&(ne?(n.style.setProperty(`--c`,ie),n.innerHTML=`<span class="em">⏳</span><span>発動中: ${re}</span>`):h===`ten_shadows`?i===`two_fists_flat`?(n.style.setProperty(`--c`,`#ffd268`),n.innerHTML=`<span class="em">☸️</span><span>両拳を前後にずらすと魔虚羅！</span>`):s?(n.style.setProperty(`--c`,s.colour),n.innerHTML=`<span class="em">${s.emoji}</span><span>影絵認識: ${s.name}</span>`):(n.style.setProperty(`--c`,`#b4aec8`),n.innerHTML=`<span class="em">🌑</span><span>十種影法術の影絵を結ぶ</span>`):ae===`red`?(n.style.setProperty(`--c`,`#ff3b30`),n.innerHTML=`<span class="em">☝️</span><span>${oe?`赫 準備OK！指を前に差し出して発射`:`赫 準備中（指を上）...`}</span>`):ae===`purple`?(n.style.setProperty(`--c`,`#c05cff`),n.innerHTML=`<span class="em">👌</span><span>${oe?`茈 準備OK！弾いて発射！`:`茈 デコピン用意中...`}</span>`):ae===`mahoraga`?(n.style.setProperty(`--c`,`#ffd268`),n.innerHTML=`<span class="em">👊👊</span><span>布瑠部由良由良（前後拳構え）...</span>`):i===`two_fists_flat`?(n.style.setProperty(`--c`,`#ffd268`),n.innerHTML=`<span class="em">👊👊</span><span>両拳を前後にずらして構えると魔虚羅！</span>`):i===`fist`?(n.style.setProperty(`--c`,`#ff2448`),n.innerHTML=`<span class="em">✊</span><span>黒閃 構え — 前に突き出せ！</span>`):s?(n.style.setProperty(`--c`,s.colour),n.innerHTML=`<span class="em">${s.emoji}</span><span>${s.name}</span>`):i===`open_palm`?(n.style.setProperty(`--c`,`#f2d99d`),n.innerHTML=`<span class="em">✋</span><span>パー: 速く振ると「解」/ 待機</span>`):(n.style.setProperty(`--c`,`#b4aec8`),n.innerHTML=`<span class="em">👁️</span><span>印をはっきり結ぶ（1術式ずつ）</span>`))}function Fe(e,t){if(ne||ae!==`red`||!e)return!1;if(e.pose===`point_up`)return le+=t,y={x:e.palmX,y:e.palmY},ce=ce===0?e.fistSpan:Math.min(ce,e.fistSpan*.96+ce*.04),!1;if(le<.16||!(e.mid<.54&&e.ring<.54&&e.pinky<.54))return!1;let n=e.idxVecY<=.36&&(e.idxForwardZ>=.08||e.idx>=.38||e.fistSpan>=ce*1.06),r=ce>.05&&e.fistSpan>=ce*1.22&&e.fistSpan>=.16;return n||r?(ue={x:e.palmX,y:e.palmY,ttl:.42},le=0,ce=0,y=null,Ee(),o?.(),!0):!1}function Ie(e,t){if(ne||ae!==`purple`||!e)return!1;if(e.pose===`flick_prep`){fe+=t,y={x:e.palmX,y:e.palmY},e.flickMode&&(de=e.flickMode);let n=de===`middle`?e.midTipPinch:e.idxPinchDist,r=de===`middle`?e.mid:e.idx;return pe=fe<=t*1.5?n:Math.min(pe,n),me=fe<=t*1.5?r:Math.min(me,r),!1}if(fe<.14)return!1;let n=de===`middle`&&e.midTipPinch>=Math.max(.56,pe+.22)&&(e.mid>=.44||e.mid>=me+.2||e.midForwardZ>=.1||e.openScore>=.48),r=de===`index`&&e.idxPinchDist>=Math.max(.58,pe+.22)&&(e.idx>=.44||e.idx>=me+.2||e.openScore>=.5),i=e.pose===`open_palm`&&e.midTipPinch>=.65&&e.idxPinchDist>=.65;return n||r||i?(he={x:e.tipX,y:e.tipY,ttl:.45},fe=0,y=null,Ee(),s?.(),!0):!1}function Le(e,t,n){if(ne||ae||se>0)return b.length=0,be=0,ve=0,!1;if(!(e&&(e.pose===`open_palm`||e.openScore>=.56&&e.pose===`neutral`)))return ve=0,t-_e>.08&&(b.length=0,be=0),!1;if(ve+=n,ve<.07)return!1;let r=e.palmX*.45+e.tipX*.55,a=e.palmY*.45+e.tipY*.55;for(b.push({x:r,y:a,t}),_e=t;b.length>0&&t-b[0].t>.26;)b.shift();if(b.length<2)return be=0,!1;let o=b[b.length-1],s=null,c=0,l=0;for(let e=b.length-2;e>=0;e--){let t=b[e];l+=Math.hypot(b[e+1].x-t.x,b[e+1].y-t.y);let n=o.t-t.t;if(n<.028)continue;let r=Math.hypot(o.x-t.x,o.y-t.y),i=r/n,a=r/Math.max(l,1e-4);i>c&&(c=i),r>=.135&&i>=.84&&a>=.7&&(!s||r>s.straight)&&(s={p0:t,p1:o,straight:r,speed:i})}if(be=c,s&&ge<=0){let{p0:e,straight:t,speed:n}=s,r=e=>wl((e-.14)/.72,.05,.95),a=e=>wl(1-(e-.14)/.72,.06,.94),c=r(e.x),l=a(e.y),u=r(o.x),d=a(o.y),f=u-c,ee=d-l,p=Math.hypot(f,ee)||1;return c=wl(c-f/p*.22,.02,.98),l=wl(l-ee/p*.22,.03,.97),u=wl(u+f/p*.22,.02,.98),d=wl(d+ee/p*.22,.03,.97),ye={x0:e.x,y0:e.y,x1:o.x,y1:o.y,ttl:.45},ge=.5,Ee(),i?.({ax:c,ay:l,bx:u,by:d,angle:Math.atan2(d-l,u-c),speed:n,heavy:n>=1.55||t>=.25}),!0}return c>.62}function Re(e,t,n){if(ne||ae||se>0){Se.length=0,Te=0;return}if(!(e&&e.pose===`fist`&&e.openScore<.3)){Te=0,t-we>.08&&(Se.length=0);return}if(Te+=n,Te<.1)return;for(Se.push({span:e.fistSpan,x:e.palmX,y:e.palmY,t}),we=t;Se.length>0&&t-Se[0].t>.28;)Se.shift();if(Ce>0||Se.length<2)return;let r=Se[Se.length-1],i=null;for(let e=Se.length-2;e>=0;e--){let t=Se[e],n=r.t-t.t;if(n<.028)continue;let a=r.span/Math.max(t.span,.05),o=(a-1)/n;a>=1.24&&o>=1.15&&r.span>=.17&&(!i||a>i.ratio)&&(i={ratio:a,rate:o,p1:r})}i&&(x={x:r.x,y:r.y,ttl:.42},Ce=.55,Ee(),a?.({ratio:i.ratio,rate:i.rate,heavy:i.ratio>=1.44||i.rate>=2.2}))}function ze(t){ge=Math.max(0,ge-t),Ce=Math.max(0,Ce-t),xe=Math.max(0,xe-t),se=Math.max(0,se-t),ye&&(ye.ttl=Math.max(0,ye.ttl-t),ye.ttl<=0&&(ye=null)),x&&(x.ttl=Math.max(0,x.ttl-t),x.ttl<=0&&(x=null)),ue&&(ue.ttl=Math.max(0,ue.ttl-t),ue.ttl<=0&&(ue=null)),he&&(he.ttl=Math.max(0,he.ttl-t),he.ttl<=0&&(he=null));let n=`none`;if(te)n=te,Pe([],g);else if(d&&l&&e.readyState>=2){let t=performance.now();if(e.currentTime!==p&&t-ee>=33){let n=Math.min(.1,(t-ee)/1e3||.033);p=e.currentTime,ee=t;try{let n=l.detectForVideo(e,t),r=n?.landmarks??[],i=n?.worldLandmarks??[],a=n?.handedness??n?.handednesses??[];m=r.map((e,t)=>kl(e,i[t],a[t]?.[0]?.categoryName??`Right`,g))}catch{}if(h===`jujutsu`){let e=t*.001,r=!1,i=m[0]??null;m.length>=2&&(i=y&&(ae===`red`||ae===`purple`)?Math.hypot(m[0].palmX-y.x,m[0].palmY-y.y)<=Math.hypot(m[1].palmX-y.x,m[1].palmY-y.y)?m[0]:m[1]:m[0].pose!==`open_palm`&&m[0].pose!==`neutral`?m[0]:m[1]);let a=!1;if(ae===`red`&&i?a=Fe(i,n):ae===`purple`&&i&&(a=Ie(i,n)),!a&&!ae&&!ne){if(m.length===1)r=Le(m[0],e,n),Re(m[0],e,n);else if(m.length>=2){let t=m[0],i=m[1],a=Math.hypot(t.palmX-i.palmX,t.palmY-i.palmY);if(Dl(t)&&Dl(i)||a<.32)Ee();else{let a=t.openScore>=i.openScore?t:i,o=t.openScore<=i.openScore?t:i;r=Le(a,e,n),Re(o,e,n)}}else e-_e>.1&&Ee();r&&(xe=.16)}}}if(h===`ten_shadows`)n=Al(m,g);else if(xe>0||ye&&ye.ttl>.2)n=`open_palm`;else if(m.length===0)n=`none`;else if(m.length===1){let e=m[0].pose;n=e===`shaka`?`two_fists_stagger`:e===`thumbs_up`?`prayer`:e}else{let e=m[0],t=m[1],r=Math.hypot(e.palmX-t.palmX,e.palmY-t.palmY);if(Dl(e)&&Dl(t)){let i=Math.max(e.fistSpan,t.fistSpan)/Math.max(.04,Math.min(e.fistSpan,t.fistSpan)),a=Math.abs((e.lm[0].z??0)-(t.lm[0].z??0)),o=Math.abs(e.palmY-t.palmY),s=Math.abs(e.palmX-t.palmX),c=g===`two_fists_stagger`;n=i>=(c?1.07:1.13)||a>=(c?.025:.038)||o>=(c?.055:.075)&&s<=.44||r<.22?`two_fists_stagger`:`two_fists_flat`}else if(r<.24&&Ol(e)&&Ol(t))n=`prayer`;else{let i=e.pose!==`open_palm`&&e.pose!==`neutral`?e:t;n=i.pose===`shaka`?`two_fists_stagger`:i.pose===`thumbs_up`?r<.34?`neutral`:`prayer`:i.pose}}Pe(m,g)}if(n===g)_=n,v=0;else{let e=n===`open_palm`||n===`none`||n===`neutral`||n===`two_fists_flat`?.07:.15;n===_?(v+=t,v>=e&&(g=n,v=0)):(_=n,v=0)}return g}return{get active(){return d||!!te},get loading(){return f},get pose(){return g},get mode(){return h},start:Me,stop:Ne,update:ze,setMode:De,setLocked:Oe,setCharging:ke,clearMotion:Ee,inject(e){te=e},clearInject(){te=null,g=`none`}}}var Ml=document.getElementById(`gl`),Nl=p(Ml),Q=m(),Pl=document.getElementById(`fps`),Fl=document.getElementById(`combo`),Il=document.getElementById(`city-lbl`),Ll=document.getElementById(`city-pct`),Rl=document.getElementById(`city-fill`),zl=document.getElementById(`dmg-layer`),Bl=document.getElementById(`manga-box`),Vl=document.getElementById(`manga-title`),Hl=document.getElementById(`manga-sub`),Ul=document.getElementById(`status`),Wl=document.getElementById(`charge-wrap`),Gl=document.getElementById(`charge-lbl`),Kl=document.getElementById(`charge-fill`),ql=document.getElementById(`mode-jujutsu`),Jl=document.getElementById(`mode-shadows`),Yl=document.getElementById(`dock`),Xl=document.getElementById(`cam-btn`),Zl=document.getElementById(`snd-btn`),Ql=document.getElementById(`dbg-btn`),$l=document.getElementById(`rst-btn`),eu=document.getElementById(`cam-pip`),tu=document.getElementById(`cam-video`),nu=document.getElementById(`cam-ov`),ru=document.getElementById(`cam-pose`),iu={black_flash:1,red:2,purple:3,blood:4,dismantle:5,void:6,mahoraga:7,divine_dogs:8,nue:9,max_elephant:10,toad:11,great_serpent:12,rabbit_escape:13,piercing_ox:14,round_deer:15},au={black_flash:1.05,red:1.25,purple:1.75,blood:1.2,dismantle:1.08,void:1.35,mahoraga:1.45,divine_dogs:1.25,nue:1.35,max_elephant:1.45,toad:1.25,great_serpent:1.4,rabbit_escape:1.35,piercing_ox:1.25,round_deer:1.45},ou={black_flash:{rgb:[1,.12,.24],jp:`黒閃 ―― 空間の歪み`,sub:`BLACK FLASH`,dmg:1180,hitLbl:`黒閃!!`,impact:!0,speed:1,crater:[0,4,-24,4.5]},red:{rgb:[1,.2,.14],jp:`術式反転「赫」`,sub:`REVERSAL RED`,dmg:1350,hitLbl:`術式反転「赫」!!`,impact:!1,speed:.85,crater:[10,8,-28,5]},purple:{rgb:[.76,.28,1],jp:`虚式「茈」`,sub:`HOLLOW PURPLE`,dmg:2400,hitLbl:`虚式「茈」!!`,impact:!0,speed:1,crater:[-2,7,-34,7.2]},blood:{rgb:[.95,.08,.18],jp:`赤血操術「穿血」`,sub:`PIERCING BLOOD`,dmg:1050,hitLbl:`穿血!!`,impact:!1,speed:.78,crater:null},dismantle:{rgb:[.96,.86,.6],jp:`解 ―― 世界を断つ斬撃`,sub:`WORLD CLEAVE`,dmg:1420,hitLbl:`解・空間両断!!`,impact:!0,speed:.95,crater:null},void:{rgb:[.38,.78,1],jp:`領域展開「無量空処」`,sub:`UNLIMITED VOID`,dmg:800,hitLbl:`無量空処・情報過多!`,impact:!1,speed:.65,crater:null},mahoraga:{rgb:[1,.78,.26],jp:`布瑠部由良由良・魔虚羅`,sub:`MAHORAGA`,dmg:1580,hitLbl:`退魔の剣!!`,impact:!0,speed:.9,crater:[-12,9,-28,4.8]},divine_dogs:{rgb:[.85,.92,1],jp:`十種影法術 ―― 玉犬・渾`,sub:`DIVINE DOGS`,dmg:980,hitLbl:`玉犬・渾!!`,impact:!1,speed:.75,crater:null},nue:{rgb:[1,.62,.2],jp:`十種影法術 ―― 鵺`,sub:`NUE THUNDER`,dmg:1120,hitLbl:`鵺・雷撃!!`,impact:!1,speed:.85,crater:null},max_elephant:{rgb:[.24,.78,1],jp:`十種影法術 ―― 満象`,sub:`MAX ELEPHANT`,dmg:1080,hitLbl:`満象・奔流!!`,impact:!1,speed:.72,crater:null},toad:{rgb:[.32,.86,.28],jp:`十種影法術 ―― 蝦蟇`,sub:`TOAD LASH`,dmg:860,hitLbl:`蝦蟇・舌縛打!!`,impact:!1,speed:.55,crater:null},great_serpent:{rgb:[.28,.78,.56],jp:`十種影法術 ―― 大蛇`,sub:`GREAT SERPENT`,dmg:1040,hitLbl:`大蛇・咬砕!!`,impact:!1,speed:.72,crater:null},rabbit_escape:{rgb:[.98,.96,.92],jp:`十種影法術 ―― 脱兎`,sub:`RABBIT ESCAPE`,dmg:820,hitLbl:`脱兎・乱舞!`,impact:!1,speed:.5,crater:null},piercing_ox:{rgb:[1,.45,.16],jp:`十種影法術 ―― 貫牛`,sub:`PIERCING OX`,dmg:1280,hitLbl:`貫牛・猛突進!!`,impact:!0,speed:.98,crater:[14,6,-24,5.2]},round_deer:{rgb:[.36,.98,.74],jp:`十種影法術 ―― 円鹿`,sub:`ROUND DEER`,dmg:960,hitLbl:`円鹿・反転浄化!!`,impact:!1,speed:.48,crater:null}},su=[`🖋 マンガ`,`✏️ 線画のみ`,`🧭 法線`,`🏙 ID色分け`,`📏 深度/トーン`],cu=1e4,lu=cu,uu=0,du=0,fu=0,pu=0,mu=0,hu=0,gu=`jujutsu`,_u=0,vu=new Map,yu=Object.fromEntries(Object.keys(au).map(e=>[e,0])),bu={id:null,rem:0},$={id:null,pose:null,t:0,max:1,grace:0},xu={pose:null,t:0},Su=null,Cu=0,wu=0,Tu=0,Eu=0,Du=0,Ou=0,ku=new Float32Array([1,0,0,0]),Au=new Float32Array(24),ju=0,Mu=new Float32Array([.45,.85,.25,11.5]),Nu=new Float32Array([0,0,.45,0]),Pu=new Float32Array(4),Fu=new Float32Array(4),Iu=new Float32Array([1,.15,.28]),Lu=new Float32Array(4),Ru=new Float32Array(4),zu=null,Bu=0,Vu=0,Hu=1,Uu=!1,Wu=0,Gu=0,Ku=0,qu=0,Ju=0,Yu=0,Xu=0,Zu=0,Qu=0,$u=0;function ed(e,t=!1,n=2.6){Ul.textContent=e,Ul.classList.toggle(`err`,t),Ul.classList.remove(`hidden`),Eu=n}function td(e,t){Vl.textContent=e,Hl.textContent=t,Bl.classList.remove(`flash`),Bl.offsetWidth,Bl.classList.add(`flash`)}function nd(){let e=Math.max(0,Math.min(100,lu/cu*100));Ll.textContent=`${Math.max(0,Math.round(lu)).toLocaleString()} / ${cu.toLocaleString()}`,Rl.style.width=`${e.toFixed(1)}%`,Il.textContent=lu<=0?`特級呪霊・祓除完了（撃破 ${uu}）`:Yu>0?`無量空処 展開中（ダメ2倍）`:Xu>0?`魔虚羅 顕現中 ── 特級呪霊`:`特級呪霊・両面呪骸`}function rd(e,t,n=`#f7f6f0`){let r=document.createElement(`div`);r.className=`dmg-pop`,r.style.left=`${46+(Math.random()-.5)*14}%`,r.style.top=`${34+(Math.random()-.5)*10}%`,r.style.color=n,r.innerHTML=`<span class="dlbl">${e}</span>${t.toLocaleString()}`,zl.appendChild(r),setTimeout(()=>r.remove(),980)}function id(e,t,n,r=!1){if(lu<=0)return;let i=Math.round(e*(Yu>0?2:1));lu=Math.max(0,lu-i),fu=1,mu=(Math.random()<.5?-1:1)*(r?5.6:3.6),Du+=1,Ou=3.2,Fl.innerHTML=`${Du}<small>HIT</small>`,Fl.classList.remove(`hidden`),Fl.classList.remove(`pop`),Fl.offsetWidth,Fl.classList.add(`pop`),rd(t,i,n),lu<=0&&(uu+=1,du=2.6,Q.golemShatter?.(),td(`特級呪霊 ―― 祓除完了`,`EXORCISED × ${uu}`),ed(`特級呪霊を祓除！（撃破数 ${uu}）まもなく再顕現...`,!1,2.5)),nd()}function ad(e,t,n,r){let i=ju%6*4;Au[i]=e+(Math.random()-.5)*3,Au[i+1]=Math.max(2.5,t+(Math.random()-.5)*2),Au[i+2]=n+(Math.random()-.5)*3,Au[i+3]=r,ju+=1}function od(){return bu.rem>0}function sd(){let e=od();for(let[t,n]of vu)n.classList.toggle(`casting`,e&&bu.id===t),n.classList.toggle(`locked`,e&&bu.id!==t)}function cd(e){let t=bl[e];bu.id=e,bu.rem=au[e]??1.2,yu[e]=(au[e]??1.2)+.15,$={id:null,pose:null,t:0,max:1,grace:0},xu={pose:null,t:0},Cu=0,wu=0,$u=0,Wl.classList.add(`hidden`),hd.setCharging(null,!1),hd.setLocked(!0,t?.name??e,t?.colour??`#ff2448`),sd()}function ld(){bu.id=null,bu.rem=0,hd.setLocked(!1),sd()}function ud(){Yl.innerHTML=``,vu=new Map;let e=gu===`ten_shadows`?vl:_l;for(let t of e){let e=document.createElement(`button`);e.className=`card`,e.dataset.id=t.id,e.style.setProperty(`--c`,t.colour),e.title=t.desc,e.innerHTML=`<span class="k">${t.key}</span><span class="emo">${t.emoji}</span><span class="nm">${t.name}</span><span class="sg">${t.sign}</span>`,e.addEventListener(`click`,()=>pd(t.id)),Yl.appendChild(e),vu.set(t.id,e)}}function dd(e){gu=e===`ten_shadows`?`ten_shadows`:`jujutsu`,ql.classList.toggle(`on`,gu===`jujutsu`),ql.setAttribute(`aria-selected`,String(gu===`jujutsu`)),Jl.classList.toggle(`on`,gu===`ten_shadows`),Jl.setAttribute(`aria-selected`,String(gu===`ten_shadows`)),$={id:null,pose:null,t:0,max:1,grace:0},xu={pose:null,t:0},Wl.classList.add(`hidden`),hd.setCharging(null,!1),hd.setMode(gu),ud(),sd(),od()||td(gu===`ten_shadows`?`十種影法術 ―― 影の調伏`:`人外魔境・新宿決戦`,gu===`ten_shadows`?`TEN SHADOWS · 9 SHIKIGAMI`:`SHINJUKU SHOWDOWN`),ed(gu===`ten_shadows`?`🌑 十種影法術モード（3D式神 9体 / キー 1〜9）`:`⚔️ 呪術バトルモード（7技 / キー 1〜7）`,!1,2.2)}function fd(e){Q.wake?.(),e===`black_flash`?Q.blackFlash?.():e===`red`?Q.redFire?.():e===`purple`?Q.purpleFire?.():e===`blood`?Q.bloodFire?.():e===`dismantle`?Q.dismantle?.():e===`void`?Q.voidOpen?.():e===`mahoraga`?Q.mahoragaSummon?.():e===`divine_dogs`?Q.divineDogs?.():e===`nue`?Q.nue?.():e===`max_elephant`?Q.maxElephant?.():e===`toad`?Q.toad?.():e===`great_serpent`?Q.greatSerpent?.():e===`rabbit_escape`?Q.rabbitEscape?.():e===`piercing_ox`?Q.piercingOx?.():e===`round_deer`&&Q.roundDeer?.()}function pd(e,t={}){let n=bl[e],r=ou[e];if(!n||!r||od())return!1;if(cd(e),zu=e,Bu=iu[e]??0,Vu=0,Hu=au[e]??1.25,Uu=!1,Iu[0]=r.rgb[0],Iu[1]=r.rgb[1],Iu[2]=r.rgb[2],fd(e),td(r.jp,r.sub),qu=Math.max(qu,r.speed),Ju=Math.max(Ju,r.impact?.92:.42),Wu=Math.max(Wu,r.impact?.95:.48),Gu=Math.max(Gu,r.impact?.12:.05),e===`dismantle`){let e=Number.isFinite(t.angle)?t.angle:(Math.random()-.5)*.85;Nu[2]=e;let n=-Math.sin(e)*.72,r=Math.cos(e)*.72,i=.25,a=1/Math.hypot(n,r,i);Mu[0]=n*a,Mu[1]=r*a,Mu[2]=i*a,Mu[3]=14*Mu[1]+-32*Mu[2],Zu=Math.min(4.2,Zu+1.5),Qu=1}else e===`void`?Yu=7.5:e===`mahoraga`&&(Xu=12);return nd(),!0}function md(){lu=cu,du=0,hu=0,pu=0,mu=0,fu=0,Au.fill(0),ju=0,Zu=0,Nu[0]=0,Nu[1]=0,Qu=0,Yu=0,Xu=0,Du=0,Fl.classList.add(`hidden`),zu=null,Bu=0,ld(),nd(),td(`人外魔境・新宿決戦`,`SHINJUKU SHOWDOWN`),ed(`特級呪霊が復活し、新宿の街並みを修復しました`,!1,1.8)}var hd=jl({video:tu,canvas:nu,badgeEl:ru,onStatus:(e,t)=>ed(e,t),onSlash:e=>{gu!==`jujutsu`||od()||$.id||pd(`dismantle`,{angle:e.angle,heavy:e.heavy})},onPunch:e=>{gu!==`jujutsu`||od()||$.id||pd(`black_flash`,{heavy:e.heavy})},onRedFire:()=>{gu!==`jujutsu`||od()||$.id!==`red`||(Su=`point_up`,pd(`red`))},onPurpleFlick:()=>{gu!==`jujutsu`||od()||$.id!==`purple`||(Su=`flick_prep`,pd(`purple`))}});function gd(e,t){for(let t in yu)yu[t]=Math.max(0,yu[t]-e);if(bu.rem>0){bu.rem=Math.max(0,bu.rem-e),bu.rem<=0&&ld();return}if(Su){if(t!==Su)Su=null;else return}let n=xl[t]??null;for(let[e,t]of vu)t.classList.toggle(`ready`,!!(n&&n.id===e));if(gu===`ten_shadows`){let r=n&&vl.some(e=>e.id===n.id)?n:null;if(r&&yu[r.id]<=0){xu.pose!==t&&(xu={pose:t,t:0}),xu.t+=e;let n=r.id===`mahoraga`?.44:.36,i=Math.min(1,xu.t/n);$u=i;let a=ou[r.id];a&&(Iu[0]=a.rgb[0],Iu[1]=a.rgb[1],Iu[2]=a.rgb[2]),Wl.classList.remove(`hidden`),Kl.style.width=`${(i*100).toFixed(0)}%`,Kl.style.background=r.colour,Gl.textContent=`${r.emoji} 十種影法術「${r.name}」召喚中...`,xu.t>=n&&(Su=t,xu={pose:null,t:0},Wl.classList.add(`hidden`),pd(r.id))}else xu.pose&&(xu={pose:null,t:0},$u=0,Wl.classList.add(`hidden`));return}let r={point_up:{id:`red`,max:.65,manualFire:!0,label:`術式反転「赫」準備中（指を上）...`,readyLabel:`☝️ 赫 準備OK！指を前に差し出して発射！`,colour:`#ff3b30`,pitch:360},flick_prep:{id:`purple`,max:.85,manualFire:!0,label:`虚式「茈」デコピン用意（蒼＋赫 融合）...`,readyLabel:`👌 茈 準備OK！デコピンで弾いて発射！`,colour:`#b855ff`,pitch:280},prayer:{id:`blood`,max:.65,manualFire:!1,label:`赤血操術「百斂」圧縮中...`,readyLabel:`赤血操術「穿血」発射！`,colour:`#e60a28`,pitch:480}},i=r[t];if($.id){let n=r[$.pose];if(t===$.pose){$.grace=0,$.t=Math.min($.max,$.t+e);let t=Math.min(1,$.t/$.max),r=t>=.42;$u=t;let i=ou[n.id];i&&(Iu[0]=i.rgb[0],Iu[1]=i.rgb[1],Iu[2]=i.rgb[2]),hd.setCharging(n.id,r),Wl.classList.remove(`hidden`),Kl.style.width=`${(t*100).toFixed(0)}%`,Kl.style.background=n.colour,Gl.textContent=r&&n.manualFire?n.readyLabel:n.label,Tu+=e,Tu>=(t>=1?.32:.16)&&(Tu=0,Q.chargeTick?.(n.pitch+t*260)),!n.manualFire&&t>=1&&(Su=$.pose,pd($.id));return}if(!n.manualFire&&t===`open_palm`&&$.t/$.max>=.45){pd($.id);return}$.grace+=e,$.grace>=(n.manualFire?.34:.18)&&($={id:null,pose:null,t:0,max:1,grace:0},$u=0,Wl.classList.add(`hidden`),hd.setCharging(null,!1))}else if(i&&yu[i.id]<=0)$={id:i.id,pose:t,t:0,max:i.max,grace:0},Tu=0,hd.setCharging(i.id,!1);else{if(t===`cross_void`&&yu.void<=0){if(Cu+=e,Cu>=.38){Su=`cross_void`,pd(`void`);return}}else Cu=0;if(t===`two_fists_stagger`&&yu.mahoraga<=0){wu+=e;let t=Math.min(1,wu/.42);if($u=t,Iu[0]=1,Iu[1]=.78,Iu[2]=.26,hd.setCharging(`mahoraga`,t>=.5),Wl.classList.remove(`hidden`),Kl.style.width=`${(t*100).toFixed(0)}%`,Kl.style.background=`#ffd268`,Gl.textContent=`👊👊 布瑠部由良由良（前後拳構え）...`,wu>=.42){Su=`two_fists_stagger`,pd(`mahoraga`);return}}else wu>0&&(wu=0,$u=0,$.id||(Wl.classList.add(`hidden`),hd.setCharging(null,!1)))}}ql.addEventListener(`click`,()=>dd(`jujutsu`)),Jl.addEventListener(`click`,()=>dd(`ten_shadows`)),Xl.addEventListener(`click`,async()=>{Q.wake?.(),hd.active?(hd.stop(),Xl.classList.remove(`on`),Xl.innerHTML=`<span class="dot"></span>カメラ手印: OFF`,eu.classList.add(`hidden`),Wl.classList.add(`hidden`),$u=0):(Xl.innerHTML=`<span class="dot"></span>起動中...`,await hd.start()?(Xl.classList.add(`on`),Xl.innerHTML=`<span class="dot"></span>カメラ手印: ON`,eu.classList.remove(`hidden`)):Xl.innerHTML=`<span class="dot"></span>カメラ手印: OFF`)}),Zl.addEventListener(`click`,()=>{Q.muted=!Q.muted,Zl.textContent=Q.muted?`🔇 音OFF`:`🔊 音ON`}),Ql.addEventListener(`click`,()=>{_u=(_u+1)%su.length,Ql.textContent=su[_u],ed(`DEBUG_MODE = ${_u} (${su[_u]})`,!1,1.6)}),$l.addEventListener(`click`,md),window.addEventListener(`keydown`,e=>{if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;if(Q.wake?.(),e.code===`Tab`){e.preventDefault(),dd(gu===`jujutsu`?`ten_shadows`:`jujutsu`);return}if(e.code===`KeyD`){_u=(_u+1)%su.length,Ql.textContent=su[_u],ed(`DEBUG_MODE = ${_u} (${su[_u]})`,!1,1.6);return}if(e.code===`KeyR`){md();return}if(e.code===`KeyM`){Zl.click();return}let t=[`Digit1`,`Digit2`,`Digit3`,`Digit4`,`Digit5`,`Digit6`,`Digit7`,`Digit8`,`Digit9`].indexOf(e.code),n=gu===`ten_shadows`?vl:_l;t>=0&&t<n.length&&pd(n[t].id)});var _d=null;Ml.addEventListener(`pointerdown`,e=>{e.button!==0||od()||(Q.wake?.(),_d={x:e.clientX,y:e.clientY,t:performance.now()})}),window.addEventListener(`pointerup`,e=>{if(!_d)return;let t=e.clientX-_d.x,n=e.clientY-_d.y,r=performance.now()-_d.t;_d=null,!od()&&Math.hypot(t,n)>65&&r<550&&pd(`dismantle`,{angle:Math.atan2(-n,t)})}),ud(),nd();var vd=performance.now(),yd=0,bd=0,xd=0;function Sd(e){requestAnimationFrame(Sd);let t=Math.min(.05,Math.max(.001,(e-vd)*.001));if(vd=e,yd+=t,bd+=t,xd+=1,bd>=.45&&(Pl.textContent=`${Math.round(xd/bd)} FPS · GLSL`,bd=0,xd=0),Eu>0&&(Eu-=t,Eu<=0&&Ul.classList.add(`hidden`)),Ou>0&&(Ou-=t,Ou<=0&&(Du=0,Fl.classList.add(`hidden`))),fu=Math.max(0,fu-t*3.8),mu+=(-pu*42-mu*9.5)*t,pu=Math.max(-1.2,Math.min(1.2,pu+mu*t)),lu<=0?(hu=Math.min(1,hu+t*2.2),du-=t,du<=0&&(lu=cu,hu=0,nd(),ed(`特級呪霊が再び顕現した！`,!1,1.8))):hu=Math.max(0,hu-t*3),ku[0]=lu/cu,ku[1]=fu,ku[2]=pu,ku[3]=hu,gd(t,hd.update(t)),zu){Vu+=t;let e=Math.min(1,Vu/Math.max(.2,Hu)),n=Math.sin(e*Math.PI),r=ou[zu],i=bl[zu];!Uu&&e>=.34&&(Uu=!0,r.impact&&(Ku=.11),r.crater&&ad(r.crater[0],r.crater[1],r.crater[2],r.crater[3]),id(r.dmg,r.hitLbl,i?.colour||`#f7f6f0`,r.impact)),Fu[0]=e,Fu[1]=Vu,Fu[2]=n,Vu>=Hu&&(zu=null,Bu=0,Fu[0]=0,Fu[2]=0)}Fu[3]=$u,Yu>0&&(Yu=Math.max(0,Yu-t)),Xu>0&&(Xu=Math.max(0,Xu-t)),Lu[0]+=(+(Yu>0)-Lu[0])*Math.min(1,t*4.5),Lu[1]+=(+(Xu>0)-Lu[1])*Math.min(1,t*3.8),Lu[2]+=t*(Xu>0?.9:0),Ku>0&&(Ku=Math.max(0,Ku-t)),Lu[3]=Ku>0?Math.min(1,Ku/.09):0,Nu[0]+=(Zu-Nu[0])*Math.min(1,t*5.2),Qu=Math.max(0,Qu-t*1.15),Nu[1]=Qu,Nu[3]=Bu===5?Fu[0]:0,Wu=Math.max(0,Wu-t*3.4),Gu=Math.max(0,Gu-t*.48),Pu[0]=(Math.random()-.5)*Wu*.65,Pu[1]=(Math.random()-.5)*Wu*.45,Pu[2]=-Gu*3.5,Pu[3]=Gu,qu=Math.max(0,qu-t*1.35),Ju=Math.max(0,Ju-t*2),Ru[0]=qu,Ru[1]=0,Ru[2]=.04,Ru[3]=Ju,Nl.render({time:yd,debugMode:_u,camOffset:Pu,bossState:ku,craters:Au,slashPlane:Mu,slashState:Nu,activeSkill:Bu,skillPhase:Fu,skillColor:Iu,persistent:Lu,speedlines:Ru})}requestAnimationFrame(Sd),window.shinjuku={trigger:pd,setArenaMode:dd,setDebugMode:e=>{_u=((e|0)%5+5)%5,Ql.textContent=su[_u]},resetArena:md,getState:()=>({arenaMode:gu,debugMode:_u,bossHp:lu,bossKills:uu,hitCount:Du,curSkillId:zu,locked:od(),voidActive:Yu>0,mahoragaActive:Xu>0})};