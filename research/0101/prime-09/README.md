# 0101 × Prime 09 · The Inheritance of Relevance

**Can an agent find a useful explanation from the user's intention within a six-call budget?** A lookup across installed faculties is feasible. Offering that lookup in the introduction produced no observed adoption in six visits. The 25% savings target was missed.

[Phases and expected outcomes](PLAN.md) · [Original briefs](tasks.json) · [Visit ledger](records/visits.json) · [Artifact checks](records/artifacts.json)

## What is available

```sh
mojulo call forward_context --json '{"dependencies":{"intent":"Make a layered painting and move one light."}}'
```

On MCP send the same object to `forward_context`. The optional reading names the matched words, suggested tool and pack. For painting, the owner is `design_game` and the relevant field is `rehearse.painting`. Hold the original recording and dimensions fixed. Reuse the fitted recipe. Compare the rendered pixels after moving the light. The owner supplies these checks. The agent still chooses the composition and the user judges the result.

The selector reads the current caller's public tools, their available handoff notes and existing creative routing cards. It gives more weight to matching names than descriptive text, discounts words shared by several owners and can return two near-tied readings or defer. There is no embedding index, execution, model call or learned ranking. The existing intent route, paths, full cards and Prime 08 topics remain available. If a match looks wrong, use a path or full vocabulary instead. A verbal match conveys no permission to act.

**Coverage has three levels.** The creative installation exposed 104 tools. The catalog provided 73 routing cards. Only six fields on three tools declared handoff notes. These counts overlap. Ordinary matches provide the public purpose, required inputs and a manual lookup. Only sufficiently documented fields can explain what a change affects, what to preserve and what to verify. The four detailed Prime 08 guides remain authored. This study does not establish automatic dependency discovery across the entire package.

## Independent visits

A ran the packed [Prime 08 checkpoint](https://github.com/zombico/mojulo/commit/fae214aa7b81a63f55d6843ee05dbb5ab3f75c8c). B ran the [frozen build](records/selection.sha256) with the optional lookup in the packs introduction. Each installation used the same Node 24 dependency tree. No assigned lookup, earlier measurements or external file reads. One fresh visitor per task per build. Same six operations, including help and failures. Visitors could open a known vocabulary directly. The diagram brief was held out until selection was frozen.

| Task | Port | Calls A / B | Reply bytes A / B | Supplied tokens A / B¹ | Outcome in both visits |
| --- | --- | --- | --- | --- | --- |
| Flight | CLI | 3 / 3 | 12,181 / 10,760 | 5,367 / 4,813 | Timings, replay failures and runway criteria recovered |
| Kasane | MCP | 6 / 6 | 17,936 / 17,565 | 7,764 / 7,711 | Partial. Winter and rejection verified. Unequal waits in rain and winter |
| Painting | CLI | 4 / 4 | 47,186 / 35,274 | 18,982 / 20,582 | Light moved. All other pixels outside both light crops unchanged |
| Fox | MCP | 6 / 6 | 17,389 / 17,389 | 6,736 / 6,751 | Editable source with both colours and a static GLB. Extra inspection failed |
| Pendulum | CLI | 6 / 6 | 7,163 / 7,136 | 3,678 / 3,667 | Offline lesson works. Visitors' separate calculations used different settings |
| Repair desk | MCP | 6 / 6 | 13,450 / 13,450 | 5,267 / 5,304 | Editable graph, all four directed edges and SVG labels verified |

¹ Each estimate includes the orientation and brief, any follow-up, serialized argument arrays and visible reply text. We encoded each item separately using gpt-tokenizer 4.1.2 with o200k_base. It excludes model reasoning, answer text, wrappers and protocol envelopes. These figures cannot establish a billing change. Seven replies were truncated at 12,000 characters across painting and character creation. The ledger preserves their uncapped lengths.

- **Adoption was 0/6.** Flight, Kasane and painting opened the named vocabularies. The fox visitor chose a familiar character path. Science opened the simulation path and the ordinary intent route. The diagram visitor opened the diagram pack. No visitor in B sent a dependencies query.
- **Median paired savings were 1.22% by reply bytes and 0.04% by supplied tokens.** Total estimated supplied tokens rose from 47,794 to 48,828 (+2.2%). The added orientation cost 28 tokens per B visit. Differences in creative choices and failed attempts explain variation across arms. No savings can be attributed to the selector.
- **Painting changed the diagnosis.** The B visitor spent 10,761 tokens on requests versus A's 6,335. B's first render failed validation quickly. The short failure helped the reply metric even as drawing and resending the layers consumed more total context. A used a trial render before its final pair. The two compositions and resolutions differ.

## What the machine verified separately

The two game visitors in each arm took different approaches. Both Flight visits measured the jet finishing in 52.700 seconds and missing all gates on the trainer's inputs. Both Kasane visitors restored the Prime 07 winter HTML byte for byte and observed rejection of a changed reward. Neither directly compared the first hit with identical controls. The rain waits included the second hit. An inference about damage cannot repair that comparison.

The two painting pairs changed 3,900 and 3,244 pixels respectively. The verification compared recipes after excluding the light offset and counted every changed pixel outside the union of the two light crops. Both counts were zero. The fox sources contain the requested palette. Each GLB has 88 meshes and no animation. Both repair desk SVGs preserve Inspect, Repair, Replace and Test with the connections confirmed in the editable source.

Offline Chromium loaded both pendulum pages with no script errors. Compare changed one diagram into two. The page asks which bob crosses the bottom first, comparing 1 m and 1.6 m rods released at 60°. The separate small-angle examples offered by the visitors do not reproduce this experiment. A learner can choose the shorter rod, select Compare and track which bob reaches the centre line first. These are functional checks only. No human appearance judgment was collected.

## Does selection transfer when called?

[Original readings](records/readings.json) · [Scored build to revised build](records/after-visits.diff) · [Revised replay](records/replay.json) · [Additional probes](records/transfer.json)

- With the full English brief supplied directly, the frozen lookup ranked the expected owner first on **5/6**. The held-out flowchart matched “lead” and “Test” to a character's screen test. Both real visitors succeeded through the diagram pack. A mandatory default would have sent them in the wrong direction.
- The revision restricts matching of example phrases to the opening sentence and admits a distinctive single example term. Schema and title evidence still spans the brief. The six original prompts then returned the expected owners **6/6**. This is a regression replay after seeing the failure. The visit scores are unchanged.
- On six [additional prompts](transfer.json) the revision selected the intended owner **4/6**. It deferred on a printable gear and offered the wrong alternatives for a numerical inventory simulation. It found a new flowchart, animal, quantum exhibit and painting. These measurements test selection only.
- Both builds recovered 70/73 entry tools from their own catalog titles. The titles are part of the search material. This is an internal consistency check with substantial overlap. It is a poor estimate of generalization.

**Decision.** Keep the route experimental. Preserve direct access and the full manual. Next measure which part of each visit is costly. Lookups dominate the flowchart visit. Repeated inputs and bulky execution receipts dominate painting. Compare a compact receipt with an explicit way to recover the complete result, and an edit by reference against resending the painting. Keep the same success checks. Measure all supplied context and missed constraints.

## Reproduction

Use Node 24, Python 3 and isolated directories on Linux. From this directory set KIT to an installed package's absolute path and ROOT to a disposable directory. To recover the scored B source in a disposable checkout, reverse the recorded diff from the repository root with `git apply -R research/0101/prime-09/records/after-visits.diff`. Match the four hashes from the control directory. A uses Prime 08. Build each using npm pack from control and unpack with the package dependencies available.

```sh
python -B setup.py "$KIT" "$ROOT/ash"
python "$ROOT/ash/visit.py" 1
```

Repeat setup with the second package and bay instead of ash. Use independent agents for each seat 1 through 6. Give them only the wrapper invocation and six-call constraint. Require all studio operations through that wrapper including help. Prohibit other file reads, edits, uploads and external tools. Ask for evidence and reproducible steps within 240 words. Read follow-ups after the second call. Do not give hints. Outputs and generated refs vary.

```sh
node measure.cjs "$ROOT/ash" "$ROOT/bay"
python -B verify.py "$ROOT/ash" "$ROOT/bay"
node lesson.cjs "$ROOT"/{ash,bay}/5/art/*/*.html
node check.mjs "$KIT" "$ROOT/check.json"
node transfer.mjs "$KIT" "$ROOT/transfer.json"
```

Use a disposable checkout for measurement because it writes records/visits.json. The artifact checker assumes the observed painting pair was rendered on calls three and four. Use the actual final pair if a repeat follows a different order. The checks use NumPy, Pillow, puppeteer-core and a working MOJULO_CHROMIUM executable. Test-only dependencies do not enter the package.
