<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { createGaussianSplatEngine } from '../webgl/gaussianSplatEngine'
import { SCENES } from '../data/site'
import { t } from '../data/locale'

const props = defineProps({
  activeScene: { type: Number, default: 0 },
  sceneProgress: { type: Number, default: 0 },
  scrollProgress: { type: Number, default: 0 },
  pulseCount: { type: Number, default: 0 },
})

const emit = defineEmits(['select-scene'])

const canvasRef = ref(null)
const isDragging = ref(false)
let engine = null
let lastPointer = null

function isInteractiveTarget(target) {
  if (!target || typeof target.closest !== 'function') return false
  return Boolean(target.closest('a, button, input, textarea, select, [role="dialog"]'))
}

function onPointerMove(e) {
  if (!engine) return
  const nx = (e.clientX / window.innerWidth) * 2 - 1
  const ny = (e.clientY / window.innerHeight) * 2 - 1
  engine.setPointer(nx, ny)

  if (isDragging.value && lastPointer) {
    const dx = e.clientX - lastPointer.x
    const dy = e.clientY - lastPointer.y
    engine.orbitBy(dx, dy)
    lastPointer = { x: e.clientX, y: e.clientY }
  }
}

function onPointerDown(e) {
  if (e.button !== 0 || isInteractiveTarget(e.target)) return
  isDragging.value = true
  lastPointer = { x: e.clientX, y: e.clientY }
}

function onPointerUp() {
  isDragging.value = false
  lastPointer = null
}

function onResize() {
  engine?.resize()
}

watch(
  [() => props.sceneProgress, () => props.scrollProgress],
  ([nextScene, nextScroll]) => {
    engine?.setScroll(nextScene, nextScroll)
  },
)

watch(
  () => props.activeScene,
  () => {
    engine?.triggerPulse(0.65)
  },
)

watch(
  () => props.pulseCount,
  () => {
    engine?.triggerPulse(0.85)
  },
)

onMounted(() => {
  const isJsdom = typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent || '')
  if (canvasRef.value && !isJsdom) {
    try {
      engine = createGaussianSplatEngine(canvasRef.value)
      if (engine) {
        engine.setScroll(props.sceneProgress, props.scrollProgress)
      }
    } catch {
      engine = null
    }
  }
  window.addEventListener('pointermove', onPointerMove, { passive: true })
  window.addEventListener('pointerdown', onPointerDown, { passive: true })
  window.addEventListener('pointerup', onPointerUp, { passive: true })
  window.addEventListener('pointercancel', onPointerUp, { passive: true })
  window.addEventListener('resize', onResize, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('pointerdown', onPointerDown)
  window.removeEventListener('pointerup', onPointerUp)
  window.removeEventListener('pointercancel', onPointerUp)
  window.removeEventListener('resize', onResize)
  engine?.destroy()
  engine = null
})
</script>

<template>
  <div class="stage" :class="{ dragging: isDragging }" :data-scene="activeScene" aria-hidden="true">
    <div class="stage-aura"></div>
    <canvas ref="canvasRef" class="stage-canvas"></canvas>
    <div class="stage-vignette"></div>
    <div class="stage-grain"></div>
  </div>

  <!-- Quiet exhibition scene rail on desktop right edge -->
  <aside class="scene-rail" :aria-label="t('Spatial chapters', '空间章节导航')">
    <ol>
      <li v-for="scene in SCENES" :key="scene.id">
        <button
          type="button"
          class="rail-dot"
          :aria-current="activeScene === scene.index ? 'step' : 'false'"
          @click="emit('select-scene', scene.id)"
        >
          <span class="rail-label">{{ t(scene.en, scene.zh) }}</span>
          <span class="rail-pip" aria-hidden="true"></span>
        </button>
      </li>
    </ol>
  </aside>
</template>
