# Dimensional GeoTown frontages

The GeoCity frontage pass gave the bottom of a podium the rhythm of several buildings.
GeoTown already has individual lots, roofs, shopfronts and doorways. Its architecture
pass keeps those and makes the fronts read in depth, not as marks on walls.

```json
{
  "kind": "geocube",
  "cube": "valley-morning",
  "show": "geotown",
  "seed": 4,
  "hour": "noon",
  "geotown": {
    "segment": "main-street",
    "architecture": { "seed": 4 },
    "shops": { "cards": ["electronics"] }
  }
}
```

- A narrow shop-house follows its existing upper bays and uses deeper masonry
  reveals than the broader shop. Shopfront glazing and tenants remain independent.
- The ends of a shop row can carry an upper side window and a continuous beveled
  stringcourse onto the exposed flank, not through a neighbouring party wall.
- A walk-up uses deeper reveals and a continuous, bevelled front belt above the
  entry level. Eligible houses use shallower recesses and keep their own roof and
  entry language. The two halves of a semi share a profile.
- Wall and mortar faces are cut around the upper lights. Their four reveals and
  inset glazing are mesh. Materials, existing lintels, shutters and sills continue
  to come from the building style.

Off by default. Use `architecture: true` to inherit the town seed or supply
`{ "seed": 8 }` to vary the detail while keeping the layout. Applies to compatible
rectangular window and wall forms in segment and neighbourhood plans; it does not
add interiors, change roofs, or apply a generic vocabulary to round or tiered
structures. It may be used alongside a pattern's `fronts: "broken"` option.

## Walk-in shop interiors

With `shops` enabled, GeoTown and GeoCity use the same furnished slot. Its
selling floor now carries its own finish rather than borrowing the sidewalk:
staggered boards for bookstores, checker tile and a painted lower wall for
diners, and quiet square tiles and cooler strip fixtures for convenience stores.
Dressing uses compact repeated geometry and baked corner colour, not live
lights per shop. The material and lighting pass does not change tenancy, slot
dimensions, doors, checkout points, fixtures, or their collision boxes.

Interior extras use up to 250 faces and only spend room below the existing
6,000-face advisory. Expensive explicitly selected cards that are already over
the advisory do not gain extra geometry.
