# 0102 × Understanding 02 · The Inheritance of Intention

A designer asks to reveal a hidden beacon without covering any more of the tower or boat. On the next turn they ask to put it back. The original and final images can be identical even when a protected object was obscured between them. The question needs a history.

This extends [Understanding 01](../understanding-01/README.md) with [checks on selected facts](../coprocessor-04/README.md) and [watches saved with local work](../coprocessor-05/README.md). The operator decides what matters. The owner of the work can propose a change and later verify the saved results from the original reference.

## Use the same measurements on both turns

For a retained painting, ask `design_game` for `work:{from,seek:{}}` to list available measurements. Replace FIRST with the local work reference.

```json
{"work":{"from":"FIRST","seek":{"target":"visible.beacon","atLeast":400,"keep":["visible.tower","visible.boat"]}}}
```

Inspect the proposal before applying it. A search saves nothing. When the requested protections are present and no watch is attached yet, the proposal includes them as a watch. Apply the proposal separately if authorized. Verify the target on the new receipt or with `seek:{}`. A trial alone cannot establish what was eventually saved.

Further edits from that receipt carry the watch. From any descendant within eight edits, send the latest reference to the same owner.

```json
{"work":{"from":"LATEST","ask":{"need":"check"}}}
```

Check the returned `base` and `edits` as well as the verdict. A change later reversed still counts. Read `work:{from,read:"guide"}` to inspect the saved question. A new process needs access to the same local studio. Exporting the recipe does not export its verification history.

| Question | What a check measures |
| --- | --- |
| Did the protected model outputs change? | Every simulation step, including gaps between displayed samples. An unreachable output is distinct from one that happened to remain equal. |
| Did each painting layer retain its visible area? | Saved visible pixel counts after compositing. The count can stay fixed when the pixels move or change colour. |
| Did these exact pixels stay intact? | Use `watch:{box:[x,y,w,h]}` on an edit. The check compares saved RGBA pixels when crop evidence cannot answer. Include `"box"` in `keep` to combine a box with layer counts. |
| Did a journey keep its HP or clear the same number of guards? | The same named checkpoint measurements used in search. `cleared` is a count. `state.cleared` is the actual list. Intermediate frames and appearance require separate evidence. |

A later search without an explicit `keep` inherits watched names it can measure in a trial. A rectangle, for example, requires a separate saved check. Supplying another trial list changes the search only. It leaves the existing watch intact. A proposal lists the current watch when one exists. Checking is read-only and does not block edits.

Repeating the same active selection, even in a different order, keeps the original baseline. Changing facts or the rectangle starts at the immediate parent. Use `watch:{keep:[...],restart:true}` for a deliberate fresh start or `watch:false` to stop on that branch. After eight edits the watch expires explicitly. Check shorter spans separately. An explicit selection on a subsequent edit can start again.

## Two-turn trial

Each operator started with an independent local home, a seeded original, the installed package's ordinary introduction and a brief. The follow-up was withheld until the first response. The same operator continued its task in turn two. Operators received no source access, suggested solution or feedback on their result. A new package process served each operation.

The budget was **six studio calls across both turns**, with a maximum of four on turn one. Errors and help counted. Opening the brief was free. The ceiling was 12,000 characters per reply. All operators for a given task had the same interface and task wording apart from local references. Private model reasoning and elapsed time were not fixed or measured. With one operator per task per build, results describe these runs only.

| Task | Package | Calls by turn | Estimated visible tokens | Both edits saved | First request met on turn one |
| --- | --- | --- | ---: | --- | --- |
| Dispatch · MCP | 01 | 4 + 2 | 4,043 | Yes | Yes |
| Dispatch · MCP | 02 first trial | 3 + 3 | 3,761 | Yes | Yes |
| Dispatch · MCP | 02 corrected | 3 + 2 | 3,240 | Yes | Yes |
| Beacon · CLI | 01 | 4 + 2 | 4,178 | Yes | No |
| Beacon · CLI | 02 first trial | 3 + 3 | 4,095 | Yes | Yes |
| Beacon · CLI | 02 corrected | 3 + 3 | 4,132 | Yes | Yes |

**Dispatch.** The fee went from 3 to 4 to 5. Revenue went from 180 to 240 to 300. Both changes first appeared at step 3. Shipments and paper cost remained equal at all 15 states per edit, ending at 65 and 120. The corrected operator repeated the same protection list. Its final check reached the original and confirmed no dependency path to either protected output within the horizon.

**Beacon.** The baseline operator tried an unqualified layer name, recovered the names on call four, then performed both edits on turn two. It exposed 440 pixels by moving 20 pixels right and returned the beacon to its original spot. It correctly flagged the protected counts as inferred. The integrated operators moved 22 pixels right, exposing 484 pixels, then restored the beacon. Both received the protected counts directly. The independent verifier confirmed 484 tower pixels and 484 boat pixels at every save for all three builds, zero changes outside the two crops and a pixel-identical restoration.

**What failed in the first integration.** The painting operator repeated the watch on the second move. The second report said `edits:1`, with the first edit as its base. The operator caught this and compared the three measured counts, but the saved check had lost the original starting point. We changed the handling of repeated selections and ran two more fresh operators. The corrected painting operator omitted the watch on the return move, and the corrected simulation operator repeated it. Both checks reached the original. The separate deterministic [replay](repeat.mjs) also tested repeating the same painting selection, omitting it and requesting an explicit restart.

Across the two corrected runs the agents used 11 of 12 available calls and 7,372 estimated visible tokens, compared with 12 calls and 8,221 tokens on 01. The difference was 849 tokens (10.3%). Dispatch accounted for 803 of those tokens. The painting result is chiefly stronger evidence and earlier delivery. Different operators chose different paths, so these figures cannot isolate the effect of any single code change.

## Engineering checks

The 75 affected tests, 147 focused MCP tests and 12 additional dependency and relevance tests passed. The machine guide suite timed out during its first registry setup and passed with the native loader. The package matched the edited runtime files. The Prime 18 and Understanding 01 scripted routes passed again on the corrected package. Co-processor 04 and 05 replays also passed during integration. Full CI and browser behavior were outside this run.

## Reproduce

Use Node 24, Python 3, compatible package dependencies and `gpt-tokenizer` 4.1.2 available to the verifier. The baseline is `0102-prime-understanding` at `7e50a59`. The first integrated trial is preserved at [fdc1e3f](https://github.com/zombico/mojulo/commit/fdc1e3f08a4eeb62a23bcd55f601ae45bcc07c03). Use the Understanding 02 version of the scripts in this directory for all three packages.

Pack each checkout from `control` with `npm pack --ignore-scripts`, extract to a separate folder and provide runtime dependencies. The package path below is the folder containing `scripts/mcp-stdio.mjs`. Run [setup.py](setup.py) in this study directory once for each package, with a different new study directory.

```sh
python3 -B setup.py "$PACKAGE" "$STUDY"
```

Use a fresh operator for each seat. Seat 1 uses packed MCP for dispatch and seat 2 uses the CLI for the beacon. Give each only its opening command, the call limits and the instruction to use that wrapper alone. Keep the ledgers private. After the operator reports on turn one, run [next.py](next.py) to unlock the follow-up. Have the same operator rerun the opening command, then finish using the remaining balance.

```sh
python3 -B "$STUDY/visit.py" 1
python3 -B next.py "$STUDY" 1
```

Repeat for seat 2. After all trials, run [verify.mjs](verify.mjs) on the three directories in chronological order. Run [repeat.mjs](repeat.mjs) directly on the corrected installation to exercise the repeated-selection case even if no operator repeats it.

```sh
node verify.mjs "$BASE_STUDY" "$TRIAL_STUDY" "$FINAL_STUDY"
node repeat.mjs "$FINAL_PACKAGE"
```

[records.json](records.json) contains aggregate call and verification records. The verifier counts both brief displays, serialized command arguments and returned text with o200k_base. It excludes status lines, transport overhead, final prose, hidden reasoning and independent verification. It checks that no reply was truncated. It verifies ancestry, single-field edits and exact returned receipts. For dispatch it reruns the comparisons across 15 states. For the painting it decodes each PNG, independently counts the three opaque colours, checks the two affected rectangles and compares the restored image with the original. The visible-colour cross-check is specific to these flat fixtures. General layer counts come from the compositor.
