<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import AppIcon from './AppIcon.vue'
import { CATEGORIES, REPOSITORIES, REPOSITORIES_URL } from '../data/site'
import { t } from '../data/locale'

const props = defineProps({
  open: { type: Boolean, default: false },
})

const emit = defineEmits(['close'])

const category = ref('all')

const filtered = computed(() =>
  category.value === 'all'
    ? REPOSITORIES
    : REPOSITORIES.filter((item) => item.category === category.value),
)

function onKeydown(e) {
  if (props.open && e.key === 'Escape') emit('close')
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <div v-if="open" class="drawer-backdrop" @click.self="emit('close')">
    <div
      class="drawer"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-title"
    >
      <div class="drawer-head">
        <div>
          <span class="eyebrow">{{ t('COMPLETE ARCHIVE', '完整作品索引') }}</span>
          <h2 id="drawer-title">{{ t('Index', '目录') }}</h2>
        </div>
        <button
          type="button"
          class="drawer-close"
          :aria-label="t('Close index', '关闭目录')"
          @click="emit('close')"
        >
          {{ t('Close', '关闭') }}
        </button>
      </div>

      <div class="drawer-filters" role="group" :aria-label="t('Filter by category', '按类别筛选')">
        <button
          v-for="cat in CATEGORIES"
          :key="cat.id"
          type="button"
          :aria-pressed="category === cat.id"
          @click="category = cat.id"
        >
          {{ t(cat.en, cat.zh) }}
        </button>
      </div>

      <p class="drawer-count" role="status">
        {{ t(`${filtered.length} works`, `共 ${filtered.length} 项`) }}
      </p>

      <ul class="drawer-list">
        <li v-for="item in filtered" :key="item.name" class="drawer-row">
          <a
            class="drawer-main"
            :href="item.liveUrl || item.href"
            target="_blank"
            rel="noopener noreferrer"
          >
            <span class="drawer-name">{{ item.name }}</span>
            <span class="drawer-desc">{{ t(item.descEn, item.descZh) }}</span>
          </a>
          <div class="drawer-actions">
            <a
              v-if="item.liveUrl"
              class="drawer-action primary"
              :href="item.liveUrl"
              :aria-label="`Preview ${item.name}`"
              target="_blank"
              rel="noopener noreferrer"
            >{{ t('Visit', '访问') }}</a>
            <a
              class="drawer-action"
              :href="item.href"
              :aria-label="`View ${item.name} source code`"
              target="_blank"
              rel="noopener noreferrer"
            >{{ t('Source', '源码') }}</a>
          </div>
        </li>
      </ul>

      <div class="drawer-foot">
        <a :href="REPOSITORIES_URL" target="_blank" rel="noopener noreferrer">
          {{ t('View all repositories on GitHub', '在 GitHub 查看全部开源仓库') }}
          <AppIcon name="arrow-up-right" :size="12" />
        </a>
      </div>
    </div>
  </div>
</template>
