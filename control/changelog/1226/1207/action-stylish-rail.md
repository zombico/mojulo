### Fallen Angel's rail: a two-level game, a gothic town at night and then the cathedral

- **The stylish rail's starter is a two-level game.** A Fallen Angel pitch laid with no level now lays level 1, a gothic
  old town at night walked down its main street into its square, and level 2, the cathedral, entered by the church door
  on the square (`links: [{ from: 'town', to: 'cathedral', kind: 'gate' }]`, `start: 'town'`). A pitch whose words name
  another building plan (the citadel, the catacombs, a tower…) gets the town first, then that plan.
- **Level 1 is a full action level fought down the town.** Its cast: a ravager in a duel at the street's head; a
  melee in the market street, in three waves (zombies, then fiends among them, then a hulk with fiends); and the
  warden on the square, a boss behind fiends and archers. It plays as a wave gauntlet whose arenas wake in walk
  order, and the church door at the walk's end is the gate to the cathedral. Its infernal kin are beasts of the pit,
  not people: the fiend a hellhound (a wolf grown dire and burning, horned), the hulk a hell-boar (horned, plated, a
  spined tail), the warden a winged bull of the pit, crowned, that breathes fire; one brood, its ornaments in flame.
- **`gothic-town`, a geotown pattern and an arch style.** A northern gothic old town: timbered and stone town houses
  built to the walk under steep slate, in soot, ochre and oxblood, lanterns on cast-iron posts, setts from wall to
  wall. Its market street is about 19 m wall to wall, wide enough for a melee, and its square has no fountain, so a boss
  has the middle; lanterns of its own stand round the square and at the church door. It is tight, as a European old town
  is. Its blocks are shallow and its houses deep, so each back is a paved court a few metres deep behind stone walls,
  with no lawn, tree or shed (a pattern's new `courts`). It has no cars (`carless`), and no hydrants, bins, bike rings,
  post boxes or street-name signs (`furniture.modern: false`), only its lanterns. Its neighbourhood `street-and-square` lines the main street with
  shops on both sides and runs it into the church square (`geotown/pattern.js`, `era/arch-style.js`).
- **A geotown walked down its main street (`route: 'main'`) is one path.** The walk follows the first main street into
  the square and ends at the church door (`geotown/route.js`); a gameworld's geotown level that names it exits there.
  The walk is shut in, so the level is the path and nothing beside it. A barricade of carts, crates and barrels stands
  behind the start, past the square and across every street that opens off the walk, and a railing on a stone kerb runs
  round the square except where it opens to the street. Each one is a collider (`mainClosures`). A town not walked so
  draws none.
- **Fights on a town level (`goal.tasks` with `at: head | street | square`).** A geotown level that walks its main street
  lays its fights at the street's head, along the street and on the square (the square's place takes the street before it,
  wall to wall). Each place is sealed off the street like a
  room's doors, and each fight is held to the same laws as a building's (`gameworld/town-places.js`).
- **A town read in gen-7 at night is baked under the moon and its lamps.** Before, the form render's buildings were baked
  only by day, and a night town fell back to its paint. Now each street light (a lantern's glass, or a lamp's head)
  bakes a warm pool into the walls and the setts, by a room lamp's falloff, its shadow tested against the buildings.
  The moon lights the rest of the paint, read as its albedo, and the lamps' glass glows. A square's setts are laid in
  3 m cells at night so its pools show. The page lights the relief
  near the eye from the nearest lamps (`form/sun-light.js` `lamps` and `albedo`, `geotown/scene.js` `NIGHT_LAMP`).
  Day towns, and towns not read in gen-7, are byte for byte as they were.
- **The stylish rail's Halo Meter fills faster and lasts longer.** The meter a Fallen Angel pitch lays
  (`styleMeter: 'auto'`) now holds four stocks, takes 10 for a blow landed and 14 for a hit taken, and drains 0.3 stocks
  a second while transformed (`STYLISH_HALO`, `gameworld/style-meter.js`). The hero transforms after about 30 blows,
  where it took 50, and stays transformed 10 s on three stocks and about 13 s on a full gauge, where it was 7.5 s. A world
  that writes its own meter keeps the runtime's defaults under its own numbers.
- **A run pitched into the charge (`pitch`, a motion axis; the vibe word `driven`).** A hero's motion takes a new axis,
  from upright to driven: how far the trunk leans into the run. At 1 an energetic jog's 14° doubles to 28° and the
  sprint's 22° becomes 26°; the walk is its own (`gameworld/hero-vibe.js`). Lucien's run in Fallen Angel's first build
  leaned about 28° (its clip measured off that build's page), where a vibe could give at most 14°: his motion now reads
  `driven` (the worked example, `docs/examples/fallen-angel`). A hero that does not say it is as it was.
- **Fallen Angel moves at nine tenths.** The feel card's ground is walk 1.98, run 6.3 and sprint 8.55 m/s, where it was
  2.2, 7 and 9.5 (`gameworld/feel/cards.js`); the strings, the jump and the air are unchanged.
- **Fallen Angel's camera indoors is its camera outdoors.** A card's view can say `tall: false`: its orbit chase is never
  lifted by a building's tall room (`gameworld/levels.js`, as a shoulder card's already was not), so the cathedral's
  nave is played from the town's distance and height, not stood back 1.55× and 2.6 m higher. Fallen Angel's says it;
  every other card's chase is as it was.
