/**
 * channels/index.js — the channel registry (channel-registry-formalization S2).
 * Assembles SETUP_CHANNELS + RUNTIME_CHANNELS from the per-channel modules and owns the
 * load-time contract assertion. Emitted bytes are byte-identical to the pre-split
 * channels.js — pinned by emit-channels.char.test.js. The contract itself is
 * documented in contract.md / emit-scope.md beside this file.
 */
import { audioChannelScript } from './audio.js';
import { buildupChannelScript } from './buildup.js';
import { castShadowScript, liveBudgetScript } from './cast-shadows.js';
import { crystalChannelScript } from './crystal.js';
import { creasesChannelScript } from './creases.js';
import { metalChannelScript } from './metal.js';
import { cometChannelScript } from './comet.js';
import { deformChannelScript } from './deform.js';
import { drawLayersScript } from './draw-layers.js';
import { fieldChannelScript } from './field.js';
import { fxChannelScript } from './fx.js';
import { gameChannelScript } from './game.js';
import { versusChannelScript } from './versus.js';
import { brawlChannelScript } from './brawl.js';
import { boardChannelScript } from './board.js';
import { meetChannelScript, courtChannelScript, turnsChannelScript, pitchChannelScript, inningsChannelScript } from './contest.js';
import { holoChannelScript } from './holo.js';
import { match3ChannelScript } from './match3.js';
import { broadcastScreenScript } from './broadcast-screen.js';
import { missionChannelScript } from './mission.js';
import { briefingChannelScript } from './briefing.js';
import { lessonChannelScript } from './lesson-brief.js';
import { seatLobbyScript } from './seat-lobby.js';
import { speedFxScript } from './speed-fx.js';
import { damageRingChannelScript } from './damage-ring.js';
import { glowSpriteScript } from './glow.js';
import { heatSphereChannelScript } from './heat-sphere.js';
import { inkDecalScript } from './ink-decal.js';
import { marksChannelScript } from './marks.js';
import { shootChannelScript } from './shoot.js';
import { shootSetScript } from './shoot-set.js';
import { moverChannelScript } from './mover.js';
import { pickChannelScript } from './pick.js';
import { planetChannelScript } from './planet.js';
import { shadowDecalScript } from './shadow-decal.js';
import { signageChannelScript } from './signage.js';
import { skyDomeScript } from './sky-dome.js';
import { specularChannelScript } from './specular.js';
import { sphereRigPreamble } from './sphere-rig.js';
import { splatChannelScript } from './splats.js';
import { spriteSfxChannelScript } from './sprite-sfx.js';
import { starSurfaceChannelScript } from './star-surface.js';
import { surfaceChannelScript } from './surface.js';
import { toonInkScript } from './toon-ink.js';
import { tracerChannelScript } from './tracer.js';
import { transportChannelScript } from './transport.js';
import { waterMeshScript } from './water.js';

// ── the runtime-channel registry (renderer-emitter.plan.md E2b) ────────────────────
// One row per channel in the World page's RUNTIME SECTION, in splice order. A row is
// the single place a channel exists: its emitted comment header, its inert `let`
// binding(s), its __mojStep call (order here IS the step order — events after physics
// is semantic), and — for the uniform list channels — the payload filter + script.
// Channels marked bespoke (walk / physics / actions / events / controllable) are
// normalized in emitThreeWorld (they couple to mesh bounds, capture state, or each
// other) and hand their finished block in via the same `blocks` map. The generated
// text is byte-identical to the hand-wired section it replaced — pinned by
// emit-channels.char.test.js.

const listOrNull = (v, keep) => { const l = (Array.isArray(v) ? v : []).filter(keep); return l.length ? l : null; };

export const RUNTIME_CHANNELS = [
  { key: 'walk',
    comment: [`// walk mode (opt-in) overrides orbit per-frame. walkOn/stepWalk stay inert (orbit-only) when`,
      `// no walkBlock is emitted, so the default World loop is unchanged. dt off setAnimationLoop's`,
      `// time arg (clamped) — no Date.now, and stable across frame-rate.`],
    lets: `let walkPrevT = 0, walkOn = false, stepWalk = () => {};`,
    normalizeIn: 'emitThreeWorld',   // walk config derives speed/spawn/radius off the mesh bounds
    provides: ['walkMode'] },        // the pause sidecar + audio gait probe it (typeof-guarded)
  { key: 'tracers',
    comment: [`// tracer channel (opt-in): stepTracers stays inert unless a tracerBlock is emitted.`],
    lets: `let stepTracers = () => {};`, step: `stepTracers(t);`,
    normalize: (v) => listOrNull(v, (tr) => tr && Array.isArray(tr.path) && tr.path.length > 1),
    script: tracerChannelScript },
  // sphereRig + planets are placed BEFORE movers on purpose: the planet channel registers its meshes
  // into the shared `meshes` map at eval time, and the mover channel binds `meshes[mv.group]` at eval
  // time too — so an orbiting body's sphere must exist before movers runs. sphereRig (defines
  // __uvSphereRig) precedes planets, which reuses it (the heat-sphere/star-surface channels sit later).
  { key: 'sphereRig',
    comment: [`// shared UV-sphere rig for the planet + heat-sphere + star-surface channels (defines __uvSphereRig once).`],
    provides: ['__uvSphereRig'] },
  { key: 'planets',
    comment: [`// planet channel (opt-in): stepPlanets stays inert unless a planetBlock is emitted. Emitted before`,
      `// movers so an orbit mover can bind + translate each registered planet sphere.`],
    lets: `let stepPlanets = () => {};`, step: `stepPlanets(t);`,
    normalize: (v) => listOrNull(v, (pl) => pl && pl.radius > 0 && typeof pl.group === 'string'),
    script: planetChannelScript,
    requires: ['__uvSphereRig'] },
  { key: 'movers',
    comment: [`// mover channel (opt-in): stepMovers stays inert unless a moverBlock is emitted.`],
    lets: `let stepMovers = () => {};`, step: `stepMovers(t);`,
    normalize: (v) => listOrNull(v, (mv) => mv && (mv.spin || mv.turn || mv.slide || mv.link || mv.pose || mv.fill || mv.pulse || mv.flash || mv.cascade || (Array.isArray(mv.path) && mv.path.length > 1))),
    script: moverChannelScript },
  { key: 'comets',
    comment: [`// comet channel (opt-in): stepComets stays inert unless a cometBlock is emitted.`],
    lets: `let stepComets = () => {};`, step: `stepComets(t);`,
    normalize: (v) => listOrNull(v, (cm) => cm && Array.isArray(cm.path) && cm.path.length > 1),
    script: cometChannelScript },
  { key: 'fields',
    comment: [`// field channel (opt-in): stepFields stays inert unless a fieldBlock is emitted.`],
    lets: `let stepFields = () => {};`, step: `stepFields(t);`,
    normalize: (v) => listOrNull(v, (fd) => fd && (Array.isArray(fd.sets) || Array.isArray(fd.lines))),
    script: fieldChannelScript },
  { key: 'surfaces',
    comment: [`// surface channel (opt-in): stepSurfaces stays inert unless a surfaceBlock is emitted.`],
    lets: `let stepSurfaces = () => {};`, step: `stepSurfaces(t);`,
    normalize: (v) => listOrNull(v, (sf) => sf && sf.grid && (Array.isArray(sf.waves) || Array.isArray(sf.sources) || (sf.gw && typeof sf.gw === 'object') || (sf.river && typeof sf.river === 'object') || (sf.spout && typeof sf.spout === 'object'))),
    script: surfaceChannelScript },
  { key: 'heatSpheres',
    comment: [`// heat-sphere channel (opt-in): stepHeatSpheres stays inert unless a heatSphereBlock is emitted.`],
    lets: `let stepHeatSpheres = () => {};`, step: `stepHeatSpheres(t);`,
    normalize: (v) => listOrNull(v, (hs) => hs && hs.radius > 0 && Array.isArray(hs.coeffs) && hs.coeffs.length),
    script: heatSphereChannelScript,
    requires: ['__uvSphereRig'] },
  { key: 'starSurfaces',
    comment: [`// star-surface channel (opt-in): stepStarSurfaces stays inert unless a starSurfaceBlock is emitted.`],
    lets: `let stepStarSurfaces = () => {};`, step: `stepStarSurfaces(t);`,
    normalize: (v) => listOrNull(v, (st) => st && st.radius > 0 && Number.isFinite(st.Tbase)),
    script: starSurfaceChannelScript,
    requires: ['__uvSphereRig'] },
  { key: 'buildups',
    comment: [`// buildup channel (opt-in): stepBuildups stays inert unless a buildupBlock is emitted.`],
    lets: `let stepBuildups = () => {};`, step: `stepBuildups(t);`,
    normalize: (v) => listOrNull(v, (bu) => bu && Array.isArray(bu.positions) && bu.positions.length >= 3),
    script: buildupChannelScript },
  { key: 'transports',
    comment: [`// transport channel (opt-in): stepTransports stays inert unless a transportBlock is emitted.`],
    lets: `let stepTransports = () => {};`, step: `stepTransports(t);`,
    normalize: (v) => listOrNull(v, (tr) => tr && Array.isArray(tr.loop) && tr.loop.length > 1 && Array.isArray(tr.vectors)),
    script: transportChannelScript },
  { key: 'deforms',
    comment: [`// deform channel (opt-in): stepDeforms stays inert unless a deformBlock is emitted.`],
    lets: `let stepDeforms = () => {};`, step: `stepDeforms(t);`,
    normalize: (v) => listOrNull(v, (d) => d && typeof d.group === 'string' && (d.to || d.basis || (Array.isArray(d.terms) && d.terms.length))),
    script: deformChannelScript },
  { key: 'signs',
    comment: [`// signage channel (opt-in): stepSigns stays inert unless a signageBlock is emitted.`],
    lets: `let stepSigns = () => {};`, step: `stepSigns(t);`,
    normalize: (v) => listOrNull(v, (s) => s && s.variant && s.anchor),
    script: signageChannelScript },
  { key: 'physics',
    comment: [`// physics channel (opt-in, LIVE): stepPhysics stays inert unless a physicsBlock is emitted.`],
    lets: `let stepPhysics = () => {};`, step: `stepPhysics(t);`,
    normalizeIn: 'emitThreeWorld',   // the one LIVE-nondeterministic channel; gated on bodies.length
    provides: ['__mojSim'],
    requiresOptional: ['__mojGrab'] },   // pointer-grab seam, set by actions when wired
  { key: 'actions',
    comment: [`// actions channel (opt-in, LIVE): input→impulse listeners; sets up once, no per-frame step.`],
    normalizeIn: 'emitThreeWorld',   // gated on hasPhysics — an action without a sim is meaningless
    provides: ['__mojActions', '__mojGrab', '__mojSpawnN'],
    requires: ['__mojSim'] },
  { key: 'events',
    comment: [`// events channel (opt-in, LIVE): the in-world bus. stepEvents stays inert unless an eventsBlock is`,
      `// emitted; it runs AFTER stepPhysics in __mojStep so it reacts to the freshest per-step facts.`],
    lets: `let stepEvents = () => {};`, step: `stepEvents(t);`,
    normalizeIn: 'emitThreeWorld',   // reacts to physics facts + controllable entities; couples to both
    provides: ['__BUS', '__busState', '__SOURCES', '__mojBus', '__inputQueue'],   // the audio channel's beats probe the queue (typeof-guarded)
    requiresOptional: ['__mojSim', '__mojCtrl'] },
  { key: 'controllable',
    comment: [`// controllable channel (opt-in, LIVE): the unified control primitive. stepControllable stays inert`,
      `// and __ctrlActive false unless a controllableBlock is emitted; when active it owns the camera.`],
    lets: `let stepControllable = () => {};
let __ctrlActive = false;       // there are controllable entities to step each frame
let __ctrlOwnsCamera = false;   // a camera entity is present → drive the camera + disable OrbitControls`,
    normalizeIn: 'emitThreeWorld',   // entity packing (figure clips / rig bakes) + camera/shadow-key coupling
    // __world/__bodies/__MOUSELOOK/__fireDown/__lookDX/__lookDY/__ctlLegend are probed by the page's own
    // pause sidecar + capture code; __mojHangar/__mojShadows/__mojSmoke escape from the opt-in
    // sub-blocks (see channels/contract.md § interpolation points).
    provides: ['__mojCtrl', '__world', '__bodies', '__mojHangar', '__mojShadows', '__mojSmoke',
      '__MOUSELOOK', '__fireDown', '__lookDX', '__lookDY', '__ctlLegend'],
    requiresOptional: ['__specPatch', '__mojGame', '__mojCast', '__busState', '__SOURCES'] },
];

// ── the setup/post catalog (channel-registry-formalization.plan.md S1) ─────────────
// Every block scene-three splices OUTSIDE the runtime section, in page order. S1 is
// metadata only — scene-three still owns the splice text (S3 moves it onto this array).
// anchor: 'pre-runtime' rows land before the runtime section (splice order = array
// order); 'post-step' rows land after the __mojStep assembly; 'post-overlays' after the
// fog/effects quads; 'post-capture' after `const _capture`. normalizeIn names where the
// payload → block-args reduction happens today, with the coupling that keeps it there.
export const SETUP_CHANNELS = [
  { key: 'sky', anchor: 'pre-runtime', script: skyDomeScript,
    normalizeIn: 'emitThreeWorld' },   // centre/radius fall back to the mesh bounds
  { key: 'water', anchor: 'pre-runtime', script: waterMeshScript,
    normalizeIn: 'emitThreeWorld' },   // water faces pulled out of the opaque set up front
  { key: 'shadowDecal', anchor: 'pre-runtime', script: shadowDecalScript,
    normalizeIn: 'emitThreeWorld' },   // collectShadowDecals over the raw face list
  { key: 'inkDecal', anchor: 'pre-runtime', script: inkDecalScript,
    normalizeIn: 'emitThreeWorld' },   // decal:'ink' faces filtered off the raw face list
  { key: 'glow', anchor: 'pre-runtime', script: glowSpriteScript,
    normalizeIn: 'emitThreeWorld' },   // collectGlowSprites over the raw face list
  { key: 'specular', anchor: 'pre-runtime', script: specularChannelScript,
    normalizeIn: 'emitThreeWorld',     // gate scans groups AND rig-figure parts for spec
    sep: '',                           // rides the same template line as glow (byte pin)
    provides: ['__specPatch'] },       // controllable's rig builder probes it (typeof-guarded)
  { key: 'pick', anchor: 'pre-runtime', script: pickChannelScript,
    normalizeIn: 'emitThreeWorld' },   // also gates the #molPopup div in the page shell
  { key: 'castShadow', anchor: 'pre-runtime', script: castShadowScript,
    normalizeIn: 'emitThreeWorld',     // toLight resolved off the payload's baked light
    sep: '',                           // appended row: zero bytes when absent (char-net holds)
    provides: ['__mojCast'] },         // controllable steers the follow box; walkers flag casters
  { key: 'splats', anchor: 'pre-runtime', script: splatChannelScript,
    normalizeIn: 'emitThreeWorld',     // gated on a non-empty payload.splats (field-splats.js)
    sep: '',                           // appended row: zero bytes when absent (char-net holds)
    provides: ['__mojSplats'] },       // the coat's visibility handle + count, for probes
  { key: 'layers', anchor: 'pre-runtime', script: drawLayersScript,
    normalizeIn: 'emitThreeWorld',     // gated on a face `layer` (render groups split by it) or a rig part's `ranges`
    sep: '',                           // appended row: zero bytes when absent (char-net holds)
    provides: ['__mojLayers', '__layerFill', '__layerHull'] },   // the toon hulls and the rig preview's parts take its rules
  { key: 'toon', anchor: 'pre-runtime', script: toonInkScript,
    normalizeIn: 'emitThreeWorld',     // gated on payload.toon.ink; ink buffers packed per group
    sep: '',                           // appended row: zero bytes when absent (char-net holds)
    provides: ['__mojInk', '__inkBuild', '__inkGeoNormals', '__inkCentroid'] },   // live handle; builders the controllable rig hook probes (typeof-guarded)
  { key: 'crystal', anchor: 'pre-runtime', script: crystalChannelScript,
    normalizeIn: 'emitThreeWorld',     // gated on a group carrying crystal faces; prints traced there (crystal-prints.js)
    sep: '',                           // appended row: zero bytes when absent (char-net holds)
    provides: ['__mojCrystal'] },      // the prints' count, for probes
  { key: 'metal', anchor: 'pre-runtime', script: metalChannelScript,
    normalizeIn: 'emitThreeWorld',     // gated on a group carrying metal faces (metal-surfaces S3)
    sep: '',                           // appended row: zero bytes when absent (char-net holds)
    provides: ['__mojMetal'] },        // surface and lookup-row counts, for probes
  { key: 'creases', anchor: 'pre-runtime', script: creasesChannelScript,
    normalizeIn: 'emitThreeWorld',     // readCreases over payload.creases; organic faces split off, angular meshes marked
    sep: '',                           // appended row: zero bytes when absent (char-net holds)
    provides: ['__mojCreases', '__creasePrepass'] },   // the live handle; the prepass scene-three splices before each render
  { key: 'lightBudget', anchor: 'pre-runtime', script: liveBudgetScript,
    normalizeIn: 'emitThreeWorld',     // gated on payload.lightTier (world-scene's liveLightDefaults) with a live light on
    sep: '',                           // appended row: zero bytes when absent (char-net holds)
    provides: ['__mojLight'] },        // budget(): renders, shadow passes and draws a frame, map and target sizes
  { key: 'fx', anchor: 'post-step', script: fxChannelScript,
    normalizeIn: 'emitThreeWorld',     // presence decides controllable's exposeBodies
    requiresOptional: ['__BUS', '__mojCtrl'] },   // assigns the scene-three-emitted `let stepFx`
  { key: 'spriteSfx', anchor: 'post-step', script: spriteSfxChannelScript,
    normalizeIn: 'emitThreeWorld',     // assigns the scene-three-emitted `let stepSpriteSfx`
    sep: '' },                         // adjacent to fx on one template line (byte pin)
  { key: 'marks', anchor: 'post-step', script: marksChannelScript,
    normalizeIn: 'emitThreeWorld',     // assigns the scene-three-emitted `let stepMarks` (the strength sensor's pointer)
    sep: '',                           // appended row: zero bytes when absent (char-net holds)
    provides: ['__mojMarks'] },        // the pointer count, for probes
  { key: 'shoot', anchor: 'post-step', script: shootChannelScript,
    normalizeIn: 'emitThreeWorld',     // gizmo scale off the mesh bounds; never emitted on capture runs
    sep: '',                           // appended row: zero bytes when absent (char-net holds)
    provides: ['__mojShoot'] },        // camera/shot counts, the program clock's now(), look() and seek(), for probes
  { key: 'shootSet', anchor: 'post-step', script: shootSetScript,
    normalizeIn: 'emitThreeWorld',     // the plan's set pieces; emitted on capture runs too (picture, not gizmo)
    sep: '',                           // appended row: zero bytes when absent (char-net holds)
    provides: ['__mojShootSet'] },     // piece count and the ids showing now, for probes
  { key: 'audio', anchor: 'post-overlays', script: audioChannelScript,
    normalizeIn: 'emitThreeWorld',     // capture-gated: never emitted on capture runs
    requiresOptional: ['__BUS', '__mojCtrl'],   // + walkOn (a registry let) for the gait loop
    provides: ['__AUDIO', '__beatsCue', '__beatsUnlock'] },   // the fight's sounds (versus) play its cues and start it on a key (typeof-guarded)
  { key: 'game', anchor: 'post-capture', script: gameChannelScript,
    normalizeIn: 'emitThreeWorld',     // emitted in capture runs too — the envelope stays observable
    provides: ['__mojGame'],           // reads `_capture`, defined by the page one line earlier
    requiresOptional: ['__BUS'] },
  { key: 'versus', anchor: 'post-capture', script: versusChannelScript,
    normalizeIn: 'emitThreeWorld',     // a side-view fight on an arena (lib/graph/versus); it owns the camera
    sep: '',                           // appended row: zero bytes when absent (char-net holds)
    provides: ['__mojVersus'] },       // the match and its phase, for probes
  { key: 'brawl', anchor: 'post-capture', script: brawlChannelScript,
    normalizeIn: 'emitThreeWorld',     // a brawl on the world (lib/graph/brawl): the practice yard; it owns the camera
    sep: '',                           // appended row: zero bytes when absent (char-net holds)
    provides: ['__mojBrawl'],          // the room, its screen and its readouts, for probes
    requiresOptional: ['__AUDIO', '__beatsCue', '__beatsUnlock'] },   // its blows' sounds where the page carries them
  { key: 'board', anchor: 'post-capture', script: boardChannelScript,
    normalizeIn: 'emitThreeWorld',     // a tactics board over the ground (lib/graph/board); it owns the camera
    sep: '',                           // appended row: zero bytes when absent (char-net holds)
    provides: ['__mojBoard'] },        // the board, the camera, the cursor and the selection, for probes
  { key: 'meet', anchor: 'post-capture', script: meetChannelScript,
    normalizeIn: 'emitThreeWorld',     // an athletic meet on a track (lib/graph/contest); it owns the camera
    sep: '',                           // appended row: zero bytes when absent (char-net holds)
    provides: ['__mojMeet'] },         // the meet's state and phase, for probes
  { key: 'court', anchor: 'post-capture', script: courtChannelScript,
    normalizeIn: 'emitThreeWorld',     // a net game on a court (lib/graph/contest); it owns the camera
    sep: '',                           // appended row: zero bytes when absent (char-net holds)
    provides: ['__mojCourt'] },        // the match's state and phase, for probes
  { key: 'turns', anchor: 'post-capture', script: turnsChannelScript,
    normalizeIn: 'emitThreeWorld',     // a turn sport on a course (lib/graph/contest); it owns the camera
    sep: '',                           // appended row: zero bytes when absent (char-net holds)
    provides: ['__mojTurns'] },        // the game's state and phase, for probes
  { key: 'pitch', anchor: 'post-capture', script: pitchChannelScript,
    normalizeIn: 'emitThreeWorld',     // a team goal game on a pitch (lib/graph/contest); it owns the camera
    sep: '',                           // appended row: zero bytes when absent (char-net holds)
    provides: ['__mojPitch'] },        // the match's state and phase, for probes
  { key: 'holo', anchor: 'post-capture', script: holoChannelScript,
    normalizeIn: 'emitThreeWorld',     // a board game lifted into a hologram arena (lib/graph/tabletop); it owns the camera
    sep: '',                           // appended row: zero bytes when absent (char-net holds)
    provides: ['__mojHolo'] },         // the duel's state, its moves and its phase, for probes
  { key: 'match3', anchor: 'post-capture', script: match3ChannelScript,
    normalizeIn: 'emitThreeWorld',     // a match-3 lifted onto a slab of minerals (lib/graph/match3); it owns the camera
    sep: '',                           // appended row: zero bytes when absent (char-net holds)
    provides: ['__mojMatch3'] },       // the board's state, its beats and its phase, for probes
  { key: 'innings', anchor: 'post-capture', script: inningsChannelScript,
    normalizeIn: 'emitThreeWorld',     // a bat-and-ball game on a field (lib/graph/contest); it owns the camera
    sep: '',                           // appended row: zero bytes when absent (char-net holds)
    provides: ['__mojInnings'] },      // the game's state and phase, for probes
  { key: 'broadcasts', anchor: 'post-capture', script: broadcastScreenScript,
    normalizeIn: 'emitThreeWorld',     // a persona's read on a screen in the world (lib/graph/persona/screen.js)
    sep: '',                           // appended row: zero bytes when absent (char-net holds)
    provides: ['__mojBroadcasts'] },   // each screen's frame: its time, caption, gesture and fidelity, for probes
  { key: 'mission', anchor: 'post-capture', script: missionChannelScript,
    normalizeIn: 'emitThreeWorld',     // a mission's briefing, HUD, pause and debrief on mana-ui (gameworld/mission-mana.js)
    sep: '',                           // appended row: zero bytes when absent (char-net holds)
    provides: ['__mojMission'],        // the runtime, its state and whether a screen is up, for probes
    requiresOptional: ['__mojCtrl', '__mojGame'] },   // the pilot's weapon and the level's outcome, read where the page has them
  { key: 'damageRing', anchor: 'post-capture', script: damageRingChannelScript,
    normalizeIn: 'emitThreeWorld',     // where each hit came from, round the aim, on a page with its own HUD (gameworld/damage-ring.js)
    sep: '',                           // appended row: zero bytes when absent (char-net holds)
    provides: ['__mojDamageRing'],     // the marks standing, for probes
    requiresOptional: ['__mojCtrl'] }, // the pilot's hits, read where the page has a pilot
  { key: 'briefing', anchor: 'post-capture', script: briefingChannelScript,
    normalizeIn: 'emitThreeWorld',     // a space mission's holo briefing over its level, the mission held until Launch (campaign/briefing-page.js)
    sep: '',                           // appended row: zero bytes when absent (char-net holds)
    provides: ['__mojBriefing'] },     // the briefing's runtime and whether it is up, for probes
  { key: 'lesson', anchor: 'post-capture', script: lessonChannelScript,
    normalizeIn: 'emitThreeWorld',     // a flying lesson's brief over its level, the lesson held until Start (gameworld/lesson-brief.js)
    sep: '',                           // appended row: zero bytes when absent (char-net holds)
    provides: ['__mojLesson'] },       // the brief's runtime and whether it is up, for probes
  { key: 'seatLobby', anchor: 'post-capture', script: seatLobbyScript,
    normalizeIn: 'emitThreeWorld',     // a level whose seats join by lobby: who plays, the level held until seat 1 starts it
    sep: '',                           // appended row: zero bytes when absent (char-net holds)
    provides: ['__mojLobby'] },        // the lobby's runtime, what it says and whether it is up, for probes
  { key: 'speedfx', anchor: 'post-capture', script: speedFxScript,
    normalizeIn: 'emitThreeWorld',     // a flown craft's speed in the world round it: speed lines in the air, dust in space
    sep: '',                           // appended row: zero bytes when absent (char-net holds)
    provides: ['__mojSpeedFx'] },      // the speed read and how hard it is driven, for probes
];

// load-time contract assertion (S1): a row's hard `requires` must be provided by an
// EARLIER row in page order; a `requiresOptional` (typeof/null-guarded probe) needs a
// provider to exist SOMEWHERE in the catalog — the guard tolerates absence at runtime,
// but the name must still mean something. A row's `lets` names count as its provides
// (the runtime scaffold emits them unconditionally). Throws at import time, so a
// mis-declared row can never emit a page.
const channelPageOrder = () => [
  ...SETUP_CHANNELS.filter((r) => r.anchor === 'pre-runtime'),
  ...RUNTIME_CHANNELS,
  ...SETUP_CHANNELS.filter((r) => r.anchor !== 'pre-runtime'),
];
export const rowProvides = (r) => {
  const out = [...(r.provides || [])];
  for (const m of (r.lets || '').matchAll(/\blet\s+([^;]*)/g)) {
    for (const piece of m[1].split(',')) {
      const id = piece.trim().match(/^([A-Za-z_$][\w$]*)/);
      if (id) out.push(id[1]);
    }
  }
  return out;
};
(function assertChannelContracts() {
  const rows = channelPageOrder();
  const seen = new Set();
  const all = new Set(rows.flatMap(rowProvides));
  for (const r of rows) {
    for (const q of r.requires || []) {
      if (!seen.has(q)) throw new Error(`channel contract: '${r.key}' requires '${q}' but no earlier row provides it`);
    }
    for (const q of r.requiresOptional || []) {
      if (!all.has(q)) throw new Error(`channel contract: '${r.key}' optionally requires '${q}' but no row provides it`);
    }
    for (const p of rowProvides(r)) seen.add(p);
  }
})();

// the page's SETUP sections (channel-registry-formalization S3): the blocks scene-three
// used to hand-splice, joined per anchor in registry order. `sep` is the separator emitted
// BEFORE a row when it is not the run's first (default '\n' — each block on its own
// template line; '' pins same-line adjacency). An absent block still contributes its
// separator, exactly as the old hand-wired template lines did — byte-identical by
// construction, held by the char net.
export function channelSetupSection(anchor, blocks) {
  return SETUP_CHANNELS
    .filter((r) => r.anchor === anchor)
    .map((r, i) => (i ? (r.sep ?? '\n') : '') + (blocks[r.key] || ''))
    .join('');
}

// normalize the uniform list channels in one sweep; bespoke channels add their blocks after.
export function normalizeRuntimeChannels(opts) {
  const lists = {}, blocks = {};
  for (const r of RUNTIME_CHANNELS) {
    if (!r.normalize) continue;
    const v = r.normalize(opts[r.key]);
    lists[r.key] = v;
    blocks[r.key] = v ? r.script(v) : '';
  }
  blocks.sphereRig = (lists.planets || lists.heatSpheres || lists.starSurfaces) ? sphereRigPreamble() : '';
  return { lists, blocks };
}

// the page's runtime section: comment header + inert let(s) + block, per row, in order.
export function channelRuntimeSection(blocks) {
  return RUNTIME_CHANNELS
    .map((r) => [...r.comment, ...(r.lets ? [r.lets] : []), blocks[r.key] || ''].join('\n'))
    .join('\n');
}

// the __mojStep body: every stepped row, registry order.
export function mojStepCalls(beforeEvents = '') {
  return RUNTIME_CHANNELS.filter((r) => r.step)
    .map((r) => r.key==='events' && beforeEvents ? beforeEvents+' '+r.step : r.step).join(' ');
}

// re-export the per-channel generators: the public surface of the pre-split channels.js.
export { glowSpriteScript } from './glow.js';
export { splatChannelScript } from './splats.js';
export { spriteSfxChannelScript } from './sprite-sfx.js';
export { marksChannelScript, normalizeMarks } from './marks.js';
export { shootChannelScript } from './shoot.js';
export { shootSetScript } from './shoot-set.js';
export { versusChannelScript } from './versus.js';
export { brawlChannelScript } from './brawl.js';
export { boardChannelScript } from './board.js';
export { meetChannelScript, courtChannelScript, turnsChannelScript, pitchChannelScript, inningsChannelScript } from './contest.js';
export { holoChannelScript } from './holo.js';
export { match3ChannelScript } from './match3.js';
export { broadcastScreenScript } from './broadcast-screen.js';
export { missionChannelScript } from './mission.js';
export { briefingChannelScript } from './briefing.js';
export { lessonChannelScript } from './lesson-brief.js';
export { seatLobbyScript } from './seat-lobby.js';
export { speedFxScript, speedFxConfig, SPEED_FX } from './speed-fx.js';
export { damageRingChannelScript } from './damage-ring.js';
export { specularChannelScript } from './specular.js';
export { pickChannelScript } from './pick.js';
export { signageChannelScript } from './signage.js';
export { tracerChannelScript } from './tracer.js';
export { cometChannelScript } from './comet.js';
export { moverChannelScript } from './mover.js';
export { fieldChannelScript } from './field.js';
export { physicsChannelScript } from './physics.js';
export { actionsChannelScript } from './actions.js';
export { controllableChannelScript } from './controllable/index.js';
export { surfaceChannelScript } from './surface.js';
export { sphereRigPreamble } from './sphere-rig.js';
export { heatSphereChannelScript } from './heat-sphere.js';
export { starSurfaceChannelScript } from './star-surface.js';
export { planetChannelScript } from './planet.js';
export { buildupChannelScript } from './buildup.js';
export { transportChannelScript } from './transport.js';
export { shadowDecalScript } from './shadow-decal.js';
export { inkDecalScript } from './ink-decal.js';
export { skyDomeScript } from './sky-dome.js';
export { waterMeshScript, liquidMeshScript } from './water.js';
export { shallowsChannelScript } from './shallows.js';
export { seawayChannelScript } from './seaway.js';
export { jetChannelScript } from './jet.js';
export { aquaPatchScript } from './aqua-glsl.js';
export { wetSandScript } from './wet-sand.js';
export { softGroundScript } from './soft-ground.js';
export { snowPrintsScript } from './snow-prints.js';
export { toonInkScript } from './toon-ink.js';
export { drawLayersScript, drawLayerGroup, DRAW_LAYER_KEYS } from './draw-layers.js';
export { walkModeScript } from './walk.js';
export { deformChannelScript } from './deform.js';
export { eventsChannelScript } from './events.js';
export { audioChannelScript } from './audio.js';
export { fxChannelScript } from './fx.js';
export { gameChannelScript } from './game.js';
export { walkersChannelScript } from './walkers.js';
export { rigPreviewChannelScript } from './rig-preview.js';
export { strokeOverlayChannelScript } from './stroke-overlay.js';
export { carsChannelScript } from './cars.js';
export { castShadowScript, liveShadowScript, liveBudgetScript } from './cast-shadows.js';
