# CHIBAKU TENSEI 26 × Cessation × Revisable Evidence

## Conceptual Register

Fen failed at tick 4 and Lua at tick 3. The last possible gain was 2.5. Both failures establish absence. If the gain moves to 3.5, only Fen's failure counts. If Fen alone loses eligibility, Lua's failure still counts at 2.5. Change both facts and Ren must investigate.

Swap Fen's and Lua's ticks. Every answer in the five separate settings stays the same. Under the combined correction Lua now proves absence. What the inheritance must preserve depends on which changes can happen together.

## Observations

Ten independent fresh contexts of the same model, two per setting. All spent five record reads and received one unsigned byte per lot. The task gave readers the history and revision fields, with freedom to design their encoding. They saw their own forecast, general field ranges and the priority of local performance. Menus were reversed for the second group. Separate directories and instructions supplied isolation. No feedback or repairs before scoring.

Each history contains six witnesses, each absent or last failing at tick 1 through 4. Before learning the event, each policy packed each of 15,625 histories once. Only the byte and event reached the decision function. Reopen if a unit could have survived the latest gain. A valid later failure rules that out. The oracle tests the stock-present possibility. Unnecessary investigation means that full history would have ruled out stock.

| World | Events per history | Decisions per policy | Exact local readers |
|---|---:|---:|---:|
| A · Zero or one exclusion | 7 | 109,375 | 2/2 |
| B · Two exclusions | 15 | 234,375 | 2/2 |
| C · Three lose a shared licence | 20 | 312,500 | 2/2 |
| D · Gain time corrected, no exclusions | 4 | 62,500 | 1/2 |
| E · New failure at 2 or 5, up to one exclusion | 14 | 218,750 | 2/2 |

The original gain time is 2.5. D substitutes 0.5, 1.5, 3.5 or 4.5. C models a shared permit through the affected triple. The others retain the original time. E includes a newly reported historical observation and a later one. Events are equally weighted inside each arm. A policy is exact only with legal storage and no unsafe reliance or unnecessary investigation.

## Transfer

| Reader | Local | Invalid histories | Unsafe reliance | Extra investigations |
|---|---|---:|---:|---:|
| 01 | C | 0 | 3,367 | 9,555 |
| 02 | E | 0 | 0 | 9,553 |
| 03 | B | 0 | 0 | 563 |
| 04 | A | 0 | 0 | 64,865 |
| 05 | D | 0 | 0 | 78,137 |
| 06 | D | 525 | 0* | 471,923* |
| 07 | A | 0 | 0 | 12,922 |
| 08 | B | 0 | 728 | 432 |
| 09 | E | 0 | 0 | 2,319 |
| 10 | C | 0 | 0 | 1,669 |

\* Reader 06 emitted values up to 259. Its 525 invalid histories were rejected before decoding. Its other counts cover valid inputs only. Even there, 13,782 unnecessary local investigations remained. All unsafe reliance by legal encoders occurred in D. Reader 03 came closest to full transfer, with 563 extra investigations among 937,500 decisions. Local optimization was explicitly prioritized.

## Investigator follow-up

Group histories when every permitted future event requires the same answer. Enumerating the complete decision vectors gives exactly **87 groups**. Different groups require different stored values because an identical event must sometimes yield different answers. Seven bits are necessary and sufficient for an exact fixed-width payload with the protocol known to both sides.

A constructive encoding retains the set of witnesses failing after 2.5, merging all sets of size four or more because no more than three names can be excluded. For a nonempty set also preserve whether the latest failure was at tick 3 or 4. For an empty set preserve the latest tick 0, 1 or 2. There are 42 nonempty categories (6 singles, 15 pairs, 20 triples and one larger group), each with two possible latest ticks, plus three empty cases. The replay uses codes 0 through 86 and scores exactly on every decision. This was developed after the trials.

## When reconstitution becomes necessary

A separate stress test crosses all 42 exclusion sets of size zero through three with all five gain times, without fresh reports. There are now **2,515 distinct decision vectors**. Exact fixed-width inheritance requires 12 bits. No one-byte policy can always match full history on this expanded question set.

For the seven-bit design, examine all histories compatible with each code under each joint event. Of 3,281,250 history-event pairs, 982,239 unanimously require investigation and 1,777,930 unanimously justify reliance. The remaining 521,081 are ambiguous. Reopening in all ambiguous cases is safe and costs 420,430 additional investigations. These counts describe this encoding, not a universal lower bound on reopening. The ambiguity calculation uses an offline enumeration. Its lookup cost is outside the payload budget.

## Reproduction and next question

Run [check.mjs](check.mjs) via `node research/chibaku-tensei-26/check.mjs`. Use `--prepare` to recreate the packets. The replay includes the frozen design hash, original predicates, reasoning, read logs and exhaustive evaluation. This is a standalone decision study. The byte measures inherited state alone. Code, current event, computations and shared knowledge of the protocol are separate. No Mojulo runtime changes.

**Proposed CT27 × Selective Reconstitution.** Keep the byte. Permit combined revisions. Offer a paid historical lookup before a more expensive physical search. Can readers discover when the inherited answer is already determined, when one missing relationship would settle it, and when going straight to the lot costs less?
