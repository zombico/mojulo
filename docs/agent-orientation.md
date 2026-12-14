# Study 10 · From a player's request to the first useful response

A person who asks for a one-lap race wants a playable result. A person who asks for help designing a game may need a conversation first. Test those choices without an expert supplying the tool names, settings or development history.

## Observed failure

Starting from `07a2de5`, the installed CLI's `orient` already distinguished a one-level request from a longer design. The game routing card and size guide then showed `quick: { goal }`. The goal vocabulary listed the world among shared settings. The schema omitted the required location of its ID. A one-lap car race sent with just the goal, track, ride and laps failed with “the world needs an id”. Adding `quick.id` failed again. Nesting it in `quick.world.id` worked.

The updated schema, routing card, size guide, per-goal vocabulary and generated game skill put the ID in the right place. The tool tells the agent where to put a missing or misplaced ID. The skill also separates immediate builds from producer intake before asking the person for anything.

## Checks and limits

The [Work probe](https://github.com/zombico/mojulo-chatgpt/blob/81b405371dbf0336cfca68a3d678dd73086b8d58/tests/orientation/probe.mjs) exercises a workspace-local launcher. The run used Node 24 and a checkout of core reporting 3.3.0 with the study edits. It exercised reuse of a development runtime. It did not fetch an npm release.

- The producer start returned one current intake question and `stored: false`.
- A complete race request made a vehicle, level and game. Exporting the game ref produced nine files. The reported sizes matched disk, including the game page, level and editable recipe.
- Orientation returned 5,040 bytes. The additional routing index returned 9,738 bytes. A direct route can avoid the second read when orientation already identifies a tool. Neither value measures billed tokens or includes model reasoning.
- An intermediate wording exceeded the routing and goal card limits. Shorten the wording and retain both ceilings. Verify future changes with the routing, card and generated skill tests.

The probe already knows the calls to make. Use the [fresh-context scenarios](https://github.com/zombico/mojulo-chatgpt/blob/81b405371dbf0336cfca68a3d678dd73086b8d58/tests/orientation/README.md) to measure agent behaviour separately. Hold the model and core build fixed when comparing skills, then hold the skill fixed when comparing core builds. Count questions, rejected calls and evidence of a useful result. A human still needs to try the game.

## Study 18 · Does the written action decide how you win?

Bramble Bay exposed a gap between character design and level design. A power named “deliver parcels” satisfied the character check. The level still ended at the tavern, even with every parcel undelivered.

On a standalone glyph map, writing “deliver” as a moment verb now prompts a separate check for a delivery goal. An agent selects the stops. The designer never guesses the recipients or deadline from quest prose. For the original harbor, set `/levels/harbor/goal` to this value.

```json
{
  "deliver": {
    "stops": { "cottage": "H", "bakery": "S", "workshop": "W" },
    "before": "dusk"
  }
}
```

Each glyph must mark exactly one building. The round starts with one parcel per stop. Walking up to a door exchanges one parcel for a receipt, once. All receipts win in any order. The optional deadline runs from 15:00 to 18:00 in 120 seconds. Omit `before` for untimed play. The map's existing goal door still informs layout. It no longer ends the round.

Read `design_game` with the book ref and `chapter: "build"`. In two planning calls with the saved Study 17 book, removing generated references and changing only the goal gave these results.

| Planned rule | Original book | With delivery goal |
| --- | --- | --- |
| compile.delivery.bound | false | true |
| Delivery stops | 0 | 3 |
| Required receipts | none | 3 |
| Exit wins | yes | no |
| Dusk fails | no | yes |

A build can be ready while the action remains unbound. The diagnostic compares planned orders. It does not certify a playthrough. The check covers one linear glyph level without zones, sketch or play layers, foes or other errands. Existing maps retain their original rules until a goal is written.

From `control`, run `npx vitest run lib/graph/gameworld/delivery-goal.test.js`. The tests use the real event bus, starting inventory from the planned store and door positions from the map. They sample each door directly. All six orders, repeated visits, the old exit, expiry and an untimed round are covered on a compact layout. A second check follows the original 13 × 11 map. Path accessibility, travel time, wayfinding and whether the player understands the handoff remain separate play checks.
