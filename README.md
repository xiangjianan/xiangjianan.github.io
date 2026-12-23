**English** | [简体中文](README.zh-CN.md)

# xiangjianan.github.io

[xiangjianan’s personal site](https://xiangjianan.github.io/) brings together everyday tools, AI conversations, writing and interactive experiments.

## Highlights

- **Museum of Curiosity** with six galleries of projects, screenshots and design proposals. The previous 3D site remains available at `#field`.
- **Walk through the arcade**. A single Three.js camera moves between six wings around a shared court. Reduced motion skips the flight. Browsers without WebGL 2 keep the illustrated plan and all exhibits.
- **Time Machine** at `#time-machine` runs the original 2021 Find 100 and the browser build of the 2026 WeChat game side by side. Games stack on small screens and stay mounted in solo mode.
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

## Game snapshots

The checked-in exhibits in `public/exhibits/` build without sibling repositories. The 2021 exhibit uses the original board, script, styles and celebration images from `6e315a4`, with local jQuery 3.7.1 and responsive layout in place of the CDN grid and analytics. The 2026 exhibit bundles the browser path of the original `game.js` at `8381c02`.

To refresh, update the revisions in [the importer](scripts/import-games.mjs), run `node scripts/import-games.mjs <early-repo> <wechat-repo>`, check exhibit labels and play both versions.

## License

MIT
