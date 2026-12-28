# Warlords of Mars · The Survey on WebGPU

**The pilot can change how the game is drawn while the mortar is in flight. The Rhino cannot take back its shot.** That is the closing test for 1228b.

## Pilot it

From the checkout or the source directory in the handoff, use Node 24.

```sh
node research/1228b/studio.mjs new ../asteroid
node research/harvest-01/studio.mjs new ../harbour
```

Open The-Survey.html in the asteroid project's rev-0001 directory. The renderer appears in the lower left of the title screen. The page attempts WebGPU and selects WebGL 2 if an adapter or pipeline cannot be initialized. Use `?webgpu` to require the native path or `?gl` to force the original. Open locally in a browser with the corresponding support. For browsers with local page restrictions, serve the containing directory on localhost.

- **Compare lighting** holds the shot while 1–4 change the sun. Use the arrows for another angle. Copper Rim is the opening look.
- **Inspect Rock Hydra** lets you scrub the brace and firing cycle. Watch the vents, sensor and barrel.
- **Pilot the mission** with WASD, Shift to boost and Space to fire. Stop on the marker to scan. V changes the camera and L changes the light. Watch the centre gauge as you cross the ridge. The notch marks the restart requirement after running dry.
- Pause with Escape. **Save visit** puts the current pilot, rules and clock inside a new offline page. Reopen it and resume. To try a different renderer, add the appropriate query to that downloaded page before resuming. The local camera preference can change.

In Low-Water.html select **Set course**. The boat grounds at low tide. A different sun leaves the route blocked. Raising the tide to 1.30 m or choosing an open gap changes the passage. Watch the mail crane reach the deck. The crane follows the boat and has no authority over delivery.

## Where the work belongs

| Shared calculation | Warlords | Low Water |
| --- | --- | --- |
| Planar movement | Limit the diagonal stick input before acceleration | Advance to the next waypoint without overshooting |
| Two rigid links | Bend the knee and preserve segment lengths through recoil | Reach a moving mail deck from a fixed wharf |
| Camera framing | Place the eye and project a perspective view | Fit an orthographic chart in portrait or landscape |
| Resource margin | Rearm only above the generator threshold and show recovery time | Permit a crossing at zero or positive keel clearance |

These four functions live in [the level tools](../../world/level/motion.mjs). They join the earlier terrain, sun, detail budget, Visit, page assembly and project history. Both projects opt into the pieces they use. The route, controls, cockpit, frame proportions, colours, music, water and delivery condition stay with their creators.

The two closing pages each contain 14,096 bytes of shared first-party browser code. The Survey's share is 6.77% of 208,095 bytes and Low Water's is 43.87% of 32,130 bytes. The Survey carries two rendering paths. The fraction fell a little even as the amount shared grew. This count includes shader source and integration code, excludes data, assets, Three.js, markup, styles and Node-side builders, and measures no development effort.

## What actually runs

The [native adapter](src/webgpu.js) reads the same visible Three.js objects, clipping planes, draw ranges, physical lights and model transforms as the fallback. Three.js supplies geometry and matrix operations. The adapter submits indexed and non-indexed WebGPU draws with [WGSL materials](src/orbit.wgsl). The frame uses the fixed relief shadows, moving frame silhouettes, contact, decals, emissive signals, transparent effects and a separate near cockpit pass. An intermediate 16-bit floating-point image retains bright energy for a [two-scale glow and edge filter](src/resolve.wgsl). The canvas HUD goes on last.

The Virtual GPU decides **what detail deserves work**. WebGPU draws the selected objects. The same detail budget and the same simulation also run under WebGL 2. Shaders and the object adapter stay in this study until a second scene establishes which parts travel. The authoring project and Visit format remain unchanged.

## Replay

The portable package includes both builders, the original pilot inputs and focused tests. The complete repository also supports `node docs/4.0/check.mjs --1228b`.

```sh
node world/level/motion.test.mjs
node research/1228b/verify.mjs
node research/1228b/footing-check.mjs
node research/harvest-01/verify.mjs
node research/1228b/check-handoff.mjs
```

For the browser checks install Python Playwright and set CHROMIUM to a compatible browser. For an explicit software run set USE_SWIFTSHADER=1 with the matching SwiftShader Vulkan libraries. Run one browser test at a time on memory-constrained hosts.

```sh
SURVEY_BACKENDS=webgpu,gl,webgpu python3 research/1228b/browser.py
SURVEY_BACKENDS=gl,webgpu,gl python3 research/1228b/browser.py
python3 research/harvest-01/browser.py
python3 research/1228b/gpu-handoff.py
```

The [browser pilot check](gpu-handoff.py) opens six unmodified pages in verification mode. It feeds the recorded controls, compares the 60 Hz movement, damage and lockout events, warning and impact ticks, and final resources against the [original pilot protocol](star-platinum-01/world.mjs). It samples a native frame inside each fight, alternating between chase and cockpit, checks that drawing leaves the Visit intact and waits for GPU work to finish. Positions allow a numeric tolerance below 10⁻⁹. The input set comes from the earlier study. Hardware frame rates and new human playtests remain open.

Generate the 16-second reel from the first build with `python3 research/1228b/webgpu-reel.py ../asteroid/rev-0001/The-Survey.html frames`. Capture uses the director and the 60 Hz pilot in [the boost sequence](boost-reel.js), with WebGPU required. The 24 fps output is an offline recording. For the audio use `python3 research/1228b/footfall-mix.py mix.m4a webgpu` with NumPy and FFmpeg. The mix uses the project's own score and effects.

## Closing result · 28 December 2026

The control was the unmodified 1228b mission at 95ffb6f181ea65cb13f157b46cf8526c76f55cfa. [Compare the controllers](compare-missions.mjs) with `node research/1228b/compare-missions.mjs /path/to/old-checkout`. The six openings and all 72 encounter traces matched the old version. The separate browser test recorded a maximum numeric difference of zero over 58,425 encounter steps. This was one rendered sample per replay plus the full simulation trace. It was not 58,425 rendered frames.

| Rhino armour | Detail budgets tested | Cleared at each budget | Ready at each budget |
| --- | --- | --- | --- |
| 65 | 0, 26, 72 | 12 of 12 | 9 of 12 |
| 67 | 0, 26, 72 | 2 of 12 | 1 of 12 |

Ready means clear within 756 steps, full hull, within 6 metres of the scan point, at least 90% boost remaining, at most 30% heat and no cutter lockout. These are 12 previously recorded inputs replayed six ways. A small change in armour invalidated most of the approaches. It says nothing about how many new players would win. Only the live mission responds to this rule. The directed film is authored separately.

- Both WebGPU → WebGL 2 → WebGPU and the reverse path resumed a drone round, then a mortar, and reached victory. Each download moved to a separate offline browser process.
- The WebGL 2 fallback matched the previous Harvest 01 page at 24 sampled 800 × 450 frames. Native WebGPU is deliberately graded differently.
- Chromium used SwiftShader. The 384-frame recording included 102 cockpit passes. The render log contains no WebGPU validation faults. The measured result concerns compatibility and visible output on a software adapter.
- The integrated Node 24 check passed including the seven Star Platinum studies. The public Mojulo 3.3.0 runtime remains separate. No npm publication, branch push, release tag or hardware performance claim is included.
