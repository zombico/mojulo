# Alpha 4H · The keeper

What can one director safely leave to another? We tested an authored set of duties, a serialized checkpoint, and an independent successor. The handoff worked on four specified continuations. The underlying image tests were much less dependable.

## Design

[Protocol](protocol.md) · [timeline](timeline.json) · [measurements](measurements.json)

A fresh director received the 4B brief and approved Bellwater J images, plus the [contract](interface.md). It wrote seven [duties](concerns.json), its [art direction](direction.md) and [pixel probes](probes.py) before seeing changed states. The timeline is new, while the frames come from 4G's compressed WebP previews. These differ from the original lossless inputs. There is no new geometry or autonomous editing here. Sensor failures remove entire views. The renderer can still display the hidden world to the viewer.

The host supplied the lifecycle semantics. The director picked thresholds, monitored patches, priorities, scope, authority and applicability. The engine retains identity through repeated episodes, and orders review by priority. Missing scoped evidence preserves outstanding episodes but marks their current condition unknown. An automatic release requires fresh readings at or below the release boundary. A manual release additionally needs confirmation bound to the right duty, episode, tick and revision. The recorded replay has no such approvals. Expiration discards an inapplicable duty's episode and witness. A replacement rule invalidates the prior witness. Descriptions of exceptions, reach and parentage remain metadata. Priorities order the queue without deciding between incompatible edits.

## Main replay

In 31 snapshots including baseline there were 61 missing duty observations. The optimistic and hold policies each left all 61 unmarked and showed 43 unsupported clear states. Explicit uncertainty marked all 61 and showed zero unsupported clear states. A missing reading is counted once per applicable duty and step. A clear state can be unsupported even when the world happens to be healthy.

Only three episodes opened on this sequence, all requiring manual confirmation. No treatment automatically released an episode on the main replay. That limitation motivated a **separate exploratory stress test**. The stress script holds one moment at another moment's image, loses all sensors during the fault, checks again, loses sensors during repair, verifies repair and repeats the fault. Across three trials:

| Missing evidence policy | Unsupported automatic releases | Unmarked outages for initially open duties |
|---|---:|---:|
| Treat as healthy | 10 | 24 |
| Hold previous state | 0 | 24 |
| Explicit uncertainty | 0 | 0 |

All five automatic episodes across the three explicit trials cleared on visible recovery and opened with new identities on recurrence. The same event could be released twice by the optimistic policy because it reopened when the fault became visible. See [stress results](stress.json). These are contract tests, not population estimates.

## Handoff

At step 14 three earlier episodes survived while all seven duties were uncertain. The successor received the [checkpoint](checkpoint.json), reference artwork, original brief, rules and probes, and [transition instructions](instructions.md). It had no prior conversation, event history, runtime or future sequence. It matched all four branches of the [forecast test](handoff.json), including the collision at all opening thresholds, for statuses, retained incidents, queue and need for new direction. This demonstrates interpretation of explicit priorities. It cannot show whether those priorities were artistically optimal or uniquely inferable. Independently, resuming the machine from JSON reproduced every subsequent record exactly.

The incoming director [proposed](handoff.md) that the boat should arrive at cold, empty steps. The [amendment](amendment.json) ran separately, questioning the remaining warm increase at the stair during dread. It opened at 18, stayed active through 20 and expired at 21. The original seven duty records were unchanged by the fork. The proposal did not authorize an edit. See [transfer checks](transfer.json).

## Detection limits

The original tower check caught the blocked signal at 13. At 18 the privacy and landing duties expired with relief while the signal episode survived. The director's contrast checks missed several changes that the earlier 4F reviewer cared about. For example at step 1, the blue cloth and bright river produced only 0.030 and 0.007 loss of temporal contrast. The opening thresholds were 0.45 and 0.40. At step 10 the chilled stair retained most of its relative brightening. At step 29 no dedicated weave rule existed. The scenery rule reacts to one RGB code of change, so compression artifacts or neighboring pixels can trigger review. The earlier 4F judgment is a comparison point, not a universal aesthetic standard. No claim of improved wake accuracy follows from this study.

## Reproduce

Use Python with NumPy and Pillow supporting WebP. Work in an empty output directory. The standalone Bellwater-Keeper.html includes every source image needed by the replay. Bellwater-Watch.html from 4G also works. Use an absolute input path separate from the output directory.

```sh
set -e
study=/absolute/path/to/mojulo/docs/world-alpha4h
images=/absolute/path/to/Bellwater-Keeper.html
python "$study/run.py" "$images"
python "$study/test_engine.py"
python "$study/stress.py" "$images"
python "$study/transfer.py" "$images"
python "$study/viewer.py" "$images"
```

Replay reuses the two directors' recorded work. It regenerates results.json, the full three-policy trace. The handoff comparison uses the committed checkpoint. The original provider file was Bellwater-Watch.html with SHA-256 6de703f2871ec9ec50401c0fd0ee4b9ec2bcec579c860fd01cf159f257035894.
