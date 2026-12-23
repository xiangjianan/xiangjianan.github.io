import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { buildingVolume } from './occlusion'
import { galleryMaterial, surface } from './surfaces'
import { rooms, wings, doorway } from './route'
import { galleries } from '../data/galleries'

const cream = 0xf4dabb,
  chalk = 0xffefd5,
  ochre = 0xd99e69,
  clay = 0xc85631,
  scarlet = 0xe34612,
  bronze = 0x644630,
  gold = 0xd6a04a,
  green = 0x435332
const pi = Math.PI
function finishFor(color) {
  if (color === cream || color === chalk) return surface.stone
  if (color === clay) return surface.plaster
  if (color === gold) return surface.brass
  if (color === bronze || color === 0xa46736) return surface.wood
  if (color === green) return surface.leaves
  return surface.paint
}

// One continuous frame per print. The opening follows the preview when
// it scales to match the playable page. Each ring adds a bevel or reveal.
function gameFrame(w, h) {
  const positions = [],
    colors = [],
    indices = []
  function ring(inset, z, tint, alpha = 1, dx = 0, dy = 0) {
    const base = positions.length / 3
    const color = new T.Color(tint)
    for (const [sx, sy] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      positions.push(sx * (w / 2 + inset) + dx, sy * (h / 2 + inset) + dy, z)
      colors.push(color.r, color.g, color.b, alpha)
    }
    if (!base) return
    for (let i = 0; i < 4; i++) {
      const a = base + i,
        b = base + ((i + 1) % 4)
      indices.push(a - 4, a, b - 4, b - 4, a, b)
    }
  }
  ring(0, 0, 0x997954)
  ring(0.014, 0.007, 0xfff7e8)
  ring(0.097, 0.007, 0xfff5df)
  ring(0.108, 0.007, 0xe7d1b2)
  ring(0.108, 0.022, gold)
  ring(0.12, 0.026, 0xd79b57)
  ring(0.12, 0.026, 0x482712)
  ring(0.138, 0.04, 0x91613d)
  ring(0.162, 0.04, bronze)
  ring(0.174, 0.024, 0x462b1b)
  ring(0.174, -0.13, 0x482914)
  ring(0.174, -0.13, 0x582e16, 0.34)
  ring(0.28, -0.13, 0x582e16, 0, 0.05, -0.06)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 4))
  geometry.setIndex(indices)
  const material = new T.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
  })
  material.forceSinglePass = true
  return new T.Mesh(geometry, material)
}

// Bake the static stonework of each wing into one vertex-coloured mesh.
// Only the display images need separate materials.
export function buildMuseum(scene, invalidate) {
  const volume = buildingVolume()
  const stone = galleryMaterial(volume)
  const loader = new T.TextureLoader()
  const paint = new T.Color()

  let pieces = [],
    wing,
    seed = 1987
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  function solid(geometry, x, y, z, color, rx = 0, ry = 0, rz = 0, kind = finishFor(color)) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry
    g.rotateX(rx).rotateZ(rz).rotateY(ry).translate(x, y, z)
    // Avoid filling the empty space inside arches, rings and slanted braces.
    g.userData.occluder = geometry instanceof T.BoxGeometry && !rz && !rx && !ry
    paint.set(color)
    const pos = g.attributes.position
    const rgb = new Float32Array(pos.count * 3)
    for (let i = 0; i < pos.count; i++) {
      const ao =
        kind === surface.tile ? 1 : 0.78 + 0.22 * Math.min(1, Math.max(0, pos.getY(i) / 1.15))
      rgb[i * 3] = paint.r * ao
      rgb[i * 3 + 1] = paint.g * ao
      rgb[i * 3 + 2] = paint.b * ao
    }
    g.setAttribute('color', new T.BufferAttribute(rgb, 3))
    g.setAttribute('finishKind', new T.BufferAttribute(new Uint8Array(pos.count).fill(kind), 1))
    pieces.push(g)
    return g
  }
  function box(x, y, z, w, h, d, c, ry = 0, rz = 0, kind) {
    const bevel = kind === surface.book ? 0 : Math.min(w, h, d)
    const shape =
      bevel > 0.1 && Math.max(w, h, d) > 0.45
        ? new RoundedBoxGeometry(w, h, d, 1, Math.min(0.032, bevel * 0.12))
        : new T.BoxGeometry(w, h, d)
    return solid(shape, x, y, z, c, 0, ry, rz, kind)
  }
  function cylinder(x, y, z, r, h, c, top = r, tilt = 0) {
    solid(new T.CylinderGeometry(top, r, h, 24), x, y, z, c, 0, 0, tilt)
  }
  function ball(x, y, z, r, c, sx = 1, sy = 1, kind = finishFor(c)) {
    const sphere = r > 0.6 ? new T.SphereGeometry(r, 40, 24) : new T.SphereGeometry(r, 16, 12)
    solid(
      sphere.scale(sx, sy, sx),
      x,
      y,
      z,
      c,
      0,
      0,
      0,
      c === chalk || c === scarlet ? surface.plaster : kind,
    )
  }
  function finish() {
    // Wait until the side colonnades have been turned into place.
    wing.updateMatrix()
    for (const g of pieces) if (g.userData.occluder) volume.add(g, wing)
    const mesh = new T.Mesh(mergeGeometries(pieces), stone)
    mesh.castShadow = mesh.receiveShadow = true
    wing.add(mesh)
    pieces = []
  }
  function tree(x, z, h, base = 0) {
    const height = h - base
    cylinder(x, base + 0.52, z, 0.1, 1.1, bronze)
    // Narrow cypresses with a dark core, irregular whorls and finer tips.
    const crown = height * 0.89
    solid(
      new T.SphereGeometry(1, 12, 12).scale(0.067 * height, 0.5 * crown, 0.067 * height),
      x,
      base + height - 0.5 * crown,
      z,
      0x2d3919,
      0,
      0,
      0,
      surface.leaves,
    )
    for (let i = 0; i < 94; i++) {
      const t = i / 94
      const angle = i * 2.4 + random() * 0.44
      const radius = height * (0.047 + random() * 0.03) * (1 - 0.72 * t) * Math.min(1, 0.48 + 5 * t)
      const w = height * (0.027 + 0.027 * random()) * (1 - 0.56 * t)
      const g = new T.IcosahedronGeometry(1, 0).scale(w, w * (2 + random() * 1.8), w)
      const tone = [0x38471e, 0x4a5527, 0x5a642b, 0x737535][Math.floor(random() * 2.8 + t)]
      solid(
        g,
        x + radius * Math.cos(angle),
        base + height * (0.17 + 0.78 * t),
        z + radius * Math.sin(angle),
        tone,
        0,
        -angle,
        0.18,
        surface.leaves,
      )
    }
  }
  function visitor(x, y, z, coat, skirt = false) {
    // Small scale figures, with a slight offset between their feet.
    for (const s of [-1, 1]) {
      cylinder(x + s * 0.092, y + 0.4, z + s * 0.065, 0.059, 0.75, bronze, 0.078)
      box(x + s * 0.092, y + 0.044, z + s * 0.065, 0.124, 0.078, 0.24, bronze)
      cylinder(x + s * 0.195, y + 1, z, 0.042, 0.52, coat, 0.065, s * 0.09)
    }
    cylinder(x, y + (skirt ? 0.82 : 1.02), z, skirt ? 0.26 : 0.18, skirt ? 1.04 : 0.61, coat, 0.17)
    ball(x, y + 1.48, z, 0.154, 0xac6843, 0.87, 1.18)
    ball(x, y + 1.55, z - 0.028, 0.148, 0x39261b, 1, 1.03)
  }
  function pier(x, z, h, c) {
    box(x, h / 2, z, 0.53, h, 0.55, c)
    for (const [y, w, d] of [
      [0.12, 0.76, 0.24],
      [0.32, 0.62, 0.16],
      [h - 0.22, 0.59, 0.1],
      [h - 0.09, 0.73, 0.18],
    ]) {
      box(x, y, z, w, d, w, c)
    }
  }
  // An extruded semicircular opening, with a recessed inner band.
  function arch(x, z, base, r, h, c, depth = 0.52) {
    const s = new T.Shape()
    s.moveTo(-r - 0.27, 0)
    s.lineTo(-r, 0)
    s.absarc(0, 0, r, pi, 0, true)
    s.lineTo(r + 0.27, 0)
    s.lineTo(r + 0.27, h)
    s.lineTo(-r - 0.27, h)
    s.closePath()
    solid(
      new T.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 26 }),
      x,
      base,
      z - depth / 2,
      c,
    )
    // Projecting stone band, jointed into radial voussoirs.
    if (r > 1.3) {
      const count = r > 2.5 ? 23 : 15
      for (let i = 0; i < count; i++) {
        const start = (i * pi) / count
        const key = i === (count - 1) / 2
        const width = key ? 0.26 : 0.205
        solid(
          new T.RingGeometry(r + 0.006, r + width, 4, 1, start + 0.003, pi / count - 0.006),
          x,
          base,
          z + depth / 2 + (key ? 0.035 : 0.012),
          0xffe6c5,
          0,
          0,
          0,
          surface.plaster,
        )
      }
    }
    solid(new T.TorusGeometry(r + 0.045, 0.037, 8, 56, pi), x, base, z + depth / 2, c)
    box(x, base + h, z, r * 2 + 0.69, 0.135, depth + 0.17, c)
  }
  function picture(url, x, y, z, w, h) {
    const tex = loader.load(url, () => {
      mesh.material.visible = true
      invalidate()
    })
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 4
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex }))
    // Keep the frame visible even while its print is loading.
    mesh.material.visible = false
    mesh.position.set(x, y, z)
    wing.add(mesh)
    return mesh
  }
  function bookcase(s) {
    const x = s * 3.8
    box(x, 1.85, 0.69, 1.68, 3.7, 0.3, 0x432416)
    for (const side of [-1, 1]) {
      box(x + side * 0.817, 1.85, 1, 0.076, 3.7, 0.45, bronze)
      box(x + side * 0.817, 1.85, 1.23, 0.024, 3.7, 0.015, ochre)
    }
    box(x, 3.74, 0.97, 1.83, 0.11, 0.6, bronze)
    const covers = [0xa46132, 0x3b4d42, 0x89372a, 0x724124, 0xb69b74, 0x4f3426, 0x304044]
    for (let i = 0; i <= 7; i++) {
      const y = 0.15 + i * 0.5
      box(x, y, 0.95, 1.76, 0.065, 0.56, 0x90542f, 0, 0, surface.wood)
      if (i === 7) break
      let start = -0.76
      while (start < 0.68) {
        const w = 0.048 + random() * 0.073
        const h = 0.27 + random() * 0.15
        const c = covers[Math.floor(random() * covers.length)]
        box(
          x + start + w / 2,
          y + 0.033 + h / 2,
          0.99 + random() * 0.035,
          w,
          h,
          0.305,
          c,
          0,
          0,
          surface.book,
        )
        start += w + 0.006 + random() * 0.007
      }
    }
  }
  function sculpture(s) {
    const x = 3.52 * s
    box(x, 0.58, 1.46, 1, 1.16, 1, chalk)
    box(x, 1.17, 1.46, 1.03, 0.042, 1.03, bronze)
    cylinder(x, 1.198, 1.46, 0.31, 0.035, gold)
    if (s < 0) solid(new T.TorusGeometry(0.68, 0.22, 24, 68), x, 2.1, 1.46, clay, 0, 0.45)
    else ball(x, 1.9, 1.46, 0.7, chalk)
  }
  function telescope() {
    const x = -3.24
    for (let i = -1; i <= 1; i++)
      cylinder(x + i * 0.34, 0.92, 1.63 + i * 0.16, 0.044, 1.94, bronze, 0.033, i * 0.37)
    ball(x, 1.86, 1.63, 0.18, bronze)
    cylinder(x, 2.13, 1.63, 0.105, 1.8, gold, 0.18, -1.05)
    for (const t of [-0.88, -0.54, 0.8])
      cylinder(
        x + t * 0.87,
        2.13 + t * 0.5,
        1.63,
        t > 0 ? 0.21 : 0.134,
        0.1,
        bronze,
        undefined,
        -1.05,
      )
    cylinder(x + 0.795, 2.588, 1.63, 0.173, 0.021, 0x211914, undefined, -1.05)
    cylinder(x + 0.73, 2.55, 1.63, 0.214, 0.034, gold, undefined, -1.05)
    cylinder(x - 0.84, 1.65, 1.63, 0.065, 0.21, 0x38271c, undefined, -1.05)
    for (const y of [1.65, 1.84, 1.96]) cylinder(x, y, 1.63, 0.146, 0.04, gold)
    cylinder(3.44, 1.53, 1.55, 0.55, 0.08, bronze)
    cylinder(3.44, 1.56, 1.55, 0.48, 0.04, gold)
    cylinder(3.44, 0.75, 1.55, 0.51, 1.5, cream)
    for (let i = 0; i < 4; i++)
      solid(new T.TorusGeometry(0.7, 0.022, 5, 36), 3.44, 2.26, 1.55, gold, 0.32 * i, 0.52 * i, 0.3)
    ball(3.44, 2.26, 1.55, 0.22, gold)
  }
  function details(id) {
    if (id === 'studio') {
      for (const s of [-1, 1]) bookcase(s)
      box(-2.9, 0.92, 2.27, 1.98, 0.12, 0.97, 0xa46736)
      for (const x of [-3.7, -2.1])
        for (const z of [1.9, 2.6]) box(x, 0.46, z, 0.09, 0.92, 0.09, bronze)
      box(-2.65, 1, 2.31, 0.64, 0.04, 0.41, chalk, 0.22)
      cylinder(-3.3, 1.37, 2.28, 0.04, 0.76, bronze)
      cylinder(-3.3, 1.006, 2.28, 0.187, 0.05, bronze, 0.16)
      cylinder(-3.3, 1.035, 2.28, 0.14, 0.015, gold)
      cylinder(-3.3, 1.78, 2.28, 0.29, 0.3, 0xffd392, 0.08)
      cylinder(-3.3, 1.63, 2.28, 0.294, 0.024, gold)
      ball(-3.3, 1.62, 2.28, 0.075, 0xffffcc)
      const lamp = new T.PointLight(0xffbd6c, 1.65, 1.68)
      lamp.position.set(-3.3, 1.55, 2.28)
      wing.add(lamp)
      box(-2.65, 1.035, 2.34, 0.46, 0.016, 0.018, bronze, -0.27)
      cylinder(-3.3, 1.954, 2.28, 0.035, 0.05, gold)
    } else if (id === 'lab') {
      telescope()
      // Observatory drum and ribbed copper-trimmed dome above the laboratory.
      cylinder(0, 6.42, 3.42, 3.26, 1.85, cream)
      cylinder(0, 5.6, 3.42, 3.46, 0.22, chalk)
      for (let i = 0; i < 16; i++) {
        const a = (i * pi) / 8
        box(3.23 * Math.sin(a), 6.39, 3.42 + 3.23 * Math.cos(a), 0.42, 1.1, 0.1, bronze, a)
      }
      // The viewing slit looks across the plaza. Recess the dark interior
      // and build an actual instrument behind the opening.
      const slit = pi * 0.26
      solid(
        new T.SphereGeometry(3.24, 52, 22, slit, pi * 2 - slit, 0, pi / 2),
        0,
        7.38,
        3.42,
        chalk,
        0,
        0,
        0,
        surface.plaster,
      )
      solid(new T.SphereGeometry(2.74, 32, 12, 0, pi * 2, 0, pi / 2), 0, 7.38, 3.42, 0x412515)
      for (let i = 0; i <= 16; i++) {
        const angle = pi - slit - (i * (pi * 2 - slit)) / 16
        solid(
          new T.TorusGeometry(3.25, i === 0 || i === 16 ? 0.078 : 0.031, 6, 32, pi / 2),
          0,
          7.38,
          3.42,
          ochre,
          0,
          -angle,
        )
      }
      cylinder(-2.76, 8.13, 4.53, 0.055, 1.22, bronze)
      solid(
        new T.CylinderGeometry(0.19, 0.115, 1.64, 24),
        -2.79,
        8.71,
        4.57,
        gold,
        0,
        slit / 2,
        1.02,
      )
      solid(
        new T.CylinderGeometry(0.212, 0.212, 0.13, 24),
        -3.38,
        9.1,
        4.83,
        bronze,
        0,
        slit / 2,
        1.02,
      )
      cylinder(0, 7.4, 3.42, 3.37, 0.15, bronze)
      cylinder(0, 7.57, 3.42, 3.35, 0.15, chalk)
      cylinder(0, 10.65, 3.42, 0.29, 0.12, bronze)
      ball(0, 10.89, 3.42, 0.19, gold)
    } else if (id === 'playground') {
      sculpture(-1)
      sculpture(1)
      for (let i = 0; i < 4; i++) ball(2.6 + i * 0.32, 0.15, 2.65, 0.15, i % 2 ? gold : clay)
      const curve = new T.CatmullRomCurve3(
        [
          [-4, 4.78, 3.8],
          [-3.85, 4.4, 4.05],
          [-3.72, 3.85, 4.76],
          [-3.68, 3.1, 5.88],
          [-3.65, 2, 6.26],
          [-3.58, 1.12, 5.98],
          [-3.5, 0.53, 5.22],
          [-3.4, 0.49, 4.65],
        ].map((v) => new T.Vector3(...v)),
      )
      solid(new T.TubeGeometry(curve, 54, 0.43, 20, false), 0, 0, 0, scarlet)
      solid(new T.TorusGeometry(1.13, 0.29, 14, 42), -3.5, 1.42, 7.7, chalk, 0, 1.32)
    } else if (id === 'unfinished') {
      for (const x of [-4, -2.48, 2.48, 4])
        for (const z of [1.18, 1.97]) box(x, 3.35, z, 0.085, 6.7, 0.085, bronze)
      for (let i = 0; i < 4; i++)
        for (const s of [-1, 1]) {
          box(s * 3.24, 0.12 + 1.64 * i, 1.59, 2, 0.11, 1.13, ochre)
          box(
            s * 3.24,
            0.94 + 1.64 * i,
            1.96,
            0.055,
            2.22,
            0.055,
            bronze,
            0,
            (i % 2 ? 1 : -1) * 0.75,
          )
        }
      cylinder(-3.5, 0.55, 2.52, 0.42, 1.1, chalk)
      ball(-3.5, 1.48, 2.52, 0.45, chalk, 0.81, 1.22)
    } else if (id === 'window') {
      for (const s of [-1, 1]) {
        box(s * 3, 0.08, 2.1, 2.1, 0.16, 3.8, cream)
        box(s * 3, 0.17, 2.1, 1.91, 0.025, 3.58, 0x479d93, 0, 0, surface.water)
      }
      box(0, 5.67, 4.24, 11, 0.44, 9.35, cream)
      pool(0, 5.91, 4.24, 10.7, 9)
    } else {
      // A limestone triumphal arch with paired engaged columns and a pediment.
      const front = doorway + 1.54
      arch(0, doorway, 7.61, 3.24, 3.9, cream, 2.94)
      for (const side of [-1, 1]) {
        const x = side * 4.44
        box(x, 5.75, doorway, 2.22, 11.5, 2.9, cream)
        box(x, 0.58, doorway, 2.38, 1.16, 3.4, chalk)
        box(x, 1.21, doorway, 2.46, 0.16, 3.53, cream)
        box(x, 7.59, doorway, 2.34, 0.22, 3, chalk)
        for (const dx of [-0.74, 0.74]) {
          const shaft = x + dx
          cylinder(shaft, 6.22, front, 0.355, 9.6, chalk, 0.293)
          for (const [y, r] of [
            [1.4, 0.45],
            [1.6, 0.39],
            [10.79, 0.33],
            [11, 0.41],
          ]) {
            cylinder(shaft, y, front, r, 0.16, cream)
          }
          box(shaft, 11.19, front, 0.96, 0.24, 0.96, chalk)
        }
        // Recessed panel between each pair of columns.
        box(x, 5.07, front - 0.08, 0.86, 6.2, 0.08, 0xdab38d)
        box(x, 5.07, front - 0.03, 0.7, 6.02, 0.04, cream)
      }
      box(0, 11.55, doorway, 11.55, 0.48, 4.14, chalk)
      box(0, 12.08, doorway, 11.32, 0.58, 3.87, cream)
      for (let i = -16; i <= 16; i++) box(i * 0.344, 12.29, front + 0.46, 0.17, 0.23, 0.23, chalk)
      box(0, 12.53, doorway, 11.97, 0.3, 4.34, chalk)
      const tympanum = new T.Shape()
      tympanum.moveTo(-5.86, 0)
      tympanum.lineTo(0, 2.12)
      tympanum.lineTo(5.86, 0)
      tympanum.closePath()
      solid(
        new T.ExtrudeGeometry(tympanum, { depth: 3.98, bevelEnabled: false }),
        0,
        12.64,
        doorway - 1.99,
        0xe4bf96,
      )
      for (const side of [-1, 1]) {
        box(2.96 * side, 13.73, doorway, 6.43, 0.27, 4.38, chalk, 0, -side * Math.atan2(2.12, 5.86))
      }
      solid(new T.TorusGeometry(0.47, 0.085, 10, 36), 0, 13.45, doorway + 2.02, chalk)
      cylinder(0, 9.93, doorway, 0.034, 2.18, bronze)
      cylinder(0, 8.9, doorway, 0.156, 0.14, gold, 0.108)
      cylinder(0, 8.98, doorway, 0.076, 0.11, bronze)
      ball(0, 7.23, doorway, 1.65, scarlet)
    }
  }
  for (const id of wings) {
    wing = new T.Group()
    wing.name = id
    scene.add(wing)
    const { x, y, z, side } = rooms[id]
    wing.position.set(x, y, z)
    wing.rotation.y = (-side * pi) / 2
    // End the foundation at the underside of the stone finish, never at its top.
    if (y > 0) box(0, -(y + 0.2) / 2, 4.07, 11, y - 0.2, 10.3, cream)
    box(0, -0.1, 4.07, 11, 0.2, 10.35, chalk, 0, 0, surface.tile)
    box(0, 2.87, -0.25, 10.93, 5.74, 0.5, cream)
    box(0, 5.73, -0.15, 11.1, 0.18, 0.96, chalk)
    if (id !== 'time-machine') {
      const entry = galleries.find((g) => g.id === id)
      const mural = picture('./architecture/' + id + '.webp', 0, 2.84, 0.01, 10.82, 5.68)
      mural.material.userData.mural = true
      // Reflect the eastern arcade so the real telescope stands alone.
      if (id === 'lab') {
        const u = mural.geometry.attributes.uv
        for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * 0.5 + 0.5)
        mural.scale.x = 0.5
        mural.position.x = 2.705
        const west = mural.clone()
        west.scale.x = -0.5
        west.position.x = -2.705
        wing.add(west)
      }
      const framed = entry.works?.length && entry.cover
      box(0, 2.7, 0.26, 5.1, 5.4, 0.52, chalk, 0, 0, framed ? surface.wall : surface.plaster)
      box(0, 5.32, 0.32, 5.28, 0.16, 0.62, cream)
      box(0, 5.45, 0.32, 5.38, 0.12, 0.7, chalk)
      box(0, 0.1, 0.57, 5.17, 0.2, 0.14, cream)
      if (entry.drafts) {
        for (const s of [-1, 1]) {
          box(s * 1.01, 2.65, 0.61, 1.81, 2.31, 0.16, bronze)
          picture('./plates/sketch-' + (s === 1 ? 2 : 1) + '.svg', s * 1.01, 2.65, 0.7, 1.71, 2.21)
        }
      }
      if (framed) {
        box(0, 2.65, 0.688, 3.846, 2.463, 0.019, gold)
        const frame = box(0, 2.65, 0.61, 3.92, 2.55, 0.16, bronze)
        frame.computeBoundingBox()
        wing.userData.frame = frame.boundingBox
        box(0, 2.65, 0.7, 3.81, 2.43, 0.03, 0xfff7e8)
        picture('./plates/' + entry.cover + '.jpg', 0, 2.65, 0.72, 3.62, 2.26)
      }
    } else {
      box(0, 3.72, 0.2, 8, 7.44, 0.4, chalk, 0, 0, surface.plaster)
      for (const s of [-1, 1]) {
        for (let i = 0; i < 9; i++) box(3.58 * s, i * 0.82 + 0.34, 0.43, 0.036, 0.6, 0.1, gold)
      }
      if (galleries.find((g) => g.id === id).games) {
        const games = new T.Group()
        games.name = 'game-plates'
        wing.add(games)
        for (const [year, x, w] of [
          [2021, -1.497, 3.64],
          [2026, 2.096, 2.442],
        ]) {
          const plate = picture('./plates/' + year + '.jpg', x, 2.956, 0.55, w, 4.606)
          plate.add(gameFrame(w, 4.606))
          plate.material.transparent = true
          games.add(plate)
        }
      }
      for (const s of [-1, 1]) pier(4 * s, 0.7, 4.34, cream)
      arch(0, 0.7, 4.34, 3.74, 4, cream)
    }
    details(id)
    if (side) {
      // The aisle-facing arch is wide enough to walk straight into the room.
      for (const s of [-1, 1]) {
        pier(2.91 * s, doorway, 2.95, cream)
        pier(5.19 * s, doorway, 3.68, cream)
        arch(4.05 * s, doorway, 3.68, 0.875, 2.08, cream)
        for (let j = 0; j < 3; j++) pier(5.19 * s, 0.4 + j * 2.7, 5.34, cream)
        box(5.19 * s, 5.49, 4.2, 0.52, 0.55, 9.1, cream)
      }
      arch(0, doorway, 2.95, 2.65, 2.92, cream)
      if (id === 'lab' || id === 'studio') {
        for (let i = 0; i < 9; i++) box(0, 5.59, 0.52 + i * 0.95, 10.62, 0.24, 0.24, chalk)
      }
      if (id === 'window' || id === 'lab') {
        // The front colonnade looks onto the lower terrace.
        const saved = pieces
        pieces = []
        for (let j = 0; j < 3; j++) arch(-2.7 + j * 2.7, 0, 3.58, 1.084, 1.85, cream)
        for (const g of pieces) g.rotateY((-side * pi) / 2).translate(5.19 * side, 0, 4.45)
        pieces = saved.concat(pieces)
      }
      if (id === 'unfinished') {
        // Unroofed workshop with a brass scaffold on the upper terrace.
        for (const u of [-4.55, -3.56, -2.57]) {
          for (const v of [3.6, 5.3]) cylinder(u, 3.1, v, 0.048, 6.2, bronze)
          for (const y of [1.3, 3.3, 5.3]) box(u, y, 4.45, 0.09, 0.08, 1.8, gold)
        }
        for (const y of [1.3, 3.3, 5.3]) {
          box(-3.56, y, 4.45, 2.1, 0.1, 1.55, ochre)
          box(-3.56, y + 0.56, 5.3, 2.1, 0.06, 0.08, bronze)
        }
      }
      if (id === 'studio' || id === 'unfinished') tree(4.47 * side, 7.58, 6.92)
      if (id === 'playground') visitor(-4.83, 0, 6.53, 0x393535)
      if (id === 'unfinished') visitor(3.23, 0, 5.07, 0xf6ead7)
      if (id === 'window') {
        visitor(4.41, 0, 5.81, clay, true)
        cylinder(3.47, 0.74, 6.65, 0.44, 1.48, chalk)
        for (let i = 0; i < 4; i++)
          solid(new T.TorusGeometry(0.61, 0.034, 6, 36), 3.47, 2.12, 6.65, gold, 0, (i * pi) / 4)
        ball(3.47, 2.12, 6.65, 0.17, gold)
      }
      if (id === 'studio') visitor(-4.31, 0, 5.6, bronze)
      tree(-4.62 * side, 2.45, 5.35)
    }
    finish()
  }

  function pool(x, y, z, w, d) {
    box(x, y, z, w, 0.12, d, 0x388980, 0, 0, surface.water)
    for (const s of [-1, 1]) {
      box(x + (s * w) / 2, y + 0.08, z, 0.27, 0.38, d + 0.26, chalk)
      box(x, y + 0.08, z + (s * d) / 2, w, 0.38, 0.27, chalk)
    }
  }
  function stairs(x, z, width, length, bottom, top, count) {
    const run = length / count
    const rise = (top - bottom) / count
    for (let i = 0; i < count; i++) {
      const h = bottom + (i + 1) * rise
      box(x, (h - 0.185) / 2, z - run * (i + 0.5), width, h + 0.055, run, cream)
      box(x, h - 0.0325, z - run * (i + 0.5), width + 0.015, 0.065, run + 0.055, chalk)
    }
    for (const s of [-1, 1]) {
      const edge = x + s * (width / 2 + 0.21)
      for (const [parapet, c] of [
        [0.19, cream],
        [0.61, chalk],
      ]) {
        solid(
          new T.BoxGeometry(
            parapet > 0.2 ? 0.5 : 0.42,
            parapet > 0.2 ? 0.12 : 1,
            Math.hypot(length, top - bottom),
          ),
          edge,
          (top + bottom) / 2 + parapet,
          z - length / 2,
          c,
          Math.atan2(top - bottom, length),
        )
      }
      for (const u of [0, 1]) {
        const h = bottom + u * (top - bottom) + 0.9
        box(edge, h / 2, z - u * length, 0.59, h, 0.59, cream)
        box(edge, h, z - u * length, 0.69, 0.15, 0.69, chalk)
      }
    }
  }
  wing = new T.Group()
  scene.add(wing)
  // Cutaway plinth with deep, shadowed niches along the street.
  box(0, -1.43, -2.15, 39.5, 2.6, 35.75, cream)
  box(0, -2.67, -1.45, 40, 0.36, 37.72, chalk)
  box(0, -0.17, -1.44, 39.63, 0.24, 37.55, chalk)
  solid(new T.PlaneGeometry(39.63, 37.55), 0, -0.012, -1.44, 0xecd9c2, -pi / 2, 0, 0, surface.tile)
  box(0, -1.33, 15.8, 39.52, 2.48, 0.38, ochre)
  for (let i = 0; i < 14; i++) {
    const x = -18.18 + i * 2.8
    arch(x, 16.59, -1.53, 1.13, 1.38, cream, 1.28)
    box(x - 1.4, -2.03, 16.59, 0.54, 1.03, 1.28, cream)
  }
  box(19.62, -2.03, 16.59, 0.54, 1.03, 1.28, cream)
  // Lower forecourt, upper walkways, and steps around the clock tower.
  for (const s of [-1, 1]) {
    box(14.72 * s, 2.67, -14.4, 9.85, 5.34, 11, cream)
    box(7.39 * s, 2.71, -11.05, 3.87, 5.48, 17.9, cream)
    stairs(7.62 * s, 4.85, 3.26, 7, 0, 5.45, 25)
    box(18.69 * s, 0.38, 15.19, 1.6, 0.76, 3.54, chalk)
    tree(18.69 * s, 15.2, 5.6)
    tree(18.69 * s, 14.06, 4.7)
    // Side bridges shelter the shorter flights and frame the main staircase.
    arch(s * 7.32, 2.04, 5.14, 2.33, 2.64, cream, 1.77)
    for (const dx of [-2.59, 2.59]) pier(s * 7.32 + dx, 2.04, 5.14, cream)
    box(7.32 * s, 8.01, 2.04, 5.52, 0.44, 1.74, chalk)
    for (const v of [1.23, 2.84]) {
      for (let j = 0; j < 12; j++) box(s * (4.85 + j * 0.45), 8.53, v, 0.058, 0.63, 0.058, bronze)
      box(7.32 * s, 8.86, v, 5.15, 0.07, 0.08, gold)
    }
    for (let i = 0; i < 2; i++) tree(s * 4.69, 9.18 + i * 1.1, 3.75 + random() * 2.37)
    box(s * 4.64, 0.32, 9.69, 1.47, 0.64, 2.67, cream)
    box(s * 4.64, 0.655, 9.69, 1.23, 0.06, 2.35, green)
    for (let i = 0; i < 3; i++)
      tree(s * (6.13 + 1.04 * i), -18.34, 13 + random() * 3, s < 0 ? 9.45 : 5.45)
  }
  stairs(-7.68, -6.25, 3.34, 6.51, 5.45, 9.45, 20)
  box(-7.69, 4.71, -16.4, 4.41, 9.45, 7.2, cream)
  box(0, 2.98, -11.15, 10.97, 6, 17.72, cream)
  stairs(0, 10, 6.52, 5.44, 0, 3, 15)
  box(0, 1.49, 3.81, 7.4, 3, 1.5, chalk)
  stairs(0, 3.06, 6.52, 5.44, 3, 6, 15)
  visitor(-1.32, 3, 3.9, 0xf4dec1, true)
  visitor(0.71, 6, -2.77, 0x383535)
  visitor(-6.29, 8.23, 2.2, clay)
  box(-11.59, 0.41, 15, 12.15, 0.83, 2.33, chalk)
  box(-11.59, 0.83, 15, 11.8, 0.07, 1.97, green)
  for (let j = 0; j < 34; j++)
    ball(
      -17.15 + j * 0.33,
      1,
      14.65 + random() * 0.58,
      0.33 + random() * 0.31,
      green + Math.floor(random() * 8) * 0x060600,
      1,
      0.78,
      surface.leaves,
    )
  for (let i = 0; i < 3; i++) tree(-7.15 + i * 1.01, 15.22, 4.47 + random() * 2, 0.7)
  pool(12.45, 0.08, 14.37, 9.68, 2.78)
  for (let i = 0; i < 6; i++) {
    const z = -18.86 + i * 1.66
    box(19.24, 8.12, z, 0.56, 5.38, 0.49, cream)
    box(19.24, 11.15, z, 0.54, 0.98, 1.69, chalk)
  }
  for (let i = 0; i < 10; i++) {
    const x = 5.88 + i * 1.41
    box(x, 8.17, -19.6, 0.55, 5.7, 0.62, cream)
    if (i < 9) arch(x + 0.705, -19.6, 10.85, 0.435, 1.1, cream)
  }
  finish()
  const ground = new T.Mesh(
    new T.PlaneGeometry(80, 75),
    new T.ShadowMaterial({ color: 0x7c4626, opacity: 0.24 }),
  )
  ground.rotation.x = -pi / 2
  ground.position.set(0, -2.88, -5)
  ground.receiveShadow = true
  scene.add(ground)
}
