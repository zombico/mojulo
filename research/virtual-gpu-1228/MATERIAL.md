# Advanced Virtual GPU 06 · Material reconstruction

This optional CPU pass uses Shrine part names and local face coordinates to synthesize wood grain, planks, knots, cargo straps and fasteners, stone joints, metal, glass and water. These are appearance choices. They add no collision geometry. The model approximates surface slopes, roughness and environmental highlights. It uses resident direct shadows independently of the 05 soft-shadow study.

## Call site

```js
import {surfaceMemory} from './world/render/surface-memory.mjs'
const draw=surfaceMemory()
const image=draw(frame,{samples:2,wet:0,revision:1})
```

Keep one drawer per viewer. Use wet between 0 and 1. Pass a different scalar revision on changes to intrinsic materials or identity. Each surface cell is keyed by region, face address, dimensions, inferred material, revision and local coordinates. Cell size is 6 mm except for water at 25 mm. An object can move while keeping its grain. Footprints outside the last frame are discarded. The cache keeps sample sums and counts up to eight. Normals, view, current direct shadow, colour and wet response are evaluated anew. Rain is a uniform wetness control on upward-facing surfaces, not a fluid simulation.

## Replay and interpretation

Run `node research/virtual-gpu-1228/material.mjs` from the repository root on Node 24. An optional existing output directory receives PPMs. Stock uses cpuFrame with a zero-filled field for art comparison. Cold and after use the new shader with two fresh samples per visible cell. After also inherits up to six previously paid samples from one prior frame. Reference spends eight fresh samples. Samples describe subcell variation in intrinsic material properties. This is a convergence check against the same shader.

| Change | Reused cells / total | Fresh evaluations per arm | Pixels outside tolerance, cold → after |
|---|---:|---:|---:|
| Cargo slide | 350506 / 454052 | 908104 | 60574 → 11659 |
| Wetness | 454052 / 454052 | 908104 | 69931 → 0 |
| Turn 12° | 157425 / 445155 | 890310 | 67269 → 40948 |
| Warmer light | 454052 / 454052 | 908104 | 57980 → 0 |
| Revision reset | 0 / 454052 | 908104 | 60574 → 60574 |

A pixel fails if any RGB8 channel differs by over four levels. Wetness and colour matched exactly because every cell completed the same eight-sample sequence. A final refill to eight matched the reference in all five cases. Gas excludes the earlier 2,369,424 evaluations for cargo or 2,724,312 for the other cases, visibility, shading, memory and lookup costs. The Map-based prototype is memory intensive. It has no hardware or frame-rate validation. The camera turn exposes lost coverage, particularly at distance. A subsequent test should compare filtered sampling across pixel footprints during motion.
