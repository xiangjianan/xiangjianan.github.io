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
  { id: 'desk', index: 1, en: 'Calm', zh: '留白' },
  { id: 'loom', index: 2, en: 'Dialogue', zh: '对话' },
  { id: 'inquiry', index: 3, en: 'Inquiry', zh: '思绪' },
  { id: 'play', index: 4, en: 'Play', zh: '玩心' },
]

export const CHAPTERS = [
  {
    id: 'desk',
    sceneIndex: 1,
    num: 'I',
    eyebrowEn: 'EVERYDAY CALM',
    eyebrowZh: '日常与留白',
    titleEn: 'Making an ordinary moment feel lighter.',
    titleZh: '让寻常的片刻，轻盈一点。',
    leadEn: 'Things that bring quiet pleasure rarely shout for attention — they simply soften the atmosphere around you. minidesk grew out of wanting an uncluttered corner for stray thoughts, screenshots, and small reminders: nothing extraneous, just calm company in daily life.',
    leadZh: '让人愉悦的东西往往并不喧哗，它只是悄悄改变身处的氛围。minidesk 源于一个简单的念头：给零碎的灵感、截图与提醒留一方没有打扰的小角落，不索取多余的注意力，安静地陪伴日常。',
    artifact: {
      name: 'minidesk',
      noteEn: 'Currently taking shape on the web and iPhone (App Store).',
      noteZh: '目前以网页与 iPhone 应用（App Store）的形态存在。',
      links: [
        { labelEn: 'Open minidesk.online', labelZh: '进入 minidesk.online', href: 'https://minidesk.online', primary: true },
        { labelEn: 'App Store', labelZh: 'App Store', href: APP_STORE_URL },
        { labelEn: 'Source', labelZh: '源码', href: `${GITHUB_URL}/minidesk` },
      ],
    },
  },
  {
    id: 'loom',
    sceneIndex: 2,
    num: 'II',
    eyebrowEn: 'PERSPECTIVES & AI',
    eyebrowZh: '多重视角与 AI',
    titleEn: 'Inspiration lives where different voices meet.',
    titleZh: '启发，往往诞生在多种视角的交汇处。',
    leadEn: 'A single answer rarely surprises you, yet placing several viewpoints side by side opens unexpected turns. loom is an experiment in thinking in stereo — inviting multiple AI models to the same table, where highlighting one resonant phrase lets a fresh direction unfold.',
    leadZh: '单一的回答很少带来惊喜，而把几种不同的声音放在同一张桌子上，往往会撞出意想不到的转折。loom 是一次关于「立体思考」的实验：让多个 AI 并肩回应，划亮打动你的那一小段，就能牵引出新的思路。',
    artifact: {
      name: 'loom',
      noteEn: 'An ongoing exploration across web and native iOS.',
      noteZh: '目前在网页端与原生 iOS 上持续演进。',
      links: [
        { labelEn: 'Enter loom', labelZh: '体验 loom', href: 'https://xiangjianan.github.io/loom/', primary: true },
        { labelEn: 'iOS Edition', labelZh: 'iOS 版本', href: `${GITHUB_URL}/loom-ios` },
        { labelEn: 'Source', labelZh: '源码', href: `${GITHUB_URL}/loom` },
      ],
    },
  },
  {
    id: 'inquiry',
    sceneIndex: 3,
    num: 'III',
    eyebrowEn: 'OBSERVATIONS & NOTES',
    eyebrowZh: '观察、写作与灵感流',
    titleEn: 'Collecting sparks before they fade.',
    titleZh: '把一闪而过的念头，慢慢养大。',
    leadEn: 'Creative leaps usually begin as quiet observations. On jindou-blog I follow questions in AI and technology until they become clear; alongside it, small automated rituals gather morning signals and three daily fragments that connect everyday details.',
    leadZh: '创意大多始于细小的观察。在 jindou-blog 里，我顺着关于 AI 与技术的问题慢慢梳理脉络；与此同时，几个轻巧的每日自动化流在晨间收集动态，也把日常里看似无关的碎片连成三条小灵感。',
    artifact: {
      name: 'jindou-blog',
      noteEn: 'Essays and daily streams that keep curiosity in motion.',
      noteZh: '写作与每日灵感流，让好奇心保持流动。',
      links: [
        { labelEn: 'Read jindou-blog', labelZh: '阅读 jindou-blog', href: BLOG_URL, primary: true },
        { labelEn: 'world-fragments', labelZh: '每日三条灵感', href: 'https://xiangjianan.github.io/world-fragments/' },
        { labelEn: 'ai-daily-news', labelZh: 'AI 每日简报', href: 'https://xiangjianan.github.io/ai-daily-news/' },
        { labelEn: 'daily-digest', labelZh: '每日精选集', href: 'https://xiangjianan.github.io/daily-digest/' },
      ],
    },
  },
]

export const PLAYFUL_ARTIFACTS = [
  {
    name: 'finger',
    mediumEn: 'WebGL',
    mediumZh: 'WebGL 手势粒子',
    lineEn: 'A real-time hand-tracking particle field that dances with your fingers.',
    lineZh: '跟着实时手势流淌的 WebGL 粒子场。',
    href: 'https://finger-804.pages.dev',
    repoUrl: `${GITHUB_URL}/finger`,
  },
  {
    name: 'fm',
    mediumEn: 'Radio',
    mediumZh: '山河电台',
    lineEn: 'Tune into live local radio stations across China and hear distant cities.',
    lineZh: '打开浏览器即可听见中国各地广播声音的山河电台。',
    href: 'https://xiangjianan.github.io/fm/',
    repoUrl: `${GITHUB_URL}/fm`,
  },
  {
    name: 'time-traveler',
    mediumEn: 'Interactive Story',
    mediumZh: 'AI 历史冒险',
    lineEn: 'Step into an LLM-driven text adventure across moments in history.',
    lineZh: '借助大语言模型展开一场穿越历史的文字冒险。',
    href: 'https://traveler.helloxjn.com/',
    repoUrl: `${GITHUB_URL}/time-traveler`,
  },
  {
    name: 'taptap',
    mediumEn: 'Puzzle',
    mediumZh: '益智小品',
    lineEn: 'A tactile puzzle about spotting numbers hidden in irregular shapes.',
    lineZh: '在不规则几何图形里寻找数字的轻巧益智小品。',
    href: 'https://taptap.helloxjn.com',
    repoUrl: `${GITHUB_URL}/taptap`,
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
    lineZh: '每次只验证一种原创玩法的轻巧互动实验。',
    href: 'https://xiangjianan.github.io/daily-games/',
    repoUrl: `${GITHUB_URL}/daily-games`,
  },
  {
    name: 'lks',
    mediumEn: 'Curation',
    mediumZh: '303 网站收藏',
    lineEn: 'Fast search across 303 remarkable corners of the web curated by LKs.',
    lineZh: '快速检索与漫游 LKs 推荐的 303 个有趣网站。',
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
    descEn: 'Notes and technical explainers on AI, research, and curiosity.',
    descZh: '关于 AI、研究与好奇心的长期笔记与图解。',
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
