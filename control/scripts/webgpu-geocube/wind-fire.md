### Taiji 06 · A gust through the pines

Open wind-fire.html. The scene compares three exposures to a gust with
the same Taiji settings, fuel, camera and clock. The first panel stays
calm. The second applies wind to fire, smoke and embers. The third also
moves near grass, pine boughs and loose leaves. The distant trees stay
still. Smoke and sparks can remain displaced after the meter returns to
zero. The meter shows absolute horizontal speed along the gust axis one
metre above the fire. The arrow sets the direction.

**Replay gust** restarts the clock and debris. Reversing the wind replays
the sequence in the other direction. The gust slider re-evaluates the
current phase in the first six-second cycle. Use ?canvas for the software
path and ?still to start paused.

#### How it works

- windField from vegetation/wind.js supplies the common air sample.
  A repeating six-second envelope crosses the clearing at 2.1 m/s.
  The field's reference speed is 5 m/s. It varies with time and height.
- fireKernel from fire/fire.js samples this air with phi = 0.27. Add
  its displacement relative to still air to the still Taiji trajectory.
  This keeps circulation local while gusts transport the plume. Surviving
  sparks are paired by lifetime factor for this single source. Wind adds
  extra sparks that follow the original fire kernel directly.
- debrisKernel from vegetation/wind.js steps 106 leaves at 60 Hz. Ground
  contact uses the flat ground plane. The study has no collision model
  for logs, rocks or flames. The foreground plants are drawn projections
  with three delayed samples for lag and rebound. Movement is prescribed.
- The CPU evaluates wind, fire, plant motion, debris and density grids.
  WebGPU shades the fire and smoke, with Canvas fallback. This study
  keeps the shared renderer and three-panel layout of Pass 05.
- Run node control/scripts/webgpu-geocube/bake-wind-fire.mjs after edits
  to wind-fire.template.html. Rebuild campfire.html first if its kernel
  or the embedded Taiji tree has changed.

#### Checks

Canvas comparisons at 0, 1.3, 2.3, 2.8, 4 and 5.4 seconds found equal
heat and smoke buffers between the windy panels. With zero gust, all
three matched at 2.3 seconds. At the default gust, 61 of 106 leaves were
above 1 cm at 2.3 seconds and 94 at 2.8 seconds, including offscreen
leaves. Reversing changed the sign of the horizontal wind. Chromium
with SwiftShader also rendered the WebGPU path.
