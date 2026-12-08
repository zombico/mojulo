/**
 * emit-fixtures — the deterministic fixture matrix for emitThreeWorld
 * (renderer-emitter.plan.md E2a/E3). One entry per channel alone, plus the face-level
 * extras, capture variants, and two kitchen-sink combos. Shared by:
 *   • emit-channels.char.test.js — hash-pins every emission (the characterization net
 *     that proves the E2b registry refactor is byte-pure), and
 *   • the E3 parse gate — extracts each page's module script and parses it.
 *
 * Everything here must stay deterministic: fixed seeds, no Date/random, values chosen
 * once and never edited casually — editing a fixture invalidates its pinned hash, which
 * is only legitimate when a step SAYS emission changes.
 */

import { resolveAquaLook } from '../materials/aqua-look.js';
import { normalizeShallows } from '../materials/shallows.js';
import { resolveWorldAudio } from '../beats/beats-world.js';
import { normalizeShoot, lowerShoot } from '../shoot/plan.js';
import { shootSubjects } from '../shoot/subjects.js';
import { versusArenaData } from '../versus/versus-page.js';
import { brawlYardData } from '../brawl/brawl-page.js';
import { brawlLevel } from '../brawl/brawl-levels.js';
// (a mission's page data as its level carries it: two tasks, a plan, the briefing's words)
const MISSION_UI = { title: 'fixture', theme: 'field-brief', plan: { heading: 0, half: 8, length: 18, anchors: { spawn: [2, 0, 0], exit: [15.5, 0, 0] }, sections: [{ id: 'staging', x: [0, 10], entry: [2, 0, 0] }, { id: 'extract', x: [10, 18], entry: [11.6, 3.6, 0] }] },
  tasks: [{ id: 'staging', text: 'Take the rounds', kind: 'take' }, { id: 'extract', text: 'Get out', kind: 'reach' }], briefing: { kit: ['rifle: the mid band, 15 m'], sections: ['Take the rounds: the body and the kit'], laws: [] } };
import { meetArenaData } from '../contest/meet-arena.js';
import { matchArenaData } from '../contest/match-arena.js';
import { turnsArenaData } from '../contest/turn-arena.js';
import { teamArenaData } from '../contest/team-arena.js';
import { inningsArenaData } from '../contest/innings-arena.js';
import { holoArenaData } from '../tabletop/holo-arena.js';
import { match3Data } from '../match3/match3-stage.js';
import { readMission } from '../campaign/mission.js';
import { briefingData } from '../campaign/briefing.js';
import { lessonBriefData } from '../gameworld/lesson-brief.js';
// (a space mission's briefing as its level carries it: the smallest design, a pilot's flight and a foe group, two steps)
const BRIEFING = { data: briefingData(readMission({ id: 'fixture', name: 'Fixture', place: { system: 'Tor', cluster: 'Ash', station: 'Hale', moon: 1 },
  theatre: { moon: { kind: 'barren', bearing: 20, elevation: 5 }, station: { kind: 'outpost', at: [0, -600, 0] } },
  cast: [{ id: 'red', name: 'Red', side: 'friend', count: 2, pilot: true }, { id: 'foe', name: 'Foe', side: 'foe', count: 2, at: [0, 1500, 0] }],
  goals: [{ destroy: 'foe' }],
  steps: [{ title: 'You', say: 'Red flight.', show: ['red', 'station'] }, { title: 'Orders', say: 'Destroy them.', show: ['red', 'foe'] }] })) };
import { broadcastScreens } from '../persona/screen.js';
import { layBoard } from '../board/board-lay.js';
import { boardChannelData } from '../board/board-page.js';
import { lowerCombos, BASIC_COMBOS } from '../gameworld/combos.js';

const quad = (fill = '#888888', extra = {}) => ({ corners: [[0, 0, 0], [2, 0, 0], [2, 0, 2], [0, 0, 2]], fill, ...extra });
const floor = (fill = '#445566', extra = {}) => ({ corners: [[0, 0, 0], [4, 0, 0], [4, 4, 0], [0, 4, 0]], fill, ...extra });

const PHYSICS = {
  gravity: [0, 0, -9.8],
  bodies: [
    { id: 'ball', collider: 'sphere', position: [0, 0, 5], radius: 0.5 },
    { id: 'floor', collider: 'plane', position: [0, 0, 0], normal: [0, 0, 1], mass: 0 },
  ],
};

const EVENTS = {
  sources: [{ type: 'rest', when: { body: 'ball' } }],
  reactions: [{ on: 'rest', match: { body: 'ball' }, do: 'toggle', target: 'goal-light' }],
  entities: [{ id: 'goal-light', on: false }],
};

const GAME = {
  levelRef: 'orbit-1',
  consumes: [{ slice: 'bag', pick: { max: 2 } }],
  produces: { events: [{ type: 'grant', slice: 'bag', max: 3 }], results: ['success', 'fail', 'abort'] },
  presets: { default: { bag: { items: { potion: 1 } } } },
  on: { 'goal:*': { end: 'success' } },
};

const SOUNDTRACK = {
  kind: 'beats-ambient',
  title: 'hum',
  bpm: 84,
  seed: 7,
  progression: [{ chord: ['D3', 'F3', 'A3'], root: 'D2' }],
  channels: [{ name: 'pads', role: 'harmony', patch: 'pad' }],
};

const ENTITIES = [{ id: 'd', transform: { pos: [1, 1, 0], heading: 0 }, rule: { type: 'glide' }, body: { type: 'mesh', shape: 'box', size: [0.6, 0.6, 0.6] } }];
const CAMERA = { rule: 'follow', target: 'd' };

const REPEATS = [{
  group: 'crates',
  template: [quad('#996633')],
  transforms: [
    { pos: [1, 1, 0] },
    { pos: [3, 2, 0], rotZ: 0.7, scale: 1.2, tint: [0.9, 0.8, 0.7] },
    { pos: [-2, 4, 0], scale: 0.8 },
  ],
}];

const FOG = {
  frag: 'precision highp float; uniform float uD; void main(){ if (uD < 0.5) { gl_FragColor = vec4(0.0); } else { gl_FragColor = vec4(0.1); } }',
  customUniforms: { uD: 0.4, uWind: [1, 2, 3] },
  dataTextures: { uBoxTex: { data: [0, 0, 0, 0], width: 1, height: 1 } },
};

// an effects[] overlay LAYER (game-ui-language.plan.md U3): same { frag, customUniforms,
// dataTextures } shape as fog, stacked over the world. This one is a glow (scalar uniform, no
// data texture) so the layer path is pinned distinctly from fog's textured occluder.
const EFFECT = {
  frag: 'precision highp float; uniform float uTime; void main(){ gl_FragColor = vec4(0.2, 0.9, 0.7, 0.25 + 0.1 * sin(uTime)); }',
  customUniforms: { uK: 0.6 },
  dataTextures: {},
};

const SIGNS = [
  { id: 's1', variant: 'tooltip', anchor: { kind: 'world', world: [1, 1, 2] }, text: 'a tip', body: [], chrome: { bg: '#111', color: '#fff', border: '1px solid #333', radius: '6px', shadow: 'none', glow: 'none', font: 'system-ui', fontSize: 12, fontWeight: 500, padding: '6px 8px' } },
  { id: 's2', variant: 'popup', anchor: { kind: 'slot', slot: 'top-left' }, text: 'p', body: ['line one', 'line two', 'line three', 'line four', 'line five'], pageLines: 2, chrome: { bg: '#182238', color: '#dfe9ff', border: 'none', radius: '8px', shadow: 'none', glow: 'none', font: 'system-ui', fontSize: 12, fontWeight: 400, padding: '8px 10px' } },
  { id: 's3', variant: 'toast', anchor: { kind: 'xy', xy: [40, 60] }, text: 'done!', body: [], after: 0.5, ttl: 1.5, chrome: { bg: '#0f2a18', color: '#baf5cd', border: 'none', radius: '6px', shadow: 'none', glow: 'none', font: 'system-ui', fontSize: 12, fontWeight: 500, padding: '6px 10px' } },
];

/** name → emitThreeWorld options. Order is stable; the char test iterates it. */
export const EMIT_FIXTURES = [
  ['bare', { faces: [quad()] }],

  // render-group machinery: hideable shell walls, x-ray cage, translucent group
  ['groups-cutaway', {
    faces: [
      quad('#8899aa', { group: 'shell:leftWall', normal: [1, 0, 0] }),
      quad('#8899aa', { group: 'shell:ceiling', normal: [0, 0, -1] }),
      floor('#556677', { group: 'shell:floor', normal: [0, 0, 1] }),
      quad('#aabbcc', { group: 'envelope', wireframe: true }),
      quad('#77cc88', { group: 'jelly', alpha: 0.4 }),
      quad('#999999'),
    ],
  }],

  // face-level extras: water pass, glow sprite, shadow decal, ink decal, textured face
  ['face-extras', {
    faces: [
      floor(),
      { ...floor('#336699'), water: true },
      quad('#ffdd88', { glow: '0 0 28px 9px rgba(255,221,136,0.8)' }),
      { ...floor('#000000'), decal: 'shadow' },
      { corners: [[0, 0, 0], [1, 0, 0], [1, 0.4, 0], [0, 0.4, 0]], fill: '#000000', decal: 'ink', inkAlpha: 0.7 },
      { ...quad('#cccccc'), texture: 'label', uv: [[0, 0], [1, 0], [1, 1], [0, 1]] },
    ],
    textures: { label: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==' },
  }],

  ['sky-atmosphere', { faces: [floor()], sky: { zenith: [40, 80, 140], horizon: [200, 160, 120], day: 0.4, stars: 0.6, seed: 11, moon: { u: 0.3, h: 0.7, phase: 0.5 }, sun: { u: 0.6, h: 0.4 } } }],
  ['sky-space', { faces: [quad('#664433')], sky: { space: true, sun: { dir: [0.3, -0.5, 0.8] } } }],

  ['walk', { faces: [floor()], walk: true }],
  ['walk-tuned', { faces: [floor()], walk: { speed: 8, spawn: [1, 1, 1.6], radius: 0.4 } }],
  ['xr', { faces: [floor()], xr: true }],
  ['walk-xr', { faces: [floor()], walk: true, xr: { eye: 1.7, speed: 2, snap: 45 } }],

  ['picks', { faces: [quad()], picks: [{ name: 'static', label: 'Thing', fields: [{ k: 'mass', v: '3 kg' }] }] }],
  ['signs', { faces: [quad()], signs: SIGNS }],
  // A COAT (field-splats.plan.md phase 2): gaussians off a polygonizer field. Its own
  // fixture rather than folded into kitchen-sink, so the coat's emission is pinned in
  // isolation and every OTHER fixture keeps proving the zero-bytes-when-absent rule.
  ['coat-splats', { faces: [floor()], splats: [
    { c: [0, 0, 1], n: [0, 0, 1], t1: [1, 0, 0], t2: [0, 1, 0], scale: [0.2, 0.2, 0.04], alpha: 1, color: '#c69772', shell: 0 },
    { c: [0.3, 0, 1.05], n: [0, 0, 1], t1: [1, 0, 0], t2: [0, 1, 0], scale: [0.3, 0.3, 0.09], alpha: 0.45, color: '#8f6038', shell: 1 },
    { c: [-0.3, 0.2, 1.1], n: [0, 0.3, 0.95], t1: [1, 0, 0], t2: [0, 0.95, -0.3], scale: [0.4, 0.4, 0.12], alpha: 0.18, color: '#6b4a2c', shell: 2 },
  ] }],

  ['tracers', { faces: [quad()], tracers: [{ path: [[0, 0, 0], [1, 0, 1], [2, 0, 0]], color: '#88ddff', size: 0.3, period: 2 }] }],
  ['movers', { faces: [floor()], movers: [{ label: 'cart', path: [[0, 0, 0.5], [1, 0, 0.5], [2, 0, 0.5], [3, 0, 0.5]], dt: 0.1, size: 0.4 }] }],
  ['planets', { faces: [floor()], planets: [
    { group: 'central', center: [0, 0, 0], radius: 2, tint: [1, 0.8, 0.42], star: true, spin: 0.05, bands: 0 },
    { group: 'body:earth', center: [0, 0, 0], radius: 0.6, tint: [0.36, 0.56, 0.84], spin: 0.6, seed: 1.7, freq: 6, bands: 0.55, mottle: 0.2 },
  ], movers: [{ group: 'body:earth', path: [[7, 0, 0], [0, 7, 0], [-7, 0, 0], [0, -7, 0], [7, 0, 0]], basePos: [0, 0, 0], period: 5, loop: true, track: true }] }],
  ['comets', { faces: [quad('#111122')], comets: [{ path: [[4, 0, 0], [3, 2, 0], [0, 4, 0], [-3, 2, 0]], sun: [0, 0, 0] }] }],
  ['fields', { faces: [floor()], fields: [{ sets: [], readout: ['field', 'E = 0'] }] }],
  ['surfaces', { faces: [floor()], surfaces: [{ grid: { nx: 3, ny: 3, x0: 0, y0: 0, dx: 1, dy: 1, z: 0.2 }, waves: [{ amp: 0.2, len: 2, speed: 1, dir: [1, 0] }] }] }],
  // aqua look: a liquid sheet beside a glass one (the glass keeps the plain pass), and an aqua-shaded ocean surface
  ['liquid-sheet', { faces: [floor(), { ...floor('#336699'), water: true }, { ...floor('#2a5a70'), water: true, liquid: 'lake' }],
    sky: { zenith: [40, 80, 140], horizon: [200, 160, 120], day: 1, stars: 0, seed: 3 } }],
  ['aqua-surfaces', { faces: [floor()], surfaces: [{ grid: { nx: 3, ny: 3, w: 4, d: 4 }, amax: 0.2, deep: [0.04, 0.12, 0.26], surf: [0.1, 0.34, 0.52], crest: [0.86, 0.92, 0.96], sun: [6, -4, 9],
    waves: [{ dx: 1, dy: 0, A: 0.2, k: 3.14, om: 2.6, ph: 0, Q: 0.6 }], aqua: resolveAquaLook('ocean', { bg: '#0a1a2e' }) }] }],
  ['shallows', { faces: [floor()], walk: true, shallows: { bodies: normalizeShallows([{ kind: 'pool', at: [2, 2], size: [3, 2] }]), floaters: [{ at: [2, 2], shape: 'duck', r: 0.2 }], rain: 4 } }],
  ['heat-sphere', { faces: [floor()], heatSpheres: [{ radius: 1.2, center: [2, 2, 2], coeffs: [{ l: 1, m: 0, a: 0.5, k: 0.1 }] }] }],
  ['star-surface', { faces: [floor()], starSurfaces: [{ radius: 2, center: [2, 2, 3], Tbase: 5772, seed: 3 }] }],
  ['buildups', { faces: [quad()], buildups: [{ positions: [0, 0, 0, 1, 0, 0, 1, 1, 0], rate: 40 }] }],
  ['transports', { faces: [floor()], transports: [{ loop: [[0, 0, 0], [1, 0, 0], [0, 1, 0]], vectors: [[1, 0, 0], [0.9, 0.1, 0]] }] }],
  ['deforms', { faces: [quad('#aa8866', { group: 'sheet' })], deforms: [{ group: 'sheet', to: [[1, 0.3, 0], [0, 1, 0], [0, 0, 1]], period: 3 }] }],

  ['physics', { faces: [floor()], physics: PHYSICS }],
  ['physics-actions', { faces: [floor()], physics: PHYSICS, actions: [{ do: 'impulse', on: 'key:Space', body: 'ball', impulse: [0, 0, 4] }] }],
  ['events', { faces: [floor()], physics: PHYSICS, events: EVENTS }],
  // the HUD widget layer (hud-widgets.js): readouts of every kind in their slots, a banner on a bus
  // event, a legend, and a world-side style. Its own fixture so the layer is pinned in isolation and
  // every OTHER events fixture keeps proving the layer contributes nothing without hud rows.
  ['events-hud', { faces: [floor()], physics: PHYSICS, events: { ...EVENTS, vars: { score: 0, hp: 100, time: 30 },
    hud: [
      { var: 'score', label: 'Score', as: 'counter', slot: 'top-right', color: 'value' },
      { var: 'hp', label: 'HP', as: 'bar', max: 100, slot: 'bottom-left', color: 'harm' },
      { var: 'time', as: 'clock', slot: 'top' },
      { var: 'hp' },
      { on: 'game-over', text: 'TIME! {score}', ttl: 3 },
      { on: 'shot', text: '-{event.damage}', as: 'toast', slot: 'top' },   // the damage-dealt toast (event fields)
      { var: 'hp', as: 'toast', slot: 'bottom-left' },                     // the damage-taken toast (var delta)
      { text: 'click to whack', ttl: 5 },
    ],
    style: { accent: '#5fe6d6', font: 'mono' } } }],

  ['controllable', { faces: [floor()], entities: ENTITIES, camera: CAMERA }],
  // target lock (target-lock.plan.md): the opt-in lock block (input edge + bracket) over a piloted
  // suit facing a hittable foe, the follow camera tracking the pair. Every other controllable
  // fixture omits `lock` ⇒ no bracket bytes (the opt-in pin; the engine source is shared).
  ['controllable-lock', { faces: [floor()], camera: { rule: 'follow', target: 'me', lockTrack: true }, lock: { range: 80, cone: 45 }, entities: [
    { id: 'me', pilotable: true, ambient: { type: 'clock' }, rule: { type: 'platform', turnMode: 'look' }, transform: { pos: [0, 0, 0], heading: 0 }, body: { type: 'figure-rig', hittable: true, radius: 1, hp: 100 } },
    { id: 'foe', rule: { type: 'static' }, transform: { pos: [12, 2, 0] }, body: { type: 'figure-rig', hittable: true, radius: 1, hp: 100 } },
  ] }],
  // an action hero (1111-design-code-rail-alignment): a moveset's hero under a camera that does not capture the mouse,
  // its lock on a foe that wears the target rim, on a world whose cast is rimmed by its effects' light. The combination
  // that threw on load (the target rim and the effect rim each declared a page-level `__rimMat`), and the one whose mouse
  // never struck (a moveset's beats bound only under a mouse-look camera)
  ['action-hero', { faces: [floor()], camera: { rule: 'follow', target: 'me', lockTrack: true }, lock: { range: 80, cone: 45 }, entities: [
    { id: 'me', pilotable: true, rule: { type: 'platform', strike: 'melee', strikeContact: [0.3, 0.6], moveset: lowerCombos(BASIC_COMBOS) }, transform: { pos: [0, 0, 0], heading: 0 }, body: { type: 'figure-rig', hittable: true, radius: 0.5 } },
    { id: 'foe', team: 'foes', rule: { type: 'static' }, transform: { pos: [4, 0, 0] }, body: { type: 'figure-rig', hittable: true, radius: 0.5, hp: 40, hpBar: 'target', targetRim: [1, 0.86, 0.6] } },
  ], events: { cast: true, rim: { k: 0.8, p: 2.2 }, reactions: [{ on: 'key:KeyQ', do: 'ctrl', op: 'puff', is: 'smoke', target: 'foe' }] } }],
  // suit contact shadows: the opt-in blob-decal block interpolated into the controllable channel.
  // Every other controllable fixture omits `shadows` ⇒ their bytes are untouched (the opt-in pin).
  ['controllable-shadows', { faces: [floor()], entities: ENTITIES, camera: CAMERA, shadows: true }],
  // cast shadows: the opt-in scene-level shadow-map channel (real silhouettes off every opaque
  // mass + body; channels/cast-shadows.js). `shadows.cast` swaps the controllable blob for the
  // caster/follow integration; the blob fixture above stays byte-identical (the opt-in pin).
  ['cast-shadows', { faces: [floor()], entities: ENTITIES, camera: CAMERA, shadows: { cast: true } }],
  // the live light (scene/live-light.js): actor shadows over a baked sun (a floor whose corners carry their sun share, a
  // textured one welded with it, a pilot that casts and steers the box), the hour's static map, and both together
  ['live-shadows-actors', {
    faces: [floor('#445566', { sunShare: [0.6, 0.6, 0, 0] }), quad('#888888', { texture: 'stone', textureLit: true, uv: [[0, 0], [1, 0], [1, 1], [0, 1]], sunShare: 0.4 })],
    textures: { stone: 'data:image/png;base64,AA==' }, pack: true, entities: ENTITIES, camera: CAMERA, shadows: { actors: true },
  }],
  ['live-shadows-hour', { faces: [floor('#445566', { sunShare: [0.6, 0.6, 0, 0] }), quad()], shadows: { hour: true, noCastGroups: ['static'] } }],
  ['live-shadows-both', { faces: [floor()], entities: ENTITIES, camera: CAMERA, shadows: { actors: true, hour: true }, metersPerUnit: 3.66 }],
  // projectile smoke: the opt-in trail/burst puff block. Same opt-in discipline as shadows.
  ['controllable-smoke', { faces: [floor()], entities: ENTITIES, camera: CAMERA, smoke: true }],
  ['controllable-figure', {
    faces: [floor()],
    entities: [{ id: 'guy', transform: { pos: [1, 1, 0], heading: 0 }, rule: { type: 'walk' }, body: { type: 'figure-frames', figure: 'guy' } }],
    figures: { guy: [{ faces: [quad('#cc9977')] }, { faces: [quad('#cc9977')] }] },
  }],
  // hangar menu: pins the hangar-PRESENT emission (hangarStepperBlock + the input hangarHook),
  // which no other fixture reaches — before this row it rode gitignored spike gens only
  // (channel-registry-formalization.plan.md amendment, pre-S2). Nested suits[i].liveries[j]
  // model: each livery id names an entity; ms-a carries two liveries + a loadout.
  ['controllable-hangar', {
    faces: [floor()],
    entities: [
      { id: 'ms-a', transform: { pos: [1, 1, 0], heading: 0 }, rule: { type: 'glide', loadout: [{ name: 'RIFLE' }, { name: 'BLADE' }] }, body: { type: 'mesh', shape: 'box', size: [0.6, 0.6, 0.6] } },
      { id: 'ms-a-red', transform: { pos: [1, 1, 0], heading: 0 }, rule: { type: 'glide', loadout: [{ name: 'RIFLE' }, { name: 'BLADE' }] }, body: { type: 'mesh', shape: 'box', size: [0.6, 0.6, 0.6] } },
      { id: 'ms-b', transform: { pos: [2, 1, 0], heading: 0 }, rule: { type: 'glide' }, body: { type: 'mesh', shape: 'box', size: [0.5, 0.5, 0.9] } },
    ],
    camera: { rule: 'follow', target: 'ms-a' },
    hangar: { suits: [
      { id: 'ms-a', name: 'MK I', liveries: [{ id: 'ms-a', name: 'FACTORY', color: '#8899aa' }, { id: 'ms-a-red', name: 'CRIMSON', color: '#aa3333' }] },
      { id: 'ms-b', name: 'MK II' },
    ] },
  }],

  // specular channel (material-response P2): faces carrying `spec: [strength, power]` gate the
  // live Blinn-Phong block (and __specPatch). Before this row NO fixture emitted it — found by
  // the channels.contract.test.js provides check (channel-registry-formalization amendment).
  ['specular', { faces: [floor(), { ...quad('#8899aa'), spec: [0.8, 24] }], light: { toLight: [0.4, -0.5, 0.75] } }],

  // crystal channel (crystal-shine S4): faces tagged `crystal` gate the live crystal response (and __mojCrystal); the
  // stone is a small tetrahedron resting on the floor, so its print is traced into the block too.
  ['crystal', { faces: [floor(), ...[[[0, 0, 0.6], [0.5, -0.3, 0.1], [-0.5, -0.3, 0.1]], [[0, 0, 0.6], [0, 0.5, 0.1], [0.5, -0.3, 0.1]], [[0, 0, 0.6], [-0.5, -0.3, 0.1], [0, 0.5, 0.1]], [[0.5, -0.3, 0.1], [0, 0.5, 0.1], [-0.5, -0.3, 0.1]]]
    .map((corners) => ({ corners, fill: '#d0d8e0', group: 'gem', crystal: { gem: 'diamond', stone: 0, c: [0, 0, 0.25], r: 0.55, axis: [0, 0, 1], cmu: 1 } }))], light: { toLight: [0.4, -0.5, 0.75] } }],

  // crystal light (crystal-rig R2): the same stone as a fan under one lamp, a target on the fan (zero bytes without it)
  ['crystal-light', { faces: [floor(), ...[[[0, 0, 0.6], [0.5, -0.3, 0.1], [-0.5, -0.3, 0.1]], [[0, 0, 0.6], [0, 0.5, 0.1], [0.5, -0.3, 0.1]], [[0, 0, 0.6], [-0.5, -0.3, 0.1], [0, 0.5, 0.1]], [[0.5, -0.3, 0.1], [0, 0.5, 0.1], [-0.5, -0.3, 0.1]]]
    .map((corners) => ({ corners, fill: '#d0d8e0', group: 'gem', crystal: { gem: 'diamond', stone: 0, c: [0, 0, 0.25], r: 0.55, axis: [0, 0, 1], cmu: 1 } }))], light: { toLight: [0.4, -0.5, 0.75] },
    crystalLight: { lamps: [{ at: [0, -4, 0.3], aim: [0, 0, 0.25] }], targets: [{ id: 'door', at: [0, 3, 0.25], r: 0.3, want: { color: 'green' } }] } }],

  // metal channel (metal-surfaces S3): faces tagged `metal` gate the live metal response (and __mojMetal): a brushed
  // stainless panel beside an anodized titanium one, so the lookup texture carries a bare and a film metal
  ['metal', { faces: [floor(),
    { ...quad('#a8a39b'), group: 'panel', metal: { s: '{"metal":"stainless","finish":"brushed","along":"x","seed":0}', d: 0, ta: 0 } },
    { corners: [[2.2, 0, 0], [4, 0, 0], [4, 0, 2], [2.2, 0, 2]], fill: '#2d6db2', group: 'panel', metal: { s: '{"metal":"titanium","finish":"polished","along":"auto","film":{"anodize":25},"seed":0}', d: 49, ta: 0 } }],
    light: { toLight: [0.4, -0.5, 0.75] } }],
  // a pattern-welded panel: the billet buffer (metal.p) and the surface's pattern dials ride only on such a face
  ['metal-damascus', { faces: [floor(),
    { ...quad('#6f7275'), group: 'blade', metal: { s: '{"metal":"steel","along":"z","pattern":{"kind":"damascus","type":"twist","folds":3,"scale":2,"layers":"y"},"seed":0}', d: 0, ta: 0, p: [[0.003, -0.02, 0], [0.003, 0.02, 0], [0, 0.02, 1], [0, -0.02, 1]] } }],
    light: { toLight: [0.4, -0.5, 0.75] } }],

  // a crystal a mover turns: its print is re-traced on the page (crystal-rig R4), not baked
  ['crystal-moving', { faces: [floor(), ...[[[0, 0, 0.6], [0.5, -0.3, 0.1], [-0.5, -0.3, 0.1]], [[0, 0, 0.6], [0, 0.5, 0.1], [0.5, -0.3, 0.1]], [[0, 0, 0.6], [-0.5, -0.3, 0.1], [0, 0.5, 0.1]], [[0.5, -0.3, 0.1], [0, 0.5, 0.1], [-0.5, -0.3, 0.1]]]
    .map((corners) => ({ corners, fill: '#d0d8e0', group: 'gem', crystal: { gem: 'calcite', stone: 0, c: [0, 0, 0.25], r: 0.55, axis: [0, 0.6, 0.8], cmu: 1 } }))], light: { toLight: [0.4, -0.5, 0.75] },
    movers: [{ group: 'gem', basePos: [0, 0, 0], turn: { axis: [0, 0, 1], center: [0, 0, 0.25], absolute: true }, states: [0, 1.2] }] }],

  ['fog', { faces: [floor()], fog: FOG }],
  // effects[] (U3): stacked raymarch overlays. `effects` alone (live); `fog-effects` co-resident +
  // capture (pins the fog quad + effect quad + the frame() __mojClock overlay-clock pin together).
  ['effects', { faces: [floor()], effects: [EFFECT] }],
  ['fog-effects', { faces: [floor()], fog: FOG, effects: [EFFECT, EFFECT], capture: true }],
  ['audio', { faces: [floor()], audio: resolveWorldAudio({ soundtrack: SOUNDTRACK, wind: true, footsteps: true }) }],
  ['game', { faces: [floor()], game: GAME }],
  // versus (a side-view fight on an arena): the fight block, its own frame step (`stepFight`), the camera owned
  ['versus', { faces: [floor()], versus: versusArenaData({ plane: 2.2, half: 6, roster: [{ id: 'a', archetype: 'all-rounder' }, { id: 'b', archetype: 'grappler' }] }) }],
  // brawl (the practice yard, lib/graph/brawl): the brawl block, its own frame step (`stepBrawlPage`), the camera owned,
  // the yard's screen in mana-ui; its belt the yard preset's, one dummy standing
  ['brawl', { faces: [floor()], brawl: brawlYardData(brawlLevel({ kind: 'greybox', preset: 'yard' }, { practice: { dummies: [{ mode: 'stand' }] } }).brawl) }],
  // mission (a shooter's first level, gameworld/mission-level.js): the mission block, mana-ui and the controls host in a
  // scope of its own, its briefing, HUD, pause and debrief read off the scene's probes; the smallest mission (two tasks)
  ['mission', { faces: [floor()], mission: MISSION_UI }],
  // damage ring (a page with its own HUD: gameworld/damage-ring.js): its block alone, the tracker and the bearing inlined
  ['damage-ring', { faces: [floor()], damageRing: { life: 1.6, most: 6 } }],
  // briefing (a space mission's holo briefing over its level: campaign/briefing-page.js): its block alone, the table's
  // client, mana-ui and the controls host in a scope of its own, the mission held behind it until Launch
  ['briefing', { faces: [floor()], briefing: BRIEFING }],
  // lesson (a flying lesson's brief over its level: gameworld/lesson-brief.js): its block alone, mana-ui and the controls
  // host in a scope of its own, the lesson held behind it until Start; the smallest graded lesson (two tasks)
  ['lesson', { faces: [floor()], lesson: { data: lessonBriefData({ n: 1, of: 2, name: 'Fixture', brief: 'Fly it.', sky: 'fair', tasks: ['Take off', 'Level off'], grade: { time: [60, 90, 120] } }) } }],
  // speedfx (a flown craft's speed in the world round it: channels/speed-fx.js): its block alone, the air's speed lines
  // (the space's dust is the same block's other branch)
  ['speedfx', { faces: [floor()], speedfx: { mode: 'air', base: 120, turbo: 204 } }],
  // seat-lobby (a level whose seats join by lobby: channels/seat-lobby.js): two pilotable bodies, two seats joining by lobby;
  // the seats block's lobby lines and the lobby's own block, mana-ui in a scope of its own
  ['seat-lobby', { faces: [floor()], camera: { rule: 'side', target: 'p1' }, seats: { bodies: ['p2'], join: 'lobby' }, entities: [
    { id: 'p1', pilotable: true, transform: { pos: [0, 0, 0], heading: 0 }, rule: { type: 'platform', eye: 0, speed: 6 }, ambient: { type: 'static' }, body: { type: 'mesh', shape: 'box', size: [0.6, 0.6, 1.6] } },
    { id: 'p2', pilotable: true, transform: { pos: [-2, 0, 0], heading: 0 }, rule: { type: 'platform', eye: 0, speed: 6 }, ambient: { type: 'static' }, body: { type: 'mesh', shape: 'box', size: [0.6, 0.6, 1.6] } },
  ] }],
  // meet (an athletic meet on a track): the meet block, its own frame step (`stepContest`), the camera owned
  ['meet', { faces: [floor()], meet: meetArenaData({ event: 'hurdles', lanes: 3, players: 1 }) }],
  // court (a net game on a court): the court block, its own frame step (`stepCourt`), the camera owned
  ['court', { faces: [floor()], court: matchArenaData({ sport: 'tennis', players: 1 }) }],
  // turns (a turn sport on a course): the turns block, its own frame step (`stepTurnSport`), the camera owned
  ['turns', { faces: [floor()], turns: turnsArenaData({ sport: 'bowling', seats: 2, players: 1, rounds: 3 }) }],
  // pitch (a team goal game on a pitch): the pitch block, its own frame step (`stepPitch`), the camera owned
  ['pitch', { faces: [floor()], pitch: teamArenaData({ sport: 'soccer', players: 1, seconds: 60 }) }],
  // holo (a board game lifted into a hologram arena): the kernel and the mind from their closures and the arena's
  // client in one block, its own frame step (`stepHolo`), the camera owned
  ['holo', { faces: [floor()], holo: holoArenaData({ game: 'checkers', players: 1 }) }],
  // match3 (a match-3 lifted onto a slab of minerals): the core and the saga inlined, the crystal patch under the board's
  // own names and the board's client in one block, its own frame step (`stepMatch3`), the camera owned
  ['match3', { faces: [floor()], match3: match3Data({}) }],
  // innings (a bat-and-ball game on a field): the innings block, its own frame step (`stepInnings`), the camera owned
  ['innings', { faces: [floor()], innings: inningsArenaData({ sport: 'baseball', players: 1, innings: 1 }) }],
  // broadcasts (a persona's read on a screen in the world): the screens block, its own frame step (`stepBroadcasts`); the
  // persona and its hero from an in-memory store
  ['broadcasts', { faces: [floor()], broadcasts: broadcastScreens([{ persona: 'p', read: 'lead', at: [0, 2, 1.5], title: 'Evening news', strap: 'Halden Bay' }], { era: 'gen-6', lookup: (r) => ({ p: { manifest: { kind: 'persona', persona: { hero: 'h', register: 'anchor', reads: { lead: { script: 'Good evening. The storm left 4,000 homes without power.' } } } } }, h: { manifest: { kind: 'layered', hero: { name: 'Ada', form: 'realistic', head: 'relational' } } } })[r] }) }],
  // board (a tactics board over the ground): the board kernel, the tactical camera and the page in one block, its own
  // frame step (`stepBoard`), the camera owned
  ['board', { faces: [floor()], board: boardChannelData(layBoard({ seed: 'fixture', cols: 4, rows: 4 }), { units: [{ id: 'a', side: 'p', at: 'A1' }, { id: 'b', side: 'q', at: 'D4' }] }) }],
  // fx (game-ui-language.plan.md U2): standing states + one-shot gestures on entities by id.
  // No events here → the bus-wrap path stays inert (pins the no-__BUS branch); the with-bus
  // branch is pinned by kitchen-sink, which co-resides fx with events + controllable.
  ['fx', { faces: [floor()], entities: ENTITIES, fx: { states: { d: 'float' }, on: { 'goal:*': 'burst' } } }],
  // sprite sfx (game-ui-language.plan.md §V): the geometry sfx backend — additive-sprite verb
  // shelf, one pool per layer, driven by __mojStep. Resolved layers (cc, not at). Pins the channel
  // emission; absent spriteSfx ⇒ byte-identical (every other fixture omits it, unchanged).
  ['sprite-sfx', { faces: [floor()], spriteSfx: [
    { verb: 'sparkle', cc: [0, 0, 0], color: [1, 0.95, 0.7], rate: 1, size: 0.6 },
    { verb: 'ward', cc: [3, 0, 0], color: [1, 0.5, 0.2], rate: 1, size: 0.6 },
    { verb: 'beacon', cc: [-3, 0, 0], color: [0.27, 0.77, 0.41], rate: 1, size: 0.6 },
  ] }],
  // marks: the strength sensor's animated pointer (rings, arrow, label) at a world point. The part never moves;
  // absent marks ⇒ byte-identical (every other fixture omits it, unchanged).
  ['marks', { faces: [floor()], marks: [
    { at: [2, 2, 0], dir: [0, 0, 1], size: 0.3, color: '#e5484d', label: 'shelf bracket: bending, SF 0.51 (low confidence)' },
    { at: [1, 3, 0], dir: [0.6, 0, 0.8], size: 0.3, color: '#3fb950', period: 2 },
  ] }],

  // shoot: a shoot plan's cameras drawn as objects (frustum, POI, path, a dot per frame) and the cut-list panel —
  // a two-node camera with an eased key and a lens change, a one-node still. Absent ⇒ byte-identical.
  ['shoot', { faces: [floor()], shoot: lowerShoot(normalizeShoot({ fps: 12, cameras: [
    { id: 'a', type: 'two_node', keys: [{ t: 0, pos: [-3, -3, 2], poi: [2, 2, 0], focal_mm: 35, ease: 'easy_ease' }, { t: 1, pos: [3, -3, 1], poi: [2, 2, 1], focal_mm: 50, ease: 'hold' }] },
    { id: 'b', type: 'one_node', keys: [{ t: 0, pos: [6, 2, 1.5], yaw: 180, pitch: -5, roll: 4, focal_mm: 85 }] },
  ] }).plan) }],

  // shoot-set: a shoot plan's set pieces (a ringed pipe riding the camera, a world wall) and an iris transition between
  // two shots; picture, not gizmo, so the capture variant carries them too (with the frame spec's shot and roll)
  ...(() => {
    const plan = normalizeShoot({ fps: 6, cameras: [
      { id: 'a', keys: [{ t: 0, pos: [-3, -3, 2], poi: [2, 2, 0] }, { t: 1, pos: [3, -3, 1], poi: [2, 2, 1] }] },
      { id: 'b', keys: [{ t: 0, pos: [6, 2, 1.5], poi: [0, 0, 0], roll: 8 }] },
    ], shots: [{ name: 'one', camera: 'a', span: [0, 1] }, { name: 'two', camera: 'b', span: [0, 1], in: { type: 'iris', duration: 0.6 } }],
    pieces: [
      { id: 'tube', kind: 'pipe', attach: 'a', radius: 0.5, length: 4, rings: 4, cap: 'far', keys: [{ t: 0, at: [3, 0, 0] }, { t: 1, at: [1, 0, 0], ease: 'easy ease' }] },
      { id: 'flat', kind: 'wall', attach: 'world', size: [2, 1], color: '#c03030', keys: [{ t: 0, at: [0, 3, 0.5], rot: [90, 0, 0], opacity: 0.8 }] },
      { id: 'lane', kind: 'floor', along: 'a', size: [1, 1], extend: [0, 1] },
      { id: 'bore', kind: 'pipe', along: 'a', radius: 0.4, cap: 'both' },
      { id: 'door', kind: 'frame', shape: 'square', size: [1.2, 1], border: 0.1, portal: { shot: 'two' }, keys: [{ t: 0, at: [1, 1, 1], rot: [45, 0, 0] }] },
    ] }).plan;
    const shoot = lowerShoot(plan);
    return [['shoot-set', { faces: [floor()], shoot }], ['shoot-set-capture', { faces: [floor()], shoot, capture: true }]];
  })(),

  // shoot-live: a plan in a world that plays live (a controllable entity): the plan runs on the world's clock, and a
  // camera easing from a fixed place onto the entity 'd' is evaluated against where 'd' is, its path a trail
  ...(() => {
    const subjects = shootSubjects({ entities: ENTITIES });
    const plan = normalizeShoot({ fps: 6, cameras: [
      { id: 'chase', keys: [{ t: 0, pos: [-3, -3, 2], poi: { follow: 'entity:d' }, ease: 'easy ease out' }, { t: 1, pos: { follow: 'entity:d', offset: [-2, 0, 1], frame: 'subject' }, poi: { follow: 'entity:d' } }] },
      { id: 'wide', keys: [{ t: 0, pos: [6, 6, 4], poi: [0, 0, 0] }] },
    ], shots: [{ name: 'wide', camera: 'wide', span: [0, 1] }, { name: 'chase', camera: 'chase', span: [1, 3] },
      { name: 'goal', camera: 'wide', span: [0, 1], on: 'goal:*', in: 'fade' }] }, { subjects }).plan;
    // the cued shot cuts in when the bus logs a goal (its fade on its own time); the events channel supplies the bus
    return [['shoot-live', { faces: [floor()], entities: ENTITIES, camera: CAMERA, events: EVENTS, shoot: lowerShoot(plan, { subjects, live: true }) }]];
  })(),

  ['repeats', { faces: [floor()], repeats: REPEATS }],
  ['ao', { faces: [quad('#8899aa', { group: 'shell:leftWall', normal: [1, 0, 0] }), floor()], ao: true }],
  ['ao-repeats', { faces: [floor()], repeats: REPEATS, ao: { strength: 0.8, radius: 1.2 } }],

  ['wireframe', { faces: [quad()], wireframe: true }],
  // toon-shading Phase 2: the ink channel (a grouped solid with an authored outward normal + a
  // studio floor the hull must skip). bands are baked upstream, so only `ink` changes emission.
  ['toon-ink', { faces: [quad('#3f7fd6', { group: 'body', outNormal: [0, -1, 0] }), floor('#445566', { studio: true })], toon: { bands: 3, ink: true } }],
  // Phase 4b/4c: ink reaching a controllable world (the rig-part hook + the block emitted for it
  // even with no static ink group) and the fx ink verbs (an object state + an inkFlash gesture).
  ['toon-ink-controllable', { faces: [floor()], entities: ENTITIES, camera: CAMERA, toon: { ink: true } }],
  ['toon-ink-fx', { faces: [floor()], entities: ENTITIES, camera: CAMERA, toon: { ink: { color: '#2a2f3a' } }, fx: { states: { d: { ink: '#ff4040', pulse: true } }, on: { 'hit:*': { gesture: 'inkFlash', color: '#ffffff' } } } }],
  // the draw layers (channels/draw-layers.js): a character-lit figure's faces carrying `layer` — the render group split
  // by it, the stencil buffer, the fill rules and the hair hulls' test — beside the silhouette ink. The static page
  // only: no row of this matrix carries a rig preview (its live clip picker is its own concern), so the preview's
  // layered parts, per-layer outlines and `body:*` hiding are pinned in channels/rig-preview.test.js
  ['draw-layers', {
    faces: [
      quad('#d9a77e', { group: 'body', outNormal: [0, -1, 0] }),
      quad('#3b4859', { group: 'body', layer: 'hair', outNormal: [0, -1, 0] }),
      quad('#3b4859', { group: 'body', layer: 'veil', outNormal: [0, -1, 0] }),
      quad('#16181c', { group: 'body', layer: 'through', noInk: true, outNormal: [0, -1, 0] }),
      floor('#445566', { studio: true }),
    ],
    toon: { ink: { lines: false, widthAbs: 0.002 } },
  }],
  // creases (channels/creases.js): a wall on a floor (angular), a tree's face beside it (organic: its own group,
  // drawn black in the mask) and a repeated post (angular instances), in a world with a metre unit
  ['creases', {
    faces: [quad('#8a7a5c'), floor('#b8b08a'), quad('#3a6a32', { organic: true })],
    repeats: [{ template: [quad('#666666')], transforms: [{ pos: [6, 0, 0] }, { pos: [8, 0, 0] }], group: 'furniture:post' }],
    creases: { ink: '#1b1d3e', wash: 0.5 }, metersPerUnit: 3.66,
  }],
  // the cel register's outline and the land class (a cube's island): land inked only against the angular, the outline
  // round every silhouette
  ['creases-outline', {
    faces: [quad('#8a7a5c'), floor('#6a9a42', { organic: 'land' }), quad('#3a6a32', { organic: true })],
    creases: { line: 0.9, wash: 0.25, outline: { ink: '#0d070d', width: 2 } },
  }],
  // live occlusion on the creases' prepass (scene/live-light.js): alone, and with the creases on the one prepass
  ['occlusion', { faces: [quad('#8a7a5c'), floor('#b8b08a')], occlusion: true }],
  ['occlusion-creases', { faces: [quad('#8a7a5c'), floor('#b8b08a'), quad('#3a6a32', { organic: true })], creases: { ink: '#1b1d3e' }, occlusion: { strength: 0.8, reach: 0.4, samples: 8 }, metersPerUnit: 3.66 }],
  ['cdn', { faces: [quad()], cdn: true }],
  ['capture-bare', { faces: [floor()], capture: true }],
  ['capture-controllable', { faces: [floor()], entities: ENTITIES, camera: CAMERA, capture: true }],

  // the two combos: every major channel co-resident, live + capture
  ['kitchen-sink', {
    faces: [
      quad('#8899aa', { group: 'shell:leftWall', normal: [1, 0, 0] }),
      floor('#556677', { group: 'shell:floor', normal: [0, 0, 1] }),
      { ...floor('#336699'), water: true },
      quad('#ffdd88', { glow: '0 0 28px 9px rgba(255,221,136,0.8)' }),
      quad('#999999'),
    ],
    sky: { zenith: [40, 80, 140], horizon: [200, 160, 120], day: 0.4, stars: 0.6, seed: 11 },
    walk: true,
    picks: [{ name: 'shell:leftWall', label: 'Wall', fields: [] }],
    signs: SIGNS,
    tracers: [{ path: [[0, 0, 0], [1, 0, 1], [2, 0, 0]] }],
    movers: [{ label: 'cart', path: [[0, 0, 0.5], [1, 0, 0.5], [2, 0, 0.5]], dt: 0.1 }],
    surfaces: [{ grid: { nx: 3, ny: 3, x0: 0, y0: 0, dx: 1, dy: 1, z: 0.2 }, waves: [{ amp: 0.2, len: 2, speed: 1, dir: [1, 0] }] }],
    heatSpheres: [{ radius: 1.2, center: [2, 2, 2], coeffs: [{ l: 1, m: 0, a: 0.5, k: 0.1 }] }],
    starSurfaces: [{ radius: 2, center: [-2, -2, 3], Tbase: 5772, seed: 3 }],
    deforms: [{ group: 'static', to: [[1, 0.3, 0], [0, 1, 0], [0, 0, 1]], period: 3 }],
    physics: PHYSICS,
    actions: [{ do: 'impulse', on: 'key:Space', body: 'ball', impulse: [0, 0, 4] }],
    events: EVENTS,
    entities: ENTITIES,
    camera: CAMERA,
    fog: FOG,
    effects: [EFFECT],
    audio: resolveWorldAudio({ soundtrack: SOUNDTRACK, wind: true }),
    fx: { states: { d: 'shimmer' }, on: { 'goal:*': 'ghost' } },
    game: GAME,
    repeats: REPEATS,
    ao: true,
  }],
  ['kitchen-sink-capture', null], // filled below: same options + capture:true
];

// the capture twin shares the exact live options object (capture flag aside), so the
// audio-suppressed / game-inert capture semantics are pinned against the SAME payload.
EMIT_FIXTURES[EMIT_FIXTURES.length - 1][1] = { ...EMIT_FIXTURES[EMIT_FIXTURES.length - 2][1], capture: true };
