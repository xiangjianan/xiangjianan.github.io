import { ref, watch, onBeforeUnmount } from 'vue'

// One reversible clock drives the sky, architecture and water. Keep the
// un-eased time so reversing mid-sunset never jumps to the opposite endpoint.
export function useDaylight(night) {
  const phase = ref(Number(night.value))
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')
  let time = phase.value
  let frame
  watch(night, (value) => {
    cancelAnimationFrame(frame)
    const target = Number(value)
    if (reduced?.matches) {
      time = phase.value = target
      return
    }
    let last = performance.now()
    function advance(now) {
      const step = Math.max(0, now - last) / 3200
      last = now
      time = value ? Math.min(1, time + step) : Math.max(0, time - step)
      phase.value = time * time * (3 - 2 * time)
      if (time !== target) frame = requestAnimationFrame(advance)
    }
    frame = requestAnimationFrame(advance)
  })
  onBeforeUnmount(() => cancelAnimationFrame(frame))
  return phase
}
