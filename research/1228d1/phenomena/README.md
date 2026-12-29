# 1228d1 × Phenomena · The Inheritance of Motion

A phenomenon is a succession of relationships whose consequences become the conditions for its next manifestation.

In the flooded Foundry, each moving point hands its position and part of its velocity to a fragment. The fragment hands its arrival time, velocity and world position to a receiving surface. Stone returns short sparks, metal sprays faster splinters, and water answers with droplets and expanding rings. The same moving points illuminate the room. The test of the principle is whether an edit upstream changes a consequence downstream while unrelated facts stay fixed.

## Try the study

Open the built HTML in a WebGL 2 browser. It runs offline. Select **Carry study**, then **Before release**. Switch between zero and full carry. The held form stays put. At **Mid-flight** follow the mint guide. At **Landing**, the same fragment reaches a different surface. The counters report predicted final totals over the cast, including fragments still in flight.

| Sundial, seed 31 | Water | Stone | Metal | Fragment 280 |
|---|---:|---:|---:|---|
| Zero carry | 248 | 72 | 0 | Stone at 4.127 s |
| Full carry | 318 | 2 | 0 | Water at 4.144 s |

The clock, paths, spin, wind, release impulse and gravity stay fixed. A rotating point has tangential velocity. At release, removing that velocity lets more fragments fall close to the base. Carry changes the first surface reached, which can change time of arrival too.

Choose **Back** and **Compose**. Mix the four path sets, four motions, four materials and four releases. Firebird, Glass lotus, Sundial and Orchard are starting points. Undertow supplies a fifth, independently authored set of cubic paths and motion values through the same JSON contract. Its generator is in current.mjs. The renderer has no cast identifiers. Selecting another path replaces the custom one. Reset cast restores the original.

Use **Trace** to see a predicted flight. The panel's Release and Contact buttons follow the chosen sample. The main timeline marks the start of the release window, first contact and final contact. **Hide source** preserves spill light and surface responses. Mono tests readability without hue. Drag to orbit, scroll to zoom and double-click to restore the gallery. Space toggles playback. The comma and period keys step by 1/60 second. I recalls the key pose, H toggles controls and Escape clears the trace. Keep focus on the scene for shortcuts.

## Build and verify

Use Node 24 from the repository or extracted source root. No dependency install is needed for the viewer or motion checks.

```sh
node research/1228d1/phenomena/build.mjs Inheritance-of-Motion.html
node research/1228d1/phenomena/check.mjs comparison.json
```

The complete repository also runs this study through `node docs/4.0/check.mjs --1228d1`. In a standalone extract, use the focused commands above. Regenerate Undertow with `node research/1228d1/phenomena/current.mjs`.

For the optional browser checks, change into research/1228d1/phenomena and run `node build.mjs` followed by `python3 browser.py` with Playwright and Chromium installed. The scripts use a local /tmp/chromium when available. The optional plate.py and film.py use ImageMagick and FFmpeg respectively. The film samples 420 frames from five camera moves. It compresses time for viewing. The viewer is the reference for timing.

## Authoring contract

A version 1 recipe is data. Start with Undertow.json or use **Save JSON** and edit the result. The file contains title, seed, samples per path, cubic path records, motion, material and release. The validator in motion.mjs gives all numeric ranges. Each path has four control points in metres, lag and weight. Z is up. Seeded identity is the path index plus sample index. Preserve both when comparing across edits.

- **Form and phrasing**. Lag and sample fraction schedule births. Rise controls opening. Wave and spin continue through the hold. Release order runs from tip-first at −1 to root-first at +1. Delay spreads the handoffs.
- **Inheritance**. At release the outgoing velocity is the directed impulse plus wind plus carry times the instantaneous parent velocity. Carry ranges from zero to one. Wind is a one-time X velocity in m/s. Gravity acts in negative Z. The flight is sampled analytically at any clock time.
- **Material**. Inner and outer colours, width, aspect and glow describe the moving body. Retention and splinter count govern the response. These values leave trajectories unchanged.
- **Receiving surfaces**. The first descending intersection of a trajectory with a horizontal receiving disc selects the response. The 3D spindles write depth and normals. Filaments, impact rings, rain and spark trails are additive strokes or camera-facing points placed in world space.

## What the Virtual GPU retains

| Change | Retain | Recompute |
|---|---|---|
| Material only | Path samples and all flights | Appearance, energy and response lifetime |
| Spin, hold, gust, carry or receiver | Sample identities, centres, tangents and birth times | Launch kinematics and contacts |
| Paths, samples, seed or rise | Static Foundry | Samples and dependent motion |
| Time at a fixed view | Static geometry buffers of both views | Instances, dynamic depth, illumination, water and final image |
| Orbit at a frozen time | Instance uploads | Both camera buffers and lighting |

The motion functions run on the CPU. WebGL 2 draws instanced geometry and relights two views using eight groups of moving emitters. A half-resolution reflected view supplies the wet basin. The renderer reuses the existing effects library's GLSL noise and the Foundry's surface work. It uses floating-point colour when available. This study runs separately from the published CLI and the native WebGPU backend.

## Evidence and limits

check.mjs exercises all 256 combinations and Undertow. It compares 205,120 member contacts against a separate bisection solver on the same receiving planes, checks state continuity and tests selective reuse. It also uses the 1228d1 science investigation format to replay the two carry conditions and reject altered evidence. Combinations reuse paths and trajectories, so these are repeated model checks. Browser comparisons sample 11 states with and without forced rebuilding under Chromium software rendering. They check cache correctness, with no inference about device frame rate.

The model is deliberately bounded. Vertical faces, the crystal, the astrolabe, moving obstacles, drag, fluid displacement and secondary collisions are excluded. Stepped discs approximate the visible plinth. Surface responses use short ballistic arcs and expanding strokes. Grouped lighting approximates many small emitters. A new effect expressible through these paths and handoffs needs only data. A new physical interaction, such as a ribbon catching on the moving ring, would require a new receiver or motion rule.

The next useful test is to move a receiving surface between release and contact and invalidate only the flights that could reach it.
