---
{
  "id": "shoot",
  "name": "Shoot plan (cameras as objects in a world, in After Effects terms)",
  "family": "motion",
  "entry": "forge_motion",
  "summary": "Keyed cameras placed in a 3D world as visible objects — two-node or one-node, a lens in mm, Easy Ease / hold keys, a cut list; a key may follow a moving car, walker or mover. Written with forge_motion's `shoot`, drawn on the World page with its path, rendered by forge_motion (`shot.motion: 'plan'`).",
  "when": "Reach for this on 'set up a camera / plan the shots / a two-node camera / point of interest / 35mm / easy ease the key / show me the camera path / follow the car / chase cam / look through the camera'."
}
---

A shoot plan lives on a world's recipe (`manifest.shoot`). `forge_motion { subject: { world_ref }, shoot: { plan } }` writes it, `shoot: { ops }` edits it, `shot: { motion: 'plan' }` beside either renders it in the same call, and the World page (`/api/sketches/<ref>/world`) draws every camera as an object: its frustum at the lens's field of view, the line to its point of interest, its motion path with a dot per frame (the spacing is the ease, as in an AE motion path), a diamond per key (white for hold), and a panel with the shots, a scrubber and LOOK THROUGH.

## Scout a sequence before writing

Ask `shoot: {}` for subject IDs and up to 80 named face groups. For example:

```json
{"subject":{"world_ref":"sk_example"},"shoot":{"scout":{"on":"walker:0","preset":"pursuit","seconds":6,"gestures":[4.3],"preview":true},"size":{"width":1280,"height":720}}}
```

Use `on` for one moving subject or `group` for a static face group with height. Set its front with `heading` in degrees from +x. For instance, `scout: {group:'terminal',heading:90,preset:'architecture',preview:true}`. Whole-object views fit the bounding corners and return editable position and aim keys. Other shots return framing words. Moving subjects use height, so check wide vehicles.

| preset | three consecutive beats |
|---|---|
| classic (default) | establish / track / resolve |
| pursuit | chase / pace / intercept |
| discovery | approach / notice / reveal |
| architecture | site / facade / corner |
| product | hero / detail / signature |
| confrontation | tension / challenge / reaction on one subject |

- Set `start` in world seconds and `seconds` from 1 to 60. The scout samples scheduled movement up to 12 Hz (240 intervals maximum). A turn or speed change within 11% of the total span either side of a planned cut can shift it. Explicit `gestures` are world times and take priority. Read `decisions` for the timing and reason. Set `motion:false` to disable inference.
- Both candidates stay on one side relative to the heading. Lock `side` to left or right when needed. Five rays per beat test static faces up to 90% of the distance to the subject. Fewer blocked samples wins, then fewer composition notes, then higher visual score. Left breaks ties.
- The score uses one 96px depth raster per shot. It weights the share of distinct silhouette edges (45%), mean outline contrast (30%), quiet background (20%) and a little near geometry along the sides (5%). Inspect the individual readings. This heuristic can favour a bright edge over meaningful action. It cannot see texture, shadows or acting.
- `preview:true` writes only the selected take's flat-colour PNG at `preview.path`. Static groups and live actors at spawn use one frame per shot. Scheduled movement gets two, plus a middle frame for risk or a nearby action cut. Moving subjects use a blocking dummy (approximate colour with `fill:'#ff9045'`). Above 30,000 faces or outside 1:4 to 4:1 the visual pass is skipped and the geometric checks remain.
- The scout leaves the stored plan untouched. Edit the returned keys and spans as needed. Send `shoot: {plan:result.plan,size:result.size,contact:3}` to **replace** the stored plan and inspect actual rendered frames. Render with `shot:{motion:'plan',params:result.size}` after review. Keep the same size when editing. Combined calls use shot dimensions over shoot.size. Stored positions stay fixed when exporting at another aspect.

From control, run `node scripts/scout-examples.mjs` for the pier examples. The adaptive sheet uses a proxy. The movement strip places the sample mesh at each shot's midpoint using the same cameras.

### Compose around an action

For a running jump use a moving figure ID from `shoot: {}`. Supply one blocking pose per shot. The sequence sets cut times and preferred angles. Action framing fits the entire projected pose in place of the usual shot sizes.

```json
{"subject":{"world_ref":"sk_example"},"shoot":{"size":{"width":1280,"height":720},"scout":{"on":"walker:0","preset":"pursuit","action":{"poses":["anticipation","leap","landing"],"styles":["athletic","heroic","impact"]},"preview":true}}}
```

- Pick `sprint`, `anticipation`, `leap`, `twist`, `landing` or `recovery`. An individual entry can instead be a joint map with [x,y,z] positions relative to the subject's ground origin, in standing heights. +x is forward, +y left and +z up. Supply hips, chest, head and both sides of UpperArm, LowerArm, Hand, UpperLeg, LowerLeg, Foot and Toes (e.g. leftUpperArm). Use actual joint positions, not local bone rotations.
- Use `style` across a cut or `styles` for three separate choices. Athletic favours a lateral view, kinetic a wide low lens, heroic a low three-quarter, acrobatic a raised angle, impact a close wide lens, spectacle more environment, intimate a front-biased longer lens and handheld a gentle camera shake. These are preferences. All keep the full pose.
- Each candidate projects the joints, measures limb shortening, spacing, torso and head clearance, projected spine length and front-facing angle, then checks three sightlines through static geometry. The next shot favours a change of at least 30 degrees. Inspect `comparisons[].poses` for the chosen bearings (unsigned from front), elevation, metrics and blocked rays.
- The preview draws one articulated dummy per shot at its midpoint. This is blocking. The resulting subject-relative keys move with the subject, but the poses do not write animation, extract live joint transforms or guarantee framing between beats. Check the actual performance with a rendered contact sheet. The separate composition notes still assume a standing subject.
- From control, run `node scripts/action-studies.mjs` to compare the pursuit full-body camera with the action solver on identical geometry.

### Seeded two-person fight coverage

Choose two distinct walker or human entity IDs from `shoot: {}`, already staged in the world.

```json
{"subject":{"world_ref":"sk_example"},"shoot":{"size":{"width":1280,"height":720},"scout":{"preset":"fight","on":"walker:0","against":"walker:1","seed":91,"preview":true}}}
```

Omit seed for a fresh take through forge_motion. It returns the generated unsigned 32-bit seed. Repeat the same inputs, seed and world for the same cameras. Save the plan itself to retain a cut across solver changes. The pure JS function defaults to seed 0.

The seed steers lens, preferred bearing, elevation, padding, arc, lift and distance change independently per shot. The face-off and response frame both bodies. The exchange frames the upper bodies. Candidates keep screen order, reward space between heads and visible hands, and test static obstructions at five marks per shot. The camera stays on one side of the performers' shared line. Set side to left or right to lock it. A seed changes the camera choices, not the choreography.

The preview turns the dummies toward one another. To change the three beat poses, supply `pairs: [["ready","ready"],["reach","cover"],["recoil","return"]]` in on / against order. Each entry also accepts a custom joint map as described above. This is an alternative to the single-figure action field. Review overlaps and distances on the real performers. The scout writes no animation. It bakes editable world-space keys from sampled positions, so re-scout after blocking changes. Live actors are estimated at spawn. A crossing between samples can still break continuity.

From control, run `node scripts/fight-studies.mjs` to compare seeds. The optional `scripts/fight-motion.mjs` demo interpolates the dummy poses for a moving-camera comparison, with a raw video pipeline in its header.

### Seeded cinematic events

A shoot plan's optional `cinema` field works on any world shot. Supply it on `shoot.plan` with your existing cameras and shots, or on `shoot.scout` to include it in a proposed cut. For example:

```json
{"subject":{"world_ref":"sk_example"},"shoot":{"size":{"width":1280,"height":720},"scout":{"preset":"fight","on":"walker:0","against":"walker:1","seconds":3,"seed":93,"cinema":{"events":[{"at":1.425,"point":[0,0,1.56],"trails":[[-0.54,0,2.24],[0.54,0,2.24]]}]},"preview":true}}}
```

- Mark 1–16 events in world seconds. Each point is an authored [x,y,z] position in the world's own units. Up to eight optional trail origins per event draw tapered light streaks toward that point. Place these marks on an existing animation. The primitive does not add performers, props or collision detection.
- Omit the scout seed for a fresh take. A fixed scout seed repeats the camera and defaults the treatment seed. Set `cinema.seed` separately to change the treatment with the same camera preferences, or pin `cinema.style` and vary particle placement. For identical cameras across grades, edit the saved plan directly. Remove the resolved style before changing the seed if you want a fresh style draw. Direct plans default to seed 0.
- Styles are `samurai` (warm monochrome), `anime` (cel colour and speed lines), `fantasy` (cool low light), `realism` (subtle film colour) and `graphic` (limited palette and halftone). The grade spans the whole plan. Events drive a local speed ramp, lens impulse, edge light, exposure, trails and sparks. Authored shot time maps take priority over automatic ramps.
- The scout preview, world contact sheet and world plan raster captures use the shared colour and effects pass. The live page and DCC exports do not bake these raster effects. The lighting is a screen-space approximation. A projected mark does not test foreground occlusion. Check the full cut for intervening geometry.
- From control, `node scripts/clash-studies.mjs data/clash --movie` generates a numbered 20 fps PNG sequence and a labelled still for each treatment. The example adds its own theatrical light props and reserves camera headroom for them. The plain scout uses the world's existing geometry and paired blocking dummies.

## After Effects → plan

| After Effects | Plan |
|---|---|
| Camera layer | `cameras[]` entry, `id` |
| Two-node camera (auto-orient toward point of interest) | `type: 'two-node'`, each key has `pos` + `poi` |
| One-node camera | `type: 'one-node'`, each key has `pos` + `yaw` / `pitch` (degrees; yaw 0 looks along +x, counter-clockwise; pitch + looks up) |
| Z rotation | `roll` (degrees; + banks the camera clockwise) |
| Preset (35mm, 50mm …) / focal length | `lens: '35mm'` or `focal_mm: 35` (film 36 mm wide, `film_mm` to change); `hfov` in degrees also reads |
| Keyframe at a time | a key `{ t, … }`, `t` in seconds of the world clock |
| Linear keyframe | `ease: 'linear'` (the default, as in AE) |
| Easy Ease (F9) | `ease: 'easy ease'` — speed 0, influence 33% on both sides of the key |
| Easy Ease In / Out | `ease: 'easy ease in'` (arrival) / `'easy ease out'` (departure) |
| Hold keyframe | `ease: 'hold'` — holds until the next key, then cuts to it |
| Spatial auto-bezier / linear | `path: 'smooth'` (default; curve through the keys at constant speed) / `'linear'` |
| Parent camera to a null / link POI to a layer | `pos` / `poi: { follow: 'car:2', offset: [x,y,z], frame: 'subject' }` |
| Cut between camera layers | `shots: [{ name, camera, span: [t0, t1] }]` |
| Time-stretch a layer (slow motion) | a shot's `speed`: `0.25` plays its span four times slower, `2` twice as fast |
| Time remap / speed ramp / freeze frame | a shot's `time`: `{ span: [t0, t1], speed, ramp? }` and `{ at, hold }` (see Time) |

A key missing `poi`, `lens` or `roll` keeps the previous key's. Coordinates are the world's own units, z up (the readout gives metres).

## Time

Key times and shot spans are the WORLD's clock. A shot shows the world over its span: shots in sequence cut a continuous action, and two shots over the same span are coverage of one action from two cameras. On the World page the plan drives the clock, so a cut replays the action, as in an edit. A shot's `speed` (0.05 to 4, default 1) stretches it on the program clock: `{ span: [2, 3], speed: 0.25 }` is a four-second slow-motion replay of one second of the world. A science world says so on screen while it plays.

A shot's TIME MAP says more, inside its span (presentation only: the world steps as it always does):

- `time: [{ span: [2.4, 3], speed: 0.1, ramp: 0.2 }]`: that stretch of the world at a tenth of its speed, eased down and back over 0.2 world seconds at each end (a speed ramp). Words: `slow: [t0, t1]`, `from` / `to`.
- `time: [{ at: 2.6, hold: 1.5 }]`: the world held at an instant for 1.5 screen seconds (a freeze frame, an impact's beat); `frames: 6` counts frames at the plan's fps; `freeze: 2.6, for: 1.5` also reads. Holds sit anywhere, inside a stretch too.
- `clock: 'screen'`: the camera's keys play on the screen's clock from the span's start (key times still seconds, counted from the shot's start on screen), so it orbits or pushes in at its own pace while the world holds or crawls: bullet time.
- `grain: 'twos'` (or `'threes'`, 2, 3): the world shown on twos at the plan's fps, the camera on ones, as limited animation is shot.

A rendered film steps the world to each frame's `world_t` and frames the camera at its `camera_t` where the two part. A live world plays on its own clock, so its page plays a time map in real time (the readout says so). The readout gives each warped shot its world seconds, its slowest speed, the seconds it holds and its grain.

## Following what moves

`shoot: {}` (no `plan`, no `ops`) lists what a key can follow (`subjects_at: <seconds>` gives where each one is): `walker:<i>`, `car:<i>` (signalised traffic included: it stops at lights), `mover:<group>`. A followed key is read at the instant being shown; a segment between a fixed key and a followed one eases from the place onto the subject (a pickup) or off it. `frame: 'subject'` turns the offset with the subject's heading — x forward, y left, z up — so `[-3.5, 0, 1.3]` rides behind and above. A world's controllable entities (the player, AI, scripted movers, physics) move LIVE: follow one as `entity:<id>`. Its place is not known until it plays, so the plan's readout assumes it at its spawn, and the World page evaluates that camera's keys each frame against where the entity really is (its path drawn as a trail behind it).

## Framing in words (`frame`)

Say the shot, not the coordinates: a key `{ t, frame: { on, size, angle?, side?, place?, lens?, dutch?, follow? } }` in place of `pos` / `poi` (or the op `frame { camera, t, on, … }`, which adds the camera when it is new) is solved on the subject `on` names at `t`, so the frame read gives back the words.

- `size`: `ecu` extreme close-up (eyes and mouth) · `cu` close-up (head and the top of the shoulders) · `mcu` medium close-up (chest up) · `ms` medium (waist up) · `mls` medium long, the cowboy (thigh up) · `fs` full (head to foot) · `ws` wide (the figure in its place) · `ews` extreme wide. The words people say read too ('close-up', 'cowboy', 'establishing').
- `angle` (the lens's tilt): `eye` · `high` (looking down: smaller) · `low` (looking up: larger) · `overhead` (bird's eye) · `worm`, or degrees down (+) / up (−). A tilt a size cannot hold is eased toward level, with a warning.
- `side` (where the camera stands round the subject, from the way it faces; its left is +90°): `front` · `three-quarter-left` / `-right` · `profile-left` / `-right` · `three-quarter-back-left` / `-right` · `back`, or degrees.
- `place` across the frame: `lead` (the default: room ahead of the way it faces) · `left` / `right` (the thirds) · `centre`.
- `lens` ('85mm'; each size has its own by default), `dutch` (degrees of roll, `true` for 12).
- `on` a subject (`walker:0`, `car:2`, `entity:hero`) RIDES it (the key's ends follow it in its own frame, so the framing holds as it walks or turns); `follow: false` stands the camera where the subject is at `t` (it walks through a locked-off frame). `on: [x, y, z]` with `heading` (degrees) and `height` (m) frames a thing that stands still.

The key keeps `about` and `framing` (its words); moving or re-aiming it by hand (`set_key` pos / poi) drops them.

## Named moves (`move`)

Say the move: a key `{ t, move: { kind, on, for?, …framing words } }` (or the op `move { camera, t, move, on, … }`, which adds the camera, and a shot over the move, when it is new) lays the keys that make it from `t`, each framed in words on `on`, so on a walker it rides and the frame read reads each key back. Its keys replace the camera's keys in its span; afterwards they are ordinary keys (set_key, ease).

| move | what it does | its words (defaults) |
|---|---|---|
| `push_in` / `pull_out` | the dolly in or out, the lens kept | `from` / `to` sizes (ms → cu; cu → ws) |
| `dolly_zoom` | the size held while the lens changes: the place stretches or closes in round the subject | `from` / `to` lenses (24mm → 85mm), `size` (mcu) |
| `arc` | round the subject at one size, a key every 30° | `by` degrees (90; + toward its left), `side`, `size` (ms) |
| `crane_up` / `crane_down` | the boom: eye level at a size up to a high wide, or down | `to` an angle (high), `to_size` (ws) |
| `track` | alongside a subject as it moves; on a still point, a truck | `side` (profile-left), `size` (fs); `by` metres for a truck (3) |
| `whip_pan` | a pan so fast it blurs, the camera held | `to` the subject or point it lands on (required) |
| `crash_zoom` | the lens slammed in from where the camera stands | `from` / `to` sizes (ws → cu) |
| `handheld` · `steadicam` · `run` · `rumble` | the camera's shake over `for` seconds, or its whole range | `amount` (1), `seed` |

`for` is the move's seconds (each has its own: a whip 0.35, a crash zoom 0.3). Said words read too ('dolly in', 'vertigo', 'orbit', 'swish pan', 'snap zoom', 'hand-held'). A shake is the camera's `shake` (`set_camera { shake: 'handheld' | { style, amount, span } | null }`), laid over its keyed path by the sampler, seeded, so a render, the page's track and the Blender frames shake the same; a camera following a live entity is not shaken on the page. The frame read lets a whip pan leave its subject between its keys, and reads no composition inside a whip or a crash zoom.

## The frame read (`composition`)

Beside the readout, the door answers what each shot FRAMES: the subject it is about (the key's `about`, else the one its camera follows, else the one standing at its point of interest), read at the shot's start, middle and end: its `size` (`sizes` when it changes), `headroom` and `eyes` (shares of the frame from the top), `across` (0 left, 1 right) and `facing` (left | right | toward | away). Its `notes`, each with a fix, are advice:

| code | what it says |
|---|---|
| `lost` | the subject leaves the frame |
| `head-cut` | a medium shot or wider cuts the head off at the top |
| `loose-head` / `eyes-low` | too much room over the head; the eyes well below the upper third |
| `joint-cut` | the bottom edge cuts at the knees or the ankles |
| `short-sided` | a figure facing frame right sits on the right (its room is behind it): lead room |
| `jump-cut` | the next shot of the same subject turns under 30° round it and keeps or moves one size |
| `direction-flip` | a mover goes frame right, then frame left after the cut: the line is crossed |

A shot of nothing in particular is read but advised nothing. Whether the frame reads is the eyes gate: LOOK THROUGH on the World page.

## The contact sheet (`contact`)

`shoot: { contact: 3 }` beside `plan` or `ops` (or alone, on the plan there) renders the plan's CONTACT SHEET: each shot of the running order at its start, middle and end (`1` the middle, `2` start and end), captured on the world's own page, laid a row a shot with the rule of thirds over each frame, each row headed by the shot, its camera, what it is about and the frame read's notes, each frame captioned with the size it reads. One PNG in the world's outcome folder (`contact.path`, `contact.url`), named by the plan, so the same plan's sheet is the same file. Seconds, not the film's minutes: LOOK at it (the agent: Read the PNG) before rendering the film. The frame read measures where things land; only the picture shows what stands in front and where the eye goes. The skill `/direct` is the loop round it.

## Live worlds

A world that plays live (it has entities or physics) cannot rewind, so its plan runs on the world's own clock: the shot whose span holds the clock plays (the last one begun), a shot that starts before the one before it ends cuts in when that one ends, the panel has no scrubber, and a shot chip pins that camera until clicked again. The tools say so in `live.notes`.

**Event cuts.** A shot with `on: 'goal:*'` (or a list of patterns; `*` matches any run) is CUED: it has no place in the running order, and in a live world it cuts in when the world's event bus logs a matching event — a reaction's `goal:reached`, a `door:*`, a `pickup:*` — plays its span's length with its keys and pieces timed from the event, then hands back to the running order. `set_shot { shot, on }` cues a shot; `on: null` puts it back. Its `in` transition plays its incoming half. If every shot is cued, the first camera holds the running order until one fires. `forge_motion` does not render a live world's plan yet (record a `traversal`).

## Set pieces (`pieces`)

Flats and shapes placed for the camera, not for the world: they render (in the page and in `forge_motion`) but are not world geometry. `kind`: `wall` (faces back toward a camera behind it), `floor`, `ceiling`, `pipe` (an open tube along its x; `radius`, `length`, `rings` banding in `color` / `color2`, `cap: 'far' | 'near'`), `frame` (a panel with a hole; `shape: 'round' | 'square'`, `border`; the key's `open` 0..1 is the aperture: an iris). `size: [a, b]` for walls, floors, ceilings, frames.

`attach: '<camera id>'` rides that camera: a key's `at` is in the camera's frame — x down the lens, y to frame left, z up, banked with its roll — as an AE layer parented to the camera. `attach: 'world'` (default) places it at world coordinates. Keys `{ t, at, rot: [yaw, pitch, roll], scale, opacity, open, ease }` time like camera keys. It shows during its `shots` (default: its camera's shots, or every shot for a world piece), within `visible: [t0, t1]` when given.

**Along a path.** A `pipe` with `along: '<camera id>'` is swept along the path that camera travels over `span: [t0, t1]` (default its keys), carried straight on by `extend: [before, after]` and capped (`cap: 'near' | 'far' | 'both'`): a tunnel the camera really flies through, bending where it bends, standing in the world for every camera to see. `profile: 'round'` (default; `radius`) or `'box'` (`size: [width, height]`, `sides` from floor, ceiling, left, right; it stays level as the path turns and climbs). A `wall` (`side: 'left' | 'right' | 'both'`), `floor` or `ceiling` given `along` is that box with that side: walls, floors and ceilings along a path and the tube are one piece. `rings` bands it along its length (default: about one band per one-and-a-half radii).

**Portals.** A `frame` with `portal` is a window into another camera: its hole shows what that camera sees, rendered from where the viewer stands relative to the frame, so the view through it shifts like a doorway's and a camera that flies through the hole arrives exactly in the other camera's picture. `portal: '<shot>'` (or `{ shot }`) looks out of that shot's camera at its first instant; `{ camera, t }` out of a camera at a fixed time; `{ camera }` live. Anything behind the far camera is clipped away. The far view shows the world, not the far shot's own set pieces, at the world time showing (a cut that jumps the clock moves what moves). Match the two lenses for a seamless crossing.

Recipes: a wormhole = a `pipe` `along` the flying camera; a corridor = `{ kind: 'pipe', along, profile: 'box', sides: ['floor', 'left', 'right'] }`; a road-side set = `{ kind: 'wall', along, side: 'both' }`; a corridor riding the camera instead = a `floor` at `[6, 0, -1]` and a `ceiling` at `[6, 0, 1]` attached to it; stage doors = two `wall`s at `[1, ±0.3, 0]` keyed apart to `[1, ±1.6, 0]`; a portal frame placed in the world that the camera flies through.

## Transitions (a shot's `in`)

`in: 'fade' | 'wipe' | 'iris' | 'pipe'` or `{ type, duration, color, dir }` is how the cut into that shot plays. It expands into pieces on the outgoing camera's last half and the incoming camera's first half, sized to the lens: `fade` (to `color`, black by default), `wipe` (`dir`: 'left' enters from frame left, 'right', 'up', 'down'), `iris` (a round frame closing and opening), `portal` (a door stood where the outgoing camera will be at the cut, its hole a window into the incoming camera: the camera flies through into the next shot; the whole `duration` is the approach; a camera that barely moves gets the window as an iris opening from the middle), `pipe` (fly into a ringed tube laid along the camera's own path and out of another; `radius`, `profile: 'box'` for a corridor; a camera that barely moves gets a straight tube slid over its lens). The first shot's `in` plays only its incoming half. Write the pieces yourself to bend one.

## Edits (`shoot: { ops }`)

`frame { camera, t, on, size?, angle?, side?, place?, lens?, dutch?, follow?, ease? }` (a key said in words, above) · `move { camera, t, move, on, for?, … }` (a named move, above) · `add_key { camera, key }` · `set_key { camera, t, to?, pos?, poi?, lens?, ease?, roll? }` · `remove_key { camera, t }` · `ease { camera, t? | times?, ease }` (no time = every key) · `retime { camera?, scale?, shift? }` (keys and that camera's shots) · `set_camera { camera, name?, lens?, path?, type?, shake? }` (flipping the type keeps the view) · `add_camera { camera, shot? }` · `remove_camera` · `add_shot { shot, at? }` · `set_shot { shot, name?, camera?, span?, in?, speed?, time?, clock?, grain? }` · `remove_shot` · `move_shot { shot, to }` · `add_piece { piece }` · `set_piece { piece, …fields }` · `piece_key { piece, key }` (a key at an existing time merges) · `remove_piece` · `set { fps }`.

## Exports

- **Video:** `forge_motion { subject: { world_ref }, shot: { motion: 'plan' } }` (GIF / MP4; `params.shot` for one shot). Set pieces, transitions and roll render; gizmos never do.
- **Blender:** `export: 'blender'` on that forge (or `node scripts/export-blender-film.mjs --motion <mo_…>`) writes one shot file per plan shot under `shots/`; `film_shots.py` lays them out as cuts, a Blender camera and a timeline marker each, keyed on exactly the frames the render captured. The world is frozen at its export pose; roll is not carried (the film cameras track a target).
- **glTF / Godot / Unity:** a world GLB carries the plan as animated cameras — `shot:<camera>` (its keyed range, world-clock seconds) and `shot:program` (the edit from 0, STEP so cuts are cuts), roll included; field of view is the first frame's (core glTF cannot animate it). Godot's importer brings them in as Camera3D nodes with their animations on the imported AnimationPlayer.

## Readout (the machine gate)

`duration_s`; per camera `path_m`, `peak_speed_mps`, `lens_mm`, `follows`; `jumps` (frames where the camera teleports: a followed car wrapping its lane); `clearance.passes_through` (where a move crosses the world's faces) and `clearance.runs_into` (where a camera's eye is inside a moving car or walker — measured boxes on their scheduled routes — while its shot plays: `{ camera, t, subject, at }`, the first frame of each run). All advisory. Whether the shot reads is the operator's eyes gate on the World page.

## Example

```
{ cameras: [
    { id: 'crane', type: 'two-node', lens: '24mm', keys: [
      { t: 0, pos: [-16, -20, 24], poi: [20, 14, 0], ease: 'easy ease' },
      { t: 4, pos: [6, -7, 4], poi: [20, 12, 2], ease: 'easy ease' } ] },
    { id: 'chase', lens: '28mm', keys: [
      { t: 0, pos: [19, 9, 3.5], poi: { follow: 'car:3' }, ease: 'easy ease out' },
      { t: 3, pos: { follow: 'car:3', offset: [-3.5, 0, 1.3], frame: 'subject' }, poi: { follow: 'car:3', offset: [4, 0, 0], frame: 'subject' } } ] } ],
  shots: [ { name: 'Establishing', camera: 'crane', span: [0, 4] }, { name: 'Pick up the car', camera: 'chase', span: [0, 6] } ] }
```

### Sakuga timing and impact inserts

Add this cinema object to a world shoot plan or scout. Choose an event time in world seconds and the point of emphasis in world coordinates.

```json
{"cinema":{"seed":42,"style":"anime","sakuga":{"intensity":0.85,"impactFrames":true,"smear":true,"cuts":true},"events":[{"at":1.25,"point":[0.27,0.15,1.51]}]}}
```

At 24 fps the sampled film uses threes in anticipation, twos building toward the event, ones in the rush and a seeded hold. The camera clock runs continuously. Other rates scale the intervals. The original shot duration stays fixed. Explicit time and grain take precedence. With cuts enabled, short lens inserts reframe the event from the same camera position. The source plan stays editable.

Set impactFrames to false to suppress the single high-contrast ink frame. Ordinary cinema sparks and exposure remain. Preview the edit at playback speed before publishing. Use cuts and smear independently. Intensity controls hold duration and insert strength. Zero bypasses the extra edit.

For a skeletal smear, pass two world-space pose dictionaries and chains of joint names to skeletalSmear in shoot/sakuga.js. Use the returned faces directly in a depth renderer or pass their corners as event.sweeps (up to 32 quads) for projected ink ribbons. The latter are overlays without depth testing. The compiler cannot infer joints from arbitrary world pixels. The static scout sheet does not play the edit. Live game playback is unchanged.

Run `node scripts/sakuga-study.mjs /tmp/study 42 anime` from control to render the two-performer rehearsal as numbered PNGs and a sampled camera log. Try 93 graphic for the second treatment.
