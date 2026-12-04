# 人外魔境・新宿決戦 GLSL — Jujutsu Shinjuku GLSL

> ### ▶ [ブラウザで今すぐ遊ぶ / Play Live (GitHub Pages)](https://teidd.github.io/jujutsu-shinjuku-glsl/)
> *クリックするだけでブラウザ（WebGL2 + カメラ手印 / キーボード `1〜9`・`Tab`・`D`・`R`）でそのまま遊べます！*

Zero-Three.js, pure **WebGL2 / GLSL ES 3.00** raymarched manga-style Nishi-Shinjuku street duel controlled by **30 Hz MediaPipe 3D Hand Landmarks** (`worldLandmarks` + `handedness`) or keyboard / mouse.

- **Pure Procedural GLSL ES 3.00 (2-Stage Ping-Pong MRT)**: Zero meshes, zero external textures, zero Three.js.
- **Manga Shinjuku Street Battleground**: B&W G-Pen ink contours, 45° Ben-Day halftone screentone, Shinjuku Park Tower (3-tier pyramid crowns), Tokyo Metropolitan Government Building twin spires, Shuto Expressway overpass, 2D Grid DDA skyscrapers, live 3D blast craters & spatial cleave shear.
- **3D Raymarched Opponent**: Four-armed Cursed Boss (`特級呪霊・両面呪骸`) with HP (`10,000`), spring knockback recoil, hit flashes, battle damage fissures, and respawn.
- **Two Collision-Free Modes (`Tab` or UI toggle)** with strict 1-skill-at-a-time lock:
  - **⚔️ 呪術バトル (7 Moves, keys `1`–`7`)**: 黒閃 (`✊` punch forward), 術式反転「赫」 (`☝️` up prep → forward thrust), 虚式「茈」 (`👌` dekopin prep → flick), 赤血操術「穿血」 (`🙏` prayer / `👍`), 解・空間斬撃 (`✋` fast swipe or pointer drag), 領域展開「無量空処」 (`🤞`/`✌️`), 布瑠部由良由良・魔虚羅 (`👊👊` staggered fists).
  - **🌑 十種影法術 (9 Sculpted 3D SDF Shikigami, keys `1`–`9`)**: 玉犬・渾 (twin black/white wolves), 鵺 (rust-orange wings + white skull mask + lightning), 満象 (slate elephant + water deluge), 蝦蟇 (emerald toad + horizontal-pupil white eyes + white wings + tongue lash), 大蛇 (white viper head w/ black forehead crest + dark-green striped coils), 脱兎 (12 hopping 3D white rabbits), 貫牛 (jet-black bull + white forehead talisman + horns), 円鹿 (towering white 4-eyed stag + palmate antlers + RCT waves), 魔虚羅 (full-body white winged general + Sword of Extermination + rotating 8-spoked golden Dharma Wheel).
- **Shader Debug Modes (`D` key)**: `0` Manga Beauty / `1` G-Pen Lineart Only / `2` World Normals / `3` Object & Parcel IDs / `4` Depth & Tone.

## Local Development

```bash
npm install
npm run dev
```

Or build & serve statically:

```bash
npm run build
node serve.mjs dist 5560
```

## Credits & License

- Released under the [MIT License](LICENSE).
- Procedural GLSL architecture, PCG hashes, box-filtered `facadeWindowMask`, and AgX tonemapping follow the MIT-licensed techniques from [`gokayfem/shader-skills`](https://github.com/gokayfem/shader-skills) and [`gokayfem/glsl-studies`](https://github.com/gokayfem/glsl-studies).
- Hand landmark tracking powered by [`@mediapipe/tasks-vision`](https://www.npmjs.com/package/@mediapipe/tasks-vision).
