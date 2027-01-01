# 1231 × 12 · The Machine That Knows Its Shape

31 December 2026 · [Plan](../../../docs/4.0/1231.md) · [Measured results](results.json)

**Pixel hypothesis.** An edit can change what a player can do while leaving the current display exactly as it was. Determine separately what is installed, what ran, which rule changed, what a player can see, and what the renderer decided to redraw.

**What reached the screen.** The inherited game used to project its floor without its pickups. In this checkpoint Earth passes the remaining collection to the resident projection. A marker is drawn from its current XY and slot, outside the collision list. It disappears when collected. The studio's UI design sheet still has exactly the 11 image hash. The new evidence comes from the game renderer. The marker is new artwork for the inherited greybox. It does not recover the original game's full environment or HUD.

## Findings

The private 4.0.0-rc.4.1231.6 install listed 103 public tool handlers under the local profile across five pages. The live flat list matched all names and required fields. Prime World exposed 20 operations. A removed handler changed the count and stamp. A replacement handler changed only the stamp. Both were detected. The inventory is derived from registered functions, current pack and role filters, schemas, handler code and the runtime check. A stamp covers that surface. It cannot attest to unchanged transitive implementations or the availability of every optional worker.

Two scripted six-call visits used real CLI and packed stdio MCP on private copies of the 11 seed. No model inference was used in the visits or gameplay. We exercised **two** public tools, five Prime World operations and one sketch edit. The remaining handlers were not exercised by these visits. The request already identified the references. No new fresh-agent or unaided-discovery score is claimed.

| Step | What was observed |
| --- | --- |
| 1. faculties | Looked up the installed prime_world schema and inventory stamp. |
| 2. list | Checked runtime readiness and the existing journey save. |
| 3. previewRefresh | Discovered editable fields using 29 trial compilations. |
| 4. update_sketch | Set the third pickup's X coordinate from 28.358 to 21 metres. |
| 5. witness | Used seven trial compilations, reused 16 field results and retested six. Compared landings and three camera pairs. |
| 6. refresh | Adopted the reviewed source with the original tick, revision and new source digest. Read a compact receipt. |

The sampled relationships connected the changed X with the player X, exit X and the other three pickup X values. These fields can affect the projected floor bounds. The system reconsidered all six even though only one coordinate changed. The witness reported reuse of the gate index. V8 coverage captured the actual handler path, compiler, dependency graph, INDRA retarget, Bifrost projection, pickup generation, depth and pixel inspection in the measured run. Module activity includes initialization. The observation scripts do not infer a causal edge just because two functions ran.

Both paths reached the same revision 1 at tick 14 with 10 gas, Bay on Trail, two earned gems and the original 12-step history. Both reopened saves passed all 13 checks from 11. Proposed, committed and reopened state digests agreed. The four images returned over each transport matched their recorded hashes. The default forward pair was also recreated from the reopened saves. The comparison rejected stale evidence, no pending edit and ambiguous two-slot changes.

| Edit on copies | Landing difference observed | Forward | Down 72° | Inspection |
| --- | --- | ---: | ---: | ---: |
| Gem 3 X to 21 m | Yes | 0 | 78,145 | 1,214 |
| Gem 3 radius to 3 m | Yes | 0 | 0 | 0 |
| Gem 3 elevation to 5 m | No | 0 | 0 | 0 |
| Gem 4 Y to 53 m | Yes | 83 | 0 | 1,996 |

The counts are changed RGB pixels out of 840 × 434 for the specified pair. Each pair used identical camera parameters. The inspection lens depends on the two endpoints so do not compare its absolute scale across different edits. Bay never moved in the retained save. Trials on private copies reversed whether Bay earned gem 3 on landing at X = 28.358 and X = 20.9, both at Y = 42.104. The move itself never awarded a gem. A radius is a pickup rule. Marker size is independent of it. Flat XY rules ignore elevation. These checks only establish the sampled views and actions.

**Cost.** Including startup of each operation, output handling and coverage, the six operations summed to 130.52 seconds for CLI and 129.70 for MCP. Free orientation is excluded. All replies were under 12,000 text characters and every call was under 150 seconds. The witness itself took 30.51 and 29.29 seconds, including 22.82 and 23.59 seconds for preparation of materials. The measured preview recompiled seven probes. The repeat control in one process reused its material field and journal, completed in 1.05 seconds and used zero probes. Process state, concurrent load and tracing differ. The difference cannot be assigned entirely to the journal. This optional authoring check is much heavier than a turn. It never runs as part of ordinary play.

**Why it asked for a full redraw.** The default floor address includes a recipe digest. The renderer therefore saw a different set of face addresses after every edit. On disposable copies we first checked the one floor's block definition and reference for equality. We then supplied a common temporary part name for just that floor. The retained CPU result agreed byte for byte with cold rendering and the recorded image in every case.

| Test | Default scheduled pixels | Same floor name | Remaining cause |
| --- | ---: | ---: | --- |
| X move, forward | 364,560 | 364,560 | Near-plane fallback |
| X move, down | 364,560 | 90,683 | Surface bounds |
| X move, inspection | 364,560 | 2,048 | Surface bounds |
| Radius, each of three views | 364,560 | 0 | No surface change |

The isolated name is confined to the test. A real solution must establish identity across replacement, removal, reordering, ambiguity and changes of material. No hardware WebGPU timing or FPS claim follows. In the prototype an oversized gem surrounded the 59 cm resident's eye. The final visual scales to body height. The first transport rehearsal also attempted a zero-distance move, which is illegal. The final test samples a legal nearby point instead. Both interfaces were rerun on the final package.

## Use

As the local operator, call `prime_world` directly on the CLI or via `pack_game` on MCP. Read `{"op":"faculties"}` and pass the next offset as `frame`, or use `{"op":"faculties","id":"prime_world"}`. Pass the inventory stamp as `digest` to detect drift. Missing output schema means unknown. Verify worker availability before relying on a listed function.

For an authorized edit to one pickup in an active inherited collection, run `previewRefresh`, edit the source, then call `{"op":"witness","ref":"journey","recipeRef":"SOURCE"}` with the actual source reference. The optional witness digest checks a prior observation stamp. To adopt a reviewed edit use `refresh` with the returned **source digest**, both refs, tick, revision and `compact:true`. Compare `proposedState` with `stateDigest`. The witness is a read-only rehearsal. The normal refresh path still checks source and world clocks independently.

## Reproduce

Public smoke test on Node 24 with no private inputs needed.

```sh
node research/1231/12/check.mjs
```

The smoke test creates a different synthetic collection, checks visible slot ownership, retained and cold images, vertex packing, changed position, a real pickup, removal and rejection of mismatched cameras. Twelve Node suites passed including 10, 11 and 12, eyes, light, manifestation, propagation, recipes, spatial, observation, retention and resident view. Four selected changed tests and 66 focused critical tests passed with one Vitest worker and the native loader. The broader critical suite and human assessment remain open.

Full study uses the private F06E kit, the pinned Orientation 10 archive from 11 and the saved evidence. Use Python 3.11+, Node 24 and local Chromium. Build using `python3 research/1231/12/candidate.py "$F06E" "$KIT"` and install the inner candidate as in 09. Use the 11 inputs script with the original Orientation zip to create a fresh work directory. Link the installed studio to `studio` inside it. Copy the archived end-9.json from 11 into check as the radius control. Set D to the absolute 12 study directory. Use disposable homes only.

```sh
cd "$WORK"
node seed.mjs .
python3 "$D/setup.py"
python3 "$D/run.py" 1
python3 "$D/run.py" 2
core="$PWD/studio/node_modules/mojulo"
runtime="$PWD/studio/node_modules/@mojulo/world-runtime"
node "$D/../11/audit.mjs" "$core" "$runtime" acquire 1 2
node "$D/catalogue.mjs"
node "$D/controls.mjs" --reopen
node "$D/rebind.mjs"
python3 "$D/measure.py"
python3 "$D/report.py" report.html
```

The sealed evidence folder is a separate offline route. Run `sha256sum -c SHA256SUMS`, `python3 measure.py`, and `python3 report.py report.html` there. With the matching local installation the saved states can also be checked with 11's audit in replay mode for visits 1 and 2. The evidence excludes live databases and credentials.
