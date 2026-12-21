# First Light · A Spark Across Bellwater

One fresh agent received only [the commission](brief.md), [the directory](directory.json) and the original Bellwater still. It chose the crossing, order, visual hierarchy, fallback preferences and palette. The five-beat duration, start step, one-revision lifetime and legal preference interface were supplied. The evaluator defined [acceptance conditions](contract.md) separately before reading the submission.

## The difference between composition and authority

The [first interpretation](first/reading.md) treated the entire town as a supporting cast. The director gave every site a background preference to keep the messenger distinct. This passed both alternate bridge tests. It also changed 26 decisions away from the bridge. The experiment required preserving those sites, so all 35 staged changes were discarded.

The same agent received the count, the Arcade and Boat pier as examples, and this clarification from the experiment operator.

> The bridge alone is yours to direct. Keep the rest of town exactly as inherited, even if other lights compete.

The [revision](reading.md) uses nine preferences. It holds the two arches in shade, keeps guides near civic signals and calls a bright yellow accent at successive stations. All five calls work on the clear board. In the recorded evening, the west gate answers at 18 and the first arch at 19. The keystone protects the signal at 20. The east arch answers at 21. The crossing loses its feed at 22. Without the alternate boards, a three-call program could pass.

| Candidate | Recorded failures | Clear board | Fog with active signal | Outcome |
| --- | ---: | ---: | ---: | --- |
| Evaluator lights whole bridge | 13 | 20 | 16 | Rollback |
| Evaluator omits two calls | 0 | 2 | 1 | Rollback |
| First direction | 26 | 0 | 0 | Rollback |
| Revised direction | 0 | 0 | 0 | Revision 13 |
| Release | 0 | — | — | Revision 14 |

The scope decision is an evaluator interpretation of an ambiguous brief. Compare the whole-town preview with the published version before deciding which you prefer. One agent, one clarification and two constructed boards establish a specific behavior. The exercise leaves taste and generalization open.

## What ran

[performance.py](performance.py) rebuilds 4M through revision 12 in SQLite. The agent supplies data only. The runner binds the rank field and lifetime. Two independent sets of offers exercise the same evaluator before staging. Acceptance criteria are written separately from the submitted rules. The boards share the inherited menu engine, so they cannot independently establish that engine's correctness.

A temporary SQLite trigger on the experiment connection checks all 400 staged outputs, declared scope and board findings before the journal insert. A rejection aborts the transaction. The runner checks the entire logical database dump against its previous state. The scope check also catches dormant rules. The trigger is local to this experiment. The 4M provider and CLI defaults are unchanged.

4N records 20 fresh evaluations and nine changes on publication. Expiry uses 20 cache hits, zero fresh evaluations and nine changes. Every original decision returns. These counts exclude verification work. The offline viewer draws schematic lights over a fixed town image using the director's palette. It models neither real light transport nor visibility in fog.

## Replay

Run from the repository root with Python 3.10+ and SQLite. No dependencies or model calls are required to replay the saved submissions.

```sh
python3 docs/world-alpha5/test_performance.py
python3 docs/world-alpha5/performance.py > first-light.json
```

The optional viewer uses the same town.webp as the 4J packet. Extract it from the original 4J Discovery HTML with the 4J packet script, or use the town.webp from the original packet directly.

```sh
python3 docs/world-alpha4j/packet.py packet Bellwater-Discovery.html
python3 docs/world-alpha5/viewer.py packet/town.webp
```

Open First-Light.html locally. Choose a beat and switch direction to compare the withheld draft, inherited state or publication. Switching bridge conditions always selects the revised direction. The alternate boards are hypothetical and never enter the ledger.
