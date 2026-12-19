# What has to travel with a world?

This inventory covers the source relationships used or deliberately set aside for Study 01. Read the [author brief](brief.md) for the equations. The original code runs in the examination process only.

| Shared quantity | Who writes it | Who needs it | Mojulo precedent and boundary |
| --- | --- | --- | --- |
| Cell index, bed elevation, material, retention | Seeded terrain construction | Local contact, regional edit, fluid, scene | [Ground grid](../../../control/lib/graph/rupa/ground-grid.js) maps authored land and substrate to cells. The study uses a new local bed and preview retention. It does not import a stage. |
| Roof footprint and supports | Pavilion anchor | Local rain mask, collision, rendering, shelter view | Study extension. Keep a stable identity and derive these consumers together. Route and player clearance constrain a move. |
| Moisture W | Receiving or missing rain on each tick | Sand pressure, contact lifetime, appearance | [Soil memory](../../../control/scripts/webgpu-geocube/soil.mjs) has one exposure clock. This study distributes it per cell under a local rain mask. |
| Depth d and directional discharges q | Pour, rain, pressure and drag | Flow at the next tick, water surface, wet boot | [Fluid](../../../control/lib/graph/rupa/fluid.js) with [fresh water](../../../control/lib/graph/rupa/matter.js). [Runoff](../../../control/scripts/webgpu-geocube/runoff.mjs) supplies the preview rain rate. The study closes the perimeter so the volume balance can be tested. |
| Foot phase, accumulated distance, sole charge T | Player motion and surveyed contact | Next footprint, including after reload | [Stride](../../../control/lib/graph/rupa/material-memory.js) and [soil](../../../control/scripts/webgpu-geocube/soil.mjs). Depth above 2 cm is the study's chosen contact threshold. |
| Impression position, strength, type, lifetime, remaining fraction | Contact at birth, local weather and time thereafter | Rendering and the next edit | Pressure and carried water compete. Once placed, strength survives material edits. Age still advances. |
| Player pose, units, seed, accepted tick | Navigation, author and clock | Save, replay, spatial references | Project choices. Grid X,Z maps to the two horizontal solver axes. Y is up. The .05 s preview step can contain multiple hydraulic substeps. |

## Why two kinds of wetness?

W is a unitless memory of recent atmospheric exposure. The liquid inventory in cubic metres is the cell area times the sum of depths. W contributes no litres. A dry interval lowers W while liquid continues to flow. A roof cuts off the local source and leaves lateral exchange open. Runoff can therefore charge a boot under the roof even when W there is zero. This simplified relationship does not describe soil absorption, evaporation or a roof draining at its eaves.

Check rainfall by integrating over the exposed area, with any pour added separately.

```text
V_after − V_before = 0.003 × exposed_area × rainy_seconds + poured_volume
```

If exposure changes during an interval, sum this expression over intervals with fixed exposure. A region restricts the source. It cannot fence in the resulting water.

## Deliberately outside this reconstruction

- [Ground contact](../../../control/lib/graph/rupa/ground-contact.js) solves a finer sand bed. Marks in this study store visual impressions without redistributing grains or excavating the bed.
- [Season cycle](../../../control/lib/graph/rupa/season-cycle.js) couples temperature, precipitation, freezing and melt. The study tests clear and rain only.
- [Rupa](../../../control/lib/graph/rupa/index.js) also covers loading, fracture, impact and debris. Moving an intact pavilion tests clearance and ownership. It does not test structural safety or damage.
- No pipe network, tide forcing, pressure breach, erosion, salinity or atmospheric solver. Scenic motion carries no claim of wind or ocean simulation.
- This is a standalone research save. Existing level interchange, general asset editing and provider independence require separate tests.
