<script setup>
import AppIcon from './AppIcon.vue'
import { CHAPTERS } from '../data/site'
import { t } from '../data/locale'

const emit = defineEmits(['pulse'])
</script>

<template>
  <section
    v-for="chapter in CHAPTERS"
    :id="chapter.id"
    :key="chapter.id"
    class="chapter"
    :aria-labelledby="`${chapter.id}-title`"
  >
    <div class="container">
      <div class="chapter-col" v-reveal>
        <div class="chapter-meta">
          <span class="chapter-number">{{ chapter.num }}</span>
          <span class="eyebrow">{{ t(chapter.eyebrowEn, chapter.eyebrowZh) }}</span>
        </div>

        <h2 :id="`${chapter.id}-title`" class="placard-name">{{ chapter.artifact.name }}</h2>
        <p class="chapter-tagline">{{ t(chapter.titleEn, chapter.titleZh) }}</p>
        <p class="chapter-lead">{{ t(chapter.leadEn, chapter.leadZh) }}</p>
        <div class="placard-links" @pointerenter="emit('pulse')">
          <a
            v-for="link in chapter.artifact.links"
            :key="link.href"
            :href="link.href"
            :class="['placard-link', { primary: link.primary }]"
            target="_blank"
            rel="noopener noreferrer"
          >
            {{ t(link.labelEn, link.labelZh) }}
            <AppIcon name="arrow-up-right" :size="14" />
          </a>
        </div>
      </div>
    </div>
  </section>
</template>
