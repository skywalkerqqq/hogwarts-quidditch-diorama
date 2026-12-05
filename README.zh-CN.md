# 🏰 霍格沃茨魁地奇 · 像素立体景

**简体中文** · [English](README.md)

![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)
![Engine: Three.js](https://img.shields.io/badge/Engine-Three.js-blue.svg)
![Build: Node.js](https://img.shields.io/badge/Build-Node.js-green.svg)
![Runtime: Single HTML file](https://img.shields.io/badge/Runtime-Single%20HTML%20file-orange.svg)
![Stars](https://img.shields.io/github/stars/skywalkerqqq/hogwarts-quidditch-diorama?style=flat)
![Last commit](https://img.shields.io/github/last-commit/skywalkerqqq/hogwarts-quidditch-diorama?style=flat)

> ✨ 一个可独立运行的动态像素风 3D 立体景，呈现霍格沃茨魁地奇球场，打开一个 HTML 文件即可观看。

## ✨ 项目内容

- 🏟️ 正交等距视角的魁地奇球场：椭圆场地、阶梯看台、四座学院球门、旗帜与学院徽章。
- 🧙 四学院骑手沿固定种子的飞行轨迹绕场飞行，披风与围巾随风摆动，并有金色飞贼追逐。
- 🏰 球场周围是带亮窗的霍格沃茨塔楼、山丘、树木、飞鸟与随风起伏的布幔。
- 🎨 所有贴图在运行时用 Canvas 2D 程序化绘制，不使用图片、模型或音频文件。
- 🖥️ 480×300 画布按整数倍放大并采用像素化过滤，通过渲染目标后处理输出。
- 🎲 使用 `mulberry32` 种子随机数，保证每次打开布局一致。
- 📄 `quidditch.html` 是最终成品：Three.js 与业务脚本均已内联，可直接用 `file://` 打开，无需服务器。

## 📁 目录结构

| 路径 | 用途 |
| --- | --- |
| `quidditch.html` | 最终单文件立体景，可直接打开观看 |
| `work/template.html` | HTML/CSS 外壳，含 `/*__THREE__*/` 与 `/*__APP__*/` 占位符 |
| `work/app.js` | 场景搭建、动画循环与显示缩放 |
| `work/three.min.js` | 内置 Three.js（MIT，© 2010–2023 Three.js Authors） |
| `work/build.js` | Node 脚本，把库与业务脚本内联进 `quidditch.html` |

## ▶️ 使用与重建

直接用现代浏览器打开 `quidditch.html` 即可，无需安装或启动服务。

从源码重建：

```bash
node work/build.js
# 依据 work/template.html + three.min.js + app.js 重新生成 ../quidditch.html
```

仅需要 Node.js，没有 npm 依赖。

## 🎨 复刻内容出处

本项目是基于以下公开笔记复刻实现的内容：

- **Tato 灵感发芽站｜AI 实战与项目笔记**，作者：土豆（Tato）— <https://pcnnazt82xpf.feishu.cn/wiki/Dms2w3aiViqqKgkD7uwco8Nbndf>
- 该文档作为本作品的灵感与参考来源予以署名，不代表原作者、或哈利波特 / 霍格沃茨相关权利方与本仓库存在关联或背书。

## 👤 作者

skywalkerqqq

## 📄 许可

MIT © skywalkerqqq，详见 [LICENSE](LICENSE)。内置的 Three.js 代码保留其原有 MIT 声明，见 `quidditch.html` 与 `work/three.min.js`。
