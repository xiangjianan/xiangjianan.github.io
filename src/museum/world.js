import * as T from 'three'
import { buildMuseum } from './architecture'
import { rooms, position, station, overviewPose, flight, easeOut } from './route'

function lighting(scene) {
  scene.background = new T.Color(0xf9ecde)
  scene.add(new T.HemisphereLight(0xfff7f5, 0xffd5b6, 1.32))
  const sun = new T.DirectionalLight(0xfff2df, 3.16)
  sun.position.set(-22, 37, 31)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -32, right: 32, bottom: -30, top: 33, near: 1, far: 90 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.022
  sun.shadow.bias = -0.00018
  scene.add(sun)
  // Skylight reaches the shaded objects from the open courtyard.
  const skylight = new T.DirectionalLight(0xfff7ee, 0.72)
  skylight.position.set(12, 18, 4)
  scene.add(skylight)
}

function interpolate(start, end, t) {
  const result = {}
  for (const key in start) result[key] = T.MathUtils.lerp(start[key], end[key], t)
  return result
}

const hallHeightRatio = 0.72

// At the final camera pose the wall and viewport are parallel. Project
// the live HTML boxes back onto that wall, including responsive layouts.
export function alignGamePlates(group, hall, shells) {
  const view = station('time-machine')
  const room = rooms['time-machine']
  group.children.forEach((plate, i) => {
    const box = shells[i]
    const units = ((view.z - room.z - plate.position.z) * view.lens) / hall.width
    const { width, height } = plate.geometry.parameters
    plate.scale.set((box.width * units) / width, (box.height * units) / height, 1)
    plate.position.x = (box.left - hall.left + (box.width - hall.width) / 2) * units
    plate.position.y =
      view.y -
      room.y +
      (hall.top + (hall.width * hallHeightRatio) / 2 - box.top - box.height / 2) * units
  })
}

// Use the same mesh for the visible frame and its HTML link. The camera
// crops narrow screens differently, so a fixed CSS percentage won't match.
export function projectFrame(wing, camera) {
  const bounds = wing.userData.frame.clone().applyMatrix4(wing.matrixWorld)
  bounds.applyMatrix4(
    new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
  )
  const { min, max } = bounds
  return {
    left: (min.x + 1) * 50,
    top: (1 - max.y) * 50,
    width: (max.x - min.x) * 50,
    height: (max.y - min.y) * 50,
  }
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
  const camera = new T.PerspectiveCamera(50, 1, 0.055, 180)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let id = initial,
    pose = station(id),
    velocity,
    rect,
    frame = 0,
    disposed = false
  lighting(scene)
  buildMuseum(scene, () => {
    if (!disposed && !frame) render()
  })

  const gamePlates = scene.getObjectByName('game-plates')
  // Desktop keeps the plates under the live games throughout the handoff.
  // On phones the games stack below the title, so fade the plates out there.
  let plateOpacity = 1
  const targetOpacity = () => (id === 'time-machine' && root.clientWidth <= 800 ? 0 : 1)
  function measure() {
    const base = root.getBoundingClientRect()
    const hall = id === 'time-machine' && base.width > 800
    const target = root.querySelector(
      '.site-plan,.chamber,' + (hall ? '.time-hall' : '.special-title'),
    )
    const b = target.getBoundingClientRect()
    if (hall && gamePlates && !target.classList.contains('single-game')) {
      const shells = Array.from(target.querySelectorAll('.game-shell'), (node) =>
        node.getBoundingClientRect(),
      )
      alignGamePlates(gamePlates, b, shells)
    }
    return {
      x: b.left - base.left,
      y: b.top - base.top,
      w: b.width,
      h: hall ? b.width * hallHeightRatio : b.height,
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
    camera.near = 0.16 + 0.65 * pose.lift
    camera.aspect = w / h
    const zoom = 1 - 0.26 * pose.crop * (1 - T.MathUtils.smoothstep(camera.aspect, 1.25, 2.1))
    camera.fov = T.MathUtils.radToDeg(2 * Math.atan((zoom * pose.lens) / 2 / camera.aspect))
    camera.updateProjectionMatrix()
    if (gamePlates) {
      gamePlates.visible = plateOpacity > 0
      gamePlates.traverse((node) => {
        if (node.isMesh) node.material.opacity = plateOpacity
      })
    }
    renderer.render(scene, camera)
    if (!frame && id) {
      const link = root.querySelector('.chamber .framed')
      const wing = scene.getObjectByName(id)
      if (link && wing?.userData.frame) {
        for (const [key, value] of Object.entries(projectFrame(wing, camera))) {
          link.style.setProperty('--frame-' + key, value + '%')
        }
      }
    }
    if (!frame && !id) {
      for (const door of root.querySelectorAll('.door')) {
        const p = new T.Vector3(...rooms[door.dataset.id].pin).project(camera)
        door.style.setProperty('--x', (1 + p.x) * 50 + '%')
        door.style.setProperty('--y', (1 - p.y) * 50 + '%')
      }
    }
  }
  function resize(w, h, dpr) {
    renderer.setSize(Math.round(w * dpr), Math.round(h * dpr), false)
  }
  function settle() {
    stopLook()
    cancelAnimationFrame(frame)
    frame = 0
    rect = measure()
    pose = station(id)
    plateOpacity = targetOpacity()
    resize(rect.w, rect.h, Math.min(devicePixelRatio, 2))
    render()
    root.classList.remove('travelling')
  }
  function move(next) {
    stopLook()
    const origin = pose,
      destination = station(next)
    id = next
    if (context.isContextLost()) return
    if (reduced.matches) return settle()
    const start = rect,
      end = measure()
    cancelAnimationFrame(frame)
    root.classList.add('travelling')
    // Limit overdraw on retina screens during travel. Hold the same buffer
    // for the entire flight, then resolve the full-resolution still in settle.
    const w = Math.max(start.w, end.w)
    const h = Math.max(start.h, end.h)
    resize(w, h, Math.min(devicePixelRatio, 2, Math.sqrt(2300000 / (w * h))))
    const { at, duration } = flight(origin, destination, frame ? velocity : null)
    const initialOpacity = plateOpacity,
      finalOpacity = targetOpacity()
    const time = performance.now()
    let lastTime = time
    function step(now) {
      const t = Math.max(0, now - time) / duration
      if (t >= 1 || reduced.matches) return settle()
      rect = interpolate(start, end, easeOut(t))
      if (initialOpacity !== finalOpacity) {
        const fade =
          finalOpacity === 0
            ? T.MathUtils.smoothstep(t, 0.76, 1)
            : T.MathUtils.smoothstep(t, 0, 0.24)
        plateOpacity = T.MathUtils.lerp(initialOpacity, finalOpacity, fade)
      }
      const nextPose = at(t)
      if (now > lastTime) {
        velocity = {}
        for (const key in pose) velocity[key] = (nextPose[key] - pose[key]) / (now - lastTime)
        lastTime = now
      }
      pose = nextPose
      render()
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    render()
  }

  const ray = new T.Raycaster()
  const cursor = new T.Vector2()
  const look = new T.Vector2()
  let lookFrame = 0,
    lastLook = 0,
    hoverPlan = null

  function pick(plan, click = false) {
    ray.setFromCamera(cursor, camera)
    let hit = ray.intersectObjects(scene.children)[0]?.object
    while (hit && hit.parent !== scene) hit = hit.parent
    const wing = hit?.name
    if (click && wing) location.hash = wing
    plan.style.cursor = wing ? 'pointer' : ''
    for (const door of plan.querySelectorAll('.door'))
      door.classList.toggle('aimed', door.dataset.id === wing)
  }

  // Keep this separate from a flight. Signs and raycasts stay live while
  // orbiting, and a click starts the next flight from the displayed pose.
  function stopLook() {
    cancelAnimationFrame(lookFrame)
    lookFrame = 0
    hoverPlan = null
    look.set(0, 0)
    cursor.set(0, 0)
  }
  function follow(now) {
    const dt = Math.max(0, now - lastLook)
    lastLook = now
    look.lerp(cursor, 1 - Math.exp(-dt / 105))
    const done = look.distanceToSquared(cursor) < 0.000004
    if (done) look.copy(cursor)
    pose = overviewPose(look.x, look.y)
    render()
    if (hoverPlan) pick(hoverPlan)
    lookFrame = done ? 0 : requestAnimationFrame(follow)
  }
  function scheduleLook() {
    if (lookFrame) return
    lastLook = performance.now()
    lookFrame = requestAnimationFrame(follow)
  }
  function resetLook(event) {
    if (event.type === 'pointerleave' && !event.target.matches('.site-plan')) return
    if (frame || id || context.isContextLost()) return
    hoverPlan = null
    const plan = root.querySelector('.site-plan')
    if (plan) plan.style.cursor = ''
    root.querySelector('.aimed')?.classList.remove('aimed')
    if (!lookFrame && !look.lengthSq()) return
    cursor.set(0, 0)
    if (reduced.matches) {
      stopLook()
      pose = station()
      render()
    } else scheduleLook()
  }
  function point(event) {
    if (frame || id || context.isContextLost()) return
    const plan = event.target.closest('.site-plan')
    if (!plan) return
    const link = event.target.closest('a')
    const click = event.type === 'click'
    if (!click && event.pointerType !== 'mouse') return
    const bounds = plan.getBoundingClientRect()
    cursor
      .set(
        ((event.clientX - bounds.left) * 2) / bounds.width - 1,
        1 - ((event.clientY - bounds.top) * 2) / bounds.height,
      )
      .clampScalar(-1, 1)
    hoverPlan = link ? null : plan
    if (link) root.querySelector('.aimed')?.classList.remove('aimed')
    if (click || reduced.matches) {
      if (!link) pick(plan, click)
    } else scheduleLook()
  }
  function lost() {
    stopLook()
    cancelAnimationFrame(frame)
    frame = 0
    root.classList.remove('has-world', 'travelling')
  }
  function ready() {
    renderer.shadowMap.needsUpdate = true
    root.classList.add('has-world')
    settle()
  }
  const observer = new ResizeObserver(() => {
    if (frame || context.isContextLost()) return
    // Returning from solo can move both prints without resizing the canvas.
    if (id === 'time-machine') return settle()
    const bounds = measure()
    if (Object.keys(bounds).some((key) => Math.abs(bounds[key] - rect[key]) > 0.25)) settle()
  })
  ready()
  observer.observe(root)
  observer.observe(root.querySelector('main'))
  root.addEventListener('pointermove', point)
  root.addEventListener('click', point)
  root.addEventListener('pointerleave', resetLook, true)
  window.addEventListener('blur', resetLook)
  reduced.addEventListener('change', resetLook)
  canvas.addEventListener('webglcontextlost', lost)
  canvas.addEventListener('webglcontextrestored', ready)
  return {
    move,
    dispose() {
      disposed = true
      lost()
      observer.disconnect()
      root.removeEventListener('pointermove', point)
      root.removeEventListener('click', point)
      root.removeEventListener('pointerleave', resetLook, true)
      window.removeEventListener('blur', resetLook)
      reduced.removeEventListener('change', resetLook)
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
