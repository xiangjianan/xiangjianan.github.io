import { ref } from 'vue'

// Deterministic scroll-driven tracker for spatial chapters.
// Replaces narrow IntersectionObserver slivers (which can miss fast scrolls or
// varying viewport heights) with direct bounding-rect measurement, exposing:
// - activeSection: ID of the section currently at the reading band
// - sceneProgress: continuous fractional index across sections (0 .. N-1)
// - scrollProgress: normalized page scroll progress (0 .. 1)
export function useActiveSection(sectionIds) {
  const activeSection = ref(sectionIds[0] || '')
  const sceneProgress = ref(0)
  const scrollProgress = ref(0)

  let rafId = 0

  function measure() {
    rafId = 0
    if (typeof window === 'undefined' || typeof document === 'undefined') return

    const vh = window.innerHeight || 1
    const scrollY = window.scrollY ?? window.pageYOffset ?? document.documentElement.scrollTop ?? 0
    const maxScroll = Math.max(1, (document.documentElement.scrollHeight || vh) - vh)
    scrollProgress.value = Math.max(0, Math.min(1, scrollY / maxScroll))

    const elements = sectionIds
      .map((id) => ({ id, el: document.getElementById(id) }))
      .filter((item) => item.el)

    if (elements.length === 0) return

    const anchorY = vh * 0.44
    const rects = elements.map((item) => ({
      id: item.id,
      rect: item.el.getBoundingClientRect(),
    }))

    // Determine discrete active section cleanly
    if (scrollY <= 8) {
      activeSection.value = rects[0].id
    } else if (scrollY + vh >= (document.documentElement.scrollHeight || 0) - 24) {
      activeSection.value = rects[rects.length - 1].id
    } else {
      let chosen = rects[0].id
      for (const item of rects) {
        if (item.rect.top <= anchorY) {
          chosen = item.id
        } else {
          break
        }
      }
      activeSection.value = chosen
    }

    // Compute smooth continuous sceneProgress (0 .. rects.length - 1)
    // using each section's vertical center relative to the viewport center
    if (rects.length === 1) {
      sceneProgress.value = 0
      return
    }

    const centers = rects.map(({ rect }) => rect.top + rect.height * 0.5)
    const viewMid = vh * 0.5

    if (viewMid <= centers[0]) {
      sceneProgress.value = 0
      return
    }
    const lastIdx = centers.length - 1
    if (
      viewMid >= centers[lastIdx] ||
      scrollY + vh >= (document.documentElement.scrollHeight || 0) - 24
    ) {
      sceneProgress.value = lastIdx
      return
    }

    for (let i = 0; i < lastIdx; i++) {
      const c0 = centers[i]
      const c1 = centers[i + 1]
      if (viewMid >= c0 && viewMid <= c1) {
        const span = Math.max(1, c1 - c0)
        sceneProgress.value = i + (viewMid - c0) / span
        return
      }
    }
  }

  function scheduleMeasure() {
    if (rafId) return
    if (typeof requestAnimationFrame === 'function') {
      rafId = requestAnimationFrame(measure)
    } else {
      measure()
    }
  }

  function setActive(id) {
    const idx = sectionIds.indexOf(id)
    if (idx !== -1) {
      activeSection.value = id
      sceneProgress.value = idx
    }
  }

  function start() {
    if (typeof window === 'undefined') return
    measure()
    window.addEventListener('scroll', scheduleMeasure, { passive: true })
    window.addEventListener('resize', scheduleMeasure, { passive: true })
  }

  function stop() {
    if (typeof window === 'undefined') return
    window.removeEventListener('scroll', scheduleMeasure)
    window.removeEventListener('resize', scheduleMeasure)
    if (rafId && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafId)
      rafId = 0
    }
  }

  return {
    activeSection,
    sceneProgress,
    scrollProgress,
    setActive,
    measure,
    start,
    stop,
  }
}
