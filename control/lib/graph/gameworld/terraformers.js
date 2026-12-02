/**
 * TERRAFORMERS: WARLORDS OF MARS — the rail's campaign (warlords-of-mars.js offers it as its starter): the company's frame
 * pilots on the rocks of the belt, a rookie and Cole, the Iron Rose overhead and Rock Hydra after the same rocks. Its
 * levels in order, each a frame level (frame-goal.js), the next linked from the last:
 *
 *   survey   Chapter 1, The Survey: the controls learnt at the first beacon, three rocks scanned (the finds revealed),
 *            Rock Hydra's drones and its Rhino; the split; the Roman Candles set down and lit
 *   escort   Chapter 2, The Escort: the candles defended on the crag (assets, frame-goal.js GUARD) through drones, spider
 *            bots and the patrol ship (SHIP); then the duo from the survey, Cole calling the focus fire; Captain Quattro on
 *            the comms, his portrait a still (terraformers-portraits.js)
 *
 *   TERRAFORMERS_LOOK          the game's interface's theme card (the Field: hairline, square, a cold ink on dark panels)
 *   TERRAFORMERS_FRONT         its front: the title, a start menu (continue, start, levels, options), the prologue's end
 *   TERRAFORMERS_LEVELS        the campaign's levels, in order: [[id, level]]
 *   terraformersCampaign(world, { levels? }) → { world }: the campaign's first `levels` under what the creator wrote
 *
 * Pure: the same pitch, the same campaign.
 */
import { QUATTRO_PORTRAIT } from './terraformers-portraits.js';

const clone = (v) => JSON.parse(JSON.stringify(v));

export const TERRAFORMERS_LOOK = Object.freeze({ from: 'modern', name: 'Field', tokens: { ink: '#e9edee', panel: '#0d1114', line: '#5d6a70', accent: '#9fd2d6', accent2: '#e3c98a', harm: '#e0634f' },
    frame: 'hairline', corner: 'square', plate: 'flat', focus: 'bar', motion: 'ease', fills: 'solid', scale: 'compact', case: 'none', halo: 'shadow', slant: 'none', transition: 'fade',
    backdrop: 'dim', material: 'none', backing: 'none', crest: 'none', breakout: 'none', overlay: 'none', stage: 'none', ornaments: [], hud: 'panel' });

// the game's front (game/play-front.js): its title, a line under it, and the start menu; the prologue's end
export const TERRAFORMERS_FRONT = Object.freeze({ tagline: 'The belt\'s rocks, pushed home by the company\'s frames', menu: Object.freeze(['continue', 'play', 'levels', 'options']), end: Object.freeze({ text: 'End of the prologue' }) });

// ── CHAPTER 1, THE SURVEY ──
const SPOTS = [[-0.2, -0.46], [0.66, -0.12], [-0.16, 0.72]];
const SURVEY = {
  name: 'The Survey',
  opening: { kicker: 'Terraformers', title: 'Warlords of Mars', chapter: { label: 'Chapter 1' } },
  airspace: { map: { form: 'asteroid', field: 1400, craft: 'jet' }, frame: { build: 'vanguard', palette: 'federation', gravity: 'space' } },
  goal: { operation: {
    // (the company's pay for the job, into the wallet as it is won: spent at Bloomquarry's yard)
    pay: 40000,
    groups: [
      { id: 'scout', kind: 'gnat', count: 3, at: [0.4, 0.22], spread: 85, wary: true, intro: { title: 'Rock Hydra survey drones' } },
      { id: 'pair', kind: 'gnat', count: 4, at: [0.2, 0.46], spread: 95, wary: true, intro: { title: 'Rock Hydra drones' } },
      { id: 'swarm', kind: 'gnat', count: 8, at: [0.5, 0.86], spread: 120 },
      { id: 'rhino', kind: 'frame', mt: 'rhino', at: [0.6735, 0.674] },
      { id: 'hunter', kind: 'frame', build: 'raptor', palette: 'ash', at: [0.6, 0.772], comes: 15 },
    ],
    marks: { 'cole-start': [0.035, -0.55], 'cole-post': [-0.15, -0.415], pad1: [-0.04, 0.62], pad2: [0.0975, 0.6618] },
    tasks: [
      { act: 'scene-end:opening', text: 'Walk with Cole to the first beacon' },
      // (the frame's controls, taught at the first beacon while Cole goes over it: then its scan)
      { learn: 'move', pause: 2, text: 'Walk the frame' },
      { learn: 'look', pause: 2, text: 'Look around' },
      { learn: 'boost', pause: 2, text: 'Boost: skate on the thrusters' },
      { learn: 'quick-boost', pause: 2, text: 'Quick boost: a sharp dash' },
      { learn: 'jump', pause: 2, text: 'Jump' },
      { learn: 'climb', pause: 2, text: 'Jump and hold to climb' },
      { scan: SPOTS[0], seconds: 15, pause: 2, text: 'Back in the ring: hold while the scan confirms the hit', found: 'Carbonaceous rock: light, cheap, not worth the tow', specimen: 'carbonaceous', amount: 1.8, unit: 'Mt' },
      { scan: SPOTS[1], seconds: 15, pause: 3, text: 'Beacon two: hit it and hold for the scan', found: 'Nickel-iron: dense, a good keel for the tow', specimen: 'nickel-iron', amount: 3.4, unit: 'Mt' },
      { down: ['scout'], pause: 4, text: 'Three Rock Hydra survey drones: lock on and shoot them down' },
      { learn: 'assault-boost', pause: 3, text: 'Assault boost: charge for beacon three' },
      { scan: SPOTS[2], seconds: 15, pause: 1, text: 'Beacon three: hit it and hold for the scan', found: 'A platinum seam under the crust: this is the rock', specimen: 'platinum', amount: 46, unit: 'kt' },
      { down: ['pair'], pause: 4, text: 'Four more drones: the shoulders' },
      { down: ['swarm'], pause: 3, alarm: 'Enemy approach', text: 'Hold the field' },
      { down: ['rhino'], pause: 4, text: 'The Rhino: bring it down' },
      { act: 'scene-end:outro', pause: 2, text: 'Regroup with Cole' },
    ],
    retry: true,
    split: { ally: 'cole', foe: 'hunter', at: 15, to: [0.87, 0.086], back: 16, title: 'Rock Hydra frames',
      line: { who: 'cole', say: "Two frames. The quick one's mine: I'll draw it off. Take the heavy, and keep moving: don't let it brace." } },
    allies: [{ id: 'cole', name: 'Cole', hold: 14, build: { from: 'vanguard', armR: 'lr-lance', armL: 'rf-carbine', backR: 'ms-hornet', backL: 'pc-arc' } }],
    props: [{ id: 'candle', unit: 'candle', at: [-0.04, 0.62], raise: 260, hidden: true, plume: true }, { id: 'candle2', unit: 'candle', at: [0.0975, 0.6618], raise: 260, hidden: true, plume: true }],
    lessons: [
      { teach: ['lock', 'right-hand'], at: 10 },
      { teach: ['left-shoulder', 'right-shoulder'], at: 13 },
    ],
    script: { speakers: { cole: { name: 'Cole', colour: '#e8c25a' } }, lines: [
      { id: 'l1-move', who: 'cole', on: { begin: 2 }, after: 1, text: "Here's the first. I'll go over it while you get a feel for the frame. Walk her, a few steps, any way you like." },
      { id: 'l1-look', who: 'cole', on: { begin: 3 }, text: 'Now look around. Turn, and let the sight follow you.' },
      { id: 'l1-boost', who: 'cole', on: { begin: 4 }, text: 'Good. Hold the booster down and skate.' },
      { id: 'l1-qb', who: 'cole', on: { begin: 5 }, text: "Quick boost: a sharp dash, whichever way you're pushing. Try it." },
      { id: 'l1-jump', who: 'cole', on: { begin: 6 }, text: 'Jump.' },
      { id: 'l1-climb', who: 'cole', on: { begin: 7 }, text: 'Again, and this time hold it. Climb on your thrusters.' },
      { id: 'l1-hold', who: 'cole', on: { begin: 8 }, after: 1, text: "That's the frame. Back in the ring: fifteen seconds while it reads the rock and confirms the hit." },
      { id: 'l1-wait1', who: 'cole', on: { begin: 8 }, after: 6, text: "Rock Hydra's had a tracker on this one for a week. They'll want our numbers before we have them." },
      { id: 'l1-wait2', who: 'cole', on: { begin: 8 }, after: 12, text: 'Almost there. Keep her steady.' },
      { id: 'l1-found1', who: 'cole', on: { found: 8 }, after: 1, text: "Carbonaceous. Cheap, but it's logged. I'll stay and go over the core samples." },
      { id: 'l1-beacon2', who: 'cole', on: { begin: 9 }, text: "Beacon two is yours alone: hit it, hold fifteen seconds. I'm staying with the samples." },
      { id: 'l1-wait3', who: 'cole', on: { found: 9 }, after: 1, text: 'Nickel-iron. A good keel for the tow. Hold on, something on my scope.' },
      { id: 'l1-spot', who: 'cole', on: { begin: 10 }, after: 1, text: "Out past the crater. Three survey drones, Rock Hydra colours. They haven't seen you." },
      { id: 'l1-engage', who: 'cole', on: { begin: 10 }, after: 7, text: 'Your shot. Turn into one until the sight locks, then the right hand.' },
      { id: 'l1-down', who: 'cole', on: { done: 10 }, after: 1, text: "Clean. They'll miss those soon enough." },
      { id: 'l1-ab', who: 'cole', on: { begin: 11 }, text: 'Beacon three is a long way off. Hit the assault boost and charge it.' },
      { id: 'l1-hold3', who: 'cole', on: { begin: 12 }, after: 8, text: 'Last one. Hit it and hold.' },
      { id: 'l1-found3', who: 'cole', on: { found: 12 }, after: 1, text: "Platinum, right under you. That's the one." },
      { id: 'l1-pair', who: 'cole', on: { begin: 13 }, after: 1, text: 'Four more, nosing round your ring. Let them be a moment.' },
      { id: 'l1-shoulders', who: 'cole', on: { begin: 13 }, after: 7, text: 'Now. Shoulders: left and right.' },
      { id: 'l1-callin', who: 'cole', on: { done: 13 }, after: 1, text: "That's the last of them. Once the field's clear, the Rose sends down the candles." },
      { id: 'l1-alarm', who: 'cole', on: { begin: 14 }, after: 1, text: "That's an approach signal. Those drones were broadcasting us the whole time. I'm coming to you." },
      { id: 'l1-swarm', who: 'cole', on: { begin: 14 }, after: 6, text: 'Hold the field. Lock and fire, and keep moving.' },
      { id: 'l1-swarm-down', who: 'cole', on: { done: 14 }, after: 1, text: "That's the drones. Something bigger on the scope." },
      { id: 'l1-rhino', who: 'cole', on: { begin: 15 }, after: 4, text: 'It braces to fire the mortar. That is your window: get in close.' },
    ] },
  } },
  scenes: [
    // (the field clear, the end of the level: Cole back, the Iron Rose sends down the candles, wide as they land; they fire
    // and the rock begins to move, the camera opening out on it as it shakes; then the mission's end)
    { id: 'outro', when: { on: 'objective:begin', match: { task: 't16' } }, names: { cole: 'Cole' }, beats: [
      { shot: { frame: 'wide', on: ['cole'], move: 'push' }, for: 0.6 },
      { line: { who: 'cole', say: "Mine broke off the second yours went down. Rock Hydra won't try again today." } },
      { line: { who: 'cole', say: 'Hostiles clear. Iron Rose, the field is yours: send down the candles.' } },
      { do: [{ spawn: 'candle' }, { spawn: 'candle2' }] },
      { shot: { frame: 'wide', on: ['pad1', 'pad2'], away: 'player' }, for: 0.8 },
      { do: [{ glide: { who: 'candle', to: 'candle', seconds: 7 } }, { glide: { who: 'candle2', to: 'candle2', seconds: 8 } }] },
      { until: { arrive: 'candle2' } },
      { do: [{ shake: 0.7 }, { puff: { at: 'candle' } }, { puff: { at: 'candle2' } }] },
      { wait: 1.4 },
      { line: { who: 'cole', say: 'Candles set. Light them.' } },
      { shot: { frame: 'wide', on: ['pad1', 'pad2'], away: 'player', move: 'pull' }, for: 9 },
      // (the first lit, then the second a beat after: each its plume and its roar, the field shaking under them)
      { do: [{ emit: 'ignite:candle' }, { shake: { k: 0.6, for: 2 } }, { puff: { at: 'candle', shake: 0.3 } }] },
      { wait: 0.9 },
      { do: [{ emit: 'ignite:candle2' }, { shake: { k: 0.55, for: 2.2 } }, { puff: { at: 'candle2' } }] },
      { wait: 2.2 },
      { do: { shake: { k: 0.45, for: 2.6 } } },
      { wait: 2.4 },
      { do: { shake: { k: 0.4, for: 2.8 } } },
      { wait: 3 },
    ] },
    { id: 'opening', when: { start: true }, names: { cole: 'Cole' }, beats: [
      { do: { spawn: { who: 'cole', at: 'cole-start' } } },
      { shot: { frame: 'corner', on: ['player', 'cole'], move: 'track' } },
      { do: [{ walk: { who: 'player', to: 't8', speed: 9 } }, { walk: { who: 'cole', to: 'cole-post', speed: 9 } }] },
      { line: { who: 'cole', say: "Barren as they come. Doesn't look like much, does it?" } },
      { line: { who: 'cole', say: "It's worth more than it looks. Half the enterprises in the belt are tracking this rock, and Rock Hydra is closest." } },
      { line: { who: 'cole', say: "So we're here to survey it for minerals: verify what the long-range scans say, and keep the others off it while we do." } },
      { line: { who: 'cole', say: "The job's simple. Hit the beacons, run the survey, and hold fifteen seconds while it confirms the hit. Here's the first." } },
      { until: { arrive: 'player' } },
      { do: [{ stop: 'player' }, { stop: 'cole' }] },
    ] },
  ],
};

// ── CHAPTER 2, THE ESCORT ──
const CANDLES = ['candle', 'candle2'];
// (the field's middle and its half, metres: the crag's; the Iron Rose's line across the sky)
const C = [-24.8, 25], H = 408, sky = (s) => [Math.round(C[0] + s[0] * H), Math.round(C[1] + s[1] * H)];

const ESCORT = {
  name: 'The Escort',
  opening: { kicker: 'Terraformers', title: 'Warlords of Mars', chapter: { label: 'Chapter 2', name: 'The Escort' } },
  airspace: { map: { form: 'crag', field: 1400, craft: 'jet' }, frame: { build: 'vanguard', palette: 'federation', gravity: 'space', briefing: true } },
  goal: { operation: {
    pay: 65000,
    // (its own pair of the field's loops: Basalt in the quiet, Overdrive in the fight, frame-score.js)
    score: { explore: 'basalt', combat: 'overdrive' },
    groups: [
      { id: 'wave1', kind: 'gnat', count: 6, at: [0.0, 0.85], spread: 120, target: CANDLES },
      { id: 'kites', kind: 'kite', count: 2, at: [0.45, 0.8], spread: 60, target: CANDLES },
      { id: 'wave2', kind: 'gnat', count: 8, at: [-0.75, 0.55], spread: 140, target: CANDLES },
      { id: 'wasps', kind: 'wasp', count: 3, at: [0.75, 0.6], spread: 80, target: CANDLES },
      { id: 'crawl-w', kind: 'crawler', count: 8, at: [-0.7, -0.2], spread: 100, target: CANDLES },
      { id: 'crawl-e', kind: 'crawler', count: 8, at: [0.7, -0.35], spread: 100, target: CANDLES },
      // (the duo: the quick frame that split off with Cole on the survey, and its partner, a heavy brawler)
      { id: 'hound', kind: 'frame', build: 'raptor', palette: 'ash', at: [0.3, 0.45], comes: 7, squad: { id: 'duo', way: 'team-aware' }, intro: { title: 'Rock Hydra frames' } },
      { id: 'anvil', kind: 'frame', build: 'citadel', palette: 'ash', at: [0.45, 0.4], comes: 7, squad: { id: 'duo', way: 'team-aware' } },
    ],
    ship: { id: 'patrol', name: 'Rock Hydra patrol ship', at: [0.05, 0.55], alt: 80, guns: 3, regen: 14, comes: 5, roam: 140 },
    marks: { pad1: [0.0, 0.12], pad2: [0.14, 0.06], 'cole-far': [0.95, 0.95], 'cole-in': [-0.05, -0.1] },
    tasks: [
      { act: 'scene-end:opening', text: 'Stand by' },
      { down: ['wave1', 'kites'], guard: CANDLES, pause: 1, alarm: 'Hostiles inbound', text: 'Drones on the candles: shoot them down' },
      { down: ['wave2', 'wasps'], guard: CANDLES, pause: 4, text: 'The second wave: keep them off the candles' },
      { down: ['crawl-w', 'crawl-e'], guard: CANDLES, pause: 4, alarm: 'Ground contacts', text: 'Spider bots crawling for the candles: stop them' },
      { down: ['patrol-pods'], guard: CANDLES, pause: 3, alarm: 'Patrol ship', text: 'The patrol ship: take out its lift pods to bring it down' },
      { act: 'scene-end:shipfall', text: 'Stand by' },
      { act: 'scene-end:duel', text: 'Regroup with Cole' },
      { down: ['hound'], guard: CANDLES, pause: 1, text: 'Focus fire with Cole: the light frame' },
      { down: ['anvil'], guard: CANDLES, pause: 2, text: 'The heavy frame: break it, then punish it' },
      { act: 'scene-end:outro', pause: 2, text: 'Hold position' },
    ],
    retry: true,
    allies: [{ id: 'cole', name: 'Cole', hold: 9, build: { from: 'vanguard', armR: 'lr-lance', armL: 'rf-carbine', backR: 'ms-hornet', backL: 'pc-arc' } }],
    props: [
      { id: 'candle', unit: 'candle', at: [0.0, 0.12], hp: 90000, name: 'Candle one', plume: true },
      { id: 'candle2', unit: 'candle', at: [0.14, 0.06], hp: 90000, name: 'Candle two', plume: true },
      { id: 'rose', unit: 'iron-rose', at: [-0.8, 0.95], raise: 900, face: 0 },
    ],
    // (the briefing tells what is known: the candles, the patrol ship on the Iron Rose's six, the post; what else comes is
    // not known yet, and the table stands only the ship)
    briefing: { known: ['patrol-pods', 'patrol-guns'], goals: ['Keep both candles standing', 'Bring down the patrol ship'], steps: [
      { title: 'The candles', say: 'Two Roman Candles in the middle of the rock, pushing it toward the processing point. They shut down while the field is hot. Lose either and the push fails.', show: ['drop'] },
      { title: 'Contacts on our six', say: "Fast-approaching units on the Iron Rose's six. One is a Rock Hydra patrol ship; the rest we can't make out yet. Whatever it brings comes down on the candles.", show: ['patrol-pods'] },
      { title: 'Your post', say: 'Cole takes the perimeter and thins out whatever lands. You hold the candles.', show: ['drop'] },
    ] },
    script: { speakers: { cole: { name: 'Cole', colour: '#e8c25a' }, quattro: { name: 'Captain Quattro', colour: '#d9a441', portrait: QUATTRO_PORTRAIT } }, lines: [
      { id: 'l2-q1', who: 'quattro', on: { begin: 1 }, after: 10, text: "We're halfway to the resource processing point. But I'm picking up fast-approaching units on our six." },
      { id: 'l2-q2', who: 'quattro', on: { begin: 1 }, after: 11, text: "We'll keep their main forces engaged. Stop them from blowing out the candles." },
      { id: 'l2-q3', who: 'quattro', on: { begin: 10 }, after: 4, text: 'Good work down there. The rock stays on course. Bring them home, Cole.' },
      { id: 'l2-off', who: 'quattro', on: { begin: 2 }, after: 0.5, text: 'Shutting the candles down till the field is clear. A hit on a lit bell and we lose the push.' },
      { id: 'l2-w1', who: 'cole', on: { begin: 2 }, after: 5, text: 'First wave dropping on the candles. Drones, and a pair of kites up high. Keep them off.' },
      { id: 'l2-w1b', who: 'cole', on: { begin: 2 }, after: 13, text: 'Ballistics build up their stagger. Keep your rounds on one till it breaks.' },
      { id: 'l2-w2', who: 'cole', on: { begin: 3 }, after: 1, text: "I've thinned the second landing. The rest is coming your way." },
      { id: 'l2-cr', who: 'cole', on: { begin: 4 }, after: 1, text: "Ground contacts. Spider bots, crawling for the candles' feet. Cut them off before they get there." },
      { id: 'l2-ship', who: 'quattro', on: { begin: 5 }, after: 1, text: "Patrol ship on your scope. We can't break off to help. Hold the candles." },
      { id: 'l2-pods', who: 'cole', on: { begin: 5 }, after: 6, text: 'Its lift pods hold it up. Take them all out and it comes down. Its turrets are armoured: use the spurs for cover.' },
      { id: 'l2-focus', who: 'cole', on: { begin: 8 }, after: 1, text: "Focus the light one with me. It staggers fast: keep your rounds on it and don't switch." },
      { id: 'l2-focus2', who: 'cole', on: { begin: 8 }, after: 10, text: 'When it reels, everything you have. Two seconds: make them count.' },
      { id: 'l2-heavy', who: 'cole', on: { begin: 9 }, after: 1, text: "One down. The heavy one soaks it up. Stay out of its reach, break its bar, and we both hit it when it reels." },
      { id: 'l2-edge', who: 'cole', on: { begin: 8 }, after: 5, text: 'In close, use your edge. One cut breaks a bar faster than a magazine.' },
      { id: 'l2-edge2', who: 'cole', on: { begin: 9 }, after: 8, text: "That one's a brawler: it cuts if you let it in. Keep your distance, or get your edge in first." },
    ] },
  } },
  scenes: [
    // (the Iron Rose cruising at a safe distance from the rock it pushes, the candles burning on it; close on its bridge:
    // the captain; Cole takes the perimeter)
    { id: 'opening', when: { start: true }, names: { cole: 'Cole' }, beats: [
      { do: [{ emit: 'ignite:candle' }, { emit: 'ignite:candle2' }, { spawn: { who: 'cole', at: 'cole-far' } }] },
      { shot: { frame: 'wide', on: ['rose'], move: 'track', far: 2.5 }, for: 1 },
      { do: { glide: { who: 'rose', to: sky([0.5, 0.95]), seconds: 40 } } },
      { wait: 4 },
      // (the candles burning, from high and far, looked at halfway up (a candle stands near 40 m), held where a pull would
      // end and off the pilot's line: the whole of each and its plume, never a frame's legs)
      { shot: { frame: 'corner', on: ['candle', 'candle2'], away: 'player', move: 'hold', lookH: 20, far: 4.5 }, for: 4 },
      { wait: 3.5 },
      // (close on the Iron Rose's bridge; its captain over the comms, his portrait in the box: script l2-q1, l2-q2)
      { shot: { frame: 'close', on: ['rose'], move: 'push' } },
      { wait: 15.5 },
      { line: { who: 'cole', say: "Copy, Captain. Rookie, the candles are yours. I'll take the perimeter and thin them as they land." } },
    ] },
    // (the engagement: the candles shut down for their safety as the first wave drops, drawn back into their bells)
    { id: 'shutdown', when: { on: 'objective:begin', match: { task: 't2' } }, beats: [
      { shot: { frame: 'corner', on: ['candle', 'candle2'], away: 'player', move: 'hold', lookH: 20, far: 4.5 }, for: 4 },
      { wait: 0.6 },
      { do: [{ emit: 'douse:candle' }, { emit: 'douse:candle2' }] },
      { wait: 2.6 },
    ] },
    // (its lift pods all down: the patrol ship breaks up and goes down)
    { id: 'shipfall', when: { on: 'objective:begin', match: { task: 't6' } }, beats: [
      { shot: { frame: 'wide', on: ['patrol'], away: 'player', move: 'pull' }, for: 5 },
      { do: [{ shake: { k: 0.7, for: 2.5 } }, { puff: { at: 'patrol' } }] },
      { wait: 1.2 },
      { do: [{ shake: { k: 0.9, for: 2 } }, { puff: { at: 'patrol', shake: 0.4 } }, { vanish: 'patrol' }] },
      { wait: 2.5 },
    ] },
    // (the duo comes: the frame from the survey and its partner; Cole is in from the perimeter)
    { id: 'duel', when: { on: 'objective:begin', match: { task: 't7' } }, names: { cole: 'Cole' }, beats: [
      { do: { spawn: { who: 'cole', at: 'cole-in' } } },
      { shot: { frame: 'wide', on: ['hound', 'anvil'], move: 'push' }, for: 1 },
      { line: { who: 'cole', say: "That's the one that ran from me on the survey. It's brought a friend." } },
      { shot: { frame: 'corner', on: ['player', 'cole'], move: 'track' } },
      { line: { who: 'cole', say: "They'll split us and cover each other. We don't let them. One at a time, together." } },
    ] },
    // (the prologue's end: the field clear, the candles lit again, the rock on its way)
    { id: 'outro', when: { on: 'objective:begin', match: { task: 't10' } }, names: { cole: 'Cole' }, beats: [
      { shot: { frame: 'corner', on: ['candle', 'candle2'], away: 'player', move: 'hold', lookH: 20, far: 4.5 }, for: 6 },
      { wait: 0.8 },
      { do: [{ emit: 'ignite:candle' }, { shake: { k: 0.5, for: 1.8 } }] },
      { wait: 0.7 },
      { do: [{ emit: 'ignite:candle2' }, { shake: { k: 0.45, for: 1.8 } }] },
      { wait: 1.5 },
      { line: { who: 'cole', say: 'Field clear. Candles relit, both burning.' } },
      { shot: { frame: 'close', on: ['rose'], move: 'push' } },
      { wait: 7 },
    ] },
  ],
};

// ── CHAPTER 3, BLOOMQUARRY: the dock ──
// Rock Hydra's main force warded off, the Iron Rose hauls its rock to Bloomquarry, the company's station outside Mars's
// orbit. Its breakers cut asteroids into chunks the haulers carry to a stationary mass driver, which throws them down to
// Mars as meteorites: how it is done at scale. The Rose docks; the pilot is paid; the yard sells parts. No fight: the
// docking, then the hangar with the yard's shop (frame-garage.js), opened once the docking is over; Sortie ends it.
// (the yard's ground, Bloomquarry's rock: the frame field's middle and half, metres; a place by its share of the field)
const at3 = (fx, fy, z) => [Math.round(C[0] + fx * H), Math.round(C[1] + fy * H), z];
// (the driver's breech and its muzzle, as its card lays them (groundforce/index.js mass-driver: its rail along its
// facing), stood at DRIVER3 facing west, at Mars (the sky's, assault-frame/geocubes.js bloomquarry): the sled 25 m up,
// the muzzle 274 m on and 145 m up; and a chunk's way on past it, out toward Mars)
const DRIVER3 = [-0.2, -0.3], DRIVER_Z = 2;
const MUZZLE = at3(DRIVER3[0] - 274 / H, DRIVER3[1], DRIVER_Z + 145), OUT = at3(DRIVER3[0] - 2600 / H, DRIVER3[1], DRIVER_Z + 1150);
const BERTH = [0.0, 0.05];
// (the yard's shelf: what it sells, each at its price, parts.js)
// (none of the stock frame's own: what the pilot does not have yet)
const YARD_SHOP = ['sg-scatter', 'gt-gatling', 'lr-lance', 'bl-shear', 'pc-arc', 'bs-falcon', 'gn-quick', 'fc-long', 'hd-lancet', 'lg-light'];

const BLOOMQUARRY = {
  name: 'Bloomquarry',
  opening: { kicker: 'Terraformers', title: 'Warlords of Mars', chapter: { label: 'Chapter 3', name: 'Bloomquarry' } },
  airspace: { map: { form: 'quarry', field: 1400, craft: 'jet' }, frame: { build: 'vanguard', palette: 'federation', gravity: 'space', garage: true, shop: YARD_SHOP } },
  goal: { operation: {
    score: { explore: 'basalt' },
    groups: [],
    tasks: [
      { act: 'scene-end:dock', text: 'Docking at Bloomquarry' },
      { act: 'garage:sortie', text: 'Fit your frame in the hangar' },
    ],
    marks: { berth: BERTH, bay: [0.0, -0.42], railhead: [DRIVER3[0] - 274 / H, DRIVER3[1]] },
    props: [
      { id: 'cradle', unit: 'dock-cradle', at: BERTH, face: 0 },
      { id: 'hub', unit: 'station-hub', at: [-0.4, 0.28], face: 20 },
      { id: 'driver', unit: 'mass-driver', at: DRIVER3, face: 180 },
      { id: 'breaker', unit: 'breaker-gantry', at: [-0.32, -0.1], face: 30 },
      { id: 'rock', unit: 'ore-chunk', at: [-0.32, -0.1], face: 10 },
      { id: 'breaker2', unit: 'breaker-gantry', at: [0.18, 0.36], face: -15 },
      { id: 'hauler', unit: 'hauler', at: [-0.26, -0.02], raise: 45, face: -60 },
      { id: 'hauler2', unit: 'hauler', at: [0.1, 0.42], raise: 70, face: 200 },
      { id: 'meteor', unit: 'ore-chunk', at: [DRIVER3[0] - 5 / H, DRIVER3[1]], raise: 25, face: 180 },
      { id: 'rose', unit: 'iron-rose', at: [-0.85, 0.9], raise: 520, face: 0 },
    ],
  } },
  scenes: [
    // (Bloomquarry, over the yard; the driver throws a chunk down to Mars; the Iron Rose comes in and settles into its
    // berth; the yard's quartermaster tells the pilot the pay is in and the shelf is open; the hangar after it)
    { id: 'dock', when: { start: true }, names: { quattro: 'Captain Quattro', traffic: 'Bloomquarry Traffic', okafor: 'Okafor, quartermaster', cole: 'Cole' }, beats: [
      { do: [{ glide: { who: 'hauler', to: at3(0.3, -0.12, 70), seconds: 26 } }, { glide: { who: 'hauler2', to: at3(-0.2, 0.2, 90), seconds: 30 } }] },
      // (looked at from the east, west over the yard: Mars over it, the sun behind the eye; near enough to stand on the
      // rock, never past its edge looking back at its cliff)
      { shot: { frame: 'wide', on: ['cradle', 'hub'], yaw: 17, move: 'pull', far: 0.6 }, for: 8 },
      { line: { who: 'traffic', say: 'Iron Rose, Bloomquarry Traffic. We have you on approach. Berth four is clear, and the breakers are waiting on your rock.' } },
      // (the mass driver throws: the sled runs, a chunk goes up the rail and out, the muzzle flashes)
      // (the rail from the side, from the south, its foot to its head: the chunk up it and away at Mars)
      { shot: { frame: 'wide', on: ['driver', 'railhead'], yaw: -80, move: 'hold', lookH: 60, far: 0.85 } },
      { wait: 1.5 },
      { do: [{ glide: { who: 'meteor', to: [MUZZLE, OUT], speed: 400 } }, { shake: { k: 0.35, for: 1.2 } }] },
      { wait: 0.7 },
      { do: { puff: { at: MUZZLE, is: 'flash', shake: 0.3 } } },
      { wait: 2.6 },
      { do: { vanish: 'meteor' } },
      { line: { who: 'okafor', say: "That one's for Hellas Basin. Rock comes in on a tender, the breakers cut it to size, the driver throws it down. Mars gets a meteorite a minute." } },
      // (the Iron Rose comes in over the yard and settles into its cradle, the clamps taking it)
      { shot: { frame: 'wide', on: ['rose'], move: 'track', far: 1.8 } },
      { do: { glide: { who: 'rose', to: [at3(BERTH[0], BERTH[1], 160), 'berth'], speed: 70 } } },
      { line: { who: 'quattro', say: "Bloomquarry, Iron Rose. One rock on the cables, two candles spent, and a Hydra patrol ship that won't be needing its pods." } },
      // (from high over the berth: the Rose in its cradle, the clamps on it, the yard round it)
      { shot: { frame: 'corner', on: ['cradle'], yaw: 17, move: 'hold', far: 0.8 } },
      { until: { arrive: 'rose' } },
      { do: [{ shake: { k: 0.55, for: 1.4 } }, { puff: { at: 'berth', is: 'dust' } }] },
      { wait: 1.2 },
      { line: { who: 'traffic', say: 'Clamps on. Welcome home, Iron Rose.' } },
      // (the crew already on the rock the Rose brought in: the breakers cutting, sparks off their heads)
      { shot: { frame: 'corner', on: ['breaker', 'rock'], yaw: 40, move: 'hold', far: 1.1 } },
      { do: [{ puff: { at: 'breaker', is: 'sparks' } }, { puff: { at: 'breaker2', is: 'sparks' } }] },
      { line: { who: 'okafor', say: "Breakers are on your rock already. She'll be chunks by the end of the shift, and on her way to Mars by the next." } },
      // (and the clue: the patrol's trajectory, run back, points at Rock Hydra's own prospect)
      { shot: { frame: 'corner', on: ['cradle'], yaw: 17, move: 'push', far: 0.9 } },
      { line: { who: 'quattro', say: "Analysis on that Hydra patrol's trajectory is back. It wasn't wandering: it was running a line home, to their own prospect. Asteroid X2-A78." } },
      // (the pay and the shelf, the quartermaster's: what the hangar opens on)
      { shot: { frame: 'low', on: ['player'], move: 'push' } },
      { line: { who: 'okafor', say: "Pilots: the company pays by the job. Your cut for the survey and the escort just cleared. It's in your account." } },
      { line: { who: 'okafor', say: "Your frames are rearmed and topped up. My shelf's open: anything on it, buy it and fit it before you go out. Pick a slot: what you don't own shows its price." } },
      { line: { who: 'cole', say: 'First pay, rookie. Spend it on something that shoots.' } },
      { line: { who: 'quattro', say: 'Fit out. When you are done, the holo table: we are going to have a look at X2-A78.' } },
    ] },
  ],
};

// ── CHAPTER 4, X2-A78: the refinery ──
// The patrol's trajectory pointed home: Rock Hydra's own prospect, asteroid X2-A78. Scouts report a mobile refinery
// working it, and its escort; the company wants it, intact. A real briefing, the reported formations on the holo table;
// then the surprise: the refinery is heavily armed, and goes into FORTRESS MODE (frame-goal.js `fortress`).
const REFINERY = [0.05, 0.45];
const X2A78 = {
  name: 'X2-A78',
  opening: { kicker: 'Terraformers', title: 'Warlords of Mars', chapter: { label: 'Chapter 4', name: 'X2-A78' } },
  airspace: { map: { form: 'prospect', field: 1400, craft: 'jet' }, frame: { build: 'vanguard', palette: 'federation', gravity: 'space', briefing: true } },
  goal: { operation: {
    pay: 120000,
    score: { explore: 'regolith', combat: 'overdrive' },
    groups: [
      { id: 'pickets', kind: 'gnat', count: 5, at: [-0.2, -0.05], spread: 110, intro: { title: 'Rock Hydra drone picket' } },
      { id: 'crawlers', kind: 'crawler', count: 6, at: [0.2, 0.28], spread: 90 },
      { id: 'jackals', kind: 'frame', mt: 'jackal', count: 3, at: [-0.15, 0.32], spread: 60, intro: { title: 'Jackal MTs' } },
      // (what the scouts did not see: a strafing flight called in as the boarding crew goes over)
      { id: 'wasps', kind: 'wasp', count: 3, at: [0.7, 0.75], spread: 80, comes: 8 },
    ],
    fortress: { id: 'refinery', name: 'Mobile refinery', at: REFINERY, wakes: 5 },
    tasks: [
      { act: 'scene-end:opening', text: 'Stand by' },
      { down: ['pickets'], pause: 1, text: 'Clear the drone picket' },
      { down: ['jackals', 'crawlers'], pause: 2, text: "Clear the refinery's escort" },
      { reach: [REFINERY[0], REFINERY[1] - 0.16], radius: 40, text: 'Close on the refinery' },
      { act: 'scene-end:fortress', text: 'Stand by' },
      { down: ['refinery-guns'], pause: 1, alarm: 'Fortress mode', text: 'Knock out its guns' },
      { down: ['refinery-cells'], pause: 2, text: 'Its power cells: shut fortress mode down' },
      { hold: 25, alarm: 'Hostiles inbound', text: 'Hold the refinery while the boarding crew goes in' },
      { act: 'scene-end:captured', pause: 1, text: 'Hold position' },
    ],
    retry: true,
    allies: [{ id: 'cole', name: 'Cole', hold: 2, build: { from: 'vanguard', armR: 'lr-lance', armL: 'rf-carbine', backR: 'ms-hornet', backL: 'pc-arc' } }],
    // (a real briefing: the rock, the refinery the scouts saw, the formations they reported; never its guns)
    briefing: { known: ['pickets', 'crawlers', 'jackals', 'refinery-cells'], goals: ["Clear the refinery's escort", 'Capture the refinery intact'], steps: [
      { title: 'X2-A78', say: "Rock Hydra's own prospect: the rock their patrol was running a line to. You drop at its south edge.", show: ['drop'] },
      { title: 'The refinery', say: 'Scouts put a mobile refinery on the rock, working it. The company wants it intact: it is worth more than the rock.', show: ['refinery-cells'] },
      { title: 'Reported formations', say: 'A drone picket over the approach. Round the refinery, a spider-bot screen and a pack of Jackal MTs.', show: ['pickets', 'crawlers', 'jackals'] },
      { title: 'The plan', say: 'Clear the picket, then the escort. Close on the refinery and hold it while the boarding crew goes in. Cole flies with you.', show: ['drop', 'refinery-cells'] },
    ] },
  } },
  scenes: [
    // (the refinery across the rock, working it as if it owned it; Cole lays it out)
    { id: 'opening', when: { start: true }, names: { cole: 'Cole' }, beats: [
      { shot: { frame: 'wide', on: ['refinery'], move: 'pull', far: 1.4 }, for: 6 },
      { line: { who: 'cole', say: "There it is. Mobile refinery, working the rock like it owns the place." } },
      { shot: { frame: 'corner', on: ['player', 'cole'], move: 'track' } },
      { line: { who: 'cole', say: 'Pickets first, then the escort. Then we knock on the door. Gently: the company wants it in one piece.' } },
    ] },
    // (FORTRESS MODE: the shell up round it, the guns and the cells come up, the scouts' report wrong)
    { id: 'fortress', when: { on: 'objective:begin', match: { task: 't5' } }, names: { cole: 'Cole', quattro: 'Captain Quattro' }, beats: [
      { shot: { frame: 'wide', on: ['refinery'], move: 'push', far: 1.2 } },
      { do: [{ shake: { k: 0.55, for: 2.2 } }, { puff: { at: 'refinery', is: 'dust' } }] },
      { line: { who: 'cole', say: "Hold on. It's anchoring. Plates going up... that's no refinery." } },
      { do: [{ shake: { k: 0.8, for: 1.6 } }, { puff: { at: 'refinery', is: 'flash', shake: 0.4 } }] },
      { wait: 1.2 },
      { line: { who: 'quattro', say: 'Scouts missed that. Fortress mode: guns on every corner. Strip its guns, then its power cells, and it is ours.' } },
    ] },
    // (captured: the boarding crew aboard, the refinery the company's)
    { id: 'captured', when: { on: 'objective:begin', match: { task: 't9' } }, names: { cole: 'Cole', quattro: 'Captain Quattro' }, beats: [
      { shot: { frame: 'corner', on: ['refinery'], move: 'hold', far: 1.1 }, for: 4 },
      { line: { who: 'quattro', say: 'Boarding crew is aboard. The refinery is ours. Good work, both of you.' } },
      { line: { who: 'cole', say: "Rock Hydra's going to want that back." } },
    ] },
  ],
};

export const TERRAFORMERS_LEVELS = Object.freeze([['survey', SURVEY], ['escort', ESCORT], ['bloomquarry', BLOOMQUARRY], ['prospect', X2A78]].map((r) => Object.freeze(r)));

/** The campaign: its first `levels` levels, each linked to the next, under what the creator wrote (every key they wrote wins). */
export function terraformersCampaign(world, { levels = TERRAFORMERS_LEVELS.length } = {}) {
  const L = TERRAFORMERS_LEVELS.slice(0, Math.max(1, levels));
  return {
    world: {
      name: 'Terraformers: Warlords of Mars', mode: 'autonomous', intent: { from: 'mech-action' }, ui: { theme: clone(TERRAFORMERS_LOOK) }, start: L[0][0],
      // (its front: the title and a start menu, nothing loaded until start is picked; start plays the chapters in order,
      // each won going on to the next; its levels are there to pick one alone, as each level's own page plays it alone)
      front: clone(TERRAFORMERS_FRONT),
      ...(L.length > 1 ? { links: L.slice(1).map(([id], i) => ({ from: L[i][0], to: id })) } : {}),
      ...world, levels: Object.fromEntries(L.map(([id, lv]) => [id, clone(lv)])),
    },
  };
}
