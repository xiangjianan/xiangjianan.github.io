import { arcade, angle, position, station, travel, wings } from '../museum/route'
import { afterEach, it, expect, vi } from 'vitest'
import { mount, enableAutoUnmount } from '@vue/test-utils'
import { nextTick } from 'vue'
import App from '../App.vue'
import { setLocale } from '../data/locale'
import { galleries } from '../data/galleries'
enableAutoUnmount(afterEach)
afterEach(() => {
  history.replaceState(null, '', '/')
  vi.restoreAllMocks()
})
it('links all galleries to real projects, archived ideas or playable games', async () => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  setLocale('zh')
  const wrapper = mount(App)
  expect(wrapper.findAll('.door')).toHaveLength(6)
  expect(wrapper.get('.cta').attributes('href')).toBe('#time-machine')
  for (const room of galleries) {
    history.replaceState(null, '', '#' + room.id)
    window.dispatchEvent(new Event('hashchange'))
    await nextTick()
    if (room.works) {
      expect(wrapper.findAll('.work')).toHaveLength(room.works.length)
      for (const link of wrapper.findAll('.work a'))
        expect(link.attributes('href')).toMatch(/^https:/)
    } else if (room.id === 'unfinished') expect(wrapper.get('.drafts').text()).toContain('盲点模式')
  }
  expect(wrapper.text()).toContain('已探索　6 / 6')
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
      expect(wrapper.get('.architecture').attributes('src')).toContain(room.id + '.webp')
      expect(wrapper.findAll('.work,.drafts,iframe,.framed')).toHaveLength(0)
      expect(wrapper.findAll('.passage a')).toHaveLength(2)
    }
  } finally {
    galleries.splice(0, galleries.length, ...original)
  }
})

it('visits each real gallery through its own doorway in both directions', () => {
  expect([...wings].sort()).toEqual(galleries.map((g) => g.id).sort())
  for (const from of [null, ...wings]) {
    for (const to of [null, ...wings]) {
      if (to === from) continue
      const a = station(from),
        b = station(to)
      const crossed = []
      let previous = a
      for (let i = 1; i <= 100; i++) {
        const p = travel(a, b, i / 100)
        const [x, y, z] = position(p)
        const [ox, oy, oz] = position(previous)
        expect(Math.hypot(x - ox, y - oy, z - oz)).toBeLessThan(1.4)
        if (p.radius > arcade !== previous.radius > arcade) {
          expect(p.y).toBeLessThan(3)
          expect(Math.abs(p.yaw - p.heading)).toBeLessThan(0.02)
          crossed.push(p.heading)
        }
        previous = p
      }
      const doors = [from, to].filter(Boolean)
      expect(crossed).toHaveLength(doors.length)
      crossed.forEach((a, i) => expect(a).toBeCloseTo(angle(doors[i])))
    }
  }
})

it('passes the intervening gallery and can redirect mid-turn without teleporting', () => {
  const start = station('playground'),
    end = station('lab')
  const mid = travel(start, end, 0.5)
  expect(mid.heading).toBeCloseTo(angle('studio'))
  expect(mid.radius).toBeLessThan(arcade)
  expect(mid.yaw).toBeGreaterThan(mid.heading)
  for (const t of [0.08, 0.5, 0.9]) {
    const pose = travel(start, end, t)
    for (const next of [station('window'), station(null)]) {
      const first = travel(pose, next, 0.0001)
      for (const key of Object.keys(pose)) expect(first[key]).toBeCloseTo(pose[key], 4)
      expect(travel(pose, next, 1)).toEqual(next)
    }
  }
})

it('keeps navigation and the current notes link usable without WebGL', async () => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  const wrapper = mount(App)
  history.replaceState(null, '', '/#lab')
  window.dispatchEvent(new Event('hashchange'))
  await nextTick()
  expect(wrapper.classes()).not.toContain('travelling')
  expect(wrapper.get('.framed').attributes('href')).toBe('https://jindou-blog.pages.dev')
  expect(wrapper.get('.framed img').attributes('src')).toContain('jindou-blog.jpg')
})
