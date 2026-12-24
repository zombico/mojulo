# Game Payload 01–25 · first consolidation

**For the next operator** read [HANDOFF.md](HANDOFF.md) and the [per-game ledger](COVERAGE.md). Start with Mech Battle Kai. For a designer working independently, share only the packet produced below.

Base [1223-consolidated at 695830d](https://github.com/zombico/mojulo/commit/695830d3409f4948611e73e4f2570a02345d9cd1). This research package adds no runtime dependency. It preserves headless experiments, selected design notes and output fingerprints. It omits the presentation pages, browser checks and generated runs. References to viewing or opening earlier demos in study notes describe the original experiments.

## Run from this directory

Use Node 24 (verified with 24.24.0). No install. Run only trusted studies. Some harnesses execute submitted JS directly. Temporary folders isolate files and do not sandbox code.

```sh
node replay.mjs 01 06 11 25
node replay.mjs
KEEP_REPLAYS=1 node replay.mjs 15 25
node launch.mjs mech-battle-kai
```

The first command checks the named rail baseline and the history fork. The second runs 22 groups, checking 61 JSON outputs against the original SHA-256 values in [suite.json](suite.json). The third prints a retained directory containing generated data. Study 15 automatically runs 14 to reconstruct its control. Use 17 for the combined 17–20 series. The last command prints a new packet directory. Run without a card to list valid IDs. The packet includes the full lab and its other cards, so this is a rail-informed condition. It has no prior solutions, scores or held-out tests. Supply a separate work context if isolation matters.

The runner checks [the three repository inputs](sources.json) before copying them to scratch. The experiments share the repository versions of cards, kernel and Groundfall. No study writes into the checkout. A hash mismatch means investigate the first differing state, including Node version, ordering and float serialization. Keep the original pins for historical comparison. To test changed mechanics give the new version a distinct run and describe the behavioral difference.

## Where to look

| Study | What it tests | First generated evidence to inspect |
|---|---|---|
| 01 | Jump carry and early release, five-card hook and failed escape search | results, recast, plays, designs, facing, angles |
| 02–05 | Independent stick allocation, limited sight, tracking and switching between inhabitants | 02 tests, 03–05 results, 05 forks and motives |
| 06 | [Bell Diver](study06/design.md) turns incoming ammunition into a way across a gap | rails, tests, transfer |
| 07–10 | Equal spending limits, selective borrowing, interrupted input, controller delay and brake repair | 07 stress, 08 checks, 09 audit, 10 results |
| 11 | Named 60 Hz bodies, turn, braking, gait, landing and 7,248 support poses | measurements, phases |
| 12–15 | Equal top speed, water pushing sideways, then ground failing under pressure | 13 foot, 14 width, 15 timing and adapters |
| 16–20 | Same adversary, different bodies, spacing, late cues and pilot changes | 16 delay, 17 edges, beats and trials |
| 21–22 | Practice, coasting after release, teaching with room layout | 21 swap and coast files, 22 data |
| 23–25 | A place after decades, inherited technique and an unobserved move | 23 exact, 24 outcomes, 25 history, paths, results and fork |

For 11, face is the first tick reaching 90 degrees. Travel is when residual forward speed drops below 0.000001 m/s. Guard measures first legal activation after impact. The pose solver reads the resolved root. It cannot push the player. For 17 the body order is Shorebird, Split Cane, Hawser. Each row in trials contains one deterministic bout. Pilots have privileged access to simulation state. The simulation can demonstrate a viable action window. A human must still judge whether the cue is readable.
