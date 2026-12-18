# Rendrant surface fields

## Handoff

The first integration targets a generated wide-plank floor in the furnished Japandi room. The room keeps its existing mesh, UV coordinates, camera, lighting and depth tests. A two-colour recipe reconstructs the staggered joints, board variation and grain in the fragment shader. The projected pixel footprint filters joints and fades fine grain with distance. This trades texture transfer for shader arithmetic. Benchmark on hardware before enabling it more broadly.

## Use

For Three.js pass `surfaceFields: { widePlank: true }` to `emitThreeWorld` alongside the existing scene payload. The emitter checks the lit floor group, canonical generated tile and exclusive use. Passes that need the original image or already control the material shader retain it. The input textures remain available to other exporters.

For the experimental GeoCube page, from control, use distinct pack names in a fresh output folder. The baker replaces the named output on each run.

```sh
node scripts/webgpu-geocube/bake-pack.mjs "$PACK" lounge "$OUT"
node scripts/webgpu-geocube/bake-pack.mjs "$PACK" field "$OUT" --wide-plank
node --test scripts/webgpu-geocube/plank.test.mjs
```

Serve the output locally over HTTP. Compare `geocube.html?pack=lounge` with `geocube.html?pack=field` using the same camera. The preview supplies a doorway camera on both packs. For the WebGL pages open ref.html and live.html and select the doorway.

The GLB retains its baked fallback. The packer checks the material name, sampler, UV set, opacity and exact PNG bytes. An edited or re-encoded PNG stays an image. Keep the updated page with a field pack. The page interprets the new palette as packed sRGB values and converts the field to linear colour before lighting. GLB export has already flipped V. WebGL applies the flip in the shader. Check both against patterns.js when changing the recipe.

## Measurement

In this fixture the raw inline WebGL page fell from 4,456,688 to 4,427,823 bytes. The WebGPU pack went from 28 to 27 texture files. The page counted 1,135,975 versus 1,113,055 loaded asset bytes. This excludes the shared viewer code. Its scene.bin was byte-identical, with 25,718 triangles and 46 draws. This measures one tile and includes no frame-rate claim. Expect small differences from sampling a raster, especially at seams and grazing angles.

## Validation

Local worktree 1216-rendrant-surface-fields started at 1214-webgpu-field commit c03eb7051. Apply the patch from that repository root with `git apply Surface-Fields.patch`.

Both WebGL pages rendered without GL errors. The default WebGL page matched the previous reference byte for byte. Both WebGPU shaders compiled. Chromium with SwiftShader could not present the WebGPU canvas for either pack, so the smoke test redirected the colour target to a GPU texture for single-frame readback. The included interactive page uses the normal canvas. The packaged WebGPU snapshots are illustrative only. A second run overwrote the field snapshot with a smaller shadow map (512 versus 4096) before the browser crashed. Use the WebGL pair for matched settings. Verify presentation and motion on a WebGPU device.

The focused WebGL tests passed with native dependency loading and database access disabled. The standalone Node pack test passed. The host killed the broad Vitest run, leaving regression coverage incomplete.

## Where this fits

The original two-point SVG work used east as the receding direction. Keep that convention at authoring time. Attach detail to stable surfaces so the actual camera controls projection and occlusion. The earlier castle orbit study reduced 20,794 triangles to 4,468 by retaining silhouette geometry. A separate doorway study reduced trim from 960 triangles to 506. Those experiments explore geometry reduction independently of this material change.

Next compare motion at oblique angles, compressed transfer size and GPU time on a mobile and desktop adapter. Keep directional cards for restricted viewpoints. Keep mouldings that change silhouette or cast visible shadows. Treat sticker-sheet batching as an image generation workflow for the author, independent of runtime rendering.
