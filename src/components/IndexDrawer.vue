<script setup>
import { computed, ref, watch } from 'vue'
import { ArrowUpRight, Search, X } from '@lucide/vue'
import AppIcon from './AppIcon.vue'
import { CATEGORIES, REPOSITORIES, REPOSITORIES_URL } from '../data/site'
import { t } from '../data/locale'
import { galleries } from '../data/galleries'

defineProps({
  open: { type: Boolean, default: false },
})
const emit = defineEmits(['close', 'visit'])

function visit(event, item) {
  const gallery = galleries.find(g => g.works?.includes(item.name))
  if (!gallery) return
  event.preventDefault()
  emit('visit', gallery.id, item.name)
}

const dialog = ref(null)
const closeButton = ref(null)
const search = ref(null)
const list = ref(null)
const category = ref('all')
const query = ref('')

// The portfolio uses display names (Mini Desk) as well as repository slugs (minidesk-ios).
function normalize(text) {
  return text.toLowerCase().replace(/[\s_-]+/g, '')
}

const filtered = computed(() => {
  const term = normalize(query.value)
  return REPOSITORIES.filter((item) => {
    if (category.value !== 'all' && item.category !== category.value) return false
    return !term || [item.name, item.descEn, item.descZh].some((text) =>
      normalize(text).includes(term),
    )
  })
})

function resetFilters() {
  category.value = 'all'
  query.value = ''
  search.value?.focus()
}

watch([category, query], () => {
  if (list.value) list.value.scrollTop = 0
})

watch(dialog, (modal, _, onCleanup) => {
  if (!modal) return
  const opener = document.activeElement
  const root = document.documentElement
  const previousOverflow = root.style.overflow
  root.style.overflow = 'hidden'

  // Native modal dialogs keep background controls inert. Avoid opening a touch keyboard.
  if (modal.showModal) modal.showModal()
  else modal.open = true
  closeButton.value.focus({ preventScroll: true })

  onCleanup(() => {
    modal.close?.()
    root.style.overflow = previousOverflow
    opener?.focus({ preventScroll: true })
    category.value = 'all'
    query.value = ''
  })
}, { flush: 'post' })
</script>

<template>
  <dialog
    v-if="open"
    id="project-index"
    ref="dialog"
    class="drawer-backdrop"
    role="dialog"
    aria-modal="true"
    aria-labelledby="drawer-title"
    @click.self="emit('close')"
    @cancel.prevent="emit('close')"
    @keydown.esc.prevent="!$event.isComposing && emit('close')"
  >
    <div class="drawer">
      <div class="drawer-head">
        <h2 id="drawer-title">{{ t('All projects', '作品目录') }}</h2>
        <span class="drawer-count" role="status">
          {{ t(`${filtered.length} of ${REPOSITORIES.length}`, `${filtered.length} / ${REPOSITORIES.length} 项`) }}
        </span>
        <button
          ref="closeButton"
          type="button"
          class="drawer-close"
          :aria-label="t('Close project index', '关闭作品目录')"
          @click="emit('close')"
        >
          <X :size="21" aria-hidden="true" />
        </button>
      </div>

      <label class="drawer-search">
        <Search :size="18" aria-hidden="true" />
        <input
          ref="search"
          v-model="query"
          type="search"
          autocomplete="off"
          :aria-label="t('Search by name or description', '搜索作品名称或简介')"
          :placeholder="t('Search by name or description', '搜索作品名称或简介')"
        >
      </label>

      <div class="drawer-filters" role="group" :aria-label="t('Filter by category', '按类别筛选')">
        <button
          v-for="cat in CATEGORIES"
          :key="cat.id"
          type="button"
          :aria-pressed="category === cat.id"
          @click="category = cat.id"
        >{{ t(cat.en, cat.zh) }}</button>
      </div>

      <ul v-if="filtered.length" ref="list" class="drawer-list">
        <li v-for="item in filtered" :key="item.name" class="drawer-row">
          <div class="drawer-main">
            <span class="drawer-name">{{ item.name }}</span>
            <span class="drawer-desc">{{ t(item.descEn, item.descZh) }}</span>
          </div>
          <div class="drawer-actions">
            <a
              v-if="item.liveUrl"
              class="drawer-action primary"
              :href="item.liveUrl"
              @click="visit($event, item)"
              :aria-label="t(`Visit ${item.name}`, `访问 ${item.name}`)"
              target="_blank"
              rel="noopener noreferrer"
            >
              {{ t('Visit', '访问') }}
              <ArrowUpRight :size="15" aria-hidden="true" />
            </a>
            <a
              class="drawer-action"
              :href="item.href"
              :aria-label="t(`View ${item.name} source code`, `查看 ${item.name} 源码`)"
              target="_blank"
              rel="noopener noreferrer"
            >{{ t('Source', '源码') }}</a>
          </div>
        </li>
      </ul>

      <div v-else class="drawer-empty">
        <p>{{ t('No projects match these filters.', '没有找到符合条件的作品。') }}</p>
        <button type="button" @click="resetFilters">
          {{ t('Show all projects', '显示全部作品') }}
        </button>
      </div>

      <div class="drawer-foot">
        <a :href="REPOSITORIES_URL" target="_blank" rel="noopener noreferrer">
          <AppIcon name="github" :size="16" />
          {{ t('View all repositories on GitHub', '在 GitHub 查看全部仓库') }}
          <ArrowUpRight :size="15" aria-hidden="true" />
        </a>
      </div>
    </div>
  </dialog>
</template>

<style scoped>
.drawer-backdrop {
  position: fixed;
  inset: 0;
  z-index: 60;
  width: 100%;
  height: 100%;
  max-width: none;
  max-height: none;
  padding: 0;
  margin: 0;
  border: 0;
  background: transparent;
  color: var(--ink);
}

.drawer-backdrop[open] {
  display: flex;
  justify-content: flex-end;
}

.drawer-backdrop::backdrop {
  background: rgb(4 7 13 / 68%);
  backdrop-filter: blur(6px);
}

.drawer {
  --inset: clamp(20px, 5vw, 36px);
  width: min(100%, 640px);
  display: flex;
  flex-direction: column;
  background: #0e121a;
  border-left: 1px solid var(--hairline);
  padding: max(24px, env(safe-area-inset-top)) var(--inset) max(16px, env(safe-area-inset-bottom));
  overflow-y: auto;
  overscroll-behavior: contain;
}

.drawer button {
  background: none;
  border: 0;
  padding: 0;
  color: var(--muted);
  font-size: 14px;
  min-height: 40px;
}

.drawer-head,
.drawer-filters,
.drawer-row,
.drawer-actions,
.drawer-action,
.drawer-foot a {
  display: flex;
  align-items: center;
}

.drawer-head {
  gap: 12px;
  margin-bottom: 20px;
}

.drawer-head h2 {
  margin: 0;
  font: 400 clamp(26px, 5vw, 32px)/1.25 var(--serif);
}

.drawer-count {
  color: var(--muted);
  font: 12px var(--mono);
}

.drawer-close {
  display: grid;
  place-items: center;
  min-width: 44px;
  margin-left: auto;
  margin-right: -10px;
}

.drawer-search {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-inline: 14px;
  border: 1px solid var(--hairline);
  border-radius: var(--radius);
  color: var(--muted);
  background: var(--surface-subtle);
}

.drawer-search input {
  flex: 1;
  min-width: 0;
  padding: 12px 0;
  font: 16px/1.35 var(--sans);
  color: var(--ink);
  border: 0;
  outline: none;
  background: transparent;
}

.drawer-search input::placeholder {
  color: var(--muted);
}

.drawer-search:focus-within {
  color: var(--accent);
  border-color: currentColor;
}

.drawer-filters {
  flex-wrap: wrap;
  column-gap: 20px;
  margin-top: 12px;
}

.drawer-filters button {
  border-bottom: 2px solid transparent;
}

.drawer-filters button[aria-pressed="true"] {
  color: var(--accent);
  border-color: currentColor;
}

.drawer-list,
.drawer-empty {
  flex: 1;
  min-height: 128px;
  overflow-y: auto;
  list-style: none;
  margin: 0 calc(-1 * var(--inset));
  padding: 0 var(--inset);
  border-block: 1px solid var(--hairline-soft);
}

.drawer-row,
.drawer-actions {
  gap: 18px;
}

.drawer-row {
  position: relative;
  justify-content: space-between;
  padding-block: 18px;
}

.drawer-row + .drawer-row {
  border-top: 1px solid var(--hairline-soft);
}

.drawer-main {
  display: grid;
  gap: 4px;
  overflow-wrap: anywhere;
}

.drawer-name {
  font: 500 16px/1.4 var(--mono);
}

.drawer-desc {
  font-size: 14px;
  line-height: 1.6;
  color: var(--muted);
}

.drawer-actions {
  flex: none;
}

.drawer-action,
.drawer-foot a {
  min-height: 40px;
  font-size: 14px;
  gap: 4px;
  color: var(--ink-soft);
}

/* One tab stop per destination, with the primary link extending over the row. */
.drawer-action:first-child::after {
  content: '';
  position: absolute;
  inset: 0;
}

.drawer-action + .drawer-action {
  position: relative;
}

.drawer-action.primary,
.drawer-empty button,
.drawer-row:has(.drawer-action:first-child:hover) .drawer-name {
  color: var(--accent);
}

.drawer button:hover,
.drawer a:hover {
  color: var(--ink);
}

.drawer-empty {
  text-align: center;
  color: var(--muted);
  padding-top: 32px;
}

.drawer-empty p {
  margin: 0;
}

.drawer-foot a {
  width: fit-content;
  margin-top: 10px;
  gap: 8px;
}

@media (max-width: 520px) {
  .drawer-row {
    display: block;
    padding: 14px 0 6px;
  }

  .drawer-filters {
    column-gap: 16px;
  }

  .drawer-actions {
    gap: 24px;
    margin-top: 2px;
  }

  .drawer-action {
    min-width: 44px;
  }
}

@media (max-height: 500px) {
  .drawer-list,
  .drawer-empty {
    flex: none;
    overflow: visible;
  }
}
</style>
