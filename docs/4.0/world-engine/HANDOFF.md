# Start here · Bellwater World Engine

This is the working handoff for a new intelligence. The branch starts from Mojulo 4.0's [1221 consolidated baseline](../MOJULO-4.md), commit `ed607def1415134bbcd6b394eca8bb50f33453f4`. The reference implementation is local to this folder. The control plane, published package and 4.0 baseline runner have no dependency on it.

## First ten minutes

From the repository root, use Python 3.11+ and Node 22+ on PATH. No npm or pip install is needed here. Use a disposable state directory and run without Python optimization.

```sh
cd docs/4.0/world-engine
python verify.py
python regression.py
state=$(mktemp -d)
python world.py --db "$state/bellwater.db"
python world.py --db "$state/bellwater.db" catalog
python world.py --db "$state/bellwater.db" --session 1 review private
python world.py --db "$state/bellwater.db" status
```

Expect a proposed screen of `000200111121`. The authoritative screen should still be `000000010101`. Restarting the process should preserve the proposal. The supervisor owns the adjacent .host file. Do not commit keys or live databases. See [README](README.md) for publication, decline, handoff and weather commands. When using a custom database, point the host argument at the matching key.

## What to preserve

- A world has one resident Stand. The active wielder supplies intent. A successor inherits installed capabilities and a fresh generation. A previous session or ticket cannot commit.
- The host alone publishes a verified change to the authoritative revision. An inferred preference does not grant authority. The local file grant assumes trusted filesystem access.
- An unchanged dependency can reuse a receipt. Changed weather invalidates the local proposal. Unknown objectives request a capability. A missing objective requests direction.
- Keep insufficient evidence separate from infeasibility. The latter needs exhaustive failure or a valid bound. Bellwater's bound relies on additive opaque geometry.
- New history does not automatically become a ranking policy. The current 12,288-case experience directory is built once from the included archive. Review logs and installed weights persist separately.

## Read in this order

1. [Runtime notes](Mojulo-World-Engine-0.1.md) and [4.0 responsibilities](../ARCHITECTURE.md). Use [world.py](world.py) for discovery and [runtime.py](runtime.py) for revision, session, cache and publication rules.
2. [stand.py](stand.py) holds the four-op interpreter. [bellwater.py](bellwater.py) owns the instrument vocabulary, memory paging and local ranking. [geometry/live.mjs](geometry/live.mjs) connects the mask search to an independent full-mesh publication check.
3. [Shrine 38](evidence/Benevolent-Shrine-38.md) explains why the best aggregate score can fail a single bearing. [Shrines 39–41](evidence/Benevolent-Shrine-39-41.md) compare paging policies and record the cold boot experiment. Historical reports describe their original packages. The current replay command is below.
4. [Cold boot record](evidence/cold.jsonl) contains the two operators' original commands and receipts. The study CLI in evidence/boot is a replay fixture. Start new work at the top-level world.py.

## Acceptance and evidence

Run `python evidence/reproduce.py` here to regenerate the old studies in temporary storage. It compares the regenerated archive, summaries, 16 recorded command receipts and 480 search references. This replays choices already made. It does not recruit new agents. The live regression covers 160 weather conditions and three objectives, with 411 qualifying proposals and 69 proofs of infeasibility. Those proposals precede the current incumbent comparison. Do not claim 411 world publications.

The machine checks establish local behavior and reproducibility. No visual, acoustic or production safety claim follows. The 4.0 integration check in [the baseline](../MOJULO-4.md) is separate. Keep research-only work isolated until its integration path is agreed.

## Recommended next change

Extract a world adapter only after adding a second site. Start by testing a geometry revision change with the same site name. The active design fingerprints the implementation and refuses writes when it changes. It has no migration path. Pin the existing Bellwater outcomes before splitting the host. Require the next adapter to supply its own validity bound or return insufficient evidence. Track which observations survive a geometry change, invalidate stale tickets, and leave preferences separate from permissions. Bring this into the control plane only after the host can operate both fixtures without site-specific branches.
