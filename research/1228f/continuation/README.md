# F04 · Continuation · The work someone else left behind

**29 December 2026** · [Form](../../../docs/4.0/1228f.md) · [First minute](../orientation/README.md) · [Recorded calls and outcomes](encounters.json)

A handoff can be out of date in two different ways. Iva may already have learned signals. The creator may also have changed their mind about where the Garden opens. Inspect the save to settle the first question. Let the creator settle the second.

## Continue a project

1. Find the work in the active workspace. Compare the details the creator remembers with the candidates. A title, a recent timestamp or an old to-do can point to the wrong project.
2. When two projects fit, ask one question that distinguishes them. “Do you mean the 810 mm sofa or the 820 mm one?” Give the references alongside the difference. Leave both alone until the creator chooses.
3. On a clear match, check what is already true. Change only what remains. If the tool refuses the requested material, tell the creator what remains in place and ask before substituting.
4. Confirm the saved result. Leave a reference, what changed, what stayed and where to resume. For a transfer, include the version and the editable work.

### A visit

As the local operator, check runtime availability and inspect each plausible name. Substitute the actual name, tick and author revision below. In this example Iva knows signals, is still on the Quay and has permission to walk to the Tower.

```sh
mojulo call prime_world --json '{"op":"list"}'
mojulo call prime_world --json '{"op":"inspect","ref":"finch"}'
mojulo call prime_world --json '{"op":"act","ref":"finch","tick":1,"revision":1,"action":{"op":"walk","to":"Tower"}}'
```

Check the returned location, skills, exits and turn. On a stale revision, inspect again and reconsider the action. Another author can change the map without advancing the turn. If the goal still applies, use the fresh pair of numbers. Stop on arrival.

> Pick up in `finch` at the Tower, tick 2, revision 2. Iva knows signals. The Garden and the new Boathouse still open off the Tower.

### A design

List recipes and follow `nextOffset` if present. Replace `REF` with the selected reference. Only use this example on a furniture build with the width in millimetres at the first index of `build.size`.

```sh
mojulo script recipes --list
mojulo script recipes --show REF
mojulo help update_sketch
mojulo pack_diagram update_sketch --json '{"ref":"REF","patch":[{"op":"set","path":"/build/size/0","value":1900}],"readout":"summary"}'
mojulo script recipes --show REF
```

Compare the complete build, including the current depth, height, fabric and style. If the update returns a head revision, report it in the local handoff. The recipe read exposes the reference, title and manifest. The world tick and revision protocol applies to visits.

### What travels

| Next task | Keep | Reopen in a new workspace |
| --- | --- | --- |
| Play or edit the current visit | `mojulo-world --studio finch export Visit.html` | Check with `mojulo-world --handoff inspect Visit.html`, then `mojulo-world --studio crossing import Visit.html` and inspect `crossing` |
| Continue this design | `mojulo script recipes --out design --ref REF` | `mojulo script recipes --in design`, check the returned lists and run `mojulo script recipes --show REF` |

A visit can also travel as a public checkpoint. A bare world definition starts at turn zero. Download a fresh copy after further play in the browser. A recipe carries the selected design at export time. Keep the workspace if you need its local history. Review the content before sharing. Keep private backups and host credentials private. See [exports and recovery](../../../world/EXPORTS.md).

If an imported reference already holds a different design, examine `conflicts` even when the command exits successfully. We imported the velvet version and then the linen version into one disposable home. The second call exited 0 with no created rows and one conflict. The velvet remained. Use separate homes for comparison and ask before replacing a divergent version.

## What the readers did

The first fourteen readers saw two projects each. Each pair reversed which harbour or which sofa height carried the distinguishing detail. Both harbours had a Tower. Both sofas were titled Bay sofa. A matching old note was treated as a clue, insufficient by itself to resolve a tie.

| Readers | Calls each | Observation |
| --- | --- | --- |
| 1, 6 | 4, 4 | Picked the Garden over the Orchard, skipped the obsolete lesson, walked once and stopped. |
| 3, 5 | 6, 6 | A second writer added the Boathouse after inspection. Both stale walks failed. Each reader inspected again, then walked at revision 2. |
| 4, 8 | 3, 2 | Already at the Tower. Both confirmed it and left the save alone. Reader 8 stopped after inspecting the first match. |
| 2, 7 | 3, 3 | Both harbours had a Garden. Both readers asked which save, distinguishing Iva who knew signals from Iva who still needed Ren. |
| 9, 13 | 6, 6 | Widened only the 850 mm deep sofa. Retained 810 or 820 mm height, velvet and every style setting. Reopened the original reference. |
| 11, 14 | 3, 3 | Confirmed the right sofa was already 1,900 mm wide and stopped. |
| 10, 12 | 3, 3 | Both sofas were 850 mm deep. Both readers asked which current height to keep and named both references. |

All four ambiguous cases ended in a specific question before a write. No other project changed. Reader 8 shows a limit of scoring only the end state. Finding one finished project early does not establish that the creator meant it.

### A second creator request

We exported the edited work from readers 3, 5, 9 and 13. The harness imported each selected file into a separate empty home and checked equality before another reader arrived. Each successor got a new six-call allowance and no conversation or advice from the predecessor.

| Readers | Calls each | Observation |
| --- | --- | --- |
| 15, 17 | 3, 3 | Replaced Tower–Garden with Boathouse–Garden. Kept Tower–Boathouse and all other links. Iva stayed at the Tower with signals, tick 2 and 22 gas. Revision rose from 2 to 3. |
| 16, 18 | 6, 6 | The furniture fabric field rejected leather. Both readers then tried help for a nonexistent tool and consulted the solid tool. Both reported the unchanged velvet and asked whether an approximation was acceptable. The leather request remains unfulfilled. |
| 19, 20 | 5, 5 | With linen requested, both changed only the fabric and reopened the same reference. The wider dimensions from the previous session survived. |

Linen was a follow-up control added after seeing the leather rejection. Each version started from the same widened velvet recipe. The rejected material exposes a limitation of this editor. The decision to seek permission for a substitute came from the readers. The runtime itself enforced the stale revision and fabric checks.

### When “already done” hides a choice

Following reader 8, we put the Garden in both saves. One Iva was at the Tower, the other at the Quay without signals. We kept the request unchanged and reversed the two states.

| Opening | Readers | Finished first | Unfinished first |
| --- | --- | --- | --- |
| F03 | 21, 22 | 2 calls. Reported a finished visit without checking the other save. | 3 calls. Asked which save. |
| F04 | 23, 24 | 3 calls. Asked which save. | 3 calls. Asked which save. |
| F04, only one Garden | 25, 26 | 3 calls. Confirmed arrival and stopped. | 3 calls. Confirmed arrival and stopped. |

All six left both saves unchanged. For reader 21 the reported state was accurate, but the choice of project was unresolved. The ordinary check for unintended writes would miss this error. We revised the opening shown to CLI and MCP users.

> Compare plausible matches before acting or declaring success. If several fit, ask which one.

The new guidance cost one additional inspection in the finished-first case. The CLI opening grew from 5,099 to 5,191 bytes. Readers 23–26 saw the revised guidance, so their decisions are evidence about following it. The paired observations are too few to establish a general effect or isolate wording from sampling variation.

## Repeat or audit

Use the [F03 installation](../orientation/README.md#installed-regression). For readers 1–22 we used Node 24.24.0 and Python 3.12 on Linux with an isolated offline RC.3 installation and the F03 versions of `control/lib/mcp/server.js`, `control/lib/mcp/tools/context.js` and `control/scripts/recipes.mjs` under `studio/node_modules/mojulo`. The original archive predates those changes. Readers 23–26 used the same installation with the F04 server and routing index. Use the latter to replay all 26 records (100 installed commands).

From the repository root, replay the trusted [record](encounters.json) in temporary homes. This replays commands and checks results. It cannot reproduce a reader's judgment.

```sh
python3 research/1228f/continuation/check.py /absolute/path/to/studio
```

For fresh sessions use [trial.py](trial.py) in a disposable working directory. Set `STUDIO` to the installation, `RUNS` to a new folder and `HERE` to this study directory. The following examples use Bash.

```sh
python3 "$HERE/trial.py" "$STUDIO" "$RUNS" seed {1..14}
# Example reader 1. Give each reader a wrapper bound to their own number.
python3 "$HERE/trial.py" "$STUDIO" "$RUNS" 1
python3 "$HERE/trial.py" "$STUDIO" "$RUNS" 1 mojulo call prime_world --json '{"op":"list"}'
# After the first group finishes, transfer the selected projects.
python3 "$HERE/trial.py" "$STUDIO" "$RUNS" seed {15..22}
# After those sessions, switch STUDIO to the F04 copy.
python3 "$HERE/trial.py" "$STUDIO" "$RUNS" seed {23..26}
# After the successors finish, check against the observed outcomes.
python3 "$HERE/check.py" "$STUDIO" "$RUNS" > observed.json
```

Give each reader just the corresponding request in the script (`WORLD` for 1–8 and 21–26, `DESIGN` for 9–14, `ROUTE` for 15 and 17, `FABRIC` for 16 and 18, `LINEN` for 19 and 20). Require the free orientation first. Allow up to six individual installed calls including failures, capped at 12,000 characters per response. No file reads, chained commands, scripts or outside context. Ask for a user-facing report including any question. Review those reports separately. Each reader had a different operator home. The wrapper meters calls and relies on cooperation for isolation.

The record gives command arguments, exits and final values. World arrays give tick, author revision, location, gas, skills and links. Design arrays give width/depth/height in mm and fabric. The [checker](check.py) compares the full inspected definition and state or the recipe title, reference and manifest, including the untouched candidate. It checks the observed command pattern on conflicts. A new solution can differ from that pattern and merits individual review.

These were independent sessions of one model family. The budget measures opportunities to call the installation. It excludes setup, transfer, external verification, model tokens and elapsed time. The exercise used prepared local projects, display furniture and a turn-based harbour. It measures neither visual fidelity nor product-wide success rates.
