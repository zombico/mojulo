# PCB 02 · After one exchange

The same two makers independently revised their own graphs after reading the other's frozen PCB 01 board and report. See the [protocol](protocol.md), [Earth report](earth/reading.md), [Sky report](sky/reading.md) and [correspondences](alignment.json). The coordinator paired functions after freezing the new submissions. Neither maker saw that pairing. Both kept every original node and edge unchanged and extended their graphs. A second pass gave them time to perform additional work, so the exchange alone cannot be credited for every change.

## What moved

| Reading | Functions | Directed links | Connected pieces ignoring direction | Largest mutually reachable group |
| --- | ---: | ---: | ---: | ---: |
| Earth 01 | 23 | 37 | 2 | 8 |
| Earth 02 | 30 | 48 | 3 | 8 |
| Sky 01 | 18 | 36 | 1 | 14 |
| Sky 02 | 27 | 58 | 1 | 23 |
| 01 overlay, original five matches | 36 | 72 | 1 | 22 |
| 02 overlay, original five matches | 52 | 105 | 2 | 31 |
| 02 overlay, seven strong matches | 50 | 105 | 1 | 36 |
| 02 overlay, all twelve matches | 45 | 99 | 1 | 34 |

**Earth added a third example.** Bellwater handles published decisions, the cutting handles visible and physical detail, and the chapel exercises speculative revisions before publication. Earth explicitly kept the three separate. Their observed mechanisms do not amount to a single integrated runtime.

**Sky extended its feedback loop.** One addition asks which time and route would expose a difference between competing readings of the brief. The other asks what observation supports a cue for a particular candidate. Sky separates an offscreen contact answer from a display choice.

## What survives a different alignment

With the original five correspondences, both rounds have one shared directed endpoint pair. The new chapel stays separate. In the revised mapping, a JavaScript owner and candidate now pair directly with Sky's owner and takes. This frees the older Bellwater transaction and submission to pair with the published evening and welcome rule, respectively. See the reasons in [alignment.json](alignment.json). These are coordinator judgments.

Under the seven strong matches there is one shared direction, from owner to candidate. The other six shared directions in the twelve-match overlay each involve at least one qualified match. Matching endpoints can carry different evidence or authority. The apparent change from one to seven shared arrows depends on the comparison method.

The connectivity change is more robust. In PCB 01 removing detail selection isolated the other nine cliff functions. In PCB 02 contact supplies a second route. Removing any one pairing from the strong set leaves a single connected graph ignoring direction. This is a claim about functional correspondence. There is no demonstrated channel carrying cliff measurements into a live chapel. Mutually reachable groups can shrink when two already connected functions are identified.

## Two ways to pass the wrong test

**Earth rehearsed Sky's chapel** using scripted events. The main route gave three beats from hint to reveal. On the muted side route a reflection disclosed the choir one beat before the hint. The supplied publication predicate accepted that candidate. Delaying the reflection restored a three-beat interval on both routes. Another check advanced live time by one tick without changing the revision. The clock rejected the earlier review as stale. That guarantee belongs to the clock-mediated path.

**Sky reran Earth's Bellwater study** with four interpretations across six revisions. All 24 selective computations agreed with their own full replay. For the WHLC reading, an escort made all sites agree at step 19 in revision 5 despite ten deviations elsewhere in the evening. At revision 7 the east gate differed at that same step. At revision 8 the welcome expired and the distinction disappeared.

Both makers raised the problem of an omitted cue. A proposed next test would withhold a third route, let a fresh observer report what gave the reveal away, then remove only the suspected cue and repeat. Neither probe measures human perception or discovers an unknown route automatically.

## Replay

From the repository root use Node 24, Python 3.10+, Graphviz neato and sha256sum.

```sh
bash docs/pcb-02/replay.sh
```

This verifies both manifests, runs three independent probes, rebuilds [results.json](results.json) and writes PCB-02.html locally. The scripts use a temporary link to the checkout to reproduce the makers' original relative paths. Open the HTML offline. The round buttons retain shared positions from a joint connectivity layout. Show changes highlights directed endpoint differences and unique nodes. The overlay can change when a pairing changes. Use the Earth and Sky tabs to inspect native edits. Evidence links open source at ed607def1. Original snapshots remain in [PCB 01](../pcb-01/README.md).
