<script setup>
import { computed, ref, onMounted, onBeforeUnmount, watch, nextTick } from 'vue'
import { ZoomIn, ZoomOut, RotateCcw, ArrowUpRight, ArrowDownLeft, ExternalLink } from '@lucide/vue'
import { t } from '../data/locale'
import { titles } from '../data/galleries'
import PhoneExhibit from './PhoneExhibit.vue'
import '../styles/exhibit.css'

const props = defineProps({ room: Object, works: Array, active: Boolean, saved: Object })
const emit = defineEmits(['remember', 'radio'])
const selected = ref(
  Math.max(
    0,
    props.works.findIndex((item) => item.name === props.saved.name),
  ),
)
const work = computed(() => props.works[selected.value])
const title = computed(() => t(...titles[work.value.name]))
const local = { minidesk: './exhibits/minidesk/index.html', fm: './exhibits/radio/index.html' }
const source = computed(() => local[work.value.name] || work.value.liveUrl)
const initial = props.saved.distance
const open = ref(Number.isFinite(initial) && initial >= 0 && initial <= 1)
const hasOpened = ref(open.value)
const near = ref(open.value ? initial : 0)
function remember(distance) {
  emit('remember', props.room.id, { name: work.value.name, distance })
}
const loaded = ref(false)
const displayed = ref(false)
const retry = ref(0)
const stage = ref(null)
const page = ref(null)
const scroller = ref(null)
const size = ref({ width: 0, height: 0 })
const scale = computed(() => {
  const { width, height } = size.value
  if (!width || !height) return 1
  // A stable 1240px desktop viewport keeps all four vertical columns above
  // Mini Desk's 1180px breakpoint, even as the physical frame changes size.
  if (work.value.name === 'minidesk')
    return Math.max(near.value * 0.65, Math.min(1, width / 1240, height / 650))
  return Math.min(1, width / (window.innerWidth <= 620 ? 360 : 760))
})
const frameWidth = computed(() =>
  Math.max(work.value.name === 'minidesk' ? 1240 : 0, Math.ceil(size.value.width / scale.value)),
)
const viewport = computed(() => ({
  width: frameWidth.value + 'px',
  height: Math.ceil(size.value.height / scale.value) + 'px',
  transform: 'scale(' + scale.value + ')',
}))
watch(
  [size, work],
  () => {
    const el = scroller.value
    if (el && work.value.name === 'minidesk') el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2
  },
  { flush: 'post' },
)
let animation, observer, handoff
function reveal(event) {
  if (work.value.name === 'fm') emit('radio', event.target.contentDocument?.querySelector('audio'))
  loaded.value = true
  clearTimeout(handoff)
  handoff = setTimeout(() => {
    displayed.value = true
  }, 260)
}
function resetPage() {
  clearTimeout(handoff)
  displayed.value = false
  loaded.value = false
}
function stop() {
  cancelAnimationFrame(animation)
}
function travel(to) {
  stop()
  const start = near.value
  const time = performance.now()
  function tick(now) {
    const progress = Math.max(0, Math.min(1, (now - time) / 780))
    near.value = start + (to - start) * (1 - (1 - progress) ** 3)
    if (progress < 1) animation = requestAnimationFrame(tick)
  }
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) near.value = to
  else animation = requestAnimationFrame(tick)
}
function adjust(value) {
  stop()
  near.value = Math.max(0, Math.min(1, value))
  remember(near.value)
}
function enter(index) {
  if (index !== selected.value) {
    resetPage()
    selected.value = index
  }
  const distance =
    !open.value || near.value < 0.25 ? (work.value.name === 'minidesk' ? 0.98 : 0.9) : near.value
  remember(distance)
  if (distance !== near.value) travel(distance)
  hasOpened.value = true
  open.value = true
  nextTick(() => {
    const top = stage.value.getBoundingClientRect().top
    // Keep the room title and the distance control in reach on short screens.
    const margin = Math.min(110, Math.max(0, window.innerHeight * 0.28 - 58))
    if (top < 0 || (top > margin && window.innerHeight < 850 && window.innerWidth > 800)) {
      window.scrollTo({
        top: Math.max(0, window.scrollY + top - margin),
        behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
          ? 'instant'
          : 'smooth',
      })
    }
  })
}
function leave() {
  open.value = false
  remember(null)
  travel(0)
  nextTick(() => stage.value.querySelector('.enter-work')?.focus({ preventScroll: true }))
}
function onKey(e) {
  if (props.active && e.key === 'Escape' && open.value && !document.querySelector('dialog[open]'))
    leave()
}
function reload() {
  resetPage()
  retry.value++
}
defineExpose({
  id: props.room.id,
  visit(name) {
    const index = props.works.findIndex((w) => w.name === name)
    if (index !== -1) enter(index)
  },
})
watch(page, (el) => {
  if (!el) return
  if (typeof ResizeObserver === 'undefined') {
    size.value = { width: el.clientWidth || 1024, height: el.clientHeight || 640 }
    return
  }
  observer = new ResizeObserver(([entry]) => {
    if (entry.contentRect.width && entry.contentRect.height) size.value = entry.contentRect
  })
  observer.observe(el)
})
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => {
  clearTimeout(handoff)
  stop()
  observer?.disconnect()
  window.removeEventListener('keydown', onKey)
})
</script>

<template>
  <div
    ref="stage"
    class="chamber exhibit"
    :class="{ desk: work.name === 'minidesk' }"
    :style="{ '--near': near }"
  >
    <img
      class="architecture"
      :src="'./architecture/' + room.id + '.webp'"
      alt=""
      fetchpriority="high"
    />
    <div class="framed" :class="{ live: hasOpened }">
      <img class="plate" :src="'./plates/' + room.cover + '.jpg'" alt="" />
      <div v-if="hasOpened" class="work-page" ref="page" :inert="!open">
        <PhoneExhibit v-if="work.name === 'minidesk-ios'" />
        <template v-else>
          <div
            v-if="!displayed"
            class="work-poster"
            :style="
              selected === 0 ? { backgroundImage: 'url(./plates/' + room.cover + '.jpg)' } : {}
            "
          >
            <span v-if="!loaded" role="status">{{ t('Loading', '载入中') }} · {{ title }}</span>
          </div>
          <div class="page-scroll" ref="scroller" :class="{ ready: loaded }">
            <div
              :style="{ width: Math.floor(frameWidth * scale) + 'px', height: size.height + 'px' }"
            >
              <iframe
                v-if="size.width"
                :key="work.name + retry"
                :title="title"
                :src="source"
                :style="viewport"
                sandbox="allow-scripts allow-same-origin allow-forms allow-downloads allow-modals"
                :allow="work.name === 'finger' ? 'camera' : undefined"
                referrerpolicy="strict-origin-when-cross-origin"
                @load="reveal"
              ></iframe>
            </div>
          </div>
        </template>
      </div>
      <button
        v-if="!open"
        class="enter-work"
        :aria-label="t('Approach ', '靠近') + title"
        @click="enter(selected)"
      >
        <span><ZoomIn :size="15" />{{ t('Move closer', '靠近体验') }}</span>
      </button>
    </div>
  </div>
  <div
    v-if="open"
    class="view-controls"
    role="group"
    :aria-label="t('Viewing distance', '观看距离')"
  >
    <span class="view-name" aria-live="polite"
      >{{ title
      }}<small v-if="work.name === 'minidesk'">{{ t('Offline edition', '离线版') }}</small></span
    >
    <button @click="adjust(near - 0.1)" :aria-label="t('Move back', '拉远')">
      <ZoomOut :size="17" />
    </button>
    <input
      type="range"
      min="0"
      max="1"
      step="any"
      :value="near"
      :aria-label="t('Viewing distance', '观看距离')"
      @input="adjust(+$event.target.value)"
    />
    <button @click="adjust(near + 0.1)" :aria-label="t('Move closer', '拉近')">
      <ZoomIn :size="17" />
    </button>
    <button
      v-if="work.name !== 'minidesk-ios'"
      @click="reload"
      :title="t('Reload work', '重新加载作品')"
    >
      <RotateCcw :size="15" />
    </button>
    <div class="view-actions">
      <a
        class="external-work"
        :href="work.liveUrl"
        target="_blank"
        rel="noopener noreferrer"
        :title="t('Open in new tab', '在新标签页打开')"
        :aria-label="t('Open in new tab', '在新标签页打开')"
      >
        <ArrowUpRight :size="17" /><span>{{ t('New tab', '新标签页') }}</span>
      </a>
      <button
        class="return-work"
        :aria-label="t('Return to gallery', '返回展厅')"
        :title="t('Return to gallery', '返回展厅')"
        @click="leave"
      >
        <ArrowDownLeft :size="17" /><span
          >{{ t('Back', '返回')
          }}<span class="action-detail">{{ t(' to gallery', '展厅') }}</span></span
        >
      </button>
    </div>
  </div>
  <small
    class="pan-hint"
    v-if="open && work.name === 'minidesk' && frameWidth * scale > size.width + 1"
    >{{ t('Offline edition · Swipe sideways to explore', '离线版 · 左右滑动查看桌面') }}</small
  >
  <div class="collection">
    <article v-for="(w, i) in works" :key="w.name" class="work">
      <a
        class="external-work"
        :href="w.liveUrl"
        target="_blank"
        rel="noopener noreferrer"
        :title="t('Open in new tab', '在新标签页打开')"
        :aria-label="t('Open in new tab: ', '在新标签页打开') + t(...titles[w.name])"
        ><ExternalLink :size="15"
      /></a>
      <button :aria-pressed="hasOpened && selected === i" @click="enter(i)">
        <h3>{{ t(...titles[w.name]) }}</h3>
        <p>{{ t(w.descEn, w.descZh) }}</p>
      </button>
    </article>
  </div>
</template>
