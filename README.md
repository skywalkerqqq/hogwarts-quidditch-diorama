# 🏰 Hogwarts Quidditch · Pixel Diorama

[简体中文](README.zh-CN.md) · **English**

![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)
![Engine: Three.js](https://img.shields.io/badge/Engine-Three.js-blue.svg)
![Build: Node.js](https://img.shields.io/badge/Build-Node.js-green.svg)
![Runtime: Single HTML file](https://img.shields.io/badge/Runtime-Single%20HTML%20file-orange.svg)
![Stars](https://img.shields.io/github/stars/skywalkerqqq/hogwarts-quidditch-diorama?style=flat)
![Last commit](https://img.shields.io/github/last-commit/skywalkerqqq/hogwarts-quidditch-diorama?style=flat)

> ✨ A self-contained, animated pixel-art 3D diorama of a Hogwarts Quidditch match — open one HTML file and it runs.

## ✨ What it does

- 🏟️ An orthographic isometric scene of the Quidditch pitch: oval field, tiered stands, four house goals, banners and house crests.
- 🧙 Riders from all four houses circle the pitch on seeded flight paths, with fluttering capes and scarves, plus a golden-snitch chase.
- 🏰 A Hogwarts castle with towers and lit windows, hills, trees, birds and wind-animated cloths surround the field.
- 🎨 Every texture is drawn procedurally on Canvas 2D at runtime; the scene uses no image, model or audio files.
- 🖥️ A 480×300 canvas is integer-scaled with pixelated filtering, rendered through a render-target post pass.
- 🎲 A seeded `mulberry32` generator keeps the layout deterministic on every load.
- 📄 `quidditch.html` is the finished, fully self-contained artifact: Three.js and the app script are inlined, so it works from `file://` with no server.

## 📁 Project structure

| Path | Purpose |
| --- | --- |
| `quidditch.html` | Finished single-file diorama — the playable artifact |
| `work/template.html` | HTML/CSS shell with `/*__THREE__*/` and `/*__APP__*/` placeholders |
| `work/app.js` | Scene construction, animation loop and display scaling |
| `work/three.min.js` | Vendored Three.js (MIT, © 2010–2023 Three.js Authors) |
| `work/build.js` | Node script that inlines the library and app into `quidditch.html` |

## ▶️ Use and rebuild

Open `quidditch.html` directly in any modern browser — no install, no server.

To rebuild it from source:

```bash
node work/build.js
# rewrites ../quidditch.html from work/template.html + three.min.js + app.js
```

Only Node.js is required; there are no npm dependencies.

## 🎨 Source of the reproduced content

This project is a recreation / implementation based on the public notes below:

- **Tato 灵感发芽站｜AI 实战与项目笔记** (Tato Inspiration Station · AI practice and project notes), by 土豆 (Tato) — <https://pcnnazt82xpf.feishu.cn/wiki/Dms2w3aiViqqKgkD7uwco8Nbndf>
- The source document is credited as the inspiration and reference for this work. No affiliation or endorsement by the author, or by the owners of the Harry Potter / Hogwarts marks, is implied.

## 👤 Author

skywalkerqqq

## 📄 License

MIT © skywalkerqqq. See [LICENSE](LICENSE). The vendored Three.js code keeps its own MIT notice in `quidditch.html` and `work/three.min.js`.
