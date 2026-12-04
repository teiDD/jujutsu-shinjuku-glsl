// ============================================================================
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
