# 1228d × Coalescence 03 × A second light

A blossom can illuminate the pond without changing which flowers open. The Virtual PCB supplies the east planting and the time each flower wakes. The Virtual GPU decides where the observer needs a new water height and how much reflected light can fit in the remaining sample budget.

## See it

Run from the repository root on Node 24.

```sh
node research/1228d/moonseed/build.mjs ./moonseed-view --gpu
node research/1228d/coalescence-03/verify.mjs
node docs/4.0/check.mjs --1228d
```

Open **Moonseed-A-Second-Light.html** offline. Drag the divider across the blue flower at 3.85 seconds. Seek to the first ripple, then watch the blue relay carry light into the eastern cluster. **Check reuse alone** disables the new light and the flower atlas. The divider should reveal no change. Both sides use the same world, planting, 1440 × 890 camera, exposure time, 18 flower detail pages and original wave law. Both use the Coalescence 02 decision, so the comparison isolates depiction. The default Moonseed and PCB exhibits remain available.

## What wakes

1. **Before** asks for a height at all 241 × 91 grid points once the stone strikes. Still water before 0.36 s costs zero on both sides. This four-second take has overlapping waves from the strike to the end.
2. **Reuse** stores distances from each emitter to grid points in reach, keyed by position and reach, capped at 20 stencils. At each exposure it reevaluates arrival and decay for the current speed and clock. It sums only live contributions in source order, then rounds once to Float32. Overlapping waves share a height request. No previous frame supplies a height. The full base image is still copied and the displacement pass still visits each grid strip.
3. **After** lets [surfaceBudget](../../../world/render/surface-budget.mjs) assign spare groups of 64 requests to reflected petals and moving crests. Each glint sample reads the live wave. Illumination follows the flowers and fades at a wave's limit. Settled corollas and radial lights use local canvas tiles. Position, rocking, opening petals, pollen and occlusion remain live. Tile resampling can change edge pixels. The light is stylized, with no physical transport solver.

## Observed budget

One unit is one water height requested by the refraction or added lighting pass. This leaves out common flower motion queries, stencil construction and traversal, scene setup, copying, compositing, painting, memory and display. Unused units expire each frame. The comparison viewer draws both versions.

| Water height requests | Full bloom at 3.85 s | 81 exposures from 0 through 4 s |
|---|---:|---:|
| Original | 21,931 | 1,600,963 |
| Selective wave field | 9,018 | 410,952 |
| Petal reflections | 3,328 | 117,248 |
| Crest light | 1,536 | 112,640 |
| **Total after** | **13,882** | **640,840** |
| Unused relative to original | 8,049 | 960,123 |

The wave field freed 74.3% of the original requests. Light used 229,888 of them. The final pass used 60.0% fewer requests across the take. The fixture compares every grid height against the inherited dense sampler at 50 ms intervals and counts the actual extra calls. It changes speed, reach and planting, rewinds, evicts cached distances and checks a 63-source flood. Saturation gives every request to the waves and none to light.

## Cost outside the meter

Optional with Python Playwright and Chromium installed, set BROWSER to a Chromium executable if needed.

```sh
python research/1228d/coalescence-03/browser.py
```

The probe uses the generated module directly. It alternates draw order at 40 times from 0 to 3.9 s by 0.1 s, restarting Chromium every ten pairs. It times a draw and forced readback without startup or UI, then tests reuse separately. Three completed software Canvas runs in headless Chromium 158 gave the following paired totals.

| Run | Original ms | After ms |
|---|---:|---:|
| 1 | 1,242.8 | 1,164.7 |
| 2 | 1,234.8 | 1,285.1 |
| 3 | 1,278.6 | 1,236.5 |

The 120 pairs averaged 31.3 and 30.7 ms respectively. The after version took longer in 64 pairs and averaged 40.5 vs 39.8 ms in the last second. Every reuse frame matched the original pixels and all three policies agreed on the planting, arrivals and count. The last ten-frame batch retained about 4.58 MB of atlas pixels and 0.30 MB of distance arrays, excluding browser overhead. Some browser launches terminated under host resource pressure. Only completed runs are reported.

The result supports more visible response under a fixed water allowance. A general speedup, equal total compute and hardware WebGPU performance remain unproven. This integration stays in the research pond. The next useful constraint is a measured frame deadline during dense overlap, when light should be willing to rest again.
