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
  material.userData.night = { value: 0 }
  material.onBeforeCompile = (shader) => {
    shader.uniforms.night = material.userData.night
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
      'uniform float night; uniform highp sampler3D occupancy; uniform vec3 gridScale;\n' +
      varyings +
      constants +
      '\n' +
      shader.fragmentShader
        .replace('#include <map_fragment>', '')
        .replace('#include <normal_fragment_maps>', fragment)
        .replace('#include <aomap_fragment>', occlusionShader)
        .replace('#include <opaque_fragment>', illumination + '\n#include <opaque_fragment>')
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
    float twilight = smoothstep(.28,.82,night);
    if(finishId==WATER) {
      float fresnel=pow(1.-clamp(dot(viewDir,normal),0.,1.),3.);
      float column = smoothstep(.51,.92,cos(2.6*(buildingPos.x+ref.x*3.7)));
      vec3 daylight = env*(.025+.32*fresnel) + vec3(.24,.145,.062)*column*(.44+fresnel);
      float u = buildingPos.x + ref.x * 3.7;
      float lamps = pow(max(0.,cos(2.6*u)),10.);
      float moon = pow(max(0.,cos(.84*u+.8)),18.);
      float glint = smoothstep(-.12,.15,grain.r+grain.g);
      vec3 reflections = vec3(.004,.072,.094) + glint * (
        vec3(.12,.33,.55)*moon + vec3(1.,.48,.13)*lamps);
      totalEmissiveRadiance += mix(daylight,reflections,twilight);
    } else {
      env *= mix(vec3(1.),vec3(.42,.35,.3),twilight);
      totalEmissiveRadiance += diffuseColor.rgb*env*1.18;
    }
  }
`

// Evaluate pools of light in metres on the batched masonry. Local coordinates
// repeat the same picture lights in every wing, including rotated rooms.
const illumination = /* glsl */ `
  if(night > .32 && finishId != WATER) {
    vec3 unlit = outgoingLight;
    vec3 b = buildingPos;
    vec3 q = roomPos;
    float light = 0.;
    // Lamps recessed in the street arcade.
    vec3 niche = vec3(mod(b.x+19.58,2.8)-1.4,b.y+1.65,b.z-16.);
    if(b.y<.1 && abs(b.x)<19.6) light += 2.8*exp(-1.9*dot(niche,niche));
    // Stair lights and uplights at the triumphal arch.
    vec3 stair = vec3(abs(b.x)-3.2,b.y-(10.-b.z)*.5-.32,mod(b.z+1.5,3.)-1.5);
    if(b.z>-2. && b.z<11.) light += 1.65*exp(-2.3*dot(stair,stair));
    vec3 pillar = vec3(abs(b.x)-4.2,(b.y-6.6)*.26,b.z+2.7);
    light += 1.85*exp(-.49*dot(pillar,pillar));
    vec3 orb = b-vec3(0.,13.23,-4.5);
    light += 1.65*exp(-.105*dot(orb,orb));
    if(length(orb)<1.69) {
      float glow = max(0.,dot(normalize(orb),normalize(vec3(-.45,.5,.8))));
      light *= .25+.56*glow;
      outgoingLight += vec3(.63,.29,.055)*pow(glow,3.);
    }
    if((abs(b.x)>9. || b.z<0.) && abs(q.x)<5.8 && q.z>=0. && q.z<10.) {
      // The studio lamp and the observatory windows above the lab.
      if(b.x< -9. && abs(b.z+3.4)<5.5)
        light += 3.2*exp(-6.*dot(q-vec3(-3.3,1.64,2.28),q-vec3(-3.3,1.64,2.28)));
      if(b.x< -9. && b.z< -9. && abs(q.y-6.39)<.56 && abs(length(q.xz-vec2(0.,3.42))-3.28)<.015)
        outgoingLight += vec3(1.,.48,.11);
      vec3 spot = (q-vec3(0.,4.25,.86))*vec3(.42,.42,.64);
      vec3 pier = vec3(abs(q.x)-3.,(q.y-.65)*.55,q.z-8.5);
      float bay = mod(q.z+1.4,2.8)-1.4;
      vec3 wallLamp = vec3(abs(q.x)-4.96,(q.y-2.)*.62,bay);
      light += (abs(b.x)<6. ? .38 : 1.12)*exp(-dot(spot,spot)) + 1.8*exp(-dot(pier,pier))
        + 1.4*exp(-dot(wallLamp,wallLamp));
    }
    outgoingLight += diffuseColor.rgb * vec3(1.,.42,.103)*light;
    // Light exhibition rooms first, then the central stair and street arcade.
    float onset = b.y < 0. ? .56 : (abs(b.x)<6. ? .44 : .32);
    outgoingLight = mix(unlit,outgoingLight,smoothstep(onset,onset+.23,night));
  }
`
