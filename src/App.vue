<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import GaussianSplatStage from './components/GaussianSplatStage.vue'
import TopBar from './components/TopBar.vue'
import HeroSection from './components/HeroSection.vue'
import ChapterStream from './components/ChapterStream.vue'
import PlaySection from './components/PlaySection.vue'
import SiteFooter from './components/SiteFooter.vue'
import IndexDrawer from './components/IndexDrawer.vue'
import { SCENES } from './data/site'
import { useActiveSection } from './composables/useActiveSection'

const sectionIds = SCENES.map((s) => s.id)
const {
  activeSection,
  sceneProgress,
  scrollProgress,
  setActive,
  start,
  stop,
} = useActiveSection(sectionIds)

const indexOpen = ref(false)
const pulseCount = ref(0)

const activeSceneIndex = computed(() => {
  const match = SCENES.find((s) => s.id === activeSection.value)
  return match ? match.index : 0
})

function scrollToScene(id) {
  setActive(id)
  const el = document.getElementById(id)
  if (el && typeof el.scrollIntoView === 'function') {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}

function triggerPulse() {
  pulseCount.value += 1
}

onMounted(start)
onBeforeUnmount(stop)
</script>

<template>
  <div class="site-shell" :data-scene="activeSceneIndex">
    <GaussianSplatStage
      :active-scene="activeSceneIndex"
      :scene-progress="sceneProgress"
      :scroll-progress="scrollProgress"
      :pulse-count="pulseCount"
      @select-scene="scrollToScene"
    />

    <TopBar @open-index="indexOpen = true" />

    <main id="top" class="narrative">
      <HeroSection />
      <ChapterStream @pulse="triggerPulse" />
      <PlaySection @pulse="triggerPulse" @open-index="indexOpen = true" />
    </main>

    <SiteFooter />

    <IndexDrawer :open="indexOpen" @close="indexOpen = false" />
  </div>
</template>
