[English](README.md) | **简体中文**

# xiangjianan.github.io

[xiangjianan 的个人主页](https://xiangjianan.github.io/)，展示日常工具、AI 对话、写作和互动实验。

## 特点

- **好奇心博物馆**。六个展厅收录实际项目、界面截图和设计提案。旧版 3D 网站保留在 `#field`。
- **展厅漫游**。六个展厅共用一座三维庭院，镜头从序厅俯瞰视角降落，沿拱廊穿行。启用系统「减少动态效果」后直接抵达。不支持 WebGL 2 时使用插画导览，保留展品和游戏。
- **时间机器**。访问 `#time-machine`，并排试玩 2021 年的初版《从 1 找到 100》和 2026 年《数一数噻》的浏览器版本。小屏上下排列。切换单独玩和对比模式时保留两边的游戏实例。
- **作品目录**。30 项作品支持分类筛选，也可以按名称或中英文简介搜索。数据随网站提供，无需实时调用 GitHub API。
- **中英文切换**。根据浏览器语言选择初始版本，记住手动选择，并在切换时保留阅读位置。

## 本地开发

```bash
npm install
npm run dev       # http://localhost:5173
npm run test      # 组件测试
npm run build     # 生产构建 -> dist/
npm run preview   # 预览构建产物
```

## 游戏快照

`public/exhibits/` 已包含两版游戏，日常构建无需其他仓库。2021 版取自 `6e315a4`，沿用原始棋盘、游戏脚本、样式和通关图片。嵌入页改用本地 jQuery 3.7.1 和自适应布局，移除了原站统计。2026 版取自 `8381c02`，从原始 `game.js` 打包，直接运行项目的浏览器分支。

如需更新，修改 [导入脚本](scripts/import-games.mjs) 中的提交号，然后执行 `node scripts/import-games.mjs <初版仓库路径> <微信版仓库路径>`，同步核对展签和两版通关流程。

## License

MIT
