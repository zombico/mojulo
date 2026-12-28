# Advanced Virtual GPU 05 · Virtual illumination

This opt-in CPU study adds soft direct shadows to Shrine. The existing renderer already remembers projected hard shadows. Here the additional record is how often a small surface patch saw a broad directional emitter. It never stores the colour of an earlier image.

## Use

```js
import {softLight} from './world/render/soft-light.mjs'
const draw=softLight({step:.04,radius:.19})
const image=draw(frame,materials,{rays:2})
```

Keep one instance per viewer. The output uses resident RGB scanlines. This study expects opaque upright Shrine boxes with five faces, stable part and surface identifiers, current fill and ambient colours, and a sun above the horizon. Radius is in horizontal slope units. The deliberately broad source makes shadow softness visible. A direction override changes visibility only. Supply current material colours for a fully relit scene.

The renderer uses the current raster winners. It quantizes each sun-facing surface to four-centimetre cells and tests the cell centre. A deterministic disk sequence estimates the fraction of blocked rays. Each ray intersects oriented slabs fitted to the resident boxes. The renderer mixes direct and ambient RGB with that fraction, then applies current material shading. The 64-ray reference shares the same grid, emitter and box approximation. It measures convergence of this estimator, not physical accuracy.

Cells retain only a prefix length and blocked count plus their dependencies. An unchanged address and receiver geometry are required. For each other box, project a conservative interval covering the ray cone from the receiver to the height of the box top. If the possible blocker list or any included geometry changes, start fresh. An emitter direction change resets the scope. Changing colour alone preserves geometric evidence. After each draw discard sites outside the current demand. Stop sampling at 64 rays per site.

## Replay

Run `node research/virtual-gpu-1228/light.mjs` from the repository root on Node 24. An optional existing output directory receives uncompressed PPM comparisons. The first seven frames use an unchanged prior view at two rays per site. Compare a fresh and a warm draw of the changed frame, each spending exactly two additional rays per visible eligible cell. Both use a zero-filled Stillwater input and the same current geometry. The blocker case edits a render packet directly to force the cargo shadow across the pier. The slide case uses a world action.

| Change | Reused sites / current | New rays each | Pixels outside tolerance, fresh → warm |
|---|---:|---:|---:|
| Slide | 80633 / 85870 | 171740 | 39240 → 16900 |
| Turn 12° | 40608 / 88212 | 176424 | 37640 → 3266 |
| Colour | 85870 / 85870 | 171740 | 43693 → 7886 |
| Blocker | 78563 / 89532 | 179064 | 37839 → 6382 |
| Direction | 0 / 87114 | 174228 | 23486 → 23486 |

Tolerance is four levels per channel in RGB8. The replay also fills inherited cells to 64 and checks every pixel against a cold 64-ray draw. All five matched. Gas counts emitted rays. It excludes the initial seven frames, cache storage and validation, box tests per ray, rasterization and shader work. No hardware timings or frame-rate claims. The default renderer is unchanged.
