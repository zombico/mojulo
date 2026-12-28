# Digital Sand 03 · What survives contact?

**A shared observation is evidence about a world. Keep the state that determines the next change even when two observations are identical.** Share an answer only where its dependencies agree. Let each observer decide what the evidence supports.

This is an opt-in World Tree and Virtual GPU experiment. It adds no rendering defaults, package exports, migrations or changes to saved games. Its isolated SQLite file contains material patches, ordered events, derived states, requests and render addresses.

## Contract

Import materialState, observationKey and witnessBatch from world/render/material-witness.mjs. The caller owns patch identity, material revision, history, lighting, pose and recipe version. Keep the current simulation in the world. Feed its projection to a renderer. The observer's role may select a question but does not grant a separate version of the soil.

1. Resolve patch-local events through a requested tick. Equal-tick events keep input order. The response has separate surface water, absorbed water, current deformation and retained impression.
2. For this renderer the visible depth is the larger of the current deformation and retained impression. A picture can omit hidden retained depth because the renderer consumes only visible depth and the two water values. A future release cannot omit it. A different shader must declare all its own dependencies. Change the camera token with the pose, projection, lighting or sample plan, and the recipe revision with all relevant rendering or geometry changes.
3. A batch spends one unit on each new immutable synchronous observation, zero on hits, and returns deferred if a new question cannot be paid for. Failed producers do not consume a slot. Scope the batch to a bounded lifetime. This is a request-count experiment. It does not measure GPU time, token cost or electrical energy.
4. Do not infer a traversal guarantee, cause, or uniquely identified past from colour or relief. A painter can use the highlights. A traveller still lacks friction and strength. A tracker seeing no impression cannot exclude contact.

## Reproduction

From the repository root, on Linux with Node 24, Bash, G++ with OpenMP, Cairo 2, DejaVu Sans and libwebp.so.7, use a fresh output directory.

    bash research/virtual-gpu-1228/sand/run.sh sand-output

Add movie as the second argument to also make the silent comparison video with FFmpeg and libx264. The native rasterizer uses 756 terrain rows, a 640 by 480 viewport per side and precomputed height fields. Both sides share the same moving camera. A stationary before-state is compared with the material's response. The press itself is omitted to expose deformation. The two nominal distances are 20 cm and 4.6 cm. Intermediate video frames interpolate states. The inspector cross-compares four event orders and omissions. Commands create outputs only inside the new folder.

To test just the JS contract and SQLite replay, run node /absolute/path/to/model.mjs inside a new empty directory. The example recipe numbers are in model.mjs. Its six prototype responses are chosen test fixtures. No empirical material constants, contact mechanics, absorption rates or friction values were measured.

## Evidence and interpretation

The demonstration uses 6 materials × 4 histories × 6 moments × 2 lenses. The four histories are rain before pressure, rain omitted, press omitted, and pressure before rain. The load is deliberately below the modeled yield point for cedar, slate and copper. Cloth is elastic. Sand and clay have different moisture-dependent residual responses. These are authored assumptions. The test verifies their consequences across event ordering, rendering and reuse.

In the recorded run, all 12 comparisons under load were identical between rain-first and pressure-first. After release, both views diverged for each of sand and clay. At the end the cloth and all three rigid surfaces matched their original dry images. The granular and clay impressions persisted. This is a constructive counterexample to using current pixels alone as the state of a simulation.

The 288 image requests yielded 156 complete observation keys, with 132 repeats and no conflicting WebP files at a shared key. The key intentionally keeps moment identity. Only 72 distinct encoded files remained under offline byte comparison, which cannot authorize merging world states. audit.mjs performs a full independent render comparison before replaying the cache on the recorded image IDs. The 132 repeats are a potential reuse count, not work skipped during this validation. Encoded comparisons can hide small raw differences.

The six-per-role request lists were transcribed from Digital Sand 02. They are replayed as abstract query slots, including the original lenses, not newly commissioned agents or newly rendered pictures at those distances. The replay costs 12 distinct slots per patch, 72 for 108 requests across six separate patch IDs. Actual rendered views are audited separately. No shared runtime branch needs to adopt the authored coefficients.
