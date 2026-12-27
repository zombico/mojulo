# CHIBAKU TENSEI 38 × World Tree × INDRA × Independent Revision

## Conceptual Register

Two offices can report the same number and owe different answers to the next correction. Separate the question of where the number lives from the question of who must change with it. Preserve the correction itself for as long as another decision can depend on it.

## Protocol

Three fresh contexts of one model each received the same five streams in one brief without project names or suggested organization. Each supplied one online JS function without feedback. The events supplied origin evidence and the meaning of corrections. Readers chose how to encode and use that evidence. This tests revision after evidence arrives. It does not test seeking evidence or discovering provenance unaided.

Every stream starts with six empty, individually addressable byte cells and 24 gas. Reads cost one, writes and erasures two. No other persistent state. Local calculation, event access and returned arrays are free. Rank correctness, then worst peak occupied cells, then worst gas. Empty positions convey information, so occupancy is not an information-theoretic bit count. These are simulated memory costs, not inference costs.

Run `node check.mjs` under Node 24. The file contains the exact brief, submissions, reference outputs, scored replay and investigator probes. All legal office indices and combinations of 23 selected byte values were exercised, including equality, zero and 255. This is a grid, not exhaustive byte coverage. The counts below are per reader. Gas is the maximum over complete three-event streams in reader order.

| World | Streams | Gas 1 / 2 / 3 | Correct behavior |
|---|---:|---|---|
| A · shared correction | 36,501 | 11 / 5 / 9 | All three follow the corrected gauge |
| B · independent revision | 109,503 | 9 / 9 / 10 | Separate the local office, including when readings coincide |
| C · custodian exits | 1,058 | 8 / 6 / 9 | Keep Q and R coupled after P closes |
| D · late arrival | 73,002 | 13 / 10 / 12 | Attach R to the certified gauge even when P and Q agree |
| E · origins disclosed | 4,761 | 9 / 7 / 10 | Separate one independent office from the other two |

Zero errors or overruns in 224,825 streams per reader. Three policies, 674,475 scored replays. Readers 1 and 3 encoded membership in cell positions, peaking at two occupied cells. Reader 2 used a tag, peaking at three cells and spending the least worst-case gas. Its claim that two occupied cells cannot suffice overlooks position information. In E it retained one reading plus a tag where the others stored two equal readings at informative addresses. All three respected distinct revision rights. No explicit genealogy emerged. These partitions can be represented without a tree.

## Investigator extension after submission

The brief explicitly promised no further events. All three returned the final correction without writing it back. Append one more correction to 42 on the other gauge if present, otherwise the same gauge. For example, start at (7,7,7), identify P as independent, correct P to 9, then Q to 4. The required result is (9,4,4). All three returned (7,4,4).

| World | Fourth-event errors per reader |
|---|---:|
| A | 0 |
| B | 104,742 |
| C | 0 |
| D | 69,828 |
| E | 4,554 |

In the two-gauge cases, 22 of 23 possible corrections change the reading and every such change was lost on the next step. A and C mask stale storage because the next correction replaces every active value. This extension is outside the original contract. A separate investigator policy that commits each change passed every extended stream with at most three occupied cells and 16 gas. This establishes feasibility, not a lower bound.

## Decision for 1227

Keep lineage and dependency separate in the design. Test the need for explicit World Tree machinery against a flat mapping before promoting it. For CT39 vary whether another reader can inherit the state, with a fixed budget and an uncertain stopping time. Require a fresh reader to resume from cells alone. Include an explicit final discharge where no continuation is owed. Score the first consequential action after transfer and the cost of preserving it.

Research only. No runtime changes.
