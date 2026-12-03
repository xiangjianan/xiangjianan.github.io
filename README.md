**English** | [简体中文](README.zh-CN.md)

# xiangjianan.github.io

Personal spatial homepage for **xiangjianan** — built around a real-time WebGL2 **3D Gaussian Splatting** radiance field with scene-reactive mineral color harmonies and editorial prose ([live site](https://xiangjianan.github.io/)).

## Highlights

- **Real-time WebGL2 3D Gaussian Splatting** ([src/webgl/gaussianSplatEngine.js](src/webgl/gaussianSplatEngine.js)): depth-sorted anisotropic elliptical Gaussians with optical depth of field, view-dependent iridescent sheen, drag-to-orbit inertia, and seamless morphing across 5 sculptural formations (`Field`, `Desk`, `Loom`, `Inquiry`, `Play`).
- **Organically integrated narrative**: works (`minidesk`, `loom`, `jindou-blog`, `finger`, `fm`, `time-traveler`, `taptap`, daily tools & games) are woven directly into flowing chapters instead of a conventional portfolio grid, backed by a slide-over complete `Index (30)` drawer.
- **Bilingual EN / 中文** with instant toggle and persistence ([src/data/locale.js](src/data/locale.js)).

## Local Development

```bash
npm install
npm run dev       # http://localhost:5173
npm run test      # Vitest component tests
npm run build     # Production build -> dist/
npm run preview   # Preview built output
```

## License

MIT
