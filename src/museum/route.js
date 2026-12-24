import { Vector3, Curve } from 'three'
// Metres, with the origin on the central stair axis. Positive Z faces the visitor.
// Every room shares the same local coordinates for its door and display wall.
export const doorway = 8.5
export const eye = 2.65
export const rooms = {
  playground: { x: -18.5, y: 0, z: 7.6, side: -1, pin: [-12.8, 2.7, 10] },
  studio: { x: -18.5, y: 5.45, z: -3.4, side: -1, pin: [-13.2, 8, -2.6] },
  lab: { x: -18.5, y: 9.45, z: -14.4, side: -1, pin: [-14.6, 12.6, -13.4] },
  'time-machine': { x: 0, y: 6, z: -13, side: 0, pin: [0, 6.15, -2.32] },
  unfinished: { x: 18.5, y: 5.45, z: -3.4, side: 1, pin: [13.5, 9.78, -4.7] },
  window: { x: 18.5, y: 0, z: 7.6, side: 1, pin: [13, 3, 9] },
}
export const wings = Object.keys(rooms)
const mix = (a, b, t) => a + (b - a) * t
const sideView = 10.32
const gateView = -2.35
const smooth = (t) => t * t * (3 - 2 * t)
export const easeOut = (t) => 1 - (1 - t) ** 2

export function station(id) {
  if (!id)
    return { x: 24, y: 35.1, z: 91, yaw: -0.275, pitch: -0.315, lens: 0.549, crop: 0, lift: 1 }
  const { x, y, z, side } = rooms[id]
  // Stand close to the threshold so adjacent galleries share a shallow arc.
  // Match the projected width of the picture or the two playable screens.
  const depth = side ? Math.abs(x) - sideView : gateView - z
  const plate = side ? 0.72 : 0.55
  const width = ((side ? 12.4 : 12) * (7 - plate)) / 7
  return {
    x: side * sideView,
    y: y + eye,
    z: side ? z : gateView,
    yaw: (side * Math.PI) / 2,
    pitch: 0,
    lens: width / (depth - plate),
    crop: side ? 1 : 0,
    lift: 0,
  }
}
export const position = (p) => [p.x, p.y, p.z]

// A single Bézier, including the longer paths round the tower. Three's
// getPointAt uses a cached arc-length table so bends cannot alter speed.
class Path extends Curve {
  constructor(points) {
    super()
    this.points = points.map((point) => new Vector3(...point))
    this.work = this.points.map(() => new Vector3())
  }
  getPoint(t, target = new Vector3()) {
    const p = this.work
    this.points.forEach((v, i) => p[i].copy(v))
    for (let n = p.length - 1; n > 0; n--) for (let i = 0; i < n; i++) p[i].lerp(p[i + 1], t)
    return target.copy(p[0])
  }
}

// Each path is reversible. Control points, unlike waypoints, pull the
// curve away from a wall without forcing the camera to stop or pivot.
function controls(a, b) {
  if (a.lift < b.lift || (!a.lift && !b.lift && a.z < b.z)) return controls(b, a).reverse()
  if (a.lift) {
    if (b.lift || a.z < 15) return []
    const s = Math.sign(b.x)
    if (b.z < 0 && s) {
      const high = b.z < -9
      return [
        [7 * s, 10, 25],
        [7.4 * s, 2, 7],
        [7.4 * s, high ? 3 : 5.2, high ? -1 : -2],
        [7.55 * s, b.y, b.z + 1.5],
      ]
    }
    return [
      [s * 6, 9, 21],
      [s * 6.45, b.y + 1, b.z + 1.2],
    ]
  }
  const s = Math.sign(a.x),
    d = Math.sign(b.x)
  if (s === d) {
    const f = a.z - b.z > 16 ? 0.13 : 0.22
    return [f, 1 - f].map((t) => [s * 6.52, mix(a.y, b.y, t), mix(a.z, b.z, t)])
  }
  if (b.z < -9) {
    // The north wing sits behind the tall clock tower.
    if (!s)
      return [
        [-8.65, 8.4, 1.42],
        [-6.18, 10.85, -7],
      ]
    return [
      [a.x * 0.35, a.y + 2.1, a.z > 0 ? 4.3 : 1.05],
      [-10, 8.45, 2.75],
      [-8.65, 10, -4.4],
      [-7, b.y, b.z + 2.9],
    ]
  }
  if (!d) return [[s * 2.6, 6, 7.3]]
  if (a.z < 0) {
    return [
      [a.x * 0.53, a.y, -0.42],
      [b.x * 0.53, b.y, -0.42],
    ]
  }
  return []
}

export function flight(start, end, incoming) {
  // A redirect already in the aisle should not take the long route out again.
  const gap = Math.hypot(start.x - end.x, start.y - end.y, start.z - end.z)
  const points = gap < 5 ? [] : controls(start, end)
  const path = new Path([position(start), ...points, position(end)])
  const length = path.getLength()
  const overview = start.lift || end.lift
  const departing = start.lift === 1 && !end.lift
  // A short acceleration ramp keeps the first frame from jumping ahead.
  const progress = departing ? (t) => (22 * t - 1 + (1 - t) ** 22) / 21 : (t) => t
  const duration = overview
    ? 2180
    : Math.min(1100, 350 + length * 85) + 32 * length + Math.abs(start.yaw - end.yaw) * 105
  function sample(t) {
    if (t <= 0) return start
    if (t >= 1) return end
    t = progress(t)
    const u = start.lift ? 1 - (1 - t) ** 3 : end.lift ? smooth(t) : easeOut(t)
    const { x, y, z } = path.getPointAt(u)
    let yaw = mix(start.yaw, end.yaw, u)
    // The route already climbs between floors. Keep the horizon level.
    let pitch = mix(start.pitch, end.pitch, u)
    let lens = mix(start.lens, end.lens, u)
    if (!overview && gap >= 5) {
      // Open the field of view slightly in the aisle for peripheral depth cues.
      const arc = 4 * u * (1 - u)
      lens += 0.36 * arc
      if (start.yaw === end.yaw) yaw -= 0.21 * arc * Math.sign((start.z - end.z) * start.x)
    } else if (overview && !(start.lift && end.lift)) {
      const low = start.lift ? end : start
      const far = start.lift ? start : end
      const k = start.lift ? u : 1 - u
      if (departing && end.x !== 0) {
        // A fixed look-at point makes the camera pitch back up under the
        // bridges. Turn once, easing into the side aisle as it comes into view.
        const turn = end.x < 0 ? t * t * (2 - t) : t
        yaw = mix(start.yaw, end.yaw, smooth(turn))
        const level = end.y > eye ? easeOut(t) : t
        pitch = mix(start.pitch, end.pitch, smooth(level))
      } else {
        const dx = low.x + 8 * Math.sin(low.yaw) - x
        const dz = z - low.z + 8 * Math.cos(low.yaw)
        const aim = departing ? 1 - (1 - t) ** 5 : smooth(Math.min(1, k * 3))
        yaw = mix(far.yaw, Math.atan2(dx, dz), aim)
        pitch = mix(far.pitch, Math.atan2(low.y - y, Math.hypot(dx, dz)), aim)
      }
      lens = mix(far.lens, low.lens, k / (1 + 3 * (1 - k)))
    }
    return {
      x,
      y,
      z,
      yaw,
      pitch,
      lens,
      crop: mix(start.crop, end.crop, u),
      lift: mix(start.lift, end.lift, u),
    }
  }
  if (!incoming) return { at: sample, length, duration, progress }

  // Match the velocity of the last rendered frame on a rapid second click.
  // The correction and its first two derivatives vanish at the join.
  const dt = 0.001
  const first = sample(dt / duration)
  const keys = ['x', 'y', 'z', 'yaw', 'pitch', 'lens']
  const delta = Object.fromEntries(
    keys.map((key) => [key, incoming[key] - (first[key] - start[key]) / dt]),
  )
  const join = Math.min(160, 4 / Math.hypot(...position(delta)))
  function at(t) {
    const p = sample(t)
    const ms = t * duration
    if (ms > 0 && ms < join) {
      const weight = ms * (1 - ms / join) ** 3
      for (const key of keys) p[key] += delta[key] * weight
    }
    return p
  }
  return { at, length, duration, progress }
}

const windowSeat = station('window')

// A little sound reaches even the farthest corner of the courtyard.
export function radioGain({ x, y, z }) {
  const metres = Math.hypot(Math.max(0, windowSeat.x - x), windowSeat.y - y, windowSeat.z - z)
  return 0.08 + 0.92 / (1 + (metres / 5) ** 2)
}
