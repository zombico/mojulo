# Static local shadows for WebGPU

Use this for a fixed lamp shining through railings, between crates, or across a room. An occluder can be off camera. The depth pass renders the static scene independently of the camera. A spotlight can change aim while its origin stays fixed.

## Standalone GeoCube

From control, with a baked pack at packs/workshop, run this in an ES module.

```js
import { writePage } from './scripts/webgpu-geocube/page.mjs'

writePage('.', 'workshop', 'workshop.html', {}, false, undefined, {
  maxLights: 4,
  resolution: 192,
})
```

The last argument is optional. Omit it for the original output. Use true for the defaults shown above. Put the lights that matter first in scene.json. The first maxLights entries receive maps and all remaining lights keep their original illumination. Append `?localShadows=0` to compare without allocating the maps. Both material and legacy mesh lighting use the same visibility function. Existing sun shadows remain independent.

Projects that build their own page can call `withLocalShadows(viewer, options)` once on the GeoCube HTML before embedding assets. The adapter checks its source hooks when exporting.

## Custom renderers

```js
import { createLocalShadowMap, localShadowWGSL } from 'mojulo/lib/graph/scene/webgpu-local-shadows.js'

const shadows = createLocalShadowMap({
  device, lights: [[2, 1, 3]], vertices, indices, draws,
  stride: 12, positionOffset: 0, indexFormat: 'uint32', resolution: 256,
})
const sampler = device.createSampler({
  compare: 'less-equal', minFilter: 'linear', magFilter: 'linear',
})
```

Bind shadows.view as a depth texture with viewDimension `2d-array` and sampler as a comparison sampler. Include localShadowWGSL in the shader. Multiply each lamp's diffuse and specular contribution by its visibility before summing lights.

```wgsl
let visibility = pointVisibility(depthAtlas, comparisonSampler, p - lightPosition, normal, i32(lightIndex));
```

Use positions in metres and a unit geometric normal. Each draw supplies indexCount and optional firstIndex, baseVertex, count and first (the first instance). The vertex buffer holds float32x3 positions at positionOffset bytes, with a default stride of 28 bytes. For transformed geometry pass an instances storage buffer of vec4 triples containing translation, quaternion (xyzw) and scale, as in GeoCube. Without that buffer the vertices are already in light coordinates.

Build a separate map for each independently moving rigid group. Keep its lights, static geometry and receiver positions in the same local frame. Objects in different maps do not occlude each other. Call shadows.destroy() when replacing the map or releasing the scene.

## Budget and limits

Each lamp needs six depth24plus faces. At four bytes per texel the estimate is lights × 6 × resolution² × 4 bytes. Start small. Export options allow 1–32 lights and 16–512 pixels per face. Geometry closer than 55 mm along the face axis is clipped. The filter uses four bilinear depth comparisons and a normal offset. Very thin objects can lose contact at distance.

The adapter selects static opaque packed meshes. It skips blended surfaces, cutouts, water, clouds, unlit materials and moving foliage. Actors, procedural terrain and particles need their own integration. Rebuild after changing caster transforms or light origins. Visibility here affects rendering only.
