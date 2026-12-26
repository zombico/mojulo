# Mojulo native rendering · Studio and player

## Phase 24H · Virtual Illumination

Create a Shrine harbour with unloading cargo, approach and reach for the crate, then expand **Frame changes** and slide east. At the player grip angle of −28° the two views share the same camera.

| Projection work | Held, cold | Slide east | Repeat |
|---|---:|---:|---:|
| Face lighting evaluations | 340 | 0 | 0 |
| Receiver and caster pairs tested | 13,668 | 402 | 0 |
| Pair results reused | 0 | 13,266 | 13,668 |
| Clipped shadow polygons present | 461 | 465 | 465 |

The 68 boxes each have three sun-facing surfaces in this scene. Each of those 204 surfaces considers 67 other casters. Changing one box requires testing 3 × 67 incoming pairs plus its outgoing contribution on 201 other surfaces. A test includes early rejection by disjoint projections along the sun. A polygon may be hidden by other geometry or overlap another shadow.

The projector retains lit and sky-only RGB per face. The visibility cache keys geometry by physical part and receiver address within a view scope and light direction. It retains intersections sparsely. Unchanged geometry also proves a previous miss. Colour changes refresh the palette without moving shadows. A new projection reconstructs everything from world state.

The solver clips the caster at the receiving plane, projects along the greybox sun, takes the convex hull and clips to the receiver in local metres. Both backends test the same half-planes and remove direct light once even under overlapping blockers. The damage calculation compares old and new footprints against the last packet each backend consumed. It includes off-camera casters. Topology and unsafe projections retain the 24G full replay rules.

WebGPU uses a 4 MiB storage buffer per viewer. Each face has five header floats for offset, polygon count and sky RGB. A polygon stores UV bounds, coefficient count and edge triples. Growing rows relocate independently. Exhaustion triggers compaction, then a renderer error and player CPU fallback if still over capacity. The command recorder measured 39,040 bytes for the full harbour and 9,476 bytes of shadow writes for the east slide, in addition to 24G geometry and selection traffic. The scissor remains 356,454 pixels in this view. No hardware timing was measured. Projection still scans geometry and serializes frame evidence.

Run `node world/render/illumination.test.mjs` for shadow-only repair, `node world/render/retention.test.mjs` for cold image and checkpoint parity, and `node world/render/test.mjs` for recorded buffer contents and ordered replay. On a WebGPU device use **Compare with CPU** for actual adapter validation. Hard directional shadows apply to opaque resident box surfaces. Temporary helpers cast shadows but keep their flat paint. Diffuse bounce, soft shadows and a moving solar clock remain outside this pass.

[Phase 24G · Selective execution](RETENTION.md) covers retained colour and depth, scissored repairs, device comparison and expenditure accounting for the crate slide.

Phase 24C builds on [Phase 24B](https://github.com/zombico/mojulo/commit/b242bb7f5f1f7022d0eb6675fbeb882f7c778340). The [24A replay](../../research/rendering-24a/README.md) remains the CPU reference.

## Inspect a harbour in Studio

Open `/prime-world` in the running local Studio. Create a world, choose **Create & edit places**, then **Detailed harbour** at Quay. Orbit the draft, select the crate and frame it. Choose **Apply to world only** to bind the draft to this save and return as Iva. This replaces the region's library link with a local snapshot. The original library entry stays intact. Use the library picker to relink it.

Learn signals, walk to Tower and return. Open the editor, set the crate's X and Y to zero and apply again. Iva sees the crate in the crossing. The route closes while the old crossing and learned signals remain. Reload to verify persistence. **Save viewport PNG** captures the native view. The SVG map remains available separately.

The operator route serves a fixed subset of the embedded player modules. The first view builds the materials once per server process. Drafts stay in the browser until applied. The resident camera and geometry come from Earth and Sky at the specified revision and turn. Both views use the same native canvas pair, materials and display backend. Non-greybox library previews retain the existing 3.3 viewer.

Run `node world/viewport.test.mjs` for the Studio route and UI flow with real saved worlds, a VM DOM adapter and CPU output. Set FRAMES to an existing directory to record 1200 × 620 RGBA frames. Run `node world/creator.test.mjs` with the control dependencies installed for library writes and stale revision handling.

## Play from a checkout

On Node 24, create a fresh save and export a new file.

```sh
node world/cli.mjs ./quay24 create reciprocal
node world/cli.mjs ./quay24 export ./Iva.html
```

Open the file in a browser with WebGPU. The label above the canvas reports the active backend. If local files cannot acquire a device, the standalone still runs on CPU. For a served browser player, use [the static build](../browser/README.md) on localhost or HTTPS.

For the acceptance route, learn signals from Ren, move north, reach for the crate and attempt to slide east. Ask for help twice, step one turn, reach and ask again. Slide with Ren, cross to Tower and return to Quay. Save playable HTML and reopen. The material follows the moved block. All decisions and placements come from Prime.

## Contract

| Layer | Responsibility |
| --- | --- |
| [frame.mjs](frame.mjs) | createProjection() owns one per-save Shrine reader. Give it a current state and camera options. The resulting mojulo.resident/1 record contains region, tick, reevaluated keys and a detached packet. Camera, viewport and shaded faces are plain data. No code or device resources enter the save. |
| CPU | cpuFrame uses the trusted 24A sampler, clipping and inverse projection. It returns RGB rows with one initial filter byte per row. |
| GPU | packFrame emits two triangles per quad, nine floats per vertex and a 64-byte lens. Coordinates are Z-up metres. Face-local UVs follow the same corner axes as the CPU. The perspective frustum spans 0.1 to 8000 metres in the view direction with a depth32float attachment. |
| [webgpu.mjs](webgpu.mjs) | openGPU owns the presentation context, vertex and camera buffers, textures and WGSL pipeline. Draws reuse allocations until geometry outgrows capacity or the viewport changes. Lighting targets are solved on CPU. The fragment stage samples the original 512 × 512 Stillwater field and 1024 × 192 Rill surface, applies footprint fading, grain, deposits and the Sunwell joint filter. Helper faces retain their supplied colours. |
| [display.mjs](../browser/display.mjs) | Separate WebGPU and 2D canvases allow a lost device to fall back without replacing the world. Compilation or adapter failure selects CPU for the rest of the page lifetime. The overview still uses the original software renderer. |
| [build.mjs](../browser/build.mjs) | Bake the selected Stillwater field from trusted sources for embedding. A standalone checkpoint without Bellwater skips both its mesh generator and geometry masks. The full static distribution and native package retain Bellwater support and its licence. |

The graphics API is available through the package subpaths `@mojulo/world-runtime/render` and `@mojulo/world-runtime/webgpu`. Call draw serially. Passing true as the second argument requests a padded texture copy and an RGB readback. Normal play issues no readback. Close the renderer when finished. The field bake runs at export time and increases build time and player size. No new npm dependency is required.

## Verification

```sh
NODE_OPTIONS="--import=$PWD/research/rendering-24a/guard.mjs" node world/render/test.mjs
NODE_OPTIONS="--import=$PWD/research/rendering-24a/guard.mjs" node world/cli.mjs ./quay24 export ./Guarded.html
node world/browser/standalone.test.mjs
node world/verify.mjs
```

The protocol test records WebGPU calls against a test double, checks row alignment and colour conversion with synthetic readback, and triggers a simulated loss. Pass a path to field24576.bin as its first argument for the recovered field. The standalone suite executes the bundled modules and fallback with a DOM adapter.

**Device validation remains open.** In a WebGPU browser select **Compare with CPU**. It compares the submitted frame with the CPU packet without advancing time. Record the error at the initial angle, after looking down, with Ren in view and after reopening the crossing. Inspect silhouettes and texture seams. The renderer uses floating-point hardware clipping and interpolation, so edge equality needs separate evaluation. No measured GPU image agreement, device-loss recovery on hardware or frame-rate claim is implied by the headless checks.
