### Taiji field study 04 · Branching flow

Open `control/scripts/webgpu-geocube/taiji-cascade.html`. Compare the Pass 03
moving-band vortex with two copies using the same compiled tree. Every
column uses the same tracer seeds, twist, pull (56%), inlet and projection.
The camera is slightly wider than in the previous study.

- **Show axes** cycles through an overlay, axes alone and particle view.
  **Track slice** follows a narrow group from above. Levels zero collapses
  both trees. Shear zero collapses the adaptive tree onto the baseline.
- **Bake** with `node control/scripts/webgpu-geocube/bake-taiji-tree.mjs`.
  This calls expandPlant with a bare, depth-four binary tree. The standalone
  page embeds 31 limb vectors, radii and signed twists in binary heap order.
  It projects lateral offsets into a shared ascending column, assigning
  each generation a fixed height interval. It does not use the plant's
  vertical lengths or Bézier control points for branch paths.
- **Routing** uses four bits of each tracer pair's index to choose a path.
  At each fork, the offset, winding and contraction ramp in smoothly.
  The fixed tree enables all four levels. In the adaptive tree a probe
  based on each fork's lateral direction samples the analytic derivative
  of the radial smoothstep profile in parent coordinates. Each level
  delays its band by 0.1 transits. The smooth activation weight multiplies
  the parent's weight. The display counts weights above 0.05, including
  the root. Lower weights still contribute. This is prescribed activation
  on a fixed topology. No fluid feedback or free vortex generation.
- **Cost** is one path per tracer. JavaScript prepares the two tree tables
  at the current and next times (2 KiB total), then WebGPU or Canvas
  evaluates the paths. A lower displayed count does not skip shader work.
  At defaults 144 evenly spaced phases gave 4–21 fields above threshold.
- **Checks** via `?check` in Chromium with SwiftShader gave 73,728 position
  comparisons across phases 0.2, 0.52 and 0.94 with maximum error under
  0.059 logical pixels. `?canvas` forces the fallback. At phase 0.52 the
  JavaScript zero-level and zero-shear controls matched the corresponding
  baseline positions exactly over all 8,192 seeds.
