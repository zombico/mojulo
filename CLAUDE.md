# CLAUDE.md

On `4.0-prime-0101`, see [Prime](docs/4.0/PRIME-0101.md) for the fixed reference, integrated work, open studies and package checks.

Explain results using the person's goal, examples and units. Go into mechanisms or [first principles](docs/4.0/0101.md#explaining-a-result) only when requested. For [numerical or logical models](docs/4.0/CONCEPT-WORLDS.md), use `forward_context({"path":"simulation"})`. A trace can answer the question.

For an installed 4.0 project, start with `mojulo orient` or the MCP instructions. [Find the existing work](research/1228f/orientation/README.md) before creating anything. Recipes and named world saves have separate lists.

For 4.0 research, start with the [consolidated baseline](docs/4.0/MOJULO-4.md).

For 1228b, [start a playable Survey project](research/1228b/README.md) with `node research/1228b/studio.mjs new ../my-survey` from the repository root. Run `node docs/4.0/check.mjs --1228b` on Node 24. No install is required. The published CLI remains separate.

For 1228a, [resume the keeper](research/1228a/README.md) or [test a proposed player choice](research/1228a/gauntlet/README.md). Run `node research/1228a/gauntlet/verify.mjs` with Node 24. These studies use the checkout directly.

For the integrated research replay, run `node docs/4.0/check.mjs --consolidated` after installing the control dependencies. See [CASCADE](research/cascade/README.md) for the playable world and focused tests.

For settlement projects on this branch, use `node research/pcb-integration-02/pcb.mjs` (Node 24). See [the study](research/pcb-integration-02/README.md) for replay and limits.

Fast orientation for agents working in this repo. Rules and pointers only. If a line needs a paragraph of
caveats it belongs in `docs/` with a pointer here. Do not cite `*.plan.md` files from this file, code
comments, docs, or the changelog: plans are working documents that move to
`lite-template/integration/plan-archive/` once merged, and the whole `integration/` tree is gitignored.

## What this is

In one line: a modular 3D creative studio, built for agents to help a person make content that is composable, editable
and theirs for good. Every tool, rail and composition is an assistive guide toward that. Game makers before us turned
their craft into words ("concepts": a core loop, a walled-core dungeon, game feel); mojulo binds those words to code that
runs the same way every time, so an agent writes a recipe in them and mojulo reads it as the detail of a character or a
world. For games the goal is to take a person from nothing to a first level they can play:
[docs/zero-to-level-one.md](docs/zero-to-level-one.md).

A local MCP server with a dashboard that turns the operator's agent into a 3D creative studio: 3D objects, characters,
environments, interactive worlds and even playable games, exported to the person's desktop. Inside, the agent works
through its departments (`DEPARTMENTS` in `gameworld/chapters.js` is the list): worlds and levels (art direction, light, set pieces, cities planned for play),
characters, props and vehicles (`create_character`, `mint_solid`), play modes, animation and sound (`create_game`, feel,
juice, `create_beats`), foes and bosses, cinematics (the actor: a persona's `style` and `role`, scenes and their coverage,
`forge_motion`, the scenes card; craft in [docs/cinematics.md](docs/cinematics.md)), and game design and
production (`design_game`, the bibles, plans and sweeps), which ties the rest into a game, interface and UX (menus, a
game's front, screen and HUD; its runtime is mana-ui, below), level design (each block's play layer) and music (the
score and the audio direction). The last three are the newest and are not yet in the README or the `get_substrate`
drawer: a designed game's menus, pause, HUD and touch pad now run on mana-ui, so they are due there. The audit and the engine legs
are how everything holds up, not departments. Every department writes into one tiny deterministic recipe (a `sketches`
row) that regenerates on every read and exports to the web, a team's engine (Godot, Unity, Unreal, Blender), GLB, STL,
3MF, USD, which is why a game's bible, its levels and its export agree. Play, Print, Read, Hear and Observe are what
the departments' combinations make; rooms, prints and science views are the same studio's other outcomes.
Underneath, it is a 3D compiler for agents: that is how it works and what the agent is told, not what the person is
sold. The first-class user is the one who makes a thing in mojulo end to end, and mojulo's own build (the web, the
desktop app) is the first-class experience: design for it first. Everything else is a consequence of the same recipe,
never the thing the design is organised around. Mojulo is building, not competing: never rank it against an engine,
for or against, and never call it "just an exporter." It makes single-player and couch-multiplayer games (online is
out of scope): a creator gets the whole game end to end (`export_game`); as a consequence, developers and teams get a
handoff of assets, animation and levels to their engine, with the recipe and its bible as the team's design source and
mojulo's build as the game that validated the loop (the `engine-handoff` theme).

The game rails take a person with an idea or a sketch from 0 to level 1. Every rail, studio tool and geocube
orchestration serves that: decide the characters, validate the loop, build the level, tune the play, run it in a shell
that links to the next level. The first session's goalposts ([goalposts.js](control/lib/graph/gameworld/goalposts.js))
are that path, and `design_game`'s readout says which is next. Level 1 is proved by the machine gate and approved by
the person, who plays it: it is the game they want to play. The level played as a turn (set-up, load, play, pause,
results: `game/turn.js`, mana-ui drawing it) is most games and the default to build toward; an open world (the quest
open world, a world map) is a different paradigm and is said to be. A new operator with no ask is offered five starts
(a character, a game, an object, a 3D exhibit, a home or a room) by the `initialize` preamble; for a game the agent expects
attachments (drawings, plans, docs) and knows what to do with each, where it would otherwise guess from the start;
the loop runs on what is missing. That step is the producer's ([intake.js](control/lib/graph/gameworld/intake.js), the
`gameworld-producer` card: the seat that faces the person and hands the director the work, one agent in both; the
assistant director holds a unit to its remit): a gameworld's `intake` records each thing brought as placed or set aside,
never dropped, and the readout says which goalposts it answered. A new kind of material is a row of `INTAKE_KINDS`.
The producer's rails, its pitch and its hand-off: [rails.js](control/lib/graph/gameworld/rails.js); the steps are the
`gameworld-producer` card's and the `game-design` routing card's.

Two audiences, one truth. The README, the plugin and the manifests speak to the person (the 3D creative studio): they
open broad, show the pieces it makes from the easy (an object) up to the hard (a game), and say what the person gets,
never how (no departments, requisitions, orders, gates or install weight). The drawers and the `initialize` preamble
speak to the agent (the compiler). The canonical self-description is the `get_substrate`
drawer in [control/lib/mcp/tools/context.js](control/lib/mcp/tools/context.js): its one-breath answer is what the
agent says to the person, so it and the README agree. The office wing (apps, daemons, contextmap, MCP-to-MCP binding)
left the tool surface in 3.1.0: `RETIRED_PACKS` in `packs.js`, callable by name, never listed or routed to.

One package. [control/](control/) is the product (Next.js 16 on 3001, ESM, vitest); all work happens here.
The chatbot factory and its bot runtime left in 3.0.0 for their own project; the unmaintained 2.x line still carries them.

## Where truth lives

- Current state of the branch: what is unreleased, `node scripts/changelog.mjs` (from `control/`): the Unreleased section
  of [control/CHANGELOG.md](control/CHANGELOG.md), then the theme files under `control/changelog/`.
  Releases before 3.0.0, and the detailed log behind 3.0.0, are in
  [control/CHANGELOG-2.x.md](control/CHANGELOG-2.x.md); the detailed logs behind 3.1.1, 3.2.0 and 3.3.0 are
  [control/CHANGELOG-3.1.md](control/CHANGELOG-3.1.md), [control/CHANGELOG-3.2.md](control/CHANGELOG-3.2.md) and
  [control/CHANGELOG-3.3.md](control/CHANGELOG-3.3.md) (archives; add nothing new to any of them).
  `docs/STATUS.md` is the maintainer's gitignored ledger; regenerate it from tree state, never trust it.
- Version: `package.json` says 3.3.0, released 2026-12-08 (`mojulo` 3.1.0 reached npm from a stale build and is
  deprecated; code and docs that say 3.1.0 mean 3.1.1). The plugin, `glama.json` and `server.json` pin the same
  version, checked by `control/scripts/check-plugin-version.mjs`. The exported World page is self-contained by
  default; `cdn: true` is the CDN build an artifact host needs. Older releases and their quirks are in the archives
  above.
  New work never edits `CHANGELOG.md`: each theme is its own file, `control/changelog/<MMYY>/<MMDD>/<theme>.md` (the
  month, then the branch's day: `1026/1027/racing-arenas.md`), its first line `### <title>`; edit only your own theme's
  file. Two branches never touch the same lines. [control/changelog/README.md](control/changelog/README.md).
- Deep maps: [docs/AGENT-REFERENCE.md](docs/AGENT-REFERENCE.md) (rings and packs, workflows, substrate, data),
  [docs/MCP-ARCHITECTURE.md](docs/MCP-ARCHITECTURE.md) (transport, sessions, deliberation),
  [docs/install-capabilities.md](docs/install-capabilities.md) (kernel + packs + install groups),
  [CONTRIBUTING.md](CONTRIBUTING.md) (recipe book vs core), [AGENTS.md](AGENTS.md) (non-Claude hosts).
- What games can be made, and what to build next: [docs/tool-surface/hillclimb.md](docs/tool-surface/hillclimb.md)
  (generated from the cosmos registry and sweep; internal, not an MCP surface). Read it before picking game work;
  after changing the registry, `npm run tool-surface` (a critical test fails on a stale page). Skill: `/hillclimb`.
- What grows on what ground, and the flora library's gaps: [docs/flora-gaps.md](docs/flora-gaps.md) (generated from
  `era/substrate.js` and `era/substrate-flora.js`; after changing either or the library, `npm run flora-gaps`: a test
  fails on a stale page). Read it before adding flora.
- Where a game is made and where it is seen: [docs/workshop.md](docs/workshop.md). A cloud box builds and checks any game
  but shows a level only under its page limit, draws in software and forgets its data at session end; say so before a
  big game (a glyph-map chapter) is built there (design_game's `workshop` step; `pack-data` carries the database over).
- Never hardcode an enumerable count in docs (kinds, packs, tools, locales, test files). Point at the
  list that defines it; counts drift the day after they are written.
- "graph" means three things: `control/lib/graph/` is the geometry library; the contextmap is the
  `meta_*` tables in the same SQLite file; `/graph` is a static pipeline SVG.

## Golden rules

- **Recipes, not renders.** The manifest is the artifact; kernels regenerate on every read, so a kernel's
  output for given params is a compatibility promise over already-minted rows. Byte-identical re-render on the
  reference runtime (Node 22, both CPUs) is the baseline test for any kernel change; across Node majors a render is
  equal within tolerance, not byte for byte (CI runs the byte pins on the reference legs only). Seeded dice only (`mulberry32`); never `Math.random`, `Date`,
  `Intl` in a builder. An absent opt-in channel must contribute zero bytes.
- **Two gates, never conflated.** Machine gate (measured, automated) and eyes gate (a human looks). Never
  claim the eyes gate passed. All gates advise and stamp; none refuse. Say which gate ran and what was seen.
  [docs/bicycles.md](docs/bicycles.md), [docs/responsibility-model.md](docs/responsibility-model.md).
- **Recipes are starters.** Iterate in place with `update_sketch` / `edit_solid`; don't re-mint.
- **A capability joins a department and composes.** A new row on a shelf (a place, a foe, a look, a game type) is
  reachable from the keys that compose it, read in its book (the bibles), carried by its exports and checked by its
  audit. One that only works alone is a spike. The README's combinations stay true only while this holds.
- **Core is capability, the book is repertoire.** A new study-object kind is normally a recipe-book Door-2
  builder in [control/book/](control/book/), not a core addition. The book ships bundled (3.1.0); the
  separate `mojulo-recipe-book` repo and `MOJULO_RECIPE_BOOK` are deprecated (they cannot load in an agent box).
- **Single operator, loopback only.** No user identity by default; the roles pack is operator-owned
  delegation, not multi-tenancy. Do not add tenant isolation, tunnels, or public exposure. The MCP route is
  bearer-gated and 404s without a key; that is the whole auth surface, by design.
- **The dashboard is not a conversational surface.** The operator drives from their host agent. Do not add
  chat surfaces to the dashboard.
- **Suitability is the operator's.** Do not add intent classification, use-case gating, or content-policy
  layers over what the operator's LLM provider already enforces. Posture: [TERMS.md](TERMS.md).
- Never read or echo `.env` secrets from generated app directories.
- UI strings go through `next-intl`; add to `control/messages/en.json`, then `/sync-locales`. CI checks parity.
- Optional workers (Blender, ComfyUI, Kokoro, slicer, OpenSCAD, Godot, Unity, Unreal) are never dependencies.
  Absence degrades a loop, never breaks one. Search orders live in `control/lib/workers/find.js` (`version({ workers: true })`).
- Do not commit unless asked. Never touch `control/.next/`, `control/data/`, `.claude/worktrees/`.

## MCP tool surface (the tests that bite)

`tools/list` cannot be drawerized, so it is budgeted. The per-description ceiling and the flat payload pin
live in `tool-descriptions.test.js`; the packs payload pin lives in `packs.test.js`. If a legitimate
addition crosses a pin, re-pin it in the same commit with a comment saying why. A door is an intent the user voices:
a new capability is first an argument on the door that owns its intent, a routing card and a vocab drawer. A new listed
tool needs a phrasing no listed door owns, as a `routing-eval.fixture.js` row (a `create` / `compose` tool without one
fails `routing-cards.test.js`), and gate 2b showing the fold would route worse. New tool checklist: register in ring order in
`server.js`; exactly one pack home in `packs.js`; one line and a verb in `tool-lines.js` (the tool index, the form
bodies and the pack menus are generated from it), plus its form's `tools` in `context.js` if creative; a routing card (ceiling in `routing-cards/loader.js`) plus a `routing-eval.fixture.js` row if creative; the
`RING10_TOOLS` list in `context.test.js`; its row in `tool-annotations.js`. An unlisted tool is unreachable from the agent (CLI and plan steps only), so a fold rewrites every pointer to the old name. `forward_context` is a routing index, not a glossary; its bodies
have their own byte ceilings. Full map: [docs/AGENT-REFERENCE.md](docs/AGENT-REFERENCE.md#mcp-control-surface).

## Commands

```bash
cd control
cp .env.example .env         # first time
npm install
npm run dev                  # must stay --webpack; Turbopack melts down watching control/data/
npm run build                # --webpack too: Turbopack ignores next.config's webpack rules and fails on an absent pack or recall runtime
npm run test:changed         # the tests a change reaches on the import graph, its byte pins and deep sweeps (--since <ref>, --list)
npx vitest run               # the whole suite but the e2e tier (CI's); *.spike.gen.test.js are excluded and gitignored
npm run test:critical        # the contracts only (MCP surface, pins, guards, db, scripts), no geometry-heavy suites
npm run test:deep:changed    # the *.deep.test.js sweeps whose imports touch an uncommitted change (none if none do)
npm run test:e2e             # whole worlds through the real handlers, games whose audit walks each level in headless Chrome
node scripts/mcp-stdio.mjs orient|tools|packs|help <tool>|call <tool> --json '{…}'   # CLI over the registry; orient = initialize for a shell
node scripts/reindex-embeddings.js   # text-only without the recall group; vectors with it
node scripts/mcp-stdio.mjs install recall   # the embedding runtime, opt-in, lands in ~/.mojulo/recall
node scripts/runnability.mjs <page.html> --cams cams.json   # what a World page asks of Chrome: docs/runnability.md
node scripts/hover.mjs <tour.json> [--out dir]   # the hover bot: teleport shots, flights sampled at a speed (docs/hover-bot.md)
node scripts/pack-page.mjs <page.html> [--parts]   # a World page gzipped, nothing cut: one file, or parts under a host's limit (docs/workshop.md)
```

No lint, formatter, or types. CI runs `node --check` and the locale validator. Always run from `control/`:
entry points `chdir` there and `getServerVersion` reads `package.json` from cwd. macOS has no `timeout`.

Test tiers: a change to prose only (root docs, `docs/`, the changelog, a README, `NOTICE`) runs no tests and needs no
`npm install` (generated pages such as the hillclimb page are code: regenerate them). Otherwise, while iterating and
before a commit, `npm run test:changed`: the tests that import the changed modules, every byte pin the change reaches
at any depth, its deep sweeps, and the critical tier for a config change (`scripts/test-changed.mjs` says how it picks;
`--list` shows the pick). Add `test:critical` for a change to the MCP surface, a pin or a guard, and `test:e2e` only
for a gameworld, city, game or structure kernel change. Do not run whole folders or the whole suite locally. The
whole suite, `test:deep` and `test:e2e` run in CI, sharded, on every PR, on pushes to `main` and the
release-candidate branches (`*-consolidated`), and on demand for any branch (the workflow's manual run): the whole suite on
Node 22, the critical tier and its byte pins on the other runtimes (22.14.0, 24, macOS). Before merging
a branch into a release candidate, merge the candidate into it, push it and open a pull request from it into the
candidate: the workflow runs on every pull request (the whole suite, the deep sweeps and the e2e tier, sharded); land it
on green by fast-forwarding the candidate (work on the next branch meanwhile). A prose-only branch needs no run. CI then runs everything again on the candidate's push, and a red there is the next fix. A module that reads files beside it is declared in
`scripts/test-changed.mjs` (a reader of code or of data); a guard test names one that is not.

Test the concept, not the catalog. Species, presets, cultures, landmarks and climates are inputs to procedures:
a test picks one case per distinct procedure (a rig topology, a family, a code path), chosen in code from the
catalog rather than a hand list, and asserts the concept (rig, motion, chirality, growth, determinism, absence
adds nothing) on it. No test iterates a whole catalog, in any tier; a new entry is covered by the procedure it
runs through. Build the smallest input that still exercises the concept (a small board, a short run, one city).
An exhaustive sweep over a word's range ends goes in a `*.deep.test.js` beside the law
tests, importing only the modules it sweeps, so `--changed` can select it. A suite that makes whole worlds or
mints with `autoAudit: true` goes on the `E2E` list in `vitest.config.js`, never in critical or `npm test` (guarded by
`lib/mcp/test-tiers.test.js`); test the audit gate itself with a stub `runTraversal`.

Byte-pin conventions: `*.char.test.js` and `*.trace.test.js` are characterization pins; `__snapshots__/`
hashes are structural on purpose. A pin change is legitimate only when the step says emission changes.

## Plans and changelog

Design happens in `*.plan.md` under `lite-template/integration/<MMDD>/` (gitignored). Skeleton: status
line, "what exists (reuse, don't design)", numbered phases, Gates split machine/eyes, out of scope, open
questions, a Log appended as built. Write the plan and its theme file (`control/changelog/<MMYY>/<MMDD>/<theme>.md`,
one per theme, named for the plan, its first line `### <title>`) before the code. A leftover "remaining" section is a recorded stopping point, not a backlog.
On merge the plan moves to `plan-archive/`. Nothing tracked may cite a plan path.

## Release

Control plane: `node scripts/changelog.mjs --release X.Y.Z` (writes `## [X.Y.Z] - YYYY-MM-DD` with everything
unreleased in it and deletes the theme files), run `npm run smoke:tarball` (packs, installs
the tarball into an empty temp dir, boots the dashboard; the npx cache reuses old trees and hides
fresh-install breakage), commit, tag `vX.Y.Z`, push the tag; the workflow slices that section. The Claude plugin
installs only what its lockfile names, and the lockfile needs the published tarball's hash: `npm publish` before the
tag, then `node control/scripts/plugin-lock.mjs` and commit its two files, since the tag's version check refuses a
lockfile for another version. The plugin's CLI shape (skills only, what the Claude plugin directory takes from an
unverified organization) lives on the `claude-marketplace` branch: after `npm publish`, write it into a worktree of
that branch with `node control/scripts/plugin-cli.mjs --out <worktree>`, commit and push.

## Data and native landmines

- Two path resolvers. Bins use `~/.mojulo` via `scripts/mojulo-paths.mjs`; `next dev` uses `control/.env`
  (`SQLITE_PATH=./data/…`). Repo-dev exports `MOJULO_DATA_DIR="$(pwd)/data"
  MOJULO_OUTCOMES_DIR="$(pwd)/data/outcomes"` before any script. Quote them. `middleware.js` runs on the Node
  runtime (since 3.0.0) so `lib/auth/delegate-session.js` can check a delegate's session; it carries its own
  copy of the `SQLITE_PATH` fallback, pinned by its test.
- Schema and migrations are hand-written, idempotent, and ordered in `control/lib/db/index.js`. No version
  ledger. `getDb()` has side effects (backfill, daemons).
- `better-sqlite3` compiles per arch; new native server deps go in `next.config.mjs` `serverExternalPackages`.
  No `postinstall` model download. The embedding runtime is not a dependency at all: `mojulo install
  recall` installs it under `~/.mojulo/recall/` and runs `fetch-embed-model.js`; `semantic_search` is
  FTS5-lexical without it. Never add `@huggingface/transformers` or `onnxruntime-node` back to `dependencies`.

## Architecture map

Where each part lives (MCP, recipe dispatch, emitters, the play runtime, the hero body, wearables, arms, solids,
the shelves and libraries, the gameworld's departments, foes, bosses, film, colour, effects, broadcast, science
worlds, audio, underwater) and the doc for each: [docs/architecture-map.md](docs/architecture-map.md). Read the
entry for an area before working in it; a new subsystem adds its entry there.
