import snapshot from './repositories.json'
import { descriptions } from './locale'

export const SITE_URL = 'https://xiangjianan.github.io'
export const GITHUB_URL = 'https://github.com/xiangjianan'
export const REPOSITORIES_URL = `${GITHUB_URL}?tab=repositories`
export const BLOG_URL = 'https://jindou-blog.pages.dev'
export const APP_STORE_URL = 'https://apps.apple.com/us/app/minidesk/id6823998088'
export const EMAIL = 'xiang9872@gmail.com'
export const ASSISTANT_EMAIL = 'xiang9872@dotmail.com'

export const SCENES = [
  { id: 'field', index: 0, en: 'Intro', zh: '序言' },
  { id: 'desk', index: 1, en: 'Mini Desk', zh: 'Mini Desk' },
  { id: 'loom', index: 2, en: 'Loom', zh: 'Loom' },
  { id: 'inquiry', index: 3, en: 'Writing', zh: '写作' },
  { id: 'play', index: 4, en: 'Play', zh: '实验' },
]

export const CHAPTERS = [
  {
    id: 'desk',
    num: '01',
    eyebrowEn: 'Everyday tools',
    eyebrowZh: '日常工具',
    titleEn: 'A quiet home for loose ends.',
    titleZh: '给零碎的想法留一张桌子。',
    leadEn: 'Mini Desk keeps screenshots, notes and reminders together on my computer. I can jot down an idea on my iPhone and pick it up at my desk.',
    leadZh: '我想给随手截的图和没写完的句子留个位置。Mini Desk 把截图、笔记和提醒保存在本地。在 iPhone 上记下的灵感，回到电脑前也能接着写。',
    artifact: {
      name: 'Mini Desk',
      links: [
        { labelEn: 'Open Mini Desk', labelZh: '打开 Mini Desk', href: 'https://minidesk.online', primary: true },
        { labelEn: 'App Store', labelZh: 'App Store', href: APP_STORE_URL },
        { labelEn: 'Source', labelZh: '源码', href: `${GITHUB_URL}/minidesk` },
      ],
    },
  },
  {
    id: 'loom',
    num: '02',
    eyebrowEn: 'AI conversations',
    eyebrowZh: 'AI 对话',
    titleEn: 'One question, several perspectives.',
    titleZh: '一个问题，几种回答。',
    leadEn: 'Ask several AI models the same question and read their answers side by side. Highlight a sentence to follow up on just that thought.',
    leadZh: '在 Loom 里，把同一个问题抛给几个 AI 模型，就能并排读到它们的回答。划出感兴趣的那一句，顺着它继续聊。',
    artifact: {
      name: 'Loom',
      links: [
        { labelEn: 'Open Loom', labelZh: '体验 Loom', href: 'https://xiangjianan.github.io/loom/', primary: true },
        { labelEn: 'iOS code', labelZh: 'iOS 源码', href: `${GITHUB_URL}/loom-ios` },
        { labelEn: 'Web code', labelZh: '网页源码', href: `${GITHUB_URL}/loom` },
      ],
    },
  },
  {
    id: 'inquiry',
    num: '03',
    eyebrowEn: 'Writing & observation',
    eyebrowZh: '写作与观察',
    titleEn: 'Writing my way through a question.',
    titleZh: '有些问题，写着写着就懂了。',
    leadEn: 'I write about AI and technology. Between essays, I collect the day’s news and three ideas drawn from everyday life.',
    leadZh: '我在博客里写下对 AI 和技术的观察。长文之外，也用自动化工具整理每天的新闻和灵感。',
    artifact: {
      name: 'jindou-blog',
      links: [
        { labelEn: 'Read the blog', labelZh: '阅读博客', href: BLOG_URL, primary: true },
        { labelEn: 'World Fragments', labelZh: '每日三条灵感', href: 'https://xiangjianan.github.io/world-fragments/' },
        { labelEn: 'AI Daily News', labelZh: 'AI 每日简报', href: 'https://xiangjianan.github.io/ai-daily-news/' },
        { labelEn: 'Daily Digest', labelZh: '每日精选', href: 'https://xiangjianan.github.io/daily-digest/' },
      ],
    },
  },
]

export const PLAYFUL_ARTIFACTS = [
  {
    name: 'taptap',
    mediumEn: 'Puzzle',
    mediumZh: '益智小品',
    lineEn: 'A tactile puzzle about spotting numbers hidden in irregular shapes.',
    lineZh: '在不规则的图形里找出藏起来的数字。',
    href: 'https://xiangjianan.github.io/taptap/',
    repoUrl: `${GITHUB_URL}/taptap`,
  },
  {
    name: 'finger',
    mediumEn: 'WebGL',
    mediumZh: 'WebGL 手势粒子',
    lineEn: 'A real-time hand-tracking particle field that dances with your fingers.',
    lineZh: '对着摄像头挥挥手，看粒子跟着指尖移动。',
    href: 'https://finger-804.pages.dev',
    repoUrl: `${GITHUB_URL}/finger`,
  },
  {
    name: 'fm',
    mediumEn: 'Radio',
    mediumZh: '山河电台',
    lineEn: 'Tune into live local radio stations across China and hear distant cities.',
    lineZh: '选一座城市，听当地正在播出的节目。',
    href: 'https://xiangjianan.github.io/fm/',
    repoUrl: `${GITHUB_URL}/fm`,
  },
  {
    name: 'time-traveler',
    mediumEn: 'Interactive Story',
    mediumZh: 'AI 历史冒险',
    lineEn: 'Step into an LLM-driven text adventure across moments in history.',
    lineZh: '回到历史现场，决定故事的下一步。',
    href: 'https://traveler.helloxjn.com/',
    repoUrl: `${GITHUB_URL}/time-traveler`,
  },
  {
    name: 'daily-tools',
    mediumEn: 'Micro-tools',
    mediumZh: '单文件小工具',
    lineEn: 'Small, self-contained utilities distilled into a single file each.',
    lineZh: '每天一个无需依赖、打开即用的单文件小工具。',
    href: 'https://xiangjianan.github.io/daily-tools/',
    repoUrl: `${GITHUB_URL}/daily-tools`,
  },
  {
    name: 'daily-games',
    mediumEn: 'Play',
    mediumZh: '原创小游戏',
    lineEn: 'Playful browser experiments exploring one original mechanic at a time.',
    lineZh: '每次试一种新玩法，打开浏览器就能玩。',
    href: 'https://xiangjianan.github.io/daily-games/',
    repoUrl: `${GITHUB_URL}/daily-games`,
  },
  {
    name: 'lks',
    mediumEn: 'Curation',
    mediumZh: '303 网站收藏',
    lineEn: 'Fast search across 303 remarkable corners of the web curated by LKs.',
    lineZh: '按兴趣探索 LKs 推荐的 303 个网站。',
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
    descEn: 'A calm local-first corner for screenshots, notes, reminders, and quick actions.',
    descZh: '把截图、笔记、提醒和快捷按钮放在一起，数据保存在本地。',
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
    descEn: 'Jindou Research explores AI agent reliability through experiments and interactive lessons.',
    descZh: '用实证研究和互动实验，探索 AI 智能体的可靠性与大模型原理。',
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
