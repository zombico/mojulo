# Study 03 · How much can a constrained controller accomplish?

The simulator has two separate courses. One tests discovery in a frozen dependency graph. The other tests recovery in a changing world. Finding a tool does not execute it. Both drivers are plain functions in drivers.mjs. They receive a brief and a metered callback. The host retains the answer key, ground truth, budgets and scores. This is a programming boundary for trusted code, not process isolation.

## Reproduce

Use Node 24.24.0, the original [PCB snapshot instructions](https://github.com/zombico/mojulo/tree/c958d4738ac6347f26221d1b22204abf8c8737c0/docs/cosmos-composition/pcb) and the unmodified [Mandala.html](https://github.com/zombico/mojulo/blob/fc991e028cd77e44eb8d228dbf2994006895d4b4/docs/cosmos-composition/mandala/Mandala.html). From this directory run

```sh
export PCB=/path/to/Mojulo-PCB.html
world=/path/to/Mandala.html
node --test *.test.mjs
node probe.mjs "$world"
node run.mjs "$world" --record trial.json > result.json
diff -u study03.json result.json
node run.mjs "$world" --replay trial.json
node shortlist.mjs trial.json
```

Recording requires a new filename. Replay repeats both courses from scratch and compares the complete transcript including ordered requests, reply digests, scores and final simulation state digests. The archived summary stores the expected transcript digest. Fixtures stay external. Bytes count compact UTF-8 JSON replies delivered to the driver, excluding prompts, actions and host computation. The host reserves a full reply before executing each action. The two ceilings can therefore allow different numbers of turns.

## Course A · Find the entry

M0 independently traverses card entries and imports with the same exclusions as Study 02. All 70 cards with declared entry tools reach their registration file in one hop. Each can reach the same 3,966 destinations, excluding the start. The minimum count equals the union. The longest shortest path takes nine hops. Reachability alone cannot discriminate between these starts.

M1 asks locate with the brief, pages until the first routing card and inspects it. It gets six calls and 3,600 reply bytes at most. Exact card and declared tool are scored separately. The 70 titles measure retrieval of indexed text. The 12 requests are hand-written diagnostic examples using one expected tool each. Other tools may be reasonable. These are neither blind prompts nor production usage statistics.

| Visible titles | Reply ceiling | Inspect reply | Right tool from title | Right tool from request | Title bytes | Request bytes |
|---|---:|---|---:|---:|---:|---:|
| Yes | 1,200 | Full | 70/70 | 5/12 | 105,480 | 15,813 |
| Yes | 384 | Full | 65/70 | 5/12 | 46,207 | 7,820 |
| Yes | 384 | Tool only | 70/70 | 5/12 | 26,681 | 4,603 |
| No | 1,200 | Full | 42/70 | 2/12 | 110,749 | 19,338 |

The compact host projects the selected card to its entry tool before delivery. It saves 74.7% of title reply bytes against the 1,200-byte baseline. The driver still routes the rain request to an object importer. Masking removes titles from the board while retaining card keys and paths. See study03.json for all six settings.

The examiner checked the original 1,200-byte first pages after scoring. The expected tool appeared among the first three routing cards for 9/12 requests and anywhere on the page for 10/12. That is an upper bound for a chooser with access to those candidate tools. The driver only chose 5 correctly. Next compare reranking a short list with expanding the vocabulary on new prompts.

## Course B · Keep the target dry

M0 tries every allowed anchor on two rows of the pinned mill, undoing each accepted move and checking state restoration. Each of 18 targets gets five candidate anchors within two metres horizontally. All candidates would cover the target if legal. Fifteen targets have at least one legal choice. Three have none within the offered choices.

M1 receives the target and possible placements, with no terrain or legality map. It tries the nearest first, then the next on rejection. A fresh world starts each episode. Only the host can set rain and advance five ticks (0.25 s). The 128-byte reply ceiling and 640-byte total bound action feedback. Every rejected move must leave the full state untouched. An accepted move may only change the pavilion before time advances.

| Attempts allowed | Feasible targets kept dry | Moves issued | Rejections |
|---:|---:|---:|---:|
| 1 | 7/15 | 18 | 11 |
| 3 | 11/15 | 38 | 27 |
| 5 | 15/15 | 50 | 35 |

The examiner samples cover, rain and exposure memory at the target and requires a separate point in the rain to get wet. It checks the result against M0. Dry here means protected from direct rain with zero exposure memory. Runoff depth is a separate quantity. The policy enumerates a small finite set and uses acceptance feedback to stop. It does not learn terrain or reason about water. The 54 episodes reuse 18 targets, and the 492 navigation trials reuse 82 briefs. No visual rendering, independent model or end-to-end language-to-action result is claimed.
