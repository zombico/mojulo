# 1228c × REALISTIC 14 · Groundfall
## The First Step

Open Character-14.html in a WebGL 2 browser. The viewer is self-contained and extends the saved REALISTIC 13 mesh, articulated shoe and two-segment leg solve. Start, Play and Replay follow a single 4.4 second study in slow motion. It ends in a new stance with the back toe on the floor. The initial paused frame is Pass.

### Where to look

1. In Front, choose Pass. Alternate Centre held and Weight transfer. The ankle trajectories are identical. The hip midpoint travels over the standing foot in Weight transfer. Centre held removes lateral travel, pelvic roll and lateral trunk lean while retaining the same step and fore-aft drive.
2. Choose Side and scrub from Heel strike to Receive. The front ankle turns over the heel, the knee flexes and the pelvis descends. Compare Soft landing at Receive to see greater flexion on the same footprints.
3. Choose Foot and Side to see the gap under the moving shoe. In Full, use Training kit and switch Joint lines off to judge the whole gesture. Drag horizontally to orbit. Mirror exchanges the roles of the legs.
4. Compare Long step and Diagonal. Step length is forward travel of the stepping foot. Step out adds lateral distance to its landing. Foot lift sets peak sole clearance. Side travel scales the pelvis shift and associated lean. Absorption sets the depth of the receiving dip. The drop-down retains the previous studies and their original controls.

Amber is the character's right leg and mint is the left. Dotted outlines mark unoccupied footprints. The overhead diagram points forward to the right and shows the actor's left side at the top. The solid pale line traces the hip midpoint up to the current pose. The dashed path continues to the finish. The vertical projection in the 3D view tracks the same midpoint.

### Ren · First step

The right foot travels 420 mm. Positions below use the midpoint between the two solved hip joints. Side and forward distances are relative to the starting position. Height is above the floor.

| Beat | Time | Right foot | Left foot | Side | Forward | Height | Right knee |
| --- | ---: | --- | --- | ---: | ---: | ---: | ---: |
| Start | 0.00 s | Flat | Flat | 0 | 0 | 930 mm | 26.3° |
| Toe-off | 1.10 s | Last toe contact | Flat | L 97 mm | 22 mm | 919 mm | 43.7° |
| Pass | 1.86 s | Air | Flat | L 97 mm | 94 mm | 933 mm | 54.3° |
| Heel strike | 2.65 s | Heel | Flat | L 43 mm | 214 mm | 901 mm | 36.7° |
| Receive | 3.09 s | Flat | Forefoot | R 12 mm | 269 mm | 867 mm | 45.6° |
| Settle | 4.40 s | Flat | Toe | R 68 mm | 373 mm | 927 mm | 24.4° |

At Pass, the stance ankle is 94 mm left of the initial centreline. The lateral separation between that ankle and the hip midpoint falls from 94 mm to 3 mm. The hip midpoint has already moved forward 94 mm, so the 3 mm value concerns one axis only. The advancing sole clears the floor by 64 mm. After heel strike, the midpoint drops 34 mm by Receive. Soft landing takes the receiving knee to 51.4° at this same time.

### Implementation and limits

* step.mjs defines contact timing, the swing arc, lateral transfer, landing depth and counterrotation. cases.mjs supplies the four presets. performance.mjs and shoulder.mjs pass the gesture into the existing torso and shoulder movement. surface.mjs adds opposite arm swing.
* foot.mjs retains the curved forefoot of 13 and adds a heel pivot for landing. The fixed toe is released into a smooth clearance arc at 1.10 s. The heel is fixed at 2.65 s while the sole rolls down. The previous support foot then rolls onto its toe.
* ground.mjs uses those moving targets to constrain the pelvis and solve both legs at constant lengths. The field ground.planted selects the target-based solver. For per-foot ground contact read ground.legs[i].foot.contact, state and gap. The browser exposes study.pose().walk for the midpoint and footprint plan, study.ground() for solved joints and study.config() for inputs.
* The body motion and support schedule are authored. Contact is geometric. The hip midpoint is a visible landmark, not a mass estimate. There is no force, friction, dynamic balance or independent collision solve. The step uses a level plane and stops with two contact points. Extreme combinations of manual controls may introduce intersections.

### Rebuild and reproduce

Run from the extracted directory with Node.js. No package installation is required.

    node build.mjs
    node isolation.mjs
    bash test.sh

* isolation.json contains the six bookmarks for each preset and both modes on Ren. The script compares the two ankle, heel, ball and toe paths at the bookmarks.
* sweep.json covers 42,432 poses across three actors, four presets, four parameter sets, both sides, both modes and 221 sampled times. It checks joint lengths, matching feet, mirrored pelvis positions, clearance and the world positions of the support toe, departing toe and arriving heel through their respective contact windows.
* checks.json covers 624 mesh poses, including two resolutions per actor. It checks shared edges, face areas and normal agreement, the solved thigh axis, bone lengths, heel and toe positions and minimum sole height. These are discrete tests.
* ui-ok.json records the controls exercised in Chromium. For the optional Linux harness set CHROMIUM to a trusted local executable with SwiftShader and use an isolated environment. Run python verify.py, python snaps.py and bash plate.sh. The optional python kit.py Anika renders the character in training kit.

For local revisions run the following commands.

    node build.mjs new work
    node build.mjs revise work 1 '{"actor":"Anika","clip":"first","version":"14","t":2.65,"zoom":10,"yaw":86}'

For the film run bash sculpt.sh with g++, Node.js and FFmpeg supporting drawtext and libx264. The 25 fps silent film uses the same posed leg meshes in a separate cropped software renderer. Each chapter is 4.4 seconds. The first shows synchronized front and profile views. The second compares lateral transfer at a fixed angle. The third shows the diagonal landing from behind and in profile.
