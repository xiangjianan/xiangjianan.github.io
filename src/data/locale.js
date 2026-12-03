import { computed, ref } from 'vue'

const STORAGE_KEY = 'xiangjianan:locale'

function detectInitialLocale() {
  try {
    const saved = typeof localStorage !== 'undefined' && localStorage.getItem(STORAGE_KEY)
    if (saved === 'zh' || saved === 'en') return saved
  } catch {
    // Ignore storage access errors in restricted environments
  }
  if (typeof navigator !== 'undefined' && /^zh(?:-|$)/i.test(navigator.language || '')) {
    return 'zh'
  }
  return 'en'
}

export const locale = ref(detectInitialLocale())
export const isChinese = computed(() => locale.value === 'zh')

export function t(en, zh) {
  return isChinese.value ? zh : en
}

export function syncDocumentLocale() {
  if (typeof document === 'undefined') return
  const zh = isChinese.value
  document.documentElement.lang = zh ? 'zh-CN' : 'en'
  document.title = zh
    ? 'xiangjianan — 创意、形态与片刻愉悦'
    : 'xiangjianan — Ideas, Forms & Quiet Delight'
  const metaDesc = document.querySelector('meta[name="description"]')
  if (metaDesc) {
    metaDesc.setAttribute(
      'content',
      zh
        ? 'xiangjianan 的个人空间：追随创意本身，不受限于网页、应用或 AI——无论是一段交互、一种声音、一幅画还是一件实物，都希望带来真实的愉悦与启发。'
        : 'xiangjianan — Following creativity beyond any single medium, from software and AI to sound, paintings, and physical form, made for genuine delight and a spark.',
    )
  }
}

export function setLocale(next) {
  const normalized = next === 'zh' ? 'zh' : 'en'
  locale.value = normalized
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(STORAGE_KEY, normalized)
  } catch {
    // Ignore storage access errors
  }
  syncDocumentLocale()
}

export function toggleLocale() {
  setLocale(isChinese.value ? 'en' : 'zh')
}

export const descriptions = {
  'xiangjianan': 'GitHub 个人主页。',
  'jindou-blog': '关于 AI、技术与探索的研究和笔记。',
  'ai-daily-news': '自动收集 AI 新闻，整理成每日简报与归档。',
  'daily-digest': '适合手机阅读的每日自动任务成果集。',
  'daily-tools': '每天一个本地使用、无需依赖的单文件小工具。',
  'loom-ios': '适用于 iPhone 和 iPad 的原生多模型 AI 工作空间。',
  'minidesk-ios': '在 iPhone 上记录提醒与便签，同步到桌面（已上架 App Store）。',
  'minidesk': '一个本地优先的空间，放置截图、笔记、提醒和快捷操作。',
  'world-fragments': '每天三条连接日常观察的灵感，由本地智能体生成。',
  'finger': '通过实时手势追踪互动的 WebGL 粒子场。',
  'daily-games': '每天一个 HTML5 小游戏，每次探索一种新玩法。',
  'taptap': '在不规则图形中寻找数字的微信小游戏。',
  'loom': '并行与多个 AI 模型对话，通过高亮回答引导交流。',
  'workout-checkin': '用 100 天打卡计划记录运动。',
  'xiangjianan.github.io': '这个个人网页的源代码。',
  'time-traveler': '借助大语言模型，展开一场穿越历史的文字冒险。',
  'daily-original-games': '一组探索新玩法的原创 HTML 游戏。',
  'daily-creative-tools': '解决日常小问题的轻量工具，无需登录。',
  'fm': '山河电台：收听中国各地广播的 PWA 播放器。',
  'signpost-hub': '在一处查找业务联系人和工作手册。',
  'lkszj': '提交和展示原创作品的平台。',
  'skill-map': '用可解锁的技能树记录学习进度。',
  'lks': '搜索和筛选 LKs 推荐的 303 个网站。',
  'primus': '把目标拆解为现在就能开始的下一步。',
  'coin-fate': '通过随机与可视化探索模拟人生的不同路径。',
  'dotfiles': '个人开发环境配置。',
  'scheduler': '支持优先级、并发和串行分组的 Python 任务调度器。',
  'attendance-converter': '将钉钉考勤 CSV 文件转换为班次汇总。',
  'game-find100': '按顺序点击数字，考验眼力和反应。',
  'send-msg': '通过 WebSocket 在局域网中实时广播消息。',
}
