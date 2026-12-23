# Bellwater 1223 · Same screen, different answer

**The installed screen already meets the rain requirement after the wind turns.** The alternative still wins the built-in ranking that rewards speech obstruction. The director never selected that preference. See [the private handoff](SUCCESSOR.md).

## What the operator found independently

A fresh conversation received [the commission](1223-Start.md) and the pinned 1222 baseline. It chose the 25° to 35° edit with slope 1.8 and height −0.22 m. It ran the original search and checked both designs against the full mesh. Its [first judgment](first.md) and [trial](trial.json) were committed at 184fc89af381839f7973aad29ff64e39c793eb35 before access to the [second reading](1223-Review.md). That reading is reproduced verbatim from the preparation packet. Its archive and replay paths refer to the packet.

The brief explicitly supplied a handoff and a private review. The operator identified an ambiguity in “private”, the misleading persistence of a design code, and the possibility of retaining evidence per instrument. The same operator's [reassessment](second.md) drops an unnecessary fresh search and adds a visibility check. Those changes followed exposure to the experiments. Isolation was by instruction on a shared filesystem. This one trial cannot establish a general tendency.

| At 94 paths per bearing | Installed | Alternative |
|---|---|---|
| 25° | 91 / 103 / 117 · fails | 117 / 117 / 117 · passes |
| 35° | 104 / 117 / 114 · passes | 117 / 117 / 114 · passes |

The two weather states yield the same candidate code and opposite answers to “does the installed screen pass?” Without a host snapshot the historical record fits either. The observer held in both cases. With a snapshot and no notification, it found two missing measurements and requested a grant. It never relies on receiving a notice.

## What changed in the branch

The operator implemented [a selective full-mesh reader](measure.mjs). The coordinator added [a separate notebook](compare.py) and [the comparison tests](test.py) against the [protocol](protocol.md). The host, solver, default runner and publishing rules are unchanged. The new reader compares the installed screen with the fixed trial alternative. It cannot discover a better screen or issue a ticket.

| Two-screen comparison | Fresh instrument calls | Retained | New sample payload |
|---|---:|---:|---:|
| Initial | 6 | 0 | 1,232 B |
| Bearing only | 2 | 4 | 430 B |
| Height only | 2 | 4 | 405 B |
| Slope, bearing and height | 4 | 2 | 838 B |
| Return to initial weather | 0 | 6 | 0 B |

A clean comparison takes six calls each time. The bearing edit reduces the primary sample count from 3,810 to 702 and ancillary probes from 48 to 6, computed from instrument loops. Both approaches still build two meshes. A verified comparison reads two host snapshots and six cache records, checks the model and starts Node for version identification. Payload counts include serialized sample keys, values and checksums. They exclude SQLite overhead, scope and grant records. The test notebook occupied 24,576 bytes. Evaluator checks run separately. No timing or end-to-end search speedup is claimed.

Returning to 25° initially failed because the seed encoded 25 and the weather command stored 25.0. Normalizing numeric inputs before lookup fixed the false miss. Conversely, at height +0.21 m the alternative still blocks 160 paths while the installed count changes to 49. Both speech results need fresh support.

## Replay

From this folder use Python 3.12 and Node 24, without Python optimization. No installation required.

    python3 -B ../../docs/4.0/world-engine/verify.py
    python3 -B ../../docs/4.0/world-engine/regression.py
    python3 -B run.py ../../docs/4.0/world-engine
    python3 -B check_fields.py ../../docs/4.0/world-engine
    python3 -B test.py

See [the worker checks](fields.txt) and [the evaluator trace](results.json). Tests use disposable worlds. The original verification suite includes isolated publication tests. The commission trial and comparison do not publish. Each successful comparison in the trace is checked against both uncached direct geometry and the mask path. They share a scene and can share defects. The tests also cover a higher threshold, a corrupted sample, an exhausted grant across two handoffs, stale session and ticket rejection, and a handoff during measurement. The rejected late attempt consumed two calls and wrote zero samples. Its duplicate consumed zero.

## Start a separate demonstration

Run in this folder with a fresh scratch directory. The weather command is a supervisor edit on this disposable fixture. The comparison itself reads the world in SQLite read-only mode.

    engine=../../docs/4.0/world-engine
    work=$(mktemp -d)
    python3 -B "$engine/world.py" --db "$work/world.db"
    python3 -B compare.py "$work/world.db" "$work/notes.db" --grant initial --budget 6
    python3 -B "$engine/world.py" --db "$work/world.db" --session 1 --host "$work/world.db.host" weather 1.8 35 -0.22
    python3 -B compare.py "$work/world.db" "$work/notes.db" --grant edit --budget 2
    python3 -B compare.py "$work/world.db" "$work/notes.db"

Only a trusted serial supervisor assigns unique grant IDs. Omit the grant to inspect inherited evidence. A budget is an all-or-nothing ceiling on missing instrument calls. Reservation precedes dispatch. Failure or exhaustion consumes the grant. Preserve the notebook across restarts. Keep it separate from world databases and host keys. Its checksums detect accidental damage to sampled values. They do not authenticate files or prevent a caller from minting another ID. The reader trusts live host snapshots and fixed local code. A stale host masquerading as live, concurrent writers, crash recovery, geometry migration, other sites and the integrated control plane remain untested. Keep this implementation local to Bellwater.
