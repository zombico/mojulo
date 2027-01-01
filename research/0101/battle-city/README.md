# 0101 × Battle City · Let me try that again

Mojulo's original Battle City work put a race, a board match and a broadcast in the same venue. Its most useful question for a creator is small enough to test before building the venue. **Can a player explain what happened, change one action and immediately try again?**

[Running transfer tally](../TRANSFER.md) · [Board designs](../board-strategy/README.md) · [Game books](../game-books/README.md)

## Start with the player

Ask forward_context to make a track meet with hurdles, or to practise a board position. Read get_game_vocab with id battle-city. The card lists the live sports catalogue and separates a player seat from spectator direction. An author chooses a game, a decision and the presentation. The guided rehearsal covers sprint, hurdles, one-attempt long jump and public board moves. The other sport cards lead to their existing game tools.

Use these as separate design_game calls. Omit the plan for a computer exhibition. Supply an empty plan for lane 1 to hold the run button after an eight-frame delay.

```json
{"rehearse":{"study":"competition","competition":{"event":"sprint","seed":68,"plan":{"delay":8,"stride":true}}}}
```

```json
{"ref":"EMBER_PASS_REF","rehearse":{"study":"competition","competition":{"moves":["D1xD3","D5xD3","C2xD3","B5xB3","D3-D4"]}}}
```

Get the ref by passing [the author's game](../board-strategy/crossings/game.json) to create_game. Both rehearsals return an offline page and a report without changing a game. Pass the returned quick object as the quick field of a new design_game request to build the full game with your own world.id. The board starts at the opening. In a coached heat a person takes lane 1. The practice position and coaching script stay on the practice page.

## What carried over

| Starting point | New connection | Observed check |
| --- | --- | --- |
| The track referee and 60 Hz meet simulation | A lane plan emits button changes. A second run reads the changes back and compares the calls and placings. | Four lanes, seed 17 shared first between 2 and 3. Seed 68 gave lane 3 a 14 ms lead over two tied runners. |
| The athlete's controls | Change a single setting while the other lanes retain the same seeded controls. | Seed 68, eight frames of delay. Holding run finished fourth in 15.415 s. Timing presses to footfalls finished first in 14.298 s. A press during set disqualified lane 1. |
| The director's view | Scrub to a finish, early press, clip or takeoff. Relight the monitor. Save the record. | Day and night downloads matched byte for byte. A late jump fouled. A late hurdle plan hit all ten obstacles. |
| The publication press | Pass the returned sheet directly to publish_game_book. Keep a fixed edition with ruled space for a next attempt. | The one-page exhibition sheet preserved the time and both second places. A later browser trial does not rewrite it. |
| A manual example | Resolve exact moves against the current legal set for both the press and the practice page. | The five-move line opens after four. D3–D4 gives mate. Retry restores ten options. D3–C3 invites Glacier's B3×B1. Undo returns to the same decision. |
| Holographic play | Compile the original game for the arena and check the same example there. | Headless play returned the same ten options and winner. The full 3D presentation was outside this check. |

The move page remembers the last human position with more than one legal choice. A retry cannot pass the start of the exercise. A normal untimed move game using the native table interface also gains the result action. No arbitrary save state is accepted. Practice accepts at most 24 unambiguous named moves on an untimed public two-seat move board. Private hands, simultaneous rounds and worker placement retain their own pages. A legal line is one possible continuation. Competitor strength and human learning remain unmeasured.

## Reproduce

Run on Node 24 with the control dependencies installed. Set BOARD_CONTROL to the package root when testing an installed branch build. Use a matching CLI, Python 3, Playwright and Chromium for the offline checks.

```sh
study=research/0101/battle-city
node "$study/check.mjs"
python3 "$study/transport.py" /path/to/mojulo /tmp/competition
python3 "$study/browser.py" /tmp/competition /path/to/chromium
```

The MCP test starts from an empty store. The browser test uses the emitted files offline, plays both continuations with pointer input, compares downloaded JSON and prints the sheet. The equivalent CLI call for the exhibition produced byte-identical HTML to packed MCP.

```sh
mojulo call design_game --json '{"rehearse":{"study":"competition","competition":{"event":"sprint","seed":68}}}'
```
