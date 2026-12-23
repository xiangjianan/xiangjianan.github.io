import { watch } from 'vue'
import '../styles/camera.css'

export function useMuseumCamera(museum, room, phase) {
  let world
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
        if (!closed) world = createWorld(root, room.value?.id, phase.value)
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
  watch(room, (next) => world?.move(next?.id), { flush: 'post' })
}
