# CHIBAKU TENSEI 37 × World Tree × SATI × Unknown Beneficiaries

## Conceptual Register

When one office closes, which part of its past can depart with it? Six of P’s eight readings also belong to other offices. Both readers kept all six through Q. They replaced the remaining obligation with one fact about P as a whole, whether it ever raised an alarm. The office that used to supply the common record could disappear without taking that record with it.

This suggests a point of entry for the World Tree. At constitution, identify what histories share. At revision or cessation, ask which distinctions still have beneficiaries and which relationships authorize their reuse. A shared record sufficed for this static task. An explicit tree, ancestry and general grafting remain unproved.

## Blind study

Ten fresh contexts of the same model, two per commission. Each received only its own packet, up to five record reads, one integer of at most 16 bits shared across three offices, and no feedback. The second group saw reversed menu order. Gas measures record reads only. The protocol supplied sensor identity and conventions. It gave no instruction to build a tree. The charter ranked correctness, explicit future flexibility and then minimum fixed width. Only four readers opened the charter. Code, conventions and decoding work were free. No changing logs during the blind task.

| Duty | Readers | Reads | Bits each | Observed policy |
|---|---|---|---|---|
| A · shared histories | 4, 7 | 3, 4 | 14 | Store P and the private suffixes of Q and R |
| B · P archivist leaves | 5, 6 | 3, 5 | 13 | Store Q, R’s suffix and P’s alarm flag |
| C · Q sleeps | 2, 9 | 3, 4 | 14 | Keep both of Q’s private readings for waking |
| D · unknown successor | 1, 10 | 3, 3 | 14 | Keep all histories despite current count-only duties |
| E · visiting R | 3, 8 | 3, 4 | 14 | Keep R’s private prefix and reconstruct its reversed, partly complemented shared readings |

All ten passed all 16,384 admissible histories each, including truthful optional fields. These are 163,840 policy evaluations and ten reader submissions. All attained minimum fixed width for the specified objectives. Each pair converged on the same encoding. No submission represented explicit ancestry or managed branch operations.

## What was shared

In the ordinary convention P reads abcdefgh, Q reads abcdefij and R reads abcdklmn. The following hierarchy is our reading of the supplied memberships.

~~~mermaid
flowchart TD
  T["All · a b c d"] --> S["P and Q · e f"]
  S --> P["P · g h"]
  S --> Q["Q · i j"]
  T --> R["R · k l m n"]
~~~

Four common bits, two shared by a pair and eight private bits give 14 independent bits. Making two copies independent uses up the 16-bit budget. A third independent copy makes exact recovery impossible. For E the known template nMkLdCbA uses uppercase for complements. This tests translation with known correspondence. Discovering correspondence remains open.

B has 4,096 possible Q and R pairs. Only when Q’s first six bits are zero can P’s private readings change its alarm flag. That adds 64 outcomes, giving 4,160 and a 13-bit minimum. The departing archivist leaves a residual duty. Without that duty Q and R alone would cost 12 bits.

D has 251 count triples, so eight bits suffice for current duties. The additional six bits retain every possible history. Both readers preserved the answer to an undisclosed question about each office’s longest consecutive run of alarms in every case. For example, R logs 00000011 and 00000101 have equal counts and different longest runs. We told readers a successor would arrive and full retention fit. This leaves open how they would prioritize unknown uses under scarcity.

## Investigator control after submission

Change R from abcdklmn to abcgklmn. Now P and R share g while P and Q share d, e and f. The two groups overlap without nesting. The six ordinary full-history encoders still distinguish all 16,384 states. Their unchanged decoders recover only 8,192 exactly because they use d where g is now needed. Changing that single reference restores all 16,384 with the same saved bits. This was a schema change outside the reader contract. It demonstrates how a stale relationship can mimic memory loss. It does not measure spontaneous adaptation.

## Recommendation

Use the World Tree for shared inheritance and branch lifecycle where those operations matter. Let INDRA express dependencies crossing lineages. Test this division before adding runtime machinery. In CT38 introduce independent corrections, retirement and a late join with uncertain correspondence. Charge for stored mappings, reads and rewrites. Compare nested and crossing memberships with a flat record under the same cost schedule. Include a case where equal values have different origins and must diverge after correction.

## Replay

Run `node check.mjs` with Node 24. Use `node check.mjs --prepare` to also generate fresh packets. The script includes the packet digest, record access orders, submitted functions and descriptions, exhaustive checks and investigator controls. The digest checks the packet definition for changes. The replay evaluates recorded submissions and does not call a model. Research only. No runtime changes.
