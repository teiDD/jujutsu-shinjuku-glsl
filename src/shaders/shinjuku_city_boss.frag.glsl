#version 300 es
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
