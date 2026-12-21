# Alpha 4I · Town council

Should an answer about light at a market stall also govern the landing? Should it survive a rewritten commission? Bellwater now carries simultaneous requests for trade, celebration, quiet and passage. Sharing answers across the wrong boundary gave confident decisions that contradicted the simulated creator.

[Protocol](protocol.md) · [Replay and questions](results.json) · [Alternate preference runs](sensitivity.json)

## How the study works

The study replays the actual 4H lifecycle with its recorded measurements and 31 world snapshots. It adds a synthetic layer of demands, closures, light placements, fog and preference revisions. Market, Crossing and Landing have five sites apiece. The crossing joins at step 4 and the landing at 9. These are recommendations for accents over archived views. No lighting pass is applied to the 3D world.

- Each site allows some combination of stall amber, festival lanterns, vigil shade and guide glow. The first decision is eligibility. Quiet areas exclude festival light. A missing district feed blocks a decision. A route light in simulated fog is independent of optional accents and prevents shade at that site. This is an artistic scenario, not a real safety evaluation.
- The 4H tower and privacy duties constrain festival light at the keystone and landing. Their status comes from the original engine. The desk records which facts each site actually reads. On a later step it reevaluates eligibility only when a recorded value differs or a site first enters. This includes rechecking alternate paths after an outage. It still scans cached dependencies. A separate cache holds ranking results.
- The original market order expires at step 10. The landing's order changes with the brief at steps 18 and 21. Even though the original mood returns at 21, the machine requires a new answer. The crossing keeps its own history. Revisions are explicitly signaled. The machine cannot discover a silent change in someone's taste.
- The simulated creator has a fixed strict order per district and revision. A question concerns two options that can each still win at a currently disputed site. The scheduler enumerates both possible replies and asks which question settles the most sites in the worse case. It breaks ties by best outcome, then stable order. It asks at most once per step. Answers update a partial order. If several candidates remain possible, the site stays open.
- For an independent ranking check a full rebuild enumerates all 24 orders consistent with replies. Its winners matched the incremental transitive resolver at every step, before and after questions. Both use the same eligibility function, which is tested separately. A wrong answer scope can still produce perfect agreement between implementations.

## Primary replay

Of 400 site observations, 90 had unavailable feeds and 233 involved a choice between eligible accents. The rest had at most one eligible accent. Thirty-seven observations required a route light. Each row below counts all 233 contests, including repeated visits. The numerator counts correct recommendations only.

| Memory and question rule | Replies | Correct | Wrong | Open |
|---|---:|---:|---:|---:|
| Town-wide, by reach | 6 | 97 | 136 | 0 |
| District only, by reach | 14 | 137 | 84 | 12 |
| Scoped, never ask | 0 | 0 | 0 | 233 |
| Scoped, first conflict | 22 | 190 | 0 | 43 |
| Scoped, by reach | 21 | 198 | 0 | 35 |
| Scoped, random question, mean of 100 seeds | 21.59 | 181.10 | 0 | 51.90 |

The scoped policies only commit when a unique winner follows from valid replies. Their zero wrong picks follow from that design under the stated assumptions. The meaningful comparison is how much they resolve. The 21 replies resolved 39 site decisions immediately. Retained comparisons continued to apply on later visits.

The common eligibility pass ran 281 times versus 400 for a per-step rebuild, saving 119 evaluations (29.75%). The reach arm computed 340 ranking results, including after replies. These are operation counts, excluding dependencies scanned, planning, reference work and rendering. They do not imply a time or token speedup.

At step 23 the pier alone gains a quiet exception. Step 24 lifts it. Only that site's eligibility had to be recomputed, and its route light stayed required. An initial version omitted festival light from the pier's permitted options. The locality test exposed that the exception had no effect, so we corrected the fixture and reran all results reported here.

## Limits on asking by reach

At fixed reply caps of 4, 8 and 12, first-conflict scored 33, 98 and 162 correct decisions. Reach scored 33, 105 and 151. Greedy immediate impact can miss a more valuable future comparison. Across 100 additional simulated preference tables with the same timeline, reach won 85 runs, tied two and lost 13. Those runs vary only the orders, not the structure of the town or the reliability of answers. There were no human interviews or live model calls.

## Reproduce

Use Python 3 from this directory. The evaluation uses the standard library and the adjacent Alpha 4H source and records. The viewer generator accepts Bellwater-Keeper.html or Bellwater-Watch.html from the previous studies.

```sh
python test_shared.py
python experiment.py
python sensitivity.py
python viewer.py /absolute/path/to/Bellwater-Keeper.html
```

The scripts regenerate the result files. Open Bellwater-Council.html, answer a question or skip it, and advance. Inspect any marker to see the active gates and dependencies. Earlier edits discard later manual replies. The four simulated modes use archived answers and the creator model. Manual choices stay local. The browser implementation reproduced all 21 reach questions and the resulting choices over all 31 steps in an automated replay.
