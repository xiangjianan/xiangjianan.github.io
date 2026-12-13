import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DOMWrapper, mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import GaussianSplatStage from '../components/GaussianSplatStage.vue'
import { createGaussianSplatEngine } from '../webgl/gaussianSplatEngine'

vi.mock('../webgl/gaussianSplatEngine', () => ({ createGaussianSplatEngine: vi.fn() }))

describe('interactive background', () => {
  let stage
  let engine

  beforeEach(() => {
    vi.stubGlobal('WebGL2RenderingContext', class {})
    engine = {
      setScroll: vi.fn(), setPaused: vi.fn(), orbitBy: vi.fn(), setPointer: vi.fn(),
      resize: vi.fn(), destroy: vi.fn(),
    }
    createGaussianSplatEngine.mockReturnValue(engine)
  })

  afterEach(() => {
    stage?.unmount()
    stage = null
    vi.unstubAllGlobals()
    vi.resetAllMocks()
  })

  it('omits animation controls and drag instructions without WebGL2', async () => {
    vi.stubGlobal('WebGL2RenderingContext', undefined)
    stage = mount(GaussianSplatStage)
    await nextTick()
    expect(createGaussianSplatEngine).not.toHaveBeenCalled()
    expect(stage.find('button').exists()).toBe(false)
    expect(stage.find('.drag-hint').exists()).toBe(false)
  })

  it('keeps the manual pause preference across temporary suspension', async () => {
    stage = mount(GaussianSplatStage)
    await nextTick()
    const toggle = stage.get('button')
    await toggle.trigger('click')
    expect(engine.setPaused).toHaveBeenLastCalledWith(true)
    await stage.setProps({ suspended: true })
    await stage.setProps({ suspended: false })
    expect(engine.setPaused).toHaveBeenLastCalledWith(true)
    await toggle.trigger('click')
    expect(engine.setPaused).toHaveBeenLastCalledWith(false)
    await stage.setProps({ suspended: true })
    expect(engine.setPaused).toHaveBeenLastCalledWith(true)
    await stage.setProps({ suspended: false })
    expect(engine.setPaused).toHaveBeenLastCalledWith(false)
  })

  it('orbits only while the canvas holds the pointer, leaving page text selectable', async () => {
    stage = mount(GaussianSplatStage)
    const canvas = stage.get('canvas')
    canvas.element.setPointerCapture = vi.fn()
    const pointer = { pointerId: 1, isPrimary: true, button: 0, clientX: 10, clientY: 30 }
    const move = { ...pointer, clientX: 30, clientY: 20 }
    const page = new DOMWrapper(document.body)
    await page.trigger('pointerdown', pointer)
    await page.trigger('pointermove', move)
    expect(engine.orbitBy).not.toHaveBeenCalled()

    await canvas.trigger('pointerdown', pointer)
    expect(canvas.element.setPointerCapture).toHaveBeenCalledWith(1)
    await canvas.trigger('pointermove', move)
    expect(engine.orbitBy).toHaveBeenCalledWith(20, -10)
    await canvas.trigger('lostpointercapture')
    await canvas.trigger('pointermove', pointer)
    expect(engine.orbitBy).toHaveBeenCalledTimes(1)
  })

  it('leaves touch scrolling to the browser and only rotates on horizontal drags', async () => {
    stage = mount(GaussianSplatStage)
    const canvas = stage.get('canvas')
    canvas.element.setPointerCapture = vi.fn()
    const touch = { pointerType: 'touch', pointerId: 1, isPrimary: true, button: 0, clientX: 50, clientY: 90 }
    await canvas.trigger('pointerdown', touch)
    await canvas.trigger('pointermove', { ...touch, clientX: 52, clientY: 89 })
    await canvas.trigger('pointermove', { ...touch, clientX: 54, clientY: 74 })
    await canvas.trigger('pointermove', { ...touch, clientX: 80, clientY: 70 })
    expect(engine.orbitBy).not.toHaveBeenCalled()

    await canvas.trigger('pointerdown', touch)
    await canvas.trigger('pointermove', { ...touch, clientX: 65, clientY: 94 })
    expect(engine.orbitBy).toHaveBeenCalledWith(15, 0)
  })

  it('disposes lost contexts and restores the current scene before re-enabling controls', async () => {
    stage = mount(GaussianSplatStage)
    const canvas = stage.get('canvas')
    await canvas.trigger('webglcontextlost')
    expect(engine.destroy).toHaveBeenCalledOnce()
    expect(stage.find('button').exists()).toBe(false)
    await stage.setProps({ sceneProgress: 2, scrollProgress: 0.5, suspended: true })
    await canvas.trigger('webglcontextrestored')
    expect(createGaussianSplatEngine).toHaveBeenCalledTimes(2)
    expect(createGaussianSplatEngine).toHaveBeenLastCalledWith(canvas.element, { paused: true })
    expect(engine.setScroll).toHaveBeenLastCalledWith(2, 0.5)
    expect(stage.find('button').exists()).toBe(true)
  })

  it('honors reduced motion and releases listeners and resources when removed', () => {
    const motion = { matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }
    vi.stubGlobal('matchMedia', () => motion)
    stage = mount(GaussianSplatStage)
    expect(createGaussianSplatEngine).toHaveBeenCalledWith(stage.get('canvas').element, { paused: true })
    window.dispatchEvent(new Event('resize'))
    stage.unmount()
    stage = null
    window.dispatchEvent(new Event('resize'))
    expect(engine.resize).toHaveBeenCalledOnce()
    expect(engine.destroy).toHaveBeenCalledOnce()
    expect(motion.removeEventListener).toHaveBeenCalledWith('change', motion.addEventListener.mock.calls[0][1])
  })
})
