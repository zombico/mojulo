### Taiji field study 05 · Fire in the pines

Open `campfire.html`. Pause, toggle Flow paths and change Twist. At zero
twist all three treatments share identical heat and smoke buffers. Depth
controls the recursive component on the right. To rebuild, run
`node control/scripts/webgpu-geocube/bake-campfire.mjs` from the repo root.
This embeds fireKernel, the resolved campfire, firePropParts and the
branch table from taiji-cascade.html. Edit campfire.template.html and
rebake. The standalone file has no network dependencies.

- Left uses the existing campfire kernel with still air. All three columns
  share the same seven flamelets, birth times, flicker and shading.
- Middle displaces the kernel samples with a common rotating current.
- Right uses a path through the baked plant forks with a moving radial
  gate. Flames, smoke and embers take 1, 0.64 and 0.32 of the rotation.
  Sparks share a route because the kernel returns a compacted list.
  The right column combines two changes. Set Depth to zero to see
  the material response alone.
- This is a motion comparison using a common fixed-view renderer. It
  doesn't run the production Three.js fire channel. JavaScript constructs
  the paths and projects heat and smoke. WebGPU shades those grids with
  advected noise. Canvas draws the environment and sparks and handles the
  full effect when WebGPU is unavailable. Use ?canvas or ?still to test.
  The light is a common flicker pass. No combustion solver or wind coupling.
