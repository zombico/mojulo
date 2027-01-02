# 0101 × AR02 · The Inheritance of Adventure

An original playable 3D study of the trip from the coast to the drowned ruins and back. Three fresh designers received the same story, visual reference, palette of objects and movement constraints. Their layouts, walks and notes are in the files named after them. All three now run through one controller and the same story code.

## Start with the sentry

Choose **Reed**, **Whole band**, **Western crossing**, then **Sentry test**. Hold K. Try again on **Stone road**. In each case the game walks to the encounter, then stops 18 simulation ticks before impact. Holding K blocks the western return hit. The same input costs two HP on the direct approach because Ramba is still captive. A roll works on either path. Switch to Gull for a second version of that question.

Choose **Watch route** for a complete walk and **Play from here** to take over its current state. You can also start walking immediately. Use WASD or the arrow keys to move, J to chain sword cuts, Space to roll, K to guard, E to interact or advance dialogue and P to pause. Touch controls appear on coarse pointers. The map shows Carys in gold, enemies in orange, supplies in white and Artesia in blue. Speak to Carys, fight the named band, hear Ramba out and return to Carys. The pilot collects only the supplies on its written path. A player can improvise.

Switching designer or rescue cue starts a new journey. The path selector chooses the next automatic walk or sentry test. Manual movement is unrestricted on the islands and crossings. **Overview** changes the camera. **Journal** pauses play, reuses the earlier painted plate and places the captive lantern or freed light over it according to the active story. Close the book to return.

## What the authors independently chose

- **Reed** put the whetstone behind the sentry on the direct road. The western garden avoids that encounter. Two enemies can crowd Artesia in the court. On the west walk it is an escort who finishes the rescue condition after the captain falls.
- **Gull** distributed the escorts along a western loop. Reversing the circuit changes the last opponent. Both runs cover 77 m rounded and lose 8 HP. Only one gives the player a chance to try the restored ward against a surviving enemy.
- **Coral** put the escorts side by side on the steps. The pier takes Artesia to a whetstone, then the captain, then the pair. The direct approach brings both escorts into reach at once. A draught between encounters changes how much damage is still visible when Artesia gets home.

Reed and Gull independently submitted the title *The Last Sentry*. All three chose western detours and simpler central roads. The identical premise, tools and example coordinates narrowed the space of ideas. This study compares three authored choices. It cannot establish how often a model would invent any of them.

## Final runs under the original cue

| Author | Walk | Metres | Cuts | Damage taken | HP home | Order of defeats | Enemies left when guard returns |
| --- | --- | ---: | ---: | ---: | ---: | --- | ---: |
| Reed | West | 81 | 12 | 6 | 14 | A C B G1 | 1 |
| Reed | Stone | 82 | 9 | 8 | 12 | G1 A B C | 0 |
| Gull | West | 77 | 11 | 8 | 12 | A B C G1 | 1 |
| Gull | Stone | 77 | 12 | 8 | 12 | G1 C B A | 0 |
| Coral | West | 89 | 5 | 4 | 20 | C A B | 0 |
| Coral | Stone | 70 | 8 | 6 | 16 | A B C | 0 |

A and B are the escorts, C the captain and G1 an unrelated sentry. On Coral’s two walks A and B fall to the same cut. The order shown for that pair is event processing order. The driver tries guard against the sentry’s first blow on either path. It otherwise closes on its waypoints and cuts when in range. Its choices are deterministic and use structured state. Agents designed the trips and reviewed rendered frames. They did not steer from pixels in real time.

## Change one cause

Try **Coral → Western crossing → Captain alone**. The ward comes back at tick 911 with two escorts alive. Under the original rule it returns at 1191 after both escorts fall. Take over before the steps and try a guard. Gull’s stone path and Reed’s western path also restore the ward earlier. All six routes still reach Carys. The driver makes no use of the earlier permission against escorts. Damage taken stays identical within each pair. Availability, opportunity and actual use are three different measurements.

At the sentry, the 16 comparisons cover two designers, two paths and four responses. With the ward, holding through the final 18 ticks blocks and raising it for the last three parries. Before the rescue both attempts cost two HP. Rolling prevents damage and waiting costs two on both paths. Each test branches from an actual walk. No forced victory, injected story flag or teleport is needed.

## What carried over

The study uses the earlier AR01 export data and Mojulo event bus, quest evaluator, game store and dialogue selection. A real defeat feeds the band identities into the bus. Only finishing Ramba’s lines grants the ward and joins the light. Carys reads the reopened story state. The alternate trigger comes from the AR01 cue experiment. The painting, its registration and the live overlays are reused in the journal. All run locally without model calls.

The movement, combat timings, enemies, models, camera, bridges and WebGL scene are specific to this experiment. They use the project’s bundled Three.js renderer. This is a continuous compressed expedition. It does not establish parity with the full original combat engine, its other levels or the storm dragon. Scenery is decorative. Islands and bridges constrain movement. Reloading the HTML starts a fresh run.

Each author saw the harbour, a fight, the rescue and an overhead view, then revised only scenery. The shared presentation first allowed the actors to overlap during conversation and left a defeated opponent standing. The revised controller stops beside Carys, the camera frames both speakers, the blade is stowed and the fallen finish moving. Moving the stopping point changed some distances and event times. The first notes describe the first measurements in drafts/results.json. Use results.json for the current ones.

## Reproduce

In the unpacked AR02 directory run these with Node 24. No downloads are needed.

```sh
node test.mjs
node build.mjs
```

Open Artesia-02.html in a WebGL 2 browser. The tests regenerate results.json. To check the browser with Python Playwright installed, set CHROMIUM to your Chromium executable and run `python3 browser.py`. The browser test steps the same inputs and compares the complete event logs and final HP with the Node runs. It also checks taking control, the guard, the journal and narrow layout. This is a functional check. Frame rate on a player’s device remains a separate question.

For a source checkout, use a temporary copy of this directory. Copy facts.json, kernel.mjs, study.mjs, NOTICE, LICENSE and art/plate.png from the unpacked AR01 study into the copy’s root, with the painting named plate.png. Put the project's control/public/vendor/three/{three.core.min.js,three.module.min.js,LICENSE} in a three directory there. The portable AR02 archive already contains these inputs. The original brief names temporary authoring locations. For reuse, substitute these local paths and supply the earlier AR01 design notes and the project transfer tally.

The shared author brief also offered locked bridges. Nobody selected one, so the playable study supports open crossings only. Do not assume an unused authoring option is implemented. The orientation check used the available Mojulo 4.0.0-rc.4.1231.9 installation. This study is built directly from the branch sources, AR01 kernels and local scripts.
