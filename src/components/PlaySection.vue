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
          <span class="eyebrow">{{ t('PLAY & SPONTANEOUS EXPERIMENTS', '玩心与即兴实验') }}</span>
        </div>

        <h2 id="play-title">{{ t('Made for a small smile and a shift in perspective.', '只为一点会心的愉悦与惊奇。') }}</h2>
        <p class="chapter-lead">
          {{
            t(
              'Some ideas exist purely to lift the mood or invite a fresh angle — a particle field that moves with your hand, radio waves from distant cities, a story across history, or tiny single-file toys. Today they live in a browser; tomorrow, perhaps on canvas or in physical form.',
              '有些想法并不为效率而生，只为带来一点会心的愉悦或新的看待角度——跟着手势流淌的 WebGL 粒子场、听见远方声音的山河电台、穿越历史的文字冒险，或随手写就的小玩具。今天它们栖身于屏幕里，未来也许会落到画布或一件实物之上。',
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
