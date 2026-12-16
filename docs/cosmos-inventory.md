# Cosmos inventory

Rebuild from `control` with `node scripts/studio-resonance-study.mjs > ../docs/cosmos-inventory.md`. See [the interpretation and play checks](cosmos-resonances.md).

## Registered combinations

Across 55 unmodified genre presets, 2 open a row and 20 are one facet away from at least one row. There are 21 such preset–row pairs. These are matches on declared settings. No level runs here.

### co-op-screen

several players on one screen, each a hero of their own, a shared camera framing them all.

- All required (vertical bar means either) `soul.seats=two|four`, `soul.frame=follow-all`, `space.camera=side|top-down`
- Example requests `couch co-op`, `co-op platformer`, `play together on one screen`
- Open in `co-op-platformer`
- Missing `soul.seats=two|four`, `soul.frame=follow-all` in `top-down-adventure`, `tactical-espionage`, `metroidvania`, `pixel-puzzle`, `rhythm`, `roguelike`, `farming`, `tower-defense`, `versus-fighter`, `block-puzzle`
- Missing `soul.frame=follow-all` in `co-op-scroller`, `driver-and-gunner`
- Implementation paths under control `lib/graph/gameworld/levels.js`, `lib/graph/worlds/controllable/rules-basic.js`, `lib/graph/scene/channels/controllable/index.js`

### watched-sneak

watchers who perceive the hero, and a goal that ends when they do: a way through unseen.

- All required (vertical bar means either) `mind.perception=sight|memory`, `power.mechanics=unseen`
- Example requests `stealth`, `sneak past guards`
- Open in `stealth`
- Missing `mind.perception=sight|memory` in `tactical-espionage`
- Missing `power.mechanics=unseen` in `shooter`, `survival-horror`, `arena-shooter`, `city-stalker`, `open-city-crime`
- Implementation paths under control `lib/graph/gameworld/quick.js`, `lib/graph/worlds/controllable/mind.js`, `lib/graph/game/mechanics.js`

### escorting-party

characters who join the hero and keep with them, fighting at their side.

- All required (vertical bar means either) `soul.party=party`, `mind.motivation=escort`
- Example requests `companions who follow`, `a party that joins the hero`
- Open in —
- Missing `mind.motivation=escort` in `jrpg`, `long-rpg`, `tactics`
- Implementation paths under control `lib/graph/gameworld/levels.js`, `lib/graph/playscape/ui/party.js`, `lib/graph/worlds/controllable/mind.js`

## Other Cube rules

Facet advice `seats-first`, `one-view-per-seat`.

Each of the 28 concerns can fire on **any** listed condition. The last two columns report registered support as seen in the presets. A dash means no preset raised it.

| Concern | Any trigger | Presets | Layout | Check |
|---|---|---:|---|---|
| cover | `power.combat=ranged` | 21 | yes | no |
| room-to-fight | `power.combat=melee` | 16 | no | no |
| encounters | `power.combat=turn-based` | 1 | yes | no |
| watchers | `mind.perception=sight`, `mind.perception=memory`, `power.mechanics=unseen` | 7 | yes | no |
| fields | `power.mechanics=crops`, `time.passage=growth` | 1 | yes | no |
| day-and-night | `time.passage=day-night`, `time.passage=seasons`, `mind.social=schedule` | 3 | no | no |
| lanes | `power.mechanics=runner`, `space.levelForm=run` | 3 | no | no |
| saga-curve | `time.progression=saga` | 1 | no | no |
| circuit | `power.mechanics=laps` | 3 | yes | no |
| arena | `power.mechanics=frags` | 2 | yes | no |
| loop | `space.levelForm=circuit` | 1 | yes | no |
| drivable | `soul.hero=vehicle`, `power.rules=drive` | 4 | yes | no |
| road-to-base | `power.mechanics=waves` | 4 | yes | no |
| board | `power.mechanics=push` | 1 | yes | no |
| steady-run | `power.mechanics=on-beat` | 1 | no | no |
| reachable | `power.rules=platform`, `power.kit=platformer`, `power.kit=collectathon` | 10 | yes | no |
| framed | `space.camera=fixed` | 6 | no | no |
| from-above | `space.camera=top-down` | 9 | no | no |
| one-line | `space.camera=side` | 4 | no | no |
| eye-level | `space.camera=first-person` | 6 | no | no |
| stand-alone | `time.progression=runs` | 1 | no | no |
| breakable | `time.passage=aftermath` | 1 | no | no |
| a-centre | `space.topology=hub`, `space.topology=interconnected` | 10 | yes | no |
| rooms | `space.levelForm=rooms`, `space.levelForm=floormap`, `power.kit=dungeon-crawler` | 10 | no | no |
| walk-together | `soul.party=party` | 3 | no | no |
| stages | `time.shots=staged`, `time.shots=banter`, `time.shots=in-world` | 8 | no | no |
| court | `space.levelForm=court`, `power.mechanics=contest`, `power.mechanics=meet` | 4 | no | no |
| sides | `soul.party=team`, `mind.motivation=position` | 2 | no | no |

## Preset index

Verdict checks individual values. Open checks combinations. Nearby means all unsatisfied conditions are in one facet and at least one condition already holds. An existing value may have to change.

| Preset | Verdict | Open | Nearby |
|---|---|---|---|
| dungeon-crawler | makeable | — | — |
| collectathon | makeable | — | — |
| top-down-adventure | makeable | — | `co-op-screen` |
| stylish-action | makeable | — | — |
| open-adventure | gaps | — | — |
| platformer-3d | makeable | — | — |
| action-rpg | makeable | — | — |
| demolition | makeable | — | — |
| headset-adventure | gaps | — | — |
| military-sim | gaps | — | — |
| tactical-espionage | gaps | — | `co-op-screen`, `watched-sneak` |
| shooter | makeable | — | `watched-sneak` |
| jrpg | makeable | — | `escorting-party` |
| long-rpg | blocked | — | `escorting-party` |
| metroidvania | makeable | — | `co-op-screen` |
| survival-horror | makeable | — | `watched-sneak` |
| story-adventure | makeable | — | — |
| arena-brawler | makeable | — | — |
| pixel-puzzle | makeable | — | `co-op-screen` |
| stealth | makeable | `watched-sneak` | — |
| racing | makeable | — | — |
| kart-racer | makeable | — | — |
| arena-shooter | makeable | — | `watched-sneak` |
| flight-sim | makeable | — | — |
| space-shooter | makeable | — | — |
| mech-action | makeable | — | — |
| space-sim | makeable | — | — |
| air-combat | makeable | — | — |
| endless-runner | makeable | — | — |
| match-3-saga | gaps | — | — |
| rhythm | makeable | — | `co-op-screen` |
| roguelike | makeable | — | `co-op-screen` |
| farming | makeable | — | `co-op-screen` |
| tower-defense | makeable | — | `co-op-screen` |
| tactics | makeable | — | `escorting-party` |
| rts | makeable | — | — |
| cinematic-action | makeable | — | — |
| cinematic-adventure | gaps | — | — |
| bullet-time-action | gaps | — | — |
| versus-fighter | makeable | — | `co-op-screen` |
| block-puzzle | makeable | — | `co-op-screen` |
| city-stalker | makeable | — | `watched-sneak` |
| open-city-crime | makeable | — | `watched-sneak` |
| co-op-kitchen | makeable | — | — |
| party-mash | makeable | — | — |
| co-op-platformer | makeable | `co-op-screen` | — |
| co-op-brawler | makeable | — | — |
| run-and-gun | makeable | — | — |
| co-op-scroller | makeable | — | `co-op-screen` |
| driver-and-gunner | makeable | — | `co-op-screen` |
| split-deathmatch | makeable | — | — |
| athletics-meet | makeable | — | — |
| net-game | makeable | — | — |
| turn-sport | makeable | — | — |
| team-goal-game | makeable | — | — |
