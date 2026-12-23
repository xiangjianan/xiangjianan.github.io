<script setup>
import { ref } from 'vue'
import { t, isChinese } from '../data/locale'
import { galleries } from '../data/galleries'
defineProps({ seen: { type: Set, required: true } })

// Anchors on the model in percent, independent of the contents of each gallery.
const anchors = {
  studio: [31.75, 36.98],
  playground: [23.9, 59.72],
  lab: [35.75, 20.46],
  'time-machine': [54.06, 44.1],
  unfinished: [79.48, 36.06],
  window: [74.23, 64.99],
}
// The silhouettes follow the paths, staircases and walls in the 960 × 600 plan.
const wings = {
  studio: '175,193 316,150 391,181 392,278 246,296 181,271',
  playground: '76,329 180,270 309,288 311,431 72,407',
  lab: '244,105 285,87 309,18 367,22 407,93 398,175 308,151 247,186',
  'time-machine': '393,80 530,32 638,71 624,284 554,322 485,450 318,436 424,291',
  unfinished: '635,151 741,127 890,149 867,318 658,295 631,230',
  window: '661,295 873,321 844,522 537,475 545,410',
}
const hovering = ref('')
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
    <nav class="site-plan" :aria-label="t('Galleries', '展厅导览')">
      <div class="model">
        <img
          src="/architecture/museum.webp"
          alt=""
          width="1988"
          height="1416"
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
