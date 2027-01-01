# 0101 × 17 · The Inheritance of Play

**The Last Maple · Iron Guard** adds a third encounter to the [first edition](../16/README.md). The new duel starts at the same 1.4 m, with the same health, damage and speeds as Close duel. Select Close duel or Original to replay the previous fights.

Start with Enter. At the gold **Roll now** cue, tap R. When the green ring appears, hold F. A touch player can use Roll and Strike. At 40% practice speed the first cue gives roughly nine tenths of a second to react. Full speed shortens that to about a third of a second. The inherited camera, movement, pause, sound, restart and pace controls remain.

## What changed

The opponent blocks frontal melee using the existing guard rule. A roll earns an opening only if the blade would actually connect. The [rule](../../../control/lib/world/duel/guard.mjs) asks the same contact test about a copy of the player without roll immunity. It respects reach, facing, the blade's contact interval and strikes already spent. A successful evasion interrupts the opponent for 96 simulation updates, with the ordinary hit freeze pausing reaction progress. The HUD reads that progress directly.

The first design left a player who missed the opening stuck in a knockdown. In Iron Guard a nonlethal hit now staggers the player instead. A second attempt can succeed. The guard covers the front, so a player who gets behind the opponent can also land a blow without earning the counter signal. The opening gives an advantage without making one input mandatory.

## Matched trials

One operator with development history used one free orientation and six metered calls. Initial implementation, tuning and separate regression checks cost additional work outside the meter. The [record](visit.json) includes every request, response, timing and decision.

| Input from the same starting position | Close duel | Iron Guard |
| --- | --- | --- |
| Hold strike | Win on frame 53, 21 HP | Loss on 124, three blocks, opponent unharmed |
| Wait | Loss on 124 | Loss on 124 |
| Roll at 0.2 s and hold strike at 0.5 s | Unfinished after 144 frames | Win on 111, 21 HP |
| Roll at 0.2 s and wait | 11 HP after 144 frames | 21 HP, opponent unharmed, opening expired |
| Roll at 0.5 s | 11 HP at 1.1 s | 11 HP at 1.1 s, no counter earned |

The same eight tapes ran in each of calls 1 and 2. Call 3 read a copy of the actual phase 16 HTML, matched its recorded identity and applied a version-specific edit to a new file. Calls 4 and 5 played the new file with desktop and touch controls offline. Call 6 checked that the two results referred to the same build and sealed it.

The [15C view](../15c/README.md) provided 1,366 bytes at opening, with 3,909 bytes of JSON in total including that opening, excluding the HTML. The two rehearsals used the [15B worker](../15b/README.md) with the same ceilings of 12 trials, 24 inputs and six fixed updates per input. Linux wait4 measured 97.9, 100.2 and 70.8 MiB peak RSS for the two rehearsals and revision, respectively. All fit the 160 MiB soft admission budget. The two separate browser jobs used a 1,536 MiB headroom estimate. This does not measure aggregate browser memory, GPU cost, model tokens or Mac frame rate. No model calls are made during play.

## Verification and boundaries

The trace check compares 42 trials and 3,400 updates between the source and emitted controllers, including both inherited modes. The independent phase 16 check still reproduces the original file byte for byte. The [browser checks](browser.py) used Chromium 158 on Linux with software WebGL. Desktop exercised both endings, a clean counter, recovery after a hit, roll timing, movement, lock release, orbit, jump, boundary, pause, restart and both old encounters. Touch emulation verified a roll, a successful counter strike and pause/resume. The desktop check inspects state in a temporary copy. The touch check controls animation callbacks on the untouched export. A separate playthrough using the normal animation clock and keyboard events triggered by the visible cues won with all 21 HP.

The revision supports the exact sealed first edition. An altered input is rejected before editing. The original game did not save campaign progress. We preserve the playable encounters and settings. We have not demonstrated migrating an active mid-fight save or arbitrary games. The [revision code](../../../control/lib/world/duel/inherit.mjs) depends on this page's source layout. The new local rehearsal is available as `guarded` through `mojulo machine run`. No public MCP route changed.

## Repeat

Run `node research/0101/17/check.mjs` on Node 24. It rebuilds the parent, checks its seal, applies the revision and checks the recorded output. Add the delivered HTML path to compare it byte for byte. The following creates a local copy from source.

```sh
node --input-type=module - <<'JS'
import {readFileSync, writeFileSync} from 'node:fs'
import {exportDuel} from './control/lib/world/duel/export.mjs'
import {inheritMaple} from './control/lib/world/duel/inherit.mjs'
const {recipe}=JSON.parse(readFileSync('research/0101/15c/visits.json')).find(v=>v.mode==='focus').saved
const {html}=await exportDuel(recipe)
writeFileSync('The-Last-Maple.html',html,{flag:'wx'})
writeFileSync('The-Last-Maple-Iron-Guard.html',inheritMaple(html).html,{flag:'wx'})
JS
```

To repeat the metered visit, place only The-Last-Maple.html in a fresh directory. Run `python3 research/0101/17/meter.py DIRECTORY` once, then repeat with each of the six non-null request objects from visit.json as a single quoted argument. Linux, Python 3 and Playwright are required for the meter. Set CHROMIUM to your executable when using a local install.
