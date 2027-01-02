import { alignGamePlates, projectFrame, sceneBounds, flightBounds } from '../museum/world'
import {
  Group,
  BoxGeometry,
  PerspectiveCamera,
  Scene,
  Vector3,
  Raycaster,
  Texture,
  TextureLoader,
} from 'three'
import { buildingVolume } from '../museum/occlusion'
import { buildMuseum } from '../museum/architecture'
import { radioGain, rooms, doorway, eye, position, station, flight, wings } from '../museum/route'
import { afterEach, it, expect, vi } from 'vitest'
import { mount, enableAutoUnmount } from '@vue/test-utils'
import { nextTick } from 'vue'
import App from '../App.vue'
import TimeMachine from '../components/TimeMachine.vue'
import { setLocale } from '../data/locale'
import { galleries } from '../data/galleries'
enableAutoUnmount(afterEach)
afterEach(() => {
  history.replaceState(null, '', '/')
  localStorage.removeItem('xiangjianan:museum-views')
  vi.restoreAllMocks()
})
it('links all galleries to real projects, archived ideas or playable games', async () => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  setLocale('zh')
  const wrapper = mount(App)
  expect(wrapper.findAll('.door')).toHaveLength(6)
  expect(wrapper.find('a[href="#field"]').exists()).toBe(false)
  expect(wrapper.get('.intro .mono').text()).toBe('2021 — 2027')
  expect(wrapper.get('.cta').attributes('href')).toBe('#time-machine')
  for (const room of galleries) {
    history.replaceState(null, '', '#' + room.id)
    window.dispatchEvent(new Event('hashchange'))
    await nextTick()
    if (room.works) {
      expect(wrapper.findAll('.show .work')).toHaveLength(room.works.length)
      expect(wrapper.findAll('.show .work button')).toHaveLength(room.works.length)
      expect(wrapper.findAll('.show .work a[target="_blank"]')).toHaveLength(room.works.length)
      expect(wrapper.find('.show iframe').exists()).toBe(false)
    } else if (room.id === 'unfinished') expect(wrapper.get('.drafts').text()).toContain('盲点模式')
  }
  expect(wrapper.text()).toContain('已探索　6 / 6')
})
it('addresses museum contact links to the assistant in both languages', async () => {
  setLocale('zh')
  const wrapper = mount(App)
  const contact = wrapper.get('.foot a[href^="mailto:"]')
  expect(contact.text()).toBe('联系助理')
  expect(contact.attributes('href')).toBe('mailto:xiang9872@dotmail.com')
  await wrapper.findAll('.bar button').at(-1).trigger('click')
  expect(contact.text()).toBe('Email assistant')
  expect(contact.attributes('href')).toBe('mailto:xiang9872@dotmail.com')
  setLocale('zh')
})

it('reveals the two playable pages independently after each one loads', async () => {
  history.replaceState(null, '', '/#time-machine')
  const wrapper = mount(App)
  const [early, modern] = wrapper.findAll('iframe')
  expect(early.classes()).not.toContain('loaded')
  await modern.trigger('load')
  expect(modern.classes()).toContain('loaded')
  expect(early.classes()).not.toContain('loaded')
  await early.trigger('load')
  expect(early.classes()).toContain('loaded')
})

function museumScene() {
  vi.spyOn(TextureLoader.prototype, 'load').mockImplementation(() => new Texture())
  const scene = new Scene()
  buildMuseum(scene, () => {})
  scene.updateMatrixWorld()
  return scene
}

it('places occluders in the rotated gallery and leaves the aisle in daylight', () => {
  const volume = buildingVolume()
  const wing = new Group()
  wing.position.set(-12, 5, 4)
  wing.rotation.y = Math.PI / 2
  wing.updateMatrix()
  volume.add(new BoxGeometry(2, 2, 1).translate(0, 1, 3), wing)
  const { data, width, height } = volume.texture.image
  function sample(x, y, z) {
    const col = Math.floor((x * volume.scale.x + 0.5) * width)
    const row = Math.floor((y + 3) * volume.scale.y * height)
    const slice = Math.floor((z * volume.scale.z + 0.5) * width)
    return data[(slice * height + row) * width + col]
  }
  expect(sample(-9, 6, 4)).toBe(255)
  expect(sample(-9, 6, 4.8)).toBe(255)
  expect(sample(-8, 6, 4)).toBe(0)
  expect(sample(0, 1, 3)).toBe(0)
  volume.texture.dispose()
})

it('anchors the four exhibit links to their wooden frames on desktop and mobile', () => {
  const scene = museumScene()
  for (const id of ['window', 'lab', 'studio', 'playground']) {
    const view = station(id)
    for (const [aspect, zoom] of [
      [2.2, 1],
      [1.22, 0.82],
    ]) {
      const camera = new PerspectiveCamera(
        (2 * Math.atan((view.lens * zoom) / (2 * aspect)) * 180) / Math.PI,
        aspect,
        0.16,
        180,
      )
      camera.position.set(...position(view))
      camera.rotation.y = -view.yaw
      camera.updateMatrixWorld()
      const rect = projectFrame(scene.getObjectByName(id), camera)
      expect(rect.left + rect.width / 2).toBeCloseTo(50)
      expect(rect.top + rect.height / 2).toBeCloseTo(50)
      expect(rect.width).toBeCloseTo(35.09 / zoom, 1)
      expect((rect.width * aspect) / rect.height).toBeCloseTo(3.92 / 2.55)
    }
  }
})

it('matches both framed previews to the live game bounds after resizing', () => {
  const group = museumScene().getObjectByName('game-plates')
  const view = station('time-machine')
  expect(group.children).toHaveLength(2)
  const camera = new PerspectiveCamera(
    (2 * Math.atan((view.lens * 0.72) / 2) * 180) / Math.PI,
    1 / 0.72,
    0.16,
    180,
  )
  camera.position.set(...position(view))
  camera.updateMatrixWorld()
  for (const [width, shells] of [
    [
      1200,
      [
        [240, 328.8, 394.94, 499.59],
        [694.94, 328.8, 265.06, 500.22],
      ],
    ],
    [
      850,
      [
        [165.75, 289.64, 284.83, 360.3],
        [493.08, 289.64, 191.16, 360.73],
      ],
    ],
  ]) {
    const hall = { left: 24, top: 180, width }
    const boxes = shells.map(([left, top, width, height]) => ({
      left: left + hall.left,
      top,
      width,
      height,
    }))
    alignGamePlates(group, hall, boxes)
    group.children.forEach((plate, i) => {
      const box = boxes[i]
      const { width: w, height: h } = plate.geometry.parameters
      // The frame should surround the live game, leaving its centre open.
      const ray = new Raycaster()
      for (const offset of [0, w / 2 + 0.06, -w / 2 - 0.06]) {
        ray.set(plate.localToWorld(new Vector3(offset, 0, 1)), new Vector3(0, 0, -1))
        expect(ray.intersectObjects(plate.children).length > 0).toBe(offset !== 0)
      }
      for (const side of [-1, 1]) {
        const pt = plate
          .localToWorld(new Vector3((side * w) / 2, (-side * h) / 2, 0))
          .project(camera)
        expect(hall.left + ((1 + pt.x) * width) / 2).toBeCloseTo(
          box.left + ((side + 1) * box.width) / 2,
        )
        expect(hall.top + ((1 - pt.y) * width * 0.72) / 2).toBeCloseTo(
          box.top + ((side + 1) * box.height) / 2,
        )
      }
    })
  }
})

it('keeps both original games mounted through solo and language switches', async () => {
  history.replaceState(null, '', '/#time-machine')
  const wrapper = mount(App)
  const frames = wrapper.findAll('iframe')
  expect(frames.map((f) => f.attributes('src'))).toEqual([
    './exhibits/2021/index.html',
    './exhibits/2026/index.html',
  ])
  await wrapper.get('.edition button').trigger('click')
  expect(wrapper.findAll('article')[1].isVisible()).toBe(false)
  await wrapper.get('.edition button').trigger('click')
  await wrapper.findAll('.bar button').at(-1).trigger('click')
  wrapper.findAll('iframe').forEach((f, i) => {
    expect(f.element).toBe(frames[i].element)
    expect(f.isVisible()).toBe(true)
  })
})

it('preserves the floor plan and all six rooms without any exhibits', async () => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  const original = [...galleries]
  try {
    galleries.splice(0, galleries.length, ...original.map(({ id, zh, en }) => ({ id, zh, en })))
    const wrapper = mount(App)
    expect(wrapper.get('.model img').attributes('src')).toContain('museum.webp')
    expect(wrapper.findAll('.door')).toHaveLength(6)
    for (const room of galleries) {
      history.replaceState(null, '', '/#' + room.id)
      window.dispatchEvent(new Event('hashchange'))
      await nextTick()
      expect(wrapper.get('.show .architecture').attributes('src')).toContain(room.id + '.webp')
      expect(wrapper.findAll('.work,.drafts,iframe,.framed')).toHaveLength(0)
      expect(wrapper.findAll('.passage a')).toHaveLength(2)
    }
  } finally {
    galleries.splice(0, galleries.length, ...original)
  }
})

it('keeps the lobby still while hovering over the illustrated plan', async () => {
  const wrapper = mount(App)
  const plan = wrapper.get('.site-plan')
  const event = new MouseEvent('pointermove', { clientX: 100, clientY: 50 })
  Object.defineProperty(event, 'pointerType', { value: 'mouse' })
  plan.element.dispatchEvent(event)
  expect(wrapper.get('.model').element.style.transform).toBe('')
  await wrapper.get('.wings a').trigger('pointerenter')
  expect(wrapper.get('.door').classes()).toContain('lit')
})

it('reserves the game frames but staggers startup on the way from the lobby', async () => {
  vi.useFakeTimers()
  try {
    const wrapper = mount(TimeMachine, { props: { fromLobby: true } })
    expect(wrapper.findAll('.game-shell')).toHaveLength(2)
    expect(wrapper.findAll('iframe')).toHaveLength(0)
    await vi.advanceTimersByTimeAsync(450)
    expect(wrapper.findAll('iframe')).toHaveLength(1)
    await vi.advanceTimersByTimeAsync(300)
    expect(wrapper.findAll('iframe')).toHaveLength(2)
  } finally {
    vi.useRealTimers()
  }
})

it.each(wings)('starts gently and turns only toward %s from the lobby', (id) => {
  const { at, duration } = flight(station(), station(id))
  for (const key of ['pitch', 'yaw']) {
    let previous = at(0)[key]
    for (let ms = 16; ms <= duration; ms += 16) {
      const angle = at(ms / duration)[key]
      const direction = Math.sign(station(id)[key] - station()[key])
      expect((angle - previous) * direction).toBeGreaterThanOrEqual(-1e-10)
      expect((Math.abs(angle - previous) * 180) / Math.PI).toBeLessThan(ms === 16 ? 0.03 : 1.45)
      previous = angle
    }
  }
})

it('passes side doors within the opening and stops at the clock tower entrance', () => {
  expect([...wings].sort()).toEqual(galleries.map((g) => g.id).sort())
  for (const from of [null, ...wings]) {
    for (const to of [null, ...wings]) {
      if (to === from) continue
      const start = station(from),
        end = station(to)
      const { at } = flight(start, end)
      const inside = (p, id) => {
        const { x, y, z, side } = rooms[id]
        const depth = side ? (x - p.x) * side : p.z - z
        const lateral = side ? p.z - z : p.x - x
        return depth >= 0 && depth < doorway && Math.abs(lateral) < 5.5 && p.y >= y && p.y < y + 5.5
      }
      let prev = start
      const doors = []
      for (let i = 1; i <= 500; i++) {
        const p = at(i / 500)
        expect(Math.hypot(...position(p).map((v, k) => v - position(prev)[k]))).toBeLessThan(1.5)
        for (const id of wings) {
          if (inside(p, id) === inside(prev, id)) continue
          const { x, y, z, side } = rooms[id]
          expect(Math.abs(side ? p.z - z : p.x - x)).toBeLessThan(1.2)
          expect(Math.abs(p.y - y - eye)).toBeLessThan(0.85)
          doors.push(id)
        }
        prev = p
      }
      expect(doors).toEqual([from, to].filter((id) => rooms[id]?.side))
      expect(at(1)).toEqual(end)
      if (to === 'time-machine') {
        expect(end.x).toBe(rooms[to].x)
        expect(end.y).toBe(rooms[to].y + eye)
        expect(end.z - rooms[to].z).toBeGreaterThan(doorway)
      }
    }
  }
})

it('decelerates along the full length of every route without a pause or a corner', () => {
  for (const from of wings)
    for (const to of wings) {
      if (from === to) continue
      const { at, length } = flight(station(from), station(to))
      let prev = at(0),
        lastSpeed = Infinity,
        direction
      for (let i = 1; i <= 100; i++) {
        const p = at(i / 100)
        const delta = position(p).map((v, k) => v - position(prev)[k])
        const speed = Math.hypot(...delta)
        expect(speed).toBeLessThan(lastSpeed)
        expect(speed / length).toBeCloseTo((201 - 2 * i) / 10000, 3)
        const tangent = delta.map((v) => v / speed)
        if (direction)
          expect(tangent.reduce((sum, v, k) => sum + v * direction[k], 0)).toBeGreaterThan(0.92)
        direction = tangent
        lastSpeed = speed
        prev = p
      }
    }
})

it('travels straight across open space and climbs in a shallow arc along one side', () => {
  const start = station('playground')
  const across = flight(start, station('window'))
  expect(across.length).toBeCloseTo(2 * Math.abs(start.x))
  expect(across.at(0.5).x).toBeCloseTo(-start.x / 2)
  const upper = station('lab')
  const climb = flight(start, upper)
  expect(climb.length).toBeLessThan(Math.hypot(upper.y - start.y, upper.z - start.z) * 1.1)
  expect(climb.at(0.5).y).toBeGreaterThan(station('studio').y)
  for (const t of [0.1, 0.44, 0.8]) {
    const pose = climb.at(t)
    const redirect = flight(pose, station('window'))
    expect(redirect.at(0)).toEqual(pose)
    expect(redirect.at(1)).toEqual(station('window'))
  }
})

it('retains the camera velocity when a second click redirects a flight', () => {
  const original = flight(station('studio'), station('playground'))
  const point = original.at(0.35)
  const prev = original.at(0.35 - 16 / original.duration)
  const velocity = Object.fromEntries(Object.keys(point).map((k) => [k, (point[k] - prev[k]) / 16]))
  const end = station('lab')
  const next = flight(point, end, velocity)
  const first = next.at(0.01 / next.duration)
  for (const key of ['x', 'y', 'z', 'yaw', 'pitch', 'lens']) {
    expect((first[key] - point[key]) / 0.01).toBeCloseTo(velocity[key], 4)
  }
  expect(next.at(0.5)).toEqual(flight(point, end).at(0.5))
  expect(next.at(1)).toEqual(end)
})

it('keeps navigation and the current notes link usable without WebGL', async () => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  const wrapper = mount(App)
  history.replaceState(null, '', '/#lab')
  window.dispatchEvent(new Event('hashchange'))
  await nextTick()
  expect(wrapper.classes()).not.toContain('travelling')
  await wrapper.get('.enter-work').trigger('click')
  expect(wrapper.get('.work-page iframe').attributes('src')).toBe('https://jindou-blog.pages.dev')
  expect(wrapper.get('.framed img').attributes('src')).toContain('jindou-blog.jpg')
})

it('keeps a single walking surface on each gallery floor and stair tread', () => {
  const scene = museumScene()
  // Cast straight down through the finish. A second face within a few
  // millimetres of the top can win the depth test from a distant camera.
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0), 0, 0.13)
  function check(x, y, z) {
    ray.ray.origin.set(x, y + 0.1, z)
    const hits = ray.intersectObjects(scene.children)
    expect(hits.length).toBeGreaterThan(0)
    expect(hits[0].point.y).toBeCloseTo(y, 4)
    for (const hit of hits.slice(1)) expect(y - hit.point.y).toBeGreaterThan(0.01)
  }
  for (const { x, y, z, side } of Object.values(rooms)) {
    check(x - side * 4.37, y, z + (side ? 0.18 : 3.42))
  }
  for (let i = 0; i < 15; i++) check(0.22, (i + 1) * 0.2, 10 - ((i + 0.5) * 5.44) / 15)
  check(1.25, -0.012, 13.11)
})

it('extends the gallery to both viewport edges while retaining the exhibit coordinates', () => {
  const base = { left: 120, top: -50, bottom: 1030 }
  const box = { left: 260, top: 150, width: 1400, height: 640 }
  const view = sceneBounds(base, box, 1920, false)
  expect(view.x + base.left).toBe(0)
  expect(view.w).toBe(1920)
  expect(view.y).toBe(0)
  expect(view.h).toBeGreaterThan(box.height + view.top)
  expect(view.x + view.side + base.left).toBe(box.left)
  expect(view.y + view.top + base.top).toBe(box.top)
  // The first frame must have the same edges despite the right-aligned lobby.
  const lobby = { ...box, left: 650, width: 1110 }
  const start = sceneBounds(base, lobby, 1920, false)
  expect(start).toMatchObject({ x: view.x, y: view.y, w: view.w, width: lobby.width })
  expect(start.side + start.x + base.left).toBe(lobby.left)
})

it('follows system appearance until the visitor chooses a theme', async () => {
  const scheme = Object.assign(new EventTarget(), { matches: true })
  const key = 'xiangjianan:museum-night'
  localStorage.removeItem(key)
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    beginPath() {},
    arc() {},
    fill() {},
    fillRect() {},
  })
  vi.stubGlobal('matchMedia', (query) =>
    query.includes('color-scheme') ? scheme : { matches: true },
  )
  try {
    const page = mount(App)
    expect(page.find('.stars').exists()).toBe(true)
    scheme.matches = false
    scheme.dispatchEvent(new Event('change'))
    await nextTick()
    expect(page.find('.stars').exists()).toBe(false)
    await page.get('.theme-switch').trigger('click')
    expect(localStorage.getItem(key)).toBe('1')
    expect(mount(App).find('.stars').exists()).toBe(true)
  } finally {
    localStorage.removeItem(key)
    vi.unstubAllGlobals()
  }
})

it('reverses the daylight clock from its current exposure and stops at dawn', async () => {
  const { useDaylight } = await import('../composables/useDaylight')
  const { ref } = await import('vue')
  let tick
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
    tick = callback
    return 1
  })
  vi.spyOn(performance, 'now').mockReturnValue(0)
  const night = ref(false)
  const page = mount({ setup: () => ({ phase: useDaylight(night) }), template: '<div />' })
  night.value = true
  await nextTick()
  tick(1600)
  expect(page.vm.phase).toBeCloseTo(0.5)
  vi.mocked(performance.now).mockReturnValue(1600)
  night.value = false
  await nextTick()
  expect(page.vm.phase).toBeCloseTo(0.5)
  tick(2400)
  expect(page.vm.phase).toBeGreaterThan(0)
  expect(page.vm.phase).toBeLessThan(0.5)
  tick(3200)
  expect(page.vm.phase).toBe(0)
})

it('keeps a live exhibit mounted while approaching, adjusting and returning', async () => {
  history.replaceState(null, '', '/#studio')
  const page = mount(App)
  await page.get('.enter-work').trigger('click')
  const frame = page.get('.work-page iframe')
  expect(frame.attributes('src')).toBe('./exhibits/minidesk/index.html')
  expect(frame.attributes('sandbox')).not.toContain('allow-popups')
  await page.get('.view-controls input').setValue('0.431')
  expect(page.get('.chamber').element.style.getPropertyValue('--near')).toBe('0.431')
  await page.get('.return-work').trigger('click')
  expect(page.get('.work-page').element.hasAttribute('inert')).toBe(true)
  await page.get('.enter-work').trigger('click')
  expect(page.get('iframe').element).toBe(frame.element)
  await page.findAll('.work button')[1].trigger('click')
  expect(page.find('iframe').exists()).toBe(false)
  await page.findAll('.phone-tabs button')[2].trigger('click')
  expect(page.get('.phone-shot').attributes('src')).toContain('history')
  await page.findAll('.work button')[2].trigger('click')
  expect(page.get('iframe').attributes('src')).toMatch(/loom/)
  expect(location.hash).toBe('#studio')
})

it('keeps gallery browsing contexts in place and remembers per-room approach distances', async () => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  history.replaceState(null, '', '/#window')
  const page = mount(App)
  async function visit(id) {
    history.replaceState(null, '', '/#' + id)
    window.dispatchEvent(new Event('hashchange'))
    await nextTick()
    await nextTick()
  }
  await page.get('.enter-work').trigger('click')
  const radio = page.get('iframe').element
  expect(radio.src).toContain('/exhibits/radio/')
  await page.get('.show input').setValue('0.69')
  await visit('studio')
  expect(page.get('.show input').element.value).toBe('0.69')
  expect(page.get('.show iframe').element.style.width).toBe('1240px')
  expect(page.get('.show .view-controls a').attributes('href')).toBe('https://minidesk.online')
  await page.get('.show input').setValue('0.95')
  await page.findAll('.show .work button')[2].trigger('click')
  const loom = page.get('.show iframe').element
  await visit('museum')
  await visit('window')
  expect(page.get('.show iframe').element).toBe(radio)
  expect(page.get('.show input').element.value).toBe('0.69')
  await visit('studio')
  expect(page.get('.show iframe').element).toBe(loom)
  expect(page.get('.show input').element.value).toBe('0.95')
  page.unmount()
  const refresh = mount(App)
  await nextTick()
  expect(refresh.get('.show iframe').attributes('src')).toContain('/loom/')
  expect(refresh.get('.show input').element.value).toBe('0.95')
})

it('attenuates radio with distance from City Window without falling silent', () => {
  const local = station('window')
  expect(radioGain(local)).toBe(1)
  expect(radioGain(station('unfinished'))).toBeGreaterThan(radioGain(station('lab')))
  for (const id of [...wings, undefined]) {
    if (id === 'window') continue
    expect(radioGain(station(id))).toBeGreaterThan(0)
    expect(radioGain(station(id))).toBeLessThan(0.35)
  }
})

it('keeps the horizon level while travelling between floors', () => {
  for (const from of wings)
    for (const to of wings) {
      if (from === to) continue
      const { at } = flight(station(from), station(to))
      for (const t of [0.1, 0.25, 0.5, 0.8]) expect(at(t).pitch).toBe(0)
    }
})

it('keeps the screen centre continuous from a scrolled gallery to a taller room and back', () => {
  const studio = { y: -85, top: 178, height: 562, approach: 0.95 }
  const hall = { y: 0, top: 216, height: 792, approach: 0 }
  const centre = (b) => b.y + b.top + b.height / 2
  for (const [start, end] of [
    [studio, hall],
    [hall, studio],
  ]) {
    let last = centre(start)
    const direction = Math.sign(centre(end) - last)
    for (let i = 0; i <= 100; i++) {
      const y = centre(flightBounds(start, end, i / 100, true))
      expect((y - last) * direction).toBeGreaterThanOrEqual(0)
      expect(Math.abs(y - last)).toBeLessThan(4)
      last = y
    }
    expect(last).toBeCloseTo(centre(end))
  }
  expect(flightBounds(studio, studio, 1 - Math.sqrt(0.5), true).approach).toBeLessThan(0.04)
})
