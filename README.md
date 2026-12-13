**English** | [简体中文](README.zh-CN.md)

# xiangjianan.github.io

[xiangjianan’s personal site](https://xiangjianan.github.io/) brings together everyday tools, AI conversations, writing and interactive experiments.

## Highlights

- **Five chapters** with direct links from the bottom navigation to Intro, Mini Desk, Loom, Writing and Play.
- **Interactive 3D illustrations** rendered by a [WebGL2 Gaussian splatting engine](src/webgl/gaussianSplatEngine.js). Scroll to morph between forms on both desktop and mobile. On phones the animation fills the background behind the scrolling text. Drag to rotate or pause the motion. Animation starts paused when reduced motion is enabled.
- **Searchable project index** with 30 entries, category filters and bilingual search across names and descriptions. The data ships with the site and requires no runtime GitHub API calls.
- **English and Chinese** with saved language preferences and reading position preserved when switching languages.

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
