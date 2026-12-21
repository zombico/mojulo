# The caption can arrive before the bird

The current cue check aligns the opening of the paper. Concealment and the independent seat observer concern sightlines, reflection and ink. None reads what a spectator can learn from a public feed. A shared caption can keep its original timing when the catch moves.

| Snapshot | Catch | Public caption | Additional verdict |
| --- | ---: | --- | --- |
| A | 4 | h21 says “A letter home” at 4 | pass |
| B | 6 | c08 says “A letter home” at 4 | hold |
| B | 6 | c08 says “[wind]” at 4 and “A letter home” at 6 | pass |

The two B records differ only in the samples of c08. Retiming those samples removes a two-beat advance disclosure while retaining the caption at the catch. The staff prompt in both, B’s disabled display and the B-only display in A’s snapshot cannot establish public exposure at the relevant performance. The records establish a route for disclosure. They contain no measurements of when spectators understood the scene.

## Proposed rehearsal rule

Reserve the standalone English words **letter** and **home** individually until the catch. Each discloses a detail the show aims to conceal. This is a conservative creative choice. The B comparison supports flagging the full phrase, but cannot establish whether either word alone spoils the scene. Confirm that vocabulary with the director and test ambiguous cues with fresh spectators.

Check every recorded sample strictly before the town’s arrival on active public feeds serving that town or both towns, across all media. A sound description can contain a spoken clue too. Match case-insensitively after Unicode compatibility normalization, treating letters, combining marks, digits and underscores as word characters. “LETTER!” matches and “homeward” does not.

- **hold** if any qualifying sample contains a reserved word, even if another reading is missing.
- **unknown** if no hit settles the decision and a qualifying reading is missing. An unavailable arrival, unreadable inventory, unreadable relevant sample list or invalid beat also prevents clearance.
- **pass** otherwise, including an empty inventory. No samples are inferred between beats. A null reading at or after the catch is irrelevant to this check.

## Integration and checks

Register a decision per town with `read => inspect(town, read)` and require its pass alongside the existing reasons in go. Start a new machine with the expanded program. Arrival is a dependency, so shared timing and local lag both matter. The inventory is read before individual keys, and routing and activation before samples. Removing a feed invalidates the old path before a stale sample key is requested. An in-place sample edit changes the observed scalar even with unchanged IDs. After a definite hit, unvisited feeds cannot affect the verdict until the known hit disappears.

Local checks compared the incremental and full evaluators across the three snapshots and subsequent changes to lag, null readings, activation, order, content, membership and destination. All 13 assessments matched each other and the expected verdicts.

This assumes the declared feed schema and accurate routing. It can flag an innocent use such as “home team” and miss paraphrases, translations, split words, visual symbols or unrecorded speech. A pass says nothing about successful comprehension at the catch. Keep the final legibility and witness checks, and review the actual public mix during rehearsal.
