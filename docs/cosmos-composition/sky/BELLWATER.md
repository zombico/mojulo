# Sky S09–S19 · Ochre Sound to Bellwater Cut

These are standalone research scenes. No installation into the production renderer is required. Start here for the repository layout. The individual notes describe the original standalone kits.

## Replay

From docs/cosmos-composition/sky with Python 3 and Node 24, run

    python3 replay.py

Open .replay/s19/Sky-S19.html in a desktop WebGL2 browser. Press B to compare S18 and S19 at the current angle. Choose Tour for the tower, Lower trail for the arch, or Rain for changes in shelter. Navigation uses S19. Reference shows the generated S17 clay. The water is static.

The replay builds S10–S19 in .replay, compiles the physical modules and runs the S12–S16 and S18–S19 headless checks. It compares S13 with digests of the original five frozen exports. S19 checks its rain delta against the saved study. Allow about 500 MB for regenerated files. To also compare full and reduced rain geometry at every receiver sample and run the three D09 probes, use python3 replay.py --rain.

For the optional S09 four-image harbour replay, install Python Playwright, set CHROMIUM_PATH to the browser executable and run python3 replay.py --quay. This also uses the earlier s07 and s08 sources. For individual browser checks run the corresponding check.py (browser.py in s16, test.py in s17) inside .replay/sNN after generation. Original PNGs and prompts are included. Replaying does not call an image model.

## Study map

| Studies | Question |
|---|---|
| S09 | How much do plan and camera references constrain a generated harbour? |
| S10–S11 | Can one inspect the clay from arbitrary angles while retaining the passage? |
| S12–S13 | Which support and surface identities survive removal, translation and replacement? |
| S14–S15 | How do stairs, floor area, cargo and access constrain three uses of the same parcel? |
| S16 | Does a local material address survive a half-turn? The historical D09 refusal is intentional. |
| S17 | Which decisions come from the image, clay, plan or lighting sheet? |
| S18–S19 | Can the gorge support two traversable paths, and where does sculpting change direct rain access? |

The shared study-runtime directory contains the Three.js distribution and licence plus the frozen Earth D09 headless subset. The latter is isolated from the live Earth track. Rain exports are for vertical exposure only. S19's 117 receiver frames were compared with S18 across independent dry starts. The comparison does not transfer retained history. The visual layer and simplified navigation do not represent a general collision or water solver.
