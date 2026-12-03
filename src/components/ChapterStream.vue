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
          <span class="chapter-roman">{{ chapter.num }}</span>
          <span class="eyebrow">{{ t(chapter.eyebrowEn, chapter.eyebrowZh) }}</span>
        </div>

        <h2 :id="`${chapter.id}-title`">{{ t(chapter.titleEn, chapter.titleZh) }}</h2>
        <p class="chapter-lead">{{ t(chapter.leadEn, chapter.leadZh) }}</p>

        <!-- Organically embedded artifact placard — reads like a footnote in a monograph -->
        <div class="artifact-placard" @pointerenter="emit('pulse')">
          <div class="placard-head">
            <span class="placard-name">{{ chapter.artifact.name }}</span>
            <span class="placard-note">{{ t(chapter.artifact.noteEn, chapter.artifact.noteZh) }}</span>
          </div>

          <div class="placard-links">
            <a
              v-for="link in chapter.artifact.links"
              :key="link.href"
              :href="link.href"
              :class="['placard-link', { primary: link.primary }]"
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>{{ t(link.labelEn, link.labelZh) }}</span>
              <AppIcon name="arrow-up-right" :size="12" />
            </a>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
