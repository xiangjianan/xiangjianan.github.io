<script setup>
import { ArrowDown, Check, Copy } from '@lucide/vue'
import { EMAIL } from '../data/site'
import { isChinese, t } from '../data/locale'
import { useCopyEmail } from '../composables/useCopyEmail'

const { copied, copyEmail } = useCopyEmail()
</script>

<template>
  <section id="field" class="arrival" aria-labelledby="arrival-title">
    <div class="container">
      <div class="arrival-body">
        <p class="eyebrow" lang="en" v-reveal>Ideas &amp; Forms</p>

        <h1 id="arrival-title" v-reveal="60">
          {{ t('Ideas first. ', '先有念头，') }}<em>{{ t('Form follows.', '再找形态。') }}</em>
        </h1>

        <p class="arrival-prose" v-reveal="110">
          <template v-if="isChinese">
            我是 xiangjianan，喜欢把一闪而过的念头做出来。<span>有时是一件趁手的工具，</span><span>有时是一束跟着指尖流动的光。</span>
          </template>
          <template v-else>
            I’m xiangjianan. I turn passing thoughts into things you can use or play with,
            from a daily tool to a trail of light that follows your fingertips.
          </template>
        </p>

        <div class="arrival-actions" v-reveal="160">
          <a class="action-enter" href="#desk">
            {{ t('Selected work', '浏览精选作品') }}
            <ArrowDown :size="17" aria-hidden="true" />
          </a>
          <button
            type="button"
            class="action-mail"
            :aria-label="copied ? t('Email copied', '邮箱已复制') : t(`Copy email address ${EMAIL}`, `复制邮箱地址 ${EMAIL}`)"
            :title="t('Copy email address', '复制邮箱地址')"
            @click="copyEmail"
          >
            <component :is="copied ? Check : Copy" :size="15" :stroke-width="1.6" aria-hidden="true" />
            <span role="status">{{ copied ? t('Copied', '邮箱已复制') : EMAIL }}</span>
          </button>
        </div>
      </div>
    </div>
  </section>
</template>
