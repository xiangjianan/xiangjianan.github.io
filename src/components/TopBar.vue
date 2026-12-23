<script setup>
import { Globe } from '@lucide/vue'
import AppIcon from './AppIcon.vue'
import { GITHUB_URL, REPOSITORIES } from '../data/site'
import { isChinese, t } from '../data/locale'

const emit = defineEmits(['open-index', 'toggle-locale'])
</script>

<template>
  <header class="topbar">
    <div class="container topbar-inner">
      <a class="brand" href="#museum" :aria-label="t('xiangjianan home', 'xiangjianan 首页')">
        <span class="brand-prism" aria-hidden="true"></span>
        xiangjianan
      </a>

      <nav class="topnav" :aria-label="t('Primary', '主导航')">
        <button
          type="button"
          class="nav-index"
          aria-haspopup="dialog"
          @click="emit('open-index', $event)"
        >
          {{ t('All projects', '作品目录') }}
          <span class="nav-count">{{ REPOSITORIES.length }}</span>
        </button>
        <a class="gh" :href="GITHUB_URL" target="_blank" rel="noopener noreferrer"
          :aria-label="t('GitHub profile', 'GitHub 主页')">
          <AppIcon name="github" :size="17" />
          <span class="gh-label">GitHub</span>
        </a>
        <button
          type="button"
          class="lang-toggle"
          :aria-label="isChinese ? 'Switch to English' : '切换为中文'"
          @click="emit('toggle-locale')"
        >
          <Globe :size="16" :stroke-width="1.5" aria-hidden="true" />
          {{ isChinese ? 'EN' : '中文' }}
        </button>
      </nav>
    </div>
  </header>
</template>
