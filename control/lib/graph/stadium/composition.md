# Composing venues

From control/ run `node scripts/olympic-arena.mjs` with an optional Solar Festival PNG atlas path. Open Olympic-Arena.html in a WebGL2 browser. Use Components to pick overrides. Switching venue keeps overrides. Reset clears overrides. Load sets a saved recipe as the new base. Save JSON writes a venue object independent of the game, camera and player state.

```js
import {composeVenue, layerVenue} from './composition.js';
import {stadiumProgramme} from './programme.js';
import {holoManifest} from '../tabletop/holo-arena.js';
import {meetManifest} from '../contest/meet-arena.js';

const venue = composeVenue('colosseum', {
  tiers:'olympic', roof:'dome', livery:'night', screens:2,
});
const quiet = layerVenue(venue,{crowd:.25,skyline:'off'});
const programme = stadiumProgramme([
  {id:'chess', manifest:holoManifest({game:'chess',venue:quiet})},
  {id:'race', manifest:meetManifest({event:'sprint',venue:quiet})},
], quiet);
```

- Footprint transfers shape and open ends. Tiers transfer rows and rise. Perimeter pairs the apron with its required clearance.
- Roof, facade, landmark, screen count, mast count, livery, look, skyline and crowd are independently selectable. See venueParts for values.
- The event owns the playable surface. Whole programme reserves space for every event and its opening camera. Current event refits around a single manifest.
- assembleStadium builds centred geometry and attachment points. The World path through bowlFaces still requests full facade cards. The offline gallery uses lighter facade details and skyline models. It uses the chess canvas HUD so that the overlay lives inside the active event layer.
- Venue recipes use the existing readVenue schema. Rendering options such as view, fit and pause are local to the gallery.

### Spectators

The Fans camera shows supporter details. A game can supply a shaded, anime or voxel look. Otherwise the audience follows the venue look. Team and lane colours come from the resolved broadcast, and holo visitors use duelist colours. The register controls motion speed. The gallery replaces the spectator mesh on game changes and keeps the seating layout for the same footprint. The World renderer uses the same colour resolver for its static seat mosaic. Venues without a game retain the original palette.

### Race direction

In Watch → Broadcast, the sprint and hurdles use a single recording of the seeded referee simulation. Choose Realistic, Anime or Arcade to reframe the same instant. Finish replay starts on the trailing rail and cuts overhead. The lower scrubber uses film seconds, including slow motion and holds. The race clock stops at the referee's interpolated first crossing.

For a timed exhibition, call `recordRace(data)` once, then `raceEdit(tape, style, highlight, reduced)`. Sample with `raceFrame(tape, edit, seconds)` and pass the sample and viewport aspect to `raceShot`. Use `screenAt(edit, sample.t)` to change treatments at the same race instant. Only opt into `meetChannelScript(cfg, {playback:true})` for a presentation surface. Play keeps the live camera and does not record input.

### Coverage beyond the finish line

Watch → Long jump offers All attempts and Best jump. `recordJump` selects the mark matching the final standings and retains the last airborne frame before the simulator resets the lane. The replay isolates that athlete and traces the rendered hip path. The displayed distance comes from the referee.

For live exhibitions, `ballShot(state, cfg, aspect, style, previous, dt)` reads the physics ball and court coordinates. Pass the previous shot for the same viewer and elapsed seconds for damping. Football distinguishes a ball in kicking range from a pass in flight. Tennis keeps the same side of the net during a rally and returns to the native director between points.

Hologram arenas frame the attacking and targeted squares together through destruction, with separate promotion and check shots. The native board camera owns the cuts. Human seats, tactical view and reduced motion retain full-board coverage. The gallery's Direction selector changes the elevation of these inserts. Football, tennis and holo run live without scrubbing.

### Exhibition highlights

Watch → Highlights opens a separate viewer. Next advances one clip. Back to event or Escape restores the source and its pause state. After an uninterrupted exhibition, highlights play once following a 2.5 second result hold. Reduced motion keeps highlights manual. Play sessions are excluded because their inputs can change the result.

The gallery builder runs the seeded court and pitch simulations to obtain the referee's calls. The highlight selector ranks calls, reserves space for distinct kinds of play and drops overlapping shots. The replay channel advances through the same seed in chronological order. A long tennis skip may cost a fraction of a second. Board clips carry their pre-move position and history so a late checkmate can play directly through the original hologram effects. The board search is bounded at 512 plies. Track edits use the existing race clock and put the best jump last.

### Commentary

Watch and Highlights use the same announcer. The captions are always available. To include spoken calls, run `node scripts/olympic-arena.mjs artwork/solar.png --voice` from control with FFmpeg built with Flite and MP3 encoding. The builder renders synthetic lines once and embeds them in the gallery. Select Voice off to turn them on. Playback needs no speech service. Omitting the flag produces captions without an audio bank.

`broadcast/commentary.js` maps track frames, referee calls and board beats to a timed cue. The cue's key prevents repeated speech on a held frame. Its text and detail drive the caption strip. Its side and intensity drive spectators and the indicator. Court, pitch and board shots apply its short lens impulse, except in reduced motion. Track shots already carry camera impulses. Replays start a fresh cue history and reveal results at the decisive beat. Interactive Play retains the original HUD and crowd logic.

### Kokoro announcer

The gallery can also use Mojulo Voice and the shared recording store. The default English register blends Michael, Fenrir and Onyx at 1.07×. The poles are provisional. Supply an English manifest or the JSON response from `get_voice` with `--register voice.json` on both the plan and binding commands to use the same artist settings as a voice sketch.

From control, with the Python voice worker from this branch installed as described in [local voice worker](../../../../docs/local-voice-worker.md), run these steps. Use a new output directory for the batch. The Python worker loads Kokoro once and writes numbered WAV files and matching metadata. The builder validates the rendered text, blend, rate, duration and signal before retaining the WAVs.

```sh
node scripts/olympic-arena.mjs --voice-plan calls.json
~/mojulo-voicegen/venv/bin/python ~/mojulo-voicegen/speak.py --batch calls.json --out calls
node scripts/olympic-arena.mjs artwork/solar.png --kokoro calls
```

The result includes Olympic-Arena.html and Arena-Voice.json. Select Kokoro off to hear the calls. Each original 24 kHz WAV is stored by content ID. The standalone page uses the same 16 kHz playback encoding as exhibit narration. To rebuild from the saved recordings, run `node scripts/olympic-arena.mjs artwork/solar.png --voice-manifest Arena-Voice.json` with the same outcomes directory. The manifest references recordings, so move the matching recordings directory with it.

## One exhibition through the game creator

Use the existing MCP or CLI tool `get_game_vocab` with `id` set to `gameworld-quick-meet`, `gameworld-quick-contest` or `gameworld-quick-tabletop`. Pass one of these as the quick recipe.

```js
const broadcast = {direction:'anime', commentary:true, highlights:true, crowd:'adaptive'};
const venue = {preset:'olympic', parts:{roof:'dome', screens:2, crowd:.75}};
const quick = {goal:'meet', event:'sprint', players:0, venue, broadcast:{package:'network', ...broadcast}};
const football = {goal:'contest', sport:'soccer', players:0, venue, broadcast};
const board = {goal:'tabletop', game:'chess', players:0, broadcast};
```

Directed exports support sprint, hurdles, long jump, tennis, soccer and holographic chess. Direction defaults to realistic and also accepts anime or arcade. Commentary and highlights default off. Adaptive crowds follow the game style. Use still for a stationary crowd. The sports graphics package is independent of direction. A package alone keeps the native game page. Keep player-controlled games on the native page by omitting the four direction options.

The primary channel alone reports hosted results. A changed shell seed, register or difficulty discards precomputed ball and board clips. Track footage is recorded from the new settings. Captures keep the regular scene.

For a saved English voice register use `commentary:{voice:{ref:'booth'}}`. Run the gallery worker flow above with the same register in the same outcomes directory. Importing the bank with `--kokoro` or `--voice-manifest` indexes recordings by voice blend, speed and exact line. A missing take keeps its caption. Custom names may need new takes. Speech starts muted. No voice worker is launched during game creation.

Run `node scripts/check-arena-production.mjs` from control to exercise quick creation, scene resolution, export and vocabulary discovery.
