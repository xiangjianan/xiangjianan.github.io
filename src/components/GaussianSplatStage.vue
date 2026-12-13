<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Pause, Play, Rotate3d } from '@lucide/vue'
import { createGaussianSplatEngine } from '../webgl/gaussianSplatEngine'
import { t } from '../data/locale'

const props = defineProps({
  activeScene: { type: Number, default: 0 },
  sceneProgress: { type: Number, default: 0 },
  scrollProgress: { type: Number, default: 0 },
  pulseCount: { type: Number, default: 0 },
  suspended: { type: Boolean, default: false },
})
const emit = defineEmits(['ready'])
const canvas = ref(null)
const ready = ref(false)
const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)')
const paused = ref(!!motion?.matches)
let engine
let drag = null

function onPointerDown(event) {
  if (!engine || event.button !== 0 || !event.isPrimary) return
  canvas.value.setPointerCapture(event.pointerId)
  drag = {
    id: event.pointerId,
    x: event.clientX,
    y: event.clientY,
    pendingDirection: event.pointerType === 'touch',
  }
}

function onPointerMove(event) {
  if (!engine || !event.isPrimary) return
  if (event.pointerId === drag?.id) {
    const dx = event.clientX - drag.x
    const dy = event.clientY - drag.y
    // Let the browser own vertical swipes. A touch can move several pixels
    // before pan-y cancels pointer capture, which would otherwise tilt the art.
    if (drag.pendingDirection) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return
      if (Math.abs(dy) >= Math.abs(dx)) {
        drag = null
        return
      }
      drag.pendingDirection = false
    }
    engine.orbitBy(dx, event.pointerType === 'touch' ? 0 : dy)
    drag.x = event.clientX
    drag.y = event.clientY
  } else if (!paused.value && event.pointerType === 'mouse') {
    engine.setPointer(event.clientX / innerWidth * 2 - 1, event.clientY / innerHeight * 2 - 1)
  }
}

function resize() {
  engine?.resize()
}

function onMotionChange(event) {
  paused.value = event.matches
}

function mountStage() {
  if (!window.WebGL2RenderingContext) return
  try {
    engine = createGaussianSplatEngine(canvas.value, { paused: paused.value || props.suspended })
    engine?.setScroll(props.sceneProgress, props.scrollProgress)
  } catch {
    engine = null
  }
  ready.value = Boolean(engine)
  emit('ready', ready.value)
}

function disposeStage() {
  drag = null
  engine?.destroy()
  engine = null
  ready.value = false
  emit('ready', false)
}

watch([() => props.sceneProgress, () => props.scrollProgress], ([scene, scroll]) => {
  engine?.setScroll(scene, scroll)
})
watch(() => props.activeScene, () => engine?.triggerPulse(0.65))
watch(() => props.pulseCount, () => engine?.triggerPulse(0.85))
watch([paused, () => props.suspended], ([stopped, suspended]) => engine?.setPaused(stopped || suspended))

onMounted(() => {
  mountStage()
  motion?.addEventListener('change', onMotionChange)
  window.addEventListener('resize', resize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', resize)
  motion?.removeEventListener('change', onMotionChange)
  engine?.destroy()
})
</script>

<template>
  <div class="stage">
    <canvas
      ref="canvas"
      class="stage-canvas"
      aria-hidden="true"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @lostpointercapture="drag = null"
      @webglcontextlost.prevent="disposeStage"
      @webglcontextrestored="mountStage"
    ></canvas>
  </div>
  <div v-if="ready" class="stage-controls">
    <span class="drag-hint">
      <Rotate3d :size="17" :stroke-width="1.45" aria-hidden="true" />
      {{ t('Drag to rotate', '拖动旋转') }}
    </span>
    <button
      type="button"
      :aria-label="paused ? t('Play animation', '播放动画') : t('Pause animation', '暂停动画')"
      :title="paused ? t('Play animation', '播放动画') : t('Pause animation', '暂停动画')"
      @click="paused = !paused"
    >
      <component :is="paused ? Play : Pause" :size="13" fill="currentColor" aria-hidden="true" />
    </button>
  </div>
</template>
