#version 300 es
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
