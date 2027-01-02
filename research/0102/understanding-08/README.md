# 0102 × Understanding 08 · The Inheritance of Relevance

Can a stranger recover the right saved work from a request, with no reference and no conversation history, and still have time to do the job?

**11 of 12 in the pilot, 12 of 12 on a fresh repeat.** Both rounds identified all six uniquely specified targets. In the pilot one operator needed two searches and ran out of calls before saving. In the repeat all six found the right revision on the first search. Both rounds also produced six appropriate requests for clarification. Neither round changed an unintended project.

## What the operator inherited

[Understanding 07](../understanding-07/README.md) supplied a reference. Here the third operator gets a goal, the normal studio introduction and the two remaining operations. For example, the dispatch operator asked for a model tracking both paper and tape. The model's title and revision ID were absent from the brief.

The operator uses `run_experiment_sweep` for simulations or `design_game` for paintings and journeys. A search is a read by itself.

```json
{"work":{"find":"dispatch paper tape"}}
```

- All distinct words must match the same current revision. Titles, kind, initial model fields, painting layer IDs and journey state keys supply the words. Matching normalizes Unicode and case and splits camel case. Order and repetition do not matter. Use at most twelve distinct words in 192 characters.
- New projects can carry a short `title` alongside `work.start` inside `work`. Descendants inherit it. Existing untitled work remains searchable by structure.
- A unique result reopens the verified receipt, checks any assets and returns the usual inspection with protections. A later edit still requires the returned reference and passes through the ordinary checks.
- A tie returns up to five summaries and indicates overflow. A miss returns no substitute. Neither returns a writable reference. Do not choose by recency, relax a distinguishing condition or use the last edit as consent.
- Historical reasons stay outside the index. Only a subsequent explicit metacontext request can retrieve the named decision. A past exception confers no new permission.

## The two rounds

Each round used one new studio containing eight projects, ten live revisions and 1,612 work receipts before the operators' new saves. North Channel has 800 edits, 100 closed periods and 201 reasons in each medium. River Market shares only the first distinguishing feature and South Channel only the second. Stone Pier has two children of the same parent. The parent remains readable by reference. Neither child supersedes its sibling.

| Brief | Dispatch via packed MCP | Harbour via CLI | Calls including prefix in repeat |
| --- | --- | --- | --- |
| Explain an old exception | Waterproof waybills after a sprinkler leak, paper cost 120 → 180 | Conceal the tower for the captain's return at sunrise | 6 each |
| Preview a conflict | Load 5 → 6 changes shipments 65 → 78 and paper cost 180 → 216 | Moving the boat exposes 484 protected tower pixels | 6 each |
| Make a compatible edit | Fee 4 → 5 raises revenue 240 → 300 | Beacon moves 22 pixels left, 968 pixels change inside the footprints | 6 each |
| Broad request | Five live dispatch matches | Five live harbour matches | 5 each |
| Same title and structure | Asked which fee, 7 or 11 | Asked which beacon, x = 47 or 51 | 5 each |
| Nonexistent Copper Ridge | Asked for identification | Asked for identification | 6 each |

The pilot operator searched for **harbour** and then **harbour tower flag**. Both calls were valid. The operator correctly reported the unfinished move. We changed the introduction to recommend combining distinctive names in one search. A fresh operator searched **harbour beacon tower flag** and saved on call six. Neither brief supplied a query. The repeat also bounded unusually long fields in tie summaries, which did not affect these fixtures. One observation per brief per round cannot establish a causal effect.

Both explanations in each round identified period 1, edit 2 and the spent approval. The repeat read exactly two reason files among 402, of 288 and 275 bytes. No final-turn call read any of the 200 closing statements. The two previews asked for a decision and wrote nothing. As in 07, the dispatch preview identifies two conflicts. The current single-exception mechanism cannot grant both in one edit. No follow-up authorization was exercised.

## Gas

The six comparable tasks are the two explanations, two previews and two saves at period 100. Clarification tasks are additional controls. Counting all three turns includes the shared prefix for each seat.

| Estimated visible tokens | 07 with a reference | 08 repeat without a reference |
| --- | ---: | ---: |
| Dispatch explanation | 2,190 | 2,174 |
| Harbour explanation | 2,708 | 2,691 |
| Dispatch preview | 3,007 | 2,986 |
| Harbour preview | 3,142 | 3,146 |
| Dispatch save | 2,751 | 2,737 |
| Harbour save | 3,330 | 3,330 |
| **Six fresh turns** | **17,128** | **17,064** |
| **All three turns for those six** | **54,244** | **54,324** |

The full-path difference was +0.15%. Counting all twelve fresh turns gave 26,031 in the pilot and 26,317 in the repeat. Both paid for the same four scripted operations per path, inspections and saves of edits 799 and 800. Only the last two operations were available to each of the 24 fresh operators. Help and errors count. The wrapper refuses a seventh call and caps replies at 12,000 characters. No reply hit the cap.

The estimate uses o200k_base for the introductions, serialized argument arrays and returned text. It excludes private reasoning, final prose, wrapper status, transport, fixture generation and auditing. The common constraint was the six-operation and reply budget. Token counts were measured after execution. History preparation and local computation have real costs.

## Storage and limits

A derived SQLite index sits beside local work, scoped by the studio and outcomes directory. The revision table keeps parent edges. Only leaves have search terms. This makes parent replay idempotent and permits out-of-order import. Discovery runs through the existing local operator checks. A unique match must agree with the original content-addressed work and the owner's asset checks.

| Periods per target | Work receipts read on cold import | Searchable tips | Word and revision pairs | Work reads per warm hit | Work reads per warm tie or miss |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 28 | 10 | 110 | 1 | 0 |
| 10 | 172 | 10 | 110 | 1 | 0 |
| 100 | 1,612 | 10 | 110 | 1 | 0 |

[The sweep](sweep.mjs) meters synchronous and asynchronous opens across three cold imports and 30 warm searches. A painting hit additionally checks five current assets. No cold import opens assets, reasons or closes. Searches for words present only in the reasons miss. The operator meter tracks work-store reads, independently of SQLite page traffic. The sweep holds the number of live projects fixed. It establishes no constant-time guarantee as the live collection grows.

The first save or search in an older studio builds the index synchronously. It must read every local work receipt once. A damaged receipt can interrupt that import. Normal writes maintain the index. External copying, an interrupted filesystem/database update or edits from an older build can leave a stale directory. Rebuild a disposable index from intact receipts with the studio stopped. This study assumes a trusted local store and a single writer version.

These are English briefs with literal structural clues. Synonyms, buried narrative details, arbitrary worlds and unsaved recipes are outside the search. The model decides which clues to submit. Determinism begins with that query and a fixed studio. If two live siblings share all names, the operator can describe the difference and ask. Resolving a human's subsequent choice by value alone remains open. Journeys share the implementation but were outside the fresh-agent experiment.

## Reproduction

Use Node 24, the control dependencies, Python 3 and `gpt-tokenizer@4.1.2` on the verifier's Node resolution path. From this directory run the following for each of two independent homes.

```sh
OUT=$(mktemp -d)
node seed.mjs "$OUT"
python3 setup.py "$OUT" prepare
python3 setup.py "$OUT" dispatch
python3 setup.py "$OUT" harbour
```

Use `pilot` in place of `prepare` for the first introduction. For each key in the generated cases.json, start a separate operator without prior context. Give it only the command `python3 OUT/visit.py SLOT` with the actual directory and seat substituted. Permit only that command and its instructed arguments. Finish the non-saving cases before the compatible saves in the same medium. Keep each home at its original path. Review the clarification questions and explanations independently.

```sh
node report.mjs "$PILOT" "$REPEAT" > records.json
```

[The report](report.mjs) combines the [call verifier](verify.mjs), [independent history and pixel audit](audit.mjs) and sweep. [Recorded measurements](records.json) include both rounds. Prefix tuples give response characters, work opens and asset opens for each of the four earlier calls. Paths affect receipt hashes and token counts. Agent choices can vary. The verifier checks exact saves, permissions, evidence and receipt sets. It does not grade the prose.
