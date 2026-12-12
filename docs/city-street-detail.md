# Street-level city detail

Spend the detail where someone stands, not across the skyline. A plausible
shop has an entrance and threshold, a display with believable layering,
a sign readable down the sidewalk, and at most one display or planter
close to the frontage. The settings do not rebuild the city or introduce
an enterable retail interior.

## Opt in on a native city plan

Pass `streetDetail: { at: [x, y], radius, limit? }` on the city plan in
`compose_world({ base: 'city', overrides: { plan: … } })`. In that recipe,
`at` and `radius` are board metres. It selects eligible shopfronts closest
to the focus, defaults to eight, and caps at 24. It preserves lots with
authored walk-in entries or marked doors. Existing plans are unchanged
without the setting. Support is on the facaded plan, not the massing view.

For the low-level Harbor District comparison,
`assembleFractalCityScene({ ...recipe, streetDetail: { at: [55.66,64.26],
radius: 16, limit: 10 } })` uses the older city units instead (3.66 m per
unit in that recipe). The existing fractal planner remains unchanged.

## Harbor proof

Eight shopfronts were dressed with recessed surrounds, display shelves
and frames, thresholds, awnings and blade signs, plus a wall-hugging
board or planter where appropriate. The seed, building boxes, camera
poses, street cues, and above-street faces match the original. Explicit
collision plans are unchanged; a native geometry raycast may still hit
an added door surround or street prop. The kit does not add traffic,
pedestrians, interiors, or a new rendering pass.
