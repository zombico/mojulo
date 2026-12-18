### Research · Taiji as a steady velocity field

Open `control/scripts/webgpu-geocube/taiji-field.html` in a WebGPU browser.
Use **View** to look down the axis at 90 degrees. Set **Turns** to zero
to collapse the three studies onto the same motion. Pause freezes time
while leaving both controls live.

- The straight capsule case follows the signed turns convention in
  `control/lib/graph/polygonizer/taiji.js`. Two coloured inlet clouds
  represent the opposing strands. All columns reuse the same 8,192 seeds.
  White bands mark travelling cohorts of particles.
- For unit axis n, length L, signed turns k and transit time T, the velocity
  at offset p from the axis is (L n + 2π k n × p) / T. The WGSL functions
  use one transit as the time unit. The demo sets T to six seconds.
  The compute pass evaluates the exact trajectories and local tangents.
  Tracers respawn at the inlet. There is no history buffer or numerical
  integration. The render pass draws a short streak along each tangent.
- Append `?check` to read back the compute buffer at two viewing angles.
  Check the signs of rotation, equal axial velocity, finite data and
  preserved radius across columns within 0.1 logical pixels. Chromium
  with SwiftShader passed all 24,576 samples on the default settings.
- Scope is a standalone experiment. No change to the compiler, sand
  seating or export. Angular speed is constant across radii. The shape
  comes from inlet placement and steady flow. No turbulent instability
  or fluid solver is involved.
