[English](README.md) | **简体中文**

# xiangjianan.github.io

[xiangjianan 的个人主页](https://xiangjianan.github.io/)，展示日常工具、AI 对话、写作和互动实验。

## 特点

- **五个章节**。底部导航可直达序言、Mini Desk、Loom、写作和实验。每章都有独立的锚点链接。
- **实时 3D 场景**。使用 [WebGL2 高斯泼溅引擎](src/webgl/gaussianSplatEngine.js) 渲染，支持拖动旋转和暂停。桌面和手机都使用同一块画布随滚动连续变形。手机上动画铺满屏幕，作为正文背景。系统开启减少动态效果时默认暂停动画。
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

## License

MIT
