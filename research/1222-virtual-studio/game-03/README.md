# Reproduction

This source checkout omits generated files. Start with the [branch handoff](../README.md) to rebuild the study in a scratch directory. The instructions below describe the original study package.

Open Game-Director-03.html locally. Start on Night shift. Compare Plain at 68 in Reed and Second audit. Then try Roll 195 in Second audit and Roll 220 in Original. Under Heavy cargo the escalation deliberately leaves the controller unchanged.

The viewer wraps the original Mojulo kernel.js and cards.js from control/lib/graph/gameworld/feel in the Game Director 02 snapshot. LICENSE and NOTICE accompany them. No dependency installation is needed. Use Node 24 and Python 3. Run from the extracted directory.

~~~sh
node try.mjs
sha256sum -c frozen.sha
node grade.mjs
node stress.mjs
node sweep.mjs
node final.mjs
for index in 0 1 2
do
  node transfer.mjs "$index"
done
python3 build.py
node smoke.cjs
~~~

Regeneration can take several minutes. The director responses are frozen inputs. brief.txt and packet.json are the actual first-round handoff. Each named director was asked to use only those two files and the command in the brief. reed.json, briar.json and larch.json contain proposals and self-reported candidate values. order.txt is the separate fourth handoff, with watch.json as its answer. No human preference or actual perception test took place.

## What runs

- A through E are the five original yard files. fifth.json holds the Pole Vault patch. rules.mjs and lab.mjs come from the earlier study.
- setup.mjs defines changes and practice probes. The batch version removes a per-tick state copy in memory. Each trajectory owns its state. The viewer always uses the original step. grade.mjs checks 306 complete boundary traces against the unmodified step. final.mjs compares all 550 plain and single-roll checks for the fourth repair against the original step. All transfer grids use the batch runner.
- criteria.txt was frozen with the setup and packet before responses. The check uses the longest consecutive run within each range. Zero means no winning inputs. The untouched route must preserve the changed world's tested outcomes. core.mjs implements the checks and patch types. The one-frame stress test shifts departure and all input times together and leaves the bell fixed.
- Results live in results.json. stress.mjs widens the patrol tests. toll.mjs evaluates two beam edges. sweep.mjs tests the original beam width. final.mjs verifies the final alternatives. transfer.mjs records all successful roll scripts conditional on departure. landscape.py draws their maps. build.py embeds them. smoke.cjs exercises the offline script in a simulated DOM, including free movement. A real browser playtest is outstanding.
- No x coordinates change on automated runs. The landing board is a 6 cm slab. The torn awning repair sets effective cover, without simulating fabric. Cargo stacks are restacked to a new effective height. The pit edit moves the landing boundary. The heavy load changes available air jumps to zero. Ebon's second beam phase remains at the changed value through every repair.
