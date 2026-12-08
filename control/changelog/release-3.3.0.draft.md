<!--
DRAFT, not a theme file: changelog.mjs reads only <MMYY>/<MMDD>/ folders, so this file is not folded into Unreleased
and does not ship (package.json `files` names no changelog). Refresh it after the last merges into 1129-rc, then use it
at the release and delete it.

State when drafted (2026-12-06, 1129-rc at 9cd78b84; refreshed 2026-12-08 at e9d0cff8): 70 theme files since 3.2.0
(1126/ and 1226/). It is a minor release, not a patch: new games, a new tool, new words and stored rows that render
differently. One listed tool is new since 3.2.0, `pixelizer_asset_painter` (in NEW_SINCE_RELEASE, so the plugin's
agents leave it out until the release); none was retired or renamed, so AWAITING_RELEASE and LISTED_AT_RELEASE stay
empty and `node scripts/plugin-agents.mjs --check` passes. Nothing under plugins/mojulo/ has changed since v3.2.0, so
plugin.json keeps 3.2.0 until the release (a change there before then needs `3.3.0-rc.N`: `check-plugin-version
--since v3.2.0`).

At the release (CLAUDE.md "Release", plus what 3.3.0 adds):
1. Refresh this draft against what merged since 2026-12-08 (`node scripts/changelog.mjs` prints all of it).
2. `node scripts/changelog.mjs --release 3.3.0`, then move the body of the new `## [3.3.0]` section into a new
   CHANGELOG-3.3.md ("# 3.3 development log", the shape of CHANGELOG-3.1.md: CHANGELOG-3.2.md is an archive and
   takes nothing new) and put the section below (from "## [3.3.0]") in its place. Point CHANGELOG.md's preamble and
   CLAUDE.md's "Where truth lives" at CHANGELOG-3.3.md beside the others.
3. Version pins, as the 3.2.0 release commit did: control/package.json and its lockfile, control/ui-package (version
   and its `mojulo` dependency), glama.json, server.json (both), plugin.json (3.2.0 → 3.3.0), the plugin README's
   `mojulo@` / `mojulo-ui@` pins and its "mojulo 3.2.0" line, plugins/mojulo-chatgpt (README, work-box.md, runner.mjs
   DEFAULT_VERSION), CLAUDE.md's version line.
4. Empty NEW_SINCE_RELEASE (it names `pixelizer_asset_painter`), re-check that AWAITING_RELEASE and LISTED_AT_RELEASE
   are still empty, then `node scripts/plugin-agents.mjs`: the plugin's agents and skills gain the painter.
5. `npm run smoke:tarball`; `npm publish` (core, then the dashboard package); `node scripts/plugin-lock.mjs` and commit
   its two files (the tag's version check refuses a lockfile for another version); tag v3.3.0 and push the tag.
6. The plugin's CLI shape, first released with 3.3.0 (plugin-cli.mjs refuses any version before it), is what is
   submitted to Anthropic's plugin directory for review. claude-marketplace holds a tree written for 3.2.1 (6fa9f7cb),
   whose skills run `npx -y mojulo@3.2.1`, a version that will never be on npm: do not submit it. After `npm publish`,
   `node control/scripts/plugin-cli.mjs --out <worktree of claude-marketplace>` (3.3.0 by default), commit and push
   there, check that `npx -y mojulo@3.3.0 call version` answers, then submit the branch.
7. Measure the published install the way docs/tech-requirements.md measured 3.1.1. 3.2.0 was never measured: its
   "re-measure at its release" paragraph and the plugin README's "about twice that size … measured again when 3.2.0 is
   published" still stand. Replace both with 3.3.0's figures.
-->

## [3.3.0] - YYYY-MM-DD

3.3 builds on the 3.2 studio with the games a person reaches from its rails: new and remade games on the rails, pixel
art painted by hand, the world's light and its towns across Asia, North Africa and gothic Europe, the hero's body as it
moves, and work that carries from one session to the next. The detailed log behind this summary, theme by theme, is
[CHANGELOG-3.3.md](CHANGELOG-3.3.md).

### Upgrading from 3.2

- **One tool added, none retired or renamed:** `pixelizer_asset_painter`, in the game pack. The Claude plugin's
  agents call it from this release. No new Node requirement or required dependency.
- **The Claude plugin in a second shape.** Besides the MCP plugin, a CLI shape (skills that run `npx mojulo call …`,
  no local code), the one that meets the Claude plugin directory's rules, is published on this repository's
  `claude-marketplace` branch and submitted to the directory.
- **Action combat words no longer read:** the counter tackle and the clash are gone (`counterDamage`, `rule.clash`,
  `clashRetreat`); a tackle into a swinger is a plain body-check and two meeting swings each land. A rock's or cliff's
  `hats` word is read and has no effect, and a form land's `lean` is gone.
- **A humanoid export's VRM licence is the maker's**, open to use, change and share; it had named mojulo with the
  format's strictest terms. An import's stated `licence` now replaces the file's instead of merging with it.
- **Stored rows that render differently** (the exceptions to byte-identical re-render):
  - **Dressed realistic heroes** re-render with their painted brows and lash line, which a dressed hero had lost.
  - **Isekai lands:** every page with rocks or cliffs changes (no rock hat, no cliff fringe).
  - **A hero's stride** is fitted to its own body, so its feet no longer slide under the run and walk.
  - **Every World page's capture bridge** steers a camera-moved hero in the camera's frame (its emission pins moved).
  - **The jeepney's cab** is redrawn (its pin moved); the tricycle's and tuk-tuk's roofs are raised to clear a driver.
  - **Night towns in gen-7** are baked under the moon and their street lights, where they fell back to their paint;
    day towns are byte for byte as they were.
  - **Play:** a line of sight or a shot through a floor is cut (a guard below no longer shoots through a deck), a
    sleeper struck again is not hurt, and the follow camera comes in off a parked car or a moored ship as off a wall.
    A played geocube level with a trail no longer shakes (its stand-in no longer walks it).
  - **Fallen Angel** moves at nine tenths of its old speed, and its Halo Meter fills faster and lasts longer.
  - **Warlords of Mars:** a game minted under the campaign's earlier title keeps it; a fresh mint takes the new one,
    and an exported build keyed by the new title starts its players' saves afresh.
  - **Unchanged by stamp:** a hero stamped before hero laws 24 is drawn as it was, and outfits minted under outfit
    laws 2 keep their bytes.
- **Lighter gen-7 pages:** a form page no longer ships the painted map it draws over (the coast road's page: 37.9 MB
  to 28.4 MB).

### Games

- **Fable of Artesia, made new:** an action RPG across the regions of Ceres, each in its own light and opened by the
  dragon freed in the one before; its castle, painted opening, core loop (see it, go to it, deal with it, get
  something) and a heroine whose stance breathes and whose strings fork.
- **New and deepened rails:** Steel Serpents' full stealth rail led by radio and cutscenes (a spotter in bullet
  time), opened on the boat in the dock with a cinematic briefing and a quiet military score; Fallen Angel's stylish
  rail as two levels, a gothic town at night fought down its main street and then the cathedral; Philosopher's Stone
  HD, the match-3 as cut minerals under live crystal light, its saga, free play and the Alchemist's Trial; Ebon
  Spirits' slower, committed knight combat, Warrior's Road II (the fighting rail themed, its arenas real
  places), Galaxy Boy & Astro Girl (a character select, armor, wall slides, the Star Saber), Warlords of Mars's campaign,
  Hijack City bigger and disclosed as it is earned, Bloomquarry's shop and the X2-A78 refinery.
- **Bosses and foes:** the dragons as a family, the Hydra, a bestiary of foes as bodies with attack cards; a struck
  foe shows the blow, foes hold while a scene plays, and the hero never walks through one.
- **Pixel art painted by hand:** `pixelizer_asset_painter` and its dashboard page paint sprites, tiles and their
  animation cell by cell, by the person or by the agent in words, with no image worker; a pixelizer game wears them in
  its tiles, animated ones included, and a baked sprite sheet comes here to be repaired.
- **Play:** a game with a front opens on its title; credits read from the recipe; a pixel lens and a 32-bit pixelizer;
  a kart race's chase camera behind the kart; couch multiplayer fixes; a play block checked when it is written.

### Characters

- A hero drawn as one skin, its ink with it, and its gait fitted to its body.
- The realistic face's bases, forehead, brow and ears by word; lipstick; outfits that take in at the waist.

### Worlds and cities

- The geocube toward a stylised look: a frame law that measures a render against a look, the cube's air and glow.
- Towns and metros across Asia and North Africa: machi towns (Japan to the Philippines), Shenzhen, Mumbai, Jakarta,
  Casablanca and Cairo, with their landmarks and local vehicles (the jeepney, the tricycle taxi, the tuk-tuk).
- A gothic old town (timber and stone under slate, lanterns, setts, a church square), walked down its main street as
  one shut-in path, lit at night by its lamps and the moon.
- Four minerals join the crystal library: citrine, emerald, aquamarine and cinnabar.
- The land is cover: rounds, shots and sight stop at the ground in every world.

### Work across sessions and hosts

- `npx mojulo script recipes --out | --in` carries sketches as files to the next machine; `unpack-data` restores a
  packed database.
- The CLI keeps up with MCP: a result's images written to files, `MOJULO_HOST`, dashboard links pointed at files, and a
  faster start (about 2.3 s to 1.25 s for a light call).
- Models made elsewhere stand in a greybox, sized and solid.
