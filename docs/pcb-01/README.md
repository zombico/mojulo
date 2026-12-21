# PCB 01 · Independent constructions

Two fresh agents shared the [4.0 baseline](../4.0/MOJULO-4.md) at ed607def1. They received separate briefs in separate worktrees with no prior discussion. The only common representation was a directed graph with evidence and status. The original [Earth](earth/reading.md) and [Sky](sky/reading.md) reports, briefs, boards and Earth probe are frozen in [the checksum manifest](frozen.sha256). See the [comparison protocol](protocol.md). The mapping, probes outside the frozen inputs, and layout are the coordinator's work. The agents have not reconciled their accounts.

## Shape

| Reading | Functions | Distinct directed links | Connected pieces ignoring direction | Largest mutually reachable group |
| --- | ---: | ---: | ---: | ---: |
| Earth | 23 | 37 | 2 | 8 |
| Sky | 18 | 36 | 1 | 14 |
| Overlay, three strong matches | 38 | 73 | 1 | 20 |
| Overlay, all five matches | 36 | 72 | 1 | 22 |

Earth chose two bounded systems. Bellwater feeds publication back to revision checks. Its other component takes rock measurements and contact demands into visible geometry. Sky organized an editorial loop around what an audience can discover, in what order, through competing cues. A rehearsal can send the author back to revise cues. The revision owner commits the accepted combination.

The five-match overlay has three regions. The rock system joins through **detail selection**. The publication loop joins through **rule lifetimes** and the **revision owner**. Sky's rehearsal connects a proposed depiction with an editorial decision. Removing detail selection separates nine rock functions from 26 others. That cut survives excluding the two qualified matches. It disappears if we equate one contact query with the entire shared setting, a broader identification we declined. The drawing is a connectivity layout. Distances and visual proximity have no physical meaning.

## What agrees

The [alignment](alignment.json) pairs functions by role. Candidate edits and revision history are qualified. Only owner → history is direct in both readings and that correspondence depends on the qualified history match. Execution counts lack the editorial reasons Sky wants. With only the strong matches there are no identical directed endpoint pairs. That is a granularity warning, not a percentage of completeness. For example, Sky supplies a take directly to the owner. Earth's submitted edit goes through admission and rule evaluation first. Identical local identifiers can mislead. Earth’s score measures geometric discrepancy. Sky’s score arranges discoveries over time.

## What the combination suggests

Earth reported a narrowed welcome that agreed with full replay on all 400 rows but differed from the prescribed result on 31. Sky supplied a timing rule for the chapel. Each proposed timing change worked alone, but together they left two beats rather than the required three. That rule still cannot catch a reflection revealing the singers too early.

The candidate connection is a pre-publication rehearsal tied to the exact proposed revision. Observe what became visible or audible on each route. Compare that evidence with the intended discovery and return a finding to the decision maker. Keep deterministic replay and creator judgment separate. The graph alone does not implement this connection. No visitor has seen a chapel here.

## Reproduce

From the repository root with Python 3, Graphviz neato and Node 24, use the following commands. The viewer runs offline. Evidence links open the pinned repository online. Layout can vary by Graphviz version.

```sh
python3 -B docs/pcb-01/analyze.py
python3 -B docs/pcb-01/build.py
node docs/pcb-01/chapel.mjs
node --test docs/world-alpha4n/execution.test.mjs
python3 -B docs/world-alpha4m/test_store.py
python3 -B docs/world-alpha4n/test_observer.py
tmp=$(mktemp -d)
cp docs/pcb-01/earth/probe.mjs "$tmp/"
ln -s "$PWD" "$tmp/source"
node "$tmp/probe.mjs"
```

Open the generated PCB-01.html alongside this file. The Earth probe extracts trusted local source and reconstructs an isolated CPU scene. The chapel probe is a separate replication from Sky's report. Neither probe validates audience perception. The [results](results.json) include indirect paths, leave-one-out counts and alternate mappings. For future blind work pin the pre-study checkout.
