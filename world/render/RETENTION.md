# Phase 24F · Persistent manifestation identity

[Phase 24E](../../research/rendering-24e/README.md) demonstrated why a recipe digest and a lens cannot validate an image. The current renderer follows the contents of the placed scene. A frame is disposable. A role belongs to the saved world.

## Try it

In Studio choose **Harbour · Benevolent Shrine**. Set Cargo to **Unloading on the pier** in the constitution editor and apply. Open **Frame changes** under the native view. Learn signals, move north, reach for the crate, slide it east and walk to Tower. The slide holds the grip lens. Turning the camera asks for a full CPU view.

A normal solo slide identifies `harbour-v1/cargo`, a change of pose, the actor, turn and direction. The diagnostic shows actual CPU pixel reuse or WebGPU transfer sizes. These units measure different work.

## Identity and authority

- [Shrine](../shrine.mjs) assigns roles at construction. A station window is identified by its side. A post is identified by its side and dyadic position along the span. The cargo slot survives a slide and unrelated insertions. The five local sides of each block have distinct surface addresses. A role represents a structural slot, not a globally unique physical object.
- Names are local to the save and region. Their durable source is the existing harbour-v1 declaration. They can be regenerated after a process restart, standalone play or import. No new checkpoint fields, migration or duplicate geometry store are needed. Keep the v1 naming rules stable. Unnamed legacy blocks use a conservative snapshot digest and index. Editing a legacy recipe can replace those identities.
- The existing motion ledger is authoritative. Only successful slides matching the active recipe digest supply movement evidence. The reference for a crate's current pose is still [placedBlocks](../spatial.mjs). Stable identity does not transfer a historical displacement to a newly authored layout. Temporary helpers have their own display identities.
- [Earth](../earth.mjs) and the operator's eyes route expose the current placed blocks. The [projector](../../research/rendering-24a/harbour.mjs) retains normalized geometry, reuses solved lighting when its dependencies stay fixed, and emits detached face and part records. A **pose** is translation and rotation. Shape, material, shaded output, camera, background and topology have separate checks.
- The identity describes what to compare. It never proves that old pixels remain valid. Neither renderer writes to the world, advances time or spends an inhabitant's gas.

## Reuse contract

Call `createProjection()` once per world. Its frame.changes reports the transition since the previous projection. A display may skip a projected frame, so `retainedCPU().draw(frame, materials)` compares its own last applied packet. Use one instance per viewer. Call `invalidate(reason)` on a scope or external dependency change. A lost WebGPU device falls back to a cold CPU view.

[Changes](changes.mjs) checks actual face order, geometry and colour. If the lens and layout remain compatible, it projects the **old and new** corners of changed faces and unions their guarded bounds. [CPU rasterization](../eyes.mjs) clears damaged pixels and repeats depth tests there against every candidate face, including previously hidden surfaces. Unchanged samples retain their exact bytes. A new camera, region, presentation scope, target size, background, near-plane ambiguity, missing identity, reordered faces, helper insertion or removal, or material field change can require a full image. Comparison uses the actual applied material bytes.

The [WebGPU backend](webgpu.mjs) compares packed buffer words and texture bytes. It coalesces adjacent changed quads into one write and sends the lens only when changed. It still packs the scene and submits the full depth and colour pass. The CPU still checks dependencies, copies the result and presents a full canvas when any sample changes. Studio's separate SVG fallback remains a full render. There is no end-to-end speed claim.

The exact damage rule applies to the present opaque, locally shaded pass. A future shadow, reflection, transparency or postprocessing pass needs its own dependencies or an explicit full invalidation. Do not generalize these bounds to indirect light.

## Evidence

| Test at 1200 × 620 | Redrawn | Reused |
|---|---:|---:|
| Cold frame or changed camera | 744,000 | 0 |
| Identical frame on a warm display | 0 | 744,000 |
| Crate slide at the 24E fixed −24° pitch | 328,785 | 415,215 |
| Same slide at the player's −28° grip pitch | 356,454 | 387,546 |

The 24E experiment refreshed one parity everywhere even outside the changed area. This renderer keeps every verified unaffected pixel. The WebGPU protocol test records a 1,080-byte change (five faces × six vertices × 36 bytes) and checks the updated buffer against a cold pack. The test double does not execute WGSL.

From a Node 24 checkout run

```sh
node --import ./research/rendering-24a/guard.mjs world/render/retention.test.mjs
node world/render/test.mjs
node world/viewport.test.mjs
node world/shrine.test.mjs
node world/verify.mjs
```

Pass a baked field24576.bin to the retention test for the original Stillwater field. The integration tests use the baked browser bundle. Check a real adapter separately with **Compare with CPU** before making device-specific quality or performance claims.
