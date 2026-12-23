# Bellwater 04 · Reproduction

This source checkout omits generated files. Start with the [branch handoff](../README.md) to rebuild the study in a scratch directory. The instructions below describe the original study package.

Open Game-Director-04.html offline. It opens on Second watch at departure 50 and roll 195. Choose Watch audit for the probe order, Even spacing for the comparison, or click the chart to play an input. The upper chart is a trace viewer. The lower replay runs the original Action Lab modules.

Use Node 24 and Python 3 from the extracted directory. No package installation is needed. The director programs and explanations are fixed inputs. The commands regenerate all scores and the offline viewer.

~~~sh
sha256sum -c frozen.sha
node practice.mjs rook
node practice.mjs tern
node practice.mjs wren
node truth.mjs
node contrast.mjs
node grade.mjs
node evidence.mjs
node findings.mjs
node verify.mjs
python3 build.py
node smoke.cjs
~~~

The original study used separate successor sessions. brief.txt is their commission. Each received only its own filename, the brief and practice command. The three development runs are separate from the 16 initial tests. The four paired challenges are separate from both. twins.mjs documents an exploratory search that informed the additional cases. It is optional and never enters the graded data.

score.mjs holds the initial layouts and operational criteria. contrast.mjs produces the paired layouts. frozen.sha starts with the score, brief and engine digests made before dispatch. Later entries cover the submitted audits, explanations and paired definitions. results.json contains the actual probes, ordered as lane, departure, optional roll, outcome and terminal frame. The maps show all Slip probes, with the first Walk probe counted separately. In each grid, a row is indexed by departure. Each tuple gives a winning roll frame and a flag for a protective win at a departure where the plain run failed. findings.mjs adds arrival measurements. evidence.mjs computes the comparison in the report.

The engine memoizes movement relative to launch for each lane and relative roll. These layouts only vary cover and beam parameters. Spawn is safe, the grounded actor is initially at rest and idle does not spend stamina. Each lane has an unobstructed centreline. Batch runs remove the per-tick copy in memory on a privately owned state. verify.mjs compares motion, protection, cover and terminal results with the original kernel on seven controls per scenario and all 195 protective rescues in pair 74. It also runs those rescues again without protection. The script reports 579 checks including 195 counterfactuals. smoke.cjs exercises the embedded viewer using a simulated DOM. Browser interactions have not been manually playtested.

Original modules kernel.js and cards.js came from the Mojulo default-branch Action Lab snapshot retained in Game Director 03. The historical 3.3 tag was not verified. The original five-layout study supplied C.json, lab.mjs and rules.mjs. The viewer wraps modules for offline use. See LICENSE and NOTICE. No repository or running service changes are included.
