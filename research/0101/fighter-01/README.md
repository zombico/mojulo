# 0101 × Mojulo Fighter 01 · The Intelligence of Exchange

Carry a playable decision with a fighter. Keep the opponent's reply, the input that loses and the price of guessing wrong. A future author can substitute another opponent or change one move, then replay the opening.

## What the house already knew

June Lee's medium kick in Warrior’s Road II has 260 mm of push. At 800 mm the boxing partner blocks it and jabs. Without June's tuning the jab deals 30. With her tuning it misses. One frame of walking forward before the same jab restores the 30. This is the reference test in study.mjs. June is selectable in the game but excluded from scoring.

The practice room delegates to solveFighter, compileFighter, lawsFor and the existing 60 Hz versus simulation. It sets starting positions once, then feeds both pads into stepVersus. The wall holds a retreating fighter in place under the standard movement rules. No corner bonus was added. The roster goes through readVersusManifest and emitVersusPage. The report uses the native rig and pose renderer. The command list now draws technique descriptions from all traditions.

## Experiment

Three independent authors used the same [orientation](orientation.txt), [desk](desk.mjs), boxing coach and six-call limit. The briefs asked for distance without projectiles, danger when cornered and provoking an error. Authors chose their own traditions, moves, costs and tests. Two independently picked savate.

After the first edition, each author received the other two original opponents, outcomes and advice, with three more calls to revise. The budget counts requests received by the desk, including errors, up to 12 trials per request. One shell quoting failure never reached the desk and was retried. Call budgets were equal. Token consumption and number of individual trials varied. Darya lost 24 trial starts to overlapping bodies and a call to an invalid recovery tune. The room now reports the minimum gap on overlap.

| Author | Original | Revision | All nine requests |
| --- | --- | --- | --- |
| Serein | [Hold distance](a/first.json) | [Interrupt a lunge](a/revised.json) | [Visits](a/visits.json) |
| Darya Breakwater | [Rise from guard](b/first.json) | [Rush from guard](b/revised.json) | [Visits](b/visits.json) |
| Vesper | [Invite a cross](c/first.json) | [Catch the planted reply](c/revised.json) | [Visits](c/visits.json) |

## Same inputs, two editions

An opening passes if damage dealt minus damage taken is positive and exceeds the paired control. All three original openings passed against the coach in both editions. Every cell below gives the test and control as signed net damage. Both fighters use the indicated edition. Replacing just the author and keeping the old opponents produced the same numbers.

| Opening and opponent | First | Revised |
| --- | ---: | ---: |
| Serein heavy vs Darya | −102 / −102 | −102 / −102 |
| Serein heavy vs Vesper | +85 / −72 | +85 / −72 |
| Darya at wall vs Serein | 0 / 0 | +98 / −45 |
| Darya at wall vs Vesper | 0 / 0 | +98 / −60 |
| Vesper vs planted Serein | −54 / −54 | +90 / −54 |
| Vesper vs planted Darya | −102 / −102 | −102 / −102 |

**One of six became four of six.** Darya replaced a rising attack with a short rush and cut damage from 128 to 98. On a block the opponent gets 24 frames of advantage. Vesper added 40 mm of push and started the heavy one frame sooner. A miss costs three extra recovery frames. Giving Serein three frames to step in still defeats that bait.

**A new choice belongs in its own test.** Serein's original heavy still loses to Darya. Substituting light on the first build also loses 102. The revised three-frame light deals 21 on counter and takes zero. Against Vesper it takes 60 while heavy deals 85. The light trades away base damage and recovery. Keeping both options covers a fifth pairing in this sample. Vesper's bait against Darya still fails. The scripts do not establish that a human can see the cue soon enough to react.

## Separate match record

| Fighter | First wins / 32 | Revised wins / 32 |
| --- | ---: | ---: |
| Serein | 12 | 15 |
| Darya Breakwater | 21 | 25 |
| Vesper | 15 | 8 |

Each pair played a single 60-second round at each of eight seeds in both seat orders per edition. The regular CPU controlled both fighters. All 96 recorded pad streams reproduced the full terminal simulation state. Darya already won 21 rounds when both signature tests failed. Vesper improved her bait while losing more rounds. These are behavioral checks with a generic policy. Human balance, player preference and adoption of the scripted tactic by the CPU remain open.

## Reuse

Ask forward_context to design a fighting game. Read get_game_vocab with id fighter-exchange and pass the card's example to run_experiment_sweep. The optional opponent replaces the coach. Keep the returned roster with the inputs. The sweep is read-only. Use the native versus page builder for an offline match.

Run from the repository root with Node 24. BOARD_CONTROL can point to a matching control package. The test directory defaults to /tmp/road-report.

```sh
d=research/0101/fighter-01
node "$d/study.mjs"
node "$d/study.mjs" "$d" /tmp/road-report revised
node "$d/check.mjs"
node "$d/review.mjs"
python3 "$d/transport.py" /path/to/mojulo
```

Open Exchange-Lab.html to compare, and revised.html for Versus, Versus CPU, Training or CPU vs CPU. These are native 2D practice figures. No custom character meshes or arenas were commissioned. The viewer checks all final hashes against fresh headless runs. The run files keep original scripts, concurrent revisions, revised scripts against both editions and the original roster using the new inputs. To repeat authoring, give each author a fresh working directory below a copy of the desk with its module paths intact. After call six, supply the corresponding feedback and put the generated opponents file at opponents.json in that directory.

The browser check exercised all 52 combinations, sampled intermediate frames, played at quarter speed and started a CPU fight. The CLI and packed MCP read-only tests agreed on the wall and open-floor hashes. This source checkout lacked the native SQLite and scheduler packages. The isolated transport test rejected access to those services. Registration and telemetry writes were unavailable. No database persistence was tested.
