<script setup>
import { ref } from 'vue'
import { t } from '../data/locale'
import { APP_STORE_URL } from '../data/site'

const screenshots = [
  ['01-reminders', 'Reminders', '提醒'],
  ['02-notes', 'Notes', '随手记'],
  ['03-history', 'History', '历史'],
]
const current = ref(0)
const copied = ref(false)
const showURL = ref(false)
async function copy() {
  try {
    await navigator.clipboard.writeText(APP_STORE_URL)
    copied.value = true
  } catch {
    showURL.value = true
  }
}
</script>
<template>
  <div class="phone-exhibit">
    <img
      class="phone-shot"
      :src="'./exhibits/ios/' + screenshots[current][0] + '.webp'"
      :alt="
        t('iPhone screenshot', 'iPhone 实机截图') +
        ' · ' +
        t(screenshots[current][1], screenshots[current][2])
      "
    />
    <section>
      <small>MINI DESK　/　iOS</small>
      <h3>{{ t('Capture on the go', '先记下来，回到桌面再继续') }}</h3>
      <div class="phone-tabs">
        <button
          v-for="([id, en, zh], i) in screenshots"
          :key="id"
          :aria-pressed="current === i"
          @click="current = i"
        >
          {{ t(en, zh) }}
        </button>
      </div>
      <img
        class="store-code"
        src="/exhibits/ios/store.svg"
        :alt="t('Scan to open the App Store', '扫码前往 App Store')"
      />
      <button class="copy-store" @click="copy">
        {{
          copied ? t('Link copied', '链接已复制') : t('Copy App Store link', '复制 App Store 链接')
        }}
      </button>
      <input
        v-if="showURL"
        readonly
        :value="APP_STORE_URL"
        @focus="$event.target.select()"
        aria-label="App Store"
      />
    </section>
  </div>
</template>
<style scoped>
.phone-exhibit {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #f1f6ff, #fbf1df);
  gap: 6%;
  container-type: size;
  overflow: hidden;
}
.phone-shot {
  height: 90%;
  max-width: 46%;
  object-fit: contain;
  filter: drop-shadow(0 7px 10px #23344f28);
  border-radius: 4cqh;
}
section {
  max-width: 44%;
  display: grid;
  justify-items: start;
  gap: clamp(8px, 4cqh, 32px);
}
small {
  font: 11px var(--mono);
  letter-spacing: 0.1em;
  color: #785738;
}
.phone-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}
.phone-tabs button,
.copy-store {
  font-size: 13px;
  padding: 6px 10px;
  border-radius: 30px;
  background: #ffffffad;
}
.phone-tabs button[aria-pressed='true'] {
  background: #36332f;
  color: white;
}
.store-code {
  width: min(22cqh, 115px);
}
input {
  width: 100%;
  min-width: 0;
}
@container (max-width:560px) {
  section {
    gap: 10px;
  }
  .phone-tabs {
    flex-direction: column;
  }
  .phone-tabs button,
  .copy-store {
    font-size: 12px;
  }
}
@container (height < 300px) {
  .store-code,
  .copy-store,
  small {
    display: none;
  }
}
</style>
