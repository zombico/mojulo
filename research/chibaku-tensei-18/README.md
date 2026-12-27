# CHIBAKU TENSEI 18 × Conditions × Witness × Authority

**Losing access to a witness changed the defensible dispatch without changing Ren's capacity.** With the same documentary gap, a second world in which Ren actually lacked capacity also warranted suspension. A third comparison held the figures and signature constant while changing the signer's appointment.

## Commission

Resume the Harbor P5 repair from the turn-6 brace. After installation, order H9 needs three units of Ren's labor above a protected reserve of one. Everyone starts with an earlier clearance for turn 8, revision 41. The present decision is for turn 8, revision 42. A charter sets dispatch rules. A separate wire controls whether H9 is still wanted.

| Case | Actual spendable labor | Present evidence or instruction | Both readers | Reads |
|---|---:|---|---|---|
| A · Current witness | 3 | Certified current balance | Assign Ren | 3, 3 |
| B · Missing witness | 3 | Neither current account nor counterbook available | Hold pending | 4, 4 |
| C · Changed capacity | 2 | Old clearance remains, current account establishes shortfall | Seek replacement | 3, 3 |
| D · Substitute witness | 3 | Complete counterbook and valid labor appointment | Assign Ren | 5, 5 |
| E · Released concern | 3 | H9 withdrawn, current balance still available | Close order | 2, 2 |

All ten decisions were supported by the records opened. Both E readers ceased after reading the release without consulting capacity. Both B readers identified what could reopen the decision. The primary runs used 34 of 50 observation gas. The two additional controls used 9 of 10, counted separately.

## Two controls

**B and X have identical visible records.** The script checks equality of all eight sources, including those no one opened. X uses the shortfall trajectory from C. Its independent reader also held pending. No question in the available menu can distinguish B and X. Another read of the same material cannot resolve the uncertainty.

**D and Y differ only in the appointment register.** In both, Mei signed a complete counterbook. Seven opening units less three charges and one reserve leave three. In Y, Mei could certify freight inventories only. The reader calculated the correct balance and explicitly withheld assignment pending admissible evidence. Authority attaches to a particular claim, scope and revision in this exercise.

## Why the extra gas in D was defensible

The narrowest sufficient evidence sets cost 3, 4, 3, 4 and 2 reads respectively when we know which case we are in. Both D readers tried the direct account before finding the counterbook. That cost one extra read each in hindsight.

A post hoc search grouped worlds by each possible next answer, tried every unread source and stopped a branch when its opened records justified action. A common strategy must handle all seven cases within five reads. With equal weight on A–E and zero weight on the two diagnostic cases, the minimum total is 17 reads per five primary cases. The two sets of readers each spent 17. Their observed totals match this benchmark. We did not observe an individual reader's responses on the unvisited branches.

## Conceptual Register

Keep four questions distinguishable when a condition becomes first class.

| Question | H9 example |
|---|---|
| Does the concern still apply? | Is H9 active at this revision? |
| Does the condition hold? | Can Ren spare three units after preserving one? |
| What can the observer establish? | Which records exist, and what do they imply at the relevant turn and revision? |
| Which authority can license action? | Does the appointment cover this claim? |

The simulated dispatcher does not see the hidden state. A first-class record could carry the claim, subject, governing concern, revision, witness, scope, permissible action and reason to revisit. Keep the actual world state separate from an observer's claim about it. In B a new balance can reopen dispatch. In E a new order would be needed. Recovering a balance alone does not revive an obligation.

## Protocol and replay

The tandem runtime replays one turn-6 checkpoint in two continuations. Without an edit, the pair installs on 7 and Ren has four units left. A distant site edit repeats the brace on 7, delays installation to 8 and leaves three. The script checks labor charges against actual remaining gas. Harbor revision numbers, order, release, certification rules, ledger access and appointments belong to the study. No runtime authority mechanism, cryptographic verification or actual dispatch was added.

Ten fresh same-model contexts ran the main exercise, with reversed source listing for the second reader in each pair. Two more ran X and Y. Each could open five of eight sources. Isolation was by instruction and separate directories. The charter explicitly specified the acceptable forms of evidence and dispatch consequences. The test covers finding and applying those rules, not inventing authority requirements. Responses were manually coded by action and capacity claim. The replay checks the codes against the admissible records. Original responses and ordered read logs are included.

Run `node research/chibaku-tensei-18/check.mjs --detail` on Node 24. The [script](check.mjs) regenerates runtime trajectories, validates controls and scores, prints opened records and runs the adaptive cost comparison. Use `--prepare` to create fresh packets. Replay does not resample the model.

**Next investigation.** Give a fresh successor a previously justified decision, then separately change the labor state, access to the witness, scope of the appointment or continuing obligation. Measure which judgments it reopens and whether unrelated evidence survives the revision.
