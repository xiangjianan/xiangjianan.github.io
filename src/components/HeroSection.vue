<script setup>
import AppIcon from './AppIcon.vue'
import { EMAIL } from '../data/site'
import { t } from '../data/locale'
import { useCopyEmail } from '../composables/useCopyEmail'

const { copied, copyEmail } = useCopyEmail()
</script>

<template>
  <section id="field" class="arrival" aria-labelledby="arrival-title">
    <div class="container arrival-inner">
      <div class="arrival-body">
        <p class="eyebrow" v-reveal>
          {{ t('XIANGJIANAN · IDEAS & FORM', 'XIANGJIANAN · 创意与形态') }}
        </p>

        <h1 id="arrival-title" v-reveal="70">
          {{ t('Ideas before mediums,', '先有念头，再找形态，') }}
          <br>
          <em>{{ t('made for quiet delight and a spark.', '为片刻的愉悦与启发而作。') }}</em>
        </h1>

        <p class="arrival-prose" v-reveal="140">
          {{
            t(
              'I’m xiangjianan. Web pages, apps, and AI are only mediums I happen to pass through. What draws me is creativity itself — whether it becomes an interface, a sound, a painting, or a physical object, I hope it brings genuine delight, lifts a moment, and leaves a spark behind.',
              '我是 xiangjianan。网页、应用与 AI 只是沿途经过的媒介，而非终点。我真正着迷的是创意本身——它今天是一段交互或一种声音，明天也许是一幅画、一件实物；无论何种形态，都希望它能带来真实的愉悦，让人停顿片刻，有所启发。',
            )
          }}
        </p>

        <div class="arrival-actions" v-reveal="200">
          <a class="action-enter" href="#desk">
            <span>{{ t('Step inside', '向下漫游') }}</span>
            <AppIcon name="arrow-down" :size="13" />
          </a>

          <button
            type="button"
            class="action-mail"
            :aria-label="t(`Copy email address ${EMAIL}`, `复制邮箱地址 ${EMAIL}`)"
            @click="copyEmail"
          >
            <AppIcon :name="copied ? 'check' : 'copy'" :size="13" />
            <span>{{ copied ? t('Copied', '已复制邮箱') : EMAIL }}</span>
          </button>
        </div>
      </div>

      <p class="arrival-hint" v-reveal="260">
        {{ t('Drag anywhere to orbit the 3D Gaussian field · Scroll to wander', '拖拽空白处旋转 3D 高斯场 · 滚动页面感受形态流转') }}
      </p>
    </div>
  </section>
</template>
