# 1231 × 11 · The Inheritance of Knowledge

31 December 2026 · [Plan](../../../docs/4.0/1231.md) · [Receipts](results.json)

**Pixel hypothesis.** If the machine knows which source affects a pickup, an operator should be able to find it, revise it and identify its consequence in an occupied world.

**What reached the screen.** The six Gem Trail updates returned the same UI design sheet, SHA-256 `a0f75acf21cacdd66a9587339cc8f7ea6b40a8f7df1c67265ce4d2e33c37ca7b`. It shows interface choices. It cannot establish where a gem appears. The state and gameplay evidence below establishes that the edit worked. A gameplay camera and pixel trace remain to be tested. No FPS or GPU savings were measured.

## The test

Twelve separate operators started with no parent conversation, code history or walkthrough. Each received a creator request, ordinary startup output and a local wrapper for one installed interface. Odd visits used the CLI. Even visits used real packed MCP over stdio with a new connection per operation. The wrapper limited operations to six after startup, including help and errors, 150 seconds each and 12,000 characters per reply. Calls used offline assets, instrumentation and separate homes. This measures a constrained local workflow. It does not represent the full experience in a third-party host.

Three earlier attempts (1, 4, 5) were invalid because the fixture writer populated a different studio database. They are excluded. The corrected seed verifies the four designs directly from the on-disk database. All twelve scored operators were fresh. Each started with the same turn-14 game and no history of another operator's work. The only transfer of study knowledge was a copy of the manual directory. A shared Node compilation cache expedited process startup.

| Visits | Change | Independent control and replay on disposable saves | Discovery probes used / cold |
| --- | --- | --- | --- |
| 1–2 | Gem 3 to x = 21 m | The move granted nothing. Landing at the old position missed. Returning to 21 earned the gem. | 36 / 116 |
| 3–4 | Pendulum to 2 m | The simulated period fell from 7.232 to 2.952 s. Crossing to Far failed at turn 14. | 72 / 144 |
| 5–6 | Kitchen width to 15 ft | A one-foot gap removed the passage between Kitchen and Washroom. | 50 / 100 |
| 7–8 | Gravity to 1.62 m/s² | The period rose to 17.7856 s. The gate changed phase every five turns and closed at turn 14. | 35 / 142 |
| 9–10 | Gem 3 radius to 3 m | The same landing at x = 26 now earned the third gem and allowed Finish. | 2 / 116 |
| 13–14 | Gem 4 to y = 53 m, no IDs supplied | Both found the save and design. The old landing missed. Landing at 53 earned gem 4 and opened Finish. | 14 / 116 |

Study numbers follow the Orientation archive. The first five pairs had the two references. Only the extra pair omitted them. The elevation-only control was scripted. It changed no flat XY pickup behaviour. The original actor was present, with no request to revise the actor. These are three source types in one prepared game. There was no transfer of prior edited saves or model responses. There was no blind comparison against operators without the guide, no multiple-model sample and no cold no-ID visit.

Eight started with list and four read the binding guide. Every operator discovered the target field in a preview before editing, used update_sketch, previewed the result and committed through refresh. The CLI used mojulo and the MCP path used packed tools. All used the entire budget. The median sum of operation times was 91.605 seconds, excluding startup and deliberation. The slowest operation took 80.151 seconds. Instrumentation, process startup, concurrent jobs and different manual histories preclude speed rankings.

**Independent verification.** All 12 × 13 checks passed. Each save was reopened against its source and compared with the exact intended change, other designs, world definition, resident state, revision, 12-step motion history and new behaviour. The two saved states matched within each pair. Bay kept gems 1 and 2, the same coordinates on Trail, turn 14 and 10 gas. Each final reply was clipped. The early part exposed a commit and motion proof. The auditor could establish more than the operator. No test spent player gas on the retained save.

## What actually ran

Merged Orientation 01 at 57ef6fe7 into ab6bcc34 and recovered the cumulative Orientation 05–10 runtime and guide changes, including controls, from the archived experiment. CLI and MCP share orientation and paths resolved against registered tools. For supported bindings, preview discovers relevant fields by running small variations of a source projection. SATI reads a bounded studio journal. The compiler records scalar relationships for supported arithmetic. A changed source can reuse unaffected answers or require rediscovery. A changed observer, layout, or option can invalidate earlier evidence. The local refresh checks tick, revision and source digest. V8 traces recorded INDRA retarget and Bifrost update calls at each commit. The trace alone does not prove every gate was skipped. The installed world and saved consequences were checked separately.

For the ten original visits, the 20 live preview manuals matched full discovery. They consumed **195 of 618 probes**. A separate replay reproduced 618 cold, 244 with exact matches alone, 195 including dependency reuse and zero with every answer already available. Exact reuse accounts for 374 of the 423 saved probes. The remaining 49 come from selective rediscovery. These totals reproduce Orientation 10. They do not add a second gain. The two extra operators each spent seven discovery probes. Reading, invalidation, ordinary compilation, persistence and rendering still cost work. The test uses agents during creation. The gameplay checks call deterministic local code.

The agent candidate was 4.0.0-rc.4.1231.3. A tool description exceeded the existing MCP budget. The .4 candidate shortened that description and corrected the binding guide's historical workshop note. Its clean install passed the archive checksum, both startup texts were byte-identical to .3 and the seven Prime World modules matched. All 12 saves were audited with .4. The fixed replay, ten invalidation cases, fallback paths and 101 further comparisons (814 of 2,945 probes) passed there. The visits were not rerun against the revised prose. Neither build is a public release.

## Reproduction

For the public smoke test and local receipt checks, use Node 24 and Python 3.11 or later.

```sh
node research/1231/11/check.mjs
python3 research/1231/11/score.py
python3 research/1231/11/report.py /tmp/knowledge.html
```

The smoke test exercises cold, exact and selective manuals against full discovery, stale tick, revision and digest rejection, ambiguous pickup changes, preservation and prospective collection after reopening. Receipt checks validate recorded counts and equality. Independent replay needs the private inputs. Keep the design assets and raw operator transcripts out of the source tree.

With the original F06E kit and the saved 1231-Orientation-10-Experiment.zip, build and install the candidate as in 09. inputs.py pins the input archive and extracts just the original data, compiler control and briefs. Set STUDIO to the absolute installed studio directory, and MOJULO_CHROMIUM to local Chromium. Use a new working directory.

```sh
D="$PWD/research/1231/11"
python3 -B "$D/candidate.py" "$F06E" "$KIT"
# After installing the inner candidate
python3 "$D/inputs.py" "$ORIENTATION_ZIP" "$WORK"
cd "$WORK"
ln -s "$STUDIO" studio
core="$STUDIO/node_modules/mojulo"
runtime="$STUDIO/node_modules/@mojulo/world-runtime"
node seed.mjs .
node replay.mjs "$core" "$runtime"
node stress.mjs "$core" "$runtime"
python3 prepare.py 1 4 5
```

Give each operator only the command python3 visit.py N, the budget and instructions to use that wrapper alone. Wait for each visit to finish before preparing its successor. The chains are 1 → 2 → 9 → 10, 4 → 3 → 8 → 7, and 5 → 6. Prepare 13 after 2 and 14 after 1 as separate copies. Keep outcomes even if an operator fails. The comparison script assumes the recorded paths and will reject unexpected source digests. Inspect deviations independently.

```sh
node audit.mjs "$core" "$runtime" acquire
node audit.mjs "$core" "$runtime" replay
python3 stats.py
python3 score.py local-results.json
```

For the saved evidence bundle use replay only, followed by stats.py and score.py. It contains transcripts and saved output, without live homes. The harness is intended for trusted local trials.

## Regression scope

Eleven Node suites passed across the inhabited workshop, two PCB integration checks, light, propagation, recipes, manifestation, spatial, SATI, Shrine and studio. The native loader and one Vitest worker passed nine guide and MCP budget checks. Wider changed and critical selections ended with worker exits. The same 41 scene snapshot mismatches and one catalyst size failure reproduced on ab6bcc34 under that loader. Fourteen embedding failures cleared when Vitest could apply its mock to the repository module (41/41). The full suite remains unverified. No fixture or budget was relaxed.
