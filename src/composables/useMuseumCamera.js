import { watch, onBeforeUnmount } from 'vue'
import { roomSound } from '../museum/radio'
import '../styles/camera.css'

export function useMuseumCamera(museum, room, phase, arrive) {
  let world
  // Hash navigation scrolls to the top before Vue patches the next room.
  // Capture the old screen position while the previous layout is still intact.
  let scrollOffset = 0
  watch(
    room,
    () => {
      scrollOffset = window.scrollY
    },
    { flush: 'sync' },
  )
  const sound = roomSound()
  onBeforeUnmount(() => sound.connect(null))
  watch(
    museum,
    async (root, _, cleanup) => {
      if (!root || typeof WebGL2RenderingContext === 'undefined') return
      let closed = false
      // Avoid flashing a different floor plan while the 3D module initializes.
      root.classList.add('loading-model')
      const timeout = setTimeout(() => root.classList.remove('loading-model'), 1400)
      cleanup(() => {
        closed = true
        clearTimeout(timeout)
        world?.dispose()
        world = null
      })
      try {
        const { createWorld } = await import('../museum/world')
        if (!closed) world = createWorld(root, room.value?.id, phase.value, sound.setGain)
      } catch (error) {
        console.warn('3D museum unavailable. Using the illustrated floor plan.', error)
      } finally {
        clearTimeout(timeout)
        root.classList.remove('loading-model')
      }
    },
    { flush: 'post' },
  )
  watch(phase, (value) => world?.setDaylight(value))
  watch(
    room,
    (next) => {
      if (!world) sound.setGain(next?.id === 'window' ? 1 : 0.15)
      world?.move(next?.id, scrollOffset)
      if (!museum.value?.classList.contains('travelling')) arrive()
    },
    { flush: 'post' },
  )
  return sound.connect
}
