import { buildDesk } from './deskFormation.js'

// Real-time WebGL2 Anisotropic 3D Gaussian Splatting renderer
// Renders depth-sorted elliptical 3D Gaussians with optical DoF,
// view-dependent spherical-harmonics chromatic shimmer, drag-to-orbit inertia,
// and seamless volumetric morphing across 5 color-harmonized 3D sculptures.

const VERT_SRC = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aQuad;
layout(location = 1) in vec3 aPos;
layout(location = 2) in vec3 aAxis;
layout(location = 3) in vec2 aScale;
layout(location = 4) in vec4 aColorAlpha;

uniform mat4 uView;
uniform mat4 uProj;
uniform vec2 uViewport;
uniform float uFocusDist;
uniform float uAperture;
uniform float uTime;
uniform float uPulse;
uniform vec2 uOffsetNDC;
uniform float uDesktop;

out vec2 vLocal;
out vec3 vColor;
out float vAlpha;
out float vGrazing;

void main() {
  float phase = dot(aPos, vec3(1.65, 2.25, 1.85)) + uTime * 0.58;
  vec3 pos = aPos + vec3(
    sin(phase) * 0.02,
    cos(phase * 0.87) * 0.02,
    sin(phase * 0.63) * 0.016
  ) * (1.0 + uPulse * 0.85);

  vec4 viewPos = uView * vec4(pos, 1.0);
  float depth = -viewPos.z;
  if (depth < 0.35) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    vAlpha = 0.0;
    return;
  }

  vec4 clipCenter = uProj * viewPos;
  vec2 ndcCenter = clipCenter.xy / clipCenter.w + uOffsetNDC;

  // Project 3D principal axis into 2D screen space for true anisotropic covariance
  vec4 viewTip = uView * vec4(pos + aAxis * aScale.x, 1.0);
  vec4 clipTip = uProj * viewTip;
  vec2 ndcTip = clipTip.xy / clipTip.w + uOffsetNDC;
  vec2 screenDelta = (ndcTip - ndcCenter) * (uViewport * 0.5);
  float projectedMajor = length(screenDelta);

  vec2 majorDir = projectedMajor > 0.001
    ? (screenDelta / projectedMajor)
    : vec2(1.0, 0.0);
  vec2 minorDir = vec2(-majorDir.y, majorDir.x);

  float focalPx = uProj[1][1] * uViewport.y * 0.5;
  float baseMajor = max(projectedMajor, (aScale.x * focalPx) / depth * 0.48);
  float baseMinor = (aScale.y * focalPx) / depth;

  // Physical circle-of-confusion optical depth of field
  float coc = pow(abs(depth - uFocusDist), 2.0) * uAperture;
  float radiusMajor = clamp(baseMajor + coc, 0.65, 68.0);
  float radiusMinor = clamp(baseMinor + coc, 0.55, 44.0);

  float areaRatio = (baseMajor * baseMinor + 2.2) / (radiusMajor * radiusMinor + 2.2);
  float dofAtten = mix(0.26, 1.0, sqrt(clamp(areaRatio, 0.0, 1.0)));

  vec2 localSigma = aQuad * 2.85;
  vec2 pixelOffset = majorDir * (localSigma.x * radiusMajor)
                   + minorDir * (localSigma.y * radiusMinor);
  vec2 ndcOffset = pixelOffset / (uViewport * 0.5);

  gl_Position = vec4(ndcCenter + ndcOffset, clipCenter.z / clipCenter.w, 1.0);
  vLocal = localSigma;

  // View-dependent spherical-harmonics-inspired iridescent color dispersion
  vec3 viewDir = normalize(-viewPos.xyz);
  vec3 viewAxis = normalize((uView * vec4(aAxis, 0.0)).xyz + vec3(0.0001));
  float grazing = 1.0 - abs(dot(viewAxis, viewDir));

  vec3 prismWarm = vec3(0.11, 0.04, -0.04) * grazing;
  vec3 prismCool = vec3(-0.04, 0.04, 0.11) * (1.0 - grazing);

  vColor = clamp(aColorAlpha.rgb + prismWarm + prismCool + uPulse * 0.08, 0.0, 1.35);

  // Gently veil splats that drift behind the left reading column on desktop
  // so foreground text always stays effortless to read with zero hard mask edge
  float readMask = mix(1.0, mix(0.24, 1.0, smoothstep(-0.78, 0.22, ndcCenter.x)), uDesktop);
  vColor *= mix(1.0, mix(0.68, 1.0, smoothstep(-0.78, 0.22, ndcCenter.x)), uDesktop);
  vAlpha = aColorAlpha.a * dofAtten * (1.0 - smoothstep(5.0, 14.8, depth)) * readMask;
  vGrazing = grazing;
}
`

const FRAG_SRC = `#version 300 es
precision highp float;

in vec2 vLocal;
in vec3 vColor;
in float vAlpha;
in float vGrazing;

out vec4 fragColor;

void main() {
  float r2 = dot(vLocal, vLocal);
  if (r2 > 8.12) discard;

  // Exact 2D Gaussian radial density with luminous core nuance
  float g = exp(-0.5 * r2);
  float alpha = clamp(g * vAlpha, 0.0, 0.94);
  if (alpha < 0.0025) discard;

  // Gentle radiance integration core lift + subtle warm rim
  vec3 col = vColor * (0.94 + 0.28 * g + 0.09 * vGrazing);

  fragColor = vec4(col * alpha, alpha);
}
`

function createMulberry32(seed) {
  let a = seed >>> 0
  return function rand() {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function normalize3(x, y, z) {
  const len = Math.hypot(x, y, z) || 1
  return [x / len, y / len, z / len]
}

// Curated optical radiance pigments (James Turrell / Kodak Portra / mineral glass — never harsh neon)
const PIGMENTS = {
  ivory: [0.97, 0.94, 0.89],
  amber: [0.93, 0.67, 0.41],
  apricot: [0.95, 0.58, 0.36],
  coral: [0.91, 0.48, 0.41],
  rose: [0.85, 0.50, 0.62],
  cobalt: [0.39, 0.63, 0.91],
  cerulean: [0.46, 0.74, 0.87],
  teal: [0.31, 0.69, 0.67],
  sage: [0.51, 0.75, 0.62],
  brass: [0.86, 0.66, 0.38],
  sand: [0.91, 0.79, 0.61],
  indigo: [0.43, 0.55, 0.88],
  slate: [0.45, 0.52, 0.66],
}

function mix3(a, b, t) {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ]
}

function buildFormations(count) {
  const scenes = Array.from({ length: 5 }, () => ({
    pos: new Float32Array(count * 3),
    axis: new Float32Array(count * 3),
    scale: new Float32Array(count * 2),
    color: new Float32Array(count * 4),
  }))

  const write = (scene, i, p, ax, sc, col, alpha) => {
    const i3 = i * 3
    const i2 = i * 2
    const i4 = i * 4
    scene.pos[i3] = p[0]
    scene.pos[i3 + 1] = p[1]
    scene.pos[i3 + 2] = p[2]

    const n = normalize3(ax[0], ax[1], ax[2])
    scene.axis[i3] = n[0]
    scene.axis[i3 + 1] = n[1]
    scene.axis[i3 + 2] = n[2]

    scene.scale[i2] = sc[0]
    scene.scale[i2 + 1] = sc[1]

    scene.color[i4] = col[0]
    scene.color[i4 + 1] = col[1]
    scene.color[i4 + 2] = col[2]
    scene.color[i4 + 3] = alpha
  }

  // Scene 0: thin filaments following a folded loop. The tangent keeps
  // adjacent splats connected even while the user turns the sculpture.
  {
    const rand = createMulberry32(101)
    const steps = 124
    const threads = Math.max(2, Math.floor((count * 0.73) / steps))
    const tau = Math.PI * 2
    function ribbon(u, v) {
      const twist = 1.5 * u + 0.25
      const r = 1.42 + v * Math.cos(twist) + 0.19 * Math.sin(3 * u + 0.7)
      return [
        r * Math.cos(u) - 0.22,
        r * Math.sin(u) * 0.88 + 0.32 * Math.cos(u),
        0.78 * Math.sin(2 * u + 0.45) + v * Math.sin(twist) * 1.35,
      ]
    }

    for (let i = 0; i < count; i++) {
      const filament = i < threads * steps
      const strand = Math.floor(i / steps)
      const u = filament ? tau * (i % steps) / steps : rand() * tau
      const v = filament ? (strand / (threads - 1) - 0.5) * 1.49 : (rand() - 0.5) * 1.9
      const pos = ribbon(u, v)
      const next = ribbon(u + 0.01, v)
      const axis = next.map((x, d) => x - pos[d])
      const band = 0.5 + 0.5 * Math.sin(u + 0.42 + 0.67 * v)
      const cool = mix3([0.14, 0.39, 0.86], [0.59, 0.88, 1.0], Math.min(1, band * 2.8))
      const warm = mix3([1, 0.46, 0.15], [1, 0.86, 0.63], Math.min(1, (band - 0.5) * 2))
      const col = mix3(cool, warm, Math.min(1, Math.max(0, (band - 0.36) * 4)))
      if (filament) {
        const bright = strand % 7 === 0 || strand === threads - 1
        const scale = Math.hypot(...axis) * tau / (0.01 * steps)
        write(scenes[0], i, pos, axis,
          [scale * 0.68, bright ? 0.005 : 0.0035 + rand() * 0.008],
          bright ? mix3(col, PIGMENTS.ivory, 0.38) : col,
          bright ? 0.92 : 0.24 + 0.25 * rand())
      } else {
        const scatter = 0.08 + Math.pow(rand(), 3) * 3.9
        const size = 0.002 + Math.pow(rand(), 4) * 0.012
        write(scenes[0], i, pos.map(x => x + (rand() - 0.5) * scatter), axis,
          [size * 1.4, size], mix3(col, PIGMENTS.ivory, rand() * 0.5), 0.28 + 0.72 * rand())
      }
    }
  }

  // Scene 1: Mini Desk, with its companion iOS app.
  buildDesk(count, (i, ...attrs) => write(scenes[1], i, ...attrs), createMulberry32(202), PIGMENTS, mix3)

  // Sample neighboring points of each curve to align the ellipses
  // with its projected tangent, without drawing a solid mesh.
  function filament(scene, i, curve, u, step, width, color, alpha) {
    const pos = curve(u)
    const axis = curve(u + step * 0.1).map((x, d) => x - pos[d])
    write(scene, i, pos, axis, [Math.hypot(...axis) * 6.8, width], color, alpha)
  }

  function dust(scene, start, rand, tint) {
    for (let i = start; i < count; i++) {
      const size = 0.002 + 0.012 * rand() ** 4
      const pos = [(rand() - 0.5) * 5.1, (rand() - 0.5) * 3.8, (rand() - 0.5) * 3.6]
      write(scene, i, pos, [1, 0, 0], [size, size],
        mix3(tint, PIGMENTS.ivory, rand()), 0.12 + 0.58 * rand())
    }
  }

  // Loom: three voices, each a bundle of fine strands.
  {
    const rand = createMulberry32(303)
    const steps = 100
    const threads = Math.floor(count * 0.84 / (3 * steps))
    const colors = [PIGMENTS.coral, PIGMENTS.indigo, PIGMENTS.amber]
    let i = 0
    for (const [band, tint] of colors.entries()) {
      for (let j = 0; j < threads; j++) {
        const v = j / Math.max(1, threads - 1) - 0.5
        const curve = t => {
          const phase = band * Math.PI * 2 / 3 + t * 3.6 + v * 0.55
          const r = 0.22 + 0.86 * Math.hypot(t, 0.06) + v * Math.cos(2 * t) * 0.56
          return [t * 1.92, Math.sin(phase) * r + 0.36 * t, Math.cos(phase) * r + v * 0.46]
        }
        for (let k = 0; k < steps; k++) {
          const t = k * 2 / steps - 1
          const light = Math.exp(-t * t * 8) * 0.72
          const fade = Math.min(1, (1 - Math.abs(t)) * 6)
          filament(scenes[2], i++, curve, t, 2 / steps, 0.004 + 0.004 * rand(),
            mix3(tint, PIGMENTS.ivory, light), fade * (j % 5 === 0 ? 0.92 : 0.55))
        }
      }
    }
    dust(scenes[2], i, rand, PIGMENTS.rose)
  }

  // Writing: a stack of undulating contours, like the edges of open pages.
  {
    const rand = createMulberry32(404)
    const steps = 88
    const rows = Math.floor(count * 0.84 / steps)
    let i = 0
    for (let j = 0; j < rows; j++) {
      const v = (j / Math.max(1, rows - 1) - 0.5) * 2.72
      const curve = u => [
        u, Math.sin(u * 1.78 + v * 0.74) * Math.cos(v * 1.2) * 0.52
          + Math.exp(-0.7 * (u * u + v * v)) * 0.88 - 0.38, v,
      ]
      for (let k = 0; k < steps; k++) {
        const u = (k / steps - 0.5) * 3.64
        const height = curve(u)[1]
        const blue = mix3(PIGMENTS.teal, PIGMENTS.cerulean, 0.5 + height * 0.48)
        const light = Math.max(0, Math.min(1, (height - 0.24) * 2.2))
        filament(scenes[3], i++, curve, u, 3.64 / steps, 0.0045,
          mix3(blue, PIGMENTS.sand, light), j % 6 === 0 ? 0.88 : 0.42 + light * 0.20)
      }
    }
    dust(scenes[3], i, rand, PIGMENTS.cerulean)
  }

  // Play: differently tilted orbits around a luminous center.
  {
    const rand = createMulberry32(505)
    const steps = 144
    const orbits = Math.floor(count * 0.66 / (steps * 3))
    const bands = [
      [1.08, 0.9, PIGMENTS.apricot],
      [1.52, -0.6, PIGMENTS.teal],
      [1.96, -0.18, PIGMENTS.rose],
    ]
    let i = 0
    for (const [radius, tilt, color] of bands) {
      for (let j = 0; j < orbits; j++) {
        const v = j / orbits - 0.5
        const r = radius + v * 0.25
        const curve = t => [
          Math.cos(t) * r,
          Math.sin(t) * r * Math.sin(tilt + 0.09 * v),
          Math.sin(t) * r * Math.cos(tilt + 0.09 * v),
        ]
        const step = Math.PI * 2 / steps
        for (let k = 0; k < steps; k++) {
          filament(scenes[4], i++, curve, k * step, step, 0.0045,
            mix3(color, PIGMENTS.ivory, rand() * 0.38), j % 4 === 0 ? 0.96 : 0.38)
        }
      }
    }

    for (; i < count * 0.85; i++) {
      const theta = rand() * Math.PI * 2
      const phi = Math.acos(2 * rand() - 1)
      const r = rand() ** 0.42 * 0.56
      const x = r * Math.sin(phi) * Math.cos(theta)
      const y = r * Math.cos(phi)
      const z = r * Math.sin(phi) * Math.sin(theta)
      const glow = rand() > 0.9
      write(scenes[4], i, [x, y, z], [y, -x, z],
        glow ? [0.12, 0.10] : [0.014, 0.008],
        mix3(PIGMENTS.ivory, PIGMENTS.apricot, r * 1.5), glow ? 0.09 : 0.93)
    }
    dust(scenes[4], i, rand, PIGMENTS.amber)
  }

  return scenes
}

function perspective(fovRad, aspect, near, far) {
  const f = 1.0 / Math.tan(fovRad / 2)
  const nf = 1 / (near - far)
  return new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) * nf, -1,
    0, 0, 2 * far * near * nf, 0,
  ])
}

function lookAt(eye, target, up) {
  const [ex, ey, ez] = eye
  const [tx, ty, tz] = target
  const [ux, uy, uz] = up

  let zx = ex - tx
  let zy = ey - ty
  let zz = ez - tz
  const zLen = Math.hypot(zx, zy, zz) || 1
  zx /= zLen
  zy /= zLen
  zz /= zLen

  let xx = uy * zz - uz * zy
  let xy = uz * zx - ux * zz
  let xz = ux * zy - uy * zx
  const xLen = Math.hypot(xx, xy, xz) || 1
  xx /= xLen
  xy /= xLen
  xz /= xLen

  const yx = zy * xz - zz * xy
  const yy = zz * xx - zx * xz
  const yz = zx * xy - zy * xx

  return new Float32Array([
    xx, yx, zx, 0,
    xy, yy, zy, 0,
    xz, yz, zz, 0,
    -(xx * ex + xy * ey + xz * ez),
    -(yx * ex + yy * ey + yz * ez),
    -(zx * ex + zy * ey + zz * ez),
    1,
  ])
}

function compileShader(gl, type, source) {
  const shader = gl.createShader(type)
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader)
    gl.deleteShader(shader)
    throw new Error(`Shader compile error: ${log}`)
  }
  return shader
}

export function createGaussianSplatEngine(canvas, options = {}) {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: false,
    depth: false,
    powerPreference: 'high-performance',
    premultipliedAlpha: true,
  })
  if (!gl) return null

  const isCompact = window.innerWidth < 800
  const count = options.count || (isCompact ? 4800 : 8800)
  const scenes = buildFormations(count)

  const vert = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC)
  const frag = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC)
  const program = gl.createProgram()
  gl.attachShader(program, vert)
  gl.attachShader(program, frag)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(`Program link error: ${gl.getProgramInfoLog(program)}`)
  }
  gl.deleteShader(vert)
  gl.deleteShader(frag)

  const locs = {
    uView: gl.getUniformLocation(program, 'uView'),
    uProj: gl.getUniformLocation(program, 'uProj'),
    uViewport: gl.getUniformLocation(program, 'uViewport'),
    uFocusDist: gl.getUniformLocation(program, 'uFocusDist'),
    uAperture: gl.getUniformLocation(program, 'uAperture'),
    uTime: gl.getUniformLocation(program, 'uTime'),
    uPulse: gl.getUniformLocation(program, 'uPulse'),
    uOffsetNDC: gl.getUniformLocation(program, 'uOffsetNDC'),
    uDesktop: gl.getUniformLocation(program, 'uDesktop'),
  }

  const curPos = new Float32Array(scenes[0].pos)
  const curAxis = new Float32Array(scenes[0].axis)
  const curScale = new Float32Array(scenes[0].scale)
  const curColor = new Float32Array(scenes[0].color)

  const STRIDE = 12
  const instanceData = new Float32Array(count * STRIDE)

  const BUCKETS = 128
  const bucketCounts = new Int32Array(BUCKETS)
  const bucketOffsets = new Int32Array(BUCKETS)
  const splatBuckets = new Uint8Array(count)
  const sortedIndices = new Int32Array(count)

  const vao = gl.createVertexArray()
  gl.bindVertexArray(vao)

  const quadBuf = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf)
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
    gl.STATIC_DRAW,
  )
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

  const instBuf = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, instBuf)
  gl.bufferData(gl.ARRAY_BUFFER, instanceData.byteLength, gl.DYNAMIC_DRAW)

  const byteStride = STRIDE * 4
  gl.enableVertexAttribArray(1)
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, byteStride, 0)
  gl.vertexAttribDivisor(1, 1)

  gl.enableVertexAttribArray(2)
  gl.vertexAttribPointer(2, 3, gl.FLOAT, false, byteStride, 12)
  gl.vertexAttribDivisor(2, 1)

  gl.enableVertexAttribArray(3)
  gl.vertexAttribPointer(3, 2, gl.FLOAT, false, byteStride, 24)
  gl.vertexAttribDivisor(3, 1)

  gl.enableVertexAttribArray(4)
  gl.vertexAttribPointer(4, 4, gl.FLOAT, false, byteStride, 32)
  gl.vertexAttribDivisor(4, 1)

  gl.bindVertexArray(null)

  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  gl.disable(gl.DEPTH_TEST)

  let targetSceneProgress = 0
  let currentSceneProgress = 0
  let sampledFormation = 0
  let targetScrollProgress = 0
  let scrollProgress = 0
  let yaw = 0.25
  let pitch = 0.18
  let targetYaw = 0.25
  let targetPitch = 0.18
  let pointerX = 0
  let pointerY = 0
  let pulse = 0
  let rafId = 0
  let lastTime = 0
  let elapsed = 0
  let width = 1
  let height = 1
  let paused = Boolean(options.paused)
  let desktop = false
  let dpr = 1
  let projMat
  let offsetX = 0

  function smoothstep01(edge0, edge1, x) {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)))
    return t * t * (3 - 2 * t)
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2)
    width = Math.max(1, Math.floor(canvas.clientWidth * dpr))
    height = Math.max(1, Math.floor(canvas.clientHeight * dpr))
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
    }
    gl.viewport(0, 0, width, height)
    desktop = canvas.clientWidth >= 800
    // On phones let the sculpture extend behind the headline and off the edge.
    const diameter = desktop
      ? Math.min(width * 0.455, height * 0.72, 770 * dpr)
      : Math.min(width * 1.16, height * 0.84)
    const fov = 2 * Math.atan((height * 2.24) / (diameter * 5.35))
    projMat = perspective(fov, width / height, 0.2, 40.0)
    offsetX = desktop ? Math.min(0.41, 614 * dpr / width) : 0.14
    if (paused) step(performance.now())
  }

  function interpolate(out, from, to, mix) {
    if (mix === 0 || mix === 1) {
      out.set(mix ? to : from)
      return
    }
    for (let i = 0; i < out.length; i++) out[i] = from[i] + (to[i] - from[i]) * mix
  }

  function sortAndPack(viewMat) {
    const m2 = viewMat[2]
    const m6 = viewMat[6]
    const m10 = viewMat[10]
    const m14 = viewMat[14]

    bucketCounts.fill(0)
    const minDepth = 1.2
    const invRange = (BUCKETS - 1) / 9.0

    for (let i = 0; i < count; i++) {
      const i3 = i * 3
      const depth = -(m2 * curPos[i3] + m6 * curPos[i3 + 1] + m10 * curPos[i3 + 2] + m14)
      let b = Math.floor((depth - minDepth) * invRange)
      if (b < 0) b = 0
      else if (b >= BUCKETS) b = BUCKETS - 1
      const revB = BUCKETS - 1 - b
      splatBuckets[i] = revB
      bucketCounts[revB]++
    }

    let offset = 0
    for (let b = 0; b < BUCKETS; b++) {
      bucketOffsets[b] = offset
      offset += bucketCounts[b]
    }

    for (let i = 0; i < count; i++) {
      const b = splatBuckets[i]
      sortedIndices[bucketOffsets[b]++] = i
    }

    for (let k = 0; k < count; k++) {
      const i = sortedIndices[k]
      const i3 = i * 3
      const i2 = i * 2
      const i4 = i * 4
      const dst = k * STRIDE

      instanceData[dst] = curPos[i3]
      instanceData[dst + 1] = curPos[i3 + 1]
      instanceData[dst + 2] = curPos[i3 + 2]

      instanceData[dst + 3] = curAxis[i3]
      instanceData[dst + 4] = curAxis[i3 + 1]
      instanceData[dst + 5] = curAxis[i3 + 2]

      instanceData[dst + 6] = curScale[i2]
      instanceData[dst + 7] = curScale[i2 + 1]

      instanceData[dst + 8] = curColor[i4]
      instanceData[dst + 9] = curColor[i4 + 1]
      instanceData[dst + 10] = curColor[i4 + 2]
      instanceData[dst + 11] = curColor[i4 + 3]
    }
  }

  function step(now) {
    if (!lastTime) lastTime = now
    const dt = Math.min((now - lastTime) * 0.001, 0.05)
    lastTime = now
    if (!paused) elapsed += dt

    // Smoothly track continuous scroll-driven formation progress (0 .. scenes.length - 1)
    const maxIdx = scenes.length - 1
    // A shorter response time on touch screens keeps the shape close to the finger.
    const scrollDamp = paused ? 1 : 1 - Math.exp(-dt * (desktop ? 6.5 : 10))
    currentSceneProgress += (targetSceneProgress - currentSceneProgress) * scrollDamp
    scrollProgress += (targetScrollProgress - scrollProgress) * scrollDamp

    const clampedProg = Math.max(0, Math.min(maxIdx, currentSceneProgress))
    const idxA = Math.min(maxIdx, Math.floor(clampedProg))
    const idxB = Math.min(maxIdx, idxA + 1)
    const blend = idxA === idxB ? 0 : smoothstep01(0.1, 0.9, clampedProg - idxA)

    // Only resample the geometry while crossing between chapters. At rest
    // the camera and shader provide all the motion.
    if (sampledFormation !== idxA + blend) {
      sampledFormation = idxA + blend
      const from = scenes[idxA]
      const to = scenes[idxB]
      interpolate(curPos, from.pos, to.pos, blend)
      interpolate(curAxis, from.axis, to.axis, blend)
      interpolate(curScale, from.scale, to.scale, blend)
      interpolate(curColor, from.color, to.color, blend)
    }

    pulse *= Math.exp(-dt * 3.4)

    const camDamp = paused ? 1 : 1 - Math.exp(-dt * 4.5)
    const drift = Math.sin(elapsed * 0.21) * 0.24
    const tilt = Math.sin(scrollProgress * Math.PI) * 0.18 + Math.sin(elapsed * 0.32) * 0.09
    yaw += (targetYaw + drift + pointerX * 0.16 - yaw) * camDamp
    pitch += (Math.max(-0.82, Math.min(0.82, targetPitch + tilt + pointerY * 0.12)) - pitch) * camDamp

    const radius = 5.35 - Math.sin(scrollProgress * Math.PI) * 0.28
    const eye = [
      Math.cos(pitch) * Math.sin(yaw) * radius,
      Math.sin(pitch) * radius,
      Math.cos(pitch) * Math.cos(yaw) * radius,
    ]
    const viewMat = lookAt(eye, [0, 0, 0], [0, 1, 0])

    sortAndPack(viewMat)

    gl.bindBuffer(gl.ARRAY_BUFFER, instBuf)
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, instanceData)

    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)

    gl.useProgram(program)
    gl.bindVertexArray(vao)
    gl.uniformMatrix4fv(locs.uView, false, viewMat)
    gl.uniformMatrix4fv(locs.uProj, false, projMat)
    gl.uniform2f(locs.uViewport, width, height)
    gl.uniform1f(locs.uFocusDist, radius - 0.15)
    gl.uniform1f(locs.uAperture, 0.19 * dpr)
    gl.uniform1f(locs.uTime, elapsed)
    gl.uniform1f(locs.uPulse, pulse)

    const offsetY = desktop ? 0.068 : 0.14
    gl.uniform2f(locs.uOffsetNDC, offsetX, offsetY)
    gl.uniform1f(locs.uDesktop, desktop ? 1.0 : 0.0)

    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count)
    gl.bindVertexArray(null)

    if (!paused) {
      rafId = requestAnimationFrame(step)
    }
  }

  resize()
  if (!paused) rafId = requestAnimationFrame(step)

  return {
    count,
    resize,
    setPaused(next) {
      if (next === paused) return
      paused = next
      if (paused) {
        cancelAnimationFrame(rafId)
        pulse = 0
        step(performance.now())
      } else {
        lastTime = 0
        rafId = requestAnimationFrame(step)
      }
    },
    setScroll(sceneProg, scrollProg) {
      const nextScene = Math.max(0, Math.min(scenes.length - 1, Number(sceneProg) || 0))
      const nextScroll = Math.max(0, Math.min(1, Number(scrollProg) || 0))
      const delta = Math.abs(nextScene - targetSceneProgress)
      targetSceneProgress = nextScene
      targetScrollProgress = nextScroll
      if (!paused && delta > 0.08) {
        pulse = Math.max(pulse, Math.min(0.55, delta * 0.4))
      }
      if (paused) step(performance.now())
    },
    setPointer(nx, ny) {
      pointerX = nx
      pointerY = ny
    },
    orbitBy(dx, dy) {
      targetYaw -= dx * 0.0055
      targetPitch = Math.max(-0.75, Math.min(0.75, targetPitch + dy * 0.0045))
      if (paused) step(performance.now())
    },
    triggerPulse(strength = 0.78) {
      if (!paused) pulse = Math.max(pulse, strength)
    },
    destroy() {
      cancelAnimationFrame(rafId)
      gl.deleteBuffer(quadBuf)
      gl.deleteBuffer(instBuf)
      gl.deleteVertexArray(vao)
      gl.deleteProgram(program)
    },
  }
}
