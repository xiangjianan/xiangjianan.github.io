<script setup>
import AppIcon from './AppIcon.vue'
import { t } from '../data/locale'
import { APP_STORE_URL, BLOG_URL, EMAIL, GITHUB_URL } from '../data/site'
import { useCopyEmail } from '../composables/useCopyEmail'

const year = new Date().getFullYear()
const { copied, copyEmail } = useCopyEmail()
</script>

<template>
  <footer class="colophon">
    <div class="container">
      <div class="colophon-grid" v-reveal>
        <div class="colophon-say">
          <span class="eyebrow">{{ t('COLOPHON · SAY HELLO', '尾声 · 保持联系') }}</span>
          <p class="colophon-line">
            {{
              t(
                'Always glad to talk about AI interfaces, local-first software, spatial computing, or anything curious you’re building.',
                '欢迎随时聊聊 AI 交互、本地优先软件、空间图形，或任何你正在折腾的有趣想法。',
              )
            }}
          </p>
        </div>

        <div class="colophon-actions">
          <button
            type="button"
            class="colophon-copy"
            :aria-label="t(`Copy email address ${EMAIL}`, `复制邮箱地址 ${EMAIL}`)"
            @click="copyEmail"
          >
            <AppIcon :name="copied ? 'check' : 'copy'" :size="13" />
            <span>{{ copied ? t('Copied', '已复制') : EMAIL }}</span>
          </button>
          <a class="colophon-mailto" :href="`mailto:${EMAIL}`">
            <AppIcon name="mail" :size="14" />
            <span>{{ t('Write', '发邮件') }}</span>
          </a>
        </div>
      </div>

      <div class="colophon-bar">
        <span class="colophon-note">© {{ year }} xiangjianan · {{ t('Rendered live in WebGL2 3D Gaussian Splatting', '由 WebGL2 实时 3D 高斯泼溅渲染') }}</span>
        <div class="colophon-links">
          <a :href="GITHUB_URL" target="_blank" rel="noopener noreferrer">
            <AppIcon name="github" :size="14" />
            GitHub
          </a>
          <a :href="BLOG_URL" target="_blank" rel="noopener noreferrer">
            {{ t('Blog', '博客') }}
            <AppIcon name="arrow-up-right" :size="11" />
          </a>
          <a :href="APP_STORE_URL" target="_blank" rel="noopener noreferrer">
            App Store
            <AppIcon name="arrow-up-right" :size="11" />
          </a>
          <a href="#field">{{ t('Top ↑', '回到顶部 ↑') }}</a>
        </div>
      </div>
    </div>
  </footer>
</template>
