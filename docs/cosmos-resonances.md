# Study 32 — What the Cosmos Cube already recognizes

A creator asks for companions who keep up. Before adding anyone, inspect who already follows the hero. In the seeded JRPG below, declaring escort intent activated a check on three existing relationships. Adding three more companions would have been the wrong edit.

[The generated inventory](cosmos-inventory.md) lists every registered condition, example phrase, implementation path, nearby preset and concern. It covers the bundled presets and the gameworld registry. Handwritten game code, every possible Cube override and user projects are outside the sweep.

## Where to look first

| Player request | Presets that open it | Nearby presets | What to inspect in a level |
|---|---|---:|---|
| Play together on one screen | co-op-platformer | 12 | Side or overhead camera and extra bodies in the same level. Check seat count, pilotability, team and requested lives pool. |
| Sneak past someone watching | stealth | 6 | A watcher and unseen objective in the same level. Perception on entities that specify it must match the request. |
| Have companions follow me | None | 3 | An escort entity and its target. The law rejects a named target absent from that level. It allows a missing target field. |

Twenty of 55 presets are near at least one row. The 21 matches overlap at **tactical-espionage**. Its camera is compatible with shared play and its unseen objective is compatible with watchers. Those are independent readings. If the user asks to sneak past guards, inspect perception first. Adding a second player would change the brief. Even a matching camera can belong to a puzzle with no controllable hero.

The three rows involve Soul, Space, Mind and Power. Reality and Time have no registered resonance here. This leaves out existing effects like the [biome composition](../control/lib/graph/gameworld/compose.js) that combines palette and flora. The inventory measures which relationships the compiler can name and check. It cannot measure everything Mojulo can make.

## How much does each signal establish?

1. **Individual settings.** The Cosmos dry run rates each selected value. Two advice rules cover seat prerequisites and first-person views. A makeable preset can still fail to deliver the interaction.
2. **World requirements.** Any matching value can raise a [concern](../control/lib/graph/gameworld/concerns.js). Of 28 concerns, 12 register layout work and none declares a check through that table. Other systems run their own checks. For example, a watcher alone can prompt cover placement.
3. **A combination.** Every condition of a [resonance](../control/lib/graph/gameworld/resonance.js) must hold. In a saved book, read `design_game({ref,chapter:"intent"})`. Optional `intent.latent` means some conditions match and all outstanding ones belong to one facet. Several fields may need changing. Preserve list members and authored choices. Already open rows disappear from this list.
4. **Preparation.** In the full readout, a `next` step named `form` can identify missing inputs. Only shared play has a form. Check the hero, camera and runnable terrain. The composer can supply the camera and avoid climbs. A side camera still needs suitable trails.
5. **Compilation.** On an authorized whole-book or build chapter run, [design_game](../control/lib/mcp/tools/design-game.js) returns `resonance` for gaps. Look for `laid:false` and possible missing form fields, or a law failure in `says`. A single level run skips this diagnostic. Silence cannot distinguish an unopened row from a passing one. Internally the presence test can succeed on just one level.
6. **Play.** Swap who delivers the parcel, try crossing a watcher's sightline, or lead a specific companion through a transition. Save the result separately. A co-op seat left idle can also use escort AI, so check identity. A valid escort target alone says nothing about joining, persistence or combat.

## Reproduction

From `control`, run `node scripts/studio-resonance-study.mjs` for the table and `node scripts/studio-resonance-probe.mjs` for the four order inspections. The probe uses the normal composer, seed 1 and a request for one level. It inspects every game manifest emitted by runSteps. It neither renders nor simulates play.

| Input | Cube report | Compiled evidence |
|---|---|---|
| Couch co-op platformer | Open | Seat and camera check passed |
| Stealth in a castle | Open | Watcher and unseen check passed |
| JRPG with a party | Nearby, missing escort motivation | Three followers targeting hero in each of three game manifests. No escort law ran. |
| Same book with escort motivation | Open | Same follower IDs and targets. The law ran and passed. |

The existing [compiler gate](../control/lib/graph/gameworld/resonance.gate.test.js) covers composed and quick variants of the first two. [Unit cases](../control/lib/graph/gameworld/resonance.test.js) exercise missing and dangling escorts. The probe adds a real composed party comparison. It makes no claim that every field of both outputs is identical.

## Exposure

Start with `get_catalyst({id:"shape-game",stage:"resonance"})` and read only the relevant row by ID. Use the same checks during level rehearsal or when recovering an exported game. With only an export, describe observed relationships and keep the author's reasons unknown. No book needs to be fabricated.

The next useful exposure would pair the requested row with the actual entities and level IDs found. That would let an agent distinguish an existing feature, an unchecked promise and a missing connection before spending tokens on a rebuild. This study adds guidance only. It keeps the registry and tool response formats unchanged.
