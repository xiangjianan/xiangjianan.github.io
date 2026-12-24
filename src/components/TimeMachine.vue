<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { t } from '../data/locale'
const props = defineProps({ fromLobby: Boolean })
// Reserve both frames immediately, then stagger the game engines after takeoff.
const gamesReady = ref(props.fromLobby ? 0 : 2)
const timers = []
const screen = ref(null)
const solo = ref(0)
const scale = ref(1)
const loaded = ref({})
let observer
onMounted(() => {
  if (props.fromLobby) {
    timers.push(setTimeout(() => (gamesReady.value = 1), 360))
    timers.push(setTimeout(() => (gamesReady.value = 2), 640))
  }
  if (typeof ResizeObserver === 'undefined') return
  observer = new ResizeObserver(([entry]) => {
    if (entry.contentRect.width) scale.value = entry.contentRect.width / 390
  })
  observer.observe(screen.value)
})
onBeforeUnmount(() => {
  timers.forEach(clearTimeout)
  observer?.disconnect()
})
</script>
<template>
  <h2 class="special-title">{{ t('One game, five years apart', '和五年前的自己一起开发游戏') }}</h2>
  <div class="time-hall" :class="{ 'single-game': solo }">
    <div class="comparison" :class="{ solo }">
      <article v-show="!solo || solo === 1">
        <div class="edition">
          <span>2021</span> {{ t('Find 1 to 100', '从 1 找到 100') }}
          <button @click="solo = solo ? 0 : 1">
            {{ solo ? t('Compare', '返回对比') : t('Solo', '单独玩') }} {{ solo ? '↙' : '↗' }}
          </button>
        </div>
        <div class="game-shell">
          <iframe
            v-if="gamesReady >= 1"
            :class="{ loaded: loaded[2021] }"
            @load="loaded[2021] = true"
            title="2021 · 从 1 找到 100"
            src="./exhibits/2021/index.html"
          ></iframe>
        </div>
        <p>
          {{
            t(
              'Start at 1 and find all 100 numbers. Normal mode marks each correct tap. Master mode leaves no trace.',
              '从 1 开始，按顺序找到 100。普通模式会留下橙色印记，大师模式要自己记住找过的数字。',
            )
          }}
        </p>
      </article>
      <article v-show="!solo || solo === 2">
        <div class="edition">
          <span>2026</span> {{ t('Find Numbers', '数一数噻') }}
          <button @click="solo = solo ? 0 : 2">
            {{ solo ? t('Compare', '返回对比') : t('Solo', '单独玩') }} {{ solo ? '↙' : '↗' }}
          </button>
        </div>
        <div class="game-shell modern" ref="screen">
          <iframe
            v-if="gamesReady >= 2"
            :class="{ loaded: loaded[2026] }"
            @load="loaded[2026] = true"
            title="2026 · 数一数噻"
            src="./exhibits/2026/index.html"
            :style="{ transform: 'scale(' + scale + ')' }"
          ></iframe>
        </div>
        <p>
          {{
            t(
              'Choose timed, free or memory mode, then start a level. This is the original WeChat game running in a browser.',
              '选择限时、自由或记忆接力，再点开始闯关。这里运行的是微信小游戏的浏览器版本。',
            )
          }}
        </p>
      </article>
    </div>
  </div>
  <details class="archive">
    <summary>
      {{ t('From a grid to polygons · Development notes', '从方格到多边形 · 开发档案') }}
    </summary>
    <p>
      {{
        t(
          '13 Aug 2021 · A jQuery loop picks a random number from a list, removes it and repeats until all 100 cells are filled.',
          '2021 年 8 月 13 日 · 初版用 jQuery 一行行生成棋盘。每放下一个数字，就把它从候选数组里移走，直到填满十行。',
        )
      }}
      <code>6e315a4</code>
    </p>
    <p>
      {{
        t(
          '18 Dec 2026 · The AI-developed WeChat edition draws polygons on a canvas. Memory relay hides the remaining numbers after the first tap.',
          '2026 年 12 月 18 日 · 由 AI 开发的微信版改用 Canvas 绘制多边形。记忆接力把初版的记忆挑战又推进了一步，点下 1 后，其他数字也会藏起来。',
        )
      }}
      <code>8381c02</code>
    </p>
  </details>
  <blockquote>
    {{
      t(
        'When ideas get easier to build, where should we spend our time?',
        '当实现一个想法越来越容易，人应该把更多时间花在哪里？',
      )
    }}
  </blockquote>
</template>
