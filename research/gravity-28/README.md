# Gravity 28 × INDRA × World Seed DNA · A harbour returns

Four inherited Bellwater handoffs underwent four cumulative changes. At the end the harbour was the same. Three of the four texts had changed and their readers could resolve more unseen revisions. The fourth text returned verbatim and remained fully usable throughout.

[Design before launch](protocol.md) · [Shift commission](brief.md) · [Paid desk](desk.py) · [Separate test](test.md) · [Complete handoffs and returns](results.json) · [Prior study](../gravity-27/README.md)

## What passed between generations

D, E and J were selected from [Gravity 26](../gravity-26/README.md) in the same world. Iva had Lark at Stone. D contained one walk total, E contained two, and J named a route and lateness with an implicit booking. P was a reference with a complete fork and a different ticket, Tern at Reed. It was chosen because it handled all of Gravity 27. These are deliberately contrasting cases.

Each of 16 fresh shift contexts saw the common brief, a single inherited string and one new notice. Each could buy up to three current records for one gas each. Each wrote an arrival and a decision, then at most 80 Unicode characters excluding a final newline. No evaluation, prior reasoning, lookup record, future task or guidance on what to preserve was passed forward. Source access was restricted by instruction in a shared workspace. The experimenter defined the lookup menu, which supplied useful vocabulary and structure.

Twenty separate fresh readers each received one snapshot and the same six questions together. They could buy nothing. Scoring requires both arrival and boarding to match the full world. Five unseen revisions change the watch, cutoff, approach to the arch, bridge and ticket. The unedited schedule is checked separately. Branches within a reader are correlated. The report counts outputs, not statistically independent draws.

## Unseen revisions recovered out of five

|Line|Original|Exchange berths|Stone 11 min|Exchange back|Stone 14 min|Lookup gas|
|---|---:|---:|---:|---:|---:|---:|
|D|2|4|4|4|4|4|
|E|3|3|5|5|5|4|
|J|3|4|4|4|4|2|
|P|5|5|5|5|5|0|
|Total / 20|13|16|18|18|18|10|
|Gas / 12 per shift across four lines|—|5|2|3|0|—|

All 16 shift decisions and 20 unedited reader decisions matched the full-world calculation. At the starting point the five revisions gave 13 complete pairs, six withheld or partial and one incorrect. At the end they gave 18 complete pairs and two unresolved. Boarding alone rose from 14 to 18 correct. Live shifts used 10 of 48 available lookup credits. The successive shifts had different demands. Expenditure did not fall monotonically.

|Unseen change|Original / 4|Final / 4|
|---|---:|---:|
|Watch ends at 06:09|4|4|
|Board through 06:31|4|4|
|Tower to arch takes 9 minutes|2|4|
|Add a one-minute footbridge|1|4|
|Switch Iva to the other vessel|2|2|

## What changed

**E** moved from two totals to the entire fork. Its [first successor](tide/seed-out.txt) had simply exchanged the totals. Its [second](ash/seed-out.txt) bought the map and berths when the Stone path changed. Even though Iva then used Reed, it preserved both new routes, both vessel assignments and a common deadline. Its [last descendant](salt/seed-out.txt) supports all five changes. Compare [first reading](r08/test.json) and [last reading](r20/test.json).

**D and J** both acquired the unused walking branch on the first swap. Both kept only Iva's boat and its cutoff explicit. Their final readers [D](r13/test.json) and [J](r07/test.json) could use Reed to shorten the journey to Stone via a new bridge. Neither could confidently switch tickets. They could reuse the geography without recovering a complete schedule. J's [initial reader](r15/test.json) had assumed Lark was at Stone and missed the shortcut, returning 06:32 instead of 06:31 while still correctly refusing boarding. Treat the initial matches as observed outcomes, not proof of unambiguous support.

**P** changed the assignments and path values in place. It used no desk queries. [Final text](blue/seed-out.txt) equals [original text](../gravity-26/p/sealed.txt) ignoring a terminal newline.

## Interpretation

The most informative comparison is between the two endpoints. The same world and same inheritance ceiling support different future capabilities. The intermediate scores mix record changes with different schedules. There was no selection among competitors, training, or direct feedback. Newly opened records, the salience of the shocks and variation among readers could all explain the improvement. The test establishes accumulation along these particular lines, not a general evolutionary law. A matched no-change lineage would help separate repeated rewriting from adaptation to disturbance. A further test could directly exercise the second ticket and check whether that addition displaces the approach or bridge information.

## Replay

Use Python 3.10+, the neighboring gravity-26 records, Playwright and CHROMIUM pointing to Chromium. These scripts check the recorded experiment and regenerate the viewer, without rerunning agents. setup.py and packets.py were used to prepare the original inputs. desk.py is the live purchase command and changes its current shift ledger. No purchases are needed for replay.

```sh
python3 validate.py
python3 totals.py
python3 gallery.py
python3 check.py
```

The validation checks the exact chain of inputs, gas limits, desk responses, length limits, all live decisions, two formulations of walking time and P's return. Each snapshot's agent directory holds the shift submission where applicable. Its reader directory holds the no-lookup evaluation. The viewer exposes all twenty snapshots and their tests.
