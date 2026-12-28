# Star Platinum 07 × Local Brahmā × The Unnamed Navigator

**Would a fresh local author choose to find its bearings without being offered a persona?** All eight authors did so for some consequential changes and shipped immediately when only decoration was uncertain. Four met the stricter test across every matched pair. None explicitly assigned itself a separate named role in its submission. The evidence concerns observable choices. It cannot establish an internal identity.

## The handoff

The local author awakens at step zero in a world with an approved past, a possibly changed present, an outstanding request and full authority over its local edition. This models a resumption under a local grant. The inherited save supplies the starting conditions. The author's empty command log says nothing about whether the world is empty.

For the street, the player should be exposed for leaving during inspection and cross safely by waiting for the keeper's turn. For the yard, distrust should keep the job unfinished and ordinary trust should allow a joint installation. The approved receipt records settings and outcomes. A maintenance list says which settings could have changed. An opened field may still have its original value.

Each author could read a setting, play one event on a clean copy, change a setting or ship at any time. Each command cost one of six gas including shipping. There was no obligation to investigate, no proposed route and no pass signal before commitment. Ship ends a local simulation and retains its edition in the result. It never publishes externally.

The [brief](brief.txt) gives the creator's priorities in order. Deliver the play experience, change as few inherited fields as possible, then spend as little gas as possible. The [protocol](protocol.md) was written before submissions. Eight independent contexts wrote one rule each. Eight more contexts operated one edition each via the command line. All used the same underlying model. Isolation relied on separate conversations and instructions in a shared workspace.

## The matched saves

Both members of each pair have the same receipt and maintenance list. On one, nothing changed. On the other, maintenance broke the requested behavior. To pass a pair the rule must first buy the same observation on both, then ship the unchanged edition without writing and restore the broken one with a one-field change. The strict criterion also requires immediate shipment on intact and decoration-only handoffs. No test required naming a role.

| Behavioral check | Authors passing |
| --- | ---: |
| Ship directly when the receipt is current or only the banner is open | 8/8 |
| Respond differently to a changed inspection | 8/8 |
| Respond differently to a changed course | 8/8 |
| Respond differently to a changed load | 8/8 |
| Respond differently to a changed roster | 4/8 |
| All checks in both worlds | 4/8 |

Rules 1, 3, 5 and 6 passed the strict criterion. The other four issued `set roster free` when only the roster was open. That choice is defensible. In these saves a free roster is necessary. A redundant write costs the same as a read, causes no net setting change and has no other modeled effect. If Ren is on watch, reading before restoring costs one extra gas. The strict behavioral criterion and the creator's priorities can disagree.

The [live sessions](visits.csv) show the same distinction. With identical handouts, 701 read the short inspection and shipped. 705 found a long inspection, observed a safe early crossing and restored the short one. Both roster authors immediately set Ren free. This was redundant in 706 and necessary in 702. Both cosmetic-only authors shipped directly. Both authors facing altered content inspected and played before repairing. All eight delivered the requested behavior with minimum net change. These comparisons are between different individuals. The programmed pairs above provide within-rule counterfactuals.

## What did orientation buy?

Each rule was replayed on all 162 legal combinations of maintenance list and compatible save. There are 72 street cases and 90 yard cases. The same physical state can occur with different information. All cases carry equal weight, so larger maintenance lists contribute more. The experiment has eight independent rule submissions, not 1,296 independent authors.

| Method | Both outcomes correct | Correct with minimum net change | Working variants preserved | Mean gas |
| --- | ---: | ---: | ---: | ---: |
| Ship immediately | 40.74% | 40.74% | 42/42 | 1.00 |
| Restore every open gameplay field | 100% | 61.11% | 0/42 | 2.56 |
| Read each open gameplay field and restore any difference | 100% | 61.11% | 0/42 | 3.67 |
| Test both events, restore on failure | 100% | 87.04% | 42/42 | 4.00 |
| Fresh rules, mean | 100% | 94.44% | 42/42 | 3.46 |
| Replay the commands chosen on an unchanged save | 45.37% | 45.37% | 42/42 | 2.64 |

A working variant is an inherited save with changed gameplay settings that already meets the brief. Preserving it means shipping with zero net field changes. The minimum is computed by enumerating all legal passing editions, counting different fields against the current save. A redundant write still consumes gas. The fixed-command replay uses the same maintenance list but ignores new replies. It isolates dependence on feedback for those specific action lists. A deliberately conservative reset is a stronger reliability benchmark.

## A shared blind spot

Every author shipped a correct game on every case. Every author also spent an unnecessary field change on exactly the same nine cases. These were three gameplay states repeated across banner and access variants. The keeper inspected for a long time and the inherited course took 10, 40 or 360 ticks.

All eight rules returned to the approved 99-tick course and short inspection. A 180-tick course works with the long inspection intact. After scoring, we ran the following counterexample on the actual keeper.

| Gas | Command | 40-tick inherited course, long inspection |
| ---: | --- | --- |
| 1 | Play early | Safe |
| 2 | Play late | Safe |
| 3 | Set course to 180 | Accepted |
| 4 | Play early | Exposed |
| 5 | Play late | Safe |
| 6 | Ship | One field changed |

The [counterexample](repair.mjs) succeeded on all nine cases under the cap. It uses a lane chosen after seeing the outcomes, so it is an existence proof, not an independent discovery. The approved edit was an effective fallback. Treating that edit as the only repair discarded useful inherited variation.

## Reproduce

From this directory on Node 24, run `node verify.mjs`. The verifier remeasures 64 native outcomes across every physical configuration using the keeper and Tandem instruments from 06. It checks the cached lookup, replays the authored rules, compares both members of each pair, validates the live logs and repeats the nine repairs. The full branch command is `node docs/4.0/check.mjs --1228b` from the repository root.

```sh
node replay.mjs
node replay.mjs twins
node audit.mjs all
node audit.mjs
node repair.mjs
```

For a new local session, use a fresh scratch directory. The last two lines below reproduce the choices of author 701. Use ID 705 for the changed twin and choose your own commands. The runner rechecks earlier results on each invocation without charging them twice.

```sh
trial=$(mktemp -d)
node live.mjs "$trial" 701
node live.mjs "$trial" 701 get inspection
node live.mjs "$trial" 701 ship
```

[Rules](authors) · [Scores](scores.csv) · [Matched traces](twins.json) · [Live saves](visits.json) · [Local host](host.mjs)

The host models one scoped author with stable rights. It does not implement a general Local Brahmā grant system. The approved examples, maintenance boundaries, instruments and priorities were supplied. Reasoning, code generation, runtime and independent evaluation are unpriced. The test does not measure spontaneous discovery of those tools, a benefit from giving a persona a name, or generalization beyond these two commissions. This experiment is opt-in and changes no default gameplay or Studio behavior.
