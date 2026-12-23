<script setup>
import { ref } from 'vue'
import { t, isChinese } from '../data/locale'
import { galleries } from '../data/galleries'
defineProps({ seen: { type: Set, required: true } })

// Anchors on the model in percent, independent of the contents of each gallery.
const anchors = {
  studio: [20, 40],
  playground: [16, 72],
  lab: [29, 12],
  'time-machine': [54.5, 52],
  unfinished: [82, 34],
  window: [77, 72],
}
// The silhouettes follow the paths, staircases and walls in the 960 × 600 plan.
const wings = {
  studio: '70,184 166,126 319,154 309,247 237,305 107,283 70,294',
  playground: '12,319 105,283 305,319 302,480 12,442',
  lab: '169,116 206,12 334,4 391,68 388,140 320,155',
  'time-machine': '391,66 478,10 605,19 666,53 660,279 593,312 551,455 326,442 392,322',
  unfinished: '666,118 786,82 896,150 864,272 666,246',
  window: '606,310 708,250 936,270 938,415 812,557 599,501',
}
const hovering = ref('')
const model = ref(null)
function resetLook() {
  if (model.value) model.value.style.transform = ''
}
function look(event) {
  if (
    !model.value ||
    model.value.closest('.has-world') ||
    event.pointerType !== 'mouse' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
    return
  const el = event.currentTarget
  const rect = el.getBoundingClientRect()
  const x = (event.clientX - rect.left) / rect.width - 0.5
  const y = (event.clientY - rect.top) / rect.height - 0.5
  model.value.style.transform = 'rotateX(' + -y * 4 + 'deg) rotateY(' + x * 5 + 'deg)'
}
</script>
<template>
  <section class="lobby">
    <div class="intro">
      <div class="mono"><i></i> 2021 — 2026</div>
      <h1 v-if="isChinese">好奇心<br />博物馆</h1>
      <h1 class="english" v-else>Museum <br />of <em>Curiosity</em></h1>
      <div class="subtitle">{{ t('好奇心博物馆', 'Museum of Curiosity') }}</div>
      <a class="cta" href="#time-machine"
        >{{ t('Special exhibition', '进入特别展') }} <span>→</span></a
      >
      <span class="caption">{{
        t('One game, five years apart', '和五年前的自己一起开发游戏')
      }}</span>
    </div>
    <nav
      class="site-plan"
      :aria-label="t('Galleries', '展厅导览')"
      @pointermove="look"
      @pointerleave="resetLook"
    >
      <div class="model" ref="model">
        <img
          src="/architecture/museum.webp"
          alt=""
          width="1586"
          height="992"
          fetchpriority="high"
        />
        <svg class="wings" viewBox="0 0 960 600" preserveAspectRatio="none" aria-hidden="true">
          <a
            v-for="g in galleries"
            :key="g.id"
            :href="'#' + g.id"
            tabindex="-1"
            @pointerenter="hovering = g.id"
            @pointerleave="hovering = ''"
          >
            <polygon :points="wings[g.id]" fill="transparent" />
          </a>
        </svg>
        <a
          v-for="(g, i) of galleries"
          :key="g.id"
          class="door"
          :class="{ lit: hovering === g.id }"
          :href="'#' + g.id"
          :data-id="g.id"
          :style="{ left: anchors[g.id][0] + '%', top: anchors[g.id][1] + '%' }"
        >
          <span class="sign"
            ><span class="serial">{{ seen.has(g.id) ? '✓' : '0' + (i + 1) }}</span
            >{{ t(g.en, g.zh) }}</span
          >
        </a>
      </div>
    </nav>
  </section>
</template>
