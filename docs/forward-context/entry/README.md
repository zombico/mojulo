# Forward Context 4.0 · First interface preview

Open Forward-Context-4.html for an offline walkthrough. Choose the shelter, make one decision, then delegate the rest. Try the read-only provider to see how the available actions change. The browser explores recorded paths. The Node CLI drives the simulation.

## What an agent sees

Start with a goal, a list of actions the machine can perform now, and a statement of what the operator can rely on. Ask for the map when a relationship matters. If a decision is pending, put that decision first. The opening command performs discovery and does not create a session.

| Command after node fc.mjs | Effect |
|---|---|
| No arguments | Discover two goals or recover the current checkpoint |
| map | Inspect the description, task requirements, bindings and gaps |
| skill | Inspect the installed rule's input, output and scope |
| depth | Read depth in a separate fresh world at (5, 3) |
| rain | Open the first decision and persist checkpoint 0 |
| decide 0 F | Answer the first interrupt by predicting the opposite region |
| auto 1 | Let the installed rule answer the remaining interrupts from checkpoint 1 |
| verify | Rebuild the simulation and compare the complete saved take |

## Run it

Use Node 24 from this entry directory. No packages or network access are required.

~~~sh
node fc.mjs
node fc.mjs map
node fc.mjs rain
node fc.mjs decide 0 F
node fc.mjs
node fc.mjs auto 1
node fc.mjs verify
~~~

The second bare invocation recovers the pending packet F4420 in a separate process. The first logged decision survives. S follows the previous rain. F predicts the opposite side. The four digits count flips in four successive groups of four ticks, oldest first. Checkpoint numbers count saved commands. They differ from world revisions, simulation ticks and the number of decisions a delegated command handled.

The current working directory owns one .forward folder of numbered snapshots. To start a new session use an empty directory and invoke the same fc.mjs by absolute path. Keep the original directory for replay. The CLI refuses stale checkpoint numbers and different writable providers. A blocked request exits with code 2. Invalid commands or inconsistent state exit with code 1. The files are trusted local data with consistency checks. They are not authenticated.

Use FC_PROVIDER=readonly or FC_PROVIDER=mandala in a fresh directory to change the default columns provider. Only the first two commands below are expected to succeed.

~~~sh
FC_PROVIDER=readonly node fc.mjs
FC_PROVIDER=readonly node fc.mjs depth
FC_PROVIDER=readonly node fc.mjs rain
~~~

## What changed since Rain Pavilion

The entry point uses the Study 19 resolver, the pinned 0.1.0 catalogue and a live mojulo/1 description. The two task declarations live in manifest.json. The runtime binds the resolved profiles before world replay. The small depth route exercises a real observation without asking for edit access. Both goal names and handlers are authored here. General natural-language routing, automatic extension discovery and production installation remain open.

The IRQ engine plans from prior weather. A pending packet reports planning evidence only. After the final decision the adapter runs the world, checks each tick and cross-checks six MMU pages. Boot labels stored results as saved. Only verify replays all observations against a fresh world. Pausing stores decisions and reconstructs state from the seed. It does not freeze simulation RAM. The installed JavaScript extension is trusted. The optional depth read always describes a separate fresh world.

## Validation

All 42 terminal paths permitted by the six-interrupt limit on the fixed pilot were replayed on the column world, covering 83 total states. Outcomes ranged from 353 to 653 protected ticks out of 720. The installed rule chose F, S, F and matched the best observed outcome. No claim of optimality on unseen storms follows. The full Mandala provider also produced 653 with that rule. This is a test of the interface and replay. No new agent usability trial was run.

~~~sh
node --test test.mjs
node preview.mjs
cd ../start
node --test checks.test.mjs
~~~

The preview generator writes preview.json and Forward-Context-4.html. The first-boot notes in ../start/README.md describe the earlier operator trial. The optional prepared endpoint in start/terminal.mjs lets the interface reuse its discovered provider and minimum binding. No public CLI or remote branch has been changed.
