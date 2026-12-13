<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import GaussianSplatStage from './components/GaussianSplatStage.vue'
import TopBar from './components/TopBar.vue'
import HeroSection from './components/HeroSection.vue'
import ChapterStream from './components/ChapterStream.vue'
import PlaySection from './components/PlaySection.vue'
import SiteFooter from './components/SiteFooter.vue'
import IndexDrawer from './components/IndexDrawer.vue'
import { SCENES } from './data/site'
import { toggleLocale, t } from './data/locale'
import { useActiveSection } from './composables/useActiveSection'

const sectionIds = SCENES.map((s) => s.id)
const { activeSection, sceneProgress, scrollProgress, stageTop, start, stop, measure } =
  useActiveSection(sectionIds)
const activeSceneIndex = computed(() => sectionIds.indexOf(activeSection.value))
const indexOpen = ref(false)
const pulseCount = ref(0)
const hasStage = ref(false)

function openIndex(event) {
  event.currentTarget.focus({ preventScroll: true })
  indexOpen.value = true
}

// Different line lengths can change the height of every preceding chapter.
async function switchLanguage() {
  const chapter = document.getElementById(activeSection.value)
  const top = chapter?.getBoundingClientRect().top
  toggleLocale()
  await nextTick()
  if (chapter) {
    const drift = chapter.getBoundingClientRect().top - top
    if (drift) window.scrollBy({ top: drift, behavior: 'instant' })
  }
  measure()
}

watch(hasStage, measure, { flush: 'post' })
onMounted(async () => {
  start()
  // The target is rendered by Vue after the browser's initial fragment lookup.
  // Let the canvas reserve its mobile height before finding the anchor.
  await nextTick()
  const id = window.location.hash.slice(1)
  if (sectionIds.includes(id) && window.scrollY === 0) {
    document.getElementById(id)?.scrollIntoView?.({ block: 'start', behavior: 'instant' })
    measure()
  }
})
onBeforeUnmount(stop)
</script>

<template>
  <div class="site-shell" :data-scene="activeSceneIndex" :class="{ 'has-stage': hasStage }">
    <TopBar @open-index="openIndex" @toggle-locale="switchLanguage" />
    <nav class="scene-rail" :aria-label="t('Chapters', '章节导航')">
      <ol class="container">
        <li v-for="scene in SCENES" :key="scene.id">
          <a
            class="rail-dot"
            :href="'#' + scene.id"
            :aria-current="activeSection === scene.id ? 'step' : undefined"
          >
            <span class="rail-number" aria-hidden="true">0{{ scene.index }}</span>
            <span>{{ t(scene.en, scene.zh) }}</span>
          </a>
        </li>
      </ol>
    </nav>

    <GaussianSplatStage
      :style="{ '--stage-top': stageTop + 'px' }"
      :active-scene="activeSceneIndex"
      :scene-progress="sceneProgress"
      :scroll-progress="scrollProgress"
      :pulse-count="pulseCount"
      :suspended="indexOpen"
      @ready="hasStage = $event"
    />

    <main id="top" class="narrative">
      <HeroSection />
      <ChapterStream @pulse="pulseCount++" />
      <PlaySection @pulse="pulseCount++" @open-index="openIndex" />
    </main>
    <SiteFooter />
    <IndexDrawer :open="indexOpen" @close="indexOpen = false" />
  </div>
</template>
