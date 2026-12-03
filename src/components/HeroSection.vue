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
          {{ t('XIANGJIANAN · INDEPENDENT BUILDER', 'XIANGJIANAN · 独立开发者 & AI 探索者') }}
        </p>

        <h1 id="arrival-title" v-reveal="70">
          {{ t('Quiet instruments,', '做安静的器物，') }}
          <br>
          <em>{{ t('shaped by curiosity & AI.', '也用 AI 探索好奇的边界。') }}</em>
        </h1>

        <p class="arrival-prose" v-reveal="140">
          {{
            t(
              'I’m xiangjianan. I craft local-first tools, multi-model AI workspaces, and small interactive experiments across Web and iOS — built to be lived with quietly, not just put on display.',
              '我是 xiangjianan。在 Web 与 iOS 上制作本地优先的日常工具、多模型 AI 对话空间，以及出于好奇生长出来的小实验——希望它们是被真正使用和陪伴的器物，而不只是展示柜里的样本。',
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
        {{ t('Drag anywhere to orbit the 3D Gaussian field · Scroll to shift formations', '拖拽空白处旋转 3D 高斯场 · 滚动页面感受形态流转') }}
      </p>
    </div>
  </section>
</template>
