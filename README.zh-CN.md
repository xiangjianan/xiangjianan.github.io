[English](README.md) | **简体中文**

# xiangjianan.github.io

**xiangjianan** 的个人空间主页 — 以实时 WebGL2 **3D 高斯泼溅（3D Gaussian Splatting）**光学场为核心视觉语言，配合随章节流转的矿物光学色彩与编排式叙事（[线上访问](https://xiangjianan.github.io/)）。

## 特点

- **实时 WebGL2 3D 高斯泼溅引擎**（[src/webgl/gaussianSplatEngine.js](src/webgl/gaussianSplatEngine.js)）：各向异性椭圆 3D 高斯、逐帧深度桶排序、物理景深（DoF）与视角相关光学微光，支持鼠标拖拽旋转与 5 种三维空间形态之间的平滑流转（`场域`、`器物`、`对话`、`思考`、`实验`）。
- **无违和感的有机融入**：摒弃传统的作品展示墙，将 `minidesk`（Web & App Store）、`loom`（Web & 原生 iOS）、`jindou-blog`、`finger`、`fm`、`time-traveler` 等作品作为个人叙事中的真实器物自然嵌入；完整 30 项作品收进顶栏与文末的抽屉式 `目录`。
- **响应式双语支持**：自动识别语言并支持顶栏一键切换 `EN / 中文`（[src/data/locale.js](src/data/locale.js)）。

## 本地开发

```bash
npm install
npm run dev       # http://localhost:5173
npm run test      # 组件测试
npm run build     # 生产构建 -> dist/
npm run preview   # 预览构建产物
```

## License

MIT
