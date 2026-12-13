// Mini Desk: two shallow glass volumes with independently tilted faces.
export function buildDesk(count, write, rand, pigments, mix3) {
  const { sage, teal, ivory, amber, sand } = pigments
  const desk = (x, y, z) => [x - 0.29, y + 0.05 * x + 0.19, z - 0.21 * x - 0.12 * y - 0.16]
  const phone = (x, y, z) => [x + 0.07 * y + 1.26, y - 0.07 * x - 0.07, z + 0.32 * x - 0.05 * y + 0.58]

  // Allocate splats by arc length so the rounded corners and straight
  // segments have the same brightness at either particle budget.
  const paths = []
  function stroke(length, point, color, opacity, width = 0.005) {
    paths.push({ length, point, color, opacity, width })
  }

  function frame(plane, x, y, w, h, r, z, color, opacity, width) {
    const a = w / 2 - r
    const b = h / 2 - r
    const arc = Math.PI * r / 2
    stroke(4 * (a + b + arc), (s) => {
      for (let k = 0; k < 4; k++) {
        const u = k === 0 || k === 3 ? a : -a
        const v = k < 2 ? b : -b
        if (s <= arc) {
          const angle = k * Math.PI / 2 + s / r
          return plane(x + u + r * Math.cos(angle), y + v + r * Math.sin(angle), z)
        }
        s -= arc
        const span = k % 2 ? 2 * b : 2 * a
        if (s <= span || k === 3) {
          if (k % 2) return plane(x + (k === 1 ? -w : w) / 2, y + v + (k === 1 ? -s : s), z)
          return plane(x + u + (k === 0 ? -s : s), y + (k === 0 ? h : -h) / 2, z)
        }
        s -= span
      }
    }, color, opacity, width)
  }

  function line(plane, x, y, length, color, opacity = 0.55, width = 0.006) {
    stroke(length, s => plane(x + s, y, 0.01), color, opacity, width)
  }

  for (const [plane, w, h, r, rim] of [[desk, 3.16, 2, 0.17, sage], [phone, 0.84, 1.66, 0.16, sand]]) {
    for (let layer = 0; layer < 5; layer++) {
      frame(plane, 0, 0, w, h, r, -layer * 0.028, rim, [0.96, 0.24, 0.15, 0.22, 0.55][layer])
    }
    frame(plane, 0, 0, w - 0.075, h - 0.075, r - 0.0375, 0, ivory, 0.54, 0.003)
    frame(plane, 0, 0, w, h, r, 0, rim, 0.13, 0.033)
  }

  // Window controls, a notebook, and a group of reminders.
  line(desk, -1.53, 0.65, 3.06, sage, 0.42)
  for (let i = 0; i < 3; i++) {
    frame(desk, -1.31 + 0.14 * i, 0.8, 0.068, 0.068, 0.034, 0, [amber, sand, sage][i], 0.9, 0.014)
  }
  frame(desk, -0.67, -0.12, 1.39, 1.32, 0.09, 0, sage, 0.52)
  line(desk, -1.19, 0.32, 0.47, sand, 0.88, 0.013)
  for (const [i, length] of [0.97, 0.8, 0.92, 0.61].entries()) {
    line(desk, -1.19, 0.08 - i * 0.16, length, sage)
  }
  line(desk, 0.23, 0.41, 0.53, sand, 0.85, 0.013)
  frame(phone, 0, 0.69, 0.22, 0.053, 0.026, 0, ivory, 0.85)
  line(phone, -0.13, -0.7, 0.26, ivory, 0.92)
  line(phone, -0.25, 0.46, 0.32, sand, 0.92, 0.013)
  for (let i = 0; i < 3; i++) {
    const color = i === 0 ? amber : sage
    const y = 0.19 - 0.23 * i
    frame(desk, 0.27, y, 0.09, 0.09, 0.045, 0, color, 0.87)
    line(desk, 0.4, y, 0.56 - 0.08 * i, color)
    frame(phone, -0.22, y + 0.04, 0.072, 0.072, 0.036, 0, color, 0.92)
    line(phone, -0.1, y + 0.04, 0.34 - 0.045 * i, color, 0.8)
  }

  const density = count * 0.73 / paths.reduce((sum, p) => sum + p.length, 0)
  let i = 0
  for (const { length, point, color, opacity, width } of paths) {
    const steps = Math.max(1, Math.round(length * density))
    const gap = length / steps
    for (let j = 0; j < steps && i < count; j++) {
      const p = point((j + 0.5) * gap)
      const axis = point((j + 0.51) * gap).map((x, d) => x - p[d])
      const warmth = 0.21 * (1 + Math.sin(2.4 * p[0] - 3 * p[1]))
      write(i++, p, axis, [gap * 0.65, width], mix3(color, amber, warmth), opacity)
    }
  }

  // Smoked glass attenuates the rear window when seen through the phone.
  const rows = Math.floor(count * 0.08 / 8)
  for (let row = 0; row < rows; row++) {
    const y = ((row + 0.5) / rows - 0.5) * 1.52
    const half = 0.26 + Math.sqrt(0.12 ** 2 - Math.max(0, Math.abs(y) - 0.64) ** 2)
    for (let col = 0; col < 8 && i < count; col++) {
      const x = (col - 3.5) / 4 * half
      write(i++, phone(x, y, -0.045), [1, -0.07, 0.32], [0.15 * half, 1 / rows], [0.012, 0.065, 0.084], 0.78)
    }
  }

  // Soft internal reflections, then scattered motes around both devices.
  for (; i < count * 0.91; i++) {
    const mobile = rand() < 0.35
    const x = rand() - 0.5
    const y = rand() - 0.5
    const p = mobile ? phone(x * 0.72, y * 1.52, -0.05) : desk(x * 3, y * 1.84, -0.05)
    write(i, p, [1, 0, 0], [0.09, 0.06], mix3(teal, sand, (x + 0.5) ** 2), 0.065)
  }
  for (; i < count; i++) {
    const p = [(rand() - 0.5) * 4.9, (rand() - 0.5) * 3.5, (rand() - 0.5) * 3.2]
    const size = 0.002 + 0.011 * rand() ** 4
    write(i, p, [1, 0, 0], [size, size], mix3(sage, amber, rand()), 0.15 + rand() * 0.5)
  }
}
