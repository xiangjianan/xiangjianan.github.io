// Smooth discontinuous changes too, such as reduced-motion navigation.
// Only adjust gain. The radio owns its stream, play/pause and retry state.
export function roomSound() {
  let audio, frame, last
  let target = 1
  function fade(now) {
    frame = null
    const remaining = Math.exp(-Math.max(0, now - last) / 125)
    last = now
    const value = target + (audio.volume - target) * remaining
    if (Math.abs(value - target) < 0.001) {
      audio.volume = target
      return
    }
    audio.volume = value
    // Some mobile browsers keep volume under system control.
    if (Math.abs(audio.volume - value) < 0.001) frame = requestAnimationFrame(fade)
  }
  return {
    connect(element) {
      cancelAnimationFrame(frame)
      frame = null
      audio = element
      if (audio) audio.volume = target
    },
    setGain(value) {
      target = value
      if (!audio || frame || Math.abs(audio.volume - value) < 0.001) return
      last = performance.now()
      frame = requestAnimationFrame(fade)
    },
  }
}
