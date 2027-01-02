# 0101 × AR09H · People of Lagoona

## People of Lagoona

Open **Artesia-09H.html** offline in a WebGL 2 browser. Choose **Cast** on the Lagoona title screen or field chart. Select a person, drag to turn and choose **Full figure**. Pause a run, inspect a sleeve from behind, then compare Carys’s wave with Artesia’s salute. A and D turn, Space pauses and Escape returns. Select Artesia to switch outfits with J. B changes her attire during the campaign.

Artesia keeps her gold bob, red travel coat and fitted Jigsaw plate. Carys ties her hair clear of her face, wears a compass and still works the ferry. Morwen keeps a mallet close and her work lenses above her brow. Each uses the same model in the viewer and during play. The two harbour residents share the original villager skeleton and gesture clips. Their proportions, complexion, face, hair and clothing details are drawn separately. They remain supporting characters.

### How the body moves

* **tailor.js** fits cross sections to each cast member’s own rest joints. Shared vertices carry smooth lighting around each section. Sleeve and trouser weights cross the elbow and knee. The lower coat follows the two thighs independently. The embroidered cape interpolates across six columns of the original cloak rig.
* **dress.js** keeps the face and curved locks attached to the animated head. **harbour.js** builds the ponytail, bun, tools and accessories in the same coordinate system. The painted brows, gaze and blink remain legible up close.
* **light.js** uses deformed normals on the new skin. The Royal Yard retains its hand and weapon system. The field keeps the original grip geometry. The changes cover the two guard looks and the two harbour residents. Other costumes and creatures keep their earlier construction.
* **AGENTS.md** records the direction for future work in this adventure. Test a new silhouette against action poses and the gameplay camera before adding surface detail.

### Reproduce the cast study

Run the build steps below, then use the following commands with CHROMIUM set to a WebGL 2 Chromium executable. The two boards are composed directly from game canvas frames. The checks cover sampled poses and state. They cannot establish that every joint stays clear in every animation.

```sh
node tailor-check.mjs
python3 check-cast.py --frames
python3 cast-board.py
python3 check-yard.py --shots
python3 check-spar.py --shots
```

## Earlier study · AR09G

## The Tideborn

Open **Artesia-09H.html** offline in a WebGL 2 browser. Choose **Meet the drake** for three views of the living creature in Storm Reef. Press P to pause, Space to advance, L to switch lighting and Escape to return to the title. The portrait uses its own temporary expedition. It gives no rewards and leaves the crossing and campaign saves alone.

To meet her through play, choose **Watch crossing**, then **Descend to Storm Reef** after the answer. Look for the three linked chains, follow each flash down to its plate and use the ward. The last freed chain exposes the knot. The release uses the same creature as the portrait.

### Shape and movement

* In **tidekin.js**, the neck, body and tail are one swept surface. Carrying the cross section back from the throat keeps the pale breast marking centred as the tail turns. Each membrane stretches between curved ribs. The small ivory specks and repeated crescents at the hem follow its surface.
* The eyelids, jaw, whiskers and tucked legs move with the story clock. The upper wing joint lifts as the drake takes flight. Shapes with the same parent share a coloured mesh. The other shrine drakes inherit these curves and their own colours. The crown keeps its three heads. Storm Reef uses a finer mesh for its close shots.
* In **moorings.js**, each strand starts at the moving clasp and ends at its gameplay plate. The chain links and light sample one sagging curve. **reef-shots.js** and **stormlight.js** frame and light that same geometry.
* On the coast, the ridges and terrain shading flow across the horizon and between map tiles. In **light.js** the character’s face, hair and connected equipment blend the surface normals into the painted lighting. Older unindexed skinned pieces keep triangle normals. Architecture, crystals and blade edges retain intentional corners.
* **flora.js** writes the same leaves and stems into interleaved typed buffers. A new batch starts before a complete branch could overrun its index range. The portrait keeps the coast for the return trip, and the distant shrine creatures are built on first entry to Ceres.

### Checks

Run the standalone rebuild below first. The portrait check renders the same WebGL canvas seen by the player. It compares the two game states, cursor and local storage before and after returning. The geometry check samples all five rigs over 61 poses and verifies the three chain endpoints against the moving clasp and plates.

```sh
node drake-check.mjs
CHROMIUM=/path/to/chromium python3 check-portrait.py --frames
CHROMIUM=/path/to/chromium python3 check-yard.py
```

To compare AR09F and AR09G, run **check-story.py --frames** in each build, then pass the AR09F lighting board path to **compare-drake.py** in AR09G. Both columns use Afterlight. The first pair shares a camera. The release camera rises with the new drake to keep her head in frame.

The full visual review focuses on Storm Reef. A valid mesh and a successful replay do not measure frame time on a phone or establish that every shrine camera frames every horn.

## AR09F · Afterlight

## Afterlight

Open **Artesia-09H.html** in a WebGL 2 browser. Choose **Watch crossing**, then **Descend** at the Crown to follow the signal to its source. During a shot, **P** pauses and **L** changes the light at that exact moment. The lighting button shows the current setting. Use **Space** for the next shot and **Escape** to return to play.

The three distress flashes should be the coldest lights on the coast. Artesia answers them in gold. The same blue travels along the drake’s chains under Storm Reef. When the last chain breaks, the light above the wheel warms and rises with the drake.

| Place | What to look for | Where to revise it |
| --- | --- | --- |
| Lagoona | Low sun across the strait, grazing light on grass, signal in the arch and a cool reflection on Artesia | headland.js, meadow.js, flora.js, dusk.js, lenses.js |
| Royal Yard | A warm edge on both fighters, a cold glint centered at the contact point and a clear bow silhouette | yard-scene.js, yard.js, tideguard.js |
| Storm Reef | The wisp and first plate, separate moving glints on the chains and the rising light at release | stormlight.js, reef-shots.js |
| Shared presentation | Colour on the lit and unlit sides of painted meshes, depth-tested shafts, glow around highlights and edge falloff | light.js |

Keep each scene’s own vertical axis. Transform the light direction and source into the camera’s frame before shading the final animated surfaces. This lets a skinned face and an assembled helmet use the same lighting without repacking the meshes. The first version derived a flat normal per visible triangle. AR09G blends in shared normals where the mesh supports them.

The beams are translucent strips anchored in the scene. Geometry hides them by depth. They approximate light in mist. The finishing pass samples the existing frame and blurs highlights at one fifth of each screen dimension. **Original** bypasses the finishing pass and restores the earlier light values with the current framing. The reply shot was widened for both settings to fit the flame. Moonbloom retains its night sky. The fitting room and older Ceres overworld keep their earlier lighting.

Run the checks below to review the coast and dungeon. **check-spar.py** and **check-yard.py** exercise the Royal Yard in the same offline browser. The comparisons hold four shots, change lighting both ways and compare story time, crossing state, replay position and campaign save. The captures come directly from the WebGL canvas, before subtitles and controls. These checks do not measure hardware frame rate or player comprehension.

## AR09E · The Third Flash

## The third flash

Open **Artesia-09H.html** offline in a WebGL 2 browser. **Set out** plays the opening on a fresh crossing. **Watch crossing** always starts at the first shot, then plays the recorded Gullwatch flight. Choose **Take control** to fly it yourself. The field chart still holds all five routes, including Meadow. Choose **Royal Yard** on the title screen to spar or practise archery.

The Crown light went out last winter. Three blue flashes pass through its empty brazier. Artesia knows the signal. She still has to reach the arch and light it before she can find out who sent it.

| Beat | What earns it | What the camera does | Where play resumes |
| --- | --- | --- | --- |
| The signal | A new crossing or Watch crossing | Blue beacon, Artesia’s reaction, the route over her shoulder | South headland |
| The answer | Press E in reach of the brazier, or reach that input on a replay | Frame Artesia from her approach, then lift above the light | Choose whether to stay or descend |
| The Salt Stair | First entry from the campaign or the dungeon start | Follow Ramba’s count to three chains, then show the sun plate | Raise the ward with K |
| A clear path | Break the last knot with the sword | Hold on the freed drake and follow her ascent | Continue the existing shard dialogue |

**During a scene**, P pauses, Space or Enter advances one shot and Escape skips to the handoff. The buttons do the same. The game clears held controls at both edges. On the crossing, short lines triggered by travel play while you move. You can cross without taking the glider. Attire changes how Artesia responds to the signal.

**Save boundary.** Watch crossing keeps the current crossing save until takeover. Descend to Storm Reef uses the existing dungeon start with Ramba and the ward. It prompts before replacing a Ceres save. The crossing and Ceres still have separate saves. For the complete campaign choose Storm Reef & Ceres, then From the coast. The full journey earns the ward in the ruins. The earlier dungeon screening keeps its own replay clock.

### Applying the same idea to another level

Choose a small sign the player can recognize twice. Place it on an object the game already tracks. Let the character notice it, give the player a verb that answers it and reveal the source in the next space. Finish on the object the player will use first. Cut any shot that repeats the last one without changing the player’s understanding.

The shot list in story.js carries duration, setting, speaker and dialogue. The same local clock drives the three pulses and impact sounds. lenses.js operates in the headland’s coordinates. reef-shots.js frames the actual dungeon. A scene borrows the current renderer, actor and place while the simulation waits. The gameplay change happens before the scene starts. Normal completion and Skip use the same return function. A returning player who has already visited the stair can keep moving. The character’s head and hand use the existing travel rig and a focused expression. Camera motion and effects are authored for these spaces. Wall avoidance during free movement remains independent of the story shots.

### Rebuild the standalone game

The archive contains the pinned base and generated character assets. Run the following inside AR09H with Node 24. The browser check uses Python Playwright and a Chromium executable with WebGL 2. Add --frames to render the story board and matched lighting pairs directly from the game canvas.

```sh
node routes.mjs
node field-check.mjs
node arms-check.mjs
node spar-check.mjs
node build.mjs
CHROMIUM=/path/to/chromium python3 check-story.py --frames
```

The test steps the game clock offline. It also replays the campaign inputs to test the last knot and the return to the coast. It checks control and state continuity. Whether a new player reads the signal before the dialogue is an open playtest question.

## Earlier study · AR09C + D · The Commander’s Instinct

## Trial of the Tideguard

Select **Royal Yard** from Lagoona. Watch the first exchange. Artesia guards early and gives ground. When the next cut comes from above, she lifts her blade later and answers with the point. She slips to the side of the third attack, turns back and cuts through the opening. The first to three touches wins. Each fighter then salutes.

**Try taking over the same exchange twice.** Pause around 3.07 seconds before the overhead cut. Select Take over and wait. The Tideguard scores. Return to Watch demo, scrub back to that moment, select Take over and hold K. Press J when the blades meet. For an easier first try, select ¼× before taking over, or go straight to 3.35 seconds and press J. The earlier Arms drill and Adventure remain available from the top of the screen.

| During a bout | What happens |
| --- | --- |
| Spar / Restart | Begin a new first-to-three bout at normal speed. |
| Take over | Keep the exhibition’s score, stances, current recovery, camera and playback rate. A movement or attack key also takes control. |
| W / S, A / D | Close, retreat or circle relative to the opponent. The camera follows the line between the swords. |
| J | Cut. Time a second cut in recovery to chain. After a parry, J becomes a shorter answering thrust. |
| Hold K | Guard. Her hand rises for an overhead cut. Meet the other edge within 18 ticks of starting guard for a parry. An earlier guard can block but gives ground. |
| Space with A or D | Step off the line. Space alone goes to her right. The Tideguard still tracks an early step. |
| B, P, R | Switch attire, pause or restart this mode. Drag to orbit and scroll to change distance. |
| On-screen buttons | Hold a direction or Guard. Tap Step or Cut. Select Watch demo to review the exchange. |
| Arms drill / Adventure | Open the sword and bow exercises, or return to the portrait and the road to Lagoona. K draws the bow in Arms drill. |

### AR09C · The Commander’s Instinct

The same arms.js reach solver places the wrist, hilt and point for a guard, cut, recoil and salute. Movement advances each foot separately. The head, free arm and torso react to the step and follow-through. Wayfinder keeps her wider turn and the knight keeps the closer counterbalance. Both have the same rules and a 0.785 m live blade. After contact the struck fighter’s wrist and blade blend back from the caught pose. The ring, sparks and brief pause start at the sampled contact.

### AR09D · The practice ground

spar.js simulates both fighters at 60 ticks per second. The Tideguard alternates thrust and overhead cut, stops tracking 14 ticks before the attack and answers a buckler catch more quickly. A sidestep moves the body clear. It confers no invulnerability. Each active attack samples seven positions between successive blade segments. A raised guard checks the opposing edge. The buckler checks a sphere at the shield hand. Body touches use a simplified torso capsule. These approximations can miss fine contact at the extremities. The arena constrains the roots and does not solve clothing collisions.

lesson.js replaces only the input source at takeover. The score and pause after contact persist. In the recording, 98, 198 and 217 are simulation ticks for the block, first parry and first answering thrust. The slider counts display ticks including hit pauses. The exhibition uses a deterministic partner and a scripted player. This study measures timing and contact in the yard. Storm Reef combat, inventory and saves remain separate.

Run the rebuild commands below, then run these checks and the optional silent film export.

```sh
node spar-check.mjs
CHROMIUM=/path/to/chromium python3 check-spar.py
CHROMIUM=/path/to/chromium python3 spar-film.py
```

The tests replay both outfits, omit the guard or sidestep, hold guard early, attack repeatedly, stand idle and probe mixed inputs. check-spar.py drives the standalone page offline with a stepped clock. The 11-second film switches outfits at display tick 284. It samples the same performance at 15 fps without the interface.

## Earlier study · The Inheritance of Arms

## The Royal Yard

Select **Arms drill** in the Royal Yard. A short exhibition plays on the Lagoona terrace. Artesia draws her sword, severs the rope, follows through with two more strikes, sheathes the blade, takes the bow off her back and shoots a moving target. Select the outfit name to switch between Wayfinder and Jigsaw Knight. Either can perform the full sequence.

Try pausing at 1.37 seconds, just as the rope parts. Drag around the edge of the blade. Scrub forward to the held draw at 7.8 seconds. Look along the string, change attire and check the anchor beside her cheek. Select **Auto camera** to cycle camera views. The film switches outfits once, between the two weapons.

| Control | Effect |
| --- | --- |
| Pause or Space, time slider, speed button | Stop at a pose, scrub the demonstration, or play at quarter speed. |
| Drag, wheel, C | Orbit, change distance or cycle director, downrange and orbit views. |
| B or attire name | Change attire at the current beat. |
| Practise, J or Cut | Start a fresh session. J draws the sword and cuts. Press again during recovery to queue the next strike. |
| Hold K or Hold bow | Fetch the bow if needed, nock and draw. Hold for full reach, then release to shoot. A tap gives a shorter draw. |
| Arrow keys or a second pointer drag while drawing | Take over aim. The ring marks aim at the plane of the target. Gravity and wind still act after release. The assist button restores lead and elevation. |
| X or Put away | Let down a drawn bow. Press again to stow it. From sword guard, sheathe the sword. |
| R | Restart the current mode. Watch demo returns to the exhibition. |
| Adventure or Escape | Open the AR08 portrait, then select To Lagoona. Royal Yard in that portrait returns to practice. |

### What drives the performance

The two weapons share the previous 77-joint anime figure. The training variant removes the baked blade and open hands from its own geometry index. The fitted gloves, sword, scabbard, bow and arrow are separate objects. Body rotation moves the shoulders first. Two-link solutions give both arms finite reach. The legs take the load, the free arm balances the cut and the cloak follows the torso. Wayfinder has more torso turn and counterbalance, while the knight keeps her left hand closer.

**AR09A · The Weight of the Blade.** arms.js supplies poses and collision at 60 Hz. Each stroke traces a 0.785 m edge. The cut tests thirteen samples between adjacent edge positions against a finite, upright rope. The flash and dropped weight follow the measured crossing. The training rope resets after a short delay when the sword is out. This is an approximation for a narrow practice target.

**AR09B · The Discipline of the String.** The arrow rests just above the bow hand. The other hand brings the nock to the cheek. The limb sections flex and the two visible string segments meet the nock. Full draw spans 0.643 m. On release, the arrow takes its heading from that line. It flies toward a moving disc 9.2 m downrange, with gravity and a simplified drift term from the Lagoona wind function. The yard estimates the arrowhead crossing between samples and measures the distance from the moving centre. Each arrow that sticks retains its local offset on the disc.

The field, campaign and yard have separate action state. The arms drill is stationary. No bow progression, roaming combat, enemy damage or new campaign save data is introduced here. The grips and feathers are stylised. Intersections can occur during the handoff behind her back, especially with the knight's pauldrons. Neither cloth nor string tension uses a full material simulation.

### Rebuild and test

The archive includes the pinned base. Use Node 24 and, for the browser tests, Python Playwright with CHROMIUM pointing to an executable. The film command needs FFmpeg.

```sh
node routes.mjs
node field-check.mjs
node arms-check.mjs
node build.mjs
CHROMIUM=/path/to/chromium python3 check-yard.py
CHROMIUM=/path/to/chromium python3 film9.py
```

The motion test samples both performances, checks limb and weapon lengths, moves the rope clear before selected attacks, and exercises draw cancellation, a manual miss and twelve target phases per outfit. The browser test uses the actual controls with a stepped clock. The movie is a silent 15 fps render of the 60 Hz simulation. Its frame rate is independent of real-time performance. On constrained systems run the export and browser tests sequentially.

## Earlier study · The Inheritance of Bearing

## Two ways to play Artesia

Select Adventure to inspect the playable figure. Select **Scan horizon**, then **Jigsaw Knight** halfway through her gesture. Pause and switch again. Drag to turn the figure, select **Full figure** to inspect her boots and cape, or **Run** to see the arm swing. Select **To Lagoona** for the field and **Storm Reef & Ceres** there for the earlier adventure.

She wore the winged compass before her exile. In the field she keeps looking for the beacon she remembers. In armour, she still salutes the watchtower. Both performances keep the short golden hair, blue eyes, red uniform, repaired cloak and sword. The two readings are an interpretation of her original character sheet. They add no new story gates.

| Where | Input | Result |
| --- | --- | --- |
| Portrait | J, Space, A or D, Enter | Change attire, pause, turn, enter the coast. |
| Lagoona | J, B | Change attire in place, or pause the crossing to inspect Artesia. Use B again to return. |
| Ceres and Storm Reef | B, C, J | Change attire, cycle camera, use the sword. The second camera change brings the figure close. |

The look follows her between regions for this session. It does not enter a save or change speed, reach, damage or protection. A download opened from a new file path may have a different browser storage area. The two existing save formats and keys are unchanged.

### How the performance travels

- **Identity.** dress.js clones the body geometry, keeps the rig and replaces the head on the head joint. The portrait is painted onto a shaped surface. Her gaze, eyelids and expression update at discrete beats. Tapered, curved locks give the hair a silhouette in profile and at the back.
- **Armour.** mold.js carries the Jigsaw Sand sweepMold function from control/lib/graph/jigsaw-sand/surface-mold.js at cb193000. The adapter joins adjacent steel samples, picks cel bands and binds each plate to its own limb. This uses Jigsaw surface construction. It does not simulate plate collisions or run the full historical knight renderer.
- **Acting.** acting.js starts from a freshly sampled pose. An arm solve locates the elbow, wrist and fingers. The field passes in turn and landing history. Wayfinder looks farther into the turn and her cloak lifts higher. The knight holds a narrower swing and folds farther on a hard landing. The arm layer yields to gripping, swimming, sailing, gliding, attacks and defence.
- **Staging.** atelier.js and headland.js share the same tailoring and acting code, with separate pose buffers. The dressing view stops the field clock. The game samples an idle gesture after coming to rest. The two exported campaign uniforms use identical 77-joint bind data. The guard adapter reuses the same head and plates on the sword mesh.

The close view can reveal intersections between glove and hilt, hair and circlet, or shoulder plates and cape. The cloak and hair have animated follow-through, with no cloth collision solver. The study does not measure hardware frame rates.

### Evidence

bearing.py compares leg matrices before and after the acting layer on 528 sampled poses. It also checks arm matrices on the sword mesh for guard, roll, cut and hit reactions, verifies finite transforms, opens the two looks inside the dungeon, checks the sword key, and advances the existing recording through the release of the Storm drake. The checks exercise the two actual mesh exports. They do not certify every intermediate frame. browser.py covers the five Lagoona routes and a wardrobe change while paused. The silent motion film pairs both figures at the same time and viewing angle.

## Wings of Lagoona

The Crown light has gone dark. From the headland Artesia can see its arch across the water, the slope down to a skiff and the stone flank of Gullwatch. The player decides what to try first. Lighting the beacon requires standing within 3.75 metres and using it. The beacon never queries which route you chose.

From the Lagoona title, choose **Set out** to play, **Watch crossing** to see the opening and flight, or **Field chart** for all five recordings, including the orchard walk. During a recording, pause, orbit the camera, skip to another route or take control. The most revealing test is to take over the sail route in deep water and leave the boat. You can swim on or turn back and reboard.

| Input | Action |
| --- | --- |
| WASD or arrow keys, Shift | Move relative to the camera, run or exert extra effort. Keep moving into steep rock to climb. |
| Drag, Q or R, C | Look around, turn, face the beacon. |
| Space, then Space again | Jump and open the wing. In flight, Space folds the wing. Jumping while climbing kicks away from the rock. |
| X | Release a grip or fold the wing. |
| E | Board, leave the skiff, or light the beacon on foot. |
| M or Escape | Toggle the chart. It shows the trail, the skiff and your position. |
| V or the style button | Cycle the landscape. Keys 1, 2 and 3 select each look directly. |
| H or the viewfinder | Hide the controls. Tap the landscape or press H to restore. |
| Space during replay | Pause or resume. Take control resumes immediately from the current position. |

The chart pauses the crossing. Restart replaces the local Lagoona run. A recording has no effect on your save until you take control. Saves depend on browser storage, with an in-memory fallback. Use **Storm Reef & Ceres** on the title to enter the previous adventure and **Lagoona** on its title to return. The two save slots are independent. The new field is a separate playable study and does not modify campaign progress.

## Lagoona in Bloom

AR07d refines the flora in all three meadow styles. Select **Meadow walk** to see the crown edges against the sky. Pause near the orchard, hide the controls with H, then drag the view around the tree. The same contact field and all five recorded walks carry over from AR07c.

The [3.3 sakura reference](https://github.com/zombico/mojulo/blob/33bfcca60649096c29784ab57d3e294a92470556/control/lib/graph/era/style/isekai-sakura.js) and [leaf cards](https://github.com/zombico/mojulo/blob/33bfcca60649096c29784ab57d3e294a92470556/control/lib/graph/era/leaf-cards.js) informed the new procedural foliage. flora.js builds the current implementation.

- Quadratic tapered branches support several layers of curved sprays. Each spray carries a procedurally drawn texture with transparent openings between leaves or blossoms. Fir boughs have combs of needles. The foliage is anchored in three dimensions and flexes with gusts.
- Ferns and scattered petals sit at the bases of trees. Flower stems carry petaled heads. Ivy follows the original positions on Gullwatch and the rock face. Meadow blades taper more sharply and seed tips have fine irregular edges.
- A separate deterministic generator controls the foliage. The placement sequence for the original scenery stays intact. The fixed sun still casts static shadows. Individual flowers and tree crowns are visual detail, with no new collision or persistent changes to saves. Grass retains its physical response to the player.
- The comparison viewer contains five paired WebGL renders. The same route inputs, camera, style and simulation tick are used on each side. The viewer is still imagery. The playable game runs the animation.

### Rebuild the comparison

For this historical comparison, build AR07d at cb193000 and provide the previous standalone AR07c release for the left side. Its source is in commit 6b824156. Set CHROMIUM to a Chromium executable and install Python Playwright. Run these commands in the study folder.

```sh
python3 render-views.py Artesia-07c.html before
python3 render-views.py Artesia-07d.html after
python3 compare.py before after
python3 check-compare.py
```

## Three Meadows

AR07c begins in the green meadow. Choose **Meadow walk**, wait until Artesia steps off the path, pause and use **V**. Drag to inspect the grass on either side of her feet. Resume to see the landing ripple. Take control to walk a different line. You can change looks while playing, watching or paused, including with the interface hidden.

| Key | Interpretation | What changes |
| --- | --- | --- |
| 1 | Isekai | Teal roots, green blades, lemon tips and a blue sky with cool receding ridges. |
| 2 | Sunspun | Amber grass, longer stems, heavier seed heads, warm sunlight and apricot clouds. |
| 3 | Moonbloom | Blue turf and luminous reed tips, stars, a crescent, fireflies and window lights. |

### What came from 3.3

The starting point is the [Mojulo 3.3.0 tree](https://github.com/zombico/mojulo/tree/33bfcca60649096c29784ab57d3e294a92470556/control/lib/graph). The five Isekai grass colours come from era/style/swatches.js. The order of light and receding ridgelines follows era/style/isekai-meadow.js. This is a new interpretation for the Lagoona renderer. The entire old material and tile pipeline is outside this study.

- **Bending.** stem.mjs carries the elastica solver from vegetation/mechanics.js and the 16 × 9 × 14 table from vegetation/wind.js. The build uses native Math and packs signed displacements as byte magnitudes for a trilinear texture. The shader samples the bend at successive heights, with the base fixed. The world wind uses the horizontal terms of air7 plus short moving ripple fronts. The three blade styles differ in reach and flexibility.
- **Contact.** grass-contact.mjs carries the 3.3 footprint and impact functions. Each simulation step advances a 16 m square of 20 cm cells. A step writes a direction as well as pressure. Pressure halves in 1.55 s. A sufficiently fast landing sends an expanding ring through nearby grass. A single field survives a style change or a replay takeover. Its traces are transient and clear on a new run or reload.
- **Drawing.** meadow.js distributes deterministic tufts in eight-metre tiles. Placement checks ground height, slope, paths, tower and beacon. Farther tiles submit fewer blades and simpler geometry. The sky, fog, grass, ground, sea and distant layers change together. A style switch leaves route, camera, controls and inventory alone. The style itself resets on reload.

The new route reaches the beacon in 1414 simulation ticks. It crosses the meadow, jumps, heads down the slope and swims. The other four input streams retain their AR07 hash. field-check.mjs verifies this and tests the elastic table, contact encoding, recovery, moving field and landing ripple. browser.py checks all five arrivals and compares the entire player state while cycling styles on a paused frame. No real-device frame rate has been established.

## Golden Hour

AR07b is a visual edition of the same crossing. The field and routes are unchanged. The previous presentation remains available at commit 494e81fa. The standalone editions use the same save key. Browsers can isolate local files from one another, so a prior local save may stay with its original file.

In AR07c choose **Wing** on the field chart to watch the original flight. Press **H** or the viewfinder button to hide the interface. Drag to orbit. Press **H** or tap the landscape to restore it. Pause first to study a still moment. A route ending or a menu opening brings back the interface automatically.

| View | What to look for |
| --- | --- |
| South headland | The gap in the ridges frames Crown light. The windmill breaks up the roofline to its right. |
| Gullwatch | Blue pennons hang between the climbing staples. Ivy follows the bronze courses. |
| Channel | The water turns jade above the sand. Foam follows the shore as the current moves the boat. |
| Old road | The rope connects actual posts. Paving gives way to a steep climb between ivy trails. |
| Crown light | The last stretch runs through the orchard. The halo expands at ignition. |

The fixed sun uses one reusable shadow map for the static landscape. A sampled seabed supplies depth to the water shader. Skiff, swimmer and wing use the original controls. Loose petals sample the same wind function as the wing, using a separate decorative animation. The mill turns at an art-directed speed. The character retains a simple ground shadow. Cloud banks and mountain ridges are distant scenery. The new artwork is generated with geometry, materials and shaders in the standalone file.

### Comparison with AR07

The four original recordings together have SHA-256 f6a79a1227501fcfdb1e1c6b0aac984da335546d2ba8a122a25d763b597280ae in runs.json for both editions. The fixed-step arrival counts are 973 for Wing, 1048 for Water, 965 for Sail and 1401 for Ridge. The browser checks include both ways to restore the interface. These checks establish input compatibility. Rendering speed depends on the device.

## What travels

1. **Give the destination a physical condition.** Test the same beacon with four ordinary input histories. Branch away from the recordings to prove that a change of plan can still succeed.
2. **Let the player read a force before using it.** The pennants, sail and wing query the wind at their own positions. Flow affects both the skiff and a swimmer who leaves it. A crossing into the wind has a different cost. The sea’s highlights are visual.
3. **Keep the body and its immediate choices through a handoff.** Save in motion, reload, then try something the original pilot did not do. A valid crossing preserves grip, stamina, velocity, the skiff and the nearest recorded safe point.

## Implementation

- crossing.mjs advances one step at 60 Hz. The height function supports walking, grip and water entry. A nearby lip supplies the climbing target. Sailing and gliding use directional velocity, wind and drag approximations. Stamina limits sustained effort. An exhausted swimmer returns to dry ground.
- headland.js uses the existing road figure and its animation player, poses limbs for new actions and places the wing, skiff and lookout in a continuous 3D scene. The camera samples uphill terrain along its boom. The ground mesh and chart sample the same elevation function as movement.
- routes.mjs drives the rules with directional input and button presses, checks the outcomes and writes runs.json. No route is selected by the simulation. The replay uses the same tick function as the controls. Only the observer steers the camera automatically.
- way.html and controls.js provide the two-way title link, live view, chart, controls, local save and replays. build.mjs embeds the additions in the previous standalone game, sharing its renderer, assets and sound effects.

The field is roughly 110 by 126 metres. Movement is simplified. The wall grip has no lateral shimmy, limb contact is approximate, and scenery such as village houses and trees has no solid collision. A skiff left behind stays put. This study covers crossing and landing. Combat and dungeon puzzles still live in Storm Reef.

## Reproduce

The study archive includes the previous standalone build in base/Artesia-06.html. For a source checkout, put the AR06 release there first. Its SHA-256 is 3fb7908556ab539272ef641f31510c1c581ab9923ba6eed0e7100950cb99ad88. Use Node 24 for the first three commands. For the optional offline checks use Python Playwright and a Chromium binary. The last command also requires FFmpeg.

```sh
node routes.mjs
node field-check.mjs
node build.mjs
CHROMIUM=/path/to/chromium python3 bearing.py
CHROMIUM=/path/to/chromium python3 browser.py
CHROMIUM=/path/to/chromium python3 live.py
CHROMIUM=/path/to/chromium python3 film.py
```

browser.py uses a controlled frame clock. Add --shots for stills. live.py runs the normal animation loop and checks the transition into the older game. film.py renders a seven-second comparison at 20 fps from the two WebGL performances. The recorded inputs know the terrain. Timing in simulation steps demonstrates reachability and does not establish that a first-time player will find these routes.
