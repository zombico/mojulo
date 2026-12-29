# The Door Between Two Lights

1228d1 × Virtual GPU • Aphelion • 29 December 2026

Open Between-Two-Lights.html in a WebGL 2 browser. No server, downloads or external libraries are needed. This standalone scene extends the Aphelion renderer and uses a 13-sample first step from Groundfall 14, with Ren in a procedural pressure suit. The visual setting is a purpose-built bay. The shop, warehouse and laboratory vary its fixtures, palette, light position and spectrum while retaining the aperture, actor and route.

## See it

1. Use **Cycle** for a silent loop. Try the shoulder camera and switch the lamp while looking at the visor and sleeve. Use the floor camera for foot contact and shadow travel.
2. Close the door, then switch between **Linked** and **Selective**. The first method ignores blockers. The second uses the occluders seen by the service lamp. **Room only** confines its direct light to the back room. Reflections can still carry the appearance of that room.
3. Turn the lamp off. Move Ren and the panel. Restore the lamp. The cache should catch up on the first lit draw. Select **Full** to compare with a fresh shadow map. Reset preserves the room.
4. Drag to aim and double-click to recenter. Use L for the lamp, M for movement, C to change camera, H to hide controls and 1–4 for the lighting modes. Click the scene first for keyboard focus. Use the question mark for help.

## What the code does

A real door mesh slides into the jamb. Its shadow caster is a flat seal clipped to the opening. The source position, emission, direct light, visor glint and haze use the same lamp state. A second camera renders planar floor reflections at half width and height. The main surface pass uses depth comparison with eight filtered samples and a short volumetric integration. The final film pass adds depth-based occlusion, glow and grain. Fixed cool fill, room ambient and a limited warm back-room term are approximations. There is no general indirect-light solver.

The scheduler maintains one persistent 1024² depth map for the warm light. It compares the current pose and panel edge with the state last written to that map. The projected swept edge of the door and the old and new actor bounds determine a conservative rectangle. The renderer scissors clear and drawing to that rectangle. A camera move alone reuses the entire map. With the lamp out the cache stops updating. Re-enabling the lamp covers any deferred changes. Changing the setting or comparison mode resets the cache. Opening, pose and lamp state are the only dynamic inputs in this experiment. Edits to a source transform or the static hull require invalidation.

The choices are authored rules. The analysis compares candidate policies on the Aphelion trace, locks the least tile area among policies that pass, and evaluates the same policy on the three other variants. This measures whether a rule transfers within this setup. It does not establish independent invention by new agents, general scene understanding or a hardware speedup.

## Rebuild and verify

Run from this directory with Node 24 and Python 3. The builder takes the body and performance from the shared Groundfall sources.

```sh
bash build.sh
node replay.mjs
```

The builder regenerates 13 original pose samples and embeds the Mojulo notices. New renderer work includes the corridor, fitted suit, light transport, tile schedule, controls and tests.

A fresh browser test requires Playwright for Python with Chromium installed. The supplied harness uses /tmp/chromium when present and otherwise uses Playwright's Chromium. Run in a copy to preserve the original results.

```sh
python3 verify.py
python3 qa.py
node replay.mjs
```

verify.py checks controls, collision clearance and a conservative upper bound on dirty area across 49 pose samples. qa.py rerenders the trace and replaces bay0.json through bay3.json. replay.mjs uses the included investigation API and rejects a changed measurement. Exact pixel counts can vary by browser and backend. Review differences before using `node replay.mjs --record` to create a new record.

## Reading the measurements

Each JSON file stores the sequence, all 100 observations and paired interventions. Each row has a mode, event, duration in milliseconds, scheduling statistics, tile rectangle, actor bounds and per-surface differences against a full redraw. The rectangle uses exclusive upper edges. The index order in parts is background, suit and equipment, sleeve, corridor floor, other foreground surfaces, door, symbolic marker, room and jamb surfaces, room floor, primary warm fixture. The receiver score pools indices 1 through 4. A full-map refresh uses the same depth resolution, geometric approximation and shading as the other methods.

Mode 4 is an audit-only control. It refreshes rows 0–5, 6–11 and 12–15 in rotation while lit. It respects the same 96-tile ceiling as selective repair. Both charge the initial 256-tile build separately. Mode 3 refreshes the entire map on every draw, including dark controls. The two simple treatments have no shadow-map work. Camera passes, materials, light slots, geometry and exposure are shared. The room-only control is a reconstruction of local lighting for this bay.

The test reads the main RGB target before the film pass, after the reflection contribution, at 352 × 198. It compares like-tagged pixels and verifies complete tag coverage. An eight-level error means at least one eight-bit channel differed by eight or more. This reporting cutoff has no perceptual calibration. Each view counts again when repeated. Movie frames and captures are rendered separately at 864 × 486. Measurements refer to the controlled 20-state trace, not every frame of the film.
