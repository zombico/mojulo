---
{
  "id": "workbench",
  "name": "Workbench (object study)",
  "family": "object",
  "entry": "mint_solid",
  "summary": "Mint a measured OBJECT study at literal scale — an everyday object built as a polygomer of lathes / extrudes / sweeps / lofts / fields / drapes / reliefs / shells on a measured studio grid — with fields for cuts, bores, pockets, blended masses, and sculpted bumps/dents.",
  "when": "Reach for this on 'render an object / a mechanical part / an everyday object from primitives / a turntable of a <object> / RBrush, twisted lantern, coil, branching bloom, braided cord or fluted vase / block out a <object> in solids / a geodesic dome / a soccer-ball or faceted shell / a d20 / panels and ports on each face / a boat hull or tapering form (loft) / a hole, bore, pocket, boolean cut, blended mass, bump or dent (fields)'."
}
---

Mint a measured OBJECT study — the object-scale sibling of the traversable city/hub mints. Where those drop you INTO a world at abstract scale, the workbench presents a SINGLE everyday object on a measured grid at LITERAL real-world scale, for FORM accuracy (neutral studio light, no mood). You build the object as a POLYGOMER — monomer primitives bonded by literal placement of their axes: a candlestick = foot + stem + cup, a dumbbell = bar + two bells, a mug = a shell body + a swept handle. Eight monomer kinds compose the whole vocabulary:

- `lathes` — surfaces of REVOLUTION (an axis plus a radius profile, optional N-fold harmonics for fluting/threads): candlestick, bottle, dumbbell, vase, lamp, wheel, plate, spindle.
- `extrudes` — PRISMS from a 2D profile swept along an axis, OR recessed SHELLS when a wall thickness is set: box, slab, bracket, sign (solid) and tray, case, enclosure, drawer, bin (shell).
- `sweeps` — a tube swept ALONG a 3D path: handles, frames, hooks, cables, coil springs.
- `lofts` — a profile that CHANGES along its path (≥2 stations interpolated ring to ring): a boat hull, a tapering handle, a bottle that squares off, a twisted fin.
- `fields` — CUTS, pockets, bores, blended masses and organic detail, composed in FIELD SPACE (add / subtract / intersect / stroke / displace) and polygonized once: a flange with a bolt circle bored through it, a socket, a pebble. The one monomer that can take material AWAY.
- `drapes` — a hanging cloth SHEET with real folds and sag (cape, robe, banner) — a two-sided open sheet, not a thin flat extrude.
- `reliefs` — a 2D outline (an SVG path or font text) RAISED off a base into bevelled geometry (additive emboss, never a cut): nameplates, wordmarks, a seal struck onto a lathe disc.
- `shells` — parametric POLYHEDRA (the five platonics, the truncated icosahedron, geodesics), optionally with per-face OPERATIONS: a geodesic dome, a d20, a soccer-ball shell, a faceted housing with inset panels and ports. The one monomer whose identity is its face LAYOUT rather than a swept profile.

The substrate stores ONLY the monomer recipe (`manifest.kind === 'workbench'`, no geometry) and regenerates the object deterministically on render: a traversable three.js World at `/api/sketches/<ref>/world` (free orbit) plus preset CSS-3D shots at `/scene`. A recipe with no monomers at all is refused at mint; an unknown material name is refused; an object floating off the measured grid is flagged in `stats.warnings` (advisory, never gated).

## Spec shape

`title`, `ref`, `folder_ref` are top-level mint params. Everything below lives in `spec`. Provide at least one monomer (any of `lathes` / `extrudes` / `sweeps` / `lofts` / `fields` / `drapes` / `reliefs` / `shells` / `frames` / `murals` / `graffiti` / `signboards` / `assembly`).

**Size the ask** with `ask` in `spec`: `look` (it reads right), `fit` (true size and the print check, `measure_solid`), `function` (standard parts, strength, a bill of materials) or `engineered` (printed walls, coupons). The mint and `update_sketch` return `next`, the open steps capped at that rung; patch `/ask` to climb. Without `ask`, `next` appears once the recipe is meant to be made: frames, a fabricate plan, a strength spec, or mm units off a `build`.

```
{
  lathes?:   [ { axisFrom, axisTo, profile[], tint?, material?, harmonics?,
                 normalFrom?, normalTo?, crossSections?, samples?, wrap? } ],
  extrudes?: [ { profile, axisFrom, axisTo, endProfile?, wallThickness?,
                 floorThickness?, openFace?, tint?, material?, innerTint?, cornerSamples?, wrap? } ],
  sweeps?:   [ { path[], radius, sides?, tint?, material?, caps? } ],
  lofts?:    [ { path[] | axisFrom+axisTo, stations[], interp?, segments?, caps?, tint?, material? } ],
  fields?:   [ { terms[], cells?, translate?, tint?, material? } ],
  drapes?:   [ { anchor, hang?, back?, drop?, flare?, hemZ?, spread?,
                 pinToFree?, tint?, material? } ],
  reliefs?:  [ { shape, size?, anchor, normal?, up?, style?, tint?, material? } ],
  shells?:   [ { solid, radius, center?, orient?, frequency?, tint?, material?,
                 group?, open?, ops? } ],
  murals?: [ { id?, subject?, palette?, seed?, mirror?, scenery?, shapes?, width?, at?, yaw? } ],
  graffiti?: [ { id?, text?, style?, seed?, strokes?, width?, at?, yaw? } ],
  signboards?: [ { id?, use?, text?, detail?, style?, width?, height?, mount?, rise?, at?, yaw?, both?, layers? } ],
  frames?:   [ { members[], joints?, unit?, species?, finish?, tint?, cut?, figure?, seed?,
                 load?, explode?, teardown? } ],
  assembly?: { parts: [ { kind, height, profile | stations | terms, id?, on?, gap?, offset?,
                          radial?, mirror?, ...passthrough } ] },
  units?:    'cm',
  viewBox?:  { width, height },
  facing?:   '+y' | '-y' | '+x' | '-x' | <deg>,
  toon?:     true | { bands?: <tones ≥ 2>, ink?: true | { color, width, crease } }
}
```

### Quick start — a mug in twelve lines

The shapes that trip a first mint, in one working spec: a lathe axis is an **object** `{x,y,z}`,
a sweep path is an **array of arrays** `[[x,y,z], …]`, `material` is a shelf name (plain words
like `ceramic` resolve to one), and `units:'cm'` is what makes the print, USD and glTF exports
land at true size. Mint this as-is with `mint_solid({ kind: 'workbench', spec })`, then edit it
in place with `update_sketch { ref, patch: [{ op: 'set', id: 'body', material: 'steel' }] }` —
name the part, not the whole recipe (ops: `set` by `id` or JSON Pointer `path`, `remove`, `add`;
the default `readout: 'changed'` reports only what moved). A full `manifest` replace still works.

```json
{ "units": "cm",
  "lathes": [ { "axisFrom": { "x": 0, "y": 0, "z": 0 }, "axisTo": { "x": 0, "y": 0, "z": 9 },
                "profile": [ { "t": 0, "radius": 3.6 }, { "t": 0.15, "radius": 4 }, { "t": 1, "radius": 4 } ],
                "tint": "#b8342c", "material": "satin" } ],
  "sweeps": [ { "path": [ [3.8, 0, 2.2], [6.2, 0, 3.2], [6.6, 0, 5.2], [5.4, 0, 7.0], [3.8, 0, 7.4] ],
                "radius": 0.6, "tint": "#b8342c", "material": "satin" } ] }
```

That is a solid mug (a lathe is a body of revolution); a cup that holds coffee is an `extrudes`
shell with `wallThickness` (see Extrudes) or a lathe with a `fields` subtract for the bore.
Both point spellings are accepted everywhere (`{x,y,z}` or `[x,y,z]`); the canonical form above
is what the recipe stores.

<!-- section: street-art | Signs and street art | physical signs, billboards, poster runs, graffiti and murals -->
## Muralizer

Use `{"murals":[{"id":"watch","subject":"fox","palette":"dusk","seed":28,"width":12,"at":[0,0,1]}]}` on a workbench or mesh world. A 12 m wide painting is 5 m tall. Place the bottom centre on the wall, facing −Y at zero yaw. Choose skater, dancer, runner or crew for urban figures, heron, fox or lotus for nature scenes, or none for custom artwork. Toggle scenery off for a cutout. Combine with graffiti by moving the lettering just in front of the painted surface. See `lib/graph/muralizer/README.md` for SVG export and custom polygons.

## Graffiti

Author lettering as text, then export a transparent SVG or put the paint on any vertical wall. For example, use `{"graffiti":[{"id":"crew","text":"MOJO","style":"bubble","seed":4,"width":4,"at":[0,0,1],"yaw":0}]}` as a workbench spec. The footprint starts at bottom centre, facing −Y. Yaw is in degrees. Reuse the same array on a mesh world. Set `style` to `piece`, `tag` or `bubble`. The palette keys are `fill`, `accent`, `outline` and `shine` in #RRGGBB. The `crown` and `drips` switches take booleans.

For a text-only SVG export, run `node lib/graph/graffiti/render.mjs '{"text":"MOJO","style":"bubble","seed":4}' > mojo.svg` from the package root. The script also reads one design on stdin. Use `strokes` for custom absolute M/L/Q/C/Z pen paths. See `lib/graph/graffiti/README.md` for limits and examples. Mesh paint is an open display surface.

## Signboards

Use `mint_solid` with `kind: "workbench"` and the following `spec` for two physical signs that share a design.

```json
{
  "units": "cm",
  "signboards": [
    {"id":"west","style":"guide","text":"Central","detail":"Line 4","arrow":"left","width":240,"height":85,"mount":"pair","rise":170,"at":[-160,0,0]},
    {"id":"east","use":"west","text":"Harbour","arrow":"right","at":[160,0,0]}
  ]
}
```

- An `id` lets a later board `use` its design and mount. Each board supplies its own position and rotation. Overrides replace whole fields, including `layers`. A patch such as `{"op":"set","id":"west","background":"#194282"}` updates all boards that inherit that colour.
- Choose `style` from `plain` (default), `shop`, `warning`, `guide`, `poster` and `pasteup` (see below). Supply `text` and optional `detail`, each up to 48 Latin letters A–Z, digits and spaces. Lowercase becomes uppercase. Guides put detail above the destination and default to an upward arrow. Choose `arrow` from `up`, `up-right`, `right`, `down-right`, `down`, `down-left`, `left`, `up-left`. Posters take a `symbol` of `peak`, `citrus` or `wave`. Use six-digit hex for `background`, `ink` and `accent`.
- `width` and `height` size the panel in host units (default 3 by 1). `mount` is `wall`, `post`, `pair` or `hanging`. `rise` is the support length below the panel, or above it for hanging. Wall panels have zero rise. Position `at:[x,y,z]` at bottom centre of the entire object. The face looks along −Y at `yaw:0`, +X at 90 degrees. Set `both:true` for readable lettering on the back.
- To design artwork from scratch, omit text on a plain board and supply `layers`. Each has a `kind` of `rect`, `ellipse`, `text` or `arrow`, optional hex `fill` and `box:[left,bottom,width,height]` in fractions of the board. Later layers draw on top. For example, `{"kind":"text","text":"08","box":[0.1,0.2,0.8,0.6]}`. Limit each board to 16 layers and a recipe to 64 boards.

### Downtown poster runs

For repeated paper flyers use `{"signboards":[{"id":"club","style":"pasteup","text":"ECHO","detail":"FRI 09","columns":6,"rows":2,"wear":0.7,"at":[0,0,0.4]}]}`. This wall-only style has no backing box, mount hardware, back print or extra layers. Anchor at bottom centre and orient with yaw. The run defaults to six columns and one row. Width and height control the whole footprint, defaulting to 0.62 × columns and 0.94 × rows in host units. Use a sheet aspect between 0.2 and 4.

- Choose `graphic` from `record`, `burst` or `stairs`. Supply a title in `text` (1–16 characters) and optional `detail` (up to 24). Use A–Z, digits and spaces. Omit detail for a barcode motif.
- For multiple campaigns supply `designs`, up to eight objects overriding text, detail, graphic, background, ink or accent. `block` copies of each print are pasted left to right starting in the bottom row before cycling to the next design. See `lib/graph/signboards/pasteups.json`.
- `overlap` is a sheet fraction from 0 to 0.12 (default 0.035). Integer `seed` controls tilt and worn edges. `wear` ranges from 0 for clean aligned sheets to 1 (default 0.6). Limit runs to 32 sheets and the full signboards array to 96 sheets.
- For standalone vector art call `pasteupSvg(board)` from `lib/graph/signboards/pasteup.js` on a single resolved board. Each paper has its own SVG group. Placement is ignored.

For mesh worlds, put `signboards` on the host manifest in world coordinates. This adds static geometry without collision or automatic clearance checks. Screen overlays keep their separate `signage` channel. Use colour GLB for lettering. Print projects need solid reliefs. See `control/lib/graph/signboards/gallery.json` for six editable examples.

<!-- /section -->

## Lathes — surfaces of revolution

Each lathe renders a vexar-shaded, capped solid swept around an axis.

- `axisFrom` / `axisTo` ({x,y,z}, z is up) — the revolution sweeps along axisFrom→axisTo.
- `profile` (array, min 1) — the radius profile along the axis: `{ t, radius }` entries with t in [0,1] monotonically non-decreasing (t=0 at axisFrom, t=1 at axisTo). Ends at radius→0 self-close; ends with a real radius get a flat cap.
- `tint` (hex) — base albedo (e.g. `#c79a4b` brass, `#9aa3b0` steel); vexar Lambert shades it per face.
- `material` — surface FINISH from the material shelf (see below). Composes with `tint` (tint = albedo, material = response).
- `harmonics` (array) — optional N-fold angular harmonics `[{ n, amplitude, phase? }]` for fluting / chiselling / thread ridges.
- `normalFrom` / `normalTo` ({x,y,z}) — optional cross-section normals at t=0 / t=1 to bend the sweep frame.
- `crossSections` (int, default 24) — mesh density along the axis. `samples` (int, default 36) — density around the axis.
- `wrap` — a LABEL WRAP mapped around a t-band of the wall (a can/bottle/cup label; a cylinder is a developable surface, so no distortion). `{ source: { svg | dataUrl | sketchRef | outcomeRef }, band?: { tFrom, tTo }, seam?: number }`. `outcomeRef` uses an image-outcome sketch's latest bound render PNG as the skin. PNG sources (dataUrl PNG / outcomeRef) also export as real textures in the model; svg sources render in /world only. `seam` rotates the label so its centre faces front. A full-wrap label whose art includes the metal top/bottom reads like a real can.

## Extrudes — prisms and shells

A 2D profile swept along an axis into a solid prism, or hollowed into a recessed shell.

- `profile` — `{ rect: { w, h, r? } }` (rounded rectangle, the common case) OR `{ points: [[u,v], …] }` (a closed polygon: L-bracket, hex). `r` is the corner radius.
- `axisFrom` / `axisTo` ({x,y,z}, z up) — the profile lies in the plane ⟂ to axisFrom→axisTo and sweeps to axisTo (axis length = depth/height).
- `endProfile` — optional linear TAPER: a second `{ points:[[u,v],…] }` ring (SAME point count as `profile`) at the axisTo end; the cross-section lerps along the axis into wedges, pyramidal frusta, tapered fins. Repeat a vertex to pinch a face; a zero-area end ring drops its cap. Points profiles only; cannot combine with `wallThickness`.
- `wallThickness` — omit for a SOLID prism; set it to hollow the prism into a recessed SHELL (tray/case/enclosure) with walls this thick. Rect profiles only.
- `floorThickness` (shell) — thickness of the closed back/floor (default = wallThickness).
- `openFace` (shell) — `'to'` (the axisTo end, default), `'from'`, or `'none'`.
- `tint` (hex) — base albedo. `material` — surface finish (same vocabulary as lathes). `innerTint` (shell) — cavity albedo (default = tint; darker reads more sunken). `cornerSamples` (int, default 6) — rounded-corner resolution.
- `wrap` — a PRINT around the side walls (a carton, a box label, a signboard): the lathe's label contract on a prism, because a prism's side is developable too. `{ source: { svg | dataUrl | sketchRef | outcomeRef }, seam?, repeat?, lit? }`. u runs along the profile's perimeter in its winding order (a rect, rounded or not: the +u side first, then the +v front, the −u side, the −v back — each panel takes its edge's share of the width; a points profile starts at its first point), v runs along the axis; no band — the print covers the whole wall. Side walls only (a shell's OUTER walls); caps and cavities stay bare. Lay a carton's wrap as `[side | front | side | back]` at the panels' true proportions; PNG sources export as real `.glb` textures.

## Sweeps — tubes along a path

A circular tube swept along a 3D path with rotation-minimizing frames (no twist).

- `path` (array of ≥2 [x,y,z] points, z up) — the centreline the tube follows (a C-curve for a handle, a helix for a spring).
- `radius` — tube radius. `sides` (int, default 16, ≥3) — cross-section resolution.
- `tint` (hex) / `material` — a chrome towel-rail or copper pipe is a sweep + a metal material.
- `caps` (bool, default true) — close the two ends. Set false when both ends embed in another monomer (e.g. a handle into a mug wall).

## Lofts — a profile that changes along its path

<!-- section: lofts | Lofts | a boat hull, a tapering handle, a bottle that squares off, a twisted fin: stations, interpolation and a worked hull -->
The N-station generalisation of an extrude's `endProfile` taper and a sweep's tube: any number of closed 2D profiles (stations) placed along a path and interpolated ring to ring. A boat hull (keel → midship → transom), a tapering handle, a bottle that squares off, an airfoil that twists. A two-station straight loft is exactly the matching `endProfile` extrude.

- `path` (array of ≥2 [x,y,z]) OR `axisFrom` / `axisTo` — a 2-point path (or the axis pair) is a STRAIGHT loft, framed like an extrude (profile u→x, v→y when the axis is vertical). A longer path bends the loft with rotation-minimizing frames, like a sweep; the path points ARE the rings, so put a path point where a station must land exactly.
- `stations` (array, min 2) — `{ t, profile, roll? }`. `t` in [0,1] along the path (distinct per station). `profile` is `[[u,v], …]` (a closed polygon, CCW) or `{ radius, sides? }` (a circle, default 16 sides). EVERY station shares ONE point count — a circle's `sides` counts; the validator names the station that differs. Match corner to corner: the k-th point of each station is joined to the k-th of the next, so keep the same starting corner and winding, and repeat a vertex to pinch a face. `roll` (degrees) turns the station in its plane (a twisted fin).
- `interp` — `'linear'` (default) lerps station to station (a faceted hull); `'smooth'` runs a spline through the stations (a fair hull). On a straight loft `segments` (default 6) subdivides each station gap so the spline shows.
- `caps` (bool, default true) — close both end stations; a zero-area end station drops its cap on its own. `tint` / `material` — like any monomer.

Worked example — a boat hull along x, five stations (all 4-point, bow pinched):

```
lofts: [{
  path: [[0, 0, 0], [12, 0, 0]], interp: 'smooth',
  stations: [
    { t: 0,    profile: [[0, 0.2], [0.05, 0.05], [0, 0], [-0.05, 0.05]] },
    { t: 0.25, profile: [[1.2, 1.6], [1.0, 0.2], [-1.0, 0.2], [-1.2, 1.6]] },
    { t: 0.55, profile: [[1.8, 1.7], [1.5, 0.1], [-1.5, 0.1], [-1.8, 1.7]] },
    { t: 0.8,  profile: [[1.6, 1.6], [1.4, 0.15], [-1.4, 0.15], [-1.6, 1.6]] },
    { t: 1,    profile: [[1.2, 1.5], [1.1, 0.4], [-1.1, 0.4], [-1.2, 1.5]] }
  ],
  material: 'wood'
}]
```
<!-- /section -->

## Fields — composition in field space

<!-- section: fields | Fields | a hole, bore, pocket, slot, socket, fillet, bump, dent or pebble: terms, shapes, `cells`, `exact: true` for a sharp edge, the flange and pebble examples -->
Every other monomer is a surface sweep that emits its own closed shell; they mix by sitting next to each other, and none can take material AWAY. A `fields` entry is one solid described as a list of TERMS over a signed-distance field — add a shape, subtract a shape, blend, dab, roughen — surfaced once by the surface-net polygonizer. It is the native answer for a hole, a bore, a pocket, a slot, a socket, a filleted junction, a bump, a dent, a pebble. Read the term list top-down and it is a description of the object (the same discipline as shell `ops`).

**The one mixing rule.** Field solids mix with the other monomers by juxtaposition only, exactly as a mug body and its swept handle mix today. To cut INTO a lathe or an extrude, author it as a `fields` term (its field twin — `lathe` / `extrude` / `sweep` shapes take the same params as the monomers), not as a `lathes` / `extrudes` entry — or give the monomers an `id` and name them in `cuts` (below), and the workbench does that rewrite for you.

**The edge caveat.** The surface net is not a mesh CSG kernel: every edge and corner rounds to about ONE GRID CELL (the longest side ÷ `cells`), and the stamped face count grows with the square of `cells` while the cost grows with its cube. **`exact: true` on the entry lifts that inside the recipe**: the same term list is composed by Manifold (the boolean kernel under OpenSCAD 2025, an optional creative dependency), so a bore has a sharp lip in /world, in the `.glb` and on the printer, and a 12-unit disc measures 12, not 11.9. Its reach is the nine shapes, `add` / `subtract` / `intersect` without `blend`, `transform` and `repeat`; a `blend`, `stroke`, `displace`, `shell`, `round`, `expr`, harmonic lathe or warp is refused at mint by name (drop `exact`, or shape that detail as its own sampled entry). `segments` (8–256, default 48) facets the curved primitives; `cells` is ignored. Two more exits give a sharp edge on the way out: `export_model union:true` (Manifold) unions shells sharply at export, and `export_model format:'scad'` transpiles the recipe into an OpenSCAD program — the same solids and booleans as code, recomputed by an exact kernel, so a bore arrives with a sharp lip. A chamfer is still the DCC's. The `scad` result carries a coverage ledger: terms with no OpenSCAD equivalent (a `blend`, a `stroke`, `displace`, an `expr`, a twist / bend / taper) arrive as a frozen `polyhedron()` and are named.

- `terms` (array, min 1; the first must be `add`) — evaluated top-down:
  - `{ id?, op:'add', shape, blend? }` — union the shape in; `blend` (world units) makes it a SMOOTH union (a filleted join). `id` names the term so its faces can be selected (`group`).
  - `{ id?, op:'subtract', shape, blend? }` — cut the shape out; `blend` fillets the cut's rim.
  - `{ id?, op:'intersect', shape, blend? }` — keep only what is inside both.
  - `{ op:'stroke', at, radius, strength, blend? }` — a brush dab: a sphere of `radius × |strength|`, added when `strength > 0` (a bump, a haunch, a jowl), carved when `< 0` (a dent, a socket, a nostril). `blend` (default half the dab) is the fillet. A list of strokes IS a recipe: deterministic, diffable, editable in place. Order matters where dabs overlap.
  - `{ op:'displace', noise:{ amplitude, scale?, octaves?, persistence?, seed? } }` — seeded 3D noise moves the whole surface along itself by about `amplitude`: hide wrinkles, pebble skin, fur breakup. Same seed, same surface, forever.
  - `{ op:'shell', thickness }` — hollow the solid so far into a wall this thick (a cup from a solid). `{ op:'round', radius }` — inflate by `radius`, rounding every edge.
- `shape` — `{ kind, … }`: `sphere { center, radius }` · `ellipsoid { center, radii }` · `roundCone { a, b, ra, rb }` · `box { center, size (FULL extents), round? }` · `capsule { a, b, radius }` · `lathe { profile:[{t,radius}], axisFrom, axisTo, harmonics? }` · `extrude { profile:{rect|points}, axisFrom, axisTo }` · `sweep { path, radius }` (a tube with ROUND ends — the monomer's are flat). Points are `[x,y,z]` or `{x,y,z}`. sphere / box / capsule / roundCone / extrude / sweep / plain lathe are exact distances; ellipsoid and a harmonic lathe are bounds (right sign, vertices a hair off, closure unaffected).
- `cells` (int 16–128, default 64) — grid cells along the solid's longest side. 64 for a live world; 96–128 for a hero render or an export. Cost is cubic.
- `exact` (bool) — compose this entry with Manifold instead of the grid (see the edge caveat above): sharp edges, exact size, one triangle per facet. `segments` (int 8–256, default 48) — facets around a curved primitive under `exact`.
- `translate` (`[x,y,z]`) — move the whole solid (what `assembly` sets when a field part stacks).
- `tint` / `material` — like any monomer. Every emitted face carries `group: <term id>` (the term nearest its centre; unnamed terms are `term0`, `term1`, …), so a later shell op or a skin can select `{ group: 'bore' }`.

A field solid is closed by construction — the mint's closure audit expects zero open rims; if it ever reports one, that is a bug to report, not a recipe to fix.

Worked example — a flange with a bolt circle bored through it (all in cm):

```
fields: [{
  cells: 96,
  terms: [
    { id: 'disc', op: 'add',      shape: { kind: 'lathe', axisFrom: [0,0,0], axisTo: [0,0,1.2], profile: [{ t: 0, radius: 6 }, { t: 1, radius: 6 }] } },
    { id: 'hub',  op: 'add',      shape: { kind: 'lathe', axisFrom: [0,0,0], axisTo: [0,0,3],   profile: [{ t: 0, radius: 2.4 }, { t: 1, radius: 2.4 }] }, blend: 0.4 },
    { id: 'bore', op: 'subtract', shape: { kind: 'sweep', path: [[0,0,-1],[0,0,4]], radius: 1.2 } },
    { id: 'bolt', op: 'subtract', shape: { kind: 'sweep', path: [[4.5,0,-1],[4.5,0,3]], radius: 0.45 } },
    { id: 'bolt', op: 'subtract', shape: { kind: 'sweep', path: [[-4.5,0,-1],[-4.5,0,3]], radius: 0.45 } },
    { id: 'bolt', op: 'subtract', shape: { kind: 'sweep', path: [[0,4.5,-1],[0,4.5,3]], radius: 0.45 } },
    { id: 'bolt', op: 'subtract', shape: { kind: 'sweep', path: [[0,-4.5,-1],[0,-4.5,3]], radius: 0.45 } }
  ],
  material: 'steel'
}]
```

Worked example — a pebble: an ellipsoid, two dabs, and a skin of noise:

```
fields: [{
  terms: [
    { id: 'body', op: 'add', shape: { kind: 'ellipsoid', center: [0,0,1.1], radii: [2.2, 1.5, 1.1] } },
    { op: 'stroke', at: [1.6, 0.5, 1.6], radius: 0.7, strength: 1 },
    { op: 'stroke', at: [-1.2, 0, 1.4], radius: 0.5, strength: -1 },
    { op: 'displace', noise: { amplitude: 0.08, scale: 0.6, octaves: 3, seed: 'river' } }
  ],
  tint: '#8b8378', material: 'stone'
}]
```
<!-- /section -->

### Fields — expression terms

<!-- section: expr | Expression terms | a shape written as a signed-distance formula: gyroid infill, a wavy plate, a polar bolt circle, a twisted box, `smin` fillets -->
When the shape is not on the list, write it as MATH. `{ kind:'expr', d, vars?, bounds | reach }` is a signed-distance EXPRESSION over `x y z`, usable under `add` / `subtract` / `intersect` (with `blend`) exactly like any shape. Anything you can write as a distance is in the vocabulary already.

```
{ id: 'gyroid', op: 'intersect',
  shape: { kind: 'expr',
           d: 'let g = sin(x*k)*cos(y*k) + sin(y*k)*cos(z*k) + sin(z*k)*cos(x*k); abs(g) / k - t',
           vars: { k: 6.2832, t: 0.1 },
           bounds: { min: [-1, -1, 0], max: [1, 1, 2] } } }
```

- `d` — the expression. Negative inside, positive outside, zero on the surface. Grammar (infix, GLSL-like): `let name = expr;` statements then one final expression; `+ - * / %`, unary `-`, parentheses, numbers, `x y z`, the constants `PI TAU E`, your `vars`, and a ternary `cond ? a : b` whose condition is a comparison (`< <= > >= == !=`, joined by `&& || !`). Comparisons are legal ONLY inside a ternary. No strings, no loops, no user functions.
- Functions (the whole whitelist, append-only): `abs min max sqrt hypot sin cos tan asin acos atan atan2 pow exp log floor ceil fract mod clamp mix sign step smoothstep smin smax len2 len3 noise3`. `smin(a, b, k)` / `smax(a, b, k)` are the fillets. `mod(a, b)` is FLOORED (GLSL's) and `%` is truncated (JS's): they differ for negatives, and domain repetition wants `mod`. `noise3(x, y, z, seed, scale?, octaves?, persistence?)` is seeded value noise: the seed is a literal in the expression, so the same expression is the same field forever.
- `vars` — named constants exposed as identifiers, so a dial is a number in the recipe (tunable by `update_sketch`), not a string edit. Names cannot shadow `x y z`, a constant, or a function.
- `bounds` (`{ min:[x,y,z], max:[x,y,z] }`) or `reach: r` (a cube of half-size `r` about the origin) is REQUIRED, and it is a CLIP, not a hint: the term is the expression intersected with its bounds box. An arbitrary expression's zero set cannot be bounded automatically (a plane, a gyroid, a wave go on forever), and the clip is what keeps it closed instead of losing quads where it grazes the grid. Size bounds to the region you want kept.
- Units are the workbench grid's, like every other term; `translate` on the enclosing `fields` entry moves the whole solid.

The mint gate: the expression is parsed (errors point at the character, with the whitelist) and then SAMPLED on a 9³ lattice over `bounds` plus its corners: every value must be finite and both signs must occur, else "no surface inside bounds" (widen `bounds` or check the sign convention). This is the one place a wrong expression fails at mint instead of as an empty or exploded mesh.

Distance honesty: an expression is a FIELD with the right sign; it is an exact distance only if you wrote one. The polygonizer needs a correct sign and a locally linear zero crossing (the same caveat the harmonic lathe carries); `round` / `shell` / `blend` on a non-distance field are approximate by the same amount. A field whose gradient is far from 1 (a `sin` product has gradient ≈ `k`) also mis-sizes any thickness written in it: divide by the gradient, as the gyroid does. Idioms:

- **A gyroid slab (TPMS infill)** — the expression above under `intersect` with a `box` term: the box is the part, the gyroid is the lattice inside it. `k` = `TAU / period`; the `/ k` turns the raw field (whose gradient is about `k`) into world units, so `t` is the HALF wall thickness. Size `t` to the grid: a wall thinner than about two cells pinches (closed, but with non-manifold edges); at `cells: 64` over a 2-unit slab keep `2t ≥ 0.07`.
- **A wavy plate** — `d: 'abs(z - a * sin(x * w) * cos(y * w)) - t'`, `vars: { a: 0.3, w: 3, t: 0.15 }`, `bounds` the plate's footprint: a sheet displaced by a wave, thickness `2t`.
- **A bolt circle by polar `mod`** — `d: 'let a = atan2(y, x); let s = TAU / n; let r = len2(x, y); let q = mod(a + s/2, s) - s/2; len2(r * cos(q) - pcd, r * sin(q)) - hole'`, `vars: { n: 6, pcd: 4.5, hole: 0.45 }`, under `subtract` from the disc with `bounds` spanning the disc's thickness. (The `repeat` op below does the same with a count and keeps the group id; use the expression form when the pattern itself is a formula.)
- **A twisted box** — `d: 'let a = tw * z; let u = x*cos(a) - y*sin(a); let v = x*sin(a) + y*cos(a); let qx = abs(u) - hx; let qy = abs(v) - hy; let qz = abs(z - hz) - hz; len3(max(qx,0), max(qy,0), max(qz,0)) + min(max(qx, max(qy, qz)), 0)'`, `vars: { tw: 0.8, hx: 0.5, hy: 0.5, hz: 2 }`, `reach: 3`.
- **A fillet by `smin`** — `d: 'smin(len3(x, y, z - 1) - 1, len2(x, y) - 0.4, 0.3)'`: a sphere on a post, welded with a `0.3` fillet; `bounds` to the post's length.
<!-- /section -->

### Fields — rocks

<!-- section: rocks | Rocks | a broken stone with its mineral grain: granite, slate, marble, quartzite, basalt or your own mix -->
`{ kind:'rock', center, size, rock, seed? }` is a broken stone, not a displaced blob: a block of big planar fractures, then `octaves` of chips at halving scales that break edges and corners along the CLEAVAGE of the mineral grain they start in (or conchoidally where the mineral has none), over a seeded grain field that also colours it. `size` is the longest extent in the manifest's units, and `unit` (`'cm'` by default like the workbench, or `'m'` / `'mm'`) tells the rock what one unit is. That matters because the grain has a real size: a 10 cm `granite` is speckled pink, white, grey and black with feldspar cleavage steps, and an 800 m one is the grains' mean tone with the same kind of silhouette.

- `rock` — a preset (`granite`, `slate`, `marble`, `quartzite`, `basalt`) or `{ modes:[[mineral, share], …], grain (metres), fabric?:{ normal:[x,y,z], scatterDeg? }, colors? }`. Minerals: quartz, orthoclase, albite, muscovite, biotite, augite, hornblende, olivine, calcite, halite; their cleavage angles come from their unit cells. A `fabric` aligns every grain (slate's mica), so the big breaks follow it; random grains break every way.
- `octaves` (0–6, default 4) — detail. Each octave halves the chip scale; keep the finest chip ≥ 3 grid cells (`size × 0.45 / 2^octaves` ≥ 3 × longest side ÷ `cells`), so raise `cells` with it. `octaves: 0` is the block alone: the far level of detail.
- `hurst` (default 0.8, fractured rock) — how much rougher the small scales are; `alpha` (0.3) the chip depth; `aspect` ([1, 0.8, 0.66]) the base proportions; `blockPlanes` (13); `grain` overrides the rock's (world units); `joints:{ above, prob? }` lets two steep joint sets and surface-parallel sheeting take the breaks larger than `above` world units (tors, blocky crags).
- `color` — `'grain'` (default: faces take the grain colour, averaged over a grid cell), `'mean'`, or `false` (the entry's `tint`). A rock is a bound with the right sign, never `exact`.

```
units: 'cm', fields: [{ cells: 96, terms: [{ id: 'rock', op: 'add', shape: { kind: 'rock', center: [0,0,0], size: 12, rock: 'granite', seed: 7 } }] }]
```
<!-- /section -->

### Fields — crystals

<!-- section: crystals | Crystals | a gem or a druse: quartz, amethyst, diamond, ruby, sapphire, tourmaline, opal; cuts, glow, clusters and a geode -->
`{ kind:'crystal', gem, center, size, cut?, axis?, spin?, unit?, glow?, cluster? }` is a gem, and it is PLACED, not blended: its faces are its lattice's planes (an exact polytope from the mineral's cell and point group), so the stone sits beside the rest of the field as its own exact solid and ops after it do not touch it. Every face carries a `crystal` tag. The World page shades it live (the crystal channel: glints, fire from three refracted wavelengths, total internal reflection, colour by how far light travels in the stone, dichroism, glow, opal's flashes), draws the light it throws on the surface under it (its print: shadow and caustic), and the `.glb` exports it as a transmissive material (KHR transmission, ior, volume, dispersion).

- `gem` — `quartz`, `amethyst`, `calcite`, `diamond`, `ruby`, `sapphire`, `tourmaline`, `opal`. `cut` — `natural` (the habit: quartz's pointed prism, calcite's rhomb, diamond's octahedron, corundum's barrel, tourmaline's trigonal prism; opal, amorphous, is a cabochon), `brilliant`, `cabochon`.
- `size` — the longest extent in the manifest's units; `unit` (`'cm'` by default, `'m'` / `'mm'`) says what a unit is, so a thin ruby path is pink and a long one red. `axis` — where the c axis points (default up); `spin` — degrees about it.
- `glow` (0–1) — the stone shines in its own colour whatever its optics say (a ruby glows by nature; this is the dial for a game's glowing geode), and spills a pool of that colour on the surface it grew from.
- `cluster: { count, seed, on, lengths:[min, max], tilt?, bury?, avoid? }` — a seeded druse instead of one stone (`tilt`: degrees 0–80 a stone may lean, 22 default; `bury`: 0–1 of its length set into the bed, 0.3 default): `on: { disc: { center, radius, normal? } }` grows them from a bed; `on: { ellipsoid: { center, radii, zMax? } }` lines a cavity's inner wall, growing inward (a geode). Lengths follow a power law: many small, a few large. `avoid: [{ center, radius }]` clears spots (for a hero stone, or a path for light); every other stone stays where it was.

```
units: 'cm', fields: [{ cells: 90, terms: [
  { id: 'shell', op: 'add', shape: { kind: 'ellipsoid', center: [0,0,0], radii: [12, 10.8, 9] } },
  { id: 'cavity', op: 'subtract', shape: { kind: 'ellipsoid', center: [0,0,0], radii: [9.8, 8.8, 7.2] } },
  { id: 'open', op: 'subtract', shape: { kind: 'box', center: [0,0,10], size: [40, 40, 20] } },
  { id: 'lining', op: 'add', shape: { kind: 'crystal', gem: 'amethyst', size: 3, glow: 0.55,
      cluster: { count: 200, seed: 9, on: { ellipsoid: { center: [0,0,0], radii: [9.6, 8.6, 7], zMax: -0.6 } }, lengths: [0.7, 3.6] } } },
  { id: 'heart', op: 'add', shape: { kind: 'crystal', gem: 'ruby', center: [0.5, -0.5, -5.2], size: 2.6 } } ] }]
```
<!-- /section -->

### Light rigs

<!-- section: light | Light rigs | lamps whose beams pass through crystals, targets that open a door, and a light puzzle -->
`crystalLight` (top level, beside `fields` and `movers`) places lamps whose beams pass through the crystals. Each gem does one thing to a beam, so a player can tell the stones apart by their light alone. It is game-directed, not physics (the stones' shading is the physics). The constants come from what each crystal does to real light, exaggerated so they read.

| gem | the beam |
|---|---|
| quartz (amethyst, sapphire: in their own colour) | leaves along the stone's c axis: turn the stone, steer the light |
| diamond | white fans into five colours in the plane ⟂ c; a coloured beam bends as one |
| calcite | splits into two parallel beams, polarized at right angles |
| tourmaline | passes only light polarized along c (of a calcite's two beams, one passes) |
| ruby | red passes; other light charges it, and it pulses a red laser along c |
| opal | throws colours whose hue is the angle; they change as it turns |

- `lamps: [{ at, aim | dir, color?, power?, width? }]` — `aim` is a point, `color` a `'#rrggbb'` (white by default); `width` defaults to a fraction of the stones' size.
- A crystal group of 12 stones or fewer acts; a larger one (a druse, a geode's lining) catches the light and glows where it lands. `crystals: { <group>: true | false | { op?, spread?, bend? } }` overrides either way: `op` (`relay`, `fan`, `twin`, `gate`, `charge`, `iris`) swaps what a stone does; `spread` and `bend` (degrees) shape a fan.
- Beams stop at the world's own geometry and pool where they land. A group a mover drives carries the light with it: a crystal on a toggle is a hand-turned mirror, and its print on the floor turns with it.
- `targets: [{ id, at, r, want?: { color?, min? }, toggles? }]` — a target catches beams. When what it catches satisfies `want` (a colour: `white`, `red`, `orange`, `yellow`, `green`, `cyan`, `blue`, `violet`; a power, 0.05 by default), it raises `lit` on the events bus (with the colour), and `dark` when it stops. `toggles` names a mover group with `states` it steps on when lit and back when dark: a door. Reactions and HUD banners read `lit` like any event.
- `budget: { depth?, beams?, maxLen? }`, `gain?` (how bright beams draw).
- The `.glb` carries a frozen frame (the beams and pools as emissive nodes, the brightest glows as point lights).

A light puzzle: a lamp, a brilliant fans it, a quartz in the green beam turns by hand (R), and green on the socket opens the door.

```
fields: [{ id: 'room', cells: 70, terms: [
    { id: 'back', op: 'add', shape: { kind: 'box', center: [0,13,5], size: [40,1,10] } },
    { id: 'prism', op: 'add', shape: { kind: 'crystal', gem: 'diamond', cut: 'brilliant', center: [8,0,3], size: 2.2 } },
    { id: 'mirror', op: 'add', shape: { kind: 'crystal', gem: 'quartz', center: [-0.24,0.59,3], size: 1.8, axis: [0.9,0.43,0.03] } } ] },
  { id: 'door', terms: [{ id: 'door', op: 'add', shape: { kind: 'box', center: [1.3,12.3,4], size: [4.4,0.6,8] } }] }],
movers: [
  { group: 'mirror', basePos: [0,0,0], turn: { axis: [0,0,1], center: [-0.24,0.59,3], absolute: true }, states: [0, 0.785, 1.571, 2.356], key: 'r' },
  { group: 'door', basePos: [0,0,0], slide: { axis: [0,0,1] }, states: [0, -7.6], click: false }],
crystalLight: { lamps: [{ at: [22,-1,3.4], aim: [8,0,3] }], crystals: { prism: { spread: 70, bend: 0 } },
  targets: [{ id: 'socket', at: [-5.69,11.9,3.33], r: 0.9, want: { color: 'green' }, toggles: 'door' }] },
events: { reactions: [{ on: 'lit', match: { source: 'socket' }, do: 'set', var: 'open', to: 1 }], hud: [{ on: 'lit', text: 'The door opens' }] }
```
<!-- /section -->

### Fields — domain operators

<!-- section: domain-ops | Domain operators | repeat a feature on a grid or a circle, transform, twist, bend, taper, elongate, a shaped cutter such as a D-bore -->
Ops, not shapes: they apply to whatever the term list has built so far, or — with a nested `terms` list — to a SUB-SOLID that is then combined in (`combine: 'add' | 'subtract' | 'intersect'`, default `add`, with `blend`). That is how a feature is repeated without repeating the part: the bolt circle is ONE bore, repeated, subtracted. Group ids survive (every instance of the bore is still `bore`, and a `transform` moves the group with the geometry), so `{ group: 'bore' }` still selects every hole. Warps act about the ORIGIN / the axis line through it: author the sub-solid there, then `transform` it into place.

- `{ op:'transform', translate?, rotate?:[rx,ry,rz], scale?: s | [sx,sy,sz], mirror?: 'x'|'y'|'z', terms?, combine?, blend? }` — a rigid move (rotation in degrees, Rz·Ry·Rx like the assembler; applied scale → mirror → rotate → translate). Exact under a uniform scale.
- `{ op:'repeat', spacing:[sx,sy,sz], count:[nx,ny,nz], terms?, … }` — a COUNTED grid of instances centred on the original (a grille, a hole pattern, a colonnade), bounded, so bounds stay tight. `{ op:'repeat', polar:{ axis?:'z', count, radius? }, terms?, … }` — instances around an axis; `radius` pushes the original out along the first perpendicular axis first (the bolt circle's pitch radius). Exact while instances do not overlap.
- `{ op:'twist', axis?:'z', turns }` — `turns` full rotations across the solid's extent along `axis`. `{ op:'bend', axis?:'x', radius }` — bend along `axis` into an arc of `radius`, curving toward the next axis (x→y, y→z, z→x). `{ op:'taper', axis?:'z', from, to }` — scale the cross-section linearly from `from` at the low end to `to` at the high end. After a warp the field is a bound with the right sign, not an exact distance: raise `cells` or `round` less.
- `{ op:'elongate', by:[ex,ey,ez] }` — stretch the core by a flat span of these half-lengths (a sphere becomes a capsule, a torus a stadium ring). Exact.
- A domain op with a nested `terms` list may open the list (the sub-solid is the first solid).
- **A shaped cutter (a D-bore, a keyed hole, a slot with a flat):** build the cutter as a nested sub-solid and subtract the whole thing. `{ op:'transform', translate:[0,0,0], combine:'subtract', terms:[ { id:'bore', op:'add', shape:{ kind:'sweep', path:[[0,0,-1],[0,0,10]], radius:3.05 } }, { id:'flat', op:'intersect', shape:{ kind:'box', center:[0,-8.5,5], size:[20,20,24] } } ] }` — the cylinder ∩ the box is the D (the box's face at y = 1.5 is the flat), subtracted from the body. A `transform` needs a move, so a zero `translate` is the grouping. Exact under `exact: true`.

Worked example — the flange again, six bolts as one repeated bore, a tapered hub:

```
fields: [{
  cells: 96,
  terms: [
    { id: 'disc', op: 'add', shape: { kind: 'lathe', axisFrom: [0,0,0], axisTo: [0,0,1.2], profile: [{ t: 0, radius: 6 }, { t: 1, radius: 6 }] } },
    { op: 'taper', axis: 'z', from: 1, to: 0.8, combine: 'add', blend: 0.4,
      terms: [{ id: 'hub', op: 'add', shape: { kind: 'lathe', axisFrom: [0,0,0], axisTo: [0,0,3], profile: [{ t: 0, radius: 2.4 }, { t: 1, radius: 2.4 }] } }] },
    { id: 'bore', op: 'subtract', shape: { kind: 'sweep', path: [[0,0,-1],[0,0,4]], radius: 1.2 } },
    { op: 'repeat', polar: { count: 6, radius: 4.5 }, combine: 'subtract',
      terms: [{ id: 'bolt', op: 'add', shape: { kind: 'capsule', a: [0,0,-1], b: [0,0,3], radius: 0.45 } }] }
  ],
  material: 'steel'
}]
```
<!-- /section -->

## Frames — timber on centrelines

<!-- section: frames | Frames — timber, steel, concrete and masonry | a timber frame, post and beam, kigumi or a braced bent: members, stock, species, cut, finish; steel sections, concrete and rebar; brick walls, paving and slates; the carpentry joints and the span and assembly report -->
A `frames` entry is carpentry: members laid on centrelines the way a frame is drawn, joints that cut them where they meet, and each member wearing the figure its cut would show in a real log. Lengths are in the entry's `unit` (`'cm'` by default).

- **members** — `{ id, from, to, stock, up?, species?, finish?, tint?, cut?, log? }`. `stock` is `[width, depth]` or a named size: `2x4` … `8x10` (dressed, so a 2x4 is 3.8 × 8.9 cm), `3.5sun`, `4sun`, `5sun` (Japanese post sections), `nuki`, `kusabi`. `up` is the way the depth faces (default: up for a level member, +y for a post). `from` is the butt: a post stands the way its tree grew.
- **species** — `oak`, `ash`, `keyaki`, `pine`, `douglas-fir`, `spruce`, `hinoki`, `sugi`, and the furniture hardwoods `walnut`, `cherry`, `maple`, `beech`, `birch`. Each carries its figure (latewood, oak's pore band and ray fleck, sugi's red heart) and its numbers: density, stiffness, strength and shrinkage.
- **cut** — where the section sat in its log: `boxed-heart` (the pith inside; the default for timbers), `free-of-heart`, `flat` (cathedral figure, cups; the default for boards), `quarter` (straight stripes, oak's fleck, stays flat), `rift`, or `{ offset:[a,b], angle }` in metres. `log: { age?, ringMm?, knots?: 'clear'|'few'|'normal'|'many', clearBelow?, spiral?, seed? }` shapes the log itself; left out, it is sized to the section and seeded from `seed`.
- **finish** — colour is a finish over the figure, never baked into it: `raw`, `oil`, `wax`, `bengara`, `sumi`, `kakishibu`, `urushi`, `yakisugi` (grain shows through), `gofun`, `limewash` (cover it), or `{ stain:'#rrggbb' }` / `{ paint:'#rrggbb' }`. `tint` replaces the species' colour and keeps the figure. Restaining reuses every texture; paint and `figure:'flat'` draw one colour with no texture (`'coarse'` halves the texture size).
- **steel and concrete** — a member with `section: 'W8x31' | 'IPE300' | 'HEA200' | 'PFC150' | 'L75x6' | 'SHS100x6' | 'CHS114x6' …` is steel (its depth faces `up`; finish `mill`, `primer`, `galvanized`, `weathering`, `stainless`, `{ paint }`). `material: 'concrete'` with `stock: [w, d]` is concrete with its cage (`rebar: { top?, bottom?: [n, ⌀], ring?, ties?: [⌀, spacing], mesh?, cover? }` in mm, a default cage when left out, `false` for none); `xray: true` on the frame shows the cage through it.
- **masonry** — a frame may carry `walls`, `paving`, `slates` (members optional). A wall: `{ from, to, height, bond?: 'stretcher'|'english'|'flemish'|'header'|'stack', unit?: 'uk'|'us'|'roman'|'japanese'|'cmu'|'ashlar'|{ l, w, h, j } (mm), body?: 'red'|'buff'|'blue'|'stock'|'gault'|'brown'|'#hex', stone?, mortar?, joint?: 'flush'|'struck'|'raked', lintel?: 'soldier'|'stone', openings?: [{ at, width, height, sill? }] }` — `from`/`to` run along the wall's foot, openings snap to the course gauge. Paving: `{ origin, size:[a,b], tile?: [l,w,t] mm, pattern?: 'stack'|'running'|'herringbone'|'basketweave', stone?, grout?, gap? }`. Slates: `{ eave:[p,q], pitch, run, side?: 1|-1, slate?, headlap? }`. Stones: `marble-carrara`, `marble-calacatta`, `marble-verde`, `marble-nero`, `granite`, `granite-pink`, `granite-black`, `slate`, `slate-purple`, `slate-green`, `slate-riven`, `sandstone`, `concrete`.
- **detail** — `full` (default here), `boxes` (plain boxes in their mean colour, joints reported not cut), `sparse`; a masonry entry's own `detail`: `units` (default), `surface` (the wall one slab wearing its bond), `mass` (its far colour).
- **joints** — `{ type, a, b, …options }`. Author members centreline to centreline and the joint makes the shoulder:
  - `mortise-tenon` — a's end into b's side; `through?`, `pegs?` (default 1). A brace's shoulder is cut on the skew.
  - `hozo` — the kigumi short tenon (a post into the beam above); `pin: true` adds a komisen.
  - `nuki` — a runs through b in a slot, locked by a kusabi wedge; `drive: 'from'|'to'`. Extend a past both faces.
  - `kanawa-tsugi` — the splice: a's `to` end on b's `from` end, one line, same section; a lapped Z with a lip each end and a shachi key.
  - `lap` (crossing members halved) and `notch` (a takes b's shape: a bird's-mouth on a plate, a housed joist).
  - `bolted` (end plate and four catalog M20s sized to the grip, washers and nuts), `welded` (trimmed to b's face), `base-plate` (a column's foot and anchors; `b` optional).
  - furniture joints: see "Frames — furniture" below.
  Joints are cut by the exact kernel; without it the members draw as plain boxes and the mint says so.
- **the report** — `stats.frames[i]` gives each member's log, cut and **movement** (how much it shrinks, which face cups, whether a boxed heart checks), each joint's sizes (tenon, relish past the peg), a **span** check on level members (deflection against span/300, stress against a third of the clear-wood strength, `load` kN/m live; braces not counted), and the **assembly** order in which the members slide together, or the member that locks and by how many degrees. All advisory: a braced Western bent reports a 45° lock because framers seat it by flexing it; a kigumi bent slides together. `explode` (a distance) pulls every member and pin back along the way it seats. `teardown` takes the piece apart in its manual's order: `true` (or `'exploded'`) is the exploded still at 12% of the piece's largest side; `'assemble'` / `'disassemble'` play it in the World step by step (0.6 s each), so `forge_motion` records it; `{ show, at?, seconds?, distance? }` overrides a default (`at`: a still after that many steps undone). It supersedes `explode`.

```
units: 'cm', frames: [{ species: 'hinoki', members: [
  { id: 'post-l', from: [0,0,0], to: [0,0,282], stock: '4sun' }, { id: 'post-r', from: [300,0,0], to: [300,0,282], stock: '4sun' },
  { id: 'hari', from: [-30,0,282], to: [330,0,282], stock: [12,24], species: 'sugi' },
  { id: 'nuki', from: [-15,0,150], to: [315,0,150], stock: 'nuki' } ],
  joints: [ { type: 'hozo', a: 'post-l', b: 'hari', pin: true }, { type: 'hozo', a: 'post-r', b: 'hari', pin: true },
            { type: 'nuki', a: 'nuki', b: 'post-l' }, { type: 'nuki', a: 'nuki', b: 'post-r', drive: 'to' } ] }]
```
<!-- /section -->

### Frames — furniture: panels, boards and fittings

<!-- section: furniture | Frames — furniture | a bookcase, cabinet, wardrobe, shelving, flat-pack carcass, table or chair: builds, box members, boards (MFC, MDF, plywood), cam-lock, dowel, dado, dovetail, hinge and slide joints, hardware, the furniture report (tip-over, racking, shelf sag, cut list), a print kit and the assembly manual -->
The same `frames` entry builds furniture. Author casework as boxes and let the joints place the hardware.

- **a build** — `build: { type: 'carcass' | 'table' | 'chair', …dials }` on the frame writes the members and joints for you (appended to any you write; `stats.frames[i].build.expanded` holds them to copy and edit). Dials are in the frame's unit; defaults are the usual mm sizes.
  - `carcass: { w, h, d, t?, material?, joinery?: 'kd'|'confirmat'|'dowel'|'dado', plinth?, back?: 'groove'|'nailed'|'none', shelves?, fixed?, doors?: 0|1|2, hinge?, drawers?, drawerHeight?, partition?, finish?, edges? }` — doors hang on concealed hinges, drawers are boxes on ball-bearing slides (each built first, its front screwed on last), a wide carcass gets a middle partition so no shelf spans more than about 700 mm.
  - `table: { w, d, h, top?, leg?, apron?, apronT?, setback?, overhang?, species?, finish?, joinery?: 'mortise-tenon'|'dowel' }` — tenons sized to stop short of each other in the legs, the top on angle brackets.
  - `chair: { w?, d?, seat?, back?, leg?, species?, finish?, seatMaterial? }` — mortise-and-tenon frame, a notched seat on brackets.
- **a box member** — `{ id, box: { min, max }, grain?: 'x'|'y'|'z', …material }` instead of `from`/`to`/`stock`: the grain runs the longest side, the thinnest side is the thickness. Front is −y.
- **boards** — `material: 'particleboard' | 'mfc' | 'mdf' | 'plywood' | 'osb' | 'hardboard'`, each with its figure (chips and a coarse core on a raw particleboard edge, plywood's rotary face and plies, OSB's strands), density, stiffness, creep and screw holding. `mfc` wears a white decor (`finish: { paint }` for another) with its edges banded; `edges: { front: 'abs' | 'none' | { paint }, back, top, … , all }` bands or bares an edge. Timber in a furniture frame is clear stock (no knots) unless its `log` asks.
- **joints** — edge meets face (the face member is the one whose thinnest side is square to the contact; fittings sit 37 mm in from each end, `spacing` mm apart at most):
  - `cam-lock` — cam in the edge member's hidden face (`face` to choose), bolt in the face member, a dowel beside each (`dowels: false` for none), a lone cam on a short contact (a plinth) included.
  - a member joined at one place from both faces (a partition with a shelf each side): the second joint's fittings move along the contact until 3 mm of board stays between the holes.
  - `dowel`, `confirmat`, `screwed` (`screw: 'wood-4x30'` or picked to bite), `bracket` (`bracket: 'bracket-L40'`, `face`), `dado` (a housing a third deep), `groove` (a back or bottom authored into the grooves it sits in), `shelf-pin` (a is the shelf).
  - `dovetail` (a carries the tails, b the pins; the two boards overlap at the corner; `tails`, `slope` — 1:6 softwood, 1:8 hardwood) and `finger` (a box joint; `fingers`, odd).
  - `hinge` (a is a door, b the side it hangs on: cups, arms and plates, more hinges on a taller door) and `slide` (a is a drawer side 12.7 mm from b, the carcass side).
  - `glue: true` makes a dowel, screw, confirmat or dado joint rigid; `mortise-tenon` takes `depth` (mm) to shorten a tenon.
  - `group: 'name'` on members builds them together first (a drawer) and puts them in as one.
- **hardware** — every fitting is a catalog part (`M6x30-hex|socket|button|csk`, `nut-M6`, `washer-M6`, `wood-4x30`, `confirmat-7x50`, `dowel-8x35`, `cam-15`, `shelf-pin-5`, `bracket-L40` …) that cuts the hole it needs: clearance, pilot for what it bites into, countersink, cam bore.
- **the furniture report** (`stats.frames[i].furniture`, all advisory): mass and centre of mass; **tip-over** (standing; a child pulling on tall, narrow storage; drawers two-thirds out with a child's weight on the top one — "fix it to the wall"); **racking** per upright plane (a fastened panel or two rigid joints holds it square; a carcass with no back does not); **interference** (overlapping bodies, tenons colliding in a leg, fittings whose holes meet inside a member); **fasteners** (one that pokes out, bites short, or is a plain screw into a particleboard edge); the **hardware** list and tools; a **cut list** nested onto standard sheets; the flat-pack carton. Shelves are checked for sag under `shelfLoad` kg/m (default 30, a row of books; per member too): span/600 now, span/300 as it creeps. A piece that cannot go together one part at a time reports the **sub-assemblies** it is built in (a table's end frame).
- **a print kit** — `layout: 'kit'` lays every part flat on the grid (thinnest side up, `kitGap` apart) with its joints cut and the bought fittings left out, so `export_model` prints a model of it as a kit to glue up (`target_mm` or `scale` for its size). `stats.frames[i].kit` lists where each part lies.
- **its manual** — gather the minted piece into a stash (`sketch` item) and cook `instruction_manual`: a workbench with `frames` writes its own wordless A4 pages — cover, inventory with every fitting at 1:1, one page per step (fittings first, then parts in the order they seat, cams turned, a wall anchor if it tips). `metadata.manual: false` on the item keeps it one diagram.

```
units: 'mm', frames: [{ id: 'bookcase', unit: 'mm', members: [
  { id: 'side-l', box: { min: [0,0,0], max: [18,300,1800] }, material: 'mfc' }, { id: 'side-r', box: { min: [782,0,0], max: [800,300,1800] }, material: 'mfc' },
  { id: 'top', box: { min: [18,0,1782], max: [782,300,1800] }, material: 'mfc' }, { id: 'bottom', box: { min: [18,0,60], max: [782,300,78] }, material: 'mfc' },
  { id: 'back', box: { min: [12,282,72], max: [788,285,1788] }, material: 'hardboard', grain: 'z' } ],
  joints: [ { type: 'cam-lock', a: 'top', b: 'side-l' }, { type: 'cam-lock', a: 'top', b: 'side-r' },
            { type: 'cam-lock', a: 'bottom', b: 'side-l' }, { type: 'cam-lock', a: 'bottom', b: 'side-r' },
            { type: 'groove', a: 'back', b: 'side-l' }, { type: 'groove', a: 'back', b: 'side-r' },
            { type: 'groove', a: 'back', b: 'top' }, { type: 'groove', a: 'back', b: 'bottom' } ] }]
```
<!-- /section -->

### Frames — couches and upholstery: soft parts, cloth and covers

<!-- section: upholstery | Frames — couches and upholstery | a sofa, cushion, pillow or padded bench: the sofa build, soft parts, cloth and weave drafts, covers and the seating report -->
- **a sofa** — `build: { type: 'sofa', seats?: 1–4, seatW?, seatH?, seatD?, backH?, arms?: 'track'|'rolled'|'none', armW?, armH?, legH?, cushions?: 'loose'|'bench', back?: 'loose'|'tight'|'tufted', pillows?, fill?, fabric?, piping?, species?, joinery?: 'kd'|'glued' }` writes a hardwood seat box with corner blocks, sinuous springs clipped across it, legs on hanger bolts, plywood arms and back, and the padding and cushions. A `kd` sofa is four upholstered sections (base, arms, back) bolted together (`insert-bolt`: an M8 through one into a threaded insert in the other); its manual shows each section as one part.
- **soft parts** — `soft: [{ id, kind, box, … }]` on any frame, fluffed from the field primitives (Fields above) and surfaced as a mesh: `cushion` (`style: 'boxed'|'knife'|'bench'`, `crown`, `round`, `piping: true|'#hex'`, `tufting: { pattern: 'diamond'|'grid', rows, cols, depth? }`), `pillow` (every edge a seam), `bolster`, `pad` (padding over a member; `roll: true|'left'|'right'` for a rolled arm), `custom` (`terms` in the frame's unit about the box's centre — write your own form). Any: `tilt` (degrees, a back cushion leans back), `fill` (`foam-hr40|foam-hr35|foam-30|fibre|feather`), `fabric`, `on` (what it rests on), `rest: 'down'|'back'`, `group`. A soft part carries no load and takes no joint; it goes in last, the way it rests.
- **views** — `view: 'finished'` (default with soft parts: members the padding hides are left out of the faces; bolts the owner drives stay) or `'frame'` (the bare frame, springs and all). `softCell` sets the mesh's grain (about 20 mm).
- **cloth** — `fabric` on the frame (or a soft part): a preset (`linen`, `canvas`, `twill`, `herringbone`, `houndstooth`, `gingham`, `tartan`, `ticking`, `velvet`, `boucle`) or a weave draft `{ weave: 'plain'|'basket'|'satin'|'twill-2/2'|'twill-2/1'|'twill-3/1'|'herringbone', warp: ['#1d2a44', 4, 'cream', 4], weft?, threadMm?, rollMm?, martindale? }` — the colour order in each direction and the weave make the pattern (houndstooth IS a 2/2 twill in fours). It textures the World view (the stripe runs from the seat down the border) and prints as an SVG swatch in colour, as a weaver's draft, or in hatched tones. `railroad: true` turns the cloth so its width runs along the sofa.
- **what the report adds** — `soft` (each part's size, fill, mass, the foam block to cut, how far a seat sinks under a sitter), `covers` (per cloth: pieces with seam allowance, laid on the roll with the pattern matched, the metres, bias strips for the piping), and `furniture.seating`: seat height and the height a sitter sits at, depth, back angle, arm height, width a sitter against the trade's usual ranges; seat foam density; spring gauge and pitch; tall legs on one hanger bolt; tipping when perched on, leaned back on hard, or sat on an arm. The seat rails carry their sitters (a member `load`, kN/m, like the frame's).
- **its manual** — soft forms drawn in cross-contour hatching (darker cloth, more hatch), tufting's pleats as lines; cushions go in last; it ends with the cloth (a swatch at 1:1 in one ink, the draft at 8:1, the metres) and the cutting layout on the roll.

```
units: 'mm', frames: [{ id: 'sofa', unit: 'mm', build: { type: 'sofa', seats: 3, back: 'tufted', arms: 'rolled' }, fabric: 'velvet' }]
units: 'mm', frames: [{ id: 'bench', unit: 'mm', members: [ /* a plywood bench */ ],
  soft: [{ id: 'pad', kind: 'cushion', box: { min: [0,0,450], max: [1200,400,510] }, piping: '#222222', on: 'seat' }],
  fabric: { weave: 'twill-2/1', warp: ['navy', 6, 'cream', 14, 'navy', 2, 'cream', 14], weft: 'cream' } }]
```
<!-- /section -->

## Drapes — hanging cloth

<!-- section: drapes | Drapes | a cape, robe or banner as hanging cloth: anchor, hang, drop, flare, hem -->
An OPEN two-sided sheet with real folds, sag, and a pin→free billow (the wave-field specialized into cloth) — so cloth is never faked with thin flat extrudes. It drapes over ANY part of the object.

- `anchor` (required) — EXACTLY TWO points ([x,y,z] or {x,y,z}): the pinned top edge (e.g. the two shoulder points for a cape).
- `hang` — `'back'` (default) or `'front'`.
- `back` (default 1) — standoff off the object. `drop` (default 3) — how far the hem swings past `back`. `flare` (default 1.32) — widens the hem about its midpoint. `hemZ` (default = anchor-height × 0.16) — absolute hem height; set it to the ground for a floor-length robe. `spread` (default 1; >1 fans a narrow edge into a wide cape) — widens the top edge. `pinToFree` (default true) — keeps the pinned edge still while the hem billows.
- `tint` / `material` — shade it like any monomer (satin, velvet, …).
<!-- /section -->

## Reliefs — raised outlines

<!-- section: reliefs | Reliefs | an embossed nameplate, wordmark, logo or seal raised off a surface: an SVG path or text, size, depth and bevel -->
A 2D outline raised off a base plane into bevelled geometry — an ADDITIVE emboss, never a subtractive cut. Embossed nameplates, wordmarks lifted off a panel, a seal struck onto a lathe disc.

- `shape` — the outline source: `{ path: '<svg d>' }` (logo/icon/symbol) OR `{ text: '…', font?: '<path-to-ttf>' }` (font-carved letters; counters become real holes).
- `size` — literal size the normalized outline maps to, in manifest units (cap-height for text; largest dimension for a path). depth/bevel scale with it, so proportions hold.
- `anchor` ({x,y,z}) — where the outline plane sits (the surface the relief rises from). Sink it ~0.1 below a base top so the buried back cap does not z-fight the base.
- `normal` ({x,y,z}, default {x:0,y:0,z:1}) — raise direction; point it at a lathe wall/cap normal to emboss onto a turned form. `up` ({x,y,z}, default {x:0,y:1,z:0}) — in-plane glyph vertical.
- `style` — `{ depth, bevel, bevelSteps, weight, blocky, slant, tracking, curveSteps }` (depth/bevel in normalized outline units, scaled by `size`).
- `tint` / `material` — a bronze plaque or gold seal is a relief + a metal material.
<!-- /section -->

## Shells — parametric polyhedra

<!-- section: shells | Shells | a geodesic dome, a d20, a soccer ball or a faceted housing with inset panels and ports: the solids, face selectors, the panel ops and the sensor-shell example -->
A POLYHEDRON, given by name and size. The other five monomers sweep a profile — they answer "what silhouette, swept where". A shell answers a different question: "what is the FACE LAYOUT". No sweep produces a geodesic dome, a d20 or a soccer ball, because the identity of those objects is their topology.

- `solid` (required) — `tetrahedron` | `cube` | `octahedron` | `dodecahedron` | `icosahedron` | `truncated_icosahedron` (the soccer ball: 12 pentagons + 20 hexagons) | `geodesic`.
- `radius` (required) — the CIRCUMradius: the distance from the center to a VERTEX, in manifest units. Faces sit closer than that, so a shell's bounding box is smaller than `2 × radius` — an icosahedron spans 1.70×radius, a dodecahedron 1.79×. Seat it on the grid by its bounding box, not by `center.z = radius`; the mint's float/sink warning will tell you if you missed.
- `center` ({x,y,z}, default origin) — where the solid's center sits (z is up).
- `orient` ([rx,ry,rz] degrees, applied Rz·Ry·Rx) — turn the solid, e.g. to put a pentagon on top.
- `frequency` (int, `geodesic` only, default 1, max 8) — class-I subdivision. Face count is 20 × frequency²: freq 2 → 80, freq 4 → 320, freq 8 → 1280. Keep it ≤4 for a live orbitable world.
- `tint` / `material` — same as every monomer (tint = albedo, material = finish).
- `group` (default `'shell'`) — the tag every face of this shell carries, so ops and later shells can select it.
- `open` — a face SELECTOR (below) whose faces are CUT AWAY: a dome is a shell minus its lower band, a cutaway is a shell minus one face.
- `ops` — an ordered list of per-face OPERATIONS (below).

### Selecting faces

`open` and every op's `select` take the same selector object. Say WHICH faces you mean semantically — never by hand-numbered index, which changes meaning the moment anything else does. Keys AND together; omit them all (`{}`) to mean every face.

- `facing` — `'+x'|'-x'|'+y'|'-y'|'+z'|'-z'` or `[x,y,z]`, with `within` (degrees, default 45) as the acceptance cone.
- `ring` — `'equator'|'top'|'bottom'`, with `band` (fraction of the model's height, default 0.15) as the band's thickness.
- `sides` — polygon corner count: `5` → the pentagons, `6` → the hexagons.
- `group` — an existing face tag (including one an earlier op created).
- `near` + `count` — the N faces whose centers most face a direction. **This is the reliable way to say "the top one".** A cone (`facing:'+z', within:20`) depends on the solid happening to have a face pointing that way — a default-oriented truncated icosahedron's nearest faces sit at 20.9°, so a 20° cone selects nothing and the mint refuses. `near` always returns your N. Narrow it FIRST when a later op has already added geometry — after an inset+extrude, `{ near:[0,0,1], count:1 }` alone can land on a rim quad that happens to sit higher than the panel it frames, so say `{ group:'panel', near:[0,0,1], count:1 }`.
- `every` — keep every Nth of whatever survived (`{ sides: 5, every: 3 }` → every third pentagon).
- `not` / `and` — a nested selector to exclude or intersect with.

A selector that matches nothing is refused at mint (with a readout of the groups and polygons actually present), never silently skipped.

### Ops — the panel-module language

Ops run in ORDER, each seeing the previous one's output. That is the mechanism: each op TAGS what it emits, and the next op selects on that tag. Read an op list top-down and it describes the object.

- `{ op:'inset', select, by | ratio, group?, rimGroup?, tint?, rimTint?, material? }` — shrink the face toward its own center, emitting a smaller panel (tagged `inset`) plus the rim ring connecting it to the original boundary (tagged `rim`). `by` is an absolute distance every edge moves inward; `ratio` is a size-independent fraction. The original face is replaced.
- `{ op:'extrude', select, by, group?, sideGroup?, tint?, sideTint?, material?, sideMaterial? }` — push the face along its own normal, emitting the moved cap (tagged `panel`) plus its side walls (tagged `wall`). A negative `by` recesses it into a pocket.
- `{ op:'recolor', select, tint?, material?, group? }` — change colour, finish, or tag with no change to geometry. Cheap, and it does most of the visual work.
- `{ op:'port', select, radius, depth, sides?, group?, tint?, material? }` — seat a cylinder on the face center along its normal (tagged `port`). ADDITIVE: the host face survives. A negative `depth` sinks the port into the face.

Ops are surface operations, not booleans — `port` seats a cylinder ON a face, it does not drill through the shell. To actually cut, pocket, or bore, author the part as a `fields` monomer (below), or name the parts in `cuts` and the workbench does the rewrite for you; either way it is composition in field space, edges rounded to about a grid cell. For a sharp machined boolean, `export_model union:true` (Manifold) unions shells at export, and a Blender cut is the last resort.

## Worked example — a faceted sensor shell

A soccer-ball shell whose hexagons become raised steel panels, with a scatter of cyan pentagons and a socket on the up-facing panel:

```
{
  kind: 'workbench',
  title: 'sensor shell',
  spec: {
    shells: [{
      solid: 'truncated_icosahedron',
      radius: 12,
      center: { x: 0, y: 0, z: 12 },
      tint: '#e8e6e0',
      material: 'plaster',
      ops: [
        { op: 'inset',   select: { sides: 6 },              ratio: 0.2 },
        { op: 'extrude', select: { group: 'inset' },        by: 0.8, material: 'steel' },
        { op: 'recolor', select: { sides: 5, every: 3 },    tint: '#39c2d7', material: 'glass' },
        { op: 'port',    select: { group: 'panel', near: [0, 0, 1], count: 1 }, radius: 1.2, depth: 1.6, material: 'gunmetal' }
      ]
    }],
    units: 'cm'
  }
}
```
<!-- /section -->

## Assembly — relative stacking

For a vertical multi-part object (candlestick, lamp, vase, dumbbell, spindle), prefer `assembly` over hand-placed axes. Declare each part by `height` + `profile` and the running z is computed so each part seats flush on the one below. It lowers to `lathes`/`extrudes`/`lofts`/`fields` and merges with the explicit arrays, so a mug = an assembled lathe body + an explicit swept handle.

- `parts` (array, min 1) — ordered bottom→top. Each: `{ kind: "lathe"|"extrude"|"loft"|"field", height (axis length along z, >0), profile (lathe: [{t,radius}]; extrude: {rect|points}) or stations (loft: [{t,profile,roll?}] — a stacked loft runs straight up the stack axis; curved lofts stay in the explicit array, like sweeps) or terms (field: author the terms with z from 0 up to `height`; the stack translates the whole solid), id? (name for on), on? ("ground" | an earlier part id/index; default = previous part), gap? (lift above support, default 0), offset? ([dx,dy] off the stack axis, default [0,0]), radial? ({ count, radius, startAngle?, center? } — ring N copies around a circle), mirror? ("x"|"y"|"xy" — reflect the offset into corner copies), + any monomer passthrough (tint, material, harmonics, wrap, wallThickness, openFace, …) }`. Use `radial` OR `mirror`, not both; `offset:[a,b], mirror:"xy"` → 4 legs. A part `on` a replicated part still seats on its single top.

## Cuts — booleans between named monomers

<!-- section: cuts | Cuts | bore, subtract or intersect named lathes, extrudes and sweeps without rewriting them as fields; edge rounding and `exact: true` -->
`assembly` says how parts STACK; `cuts` says which parts take material AWAY from which. Give the monomers an `id`, then name them — a flange composed as a lathe, its bolt circle as sweeps, and one line that bores the holes:

```
lathes: [{ id: 'flange', axisFrom: { x: 0, y: 0, z: 0 }, axisTo: { x: 0, y: 0, z: 1.2 }, profile: [{ t: 0, radius: 6 }, { t: 1, radius: 6 }], material: 'steel' }],
sweeps: [{ id: 'bore', path: [[0, 0, -1], [0, 0, 3]], radius: 1.2 },
         { id: 'b1', path: [[4.5, 0, -1], [4.5, 0, 3]], radius: 0.45 },
         { id: 'b2', path: [[-4.5, 0, -1], [-4.5, 0, 3]], radius: 0.45 }],
cuts:   [{ id: 'bolts', from: 'flange', subtract: ['bore', 'b1', 'b2'], cells: 96 }]
```

- `cuts` (array) — each `{ id?, from, subtract | intersect: [ids], cells?, blend? }`. `from` is the body; `subtract` takes each operand out of it; `intersect` keeps only what is inside both. Exactly one verb per cut.
- **What happens.** The named monomers LEAVE their arrays and come back as ONE `fields` entry — `add` the body, then `subtract` / `intersect` each operand — keeping the body's `tint` / `material`. The recipe stores the cut, not the rewrite: move a bore with `update_sketch` and the part re-cuts. The readout shows the cut as one field part (`cut`, `from`) because the flange with holes IS one part now; `stats.cuts[]` lists what each cut consumed.
- **Reach.** Lathes, solid extrudes, sweeps (a subtracted sweep is a round-ended bore — run its path a little past both faces), and fields (nested whole, their inner groups kept). No field twin, so refused by name at mint: lofts, shells, drapes, reliefs, a shelled (`wallThickness`) or tapered (`endProfile`) extrude, a wrapped lathe / extrude.
- `id` (default `cut:<from>`) names the cut part. Its faces carry `group: <operand id>`, and a LATER cut can name it as `from` or as an operand — a cut of a cut. A monomer joins one cut; to go further, cut the cut's id.
- `cells` (16–128, default 64) and **the ceiling**: this is the field solid's boolean, so every cut edge rounds to about one grid cell (the cut part's longest side ÷ `cells`). `stats.cuts[].edge_round` says the number in units and the mint warns with it. A 3 mm hole at true scale wants 96–128. **`exact: true` on the cut** composes it with Manifold instead — a sharp lip, exact size, `segments` for the facets, no `blend` (an exact cut has no blended rim). A toleranced fit is still a B-rep tool's (`translate_modeler_lingo` → `precision cad`).
- `blend` (units) fillets the cut rims.
- **The advisory sees it.** A subtracted sweep's or lathe's diameter is a BORE: a hole under the printer's floor is a `tiny_feature` that will close up, not a strut that prints as a thread.
<!-- /section -->

## Builds — arms named by intent

`build: { type: 'equipment', item, style, dials?, parts?, gem?, seed? }` expands, on every read, into the lofts, lathes, sweeps, extrudes and fields of a dagger, sword, greatsword, staff, bow or shield, merged before any monomers you write yourself (a hand-made part beside a built item). The recipe stores only the words, stamped with the version of the laws they were minted under, and `stats.equipment` reads out the focal and the sockets. The kind `equipment` mints one directly; its card (`equipment`) holds the dials, the laws and the slots.

## Materials, units, framing

> **DCC handoff caveat.** `material` presets bake a shading response (ambient /
> diffuse / specular / opacity) INTO the exported vertex colours, because the
> runtime is unlit. Re-lighting that mesh in Blender or another DCC therefore
> DOUBLE-SHADES it — a `glass` drum exports as a dark navy band rather than a
> pale one, and no amount of scene lighting recovers it. If the destination is
> a lit external render, use a plain `tint` and let the DCC supply the response.
> Verified by A/B: identical geometry and lighting, `material:'glass'` removed,
> dark navy → bright pale.


- `material` (any monomer) — a named finish, a `'#hex'` (satin-tinted), or `{ preset, ...overrides }`. Named rows: gold / steel / chrome / bronze / silver / copper / gunmetal (metals — live specular in /world, real PBR metallic in the model export) · matte / plaster / stone / wood / rubber / plastic / satin (soft) · glass / neon / cel (stylized). Plain words resolve to a row (ceramic / porcelain / glazed → satin, iron → gunmetal, aluminium → steel, brass → bronze, marble / concrete → stone, clay → plaster, fabric / cloth / paper → matte, leather → rubber); anything else is rejected at mint.
<!-- section: finishes | Metal surfaces and toon | a part that must read as real metal (metal, finish, toolpath, oxide film, Damascus pattern-welding), cel shading with ink outlines, and studio lighting and group finishes for static hard-surface parts -->
For a product study, give the monomers render groups (e.g. `group: "case"` on an extrude)
and put this optional setting in the workbench **spec**: `{"hardSurface":{"shot":"studio","finishes":{"case":"enamel","knob":"brushed","feet":"rubber"}}}`

- `shot`: `studio` (key + fill), `grazing` (low side light for edges) or `overcast` (soft contrast).
  These light the whole object and add baked contact occlusion to World/GLB, not to unshaded exports.
- `finishes` matches exact render group names, not monomer IDs. Use `enamel` (gloss paint),
  `matte`, `brushed` (aluminium), `bare` (blasted steel), `rubber` or `glass` (gloss only, not transparency).
  This adds World highlights and GLB material response without repainting the part.
  Existing material tags win unless you set `replace: true` inside `hardSurface`; textures stay untouched.
  For highlights on static opaque parts, authored corner normals are used where available;
  `smooth: false` keeps the faceted response. No normals or bevels are generated here.
  Omit either setting to keep its usual behaviour. For a targeted change, patch `/hardSurface/shot`
  or `/hardSurface/finishes/knob` on the same recipe.

- `material: { metal, finish?, along?, film?, pattern?, seed? }` — a **metal surface**, for a part that must read as real metal. `metal`: steel / stainless / aluminium / titanium / copper / brass / bronze / zinc / nickel / chrome / gold / silver / bismuth (colours from measured optics). `finish`: mirror / polished / brushed / turned / blasted / planished, plus spangle (zinc), mill (steel scale) and hopper (bismuth terraces); each metal has a natural default. `along`: the toolpath — `'auto'` (a long face's length, else the part's x), `'x'` / `'y'` / `'z'` / `[x,y,z]` in the part's frame, or `'around'` (a lathe defaults to turning around its own axis). `film`: an oxide colour by what makes it — `{ temper: 290 }` (°C; steel, stainless, titanium), `{ anodize: 25 }` (volts; titanium), `{ age: 20 }` (years; copper, brass, bronze), or `{ nm: 60 }` / `{ nm: [40, 180] }`. In /world the part reflects a studio tinted by the scene's sky, with the highlight stretched along the toolpath and the film shifting with angle. Named shelf metals (`'steel'`, `'gold'`…) keep their old look; the spec is the opt-in. Example: `material: { metal: 'titanium', film: { anodize: 25 } }` is a blue anodized part. `pattern: { kind: 'damascus', type: 'random' | 'ladder' | 'raindrop' | 'twist', folds?: 1–8, scale?, layers?: 'y' }` (steel or stainless, no finish or film) is **pattern-welded**: a billet of 7·2^folds layers stacked through `layers`, deformed by the type and etched where the surface cuts them; it runs along `along` (default `'z'`). Drawn in the shader, so it resolves up close and reads as steel far off; `scale` multiplies every length of the pattern for a bolder read.
- `toon` — the cel-shading dial for the WHOLE object: `true` (three tones + ink outlines) or `{ bands, ink }`. `bands` quantizes the baked Lambert term into N tones and therefore shows in the still, the CSS-3D shots, the World, the `.glb` and every engine pack alike; `ink` (World only) draws inverted-hull silhouettes + crease lines, tunable as `{ color: '#101015', width: 0.008 (× the object's bounding radius), crease: 35 (degrees) }`. A part's own `material: 'cel'` / `{ cel: N }` still wins for that part. Bands snap per face, so at `draft` LOD a lathe reads faceted — pair the dial with denser `crossSections` / `samples`. Edit in place: `update_sketch { ref, patch: [{ op: 'set', path: '/toon', value: true }] }`.
<!-- /section -->
- `units` (`'mm'` / `'cm'` / `'m'` / `'in'` / `'ft'`; the readout assumes `'cm'` when absent) — the recipe's authoring unit. **Declare it**: it sets the print scale (STL / 3MF land in true millimetres), the USD `metersPerUnit`, and the glTF root scale (`moj:metersPerUnit`), so a 9 cm mug imports 9 cm tall in Blender, Godot, Unity and Unreal. Without a label the print path refuses to assume and the glTF ships 1 unit = 1 m. Also the grid spacing (1 grid cell = 5 units).
- `viewBox` (default 900×900) — render viewBox `{ width, height }`.
- `facing` (default `'+y'`) — which way the model's FRONT points, so the preset 'front' shot and opening camera look it in the face: `'+y'` / `'-y'` / `'+x'` / `'-x'` / a raw azimuth offset in degrees. Camera-only; geometry is untouched.

## Composition moves — how monomers relate

<!-- section: composition | Composition moves | stack, jut and composite outline, and the three rules: break the silhouette, jut do not touch, a deeper jut for a lit render -->
Three moves. Pick per JUNCTION; a build that uses only one is usually wrong.

- **stack** — seat B on A's top (`assembly` does this for you). Exact, cheap,
  no z-fight risk. Right for coaxial masses: a column of coaxial discs, drums,
  domes.
- **jut(f)** — sink X into Y so only a fraction `f` protrudes. **`f` is a DIAL,
  not a binary**: f≈0.25 a boss/rivet/recessed frame, f≈0.5 a sill or ledge,
  f≈0.9 a shelf. This is how you get a recess without a boolean — a
  dark-tinted mass sunk into a wall reads as an opening. It is also the only
  way to express one mass entering another (a stair flight cut into a rock, a
  plinth collaring a tower foot).
- **composite outline** — union several primitives to author a SILHOUETTE no
  single primitive has. Mandatory for irregular natural masses (rock, terrain,
  foliage): one primitive always reads as a primitive.

Do NOT demand clean separation between parts. Interpenetration is the method,
not a defect.

### The three rules that make these work

1. **A superposed mass only reads if it BREAKS the host's silhouette.** A mass
   fully inside the union contributes nothing — it costs budget and renders
   invisibly. For an outcrop on a host of radius `R` at that height, push its
   centre out until `dist + r_outcrop` exceeds `R` by roughly 20–25%. "Juts out
   just enough" is a real lower bound. (Measured: five rock masses buried
   inside a primary cone made the rock *smoother*, not more irregular.)
2. **Jut, don't touch.** Two faces seated exactly flush are coplanar, and
   coplanar faces z-fight — one of them wins arbitrarily and the other
   disappears. A jut of ~0.1 units is enough to fix it. Under clean separation
   *flush* and *coplanar* are the same number, which is its hidden cost.
3. **The jut dial is RENDERER-DEPENDENT.** Unlit (`/world`, `/scene`) reads a
   feature by its OUTLINE, so a shallow jut is legible. A lit DCC render reads
   it by the SHADOW it casts, so the same jut dissolves into a smudge. Budget a
   deeper `f` for anything whose destination is a lit render, and re-check the
   feature after the first lit pass — a door that reads unlit can vanish lit.
<!-- /section -->

### Frames and arrays — what the geometry will and will not do for you

- **Author with the lowest z = 0.** The measured grid is the floor; the mint warns when a part sinks below it or floats above it. A part meant for an assembly is authored alone and seated later by its LOWEST point, so zero its base in its own frame before anything else.
- **A horizontal sweep or loft path frames its profile sideways and DOWN.** For a path running in the xy plane, the profile's `u` axis points across the path (tangent × z) and `v` points toward −z. A wall profile that should rise `h` above the path is therefore `[[-t,0],[-t,-h],[t,-h],[t,0]]` — `v` from `-h` to 0 — not from 0 to `h`. A vertical path frames `u`/`v` in the horizontal plane instead. Mint the panel alone and look before you place it.
- **Arrayed copies translate; they never tilt.** `assembly.radial` and `mirror` copy a part to new positions with its axis unchanged, so legs stay vertical and a "radial" spoke is still a vertical post. Spokes, splayed legs, ribs that lean, and anything else that must point in a different direction per copy are explicit monomers with their own axes — a sweep per spoke, or a `code` program that loops the geometry.
- **A part is one subject.** A wheel is a hub lathe, a felloe swept around a circle, a tyre swept around a slightly larger one, and eight spoke sweeps — one workbench. The chariot it belongs to is the assembler's.

### Sizing from a reference

Author z FROM the proportions you read, not by stacking numbers and checking
afterwards. Fix the total height `H`, express each band as a fraction of it,
and compute the running z. Stacking part heights and hoping the total lands
right is over-constrained — `total = Σ heights` leaves no slack, so you cannot
honour both the part proportions and the total. Jut overlaps are the free
variable that absorbs the difference.

## Worked example

A candlestick as a stacked assembly (foot → stem → cup) with a brass finish — the mint params (`kind` + top-level `title` + the `spec` body):

```
{
  kind: 'workbench',
  title: 'brass candlestick',
  spec: {
    assembly: {
      parts: [
        { kind: 'lathe', height: 1.2, id: 'foot',
          profile: [ { t: 0, radius: 4 }, { t: 0.4, radius: 3.6 }, { t: 1, radius: 1.1 } ],
          material: 'bronze' },
        { kind: 'lathe', height: 9, id: 'stem', on: 'foot',
          profile: [ { t: 0, radius: 1.1 }, { t: 0.5, radius: 0.8 }, { t: 1, radius: 1.0 } ],
          material: 'bronze' },
        { kind: 'lathe', height: 1.6, id: 'cup', on: 'stem',
          profile: [ { t: 0, radius: 1.4 }, { t: 0.6, radius: 1.9 }, { t: 1, radius: 1.5 } ],
          material: 'gold' }
      ]
    },
    units: 'cm'
  }
}
```

Returns `{ ok, ref, worldUrl, sceneUrl, url, stats }` — `stats.parts[]` reports each part's size + base/top z, and `stats.warnings` flags a part floating off the grid. Read the warnings before opening /world.

## Groups, a hinge, and a bare studio

<!-- section: movers | Groups, translucency, hinges and a bare studio | render groups, a see-through pane, a lid or door that opens (toggle, timed table, slide), and dropping the grid -->
- `group` (any lathe / extrude / sweep / loft / drape / relief) — names the RENDER GROUP the monomer's faces join. The World meshes each group on its own, so a channel can move it; exports keep a node per group. Fields and shells name their own groups.
- `opacity` (any lathe / extrude / sweep / loft / drape / relief; `0 < opacity < 1`) — makes the monomer TRANSLUCENT: a window pane, a lens, a bottle, a visor. Give it its own `group` (translucency is applied per render group in the World and per node in the `.glb`), keep it thin, and put what it covers behind it as ordinary monomers — a cassette behind a `0.25` pane reads as a cassette seen through glass. Absent or `1` → opaque, byte-identical. The `glass` MATERIAL is a shading response only (it never makes a face see-through); pair it with `opacity` for a real pane. The SVG still and the CSS-3D shots draw the pane opaque; the orbitable World and the glTF / engine legs honour it.
- `movers` (top level, beside the monomers) — the World's mover channel on those groups. A hinge is a `turn` about `axis` through `center`, in radians; `absolute: true` keeps the group's authored world coordinates (the recipe, the still and every export show the authored pose; only the live World swings it). Two ways to drive it:
  - a **toggle** — `{ group: 'lid', label: 'lid', basePos: [0,0,0], turn: { center, axis, absolute: true }, states: [0, -1.83], key: 'o', transition: 0.7 }`. `states` lists the resting angles: two by default (closed, open), add a third for a half stop or as many as the part has detents. Clicking the part or pressing `key` steps to the next state (shift+key steps back; `window.__mojToggle(group, dir)` from script); `transition` eases the swing (smoothstep by default; `ease: 'snap'` is the magnetic latch — the part eases out to a hover just short of the detent, then the last stretch accelerates in and clicks; `ease: { snap: 0.2, gap: 0.1 }` dials the time share and arc share of that click; an array is read by the state arrived at — `ease: ['snap', null]` clicks into state 0 and swings plainly into state 1). State 0 holds until an input arrives, so captures and turntables stay deterministic. `click: false` leaves only the key.
  - a **timed table** — `angles: [rad, …]` with `period`, `hold`, `loop` (play, hold at the end, replay; `loop: true` wraps), for a part that should move on its own.
  - a **slide** — `{ group: 'clasp', parent: 'lid', basePos: [0,0,0], slide: { axis: [0,0,1] }, states: [0, -6], key: 'c' }` translates the group along `axis` by the state's distance (units), the same toggle rules as a turn. `parent` names another group whose mesh this one rides (its move is local to the parent), so a clasp slides along a door that is itself swinging.
- `grid: false` (top level) — drop the measured floor and grid for a bare product shot. The scale cue is the default.
<!-- /section -->


<!-- section: brush | RBrush | Taiji coil, lantern, bloom, twisted cord, fluted glass, wood grain and lathe or sweep relief -->
## RBrush on a part

For physical winding, set a positive `pitch` on the generator in recipe units per
revolution. A 40 mm high coil with pitch 20 makes two turns, like height 4 and
pitch 2 in cm. Convert all lengths together, including explicit thickness (tube
radius). Pitch overrides the flow's turn rate, lift and shear for winding only.
The field still needs positive lift. Branch inlets blend into their parents.
Omit pitch for the original flow-driven form.

For a joined print, overlap ribs with a collar. Compare `measure_solid({ref,union:true})`
with `export_model({ref,format:'3mf',union:true})` at the same scale and printer.
Inspect `union.applied` and `union.components`. The latter counts connected surfaces,
including separate internal boundaries. Separate ribs can all be closed. A partial
union keeps the original inputs and reports rejected shells. For moving assemblies
preserve separation and check the individual parts instead of globally fusing them.


For a braided cord, start with a sweep. For a lamp shade or a turned post, start with a lathe. Choose one visible part, give it an id, and keep contacts and neighbouring fittings plain. The brush modifies the local radius before mesh export. It does not create separate strands or change the centreline.

```json
{"kind":"workbench","title":"Cord","spec":{"sweeps":[{"id":"cord","path":[[0,0,0],[0,0,6]],"radius":0.35,"brush":"braided-cord"}]}}
```

To restyle one part, pass its stored ref and this patch to `update_sketch`. Supply the whole brush on each change.

```json
{"patch":[{"op":"set","id":"cord","brush":{"preset":"braided-cord","turns":1,"hand":-1,"seed":27}}]}
```

| Preset | Use |
|---|---|
| braided-cord | rope or piped trim |
| fluted-glass | glass shade or carved column |
| wood-grain | shallow fibres along a shaft |
| hand-thrown-ceramic | transverse pottery rings |
| weathered-stone | irregular surface relief |
| silk-lock | fine strand bundles |

Use a preset string or an object with optional preset and overrides. Raw load choices are flute, wood, stone, clay and tissue. Pressure (0–0.35) is a fraction of local radius, tapering to zero at both ends. Set pressure to 0 for the original geometry. Turns (−2 to 2) follow the path. Hand (1 or −1) reflects the local brush pattern. Variation (0–1) controls irregularity. Alignment (0–1) runs from transverse to longitudinal. Reuse an integer seed for repeatable marks. Detail is standard or fine.

Brushing can raise mesh density. Inspect close-up and at game scale. Keep clearance for the maximum radial change and inspect tight bends. Above 16,384 faces per part, reduce turns or density. Apply cuts to separate unbrushed parts. This option is independent of sketch rBrush ink and fire.
### Generate a form from a current

Use `spec.rbrush` to create geometry directly. This example for `mint_solid`
makes a lantern whose eight ribs widen around the middle. Its field is inline,
so it produces a solid with no animated dust.

```json
{"kind":"workbench","title":"Lantern","spec":{"rbrush":[{"id":"shade","form":"lantern","ribs":8,"field":{"at":[0,0,0],"radius":1.5,"height":5,"turns":0.24,"lift":1.5,"chirality":"left","seed":17},"brush":"fluted-glass"}]}}
```

To show moving tracers over the form, put the current in `spec.taijiFields`
with its own id and refer to that id in `field`. The geometry follows the
current's axis, angular speed and shear. Its profile determines the radius
at each height. Animated particles sample the full volume independently.
A current must have a fixed `at` and positive `lift`. See the weather view
card for `branches`, `band` and `width`.

| Form | Profile | Default ribs |
| --- | --- | --- |
| coil | Constant winding radius | 3 |
| lantern | Narrow ends, wide middle | 9 |
| bloom | Opens outward like a petal | 5 |

Each entry needs a unique `id`, a `form` and a `field`. Optional controls
include `ribs` (1–16), `thickness` (tube radius in world units at the root),
`phase` (-1 to 1 turns), `variation` (0–1), `tint` (#rrggbb) and `brush`
as above. Set brush pressure to zero to keep the path smooth. Changing
chirality reverses the path and the default relief hand. An explicit brush
hand overrides relief alone.

Edit the generator or its referenced field through `update_sketch` with the
revised manifest. The row stores the recipe. Generated sweeps share a render
group named after the generator and appear in GLB exports. Each child starts
at the parent tip. Their caps can overlap. For fabrication, inspect and fuse
the separate shells. The per-recipe limits are 32 generated sweeps and
110,000 generated faces. A branched field uses one sweep per rib per segment.
<!-- /section -->
