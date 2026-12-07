# Mech Battle Kai: the old Mobile Suit Arena made a modern mojulo game

Status: PLANNED (2026-12-07). No code yet. Branch `1207-mbk-rail`, cut from `1129-rc` at 527a780c.
Theme file: `control/changelog/1226/1207/mbk-rail.md`.

This file is force-added so it can be pulled onto the laptop (`/lite-template/` is gitignored). Untrack it before the
branch's pull request: `git rm --cached lite-template/integration/1207/mbk-rail.plan.md`.

## The ask

Turn the old "Mobile Suit Arena" (MSA, 2.x, ref `sk_ms_arena`, published at github.com/zombico/mobile-suit-arena) into
a modern mojulo game, **Mech Battle Kai**:

- reuse the suit models
- keep the camera
- update the sound effects and the lighting
- ship it with 2 new arenas and the old "outer space" space-station map
- the build goes to github.com/zombico/mech-battle-kai-mojulo-demo (empty today) to push or to test from

## What exists (reuse, don't design)

### The rail, half laid by 1124-mech-battle-kai-rail

- `gameworld/rails.js` already has a `mech-battle-kai` row: `pole: 'mech-battle-kai'`, `genres: []`,
  `sizes: ['designed']`, level1 "a battlefield crossed in the machine". It has no starter, no `pitch-start.js` branch,
  no `compose.js` `RAIL_STARTS` entry and no cosmos cube.
- The `warlords-of-mars` row's `lacks` says "the arena and the Gundam tuning (Mech Battle Kai's heavy suit) are to come":
  this branch is that.
- `gameworld/feel/cards.js:426`: the `mech-battle-kai` pole. `after: 'mobile-suit-arena'`, `mount: 1`,
  `view: { camera: 'mech' }`, `stage: 'battlefield'`, `needs: ['the kneel', 'the tackle']`. MSA's loadout is at
  `cards.js:180-184` (BEAM RIFLE, HYPER BAZOOKA, the head vulcan, V78 BEAM RIFLE). The action lab lifted MSA movement
  (MSA units ÷10) as `MECH.heavy`.
- `gameworld/practice.js:75`: MBK's practice frame is the rover walker.
- Battlefield land made for MBK (`assault-frame/geocubes.js`, `field.js`, `local-meru/massif.js`):
  - sandstone-wadi, sandstone-gorge, scree-scarp, crater-plain, wadi-oasis
  - the works' halls (foundry / refinery / hangar materials, the smelter hall with its own lamps and furnaces)
  - belt-asteroid
  - `FRAME_GRAVITY.space` (`assault-frame/pilot.js`, `space-ground.test.js`)
- Warlords of Mars / Terraformers is the sibling: the assault-frame airspace levels on `rules-frame.js`. It is not this
  game's runtime (see Phase 0).

### The MSA engine, all still in mojulo (`worlds/controllable*`)

- **Suits as bodies.**
  - A suit is a `kind:'assembler'` manifest of named stations.
  - `unit-pose.js` `deriveBipedRig`, `unit-anchors.js` (muzzle, sensorEye, cockpit…) and `unit-rig.js` `bakeUnitRig`
    produce the `delivery:'rig'` body (`figures/rig-bake.js`).
  - `polygonizer/ms-materials.js` gives the livery roles their finishes.
  - A level names a suit as `figures: { <name>: { unitRef, prelit?, aim, swings, dodges, space, targetH } }`, baked at
    resolve time (`world-scene.js:2222-2300`).
- **Movement.** `rules-platform.js` (ground, plus `space:true` 6DoF: Space ascends, X descends, F boosts) and
  `controllable/maneuvers.js` (the double-tap dodge, the tackle, loadout cycling, boost inertia).
- **The AI.** `controllable/mind.js` (MIND_SKILL, AGGRESSIVENESS, `aiDifficulty`).
- **Combat.**
  - `combat-ranged.js`: cones, lobs, magazines, heat, charge, dual muzzles.
  - `combat-hit.js`: shields absorb.
  - `combat-match.js`: kills, respawn at the farthest spawn, team victory, practice (noDestroy), stats, the drop-in
    (skipped in space), the fire guard.
- **Modes.** `worlds/match-modes.js` `MATCH_MODES`: solo, practice, ffa, team, watch_solo, watch_team, watch_ffa. Its
  `prelude` and `nameOf` hooks are where a game customizes. `lightenMatchLevel` keeps `LEVEL_OWN_KEYS`.
- **Map variants.** `worlds/map-ref.js` `applyMapRef`: a level is its own keys over a stored map (mechanics-guide.md
  "Level variants over one map").
- **Camera.** The `follow` rule (`controllable/rules-basic.js:72-220`):
  - params: dist, height, lead, lookH, lerp, pitchFollow, lockTrack
  - lock-on: `controllable/lock.js` (`lock: { range, cone, release, aimRate, los, pitch }`)
  - walls: the page's pull-in (`scene/channels/controllable/follow-pull-in.js`) keeps a 3 m stand-off, the framing a
    suit's chase was tuned at
  - spectating: the `glide` free camera (`match-modes.js:316-331`)
- **Look.**
  - `sky: { space: true }` gives the full-sphere starfield (`channels/sky-dome.js`, `space-backdrop.js`).
  - Contact shadows come from `channels/controllable/suit-shadows.js`.
  - `prelit-transfer.js` (rig faces recoloured from a GI-baked GLB).
- **Sound.**
  - `sfx-shelf/sets/mecha.js`: MSA's 13 synthesized cues recorded verbatim (`MECHA_HASH` pinned in
    `roster.test.js`, never edited).
  - `sets/mecha-layered.js` is the realistic voice of the same cues.
  - Proximity audio: `scene/channels/audio.js:266-283`.
- **Suit sound kit.**
  - `sfx-shelf/suit-sounds.js`: a suit heard by weight (light | medium | heavy), drive (rocket | jet | ion) and arms
    (beam rifle, beam cannon, railgun, vulcan, machine gun, bazooka, missiles, beam saber, heat axe), plus what every
    suit shares.
  - A game designs it with `sound: { suit: { weight, drive, arms } }`.
  - Its recordings are the cards in `scripts/sound-library/cards/mech-battle-kai.js`. `generate.mjs` makes them
    against a credit budget; the proxy injects the key here.
  - Without the library every row plays its synthesized stand-in.
- **The old shell.** `game/game-shell.js` (the arena shell: hangar, setup, score screen) plus
  `channels/controllable/hangar-menu.js`. `game/shell-for.js` picks it whenever a manifest does not say
  `shell: 'play'`.

### The modern game (what MSA lacked)

- **The play shell** (`manifest.shell === 'play'`, `game/play-shell.js`) on mana-ui (`lib/mana-ui/`,
  `game/play-shell-mana.js`, `game/hud-mana.js`):
  - the screens: front/title, options, loading, pause, results, the pick screens
  - the HUD and the touch pad
  - a theme card (`playscape/ui/theme-cards/*.json`)
- **The turn** (`game/turn.js`): picks (from a slice, or options), then load, play, pause, results. `game/flow.js`
  strings turns together.
- **Departments in the gameworld** (`gameworld/chapters.js`): feel, juice, sound (`sound-sheet.js`, its `suitSlots` for
  a mount), music direction and cues (`audio-direction.js`, `cue-sheet.js`), ui, front, hud, flow, levels.
- **The look's words.**
  - `era/cube-light.js`, `cube-sky.js`, `cube-air.js`, `heavens.js`, `looks.js`
  - the cast rig (`color-theorist/cast-rig.js`, `scene/channels/cast-rig.js`)
  - the place `look` Warrior's Road II gave its arenas (grade, finish and bloom, air, fire, occlusion,
    `versus/versus-places.js`)
- **The gates.** `design_game run: true, check: true` walks each level in headless Chrome, and a fight gets a scripted
  playthrough.
- **The export.** `export_game` writes `data/outcomes/<ref>/` with `game.html` (no `index.html`), `levels/`, `assets/`
  (hoisted, content-hashed figures and banks) and `recipe/`.

### The old game's content: what survives, and where

- **github.com/zombico/mobile-suit-arena @ 0b2479e** (public, the exported game) has:
  - `recipe/`: every level and map manifest, 34 MB.
  - The **outer space map** is `recipe/sk_ms_space_asteroid_field_noir.json`, "space asteroid field — mobile suit duel
    around a floating station — noir": 3748 faces, 17 colliders, `sky: { space, stars: 1, seed: 24301, sun }`.
  - `sk_ms_space_colony.json` (the Colony, enclosed two-deck) is a separate map, not this one.
  - The **camera** as shipped, in every arena level: `{ rule: 'follow', target: 'unit', turnMode: 'look', dist: 39,
    height: 27.6, lead: 7.2, lookH: 17.3 }`, at `targetH` 24.
  - `recipe/game.json`: the store (the `suits` party slice, the `duel_enemy` slice), menu, music, the theme
    (`#5fe6d6`, `#ff9d4d`), setup (suit cards: stats, portraits, liveries) and difficulty (RECRUIT / ACE / NEWTYPE).
  - **The 7 suits** as baked rigs only (`assets/figures/*.json`: `{ rig, bones, parts, clips, figH, thrusters }`, the
    swing and dodge clips included): G-SERIES V78 (`unit`), Z-A11, TORETTO, TAISA, DIAZ, GEOF, GFRAME_MK2. That is
    748 MB with livery variants (one to 13 MB each). Banks are another 181 MB.
- **Only on the operator's laptop:**
  - The suits' **source** recipes, in the operator's mojulo DB: `sk_80str_v78_skirt_biped_armed`,
    `sk_zseries_a11_skirt_biped_armed`, `sk_toretto_unit_v1_armed`, the taisa / diaz / geof / gframe units, and their
    `__prelit` rows.
  - **The content pack** `archive-mobile-suit/` (gitignored as `control/lib/graph/mobile-suit/*`). Its seams (via
    `content-pack.js` `optionalPackModule`) degrade silently without it:
    - `unit-swings.js` `UNIT_SWINGS`: no melee swing clips are baked without it
    - `ms-shield.js`: `hold.shield` draws nothing
    - `z-series-livery.js`: `?livery=` is ignored
    - `arena-atmosphere.js`: `manifest.atmosphere` is ignored
    - `ms-contrast.js`: `scripts/mint-contrast-lab.mjs` imports it unguarded and crashes without it

## Phases

### 0. Intake and spikes

1. **The content's home.** Game content is an artifact, not source: the suit recipes, the old space map and the content
   pack go in the demo repo (`recipe/`, and `pack/` for the archive), never in mojulo's tree.
2. **The suits.**
   - Route A (preferred): `node scripts/pack-data.mjs` on the laptop, or the 7 suit rows exported, unpacked here. The
     suits re-bake under the modern engine. Then they can be relit and re-dressed, and they stay recipes.
   - Route B (fallback): the baked rigs from mobile-suit-arena as frozen figures. Spike first: does a baked `rig` body
     take the cast rig's light (normals in `parts`?), or is its colour baked in?
3. **The space station.** Store `sk_ms_space_asteroid_field_noir` as a map row (its manifest as is) and mint one match
   level over it with `mapRef`. Check that it resolves on today's engine.
4. **Spike: a battlefield as a match map.** Can a field cube (`assault-frame/field.js`) be lowered to a controllable map
   (faces, colliders, `arena{cx,cy,half,flatZ}`, `arenaSpawns`)? Its scale is a frame's (7.5 to 9 m); MSA suits stand
   at `targetH` 24. Pick a field scale factor, or cut a smaller square.
5. **Spike: the runtime.** Confirm MBK stays on the controllable world (platform rule, figure-rig suits, the follow camera,
   match modes) rather than moving to `rules-frame.js`. Moving would lose the camera, the rigs and space 6DoF. The
   working assumption is that it stays.

### 1. The rail

- `gameworld/mech-battle-kai.js`, after `blaze-gunner.js` and `warlords-of-mars.js`:
  - `MECH_BATTLE_KAI` (name, roster defaults, scale)
  - `MBK_LOOK` (theme card) and `MBK_FRONT`
  - `MBK_MAPS` (3, as words: the station, the two new arenas)
  - `MBK_MODES` (the match modes it ships)
  - `MBK_SUITS` (the roster as words, the recipes by ref)
  - `matchLevel(map, mode)`: one map row per map, each mode a light level by `mapRef`
  - `mechBattleKaiStart(world, { maps?, modes? })` → `{ world }`
- MBK's own `prelude` and `nameOf` for `match-modes.js`, replacing the pack's `arena-modes.js`, in-repo and in words.
- `rails.js`: the row's level1 becomes "a match in the arena: your suit against theirs"; `words` (mobile suit, gundam,
  mech arena, mech battle kai, suit duel); `lacks` updated. The `warlords-of-mars` `lacks` line drops the arena and the
  heavy suit.
- `pitch-start.js` branch and `compose.js` `RAIL_STARTS` / `STARTER_GENRES`.
- Cosmos: keep `genres: []` (say so), or add a `mech-arena` fixture if the routing eval wants one (gate 2b).
- Tests: `mech-battle-kai.test.js` (determinism; every mode × map resolves; the camera pinned, Phase 6), a design-game
  test after `design-game.flight.test.js`, and the existing `rails.test.js`.
- Docs: a paragraph in `docs/zero-to-level-one.md`, the `docs/architecture-map.md` entry, and `npm run tool-surface`
  (the hillclimb page).

### 2. The shell: from the arena shell to the play shell

- `shell: 'play'` on mana-ui.
- Each match a turn: picks for mode, map, suit (from the `suits` slice) and difficulty (RECRUIT / ACE / NEWTYPE). Then
  loading, the match, pause (the controller sheet), and results (`combat-match` stats).
- A theme card for MBK, with MSA's accents as its start.
- The HUD on `hud-mana.js`: hull, boost gauge, heat, the loadout and the lock.
- The touch pad.
- The hangar (turntable, liveries, weapons) as a front entry, if kept (open question).

### 3. The arenas (3)

- **The space station** (old map, Phase 0.3): arena bounds and spawns checked for space (no drop-in, spawn z spread).
- **New arena 1, proposed:** the sandstone gorge, an outdoor field (cliffs to break a lock, talus cover, water to hover
  over).
- **New arena 2, proposed:** the smelter hall, an interior lit by its own lamps and furnaces, pipe racks as cover.
- Each: colliders, `arena`, `arenaSpawns`, `shadowNoCast`, `lock`, and a map plate for the pick screen
  (`frame-map.js`).

### 4. The lighting

- Each map gets a `look`, in the words Warrior's Road II's places use (grade, finish and bloom, air, fire, occlusion;
  `light: absent | 'advanced' | 'plain' | {…}`), replacing the pack's `atmosphere` seam with in-repo words.
- The suits are lit by the cast rig, not only prelit GI. Decide whether prelit stays as a base (Route A) or goes.
- **Space:** the station's sun is the key light, rim light on the suits, `light.heavens`, bloom on the thrusters and
  beams.
- **The hall:** its furnaces light the set, not the suits, so the fight stays fair.

### 5. The sound

- Each suit is designed on the kit: `sound: { suit: { weight, drive, arms } }`, weight read from its mass.
- Record the MBK cards with `scripts/sound-library/generate.mjs --cards mech-battle-kai`, under a budget agreed first.
  The export inlines the takes.
- Space is airless (`music.direction.space: 'vacuum'`): no footfalls, the thrusters and beams heard through the hull.
- The mana-ui UI sound set, the music direction (menu and battle cues; MSA's tracks as a reference).
- `sets/mecha.js` stays the verbatim floor (`MECHA_HASH`), untouched.

### 6. The camera

- Carry MSA's follow exactly (dist 39, height 27.6, lead 7.2, lookH 17.3 at targetH 24, turnMode look) and the
  world's `lock`.
- Check that later changes to the follow camera (the kart chase's `standOff`, the wall pull-in) leave the suit's chase
  as it was.
- Pin it in `mech-battle-kai.test.js`.

### 7. Gates, export, ship

- `design_game({ … run: true, check: true })`: every level audited, a scripted match playthrough.
- Tests by tier (CLAUDE.md):
  - `npm run test:changed`
  - `test:critical` if the MCP surface moves
  - `test:e2e` for the game kernel
  - `scene/emit-channels.char.test.js` re-pinned only where emission is meant to change
  - the controllable trace pins untouched
- `export_game` web build into the demo repo, with an `index.html` → `game.html`, served by GitHub Pages.
- Size budget: 3 maps × the shipped modes, 7 suits with fewer livery bakes. MSA was about 1 GB of figures and banks,
  near Pages' 1 GB site limit.

## Gates

- **Machine:**
  - every mode × map resolves and passes the audit
  - the match playthrough wins
  - the recipes are byte-identical on re-render
  - the camera numbers are pinned
  - absent keys add no bytes
  - the suit sound kit is resolved per suit
  - the export loads under a static server
- **Eyes (the operator's, never claimed):**
  - the suits read as the old ones under the new light
  - the station, the gorge and the hall read and play
  - the chase feels as MSA's did
  - the sound sits right, in space and on the ground

## Out of scope

- Online play.
- MSA's other maps (Canyon, City, Depot, Arctic Launch, Colony) and its tutorials, unless asked.
- New suits, and the kneel (the pole's `needs`).
- The garage of parts (Warlords of Mars).
- Committing any game content (suits, maps, pack) into mojulo's tree.

## Open questions (the operator's)

1. Suits: Route A (`pack-data` from the laptop, or the 7 rows, plus the content pack) or Route B (baked rigs)?
2. The two new arenas: the sandstone gorge and the smelter hall, or others?
3. Modes: solo, team, ffa and practice proposed. Watch (AI spectate), the hangar viewer, a space tutorial?
4. Sound budget for the recordings (credits).
5. The playable build's home: the demo repo's GitHub Pages, the mojulo code on `1207-mbk-rail`?

## Log

- 12-07: branch cut; analysis done; this plan and the theme file written. No code.
