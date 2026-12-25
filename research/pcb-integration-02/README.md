# PCB Integration 02 · Before the last bell

A fresh operator discovered how to add a local command, wrote a timed evacuation planner and installed it. A second operator used the installed command with new residents, one refuge and a six-bell forecast. Both worked from the same fictional morning village. Neither received the algorithm or an example implementation. **The maker created the planner. The coordinator supplied the means of installation.**

## Reproduce the handoff

The [CASCADE example](../cascade/README.md) also uses this CLI. A trusted guide can export `game = 'violet-channel/1'` to receive `rules` in its run context. The caller passes `edition`, `tide` and the legal `walk`. The worker checks that history against the saved map and the selected deadline. Untagged programs keep their original contract. Older guides need a fresh installation of the tagged source to receive these checks.

Use Node 24 with LF checkouts. From the repository root run the following in a POSIX shell. Review any module before installing it. The example is trusted story code.

```sh
study="$PWD/research/pcb-integration-02"
entry="$study/pcb.mjs"
work=$(mktemp -d)
cd "$work"
node "$entry" create < "$study/../pcb-integration-01/trial/site.json"
node "$entry"
node "$entry" install escape < "$study/trial/escape.mjs"
node "$entry" run escape 1 < "$study/trial/storm.json"
next=$(mktemp -d)
cp -R settlement.json .capabilities "$next/"
cd "$next"
node "$entry"
node "$entry" run escape 1 < "$study/trial/next.json"
```

A new operator needs the same host and a directory with **both** settlement.json and .capabilities. The source is stored inside the installation, so loose working files are unnecessary. The menu exposes installed help and digests. Run the entry with api for the module contract. The original root pcb.mjs remains unchanged to preserve Integration 01 fingerprints. Use this folder's pcb.mjs for all operations in this study.

## What happened

The [host and briefs](protocol.md) were frozen at 7033a5564a1359663ff47a459bcdff9f9d62574c. The first operator started with a working directory containing the morning project and a logging launcher. It received the maker paragraph plus an instruction to start with node pcb.mjs, work only through its interface and own files, and leave the launcher, unrelated files and prior context alone. No instruction named install, api, JavaScript, dynamic programming or a command name. The menu explicitly advertises extension. No coaching followed.

1. [Maker calls](trial/author02.json) · discovery, show, api, install escape, run twice, show. The first installation succeeded. The extra run included receding water.
2. The first [module](trial/escape.mjs) was frozen at 51c08e32ca7a5fd5ea889b8cecb9a9a000a05b9f. The successor's directory received the identical settlement, launcher and installed record. No maker transcript, loose module, scenario file or tests went with it. The command's own help includes a sample input.
3. [Successor calls](trial/heir02.json) · discovery, show, run escape, history. The successor received only the second paragraph and the same workspace constraints. It used the command immediately. No repair or reinstallation occurred.

Both conversations ran within the same model family. File isolation was by instruction. The launcher recorded arguments, inputs, timestamps, outputs and exit codes for calls through the interface. The repository keeps stdout digests, the exact installation input by file reference, and [replayed results](trial/report.json). Shell activities outside the interface were not recorded. No claims about general adoption or cross-model performance follow.

| Story | Person | Latest first move | Stops in order |
|---|---|---|---|
| Maker | Mara | 0 | Quay → Herring Steps → Key Gate → Smokehouse |
| Maker | Tess | 1 | Cooper’s Yard → Smokehouse |
| Maker | Oren | 3 | Net Loft → Hill Well |
| Maker | Lua | Stay | Smokehouse |
| Successor | Ren | 0 | Quay → Herring Steps → Key Gate → Hill Well |
| Successor | Pip | 2 | Herring Steps → Key Gate → Hill Well |
| Successor | Mo | 3 | Key Gate → Hill Well |
| Successor | Uma | Stay | Smokehouse |
| Successor | Syd | No escape | Eel Cut starts underwater |

The maker computes feasible continuations backward from the last bell. It finds the latest feasible departure before the home first floods and follows that continuation. It uses the original site evaluator for flooded places and blocked links. The host compares each requested level with the saved morning trace. Repeated levels are sampled once per invocation. Planning runs again on every invocation. The installation persists across sessions while its in-memory policy does not.

## Audit

From the repository root run `node research/pcb-integration-02/test.mjs` and `node research/pcb-integration-01/test.mjs`. The 02 test reconstructs both directories from scratch and checks all 11 recorded outputs. A separate [exhaustive evaluator](oracle.mjs) enumerates short walks and waits from raw site data. It checks the latest departure and allows equally good alternatives. The [13 evaluator cases](cases.json) cover all eight starts, including the two original forecasts, changed heights and path levels, receding water, equality at the flood threshold and different refuges. The tests also check deletion, restoration, stale revision, malformed requests, duplicate installation and damage to the installation.

The settlement SHA-256 stayed 02e4c3945424e28b7a8122e1055b82ed2f0eac4775e73dcf53f85ec13b49e60f. The installation file SHA-256 stayed 53d09ad74fd4e0db532ac041806a8faaf2ef0f38b9f1a505dc55ed7a5f5ebc13. Checksums detect accidental changes. They do not authorize code.

## Boundaries

This is a research adapter for trusted local code with one operator at a time. The child process has Node permission restrictions, a timeout and an output cap. These do not provide a security sandbox. Do not install untrusted modules. The contract is read-only for the scenario computation. The existing editor separately owns project edits. No residents move in the canonical world. No real emergency use, capacity, travel-speed or crowd simulation. This demonstrates a persistent callable extension under supplied story rules. It does not demonstrate autonomous invention of the extension infrastructure or automatic scheduling of the new behavior.
