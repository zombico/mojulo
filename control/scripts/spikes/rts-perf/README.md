# The battle load lab

How much an RTS fight costs to draw and to simulate, by unit count, drawing mode and triangle budget. Test shapes at
each budget (infantry, light vehicle, heavy, flyer, showpiece, building) fight a running battle on a rust plain: they
walk at each other, fire tracers, take hits, fall and come back at their base, so the field stays full.

- `index.html` the lab: open it beside the vendored three.js (`public/vendor/three/three.module.min.js` and
  `three.core.min.js`, the game's own build) on any machine, or as the published artifact. Its rail switches the units
  a side, the drawing (`today`: a mesh and a material a part and two sprites a health bar, the RTS page's way;
  `instanced`: one draw a kind a side), the triangle budget, the bars, the shots, the nearest-foe search and the
  resolution; its meter reads fps, the 1% low, CPU a frame, draw calls, triangles and the sim step. Its Benchmark runs
  both drawings at 25, 50, 100 and 150 a side. `window.__lab` drives it (apply, measure, budgets).
- The units WALK: each vertex carries its joints (a hip or an axle, a knee under it) and whether it rises with the
  step; each unit hands the GPU its gait (phase, how much it moves, its own offset), so legs, knees, arms, wheels and a
  flyer's hover turn in the vertex shader and the army stays one draw a kind a side. Infantry and a two-legged assault
  mech walk on hip and knee, a quad walker steps in diagonal pairs, a buggy's wheels turn with the ground covered. The
  Parade scene walks one of each past a low side camera; Animation still or walking measures what it costs (nothing
  measurable). Instanced units off screen are not drawn; the Benchmark looks at the whole map, every unit on screen.
- `bench.mjs` the same, headless (`--strip out.png --frames 6` takes the parade frame by frame): `node scripts/spikes/rts-perf/bench.mjs [--tier proposed] [--n 25,50,100,150]
  [--modes today,instanced] [--ms 3000] [--set '{"bars":"all"}'] [--shot out.png --shotset '{"cam":"battle"}']`.
  Headless Chromium draws in software: its draw calls, triangles, CPU and sim times are exact, its frame rate is not a
  GPU's.

What it found and the budget it argues for: the RTS rail's plan (the runtime budget).
