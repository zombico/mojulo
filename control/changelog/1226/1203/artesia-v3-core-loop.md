### Artesia v3: see it, go to it, deal with it, get something

The Fable of Artesia's first turn of its core loop, on the coast road: a point of interest seen from a height, gone to,
dealt with, and a reward that shows the next. The combat stays as the practice room plays it, save the spin.

- **The spin attack is the sword held and let go**, as the action-adventure has it, no longer back + heavy.
  - **An arsenal's `charge`** (`gameworld/combos.js`): `{ at, show?, move? }`, seconds held to be ready, seconds
    before it shows, and the walk's share while it is held. It needs a combo on the beat `L+` (the light held and let
    go), and it is lowered onto each weapon whose combos have one (`moveset.charge`).
  - **The held charge's runtime** (`worlds/controllable/held-charge.js`) reads the hold the moveset does not. The press
    is the first cut as ever. Held past `show`, the hero is lit (`e.heldCharge`) and steps at the charge's share of the
    walk. Let go past `at`, it hands the moveset `L+`. Let go early, nothing more. A blow taken, a roll or a fall drops
    the hold.
  - It is emitted only into a page whose hero's moveset carries a charge (`heldCharge`, `EMISSION_OPT_IN`), so every
    other page keeps its bytes. The body's glow while charging is drawn only on those pages.
  - **Artesia's kit** (`ARTESIA_ARSENAL`): the spin on `L+`, its charge 0.75 s to be ready (the feel card's 45
    frames), lit from 0.5 s, stepped at 0.35 of the walk. Back + heavy is now the heavy's own (the thrust).
- **Her shield is a magic shield, the ward**, so no shield is strapped to her arm and animated with it.
  - **A weapon's `guard: 'ward'`** (`gameworld/combos.js` `GUARDS`): the shield's pose, lowered with the prop `ward` in
    place of the shield's wood.
  - **The page draws it** (`scene/channels/controllable`): a disc of translucent lavender light held before her chest,
    square to where she faces. It has a rim and a slow six-sided ring turning in it. It opens over a tenth of a second
    as the guard comes up, breathes while held, and flares while a blow is blocked on it. It is drawn only on a page
    whose hero's weapon has a ward (`wardOn`), so every other page keeps its bytes.
  - **Artesia's sword guards with it** (`ARTESIA_ARSENAL`). The guard's timing is the feel card's as before.
- **Her roll is a dive and a tuck, slower and further.**
  - **The dive roll** (`polygonizer/hero-jump.js` `diveRoll`): she gathers, launches laid out with her arms reaching
    ahead, meets the floor with her hands, tucks, rolls over and rises. A roll clip may lift the hips off the floor's
    solve with its own `rise` channel, which is read only by a clip that writes it.
  - **A feel card's `dodge.clip`** (`gameworld/feel/lower.js`) is lowered as `rule.rollClip`. `rollingHero` and
    `rollingLevel` (`gameworld/levels.js`) play it through the roll in place of the page's whole-body tumble, on the
    practice room's hero and a level's pilot, and only where the hero was minted with the clip. The runner mints it
    with the hero (`runner.js`).
  - **The page** blends into that roll over 0.05 s in place of the gait's 0.18 s, so the dive is not lost in the blend.
    Only pages whose hero rolls through its clip emit this (`rollClipOn`).
  - **Artesia's card**: the roll over 44 frames where it took 22, at 4.93 m/s, reaching about 2.3 m where it reached
    1.5. Its invincible frames stay the same share of it.
- **Her run, and a sprint over it on her stamina.** The held run (`run: 'held'`, `gameworld/hero-rows.js`) is the
  library's sprint clip at the card's run, 5.5 m/s every way, in a fight and out of one (no guard walk). It no longer
  runs at the sprint with nothing held (`runSprint` is gone from it). F held sprints at 7.5 m/s on her stamina, and
  F F rolls on it.
  - **Artesia's stamina** (the card's `stamina`): five seconds of sprint, a roll a quarter of it (four from full, none
    while winded), a breath of 0.6 s after a spend before it refills over three seconds; run dry, she is winded until
    it is back to 0.3. The legend says "F sprint (stamina)" again, in a level and in the practice room.
  - **The stamina bar** (`scene/channels/hud-grammar.js`): a thin bar under the hearts while the pool is spent, gone
    once it is full, in place of the ring by her shoulder. A HUD with no stamina draws none.
  - Her running jump carries what `feel/reach.js` measured for it, at her run's speed.
- **The coast road is a cove she comes ashore in.**
  - **An approach's `layout`** (`gameworld/world-map.js` `approachLevel`): its block written, `{ rows, height, crest?,
    say?, ledge? }`. The ways and water are a glyph a tile, the heights a digit a tile (cliffs where no way crosses). The
    crest is a vista beat that the arrival sets out facing. The ledge is a low rock across the way, the jump's lesson.
    `teach` names the arrival's lessons. Absent, the road straight across as before, its bytes unchanged.
  - **Artesia's cove** (`artesia.js` `COAST_COVE`): a beach in a bay, closed by cliffs, a cut up its north side a step
    a tile to the crest 9 m over the beach, down to the road and the ambush, then the way on east.
  - **The fight is walked into.** The ambush is up the road out of sight of the beach.
- **Ceres's levels fight as the practice room does.** A Fable of Artesia game was laid with no `arsenal`, so its
  levels fought with the body's one blow while the room played the feel's kit. `ceresWorld` now writes
  `arsenal: 'auto'` where the creator wrote none. Every level plays the room's kit: the cuts and their strings, the held
  spin, the thrust, the specials, the ward as her guard and the bow. Its goblins' health is the kit's: one minion's
  string, times the genre's share for harder foes (12, where the room's lone foe stands at 8). The band's 50 stands
  only where the creator writes no arsenal.
- **A band: a level's foes fight as one** (`gameworld/foes.js` `readBand`, `levels.<id>.foes.band`: true or
  `{ attackers?, aware?, ring?, faces? }`). Each fight is a group on the runtime's own group mind
  (`worlds/controllable/group.js`):
  - Only `attackers` press in at a time. The rest ring her at `ring` metres, spaced apart, until one falls.
  - Each foe is aware of her all round within `aware` metres. What one sees, the whole fight sees.
  - `faces` turns the foes near a cast member the story stands among them to face it as the level starts
    (`bandFaces`).
  - Absent, every foe keeps its own mind and no bytes move.
- **Ceres's goblins are a band** on every level they stand on: two at a time, aware within 20 m, ringed at 6 m.
  Before, they faced the spawn with a 30 m cone, so she came over the crest unseen and they stood. Once seen, all of
  them swung at once.
- **Characters may keep their baked light on a seventh-generation land** (`characters.direction.light: 'baked' |
  'rig'`, `characters.js` `LIGHTS`). With `'baked'` each level carries `castLight: false` (`runner.js` `levelBaked`),
  and the form page lights none of its bodies with the cast rig (`world-scene.js`). They stand as the sixth generation
  draws them, their ink with them, on land in the form render. `'rig'` or absent: the cast rig, as before.
- **Ceres's look: its land in the seventh generation, its people anime as the sixth draws them** (`artesia.js`
  `CERES_ERA`). Its cube is on gen-7 unless the creator names an era. Its characters are baked, with no outline: the
  baked anime bodies, unlined on the form's land, read as one soft pastel look. A creator's `outline: true` inks them.
- **A fire a level designer places** (`level/play-layer.js`): a play marker `of: 'campfire'` or `'brazier'` is a real
  fire on a glyph map's page, its flames, light and stones in the gold pillar's place, settled on the land. The page
  lights it with no `fire` on the manifest (`fireLit`).
- **A fire's smoke may stand as a column** (`fire.sources[].plume`: 4 to 40 m, `fire/fire.js` `FIRE_PLUME`). Slow puffs
  rise from the flame, widening and leaning downwind, and thin out near the top. Absent, the page carries none of it. A
  fire marker's smoke is a dark plume (18 m for a campfire), seen over the trees.
- **The goblins' camp at the coast road's ambush** (`approachLevel` layout `camp: true`, on in `COAST_COVE`): a
  campfire off the way, and crates and a log spilled round it for cover. Its smoke is what the crest shows below.
- A glyph map takes a geocube scene's stage words, so its trees can be realistic. The words a scene hands its stage are
  one shared list, `crowns` and `wet` among them. A map level, or a gameworld's glyph level, now names `crowns` and the
  map's trees grow full instead of the airy "young" crown. A new map is drawn in gen-7, as a new scene is: a map
  sketch's cube, and a new glyph level in a world a geocube paints (its `glyphs.era`, written by design_game), where
  none is named. A map already made keeps its render, and `era: 'gen-6'` asks for the painted one.
- The coast road's trees are the realistic crown: fewer and fuller, so the smoke stands clear from the crest.
- **The opening, simplified to its lessons.** The story's one beat: Artesia returns from exile, and her first order of
  business is to free Ramba. The opening is two slides (the shore at dawn, the road home) where it was the premise in
  six. The merchant Rhayu is parked: in no cast, with no moment, the coast road's band facing no one. She starts in her own
  outfit, as she plays: no cloak worn home and cast off (`robe-off` is gone, and the opening's slides show her in it,
  her silhouette where she cannot be cut out the guard's, a swordswoman in a short cape, never the hooded cloak;
  the exile's outfit is one she earns). The quest "Free Ramba" is on from the start, done on `freed-ramba`.
- **The ward waits for Ramba.** A world's loadout can hold gear back on a story flag (`loadout.held: { guard: <flag> }`):
  until the flag is set or carried in, the guard does not go up, so neither its pose nor its prop shows. Ceres holds
  Artesia's ward on `freed-ramba`: the old soldier gives back her guard when she frees him. Ramba joins on that flag,
  no longer on reaching the harbour village. Whoever joins on the held guard's flag gives it: the ward's light takes
  that light's colour, so Artesia's ward is Ramba's blue where it was lavender. Amara, freed later in Letzo's ice, brings
  back her magic. The practice room keeps the ward to try, lavender as before.
- **Ramba freed where the drowned ruins' captain falls.** When the captain of Lagoona's ruins is beaten, a short scene
  plays: Ramba, waiting at the captain's spot, knows his commander ("They told me you were dead"), says she has her
  guard back, and joins as her light. It sets `freed-ramba`, which ends the quest and lets her raise the ward. A story
  moment that names a place and no stage now binds to the first page of its level that holds the place, so a moment
  at a fight on a zoned map's later page (the shore road and the ruins share one) needs no stage id.
- **The drowned ruins written.** A world map's block can be written as the coast road's cove was
  (`worldMapLevel({ written: { <block>: { rows, height, top?, say? } } })`): its ways, and its heights over the terrace
  the walk gave it, with its gates on that terrace so the blocks beside it meet them. Each way climbs a step a tile at
  most, and `top` is a vista at its high place, after its fight. Lagoona's ruins are written so: the way in from the shore
  road to the old temple floor at the block's heart, where the captain stands with two of his band (`captain`), then a
  stair of ways up to the top, 9 m over the floor, and the way on south.
- **The captain's fight as written, and Ramba in his lantern.**
  - **A fight as written** (`level/map-sketch.js` a beat's `own: true`, on a beat with foes): its foes are the ones it
    names. A routed family's own foes (`foe-casting.js` extras) and Ceres's two more goblins (`ceresBand`) pass it by.
  - **A captain on a map** (`world-map.js` `captain`, the foe kind `captain`): where a world map names the first zone's
    captain's band, the gate fight is `{ captain: 1, ...band }`, as written. The casting call stands the captain as the
    elite's body at a mini-boss's rank, so his health and poise are a mini-boss's. A map with no `captain` is as it was.
  - **A lantern hung behind a shoulder** (a foe entry's `lantern: '#rrggbb'`; its figure's `lantern`,
    `scene/channels/controllable/lantern.js`): a small iron lantern on a short chain from a hook behind the shoulder
    away from its weapon hand, so its swings never meet it, swinging as the body moves, a light of that colour burning
    in it with a soft glow. When its bearer falls it breaks, and its light goes up out of it in motes. A page whose
    figures carry none carries none of its script.
  - **Lagoona's drowned ruins**: the captain, Ceres's orc with the spiked staff at a mini-boss's health (72 where an
    elite has 42 on the built page), with his two goblins and nothing more; the lantern behind his shoulder burns Ramba's blue,
    and breaks as he falls, as Ramba is freed.
- **Seen, pinned, gone to: a place within a block spotted from afar.**
  - **A beat's `spot`** (`level/map-sketch.js`): the name its place is seen by, a few words (at most 40 letters) on a
    beat with a tile, never a secret's. A planned map lays each one where its tile stands (`city-map.js` `planMap`,
    its `spots`, in the world's metres); a map whose beats name none is as it was.
  - **Spotting takes them** (`scene/channels/map-channel.js`): a spot under the reticle is named with its distance from
    15 m off, in the block she stands in too (a block's name still waits for 40 m and another block), and P pins it.
  - **Ceres's spots** (`artesia.js` `CERES_SPOTS`): the goblins' camp below the coast road's crest, the captain of the
    drowned ruins, and the ruins' top. The single-block coast road had nothing to spot before; now its camp is named
    from the crest.
  - **The harbour village tells of it**: a villager says the ruins' captain carries a lantern that burns blue, and once
    Ramba is freed, that the blue light has gone out of the ruins.
- In progress: the heart pieces. Found 12-05: a gen-7 page ships the painted map it hides (about a
  quarter of the coast road's page), and draws it until its own land is up. No glider: the hero has none today (her page lowers no glide), and no way
  in the world needs one.
- **Gates.**
  - **Machine:**
    - Held past its charge and let go, the spin sweeps ahead, behind and beside. Let go early, only the cut. Back +
      heavy no longer spins. Held, the hero steps at under half the walk.
    - Artesia's sword lowers its guard as the ward (the shield's pose, the prop `ward`); a plain blade keeps the shield.
    - The coast road is the cove as written: from the beach the one way up is the cut, every way reached, the crest 9 m
      over the beach, the ambush beyond it on the road.
    - Artesia's roll takes twice its first cut's time, reaches about 2.3 m and names `diveRoll`. The dive roll is laid out with
      both hands ahead and the hips lifted before the knees tuck to the head. It holds the floor and the speed laws on
      every rig.
    - A Ceres world takes the feel's kit (`from: 'feel'`, the ward its sword's guard, the spin in its moves) unless the
      creator writes an arsenal; the coast road's goblins stand at the kit's minion health.
    - A band reads and refuses its words, and turns its foes to the one it holds. Ceres's coast road goblins are two
      groups (the ambush and the second wave), two attackers each, aware within 20 m. On the
      runtime headless: from 25 m behind them nothing; from 19 m the fight turns on her, two press in and the third holds
      the ring at about 6.5 m.
    - Ceres's cube and every region's is on gen-7 (a creator's era wins), its direction `light: 'baked'` and unlined; a
      baked world's level carries `castLight: false`; a direction's `light` refuses what is not 'baked' or 'rig'. The
      coast road's page built so draws no figure under the cast rig and no ink. Shot by the hover bot (not the person's
      eyes): the hero's dark silhouette edge is gone and she sits softer on the land.
    - A fire marker builds no pillar and hands the page one fire source on the land, with its plume; a map with none
      hands none. A plume is refused past 4 to 40 m, and a page with none carries none of its script. Run, the column's
      puffs reach the plume's height over the flame and no higher. The coast road's camp is one campfire and its crates,
      all in the ambush's tile, all read by the play layer; an approach without `camp` lays none.
    - Each tile of a map is handed the map's `crowns` and `wet`, a region's over the level's, and the map's plants carry
      the reading. A new map sketch's cube, and a new glyph level's, is stamped gen-7, and its page reads gen-7. A kit's
      map, a cube that names its era, and a level the stored world already holds are left as they are. An era on a map
      no cube paints is refused.
    - Ceres's cast has no Rhayu. Its story binds Ramba's rescue on Lagoona's shore road and ruins page (`B+C`), on the captain's fight won, setting `freed-ramba`; the quest to free Ramba is
      on from the start and nothing it waits on is left unset. The coast road's hero holds the guard on `flag-freed-ramba`,
      and Ramba's light waits on the same flag.
    - A loadout reads and refuses `held`, and one that only holds gear back carries every weapon as before. A held guard
      puts the flag's var on the pilot and in the play, carried in. The guard's giver (the cast member who joins on its
      flag, with a glow) tints the ward; a page with no giver draws it lavender, its bytes unchanged. The page hears the guard's press only once the var
      is set, and a page with no held guard carries none of it. The coast road's built order holds the guard on
      `flag-freed-ramba`.
    - `test:changed` passes: 215 files, 19 byte pins among them, so no other page's bytes moved. With the smoke: 178
      files, 18 byte pins, all passing.
  - **Eyes:** the person holds the sword in the practice room and lets go, and raises the ward, and rolls. Not claimed here.
    The coast road's page, shot by the hover bot (not the person's eyes): the dark column stands between the trees from
    the crest, and plainly from the road down to the camp. Each smoke puff showed a faint square edge on the gen-7 page: the creases and occlusion prepass took any
    translucent mesh with vertex alpha for water and drew its quad (`scene/channels/creases.js`). It now takes only a
    painted sheet on the plain material, never a particle's shader, so the smoke and the embers stand as they are drawn.
