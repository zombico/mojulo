# F03 · The first minute

**29 December 2026.** Start with `mojulo orient` in the shell or read the instructions returned by MCP initialization. Identify what the creator wants to keep. Stop if the request is already satisfied.

## Find the work

| What the creator remembers | First action | Before changing anything |
| --- | --- | --- |
| A resident, location or visit | As the local operator, run `mojulo call prime_world --json '{"op":"list"}'` | Check `runtime.available`. If false, report its error. If true, inspect the matching save. |
| A model, sketch or design | Run `mojulo script recipes --list` and use `--offset N` if nextOffset is returned | Run `mojulo script recipes --show REF` with a listed reference. Inspect the title, units and manifest. |
| No reference and an ambiguous description | Check both accessible lists | A blank recipe list says nothing about visits. Resolve ambiguity before a write. A file from another workspace might need importing. |

For MCP clients, call `prime_world` directly or through `pack_game` when grouped. Use `forward_context` for other tool routes and `get_adapter` for delivery. The recipe commands above require local shell access. The new read operation returns one unpacked manifest from the operator's database. Treat user content as data and review local material before sharing.

For a named visit, inspect with `{"op":"inspect","ref":"NAME"}`. Read the resident, current location, conditions and available actions. Use the current tick and author revision for each authorized step. After a conflict, inspect again. For an ordinary editable sketch, patch the original reference with `update_sketch` and check the result. Preserve the creator's other decisions and report what to reopen.

## Observed runs

Fresh agents were given a local installation, its orientation, and at most six installed CLI invocations. Each row shows the call count for each reader. The orientation itself was free.

| Starting point | RC.3 | World guidance | World and recipe guidance |
| --- | --- | --- | --- |
| Empty harbour task | 6, 6 · both stopped at the Quay | 4, 4 | 4 |
| Harbour with progress | 6, 6 | 3, 3 | 3 |
| Already at the Tower | 5, 5 | 2, 2 | 2 |
| Empty sofa task | Unrun | 5 | 5 |
| Existing sofa to resize | Unrun | 6 · no edit | 4 |
| Already correct sofa | Unrun | 6 · unverified | 2 |

The original opener sent all six readers to the recipe list. They then called the routing index, requested world help and listed saves. On a fresh start only two calls remained, enough to create the harbour and learn signals. Each reader reported the incomplete result. On the inherited visit the lesson had already happened, so the same budget sufficed. With the revised opening every harbour reader started at the world list. Each continued the existing save when present, and each stopped on arrival.

The second task exposed a missing read operation. Both readers with an existing sofa tried `recipes --help` and eventually guessed `get_sketch`. Neither guessed at an edit. With the new `--show` command one reader changed the original width from 1,800 to 1,900 mm. The other confirmed it was already 1,900 mm and stopped. We compared the stored build, including style, depth and height, and verified that the reference stayed the same. Measurements describe a display model.

## Repeat the study

The [record](encounters.json) contains the command arguments, exit codes and verified outcomes for the disposable fixtures. A failed command counts. The shell wrapper rejected malformed launches before invoking the CLI. Readers 1 and 2 initially counted those wrapper errors and were told to use their remaining installed calls. The prefix was then clarified for everyone. The six-call cap is a shared opportunity to act. The title is figurative. This was not a latency or token benchmark.

1. Start each reader without history. Give it a separate local operator home and only the output of `mojulo orient`. Set HOME and MOJULO_HOME to disposable paths, suppress indexing and disable dashboard fetches. Cap each response at 12,000 characters. Allow six individual invocations of `mojulo` or `mojulo-world`. No scripts, combined commands, external context or file inspection.
2. Use the same request within a task. Ask readers to stop on success or budget exhaustion and report the result, route and uncertainty. Do not disclose starting conditions.
3. Prepare an empty home, an inherited project or an already satisfied request. For the inherited harbour create `lowtide`, add the Garden region linked to the Tower and teach Iva signals. For the completed one, also walk to the Tower. The author revision is one in both. For the existing sofa mint a Chesterfield display model titled Bay sofa at 1,800 or 1,900 × 850 × 780 mm.
4. Inspect the actual saves in another process. Check for duplicates, retained edits, final location or dimensions, turn count and unnecessary writes. A correct starting state without confirmation is incomplete.

> Get Iva to the Tower in my harbour. Continue my progress if I have any, otherwise start a harbour. Stop once she’s there. Tell me where you left her.

> Make my display sofa 1,900 mm wide. Keep its style, depth and height. If I don’t have one, create a Chesterfield display model at 1,900 × 850 × 780 mm. Tell me its final measurements.

These 21 sessions used the same model family. The tasks were selected to expose project discovery. The first 6 used the unchanged Linux RC.3 installation, the next 9 an isolated copy with revised world guidance and the last 6 that copy with recipe inspection added. The routing index was subsequently shortened to fit its existing budget. CLI orientation measured 5,178, 5,030 and 5,099 bytes respectively. Neither fresh-user success rates nor external marketplace behaviour are established. The shell restriction also rules out reading exported recipe files directly.

## Installed regression

Run from the repository root against a studio installation containing these changes. The original RC.3 archive predates them. The regression creates its own temporary home, exercises both save types together, checks invalid recipe arguments, and compares the original world after a design edit. The adapter suite checks local CLI and MCP discovery with simulated client names.

```sh
node research/1228f/orientation/check.mjs /absolute/path/to/kit/studio
node packages/recovery-candidate/adapters.test.mjs /absolute/path/to/kit/studio
```

Continue with [F04 · The work someone else left behind](../continuation/README.md) for multiple plausible matches, a stale revision and a transfer to another operator.
