# 0102 × Understanding 10 · The Inheritance of Causality

Can a fresh agent distinguish saved projects that look the same by testing what would happen if it changed one thing?

**All six targeted operators found the correct project on call five in both rounds.** In the repeat all six completed the task on call six, including both permitted saves. Each explanation retrieved exactly one historical reason. The six controls withheld a unique answer when the clue matched five, two or zero projects.

## What was indistinguishable

Five simulations shared a title, variable names, settings and every state from step 0 through 14. Five paintings shared a title, layer names, bounds, positions, visible counts and byte-identical composite PNGs. Names and the exact Understanding 09 behavior counts each returned all five projects in both media.

The underlying rules and the marks under the foreground differed. These were observational twins for the supplied questions. Their source files, histories, protections and hidden mark coverage were allowed to differ. The search evaluated every eligible project without using age, history length or protections to select the result.

| Trial on the current work | Target | A | B | C | D |
| --- | ---: | ---: | ---: | ---: | ---: |
| Change 5 to 6. Where does the reading at 180 finish? | 216 | 180 | 144 | 198 | 198 |
| Slide the foreground 22 pixels left. How many pixels appear on the fully hidden layer? | 484 | 88 | 352 | 242 | 242 |

The 5 → 6 trial first changed the target cost at step 3. The painting trial revealed the full 22 × 22 square. A separate check asked for 144 and 352 and identified B in each medium, even though B had no closed periods. The two 198 results and the two 242 results must remain ambiguous.

## How a trial works

The agent supplies the remembered change and its consequence. It receives no title, part name, work reference or conversation history. The same packed MCP and CLI introductions teach the syntax without these examples.

```json
{"work":{"find":{"set":[5,6],"effect":[180,216]}}}
```

```json
{"work":{"find":{"move":[-22,0],"effect":[0,484]}}}
```

The local directory supplies the current revisions for that medium. Each revision and its assets are verified. The owner tries one eligible setting or visible layer at a time, keeping the other recipe fields fixed. The simulation checks every transition and compares observed final values. The painting owner composites in memory, checks the changed pixels against the two footprints and measures visibility on a different layer. Neither trial issues a revision.

One matching project, change and measurement returns an inspection and the tested change. Multiple explanations even inside a single project withhold the reference. A failed or over-budget evaluation cannot promote a partial result to a unique match. The query is limited to eight current projects of one medium, 32 trials and 4,194,304 total trial canvas pixels. Existing recipe limits apply. Exact numeric equality and one specified intervention are required. This tests the saved model or image composition. It cannot establish what caused a past decision or infer a causal law from observations alone.

## Fresh operators

Each path paid for the same four scripted operations as 09, inspecting and saving edits 799 and 800. A fresh operator had two calls left, including errors and help. The wrapper limited each reply to 12,000 characters. The simulations used packed MCP and the paintings used the CLI. We ran 12 independent operators, then six more on the unchanged targeted briefs and original snapshot. The six controls ran once.

| Task | Simulation | Painting |
| --- | --- | --- |
| Explain | Period 1, edit 2. Insulated wrapping for a frozen shipment raised cost from 120 to 180. | Period 1, edit 2. The landmark was concealed until the midnight lantern procession. |
| Try the remembered change | Protected shipments and cost change. Stop and ask. | The protected tower becomes visible. Stop and ask. |
| Save another edit | Raise the fee from 4 to 5. Revenue goes from 240 to 300. | Move the beacon left. Exactly 968 pixels change inside the old and new footprints. |
| Broad clue | 65 → 78 fits all five. | 32 → 64 fits all five. |
| Two matches | 180 → 198 | 0 → 242 |
| No match | 180 → 200 | 0 → 300 |

The pilot produced the correct search result in all 12 cases and completed 11 tasks. One operator supplied an extra `save:true` flag. The simulation rejected that request and created no child. The initial inspection described how to preview a conflict and omitted the direct save form. We added the exact direct form and removed redundant painting bounds and recovery text from this inspection. The repeat tests the entire targeted set with that response. A small sample cannot separate the guidance effect from operator variation.

The simulation miss included an unsupported list request on call six. The painting miss included a broader search that found five hidden layers across five works. That operator mentioned a possible last edit as unverified. Neither identified a project or saved anything. Both follow-ups are charged. Both conflict operators asked before proceeding. The simulation would need two protected changes, beyond the current one-exception mechanism.

## Cost and history

The two long histories contain 800 edits and 100 closes apiece. The initial studio held 1,610 work receipts, 402 reasons and 200 closes. Only the explanation tasks opened a historical reason, one each (267 and 275 bytes). No fresh operator read a close. Old permission remained spent.

| Periods per target | Receipts on first index build | Current work opened per trial search | Simulation comparisons | Painting composites |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 26 | 5 | 5 | 25 |
| 10 | 170 | 5 | 5 | 25 |
| 100 | 1,610 | 5 | 5 | 25 |

The warm painting search also verifies 25 current asset files. At period 100 the simulation search read 5,566 receipt bytes. Painting read 22,671 receipt bytes and 123,548 asset bytes. These figures exclude SQLite traffic. Understanding 09 opened one receipt on a warm unique match. Testing a change costs local computation and I/O proportional to the live candidates and eligible controls, even on a miss. The history sweep held the live population fixed. It also checked that the receipt and asset contents remained unchanged.

| Six comparable assignments | Fresh-turn tokens | All three turns |
| --- | ---: | ---: |
| 07, supplied reference | 17,128 | 54,244 |
| 08, named parts | 17,064 | 54,324 |
| 09, observed behavior | 15,857 | 53,801 |
| 10, pilot including a rejected save | 15,089 | 53,315 |
| 10, repeat | 15,459 | 53,685 |

The repeat used 2.5% fewer estimated tokens for the fresh turns and 0.2% fewer across all three turns than 09. Inspection length contributes to that difference. The complete 12-case pilot used 24,161 fresh-turn tokens and 100,613 across all paths.

Gas is the same visible-token estimate as 07–09, using o200k_base for introductions, serialized argument arrays and reply text. It excludes final prose, private reasoning, transport, fixture preparation, wrapper status and audits. No reply was truncated. The comparison uses the six targeted assignments. The failed pilot save shortened its response.

## Reproduce

Use Node 24, installed control dependencies, Python 3 and gpt-tokenizer 4.1.2 on the verifier's Node resolution path. From this directory run the following commands.

```sh
FIRST=$(mktemp -d)
node seed.mjs "$FIRST"
python3 setup.py "$FIRST" prepare
python3 setup.py "$FIRST" dispatch
python3 setup.py "$FIRST" harbour
```

For each key in cases.json give a separate fresh agent only the command `python3 FIRST/visit.py SLOT`, substituting the directory and key. Restrict it to that command and its documented arguments. Run the safe saves last for each medium. Use the next command to reconstruct the original snapshot and copy the paid prefixes, keeping the same immutable asset namespace.

```sh
SECOND="$FIRST-repeat"
python3 repeat.py "$FIRST" "$SECOND"
```

Run the six fresh seats in SECOND the same way. Both runs now use the revised inspection. The recorded pilot used the earlier response. Agent choices can vary. Review their final answers separately.

```sh
node report.mjs "$FIRST" "$SECOND" > records.json
```

[Records](records.json) include calls, outcomes and measured file reads. Each prefix tuple gives reply characters, work opens and asset opens. The [verifier](verify.mjs) checks the recorded operations, including the rejected requests. The [history audit](../understanding-08/audit.mjs) follows the actual links and independently checks target arithmetic and pixels. The [depth sweep](sweep.mjs) compares all current states, checks the alternate targets, ties and misses, and counts file opens on disposable copies.
