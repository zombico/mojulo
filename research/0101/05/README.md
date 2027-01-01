# 0101 × 05 · The Continuity of Knowledge

[Plan](../../../docs/4.0/0101.md) · [Usage](../../../docs/4.0/CONCEPT-WORLDS.md#keep-a-picture-fixed-or-let-it-follow-a-model) · [Paired evidence](results.json) · [Conflict tests](../../../control/lib/prime-world/projection.test.js)

**Pixel hypothesis.** Two visually identical signals can mean different things. One records the moment chosen by the creator. The other should continue to reflect who holds the watch. Can the saved relationship preserve that distinction across a change of authoring interface?

**3D outcome.** Initially both panels were red for Bea at turn ten. We shortened each watch from six to four turns, counting from dawn. Only the linked panel turned blue. Both directions reproduced the [04 reference images](../04/README.md) exactly. These reference images show the two outcomes after reopening.

| Snapshot · revision 1 | Linked signal · revision 2 |
| --- | --- |
| ![Bea's red panel](../04/bea.png) | ![Ren's blue panel](../04/ren.png) |

All eight exported 960 × 540 opening images matched the expected RGB values and all 45 block definitions were checked per export. The snapshot changed zero pixels. The linked result differed at the same 5,884 panel pixels as in 04. Both pages were rendered in full for verification. This measures preservation of appearance and selective recipe writes. It makes no claim about GPU savings or creator approval.

## Test conditions

Two independent studio homes, each with one scripted author and one scripted successor. One used CLI followed by packed MCP. The other used packed MCP followed by CLI. Each call launched a new process. Both sides had six calls after orientation. The successor had the projection id and requested input change. It recovered the model and sketch refs from the studio. The harness supplied the [source](../03/watch.json), the block and the mapping at creation, and checked the intended answers independently. No LLM chose the mapping or executed the visits.

| Visit | Six calls | Paint writes |
| --- | --- | ---: |
| Create | Create two neutral sketches, preview, apply, export both | 2 |
| Inherit | Inspect, preview one changed value, apply, reopen, export both | 1 |

Across both pairs all 24 calls succeeded. No game world was opened and no resident turns or gas were spent. The simulated starting gas of 24 in the model is independent of the call budget. This test replays the full twelve-turn model for both validation and review. The older harness painted the signal itself. Here the [studio handler](../../../control/lib/prime-world/projection.mjs) calculates the boolean and changes the paint. The driver only supplies the rule and initial inputs.

## Authority and persistence

The SQL record holds the original and current source, units, assumptions, observation step, target refs, expected block fingerprints and colour choices. The existing concept interpreter supplies the actual observation and its dependencies. The application opens a write transaction, rechecks the review digest and source revision, and writes only changed greybox manifests. No general scripting or arbitrary field editing is exposed.

A reverse lookup from a surviving sketch reports the current revision and the revision at which its binding was evaluated. Snapshot and linked records can thus disagree legitimately. A manual change to the bound block prevents refresh. An unrelated edit after preview requires a new review and survives adoption. An unchanged result avoids a sketch write. Deleting a sketch severs the reference even if its name is reused. An injected failure on the second repaint rolled back the first write and source update. Additional tests cover restricted access and unsupported inputs.

This is an explicit studio operation for one boolean, one observation step and one painted panel per sketch. Each sketch may have one active owner. The update replays from the original time origin. There is no elapsed-shift reinterpretation, continuous background watcher, resident turn loop or exported database. No dependency on AI tokens during execution. Fresh-agent discovery remains for 06.

## Replay

Use Node 24, Python 3 with Pillow, Chromium and the [04 installed kit](../04/stage.py). The new kit must be on the same filesystem as its base. Supply an empty visits directory. Both users of each home share the same database. Logs and budgets remain separate.

```sh
d=research/0101/05
python "$d/stage.py" "$KIT_04" "$NEW_KIT" "$VISITS"
python "$d/compare.py" "$VISITS" 1
python "$d/compare.py" "$VISITS" 2
python "$d/compare.py" "$VISITS" --replay | diff "$d/results.json" -
node "$d/replay.mjs" "$VISITS"
```

The last command repeats the recorded handler inputs on fresh databases and checks the digests, all eight exported manifests and four reverse lookups. The reverse lookup and evaluation stamps were added after the live visits and checked in that replay. The installation uses an overlaid 4.0.0-rc.4.1231.9 base. No package was published.
