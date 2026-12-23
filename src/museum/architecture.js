import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { angle, radial, wings, wall, arcade } from './route'
import { galleries } from '../data/galleries'

const cream = 0xf4d7ac,
  chalk = 0xffedcc,
  ochre = 0xd99e69,
  clay = 0xc85631,
  scarlet = 0xf04512,
  bronze = 0x644630,
  gold = 0xd6a04a,
  green = 0x435332
const pi = Math.PI
function grain() {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const ctx = c.getContext('2d')
  const pixels = ctx.createImageData(256, 256)
  for (let p = 0; p < pixels.data.length; p += 4) {
    const l = 228 + Math.random() * 27
    pixels.data.set([l, l, l, 255], p)
  }
  ctx.putImageData(pixels, 0, 0)
  const tex = new T.CanvasTexture(c)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  return tex
}

// Bake the static stonework of each wing into one vertex-coloured mesh.
// Only the display images need separate materials.
export function buildMuseum(scene, invalidate) {
  const stone = new T.MeshLambertMaterial({ vertexColors: true, map: grain() })
  const loader = new T.TextureLoader()
  const paint = new T.Color()

  let pieces = [],
    wing,
    seed = 1987
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  function solid(geometry, x, y, z, color, rx = 0, ry = 0, rz = 0) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry
    g.rotateX(rx).rotateZ(rz).rotateY(ry).translate(x, y, z)
    paint.set(color)
    const pos = g.attributes.position
    const rgb = new Float32Array(pos.count * 3)
    for (let i = 0; i < pos.count; i++) {
      const ao = 0.76 + 0.24 * Math.min(1, Math.max(0, pos.getY(i) / 1.15))
      rgb[i * 3] = paint.r * ao
      rgb[i * 3 + 1] = paint.g * ao
      rgb[i * 3 + 2] = paint.b * ao
    }
    g.setAttribute('color', new T.BufferAttribute(rgb, 3))
    pieces.push(g)
  }
  function box(x, y, z, w, h, d, c, ry = 0, rz = 0) {
    solid(new T.BoxGeometry(w, h, d), x, y, z, c, 0, ry, rz)
  }
  function cylinder(x, y, z, r, h, c, top = r, tilt = 0) {
    solid(new T.CylinderGeometry(top, r, h, 24), x, y, z, c, 0, 0, tilt)
  }
  function ball(x, y, z, r, c, sx = 1, sy = 1) {
    solid(new T.SphereGeometry(r, 24, 16).scale(sx, sy, sx), x, y, z, c)
  }
  function finish() {
    const mesh = new T.Mesh(mergeGeometries(pieces), stone)
    mesh.castShadow = mesh.receiveShadow = true
    wing.add(mesh)
    pieces = []
  }
  function tree(x, z, h) {
    cylinder(x, 0.48, z, 0.08, 1, bronze)
    for (let j = 0; j < 4; j++)
      ball(
        x + 0.05 * Math.sin(j),
        h * (0.4 + 0.09 * j),
        z,
        h,
        green + j * 0x070600,
        0.1 - j * 0.014,
        0.32,
      )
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
    solid(new T.TorusGeometry(r + 0.11, 0.055, 6, 42, pi), x, base, z + depth / 2, c)
    box(x, base + h, z, r * 2 + 0.69, 0.135, depth + 0.17, c)
  }
  function picture(url, x, y, z, w, h) {
    const tex = loader.load(url, () => {
      mesh.visible = true
      invalidate()
    })
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 4
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex }))
    mesh.visible = false
    mesh.position.set(x, y, z)
    wing.add(mesh)
    return mesh
  }
  function bookcase(s) {
    box(s * 3.8, 1.85, 0.72, 1.68, 3.7, 0.38, bronze)
    for (let i = 0; i <= 7; i++) {
      box(s * 3.8, 0.15 + i * 0.5, 0.95, 1.76, 0.065, 0.47, 0x986036)
      if (i === 7) break
      for (let b = 0; b < 13; b++) {
        const h = 0.22 + 0.22 * random()
        box(
          s * 3.8 - 0.7 + b * 0.115,
          0.19 + i * 0.5 + h / 2,
          1,
          0.09,
          h,
          0.28,
          [ochre, bronze, cream, green, clay][Math.floor(random() * 5)],
        )
      }
    }
  }
  function sculpture(s) {
    const x = 3.52 * s
    box(x, 0.58, 1.46, 1, 1.16, 1, chalk)
    if (s < 0) solid(new T.TorusGeometry(0.68, 0.22, 12, 44), x, 2.06, 1.46, clay, 0, 0.45)
    else ball(x, 1.87, 1.46, 0.7, chalk)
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
      cylinder(-3.3, 1.78, 2.28, 0.29, 0.3, gold, 0.08)
    } else if (id === 'lab') {
      telescope()
      cylinder(0, 6, -0.6, 3.05, 1.2, cream)
      solid(new T.SphereGeometry(3, 36, 18, 0, pi * 2, 0, pi / 2), 0, 6.55, -0.6, chalk)
      for (let i = 0; i < 8; i++)
        solid(new T.TorusGeometry(3.015, 0.038, 5, 30, pi), 0, 6.55, -0.6, bronze, 0, (i * pi) / 8)
      cylinder(0, 6.56, -0.6, 3.14, 0.17, bronze)
    } else if (id === 'playground') {
      sculpture(-1)
      sculpture(1)
      for (let i = 0; i < 4; i++) ball(2.6 + i * 0.32, 0.15, 2.65, 0.15, i % 2 ? gold : clay)
      solid(new T.TorusGeometry(1.78, 0.42, 18, 48), 0, 6.68, -0.34, scarlet, 0, -0.36)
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
        box(s * 3, 0.17, 2.1, 1.91, 0.025, 3.58, 0x5cabaa)
        for (let i = 0; i < 32; i++)
          box(
            s * 3 + random() * 1.4 - 0.7,
            0.19,
            0.4 + random() * 3.38,
            0.06 + random() * 0.44,
            0.008,
            0.021,
            0xb2e2d2,
          )
      }
      for (let i = -4; i <= 4; i++)
        box(i * 0.85, 4, -1.72, 0.76, 4 + 3 * random(), 0.83, i % 2 ? cream : ochre)
    } else {
      for (const x of [-2.8, 2.8]) pier(x, -0.18, 8, clay)
      arch(0, -0.18, 8, 2.54, 2.98, clay, 1.06)
      cylinder(0, 9.5, -0.18, 0.024, 2.3, bronze)
      ball(0, 8.02, -0.18, 1.32, scarlet)
    }
  }
  for (const id of wings) {
    wing = new T.Group()
    wing.name = id
    scene.add(wing)
    const a = angle(id),
      [x, z] = radial(a, wall)
    wing.position.set(x, 0, z)
    wing.rotation.y = -a
    const color = ['playground', 'time-machine'].includes(id) ? clay : cream
    box(0, 2.87, -0.25, 10.93, 5.74, 0.5, cream)
    box(0, 5.73, -0.15, 11.1, 0.18, 0.96, chalk)
    if (id !== 'time-machine') {
      const mural = picture('./architecture/' + id + '.webp', 0, 2.84, 0.01, 10.82, 5.68)
      // Reflect the eastern arcade so the real telescope stands alone.
      if (id === 'lab') {
        const u = mural.geometry.attributes.uv
        for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * 0.5 + 0.5)
        mural.scale.x = 0.5
        mural.position.x = 2.705
        const west = mural.clone()
        west.scale.x = -0.5
        west.position.x = -2.705
        west.visible = true
        wing.add(west)
      }
      box(0, 2.7, 0.26, 5.1, 5.4, 0.52, chalk)
      box(0, 5.32, 0.32, 5.28, 0.16, 0.62, cream)
      box(0, 5.45, 0.32, 5.38, 0.12, 0.7, chalk)
      box(0, 0.1, 0.57, 5.17, 0.2, 0.14, cream)
      const entry = galleries.find((g) => g.id === id)
      if (entry.drafts) {
        for (const s of [-1, 1]) {
          box(s * 1.01, 2.65, 0.61, 1.81, 2.31, 0.16, bronze)
          picture('./plates/sketch-' + (s === 1 ? 2 : 1) + '.svg', s * 1.01, 2.65, 0.7, 1.71, 2.21)
        }
      }
      if (entry.works?.length && entry.cover) {
        box(0, 2.65, 0.61, 3.92, 2.55, 0.16, bronze)
        box(0, 2.65, 0.7, 3.81, 2.43, 0.03, 0xfff7e8)
        picture('./plates/' + entry.cover + '.jpg', 0, 2.65, 0.72, 3.62, 2.26)
      }
    } else {
      box(0, 3.72, 0.2, 8, 7.44, 0.4, chalk)
      for (const s of [-1, 1]) {
        for (let i = 0; i < 9; i++) box(3.58 * s, i * 0.82 + 0.34, 0.43, 0.036, 0.6, 0.1, gold)
      }
      if (galleries.find((g) => g.id === id).games) {
        const games = new T.Group()
        games.name = 'game-plates'
        wing.add(games)
        for (const [year, x, w] of [
          [2021, -1.424, 3.72],
          [2026, 2.04, 2.49],
        ]) {
          const plate = picture('./plates/' + year + '.jpg', x, 2.82, 0.55, w, 4.69)
          games.add(plate)
        }
      }
      for (const s of [-1, 1]) pier(4 * s, 0.7, 4.34, clay)
      arch(0, 0.7, 4.34, 3.74, 4, clay)
    }
    details(id)
    for (const s of [-1, 1]) {
      const x = 2.91 * s
      pier(x, wall - arcade, 2.95, color)
      for (let i = 0; i < 3; i++) pier(s * (3.5 + i * 0.66), 2.1 + (2 - i) * 2.2, 5.22, cream)
      box(s * 4.18, 5.35, 4.2, 0.5, 0.25, 9, cream, -s * 0.288)
      tree(s * 4.52, 3.48, 3.6 + random() * 2.4)
      tree(s * 4.82, 1.75, 4.9 + random() * 2.9)
    }
    arch(0, wall - arcade, 2.95, 2.65, 2.92, color)
    if (id === 'studio' || id === 'unfinished')
      for (let i = 0; i < 12; i++) box(0, 5.48, 1.5 + i * 0.55, 10 - i * 0.3, 0.19, 0.105, ochre)
    finish()
  }
  wing = new T.Group()
  scene.add(wing)
  // Stepped stone podium and radial court.
  solid(new T.CylinderGeometry(21, 21.32, 1.5, 96, 1, false, pi / 2, pi), 0, -0.76, 0, cream)
  box(0, -0.76, 1.38, 42, 1.5, 2.79, cream)
  box(0, -1.42, 2.78, 42.42, 0.23, 0.28, ochre)
  box(0, -0.12, 2.78, 42.27, 0.21, 0.2, chalk)
  for (let i = 0; i < 8; i++) box(0, -1.47 + i * 0.18, 6.25 - i * 0.51, 11, 0.18, 0.57, chalk)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const x = s * (6.25 + i * 3.15)
      box(x, 0.2, 1.48, 1.38, 0.4, 1.38, chalk)
      box(x, 0.41, 1.48, 1.14, 0.03, 1.14, bronze)
      tree(x, 1.48, i % 2 ? 3.64 : 2.46)
    }
  }
  for (let i = 0; i < 6; i++) {
    const a = angle(wings[i]),
      [x, z] = radial(a, 9.5)
    box(x, 0.003, z, 0.045, 0.008, 18, ochre, -a)
  }
  for (const r of [8.5, 9])
    solid(new T.TorusGeometry(r, 0.035, 6, 100, pi), 0, 0.007, 0, ochre, -pi / 2)
  cylinder(0, 0.13, 0, 2.72, 0.28, cream)
  cylinder(0, 0.3, 0, 2.54, 0.065, 0x529e9b)
  cylinder(0, 0.55, 0, 0.84, 0.72, chalk)
  ball(0, 1.72, 0, 0.82, scarlet)
  finish()
  const ground = new T.Mesh(
    new T.PlaneGeometry(62, 48),
    new T.ShadowMaterial({ color: 0x7c4626, opacity: 0.18 }),
  )
  ground.rotation.x = -pi / 2
  ground.position.set(0, -1.58, -5)
  ground.receiveShadow = true
  scene.add(ground)
}
