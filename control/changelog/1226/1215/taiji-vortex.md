### Taiji field study 03 · Vortex formation

Open `control/scripts/webgpu-geocube/taiji-vortex.html`. Canvas starts immediately
and WebGPU takes over if available. Use **Track a slice** for the overhead
view. Pause and vary Pull to isolate contraction. Set Shear to zero and
the middle and right flows agree. Signed Twist reverses the winding while
leaving the travelling offset unchanged.

The three columns share paired inlets, a six-second transit, axial speed
and the same 56% default reduction in radius. In order from left to right

1. Scale by 1 − pull × age and apply steady differential rotation.
2. Add a travelling centre offset and reciprocal transverse stretches.
3. Move the shear band sinusoidally between inlet radii 0.181 and 0.389.
   The band contracts and deforms in the same coordinates as the tracers.

Angular displacement integrates a tracer's speed history in 12 midpoint
samples. Streaks use a forward difference of 0.002 transits. Tracked
slices cover the central 94% of a transit. This kinematic field compresses
volume. It has no pressure, viscosity or particle feedback.

With the default settings, Chromium and SwiftShader passed the `?check`
readback at phase 0.2 for all 24,576 particles. The largest position
difference from the JavaScript implementation was 0.048 logical pixels.
A separate comparison of 12 and 240 midpoint samples in JavaScript used
the 4,096 moving-band seeds at phases 0, 0.2, 0.4, 0.6 and 0.8. At 204
logical pixels per unit, transverse errors averaged 0.066 pixels and
peaked at 0.429 pixels. These numbers apply to the default parameters.
Use `?canvas` for the 12,288-particle fallback.
