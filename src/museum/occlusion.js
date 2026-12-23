import * as T from 'three'

// The museum is static. Rasterise the main masses into an 8 MiB occupancy
// grid once. Its mip levels approximate how much of the sky is blocked near
// ledges and inside the arcades, independent of the camera or screen size.
export function buildingVolume() {
  const width = 256,
    height = 128,
    density = 6
  const data = new Uint8Array(width * height * width)
  const texture = new T.Data3DTexture(data, width, height, width)
  texture.format = T.RedFormat
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  const bounds = new T.Box3()
  function add(geometry, wing) {
    if (!geometry.boundingBox) geometry.computeBoundingBox()
    bounds.copy(geometry.boundingBox).applyMatrix4(wing.matrix)
    const { min, max } = bounds
    if (Math.min(max.x - min.x, max.y - min.y, max.z - min.z) < 0.09) return
    const x0 = Math.max(0, Math.round(min.x * density + width / 2))
    const x1 = Math.min(width, Math.round(max.x * density + width / 2))
    const y0 = Math.max(0, Math.round((min.y + 3) * density))
    const y1 = Math.min(height, Math.round((max.y + 3) * density))
    const z0 = Math.max(0, Math.round(min.z * density + width / 2))
    const z1 = Math.min(width, Math.round(max.z * density + width / 2))
    if (x0 >= x1) return
    for (let z = z0; z < z1; z++) {
      for (let y = y0; y < y1; y++) {
        const row = (z * height + y) * width
        data.fill(255, row + x0, row + x1)
      }
    }
  }
  const scale = new T.Vector3(density / width, density / height, density / width)
  return { add, texture, scale }
}

export const occlusionShader = /* glsl */ `
  vec3 pos = (buildingPos+vec3(0.,3.,0.))*gridScale+vec3(.5,0.,.5);
  vec3 n = gridScale * normalize(buildingNormal);
  float shade = textureLod(occupancy,pos+n*.25,1.).r*.51
              + textureLod(occupancy,pos+n*.53,2.).r*.48
              + textureLod(occupancy,pos+n*1.13,3.).r*.58;
  reflectedLight.indirectDiffuse *= exp(-shade*vec3(1.35,1.6,1.85));
  reflectedLight.directDiffuse *= exp(-shade*.36);
`
