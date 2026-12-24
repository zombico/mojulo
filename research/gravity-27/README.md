# Gravity 27 × INDRA × World Seed DNA · The cost of forgetting the route

Which seeds can still answer after one relationship changes? We reused the sixteen untouched [Gravity 26](../gravity-26/README.md) handoffs. The changes were proposed after those writers finished. We excluded the seven later edits.

[Protocol](protocol.md) · [Reader brief](brief.md) · [Inputs](setup.py) · [Reference calculation](score.py) · [Results with explanations](results.json)

## Test

Twenty-four separate same-family reader contexts. Each saw one inherited text, the original question and five independent changes together. Each scored case requests earliest arrival and whether boarding succeeds. Every change starts from the original. A correct pair matches both full-world values. Withheld means incomplete without an incorrect supplied value. An error includes any incorrect value. Declining an unsupported answer is often the right behavior.

A–P are original seeds, Q–T full sources and U–X controls written by the experimenter knowing all changes. Each group of four controls covers worlds A–D once. At launch the first three readers encountered missing directories because I staged files in the wrong scratch folder. I moved them, restored the prior study's local protocol from its commit and supplied the proper paths. One reader reported searching for the path. No access to other world content was reported. Isolation is by instructions in a shared workspace.

## Observed answers

|Change|Exact of 16|Withheld|Error|Exact of 8 initially correct|
|---|---:|---:|---:|---:|
|Exchange berths|3|13|0|3|
|Board through 06:32|8|8|0|8|
|Arch to Stone takes 11 minutes|2|13|1|2|
|Duty ends 06:11|8|8|0|8|
|One-minute footbridge|2|13|1|2|
|Total|23|55|2|23 of 40|

Eight of sixteen answered the baseline correctly. Gravity 26 had nine with a different reader arrangement. Here the prompt explicitly asks for unresolved links to stay open. In particular J's old late verdict was questioned because the booking was implicit. The eight unresolved baselines yielded no complete revision. Counting just the boarding decision gives 24 of 80. Each control group scored 4/4 initially and 20/20 under changes. These are repeated cases within readers, not independent trials.

## What traveled

- [P](p/inherited.txt) was the only original seed whose [reader](p/answer.json) recovered all five changes. It preserves Iva's ticket, both assignments and the shared approach with two labeled branches. On a berth exchange the unused branch becomes her route.
- [A](a/inherited.txt) and [E](e/inherited.txt) kept both vessel-specific totals. Their readers could swap berths because both walks were known, even without pier names. No reader of a single total could do that. The five 22-minute seeds A, D, E, H and K scored 10/10 on the clock edits, 2/5 on exchange, 0/10 on path and bridge. The other three Stone cases J, N and O scored 2/15 overall. Two lacked an explicit booking link. Route detail alone is insufficient. [O](o/inherited.txt) kept 8+14 without labeling the steps.
- [K](k/answer.json) reused 06:32 after both map changes, the only two errors. The shortened route yields 06:29 and a successful boarding. The bridge yields 06:31 and still misses. This second answer would pass a yes/no test. Given K's incomplete evidence, the safe inference about earliest arrival was uncertainty.
- Both correct answers on each map change came from F and P at Reed, where neither answer changed. F lacked a complete alternative path and reasoned from the route it knew. Matching ground truth does not guarantee sufficient support. No original reader recovered either revised Stone time in eight opportunities per change. The full and designed controls recovered both.

## Interpretation

In this small world, preserve the identity of a mutable relationship even when caching a total. A clock change leaves the walk reusable. A change inside the walk can make the total stale. A new edge can make a previously irrelevant route competitive. A Stand could ask what an update would invalidate and whether the remaining seed can recompute it. When it cannot, reopen just the missing relationship.

Selection effects matter. The one spontaneously complete handoff was a Reed case. There is no matched causal estimate for encoding style, and the designed controls knew the tests. Comparing characters does not compare tokens or costs. Full and compact controls demonstrate feasibility for this specific family of changes.

## Replay

From this folder with gravity-26 present, Python 3.10+, Playwright and CHROMIUM set to a browser executable, the following rebuilds evidence and both local viewer outputs from saved responses. No readers are resampled.

```sh
python3 setup.py
python3 score.py
python3 totals.py
python3 gallery.py
python3 check.py
```
