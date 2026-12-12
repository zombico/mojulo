# Street-name signs

A wayfinding detail for Mojulo cities. Upright two-blade signs name both roads
at a crossing. The lettering is real geometry visible from both sides, not a
web overlay, font download, or street renaming in the road network.

```js
compose_world({
  base: 'city',
  overrides: { plan: {
    streetSigns: { mode: 'generated', at: [100, 100], radius: 130, limit: 6 },
  } },
});
```

- `generated` gives the grid short, seeded names such as **Ivy St** and
  **Quay Ave**. `numeric` gives it labels such as **3 St** and **3 Ave**.
  Both name the road, not the intersection: signs on one grid line agree.
  Moving the dressing focus or changing its budget does not rename roads.
  Generated names fall back to numbers after the name bank is spent.
- `at` and `radius` are board metres. The nearest supported locations get
  up to six posts by default, with a hard cap of twelve. The current pass
  targets full orthogonal crossings, not T-junctions, diagonal crossings,
  or massing views. No setting (or `false`) keeps the old output.
- For Harbor's older grid, use the same setting on `assembleFractalCityScene`
  with the focus and radius in city units. Existing blank sign kits are
  refreshed on the same corners, with clearance from lamps and signals; traffic, crosswalks, buildings, and
  street geometry are not regenerated or edited by this pass. The legacy
  adapter works on paved major crossings and does not apply to canal plans.

The sign lettering is a small outline subset of the repo's Geist face,
frozen at weight 680 under the SIL Open Font License. The city tessellates the
outlines into planar ink faces, keeping letter counters open. The browser
and mesh exporters need no font file or network request. Storefronts still
use their separate original lettering pass.
