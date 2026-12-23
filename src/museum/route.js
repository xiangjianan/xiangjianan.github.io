// Metres from the centre of the court. The camera stops just inside each arch.
export const arcade = 10.5
export const wall = 19
const viewingLine = 12
const court = 5.3
export const wings = ['playground', 'studio', 'lab', 'time-machine', 'unfinished', 'window']
export const angle = (id) => ((wings.indexOf(id) - 2.5) * 32 * Math.PI) / 180
const mix = (a, b, t) => a + (b - a) * t
function phase(t, a, b) {
  const f = Math.min(1, Math.max(0, (t - a) / (b - a)))
  return f * f * (3 - 2 * f)
}

export function radial(a, r) {
  return [Math.sin(a) * r, -Math.cos(a) * r]
}

export function station(id) {
  if (!id)
    return { heading: 0, radius: 0, lift: 1, y: 31, yaw: 0, pitch: -0.6, lens: 55 / 51, crop: 0 }
  const games = id === 'time-machine'
  return {
    heading: angle(id),
    radius: viewingLine,
    lift: 0,
    y: 2.65,
    yaw: angle(id),
    pitch: 0,
    lens: (games ? 12 : 12.4) / (wall - viewingLine),
    crop: games ? 0 : 1,
  }
}

export function position(p) {
  const [x, z] = radial(p.heading, p.radius)
  return [x, p.y, z + 35 * p.lift]
}

// Follow the doorway as the aerial view descends. In reverse the camera
// rises on the same path, starting from the current bearing in the court.
function descend(high, low, t) {
  const drop = phase(t, 0, 0.69)
  const lift = high.lift * (1 - drop)
  const heading = mix(high.radius ? high.heading : low.heading, low.heading, phase(t, 0, 0.66))
  const inside = phase(t, 0.57, 1)
  const bend = Math.min(court, low.radius)
  const radius = mix(high.radius, bend, drop) + (low.radius - bend) * inside
  const y = mix(high.y, 2.3, drop) + (low.y - 2.3) * inside
  const [x, , z] = position({ heading, radius, lift, y })
  const [tx, tz] = radial(low.heading, 15)
  const aim = phase(t, 0, 0.56)
  return {
    heading,
    radius,
    lift,
    y,
    yaw: mix(mix(high.yaw, Math.atan2(tx - x, z - tz), aim), low.yaw, inside),
    pitch: mix(
      mix(high.pitch, Math.atan2(2.3 - y, Math.hypot(tx - x, tz - z)), aim),
      low.pitch,
      inside,
    ),
    lens: mix(high.lens, low.lens, phase(t, 0.1, 0.82)),
    crop: mix(high.crop, low.crop, inside),
  }
}

// Start from the rendered pose even after a second click. Retreat through
// the current arch first and change bearing only clear of the colonnade.
export function travel(start, end, t) {
  if (t <= 0) return start
  if (t >= 1) return end
  if (end.lift && start.lift) {
    return Object.fromEntries(
      Object.keys(start).map((k) => [k, mix(start[k], end[k], phase(t, 0, 1))]),
    )
  }
  if (end.lift) return descend(end, start, 1 - t)
  if (start.lift) return descend(start, end, t)
  const leave = phase(t, 0, 0.42)
  const enter = phase(t, 0.58, 1)
  const arc = Math.sin(t * Math.PI) ** 2
  return {
    heading: mix(start.heading, end.heading, phase(t, 0.22, 0.78)),
    radius: mix(start.radius, court, leave) + (end.radius - court) * enter,
    lift: 0,
    y: mix(start.y, end.y, leave) - 0.52 * arc,
    yaw: mix(start.yaw, end.yaw, phase(t, 0.17, 0.73)),
    pitch: start.pitch * (1 - leave) + 0.087 * arc,
    lens: mix(start.lens, end.lens, phase(t, 0, 1)) + 0.22 * arc,
    crop: start.crop * (1 - leave) + end.crop * enter,
  }
}
