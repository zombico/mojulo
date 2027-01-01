# 1231 × 10 · The Inhabited Workshop

Extension after the nine original consolidation steps, 31 December 2026.

**Pixel hypothesis.** One visible point on the bench can change colour without losing its connection to the saved object. A turn should move the residents. A change to a prepared lamp should leave their pose alone. A reopened file should give us the same view and the same answer about the bench.

**Scene.** The input is the exact saved slot 7 workshop from the scripted replay in 09. The studio reference is `sk_9jqmxmp62e`. The original has three objects and two lamps. The words oak and steel were identifiers. No finish was assigned. The test first binds that unchanged recipe to Quay. A second revision of that same reference assigns oak to the bench and steel to the press. The chest keeps its original surface. The lamp positions, press scale and placements stay fixed. The moving view uses a wider camera and the existing 05 motion take with two separated paths. The actors are authored motion samples. They do not use the tools.

## What changed

* The resident compiler accepts a bounded set of named workbenches, presses and tool chests. It computes conservative boxes from their actual rotated parts before scene emission. The bench reaches 1.05 m including the tools, above its nominal 0.90 m height. The press clears the nominal room boundary by 25 mm and the bench by 985 mm. **Correction from [14](../14/README.md).** The inner wall face is 250 mm inside that boundary. The original press overlaps it by 225 mm. An intentionally bad scale and position fails three checks before anything enters the cache. This check covers shell bounds and pairwise boxes. It cannot prove navigability, clearance from mouldings or free space inside a concave object.
* A kit prop keeps the original material group during lighting. The compiler assigns the object's group after that calculation. Assigning identity too early affected 105,433 screen pixels in the first trial. The final mesh check compares the texture key, positions, UVs, paint and light for 1,072 indexed triangles, including the trim they previously shared. The explicit steel finish uses the room renderer's metal and roughness settings. The oak finish uses its existing wood texture. Each finish applies to the whole prop.
* A hit reports the region, ref, current recipe digest, room, object ID, kind and finish alongside the face and spatial address. The digest changes with an edit. The stable identity is the region, reference and object ID. Geometry identifies the nearest visible named surface. A hit does not explain every contribution from a flame or a reflection.
* The player can shade an actor with a second light. The character shader approximates the lamp colours and relative strength. It does not run the room's full lighting calculation. Three prepared light settings share one room. The resident player selects these locally. Changing a finish still needs an authoring pass.

## Reproduce

The compact evidence check needs Node 24 and the repository. Run `node research/1231/10/check.mjs`. With the core dependencies installed, `node research/1231/10/reject.mjs` also exercises an invalid resident request. The child compiler prints the expected placement error.

To repeat the installed experiment, use the private F06E input from 09, its original slot 7 studio HTML, and the 05 motion input identified in run.json. The private installation reuses the 09 packaging procedure with the current core and world runtime. The dashboard remains the older RC.3 build. Nothing is published to npm.

```sh
D="$PWD/research/1231/10"
S="$(mktemp -d)"
export HOME="$S/home" MOJULO_HOME="$S/home/worlds" npm_config_offline=true
export MOJULO_UI_NO_FETCH=1 MOJULO_SEMANTIC_INDEX_DISABLED=1 NEXT_TELEMETRY_DISABLED=1
export MOJULO_CHROMIUM=/absolute/path/to/chromium
mkdir -p "$HOME"
python3 -B "$D/candidate.py" /path/to/Mojulo-4.0-F06E-Test-Kit.zip "$S/kit"
K="$S/Mojulo-4.0.0-rc.4.1231.2"
unzip -q "$S/kit/Mojulo-4.0.0-rc.4.1231.2.zip" -d "$S"
(cd "$K" && sha256sum -c SHA256SUMS && node install.mjs)
node "$D/run.mjs" "$K" /path/to/motion.json "$S/out"
python3 "$D/verify_mesh.py" /path/to/7/page-6.html "$S/out/original-stage.html"
python3 "$D/offline.py" "$S/out" /path/to/7/page-6.html studio
node "$D/check.mjs" "$S/out"
python3 "$D/report.py" "$S/out" "$S/Workshop.html"
```

The browser test uses Python Playwright, Pillow and Chromium with software WebGL 2. It freezes the native effects clock, sets matching 840 × 585 viewports and restores the spawn camera after textures load. The world clock still advances. Reported bytes describe marked buffers at the application level. No GPU timer or speed comparison is implied.

## Evidence

The installed candidate is 4.0.0-rc.4.1231.2. The screenshots of the original studio view and the unedited resident view have identical PNG SHA-256 checksums. The 1,072 triangle comparison yields `fd6cb5b259b91705a4fdaa48ae9dbc4c3a44ad73770d38e0ae0ca8de6323fa25`. Assigning the two finishes changed 78,217 pixels. The separate controls for the chest and wall identify slate on the chest and a wall without any prop identity.

The independent variable for the light comparison is the selected prepared lamp variant. For the movement comparison it is the turn. Both comparisons use the same camera. The control for restoration is a new offline page opened from the player's own saved HTML.

The click at (420, 329) followed workbench face 1 at CCA address 649164. Its RGB was (83, 51, 29) after the turn and (31, 61, 97) under the blue key. The save and reopen matched both the full image and the hit. The turn marked 10,561,536 bytes of actor data across six samples. The blue light change marked 51,624 bytes of room updates, kept 13 buffers and marked zero bytes of actor pose data. These are different operations. This experiment did not compare elapsed time with rebuilding a whole scene.

The full changed-test selection (176 files plus eight deep sweeps) exceeded available memory. A limited retry hit worker timeouts. Using the repository's native module loader with one Vitest worker, the stage, shade, shadows, stage budget and dead-pointer checks passed all 35 cases. The three world suites for light, recipes and manifestation passed separately. The wider regression suite remains unverified.
