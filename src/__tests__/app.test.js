import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import App from '../SpatialArchive.vue'
import { reveal } from '../directives/reveal'
import { setLocale } from '../data/locale'
import {
  APP_STORE_URL,
  CHAPTERS,
  EMAIL,
  PLAYFUL_ARTIFACTS,
  REPOSITORIES,
  SCENES,
} from '../data/site'

enableAutoUnmount(afterEach)

const mountApp = (options = {}) =>
  mount(App, { ...options, global: { directives: { reveal } } })

describe('spatial personal site narrative, index drawer, and interactions', () => {
  beforeEach(() => {
    setLocale('en')
  })

  it('renders all 5 spatial scene sections and reveals content cleanly', () => {
    const wrapper = mountApp()
    SCENES.forEach((scene) => {
      expect(wrapper.find(`section#${scene.id}`).exists()).toBe(true)
    })
    wrapper.findAll('.reveal').forEach((el) => {
      expect(el.classes()).toContain('in')
    })
  })

  it('offers direct, bookmarkable navigation to every chapter and a separate project index', async () => {
    const wrapper = mountApp()
    expect(wrapper.get('.action-enter').attributes('href')).toBe('#desk')
    expect(wrapper.findAll('.rail-dot').map((a) => a.attributes('href')))
      .toEqual(SCENES.map(({ id }) => '#' + id))
    await wrapper.get('.open-index-link').trigger('click')
    expect(wrapper.get('dialog').attributes('id')).toBe('project-index')
  })

  it('lands on a chapter from a direct link after the mobile layout mounts', async () => {
    const scroll = vi.fn()
    const url = window.location.href
    try {
      window.history.replaceState(null, '', '#inquiry')
      const wrapper = mountApp({ attachTo: document.body })
      wrapper.get('#inquiry').element.scrollIntoView = scroll
      await nextTick()
      expect(scroll).toHaveBeenCalledWith({ block: 'start', behavior: 'instant' })
    } finally {
      window.history.replaceState(null, '', url)
    }
  })

  it('weaves core creations naturally into chapters with real platform links', () => {
    const wrapper = mountApp()
    const names = wrapper.findAll('.placard-name').map((el) => el.text())
    expect(names).toEqual(CHAPTERS.map((c) => c.artifact.name))

    const links = wrapper.findAll('.placard-link').map((a) => a.attributes('href'))
    expect(links).toContain('https://minidesk.online')
    expect(links).toContain(APP_STORE_URL)
    expect(links).toContain('https://xiangjianan.github.io/loom/')
    expect(links).toContain('https://github.com/xiangjianan/loom-ios')
    expect(links).toContain('https://jindou-blog.pages.dev')

    expect(wrapper.findAll('.play-item')).toHaveLength(PLAYFUL_ARTIFACTS.length)
  })

  it('opens the complete index drawer, filters by category, and closes cleanly', async () => {
    const wrapper = mountApp()
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)

    await wrapper.find('.nav-index').trigger('click')
    expect(wrapper.find('[role="dialog"]').exists()).toBe(true)
    expect(wrapper.findAll('.drawer-row')).toHaveLength(REPOSITORIES.length)

    const toolsBtn = wrapper.findAll('.drawer-filters button').find((b) => b.text() === 'Tools')
    await toolsBtn.trigger('click')
    expect(toolsBtn.attributes('aria-pressed')).toBe('true')
    expect(wrapper.findAll('.drawer-row')).toHaveLength(
      REPOSITORIES.filter((r) => r.category === 'tools').length,
    )

    await wrapper.find('.drawer-close').trigger('click')
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
  })

  it('switches language interactively between English and Chinese', async () => {
    const wrapper = mountApp()
    expect(wrapper.find('#arrival-title').text()).toContain('Ideas first.')
    expect(wrapper.get('#arrival-title em').text()).toBe('Form follows.')

    const toggle = wrapper.find('.lang-toggle')
    expect(toggle.text()).toBe('中文')

    await toggle.trigger('click')
    expect(document.documentElement.lang).toBe('zh-CN')
    expect(wrapper.find('#arrival-title').text()).toContain('先有念头，再找形态')
    expect(toggle.text()).toBe('EN')
  })

  it('keeps the reader on the same chapter when translated content reflows', async () => {
    const wrapper = mountApp({ attachTo: document.body })
    const scrollBy = vi.spyOn(window, 'scrollBy').mockImplementation(() => {})
    try {
      SCENES.forEach((scene, index) => {
        wrapper.get('#' + scene.id).element.getBoundingClientRect = () => ({
          top: (index - 2) * 800 - (document.documentElement.lang === 'en' ? 0 : 86),
        })
      })
      window.dispatchEvent(new Event('resize'))
      await new Promise(requestAnimationFrame)
      expect(wrapper.get('[aria-current]').attributes('href')).toBe('#loom')
      await wrapper.get('.lang-toggle').trigger('click')
      await nextTick()
      expect(scrollBy).toHaveBeenCalledWith({ top: -86, behavior: 'instant' })
    } finally {
      scrollBy.mockRestore()
    }
  })

  it('copies email on click with confirmation feedback', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    })

    const wrapper = mountApp()
    const mailBtn = wrapper.find('.action-mail')
    await mailBtn.trigger('click')

    expect(writeText).toHaveBeenCalledWith(EMAIL)
    expect(mailBtn.text()).toContain('Copied')
  })

  it('morphs continuously in both directions behind the scrolling mobile text', async () => {
    vi.stubGlobal('innerWidth', 390)
    vi.stubGlobal('innerHeight', 844)
    const wrapper = mountApp({ attachTo: document.body })
    try {
      const stage = wrapper.getComponent({ name: 'GaussianSplatStage' })
      const canvas = stage.get('canvas').element
      const height = window.innerHeight
      let scroll = 0
      SCENES.forEach(({ id }, index) => {
        wrapper.get('#' + id).element.getBoundingClientRect = () => ({
          top: index * height - scroll,
        })
      })

      for (const position of [0, 0.25, 0.5, 0.75, 1, 1.4, 2.3, 3.8, 4, 2.1, 0.65, 0]) {
        scroll = position * height
        window.dispatchEvent(new Event('scroll'))
        await new Promise(requestAnimationFrame)
        expect(stage.props('sceneProgress')).toBeCloseTo(position)
        expect(stage.props('activeScene')).toBe(Math.round(position))
        expect(wrapper.get('canvas').element).toBe(canvas)
      }
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('updates active scene and continuous scroll progress as the page scrolls', async () => {
    const wrapper = mountApp({ attachTo: document.body })
    Object.defineProperty(window, 'innerHeight', { value: 900, configurable: true })
    Object.defineProperty(document.documentElement, 'scrollHeight', { value: 4500, configurable: true })

    // Mock stacked section rects (each 900px tall) and simulate scrolling to Chapter II (loom, index 2)
    const scrollOffset = 1800
    Object.defineProperty(window, 'scrollY', { value: scrollOffset, configurable: true })
    SCENES.forEach((scene, idx) => {
      const el = document.getElementById(scene.id)
      el.getBoundingClientRect = () => ({
        top: idx * 900 - scrollOffset,
        bottom: (idx + 1) * 900 - scrollOffset,
        height: 900,
        width: 1200,
        left: 0,
        right: 1200,
      })
    })

    window.dispatchEvent(new Event('scroll'))
    await new Promise((r) => setTimeout(r, 25))
    await wrapper.vm.$nextTick()

    expect(wrapper.find('.site-shell').attributes('data-scene')).toBe('2')
    expect(wrapper.findAll('.rail-dot')[2].attributes('aria-current')).toBe('step')

  })
})
