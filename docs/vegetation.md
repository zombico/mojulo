# Vegetation: grown trees, conifers, palms and bamboo, and how to render many of them

Code: [control/lib/graph/vegetation/](../control/lib/graph/vegetation/). This page covers the science the code rests
on, the rendering rules it follows, and the known limits. Read it before changing a preset or a level of detail: most
numbers below were checked against the literature, and several first guesses turned out wrong.

## The chain, cell wall to canopy

1. **Lignin locks the helix.** Cellulose microfibrils wind round each cell at the microfibril angle (MFA). Lignin
   stiffens the matrix in shear, so the wall acts as a rod rather than a spring. The lock matters more the steeper the
   helix. `mechanics.js`: `wallModulus`, `twistCoupling`, `tissueModulus`. Wood E_L lands at 8–16 GPa at MFA 10° and
   density 500.
2. **A stem is a column.** Greenhill's self-buckling constant is computed from the first zero of J₋₁/₃ (qL³/EI =
   7.8373), not quoted (`greenhillConstant`). Stems vary along their height, so `palm.js` `ritzBuckling` solves
   Rayleigh–Ritz for E(z), ρ(z) and a crown load; it reproduces Greenhill for a uniform column.
3. **A branch is a cantilever, and one number sets its droop:** B = wL³/EI (`bendingNumber`, `elastica`). Holding B
   fixed across sizes is elastic similarity (L ∝ d^(2/3)). That is why an old tree is not a large twig: the leaf is
   the ruler, and the silhouette only looks similar (box dimension 1.51–1.60).
4. **Lignin and cambium are two dials, not one.** Lignin is how locked the wall is; the cambium is whether the stem
   thickens. Monocots (palms, bamboo, grasses) have lignin and no cambium. `grow.js` keeps them separate.
5. **Growth** (`grow.js`):
   - Light comes from a voxel shadow grid, and resources are shared by Borchert–Honda allocation (Palubicki et al.
     2009).
   - Architecture is Hallé–Oldeman's table of choices; the presets are Rauh, Massart, Troll, Leeuwenberg and Corner.
   - A species may keep its leaves longer than its architecture does (`leafLife`, in years). The evergreen
     `schefflera`, the umbrella tree of tropical mountains, keeps three years' leaves on Leeuwenberg's crown.
   - Wood follows the pipe model plus Pressler (ring area ∝ foliage above), so Leonardo's rule and taper are
     emergent.
   - Each year's extra load bends each internode, and reaction wood (∝ Δα·Δr/r², Fournier) pulls it back where there
     is wood to do it.
   - `stand` (0 by default, open-grown) grows the plant among neighbours like itself. Their crowns shade everything
     below the stand's top, which is in full sun, by Beer–Lambert through their leaf area. The low branches starve and
     are shed, so the crown lifts and narrows: a massart fir's crown starts at 0.16 of its height open-grown and 0.75
     in a stand at 0.5.
     - **Known limit:** the stand also cuts the foliage 10–20×, so stand-grown crowns read airier still.
6. **Wood is a field.** Formation time t(p) is the minimum over internodes of the first year whose radius reaches p.
   Rings, knots and board figures are its level sets (`wood.js`). Past a pixel, grain fades to its mean colour.
7. **Bark is fracture** (`bark.js`). A brittle skin on a growing cylinder takes hoop strain only:
   - dilatation keeps up with a share of it, fissures open to take the rest, and plates wider than k·(thickness)
     crack down the middle;
   - cracks run along the stem, leaning at the spiral-grain angle;
   - `persist` sheds old bark, or old cracks lean far more than the grain.

   The tile is doubly periodic, so it tiles.

## Palms: lignification without a cambium (`palm.js`)

- **No cambium, so no thickening.** Establishment growth sets the girth at the base first; after that the diameter is
  fixed and there are no rings.
- **Sustained lignification (Rich 1987) makes the trunk a stack by age.** Each internode keeps stiffening for decades,
  so a palm raises its ceiling by stiffening, not thickening.
  - Coconut periphery: 5.3 GPa at the top → 8.6 GPa at the base, green (González & Nguyen 2016).
  - Loads use wet density; young tissue is 90–95% water.
  - Result: E frozen at the young value buckles at 18 m; sustained, 27 m.
  - **Known limit:** real coconuts reach 35–40 m at 80 years, so the model is about 25% short. A stiff outer shell
    adds about 11–13% (two-zone section at the same mass), so it closes about half of that.
- **No reaction wood.** A leaning trunk keeps its lean and only the apex turns up, which is the curved coconut trunk.
  Coconut trunks carry some compression growth stress at the bend (Huang et al. 2002), but the mature trunk does not
  straighten.
- **The crown is a cohort.** Insertion angle by frond age, and an elastica rachis.
  - Coconut divergence is about 141° (140–144°), not the golden angle.
  - Handedness is 50:50 and not heritable (Davis 1963).
- **The trunk surface is the phyllotaxis.** Parastichies come in consecutive Fibonacci numbers (coconut 3/5, date and
  W. robusta 5/8), and they mirror with the hand.
- **Palm wood is bundle dots, not rings**, darker outward and downward.
- **Pool palms by age, not scale:** girth never changes, so a young palm is not a small old one.
- **A tree fern is Corner's model too.** `treefern` (Cyathea) grows as a palm:
  - a thin fibrous trunk that climbs about 14 cm a year;
  - arching pinnate fronds;
  - old stipe bases kept on the trunk;
  - dead fronds fall. A hanging skirt of fronds that wide reads as a palm's.

## Figs: what a fig adds is below its crown (`ficus.js`)

- **The crown is the engine's.** An evergreen Rauh or Troll row with a fig's leaf (F. benjamina is Troll's model,
  F. aurea Rauh's; the genus has no single model). No new growth code grows it.
- **Aerial roots are an opt-in step of the engine** (`arch.aerial` in `grow.js`). They drop from limbs within 30° of
  horizontal and hang as plumb lines 4–10 mm across. Landed, a root is a guy-cable first (it makes tension wood;
  Zimmermann, Wardrop & Tomlinson 1968) and then a pillar. The pillar joins the two sums the engine already keeps:
  - Pressler's: it takes `share` of the pipes of the foliage beyond its limb, so it thickens and the first trunk thins
    among the pillars;
  - the bending moment's: it carries `carry` of the load beyond it, so the limb behind it stops bending.
  In 20–30 grown years the props do not widen the crown. A fig's spread takes centuries of reiteration; the Great
  Banyan covers 1.89 ha on 3,772 pillars. A spreading crown comes from the architecture row, not the props.
- **The strangler's lattice** is roots grafted where they cross (inosculation) round a host that dies and rots (Putz &
  Holbrook 1989). It is drawn as two families of helices of opposite hand over a dark core, from the ground to the
  crown base. The crown is emergent on a clear bole, which a stand lifts (`stand`).
- **Buttresses** are plank fins giving about 60% of a shallow-rooted tree's anchorage. They work in tension windward
  and in compression leeward, and the biggest faces away from the crown's lean (Crook, Ennos & Banks 1997).
- **Economy by the tree's own rulers.** The fig parts cost under 2% of a banyan's crown at every level:
  - a hanging root is one straight segment, cut by the ladder's diameter rule like a twig;
  - past the cut, a curtain of hanging roots is one dark ribbon per foliage cell (Beer–Lambert, as leaves become
    blobs);
  - the lattice and the fins are drawn only at the near levels, and far off the column is a cylinder.
- **Species:** `banyan` (Ficus benghalensis), `strangler` (F. aurea) and `rubberfig` (F. elastica), all in beech's
  smooth grey bark. Large figs stand about one a hectare in lowland rainforest, so a terrain world's fig rows are
  sparse.

## Grass: the tuft as a primitive (`grass.js`)

- **A grass branches only at its base.** A tuft is tillers from one crown:
  - basal blades, each an elastica strip whose bending number sets how far it arches;
  - flowering culms standing above the blades, headed by a panicle, a plume, a spike or feathered awns.

  A kind (`GRASSES`) is a row of numbers over that one builder: blade count, length, width, stiffness, splay, culms,
  head, colours and a dry share. The reed tuft is the same idea from the culm builder. `over` retunes a kind in the builder
  (`grassTuft`, `grassLadder`); a terrain recipe's `grass` does not carry it.
- **Habit is bamboo's split carried down**, as an analogy: a tussock (intravaginal tillers, packed) or a sward
  (rhizomes or stolons, spreading). A short sward (`lawn`, 6–15 cm) is a third habit, turf: each instance is a plug of
  turf, wider than it is tall, packed into a carpet. A tuft's size on screen is its larger extent, or a plug would take
  the coarsest levels.
- **A style is orthogonal to the kind.** `stylized` (Breath of the Wild the touchstone) turns any kind into:
  - chunkier blades (at most 18 mm) that stand, even in length, of four segments (the gradient needs them: a face
    carries one colour);
  - heads only on a plume;
  - a saturated gradient from a dark base to a bright tip;
  - every normal straight up, so a blade is lit as the ground under it and the field reads as fur on the terrain.
- **The leaf is the ruler, at its extreme.** A blade is 2–25 mm wide and falls below a pixel a few metres off, so the
  ladder is short:
  - L2 every blade;
  - L1 a third of them, wider;
  - L0 seven strips;
  - LF three triangles.

  Past the grass radius the ground's colour is the meadow.
- **A tuft is lit as one volume.** Normals are bent out from its heart and up (Fox Engine's rotated normals, Ghost of
  Tsushima's clump normals), and the base is darker, all baked into its vertex colours.
- **Placement is the trees' read the other way round** (`terrain/grass-kernel.js`):
  - grass stands on open ground and thins under the painter's wood; tree cover of LAI 1 halves grass cover (Pilon et
    al. 2021);
  - it comes in patches, and in clumps that share a height dome, a lean and a shade;
  - tussocks lean out of their knots.
- **Kinds by climate.** Tall C4 grass is placed up to about 2,700 m on a tropical mountain; on Mt Kenya the C3/C4
  crossover is at 2,800–3,200 m (Tieszen et al. 1979). Tussock grass goes toward and above the treeline.
- **The far field keeps its illusion by thinning, not detail** (`scene/channels/terrain-grass.js`):
  - thinning by size bands: a tuft's `near` grows with its height;
  - past `near`, a stable rank against (near/d)² decides which tufts stand, so a patch of screen holds about the same
    tufts;
  - survivors widen by up to 1.8×, grow and shrink over the last quarter of their threshold, and are drawn toward the
    ground's colour with distance.

  This is what MGSV's size-keyed bands and Ghost of Tsushima's far tiles (the same blade count over a larger area) do.
- **Known limits:**
  - no wind yet (a vertex sway within a near active distance would be the next opt-in);
  - no interaction;
  - a big plume (pampas) close up reads as paper, not feathers;
  - exports carry no grass.


## A tree in bloom (`species.js` `cherry`, `bloom`, `over`)

- **Form from the architecture's own numbers.** The cherry is Rauh's upright trunk made decurrent (`over`: apical
  control 0.50 → 0.44, limbs at 52/64/74°): it forks low into a dome about as wide as it is tall. Weaker control than
  that grows a shrub; Troll's model grows a leader with tiers.
- **Bloom is a dress on the leaves.** `bloom` recolours every leaf face between a deep, a petal and a lit pink by its
  own baked tone, and darkens green shoots to twigs. `bloom.fill` multiplies the clusters' leaf area (`ladder.js`): a
  flowering spur carries several clusters of flowers, so the crown is a cloud where its leaves alone would be sparse.
  `leafLife: 2` keeps the blossom along two years of spurs.
- **A grove is `plants.kinds`.** It replaces the climate's trees; the cherry's crown ratio spaces it with lawn between.
- **Many ages (`growth` on a species).** A list of ages, each optionally in a stand, grows one variant at each age. A young tree is not a small old one: girth grows with the rings, and a stand's shade sheds the low limbs, so the crown lifts.
  - Measured on the cherry: 8 y ≈ 4 m, dbh 6 cm; 21 y ≈ 6 m, dbh 25 cm. In the open it forks at about 0.5 m; in a stand at 1–2.5 m.
  - A plant picks its age from its height within the species' range, with a little jitter (the pool's `plantRepeats` and the terrain page alike), and is then scaled to that height.
  - A species without `growth` keeps its variants and its pick.
- **A hand (`arch.hand`, opt-in).** The engine's shoots run straight between buds. A plant with a hand (`{ sense, twist, helix, turn, zig }`, in degrees) turns each new internode as it grows:
  - **Twist:** about the vertical (a third as much on the trunk), so every limb sweeps round the same way. This is the helix the cell wall winds its cellulose in, left in the form.
  - **Helix:** a lean toward a bearing that turns each internode, so an upright leader winds in a loose corkscrew.
  - **Zig:** a sideways zig-zag on laterals.

  Light, tropism and reaction wood still act on the turned shoot. A plant without a hand grows exactly as before: no code runs and no dice are drawn.
- **Smooth axes (`arch.smooth`, opt-in).** `axisChains` puts a point at every internode's Catmull–Rom midpoint, so a turning limb bends instead of kinking. Each half keeps its internode's node (age, tone). The cherry has both.
- **Flower by flower (`blossom.js`).** These parts are not emitted by a recipe yet; the hero grove spike uses them.
  - `bloomFlowers(plant)` puts umbels at the ends of the shoots: a bunch at every tip, spurs thinning back over the last 38 cm, and bare wood behind.
  - `flowerGeometry()` builds a flower from its parts: notched petals with a fractal edge, a cup, sepals, stamens and a pedicel. Its levels run from the whole fractal edge down to a five-fan star.
  - Past a few pixels a flower is best drawn as its footprint, one lit disc facing the eye. That is the layer between whole flowers and the crown's clusters.
- **The disc level in terrain worlds.**
  - A species in bloom grows its flowers in the pool (`plantPool({ discs: true })`: `bloom` holds each flower's centre, size and colour lit in the world's light; `bare` holds its L1 and L2 wood without the clusters).
  - The page draws a tree in bloom at L1 or L2 as its bare wood plus one disc per flower: five-lobed, facing the eye, bent by the wind with its tree, and never over about ten pixels.
  - Discs have their own budget of 1.2M flowers, given to the trees largest on screen first; past it a tree keeps its clusters. At L1 a flower is under a pixel, so every third one is drawn at √3 its size.
  - A world with no species in bloom carries none of this.

## Wind: flaccidity (`wind.js`)

- **One field, and a dial on everything it touches.** A terrain's `wind` is one seeded gust field: a mean speed toward
  a direction, gusts carried downwind at the mean speed (frozen turbulence: a gust here arrives d/speed seconds later
  d metres downwind), a log profile over the ground and a gust-driven veer. **Flaccidity** φ ∈ [0, 1] is the share of
  the air's push a thing takes. Everything that existed before wind is φ = 0 and holds still; grass and plants are born
  at 1. φ is a coupling, not a stiffness: how far a plant bends for what it takes is its own mechanics.
- **Wind on a stem is still the elastica.** Weight plus a sideways drag R·w is a uniform load in a fixed direction, so
  the droop solve holds with B scaled by √(1 + R²) and the clamp angle taken from the plane normal to the load.
  `bendTable` bakes the change of shape from still air over (R, arc, B) and the page reads it as a 3D texture.
- **R = φ · sail · F[|u|^(1+V) u].**
  - The sail is drag over weight at 1 m/s.
  - V is the Vogel exponent: flexible things streamline as they bend, grass about −1 (Vogel 1989; Gosselin & de Langre
    2011). Without it every blade lies flat by 5 m/s.
  - F is a damped oscillator at the stem's first frequency, 0.56·√(g/(B L)), with unit gain for a steady wind: a gust
    overshoots and rings.
- **A tuft or a tree is one stem its own height** (`WIND_TAKERS`, `grassTaker`):
  - a tuft sways at half its blades' middle B: a bundle is stiffer than its floppiest blade, and it keeps every kind
    under Greenhill's number (≈ 7.84), past which an upright stem cannot stand;
  - a tree's B and sail are set so a 10 m crown moves tens of centimetres at 10 m/s, as field sway records do, not from
    its weight;
  - a quiver out of phase between neighbours gives blades and leaves their own life.
- **Debris rides the same field** (`windField`, `debrisKernel`: self-contained, so the page inlines the very functions
  the tests run, and its shader's noise texture is the particles' own read). Fallen leaves and dust lie around the
  camera until the wind 5 cm up (about a fifth of the wind at 2 m over grass) passes their lift, then fly under
  implicit drag toward φ·u, with a still-air settling speed and an updraught that reaches the ground, and land. A piece
  carried out of reach comes back at its mirror through the camera, so the density holds.
- **Things a plant gives off fly too.** Petals are released from crowns in bloom (`setSources`, from the page's own
  plant tiles) when the wind in a crown passes 3 m/s, at a rate growing with the excess, flutter down at about half a
  metre a second, lie a while and are given again; two in five are the carpet under the trees. Where nothing blooms
  the page carries none.
- **Where it runs** (`scene/channels/terrain-wind.js`): a vertex shader on clones of the grass' and plants' materials,
  per instance root. Absent `wind`, the page is byte-identical. The research spike behind it, with plants, a ribbon and
  debris on the same field, is `control/scripts/spikes/wind/`.

## Bamboo: the stack as a lathe (`bamboo.js`)

- **The culm is a profile r(s) swept round a spine.** There is no bark, no rings and no spiral grain.
  - The spine is the large-deflection cantilever, relaxed under culm, branch and leaf weight.
  - An upright Moso barely bends, while Bambusa vulgaris grown leaning droops. That matches Flora of China
    ("apically drooping"); no source describes a nodding mature Moso tip.
- **Why no visible chirality.** It is not the wall: the normalized extension–twist coupling peaks near MFA 10°, and
  bamboo sits there. A tree's hand shows through spiral grain, which builds up over the cambium's layers, and through
  bark cracks opened by radial growth. A culm has neither.
- **Elongation (Chen et al. 2022).**
  - The shoot carries its nodes and diameter when it emerges (Wei et al. 2017).
  - More than 40 internodes elongate at once, each over 3–4 weeks (slow, then a burst of about 6 days), lower ones
    first. Peak 114.5 cm/day; full height in about 40 days.
  - The model reads a supply bell through a beta-shaped window per internode, and lays down wall volume, so length =
    V/(D·t).
  - With the node interval set to reproduce the peak, it predicts 35 days to 95% height.
  - **Known limit:** a constant-speed wave has 33 internodes elongating at the peak, not more than 40.
- **Form (Moso).** About 50 internodes; the longest is #18 at 35 ± 10 cm; the base ones are about 3 cm. Wall t/D is
  U-shaped: a thick butt, about 0.085 mid-culm, about 0.15 at the tip. H ∝ D^0.629 (Inoue 2013).
  - Use a taper with a finite tip. D ∝ (1−x)^p blows the last internode up under volume conservation.
- **Wall.**
  - Graded outer to inner: 25.6 vs 3.8 GPa (Jiang et al. 2024), fibre fraction 0.6 vs 0.1. That gives about 6% more
    EI than a uniform wall.
  - Hollow vs a solid rod of the same mass: the tube stands about 1.7× taller.
  - Moso's buckling safety factor is about 2.7. No published value exists; an estimate is 1.5–2.5.
- **Maturation is the palm's opposite.** Outer fibres finish by about 6 months (Huang et al. 2012), while dry density
  goes 0.26 → 0.63 g/cm³ over three years (Uchida et al. 2022).
  - The safety factor is lowest just after elongation (about 1.9) and about 2.7 by one year, then flat.
  - A palm's stack gains safety with age; a culm mostly gains weight.
- **Nodes.**
  - They add no measurable bending stiffness (Taylor et al. 2015). They are ring stiffeners (Schulgasser & Witztum
    1992), and sheaths brace the growing culm.
  - At Moso's mid-culm wall ratio the Brazier ovalization moment sits at the fibre-failure moment: 1.1× with hoop/axial
    stiffness 0.07, 0.94× at 0.05. So nodes matter at the margin.
- **Colour by age** (foresters' 'du' classes, Xu et al. 2022): year 1 emerald with a white wax ring below each node;
  years 2–3 light green; years 4–5 greenish-yellow with darkening nodes; then greyish-white. Leaves are kept two years
  at a time, so odd-aged culms yellow in spring (Mei et al. 2020).
- **Groves.**
  - Moso: 1,200–2,000 culms/ha intensively managed, about 4,000 managed, about 7,200 in Taiwan, about 11,000
    unmanaged. Rhizomes extend 1.27 ± 0.90 m/yr (Kawai et al. 2008).
  - Clumping B. vulgaris: 50–90 culms per clump, about 7 m across after 10 years (PROSEA).
- **Reed** (Phragmites) is the same builder at a hundredth of the mass: a leaf per node, blades turned downwind, a
  plume.

## Conifers: grown by rule (`conifer.js`, `conifer-mesh.js`)

The self-organizing engine grows `fir` (Massart), but a real spruce or fir defeats it: tuned by data alone, its crown
came out 1.2 times as wide as tall, and every attempt to narrow it starved the laterals or grew a spire with an empty
middle (the mid-crown whorls grow, then are shed within three years). The light economy boom-busts on a dense crown of
long-lived needles. So Norway spruce, silver fir and Scots pine are grown by rule, as palms and bamboo are, one rule
per thing a person sees:

- **A cone by construction.** A branch extends ratio · g0 · exp(−depth/shadeDepth) a year, so its length is the
  leader's height gain since it formed times the ratio. Crown diameter over height is about 0.2 for spruce and 0.3 for
  fir (tuned: no source gives the ratio).
- **The flat top** (Edelin 1981, for Abies). The leader slows with age while the top whorls keep widening, and an old
  fir's top laterals turn up.
- **Architecture** (Edelin 1981). Abies is Massart's model; Picea sits between Rauh's and Massart's (orthotropic first
  year, drooping after, with an upturned current-year tip); Scots pine is Rauh's short-shoot model: a whorl of shoots at
  every year node, which whorls again, so a limb ends in a candelabra and its laterals are shed after about seven years.
- **Needle retention** (European Atlas of Forest Tree Species 2016; Reich et al. 1996): pine 2–3 years, spruce 6–7,
  silver fir 6–9. A shoot is clothed back as far as its needles live, so a pine's needle mass sits in clumps at its
  limb ends.
- **Shade tolerance** sets the live crown: fir > spruce > pine. In a closed stand a pine keeps the top third to half of
  its stem, spruce and fir 0.6 or more.
- **Bark by height.** Spruce is thin, small scales; silver fir smooth grey with resin blisters; a Scots pine is grey
  plates low and papery orange from about 0.45 of its height.
- **Needles as shoots.** The page draws opaque vertex colour, so needles are toothed strips whose edges read as needles
  (a crossed brush for spruce and pine, a flat two-ranked spray for fir, a brush on a fir's sunlit top). Shoots deep in
  the crown are dropped, and a `volume` factor widens the brush and spaces its teeth by the same factor, so a shoot
  stands in for the finer shoots not grown at the same face count.
- **Far off, not a cloud.** The far levels come from the crown's own envelope: tiers (L1) and a spire (L0) for spruce
  and fir, a quarter of the voxel puffs' faces and closer to the tree's silhouette at 32 px; a pine is clumps, one per
  limb. Voxel puffs on a spire read as topiary.
- **Where they grow** (`plants.region: 'eurasia'` on a terrain world): boreal spruce throughout and pine on dry ground;
  temperate beech and oak low (alpine beech alone), silver fir with beech in the montane belt (500–1,800 m in the Alps), spruce to
  the treeline (the subalpine belt with larch and Swiss stone pine at 1,800–2,100 m), pine on dry and poor ground.

## Rendering rules

- **A species is a pool.** K grown variants × four levels of detail, placed through `repeats` (one template, N
  transforms). Never N meshes.
- **No yaw on instances.** Light is baked into the faces, so a rotated instance would carry its lit side with it.
  Variety comes from variants baked at their own yaw. A lean is a variant grown leaning that way; so is a lathe, even
  though its geometry is symmetric.
- **The level of detail is the pipe model.** An axis is drawn only while its diameter covers a pixel.
  - Foliage past the leaf size is a turbid medium: coverage-preserving Beer–Lambert clusters, shrunk by cover^0.35.
  - Pick the level per placement from the size it projects to, from the nearest of a scene's bookmarks, not only the
    first one.
  - Then spend a draw budget (`plantRepeats({ budget })`): the placements seen largest step up a level first, until the
    budget or the cap. A scene of a few dozen trees gets the cap everywhere. A forest keeps the ladder.
- **Split what has different rulers.** A bamboo culm picks its level by its diameter in pixels, its foliage by the
  leaf's length in pixels, as two templates.
  - The culm's node stack costs rings: 4 a node for the ridge, 2 for a colour band, drawn only where a band spans at
    least 3 px, and none past that.
  - Do not instance one internode: 50× the instances, a non-uniform scale and a full rotation the World transform
    lacks, and the same triangles drawn.
- **Tint what only changes colour.** A culm's age is a per-instance tint, so the pool is by size and lean only.
  - A tint multiplies, so it cannot turn white wax into a dark node: first-year culms get their own template.
- **Mid-distance bamboo foliage is one card per branch.** Blobs there read as pom-poms along the culm. The card's
  width is shrunk by Beer–Lambert coverage, and each card rolls and droops on its own.
- **Trunks wear their surface as a texture, in the near levels only** (`tiles.js`).
  - A tree's axes thicker than 6 cm are bark quads in L3 and L2, carrying the species' fracture tile (`barkTile`: one
    per bark preset, 0.6 m square, periodic, so it runs up and round with no seam). The tile's metres are the bark's
    metres. Far levels keep plain tubes, where a tile would shimmer.
  - A palm's trunk is not a repeating surface (a date palm keeps its leaf bases only near the crown), so each grown
    palm gets its own texture unrolled over its whole trunk (`palmTrunkTexture`), mapped once (v = s / length).
  - A textured face carries `fill` white-lit (the World page multiplies the texel by it) and `plainFill`, the tile's
    mean colour lit. The World page draws textured template faces as instanced meshes of their own. Exports cannot
    texture an instance yet, so glTF, USD and the print shells draw those faces in `plainFill`
    (`face-mesh.js plainFaces`).
  - Not yet: the culm's node tile on instances (v = node count), which would drop the near level from about 98 rings
    to 11.
- **Bamboo stands as a grove** (`groveItems`). Where a scene puts one bamboo, a clumping bamboo grows one clump
  (`clumpGrove`: tens of culms, the outer ones leaning out) and a running bamboo grows a patch (`runningGrove`, about
  6,500 culms/ha). Both are grown in metres and laid into the scene's units by the item's height. Each culm stands on
  the ground where it lands, and none in the water.
  - A clumping bamboo's pool adds culms grown leaning 14° and 24° at six azimuths. A culm picks the variant nearest its
    lean and way; a lean is a variant, never a yaw.
- **Tree crowns are the weak part.** Broadleaf and fir crowns are young and airy, and at L2/L1 their foliage is
  clusters that read as popcorn close up.
  - In the form render (gen-7) a realistic crown is drawn as flock (below), which answers this for its near levels.
  - Spray cards (the bamboo finding, carried over) read as leaves close up but airier than the clusters at 50–60 m, and
    a fir's flat sprays go edge-on. They were tried and not adopted.
  - Fuller, older crowns are the open problem. Palms and bamboo do not have it: their foliage keeps its true shape at
    every level.

## A realistic crown as flock (`channels/form-flock.js`)

A miniature terrain maker cuts sponge into a tree's masses and glues it onto an armature. It reads as a tree because the
sponge is porous: light passes through its net as through a loose canopy. The realistic crown (`crowns: 'realistic'`,
form/flora-read.js `REALISTIC`) already has the armature: puffs on its limbs' leaf-holding sections. Drawn as opaque
lumps, they read as topiary. Drawn as flock, they read as a canopy. Flock is the realistic crown's setting, on unless a
stage says `crowns: { form: 'realistic', flock: false }`.

- **The sponge.** A pixel of a puff marches into it along the eye's ray (`FLOCK_LOOK.sponge`), through a field of two
  octaves of value noise at leaf-cluster grain, in the template's own metres. The threshold is porous at the skin and
  dense toward the core, as a trimmed sponge is. The first solid sample is the pixel, its depth its shade. A ray that
  meets none went out through the holes and is not drawn, so the sky shows through. No geometry is added: the puff is
  the bound the march stays inside.
- **The light through.** Seen against the sun, the thin parts (a shallow hit, every leaf) take the sun's light through
  them (`FLOCK_LOOK.glow`). This is the largest change in how a crown reads.
- **The leaves at the ends** (`flock.leaves`, on by default). The sponge's skin carries the species' own leaves: its
  outline (vegetation/twigs.js `LEAF_SHAPES`, a table of half-widths, `FLOCK_TABLE`) at the grower's leaf length
  (an oak's 0.11 m, a beech's 0.09 m; never the species' stylized `leafScale`). A leaf stands in a cell where the
  sponge under it holds, its midrib out of the puff and a little down. A pixel walks the cells its ray crosses in the
  skin and draws the nearest leaf it meets in front of the sponge. Under a few pixels, leaves thin out
  (`FLOCK_LOOK.leaf.px`), so a far crown is its sponge alone.
- **The shadow** (`flock.shadow`): `'sponge'` (the default) puts the same field in the crown's depth pass; `'solid'`
  casts the puffs whole; `'none'` casts no crown shadow. The sponge's shadow stays mostly solid: a sun ray crosses a
  whole puff's dense core, and the shadow map's filter blurs pores this small.
- **Far off, the same sponge.** The far card (`FLORA_FAR`) bakes a flock crown from the very march the page's GLSL runs:
  `flockMarch` is its twin in JS, and the page inlines it by its source, so the tests run what the page runs. Each
  texel a puff covers is marched along the card's view: a miss is left empty, a hit is shaded by its depth and faces
  its puff's own round there, and a thin hit is marked so the card also takes the sun through it. Seen side-on, a puff
  covers about 85% of its outline. The bake adds about half a second to a stand's load (measured with everything flock
  adds, in software GL).
- **In the fall, it sheds.** A deciduous flock tree already turns its own share of the level's `autumn`
  (form/flora-read.js `AUTUMN`); it sheds by the same share × `FLOCK.shed`, so a wood in the fall is never one density as
  it is never one colour (the page's `FL.bare`, one a plant, carried only on a flock page in the fall). Its sponge thins
  from the outside in (`FLOCK_LOOK.fall`: the threshold raised more at the skin than the core), so the crown opens on its
  limbs; its leaves at the ends thin with it, the last few hanging on; its top sheds before its foot. What is left is
  shaded from its new skin, so it reads as the tree's turned leaves with the sun through them, not as the dark heart of a
  full crown. Its shadow lets more sun to the ground, and its far card is baked at its template's mean shed. On the
  island path at `autumn: 0.9` its trees shed 27–85% (60% on average).
- **Bushes too.** On a stage whose realistic crowns are flock, a leafy bush that reads as clump foliage (a habit with a
  `flock` row in form/bush-form.js `BUSH_HABITS`: the dome, box and laurel; the fountain, forsythia) stands its mass as
  puffs (`bushPuffs`): one where a clump stands, by the clumps' rank, set in from the outline and kept apart, so they
  overlap into one mass the bush's shape. A fountain's follow its arches instead (`flock.along`): runs of smaller, coarser
  puffs, long along each arch, over its outer part where its leaves are, shrinking toward the tip, so it reads as
  arches and not as a hedge (about 40 puffs, 800 triangles, as many as its leaf cards had). They are drawn as a realistic crown's: the sponge, the bush's own leaf at its
  size (a box's 4.5 cm ovate), the light through, its far card baked from the sponge. Its sponge is finer than a
  tree's (`grain`, written into its material's source, so a tree's source is as it was), and none of its leaf-card
  clumps are kept. The rosette (hosta, fern) and the needled habits keep their own look.
- **Where it is drawn.** `crowns` is read by form/flora-read.js `readCrowns` for a geocube's path and town (their stage),
  its `geotown` and its `geocity` (their street trees, a geocity's composed towns too), and a glyph map's tiles (the map
  level's `crowns`, or a gameworld glyph level's: era/geocube.js `SCENE_STAGE_WORDS` is what a scene and a map both hand
  their stage, so the map's plants carry the one reading). A geotown or a geocity plants its
  own trees where it found them room, `plants.apart: false`: none moved or shrunk by the stage's trees-apart rule, a
  realistic one still raised to its headroom, and a geotown's room is measured by the realistic crown's own reach. A
  realistic tree stands at its scene's own height (no re-ranking into its species' range), so a residential street is
  not a forest.
- **Grown one way** (form/flora-read.js `REALISTIC.lean`). A tree its scene gives a way (`toward`) is grown lopsided: its
  masses behind its stem drawn in, all moved forward, its limbs grown to them, and its copy turned to face its way. Its
  room is measured behind it only (`treeSizes`' `back`), so it fits between the street and a house. A geotown gives each
  realistic tree within 12 m of a house the way away from them (its street, or the far side of its yard); a geocity
  gives its street trees the way to their street's middle. On valley-morning's town: 27 trees (21 plain), 19 grown one
  way.
- **Young trees** (a tree's `young`). A tree its scene planted recently is drawn in the plain crown, airy as a sapling's,
  though the scene's crowns are realistic; it is never grown one way. A geocity with realistic crowns plants a share of
  its street and park trees young (`TREE.young`: about a third, 5–8 m), and its vacant lots' self-sown trees all young;
  without realistic crowns it is as it was.
- **A residential mix.** A geotown's residential pattern (`bay-and-gable`) and a geocity's outskirts plant maples, flowering
  cherries and birches; on valley-morning's town, maples at 11–14 m, cherries at about 9 m, birches at 12–14 m and
  the shade beeches at about 17 m.
- **Hedges and gardens.** A clipped hedge is a habit no leaf form names (form/bush-form.js `BUSH_HABITS.hedge`): a
  segment of a box its height long, flat on top and straight-sided, its flock's puffs runs filling it, the upper row
  bridging the seam to the next segment. A geotown lays its hedges (a front line's, a hedge fence's) as these segments end
  to end, each turned along its line (a bush's own `yaw`). Its gardens are filled with small plants (`houseplants.edging`
  in geotown/pattern.js): a row along a house's front between its foundation shrubs, and companions beside each bed's
  plant; box balls, heathers, hostas and little flowering shrubs in bloom. On valley-morning's town: 25 hedge segments,
  40 flowering shrubs. These are the form render's only; the painted gardens are as they were.
- **Absent, nothing.** A page without flock crowns carries none of its code (`form-flock.test.js`).
- **Known limits:**
  - the occlusion prepass and the exports (GLB, USD, engines) see the puffs whole;
  - a leaf whose tip would pass the puff's mesh is clipped by it, and a few leaves stand clear of the mass;
  - gen-6's painted realistic trees (era/isekai.js `realisticBands`) do not draw it;
  - close up, a bush's puffs show their facets in its light (the sponge's shade breaks them, its normals do not);
  - the march's cost is not measured on a GPU yet.
- The spike that found it, the crown as it was beside the sponge and the sponge with leaves, from the same cameras:
  `control/scripts/spikes/flock/`.

## References

- Rich 1987 (Bot. Gaz. 148:42; Am. J. Bot. 74:792).
- González & Nguyen 2016 (Front. Plant Sci. 7:1141).
- Killmann & Fink 1996.
- Fathi 2014.
- Davis 1962, 1963.
- Huang et al. 2002 (Tree Physiol. 22:261).
- Niklas 1994 (Am. J. Bot. 81:345), 1998 (Ann. Bot. 81:23).
- Palubicki et al. 2009.
- Hallé, Oldeman & Tomlinson 1978.
- Fournier et al. 2006.
- Hutchinson & Suo 1992; Bai, Pollard & Gao 2000.
- Säll 2002.
- Chen et al. 2022 (Plant Cell 34:3577).
- Inoue 2013 (J. For. Res. 24:525); Inoue et al. 2012, 2017, 2021.
- Wei et al. 2017 (New Phytol. 214:81).
- Uchida et al. 2022 (Front. For. Glob. Change 5:868732).
- Huang et al. 2012.
- Jiang et al. 2024 (Materials 17:2069).
- Amada et al. 1997 (Compos. B 28:13); Sato et al. 2017 (PLoS ONE 12:e0175029).
- Taylor et al. 2015 (Wood Sci. Technol. 49:345).
- Schulgasser & Witztum 1992 (J. Theor. Biol. 155:497).
- Kanahama & Sato 2023 (Sci. Rep. 13:18158).
- Xu et al. 2022 (Remote Sens. 14:2550).
- Mei et al. 2020 (Front. Plant Sci. 11:550).
- Kawai et al. 2008 (J. Jpn. For. Soc. 90:151).
- PROSEA (Dransfield & Widjaja 1995).
- Flora of China vol. 22.
- Zimmermann, Wardrop & Tomlinson 1968 (Wood Sci. Technol. 2:95); Mackinnon et al. 2019 (PLoS ONE 14:e0226845).
- Putz & Holbrook 1986, 1989; Ludwig et al. 2019 (Sci. Rep. 9:12459).
- Crook, Ennos & Banks 1997 (J. Exp. Bot. 48:1703).
- Edelin 1981 (Bull. Soc. bot. Fr. 128:177).
- European Atlas of Forest Tree Species 2016: Caudullo et al. (Picea abies), Mauri et al. (Abies alba), Houston Durrant et al. (Pinus sylvestris).
- Reich et al. 1996.
- Priehäusser 1958; Geburek et al. 2008.
- Tieszen et al. 1979 (Oecologia 37:337); Pilon et al. 2021 (J. Veg. Sci.); Wohllaib 2021 (GDC, "Procedural Grass in
  Ghost of Tsushima"); the Fox Engine's grass and brush classes (FoxTool, the MGSV Modding Wiki).
