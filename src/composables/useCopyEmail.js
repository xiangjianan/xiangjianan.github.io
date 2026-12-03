import { onBeforeUnmount, ref } from 'vue'
import { EMAIL } from '../data/site'

export function useCopyEmail() {
  const copied = ref(false)
  let timer = null

  async function copyEmail() {
    let ok = false
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(EMAIL)
        ok = true
      }
    } catch {
      ok = false
    }

    if (!ok && typeof document !== 'undefined') {
      try {
        const input = document.createElement('textarea')
        input.value = EMAIL
        input.setAttribute('readonly', '')
        input.style.position = 'fixed'
        input.style.opacity = '0'
        document.body.appendChild(input)
        input.select()
        ok = document.execCommand('copy')
        document.body.removeChild(input)
      } catch {
        ok = false
      }
    }

    if (ok) {
      copied.value = true
      clearTimeout(timer)
      timer = setTimeout(() => {
        copied.value = false
      }, 2200)
    } else if (typeof window !== 'undefined') {
      window.location.href = `mailto:${EMAIL}`
    }
  }

  onBeforeUnmount(() => clearTimeout(timer))

  return { copied, copyEmail }
}
