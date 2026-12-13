import { ref } from 'vue'

// Deterministic scroll-driven tracker for spatial chapters.
// Replaces narrow IntersectionObserver slivers (which can miss fast scrolls or
// varying viewport heights) with direct bounding-rect measurement, exposing:
// - activeSection: ID of the section currently at the reading band
// - sceneProgress: continuous chapter index on desktop, illustration index on mobile
// - scrollProgress: normalized page scroll progress (0 .. 1)
export function useActiveSection(sectionIds) {
  const activeSection = ref(sectionIds[0] || '')
  const sceneProgress = ref(0)
  const scrollProgress = ref(0)
  const stageTop = ref(0)

  let rafId = 0

  function measure() {
    rafId = 0
    if (typeof window === 'undefined' || typeof document === 'undefined') return

    const vh = window.innerHeight || 1
    const scrollY = window.scrollY ?? window.pageYOffset ?? document.documentElement.scrollTop ?? 0
    const maxScroll = Math.max(1, (document.documentElement.scrollHeight || vh) - vh)
    scrollProgress.value = Math.max(0, Math.min(1, scrollY / maxScroll))

    const sections = sectionIds.flatMap((id) => {
      const el = document.getElementById(id)
      return el ? [{ id, top: el.getBoundingClientRect().top }] : []
    })
    if (!sections.length) return

    // Each anchor lands with its section at the top, even for long lists.
    // Hold the complete formation until the next chapter enters the viewport.
    const last = sections.length - 1
    const atEnd = scrollY > 8 && scrollY >= maxScroll - 24
    const upcoming = sections.findIndex(({ top }) => top > 0)
    const index = atEnd || upcoming < 0 ? last : Math.max(0, upcoming - 1)
    const next = sections[index + 1]
    // On narrow screens the shared canvas sits above the copy in each chapter.
    // Move it into the next slot once the previous artwork has passed the header.
    const stacked = window.innerWidth < 800
    if (stacked) {
      const slot = next && sections[index].top <= -vh * 0.36 ? index + 1 : index
      stageTop.value = Math.round(sections[slot].top + scrollY)
      sceneProgress.value = slot
    }
    if (!next) {
      activeSection.value = sections[index].id
      sceneProgress.value = index
      return
    }

    const span = Math.max(1, Math.min(vh, next.top - sections[index].top))
    const progress = Math.max(0, Math.min(1, 1 - next.top / span))
    if (!stacked) sceneProgress.value = index + progress
    activeSection.value = progress >= 0.5 ? next.id : sections[index].id
  }

  function scheduleMeasure() {
    if (rafId) return
    if (typeof requestAnimationFrame === 'function') {
      rafId = requestAnimationFrame(measure)
    } else {
      measure()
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
    stageTop,
    measure,
    start,
    stop,
  }
}
