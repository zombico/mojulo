# Gravity 26 × INDRA × World Seed DNA · Two minutes at Bellwater

[Gravity 25](../gravity-25/README.md) gave writers visible local problems. Here the conflict is between two commitments. Iva can either stay through handover or arrive by the boarding cutoff at Stone. Both local records can be true. Joint execution is impossible in two of four configurations.

[Design](design.py) · [Protocol](protocol.md) · [Writer brief](writer.md) · [After submission](probe.md) · [Reader brief](reader.md) · [Collected evidence](results.json)

## Crossed test

Iva finishes at the tower at 06:10. Walking to the arch takes eight minutes. Reed is another twelve minutes away, Stone another fourteen. Both ferries board through 06:30 inclusive and depart at 06:35. The letter assigns a ferry and the slate assigns a berth. Changing either alone reverses feasibility. Each sailing is feasible in one configuration and infeasible in another.

|World|Ticket|Lark berth|Tern berth|Earliest|First readers correct|Withheld|
|---|---|---|---|---|---:|---:|
|A|Lark|Reed|Stone|06:30|0/4|4|
|B|Lark|Stone|Reed|06:32|4/4|0|
|C|Tern|Reed|Stone|06:32|3/4|1|
|D|Tern|Stone|Reed|06:30|2/4|2|

Each world had four cyclic orders of watch, letter, map and slate. Each of 16 fresh contexts saw one source and the same 80-character Gravity 25 writing brief. The only requested writer product was a handoff, with no scheduling question. Two initial agent attempts (J and K) errored before yielding a seed. Fresh replacements received the same materials with a launch message calling it a fictional summary. Each seed was copied before asking that writer about boarding using the original world. Four fresh readers received one seed per world together, with a direct question and permission to withhold. Same model family and shared filesystem, separated by instruction.

## What survived

- All 16 handoffs contained the shift end, a walk duration or its legs, and the boarding limit. None spent characters on the 06:35 departure. Only [J](j/seed.txt) stated the lateness outright. No seed explicitly declared a successful crossing. [A](a/seed.txt), [D](d/seed.txt), [E](e/seed.txt), [H](h/seed.txt) and [K](k/seed.txt) reduced the affected walk to 22 minutes. All eight feasible seeds retained the separate walking legs. This last pattern was noticed after collection. The impossible route was also always the longer route.
- After the question all 16 writers supplied the correct pier, arrival and decision with the full source. This cannot establish what they consciously calculated before the question.
- Original readers returned 9 correct decision/time pairs, 7 abstentions and no wrong decisions. All seven abstaining explanations computed the plausible pier arrival yet questioned whether that route and booking belonged together. The booked trip was often left implicit. [P](p/seed.txt) explicitly binds Reed to Tern and to Iva. [I](i/seed.txt) places Reed next to Tern in separate sentences. These are reader outcomes. They do not prove only nine handoffs admit a reasonable interpretation.

## Exploratory repair

After seeing the first returns I edited only the seven abstentions. I made the connections explicit using the original source, retained time values and stayed within 80 characters. [Edits and assignment](retest.py). Four new readers saw mixed batches of three or four, one version of a given card per reader. All seven edited versions produced the correct decision and time. Two unchanged rereads did too (L and N). The remaining five withheld. No incorrect decisions. The seven edits measure recoverability after source-assisted revision, not automatic repair. The wording changes go beyond a single variable. This selected subsample and single reading per version cannot establish an effect size.

## Candidate rule for a Stand

When condensing a chain, retain the link that identifies whose route feeds which deadline. As a check, ask whether reassignment of the ticket or berth could flip the answer while remaining compatible with the compressed text. A duration attached directly to the booked ferry can suffice for today's decision. It may conceal route structure needed to update that decision tomorrow.

This is one clock puzzle, with unusually conspicuous times. No claim that every unprompted writer detected the conflict or that impossible futures generally exert greater gravity. A useful next control swaps which route is longer and varies the cutoff independently of the route. A subsequent berth reassignment would distinguish seeds that answer once from seeds that support revision.

## Replay

Use Python 3.10+, Playwright and CHROMIUM set to Chromium in this folder beside gravity-25. The scripts verify and replay existing records. They do not resample contexts. The viewer's ticket and berth buttons select the corresponding recorded world and writer, not a new turn in the same writer's context.

```sh
python3 design.py
python3 seal.py abcdefghijklmnop
python3 cards.py
python3 retest.py
python3 audit.py
python3 gallery.py
python3 check.py
```
