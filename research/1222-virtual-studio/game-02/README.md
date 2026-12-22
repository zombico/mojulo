# Bellwater · Replay and reproduce

This source checkout omits generated files. Start with the [branch handoff](../README.md) to rebuild the study in a scratch directory. The instructions below describe the original study package.

Open Game-Director-02.html locally. The offline exhibit uses the original kernel with imports wrapped for the browser. The automated check runs it against a simulated DOM. A human browser playtest is still outstanding.

## Files

- commission.txt and A.json through E.json hold the shared commission and independent responses. assignments.md records the movement briefs in order.
- kernel.js and cards.js are unmodified Mojulo modules from control/lib/graph/gameworld/feel, with NOTICE and LICENSE. lab.mjs supplies the prior body and four cards. fifth.json supplies the new rail.
- rules.mjs supplies the yard rules and input scripts. No network or installation is needed. Use Node 24 and Python 3.
- The batch runners remove a per-frame state copy in memory for speed. Each trajectory owns its state. batch.mjs compares 300 complete traces with the original step. The delayed probes verify every stored success with the original. smoke.cjs checks the viewer using the original step for one example in every cell, route and delay, plus authored cases.
- matrix.json stores the baseline. Each lane contains a plain run and five lists with 120 entries each. The first character encodes ferry, water, beam or timeout as F, W, B or T, followed by the zero-based terminal frame. The optional pulse field advances sentry phases for a representative script. Those diagnostics are separate from delayed starts. delayed.json holds the 50-frame wait and waitNN.json the other nonzero waits. The delayed files store first witnesses only. tests.json contains targeted finer probes. tune.json records the diagnostic search for the toll. No tuning edit was applied.

## Protocol

From the chosen lane at y = −7.5, hold positive Y at 127. Each 60 Hz tick moves the body before testing hazards. Water is lethal at floor contact. A shelter suppresses sentry hits. A beam catches unprotected feet below its height in the rectangle during its active interval. Dodge protection uses poseOf. The ferry triggers at y ≥ 7. Water and beams take precedence. The last tested frame is 299.

Baseline starts use 0, 2, …, 238. Five families are held jump, held jump re-pressed 19 frames later, one roll, held jump re-pressed 61 frames later and held jump re-pressed at offsets 19 and 65. Re-presses release for one frame. A script may end before an input occurs or the controller may ignore it. 601 scripts per lane × 50 lanes gives 30,050 baseline tests. Additional phase checks are counted separately. Delayed starts prepend idle frames and use the same input offsets relative to departure.

The following commands regenerate the data and viewer from frozen submissions.

```sh
node batch.mjs
node test.mjs
node tune.mjs
node delayed.mjs
for frames in 10 20 30 40 60
do
  node wait.mjs "$frames"
done
node audit.mjs
python3 scores.py
python3 identity.py
python3 build.py
node smoke.cjs
```

The sweep and viewer checks can take several minutes. scores.py prints wait, original coverage, exchanged coverage, best score, ties including original, number strictly above original and total runner count including phase probes when applicable. identity.py prints coverage by controller and the best assignments. The source snapshot is credited in Game-Director-02.md.
