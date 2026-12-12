# Graffiti

An editable SVG generator for text-only workflows. Use Node 22+ from this directory. No install, fonts, network access or image model required.

```sh
node render.mjs '{"text":"MOJO","style":"bubble","seed":4}' > mojo.svg
node render.mjs '{"text":"Metro","style":"piece","fill":"#9df2da","crown":false}' > metro.svg
node render.mjs '{"text":"After 8","style":"tag","seed":8}' > tag.svg
```

Pass one JSON recipe as the argument or pipe it on stdin. The result is transparent SVG with named groups and individual editable strokes. Change the JSON to regenerate it. Editing the output paths directly affects only that SVG.

- Choose `bubble`, `piece` (default) or `tag`. Set integer `seed` for a reproducible hand. Text accepts 20 Latin letters, digits, spaces, !, ? and hyphens. Letters render in uppercase.
- Set `fill`, `outline`, `accent` and `shine` using #RRGGBB. Toggle `crown` and `drips` with booleans.
- Add up to 32 custom `strokes` over the letters or leave text out entirely. Each takes `width`, `color` and either `points` as [x,y] pairs or an absolute SVG `d` path. Begin each stroke with M, repeat L, Q or C explicitly and optionally close with Z. Curves become ten segments each, with an 80-point budget per stroke. No raw XML. Coordinates run right and down. Letters are roughly 90 units tall. Bounds fit the artwork automatically.

A hand-drawn wave and underline can be authored entirely as text.

```json
{"strokes":[
  {"d":"M0 60 Q35 -20 70 60 C90 100 130 0 160 45","width":12,"color":"#7445fa"},
  {"points":[[10,94],[154,84]],"width":5,"color":"#ef4363"}
]}
```

## Composition

Import `graffitiSvg(spec)` or `paintGraffiti(spec)` from `./paint.js`. The latter returns stroke data and a viewBox for your own renderer. `graffitiFaces(items)` in `./mesh.js` expands the same strokes to coloured faces for 3D. Use `gallery.json` as an example workbench manifest. With `mint_solid`, pass `kind: "workbench"` and put the graffiti array inside `spec`.

A mesh world or workbench can place up to 24 designs in `graffiti`. Supply a unique `id`, `at:[x,y,z]` for the bottom centre, `width` in host units and `yaw` in degrees. Zero faces −Y and 90 faces +X. The paint sits slightly forward of the wall. It has no backing or collision. Mesh curves are faceted and use small depth offsets between paint colours. Prefer SVG for flat artwork or a colour GLB for a game asset. These are open surfaces.
