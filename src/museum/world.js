import * as T from 'three'
import { buildMuseum } from './architecture'
import { angle, radial, position, station, travel } from './route'

function lighting(scene) {
  scene.background = new T.Color(0xf9ecde)
  scene.add(new T.HemisphereLight(0xfff7ee, 0xffdfcb, 1.87))
  const sun = new T.DirectionalLight(0xfff2dc, 2.52)
  sun.position.set(-24, 40, 16)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -26, right: 26, bottom: -27, top: 27, near: 1, far: 90 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.022
  sun.shadow.bias = -0.00018
  scene.add(sun)
}

function interpolate(start, end, t) {
  const result = {}
  for (const key in start) result[key] = T.MathUtils.lerp(start[key], end[key], t)
  return result
}

export function createWorld(root, initial) {
  const canvas = root.querySelector('.world')
  const context = canvas.getContext('webgl2', { antialias: true, alpha: false })
  if (!context) return
  const renderer = new T.WebGLRenderer({ canvas, context, antialias: true })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(50, 1, 0.055, 120)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let id = initial,
    pose = station(id),
    rect,
    frame = 0,
    disposed = false
  lighting(scene)
  buildMuseum(scene, () => {
    if (!disposed && !frame) render()
  })

  const gamePlates = scene.getObjectByName('game-plates')
  function measure() {
    const base = root.getBoundingClientRect()
    const hall = id === 'time-machine' && base.width > 800
    const target = root.querySelector(
      '.site-plan,.chamber,' + (hall ? '.time-hall' : '.special-title'),
    )
    const b = target.getBoundingClientRect()
    return {
      x: b.left - base.left,
      y: b.top - base.top,
      w: b.width,
      h: hall ? b.width * 0.72 : b.height,
    }
  }
  function render() {
    const { x, y, w, h } = rect
    Object.assign(canvas.style, {
      width: w + 'px',
      height: h + 'px',
      transform: 'translate3d(' + x + 'px,' + y + 'px,0)',
    })
    camera.position.set(...position(pose))
    camera.rotation.set(pose.pitch, -pose.yaw, 0, 'YXZ')
    camera.aspect = w / h
    const zoom = 1 - 0.26 * pose.crop * (1 - T.MathUtils.smoothstep(camera.aspect, 1.25, 2.1))
    camera.fov = T.MathUtils.radToDeg(2 * Math.atan((zoom * pose.lens) / 2 / camera.aspect))
    camera.updateProjectionMatrix()
    if (gamePlates) gamePlates.visible = !!frame || id !== 'time-machine'
    renderer.render(scene, camera)
    if (!frame && !id) {
      for (const door of root.querySelectorAll('.door')) {
        const [x, z] = radial(angle(door.dataset.id), 16)
        const p = new T.Vector3(x, door.dataset.id === 'time-machine' ? 8 : 5.25, z).project(camera)
        door.style.setProperty('--x', (1 + p.x) * 50 + '%')
        door.style.setProperty('--y', (1 - p.y) * 50 + '%')
      }
    }
  }
  function resize(w, h, dpr) {
    renderer.setSize(Math.round(w * dpr), Math.round(h * dpr), false)
  }
  function settle() {
    cancelAnimationFrame(frame)
    frame = 0
    rect = measure()
    pose = station(id)
    resize(rect.w, rect.h, Math.min(devicePixelRatio, 2))
    render()
    root.classList.remove('travelling')
  }
  function move(next) {
    const origin = pose,
      destination = station(next)
    id = next
    if (context.isContextLost()) return
    if (reduced.matches) return settle()
    const start = rect,
      end = measure()
    cancelAnimationFrame(frame)
    root.classList.add('travelling')
    resize(Math.max(start.w, end.w), Math.max(start.h, end.h), Math.min(devicePixelRatio, 1.25))
    const duration = destination.lift
      ? 2050 - 1250 * origin.lift
      : origin.lift
        ? 2050
        : 1480 + Math.abs(origin.heading - destination.heading) * 320
    let time
    function step(now) {
      time ??= now
      const t = (now - time) / duration
      if (t >= 1 || reduced.matches) return settle()
      rect = interpolate(start, end, T.MathUtils.smoothstep(t, 0, 1))
      pose = travel(origin, destination, t)
      render()
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    render()
  }

  const ray = new T.Raycaster()
  function pick(event) {
    const plan = event.target.closest('.site-plan')
    if (frame || id) return
    if (!plan || event.target.closest('a')) {
      root.querySelector('.aimed')?.classList.remove('aimed')
      return
    }
    const bounds = plan.getBoundingClientRect()
    ray.setFromCamera(
      {
        x: ((event.clientX - bounds.left) * 2) / bounds.width - 1,
        y: 1 - ((event.clientY - bounds.top) * 2) / bounds.height,
      },
      camera,
    )
    const hit = ray.intersectObjects(scene.children)[0]?.object
    const wing = hit?.parent.name === 'game-plates' ? 'time-machine' : hit?.parent.name
    if (event.type === 'click' && wing) location.hash = wing
    plan.style.cursor = wing ? 'pointer' : ''
    for (const door of plan.querySelectorAll('.door'))
      door.classList.toggle('aimed', door.dataset.id === wing)
  }
  function lost() {
    cancelAnimationFrame(frame)
    frame = 0
    root.classList.remove('has-world', 'travelling')
  }
  function ready() {
    renderer.shadowMap.needsUpdate = true
    settle()
    root.classList.add('has-world')
  }
  const observer = new ResizeObserver(() => {
    if (frame || context.isContextLost()) return
    const bounds = measure()
    if (Object.keys(bounds).some((key) => Math.abs(bounds[key] - rect[key]) > 0.25)) settle()
  })
  ready()
  observer.observe(root)
  observer.observe(root.querySelector('main'))
  root.addEventListener('pointermove', pick)
  root.addEventListener('click', pick)
  canvas.addEventListener('webglcontextlost', lost)
  canvas.addEventListener('webglcontextrestored', ready)
  return {
    move,
    dispose() {
      disposed = true
      lost()
      observer.disconnect()
      root.removeEventListener('pointermove', pick)
      root.removeEventListener('click', pick)
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', ready)
      const materials = new Set()
      scene.traverse((node) => {
        node.geometry?.dispose()
        node.shadow?.dispose()
        if (node.material) materials.add(node.material)
      })
      for (const m of materials) {
        m.map?.dispose()
        m.dispose()
      }
      renderer.dispose()
    },
  }
}
