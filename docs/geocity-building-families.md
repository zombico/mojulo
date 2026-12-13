# Three streetwall families on the Lakeshore walk

This is an opt-in extension of the 100 m GeoCity street study. Add
`families: true` inside `geocity.shopWalk`. Keep the original route, radius,
limit, and destination. Existing recipes without the switch stay on their
old drawing path. Set the optional integer `familySeed` to change floor
heights, depth and opening proportions on the same city plan; the city
seed still owns lots and grouping.

The seed-2 Lakeshore frontage is part of a larger podium, not eighteen
independent parcels. The first pass articulates that streetwall into
lease-width frontages. It does not subdivide a lot, replace the tower
above it, add accessible interiors, or move the planned doors and streets.

- Narrow shop with flats above: one lease, a distinct shop opening under
  narrower punched upper bays, and a visible crown/party-wall rhythm.
- Walk-up: a wider paired frontage on compatible grade, a recessed entry,
  a more formal upper-window rhythm, and its own cornice.
- Mixed-use corner: two actual perpendicular street fronts compose as
  one piece with an architectural return around the corner, not two
  unrelated elevations.

The families use documented built precedents as proportion anchors,
not as copies, building-code rules or claims about existing Lakeshore
addresses. The [HABS Dennis Apartments survey](https://tile.loc.gov/storage-services/master/pnp/habshaer/fl/fl0600/fl0617/data/fl0617data.pdf#page=14)
records a row of unequal commercial bays of roughly 4.3–7.6 m with
apartments above. The [HABS Alvina Schmitz Building survey](https://tile.loc.gov/storage-services/master/pnp/habshaer/mo/mo1100/mo1189/data/mo1189data.pdf#page=6)
describes a brick frontage roughly 11.4 m wide with a recessed center
entry. [Toronto's Retail Design Manual](https://www.toronto.ca/wp-content/uploads/2020/01/960d-Toronto-Retail-Design-Manual-December-2019.pdf#page=33)
is a design reference for carrying a primary frontage around a corner;
it isn't a survey of the modeled district.

## Review

    cd control
    node --loader ./scripts/mcp-stdio-loader.mjs scripts/lakeshore-building-study.mjs /tmp/lakeshore-buildings

The review writes the same native building and pavement meshes and cameras
twice: with the normal mapped finishes, and in a grayscale clay view with
mapped textures disabled and foreground street furniture and plants hidden. Inspect **Shop and flats**, **Recessed walk-up**, and **Wrapped
corner**. Select a preset to release the native walker-follow camera.
