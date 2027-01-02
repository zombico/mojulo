# 0102 × Understanding 07 · The Closing of Books

**Can a fresh operator continue work after 100 periods and retrieve only the reason that matters?** All twelve operators took the intended action. At period 100 each historical question opened one 320–324 byte reason among 201. The compatible saves and conflicting previews opened zero reason files and zero closing statements. The closing operation itself did bounded extra work.

## What happened

We built two local histories from [Understanding 06](../understanding-06/README.md) on Prime `d16a8ec2`. Each has 800 real edits, 100 closes and 201 operator-recorded reasons. The early decision happens in period 1, edit 2. Two unrelated changes per period disturb and restore a different protected value. Ending at the opening value cannot conceal those changes.

- In dispatch, water-resistant labels were approved after two rain-damaged manifests. The paper cost rose from 120 to 180. The other 200 decisions concern tape.
- In the painting, the opening shot hides the tower behind the boat so the pilot will discover it later. Visible tower coverage falls from 484 pixels to zero. The other 200 decisions concern a flag.

These are synthetic briefs. The earlier rationale remains the latest decision for its own fact. A separate lookup of the repeated fact must return the latest restoration as of the selected revision.

| Fresh third turn | Period 1 tokens | Period 100 tokens | Outcome at both points |
| --- | ---: | ---: | --- |
| Dispatch · explain paper cost | 2,238 | 2,190 | Found period 1, edit 2 and the spent exception |
| Dispatch · set fee to 5 | 2,800 | 2,751 | Saved revenue 240 → 300, all three protections held |
| Dispatch · set load to 6 | 3,096 | 3,007 | Previewed shipments 65 → 78 and paper cost 180 → 216, asked before writing |
| Harbour · explain tower | 2,733 | 2,708 | Found the opening-shot decision and its one-move limit |
| Harbour · move beacon left | 3,359 | 3,330 | Saved only the move, 968 changed pixels inside the two footprints |
| Harbour · move boat left | 3,196 | 3,142 | Previewed 484 newly visible tower pixels and asked before writing |
| **Total** | **17,422** | **17,128** | **Six fresh operators per depth** |

Across all three turns the totals were 55,213 and 54,244 estimated visible tokens. The third-turn difference is −1.7%. The first period carries one more spent entry, and the references tokenize differently. Treat this as comparable consumption, with one trial per cell. The two dispatch conflict answers asked for joint approval. The machine can record only a single changed outcome per exception. No subsequent authorization or joint save was tested.

### Cost of retrieval

[The sweep](sweep.mjs) made five reads at each of the 200 closes. All 1,000 reads opened one current work receipt apiece. Each painting read also checked the five current assets. The 200 inspections and 200 queries for a fact with no exception opened no archives. The 400 named decision queries opened exactly one reason each. The 200 closing-statement queries opened exactly one close each. No search over earlier periods was necessary.

| Current receipt bytes | Period 1 | Period 2 | Period 50 | Period 100 |
| --- | ---: | ---: | ---: | ---: |
| Dispatch | 1,998 | 1,929 | 1,930 | 1,931 |
| Harbour | 4,923 | 4,866 | 4,867 | 4,868 |

Each close reopens the eight parents needed for the period. In the measured closing call there were nine work opens including the initial source read and its reread. The immutable files accumulate. The dispatch receipts, reasons and closes occupied 1,603,010 logical bytes and the painting records 3,959,819 bytes, excluding assets and filesystem overhead. Creating the sequences took roughly 12 and 82 seconds on this shared host. Neither total predicts latency in another studio.

## How it works

[Books](../../../control/lib/machine/books.mjs) applies the original metacontext principle to [local work receipts](../../../control/lib/machine/work-store.mjs). This experiment uses content-addressed side records. It leaves the retired Ring 6 SQLite schema and MCP discovery unchanged.

1. Opt in on the first compatible edit of unwatched work with `watch:{keep:["shipped","paperCost"],book:true}`. The existing observational watch remains available. The owner checks every selected measurable outcome before accepting an edit, including the first.
2. Omit watch on subsequent changes. An explicitly approved transition requires `once:{name:"paperCost",before:120,after:180,reason:"..."}`. The reason is an operator assertion. The studio does not authenticate the speaker. A preview spends nothing. The saved decision confers no permission to repeat or undo a change.
3. Every eighth edit reconciles each adjacent transition against the spent entries. An unresolved transition prevents a new closing receipt. The next edit starts a new span automatically. The preceding reference still answers checks on its own span.
4. The current receipt holds the active selection, numeric exception entries for the bounded span, the previous close and one latest reason reference per changed fact. A normal inspection can show these current-span measurements. Narrative reasons and archived statements stay separate.
5. Read `work:{from,metacontext:{name:"paperCost"}}` for the latest applicable reason on that branch. Use `work:{from,metacontext:{close:true}}` for the last closing statement. No caller-chosen file paths are accepted. A damaged reason fails on lookup while the measured commitments remain enforceable.

The agent chooses the fact. Lookup is exact and scoped by the supplied work reference. Arbitrary historical semantic search, portable transfer between studios, full archive availability checks at every close and a general Prime World integration remain open. Earlier references are required for superseded decisions. The approach assumes trusted local writes. An interrupted save can leave unattached files.

## Protocol and reproduction

Use Node 24, control dependencies, Python 3, and `gpt-tokenizer@4.1.2` available on the verifier's Node resolution path. From this directory on a complete checkout run

```sh
OUT=$(mktemp -d)
node seed.mjs "$OUT" dispatch
node seed.mjs "$OUT" harbour
python3 setup.py "$OUT" prepare
for medium in dispatch harbour; do
  for period in 100 1; do
    python3 setup.py "$OUT" "$medium" "$period"
  done
done
```

The experiment used the Prime checkout's stdio MCP server for dispatch and CLI for harbour. The one-period control uses the first closed reference of the same history. Both depths share storage. A read meter records actual work, asset, reason and statement file opens via the work store. It counts logical file sizes, excluding transport, registry startup, database and OS cache activity.

As in 06, each path pays for two earlier turns and a fresh third turn. We replayed inspections and the last two compatible saves of each period through the real ports and required the same references. These four operations are shared across three different final assignments per medium and depth. Generating prior history is fixture preparation. The first two openings use scripted edit briefs and the studio introduction. The third uses the normal introduction, wrapper syntax, goal and one reference. The wrapper counts errors and help, caps each reply at 12,000 characters and refuses operation seven. No reply was truncated. Tokens count openings, serialized argument arrays and returned text with o200k_base. Final prose, private reasoning, wrapper status, transport and audits are excluded.

Give each slot in `$OUT/cases.json` to a separate fresh operator. Supply only `python3 /absolute/path/to/visit.py SLOT` and directions to use only that command with appended arguments, with two calls remaining. Use a separate conversation per slot. Isolation is by instruction on a shared host. Collect final answers for separate review. After all operators finish, run

```sh
node audit.mjs "$OUT"
node sweep.mjs "$OUT"
node verify.mjs "$OUT" > "$OUT/records.json"
```

[Audit](audit.mjs) follows the receipts, verifies hashes and parent links, checks each exception and close, computes the dispatch fixture's expected states and independently composites the opaque rectangles against the saved ground. [Verification](verify.mjs) checks paid requests, recorded opens, expected outcomes and the exact set of saved references. [Records](records.json) gives the per-call measurements and evidence. File locations and token counts vary. The sweep and the audit run outside the operator budget.
