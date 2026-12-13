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
          <span class="chapter-number">04</span>
          <span class="eyebrow">{{ t('Experiments', '互动实验') }}</span>
        </div>

        <h2 id="play-title">{{ t('Just for fun', '玩点别的') }}</h2>
        <p class="chapter-lead">
          {{ t(
            'Move a field of light with your hands, tune in to a distant city, or take a detour through history.',
            '用手势拨动一片光，听听另一座城市的电台，或是回到历史中的某一天。',
          ) }}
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
          <button type="button" class="open-index-link" aria-haspopup="dialog" @click="emit('open-index', $event)">
            <span>{{ t(`Browse all ${REPOSITORIES.length} projects`, `查看全部 ${REPOSITORIES.length} 项作品`) }}</span>
            <AppIcon name="arrow-up-right" :size="12" />
          </button>
        </div>
      </div>
    </div>
  </section>
</template>
