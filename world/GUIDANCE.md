# Stand, Star Platinum and MAHORAGA

The resident wants to reach the sanctuary. A chest blocks the direct crossing. Before spending a turn, the guide can ask what the current body can do, which lessons are available and where the resident can walk. It can also check a route someone else left behind.

| Faculty | Responsibility |
| --- | --- |
| Stand | The resident's existing abilities and ordinary action rules decide what can happen. |
| Star Platinum | Search for a shortest supported route to the chosen region. Report the present obstacles, turn cost and reserve. |
| MAHORAGA | Check an earlier diagnosis and try its steps again on a disposable copy. Identify learned skills, changed obstacles and where the route stops working. |

## In Studio or the offline player

1. Open Ember Pass and choose **Sanctuary** in the route guide. Select **Find route**. At the starting turn the five steps cost five of Iva's 24 turns.
2. Choose **Save note**. This saves the route and the conditions it depends on. Save playable HTML separately to carry the world.
3. Set **Reserve** to 20 and check the route. Arrival would leave only 19 turns. The guide holds the step. You can still play manually.
4. Set the reserve back to zero. Check the route and select **Take one step**. Iva learns the signal from Ren. The guide recalculates after each accepted step.
5. Use **Check note** to reopen the first note. Iva already knows the signal. MAHORAGA checks the four remaining actions against her current situation. Rechecking costs no world turns.

A note can include names, locations, action details and obstacles. Review it before sharing. Opening it never authorizes a move. The note is portable between copies of a matching save. It does not identify or authenticate its author.

## From the installed command

Use a new save directory. The first two checks leave the world at turn zero.

```sh
mojulo-world pass create pass
mojulo-world pass guide Sanctuary 0 > route.json
mojulo-world pass guide Sanctuary 20 route.json
mojulo-world pass guide-step Sanctuary route.json 0
mojulo-world pass guide Sanctuary 0 route.json
```

The command accepts a full guide report or the note alone. Use `-` for JSON on standard input. A step requires the same destination and reserve as its report. A nonzero reserve must be repeated. A stale step fails. Request a fresh guide before proceeding. For a named save, replace the first `pass` argument with `--studio NAME`.

## From the library and the agent

```js
import {openWorld} from '@mojulo/world-runtime'

const w = openWorld('pass')
const report = await w.guide('Sanctuary', {reserve: 2})
console.log(report.status, report.steps, report.note.obstacles)
// On a separate request to act, use the reviewed note and current reserve.
async function takeOneStep(note) {
  await w.step('Sanctuary', note, 2)
  return w.guide('Sanctuary', {reserve: 2, prior: note})
}
```

For the local operator, the existing `prime_world` tool accepts `{op:'guide',ref:'haven',region:'Tower',change:{reserve:2}}`. To recheck a note, include it in `change`. A separate `guideStep` request needs the current top-level tick and revision, the same ref and region, and `change:{reserve:2,note}`. The ordinary operator restrictions still apply. Use `list` for the installed operation catalogue.

## Boundaries

The guide searches region arrivals in order of increasing turn count. Each allowed edge spends one simulated turn. It considers linked crossings, local lessons, one-metre cardinal moves, contacts, requests for help, slides, fitting and ringing as the resident, resident observations, clock starts and waits. It uses a private copy of the public checkpoint with the world turn evaluator. It can read existing regional observations. It never performs a regional write, edits a constitution or assumes a helper will agree.

The search stops after 512 candidate transitions or the remaining world turns. An optional note can add up to 24 replay checks. A limit means the search is incomplete. Other options, including free-coordinate movement, piloting, production, trading or changing the world, may still succeed. A reported route is shortest within the supported choices. A tie can have several solutions.

The guide returns **ready**, **hold** or **arrived**. The reserve applies to the whole proposed route. The step operation checks the current checkpoint, clocks, destination, reserve and recalculated route, then submits only the freshly derived first action through the usual transaction. Each turn invalidates the preceding note for execution. Local checks of a note never grant standing permission. The guide does not create background jobs, commit a sequence or change the save format.

Run `node world/guidance.test.mjs` from a checkout. The browser, Studio, agent and installed CLI suites check their own interfaces and save boundaries. The original Adapt rim measurements and navigation studies remain separate evidence.
