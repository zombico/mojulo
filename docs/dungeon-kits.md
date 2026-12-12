# RPG dungeon kits

Four room kits made for RPG dungeons, none of them built stone as the gothic kits are: **deep-forge** (a dwarven hall
cut to work metal), **fungal-grotto** (a cave the fungus took), **drowned-shrine** (a sea god's temple the sea took
back) and **arcane-vault** (a mage's sealed archive). Each is a `STAGE_KITS` entry (`control/lib/graph/era/stage.js`),
dressed by one data-driven dressing (`era/dungeon.js` `dungeonDress`) from its style card
(`era/style/dungeon-kits.js`).

## The shape: a chamber and its halls

Each kit's starter (`era/entries.js` `KIT_STARTERS`) is the smallest dungeon it makes: a hall leading in, the chamber,
a hall leading on. The largest room is the chamber; every other room is a hall. Grow one by adding rooms and links
the way the starter does (`rooms: [{ id, x, y, w, d, h }]`, `links: [{ from, to }]`, each pair sharing a wall):

```js
{ kind: 'stage', kit: 'deep-forge', seed: 3,
  rooms: [{ id: 'adit', x: 6, y: 0, w: 5, d: 12, h: 5 }, { id: 'forge', x: 0, y: 12, w: 18, d: 16, h: 9 }, { id: 'store', x: 18, y: 16, w: 12, d: 5, h: 5 }],
  links: [{ from: 'adit', to: 'forge' }, { from: 'forge', to: 'store' }] }
```

A hall is a room narrow enough to walk (4–5 m); a chamber wants 15 m or more so its set piece has room round it.

## The card: what stands where

| key | what | where |
|---|---|---|
| `centre` | the set piece `{ kind, clear?, ... }` | the chamber's middle, kept clear by `clear` m |
| `lay` | the floor's feature `{ kind, of?, place?, ... }` | a channel beside the walk, a flood across it, a pool toward the far end (`place: 'end'`), a circle round the middle |
| `walls` | `{ kinds, share }` | the chamber's wall bases between its piers |
| `corners` | `{ kinds, share }` | every room's corners |
| `hall` | `{ kinds, share }` | the halls' wall bases |
| `ceiling` | `{ kind, every, in, z? }` | hung or floating on a grid `every` m apart, over the chamber, the halls or all |
| `light` | `{ color, intensity, radius }` | what each glow casts |
| `materials` | role → `#hex` | the doodads' surfaces; `glow` and `glow2` the self-lit |

Things at the walls and corners stand at the room props' places (`era/props.js` `wallSpots`): never in a doorway, on the
walking line or on the set piece. The kit card shapes the shell (piers, plinth, cornice, arch or none, the tiles, a
frieze, the lamps; `torch.none` for a place no hand lit).

## The principles

Each card states its principles (`principles`), and each is counted against the shared laws (`era/laws.js`
`PRINCIPLE_LAWS`: a row of laws per principle, in order; `laws.test.js` fails a card that gains a principle without
its row). The dungeons stand on the composition laws every room kit does (`focus`, `by-cause`, `corner-things`,
`air-is-furnished`, `dark-is-a-place`, `live-emitters`) and add one of their own:

- **`light-has-a-source`**: every light is something in the place that gives it; none hangs from nowhere. It is
  measured, not only stated: `dungeon.js` `sourceless(dress)` names each light the dressing lays that stands more
  than 1.2 m from every one of its own self-lit faces, and `dungeon.test.js` holds each kit's to none. A doodad that
  `shine`s lays its light by what glows (on a ring's rim, not its empty middle).

A new dungeon's card writes its principles and their row in `PRINCIPLE_LAWS`, and lists itself in
`statedPrinciples`. A card's `id` is its kit's (the laws key by it); `dressing: 'dungeon'` is what sends it to this
dressing.

## The doodads

`DUNGEON_DOODADS` (`era/dungeon.js`), each `(ctx, p, N, U, s, seed, o)`: the foot on the floor, the way into the room,
the way along the wall, a die, a seed and the card's numbers. A doodad builds its faces with `obox`, `lathe`, `panel`
and the self-lit `glowFace` / `glowGem` / `glowBox` / `ring` / `disc`, and lays its light with `shine`.

- forge: `forge-hearth`, `anvil`, `ore-cart`, `chain-hoist`, `tool-rack`, `molten-channel`
- grotto: `mushroom-grove`, `glowcaps`, `shelf-fungus`, `roots`, `spores`, `still-pool`
- shrine: `drowned-altar`, `coral`, `kelp`, `jelly-lantern`, `flood`
- vault: `orrery`, `rune-circle`, `bookcase`, `lectern`, `crystal-cluster`, `floating-crystal`

A doodad is one kit's by its look, not by rule: any card may name any of them.

## Adding one

- **A new thing:** a `DUNGEON_DOODADS` row; name it on a card. A floor feature joins `FLOOR_KINDS`.
- **A new dungeon:** a style card in `style/dungeon-kits.js` (`id` its kit's, `dressing: 'dungeon'`), a kit card in
  `STAGE_KITS`, a starter in `KIT_STARTERS`, its words in `KIT_WORDS`, its principles' row in `PRINCIPLE_LAWS`. `era/dungeon.test.js` holds every card to doodads that exist.

## Directing one ashlar crypt wall

A dressed, single-storey `gothic-ashlar` room can give an existing wall a role in
the composition. This extends the crypt's bays rather than replacing the plan:

```js
plot: {
  hall: { walls: { direction: { side: 'west', feature: 'burial', seed: 2 } } }
}
```

The nearest eligible bay to the wall's axis gets a true, larger arched recess.
`bay: 1` (or another positive integer) explicitly picks among eligible bays in
the wall's own order. Door spans are excluded. A supporting bay beside a doorway
can pick up a quiet threshold sill; other supporting bays keep the upper
architecture but give their lower register a rest. The stock wall rhythm,
vault, foundations, floor, actual doorways and collision stay in place.

- `burial`: a stone ledge and a cluster of real, light-emitting candles.
- `sealed`: a fitted bronze grille set back inside the arch, not a new passage.
- `flooded`: a past flood stain, not new standing water. `waterline` is one height
  (0.65–1.3 m, default 1.02) through the wall faces and the lower jambs. Wall UVs
  stay continuous through the grade.

The local seed changes the opening's width and depth, not which bay it occupies
or where a door lands. Other rooms and other walls stay on the stock grammar.
This is opt-in; it does not combine with the same room's authored banners,
piers, great window or pit, or with stage-wide uniform rhythm. It does not apply
to the organic chamber-and-tunnel dungeon builder.

### Burial-wall asset

For a burial feature with a stronger silhouette, opt into a replaceable,
three-bay architectural module rather than the default single niche:

```js
plot: {
  hall: { walls: { direction: {
    side: 'west', feature: 'burial', asset: 'burial-wall', depth: 0.86
  } } }
}
```

The two lower blind arches, layered central opening, upper blind arches,
string course, masonry trim and internal memorial are one assembly. It uses
pointed arch profiles, a course at 60% of the wall height, and a narrow
architectural grid fitted inside the original mounting span; broad host bays
leave plain shoulders rather than stretching the arch proportions. The centre
recess is 0.86 m deep by default (0.70–1.02 m), while the lower flanks are
0.14 m deep. The quiet ashlar replaces the wall skin under the three bays
instead of layering over peeling plaster. The centre has its own supported
candle; the assembly omits auto-seated wall torches on its face. Other
torches keep the stage's existing light plot.

It needs **three consecutive clear spans** (each at least 3 m and at least
5.45 m of vertical room) on an outside wall with nothing behind the deep
recess. It refuses a shared wall rather than cutting into a neighbouring
room. The stage's door spans, floor, vault, spawn and colliders are unchanged.
The recess is a memorial wall, not a passage. The geometry builder is
`era/burial-wall.js`; it takes a wall frame and four existing bay lines.

## Upscaled starters

The Stage card's copyable starters now compose a focal room and approach,
without changing a saved world already using the kit. The Ashlar crypt's final
sepulchre uses the revised three-bay, pointed burial wall on its exterior east
wall. The castle crypt and catacomb keep their different shells, and use a
quieter entrance and stronger light at their final set piece.

The four RPG starters give the chamber a different native backdrop: a stepped
heat shield for the forge, irregular seep rock and live caps for the grotto,
three tide-marked stelae for the shrine, and tall shelves flanking the orrery
sightline for the vault. Use `plot.<room>.dungeonWall: { side: 'north' }`
(or another cardinal side) to place the corresponding shape in a compatible
RPG kit. It chooses a clear span at least four metres wide, stays off the
doorway, and supplies a Chamber study camera. Keep the room keys in `plot`
in sync if you rename rooms, or remove the plot to use the bare kit defaults.

### Structural bays: cistern and guard hall

`stage/barrel-cistern` and `stage/guard-hall` are walkable starters. Their main
rooms opt in through `plot.<room>.roomBays: { profile: "barrel-cistern" }` or
`{ profile: "guard-hall" }` on the corresponding kit. Omit that entry for the
plain shell. Set `focus: false` for all quiet bays or a number from 0 to 1
to pick the clear bay nearest a position along the room. Profile dimensions are set by the kit, not randomized.

Both fit the same lining to the shell's support grid. On the two long walls,
the station planner drops any interval that would encroach on a doorway or its
frame, without shifting the other stations or the ceiling ribs. Profile data
selects a round arch with a deeper central pocket and common tide datum, or a
flat lintel with restrained timber sections and an iron grille over the central
blind stores niche. Jamb returns, sills and soffits are real geometry. The tide
mark is historical staining; it is not water. Existing doorways are the only
passages. This is interior dressing; shell, route, and collision do not change.
Enclosed, non-stacked rooms only; don't mix with a pit, great window, oculus or
another wall dressing on that room. The existing Ashlar starter is unchanged.

### Concept-driven chamber starters

Three new starter cards are available: `stage/ribbed-reliquary`,
`stage/timber-mine`, and `stage/octagonal-well`. They build real mesh
geometry rather than applying the concept art to the shell.

- The **Reliquary** reuses the burial arch curve for two shallow side niches,
  the larger center niche, and a continuous pointed vault. The casket and
  stone apron are solid; the visible candle cluster is its own light source.
- The **Mine** layers deterministic rock faces over the native shell and
  fits braced timber portals through its long axis. The rail bed is offset;
  the ties and rails are low floor details, not a scripted rail system.
- The **Well** clips the square planning envelope to eight wall faces,
  inserts four blind niches, and replaces the flat lid with an eight-part hip
  vault. Its radius-0.74 m light aperture uses the stage oculus. The well is a
  raised basin with a static inset water surface; it does not cut the floor.
  The center is solid and there is usable floor on both sides.

Copy the starter to get measured room proportions. Only the rooms whose
`plot.<room>.conceptRoom` is true receive the custom build. The builders
accept only enclosed single-storey compatible rooms with centered end doors.
Former starters, including the approved Ashlar wall, are not changed.
