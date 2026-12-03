<script setup>
import AppIcon from './AppIcon.vue'
import { GITHUB_URL, REPOSITORIES } from '../data/site'
import { isChinese, t, toggleLocale } from '../data/locale'

const emit = defineEmits(['open-index'])
</script>

<template>
  <header class="topbar">
    <div class="container topbar-inner">
      <a class="brand" href="#field" aria-label="xiangjianan home">
        <span class="brand-prism" aria-hidden="true"></span>
        <span class="brand-name">xiangjianan</span>
      </a>

      <nav class="topnav" :aria-label="t('Primary', '主导航')">
        <button
          type="button"
          class="nav-index"
          @click="emit('open-index')"
        >
          <span>{{ t('Index', '目录') }}</span>
          <span class="nav-count">{{ REPOSITORIES.length }}</span>
        </button>

        <a class="gh" :href="GITHUB_URL" target="_blank" rel="noopener noreferrer" aria-label="GitHub profile">
          <AppIcon name="github" :size="15" />
          <span class="gh-label">GitHub</span>
        </a>

        <button
          type="button"
          class="lang-toggle"
          :aria-label="isChinese ? 'Switch to English' : '切换为中文'"
          @click="toggleLocale"
        >{{ isChinese ? 'EN' : '中文' }}</button>
      </nav>
    </div>
  </header>
</template>
