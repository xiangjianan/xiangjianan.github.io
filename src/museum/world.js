import * as T from 'three'
import { buildMuseum } from './architecture'
import { rooms, position, station, flight, easeOut, radioGain } from './route'

function lighting(scene) {
  const tint = new T.Color()
  const sky = new T.HemisphereLight(0xfff7f5, 0xffd5b6, 1.32)
  scene.add(sky)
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
  const { smoothstep, lerp } = T.MathUtils
  return (phase) => {
    // Lower the sun to the horizon. As it sets, the moon takes over
    // the shadow map and the cooler indirect sky light continues to fade.
    const sunset = smoothstep(phase, 0, 0.56)
    const moon = smoothstep(phase, 0.56, 1)
    const dusk = sunset - moon
    const dark = smoothstep(phase, 0.18, 0.91)
    sky.color.set(0xfff7f5).lerp(tint.set(0x92baff), dark)
    sky.groundColor.set(0xffd5b6).lerp(tint.set(0x494878), dark)
    sky.intensity = lerp(1.32, 0.28, dark)
    sun.position.set(-22 - 16 * dusk, 37 - 28 * dusk, 31 - 12 * dusk)
    sun.color.set(0xfff2df).lerp(tint.set(0xff8a39), sunset).lerp(tint.set(0x83acff), moon)
    sun.intensity = 3.16 * (1 - smoothstep(phase, 0.23, 0.58)) + 0.67 * moon
    skylight.color.set(0xfff7ee).lerp(tint.set(0x709aff), dark)
    skylight.intensity = lerp(0.72, 0.25, dark)
    scene.traverse(({ material }) => {
      if (material?.userData.night) material.userData.night.value = phase
      if (material?.userData.mural) material.color.set(0xffffff).lerp(tint.set(0x7685b0), dark)
      if (material?.isShadowMaterial) material.color.set(0x7c4626).lerp(tint.set(0x010613), dark)
    })
  }
}

// All screen-space dimensions share the same clock. In particular, the
// scroll offset must not finish before the height or the centre will drift.
export function flightBounds(start, end, progress, betweenRooms) {
  const u = easeOut(progress)
  const t = betweenRooms ? T.MathUtils.smoothstep(progress, 0, 1) : u
  const result = {}
  for (const key in start) result[key] = T.MathUtils.lerp(start[key], end[key], t)
  // Step toward the artwork only near its wall, not through the aisle piers.
  if (betweenRooms) result.approach = start.approach * (1 - u) ** 6 + end.approach * u ** 6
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

export function sceneBounds(base, b, viewportWidth, hall) {
  // Keep the artwork's original projection as a safe area. Render additional
  // scenery on every side, including behind the navigation and captions.
  const width = b.width
  const height = hall ? width * hallHeightRatio : b.height
  // The lobby is off-centre. Move the projection, never the canvas edges.
  const side = b.left
  const top = b.top - base.top
  const bottom = T.MathUtils.clamp(base.bottom - b.top - height, 0, 180)
  return {
    x: -base.left,
    y: 0,
    w: viewportWidth,
    h: height + top + bottom,
    width,
    height,
    side,
    top,
    bottom,
  }
}

export function createWorld(root, initial, phase = 0, setGain) {
  const canvas = root.querySelector('.world')
  const context = canvas.getContext('webgl2', { antialias: true, alpha: true })
  if (!context) return
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true })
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
  const illuminate = lighting(scene)
  buildMuseum(scene, () => {
    if (!disposed && !frame) render()
  })

  illuminate(phase)
  const gamePlates = scene.getObjectByName('game-plates')
  // Desktop keeps the plates under the live games throughout the handoff.
  // On phones the games stack below the title, so fade the plates out there.
  let plateOpacity = 1
  const targetOpacity = () => (id === 'time-machine' && root.clientWidth <= 800 ? 0 : 1)
  function measure() {
    const base = root.getBoundingClientRect()
    const hall = id === 'time-machine' && base.width > 800
    const target = root.querySelector(
      '.site-plan,.show .chamber,' + (hall ? '.show .time-hall' : '.show .special-title'),
    )
    const b = target.getBoundingClientRect()
    if (hall && gamePlates && !target.classList.contains('single-game')) {
      const shells = Array.from(target.querySelectorAll('.game-shell'), (node) =>
        node.getBoundingClientRect(),
      )
      alignGamePlates(gamePlates, b, shells)
    }
    const bounds = sceneBounds(base, b, document.documentElement.clientWidth, hall)
    bounds.approach = Number(target.style.getPropertyValue('--near'))
    return bounds
  }
  function render() {
    const { x, y, w, h, width, height, side, top, bottom } = rect
    Object.assign(canvas.style, {
      width: w + 'px',
      height: h + 'px',
      transform: 'translate3d(' + x + 'px,' + y + 'px,0)',
    })
    camera.position.set(...position(pose))
    // Step toward the display as the framed page comes forward. Preserve
    // enough of the side aisles to keep the surrounding room recognizable.
    camera.position.x += Math.sin(pose.yaw) * rect.approach * 1.25
    setGain?.(radioGain(camera.position))
    camera.rotation.set(pose.pitch, -pose.yaw, 0, 'YXZ')
    camera.near = 0.16 + 0.65 * pose.lift
    camera.aspect = width / height
    const zoom = 1 - 0.18 * pose.crop * (1 - T.MathUtils.smoothstep(camera.aspect, 1.25, 2.1))
    camera.fov = T.MathUtils.radToDeg(2 * Math.atan((zoom * pose.lens) / 2 / camera.aspect))
    camera.setViewOffset(width, height, -side, -top, w, h)
    canvas.style.setProperty('--fade-top', top + 'px')
    canvas.style.setProperty('--fade-bottom', bottom + 'px')
    if (gamePlates) {
      gamePlates.visible = plateOpacity > 0
      gamePlates.traverse((node) => {
        if (node.isMesh) node.material.opacity = plateOpacity
      })
    }
    renderer.render(scene, camera)
    // HTML links use the safe area as their containing block.
    camera.clearViewOffset()
    if (!frame && id) {
      const link = root.querySelector('.show .chamber .framed')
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
    cancelAnimationFrame(frame)
    frame = 0
    rect = measure()
    pose = station(id)
    plateOpacity = targetOpacity()
    resize(rect.w, rect.h, Math.min(devicePixelRatio, 2, Math.sqrt(6000000 / (rect.w * rect.h))))
    render()
    if (root.classList.contains('travelling')) {
      root.classList.remove('travelling')
      root.dispatchEvent(new Event('arrived'))
    }
  }
  function move(next, scrollOffset = 0) {
    const origin = pose,
      destination = station(next)
    id = next
    if (context.isContextLost()) return
    if (reduced.matches) return settle()
    const start = { ...rect, y: rect.y - scrollOffset },
      end = measure()
    rect = start
    cancelAnimationFrame(frame)
    root.classList.add('travelling')
    // Limit overdraw on retina screens during travel. Hold the same buffer
    // for the entire flight, then resolve the full-resolution still in settle.
    const w = Math.max(start.w, end.w)
    const h = Math.max(start.h, end.h)
    // Reuse a retina lobby buffer when it already covers the destination.
    const departing = !frame && origin.lift === 1 && !!next
    const reuse =
      departing &&
      canvas.width >= w &&
      canvas.height >= h &&
      canvas.width * canvas.height <= 2500000
    if (!reuse) resize(w, h, Math.min(devicePixelRatio, 2, Math.sqrt(2300000 / (w * h))))
    const { at, duration, progress } = flight(origin, destination, frame ? velocity : null)
    const initialOpacity = plateOpacity,
      finalOpacity = targetOpacity()
    let time = frame ? performance.now() : null
    let lastTime = time
    function step(now) {
      if (time === null) time = lastTime = now
      const t = Math.max(0, now - time) / duration
      if (t >= 1 || reduced.matches) return settle()
      rect = flightBounds(start, end, progress(t), !origin.lift && !destination.lift)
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
    if (!reuse) render()
  }

  const ray = new T.Raycaster()
  function pick(event) {
    const plan = event.target.closest('.site-plan')
    if (frame || id || context.isContextLost()) return
    if (event.type === 'pointermove' && event.pointerType !== 'mouse') return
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
    let hit = ray.intersectObjects(scene.children)[0]?.object
    while (hit && hit.parent !== scene) hit = hit.parent
    const wing = hit?.name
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
    root.classList.add('has-world')
    settle()
  }
  let resizeTimer
  const observer = new ResizeObserver(() => {
    if (frame || context.isContextLost()) return
    // Returning from solo can move both prints without resizing the canvas.
    if (id === 'time-machine') return settle()
    const bounds = measure()
    // During a continuous approach, keep one drawing buffer and only
    // resize it after the slider or easing motion has settled.
    if (bounds.approach !== rect.approach) {
      rect = bounds
      render()
      clearTimeout(resizeTimer)
      resizeTimer = setTimeout(() => {
        if (!frame && !context.isContextLost()) settle()
      }, 120)
    } else if (Object.keys(bounds).some((key) => Math.abs(bounds[key] - rect[key]) > 0.25)) settle()
  })
  ready()
  observer.observe(document.documentElement)
  observer.observe(root)
  observer.observe(root.querySelector('main'))
  root.addEventListener('pointermove', pick)
  root.addEventListener('click', pick)
  canvas.addEventListener('webglcontextlost', lost)
  canvas.addEventListener('webglcontextrestored', ready)
  return {
    move,
    setDaylight(value) {
      renderer.shadowMap.needsUpdate = true
      illuminate(value)
      if (!frame) render()
    },
    dispose() {
      clearTimeout(resizeTimer)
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
