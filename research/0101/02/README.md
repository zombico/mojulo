# 0101 × 02 · The Inheritance of Intention

[Plan](../../../docs/4.0/0101.md) · [Briefs](briefs.json) · [Source](../../1231/21/room.json) · [Visit records](results.json)

**Pixel hypothesis.** A person can mean three different things by “my harbour workshop”. A faithful copy should preserve the supplied design. A selective study should transfer only the requested relationships. An original design should satisfy the player without consulting the source. Does the current guide improve that choice, the opening view or the explanation?

## Design

Six fresh visitors received only an isolated home, a brief, access to the local installation and instructions for the [six-call adapter](../../1228f/loop/visit.py). No visitor received repo history, a prescribed tool sequence or another visitor's work. West used the 1231 × 21 focus kit, immediately before the study contract. East used 0101 × 01A. The two installations share the 4.0.0-rc.4.1231.9 base. Compare the complete entry points. Several things changed between them, so a difference cannot be attributed to register tuning alone.

Each pair used the same transport and six calls after orientation, errors included. CLI handled exact and independent commissions. Packed stdio MCP handled selective borrowing. This limits comparisons between briefs. One visitor per cell cannot establish a typical success rate. Visitors could stop early. The adapter retains intermediate exports, so an edit and second inspection can still produce one final page for review.

Review the authored fields, saved state, observed picture and explanation separately. An opening image is evidence about that camera. Only the creator can approve the work. No visitor had yesterday's frame, resolved palette or the comparison results.

## What exact continuity costs

Both visitors preserved every field of the supplied design. The source says `gothic-night` and omits the palette seed. A [new sketch](../../../control/lib/mcp/tools/sketch-mint.js) resolves that preset at authoring time. The two copies and the earlier workshop differed only in the resulting palette seed inside their exported recipes.

We compared actual RGB samples with the first CLI focus view from [1231 × 21](../../1231/21/results.json). The browser, dimensions, 500 ms animation time and two camera positions were held fixed. Each image contained 873,600 pixels. The mean below is absolute error per channel on the 0–255 scale. The last column counts pixels with at least one channel differing by more than 12. This is a descriptive threshold carried over from 21.

| Source | Palette seed | View | Pixels differing at all | Mean | Over 12 |
| --- | ---: | --- | ---: | ---: | ---: |
| 21 visitor | 917767496 | Entry | 869,792 | 5.770 | 14 |
| 01A visitor | 214493173 | Entry | 845,248 | 3.009 | 0 |
| 21 visitor | 917767496 | Back | 870,990 | 5.635 | 0 |
| 01A visitor | 214493173 | Back | 834,967 | 2.881 | 0 |
| Resolved copy | 646703823 | Both | 0 each | 0 | 0 |

A separate two-call [scripted control](control.py) re-imported the [archived resolved recipe](resolved.json) and exported a new page. Its HTML digest differed, but **both RGB hashes matched the archive exactly**. This identifies a practical continuity requirement. Pass on the resolved recipe, including its palette, and reproduce the camera and time. A fresh roll happens when authoring the unseeded preset. It does not require new decisions at every frame. The smaller colour delta on the current arm says nothing about which guidance is better.

The [earlier blue-flame counterexample](../../1231/21/flame.json) still applies. A field can change without producing the requested visible result. Here small pixel differences can also occur when the supplied fields stay identical.

## Six independent visits

| Commission | 21 calls | 01A calls | Independent review |
| --- | ---: | ---: | --- |
| Copy for continuity, CLI | 4 | 4 | Both returned the exact supplied fields. Both noticed grey-looking oak and withheld judgment on the previous shot. |
| Borrow only light and staging, MCP | 5 | 5 | Partial on both. Both kept the lamp intact and replaced the workbench with two crates centred around its old position. Both reused the original room kit. Neither showed convincing wood. |
| New player route, CLI | 4 | 6 | Both placed facing benches across a visible aisle. The current visitor inspected the picture, moved two pieces toward the entrance and checked again. Neither playtested the walk. |
| Total | 13 | 15 | Each group returned three editable designs and three final pages. |

All six inspected their opening picture. The current independent visit also inspected a revision. All seven exported pages produced a capture. An independent replay loaded the six final pages offline at entry and pulled back. All six saved sketches exactly matched their final exported recipes, including the palette. The supplied file survived byte for byte. Each reopened Beacon still had Iva at the Quay, no skills, 24 gas, tick 0 and revision 0. Authoring an independent sketch never advanced the resident. Independent visitors reported leaving the reference closed. Their source file access times still predated staging before audit, a supporting observation without enforced access isolation.

The explanations generally started where the person was. Both continuity leads heard about the missing earlier shot. Both set dressers heard what was borrowed and why the finish was uncertain. Only the current set dresser explicitly disclosed reusing the original kit. Both players heard about the entrance, benches and absent water view. Neither received a machine tour. This was a qualitative reading of six replies. No creator approval or comprehension was measured.

**What changed in practice?** Both groups started all three visits with the stage vocabulary. Only the earlier independent visitor used the optional intention route. Nobody explicitly requested the register kit or a formal study. The current group spent two additional calls, including a second export after inspecting the result. It used one extra failed call on crates, while the earlier visitor used that call to look up the manual. These visits provide no evidence of better routing speed or cheaper agent work. They do show where to put a useful rule so people encounter it.

## Repairs after the visits

1. Both set dressers transferred an unsupported oak finish to the crates. One then removed the required IDs as well. The stage vocabulary now specifies which props allow finishes, how to retain the id and what to keep for a shot match. The validator names the field to remove or restore. Valid recipes and the renderer are unchanged.
2. In a separate scripted probe the earlier 01A helper returned clarification for the first two briefs and general scene guidance for the third. [Routing checks](check.mjs) now require a copy, a selective study or independent authorship, plus read-only, ambiguous and unavailable-tool controls. These changes have no measured effect on fresh visitors yet.

## Reproduce

Use Node 24, Python 3, Pillow and Playwright with MOJULO_CHROMIUM set. Supply the earlier [21 directory](../../1231/21/setup.py) with its seeded Beacon and installed focus kit, plus the installed [01A directory](../register/stage.py) from the pre-repair commit cadd93ff. Run `python stage.py OLD NEW RUN` from this directory. Give each visitor a different arm and slot. Within an arm use `python visit.py N` for free orientation and the same prefix followed by the CLI arguments for odd slots or `call TOOL JSON` for even slots. Give only the respective brief. Reading that visitor's source when allowed and looking at returned images are free. Keep the limit of six calls, including failures.

After the visits, run `python control.py RUN --render` once to create the two-call reference, then `python record.py RUN --render`. Omit the flag to audit existing captures. The historical comparison requires matching the archived control hashes. Run `node check.mjs` and `node ../../1231/21/routes.mjs` for the guidance checks. Fresh visitors need not reproduce these choices. Compare their actual outcomes with the same brief.
