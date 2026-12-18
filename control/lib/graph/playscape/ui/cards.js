/**
 * THE PLAY DRAWER's cards (get_play_vocab) — playscape served scaled to the ask: the ladder first (one line a rung),
 * a rung's set when the ask names one, one card in full by id. Generated from the registries beside them (PARTS,
 * DIALS, UI_MOTIONS, UI_LAWS, UI_ITEMS, CUE_WHEN, CUE_THEN), never written by hand, so a card cannot drift from what the build reads.
 *
 *   PLAY_RUNGS            the ladder: rung → { name, makes, asks, built }
 *   playCards()           Map id → { id, name, summary, when, body }
 *   playIndex()           the ladder plus the card rows
 *   playRung(n)           a rung's read: what it admits (itself and every rung below), or that it is not served yet
 */
import { PARTS, PART_IDS, UI_STATES, lowerParts, AUDIENCES, MARKS, OWNER_WORDS } from './parts.js';
import { REGISTER_STOPS, STOP_IDS, DIAL_IDS, DIAL_ABOUT, DIALS } from './register.js';
import { UI_MOTIONS, MOTION_IDS } from './motion.js';
import { UI_LAWS } from './laws.js';
import { UI_ITEMS, MAX_PHASES } from './direction.js';
import { UI_REGIONS, HUD_REGIONS, UI_LAYERS, UI_SURFACES, PACES, REGION_BUDGETS } from './regions.js';
import { SYSTEMS, SYSTEM_IDS } from './systems.js';
import { CUE_WHEN, CUE_THEN, SAY_AS, lowerCues, ANCHOR_REACH } from './cues.js';
import { SPOT_POSES } from './cast.js';
import { MENU_KINDS, MENU_IDS } from './menus.js';
import { ITEM_KINDS } from './items.js';
import { SCENE_BEATS, SHOT_FRAMES, SHOT_MOVES } from './scenes.js';
import { LOOK_NAMES, LOOK_LAYERS } from '../elements/elements.js';
import { PUFFS } from '../elements/moments.js';
import { BEAM_NAMES, BEAM_LAYERS } from '../elements/beams.js';
import { EXPLOSION_NAMES } from '../elements/explosions.js';
import { BORDER_ELEMENTS, ELEMENT_IDS, BORDER_FLAVORS, FLAVOR_IDS, PIXEL_SIZES } from './borders.js';
import { DRESS_WORDS, DRESS_DIALS, INVENTORY_LOOKS, LOOK_IDS, FLAVOR_LOOK } from './inventory-dress.js';

// one ladder: the play tiers (click, walk, level, game) and the UI rungs merged; a rung admits itself and all below
export const PLAY_RUNGS = Object.freeze([
  { rung: 0, name: 'board', makes: 'a game that is only its UI: a clicker, a quiz, a card flip, a dialogue', asks: ['make a quiz game', 'a clicker', 'a memory card game', 'a choose-your-path story'], built: false },
  { rung: 1, name: 'click', makes: 'things you press that answer: switches, levers, doors, cause → effect', asks: ['make the door open', 'add a lever that lowers the bridge', 'make it interactive'], built: false },
  { rung: 2, name: 'level', makes: 'a level with fewer than eight states: readouts, moments, prompts', asks: ['turn this into a level', 'add a score and a timer', 'give it a HUD'], built: false },
  { rung: 3, name: 'systems', makes: 'a HUD composed from the game\'s systems: pools (mana, chakra, stamina), ammo, radar', asks: ['a shooter with ammo and a radar', 'a game with mana and cooldowns'], built: false },
  { rung: 4, name: 'game', makes: 'menus and stats over carried state: inventory, loadout, party, progression', asks: ['an inventory screen', 'a skill tree', 'compare two swords'], built: false },
]);

const lines = (...xs) => xs.flat().join('\n');

function guideCard() {
  const ex = { parts: [PARTS.readout.example, PARTS.banner.example], phases: ['playing', 'won'], ui: 'propose' };
  return lines(
    'PLAY — playscape makes what HAPPENS in a world scapeshift made (or any world). A world opts in with a `play` block,',
    'lowered once at build; absent, not a byte changes.',
    '',
    'THE LADDER (get_play_vocab({ rung }) reads one; a rung admits itself and every rung below):',
    PLAY_RUNGS.map((r) => `  ${r.rung} ${r.name.padEnd(8)} ${r.makes}${r.built ? '' : ' (not served yet)'}`),
    '',
    'THE BLOCK (update_sketch the world, patch /play):',
    `  play: ${JSON.stringify(ex)}`,
    `  parts   what shows (get_play_vocab({ id: 'ui-part-<part>' })); it lowers to events.hud rows exactly:`,
    `          ${JSON.stringify(lowerParts(ex.parts))}`,
    `  phases  at most ${MAX_PHASES} names; a part's \`when\` lists the phases it lives in (drawn as wireframes today)`,
    '  cues    the UI answering the game: when a happening, then an effect, until another (card \'ui-cues\')',
    '  menus   what comes up from a thing in the map: a sign, a talk, a shop, a chest (card \'ui-menus\')',
    '  chapters  the same world later: a difference turned by a happening, carried to the next level (card \'ui-chapters\')',
    '  scenes    a directed moment: the camera taken, the cast moved, two talking, the camera handed back (card \'ui-scenes\')',
    '  ui      the direction gate (card \'ui-board\'): \'propose\' → a board to approve item by item; \'auto\' is hands off;',
    '          { register, pin, border, pixel, pace } tune it (cards ui-register, ui-border, ui-pixel, ui-pace)',
    '',
    'INTERPRETING THE ASK is yours: map a genre word onto a part and keep the word as its label ("chakra" is a pool',
    'read as a bar labelled CHAKRA). Scapeshift may leave `play_hints: { fiction, register, motifs }` on a stage.',
  );
}

function boardCard() {
  return lines(
    'THE UI BOARD — approval before creation. `play.ui: \'propose\'` (or `{ register, pin }`) fills a direction at authoring',
    'time and the answer carries its board as an image. Items, in board order:',
    UI_ITEMS.map((k, i) => `  ${i + 1} ${k}`),
    '  guide and motion are drawn (send one back: patch /play/ui/<item> "reroll"); parts, layout and wireframes are',
    '  drawn from play.parts and play.phases (edit those).',
    'Approve: update_sketch({ ref, patch: [{ op: \'set\', path: \'/play/ui/status/<item>\', value: \'approved\' }] }).',
    'While any item is proposed the page draws the UI in greybox; once all are approved (or auto) it draws the guide.',
    'Every guide value names the layer that set it: operator (play.ui) > hints (play_hints) > world (the tone) > roll > default.',
  );
}

function registerCard() {
  return lines(
    'REGISTER — one slider from modern (0: 2015 onward, sans serif, UX conventions) to immersive (1: the late-90s menu',
    'rendered in the engine). Say it as a number or a stop:',
    `  ${STOP_IDS.map((s) => `${s} ${REGISTER_STOPS[s]}`).join(' · ')}`,
    'The slider moves the dials together; pin one on its own with play.ui.pin: { <dial>: <word> }.',
    DIAL_IDS.map((d) => `  ${d.padEnd(8)} ${DIALS[d].join(' → ')}  (${DIAL_ABOUT[d]})`),
    'Authored as words, emitted as CSS on the page (the dom backend); the engine backend reads the same words.',
  );
}

function motionCard() {
  return lines(
    'MOTION — the UI\'s moves, in frames on the game clock (60 a second): a pause freezes them, nothing eases on hover.',
    MOTION_IDS.map((m) => `  ${m.padEnd(10)} ${UI_MOTIONS[m].frames} f (${UI_MOTIONS[m].rail.join('–')})${UI_MOTIONS[m].loop ? ' loop' : ''} · ${UI_MOTIONS[m].use}`),
    'The register\'s motion dial sets the curve: eased → snapped → stepped → mechanical.',
  );
}

function layoutCard() {
  return lines(
    `REGIONS — ${UI_REGIONS.join(', ')} (the page draws ${HUD_REGIONS.length} of them today: ${HUD_REGIONS.join(', ')}).`,
    `LAYERS — ${UI_LAYERS.join(' < ')}. SURFACES — ${UI_SURFACES.join(', ')} (screen today).`,
    'LAWS (advised, never refused):',
    Object.entries(UI_LAWS).map(([k, v]) => `  ${k}: ${v}`),
  );
}

function systemsCard() {
  const readers = (sys) => PART_IDS.filter((p) => (PARTS[p].from || []).includes(sys));
  return lines(
    'SYSTEMS — what a game\'s systems publish for the UI (compose the systems and you have composed the HUD).',
    'A system part binds { from } (its own system by default); a readout may read a field: bind: { from, field }.',
    SYSTEM_IDS.map((id) => `  ${id.padEnd(7)} ${SYSTEMS[id].about} · fields ${SYSTEMS[id].fields.join(', ')} · events ${SYSTEMS[id].events.join(', ')}${readers(id).length ? ` · read by ${readers(id).join(', ')}` : ''}`),
    'THE SHOOTER\'S IDIOMS, as parts: reticle (ring | cross | dot | chevron; layers core, assist, status, charge) at the',
    'aim, hitmarker, ammo (count | pips | bar | gauge), weapon (icon-name | loadout), lock and target over what you',
    'aim at (bind.of: \'target\'), damage arcs, the kill feed. The reticle stands in the centre by right; a hit must',
    'change its shape (hitmarker), not only its colour. The piloted runtime draws its own HUD today: these parts are',
    'designed on the board and reach the page when that HUD is drawn from parts.',
  );
}

function sharedCard() {
  return lines(
    'SHARED STATUS — whose value a part shows, and who may see it.',
    `  bind.of    ${OWNER_WORDS.join(' | ')} (default self). each:<tag> makes one part many: a nameplate over every`,
    '             player, a scoreboard row per player.',
    `  audience   ${AUDIENCES.join(' | ')} (default: as wide as the owner). Visibility is a game rule; the board draws`,
    '             a wireframe per view (player, spectator) with allies and enemies, so a leak shows before it is built.',
    `  mark       { ally, enemy }, each ${MARKS.join(' | ')}: an each part enemies also see tells mine from theirs in shape.`,
    'The bus is local and play data never enters mojulo: team and each parts are designed on the board; authority over',
    'shared state and the netcode are the exported engine\'s.',
  );
}

function paceCard() {
  return lines(
    `PACE — how the UI is read: ${PACES.join(' | ')} (play.ui.pace; default scan).`,
    PACES.map((p) => `  ${p.padEnd(7)} corner ${REGION_BUDGETS[p].corner} · edge ${REGION_BUDGETS[p].edge} · centre ${REGION_BUDGETS[p].center} standing`),
    'glance: a twitch game, read in peripheral vision. study: management screens and menus, read slowly, often paused;',
    'their density is the point and the centre may hold a panel. A game\'s menus are study screens reached from a glance game.',
  );
}

function borderCard() {
  return lines(
    'STYLIZED BORDER — art laid over a part\'s frame, composed from elements. play.ui.border: a flavor, or',
    '{ flavor?, elements?, tint? } (elements replace the flavor\'s; tint: false keeps the world\'s colours).',
    'FLAVORS (a set of elements plus the face, the dials and a tint that go with them):',
    FLAVOR_IDS.map((f) => `  ${f.padEnd(13)} ${BORDER_FLAVORS[f].about} · elements ${BORDER_FLAVORS[f].elements.join(', ')}`),
    'ELEMENTS (one per slot, except the stacking bg and shadow):',
    ELEMENT_IDS.map((e) => `  ${e.padEnd(10)} [${BORDER_ELEMENTS[e].slot}] ${BORDER_ELEMENTS[e].about}`),
    'Map the ask\'s words onto a flavor ("a spy-thriller codec look" → covert, "a giant-robot warning screen" →',
    'mech-cockpit), then tune elements. The art draws in the guide\'s tokens only; a flavor\'s tint is a token proposal.',
  );
}

function cuesCard() {
  const ex = { parts: [{ part: 'readout', id: 'hp-bar', variant: 'bar', bind: { var: 'hp' }, max: 100 }], cues: [
    { id: 'door', when: { near: { at: [8, 3], r: 1.2 } }, then: { say: 'Press E to open', as: 'prompt' } },
    { id: 'low', when: { var: 'hp', lte: 25 }, then: { state: 'hp-bar', to: 'alert' }, until: { var: 'hp', gt: 25 } }] };
  // things found: each thing opens its own menu every time it is used, counts once, and the ending reads the count
  const found = { menus: [{ id: 'radio', kind: 'read', title: 'The radio', text: 'Sunday mornings, the kitchen full of it.' }], cues: [
    { id: 'touch-radio', when: { use: { at: [4, 2], r: 1.5 }, prompt: 'listen' }, then: { open: 'radio' } },
    { id: 'found-radio', when: { on: 'cue:touch-radio' }, once: true, then: { add: 'found', by: 1 } },
    { id: 'ending', when: { on: 'goal:reached' }, if: { var: 'found', gte: 3 }, then: { say: 'You remembered her.', as: 'banner' }, else: { say: 'Some rooms stayed quiet.', as: 'banner' } }] };
  return lines(
    'CUES — the UI answering the game, one primitive for every such moment (the pickup toast, the "press E" prompt, the',
    'area name, the low-health alert, the tutorial hint). play.cues: [{ id, when, then, until?, once? }].',
    'WHEN (one happening):',
    Object.entries(CUE_WHEN).map(([k, v]) => `  ${k.padEnd(6)} ${v}`),
    'THEN (one effect or a list):',
    Object.entries(CUE_THEN).map(([k, v]) => `  ${k.padEnd(6)} ${v}`),
    `  say as: ${SAY_AS.join(' | ')}; at: a region; ttl: seconds. show / hide / state name a part by its id (play.parts[i].id).`,
    'UNTIL: a happening or { ttl }; what came up goes down (a near ends on walking away). once: true fires it the first time.',
    'IF: { var, gte | gt | lte | lt | eq | ne } (or a list): it fires only while each holds, read as it happens; else: the',
    '  effects when one does not (a pad that builds for gold: if: { var: \'gold\', gte: 5 }, then: [{ add: \'gold\', by: -5 }, …]).',
    'THINGS FOUND (a walk of memories, a scavenger hunt): each thing opens its menu every time it is used and counts once;',
    '  the counting cue fires on the first one\'s cue:<id> with once: true, never as a second use of the same place; the',
    '  ending reads the count; the things need no play.items (an item is what goes in the bag; its kind, card ui-menus).',
    '  One use cue per thing, one counting cue per thing, one ending:',
    `  ${JSON.stringify(found.cues)}`,
    `  (with its menu: ${JSON.stringify(found.menus)}; lowered, it adds ${Object.keys(lowerCues(found)).join(', ')})`,
    'USE ZONES THAT OVERLAP: one press of the interact key answers ONE place, the one whose centre is nearest the walker.',
    '  Two cues that each declare their own area ({ at, r }) at one spot: one of them never fires. Two cues that name the',
    '  same anchor or spot share its one place, and one press fires both. (The laws warn of the first: use-apart.)',
    'A BUILDING\'S ANCHORS (card building-level): a room by its tag (\'101\'), a doorway by its door\'s (\'101A\'), a piece as',
    '  <room>/<type>@<n> (\'201/dresser@1\') or a named item by its name; r in feet; a zone holds to its own floor.',
    'ROUTINES (a level with a clock): play.routines: [{ who, plan: [{ hour, to: place, pose? }, …] }] walk each to its place hour by hour.',
    'BATTLE (turn-based): play.battle: { hero?: { atk, hp: var }, foes: [{ who, at, name?, hp?, atk? }] }: walk up, attack / guard / flee.',
    'PARTY BATTLES: play.rpg: { party: [{ id, class, level?, joins? }], encounters?: [{ id, foes, at?, who? }], random?, classes?,',
    '  skills?, foes?, items?, rules? }: a party of classes (switched on P, each its own rank and skill tree) against packs in',
    '  rounds; skills, items, elements, statuses, xp, gold, drops. Presets fill any class, skill or foe named and not defined.',
    '  A cue emits rpg-battle:<id> or rpg-rest; rpg-won / rpg-fled / rpg-lost (and :<id>) come back. (playscape/rpg/rpg.js)',
    '  A member with auto: true | { keeper } is a familiar: it picks for itself (mends its keeper, strikes a weakness).',
    '  juice: { on: { <happening>: [steps] }, also?, <name>: [steps] } composes each moment\'s feel (playscape/rpg/juice.js);',
    '  each beat says rpg-on:<happening> (hit, crit, element:fire, ko:slime …) on the bus for cues to answer.',
  '  foes.<id>.pattern: [{ use: attack | guard | <skill>, when?: { hpBelow, hpAbove, turn, every, after }, weight?: 1-9,',
  '  charge?: true | \'<line>\' }]; a charge spends a turn gathering (said, {name} the foe\'s), then lets go at twice its power.',
  '  foes.<id>.phases: [{ below, say?, pattern?, weak?, resist?, absorb?, immune?, atk?, def?, mag?, spd? }]: its next form.',
  '  TRAITS on a class or gear (a foe its own): hit?, eva?, crit? (shares added to the fight\'s), element? and inflict?:',
  '  { is, chance?, rounds? } (what a plain blow carries), grants?: [skills], resist?, immune?, ward?; a state may carry rates.',
  '  EFFECTS on a skill: hits?: 2-8, damage?: gravity | fixed | pierce | mp, drain?: share, steal?: true; an item\'s status?, buff?.',
  '  REACTIONS (a trait, a foe\'s own, a state\'s): counter?: chance, cover?: true (before a badly hurt ally), revive?: share.',
  '  COSTS on a skill beside mp: hpCost?: n, limit?: true (a full gauge, filled by blows taken), cooldown?: turns (1-9).',
  '  ROWS: rules.rows: true, party[].row: front | back (blows from or at the back at half; a skill\'s or weapon\'s ranged?: true',
  '  reaches), the Row command. SCAN: scan?: true on a skill or an item says a foe\'s HP, weaknesses and guards.',
  '  OPENINGS: rules.openings: true | { first?, ambush? } (never at a boss), encounters[].opening: normal | first | ambush.',
  '  TECHS: techs: true | [ids] | { <id>: { needs: [2-3 skills], …a skill } }: made together, each maker its part.',
  '  encounters[].pages: [{ when: { start: true } | { foe?, hpBelow } | { round }, say, who?, sets?, summon?, heal? }],',
  '  each said once; summon: [foe] calls foes in (a dormant figure each past the foes\' in who), heal: share.',
  '  states: { <id>: { said, skip?, noCast?, miss?, wild?, tick?, stats?, takes?, berserk?, reflect?, taunt?, doom?, rates?,',
  '  wake?: hit, stack?: refresh | keep | add, rounds? } | true (paralysis, blind, confusion, burn, regen, haste, slow,',
  '  barrier, shell, berserk, reflect, taunt, doom) }; a skill\'s status: { is } inflicts one (the preset casts: haste, slow,',
  '  barrier, shell, reflect, provoke, frenzy, doom, a world\'s to name). rules.turns: timeline; rules.foeHp: bar.',
    'MINIGAMES: play.minigames: [{ id, game: blocks | match | fishing | mowing | deskwork, at?, prompt?, goal?, gold?, prize?, flag?, if?, locked? }]:',
    '  a round in a pixel window over the field (it holds still): interact at `at` (while its `if` holds; `locked` said if not), or',
    '  any emit of minigame:<id>; minigame-won / minigame-lost:<id> come back, gold paid a point into the party\'s purse, the best',
    '  kept. Mowing takes a park\'s `lawn` ({ rows, start }) and `time`; deskwork (an office shift in a browser of tabs) its',
    '  `schedules` a rank, `level` the var whose count is the rank, `each` a var raised every win. (playscape/ui/minigames.js)',
    `example: ${JSON.stringify(ex.cues)}`,
    'Each cue fires the bus event cue:<id>, so any part can bind { on: \'cue:<id>\' }. The words draw on the page today;',
    'show, hide, state and phase are set on the bus (ui-<part>, ui-<part>-state, phase) and drawn on the board until the',
    `page reads them. Lowered, the example adds ${Object.keys(lowerCues(ex)).join(', ')} to the world's events.`,
    'THE CAST (characters): down / gone / spawned / arrive / stuck are happenings; spawn, vanish, kill, hurt, heal, walk,',
    'stop are effects. A walk is a path through places (straight lines; find: true walks round walls); a place is a spot\'s or an',
    `anchor's id or [x, y]. SPOTS are action points: play.spots: [{ id, at, face?, pose?: ${SPOT_POSES.join(' | ')} }]; a`,
    'walk ending on one takes its facing and pose. Spawn wakes one minted asleep (dormant: true). body.collide keeps',
    'bodies apart (walkers give way on the ground plane; body.heavy holds).',
  );
}

function menusCard() {
  return lines(
    'MENUS — what comes up when the figure does something in a map: a sign, a keeper, a shop counter, a chest, a bed,',
    'a save point, the map table. play.menus: [{ id, kind, title?, … }], one of a closed set of kinds:',
    MENU_IDS.map((k) => `  ${k.padEnd(8)} ${MENU_KINDS[k].about} · ${MENU_KINDS[k].fields}`),
    'OPENED BY A CUE from anything the map carries: when: { use: \'<spot or anchor>\', prompt: \'talk\' } (the figure stands',
    '  there and presses interact, E; the page shows the key and the word) or { near: { anchor: \'<id>\', r? } } (on approach),',
    '  then: { open: \'<menu>\' }. Either closes what it opened when the figure walks off.',
    `  Anchors are the map's own ids (a stage's rooms, doorways and things, a floormap's items, a trail's beats); r is`,
    `  metres round it (${ANCHOR_REACH}). A near closes what it opened when the figure walks away.`,
    'A talk\'s choices and a confirm\'s yes / no do cue effects (say, show, hide, state, phase, open, close, set, emit);',
    'picking one closes its menu unless it opens another. A choice with no then just closes it.',
    'NO LOOK OF ITS OWN: the world\'s UI guide (play.ui) dresses every menu as it dresses the parts; style keys are refused.',
    'The page draws them over the play and they answer the keys (arrows or W / S, Enter, Esc) and the pad; while one is up',
    'the world and its clock stand still.',
    `ITEMS: play.items: { <id>: { name?, form?, kind?: ${Object.keys(ITEM_KINDS).join(' | ')}, about?, use?: effects, value? } };`,
    '  kind is thing by default (any other word is refused); a thing found only to open its menu needs no item at all. Any',
    '  word is an item (its name and glyph derived). What is held is counted on the bus, held:<holder>:<item> (the bag, a chest\'s or a counted shop\'s',
    '  own), so a cue\'s if, a {var} and the HUD read it. shop, chest and inventory are VIEWS: live rows (none held, not',
    '  drawn), accept does the row\'s verb (buy, take, use) and the menu stays up; a guard that fails says why (a toast).',
    '  A collect\'s pickups count into the bag. Cue effects give and use move items too.',
    '  A view is a GRID by default (layout: \'list\' for rows; cols: 3 to 8): tabs by kind ([ ] or a click), what is worn',
    '  first, tiles with icons (play.items[…].icon, else from its words) and counts, the focused one\'s card. Dressed by',
    '  the guide: play.ui.inventory, a look (satchel, loadout, armory, tactical …) and words over it (card \'ui-inventory\').',
    `example: ${JSON.stringify([MENU_KINDS.talk.example, MENU_KINDS.shop.example])}`,
  );
}

function inventoryCard() {
  const ex = { border: 'cozy', inventory: { look: 'flavor', card: 'side' } };
  return lines(
    'THE INVENTORY\'S DRESS — how the guide dresses a view drawn as a grid (shop, chest, inventory). A menu still has no',
    'look of its own: the dress is the guide\'s, beside the register and the border, and drawn from closed words only.',
    `play.ui.inventory (or play_hints.inventory): a look, 'flavor', or { look?, ${DRESS_DIALS.join('?, ')}? }.`,
    'LOOKS (a word for every dial; words named beside a look win over its own):',
    LOOK_IDS.map((l) => `  ${l.padEnd(9)} ${INVENTORY_LOOKS[l].about}`),
    `'flavor' takes the border flavor's look: ${Object.entries(FLAVOR_LOOK).map(([f, l]) => `${f} → ${l}`).join(', ')}.`,
    'WORDS:',
    DRESS_DIALS.map((d) => `  ${d.padEnd(9)} ${Object.entries(DRESS_WORDS[d]).map(([w, a]) => `${w} (${a})`).join(' · ')}`),
    `example: play.ui: ${JSON.stringify(ex)}`,
    'The board draws one grid view in every look, the worn one marked: a picking aid. On a guide already approved, set',
    'play.ui.ask.inventory: the dress alone is redrawn (nothing else rolls) and the guide is proposed again.',
    'Colour stays the guide\'s tokens; the kinds\' own colours read --moj-kind-<kind> when kinds is tinted.',
  );
}

function chaptersCard() {
  return lines(
    'CHAPTERS — the same world at a later point. Story here is progression, not text: a happening turns a chapter, the',
    'world changes by a difference, and the next level opens on the world as it was left. The lines a character says are',
    'a slot you or another tool fill; a placeholder (\'[mayor: warning]\') keeps it playable.',
    'play.chapters: [{ id, when, world?, open? }], play.carry?: \'<flags slice>\'',
    '  when    a cue\'s when (card ui-cues: use, take, arrive, down, a var, any bus event), or { after: \'<chapter>\' }',
    '  world   { spawn: [who], vanish: [who], set: { var: value }, weather: state, do: [cue effect, …] }: the difference',
    '  open    a menu that presents the turn (card ui-menus): a read for a title card, a talk for a word from someone',
    '  carry   the game store\'s flags slice. A turn writes flag chapter:<id>; a later level that holds it starts with that',
    '          world applied (no presentation). Gate a level on it: { ref, gate: { flag: \'chapter:<id>\' } }.',
    'A chapter turns once, and not again in a level that carried it in. A chapter after another turns on that one\'s live',
    'turn. It lowers to cues, so the board shows it as cue rows named chapter-<id>.',
    `example: ${JSON.stringify({ chapters: [{ id: 'warned', when: { use: 'gate', prompt: 'talk' }, world: { set: { gate: 'shut' } } }, { id: 'siege', when: { after: 'warned' }, world: { spawn: ['soldier-*'], vanish: ['merchant'], weather: 'thunderstorm' }, open: 'siege-banner' }], carry: 'world' })}`,
  );
}

function scenesCard() {
  return lines(
    'SCENES — a directed moment. The camera is taken from the player, the cast moves, lines are said, and the camera is',
    'handed back. While a scene plays the player\'s input is held and letterbox bars show; Space, Enter, E or a click',
    'advance a line, and holding it (or Esc) skips to the scene\'s end state (walks land, effects apply).',
    'play.scenes: [{ id, when, beats, once?, names? }]',
    '  when    a cue\'s when (card ui-cues): { start: true }, { enter: \'<zone>\' }, { use: … }, { on: \'<event>\' }, …',
    '  once    true by default: the first time only',
    '  names   { <who>: \'<name the box shows>\' } (else the id, capitalised)',
    `  beats, in order: ${Object.entries(SCENE_BEATS).map(([k, v]) => `${k} (${v})`).join('; ')}`,
    `  frame   ${Object.entries(SHOT_FRAMES).map(([k, v]) => `${k} (${v})`).join('; ')}`,
    `  move    ${Object.entries(SHOT_MOVES).map(([k, v]) => `${k} (${v})`).join('; ')}`,
    '  from    a set camera: a point [x, y, z?] or a spot it stands at, turning with them (a ship, a walk away)',
    'The words are a slot: a line without say shows a placeholder, [Mayor: line 1]. Write say when the creator asks.',
    'A scene fires scene-end:<id> as it ends, so a cue can follow on ({ on: \'scene-end:<id>\' }).',
    'A choice: { choose: { who?, say?, options: [{ say?, sets?: [flag], beats? }] } } (2 to 4). The question stays in the',
    '  box, the arrows or a number pick, Space takes it; the answer sets its flags at once and plays its beats. A skip',
    '  stops at a choice: the answer is the player\'s.',
    'In a level whose HUD is the game\'s UI the box wears its look, and whoever speaks is drawn in it live, head and',
    '  shoulders. play.speakers: { <who>: { portrait: \'none\' } } shows one by the box alone (a scene already close on them).',
    'A line said by a hero (realistic, anime or landmark head) moves their face: the words lip-synced, under its expression',
    '  ({ line: { who, say, expression: \'worried\' } }: an emotion word). A script\'s lines keep their own takes.',
    'RECORDED, when the creator wants voices: { line: { who, say, voice: \'<a WAV path>\' } } (the voice worker makes one:',
    '  speak.py --text \'<say>\' --voice <id> --timings --out line.wav; or speak.mjs, its words aligned), saved and timed as',
    '  the world is written; the page plays it as the line begins and the face says it. play.speakers.<who>.voice keeps',
    '  who is cast in which voice.',
    'A SCRIPT: { script: \'MAYOR: The road is *shut*.\\nHERO (worried): Since when?\\nMayor crosses to gate.\' } the scene as a',
    '  screenplay (names: the characters\' ids in capitals; crosses to / turns to / waits; a place by name). Write the words',
    '  and leave the shots: the cinematics department blocks it on the level\'s places and covers it (a wide to open, over',
    '  the shoulder, close on a line with a (face), the wide on a cross, one side of the line); the hero walks to its mark',
    '  first. A choice may sit between two scripts. A name or place the level lacks is refused by name. The cast act it',
    '  (faces where the page plays them, bodies, listeners nodding); play.actors: { <who>: { style?, role?, register? } }',
    '  says how each does (a gameworld writes it from characters\' actor). Slow motion / Real time / Freeze n slow or',
    '  hold the world (tempo beats), never the words. { tempo: \'<moment>\' } fires one of the world\'s own by name.',
    'play.quests: [{ id, name?, starts?: flag, steps: [{ log?, done: flag }] }]: a journal (J) over the flags; a word at the top',
    '  shows as a quest begins, a step is done, a quest ends. With play.carry they ride between levels as the flags do.',
    'play.library: [{ id, book, found?: flag }]: a shelf (L) of books to read, each a publication { kind: grimoire | bestiary |',
    '  manual | notebook | comic, title, cover?, chapters: [{ title?, blocks }] } (blocks: p, h, note, margin, facts, stat, table,',
    '  entry, plate, figure, specimen, panels, lines); a book opens as pages turned a spread at a time; cover: { props: [word] }',
    '  its front on the shelf. found: on the shelf once the flag is set (a word shows).',
    'play.party: [{ who, joins?: flag, at?: spot }]: who joins the pilot once the flag is set (here or carried in; no joins:',
    '  with the pilot from the start). The',
    '  entity runs the escort motive (rule { type: \'ai\', mind: { motivation: \'escort\' }, escort: <pilot id> }, a team',
    '  of its own); with at it waits there until it joins, without it it is minted asleep (dormant: true) and wakes.',
    `example: ${JSON.stringify({ scenes: [{ id: 'arrival', when: { start: true }, names: { mayor: 'Mayor Ilse' }, beats: [{ shot: { frame: 'wide', on: ['hero', 'mayor'], move: 'push' }, for: 2 }, { do: { walk: { who: 'mayor', to: 'porch' } } }, { until: { arrive: 'mayor' } }, { banter: { with: ['mayor', 'hero'], lines: [{ who: 'mayor', say: 'You came up the old trail.' }, { who: 'hero' }] } }] }] })}`,
  );
}

function pixelCard() {
  return lines(
    `PIXELATED — a tuning beside the register, not on it. play.ui.pixel: ${PIXEL_SIZES.join(' | ')} (0 off; else the pixel size) or true (3).`,
    'No smoothing, hard edges, stepped corners, integer strokes, stepped bar fills, the mono face. Every border element',
    'draws at the pixel size. Stepped corners give way to elements that stand off the edge (brackets, tendrils, glow).',
  );
}

function partCard(id) {
  const P = PARTS[id];
  return lines(
    `${id.toUpperCase()} — ${P.about}.`,
    `variants: ${P.variants.join(', ')} · binds: ${P.bind === 'none' ? 'nothing' : P.bind.split('|').map((b) => `{ ${b} }`).join(' or ')} · rung ${P.rung}`,
    `states (drawn on the board): ${UI_STATES.join(', ')}`,
    `example: ${JSON.stringify(P.example)}`,
    P.page ? `lowers to: ${JSON.stringify(lowerParts([P.example])[0])}` : 'board only: designed and approved on the UI board; the page draws it once its renderer lands',
  );
}

function elementsCard() {
  return lines(
    'STATUSES AND THEIR LOOKS — a status is a name you give ({ status: { who, is: \'poisoned\' } }); nothing is built into',
    'the name. Its LOOK is what the page draws on the body while it lasts, as it moves:',
    `  then: { status: { who, is, look?, for?, color? } } (look: a preset, a name in play.looks, or its layers; none: the look`,
    '  called is) · { lift: who | { who, is? } } · when: { faded: who | { who, is } } (it ran out or was lifted)',
    `  play.looks: { name: { ${LOOK_LAYERS.join(', ')} } } designs your own; color is '#rrggbb', [r, g, b] or a flame colorant`,
    'LAYERS: coat { k, hz, p, shape: breathe | grow | flash | flicker | hold, dark? } a fresnel rim, "this is happening now";',
    '  refraction: 0 to 2 bends the image through a shield, or shimmers like rising heat without a shield. Omit for no extra scene capture.',
    '  debris: lift raises loose stones or burst throws fragments of the affected material. Rupa handles flight and settling.',
    '  filaments: ssj-aura | charge | accumulate | hit | shock | heal | drain, or enchant and sparkle with motes, ward with shield or motes.',
    '  motes: one wave or a list; drift: one spray or a list; bolts { width, bright?, flash? } lightning (flash: dark burst with a coloured edge and trailing currents like kokusen;',
    '  bright: white-hot); fire { size: 1 licks, 3.5 engulfs, color } the',
    '  world\'s own fire; ice { mode: encase | spikes }; water {} drops that fall and ring out; steam {} vapour rising;',
    '  shield { r, cells, fit? } a dome with radius r that clears the head and ripples on beam impacts. Set fit to false for a hemisphere.',
    '  aura \'power-up\' | { onions: [{ r, h, petals, turn, twist }], spikes: [{ count, r, z, len, tilt, turn }] } spirit onions:',
    '    overlapping onion shells spinning their own ways round the body, rings of spikes turning at their own intervals,',
    '    power-up uses silk. Custom auras default to finish "cel" and accept "silk". With juice flow enabled, particles replace the shells.',
    '  swirl: power | charge | lift follows the body. A standalone vfx.swirl stays at the cast point.',
    '  print: heal | shock | burst | ward (requires shield for ward). The looks rise, shock, burst and ward already include these details.',
    '  For a moving shield use look "ward". For a placed effect read get_game_vocab({id:"sfx-ward"}).',
    '  For several named beats read get_motion_vocab({id:"effect",vfx:{}}). Bind each beat once. Use ui-cues for triggers.',
    '  field is the detailed alternative to wake. A Taiji field starts at the feet once per status activation.',
    '    { aura: "power-up", field: { type: "taiji", pattern: "spiral", chirality: "left", shear: 0.32, radius: 5 },',
    '      influence: { grass: 0.8, cloth: 0.7, water: 0, dust: 1, leaves: 0 } }',
    '    Choose spiral or twin for rotation, burst for a push, gather for an inward pull followed by release.',
    '    chirality left/right and shear 0–1 control rotation. radius 1–8 world units, lift 0–2 for particles.',
    '    hold, strength and counts work as for wake. influence scales material response 0–1. Defaults are 1.',
    '    Leaves also require field.leaves > 0. Setting both counts to 0 affects eligible scenery alone.',
    '  wake adds environmental motion to a look. Choose burst, spiral, twin or gather, or give an object.',
    '    Example { aura: "power-up", wake: { mode: "gather", hold: 1.2, dust: 144 } }. Hold is in seconds (0–8).',
    '    strength .08–1.5, spin 1 or -1, dust 0–240, leaves 0–80. Leaves default to zero. Existing scenery needs',
    '    wind-enabled vegetation, hanging cloth or water. The loose particles also work on their own.',
    'A WAVE (every orbiting light): { count, trail, lag, cycle (s), turn (a cycle; 0 straight, < 0 the other way), r, z',
    '  (a number, or [from, to] over a cycle: in, out, up, down), arc, tilt (90: a ring), wobble [amp, per turn],',
    '  spread: even | random, env: steady | ends | in | out, tail, pulse, size, scatter [sx, sy, sz] (twinkling), color }',
    'A SPRAY (every thrown, blown or dropped particle: rain, snow, leaves, embers, sparks, dust): { glyph: dot | soft |',
    '  streak | drop | flake | leaf | spark | chip, count, from: point | ground | shell | cloud, r, z, v (m/s), el [lo, hi]',
    '  degrees, go [vx, vy, vz] (a wind), gravity (< 0 rises), swirl (turns/s round the body), life, grow, spin, size, env,',
    '  rings? (drops ring out where they land), color }',
    `PRESETS to start from (what they do, not what they mean): ${LOOK_NAMES.join(', ')}.`,
    `MOMENTS (once, then gone): { puff: who | { at: place, is: ${PUFFS.join(' | ')}, color?, shake?: 0..1 } } · { shake: k | { k, for? } } the camera.`,
    'VALUES FIRST: two looks a play uses should read apart with the colour taken out (laws: looks-apart); ?values greys the page.',
    `example: ${JSON.stringify({ looks: { cursed: { color: '#7a3cff', coat: { k: 0.7, hz: 0.4 }, motes: { count: 3, trail: 8, cycle: 4, turn: -2, r: [0.3, 1.2], z: [1.6, 0.2], env: 'ends' } } }, cues: [{ id: 'hex', when: { down: 'witch' }, then: { status: { who: 'hero', is: 'cursed', for: 20 } } }] })}`,
  );
}

function beamsCard() {
  return lines(
    'BEAMS AND ATTACKS — { beam: { who, to: who | place, is?, color? } } fires an attack from who\'s hand; when it lands on a',
    '  character, when: { struck: who } fires (hurt it, mark it, puff there). is: a preset, a name in play.beams, or its layers:',
    `  { ${BEAM_LAYERS.join(', ')} }`,
    'A STRAND is one function of time: { form: ray (grows to the target, holds, its tail runs after) | bolt (a body behind a',
    '  head, flying), speed, width, length, hold, head (× width), taper, pulse (hz), count, stagger, vary (barrage), bow (m:',
    '  each copy curves its own way and lands), arc (m up), wave [amp, per m] (a slither the body follows), twist (turns a',
    '  metre round the line at wave\'s amp: braids), phase, delay, edge: glow | ink | both, color }; opt-in: fan (m: each',
    '  copy launched its own way, curving in: an itano circus), jag (m of lightning across it), flicker (hz), forks, fire',
    '  (its head drawn as flame)',
    'LAYERS: charge { time, size, at: hand | above, form: orb | circle (a spell circle it leaves from) } gathering first;',
    '  rings { every, size } shock rings on a ray;',
    `  sparks: a spray at every head; impact: a puff kind where it lands (${PUFFS.join(', ')}); shake: 0..1.`,
    `PRESETS (what they do): ${BEAM_NAMES.join(', ')}.`,
    'VALUES FIRST: a white core, a black ink edge (edge: ink | both), a coloured glow; ?values greys the page.',
    'ON THE WORLD, by rule: fxLight: true, every beam, puff and explosion lights what is round it (its colour, size, life);',
    '  fxStyle: true, every attack raised to a style floor (echoes, companions braiding one way in a near hue, a charge, a',
    '  head stretched along its flight, sparks, its ink in its own darkened colour; a laser may stay one beam; a warm bolt',
    '  burns, a pale ray crackles). fxStyle: { register: anime | western, flavor: realistic | action | platformer |',
    '  pinball, …dials } composes that floor for the game: its register draws it (the anime game\'s glints, halo and rising',
    '  motes, or material streaks, light and lingering smoke), its game type times it (rate, charge, stretch, echoes), and the',
    '  characters near an effect take its rim light (a soft glow, a cel band or a thin line, by the look; rim: 0 for none).',
    `example: ${JSON.stringify({ beams: { twin: { color: '#66ccff', charge: { time: 0.8, size: 0.3 }, strands: [{ form: 'ray', speed: 18, width: 0.15, twist: 0.5, wave: [0.4, 0] }, { form: 'ray', speed: 18, width: 0.15, twist: 0.5, wave: [0.4, 0], phase: 0.5, color: '#ff66cc' }], impact: 'flash' } }, cues: [{ id: 'fire', when: { use: 'altar' }, then: { beam: { who: 'hero', to: 'golem', is: 'twin' } } }, { id: 'hit', when: { struck: 'golem' }, then: { hurt: { who: 'golem', by: 30 } } }] })}`,
  );
}

function explosionsCard() {
  return lines(
    'EXPLOSIONS — { explode: who | { who? | at: place, is?, color?, scale? } } sets one off at a character\'s feet or a place;',
    '  a beam\'s impact may name one. is: a preset, a name in play.explosions, or its parts (each optional, each a function of',
    '  time the page draws):',
    '  flash { size, life } · fireball { radius, rise, life, puffs } (billows out and stops; white → its colour → smoke) ·',
    '  smoke { rise, life, puffs } · debris { count, speed } · sparks { count, speed } · shock { radius, life } (a ring on',
    '  the ground) · shell { radius, life } (a ring of air) · scorch { radius, life } (a mark left) · comic { size, spikes,',
    '  life } (a white star, black ink edge) · stem { height } (a mushroom\'s column) · implode { radius, life } (closes in',
    '  first; the rest waits) · light { k } · shake · sprays: [spray] (anything else) · count, spread, stagger (a chain)',
    'A SPRAY may slow (drag: 1/s) and change colour over its life (ramp: [colour, …]); a shell\'s may go inward (v < 0).',
    `PRESETS (what they do): ${EXPLOSION_NAMES.join(', ')}.`,
    'VALUES FIRST: a white flash, the colour, dark smoke; comic is pure black and white. ?values greys the page.',
    `example: ${JSON.stringify({ explosions: { flare: { color: '#66ffcc', implode: { radius: 3 }, flash: { size: 2 }, shell: { radius: 4 }, sparks: { count: 30 } } }, cues: [{ id: 'boom', when: { struck: 'golem' }, then: { explode: { who: 'golem', is: 'flare', scale: 1.5 } } }] })}`,
  );
}

let CARDS = null;
/** Every card, by id. */
export function playCards() {
  if (CARDS) return CARDS;
  const rows = [
    ['play-guide', 'Play guide', 'the ladder, the play block, how an ask becomes parts', 'first read for "make it interactive / playable / add UI"', guideCard()],
    ['ui-board', 'UI board', 'the approval gate: guide, motion, parts, layout, wireframes', 'before any UI is created', boardCard()],
    ['ui-register', 'Register', 'modern ↔ immersive, and the dials it moves', 'tuning how the UI looks', registerCard()],
    ['ui-motion', 'Motion', 'the UI\'s moves in frames', 'tuning how the UI moves', motionCard()],
    ['ui-layout', 'Layout', 'regions, layers, surfaces and the laws', 'placing parts', layoutCard()],
    ['ui-border', 'Stylized border', 'art over the frame: covert, futurepunk, mech-cockpit, cozy, quest, or your own elements', 'a UI with a strong art style', borderCard()],
    ['ui-pixel', 'Pixelated', 'the pixel tuning', 'a pixel-art UI', pixelCard()],
    ['ui-systems', 'Systems', 'what the weapon, lock, body and match publish, and the shooter parts that read them', 'an FPS / action HUD: reticle, ammo, hitmarker, lock', systemsCard()],
    ['ui-shared', 'Shared status', 'whose value a part shows (of) and who may see it (audience)', 'multiplayer: nameplates, scoreboards, team status', sharedCard()],
    ['ui-cues', 'Cues', 'the UI answering the game: when a happening, then an effect, until another', 'a prompt near a door, a pickup toast, an area name, a low-health alert, a hint, things to find that each count once', cuesCard()],
    ['ui-inventory', 'Inventory dress', 'the guide dresses a grid view: a look (satchel, loadout, armory, tactical) and words for tiles, slots, card, badge, kinds, focus, backdrop', 'styling an inventory, a shop or a chest screen', inventoryCard()],
    ['ui-menus', 'Menus', 'what comes up from a thing in the map: read, talk, confirm, shop, chest, save, map, list', 'a sign to read, a shopkeeper, a chest, a bed, a save point', menusCard()],
    ['ui-scenes', 'Scenes', 'a directed moment: the camera taken, the cast moved, two talking, the camera handed back', 'a cutscene, an arrival, two characters talking, a reveal, a boss entrance', scenesCard()],
    ['ui-chapters', 'Chapters', 'the same world later: a difference turned by a happening, carried to the next level', 'a story that moves on, a town after the siege, a level that remembers what you did', chaptersCard()],
    ['play-elements', 'Statuses and looks', 'a status is a name; its look (coat, orbiting lights, drifting particles, bolts, fire, ice, water, steam, a power-up aura) is drawn on the body and Taiji fields move nearby scenery; moments (puffs, splashes, impacts, lightning, fireworks, shake) play once', 'a shield, a heal, poison, on fire, frozen, soaked, rained on, electrified, a black flash, an impact, a lightning strike, any status you design', elementsCard()],
    ['play-beams', 'Beams and attacks', 'an attack is strands (rays and bolts, one function of time each) fired from a hand, landing with struck', 'a ki wave, a fireball, a fire dragon, a death ball, a laser barrage, braided beams, any attack you design', beamsCard()],
    ['play-explosions', 'Explosions', 'an explosion is parts (flash, fireball, smoke, debris, rings, scorch, a comic burst, a chain), set off at a spot or a beam\'s landing', 'a grenade, a mushroom cloud, a comic BOOM, a chain of blasts, an implosion, any blast you design', explosionsCard()],
    ['ui-pace', 'Pace', 'glance, scan or study: how densely the UI may be read', 'a twitch HUD vs a management screen', paceCard()],
    ...PART_IDS.map((p) => [`ui-part-${p}`, `Part: ${p}`, PARTS[p].about, `a ${p} on screen`, partCard(p)]),
  ];
  CARDS = new Map(rows.map(([id, name, summary, when, body]) => [id, { id, name, summary, when, body }]));
  return CARDS;
}

/** The ladder and the card rows: the drawer's no-argument read. */
export function playIndex() {
  return {
    ladder: PLAY_RUNGS.map(({ rung, name, makes, asks, built }) => ({ rung, name, makes, asks, built })),
    cards: [...playCards().values()].map(({ id, name, summary, when }) => ({ id, name, summary, when })),
    next: "Read 'play-guide' first; then get_play_vocab({ rung }) for what a rung admits, or ({ id }) for one card.",
  };
}

/** A rung's read. */
export function playRung(n) {
  const r = PLAY_RUNGS.find((x) => x.rung === n);
  if (!r) return null;
  const admitted = PLAY_RUNGS.filter((x) => x.rung <= n);
  const parts = PART_IDS.filter((p) => PARTS[p].rung <= n);
  return {
    rung: r.rung, name: r.name, makes: r.makes, built: r.built,
    admits: admitted.map((x) => x.name),
    parts: parts.map((p) => `ui-part-${p}`),
    cards: ['play-guide', 'ui-board', 'ui-register', 'ui-motion', 'ui-layout', 'ui-border', 'ui-pixel', 'ui-systems', 'ui-shared', 'ui-cues', 'ui-menus', 'ui-inventory', 'ui-chapters', 'ui-scenes', 'play-elements', 'play-beams', 'play-explosions', 'ui-pace'],
    ...(r.built ? {} : { note: `rung ${n} (${r.name}) is not served yet; the parts listed draw today through play.parts and the board.` }),
  };
}
