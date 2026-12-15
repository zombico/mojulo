---
{
  "id": "layered",
  "name": "Layered solid (stations, slots, pins, dials)",
  "family": "object",
  "entry": "create_character",
  "summary": "Mint a solid born layered: the primary form is named rings along a spine (stations × slots), details are pinned to named faces and carry their geometry as local offsets, and dials regenerate the whole thing — so `update_sketch` patching `/dials/<name>` reshapes the object in place. Renders its compiled mesh on every read: World turntable (a rigged recipe plays its clips there), `measure_solid`, GLB/STL export at true size, skinned GLB with clips.",
  "when": "Reach for this on 'a creature / a dragon / a monster / an invented animal / a character that is not a person / a body I can rig and animate / a head or character piece I want to keep editing by dials / widen the skull, lengthen the snout, open the jaw / a family of casts from one recipe / the same details riding a reshaped form'. A one-off measured part with no dials is a plain workbench spec; a real animal with a real skeleton is kind `animal`; a person is kind `figure`."
}
---

A solid whose recipe is a **station/slot construction**, not a coordinate list.

- **L1, the form.** Each primary part names its `slots` (an even list: a midline slot, the right half, a
  midline slot, the left half, so slot *j* mirrors slot *(n − j) mod n*) and its `stations` along the
  spine, each station giving one point per slot. Two cap points close the ends. Every point is
  `<part>/<station>.<slot>`, every face `<part>/<stA>-<stB>.k<slot>.<a|b>`; the right half is generated
  and the left half mirrored **by name**, so identity survives every dial.
- **L2 / L3, the details.** A detail is pinned to a named L1 face (`pin: { parent, face, weights,
  tangentEdge, handedness }`, `mirror` for a symmetric midline pin) and stores its geometry as local
  offsets in that frame. `stretch` scales it along its own axis under a dial. Closed details declare a
  `loft` so the workbench lowering can express them; open patches declare their boundary and stay out
  of the solid.
- **Dials.** `scale` (an axis, a pivot, per-station blends), `offset` (an axis, named slots, blends),
  `hinge` (a rigid rotation of a part, or of a `parts` chain, about a named point), `chain` (sequential
  hinges off one dial, each link's pivot riding the links before it: a tail, a finger, a spine), `stretch` (a detail's own axis). Ranges are
  declared; out-of-range and unknown dials refuse.

Spec: `{ title?, recipe, dials?, channels?, units? ('m'), facing? ('+y'), seat? (true: lowest point on
the grid), grid?, toon? (+ toon.light?), hullShade?, rim?, bake?, fieldPaint? }`. The stored manifest is the recipe plus dial values; the World, `measure_solid`
and `export_model` see the compiled mesh itself (every closed part exact, whatever its shape; a recipe
`palette: { <group>: '#hex' }` colours faces by group, else the part's `tint`). Patch a dial:
`update_character { ref, patch: [{ op: 'set', path: '/dials/jawOpen', value: 30 }] }` (a character; `update_sketch` takes the same ops on any layered row).
`hullShade: true | { except: ['<part>', …] }` (rigged recipes) bakes the rig figure's vertex-colour light
from the smooth L1 hull's normals instead of flat facets, so the light sweeps the underlying form while
grown detail keeps its silhouette — the toon read. `except` names focal parts (a horn, a ridge) that keep
their own faceted shading. Absent, the bake is unchanged.
`bake: true | { finish?: { <group> | '*': word | finish }, strength?: 0–1, characterLight? }` (any layered row; not `toon.bake`) is the
BAKE STACK: hand-painted light baked into every corner from the rest geometry, the same in every pose, on the World, the
rig pack and every export. Channels: sky (facing up), occlusion (cavities and contact between parts: a plate over the
body, a belt over a tabard), edge (rims), height (over the figure), rise (over the part: each plate light at its top).
A group's finish by its name (Plate / Iron / Lacquer → metal, Trim / Gold → gilt, Leather → leather, Top / Cloth → cloth,
Skin → skin, Scale / Hide → scale, else matte), or named in `finish`, or inline `{ sky: [[facing, ×], …], occlusion, edge,
height, rise, tint: [r, g, b] }`. Emissive groups keep their colour; it stacks over the head's face tint and a drawn
creature's markings. Under the CHARACTER LIGHT (the anime look's step) the bake is off: that light is designed as it
is; `characterLight: true` lays the bake over its tones per corner. Patch `/bake`. Absent, every byte is identical.
`fieldPaint: [{ part, chart?, shape | pattern, at?, size?, rotate?, group, color?, only? }]` (any layered row) is FIELD
PAINT: shapes cut into the faces, so a line crosses a face at any angle and finer than a ring (band paint is the ring's
height). `part` a name, a list, a prefix `'adorn.torso-tabard*'` or a suffix `'*_torso'` (every layer worn over the
torso: `['torso', '*_torso']` is the chest whatever is worn on it); `chart` `front` (default) | `back` | `left` |
`right` | `top` | `bottom` (a projection over the parts' box, x to the viewer's right, y up: any part, a worn shell too)
or `ring` (a body part's rings: x round it, 0.5 the front, y along it, 0 → 1); `at` / `size` shares of the chart;
`shape` rect | circle | diamond | shield | cross | star | `{ motif, w? }` (a motif filled) | `{ poly }` | `{ polys }`
(convex, in −1…1) | `{ path: '<an SVG path d>' }` (a MARK: a logo, an emblem or an insignia pasted as drawn, its holes,
curves and arcs kept, fitted into `size` by its larger side; one colour a path, so a two-colour emblem is two entries,
the charge after the field; refused by name when it does not read or is too detailed to cut); or `pattern` `{ cells: hex | scale | square | brick, grid: [nx, ny], gap? }` | `{ bands, gap?,
axis? }`. Painted in order; `only` repaints only those groups; `color` names the group's colour. The studio's faces and
the rig pack carry the cells (the character light does not yet). The mint reads out what each entry touched.
`rim: [r, g, b, strength, power]` (rigged recipes) adds a cool/warm fresnel edge light to the figure's
clip preview on the World page (ms-contrast's rim, adopted); pairs with `hullShade` for the full toon
read. `toon: { ink: true, bake: true }` on the manifest additionally bakes the outline into the GLB
export as real geometry — the skinned figure's inverted hull rides the rig in-engine; `ink: { lines: false }` keeps the
silhouette hull alone (no crease or open-edge lines). All opt-in; absent, every byte is identical.
THE CHARACTER LIGHT. `toon.light` (beside `toon`'s other fields, so a light edit never regenerates the recipe): `{
toLight: [x, y, z]` (toward the key, in the figure's own frame, +y front, +z up; default front, above and from the
figure's right), `threshold` (the N·L step, 0), `thresholds: { <group>: t }` (Hair 0.40: about three quarters of the
hair lit at the three-quarter view, with shade shapes under the locks), `shade: { <group>: '#hex' }` (else derived from
the base: skin warm and the rest a cool neutral, about 10–13 L* darker; hair by value — L* × 0.52 but no darker than
L* 20.5 (about 15 above the World page's dark backdrop, and never within 10 of the lit tone), chroma × 0.75, the hue 20°
toward violet, so a brown's shade stays brown), `unlit: [groups]` (drawn at their colour: `Iris`, `Pupil`, `Sclera`,
`Ink`, `Mouth`), `highlight: { <group>: { kind: 'ring' | 'streak' | 'gloss', threshold?, band?, falloff?, parts? } | false }` (a
THIRD tone on the group's lit side, split along a second line: `ring` — N·L above `threshold` (0.3) inside its `band`
(a share of the head's height below the skull crown, [0.14, 0.22]) narrowed away from the key's side by `falloff` (1.4):
a crescent facing the key whose edges follow the position, so they run smooth across a lock, the sheen line; `streak`
— N·L above `threshold` (0.5) inside the band ([0, 0.4]) only; `gloss` — N·L above a high `threshold` (0.86) anywhere
on the group, no band: the moulded-plastic hot spot on each rounded form facing the key (a hero robot's armour); `parts: 'fringe'` keeps it to the fringe; its colour the
palette's `<group>Highlight`, else derived: a quarter of the way from the base's L* to white, chroma × 1.15 — always
lighter, and none on a base above about L* 84, whose lit side keeps one tone. Modern anime satin hair
uses a separate ramp that keeps a light glint on ivory, warms copper highlights and cools dark ones.
Its automatic band narrows on compact cuts using hair height relative to face height in the rest pose.
Set `palette.HairHighlight` and `toon.light.shade.Hair` to keep an authored pair, or set the
Hair highlight rule to `false` to omit the band), `strands: { <group>: {
count?, width?, reach?, below?, tone? } | true | false }` (LINES INSIDE the group's mass in its OWN tone darkened, never
the ink's black: `count` (22) lines about the head's vertical axis, each `width` (0.003 m), rising from the group's
lowest edge to a top staggered across `reach` ([0.15, 0.5] of the head's height below the crown), none below `below`
(1.15 head heights); the fill the face's lit or shade tone at `tone` (0.6) of its lightness, the hue kept and the
saturation lifted a little; a face the step splits or the highlight lights keeps its tones; absent, nothing), `soft` (the width in N·L of a band where the light meets the shade, its corners graded from the shade to the
base, on every group without a highlight or strands; absent or 0, the step on one line) `}`.
The anime hero takes its base's hair highlight by default (the ring on the female, a fringe streak on the male) unless
its light says `highlight`. Each face steps to its lit or shade swatch, and a face the terminator crosses is split
along it (and its lit side again along the highlight's line), crisp in the World, the static GLB and the rig preview
alike (joints and weights interpolated at the split, and where the two lines cross inside a triangle by its corners'
weights). The shading normals are derived on read (smooth fans
split at 35°; on the anime head a capsule for the face and a cylinder for the neck; hair keeps its own). Under the
anime head the neck is always in shade (the head shadows it), one swatch, never split, and the hair's TOP PLANES take
the light from above as well as the key's (a hair corner's N·L gains 0.8 of its normal's upward share), so the crown
and the upper back read lit from behind while the undersides keep their shade shapes. A
character-lit figure wears a silhouette outline at a width set by its height (`toon: { ink: false }` drops it; its own
ink fields win); the drawn features take none. The anime hero wears it by default; `toon: { light: false }` opts out,
`light: true` gives any layered solid the default key; the unshaded export ignores it. An invalid light refuses by
field. THE DRAW LAYERS (derived on read, nothing stored): a part flagged `through` (the graphic face's brows and lids)
is drawn after everything else at its depth and shows through the part flagged `veil` (the fringe) — from the front and
the three-quarter view, never from behind (the skull hides it) nor through a side lock — and with the ink on the hair's
outline never draws over hair (no seam between locks; the line where hair meets the face or the background stays). The
World page does it with a stencil buffer, asked for only then; the clip preview does the same on the moving parts. The
GLB's baked ink (`bake: true`) cannot stencil: it leaves out only the outline of hair lying inside another hair part.

- **Rig (optional).** `rig: { joints: { name: { at, rides? } }, bones: [{ id, head, tail, aux?, align? }], chains:
  { channel: { axis, sign?, links: [{ pivot, joints }] } }, legs: { L|R: { hip, knee, hock, toeBase, toeTip,
  pole } }, reach? }` — rest joints must include the vajra core names (pelvisHub, navel, neckHub, headBase,
  headTop, shoulder/elbow/wrist/hip/knee/ankle L+R). Every L1 part then declares `bind: 'bone' | { bone,
  blend: { station: { bone: w }, 'station.slot': { bone: w } } }` (the overshoot ring at a joint shared with the
  neighbour; a `station.slot` entry weighs that one point over its station's, a form in a ring with its own bone); a pinned
  detail inherits its face. `clips: { name: [keyposes] }` are `resolvePose` words for the core (`armL:
  'forward'`, `elbowR: 'half'`, `spine: { arch: 0.4 }`, `head: {x,y,z}`: the skull's axis, atlas to crown, not the gaze:
  `up` is level, a little `forward` a nod; a hero under laws 15 shares it down the neck within the cervical range) plus `crouch` (0–1, toes planted),
  `heelL/R` (metatarsus degrees about the toe base, − lifts the heel), `lift`, `support`, `stance` (the planted feet's spread, a multiple of
  the hip joints': 1 puts each ankle under its hip), `stagger` (+ the left foot forward, a share of the leg's height),
  and every chain channel. A rig's `hands: { R, L }` (carrier bone, wrist joint, `axes: { flex, deviation, twist }`, the
  hand's joints, per digit a hinge `axis` and `links: [{ pivot, joints, weight, axis? }]`, `poses`) turns those joints
  in the hand's rest frame before they ride the carrier: the channels `wristR` / `wristL` (flex degrees, or `{ flex,
  deviation, twist }`) and `fingersR` / `fingersL` (curl degrees, `{ <digit>: deg }` or a word of `poses`). Legs solve to PLANTED toes (at rest unless `stance` / `stagger` move them);
  an unreachable pose refuses with the numbers (`reach: 'clamp'` to accept a reported error). The mint
  pays the rig gates (valid weights, rest identity, planted drift). `export_model({ format: 'glb', clips:
  '_all', skinned: true })` writes the skinned GLB with authored weights. On the anime hero the skinned GLB also
  carries the face as blend shapes (the anime `expression`, below; `face_skipped` says why a row exports without it: a
  stored head the hero no longer builds, regenerated by any `/hero` edit, or a dial that moves the head), the authored
  face in the mesh extras, and the clips at their designed durations (THE CLIPS, below). In a source checkout (`docs/` is not in the npm package),
  `docs/examples/humanoid/view-animations.mjs` turns the skinned GLB into a page that plays it as an engine does, the
  face panel included; that page loads three.js from jsdelivr. `scripts/export-wire-svg.mjs --ref <ref> --clip
  crouch --phase 0.5` draws a posed frame.
  The World page plays the clips in place (`?clip=<name>`, or the selector in the corner; "rest" shows the solid). On
  a hero, a clip named `gesture` is the STAND (below): the World and the static exports show the solid skinned at its
  key, and the page opens on that solid; a plan's own clip of that name is an ordinary clip.

- **Plan (the compact door).** `create_character({ as: 'creature', spec: { plan } })` (= `mint_solid({ kind: 'layered', via: 'plan', spec: { plan } })`) — a RING PLAN
  is what the seeds write by hand: `{ schema: 'layered-plan-v1', frame, joints: { name: [x, y, z] } (the right
  side), segments: [ { name, kind: 'trunk', stations: [{ z, r, yc?, e?, id?, u?, push? }], caps, mirror: 'plane' } (`u` a station's address
  parameter, default its index: a shaping ring between two addressed ones takes a fractional `u` and every address keeps its
  meaning; `push: { slot: [dx, dy, dz] }` moves a right-half or midline slot off the ring, the left mirrored) | { name, kind:
  'segment', from, to, rA, rB, e?, over?, mirror: 'plane' | 'name', bind: { bone, prev?, next? } } | { name, kind:
  'chain', joints, r, over?, bind: { root } } | { name, kind: 'loft', stations: [{ at, r, e? }], caps?, mirror, bind } (explicit stations
  along a polyline, each ring ⟂ its local direction: a thigh from the hip crest; `frame: 'keep'` holds each ring's front on
  the side of the last, for a loft running near level along y, a barrel, that would otherwise twist) | { name, kind: 'rings', slots, stations:
  [{ id?, points: { slot: [x, y, z] } }], caps, mirror: 'name', bind } (rings given point by point, every slot of the family
  in loop order: a layer that hugs another part's surface, a muscle over the chest; `ring20` a fine family for one) ]; any segment may name `slotT` (each
  right-half and midline slot's address parameter, rising from 0: a denser ring addressed on a sparser one's scale),
  `bandGroups: { '<station>-<station>': [a group per right-half band] }` and `capGroups: { back?, tip? }`; a point's blend
  `station.slot` mirrors with its slot, details: [{ name, kind: 'claw', base, dir, length, radius, pin,
  stretch?, mirror? }], heads: [{ name, plan, expression?, on: <joint> | shift, bind? }] (a detailed head as DATA, schema
  `layered-head-v1`: station tables, refine ops, skin maps by landmark, eye and regions, ornaments `sweep` /
  `teeth` / `disc`, midline pins; expanded at a preset expression (neutral, pant, flick, surprise, snarl) or
  control values; worn BY NAME: its `nape` landmark sits on the `on` joint, the segment ending there is fitted so it
  stays buried in the head at every head dial extreme, and rig joints may be `at: '<head>.<anchor>'`, the anchors read
  from the head: `cranium.tip`, `jaw.tip`, `<part>.back`, `jawOpen.pivot`, its landmarks), include: [{ name, parts,
  dials?, creases?, palette?, shift, bind? }] (a baked fragment worn at a shift), dials (an entry `{ op: 'include',
  name }` splices a head's or include's dials there), rig, clips, style? }`. Slot families `ring6` / `ring8` /
  `ring10` / `ring12` / `limb6`; `style: { slots, limbSlots, e }` is the ART STYLE, the ring family of every trunk and
  of every limb and the superellipse exponent of every ring that names none (2 round, 6 chamfered, 12 a box), so one
  edit changes the whole figure's register; `$S` in a name stands for its R and L twins (dial parts, rig joints, a
  `perSide` bone block). `expandPlan` makes superellipse rings perpendicular to each segment's axis, overshoots the joints so
  neighbours fuse, mirrors by name, places claws as local offsets on their faces, and builds segment bindings
  (shared overshoot rings). The recipe is stored beside the plan; a patch under `/plan` re-expands it, a patch
  under `/dials` or `/recipe` edits as before. Refusals name the plan field.

- **The door's own words beside the body** (the hero door). A word it does not take is refused with where it belongs
  (`build` → `cast: { pole, build }`, `wings` → a creature). `toon: { light: true }` in the spec is the character light
  (the anime look's soft cel step). `vibe: ['cocky', 'light']` lowers to the gaits' dials and a stand at mint (the words
  are not stored). `outfit` as a build may carry designed `pieces` (the outfit catalogue's mantle, pauldron, sash,
  bracers …) and their `intent` palette: worn over the cut on the hero's landmarks, a piece with no place on a person's
  body said in `warnings`. A `robe`, `gown` or `tunic` is a bodice on rounded rings and a skirt that is one round hull
  over the hips and legs (`hem`: thigh | knee | shin | ankle, `flare` m per m of fall, `sleeve`: none | long | bell,
  `hood`); a `wizardRobe` is a robe to the ankle, fuller, its sleeves belled wide at the wrist (`bell` m). On the tiered body (outfit laws 2) every top's cloth, the
  cut's shirt and coat and a piece's bodice alike, runs from its neckline over the shoulder: into its sleeve's head when
  sleeved, to an armhole on the shoulder point when not, the shoulder's ball and web laid under it, the shirt's shoulder
  inside a sleeveless tunic's; its front and back rise from the chest to a shallow round neckline at the neck's root as
  one surface (no level edge across the upper chest), a sleeveless piece's side runs up from the chest to its armhole, and
  a bodice under a belt or a sash at the waist is taken in under it, its skirt hung from under the belt. A `cloak`
  hangs from the shoulders round the back and over the arms to the calf (`wrap` 0.2–0.95 of a turn, 0.6 by default;
  `hem`; `rigidity`, `soft` by default), round where a flat board was, and DRAPES ON THE ARMS: the cloth over an arm
  goes with it, so a swing does not pass through it. A `bow` (`at`: back | collar | wrists; `tails` m; `loops: false`
  a scarf's knot) is a knot, two loops and two tails that lie over what they hang across and flow. `hood: true` (or `{ open, worn, point, depth }`) raises
  a hood draped from the shoulders over the head as cloth: close on the skull, the hair behind its brim tucked under it
  (the fringe and the locks that frame the face kept), the face framed by a rolled
  brim (`depth` deep | shallow; `open` degrees each side), a `point` behind the crown (none | short | long, a liripipe
  that flows), its foot gathered on the collar; `worn: 'down'` lies it collapsed flat on the back, the head bare. On the
  realistic body a robe's, a gown's or a tunic's bodice and sleeves are the tailor's cloth, a layer over the card's shirt,
  and its skirt hangs on strings from the hips (outfit laws 2), so a stride carries it clear of the legs; the cloak
  sways a little below the hanging hand and keeps its skin above. Robes, gowns, tunics and cloaks take
  `trim: { hem?: 'binding' | 'embroidery', cuffs?: 'binding', chest?: 'emblem', motif? }` (a band of the secondary
  cloth; the motif in the trim's thread, a hem's along the skirt's hem: on the realistic body a thread in peaks over a
  rule). A `medallion` hangs on its chain from the neck's root over the bodice, under a cloak or a mantle (on the
  realistic body too, laid on the cloth it is worn over). A skirt that flows is carried by the legs in a stride (the trailing
  heel moves its back out, never through it). PLATE (`pauldron`, `chestPlate`, `bracers`, the metal bands) is drawn as games
  draw armour: a hollow plate (a thin wall, a rolled edge in the trim, its inside in shade), within the figure's own width
  (`shoulder` no longer broadens: a wide shoulder line is a `mantle` under the plate), segmented (a cop over lames down
  the arm; a breastplate over a fauld that tapers to the waist, `cover` 0.4–1 how much of the chest it takes, 0.8 at most
  unless heavily ornamented; a bracer in two bands), and ornamented on the edge or in
  the surface (rivets at a lame's ends; the focal's `motif` embossed, the others engraved), never a knob on the field.
  `float: true` hovers the cop (alien). A pauldron in the outfit's own cloth (`colour: 'base'`) is a topstitched pad. A hero reading the newer tables (a build, `form: 'tiered'`, `painterly`, a `geocube`) is
  stamped `laws` at mint; leave it out. A hero made from an egocube (`create_character { egocube }`) records it.

- **Hero door (a human by word and percentage).** `create_character({ as: 'hero', spec: { cast, register, tune,
  face?, hair?, expression?, sculpt?, painterly?, detail?, adorn?, gesture?, clips?, blink?, body?, girth?, headScale?, scale?, palette?, head?, title? } })` mints the HERO FORM (`control/lib/graph/polygonizer/hero-form.js`:
  a human ring plan on the vajra rest skeleton, one style register for every ring, `idle` / `walk` / `wave`; on the game body,
  the tiered form, stamped `form: 'tiered'` at mint when none is named and shaded smooth; `'realistic'` the realistic
  body; `'classic'`, deprecated, the body before it, what a hero stored without a form keeps, said on its readout) from a CAST
  word — `male` / `female` (the hero's own: joints, girth, body radii) or a figure cast (`canonical`, `heroic`, `brute`,
  `lithe`, `stout`, `child`, `chibi`: its joints on the adult radii) — or a POLE WITH A BUILD, `{ pole: 'female', build:
  'brute' }`: the pole's landmarks (girdles, head, silhouette) with the figure cast's dials over hers and its radii as
  percentages of hers, so a broad young woman is a build, not a tune past its range; `{ build: 'child' }` (pole `male`
  unless named) is an 11-year-old's body, a child's radii and head, and `child` / `chibi` builds are child-coded (a chibi or a child minted without a head, or a landmark head's word, wears the anime head; the chibi, the adult-form chibi, is drawn as simple solids, cylinder limbs and mitten hands, the child as the same rounder, a barrel torso and fuller arms, with the anime child's face, both wearing only a kit's or a suit's few signature pieces) — and a TUNE: proportion as PERCENTAGES OF THAT CAST'S BASELINE (1 = as cast), the
  body proportion lab's contract. Controls in five groups, each a ratio: `stature` (uniform); lengths `torso`,
  `neck`, `legs` (joints move, the soles stay on the ground), `armLength` (the upper arm and forearm, so a body shortened
  by `legs` and `torso` does not keep a grown arm that hangs to its knees); widths `shoulders` (the arm chain rides out, the yoke widens),
  `waist`, `hips` (the pelvis, not the stance), `depth` (front-to-back of the trunk and pelvis); `head` (uniform about the
  atlas); thicknesses `upperArm`, `forearm`, `thigh`, `calf` (rings scale about their own centres; joints, the yoke and the
  wrist ring stay). Group words expand first (`lengths`, `widths`, `limbs`, `arms`) and an explicit key in the same object
  wins. A tune is a MOVE word (`athletic` shoulders 118 % / waist 94 %; `long-legs` legs 112 %; `full-limbs` upperArm 130 %,
  forearm 120 %, thigh 120 %, calf 125 %), an object, or a LIST resolved left to right with ratios composing by PRODUCT:
  `['athletic', { shoulders: 1.05 }]` is broader still. Comfortable ranges (stature / lengths / head 0.85–1.15, shoulders
  0.8–1.25, waist 0.8–1.2, hips / depth 0.85–1.2, thicknesses 0.65–1.5) ADVISE in `warnings`; nothing refuses but an
  unknown control or a ratio that is not a positive number. `body` stays for radii in metres (`waist`, `chest`, `chestDepth`,
  `hip`, `hipDepth`, `thigh`, `calf`, `arm`, `forearm`, `neck`, `bust`; `bust` is at most 0.4 × the `chest` radius, and a
  child-coded figure, a cast that comes to `child` or `chibi` (the word, the build, a list or dial map naming it) or the
  anime `kid` look, takes no `bust`); `head` wears a baked include (the blank trunk otherwise). Height on the landmark and
  anime heads is `tune.stature`; `scale` sizes only the blank trunk or a baked include and is refused on a worn head.
  The row stores `hero` (cast, register, the RESOLVED tune, the move trail) beside `plan` and `recipe`: patch
  `update_character { ref, spec: { tune: { shoulders: 1.1 } } }` (merged at any depth; the same as the patch `/hero/tune/shoulders`) and the plan and recipe regenerate;
  the readout's `hero` answers in metres (`height_m`, `shoulder_m` across the yoke, `hip_m` across the pelvis) with the tune
  and its advice. A `/plan` patch is honoured and kept until the next `/hero` edit, which regenerates and SAYS it replaced
  those hand edits (the archived revision keeps them). The live dials (`bulk`, `stance`, `lean`, a worn head's `jawOpen`)
  are post-expansion moves under `/dials`; a tune is authored proportion. The `create-hero` catalyst is the loop.
<!-- section: hero-anime | Anime character quick start | create, revise and compare an original character across face, body and performance -->
Use pack_character with create_character. Pick a head style, physique, hair silhouette and stand together.
Each example is a complete call body. Body names select proportions only.

A reserved investigator has long limbs, a quiet eye line and short hair that leaves the eyes visible.
```json
{"as":"hero","title":"North","spec":{"cast":"male","head":"anime","animeStyle":"modern-anime","animeBody":"satoru","gesture":"reserved","sculpt":{"eyeStyle":"natural"},"hair":"textured-crop","outfit":{"type":"outfit","style":"casual","language":{"head":false}},"motion":{"walk":true,"jog":true,"sprint":true}}}
```
An athletic courier has an open stance and a tied silhouette that reads from behind.
```json
{"as":"hero","title":"Relay","spec":{"cast":"female","head":"anime","animeStyle":"modern-anime","animeBody":"maki","gesture":"proud","sculpt":{"eyeStyle":"ink"},"hair":["long","high-ponytail","ribbon"],"outfit":{"type":"outfit","style":"casual","language":{"head":false}}}}
```
Read hero.design and keep the ref. Edits report stats.hero.design in the full response.
For a compact read without editing, send update_character {"ref":"<ref>","readout":"design"}. For a softer reading try update_character with
`{"ref":"<ref>","spec":{"gesture":"relaxed","sculpt":{"eyeStyle":"shojo"}}}`.
Compare with `{"ref":"<ref>","review":{"mode":"idle","values":["relaxed","proud","reserved"]}}`.
Use get_solid_vocab with id layered and section hero-anime-style, hero-anime-body, hero-anime-face,
hero-anime-hair, hero-accessories, hero-henshin or hero-performance. A list reads several together.

<!-- /section -->
<!-- section: hero-anime-face | Anime features | eye drawing, nose, mouth and expression controls -->
Choose the face with look (hero-looks), then use spec.sculpt for drawing choices.
Try {"eyeStyle":"natural","mouthShape":"firm"} for a restrained lead. Use ink for graphic contrast or
shojo for a decorative eye. Change expression separately to preserve the drawing. Compare with review mode expression.

<!-- /section -->
<!-- section: hero-anime-hair | Anime hair | families, cuts, fasteners and arrangements -->
Set spec.hair to a family or cut, or combine one cut with an arrangement and fastener.
Try "crew-cut" for a close silhouette, ["bell-cut","clasp"] for a continuous fringe or
["long","half-up","bandana-under"] for a tied fall. Keep a spiked silhouette distinct from a soft cut.
Replace the full hair list when switching family. See hero-anime-head for individual controls.

<!-- /section -->
<!-- section: hero-accessories | Accessories and outfits | eyewear, hair ties and wardrobe -->
Use spec.headgear for one frame such as "roundGlasses". Set it to null to remove it.
A wrap in spec.hair works above the fringe with bandana and behind it with bandana-under.
Set outfit to {"type":"outfit","style":"casual","language":{"head":false}} to leave the head visible.
See hero-outfit for garment tuning and hero-headgear for other headwear.

<!-- /section -->
<!-- section: hero-henshin | On-model changes | marks, eye effects, colour and minor changes to the head -->
Give the character a base and named changes in spec. Each state resolves from the base.
```json
{"faceMarks":["freckles"],"henshin":{"dawn":{"eyeEffect":"slit","hair":"swept-back","palette":{"Hair":"#ffaa55","Iris":"#337755"},"faceMarks":["cheek-stripes"],"sculpt":{"eyeStyle":"ink"}}}}
```
Compare with review mode henshin. Set spec.henshinState to "dawn" to wear it and "base" to return.
Use formWarps inside the named change for relative head changes.

<!-- /section -->
<!-- section: hero-performance | Posture and rehearsal | gestures, idle, gaits and read-only World comparisons -->
Relaxed, proud and reserved give newly stamped adult fitted anime heroes two breaths over eight seconds.
An authored idle takes precedence. Check hero.design.performance for the actual idle and available gaits.
Enable travel with spec.motion {"walk":true,"jog":true,"sprint":true}. See hero-motion and hero-stand.
New adult anime characters on default tracks reach forward on the walk and recover the heel higher
on a sprint than a jog. Use gesture relaxed, proud or reserved for bearing and timing. Keep stepWidth
unset to use the cast's track. Customise swingLift on the walk or swingTuck on the jog and sprint.
On a walk, jog or sprint, armLag delays the arm swing by 0 to 0.125 of a stride. New adult anime
tracks use 0.08, 0.058 and 0.046 respectively. On a jog or sprint, elbowSwing varies the bend by up
to 45 degrees either side of elbowBend. Set elbowSwing to 0 for a fixed bend. On a walk, elbowSwing
is added to elbowBase. For example, `"motion":{"jog":{"armLag":0.05,"elbowSwing":8}}`.
Request the matching gait with walkStop, jogStop or sprintStop to carry that stride into the stop.
New heroes minted with `form: "realistic"` use body law 90. A named physique such as `"athletic"` is enough. Set `physique.laws` explicitly to reproduce an earlier version. The separate relational head on a tiered body keeps its own version.

New adult tiered anime heroes with structured anime proportions (hero laws 22+) get the segmented neck, rotor elbows, shoulder glide, wrist twist, joined knees and pelvic balance automatically. This also applies to new inline world heroes. Saved figures retain their settings. Use `false` on any of these six options to disable it. Statues, child and chibi frames, beast and undead presets and the school-kid style keep their existing defaults.

Set `spec.animeElbows: true` on an adult structured anime hero (anime proportions, hero laws 22 or later) to fit both arm rims and their caps to the existing elbow fold. This preserves the separate closed lofts, joint names and pose inputs. Set it to false for the original overlap.
Use `spec.animeElbows: "rotor"` for a rounded bend on exposed arms. This adds weighted rings on either side of the same fold, keeping the rig hierarchy. A pin on a span that would be split preserves that arm’s basic joined fit.
Set `spec.animeShoulders: true` on an adult structured anime hero with anime proportions and hero laws 22 or later for shoulder rotation and directional blade glide. This adds `scapulaR/L` and reuses existing `shoulderFoldR/L` indices where available. Rebuild the skin and animations together. Shoulder rotation can shift hand contacts. Set it to false to preserve the prior shoulder rig.
Set `spec.animeWrists: true` on the same adult anime frames to distribute palm twist along the forearm and fitted gloves. It works independently of the shoulder and elbow options. It appends three roll bones on each side and preserves existing joint positions and pose inputs. Rebuild skin and animations together.
Set `spec.animeKnees: true` for exposed knees on the same adult anime frames. It uses the current knee fold, joins the thigh and shin before smoothing, and leaves pinned spans alone. Rebuild mesh and skin together.

Set `spec.animePelvis: true` on the same adult structured anime frames for socket-centred pelvic rotation. The rig flag `pelvicRoll` uses both solved femurs to tuck the pelvis during a two-foot squat. As on Law 90, flat-footed squats ease into a 40° forward shin limit with hip setback and spinal counterbalance. Explicit hinges retain their angle. Authored foot targets, shifts and heel lifts bypass automatic balance. Explicit single support disables the tuck. Fitted waist layers share a pelvis-to-lumbar weight gradient before pins inherit their weights. The seat and thigh share a socket-relative blend across the existing hip fold. On female `modern-anime` frames this option also eases rear projection on the body and fitted pelvic and thigh panels, preserving width and joint locations. Compatible fitted bike shorts join before smoothing. Pins on the seat or leg panels preserve the old panel topology. Rebuild mesh, skin and clips together. Bone names and hierarchy stay unchanged. Set it to false for the earlier pelvis mesh, binding and motion.

Set spec.animeNeck to true on an adult structured anime hero (anime proportions, hero laws 22 or later) for a softer jaw and nape. The matching crew tee and exposed neck root stay with the torso during head turns. Other neckline patterns keep their original fit. Set it to false to keep the original geometry.
For the default three-span neck, use `spec.animeNeck: "segmented"`. It shares the realistic law 90 cervical solver, adds neckMiddle and neckUpper to the exported rig and keeps the same pose inputs. Use true for the original single span.

Set spec.animeFlow to true for secondary motion on an anime hero. The clip bake moves the back and side locks,
pleated skirt, outer skirt and detached sleeves where present. For clearance around a wide hem try
`"motion":{"walk":{"armOut":8}}` (0 to 45 degrees per shoulder). The fringe keeps its pose.
For a planted turn use a facing angle in degrees (±45) on clip keys. Both knees soften with the turn
when the key leaves crouch, stance and stagger unspecified. For example,
`"clips":{"turn":{"seconds":2,"keys":[{"facing":-15},{"facing":20},{"facing":20},{"facing":-15}]}}`.
With animeFlow enabled, add a gust to a clip to lift the loose pieces even during a held pose.
`"clips":{"wind":{"seconds":3,"keys":[{}],"gust":[3.8,-2.8,0.55]}}` uses model-space air velocity
in metres per second (Z up, vector length at most 8). It rises, fades and leaves time to settle.
The wind is baked into that clip. For braking, use `"motion":{"walk":{"armOut":8},"walkStop":{"seconds":0.95}}`
to carry the walk's cloth motion and arm clearance into the stop.
Run `mojulo pack_character update_character --json '{"ref":"<ref>","review":{"mode":"gait"}}'`.
MCP uses the same arguments. Send only ref and review. Open review.file locally or review.url on the server.
Each panel is an independent World viewer. Drag to orbit and use the clip selector to change playback.
Review modes and optional review.values (one to three distinct words) follow.
- turntable spins the saved character. Omit values.
- expression accepts pose words, hair accepts cuts, wardrobe accepts outfit styles. These preview temporary replacements.
- gait plays available walk, jog and sprint. idle plays the saved idle or compares relaxed, proud and reserved.
- henshin adds the base before up to two named states. ensemble adds the saved character before one or two other anime refs.
Review never archives a revision. Apply the choice separately with update_character and spec.

<!-- /section -->
<!-- section: hero-face | The face | the landmark head by default, the face moves and dials, the head's landmarks in the readout -->
  THE FACE. A hero wears the fitted LANDMARK HEAD by default (`head: 'landmark'`; `'none'` is a blank head trunk; a
  baked include is worn as given). `face` is the face proportion lab's contract on the fitted head, ratios about the fit
  (1 = as fitted), in groups: `skull` (`skullWidth` the vault, `faceWidth` from the cheekbones forward, `faceLength` the
  face below the eyes, the chin drops), `brow` (`browHeight`, `browRidge`, `foreheadSlope`), `eyes` (`eyeSpacing`,
  `eyeSize`), `cheeks` (`cheekbone` the crest, `cheek` the soft cheek), `nose` (`noseWidth` the alae and with them the
  V3 mouth, `noseSize` the projection, `noseDroop`), `mouth` (`mouthWidth`), `jaw` (`jawWidth`, `chinProjection`,
  `chinPoint`), `ears` (`earSize`). Moves `broad-jaw` (jawWidth 118 %, chinProjection 108 %) and `large-eyes` (eyeSize
  115 %, eyeSpacing 105 %); a word, an object or a list composed by product like the tune; comfortable ranges advise
  (faceLength's floor is 0.92: below it the fitted jaw folds). `expression` (`neutral`, `smile`, `determined`,
  `surprised`; `jawOpen` stays a live dial; `{ word?, eyes?, …channels }`, where `eyes` is an EYE LOOK that sets the eyes,
  the brows and the lids alone over the word's mouth: `rest`, `alert`, `wide`, `surprised`, `afraid`, `worried`, `sad`,
  `tired`, `sleepy`, `warm`, `focused`, `stern`, `glare`, `squint`, `wince`, `shut`; a clip key's `face` takes it too,
  and the realistic head plays it) and `headPreset` (`male` / `female`, the head's pole and fit; a figure cast
  such as `chibi` wears the male by default) ride beside it. Patch `/hero/face/<control>`, `/hero/expression` and the
  head, the plan and the recipe regenerate; a face never moves a joint. The readout's `hero.face*` answers in metres off
  the head's landmarks (`head_m` crown to chin, `cheekbones_m`, `jaw_m`, `pupils_m`).
<!-- /section -->
<!-- section: hero-hair | The hair (landmark head) | the library of hair styles that ride the skull, their dials, and the Hair palette group -->
  THE HAIR. A LIBRARY of styles as closed masses whose perimeter follows the skull by address (they ride every face
  control and never sink into the skull), the hairstyle lab's words: the male collection `animeShort` (pointed locks:
  bangs, side locks to the cheek, crown spikes), `buzz`, `crew`, `taper`, `undercut`, `crop`, `quiff`, `swept`, `curtains`;
  the female `animeBob` (locks falling to the jaw), `pixie`, `bob`, `angled`, `layers`, `long`, `wavy`, `ponytail`, `bun`,
  `braid`; `none`; either head wears any. Nineteen controls as ratios about the style's preset, in groups `cap` (`volume`
  the lifts, `fringe` the front hairline down or up, never past the brow, `part` the groove sliding across the front with,
  on a female style, two lobes beside it and an open front, `fade` the sides and back up: a taper), `fall` (`length` the
  drop of a fall or a tail, `graduation` the angled bob's front, `wave` the hem's swing), `tails` (`tail` the ponytail's or
  bun's fullness, `tie` where it gathers on the occiput, `braid` the winding), `locks` (`lockWidth`, `taper` the tips,
  `bend` the sweep, `asymmetry` a deterministic offset per lock; 0 is an exact mirror), `form` (the barber's pass on the
  male caps: `corners` the parietal corners kept, `sideBulk` the lower sides, `topSlope` the front weight, `lineup` the
  hairline squared at the temples; 0 switches it off) and `definition` (every style's signature exaggerated or relaxed:
  the crew's flat top, the undercut's shelf, the quiff's lift, the female part's lobes, the long falls' separated panels,
  the gathered styles' crown ridges). On `crop`, `swept` and `bob` the form and definition are RELATIVE (1 changes
  nothing: they are the pinned read the head grew before the library). `hair` is a word, `{ style, length: 1.3 }` or
  `['ponytail', { length: 1.3 }]`; a control the style does not use ADVISES in `warnings`, never refuses. Stored resolved under `hero.hair`: patch `/hero/hair/style`
  or `/hero/hair/<control>`. The readout's `hero.hair`, `hairMoved` and `hairMeasures` (`top_m` above the crown, `hem_m`
  below the chin, negative when it hangs past it, `back_m` behind the occiput) answer in the operator's terms. Hair colour
  is the palette's `Hair`.
<!-- /section -->
<!-- section: hero-anime-head | The anime head | head: anime, its cap, its hair forms (bob, long, hime) and the hair bases -->
  THE ANIME HEAD. `head: 'anime'` wears the Anime Form Studio's head instead: an original anime construction (one
  designed surface, eye and mouth apertures, a tall iris clipped by the lids, a modelled upper lash and a thin lower rim,
  a brow ribbon, ears; clump hair along root → control → tip curves), ported from the studio bit for bit and registered
  where the landmark head sits (crown to chin, chin at the menton), every part closed and riding the head bone. It has
  no jaw: the studio opens the mouth as an aperture, so there is no `jawOpen`. Its words are the studio's. `headPreset`
  is the design base (`female` / `male`; a figure cast wears the male), the studio's with the chin set back (its
  `chinProjection` slider 0.2 lower on both). `face`: the studio's controls, 1 = the base,
  applied as its sliders — `skull` (`width`, `depth`, `backDepth`, `occiput`, `nape`), `brow` (`foreheadDepth`,
  `browDepth`), `cheeks` (`cheekVolume`, `lowerCheekVolume`), `jawline` (`jaw`, `jawAngle`, `jawDepth`), `chinShape`
  (`chin` breadth, `chinProjection`, `chinHeight`), `eyes` (`eyeWidth`, `eyeHeight`), and alone `lower` (the lower face's
  length), `nose` (projection), `spacing`, `iris`, `headPitch` (the rest carriage, chin up: 6° on the studio's and the female base, 3° on the male base), `tilt` (the outer-eye lift,
  an OFFSET about the base's own: positive lifts, negative droops). `hair`: a FAMILY (the studio's `bob`, `short`,
  `long`, and `hime`: a blunt fringe cut level at the brow, sidelocks squared at the jaw, a long straight back; the hair
  base's cut by default, below; `none`), the studio's controls (`volume`, `length`, `fringe`, `clump` width, `thickness`,
  `taper`; `sweep`, `part` and `ahoge` — one upright curl at the crown, 0 none — offsets) and `locks`: one clump directed by the studio's clump name (`fringe-1`…`7`,
  `left-temple-0`…`2`, `right-temple-0`…`2`, `back-1`…`11`, on short `crown-1-0`…`2` and `crown--1-0`…`2`, `ahoge`) as
  `{ cx, cy, cz, tx, ty, tz }`, its control point and tip moved in the studio's construction units (the head is about 2.2
  tall; ±0.2 is the studio's range, ±3 the most the door takes), its root held. `expression`: a pose (`neutral`, `blink`, `smile`, `open`) or the
  four amounts `{ blink, smile, open, brow }`; `['smile', { brow: -0.2 }]` adjusts a pose. Lists compose (ratios by
  product, offsets and lock edits by sum, a family or a pose last-wins); the studio's ranges advise, never refuse. In
  the skinned GLB (so in an engine) the expression travels as morph targets on the neutral head, each the difference of
  two builds of the head with only the expression changed: `blink`, `blinkLeft`, `blinkRight`, `smile`, `mouthOpen`,
  `browInnerRaise` (brow −1, the inner ends up), `browInnerLower` (brow +1) and the lid correctives `blinkFix10`, `12`,
  `18`, `20`, `50` per eye (`L` mesh −x, the figure's left); `mesh.weights` is the authored expression and
  `mesh.extras.face.words` holds every expression word's weights and `authored`. The lid crops the lenses nonlinearly,
  so eye closure is drawn only at the knots 0, 0.1, 0.12, 0.18, 0.2, 0.5 and 1, each with its corrective at weight 1,
  never tweened between them; a hero whose own `blink` sits between two knots (0.35, 0.6) is drawn at it too, one more
  corrective pair (`blinkFix35L`/`R`, named by the closure's decimals) after the others, so the default face is the
  stored one. Every word blends within 0.3 mm of a true build of it. Patch
  `/hero/face/<control>`, `/hero/hair/style`, `/hero/hair/<control>`, `/hero/hair/locks/<clump>` (a whole edit object),
  `/hero/expression`. The readout's `hero.faceMeasures` answer in metres (`head_m`, `face_m` across, `depth_m`,
  `pupils_m`, `eye_m` the opening), `hairMeasures` as above, `evidence` says the head is authored. THE HAIR SEATS ON THE
  HEAD: the cap is the head's own surface lifted off it down to the studio's hairline (the studio grew a fixed ellipsoid,
  and a fuller occiput showed through it), and every clump hangs outside the head's actual section at its height, so the
  hair follows every face control (a deeper face, fuller cheeks, a fuller occiput). `hero.hairCoverage` is the ledger:
  the share of the scalp that still shows from the back, the side, the rear three-quarter and above (0 is covered; the
  studio's own bob showed 28 % from the back on the female base, 47 % on the male); over 5 % advises in `warnings`.
  Its `face` reads the FACE ZONES from the front and both ¾: RED (each eye's iris; the nose and mouth) and YELLOW (the
  brows, lids, cheeks and jaw), the share the hair hides of each; the forehead above the brows is free. Hair over a red
  zone past 15 %, or curtaining the yellow past 75 %, advises. `hair.veil` (0 … 1, absent 0) is the MYSTERY AND ALLURE
  lever: it lets ONE eye go under the hair (to 75 % at 1) and the yellow to 95 %; the other eye and the mouth never.
  Advice only: the veil builds nothing.
  HAIR FORMS: the `bob`, `long` and `hime` families are a few consolidated SECTIONS, not a comb of strands — three bang
  sections, a side section each side, three back sections (parts `hairFormFringeL/C/R`, `hairFormSideL/R`,
  `hairFormBackL/C/R`), each one closed shell skinned across its member clumps and ending in ONE point (its hem a V;
  `taper` deepens it; the hime is cut straight). A clump's `locks` edit still moves the sections it belongs to.
  `strands: 1` builds the studio's separate clumps instead; `short` stays spiky strands.
  THE HAIR FORM (mojulo's words on `hair`, beside its controls; construction units, the head about 2.2 tall): `lift:
  { crown, temple, fringe, nape }` stands the mass off the skull by region (the cap and every clump's drape; while it
  is on the roots emerge from the cap, sunk and pinched, and a clump arching over the crown stays outside a dome) —
  keep `volume` at 1 beside it (volume pushes the fringe forward into a visor; advised); `section: 'round' | 'ridge'`
  (the studio's 8-sided lock, or a roof with a spine over a flatter underside, so a lock shades as two planes);
  `ridge` and `flute` (a spine along a consolidated section, and one per member lock); `crownAccents: 'grow' | 'tuck'
  | 'none'` (the short family's six crown clumps); and the cut's words: `sweepBack` (an amount, or `{ amount, keep,
  rise, riseFall, controlX, controlZ, spread, tipY, tipZ, stagger, rootY, rootZ }`: the fringe rising off the hairline
  over the crown and pointing back; `keep` names fringe clumps that still fall), `hairline: { front }` (the front
  hairline raised; the studio's 0.53; the coverage ledger follows it), `sweepSides` (an amount or `{ amount, from,
  controlY, tipX, tipY, tipZ }`: the temple clumps from `from` swept back over the ear), `fringeGroups` (the bang
  sections by member clump, e.g. `[[1, 2, 3, 4, 5], [5, 6, 7]]`, parts `hairFormFringeA`, `B`, …), `backNotch` (the
  back sections' hem, 1 straight), `fringeNotch` (the bang sections' hem, 1 a blunt fringe), `flip` (an amount or
  `{ amount, out, rise, hold }`: the side and back ends hang straight, then kick out and up), `spikes` (an amount or
  `{ amount, reach, width, up }`, the short family: the six crown accents as broad spikes from a fixed fan (front and
  side), each a CUT CONICAL CARROT (a round cone cut square at a wide base sunk into the mass, tapering to its point), the temples a rounded mass over the ears, the back one convex fall to a point at the nape, the fringe heavy bangs) and `sideTail` (an amount or `{ amount, side: 'left' | 'right', length, width, height }`: the back and
  that side gathered to a tie low behind the ear, one round clump `tail` (part `hairTail`) forward over the shoulder;
  each entry gives its `amount`), and `shapes` (`{ replace?: ['fringe', 'temple', 'back', 'crown'], peppers?,
  bananas?, carrots?, peels?, layers?, scale?, whorl? }`: a hairstyle composed from ONE family — CARROTS (cut conical carrots;
  `length`, `base`, `sink`, `curve`, `bend`), BANANAS (flat crescents; `length`, `width`, `flat`, `bend`, `dir`
  required), PEPPERS (chilis, thin strands; `length`, `width`, `bend`) or PEELS (layered banana peels: thin leaves
  cupped to the scalp; `length`, `width`, `flat`, `cup`, `bend`, `dir` required) — each piece `at: [azimuth°, elevation°]` on
  the cap and aimed by `dir: [x, y, z]`, or laid in `layers` (`{ shape, az, el, rows, count, length, width, droop,
  lift, cover, sprout, vary, bend, swirl, cap, fringe }` (at most 12; `swirl` turns the flow one way by degrees; `cap: 1`
  grows each lock along the dome and lets it fall only past the hairline, `length` then measured past it and `fringe`
  the length of the locks that leave over the face), or `around: [from°, to°]` for a rosette about the whorl) that flow from the
  `whorl` along the head, bananas and peppers tiling it (`cover`)
  and every piece sprouting along the surface before it arcs out (`sprout`); `scale` grows the style; parts `hairCarrot0`,
  `hairBanana0`, `hairPepper0` …), a COAT (`coat` on the shapes, a layer or a piece: a card `snake` | `tiger` | `barred` | `ember` |
  `leaf` | `banded`, or `{ from?, color?, cover?, pattern? }` in the beast's own words: `color` a hex or a palette key,
  `cover` scales | fur | chitin | feathers or `{ kind, size, shape, sheen, tipped }`, `pattern` the beast's layers read
  down each lock as down a tail: polygonizer/hair-coat.js; drawn on the page as the lock's texture), and `sideburns` (any style: `{ length, width, forward, shape?, at?, az? }`, two
  pieces before the ears in the style's family; the principles and recipes are in docs/examples/humanoid/DESIGNING.md).
  A word is stored only when given; lists compose it last-wins (an object key by key);
  `false` is the studio's construction for it; patch `/hero/hair/<word>` (`null` back to the base's).
  THE HAIR BASES: the anime hero's default hair per design base, read when the plan is generated, never stored. A FORM
  under every family — `lift` (male crown 0.12, temples 0.06, fringe 0.06, nape 0.05; female 0.13 / 0.06 / 0.05 / 0.07),
  `thickness` 1.5 / 1.4, the `ridge` section, `crownAccents: 'none'` — and a CUT worn while neither a look nor the
  operator names a family: `swept-back` on the male (the short family swept back off a raised hairline, the crest's
  tips laid onto the mass behind the crown, the sides swept over the ears, `clump` 1.12) and `side-parted` on the female (a long sheet off a side part: one dominant bang swept
  across the brow, sidelocks ending at the jaw, a blunt back, spines along the sections and their locks). Both cuts are
  hair words too, anywhere a hair word goes (`look: ['swept-back']`). Naming a family (`/hero/hair/style`, or a look
  that names one) wears that family as designed over the form. The hair colour defaults to the base's (`#644634` warm
  dark brown on the male, L* about 33; `#465365` blue-black on the female, L* about 35) under the operator's `palette`. The readout's `hairCut`
  names the cut worn (null when a family is named) and `hairMoved` what moved off the base; the hair advice reads past
  the words' own values (a cut's authored lock edits never warn).
  THE GRAPHIC FACE (`sculpt`, on by default; `sculpt: false` is the studio's face above, exactly). Each base wears its
  graphic base: a face layer under the `face` words (a smaller, lower opening, a smaller nose, a shorter lower face; the
  studio's slider advice reads the layer times the word) and a construction the studio does not have — the eye level;
  the nose placed (its tip, the pronasale, with its own projection, the nasal dorsum starting below the brow) and read by
  a short NOSE LINE down its shade side (away from the default key); the lip line (stomion) and the mouth width; the
  palpebral fissure as upper and lower lid curves (`round`, `almond`, `rect`, `tri`); the lateral canthus set back
  along the globe; the upper-lid BAND in place of the lash (its weight of the opening, a tail past the lateral canthus,
  an angle, a flick); the iris sized so the lid covers a share of it and clipped by the lid, a pupil, one catchlight in
  the same place in both eyes; the brow as a BLOCK (`block`: blunt at the inner end, thinning outward; `taper`: pointed
  at both ends); the ear raised from the studio's so it spans the eye level to the nose tip. The male base: a
  flat-lidded `rect` opening under a thick block brow, the inner end down, a heavy lid with an outer wing that shuts to
  one thinner lash line sagging at its middle, the brow relaxing up as it shuts; the female: an `almond` opening with a
  lid flick, a large oval iris, a thin tapered brow set high, a short hooked nose line.
  `sculpt` words: ratios about the base — `mouthWidth`, `tipProjection`, `dorsumProjection`, `noseLine` (0 off),
  `fissureHeight`, `canthusSetback`, `lidWeight`, `lidTail`, `lidCover`, `irisSize`, `irisOval`, `pupil`, `catchlight`
  (0 off), `browThick`, `browGap`, `browLength` — and OFFSETS about 0 — `eyeLevel`, `earLevel`, `pronasale`,
  `dorsumStart`, `stomion` (fractions of the head height, crown to chin), `lidAngle`, `lidFlick`, `browAngle` (degrees),
  `browArch`; the shape words `fissureShape`, `browShape`; moves `heavy-lid`, `brow-block`, `sharp-eyes`, `low-nose`;
  groups `placement`, `nose`, `fissure`, `lid`, `iris`, `brow`. The row stores only the words that differ from the base (the field absent
  when none) or `false`; set `/hero/sculpt` to an object (or a move, a list, `false`), then `/hero/sculpt/<word>`. The
  ink is named by key (`lashLowR/L` the lower rim, `lidR/L`, `browR/L`, `noseLine`; the catchlights `catchR/L` are
  lenses); every expression keeps the same parts and faces (at a blink the lenses sit behind the lid; as the lids
  shut, past a blink of 0.7, the sclera's dish flattens to a tenth of its depth and the lid band tucks further under
  the opening, so the female base's shut lid shows no white line — the male base's lid sags below the slit as it shuts
  and still leaves a thin one above it); `register: 'lowpoly'` takes lighter lenses; the brow and lid parts carry `through: 'fringe'` and the fringe's parts `veil:
  'fringe'` (the brows drawn through the fringe: THE DRAW LAYERS under the character light).
  `hero.faceMeasures.features` is the FEATURE SPACING at rest, in ratios of the head height H (crown to the front chin
  tip) and the face width W at the cheek outline: `eyeLevel`, `earLevel`, `pronasale`, `stomion`, `noseToMouth`,
  `noseProjection` of H, and `ear` (the ear's centre from midway between the eye level and the nose tip, of H);
  `eyeWidth`, `mouthWidth` of W; `fissure` (height over width); `browThick`, `browGap`, `lid` of the opening; `lidPast`
  (how far the lid's tail runs past the lateral canthus, of the opening's width); `browAngle`; `irisOfEye`,
  `pupilOfIris`. Each outside its base's band advises in `warnings`, naming the word that moves it (not under a look: a
  look is another character); a ratio the head does not allow measuring is null and says so. The table reads the face
  at the studio's carriage, so a `headPitch` word never moves it.
<!-- /section -->
<!-- section: hero-core | The core | the structured midsection every hero is built on: pelvis, waist and how the trunk bends -->
  THE CORE: every hero's midsection is built on the vajra core (`core: 'structured'`, the default): the `pelvis` bone is the basin, turned by the
  hip line and TIPPED by the hip hinge (the pelvis rocks over the thighs with the trunk, so nothing opens at the waist
  when the figure bends at the hips), and a `lumbar` bone carries the pelvis hub to the navel, so a spine curl, arch or
  side bend bends the lower back over a still pelvis; a `clavicle` bone each side from the shoulder line to the shoulder
  RISES with a raised arm (past 30° a third of the further raise, at most 25°: the shoulder blade's rhythm), the top of the
  shoulder's skin and the arm's cap riding it, so the shoulder lifts with the arm instead of the chest's corner standing; the hem and the top of the thighs blend the two, and a hip-slung blade
  rides the basin. The limbs are HARD: each bone's rings are rigid on it, a joint's blend only within about a limb's radius of
  the joint (`bind.zone`), so a limb bends at its joints and its bones stay straight. The hip, the knee and the elbow
  each have a FOLD bone (`hipFold`, `kneeFold`, `elbowFold`, a side): the rings at the joint ride it, turned half the
  bend and pushed to its convex side (the kneecap, the point of the elbow) as the bend grows, so a deep crouch or a bent
  arm keeps its volume instead of folding flat, and a turned-out thigh comes out of the hip. Its midsection is BUILT on the vajra basket: a `pelvis` part from the crotch up into the hem, its back
  the seat, the hip one curve out from the waist (the female's widest at the trochanter, the male's straight), the front
  receding to the pubis, and the thigh rooted at the hip socket inside it, so it comes out of the pelvis along the groin's
  diagonal. Its TORSO is built on the vajra rib cage: a waist above the hem, the ribs widening to a lifted chest, the male's
  back widest under the arms, the shoulder ring over the arm's cap and a trapezius ring sloping to the neck; the new rings
  sit at fractional `u` between the five the dress addresses, so torso `s` 0 … 4 and a collar's station mean what they did.
  On the round register the torso and pelvis take ring12 addressed on ring8's scale (`slotT`), so every `t` lands where it
  did, and carry the forms a silhouette is marked by, pushed into their rings: the rectus and the navel's ring, the
  waist's taper, the lats, the scapulae and the spine groove, the clavicle and the jugular notch, the female's deeper waist
  and lower back, the seat's two masses and cleft on the pelvis. Over the rib cage lie the CHEST LAYERS, each its own part
  (`rings`, sampled off the torso so it hugs it): a PECTORAL per side (`pectoralR` / `pectoralL`, the lower border the most
  proud, the pair meeting at the sternum, the armpit end a share of the arm) and over it, on a figure with a bust, a
  BREAST per side (`bustR` / `bustL`, a bone each riding the torso for an engine's spring), sampled from the BREAST FIELD
  (`breast-field.js`: its height over the chest a function of the chest coordinate about the apex, the footprint and the
  poles' profiles as anatomy words, `breastGates` measuring the poles' split, the fold, the upper line, the lower pole,
  the margins, the cleft and the one peak). The field's `cleft` sets the apex off the midline and keeps the medial side
  full to it, so the pair meets there in a cleavage valley; each breast is cut at the midline. The NECK ROOT slopes: the sternal notch under the neck's base at the back, so the
  neck rises out of the chest; the trapezius slopes to the shoulder, and the upper arm's
  top is a deltoid's dome under the shoulder ring (a segment's `cap`: its caps' height, × radius). A bare belly (the swimsuit's, an adult's) carries a navel, about level with the elbow and a little under the narrowest waist. The adult female carries a bust by default
  (`body.bust` from 0.27 of the chest; 0 for none); a child-coded figure never does. The readout's `core` measures the midsection on every hero (waist to hip, where the hip peaks, the seat, the
  front below the waist, a pouch, a step in the outline, the legs) with advice against bands per body; on the structured
  core that advice is a warning. Its legs CONVERGE: the thigh slants in from the hip to the knee (more on the female), the ankle under
  the knee. Its stands own their base: `relaxed`, `hand-on-hip` and `guard` plant both feet where `stance` and `stagger`
  put them, the free side's heel up (the guard about twice the hip spread, bladed with the left leading); a swing word's
  keys stand on a base of their own. A gesture may say `stance`, `stagger`, `heelL` and `heelR` itself. Its HAND is a palm
  and five digits (the anime casts' smaller, the same shape) hanging relaxed toward the thigh, with fifteen finger bones a
  hand under their VRM names; a gesture or clip key may say `wristL` / `wristR` (flex ±70, or `{ flex, deviation ±30,
  twist ±90 }`; + the back of the hand up, toward the thumb, palm down) and `fingersL` / `fingersR` (`relaxed`, `open`,
  `fist`, `point`, `grip`, degrees of curl −25 … 100 over the relaxed hand, or `{ thumb, index, middle, ring, little }`);
  the guard closes the fists, a hand holding gear grips it in every key, the wave opens the hand palm to the front. A
  HAND SHAPE is solved on this hero's own hand, digit by digit (a fingertip to a point, a finger closed onto the palm
  or round a haft until it touches, each joint held to its range): `craneBeak` (`beak`: every tip meeting before the
  hand), `tigerClaw` (`claw`), `swordFingers` (`sword`), `leopardFist` (`leopard`), `phoenixEye` (`phoenix`),
  `verticalPalm` (`palm`, `flat`), `pinch`, `ok` (`okay`), `haft` (the fingers closed round a 16 mm haft); `fist`,
  `point` and `grip` stay the hand words above. A digit may also be given JOINT BY JOINT, degrees over the relaxed hand
  (+ closing, within ±120): a finger `{ mcp, pip, dip, spread }` (a `pip` alone brings the `dip` at two thirds;
  `spread` + away from the middle finger), the thumb `{ cmc, toPalm, mcp, ip }` (`cmc` across the palm, `toPalm` in
  toward it), e.g. `fingersR: { index: { mcp: 0, pip: 0, dip: 0 }, thumb: { cmc: 30, toPalm: 15 } }`. A clip that
  mixes words, shapes and joints blends joint by joint. A minted hero's readout carries `layered.rig.servos` when a
  clip key turns a joint past its stop (the shoulder's cone and rotation, the elbow, the wrist, a finger's or the
  thumb's joints): each `{ clip, key, side, joint, value, range }`, advisory, nothing refused. A streamlined hero keeps
  its mitten and refuses those words. Hip armour hangs
  from the pelvis, and every piece that stands off the thighs stands off it too. `core: 'streamlined'` (deprecated: said on
  the readout, and a hero naming it keeps the classic body) is the hero before it, byte for byte: one `pelvis` bone from the hub to the navel, the thigh lofts carrying the hips, the cast's
  legs, the five-ring torso, a bust only when the body names one (as two mounds). (A rig bone's `align` names two joints
  whose line orients it in place of head → tail; it still sits at its head.)
<!-- /section -->
<!-- section: hero-anime-body | Anime proportions | the anime body by default on the anime head, the herobot, the neck form -->
  ANIME PROPORTIONS: a hero wearing the anime head wears an anime body by default (`proportions: 'anime'`; `'hero'` keeps
  the realistic cast; `'herobot'` is the hero ROBOT's toy-hero body, about 4.4 heads tall — a big head, a short torso,
  short arms and neck, longer shins, big feet and bigger, puffed white cartoon gloves (`Glove`), the neck in the body stocking (`Top`); adult limbs, never
  child-coded): about 6.5 heads tall on the female and 7 on the male (the realistic casts are ~7.6), the inseam
  at about half the height, narrower shoulders, a slender neck, slimmer waist and limbs, smaller feet, hands at an adult hand's share
  of the height (wrist to fingertip about 0.10 of it, the palm broad enough to read from behind), the overall height kept. A `tune` is a percentage of THAT baseline. The readout says `proportions` and `headsTall`. The
  anime casts wear a NECK FORM: the neck a ring loft that leans forward a little and whose back rises through a nape ring
  into the occiput (no shelf under the skull); the male's column is broader (about 0.75–0.8 of W) over a trapezius ring
  that breaks the shoulder line, the female's keeps her own radius (about 0.4 of W); `body.neck` still sizes both. The
  male base is carried at 3° chin up. The readout's `hero.neck` says the form, `width_m` across the middle of the visible
  neck and `ofW`. The anime head is
  denser than the landmark head (every studio vertex is a pinned offset; `register: 'lowpoly'` is the studio's coarse
  sampling).
<!-- /section -->
<!-- section: hero-looks | Looks | the anime head's preset words: archetypes, face, graphic-face and hair traits, hair cuts and characters, poses -->
  LOOKS (the anime head's presets). `look` is ONE list of words that compose, the conversational surface for a
  character: ARCHETYPES `heroine`, `lead`, `rival`, `princess`, `mentor`, `kid`, `stoic` (each a face, a family and hair
  traits, a pose, and where it needs one a body `tune`: a bigger head, a shorter stature — never palette, cast,
  register or head); face TRAITS `tsurime` (upturned outer corners), `tareme` (drooping), `large-eyes`, `narrow-eyes`,
  `soft`, `sharp`, `youthful`, `mature`, `button-nose`, `strong-chin`; graphic-face TRAITS `heavy-lid`, `brow-block`,
  `sharp-eyes`, `low-nose` (on the sculpt); hair TRAITS `spiky`, `sleek`, `messy`,
  `heavy-bangs`, `short-bangs`, `swept-bangs`, `voluminous`, `peekaboo` (one bang over the eye: a trait may direct
  clumps), the hair bases' cuts `swept-back` and `side-parted`, the sketch cuts `flipped-long` (curtain bangs, the ends
  flipped out), `blunt-bob` (a level split fringe, the left side long), `side-tail` (a low tail over the left shoulder)
  and the `shapes` characters `broku` (carrots only, classic shonen spikes), `jinto` (bananas only, comma hair over a soft two-block),
  `jingo` (bananas only, few, grown from the dome like a cap), `selene` (peels, long and heavy on her right, `veil: 0.9`), `sintia` (peel PETALS to the shoulder blades, their ends flicking out, curtain bangs), `frieda` (split bangs, ribbon sidelocks, the rest GATHERED into twin tails), `frieda-pony` (one high ponytail), `hiraku` (a blunt BOWL BOB cut on LEVEL lines, `hem`, `fringeHem`, `blunt`) and `miwako` (a blunt neck-length bob), `jona` (layered banana
  PEELS: leaf-shaped, thin, cupped; a side-swept swoop) and `kairo` (chili peppers only, a wolf cut), and the heroine `bidel` (bananas only, a short tomboy cut), and the NON-HUMAN hair, each coated (below): `gorgon` (thick bending tendrils, a snake's coat), `flame` (rising strands, an ember's), `feathered` (swept vanes and a crest, barred), `leafy` (cupped leaves), `tentacled` (heavy curling falls, a pale spotted underside) and `quilled` (raking cones, banded); shaped hair never
  cuts through the body it is worn on; every anime head with hair wears sideburn patches before the ears (`hairSideburnL`,
  `hairSideburnR`: no bare gap between the hair and the ear; a bald head shows its skin there), and the families; POSES `neutral`, `blink`, `smile`, `open`, `happy`, `determined`, `deadpan`, `angry`,
  `worried`, `surprised` (poses are `expression` words too). Left to right: ratios by product, offsets and clump edits by
  sum, a family and a pose last-wins; the own `face` / `sculpt` / `hair` / `expression` / `tune` apply ON TOP (`/hero/hair/length`
  1.1 is ten percent over the look). `look: ['rival', 'tareme']`, then `set /hero/look` to add or peel a word (a list is
  set whole). The row keeps the words and a resolved STAMP (`lookResolved`): a later re-tuning of a word never changes a
  stored hero until its list is edited. The readout says `look`, `lookFrom`, the effective head and tune, and the own
  layer apart. Every preset stays inside the studio's ranges on both bases.
<!-- /section -->
<!-- section: hero-painterly | The painterly look | painterly: true, the painted face and the soft edge -->
  THE PAINTERLY LOOK (the anime head's). `painterly: true` draws the hero as a painterly toon: the face is PAINTED, its
  eyes, lashes, lids, brows, nose line and mouth drawn into a texture on a smooth face in place of the feature slabs,
  and the light meets the shade over a SOFT EDGE instead of on a line. The features are the graphic face's own: every
  `sculpt`, `face` and `look` word and the expression move the paint as they move the slabs (the same builds, projected
  onto the face's front plane), so the landmarks and the face's measures are the slab face's. The texture (512², the
  palette's `Skin`, `Sclera`, `Iris`, `Pupil`, `Ink`, `Mouth` and `Hair`; the brow the hair taken toward the ink, or
  `Brow`) is painted on read from the layers the row stores: a blush under each eye, the white shaded under its lid,
  the iris dark at the top and light at the bottom. Below a close-up's tier the face's skin is a thinned lattice (a
  `target` at T3 or T4, a close-up or 4K, keeps it whole). The soft edge is `toon.light.soft` (the band's width in N·L,
  0.24 by default here; 0 the hard step), on every group without a highlight. The readout's `painterly` names the
  look's built conventions and the planned ones still missing. THE NOSE DIALS, `painterly: { nose: { profile, width } }`
  (each 0..1, 0.5 by default): `profile` draws the face's side between the CAT edge (0: a deep stop, a long bridge to a
  sharp tip, the mouth a notch on one receding slope) and a ZELDA-like nose (1: a small distinct nose, a soft tip, the
  lips a little forward); `width` takes the nose from a POINTER (0, a sliver underneath) to a TRAPEZOID underside (1,
  painted dark). Under the dials the jaw rises from the chin's corner toward the ear (32° at the cat edge, 24° at the
  Zelda-like), and the head keeps the slab head's size. In motion (the skinned GLB, Godot) the face is
  DRAWINGS: each eye at every closure knot, each brow and the mouth at every drawing a word, the authored face or a clip
  key needs, tiles of one atlas on copies of the face's triangles, swapped by 0-or-1 morph targets (`blinkDrawn<k><L|R>`,
  `browDrawn<i><L|R>`, `mouthDrawn<i>`; `mesh.extras.face.about` and `drawings`) that the clips' face tracks and the
  ambient blink drive; the clip preview draws the authored face. Under a geocube's cast light the painted face is worn
  standing and moving alike.
<!-- /section -->
<!-- section: hero-genki | Genki | the shonen spirit as one amount over the look -->
  GENKI (the anime head only). `genki: 0 … 1` is the shonen spirit translated onto the character, one amount over the
  look and the own layer (`anime-genki.js`): broader shoulders, a narrower waist and stronger forearms and calves; on the
  male bigger, rounder eyes, on the female a narrower opening; a heavier, lower brow set into a V; more taper and crown
  in the hair; the brow set, the mouth more open and the smile wider; and the stand on a wider base, chest and chin up.
  Ratios at amount s are ratio^s, offsets × s, so `/hero/genki 0.5` is halfway; absent or 0 changes nothing and stores
  nothing. It composes with every other word (the dress, the gear and the clips fit the body it makes; read the
  clearance warnings as for any tune). The readout says `genki`.
<!-- /section -->
<!-- section: hero-anime-style | Anime head casts | the anime head's sibling casts, Shonen High the default -->
  ANIME HEAD CASTS (the anime head only). `animeStyle` names a HEAD CAST (`anime-styles.js`): a figure's scale and
  theme, sculpted as an action figure is, never a kind of game; every cast is lit alike, so any game fields any of them.
  A minted adult anime hero wears `shonen-high` unless it names another; `null` is the form's bare head (a child, a
  chibi and the studio's face wear none). The cast sits under the child's face, the look, the hero's own words and
  genki, which compose on it, and is the base `/hero/face/<control>` moves off; its body tune follows the head.
  `modern-anime` combines curved cheeks, tapered lashes and painted eyes. Start here for modern leads.
  `shonen-high` (high-school-sized, action-themed): a long, narrow face, flat cheeks, a narrow V chin; small eyes under a
  hard lid angled to its tail; thin, low brows; a lean body under a smaller head. `z-fighter` (grown-hero-sized,
  martial-arts-themed): a broad, square-jawed head, wide low eyes under heavy lids, thick brows angled to the bridge, on
  a heavy frame. `school-kid-hero` (schoolkid-sized, action-themed): a big round head, a soft elliptical face to a small
  pointed chin, large crisp eyes, a small mouth, on a short, slight frame. The feature advice reads the cast's bands. Stored as the word beside
  its resolved stamp (a re-tuned cast never moves the row); `/hero/animeStyle null` takes it off. The readout says
  `animeStyle`.
<!-- /section -->
<!-- section: hero-dress | The dress and second skin | detail and adorn passes, and paint: skintight garments as colour -->
  THE DRESS. `detail` and `adorn` put the dragon's BODY DETAIL and ADORNMENT passes on the hero, the same operators with
  the hero's parameters (`hero-dress.js`). `detail: 'clothed'` is a garment read: elbows and knees refined, the masses a
  jerkin and trousers keep, soft sleeve folds at the elbows, a QUILTED jerkin (front panels either side of a bare placket,
  a back panel, grown only where the torso bone dominates) with a row of toggles, knee patches, cuffs and leg wraps; the
  jerkin covers the pectorals (their layers are dropped under it). `detail: 'swimsuit'` shows the body BARE, to see its
  forms and mark its silhouette: every Top / Bottom / Shoes part is Skin and swimwear is painted on the trunk's own faces
  (the adult male's trunks, the adult female's two-piece with the breasts as its cups — on the structured core a speedo
  with a leg line rounded up the thigh, and a thong with a thin string rising over the hip and a V back narrowing into
  the cleft, lines cut across the faces so the studio light draws them too — a child-coded figure's rash vest and
  trunks), in a `Swim` tone the palette may name. The structured female's seat is fuller and set further back than the male's square, high one, under a lower
  back that curves in; both seats are two masses with a cleft, drawn on bare skin in a second, darker shade, as the
  thong's V in the swimsuit's tones, or as a crease in the speedo. Every piece worn on the torso stands off the chest layers too.
  SECOND SKIN. `paint` puts skintight garments on the body as colour on its own faces (`body-paint.js`; words in
  `hero-dress.js` PAINT_WORDS): no geometry, so a garment fits every cast, tune, core and pose and bends with the skin.
  A word (`tank`, `crop`, `sportsBra`, `tee`, `longSleeve`, `leotard`, `leggings`, `bikeShorts`, `tights`, `catsuit`,
  `socks`, `gloves`), an entry `{ part, u?, run?, t?, only?, group }` or a list of either, worn in order (a later one paints
  over; `Skin` cuts back). `part` is an L1 part, a base name both sides; `u` a window in the part's station parameter
  (torso: 0 hem, 1 navel, 2 chest, 3 shoulder, 4 collar), `run` a share of the part's span (0 its root, 1 its end), `t` a
  share of the ring half (0 front, 1 back); `only` repaints just the bands in those groups. Words wear the figure's Top,
  Bottom and Shoes tones and Glove; best over `detail: 'swimsuit'`, whose forms they keep (a word over the hips clears the
  swimwear beneath). Patch `/hero/paint`.
  SPORT KITS. `kit` dresses a hero for a sport in a few words (`sportswear/kits.js`), lowered on every read into the
  dress the body has: `kit: 'soccer'` (or keeper, hockey, tennis, track, basketball, volleyball, golf, bowling), or
  `{ sport?, colours?: [main, second?, trim?], pattern?: plain | hoops | stripes | band | sleeves | yoke | sides,
  trim?: [collar | cuffs | hem | shortsStripe] | false, socks?: knee | ankle | none }`. On the authored body it is the bare
  body with the card's shirt, shorts, socks, shoes (and a keeper's gloves) painted on, the pattern over the shirt in
  the second colour, the trims in the third; on the realistic body the athlete's outfit card in its colours. The kit's
  colours sit under the palette's own groups (`Top`, `Kit`, `Trim`, `Bottom`, `Socks`, `Shoes`), so `palette` still
  wins, and `paint` after it paints over it. Patch `/hero/kit` to re-kit a character in place.
<!-- /section -->
<!-- section: hero-outfit | Outfits | garments with volume, and the outfit build: a styled look with dials (stylize, fit, coverage, ornament) -->
  OUTFIT. `outfit` puts on garments WITH VOLUME that follow the body's own geometry (`body-garment.js`; words in
  `hero-dress.js` OUTFIT_WORDS: `tee`, `shirt`, `fittedTee`, `fittedShirt` (skin-fitting), `trousers`, `shorts`, `boots`). Each piece copies its body part's rings
  over a window, carried out by its `ease` and lifted over the layers beneath it (the chest's, the garments already on
  that part), and copies the part's binding station by station: every garment vertex skins as the skin vertex under it,
  so sleeves and legs bend at the elbow and the knee with the body, every dial that moves the part moves the garment,
  and a cast, tune or core re-fits it on every read. Worn in order: trousers then a tee is a shirt worn out, a tee then
  trousers a shirt tucked in. A piece of your own: `{ id, part, u?, run?, ease, flare?: [start, end], over?, group }`
  (the part `<id>_<body part>`); `proportional` (a radius in m: the ease scales with each ring's radius from there, so
  the taper survives) and `dense: true` (the cloth's rings rounded to at least twelve points) are what the outfit build
  wears; `fit: 'panel'` with `around: [from, to]` (degrees, 0 the front, 90 the right) and `from` / `to` hangs a drape
  panel over that arc of the hips' hull (`<id>_panel`). Footwear is a piece of its own, `fit: 'shoe'` (the `boots` word's foot): two solids fitted
  to the foot and toes, a ROUND ELLIPSOID over the heel and a FLAT HALF-ELLIPSOID over the forefoot, each the smallest
  holding its share of their points with the ease, their sections superposed ring by ring and cut on one flat sole
  (`toe`: the toe box's height as a share, `heel`: metres over the heel cup). Best over `detail: 'swimsuit'`; paint and
  an outfit combine; under the studio light both shade smoothly as cloth (welded like the skin, a right angle kept
  sharp). Patch `/hero/outfit`.
  OUTFIT BUILD. `outfit: { type: 'outfit', style, dials?, language? }` is a styled look built the way an armour build is
  (`lib/graph/outfit/`): a seeded card (`casual`, `office`, `athlete`, `adventurer`; on the female cast `sundress`,
  `blouse`, `athleisure`; the anime silhouette `traveler` (a second-skin top, tapered trousers, an open jacket, split
  coattails) and `warden` (a tabard and tassets); or an inline card: plain JSON) over laws (`principles.js`), stamped
  with the laws version it was minted under. THE FANTASY WARDROBE: `style: 'ranger' | 'mage' | 'peasant' | 'noble' |
  'cleric' | 'rogue'` dresses an archetype in its own layers, never a modern card under a robe: its cut is the
  underlayer (a linen shirt, legs, boots or shoes) and its `pieces` are worn over it in order (the over-garment, a
  girdle at the natural waist, the outer layer, what hangs over all), each cloth named by its material (silk, linen,
  wool, leather, fur) so it hangs and flows by the cloth law, values dark at the feet and light at the chest. RANGER: a
  linen tunic over a shirt and trousers into boots, a wool cloak to the calf with its hood up (a short point, shallow),
  bracers. MAGE: a silk wizard's robe, belled sleeves, its hood up with a long point, a starred hem, cuffs bound, an
  emblem on the chest. PEASANT: a sleeveless linen tunic over a shirt, its hood down, a satchel. NOBLE: an open sleeveless
  wine coat to the knee over a gold silk shirt, band-collared, and trousers into boots, a fur mantle, a gold-buckled girdle. CLERIC: a blue linen
  scapular to the ankle over a white alb, its hood down, a gold girdle, a medallion. ROGUE: a leather jerkin over a dark
  shirt and close trousers into boots, a wool half-cloak to the hip with its hood up (a long point, deep), a thigh pouch.
  Make one your own as an inline card (copy it, change its words); `outfit.pieces` adds to its own, `intent.palette`
  recolours its pieces' roles, the operator's `palette` its cut. On the realistic body the cloak sways only below the
  hanging hand, its cloth near an arm going where the arm goes, and a robe's skirt is the tailor's shell hung on strings
  from the hips; a hood is eased round (worn down, a cowl gathered at the nape in its lining's shade), the mantle's shoulder
  rounded and its hem rolled. Hats and a circlet are headgear words (`headgear: 'wizardHat' |
  'travelerHat' | 'circlet'`), on both bodies: on the realistic body they are built over the hair it has, which they keep;
  over a card whose hood is up, use an inline card with the hood `worn: 'down'`. THE ANIME SILHOUETTE IS LAW 2: cloth HUGS AND TAPERS. Every piece keeps
  the body's ratios (its ease scales with each ring's radius, on a rounded dense ring), so the calf still reads over
  the ankle and the waist under the ribs; a top falls from the bust and returns to the waist; a hem falls away only
  where it is CUT to. Reach for these, not `detail: 'clothed'` (which adds bulk): TIGHT is `fit: 'skin'` (a painted
  second skin, mugen 0: leggings, a bodysuit, a fitted undershirt), close is `'fitted'`, the dials' cut `'eased'`,
  standing off `'loose'` — per slot, so an outfit is tight in one place and full in another. LAW 10, THE DRAWN FIGURE:
  on an anime hero a top or trousers with no `fit` of their own lie close (a knit `'skin'`, a woven `'fitted'`;
  trousers cut `straight` or `wide` keep their fall), so name `fit` to stand cloth off. `girth: { chest | waist | hip |
  thigh | knee | calf | ankle | bicep | elbow | forearm | wrist: cm }` on `top`, `bottom` or `outer` sets the cloth's
  girth over the body (with its layers) at those landmarks; a landmark given is cinched there. Dials `stylize`, `fit`
  (slim 0 … relaxed 1), `coverage` (lengths step shorter by thirds), `ornament` 0–3. Language: `top { family: knit |
  woven, sleeve, hem, collar, fit, girth }`; `bottom { family, leg, cut: skinny | tapered (default) | straight | wide, fit, girth }`
  or a skirt `{ kind: 'skirt', leg: micro … maxi, cut: pencil | aline | full, rigidity? }` (one hull round the hips and
  both legs, never narrowing below them, open beneath, skinned by nearness), `dress: true` (the skirt the top's own
  cloth); `outer { family, sleeve, hem: waist … maxi, open, cut, fit, girth, front?, lapel?, buttons? }` over both (on
  the realistic body a TAILORED FRONT: `front: single | double`, `lapel: notch | peak | shawl | none`, `buttons: 1 | 2 | 3`
  give the jacket a V onto the shirt, its lapels and collar, its buttons; `shoulder: natural | structured`, `waist:
  suppressed | straight` its shape; closed, the right front over the left; a suit
  jacket's length is `hem: 'tunic'`, over the seat; a card's `Lapel` tone its facing; `tie: true` a tie on the shirt,
  its `Tie` tone; open, the lapels run to the hem; a woman's closes left over right; the cards `business` and
  `doublebreasted` are suits with ties, `skirtsuit` and `trousersuit` a woman's); `waistcoat: true | { front, buttons:
  3–6 }` a waistcoat between the shirt and the jacket, no belt (on the realistic body its own V and buttons, its
  armholes; `Waistcoat` tone; the card `threepiece`; on the game body the tailoring and a plated suit
  are worn plain or not at all, said in the readout's `realisticOnly`; gloves and footwear cards are worn on both, the
  game body's shoes at half the realistic polygons, its foot bare under a sandal and not drawn under a closed shoe); `panels: [{ at: back | front | sides
  | sideR | sideL, length: micro … maxi, width: 0–1 of the half turn, split: 1 | 2, cut, rigidity }]` — DRAPE PANELS,
  open cloth hung from the waist over everything (coattails, a tabard's apron, tassets, a loincloth), under the belt,
  flowing as a strand (`soft` by default) while the body stays close: the flow is in pieces cut to hang, never in loose
  tubes; `feet` (a word, or a footwear card by name: the military boots `jungleBoots`, `desertBoots`, `jumpBoots`,
  `jackboots`, `kirzaBoots`, `putteeBoots`), `tuck`, `focal`. A soldier's trousers: `into: 'boots'` (ended at the boot's
  shaft or the puttees' top, bloused over it), `cut: 'breeches'` (full down the thigh, close from the knee), `pockets:
  'cargo'` (a bellows pocket and its flap wrapped round each thigh); `pattern` on any layer a weave or a camouflage
  (`woodland`, `desert`, `dpm`, `tiger`, `flecktarn`, `digital`, `splinter`, `multicam`, `urban`, `snow`: its ground the
  layer's tone, its marks painted on either body, shared by every layer in the same pattern); `head` a helmet (`m1`,
  `stahlhelm`, `brodie`, `ssh40`, `adrian`, `pasgt`, `ach`, `highcut`) or `{ helmet, cover?, band?, net?, nvg?, headset? }`, its cover
  a camouflage or `true` (the top's), the hair under it (the game body's; the realistic head wears none yet). The progression's cards: `guard`, `security`, `mercenary`,
  `pmc`, the soldier's (`bdu` …), `specops`, each carrying its gear (`pieces`; a vest's `cut: 'plate'` a plate carrier,
  `elbowpads`). `rigidity` (`shell` locked; `stiff`, `crisp`, `soft`, `flowing` or 0 … 1) on a skirt
  or a panel swings it with the stride and the wind against the locked body (the motion card's `--hair`, `--wind`).
  Expanded on every read by its passes: CUT, FIT, LAYER, CONSTRUCTION, ORNAMENT (from the focal out: collar or rib,
  buttons, belt; cuffs, hems, waistband, panel hems; seams), TONE (`Panel` with the rest), LEDGER (the readout's
  `hero.dress.outfit`: lengths, pieces, panels, edges spent, warnings). The readout's `hero.dress.silhouette` measures
  the cloth against the body: the waist over the hips and the ankle over the calf, cloth beside skin, with advice when
  the cloth fills the waist or erases the taper (advice; the eyes gate is a person's). Patch
  `/hero/outfit/dials/<dial>`, `/hero/outfit/style`, `/hero/outfit/language/bottom/cut`, `/hero/outfit/language/panels`.

  STYLISM. `stylism: { genre?, register?, detail?, silhouette?, canon? }` dresses the hero the way a character designer works:
  the silhouette first, then detail, each a solver over principles that lowers to the outfit build above and writes down
  why. `genre` is a vocabulary card: `fantasy` (default) | `modern` | `scifi` | `alien` — what makes each big shape there (a
  mantle or pauldrons, a boxy jacket and padded shoulders, shoulder plates and a collar ring); every genre but `alien`
  keeps the figure ONE shape (plate within the figure's width, the breadth a mantle's), `alien`'s plates hover (a pauldron's `float: true`). `register` is how heightened,
  in any genre: `grounded` | `storybook` (default) | `heroic` | `mythic` or 0–1 (Frieren's cast to Warcraft; The
  Expanse to 40k): the outfit's `stylize` and an armour build's `mass`, and a WARP after the design (cloth flares and
  streamers longer, rigid pieces thicker, the focal piece larger, each capped); the silhouette's pieces keep believable sizes. `silhouette` is the
  target: an outline letter — `wedge` (T: the shoulders) | `bell` (A: the hem) | `column` (H: even) | `needle` (I:
  narrow) | `barrel` (O: the middle) | `hourglass` (X: shoulders and hem past a cinched waist) — or a NAMED silhouette,
  an outline with its signature: `operative` (spy), `ribbon`, `sailor`, `princess`, `valkyrie`, `miko`, `qipao`,
  `lolita`, `idol`, `kunoichi`, `knight`, `samurai`, `gunslinger`, `monk`, `rogue`, `brawler` (any cast wears any; a
  signature still drawn with a stand-in — a sailor collar, pleats, slits, puff sleeves — is listed in
  `silhouette.approximated`), or `balance`: the outline the FIGURE is dressed toward by the canon's rules (its cast and
  physique: a jacked western male a column, no padding; a heavy figure one long vertical run; a drawn female an X).
  `canon` (`western` | `anime`) names the principles the outfit is designed to (docs/garment-principles.md): with it,
  the lengths the solver chose move off bad landings (a coat or a top worn out ending at halves, a hem on the thigh's
  top or the calf's belly, a short leg line) to the nearest good word, the hero's own and a named card's standing, each
  move a note; the readout's `dress.outline` advises in that canon alone. `detail` (`plain` | `considered` | `rich` | `ornate`) is the detail budget, spent from the FOCAL out (the outline's,
  or `focal`: neck | chest | back | waist | arms | wrists | hem) in one `motif` family (the genre's, or a MOTIFS name):
  emblem, border, echo, bindings, a metal fitting from heroic up; on what shows (a robe's own `trim` where it covers). The designed pieces get colour roles from a
  STAND-IN palette (a style guide's palette will replace it): each role a clear value step from what it sits on, the
  accent the complement, metal and leather the genre's materials (`metal` is the plates' role); `outfit.intent.palette`
  or a hero palette group (`OutfitBase`, `OutfitSecond`, `OutfitTrim`, `OutfitAccent`, `OutfitMetal`, `Leather`) wins. With no outfit the genre's base
  card is worn; with one, the hero's own language, dials and pieces stand over the solver's (it fills only what was left
  open); a word outfit is left as it is. The readout's `hero.dress.stylism` has the notes ({ stage, technique, where,
  principle, why }) and the outline READ back off the dressed figure without its arms, with advice when it misses the
  target (advice, never applied: change the words or the outfit), and `read.cohesive`: false when a worn piece floats
  (nowhere within 3 cm of the body, its cloth or another piece) or the outline breaks into islands, with a note saying
  what floats and what would bridge it (none for `alien`, whose gaps are its own). Patch `/hero/stylism/<word>`.
<!-- /section -->
<!-- section: hero-statue | Statues | the hero as a period statue: card, material, crop, losses, base -->
  STATUE. `statue: '<card>'` or `{ type: 'statue', style, material?, crop?, lose?, base?, dials: { wear }? }` carves the
  hero as sculpture (`lib/graph/statue/`), on the landmark head or `head: 'none'` (the anime head and held gear refuse by
  name; an armour build is carved with the figure). Period cards, plain JSON: `archaic` (kouros and kore), `classical`
  (contrapposto, bronze), `hellenistic` (the turning figure), `roman` (the address, tunic and long garment as the toga's
  stand-in), `roman-bust`, `egyptian` (striding, kilt or sheath), `sumerian` (the votive worshipper: the hands clasped at the chest, a flared
  skirt), `renaissance`. `stand: 'seated'` (build or card) sits any card on a block throne built with its base (the
  thighs level, the shins hanging, the hands on the knees; a long skirt cut at the knee; refused with a gesture or on a
  bust); `stand: 'mounted'` sets it astride a horse carved in its material (the horse ring plan, `horsePlan`, under the
  animal kind's statue filter), the right arm in address, both on an oblong block: an equestrian statue. A card's stand (a word, pose words, or `{ male, female }` of them), stillness (idle, walk and
  wave off) and drapery (an outfit card per silhouette) apply when the hero names none, and its hair at mint. Laws
  (`principles.js`): ONE MATERIAL over every group (`marble`, `limestone`, `sandstone`, `granite`, `basalt`, `bronze`,
  `gilt`, `painted`), the eyes blank, the hair a carved mass, the bare body's zones skin; a FORMAT is a cut (`full`;
  `bust`: below the chest, through the upper arms; `herm`: the bust on a tapering shaft; `torso`: no head, no arms, the
  thighs cut), each cut a sealed ring; a LOSS is whole parts (`head`, `handR`, `forearmL`, `armR`, `footL`, `shankR`,
  `legL`, …: the part and what it carries, closed in its own cap; no fracture surface); `painted` is RECONSTRUCTED
  polychromy over the card's stone and always says so; a statue stands on a BASE (`none`, `block`, `attic`, `drum`,
  `socle`, `herm`) of stone (a bronze, gilt or painted figure on limestone), built at read time under the posed figure,
  the figure lifted onto it; `wear` 0–1 dulls stone and ages bronze from its brown patina to verdigris. The faces carry
  the material's surface (`spec` and `pbr`: stone matte, a bronze or gilt figure metallic in its patina's or gilding's
  colour) for the World page and the exports. The
  readout's `hero.statue`: the card, period, material, format, the parts lost, base, wear, `basis` (`unverified`: drawn
  from the general record of the type) and the `caption` derived work carries ("inspired by …"). Patch `/hero/statue`,
  `/hero/statue/material`, `/hero/statue/crop`, `/hero/statue/lose`, `/hero/statue/dials/wear`.
  `adorn: 'ranger'` wears a belt (iron buckle), a baldric across the chest (iron buckle), an archer's bracer on the left
  forearm and ONE pauldron on the right shoulder with a bronze boss (the focal accent), stacked in that order, and suggests
  an earth palette beneath the operator's. Either is also DATA (the plan's `body` / `adorn` blocks below); `'none'` or
  absent adds nothing. Patch `/hero/detail`, `/hero/adorn`. The readout's `hero.dress` says the words, the parts each
  layer baked and the ADORNMENT LEDGER: every adornment's signature must read (exposed ≥ 0.25) and be a real share of its
  picture (≥ 0.08), else `warnings` says make it bolder or ask whether it is wanted; its `legibility` (the height each
  dress family reads from) and its `clearance` (the dress against the body at every dial extreme; the ranger's belt, worn
  over the thighs, is named at `stance` 1.35). `hero.evidence` says what the form rests on: the worn head's fit — the
  views observed (with their fitted yaw) and inferred (the male's front) — whether the face was authored off the fit,
  and that the body is authored from a cast and a tune. The ledger says an adornment is seen,
  not that it is wanted. Tones the detail needs (`TopFold`, `Quilt`, `Cuff`, `Patch`, …) derive from `Top` / `Bottom` /
  `Shoes`; any tone the operator names wins.
<!-- /section -->
<!-- section: hero-identity | A named hero | name and emblem: the hero's own name on this machine, its mark pasted as SVG paths, adopted by name -->
  A NAMED HERO is the hero with an identity that travels with it into any game on this machine (`hero-emblem.js`).
  `name: 'Nightjar'` is its own here: a second hero is refused the same name (case and spacing aside), naming the hero
  that holds it; the row is titled by it, and a rename retitles a row titled by its old name. A game adopts it by name:
  `design_game` with `characters.hero: { name: 'Nightjar', … }` (or a quick game's `hero: { name }`) writes the hero's ref
  beside the name and plays it as an adopted hero; a name no hero holds is refused.
  `emblem: { layers: [{ path, role?, color? }], at?, size?, offset? }` is its MARK (a logo, an insignia), each layer one
  SVG path's `d` pasted as drawn (holes, curves and arcs kept), painted in order, the field first and a charge over it.
  A layer's colour is its ROLE's: `field` (the palette's `EmblemField`, else `OutfitAccent`, else `Trim`), `charge`
  (`EmblemCharge`, else `OutfitBase`, else `Top`), `outline` (`EmblemOutline`, else `Shoes`); a first layer with no role
  is the field, the rest charges; `color: '#rrggbb'` fixes a layer's own. `at` `chest` (the default) | `back`; `size` its
  larger side, a share of the place (0.3 on the chest); `offset` [dx, dy] from the place's centre. It is kept as given
  and drawn at every read as field paint (`fieldPaint`, under the row's own) on the torso and every layer worn over it,
  so it lands on the suit, the top or a catsuit's painted skin whatever the body; patch `/hero/emblem`. The mint's
  readout counts each layer's faces under `fieldPaint`. The anime head's character light does not draw it yet.
  A hero made FROM A PICTURE (`capture_reference` target `character`) carries `reference: { likeness: 'original' |
  'x-like', like?, changed?, stash? }`: the agent's verdict on the picture, what an x-like hero is like and what it
  changed, and the stash its read is filed in. It is data: nothing reads it to refuse, the readout's `reference` captions
  an x-like hero (`X-like: inspired by …`), and it is patched or taken off (`null`) like any word.
<!-- /section -->
<!-- section: hero-stand | The stand | gesture: the pose the figure holds -->
  Choose `proud` for a wide stance with the chin raised or `reserved` for a narrower stance with the chin lowered.
  THE STAND. `gesture` is the pose the figure holds, in the rig's own pose words: `relaxed` (weight on the left leg,
  hips and chest counter-turned, the shoulder line dropping to the support side, the head tilted toward the high
  shoulder, chin a little down; the far arm hanging, the near arm curved, its forearm carried forward), `hand-on-hip`
  (the mirror stance, the right hand at the waist) or `guard` (soft knees, bladed, the rear heel up with its knee over
  the foot, the fists up and apart either side of the chin); `rest` for none. Or an object of pose words (the refusal
  lists them; every number is range-checked), or a list composed left to right: `['relaxed', { head: { pitch: -12 } }]`
  is relaxed, chin down (the stand owns the head's pitch;
  the anime face's `headPitch` floors at level). The presets carry values per cast (the rig has no arm IK, so each hand
  and free foot was placed by a search over its channels); `relaxed` clears the body on every cast word, the others were
  placed on the anime male and female. The anime hero stands `relaxed` unless it says otherwise (a default read when the plan
  is generated, never stored, so it follows `/hero/head`; `rest` is the one opt-out); any other hero only when it says
  so. Stored as given; it rides as a one-key clip `gesture` listed FIRST (the rig gates check it at mint and name
  `/hero/gesture` when it cannot be solved; an engine export carries it). The World, the STL / 3MF and the static GLB
  show the solid skinned at it, lit on the posed figure with the head's parts in their own frame (a nodded head keeps
  its shadow shapes); `measure_solid` and the mint stats measure the rest pose. Patch `/hero/gesture`. The readout's
  `hero.gesture` says the word, the support, the hand and forearm against the torso, bust, thighs, neck and head
  (`clearance`, millimetres past their rest overlap) and the free sole against the floor; past 5 mm it advises, as does
  `lean` or `stance` off rest beside a stand (the rig poses the rest joints, so the dial is posed twice).
  A SHOWCASE word as the stand (`heroHips`, `crossedArms`, `fistToSky`, `peaceWink`, `pocketsCool`, `jotaroPoint` …,
  each with its `…Left` mirror; the motion card lists them as the showcase poses) holds that pose's hit: solved on the
  rig, the hands resting on the body's own surfaces. It stands alone, not in a list. What a game shows by default, the
  cover's showcase and the live demo's stand and idle per kind of game, is the pose rails' (gameworld/game-poses.js): a
  fighter in its bouncing guard, a hero chest out, a person at ease shifting its weight, a mascot bobbing; a live idle
  is a door clip `idle` (in place of the form's breathing loop).
<!-- /section -->
<!-- section: hero-clips | Clips | the operator's motion as keys, durations, the ambient blink -->
  THE CLIPS. `clips: { <name>: [keys] | false }` adds the operator's motion to the hero's own (`idle`, `walk`, `wave`;
  the stand first when it stands): each key an object of the rig's pose words — the stand's, every number
  range-checked, plus `head` / `neck` as a direction to aim, `heelL` / `heelR` (degrees, ±90), `lift` (metres, 0 … 1,
  both feet free), `support: 'none'`, and `jaw` (0 … 25°) on a head with a jaw bone (the landmark head, or an include
  with a `jawHinge` joint). Stored as given and merged when the plan is generated: a name the hero has replaces its
  clip in place, a new name follows the hero's own, `false` removes one of them; `gesture` is the stand's
  (`/hero/gesture`, `rest` for none) and refuses here. The keys are values placed on this body, not words resolved per
  cast: a `/hero/cast` or `/hero/tune` edit carries them unchanged. A word the rig does not know refuses naming the
  clip, the key and the word; a key or a blend the rig cannot solve refuses naming the clip and the key or phase. The
  clips ride the rig gates, the World's clip picker and every animated export. Set `/hero/clips` to an object first
  (a path under it needs the field), then `/hero/clips/<name>`; `remove /hero/clips/<name>` drops a door clip, and
  `false` removes one of the hero's own; any other `/hero` edit keeps them. The readout's `hero.clips` (on a hero with
  clips) lists what the figure plays, the door's clips and the removed ones.
  On the ANIME head a clip may be `{ seconds, keys }` and a key may carry `face`; any other head refuses both by name.
  The anime head waves its own way (`ANIME_WAVE`, whatever the proportions): the upper arm out to the side and about 27°
  down, the forearm upright, the hand beside the head, the forearm swinging 35° out and back twice on the elbow's hinge
  (the elbow still), the head tilted toward the hand; every other head keeps the form's.
  DURATIONS: every clip of the anime hero plays a designed duration — the door clip's `seconds` (0.25 … 60), else the
  hero's own clip's (`gesture` 1 s, a hold; `idle` 4 s, one breath; `walk` 1 s, two steps at 120 a minute; `wave` 2 s,
  raised, two strokes out and back, lowered, a third of a second a key), else half a second a key (a second at least)
  — on the World page's clip preview and in the GLB alike; any other hero's clips play three
  seconds on the page and one in an export. FACE KEYS: `face` is an expression word, `{ blink, smile, open, brow }`
  or a list, read as `expression` is;
  the rig never reads it (the plan's keys carry none), and the skinned GLB draws it as a STEP track of the face's morph
  targets on a 30-fps grid, keyed half a frame early: each key's face holds until the next key, a key without one holds
  the authored face. THE IN-BETWEENS: an eye that changes between keys passes through the knots strictly between, a
  frame each, right before the next key (closing, the half lid 0.5; opening, the half lid then 0.20), each eye its own,
  cut from the end when the keys are too close; the mouth and brows on those frames are already the next key's. THE
  AMBIENT BLINK: derived on read, seeded per hero and clip, never stored — blinks 2.5 … 5 s apart, a fifth of them
  doubles, each the half lid, shut for one or two frames more, the half lid, 0.20; none across a loop seam, and none
  on or beside a frame whose drawing shuts an eye or changes one (it never fights a closed-eye key; over a half lid the
  eye shuts from it and comes back to it). A clip of 2.5 s or more bakes its blinks in; the face-only clip `face:ambientBlink` (12 s) is the layer an engine plays over the clips
  whose eyes hold the authored face (`mesh.extras.face.ambientOver`), through a filter on the blink targets. `blink:
  false` turns it off (stored only when false; any other head refuses it). The drawings are a frame each at 30 fps:
  play the GLB at 30 fps or more (at 24, Blender's default scene rate, a one-frame drawing can fall between two
  samples). The readout's `hero.clips` adds `seconds` (every clip played) and `face` (the door clips carrying one).
<!-- /section -->
<!-- section: hero-motion | Motion | locomotion that travels: walk, jog, sprint, jumps, rolls, stops, and their dials -->
  THE MOTION. `motion: { walk?, jog?, sprint? }` gives the hero locomotion that travels: each gait `true` (as studied)
  or an object of the gait's own dials plus `tilt` (degrees, 0 … 35: the body leaning into it from the hips, the spine
  straight, the head taking most of it back so the gaze runs ahead) and `seconds` (a cycle, 0.25 … 10). A walk takes the
  walk's dials (`strideLength`, `swingLift`, `armSwing`, `elbowBase`, `pelvisRot`, `shoulderRot`, `spineTwist`,
  `weightShift`, `hipSway`, `lean`, `headTilt`, `headLevel`, `ankleRoll`, `toeRoll`, `handCurl`, `wristGive`,
  `stanceKnee`, `cross`, `cadence`, `vault`, …; upright, 1.1 s); a jog and a sprint take the run's (`dutyFactor` under ½
  for a flight, `strideLength`, `hipDrive`, `swingTuck`, `armSwing`, `armBack`, `elbowBend`, `lean`, `flightLift`,
  `anklePoint`, `toeFlick`, …). The jog is soft: a half-length flight, loose arms, tilted 10°, 0.7 s. The sprint is
  effort: tilted 18°, the knee driven high and the heel tucked tight, the arms pumping at a right angle with the elbows
  driving back, a long stride with little ground and more flight, a hard push off the forefoot, 0.55 s. An unknown gait
  or dial refuses naming it. Each gait is baked on THIS rig: every toe on the gait's own path, on the floor through its
  stance and sliding back at one constant speed, the swing clearing the floor, the heel rolling up to push off, and the
  root sinking to reach a long stride along one smooth curve over the cycle (the head bobs; it never drops in a frame,
  so a camera on the head does not shake). The clip walks in place and carries its GROUND SPEED (`v`, metres a second
  at its seconds): the speed at which its planted feet stay put. A gait REPLACES the hero's own clip of that name (the
  stock walk) and a new name joins the clips; it rides the World's clip picker, the skinned GLB (24 keys a cycle; the
  animation's `extras['moj:speed']`) and the engine score (the player's `locomotion.walkSpeed`: an engine plays the
  walk at the walker's planar speed ÷ walkSpeed). JUMPS ride the same field: `jump` (standing, straight up,
  1.1 s), `jumpForward` and `jumpBack` (1.2 s: leaning into it or off the toes, the planted feet falling behind the
  travelling body at the push and landing ahead of it, or behind for the back jump, the body then rolling over them) and
  `doubleJump` (1.7 s: a first jump, a kick down off the air with the arms sweeping, a deeper second tuck) and
  `runningJump` (0.82 s: a hurdler's leap out of the sprint and back into it — the lead leg reaching out, the trail leg
  round at the side, the trunk diving over the lead, the opposite arm reaching; its planted feet slide at the hero's
  sprint speed, `air.speed`, so it plays between sprint cycles), each `true` or `{ seconds }` (0.5 … 3; the poses are
  studied). ROLLS ride it too: `rollForward` (1.5 s: the combat roll — down onto the hands, over the RIGHT shoulder and
  diagonally across the back to the hip, up through a crouch; the head never takes the floor) and `rollSide` (1.35 s: a
  tucked barrel roll to the right, shoulder to back to shoulder), and their mirrors `rollForwardLeft` and `rollSideLeft`
  (over the left shoulder, to the left; `roll.side` says which). A roll turns the whole body (the rig's `body`
  rotation), set down each moment so its lowest part rests on the floor, in place; its ground rides the clip (`roll`:
  axis, side, start and end in seconds, the travel and the speed it rolls at without slipping) — the GLB's
  `extras['moj:roll']` and the engine score's `locomotion.rolls`. STOPS ride it too: `walkStop`, `jogStop`, `sprintStop`
  (0.6 / 0.75 / 0.9 s), for when forward is let go. The game stops the character dead; the clip shows the momentum,
  starting from the gait's own frame: the swinging foot brakes under the body, the trunk pitches past the feet with the
  arms swinging forward, the trail foot steps up beside it, and the trunk recoils just past upright onto the stand. The
  feet never slide, and the lurch grows with the gait. Each gives two clips, `<name>` (the right foot brakes) and
  `<name>Left`, each with its `stop` (`from`, `lead`, the gait `phase` it starts at; the GLB's `extras['moj:stop']`, the
  engine score's `locomotion.stops`): on release, play the one whose phase is nearest the gait's. A jump is ONE-SHOT and IN PLACE: the load, the push onto the toes, the
  tuck and reach in the air, the absorb; the engine's physics flies the arc. Its timing rides the clip (`air`: take-off,
  touch-down and apex in seconds, and the height a ballistic flight of that air time reaches; a double jump's `kick`,
  the height it happens at, the upward speed it adds and the second apex) — the skinned GLB's `extras['moj:jump']` and
  the engine score's `locomotion.jumps`. In every gait and jump a raised, bent arm folds with its ELBOW DOWN (the
  shoulder rolls with the raise; never the forearm across the chest). MOVES ride it too, each a one-shot ending on its
  pose: the stances (`athletic`, `low`, `centre`, `guard`, `fencing`, `hitting`), the strikes (`jab`, `cross`, `thrust`,
  each `…Left`), a boxer's arced punches from the guard (`hook`, `uppercut`, `bodyHook`, each `…Left`: the knuckles
  solved onto an opponent's chin or ribs on the line between the fighters at the body's own reach, landing near their
  fastest and carried through, the guarding arm kept out of the trunk), the showcase poses (`fistToSky`, `crossedArms`, …) and the REACTIONS, the versus fighter's own on any
  hero (`hitHigh`, `hitBody`, `hitLow`, `stagger`: struck fast, given back slowly, the feet planted, home on the stand;
  `guardHitHigh`, `guardHitBody`, `guardHitLow`, `guardStagger` the same blows taken out of the `guard` and back to it,
  the arms kept out of the trunk; `block` and `blockBody` a punch taken on the guard, the gloves driven back toward the
  face or the elbows dropped onto the ribs);
  the rest `knockedOut` is the topple (`knockedOutDown`) and the rise (`knockedOutUp`). A cast's member is made with its
  move set (moveSetOf). Absent, the hero and every export are as before.
  Patch `/hero/motion` (set it to an object first), then `/hero/motion/<gait or jump>`.
<!-- /section -->
<!-- section: hero-gear | Gear and the swing | held and carried items by slot, and a swing word as the stand -->
  THE GEAR. `gear: { right?, left?, back?, hip? }`, each slot an item's build words, the same an equipment item takes
  (`{ item, style?, dials?, parts?, gem?, seed? }`, the equipment card): `gear: { right: { item: 'sword', style: 'dwarven' },
  left: { item: 'shield', style: 'dwarven' } }`. Stored with the laws stamped; patch `/hero/gear/right/dials/stylize`.
  Each item is placed by its sockets at true size (scaled with the figure's height) and held by its class: a blade
  through the fist, its tip forward and down (a raised forearm carries it upright: the hand has no roll, so the rest
  hold is the one the arm's swing reads best from); a staff or a bow near upright, its lower end just above the floor; a
  shield along the forearm, its face outward; `back` across the shoulder blades (a blade hilt-up over the right
  shoulder); `hip` at the left hip. Firearms: `pistol`, `carbine`, `shotgun`, `rifle`, `smg` (generic, no make or
  model; the arms library's models, lines and finishes, the equipment card's arms section: `{ item: 'rifle', model:
  'bullpup', style: 'fde', parts: { optic: 'scope' } }`, a new hero's guns stamped with their item's default model) at
  low ready in a hand, muzzle forward and down; slung on `back` muzzle down; a pistol on `hip` holstered at the right
  thigh (a long gun has no hip). A `knife` (combat, tanto, dagger, karambit) is held as a blade. The gear is rigid on its bone, so the stand, the clips, the preview and the skinned
  GLB carry it. An anime hero's gear takes `stylize: 0.7` unless its build says.
  HANDLING (laws-2 gear and the arms; gear minted under laws 1 keeps its hold): each item is fitted in the hand so it
  clears the body (capsules round the trunk, the head, the limbs and bars across the shoulders and hips, by 2.5 % of the
  height) at rest and through the poses it rides: a haft rolls out past the shoulder and the head, a blade or a gun
  turns off the thigh, a shield stands off the arm. The idle breathes through the weapon by its class (a blade's tip
  lifts and settles, a shield's forearm comes up in front, a gun sits at low ready), a haft stays upright (its wrist
  deviates against the elbow, on a hand with digits), and at every key of the stand, the idle and the walk an arm whose
  blade or gun comes inside the margin is taken out from the body until it clears. `hero.gear.<slot>.clearance` reads
  the nearest approach per clip (m, − inside) and whether it keeps the margin; your own `clips` are left as written. The readout's `hero.gear` names each
  slot's item, hold, bone, length (m) and share of the figure's height.
  THE SWING. A swing word as the gesture: `chop`, `thrust`, `rising` (a low-to-high diagonal), `cleave` (two hands),
  `plant` (a staff driven down), and the contest's `forehand`, `backhand` (level arcs across the body) and `bat` (two
  hands, level) swing the `right` hand's gear; `bash` the `left` (a shield). The hero stands in the
  swing's ready pose and the swing plays as its own looping clip (the World's clip picker, the skinned and engine
  exports). The body drives it: the shoulders and spine coil at the cock and uncoil through the strike, the trunk hinges
  over and the knees sink, both feet planted. The item sets the timing (law 8): a dagger strikes early from a small
  cock, a greatsword (or a `mass` ≥ 1.2, or an item past three quarters of the figure) strikes late from a held, higher
  cock. The readout's `hero.gear.<hand>.swing` gives the impact's phase, the contact `window`, `reachM` and `cone` for
  a game's hit test. No bow draw yet: the hand has no wrist, so a bow raised to draw would point at the archer.
<!-- /section -->
<!-- section: hero-attach | Worn objects of your own | attach: any workbench recipe, or a solid by ref, worn on a bone -->
  ATTACH. What no catalogue has (a horned crown, a bracer with a crystal, a jetpack, a tail ornament, a halo): make it
  and wear it. `attach: [{ object | ref, at, t?, bone?, size?, fit?, anchor?, offset?, rotate?, align?, mirror?, id? }]`.
  `object` is a workbench recipe inline (`{ units?, lathes?, extrudes?, sweeps?, lofts?, fields?, shells?, program?,
  cuts? }`: the workbench card's whole language, fields and code included), or `ref` names a solid already made with
  `mint_solid { kind: 'workbench' }`, copied in at the door so a later edit of that solid never moves this hero until the
  ref is set again. `at` is a rig joint (`headTop`, `neckHub`, `shoulderR`, `elbowL`, `wristR`, `hipL`, `kneeR`,
  `ankleL` …) or `[a, b]` with `t` (0 to 1) along it; it rides the bone that starts there (or ends there; a pair's
  a → b; or `bone` by id). `size` is metres along `fit` (`height` | `width` | `depth` | `max`); absent, the object's own
  size in its `units`. `anchor` (`center` | `base` | `top`) lands on the mount; `rotate` is degrees about the object's own
  axes first; `align: 'bone'` turns its +z down the bone; `offset` nudges in metres (x right, y forward, z up); `mirror:
  true` wears a reflected twin on the other side (pauldrons, earrings, wings). Rigid on its bone, so the stand, the clips
  and the skinned GLB carry it as gear; it layers over whatever the hero wears. The readout's `hero.attach` names each
  object's bone, length (m) and share of the figure's height. Patch one: `/hero/attach/0/size`; add one:
  `{ op: 'add', path: '/hero/attach/-', value: {…} }`.
<!-- /section -->
<!-- section: hero-headgear | Headgear | headgear: a mask, a cowl, eyegear, a helmet by word, swapped in place -->
  THE HEADGEAR. `headgear: '<word>'`: a mask, a cowl, eyegear, a mouthpiece, a helmet, a respirator or a visor, each a
  word from the headgear library; the words, by family, with the bodies each fits: get_solid_vocab({ id: 'headgear' }).
  The word is kept on the hero and lowered on every read, so `update_character { spec: { headgear: '<another>' } }`
  swaps it in place and `null` takes it off. Every word fits the game body; the realistic body wears the domino, the
  cowl, the circlet and the hats (built on its head over its hair, which they keep), and refuses another by name. A
  helmet drops the hair on the game body; a cowl rides an outfit build's cloak. The card's colours
  sit beneath `palette`: name a group (Helmet, HelmetVisor, HelmetTrim, Mask, MaskLens, EyeLens, EyeGlow …) to recolour
  it. A helmet by tradition (the steel pot, the K-pot …) is the outfit build's `language.head`, by word here too.
  Comic-book characters wearing them, by name: get_solid_vocab({ id: 'comic-hero' }).
<!-- /section -->
<!-- section: hero-xeno | Xeno make-up | xenoSpecies and xenoHeaddress: starter species, and practical-effects alien appliances glued onto any head: skulls, ridges, horns, head-tails, lobes, markings, ears, noses, a third eye, teeth -->
  XENO MAKE-UP (`lib/graph/xeno`). `xenoHeaddress: ['<card>' | { card, size?, coat?, replaces? }, …]` puts a
  practical-effects make-up crew's APPLIANCES on the hero: pieces sculpted, cast in foam latex or silicone, glued on with
  their edges blended into the skin, and painted. They sit on whichever head the hero wears (the landmark head, the anime
  head, the realistic head), found on that head's own skin and pinned to it, so they turn and export with the head.
  A STARTER SPECIES is the quickest start: `xenoSpecies: '<species>'` gives a skull, the appliances on it, the skin's
  colour, and its EYES and BUILD in the words of the head the hero wears: on the landmark head its `face` (eyeSize,
  eyeSpacing …) and `tune`; on the anime head its `face` (eyeWidth, eyeHeight, iris, spacing, tilt …) and an `animeBody`
  for the hero's pole; on the realistic head `face.want.eyes` and a `physique`; and on every head the eyes' colours (the
  palette's Sclera, Iris and Pupil: a grey's all black, an insectoid's gold on dark). The readout's `xenoSpecies` says what it gave on this head and what else reads it (`also`: markings,
  dress). The person's words win: a `xenoHeaddress` of their own is worn after the species' (a skull they name takes the
  species' skull's place); a `face` of their own is laid after the species' (its keys win; the realistic face's words
  merge over it); their own `tune`, `animeBody`, `physique`, `skin.tone` and palette colours (Skin, Sclera, Iris, Pupil) stand. Null takes it off. The species: `grey-visitor`, `ridged-warrior`, `ridge-nosed`,
  `lekku-dancer`, `montral-hunter`, `crested-diplomat`, `plated-insectoid`, `cone-elder`, `brain-invader`,
  `domed-telepath`, `horn-crowned`, `pointed-eared`, `tusked-brute`, `three-eyed-seer`, `snouted-guard`, `beaked-avian`; each names the screen alien it recalls (`like`) for the X-like stamp.
  THE SKULL first, for a head that is not a person's: a cranial prosthetic, the oversized foam skull a crew glues over
  the actor's own, its edge feathered into the skin at the brow line, above the ears and at the nape, over a bald cap.
  One at most; it is laid before everything else, and every other card lands on it (ridges on its brow, horns and lobes
  on its cap). `size` scales its swelling. The skulls:
  - `tall-cranium`: a long swollen cranium rising up and back;
  - `cone-skull`: rising to a cone over the crown;
  - `bilobed-brain`: two swollen lobes either side of a deep groove down the middle;
  - `domed-brow`: a high, bulging forehead;
  - `keeled-skull`: a keel from the brow over the crown to the nape;
  - `wide-temples`: the temples swollen out sideways, the skull wide and low;
  - `segmented-skull`: ringed with hard bands from the brow to the nape.
  The other cards, named for what they are, never a franchise:
  - `forehead-ridges`: curving ridges up the forehead to the hairline;
  - `nose-ridges`: a stack of fine ridges across the bridge of the nose;
  - `head-tails`: two thick tails from the back of the skull, down the back, over a bald cap;
  - `swept-horns`: two hollow horns rising from the top of the head and sweeping back;
  - `front-tails`: two head-tails from behind the temples, falling forward over the shoulders, over a bald cap;
  - `horned-tails`: swept horns, two front tails and one down the back, banded pale over dark, over a bald cap;
  - `chitin-crest`: two broad lobes off the brow, arching out over the skull and down beside the face to the shoulders
    like a hood, a hard ribbed shell of plates on each lobe's front, soft flesh behind, over a bald cap;
  - `cheek-ridges`: a fine ridge down each cheek from under the eye.
  THE FACE'S PIECES, on any head, found at its features (the brow line, the nose, the mouth, the ears):
  - MARKINGS, painted transfers flush with the skin, each its own colour (`coat` repaints it): `tear-lines`,
    `brow-chevrons`, `cheek-stripes`, `forehead-mark`, `tribal-lines`, `pale-mask`, `spot-trails`, `chin-stripe`;
  - EARS: `pointed-ears` and `long-ears` (tips glued to the ear's top-back), `lobe-drops` (long lobes), `no-ears` (the
    ears left off; nothing else can then be glued to them);
  - NOSES: `snout`, `flared-nostrils`, `slit-nostrils`, `beak`, `nose-horn`; `nostrils: 0.5 … 2.5` sizes a nose piece's
    openings;
  - A THIRD EYE on the forehead: `third-eye`, `slit-eye` (upright, a slit pupil), `gem-eye`, `eye-cluster`; coloured by
    the palette's Sclera, Iris and Pupil, so a species' eyes or the hero's own colour it;
  - TEETH: `fangs`, `sabre-fangs` (from under the upper lip), `tusks` (up from the jaw).
  APPENDAGES WRITTEN WHOLE, for a protrusion no card names: `{ family: 'horn' | 'tail' | 'lobe', at: { az, el },
  over?, stand?, pair?, length?, width?, tip?, lift?, sweep?, spread?, droop?, fall?, flat?, plates?, coat?, shell?,
  replaces?, size? }`. `at` is the address on the cap: `az`
  degrees round from the front (90 the side, 180 the back), `el` degrees up from the brow line (−40 … 90, 90 the crown).
  It grows from there in steps: `lift` starts it between the skin's normal and straight up (0 … 1) or down (−1 … 0),
  `sweep` turns it back over its length (degrees), `spread` out from the midline, `droop` lets it fall under its own
  weight, and below the chin a tail lies on the body's `fall` side ('back' | 'front' | 'shoulder'), held off it. `over: {
  az, el }` makes it HUG the head first, carried over the cap from `at` to there `stand` metres off the skin, before it
  hangs free. A LOBE is the same path flattened (`flat`, its thickness over its width), broad in the middle and pointed,
  its broad front facing forward and out; `plates` lays that many hard ridged plates across its front, a cast shell over a
  soft foam piece, the plates wearing `shell` (a coat) and the lobe its `coat`. `length`, `width` and
  `tip` are metres on a 23 cm head, scaled with the head; `pair` grows its mirror. A horn's defaults rise and sweep; a
  tail's hang. Its root is sunk into the cap and flared, as an appliance is glued, so one shape language builds horns,
  crests, montral-like domes and lekku-like falls alike.
  Each card's `like` names the screen alien it recalls, for the character target's X-like stamp. `size` scales a card
  (0.5 … 2). `coat` is its texture and colour, the hair coat's grammar (`coat: { color, cover, pattern }`); the card's
  own colour is the skin's, so the piece reads blended, and a colour or a pattern takes it past the skin. `replaces:
  'hair'` lays a bald cap under it: the hair is left off, the brows and lashes kept. The readout's `xeno` names each
  appliance, its family and region, and the pieces it placed; a head with no frame (a blank trunk, a beast's own
  skull) places none and says so. Patch `/hero/xenoHeaddress`; an empty list takes it off.
<!-- /section -->
  THE BUDGET. `hero.budget`, on every hero's readout: triangles and vertices per palette group, the plan and recipe in
  bytes.
  THE TARGET. `target` (`'720p'` … `'4k'`, or `{ resolution, framing: close | third-person | wide | top-down, error }`)
  is what the hero is drawn for: pixels per metre at that framing make each body part's radius a pixel radius, and a
  ring of N sides misses its circle by r·(1 − cos π/N). A part (trunk, pelvis, neck, limbs, feet) missing by more than
  `error` px (1) takes one split, twice the sides; a part the dress already split keeps it. Today's hero holds 720p
  third-person within a pixel; 1080p splits its trunk and limbs. The head, hands and fingers carry features, not
  outline, and are left as they are. `geocube` (a cube preset, document or `{ from, … }`) bakes the hero in the cube's
  light: the key (its sun, or its moon), the shade in the cube's ambient colour, warm bounce off its floor, a rim from
  its sky, the cube's bands; the cube's target when `target` is not named. Absent: today's studio light and mesh.
  A CREATURE names its level beside its plan (`spec: { plan, geocube }`; `update_character { geocube }`, null removes
  it): where the cube names `materials`, its horn, hoof, beak and shell take a satin gloss, its outfit's metal and
  leather theirs, and its plan's own `materials` (`{ Body: { metal: 'steel', finish: 'brushed' } }`, as an armour
  card's) the rest, all at the cube's `age`, drawn in its character light (a metal steps higher, shades darker, glints).
  The creature keeps its own light. On such a level a hero's cloth and leather are painted too (folds, a darker hem,
  rubbed leather edges); a stylist's hero wears its genre's cloths, and a group may name one: silk, velvet, wool,
  denim, linen, cotton, canvas, nylon …
  `hero.density` on the readout: each part's radius in pixels, sides, the sides it wants and its error, the worst, the
  parts still over after a split, and the era's conventions still `planned`. Revise either with `update_character`.
  THE TIERED DRESS (`form: 'tiered'`). What the hero wears and carries is drawn for its target too (the default target
  when none is named), and only ever coarser than authored. An armour or kit shell takes the sides its radius wants,
  never fewer than the skin's under it or than its standoff needs to clear it; a rolled edge or a lacing cord under 3 px
  becomes painted rim, and a row of rivets under 2 px one rivet. A held item's lathes, sweeps and gems follow the pixels
  it covers. Garments take their part's split, and a sleeve or trouser leg over both limbs of a joint covers the
  bridge between them; a couter or poleyn rides its joint's bridge, and a torso or neck piece stands off the shoulder
  balls, the web of skin over each (the arm's colour, from inside the torso to the arm's belly, stretching as it swings)
  and the cone under it that runs the torso's shoulder into the ball. `hero.spend` charges what is worn to clothing wherever it sits and counts the carried gear as its own region.
- **The realistic body (`form: 'realistic'`).** The hero's body re-sampled onto the form field: bone where it shows and
  the muscle masses placed from the rig's joints, summed into one skin, denser than authored (the torso 48 round, 64 on
  the female, with the bust in the field), the shoulder girdle with a blade, and morph-like correctives a raised arm
  wears (the pauldron, the shoulder's blend; `recipe.correctives`). The build is the cast's pole's (`cast: 'male'` or
  `'female'`: it depicts ADULTS, and a child or chibi cast asked of it is that cast's stylized figure instead, its colours
  keyed the same, the skin's colour its palette's `Skin`), dialled by `physique`: a word (`athletic`, the default; `skinny`, `heavyset`, `jacked`) or
  `{ from?, bulk, tone, weight, height }`, each −1 to 1 (bulk the muscles across, tone their definition, weight a layer
  of fat, height the stature a tenth either way); the hero stores it stamped `laws: 1`. Revise with
  `set /hero/physique 'jacked'` or `set /hero/physique/bulk 0.5`. Its head is the RELATIONAL head unless `head` says
  `landmark` or `none`: a cranium, a visage, a nose, eyes and ears, each sampled from its own direction and shaded by
  the head's field; bald, its jaw opening on the rig. Its FACE is composed (face-compose.js): per feature a named shape,
  the features agreeing by their character, drawn from a population's rolls. A realistic hero minted with no `face` gets
  one ROLLED: its seed, its ethnicity and (with no `cast`) its sex, stamped at mint, at prime age on the HEROIC
  baseline (drawn toward its population's harmonious mean). Named words BOUND the roll and the rest TUNE it:
  `face: { seed?, ethnicity?, want?, character?, accent?, nose?, beauty?, age? }`. `ethnicity`: `western`,
  `north-asian`, `east-asian`, `southeast-asian`, `indo-aryan`, `dravidian`, `african`, `latin`, `levantine`,
  `south-mediterranean`, the regions `asian`, `south-asian`, `equatorial`, `mena`, or `mixed`; a list of the base ones
  is a mix of them. `want` AIMS the face at shapes, the rest the seed's: `chin` pointed | soft | heart | strong, `nose`
  button | fine | soft | classical, `lips` full | pout | lower | fine, `cheeks` sculpted | full | apple, `outline` oval |
  heart | round | square, `eyes` open | large | almond | deep | hooded | soft, `brows` by the epidermis's shapes.
  `character: [soft −1 … angular 1, delicate −1 … strong 1]` sets the whole face's harmony; `accent` one feature taken
  far from it (memorable) or `false`; `nose` its axis (−1 short and flat … 1 long and pointed); `beauty` 0 … 1
  (0.75 the heroic baseline; lower, more character); `age` in years (16 … 85). Another `seed` is another face with the
  same words: re-roll with `set /hero/face/seed <n>`, keep what you like and aim the rest. The readout's
  `hero.realisticFace` says what was rolled (the picks, the character, the ancestry). It shapes the head and its skin
  (the ancestry's tone, undertone and hair colour, the hairline, marks, a beard, the years) under the hero's own `skin`;
  its HAIR is the composed cut (or its ancestry's; `scalp` names one instead: a style such as `long`, `ponytail`, `crop`,
  `{ style, …its groom }`, or `'none'`; the door's landmark `hair`, absent a `scalp`, is read as the nearest cut, its
  `wave` the curl; the door's `expression` is the face rig's rest) grown as LOCKS in one colour over a solid shell (realistic laws 10; `stylize`
  0 … 1 its register: 0 a realistic game's many fine locks with soft cards at the hairline and the tips, 1 a stylised
  game's few dozen chunky sculpted locks, 0.5 the default; a crop a shell, an afro a sculpted volume, a ponytail's tail a
  mass of its own, locs ropes; the scalp shows only in the splits between locks), its PIERCINGS the face's, each piece
  in its metal; its face's hair in the same register (a beard its coat sculpted, a full beard's chin hanging as flows,
  each brow and the moustache's halves a band with strokes on it). The mint
  solves the face's own FIT (`fit`, stamped beside its words, ~45 s once) so the head is the one the face studies show;
  a face whose words change wears its pole's fit until it is minted again. Dress by BODY PART: `outfit: ['fittedShirt', 'trousers']` (also
  `tee`, `fittedTee`) lies on the parts it covers, spanning the grooves between the muscles and following the forms;
  an OUTFIT CARD (`outfit: { type: 'outfit', style }`), the other words and a `stylism` are worn on its parts by
  the same cloth (each garment one piece over the segments it covers, the layers apart, collars standing, short
  sleeves turned in; its trims, buttons and emblems where the card puts them; a skirt carried down from its body), a
  panel, a cape and a hood still over the skin's envelope; `adorn` and `paint` are worn over the envelope too; an outfit takes off the body's suit (its
  Top and Bottom paint), so what it leaves bare is skin. `stocking: true` keeps that suit under the outfit (a bodystocking in the Top's and the Bottom's
  own colours), so a gap between two garments at an elbow, a hip or a knee shows their colour, not skin. Its SKIN is the character's: `skin: { tone, undertone, age,
  flush, freckles, oil, lines, dirt, paint, hairColour, … }` (tone an MST swatch 1–10 or a hex; `palette.Skin` is the
  tone when `skin` names none), painted in an export (the GLB's base colour texture) where it shows; skin under what it
  wears keeps the flat base colour. `bake: true` pre-bakes light into its corners (the unlit export): the head's layers
  and the eyes' globes cast no shadow, the eyes wear the `eye` finish. A first mint takes about 40 s (the body's slice
  and the head), then is kept. ARMOUR (`adorn: { type: 'armor', style }`, any family) is fitted to it by role: the
  trunk's plates one cuirass, its wraps hoops, the shoulders domed caps, the feet boots; the gorget only with
  `wear: ['gorget']`; a helm is left off (not fitted to its head yet). FOOTWEAR words: `boots`, `shoes`, `sandals`
  (a welted sole, straps and buckles). LOOSE words: `martialPants` (wide, falling, bloused over a cuffed ankle, a sash),
  `wideTrousers` (falling open to the floor), and `gi` (a wrapped jacket over them: a V, a standing collar, wide sleeves,
  a skirt, the belt; worn with `martialPants` it takes their sash); the authored body wears them as wide segment pieces.
  It carves as a `statue` (in one material, no skin; a bust without the arms' stumps). Refused by name: `detail` (an
  outfit dresses it), `body`, `girth` (the physique dials those).
- **The realistic head on the lofted body (a fighter's).** `head: 'relational'` without `form: 'realistic'` wears the
  realistic head, its `face` words, its `skin` and its face rig on the lofted body (the tiered body, a muscle shirt's),
  swapped in after the shirt, the neck densified under it so the head's skin runs into one column; its laws stamped as
  `headLaws`. A BODY CODENAME (`animeBody`: `toji`, `mizuki`, `satoru`, `maki`, `armstrong`, `kale`, `shonen-high`) is worn
  under it or the landmark head as under the anime head: its tune laid under the hero's own, `muscleShirt` its card (the
  muscular form), the head sized by its own proportions. A fighter: `{ cast: 'male', animeBody: 'toji', muscleShirt: {
  definition: 1 }, head: 'relational', face: { seed }, motion: { guard: true, jab: true, cross: true, hook: true,
  uppercut: true } }`. The realistic body (`form: 'realistic'`) refuses a codename: its build is its physique.
- **Armour (an armour build on `adorn`).** `adorn: { type: 'armor', style, dials?, language? }` names a suit by intent and
  direction; the laws in `control/lib/graph/armor/` compose it on every read. The hero stores the words, stamped
  `laws: 1`. Restyle in place with `set /hero/adorn/dials/coverage 0.8`, `set /hero/adorn/style 'aka'` or
  `set /hero/adorn/language/crest 'sun'`.
  - `style`: `knight` (plate), or the samurai lamellar `kuro-kon` (black lacquer, navy lacing, a gold crescent), `aka`
    (red lacquer, gold horns) or `shiro` (white lacing, a sun disc); or the hard-suits `grim-scifi` (massive power
    armour, glowing lenses, a power pack), `fantasy-space` (minimal trooper plates, a T-visor helmet) or `armored-hero`
    (a segmented suit, a faceplate helm, a glowing chest reactor). Or an inline card
    `{ family: 'plate' | 'lamellar' | 'hardsuit', dials, language, tones, emissive?, materials? }`: a new direction is a
    new card, not code. A card's `emissive` groups render full-bright; its `materials` (`{ Trim: { metal: 'steel',
    finish: 'blasted' } }`) say what its pieces are made of where its family's differ, worn on a level that names
    `materials`.
  - `dials`:
    - `stylize` 0 → 1 grows the focal piece fastest, stands plates further off the body, flares openings, and makes
      lames, rows and lacing fewer and bigger.
    - `coverage` 0 → 1 grows the suit out from its focal piece. Plate starts from one pauldron, then the breastplate,
      the bow-arm vambrace and the gorget; the partner pauldron arrives at 0.5 as a lesser piece; then greaves, cops,
      the fauld and tassets, cuisses, gauntlets and sabatons. Lamellar starts from the crested kabuto, then the dō, the
      sode, the kusazuri, the kote and the suneate.
    - `mass` sets heft.
    - `ornament` 0–3 is the edge budget, spent on the focal piece first.
  - `language`:
    - plate: `pauldron` (`spaulder` | `bell`), `focalSide`, `fnSide` (the arm that carries function takes the first
      bracer);
    - lamellar: `crest` (`crescent` | `kuwagata` | `sun`);
    - hardsuit: `helm` (`power` | `trooper` | `faceplate` | `shell` | `none`; `shell` a helm cast over the whole head,
      its words the card's `language.helmet`: the cowl's window, blank face, facets, eyes, decals, panels, fittings),
      `pauldron` (`dome` | `cap` | `segmented` | `lames` | `none`; `pauldronSide` `both` | `R` | `L`), `chest` (`plain` |
      `reactor` | `plates` | `box` | `bands` | `none`), `pack` (`power` | `jet` | `tanks` | `none`), `segments` 1–3 (the
      panel lines), `build` (`plates` | `cylinders`: the limbs in rigid tubes, the heavy suit), `focal` (`helm` |
      `pauldron` | `reactor`),
      and the archetype words, each absent the piece as it was: `arms` (`panels` | `manica` on `fnSide` | `gadget` |
      `none`), `legs` (`panels` | `greaves` | `ocrea` on `leadSide` | `none`), `skirt` (`none` | `pteruges` |
      `tassets`), `glow` (`none` | `lines`), `collar` (`band` | `high` | `none`), `cut` (`fitted`, the default from armour
      laws 2: the plates under the collarbone, the shoulders the pauldrons', a gorget for the collar | `yoke`, laws 1's).
    A card's `byLaws` (`{ "2": { dials, language, tones } }`) recomposes it from that armour law on; a build stamped
    under an earlier law keeps the card it was minted with.
  - `theme` (plate suits): `death-knight`, `radiant`, or an inline card from `control/lib/graph/themes/`. A theme is a
    motif vocabulary carried down the suit, not a skin:
    - the primary motif (a skull, a sun boss) sits full size at the focal piece, then smaller at the partner, chest,
      belt and knees, as far as `ornament` reaches;
    - the secondary motif is the field's one line (ribs);
    - the edge verbs run the edges they name (a painted rim on every plate, fur at the cuffs);
    - the crest verb stands only on the crest line (spikes or wings on the pauldron tops, a crown on the helm);
    - glyphs mark the plain fields (runes).
    A theme may add a helm, a tabard and a belt. It leans the dials and language between the style's and the
    build's own, and its tones layer over the style's. Patch `set /hero/adorn/theme 'radiant'`.
  - `with`: a KIT worn over the suit (`[{ id, mode, part, …, signature }]`), after it: a helmet or a mask in it (a piece
    on the cranium) takes the suit's helm's place, so a head of its own sits on any armour.
  - The laws, as worn:
    - one focal piece per suit, every piece sized to its body part;
    - a plate never crosses a joint (each rides one bone, and cops cap a joint from one side);
    - plate stays off where two body parts touch at rest;
    - layers one clear value step apart;
    - the edge is the ornament field;
    - lamellar rows are a sawtooth held by lacing.
  - The card's tones sit beneath the operator's palette. A kabuto covers the head, so set `hair: 'none'` (the readout
    warns otherwise). `hero.dress.armor` reads out the style, the resolved dials, the pieces worn and the focal.
  - Adornment signatures this uses, open to any kit:
    - `facing` `{ dir, r, h }`: a disc on the piece's lifted outer skin, facing the eye;
    - `boards` `{ n, len, thick, tilt, stand?, dm?, bow?, widen?, wide?, bottom, cords?, cordR?, cordGroup? }`: flat
      laced rows hung from a piece's edge, with the cords in their own group;
    - `crest` `{ shape, w, z, r }`;
    - `helm` `{ pad, n?, flare?, muzzle?, crown?, visor?, visorGroup?, faceplate?, grille?, brow?, coronet?, parts?,
      window?, ears?, gem?, scale?, horns?, ponytail? }`: a smooth helmet sized to the head (`parts`, default cranium + jaw; `['face', 'earR',
      'earL']` on the anime head; `scale` grows it about its centre, its window and trim with it). `window` opens the face: `{ brow, w, bottom, nape?, rim?: { group }, jaw?: { drop,
      curl, wrap } (cheek guards curled under the jaw), back?: { tuck } (the back rounded to the nape), hug? (the lower helm's sides and back rounded in
      like an egg toward the face, a share of the half-width), v?: { apex,
      curve?, raise?, group, stripes?: { w?, t?, span?, group? } } (the window's top edge as a raised V from its top corners
      down to the bridge of the nose, its lines carried over the crown to the nape as embossed stripes; `frame` `{ cheek?:
      [tip, top], peak?: [rise, d], gem?: { corner: [rise, d], top, bottom } }` grows it into the visor's whole frame: wide
      cheek bands tapering to the jaw, a brow band, and two horns rising to points beside a diamond `gem` set in its notch) }`; `ears` `{ r?, h?, group, cap?: { group } }` domes at the
      ears; `horns` `{ u, a, len, r, out?, up?, back?, bend?, squash?, group }` a pair of tapering blades off the temples;
      `ponytail` `{ u, len, r, n?, spread?, back?, wild?, flick?, group, tie?: { group } }` wild flattened clumps out of the
      helm's back, scattered by a fixed pattern; `gem` `{ r?, group, shape?: 'diamond', tall?, wide?, fit?: 'v', top?, setting?: { group, w? } }` a jewel on the brow
      (`diamond` a faceted rhombus stone on a rhombus border plate `w` wider; `fit: 'v'` runs its lower edges parallel to
      the V's lines and keeps `top` (in r) above where they turn: a kite in the V);
    - `volume` `{ shape: 'football' | 'cone' | 'bell' | 'slab' | 'bead' | 'plate', girth, peak?, mouth?, taper?, n?, squash?,
      bias?, extend?, at?, point?, bore?: { group }, lip?: { group, at, w?, out? }, half?: { cut } }` (`half` a flat face `cut` radii
      below the axis, level along its length: a half-egg foot's sole; a `bead`'s `peak` points to the window's end, or its
      start with `point: 'start'`: a knee pad pointing up the thigh); `plate` `{ at, profile: [[along, radius]…], span?, facets?, thick? }` an angular plate arched over the carrier's
      outer side in flat facets: a pauldron over a ball: a free solid round a WRAPPED shell's
      carrier, sized from the carrier's own axis and radius (`girth` × it) and riding its bone — figure-fluff's girth
      contrast on the rig (a ball pauldron, a barrel chest plate, briefs, a football forearm, a flared boot cone, a
      block sole, a thigh rim, a knee pad); its carrying shell only sizes it and is worn as a slender core buried on the carrier's axis;
    - `pack` `{ w, h, d, vents? }`;
    - `plaque` `{ s, w, c?, lift?, thick?, bevel?, part? }`: a thick trapezoid plate on the carrier between stations `s`
      [bottom, top], centred on the front (or at ring offset `c`, negative on the L side: a pec plate), its half-width in ring units `w` [bottom, top], lifted `lift` off what lies
      beneath, its face narrowed to `bevel` (an embossed ab plate under a chest plate);
    - the theme motifs `skull` `{ r, horns?, socketGroup? }`, `spikes` `{ count, len, r, rise?, profile? }`, `ribs`
      `{ count, r }`, `fur` `{ r, tufts? }`, `tabard` `{ len, thick }` (on a strap) and `runes` `{ count, h, w }`.
    An adornment with `stack: false` is never lifted under the ones worn after it. A shell's `rim: { group, at?, w? }`
    paints a band along its own edges.
- **Body detail and adornment as plan data** (any plan, not only a hero: `docs/examples/ring-plans/flask.plan.json` is a
  wicker-wrapped flask — woven tiles, a lip ring, a band with a buckle — from 1.2 KB of plan). A plan may carry `body: { refine, volume, creases, tiles, pads, spurs, rows,
  collars, rigid? }` (`station-loft-body.js`, the head's detail principles one scale over: named density with parameters
  frozen first, `volumize` masses, bend CREASES either side of a joint rising with the bend read from the mesh above a
  `floor`, TILES grown only where one bone dominates the whole footprint (≥ `rigid`, 0.8) and seeded per tile id (two
  windows on one part each name an `id`), PADS on the side a joint flexes toward, a world direction or away from a bend,
  SPURS on the outside of a bend, ROWS on the midline (`shape: 'spur' | 'stud'`), COLLARS round a station) and `adorn: [{ id,
  mode: 'shell' | 'band' | 'strap', part, over?, side?, s, t: 'wrap' | [t0, t1] | path, mugen, thick, rad?, support?,
  ramp?, width?, rigid?, pin?: [s, t, side, part?], signature: { kind, group, … } }]` (`station-loft-adorn.js`: a point
  of an adornment is an address lifted by the smoothed hull of EVERYTHING beneath it plus its mugen, so adornments stack;
  signatures from the library `boss`, `spike`, `buckle`, `ring`, `medallion`, `plume`, `ribbon`, `bell`, `studs`; a `ribbon` is
  a cloth strand built as the anime hair's sections are, `{ spine, spread?, width, thick, taper?, ridge?, flute?, twist?, tip:
  'square' | 'point' | 'swallow', notch? }`: a bow's tails, a streamer; any signature's `rigidity` (rigidity.js) makes its
  elements flow, each hung on a strand from where it is tied). `expandPlan`
  bakes both as pinned parts on the refined rest carrier (detail L2, adornment L3): they ride the dials and inherit their
  pin face's skin weights, and refinement extends the parts' bind blends so skinning is unchanged. An adornment and its
  signature share one pin, so a rigid adornment rides one bone (`pin` may name another carrier: a pauldron shaped over the
  deltoid rides the torso and the arm moves beneath it). Absent, zero bytes. Refusals name the pass and the part.
- **Exposure (advisory).** `measure_solid` on a layered sketch carries an exposure ledger: for every pinned
  part, how much of it is seen from six named views (frontal, three-quarter, three-quarter-left, lateral, left,
  back) through a z-buffer, flagged `reads` / `faint` / `buried`; a buried detail (a claw that never leaves its
  toe) is named in `warnings`, never refused. `exposure: false` skips it (and the two ledgers below).
- **Legibility (advisory).** Beside exposure, `legibility`: the CHARACTER HEIGHT (64 / 128 / 256 / 512 / 1024 px, the
  figure's height on screen) from which each detail FAMILY reads — at least half its parts own ≥ 4 px² and ≥ 1 px of
  thickness at their best view — and `shimmers`, the families that do not read at 256 px. "Protect the read at 128, 256
  and 512" as a number: a game-sized hero's pupils and mouth only shimmer; a face word (`eyeSize`) moves them.
- **Clearance (advisory).** When a recipe has worn parts (layer 3), `clearance`: the share of each adornment's points
  inside the body at rest and at every dial's min and max, the worst configuration and the parts it sinks into, named
  in `warnings`. Closure is per part; this is what it cannot see. `assembly` says what a layered solid is: closed parts
  joined by overlap and pins, not one welded solid.
- **Follow pins.** A pinned part with `follow: true` (on a layer-1 parent) moves with the dials as the surface under
  its pin moves — scaled and offset at its pin's own station weight, turned by a hinge that turns its parent — instead
  of riding the dialed pin frame rigidly, which translates but never scales. The `body` / `adorn` bake sets it, so a
  `bulk` that widens the chest widens the baldric with it. At rest the placement is the same; absent, zero bytes.
- **Compare (matched azimuth).** `scripts/export-wire-svg.mjs --ref <ref> --compare frontal=ref.png,lateral=side.png`
  draws the solid's silhouette at the reference's named azimuth and reports `iou`, `aspect` and the centroid
  offset per view (shape only, both normalised to their boxes), plus a sheet (reference | silhouette | overlap).
  The reference picture is never persisted; the numbers are the record.
- **Drawing on it (strokes).** For someone who thinks in lines, not station tables. A layered manifest may carry
  `strokes`: `{ id, view, intent, points: [[x, y, pressure], …], mirror?, closed? }` — `view` a named azimuth
  (`frontal`, `three-quarter`, `three-quarter-left`, `lateral`, `left`, `back`) or `{ azimuth, elevation }`, points
  normalized image coordinates in the wire's pinhole square, `intent` one of `silhouette` (a closed outline),
  `contour` (a line on the skin), `brush` (push the skin), `fold`, `landmark`. Store one with
  `update_sketch { patch: [{ op: 'set', path: '/strokes/-', value: stroke }] }` — the camera it was drawn against is
  recorded on it, so it keeps its meaning after the form changes — then `{ op: 'solve', from: '/strokes/<id>' }`
  (solve ops come last in a patch, and each takes only the keys its intent reads):
  a **silhouette** solves the continuous shape dials (`scale` / `offset` / `stretch`; `dials: [...]` narrows,
  `budget` caps the compiles) to match the outline of the WHOLE solid in that view — a drawing under a quarter of the
  solid's silhouette area, or overlapping under half its height (its width, when wider), is refused (a jaw, the head,
  the chest up; coarse checks, so trace the whole body); a local change is a contour or a brush — and leaves `solved`
  on the stroke with `iou`, the
  **residual** (the pixels the dials could not reach as a share of the drawn area, above 1 when the solid spills past
  the drawing, and its box), the dials that stopped on a bound — the grammar's edge, where it was drawn — and
  `dialsBefore`, the moved dials' earlier values; a **contour**
  grows a closed ridge strip along its resolved `(part, s, t)` addresses (`height`, `width`, `group`; `mirror: true`
  on the stroke adds the twin), pinned `follow` so it rides every dial, in the carrier's own tint, judged by exposure
  from its view; a **brush** becomes a `brush` dial (`amp`,
  `radius`, `direction`), a skin map at 1 that replays under any dial and turns down by name (`/dials/stroke.<id>`).
  Every op a stroke makes carries `from: <id>`, so a re-solve replaces exactly it; the stroke is the authoring record.
  A `/hero` or `/plan` edit regenerates the recipe and carries the strips and brush dials over where their carrier
  still is; what no longer lands is dropped by name in `stats.warnings` (re-solve it).
  `measure_solid` reads `strokes` back (`now.reached`, the residual box, hints); `export-wire-svg.mjs --stroke <id>`
  draws the stroke over the wire with the residual band; `channels: { strokes: true }` puts a drawing bar on the
  World page (`/api/sketches/<ref>/world?draw=<view>`) that hands the patch to the agent — the page writes nothing.
  Absent, zero bytes.

Worked plans: `docs/examples/ring-plans/` (a bare quadruped; the HORSE, a light riding horse at 1.6 m, core as
`polygonizer/horse-form.js` `horsePlan({ scale, palette })`; the SPHINX, a recumbent lion wearing the landmark head in
a nemes, `polygonizer/sphinx-form.js` `sphinxPlan({ preset, scale, palette })`, and Karnak's ram-headed
`criosphinxPlan()`; the BULL, `polygonizer/bull-form.js` `bullPlan({ scale, palette })`; a plan that is not a hero takes `statue`
(true or `{ type: 'statue', material, base, dials }`: carved in one material on an oblong base); the hero form, a human on the vajra rest skeleton with a `style` register) and the rigged dragon body's `seed-recipe.mjs` (it exports `plan`); the
`creature-from-plan` catalyst carries the spec forms a worker fills; the `create-hero` catalyst is the human loop on the hero form
(`docs/examples/ring-plans/hero.plan.mjs`, a cast word → the vajra rest joints, a `style` register, the `docs/examples/hero-head/` head worn as an include). Worked recipes: `docs/examples/dragon-layered/` (the dragon head: cranium and jaw as station lofts;
horns, eyes, teeth and crest spikes pinned; seven dials; six casts), `docs/examples/dragon-body/` (the
rigged body wearing the dragon head plan from `docs/examples/head-detail/` by name, through `heads`). Its `seed-recipe.mjs` is the
authoring record: the species rules live there, not in core. `scripts/export-wire-svg.mjs --ref`
draws any cast as a hidden-line wire SVG.
