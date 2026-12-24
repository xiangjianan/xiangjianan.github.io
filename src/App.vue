<script setup>
import { computed, ref, onMounted, onBeforeUnmount, defineAsyncComponent } from 'vue'
import { ArrowLeft, ArrowRight, Moon, Sun } from '@lucide/vue'
import IndexDrawer from './components/IndexDrawer.vue'
import MuseumEntrance from './components/MuseumEntrance.vue'
import GalleryWork from './components/GalleryWork.vue'
import TimeMachine from './components/TimeMachine.vue'
import { t, isChinese, toggleLocale } from './data/locale'
import { REPOSITORIES, SCENES, ASSISTANT_EMAIL, GITHUB_URL } from './data/site'
import { galleries } from './data/galleries'
import { useDaylight } from './composables/useDaylight'
import { useMuseumCamera } from './composables/useMuseumCamera'
import './styles/museum.css'
import './styles/night.css'
import { drawStars } from './museum/stars'

const SpatialArchive = defineAsyncComponent(() => import('./SpatialArchive.vue'))
const route = ref(location.hash.slice(1))
const archive = computed(() => SCENES.some((s) => s.id === route.value))
const drawer = ref(false)
const galleryViews = ref([])
const galleryWork = computed(() => galleryViews.value.find((view) => view.id === room.value?.id))
const viewKey = 'xiangjianan:museum-views'
const views = ref({})
try {
  const saved = JSON.parse(localStorage.getItem(viewKey))
  if (saved && typeof saved === 'object') views.value = saved
} catch {
  /* Use in-memory preferences. */
}
function remember(id, view) {
  views.value[id] = view
  views.value.distance = view.distance
  try {
    localStorage.setItem(viewKey, JSON.stringify(views.value))
  } catch {
    /* The current visit still retains every room. */
  }
}
let pendingWork
function openWork(id, name) {
  drawer.value = false
  if (room.value?.id === id) {
    galleryWork.value?.visit(name)
  } else {
    pendingWork = { id, name }
    location.hash = id
  }
}
function arrive() {
  if (pendingWork && pendingWork.id === room.value?.id && galleryWork.value) {
    galleryWork.value.visit(pendingWork.name)
    pendingWork = null
  }
}
const museum = ref(null)
const room = computed(() => galleries.find((g) => g.id === route.value))
const vStars = { mounted: drawStars }
const themeKey = 'xiangjianan:museum-night'
const scheme = window.matchMedia?.('(prefers-color-scheme: dark)') ?? { matches: false }
let manualTheme = null
try {
  manualTheme = localStorage.getItem(themeKey)
} catch {
  /* Storage may be disabled. */
}
const night = ref(manualTheme === null ? scheme.matches : manualTheme === '1')

const phase = useDaylight(night)

function followSystem() {
  if (manualTheme === null) night.value = scheme.matches
}
scheme.addEventListener?.('change', followSystem)
onBeforeUnmount(() => scheme.removeEventListener?.('change', followSystem))

function toggleNight() {
  manualTheme = night.value ? '0' : '1'
  night.value = manualTheme === '1'
  try {
    localStorage.setItem(themeKey, manualTheme)
  } catch {
    /* Keep this visit's choice in memory. */
  }
}
const connectRadio = useMuseumCamera(museum, room, phase, arrive)
const seen = ref(new Set())
const fromLobby = ref(false)
function visit() {
  route.value = location.hash.slice(1)
  if (room.value) seen.value.add(room.value.id)
}
function navigate() {
  drawer.value = false
  fromLobby.value =
    !room.value &&
    !!museum.value?.classList.contains('has-world') &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  visit()
  if (pendingWork?.id !== room.value?.id) pendingWork = null
  if (!archive.value) window.scrollTo({ top: 0, behavior: 'instant' })
}
visit()
onMounted(() => window.addEventListener('hashchange', navigate))
onBeforeUnmount(() => window.removeEventListener('hashchange', navigate))
// Append in visit order. Moving even a keyed iframe to another DOM position
// would reset its browsing context and interrupt a playing station.
const visited = computed(() =>
  Array.from(seen.value, (id) => {
    const gallery = galleries.find((g) => g.id === id)
    return {
      gallery,
      works: (gallery.works ?? [])
        .map((name) => REPOSITORIES.find((w) => w.name === name))
        .filter(Boolean),
    }
  }),
)
const previous = computed(
  () => galleries[(galleries.indexOf(room.value) + galleries.length - 1) % galleries.length],
)
const next = computed(() => galleries[(galleries.indexOf(room.value) + 1) % galleries.length])
</script>
<template>
  <SpatialArchive v-if="archive" />
  <div v-else id="xjn-muse" ref="museum" @arrived="arrive" :data-night="phase >= 0.5 || null">
    <div v-if="phase > 0" class="sky" aria-hidden="true" :style="{ '--phase': phase }">
      <div class="sunset"></div>
      <div class="night-sky"></div>
      <canvas class="stars" v-stars />
    </div>
    <canvas class="world" aria-hidden="true"></canvas>
    <header class="bar" :data-dusk="phase >= 0.29 || null">
      <a class="brand" href="#museum">
        <img src="/observatory.svg" width="34" height="34" alt="" />
        项佳男 <span class="mono wide">XIANG JIANAN</span>
      </a>
      <nav class="row">
        <a href="#museum" v-if="room">{{ t('Map', '回序厅') }}</a>
        <button @click="drawer = true" aria-haspopup="dialog">
          {{ t('All works', '作品目录') }}
        </button>
        <button
          class="theme-switch"
          @click="toggleNight"
          :title="night ? t('Switch to day', '切换到白天') : t('Switch to night', '切换到夜间')"
        >
          <Sun v-if="night" :size="18" /><Moon v-else :size="18" />
        </button>
        <button @click="toggleLocale">{{ isChinese ? 'EN' : '中文' }}</button>
      </nav>
    </header>
    <main>
      <MuseumEntrance key="museum" v-if="!room" :seen="seen" />
      <section
        v-for="{ gallery, works } in visited"
        :key="gallery.id"
        v-show="gallery.id === room?.id"
        :class="{ show: gallery.id === room?.id }"
        :data-room="gallery.id"
      >
        <nav v-if="gallery.id === room?.id" class="passage">
          <a :aria-label="t(previous.en, previous.zh)" :href="'#' + previous.id"
            ><ArrowLeft aria-hidden="true" :stroke-width="1.7" /><span>{{
              t(previous.en, previous.zh)
            }}</span></a
          >
          <h1>
            <small>0{{ galleries.indexOf(room) + 1 }}</small
            >{{ t(room.en, room.zh) }}
          </h1>
          <a :aria-label="t(next.en, next.zh)" :href="'#' + next.id"
            ><span>{{ t(next.en, next.zh) }}</span
            ><ArrowRight aria-hidden="true" :stroke-width="1.7"
          /></a>
        </nav>
        <TimeMachine v-if="gallery.games" :from-lobby="fromLobby" />
        <GalleryWork
          ref="galleryViews"
          v-else-if="works.length && gallery.cover"
          :room="gallery"
          :active="gallery.id === room?.id"
          :saved="views[gallery.id] ?? { distance: views.distance }"
          @remember="remember"
          @radio="connectRadio"
          :works="works"
        />
        <template v-else>
          <div class="chamber">
            <img
              class="architecture"
              :src="'./architecture/' + gallery.id + '.webp'"
              alt=""
              fetchpriority="high"
            />
            <div v-if="gallery.drafts" class="sketches" aria-hidden="true">
              <img v-for="n of [1, 2]" :key="n" :src="'./plates/sketch-' + n + '.svg'" alt="" />
            </div>
          </div>
          <div v-if="gallery.drafts" class="drafts">
            <article>
              <span class="mono red">02.05　/　BLIND SPOT</span>
              <h3>{{ t('Blind spot', '盲点模式') }}</h3>
              <p>
                {{
                  t(
                    'A moving mask hides parts of the board. Can you predict where the next number will reappear?',
                    '棋盘上随机生成一块盲区。圆形遮罩缓慢移动，或让矩形遮罩来回扫描，玩家需要预判数字的位置。',
                  )
                }}
              </p>
            </article>
            <article>
              <span class="mono red">02.02　/　FEVER</span>
              <h3>{{ t('Fever mode', '暴走模式') }}</h3>
              <p>
                {{
                  t(
                    'A streak of 20 correct taps freezes time for five seconds, highlights the next number and expands its tap area.',
                    '连续点对 20 次，倒计时停住 5 秒。下一个数字自动亮起，可点击的范围随之扩大。',
                  )
                }}
              </p>
            </article>
            <small
              >{{
                t(
                  'Two unimplemented proposals from the Find Numbers design notes',
                  '摘自《数一数噻》玩法建议文档 · 两项尚未实装的构想',
                )
              }}　/　2026.02.15</small
            >
          </div>
        </template>
      </section>
    </main>
    <footer class="foot">
      <span class="guide"
        >{{ t('Visited', '已探索') }}　{{ seen.size }} / 6
        <i v-for="g in galleries" :key="g.id" :class="{ visited: seen.has(g.id) }"></i>
      </span>
      <div class="row">
        <a v-if="room" href="#museum">{{ t('Map', '展厅导览') }}</a
        ><a :href="GITHUB_URL" target="_blank" rel="noopener">GitHub ↗</a
        ><a :href="'mailto:' + ASSISTANT_EMAIL">{{ t('Email assistant', '联系助理') }}</a>
      </div>
    </footer>
  </div>
  <IndexDrawer :open="drawer" @visit="openWork" @close="drawer = false" />
</template>
