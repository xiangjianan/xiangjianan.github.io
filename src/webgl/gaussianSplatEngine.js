// Real-time WebGL2 Anisotropic 3D Gaussian Splatting renderer
// Renders ~3,400 depth-sorted elliptical 3D Gaussians with optical DoF,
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
  float coc = abs(depth - uFocusDist) * uAperture * 24.0;
  float radiusMajor = clamp(baseMajor + coc, 1.8, 138.0);
  float radiusMinor = clamp(baseMinor + coc, 1.8, 118.0);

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
  vAlpha = aColorAlpha.a * dofAtten * smoothstep(14.8, 5.0, depth) * readMask;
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

  // Scene 0: Arrival — Solar Amber, Horizon Cobalt & Rose-Quartz folded light manifold
  {
    const rand = createMulberry32(101)
    const coreCount = Math.floor(count * 0.78)
    for (let i = 0; i < count; i++) {
      if (i < coreCount) {
        const u = (i / coreCount) * Math.PI * 2 + (rand() - 0.5) * 0.04
        const v = (rand() - 0.5) * 1.18
        const R = 1.68
        const halfU = u * 0.5
        const radial = R + v * Math.cos(halfU) * 0.8
        const x = radial * Math.cos(u)
        const y = v * Math.sin(halfU) * 0.94 + Math.sin(u * 2.0) * 0.3
        const z = radial * Math.sin(u) * 0.86

        const tx = -Math.sin(u)
        const ty = Math.cos(u * 2.0) * 0.36
        const tz = Math.cos(u) * 0.86

        const jitter = (rand() - 0.5) * 0.14
        const phase = (Math.sin(u * 1.25 + v * 0.8) + 1) * 0.5
        let col
        if (phase < 0.38) {
          col = mix3(PIGMENTS.cobalt, PIGMENTS.cerulean, phase / 0.38)
        } else if (phase < 0.7) {
          col = mix3(PIGMENTS.rose, PIGMENTS.amber, (phase - 0.38) / 0.32)
        } else {
          col = mix3(PIGMENTS.amber, PIGMENTS.ivory, (phase - 0.7) / 0.3)
        }

        const major = 0.068 + rand() * 0.115
        const minor = 0.023 + rand() * 0.042
        write(
          scenes[0],
          i,
          [x + jitter, y + (rand() - 0.5) * 0.12, z + jitter],
          [tx, ty, tz],
          [major, minor],
          col,
          0.18 + rand() * 0.24,
        )
      } else {
        const theta = rand() * Math.PI * 2
        const phi = Math.acos(2 * rand() - 1)
        const r = 1.9 + rand() * 2.55
        const x = r * Math.sin(phi) * Math.cos(theta)
        const y = r * Math.cos(phi) * 0.78
        const z = r * Math.sin(phi) * Math.sin(theta)
        const col = rand() > 0.5
          ? mix3(PIGMENTS.cobalt, PIGMENTS.ivory, rand() * 0.45)
          : mix3(PIGMENTS.amber, PIGMENTS.rose, rand() * 0.55)
        const sz = 0.045 + rand() * 0.095
        write(
          scenes[0],
          i,
          [x, y, z],
          [rand() - 0.5, rand() - 0.5, rand() - 0.5],
          [sz * 1.25, sz],
          col,
          0.06 + rand() * 0.1,
        )
      }
    }
  }

  // Scene 1: minidesk — Warm Cedar, Brushed Brass & Botanical Sage floating workspace + iOS slab
  {
    const rand = createMulberry32(202)
    const deskCount = Math.floor(count * 0.6)
    const phoneCount = Math.floor(count * 0.24)
    for (let i = 0; i < count; i++) {
      if (i < deskCount) {
        const gx = (rand() - 0.5) * 3.45
        const gz = (rand() - 0.5) * 2.25
        const edgeBoost = Math.abs(Math.sin(gx * 2.4)) * Math.abs(Math.cos(gz * 2.2))
        const y = -0.35 + (rand() - 0.5) * 0.08 + edgeBoost * 0.06
        const u = (gx + 1.725) / 3.45
        const col = u < 0.5
          ? mix3(PIGMENTS.sage, PIGMENTS.sand, u * 2)
          : mix3(PIGMENTS.sand, PIGMENTS.brass, (u - 0.5) * 2)
        write(
          scenes[1],
          i,
          [gx, y, gz],
          [1.0, 0.02, (rand() - 0.5) * 0.3],
          [0.078 + rand() * 0.085, 0.024 + rand() * 0.028],
          col,
          0.16 + rand() * 0.22,
        )
      } else if (i < deskCount + phoneCount) {
        const lx = (rand() - 0.5) * 0.86
        const ly = (rand() - 0.5) * 1.56
        const angle = -0.34
        const x = 1.18 + lx * Math.cos(angle)
        const y = 0.48 + ly
        const z = 0.58 + lx * Math.sin(angle) + (rand() - 0.5) * 0.05
        const isRim = Math.abs(lx) > 0.36 || Math.abs(ly) > 0.7
        const col = isRim
          ? mix3(PIGMENTS.ivory, PIGMENTS.amber, 0.35)
          : mix3(PIGMENTS.sage, PIGMENTS.cerulean, (ly + 0.78) / 1.56)
        write(
          scenes[1],
          i,
          [x, y, z],
          [0.05, 1.0, 0.08],
          [0.068 + rand() * 0.062, 0.023 + rand() * 0.026],
          col,
          isRim ? 0.34 : 0.18 + rand() * 0.16,
        )
      } else {
        const x = (rand() - 0.5) * 4.4
        const y = -0.2 + rand() * 2.4
        const z = (rand() - 0.5) * 3.4
        const sz = 0.042 + rand() * 0.085
        write(
          scenes[1],
          i,
          [x, y, z],
          [rand() - 0.5, rand() - 0.5, rand() - 0.5],
          [sz * 1.3, sz],
          mix3(PIGMENTS.sage, PIGMENTS.amber, rand()),
          0.06 + rand() * 0.09,
        )
      }
    }
  }

  // Scene 2: loom — Three chromatic braided AI threads (Coral, Cobalt-Indigo, Sunlit Gold) converging at focal prism
  {
    const rand = createMulberry32(303)
    const strandCount = Math.floor(count * 0.84)
    for (let i = 0; i < count; i++) {
      if (i < strandCount) {
        const strand = i % 3
        const t = (i / strandCount) * 2 - 1
        const pinch = 0.24 + 0.76 * Math.abs(t)
        const phase = (strand * Math.PI * 2) / 3 + t * 2.95
        const x = t * 2.38
        const y = Math.sin(phase) * 1.08 * pinch + (rand() - 0.5) * 0.16
        const z = Math.cos(phase) * 0.98 * pinch + (rand() - 0.5) * 0.16

        const dx = 1.0
        const dy = Math.cos(phase) * 1.22 * pinch
        const dz = -Math.sin(phase) * 1.12 * pinch

        const strandColor = strand === 0
          ? PIGMENTS.coral
          : strand === 1
            ? PIGMENTS.indigo
            : PIGMENTS.amber
        const focalGlow = Math.exp(-t * t * 5.5)
        const col = mix3(strandColor, PIGMENTS.ivory, focalGlow * 0.68)

        write(
          scenes[2],
          i,
          [x, y, z],
          [dx, dy, dz],
          [0.088 + rand() * 0.105, 0.022 + rand() * 0.032],
          col,
          0.18 + focalGlow * 0.26 + rand() * 0.12,
        )
      } else {
        const theta = rand() * Math.PI * 2
        const r = 0.35 + rand() * 2.25
        const x = (rand() - 0.5) * 4.2
        const y = Math.sin(theta) * r * 0.72
        const z = Math.cos(theta) * r * 0.72
        const sz = 0.042 + rand() * 0.075
        write(
          scenes[2],
          i,
          [x, y, z],
          [1, rand() - 0.5, rand() - 0.5],
          [sz * 1.5, sz],
          mix3(PIGMENTS.indigo, PIGMENTS.coral, rand()),
          0.06 + rand() * 0.09,
        )
      }
    }
  }

  // Scene 3: jindou-blog — Deep Oceanic Teal, Glacial Cerulean & Warm Sand-Gold topographic contour field
  {
    const rand = createMulberry32(404)
    const gridCount = Math.floor(count * 0.85)
    for (let i = 0; i < count; i++) {
      if (i < gridCount) {
        const u = (rand() - 0.5) * 4.25
        const v = (rand() - 0.5) * 3.25
        const r = Math.hypot(u * 0.7, v * 0.85)
        const wave = Math.sin(u * 1.65) * Math.cos(v * 1.35) * 0.55
                   + Math.exp(-r * r * 0.58) * 0.88
                   - 0.22
        const y = wave + (rand() - 0.5) * 0.06
        const crest = Math.max(0, Math.min(1, (wave + 0.7) / 1.48))
        let col
        if (crest < 0.45) {
          col = mix3(PIGMENTS.slate, PIGMENTS.teal, crest / 0.45)
        } else if (crest < 0.78) {
          col = mix3(PIGMENTS.teal, PIGMENTS.cerulean, (crest - 0.45) / 0.33)
        } else {
          col = mix3(PIGMENTS.sand, PIGMENTS.ivory, (crest - 0.78) / 0.22)
        }

        write(
          scenes[3],
          i,
          [u, y, v],
          [1.0, Math.cos(u * 1.65) * 0.45, 0.2],
          [0.082 + rand() * 0.085, 0.025 + rand() * 0.026],
          col,
          0.14 + crest * 0.24 + rand() * 0.08,
        )
      } else {
        const u = (rand() - 0.5) * 4.5
        const v = (rand() - 0.5) * 3.5
        const y = 0.5 + rand() * 1.7
        const sz = 0.038 + rand() * 0.08
        write(
          scenes[3],
          i,
          [u, y, v],
          [rand() - 0.5, 0.3, rand() - 0.5],
          [sz * 1.3, sz],
          mix3(PIGMENTS.cerulean, PIGMENTS.sand, rand() * 0.55),
          0.06 + rand() * 0.09,
        )
      }
    }
  }

  // Scene 4: Artifacts / Play — Apricot-Amber, Jade-Teal & Dusty Rose kinetic orbital constellation
  {
    const rand = createMulberry32(505)
    const ringCount = Math.floor(count * 0.74)
    const coreCount = Math.floor(count * 0.14)
    for (let i = 0; i < count; i++) {
      if (i < ringCount) {
        const band = i % 3
        const angle = rand() * Math.PI * 2
        const baseR = band === 0 ? 1.25 : band === 1 ? 1.86 : 2.4
        const r = baseR + (rand() - 0.5) * 0.22
        const tilt = band === 0 ? 0.35 : band === 1 ? -0.48 : 0.18
        const cx = Math.cos(angle) * r
        const cz = Math.sin(angle) * r
        const y = Math.sin(angle) * r * Math.sin(tilt) + (rand() - 0.5) * 0.12
        const z = cz * Math.cos(tilt)
        const tx = -Math.sin(angle)
        const ty = Math.cos(angle) * Math.sin(tilt)
        const tz = Math.cos(angle) * Math.cos(tilt)

        const col = band === 0
          ? mix3(PIGMENTS.apricot, PIGMENTS.amber, rand())
          : band === 1
            ? mix3(PIGMENTS.teal, PIGMENTS.sage, rand())
            : mix3(PIGMENTS.rose, PIGMENTS.cobalt, rand() * 0.6)

        write(
          scenes[4],
          i,
          [cx, y, z],
          [tx, ty, tz],
          [0.088 + rand() * 0.105, 0.023 + rand() * 0.03],
          col,
          0.17 + rand() * 0.22,
        )
      } else if (i < ringCount + coreCount) {
        const theta = rand() * Math.PI * 2
        const phi = Math.acos(2 * rand() - 1)
        const r = Math.pow(rand(), 0.6) * 0.58
        const x = r * Math.sin(phi) * Math.cos(theta)
        const y = r * Math.cos(phi)
        const z = r * Math.sin(phi) * Math.sin(theta)
        write(
          scenes[4],
          i,
          [x, y, z],
          [y, -x, z],
          [0.058 + rand() * 0.062, 0.03 + rand() * 0.032],
          mix3(PIGMENTS.ivory, PIGMENTS.apricot, (r / 0.58) * 0.55),
          0.22 + rand() * 0.24,
        )
      } else {
        const theta = rand() * Math.PI * 2
        const phi = Math.acos(2 * rand() - 1)
        const r = 2.4 + rand() * 1.9
        const x = r * Math.sin(phi) * Math.cos(theta)
        const y = r * Math.cos(phi) * 0.8
        const z = r * Math.sin(phi) * Math.sin(theta)
        const sz = 0.042 + rand() * 0.085
        write(
          scenes[4],
          i,
          [x, y, z],
          [rand() - 0.5, rand() - 0.5, rand() - 0.5],
          [sz * 1.2, sz],
          mix3(PIGMENTS.cerulean, PIGMENTS.rose, rand()),
          0.06 + rand() * 0.08,
        )
      }
    }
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

  const isCompact = typeof window !== 'undefined' && window.innerWidth < 768
  const count = options.count || (isCompact ? 1800 : 3400)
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
  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  function smoothstep01(edge0, edge1, x) {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)))
    return t * t * (3 - 2 * t)
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    width = Math.max(1, Math.floor(canvas.clientWidth * dpr))
    height = Math.max(1, Math.floor(canvas.clientHeight * dpr))
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
    }
    gl.viewport(0, 0, width, height)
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
    if (!reducedMotion) {
      elapsed += dt
      targetYaw += dt * 0.078
    }

    // Smoothly track continuous scroll-driven formation progress (0 .. scenes.length - 1)
    const maxIdx = scenes.length - 1
    const scrollDamp = reducedMotion ? 1.0 : 1 - Math.exp(-dt * 5.2)
    currentSceneProgress += (targetSceneProgress - currentSceneProgress) * scrollDamp
    scrollProgress += (targetScrollProgress - scrollProgress) * scrollDamp

    const clampedProg = Math.max(0, Math.min(maxIdx, currentSceneProgress))
    const idxA = Math.min(maxIdx, Math.floor(clampedProg))
    const idxB = Math.min(maxIdx, idxA + 1)
    const blend = idxA === idxB ? 0 : smoothstep01(0.1, 0.9, clampedProg - idxA)

    const sceneA = scenes[idxA]
    const sceneB = scenes[idxB]
    const lerpRate = reducedMotion ? 1.0 : 1 - Math.exp(-dt * 6.5)

    for (let i = 0; i < curPos.length; i++) {
      const tp = sceneA.pos[i] + (sceneB.pos[i] - sceneA.pos[i]) * blend
      const ta = sceneA.axis[i] + (sceneB.axis[i] - sceneA.axis[i]) * blend
      curPos[i] += (tp - curPos[i]) * lerpRate
      curAxis[i] += (ta - curAxis[i]) * lerpRate
    }
    for (let i = 0; i < curScale.length; i++) {
      const ts = sceneA.scale[i] + (sceneB.scale[i] - sceneA.scale[i]) * blend
      curScale[i] += (ts - curScale[i]) * lerpRate
    }
    for (let i = 0; i < curColor.length; i++) {
      const tc = sceneA.color[i] + (sceneB.color[i] - sceneA.color[i]) * blend
      curColor[i] += (tc - curColor[i]) * lerpRate
    }

    pulse *= Math.exp(-dt * 3.4)

    const camDamp = 1 - Math.exp(-dt * 4.5)
    const scrollYaw = scrollProgress * 1.15
    const scrollPitch = Math.sin(scrollProgress * Math.PI * 2.0) * 0.14
    yaw += (targetYaw + scrollYaw + pointerX * 0.28 - yaw) * camDamp
    pitch += (Math.max(-0.82, Math.min(0.82, targetPitch + scrollPitch + pointerY * 0.18)) - pitch) * camDamp

    const radius = 5.35 - Math.sin(scrollProgress * Math.PI) * 0.28
    const eye = [
      Math.cos(pitch) * Math.sin(yaw) * radius,
      Math.sin(pitch) * radius,
      Math.cos(pitch) * Math.cos(yaw) * radius,
    ]
    const viewMat = lookAt(eye, [0, 0, 0], [0, 1, 0])
    const projMat = perspective(0.76, width / height, 0.2, 40.0)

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
    gl.uniform1f(locs.uAperture, 0.36)
    gl.uniform1f(locs.uTime, elapsed)
    gl.uniform1f(locs.uPulse, pulse)

    const desktop = canvas.clientWidth >= 920
    const offsetX = desktop ? (0.35 + Math.min(1, clampedProg) * 0.04) : 0.0
    const offsetY = desktop ? 0.02 : 0.22
    gl.uniform2f(locs.uOffsetNDC, offsetX, offsetY)
    gl.uniform1f(locs.uDesktop, desktop ? 1.0 : 0.0)

    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count)
    gl.bindVertexArray(null)

    if (!reducedMotion) {
      rafId = requestAnimationFrame(step)
    }
  }

  resize()
  if (reducedMotion) {
    step(performance.now())
  } else {
    rafId = requestAnimationFrame(step)
  }

  return {
    count,
    resize,
    setScene(index) {
      const clamped = Math.max(0, Math.min(scenes.length - 1, index))
      if (Math.abs(clamped - targetSceneProgress) > 0.01) {
        targetSceneProgress = clamped
        pulse = Math.max(pulse, 0.65)
        if (reducedMotion) step(performance.now())
      }
    },
    setScroll(sceneProg, scrollProg) {
      const nextScene = Math.max(0, Math.min(scenes.length - 1, Number(sceneProg) || 0))
      const nextScroll = Math.max(0, Math.min(1, Number(scrollProg) || 0))
      const delta = Math.abs(nextScene - targetSceneProgress)
      targetSceneProgress = nextScene
      targetScrollProgress = nextScroll
      if (delta > 0.08) {
        pulse = Math.max(pulse, Math.min(0.55, delta * 0.4))
      }
      if (reducedMotion) step(performance.now())
    },
    setPointer(nx, ny) {
      pointerX = nx
      pointerY = ny
    },
    orbitBy(dx, dy) {
      targetYaw -= dx * 0.0055
      targetPitch = Math.max(-0.75, Math.min(0.75, targetPitch + dy * 0.0045))
      if (reducedMotion) step(performance.now())
    },
    triggerPulse(strength = 0.78) {
      pulse = Math.max(pulse, strength)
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
