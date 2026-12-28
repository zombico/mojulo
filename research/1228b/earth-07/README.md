# Earth 07   /   Footfall

A composition experiment adapted from the metre-coordinate noise, soil relief, tread profile and front-to-back terrain projection of Digital Sand 01. The six locations revisit Earth 06 terrain types as newly authored 4.2 m square neighbourhoods. They do not share the atlas coordinates of Earth 06. No World Tree writes, SATI scheduling or fixed-cost comparison are involved.

## Films

Earth-07-Footfall.mp4 shows the composed treatment. Earth-07-Comparison.mp4 pairs an independently rendered control at left with the treatment at right. Each shot is five seconds at 30 fps. The shot order is fjord, canyon, dune, island, floodplain and caldera.

The control distributes objects more evenly, uses a colour-only sole mark and keeps the camera nearly centred. The treatment makes path clearance a common cause of boulder placement and plant density, groups loose stones, depresses soft soil under the sole, varies tread contact and moisture, and applies different camera offsets and angles to each patch. Both shots use the same terrain seeds, foot centres, sole scale, distance progression and timing. This is a bundled visual comparison, so the difference cannot be attributed to just one variable.

## Scale

The nominal footprint length is 28.8 cm with a 2.7 cm tread repeat. The step advances approximately 64 cm along the longitudinal axis. Lateral offset alternates around a curving path. Seven centres are generated per patch, some beyond the frame. The camera moves from a nominal 2.65 m to 0.76 m slant range. The film shows a trail that already exists.

scale.csv reads the centre step before and after pressure, before litter, shoreline clipping or lighting. The 2,688 square grid has a 1.5625 mm pitch. Peak depression and lip height are measured from the generated surface. Areas count changes beyond 0.1 mm or 0.01 wetness units. The substrate response coefficients, plant sizes and lighting are artistic choices. These are model measurements, not calibrated soil mechanics. The same recognizable tread can still read as repetitive. Shallow water is static, the camera uses an approximate depth projection, and edge softness is an image-space lens effect.

## Rebuild

Use Linux, GCC with OpenMP, FFmpeg with libx264, drawtext and DejaVu fonts. Run bash shoot.sh, bash compare.sh and bash measure.sh from this directory. Each film uses 900 frames. No external texture assets are needed.
