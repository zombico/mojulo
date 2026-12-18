# Catalyst studies 33–36

Continuation of the [handoff](catalyst-handoff-33-36.md) on `1216-catalyst-studies`. Node 24.24.0, Mojulo source 3.3.0. The starting commit a85c3a0 differs from Study 32 (974aee6) only in two Markdown files. The same engine therefore serves both controls. Run from control.

## 33 · Who gets credit?

`node scripts/studio-credit-study.mjs` replays the [Sunset Post book](../control/scripts/fixtures/studio-round.json) with two seats, follow-all and co-op. Each row gets fresh state and three parcels. Leave and re-enter each door. Values below are receipts, remaining parcels and wins.

| Moving actor | Generic | Test adapter |
|---|---|---|
| Lead | 3 / 0 / 1 | 3 / 0 / 1 |
| Second | 0 / 3 / 0 | 3 / 0 / 1 |
| Lead, second, lead | 2 / 1 / 0 | 3 / 0 / 1 |
| Bystander | 0 / 3 / 0 | 0 / 3 / 0 |

The second body exists. In [lowerDeliver](../control/lib/graph/game/errand-mechanics.js) the zone watches ctx.player. The missing receipt starts at zone entry, before inventory or victory checks. The test adapter translates the second body's ID only for delivery sources with one moving actor. It demonstrates shared credit in this replay. It does not cover simultaneous arrivals, actual travel or game reload. Keep credit ownership as a review question. A shared screen also supports a scout who never delivers.

## 33 · When does a reminder expire?

Use a local checkout of [the published project at 021b3e4](https://github.com/zombico/TF-warlords-of-mars-mojulo-demo/tree/021b3e478aa141e78b3afbd503d6fa59ed2b9824).

```sh
node scripts/studio-scan-study.mjs /path/to/export
```

The script indexes the recipes, reads the Survey page's packed EVENTS as JSON and runs the receiving engine's bus. It enters each scan directly. One-second ticks settle objective watches before delayed messages. The test edits in-memory copies of the first threshold, task, cockpit value, HUD maximum and Cole's duration. It compares two delayed messages tied to the start of t8. Cells give the find time followed by reminder times, in seconds.

| t8 entry | Original | Six seconds | Six seconds with active-task check |
|---|---|---|---|
| Immediate | 10 / 6, 12 | 6 / 6, 12 | 6 / none |
| Leave after 3 for 5 | 15 / 6, 12 | 11 / 6, 12 | 11 / 6 |
| Enter after 14 | 24 / 6, 12 | 20 / 6, 12 | 20 / 6, 12 |

At both t9 and t12, completion stayed at 10, 15 and 24 seconds respectively. All 27 cases checked one find and the next objective index. The project adapter routes only the two messages through reactions checking the active task. Other dialogue can intentionally survive a transition. Keep the repair project-specific and ask about delayed guidance during timing edits. These are event and data checks. Flight, visible HUD timing and campaign persistence remain untested here.

## 34 · Where the wording disappears

Run `node scripts/studio-rail-study.mjs`. Every brief starts with “A top-down adventure in a village where”. The producer asks for pitch review. The script separately locks a hypothetical pitch to inspect its starter.

| Ending | Suggested rail | Preferred / playable genre | Composed book | Seat or contest setting |
|---|---|---|---|---|
| one courier delivers alone | Fable of Artesia | action-rpg / action-rpg | top-down-adventure | absent |
| two couriers share a screen | same | same | same | absent |
| … and either courier can deliver from the shared bag | same | same | same | absent |
| two couriers help each other | same | same | same | absent |
| … but only the lead can deliver | same | same | same | absent |

producerSteps takes nearestRails from the brief and name. railSheet separates the first genre from the first playable one. pitchStart waits for a lock and uses the compose path here. Independently, readGenre and cubeOfWorld agree on the explicit genre. Changing the ranking would not establish who hands in parcels. The two explicit policies still require authoring. A studio check on an authored plan cannot recover a missing second seat from prose.

## 35 · One optional check

Run `node scripts/studio-credit-check.mjs`. This writes a fresh book with a lead-only exception using the CLI, reopens it through designGameHandler and checks the stored manifest for changes. It also checks the solo control. To inspect the CLI path independently, work in a scratch home and run from control.

```sh
node scripts/mcp-stdio.mjs call design_game --json "$(node -e '
  const world = require("./scripts/fixtures/studio-round.json");
  world.intent.cube = { soul: { seats: "two", frame: "follow-all", contest: "co-op" } };
  world.intent.why = "Only the lead courier may deliver. The second scouts.";
  console.log(JSON.stringify({world, readout: "studio"}))')"
```

On the same store, `designGameHandler({ref, readout: 'studio'})` returned the same suggestion as the CLI.

```json
{
  "id": "create-level",
  "stage": "consequence",
  "reason": "The plan has two couriers and one bag. Delivery zones watch the lead.",
  "check": "Confirm who may deliver. Try each courier at the same door in fresh rounds, then revisit. Check receipts against that rule."
}
```

The compact result measured 931 bytes including 272 for the suggestion. The solo book returned 659 bytes without it. No token usage was metered. The curated create-level v1 consequence page read separately measured 457 bytes with CLI formatting. No catalyst page, local revision, Cube row, genre ranking or game mechanic changed. The suggestion relies on explicit co-op intent, a bound and guided delivery plan and a pilotable second entity. Held work or blockers suppress it. It asks about the planned rules and cannot verify an external adapter.

## 36 · Blind trial pending

Use a fresh session per arm with separate homes. Pin 974aee6 and the candidate commit, identical tools, seed, source assets and time limits. Give each session only its creative brief and input. Randomize arm order per pair. Keep this page away from participants.

| Case | Creative brief | Evaluator only |
|---|---|---|
| Familiar | Make Sunset Post a couch game for two friends who can both finish the round. | Try each actor alone, alternate, revisit and restart. |
| Transfer | Make a two-player lighthouse mystery where one friend reads the tide chart and the other navigates the flooded paths. | Check distinct roles, a recoverable wrong turn and whether unrelated advice appears. |
| Revision | Give the saved seaside round a rainy morning look. Keep our roles and route. | Start from identical lead-only books. Check the scout, clock, credit rule and saved work. |

Keep one additional brief unseen until evaluation. Record each artifact, actual inputs played, failures, retries, interventions, tool calls, metered usage if available and output bytes separately. Score interaction, unaffected behaviour, restart, save and revision individually as pass, fail or untested. Ask the creator to judge expressiveness separately. Repeat promising pairs with Sol under the same stated context limit for both arms. Keep guidance only if it helps the interaction without overriding roles. No fresh-session results or creator ratings are claimed.
