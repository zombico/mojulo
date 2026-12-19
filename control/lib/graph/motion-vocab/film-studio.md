---
{
  "id": "film-studio",
  "name": "Film studio (a film of scenes: its departments, boards, cut, the film shot in mojulo and its Blender packs)",
  "family": "motion",
  "entry": "forge_motion",
  "summary": "A FILM of several scenes with one cast, its sets, its look and its edit, made the way an animation studio makes one: in departments and waves, each scene boarded and approved by the person, then cut as an animatic with its voices and dubs, then FILMED: shot in mojulo scene by scene and cut into one video (minutes, resumable), and, for the high-end render, in Blender.",
  "when": "Reach for this on 'a short film in three scenes / an animated short with my characters / make the whole film / the edit / approve the boards / the animatic of the film / film it / the video of the film / render every scene in Blender / an episode'. One scene alone is the scene-film card."
}
---

A film is a stored recipe (a sketch of kind `film`). Its page is its book: the departments' table, what to do next,
and each scene with its board strip, its script, its advice and its approval. Every scene is played by the same core
as one screenplay forged alone (`get_motion_vocab({ id: 'scene-film' })`), so a scene's words are that card's words.

## Write it

```
forge_motion({ film: { write: {
  title: 'The Key', look: 'anime',
  cast: { ada: { persona: 'sk_…' }, jon: { hero: 'sk_…', style: 'thespian' } },
  sets: { room: 'sk_…' },
  scenes: [
    { id: 'door', set: 'room', cast: { ada: {}, jon: {} }, script: 'ADA: You kept the *key*.\nJON (worried): I kept everything.',
      voice: { 1: '/abs/l1.wav' }, dub: { fr: { 1: { audio: '/abs/fr1.wav', text: 'Tu as gardé la clé.' } } } },
    { id: 'end', cast: { jon: {} }, script: 'JON: She never asked.' } ],
  edit: { order: ['door', 'end'] } } } })
```

- The cast is the film's. Each part plays from a `persona` or a `hero` (none: the default realistic hero, advised),
  with its `register`, `style`, `role` and `height`.
- A scene names who is in it. `cast: { <who>: { mark?, style?, role?, register? } }` gives the scene's words over the
  film's.
- A set is a stored world, named once in `sets` and used by any scene's `set`. A scene's `hour` is the time of day
  it is shot at there (the `scene-film` manual): one set, any hour. A scene's `clouds` is the sky over it, its `wind` moves the set's trees. A scene's `life: true` has a city's own traffic
  drive and its own people walk through it in the Blender film (the same manual). The film shot in mojulo has a
  world's own life in it always.
- **A set can be asked for, with no world made first.** `sets: { lake: { words: 'a grassy field by a lake at dusk',
  seed? } }` says a land in words; `sets: { street: { cube: 'valley-morning', show: 'geotown', seed? } }` names a
  geocube preset and how it is laid (`path`, `trail`, `town`, `geotown`, `geocity`, `hall`; the presets and words are
  the geocube's: `get_sketch_vocab({ id: 'geocube' })`).
  - The film makes the place once, when it is written, and keeps its ref beside the words. The same words and seed
    are the same place.
  - Edit the film and the place is kept. Change the words and the same world is changed in place.
  - The readout's `sets` says what the words read; a word nothing read is advised (`words-unread`). A place is made
    of the land, what grows, the water, the sky and the hour: a thing or a person is not read (dress the scene with
    it, `props`).
  - A town or a city takes longer to make than a land, a city minutes.
  - **Construction.** A place asked for by preset also takes what its builders build and how it is laid, in the
    geocube's own keys: `style` (a starter: `tudor-market`, `art-deco`, `brutalist`, `bay-and-gable`, `main-street`,
    `walk-up`…, or a style of your own), and `geotown`, `geocity` or `town` (`{ cube: 'valley-morning', show:
    'geotown', style: 'tudor-market', geotown: { streetscape: 'leafy' } }`). The readout's `sets` says the style.
- **A set can be a room asked for.** `sets: { den: { room: 'living', style?: 'dark-academia', brief?, size?: ['14ft',
  '18ft'], windows?, doors? } }`: one of `living`, `bedroom`, `dining`, `study`, `entry`, drafted and decorated by the
  interior designer (the `interior` card's styles and briefs). Its furniture, door and windows are places a script
  names ("Ada crosses to the bookcase."). A new `style` or `brief` redecorates the same room; another room, size or
  openings makes another. A room is lit by its own lights: a scene's `hour` does not light it.
- **The set department proposes a place.** A scene with no set plays on a bare stage. Where its words name a place
  (an order's notes on the event, else its script), the readout advises `no-set` with what they ask for and the
  patch that takes it: a street of houses for a house, a door or a street; a city for a corner, a tower or traffic;
  a land in the scene's own words for a field, a lake or a trail; a room for a lounge, a bedroom, a study or a scene
  "inside"; and the hour they name. It proposes; take it, change
  it (the preset is only a starting look), or leave the scene on its stage.
- Set `look` on a film or order. Override it on a scene or order event. For example, use `"look":"cels"` on the film and `"look":"world"` on the establishing scene to inherit the set's Vexar recipe.
  Native film draws Cels actors against an Afterglow set. `afterglow` uses gentler bands throughout. `animation`, `pigment`, `sculpt` and `continuous` apply one treatment throughout. `ensemble` assigns animation to actors, sculpt to props and pigment to scenery.
  Keep `film` (default) or `anime` for legacy behaviour. Blender uses anime for Cels, Afterglow, animation and ensemble, and film for the other new choices. Native baked colour has no WebGPU portrait buffers. Grade and grain cover the whole film.
- `camera`: the film's camera style (classical | verite | planimetric | still | oner | kinetic | observational, the
  `scene-film` card), and a scene's own `camera` over it. The Camera department owns both.
- `render: { light: 'setups', dof, motion_blur, samples }` sets the Blender render for every scene (the `scene-film`
  card). The Look and light department owns it.
- `edit.order` is the order the scenes play in.
- Recordings are bound as they are written, so the row keeps no path.

Then edit in place: `film: { ref, patch: [{ op: 'set' | 'remove', path: '/scenes/1/script', value }] }`. A call
with only `{ ref }` reads.

## The departments, in waves

`script` and `edit` are the main agent's. The others can be a subagent's each, a wave at a time.

| Department | Owns | Answers |
|---|---|---|
| script | the scenes' words | a scene that does not play, no one moving, a slowed line |
| casting | who plays each part | a part with no body, a part in no scene |
| set | the worlds, the marks | a wall between a camera and the actors, speakers too far apart |
| performance | style, role, register | a speaker turned away, a speaking extra |
| camera | the coverage, its camera style, the grain | a shot held too long, no close-up, a cross that flips the line |
| voice | recordings and dubs | a recording for other words, a dub running over, a half-recorded scene |
| look | look and grade | |
| edit | the order | |
| render | boards, cut, the film, packs | an unapproved board, a scene changed since its approval, what the film shot in mojulo does not perform |

The waves are script and look, then casting, set and edit, then performance and voice, then camera, then render.

## A cutscene made to order

Another studio (the game studio, for one) hands over what it already has and gets a cutscene back.

```
film: { order: {
  title: 'The meeting at the lake', from: '<the game\'s ref>', for: 'the prologue',
  cast:   { ada: 'sk_…', jon: 'sk_…' },            // its characters: a persona's or a hero's ref (or { persona | hero })
  places: { lake: 'sk_…', street: 'sk_…' },        // its geocubes, levels, rooms: the sets (or a place asked for:
                                                    //   { words } | { cube, show }, as a film's `sets`)
  events: [{ id: 'arrival', place: 'lake', who: ['ada', 'jon'], notes: 'Ada finds Jon waiting. He has bad news.' },
           { id: 'parting', place: 'street', notes: '…', script: 'ADA: …', props: { car: { thing: 'sedan', at: [3, 2] } } }],
  deliver: 'animatic' } }                            // or 'film': the scenes filmed (shot in mojulo, or rendered in Blender)
```

- **It writes a film**, kept like any other: the cast is the client's characters, each place a set, each event a
  scene in the order given. The brief is kept in the film (`order`) and shown at the top of its book.
- **An event is the client's notes on what happens.** Where the client wrote a `script`, the scene plays it as given.
  An event with notes only is `unwritten`: the script department is advised to write its screenplay from the notes
  (`film: { ref, patch: [{ op: 'set', path: '/scenes/<n>/script', value }] }`). It does not play until then. The
  first unwritten event's advice carries the scenario doctor's brief (`doctor`, below): write that scene from it.
- **The readout's `order`** says each event's state (`unwritten`, `written`, `boarded`, `approved`, `cut`, `filmed`:
  its Blender pack made, `shot`: filmed in mojulo, `rendered`: Blender's render), which events the client is still
  `waiting` for, and whether it is `ready`: every event cut into the animatic, or, where the order asked for the
  film, shot in mojulo or rendered.
- **`film: { ref, deliver: true }`** hands it back: the film's ref and book, the animatic (`animatic`, and
  `animatic_file` to copy), the film shot in mojulo (`filmed`, `filmed_file`), the rendered cut where there is one,
  and each event's state and board. An order not ready
  is handed back as it stands and says what is `waiting`. A change after the hand-back reads as not current.
- **`film: { ordered_by: '<the client\'s ref>' }`** lists every film that client ordered and how far each has got.
  This is how the client finds its cutscenes.
- **A game plays it.** A game's flow takes the film as a cutscene: a cinematic step `{ kind: 'cinematic', film:
  '<the film\'s ref>', next }`, or a slot of the default flow, `cinematics: { opening | prologue | ending: { film } }`.
  The game keeps the ref; the video is found each time the game is served or exported (the scenes rendered in Blender
  where they are, else the film shot in mojulo, else the animatic), so a cutscene made again is the one that plays. `export_game` copies it into
  `assets/cutscenes/`. A film with no video yet is passed over and named in `cutscenes_missing`.
- Everything else is the film's own: its departments advise, its boards are approved by the person, its runs are the
  same.

### A better order: sheets, blocks and control

Notes alone make a thin scene. An order may hand over three more things, each optional, each kept in the film:

```
cast:    { ada: { persona: 'sk_…', sheet: ['Grew up on the ferries.', { says: 'Wants the deed back.', kind: 'want', basis: 'stated' }] } },
events:  [{ id: 'arrival', notes: '…', block: { in: 'Ada thinks the deed is safe.', turn: 'Jon says he sold it.', out: 'She knows, and will not forgive it.', shows: { ada: [2] } } }],
control: 'beats'
```

- **A sheet** (`cast.<who>.sheet`, a film's part too): what is known of the character, as loose points, up to 60:
  backstory, likes, habits, a fear, how they talk. Most never reach a scene; they are for whoever writes the lines.
  A point is its words, or `{ says, kind?, basis? }`. `kind`: want | fear | speech | habit | like | dislike | past |
  bond | trait | secret. `basis`: `stated` (the person's own words, never rewritten), `asked` (their answer to a
  question), `inferred` (your reading, theirs to overrule). A sheet is played by nothing: a board's approval never
  goes stale with it.
- **A block** (`events[].block`): the scene as an input and an output. `in` what is true as it opens, `turn` the one
  thing that changes, `out` what is true as it closes, each up to 240 letters. One scene's `out` is the next one's
  `in`. The person's own beat list stays whole in the event's `notes`; the block is what the scene does about it.
  `shows: { <who>: [n, …] }` names the points of each part's sheet the scene is made of, by their place on the sheet
  counted from 1: what the turn reveals, uses or hides behind. They are always in the scene's brief. A `secret` is
  shown nowhere else.
- **`control`**: how much of the writing the person keeps. `notes` (the default): they gave the notes, the block and
  the lines are written for them, they see the board. `beats`: they agree each scene's in, turn and out before a line
  is written (`block.agreed: true`, set on their yes and by nothing else; beats they hand over as settled are that
  yes, and you tell them how your block reads them). `words`: the lines are theirs; hand them the
  brief and keep what they write as written. Under `beats` a scene with lines and no agreed block is advised
  (`unsettled`). Give an order no `dramaturgy` while a person keeps control: with it an event with no script is
  directed as a silent scene and is never briefed. Patch it in once the scenes are written.
- **The doctor's brief.** The readout's first `unwritten` advice carries `doctor`: what that one scene is written
  from. Its `step` says what the scene waits on (`write`, `settle` with the person, `theirs`), `says` what to do.
  `block` and `open` are the in, turn and out as far as they are said. `before` and `after` are the events either
  side, the joins to hold: where one is written, the lines it `ends` on or `begins` with. `parts` gives each
  character's points for this scene (`shows`: the ones the block names are marked `named`, the others are colour
  thrown on the dice, a want and ways of speaking first; `holds` counts the ones kept back). `camera` is how the
  scene will be shot and what that asks of the writing (which line earns the close-up, what a cross does to the cut,
  how long a line may run, that action with no direction of its own is a note and is not played), and `camera.faces`
  the words a line's face can be: any other word in the parentheses is a note and takes no close-up. `drama` is its
  beat of the order's dramaturgy. One scene is briefed at a time; write it and the next read briefs the next. A later
  unwritten event says only what its block waits on (`step`), so every block can be settled before the first line.
  Patch a sheet at `/cast/<who>/sheet` and a block at `/order/events/<n>/block`.
- **A scene's budget.** `block.seconds` (how long the scene may run) and `block.lines` (how many spoken lines it may
  take) are the person's to give. The brief solves them on the scene's own clock for its cast (`doctor.budget`: about
  how many words and lines the time buys, and what a wait, a look, a turn and a cross spend). Once written the scene
  as played is counted exactly: past its budget it is advised (`over-budget`: how far over, how the seconds split
  between its lines, its crosses and the rest, and its dearest lines). Nothing is refused.
- **The film's time.** `order.seconds` is how long the whole film may run, shared among its scenes and solved
  again each time one is written. A written scene has spent what it plays; an unwritten one with `block.seconds`
  holds them; the rest share what is left, each by its `block.weight` (1 where unsaid). So a scene that ran long
  leaves the next less. The share is the brief's budget (`doctor.budget.from: 'film'`), the split is on the readout
  (`order.time`), and a film past its time, or with nothing left for a scene still to write, is advised
  (`over-time`, with the scenes furthest past the share they would have had).
- **Reading the words back.** `film: { ref, read: 'scripts' }` answers the readout with `scripts` (each scene's
  script in the cut's order; an unwritten one has none) and `sheets` (each part's whole sheet, its points numbered
  as `shows` names them). A plain `{ ref }` read carries neither.
- The whole method, from a pile of ideas to scenes that join: `get_catalyst({ id: 'draft-doctor', stage: 'start' })`.

## Approve, then run

- **`film: { ref, run: 'storyboard' }`**: every scene's board in seconds, with no actor minted. The run's page is the
  film's book with each scene's panels.
- **`film: { ref, approve: { <scene>: 'board' } }`**: the person's call, made after they have looked. It is stamped
  with what the board was drawn from, so a later edit reads as `stale`. `null` withdraws it.
- **`film: { ref, run: 'animatic' }`**: ONE cut (`motion.mp4`), every scene's panels on one clock.
  - Its voice track is the scenes' recordings laid end to end.
  - Each dub is its own track. A scene with no dub falls back to its own voice.
  - Captions are joined the same way, and each language is a tagged audio track and subtitle track.
- **`film: { ref, run: 'film' }`**: THE FILM, SHOT IN MOJULO. Each scene is played on its set's own World page by
  its cast and shot by its coverage (the `scene-film` manual's `film` form), then joined into ONE cut (`motion.mp4`)
  with the film's sound, as the animatic's is laid. No other program runs.
  - Minutes a scene: about a minute for a hero, then the set's own page sets the pace. A city or a bare stage draws
    a few frames a second; a landscape (grass, trees, its own light) draws a frame every few seconds, about a
    minute for each second of film.
  - The call works until its budget (`MOJULO_RUN_BUDGET_MS`, else 300 s) and returns `pending`. Call it again: a
    scene shot at its current stamp is kept, and a scene cut short keeps its frames and goes on from the next one
    (`ran.scenes.<id>.pending: { frames, of }`). The cut is made once every scene is shot.
  - `ran.scenes.<id>.shots` gives each shot a `still`. Nobody has looked at the film yet: look at the stills, then
    show the person the cut.
  - `ran.advice` says what a scene asks that this film does not perform (`native-unread`, `native-face`).
- **`film: { ref, run: 'blender' }`**: the high-end film, where it is wanted: each scene's Blender film pack under `scenes/<id>/blender/`, plus `cut.py`,
  which joins the scenes' renders in order, picture and sound.
  - Minting is minutes per scene, and each hero is minted once a call. The call works until its budget
    (`MOJULO_RUN_BUDGET_MS`, else 300 s) and returns `pending`. Call it again: scenes already made at their current
    stamp are kept.
  - **The render worker renders it, on a machine with Blender:** `node scripts/render-film.mjs <the run's folder>
    --preset final [--budget-min 60]`.
    - Each pack is built once and rendered chunk by chunk, a chunk never crossing a cut, then encoded with its voice.
      `cut.py` then joins the scenes.
    - It is resumable: frames on disk are never rendered again, and running it again goes on.
    - Its `render.json` is what the readout shows: each scene's frames done and whether it is encoded. The next move
      names the command.
  - The tool never launches Blender.

`scenes: [<id>]` limits any run to those scenes. Rendering unapproved boards is allowed, and the readout says so: the
gate advises and never refuses.

## Not yet

- Cuts only: `edit.cuts` is kept but the cut joins scenes with cuts. There is no music or SFX bed yet.
- The film shot in mojulo draws the cast in its own light, not the set's, with no shadow on the ground, and stands no
  props (the `scene-film` manual's list).
- Panel edits are written as script and coverage changes in words; a panel cannot be dragged.

## Direct a short cutscene from an event

For live coverage put `cinematic` in a gameworld story moment in place of beats. For example, with a guardian in the cast and a gate level:

```json
{
  "id": "arrival",
  "where": { "level": "gate", "place": "pocket" },
  "when": { "reach": true },
  "who": ["guardian"],
  "cinematic": { "event": "boss-entrance", "treatment": "intimidation", "duration": 8, "seed": 42 }
}
```

The hero is the viewpoint. The first named cast member gets the reveal. Three timed camera beats use the stage's entities. The director issues no movement, teleport or level load. Existing story controls, flags and triggers still apply. Use a staged prologue with keep for a same-page handoff. The camera describes the event. Author any actual transformation, entrance animation or victory logic separately.

For a film, put the same cinematic object on a film.order event instead of script. Give it notes, a place and an ordered who list such as ["hero","guardian"]. The first part takes the viewpoint, the second the reveal. The studio supplies a timed silent hold and keyed coverage on the supplied set. Review the boards and shoot normally. Reference the resulting film on a game flow cinematic step for video playback. A rendered film uses authored marks and has no access to a live save.

Events are boss-entrance (two parts required), discovery, transformation and victory. Treatments are classic, intimidation or wonder. Duration is 4 to 60 seconds, default 8. Choose a fresh integer seed per creation and retain it on revision. The default is 0. The seed varies opening frame, lens, side and cut timing. A pre-existing screenplay with cinematic uses its own clock, with the shot spans scaled to fit.

### Stage an entrance

Set `cinematic.blocking` to true on the story moment or film order event to add movement. Omit it to retain camera-only coverage. Blocking needs a viewpoint and a second character. The seed picks the direction and distance of the approach independently of the camera. A boss approaches directly, discovery and victory use a more lateral path.

In a game the first named NPC walks toward a mark near its stand, then faces the story location or the stage start. The director tries the mirrored side and shorter strides to clear other named stands and the anchor. The level handles pathfinding and obstacles. An occupied destination with no alternative is reported as unplaced. The hero stays under the usual game controls outside the scene. The NPC stays at its new position after the scene, so a repeat trigger can start at the destination.

In a film order the first actor watches the second walk to a mark and turn toward them. The generated marks and silent screenplay are editable. The duration includes the walk, turn and pauses on an unobstructed set. A route around furniture may take longer. An existing screenplay keeps its authored blocking.

### Direct a silent performance

Add `"performance": true` to the cinematic object for a seeded delivery, or choose `"restrained"` or `"expressive"` explicitly. With the same seed, changing delivery keeps the framing choices and cut times. A victory can be a bow answered with a nod or a cheer answered with applause. The transformation keeps focus on the changing character. Supply the transformation effect separately.

In the studio, performance adds face beats and rig gestures to silent scenes. Combined with blocking, it trades part of the final hold for a pause before moving. Spoken scripts retain their own performances. In a live game, figures with compatible clips follow the scene clock without dialogue. Walking takes priority, and skipping clears the take. A shared figure uses the first cast member's take. Faces require a figure with face tracks.

### Direct a sequence with dramaturgy

Use the existing `forge_motion` film order. Add `dramaturgy` to turn notes-only events into timed silent scenes with editable coverage. Omit it to keep the ordinary unwritten drafts. For example, try this order with the same cast and different arcs.

```json
{
  "film": {
    "order": {
      "cast": { "ana": {}, "ben": {} },
      "dramaturgy": { "arc": "suspense", "duration": 15, "seed": 22 },
      "events": [
        { "id": "intent", "notes": "Ana waits.", "moment": { "opens": "visitor" } },
        { "id": "anticipation", "notes": "Stay with Ana.", "moment": { "delays": "visitor", "withhold": true } },
        { "id": "reveal", "notes": "Ben appears.", "moment": { "resolves": "visitor", "importance": 1 } },
        { "id": "reaction", "notes": "Ana reacts." }
      ]
    }
  }
}
```

- Choose `escalation` (default), `explosive`, `suspense`, `heroic`, `comedy` or `sakuga`. Supply an integer seed for reproducible alternatives. The default is 0. An agent can pick a fresh seed per order and keep it for revisions.
- Use 1–128 events. Total planned seconds default to six per event. Allow 2–60 per event, or 4–60 when requesting `blocking: true` for staged approaches. Performance defaults to automatic intensity. Choose false, "restrained" or "expressive" to override.
- An event's `moment.type` may be intent, anticipation, commitment, release, transit, interruption, contact, reveal, reversal, reaction, consequence or resolution. An exact event ID supplies the type. Otherwise the planner uses position. Notes describe the desired action for collaborators. Supply actual choreography separately.
- Name one question or a list in `opens`, `delays` and `resolves`. A question must already be open before a delay or resolution. Unresolved endings get advice. Use `withhold` to frame the first performer throughout a scene. Check the background for spoilers. Set `importance` from 0 to 1 to influence emphasis.
- Inspect `dramaturgy.beats` and the film book. Each beat has an onset `at`, planned film time `cue` at the feature shot's centre, `seconds`, pending questions, a share of 100 emphasis points, and a proposed cinematic direction. The sakuga peak adds native inserts and a hold. Set `impactFrames: false` to omit the ink frame. Check native film or contact frames for these effects.
- Revise through the film's existing patch operation, for example set `/order/dramaturgy/arc` or `/order/events/1/moment/withhold`. An event supplied with a script or cinematic keeps it. Editing the generated script, marks or cinematic by hand also protects that scene from reflow. Authored timing and changes in edit order can shift playback away from planned cues. Check the studio advice and review changed boards.

Run `node scripts/drama-preview.mjs study --still` from control for a contact comparison. Omit `--still` for 360 numbered frames at 24 fps plus data.json. The study uses the native camera plans with the same hand-keyed dummy poses across five edits.

### Direct a contested handoff in a game

Place one `exchange` beat inside `levels[id].scenes[].beats` in a gameworld recipe. Steel Serpents uses this in Hidden Jericho's engineering lab after the last terminal. The cast order is giver, then taker. The prop and optional headgear are separate named bodies. Before the exchange, bring the actors to opposite marks facing each other and, if using headgear, pin it to the taker's head. The Steel Serpents recipe shows the entrance, dialogue and exit around this beat.

```json
{
  "exchange": {
    "cast": ["hero", "krait"],
    "prop": "keycard",
    "centre": [102.7, 51.1],
    "heading": 90,
    "departure": [[100, 52.2], [96.65, 53.95]],
    "looseProp": "krait-prop",
    "propWidth": 0.086,
    "approach": 2.25,
    "duration": 2.8,
    "treatment": "espionage"
  }
}
```

Use world metres on a flat set with clear sight lines. Heading in degrees points from the card toward the giver. Allow about two metres on either side of the card for the starting marks. Duration controls the reach through recovery (2.6–6 seconds). The slide, hesitation, separation and reveal have their own timing. The card follows the taker's left hand until its next glide, spawn or exit. If you supply `headgear`, the dropped accessory remains on set. With neither accessory, the camera catches the taker's reaction during recovery. A skip lands the final positions and prop state.

For a split decision, pin a second object to the taker's hand before the scene and name it in `looseProp`. Use this option on its own, without `headgear`. Contact knocks both objects loose. The overhead shot establishes their positions, then the giver takes the second object while the taker claims the original and leaves first. Both follow their new owners until released or removed. The drop and pickups add time to the scramble. Use `approach` (1–4 seconds) to pace the walk and `propWidth` in metres for closer coverage of small objects.

Choose `suspense` for a longer hesitation, `impact` for a sharper collision, or `espionage` for a measured exchange. Set an integer `seed` to lock the coverage, otherwise the level or world supplies it. Check camera clearance in the final room. These are authored paths and joint attachments on Mojulo's rigged heroes. There is no contact physics or automatic set clearance.

For an editable starting point, `planExchange(spec, seed)` in `shoot/exchange.js` returns ordinary shot, do and wait beats with cue times in seconds. It uses Film Studio's drama planner to choose camera treatments. Game playback runs on the native scene clock. The shorthand belongs to the gameworld reader. For direct play scenes, use the expanded beats.

From control, run `node scripts/spikes/jericho/build.mjs --rehearse --treatment impact --seed 789 --out /tmp/steel` for the lightweight wardrobe and blocking pass. Open engineering-lab.html and advance dialogue to play it. Use `--inline-cast --level engineering-lab --review hold-up` in place of `--rehearse` to build the actual room and detailed cast. Both review modes bypass progression. Omit the review flags for normal play.

### Reveals and reactions

A gameworld scene can use four more standalone beats. For direct play, expand them with
`directLevelScene(scene, seed, world.levels)` from `shoot/exchange.js` before reading the play.
The individual planners live in `shoot/reveal.js`. Use world coordinates in metres and time in seconds.

- `scaleReveal` frames a subject past a foreground observer. Supply `subject`, `observer` and `target` foot positions, subject `height` and `seconds`. The seed varies the shoulder offset on the selected `side` (1 or −1). Check clearance at the actual marks.
- `reactionChain` holds for an optional `delay`, then plays a timed `clip` on `who` while cutting to `from`. Give the actor's destination `at`, `face` in degrees and `seconds`. The layered cast supports `lookUp`, `flinch` and `regret`. Use `lookH` and `fov` to refine the close-up.
- `visualCallback` recalls a fixed shot by `level`, `scene` and zero-based beat `index`. Give the original and new subject positions as `origin` and `target`, plus `seconds`. Optional `scale` changes the camera distance. The same subject id must exist in both scenes. The camera keeps its lens and bearing without replaying the opening passage.
- `destructionTransition` moves `subject` to `sinkTo` over `seconds` under a fixed camera at `from`. Give one to twelve `impacts` in order. The final smoke cue hides the original and spawns the dormant `successor` with smoke at `revealAt`. Follow this beat with a camera on the successor. Debris is visual and has no gameplay collisions.

See the `aftermath` level of `scripts/spikes/jericho/world.json` for the complete sequence.

### Blocking a vehicle boarding

Set `handsFree: true` on a gameworld scene to let the pilot's acting clips control both arms during directed shots. A shot can override the scene default. Returning to gameplay restores the held prop without changing inventory.

For a roll-on cargo conversion, set `ground.building.cargoBay` to the id of an `attackSub` machine in a sea pen with `harbor: true`. Keep `rampOpen: true` on each shot during boarding. Allow 1.65 seconds to lower the door before entry and another 1.65 to seal it once the passenger clears the threshold. The ramp is visual geometry. Author a glide through its marks, then move both actors by the same displacement on the same clock. The conversion uses a 56 m hull inside the supply ship’s 70 m footprint. Surface the carrier and bring its stern to the quay before opening. The local hinge is 27.3 m toward the quay and 9.85 m above the keel. The open lip is 33.173 m toward the quay and 11.5 m above the keel. The passenger in Aftermath folds to roughly 6 m wide and 5 m high before crossing the 7.92 m wide hatch and ramp.

## Narration and dubs

On a source or npm host, preview a saved film with `forge_motion({film:{ref,narration:{}}})`.
Use `narration:{mode:'render',voice:'af_heart',cast:{ben:'am_michael'},dubs:{fr:{voice:'ff_siwis',lines:{meet:['Bonjour.','Salut.']}}}}`
with one translated line per turn by scene. A configured local worker renders the takes.
Add `run:'animatic'` alongside narration for a cut with selectable captions. For fixed footage use
`film:{narration:{mode:'render',timeline:{seconds:4,cues:[{start:0,end:4,text:'A light appears.'}]}}}`.
See docs/Animation-Studio-Narration.md for setup and language tracks.
