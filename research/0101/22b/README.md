# 0101 × 22B · The Inheritance of Decisions

**A successor can now ask whether a particular tactic still works.** The creator supplies the intention. Keep the evidence small enough to carry forward, including the attempt that failed. A creator can preserve the tactic, change it deliberately or let it go.

## What entered the base

The [transfer tally](../TRANSFER.md) tracks the source experiments and their limits. The cumulative change from 3407c2df through Fighter 02 at 6040f5ea brought in six passes from 0101-tabletop-strategy. The common base already contained the original six-rail study. The three-way result on dd8b4c72 preserved the consolidation line and its local work through 22. Later Fighter work stays separate.

| Source | What the next game can use |
| --- | --- |
| Tabletop strategy | Play the legal prefix, distinguish blocked actions from unfinished lines and show the reason a move is unavailable. |
| Game books | Generate public facts from the game, review authored advice and keep a recipe for reissuing an example. |
| Battle City | Fix opponents and inputs, separate the referee from the camera and return to a genuine choice. |
| Game interface | Keep facts, focus and requests separate. Rehearse controls before styling and return input to the active view. |
| Fighter 01 | Record the reply and the cost of a miss. Score the exchange separately from the match. |
| Fighter 02 | Replay on the actual bodies and stage. Keep the old spacing alongside the retuned example and check the handoff into play. |

The general [design sequence](../../../docs/4.0/0101.md) and the game-decision card carry these questions across genres. Each game keeps its own rules. A board line, a race and a jump have different openings and consequences.

## Try the crossing

Read get_game_vocab with id game-decision. For a built island game, call design_game with ref and readout "changed". The workingEdits.practice example takes the same first jump twice with the second run omitting the jump input. Select the numbered surfaces in built.floorBounds, counting from one. For the phase 22 CLI course the side landing uses this request.

```json
{"ref":"sk_yelqiss37x","rehearse":{"study":"decision","decision":{"route":[1,2,6],"omit":"secondJump"}}}
```

The runner starts at spawn in a clean capture page, approaches floor two and compares the final crossing to floor six. All earlier jumps are single. It records the pad inputs, then starts another clean page and omits one press. The control retains the same steering and hold state. Both executions use the level’s own runtime. A failed approach produces a blocked report. The runner makes no game edits.

The result includes a browser review and an editable recipe. Pass the recipe back to design_game after a rebuild. The input recording uses runs of [ticks, forward, strafe, press, held] at 60 Hz. The level fingerprint flags a revision. Preserve the original result and remove recording only when deliberately preparing a new line. The review is an offline observation. Use the regular game for live play.

## Results

Two scripted visits used copies of the same 36 m phase 22 CLI save. This deliberately holds the book fixed across transports. Both used the existing meter, free orientation and six paid calls each, up to 150 seconds and 12,000 visible characters per call. There were no fresh authors or human playtesters.

1. Read the decision card.
2. Inspect the existing book, moves and floors.
3. Record the detour comparison.
4. Exchange recipes between CLI and packed stdio MCP and replay.
5. Set /quick/gaps/tune to {"jumpSpeed":5.25}, run and check on each test copy.
6. Replay the unchanged inputs again.

| Condition | Height before second press | With press | Without press |
| --- | ---: | --- | --- |
| Original jump speed 7.105 m/s | 1.0970 m | Landed | Missed |
| Recipe from the other interface | 1.0970 m | Landed | Missed |
| Rebuilt at 5.25 m/s | 0.5567 m | Landed | Missed |

The second press was 22 ticks after the initial input. Both interfaces produced byte-identical reviews at each stage. Both edited builds also passed the separate four-gap witness with its omitted jumps and resets. Even with about half the height at the decision, the old input still reached the side platform. The independent first-gap test landed with a jump and missed without one.

This measures one crossing at the end of the recorded input window. An alternative line might work without that press. The paired result cannot establish player preference, readability, universal necessity, balance or a complete detour victory. The original five-turn study remains the evidence for full routes. Collapse and crosswind remain open.

## Verification

The six imported check scripts passed, along with phase 15 and 22 regressions. The re-emitted Casablanca arena replayed 22 lines in Chromium, entered live CPU play and returned to practice. Scrubbing, playback and recipe download worked in the three review editions.

After the metered visits, the standalone card routing and replay validation were tightened and the game tool descriptions shortened to fit the existing merged budget. Direct checks on both original and edited copies reproduced the comparison and checked that the book and level were unchanged. The final flat list measured 187,097 characters against a limit of 187,396.

For a local regression, set MOJULO_HOME to a disposable copy of the corresponding save and MOJULO_CHROMIUM to a browser executable. Run `node research/0101/22b/check.mjs /path/to/installed/mojulo /path/to/decision.json original`. Repeat with the edited copy and final argument `edited`. Use the original downloaded recipe for both. The recipe refers to the book in the local store. The review itself opens without that store.
