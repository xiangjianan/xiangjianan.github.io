import snapshot from './repositories.json'
import { descriptions } from './locale'

export const SITE_URL = 'https://xiangjianan.github.io'
export const GITHUB_URL = 'https://github.com/xiangjianan'
export const REPOSITORIES_URL = `${GITHUB_URL}?tab=repositories`
export const BLOG_URL = 'https://jindou-blog.pages.dev'
export const APP_STORE_URL = 'https://apps.apple.com/us/app/minidesk/id6823998088'
export const EMAIL = 'xiang9872@gmail.com'

export const SCENES = [
  { id: 'field', index: 0, en: 'Field', zh: '场域' },
  { id: 'desk', index: 1, en: 'Desk', zh: '器物' },
  { id: 'loom', index: 2, en: 'Loom', zh: '对话' },
  { id: 'inquiry', index: 3, en: 'Inquiry', zh: '思考' },
  { id: 'play', index: 4, en: 'Play', zh: '实验' },
]

export const CHAPTERS = [
  {
    id: 'desk',
    sceneIndex: 1,
    num: 'I',
    eyebrowEn: 'LOCAL-FIRST · WEB & IOS',
    eyebrowZh: '本地优先 · WEB & IOS',
    titleEn: 'Software that leaves room to breathe.',
    titleZh: '给日常留出一块安静的桌面。',
    leadEn: 'Most everyday tools ask too much — an account, a subscription, a feed. I wanted the opposite: a quiet surface where screenshots, stray notes, and reminders live locally on your own machine and follow you effortlessly to iPhone.',
    leadZh: '大多数日常软件索取太多——账号、云端绑定、层层弹窗。我更想要相反的东西：一张足够安静的桌面，让截图、随手记和提醒留在你自己的设备里，又能顺手同步到 iPhone 上。',
    artifact: {
      name: 'minidesk',
      noteEn: 'Available on the web and on the Apple App Store.',
      noteZh: '提供网页版，并已正式上架 Apple App Store。',
      links: [
        { labelEn: 'Open minidesk.online', labelZh: '进入 minidesk.online', href: 'https://minidesk.online', primary: true },
        { labelEn: 'App Store', labelZh: 'App Store 下载', href: APP_STORE_URL },
        { labelEn: 'Source', labelZh: '源码', href: `${GITHUB_URL}/minidesk` },
      ],
    },
  },
  {
    id: 'loom',
    sceneIndex: 2,
    num: 'II',
    eyebrowEn: 'MULTI-MODEL AI · WEB & SWIFTUI',
    eyebrowZh: '多模型 AI · WEB & 原生 IOS',
    titleEn: 'Thinking gets sharper in stereo.',
    titleZh: '当不同的想法同桌对话。',
    leadEn: 'Talking to a single AI chat box often flattens a question into one voice. I built a space where multiple models answer side by side — and simply highlighting a sentence steers where every thread goes next.',
    leadZh: '只和一个对话框交谈，很容易把复杂的问题压扁成单一视角。所以我做了一个多模型并行的空间：让几个模型同屏展开思路，只要划选高亮打动你的那一小段，就能牵引下一轮对话的方向。',
    artifact: {
      name: 'loom',
      noteEn: 'Built for the web and as a native SwiftUI workspace for iPhone & iPad.',
      noteZh: '包含网页体验版，以及面向 iPhone 与 iPad 的原生 SwiftUI 客户端。',
      links: [
        { labelEn: 'Enter loom', labelZh: '体验 loom', href: 'https://xiangjianan.github.io/loom/', primary: true },
        { labelEn: 'Native iOS', labelZh: 'iOS 客户端源码', href: `${GITHUB_URL}/loom-ios` },
        { labelEn: 'Source', labelZh: '源码', href: `${GITHUB_URL}/loom` },
      ],
    },
  },
  {
    id: 'inquiry',
    sceneIndex: 3,
    num: 'III',
    eyebrowEn: 'RESEARCH, WRITING & DAILY AGENTS',
    eyebrowZh: '研究、写作与每日智能体',
    titleEn: 'Curiosity works best as a daily rhythm.',
    titleZh: '顺着问题，保持每天一点输入与输出。',
    leadEn: 'When something in AI or software catches my eye, I write my way to clarity on jindou-blog. Alongside it, small local agents quietly run every morning — gathering AI news and surfacing three daily fragments that connect everyday observations.',
    leadZh: '遇到想弄明白的 AI 或工程问题，我会顺着线索写成笔记与图解，收在 jindou-blog 里。与此同时，几个安静运行在本地的小智能体每天早晨自动整理行业动态，也会递来三条串联日常观察的小灵感。',
    artifact: {
      name: 'jindou-blog',
      noteEn: 'Essays & explainers, accompanied by automated daily streams.',
      noteZh: '长期研究笔记，以及三条持续运转的每日自动化实验流。',
      links: [
        { labelEn: 'Read jindou-blog', labelZh: '阅读 jindou-blog', href: BLOG_URL, primary: true },
        { labelEn: 'world-fragments', labelZh: '每日三条灵感', href: 'https://xiangjianan.github.io/world-fragments/' },
        { labelEn: 'ai-daily-news', labelZh: 'AI 每日简报', href: 'https://xiangjianan.github.io/ai-daily-news/' },
        { labelEn: 'daily-digest', labelZh: '每日任务精选', href: 'https://xiangjianan.github.io/daily-digest/' },
      ],
    },
  },
]

export const PLAYFUL_ARTIFACTS = [
  {
    name: 'finger',
    mediumEn: 'WebGL',
    mediumZh: 'WebGL 手势粒子',
    lineEn: 'A real-time hand-tracking particle field that responds to your fingers.',
    lineZh: '跟着实时手势流动的 WebGL 粒子场。',
    href: 'https://finger-804.pages.dev',
    repoUrl: `${GITHUB_URL}/finger`,
  },
  {
    name: 'fm',
    mediumEn: 'PWA Radio',
    mediumZh: '山河电台 PWA',
    lineEn: 'Tune into live local radio stations across China from any browser.',
    lineZh: '打开浏览器即可收听中国各地广播的山河电台。',
    href: 'https://xiangjianan.github.io/fm/',
    repoUrl: `${GITHUB_URL}/fm`,
  },
  {
    name: 'time-traveler',
    mediumEn: 'LLM Adventure',
    mediumZh: 'AI 历史冒险',
    lineEn: 'Step into an LLM-driven text adventure across moments in history.',
    lineZh: '借助大语言模型展开一场穿越历史的文字冒险。',
    href: 'https://traveler.helloxjn.com/',
    repoUrl: `${GITHUB_URL}/time-traveler`,
  },
  {
    name: 'taptap',
    mediumEn: 'Mini-game',
    mediumZh: '微信小游戏',
    lineEn: 'A tactile visual puzzle about spotting numbers hidden in irregular shapes.',
    lineZh: '在不规则几何图形里寻找数字的轻巧益智游戏。',
    href: 'https://taptap.helloxjn.com',
    repoUrl: `${GITHUB_URL}/taptap`,
  },
  {
    name: 'daily-tools',
    mediumEn: 'Single-file',
    mediumZh: '单文件小工具',
    lineEn: 'Zero-dependency local micro-tools, each distilled into one HTML file.',
    lineZh: '每天一个无需依赖、打开即用的单文件小工具。',
    href: 'https://xiangjianan.github.io/daily-tools/',
    repoUrl: `${GITHUB_URL}/daily-tools`,
  },
  {
    name: 'daily-games',
    mediumEn: 'HTML5',
    mediumZh: '每日小游戏',
    lineEn: 'Small browser games exploring one original mechanic at a time.',
    lineZh: '每次只验证一种原创玩法的 HTML5 小游戏合集。',
    href: 'https://xiangjianan.github.io/daily-games/',
    repoUrl: `${GITHUB_URL}/daily-games`,
  },
  {
    name: 'lks',
    mediumEn: 'Curation',
    mediumZh: '303 网站收藏',
    lineEn: 'Fast search and filtering across 303 remarkable websites curated by LKs.',
    lineZh: '快速检索与筛选 LKs 推荐的 303 个宝藏网站。',
    href: 'https://lkssite.vip',
    repoUrl: `${GITHUB_URL}/lks`,
  },
]

export const CATEGORIES = [
  { id: 'all', en: 'All', zh: '全部' },
  { id: 'tools', en: 'Tools', zh: '工具' },
  { id: 'games', en: 'Games', zh: '游戏' },
  { id: 'ai', en: 'AI & Automation', zh: 'AI 与自动化' },
  { id: 'curation', en: 'Curation', zh: '收藏' },
  { id: 'engineering', en: 'Engineering', zh: '工程' },
]

export const CORE_WORKS = [
  {
    name: 'minidesk',
    category: 'tools',
    descEn: 'A quiet local-first workspace for screenshots, notes, reminders, and quick actions.',
    descZh: '安静的本地优先空间，收拢截图、笔记、提醒与快捷操作。',
    href: `${GITHUB_URL}/minidesk`,
    liveUrl: 'https://minidesk.online',
  },
  {
    name: 'loom',
    category: 'ai',
    descEn: 'Parallel multi-model AI conversations guided by highlighting.',
    descZh: '并行与多个 AI 模型对话，通过高亮片段引导交流。',
    href: `${GITHUB_URL}/loom`,
    liveUrl: 'https://xiangjianan.github.io/loom/',
  },
  {
    name: 'jindou-blog',
    category: 'ai',
    descEn: 'Notes and technical explainers on AI, research, and software craft.',
    descZh: '关于 AI、研究与工程实践的长期笔记与图解。',
    href: `${GITHUB_URL}/jindou-blog`,
    liveUrl: BLOG_URL,
  },
]

export const REPOSITORIES = [
  ...CORE_WORKS,
  ...snapshot.repositories.map((repo) => ({
    ...repo,
    descEn: repo.desc,
    descZh: descriptions[repo.name] || repo.desc,
  })),
]
