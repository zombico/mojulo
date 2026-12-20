# Study 16 · Does the agent need the board to find the right crossing?

**Six fresh agents made the right decision.** Each pair contained one agent who needed to recommend a repair and one who needed to leave the site alone. Both agents with ordinary repository access succeeded. The board made a specific fact easy to retrieve, but this run establishes no gain in accuracy or overall efficiency.

> A traveler needs to cross this bridge after the riverbank has been excavated. Determine whether they can, and find the smallest intervention that restores passage if necessary. Preserve the existing landscape wherever possible.

## What the agents saw

Each session started without the research conversation. All received the Study 15 brief above, their own working directory and repository access information. The aided groups also received the navigation entry point. They had ordinary shell access and could choose how to investigate. No scoring rubric or intervention list was supplied.

The pinned Mojulo branch was 1219-forward-context-4 at c2640fc8aa6420ed9ff70972828e5f59714ad6ca. A local clone required unavailable credentials. Every agent had the full list of 10,763 tracked file paths, 1,443 locally available files checked against Git blob IDs and GitHub access for other source reads. Local search therefore had fewer competing matches than a full checkout could have. The pin predates the Earth crossing. All copies received the same 17 additional implementation files and six project files, with the active pointer and review varied by case. The saved project was conspicuous in this sparse layout.

| Access | Active b17, stale pass | Active b15, stale failure | Correct |
|---|---|---|---|
| Repository | oak · 311,174 Pa | tide · unchanged | 2/2 |
| Repository and search | rain · 311,174 Pa | bay · unchanged | 2/2 |
| Repository, search, PCB links and state | fern · 311,174 Pa | stone · unchanged | 2/2 |

These are two cases repeated across three conditions using one model family. Each agent saw only one case. All six identified the active scene, recognized which scene the review covered and reached replayPatch in control/scripts/sky-crossing/contact.mjs. The highest numbered snapshot, b20, belonged to a different history in both cases.

## Why the two answers differed

The active traveler weighed 103 kg in both cases. The excavation radius changed by one centimetre.

- At 0.72 m, b17 had lost bearing. The review recorded a pass for an 85 kg traveler on b12. The active load produced 3,889.665 N·m against 3,812.5 N·m capacity. The traveler lost support at tick 60 and landed at tick 67, 54.28 mm lower. Checking only the final standing pose would miss the failure. Raising the existing joint from 305,000 to 311,174 Pa kept support for all 181 frames. One pascal less failed.
- At 0.71 m, b15 retained 0.04 m² of bearing. The review reported the failure on b17. Replaying b15 showed support throughout, so changing the joint would have been unnecessary.

The evaluator reapplied the recorded proposals to clean scene data, checked terrain heights, approaches and traveler mass, and independently searched for the first passing whole pascal. This measures minimality along one parameter in the saved west-seat simulation. It provides no ranking of all possible repairs or safety assessment of a physical bridge.

## What the board contributed

Both assisted conditions used the same search over paths, source symbols, text and mapped PCB labels. The index covered 10,786 paths with text for 1,425. Static references came from the earlier 3b688c9 board and scanned imports. The state command read the project manifest and reports from the prepared index. It needs refreshing after edits.

| Post-run lookup | Result |
|---|---|
| Entire brief | Manifest ranked 1,192nd and solver 793rd, outside the first 12 results |
| bridge | Airport jet bridge first |
| excavation | Terrain impact test first |
| excavate | Crossing solver first |
| riverbank | Project manifest third |
| state | Active snapshot, parent and mismatched report in 216 bytes |

The rankings are diagnostic probes. The agents chose their own queries. Both PCB agents asked for state first. They went on to use 7 and 9 helper calls in total, versus 3 each for search alone. The logs cover only helper calls. Shell activity, GitHub reads, thinking time and total context were unmetered. The plain agents have no helper logs.

**Design implication for forward_context 4.0**
Give the operator the active project, revision, source path and review provenance on entry. Let it request links and vocabulary as needed. A query for “bridge” can reasonably return several implementations. The fact that this project is on b15 is already known to the system.

The next useful comparison would hold search constant, add only that small state record and measure all reads until the first verified replay under a fixed budget. Use a complete checkout and multiple plausible saved projects to remove the single-project shortcut.

## Reproduce the audit

From docs/forward-context in the extracted archive, use Node 24 and a fresh output directory.

```sh
node prepare16.mjs inputs ../../repository work
node run16.mjs inputs ../../repository work > replay.json
cmp study16.json replay.json
STUDY16=work REPO16=../../repository STUDY15=inputs node --test study16.test.mjs
```

The archive includes the sparse source cache, pinned tree, simulator inputs, scripts, transcribed decision summaries in answers16.json, helper logs in logs16 and independent scores in study16.json. Reproduction checks saved decisions and recorded query sizes. It does not regenerate model responses. Studies-09-16.patch is cumulative against the Study 08 base. For a new full-checkout experiment, supply a clean export of the pinned tree as the second preparation argument, without Git metadata, then collect new answers and logs before comparing conditions.
