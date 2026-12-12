# GeoCity street polish

GeoCity is not the legacy fractal Harbor grid. It lays a metre-scale metro on
graded terrain, with its own block-scale frontages, walk-in shops, and
street furniture. It already stages awnings, glazing, display cues, bins,
planters, and other street activity. Those stay in charge. The Harbor
port changes a few templates rather than planting a second set of shops
or flattening the pavement.

For a geocube with `show: 'geocity'`, put these fields inside `geocity`:

```js
{
  streetDetail: { at: [390, 198], radius: 180, limit: 10, polish: true },
  streetSigns: { at: [368, 286], radius: 90, mode: 'generated', limit: 4 }
}
```

- Use the actual GeoCity board coordinates and metres. The first focus
  bevels up to the requested number of existing tinted storefront
  fascia/board stamps and applies the shared smooth lamp/signal finish
  to at most 32 fixture stamps. This does not change a door, awning,
  window, crossing, or signal program. It does not invent a shop where
  the scene has no frontage templates.
- The second focus replaces eligible blank plates at existing arterial
  corners, after the city seats them on its actual sidewalk. Pick
  `generated` or `numeric`. A named road keeps its label at subsequent
  corners. Round posts, flat reading surfaces, and two-sided vector
  lettering come from the same primitives as Harbor.
- Both passes retain the original camera-near repeat system and leave
  static massing, routing, and collision plans alone. A skyline-only
  evocation does not turn street kit on. Existing recipes are unchanged
  when neither option is requested.

The coordinates above are for the seed-2 Lakeshore example (1.8 × 1.5 km,
`evoke: 'neighbourhood'`, `at: 'core'`, `junctions: 'road'`). The scene
readout's `geocity.streetDetail` records how many stamps got the finish
and the actual names/positions of the upgraded intersections.
