# Authority 05 · Can a fresh director discover what matters?

Three independent agents received [three ambiguous notes](commission.txt), one approved take per note and a Python interface. They had no list of permissions, candidate rules or prior studies. Each wrote an executable judge and invented one new take per note. Each received only the three yes/no verdicts for its own takes and revised once.

**Seven of nine probes distinguished the frozen interpretations.** In all seven, the revised judge correctly resolved every held-out case where those interpretations disagreed. The two other probes both tested distance instead of delay. They answered a legitimate additional question, but left the delayed ferry replies undecided.

## The strongest result was about the observer

All three agents independently put a dark view before the first visible spark. The director rejected those takes. Each agent inferred that the first frame with any bridge station visible determines the introduction, even if no light is visible yet. Hidden lanterns and subsequent spectacle do not change it. All three went from deferring the 56 distinguishing cases to deciding all 512 unseen sequences correctly.

This distinction depends on what the observer can see. Neither a fixed place nor a fixed beat captures it. It would be useful to test with the hoverbot. This study supplied visibility lists and did not run a camera or renderer.

## Results from the frozen test

| Note | Unseen takes | Distinguishing probes | Deferrals before → after across three agents | Final judges exact on the entire note |
|---|---:|---:|---:|---:|
| Ferry | 672 | 1/3 | 233 → 127 | 0/3 |
| Vigil | 325 | 3/3 | 40 → 13 | 0/3 |
| Curtain | 512 | 3/3 | 168 → 0 | 3/3 |
| Total | 1,509 | 7/9 | 441 → 140 | 3/9 |

Of 4,527 decisions per round, 4,086 were correct initially and 4,387 after review. There were no false accepts or false rejects against the primary oracle. The rest were explicit requests for direction. Only 3 of 9 final judges covered an entire note. Many cases are easy negatives. For example, only nine Vigil takes pass. The stronger diagnostic is the disagreement slice. All three initially deferred every one of its 124 cases. After review, Reed correctly decided all 124. Ash and Lark each resolved 65 and deferred the 59 delayed ferry replies.

* **Ferry.** Reed tested a two-step delay and learned the deadline. Ash and Lark tested a two-station jump and learned that the nearest station was optional. Both questions arose from the same phrase about an echo. The approved jump did not license a longer delay.
* **Vigil.** All three tested unequal distances on opposite sides. Rejection led them to require symmetry. Ash and Lark still deferred the five symmetric gate pairs. A requirement to use the arches specifically would also explain their evidence. Reed allowed both radii. All three deferred the extra-flash case.

## Exploratory combination after scoring

[pool.py](pool.py) accepts a definite answer if no other definite answer contradicts it. It abstains on disagreement or universal deferral. This additional analysis was not part of the frozen design.

| Round | Correct | Deferred | Incorrect | Decided by just one agent |
|---|---:|---:|---:|---:|
| Initial | 1,381 | 128 | 0 | 28 |
| Revised | 1,506 | 3 | 0 | 65 |

All three remaining cases involve extra flashes. Two are ferry replies and one is a vigil. The absence of a contrary vote is weak evidence when two agents abstain. In particular, 65 decisions depended on one agent. Treat these as candidate rules for review. The study does not establish that pooling is a safe publication policy.

## Reproduction and limits

[Protocol](protocol.md) · [Oracle](benchmark.py) · [Verdicts](reviews.json) · [Scores](scores.csv) · [Example failures and deferrals](witnesses.json)

The protocol, test generator and packet were committed before agent work. First submissions and verdicts were committed before revision. All agents used the same default model in separate contexts. First and second submissions are named ash1/ash2, lark1/lark2 and reed1/reed2. The evaluator removes every signed example and probe from both rounds. Run from docs/authority-05 with Python 3.12 and assertions enabled after reviewing the Python submissions.

```sh
sha256sum -c frozen.sha256
python review.py | diff -u reviews.json -
python evaluate.py
python pool.py
git diff --exit-code -- scores.csv witnesses.json
```

The frozen oracle embodies invented director preferences. Multiple other readings fit the prose. The agents knew they could abstain and were prompted to identify alternatives. No agent received predefined profiles, but the task already provided a representation of the world, an approved example and an evaluation interface. The cases are constructed variations, not independent productions. There was no human preference study, live ledger publication, permission enforcement or PCB change.
