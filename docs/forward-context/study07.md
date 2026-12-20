# Study 07 · Variable resolution after intent is resolved

A mark appearing on the ground can settle a request for a footprint. It cannot settle a request for a transfer instead of an impression, or for unchanged regional softness. This study holds the physical previews constant and varies the information available to a deterministic selector. The objective and candidate actions are supplied. No language model, intent classifier or visual review participates.

## Results

There are 576 paired decisions per policy. Of these, 392 have at least one acceptable preview. The other 184 have no qualifying option in the menu. A selection must satisfy every requested condition. All seven verified policies matched the first acceptable option or abstained correctly on every unlimited decision.

| Policy | Valid | Wrong | Calls | Request + reply bytes | Valid with 5 calls | Valid with 128 bytes |
|---|---:|---:|---:|---:|---:|---:|
| Trust any mark | 350 | 226 | 1,152 | 9,216 | 350 | 350 |
| Abstain on extra requirements | 72 | 0 | 1,152 | 9,216 | 72 | 72 |
| Full preview | 392 | 0 | 1,784 | 976,408 | 392 | 0 |
| Exact drawer | 392 | 0 | 2,890 | 80,095 | 352 | 350 |
| Progressive drawer | 392 | 0 | 2,896 | 70,777 | 352 | 352 |
| Exact for thresholds | 392 | 0 | 2,890 | 75,415 | 352 | 352 |
| Partial host + drawers | 392 | 0 | 1,922 | 32,499 | 382 | 382 |
| Partial host + inline strength | 392 | 0 | 1,784 | 27,559 | 392 | 392 |
| Full host check | 392 | 0 | 1,784 | 28,888 | 392 | 392 |

The last two columns are separate caps per decision. The blind policy still makes 226 wrong selections. All other policies make zero wrong selections under these caps. A budget stop abstains. The 64-byte cap reverses the last two policies on solved count, 338 inline versus 358 compiled. Fixed schemas and numeric formatting matter at this scale.

### What the driver saw

Each preview is local to the current session and ordered by index. The compact reply distinguishes rejection, an unmet check and a satisfied check. All candidate actions here were legal. Only the last two codes occurred. The driver can request the current mark's kind, whether regional softness changed and a strength interval of width 0.1. If the interval straddles a threshold, the driver retrieves the exact scalar. Starting a new preview invalidates the old drawer. A new decision uses a new session.

For example, preview zero of world 58 gives an impression with strength 0.671162042779629. Its band [0.6, 0.7) cannot resolve the 0.65 threshold. The exact scalar does. The progressive policy opened 1,106 detail drawers and needed the exact scalar six times. All 602 transitions from an open drawer to another preview started compact again. The reset is a protocol rule. This measures its correctness, not learned forgetting or reclaimed chat context.

The negotiated host supports kind and preservation. The binder sends their values once and keeps any remaining threshold on the driver. This cut drawer openings to 132, with six exact reads and 42 returns to compact. The inline policy, added after seeing the cost of extra calls, returns a strength alongside a potentially qualifying result whenever the driver has a remaining threshold. This removes the extra calls. The fully compiled host accepts the threshold too and returns status alone. Its reply payload is smaller (1,784 versus 3,623 bytes), but sending the threshold to the host costs more in this encoding.

### Physical setup and controls

The pinned Mandala core supplies four locations (stone, sheltered sand and two exposed sand points), three rain durations (0, 20, 40 ticks of 0.05 s), three coastal softness settings (0.35, 0.84, 1) and two initial sole conditions. These form 72 scenarios. Each offers five ordered alternatives. Try a contact, soften and contact, stiffen and contact, wet the sole at a separate source and contact, or soften then wet and contact. Each runs as an isolated transaction with a verified full-state rollback. Source contacts use ten litres at (−2, 8). Only target marks count.

Eight goals check any mark, transfer, impression, strength at least 0.65, strong impression, unchanged softness, transfer with unchanged softness or strong impression with unchanged softness. Preservation compares the regional value even if the local surface is rigid. The simulation's transfer flag describes the dominant contribution to a mark. It does not establish physical indentation depth. The independent examiner reads original target marks and regional settings directly.

The capability sweep varied all eight subsets of kind, threshold and preservation checks on the host. It used thresholds 0.29, 0.30, 0.65, 0.70, 0.71 and 0.80 for threshold goals. All 13,248 negotiated decisions matched the examiner. These reuse the same 360 preview records. All comparisons are deterministic repeated measures, not independent statistical trials.

### Accounting and interpretation

The session measures compact UTF-8 JSON requests and replies, including the once-per-decision binding. It excludes host advertisements, the shared goal and option list, transport framing, rollback, execution and simulator storage. The full preview carries target samples and marks, not a whole simulator save. The host and controller share a fixed schema. A response over budget is withheld and the session stops. This is a disclosure budget, not an estimate of inference tokens, physical compute or network latency.

Use a resolved predicate when the host can check it. Include a small outstanding measurement when its need is known. Use deeper drawers for uncertainty, exceptions and explanations. Preserve raw evidence independently. The experiment does not evaluate how to discover a new condition from natural language.

## Reproduction

Use Node 24.24.0 in this directory. To regenerate the physics use the original [Mandala.html](https://github.com/zombico/mojulo/blob/fc991e028cd77e44eb8d228dbf2994006895d4b4/docs/cosmos-composition/mandala/Mandala.html) with the pinned byte digest. The portable bundle includes the measured fixture and log so the controller can also be replayed without the simulator.

```sh
node --test resolution07.test.mjs
node run07.mjs fixture07.json --replay log.json > comparison.json
diff -u study07.json comparison.json
```

To create a new recording from the simulation use a fresh directory.

```sh
mkdir run
TABLES=run node run07.mjs /path/to/Mandala.html --record run/log.json > run/result.json
diff -u study07.json run/result.json
node run07.mjs run/fixture07.json --replay run/log.json
```

The CSV uses zero-based world and action indices. Minus one means no qualifying option or no selection. The log records disclosure levels and costs. The fixture holds the physical evidence. In the log, s is a mark status, g a bound check, i the inline result, d a detail drawer, x an exact read and f a full preview.
