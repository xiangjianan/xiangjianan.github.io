import * as T from 'three'
import { occlusionShader } from './occlusion'

// Tileable value noise in three frequency bands. Bake the noise once, so a
// distant wall can use the GPU's mipmaps instead of aliasing fine detail.
function mineralTexture() {
  const size = 512
  let seed = 1997
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32
  const pixels = new Uint8ClampedArray(size * size * 4)
  const field = new Float32Array(size * size)
  const smooth = (t) => t * t * (3 - 2 * t)
  for (let n = 4; n <= size; n *= 2) {
    const samples = Float32Array.from({ length: n * n }, () => random() - 0.5)
    for (let y = 0; y < size; y++) {
      const v = (y * n) / size,
        row = Math.floor(v),
        t = smooth(v - row)
      const lo = row * n,
        hi = ((row + 1) % n) * n
      for (let x = 0; x < size; x++) {
        const u = (x * n) / size,
          i = Math.floor(u),
          j = (i + 1) % n,
          a = smooth(u - i)
        const value =
          (samples[lo + i] * (1 - a) + samples[lo + j] * a) * (1 - t) +
          (samples[hi + i] * (1 - a) + samples[hi + j] * a) * t
        const k = y * size + x
        field[k] += value
        if (n === 16 || n === 128 || n === size) {
          const channel = n === 16 ? 0 : n === 128 ? 1 : 2
          pixels[4 * k + channel] = 128 + field[k] * (channel === 2 ? 145 : 117)
          field[k] = 0
        }
        if (n === size) pixels[4 * k + 3] = random() * 255
      }
    }
  }
  const map = new T.DataTexture(new Uint8Array(pixels.buffer), size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}

export const surface = {
  stone: 0,
  tile: 1,
  plaster: 2,
  brass: 3,
  wood: 4,
  water: 5,
  leaves: 6,
  paint: 7,
  wall: 8,
  book: 9,
}

// Drive the whole building from one material, even after geometry batching.
export function galleryMaterial(volume) {
  const material = new T.MeshStandardMaterial({ map: mineralTexture(), vertexColors: true })
  material.addEventListener('dispose', () => volume.texture.dispose())
  material.onBeforeCompile = (shader) => {
    shader.uniforms.occupancy = { value: volume.texture }
    shader.uniforms.gridScale = { value: volume.scale }
    const varyings =
      'varying vec3 roomPos, face, buildingPos, buildingNormal; flat varying float finishId;\n'
    shader.vertexShader =
      'attribute float finishKind;\n' +
      varyings +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      roomPos = position;
      buildingPos = (modelMatrix*vec4(position,1.)).xyz;
      buildingNormal = mat3(modelMatrix)*normal;
      face = normal;
      finishId = finishKind;
      `,
      )
    const constants = Object.entries(surface)
      .map(([key, value]) => 'const float ' + key.toUpperCase() + ' = ' + value + '.0;')
      .join('\n')
    shader.fragmentShader =
      'uniform highp sampler3D occupancy; uniform vec3 gridScale;\n' +
      varyings +
      constants +
      '\n' +
      shader.fragmentShader
        .replace('#include <map_fragment>', '')
        .replace('#include <normal_fragment_maps>', fragment)
        .replace('#include <aomap_fragment>', occlusionShader)
  }
  return material
}

const fragment = /* glsl */ `
  // Coordinates are in metres, independent of the size of each primitive.
  vec3 axis = abs(face);
  vec2 p = axis.y > max(axis.x,axis.z) ? roomPos.xz :
           (axis.x > axis.z ? roomPos.zy : roomPos.xy);
  vec4 grain = texture2D(map, p * .265) - .5;
  vec4 pores = texture2D(map, p * .88) - .5;
  float variation = dot(grain,vec4(.24,.19,.25,.08)) + pores.g*.24;
  float relief = .08;
  roughnessFactor = .78;
  if (finishId == STONE || finishId == TILE || finishId == PLASTER || finishId == WALL) {
    // Sedimentary bands with occasional darker inclusions and broken veins.
    vec2 layer = p * vec2(.16, .64) + .038*grain.rg;
    vec4 strata = texture2D(map,layer);
    float pit = smoothstep(.74,.95,strata.b+grain.b*.52);
    variation += strata.r*.17-.085 + (strata.g-.5)*.16 - .27*pit;
    if (finishId == PLASTER || finishId == WALL) {
      variation *= .45;
      relief = .055;
    } else {
      // Filter the mortar in screen space, including very oblique angles.
      vec2 tile = p / (finishId == TILE ? vec2(1.21, .83) : vec2(1.52, .64));
      if (finishId == STONE) tile.x += .5*mod(floor(tile.y),2.);
      vec2 edge = abs(fract(tile+.5)-.5);
      vec2 px = max(fwidth(p)/vec2(1.45,.72), vec2(.001));
      vec2 seam = 1.-smoothstep(vec2(.001),vec2(.006,.011)+px*.65,edge);
      seam *= min(vec2(1.),vec2(.009,.014)/px);
      variation -= .29*max(seam.x,seam.y);
      variation += .095*(texture2D(map,(floor(tile)+.5)/32.).r-.5);
      if(finishId==TILE) roughnessFactor=.5;
    }
    diffuseColor.rgb *= vec3(.95) + variation * vec3(.79,.9,1.);
  } else if(finishId == BOOK) {
    // Rounded leather spines, gilt bands, and short lines of foil stamping.
    float v = vMapUv.y;
    float edge = abs(vMapUv.x-.5)*2.;
    float line = abs(abs(v-.5)-.36);
    float gilt = 1.-smoothstep(.008,.012+fwidth(v),line);
    float title = (1.-smoothstep(.014,.03,abs(v-.68))) * (1.-smoothstep(.48,.72,edge));
    float wear = .63+.38*sin(v*3.14159)-.32*pow(edge,5.);
    diffuseColor.rgb *= wear+variation*.4;
    if (face.z>.9) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.432,.176),.72*max(gilt,title));
    roughnessFactor=.56;
  } else if (finishId == BRASS) {
    metalnessFactor = .84;
    roughnessFactor = .29 + grain.g*.17;
    relief = .018;
  } else if (finishId == WOOD) {
    vec2 fiber = p*vec2(.13,2.4)+grain.rr*.041;
    float rings = texture2D(map,fiber).r;
    diffuseColor.rgb *= .73+.48*rings+.42*texture2D(map,fiber*1.9).g+variation;
    roughnessFactor=.46;
    relief=.035;
  } else if (finishId == LEAVES) {
    diffuseColor.rgb *= max(.23, .86+2.3*variation+pores.b*.6);
    relief=.52;
  } else if (finishId == WATER) {
    vec4 ripple = texture2D(map,p*vec2(.51,1.4)+grain.rr*.058);
    vec2 slope = (ripple.rg-.5)*.36 + grain.gr*.15;
    normal = normalize(normal + mat3(viewMatrix)*vec3(slope.x,0.,slope.y));
    float sparkle = 1.-smoothstep(.0,.09,abs(ripple.r-.46+grain.g*.18));
    diffuseColor.rgb *= .59 + .76*grain.r + .44*sparkle;
    roughnessFactor = .19;
    relief=0.;
  } else {
    roughnessFactor=.52;
    relief=.025;
  }
  normal = normalize(normal + mat3(viewMatrix) * (grain.bga + pores.grb*.68)*relief);

  // A raking pool of light from above each print and its soft cast shadow.
  if (finishId == WALL) {
    vec2 q = p - vec2(0.,2.65);
    vec2 d = abs(q-vec2(.056,-.09))-vec2(1.96,1.275);
    float occlusion = smoothstep(-.08,.13,max(d.x,d.y));
    vec2 spot = q*vec2(.62,.48)-vec2(-.27,1.05);
    float wash = exp(-dot(spot,spot));
    diffuseColor.rgb *= (.52+.48*occlusion)*(.91+.56*wash);
    totalEmissiveRadiance += vec3(.24,.17,.098)*wash*occlusion;
  }
  // Broad reflections of a bright sky, a shaded arcade and sunlit openings.
  if (finishId == BRASS || finishId == WATER) {
    vec3 viewDir = normalize(vViewPosition);
    vec3 ref = inverseTransformDirection(reflect(-viewDir,normal),viewMatrix);
    float sky = smoothstep(.04,.6,ref.y);
    float opening = smoothstep(.56,.9,cos(12.*ref.x+3.*ref.z));
    vec3 env = mix(vec3(.18,.094,.044),vec3(1.,.92,.82),sky);
    env += vec3(1.,.91,.74)*opening*smoothstep(-.24,.01,ref.y)*(1.-sky)*1.75;
    if(finishId==BRASS) {
      totalEmissiveRadiance += diffuseColor.rgb*env*1.18;
    } else {
      // Broken reflections of the colonnade in the long axis of the pool.
      float fresnel=pow(1.-clamp(dot(viewDir,normal),0.,1.),3.);
      float column = smoothstep(.51,.92,cos(2.6*(buildingPos.x+ref.x*3.7)));
      totalEmissiveRadiance += env*(.025+.32*fresnel) + vec3(.24,.145,.062)*column*(.44+fresnel);
    }
  }
`
