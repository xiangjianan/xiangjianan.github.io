<script setup>
import { ArrowUp } from '@lucide/vue'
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
          <span class="eyebrow">{{ t('Get in touch', '联系我') }}</span>
          <p class="colophon-line">
            {{ t('Have an idea in mind? I’d love to hear it.', '如果有个念头想聊聊，欢迎来信。') }}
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
            <span role="status">{{ copied ? t('Copied', '已复制') : EMAIL }}</span>
          </button>
          <a class="colophon-mailto" :href="`mailto:${EMAIL}`">
            <AppIcon name="mail" :size="14" />
            <span>{{ t('Write', '发邮件') }}</span>
          </a>
        </div>
      </div>

      <div class="colophon-bar">
        <span class="colophon-note">© {{ year }} xiangjianan</span>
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
          <a href="#field">
            {{ t('Top', '回到顶部') }}
            <ArrowUp :size="14" aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>
  </footer>
</template>
