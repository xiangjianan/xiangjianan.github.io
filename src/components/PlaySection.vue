<script setup>
import AppIcon from './AppIcon.vue'
import { PLAYFUL_ARTIFACTS, REPOSITORIES } from '../data/site'
import { t } from '../data/locale'

const emit = defineEmits(['pulse', 'open-index'])
</script>

<template>
  <section id="play" class="chapter chapter-play" aria-labelledby="play-title">
    <div class="container">
      <div class="chapter-col" v-reveal>
        <div class="chapter-meta">
          <span class="chapter-roman">IV</span>
          <span class="eyebrow">{{ t('EXPERIMENTS · WEBGL, AUDIO & PLAY', '实验 · WEBGL、电台与互动小品') }}</span>
        </div>

        <h2 id="play-title">{{ t('Things made simply to see what happens.', '有些东西，纯粹是为了看看会发生什么。') }}</h2>
        <p class="chapter-lead">
          {{
            t(
              'A hand-tracking WebGL particle field, a PWA tuning into radio stations across China, an LLM adventure through history, and daily single-file tools and games. Every piece is live and ready to touch.',
              '跟着实时手势流动的 WebGL 粒子场、收听中国各地广播的山河电台、穿越历史的 AI 文字冒险，还有每天一个单文件小工具与原创小游戏——点开即可直接把玩。',
            )
          }}
        </p>

        <ul class="play-stream">
          <li
            v-for="item in PLAYFUL_ARTIFACTS"
            :key="item.name"
            class="play-item"
            @pointerenter="emit('pulse')"
          >
            <a
              class="play-link"
              :href="item.href"
              target="_blank"
              rel="noopener noreferrer"
            >
              <span class="play-head">
                <span class="play-name">{{ item.name }}</span>
                <span class="play-medium">{{ t(item.mediumEn, item.mediumZh) }}</span>
              </span>
              <span class="play-line">{{ t(item.lineEn, item.lineZh) }}</span>
              <AppIcon name="arrow-up-right" :size="13" />
            </a>
          </li>
        </ul>

        <div class="play-more">
          <button type="button" class="open-index-link" @click="emit('open-index')">
            <span>{{ t(`Browse the complete index (${REPOSITORIES.length} works)`, `翻阅完整目录（共 ${REPOSITORIES.length} 项）`) }}</span>
            <AppIcon name="arrow-up-right" :size="12" />
          </button>
        </div>
      </div>
    </div>
  </section>
</template>
