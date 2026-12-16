/**
 * A SIDE MAP LEVEL (a world's `levels.<id>.sidemap`, laid by levels.js `gameStages` as one stage, section `sidemap`):
 * the map built on the level's geocube (scene.js, the geocube's `show: 'sidemap'`) and played by the world's hero,
 * laid for the hero's own height and reach, so the map, its laws and its play agree.
 *
 *   the HERO     the world's hero on the platform rule its feel lowers (feel/lower.js), running the lane the map is laid
 *                along (+y at x 0), standing at the first zone's checkpoint, in its rail's body light (game-bodies.js
 *                BODY_LIGHTS: the side scroller's `cel`)
 *   the CAMERA   the side map's (worlds/controllable/sidemap.js): its zones, their checkpoints, their rising frames
 *   the LEVEL    the layout's blocks its colliders, its ladders climbables (play.js)
 *   a FALL       out of the frame's bottom: counted in the catch zone in limbo (`side-fall`), a life where the world's
 *                mechanics keep lives (`mechanics.lives`: their `falls`), and back at the zone's checkpoint. The game's
 *                own fall policy is off: a chute goes far below where its catch box stands
 *   ENERGY       where the world keeps lives, a hit takes ticks of the hero's energy (SIDE_ENERGY) and a life goes only
 *                when it runs out, the hero dropped to fall out of the frame as a fall does (`energy.down`: SIDE_DOWN)
 *   the GOAL     the last zone's far side reached; where its room holds a boss (the chain's `boss`, stood by the stage's
 *                extra: boss-cast.js), the boss's fall
 *
 *   the FOES     the level's `foes` on the map's spawners (cast.js), stood by the stage's extra (the runner's foe cast) on
 *                the lane's rail, in the hero's body light
 *
 *   sideMapLevelOrder(G, stage, { ref, heroRef, costar?, heroGaits?, heroStature?, pilot?, title?, mechanics?, extra?, audio?, foeFrom? })
 *     → { tool: 'create_sketch', args: { title, manifest }, laws }   laws: the map's own (laws.js), each `sidemap:<id>`
 *
 * Pure.
 */
import { playerWorld } from '../../playscape/player.js';
import { feelRule, readFeel, feelCard, takesOfCard } from '../feel/lower.js';
import { variantsOf } from '../feel/cards.js';
import { sideMapOf, SIDE_MAP_STATURE } from './scene.js';
import { sideMapPlay, SIDE_FALL, SIDE_DOWN } from './play.js';
import { sideMapLamps } from './light.js';
import { bodyLightOf, CEL_INK } from '../game-bodies.js';
import { sideMapEnds, sideFoe } from './cast.js';
import { sideMapHud, BOSS_TICKS, MENU_KEY } from './hud.js';
import { CAMPAIGN_ABILITIES, CAMPAIGN_REWARDS } from './campaign.js';
import { BOSSES } from '../bosses.js';
import { HEROBOTS, FULL_POWER, herobotSpec, herobotGalaxy } from '../herobots.js';
import { galaxyGearRule } from '../galaxy-gear.js';
import { starSaberRule, STAR_SABER_ORDER, STAR_SABER_TAKES } from '../star-saber.js';
import { interfaceLook } from '../../playscape/ui/interface-look.js';
import { hudSounds } from '../../scene/channels/mana-hud-sounds.js';
import { settingOf } from './dress.js';
import { rowRun } from '../hero-rows.js';

const r3 = (v) => Math.round(v * 1000) / 1000;
// (the foes' cues beside the systems' play: its lists joined, the rest the systems')
const mergePlay = (base, more) => {
  if (!base || !more) return base ?? more;
  const out = { ...more, ...base };
  for (const k of Object.keys(more)) if (Array.isArray(base[k]) && Array.isArray(more[k])) out[k] = [...base[k], ...more[k]];
  return out;
};

/** How far a foe's touch knocks the hero back on a side map (m along the lane) and how hard it lifts it (m/s up). */
export const SIDE_KNOCK = Object.freeze({ knock: 1.1, hop: 4.5 });

/** A FOE ON THE SIDE MAP, a run and gun's: never stomped (landing on one hurts and knocks the hero back, as running into
 * one does: worlds/controllable/foe.js `stomp: 'hurts'`), every one of them hurting to touch (a turret too), and never
 * rimmed as the one the hero faces (no `targetRim`: the cel bodies' light alone). */
export function sideTouch(e) {
  const F = e.rule?.foe, { targetRim: _rim, targetRimOn: _on, ...body } = e.body ?? {};
  return { ...e, rule: { ...e.rule, foe: { ...(F ?? {}), touch: F?.touch || 1, stomp: 'hurts' } }, ...(e.body ? { body } : {}) };
}

/** A side map level's order: the stage's map laid for the world's hero and played by it. */
// the boss stood in the last room (boss-cast.js): its body, its name and its health, off its defeat-all's bar
/** The card a side map's HUD wears by its setting, where the game wears the run and gun's own look (`galaxy`): the
 *  setting's re-key (docs/mana-ui.md "The side map's HUD"); any other look is kept as the game says it. */
export const SETTING_LOOKS = Object.freeze({ city: 'galaxy-neon', orbital: 'galaxy-orbit' });
function sideMapHudOf(G, stage, words) {
  const set = settingOf(stage.manifest?.sidemap?.premise ?? ''), keyed = G.ui?.theme === 'galaxy' && SETTING_LOOKS[set] ? SETTING_LOOKS[set] : null;
  const theme = interfaceLook(keyed ? { ...G, ui: { ...G.ui, theme: keyed } } : G).theme, S = hudSounds(theme);
  // (heard in its look's sounds: the chip set's blips and chimes as a weapon is won, a boss named, a menu opened)
  return { ...sideMapHud({ theme, ...words }), ...(S ? { sounds: S } : {}) };
}

/** The hero's ENERGY on a side map: the genre's 28 ticks, a hit taking 4 (seven hits to fall), a life spent when it runs
 * out and the hero back at the zone's checkpoint (the lives mechanic's `energy`). */
export const SIDE_ENERGY = Object.freeze({ max: BOSS_TICKS, hit: 4 });
// a world's intro card: its boss's words in the roster (its name in its hue, its tell, what it gives), where its last
// room holds one; a map that says its `start` ('Mission Start') says that alone, in its boss's hue
const introOf = (stage) => { const M = stage.manifest.sidemap, id = M?.boss, R = id && BOSSES[id];
  if (M?.start) return { name: M.start, ...(R ? { hue: R.hue } : {}) };
  return R ? { world: `The ${R.theme}`, name: R.name, line: `Watch for it: ${R.tell}.`, gives: R.weapon, hue: R.hue } : null; };
const bossOf = (X) => { const m = (X?.mechanics ?? []).find((x) => x && x.kind === 'defeat-all' && x.bar); return m ? { id: m.bar.of, name: m.bar.label ?? m.label ?? '', hp: m.bar.hp } : null; };

export function sideMapLevelOrder(G, stage, { ref, heroRef, costar = null, heroGaits = null, heroStature = null, pilot = null, title, mechanics = null, extra = null, audio = null, foeFrom = [] } = {}) {
  if (!heroRef) throw new Error('levels: a side map is played by a hero seen from the side; give the world a hero (its characters)');
  const name = title ?? `${G.name ?? G.id} · ${stage.label ?? stage.level}`, stature = heroStature ?? SIDE_MAP_STATURE;
  const manifest0 = { ...stage.manifest, ...(G.feel ? { feel: G.feel } : {}), stature };
  const M = sideMapOf(manifest0), L = M.layout, P = sideMapPlay(L, { stature, target: 'hero' });
  const s0 = Math.min(...L.swept.map((r) => r.s0)), s1 = Math.max(...L.swept.map((r) => r.s1));
  // FULL POWER (the character select's POWER pick, `power: 'full'`, platformer-game.js; herobots.js FULL_POWER): the hero
  // and the co-star each stood again in their full power form (`hero-full`, `costar-full`) beside the others in the
  // player's seat, the page taking the form the pick names (`<pilot>-<power>`): its look the full form's (the gear whole,
  // its galaxy's tint) and its play every power the game would hand out (Galaxy Gear's parts it wears; a saber's every
  // Star Saber ability). Which herobot each is: the co-star by its name, the hero by the way it plays (its feel's variant)
  const full = (G.setup?.picks ?? []).some((p) => p && p.id === 'power' && Array.isArray(p.from?.options) && p.from.options.some((o) => (typeof o === 'string' ? o : o?.id) === 'full'));
  const variant0 = (typeof G.feel === 'object' && G.feel?.variant) || variantsOf(typeof G.feel === 'string' ? G.feel : G.feel?.pole)?.[0];
  const herobotOf = (who) => (who === 'costar' ? Object.keys(HEROBOTS).find((k) => HEROBOTS[k].name === costar?.name) : Object.keys(HEROBOTS).find((k) => HEROBOTS[k].variant === variant0 && FULL_POWER[k]));
  // the hero: the feel's rule on the lane, as tall as it stands
  // (REGULAR, where the game stands Galaxy Boy's full power form: he goes in without Galaxy Gear, galaxy-gear.js, so his
  // boots' AIR DASH is the full form's alone; the ground dash his own)
  const heroBot = full && heroRef ? herobotOf('hero') : null;
  const written0 = G.feel ? feelRule(G.feel) : null;
  const written = written0 && heroBot && FULL_POWER[heroBot]?.gear.includes('boots') ? galaxyGearRule(written0, []) : written0;
  const rule = { ...(written ?? {}), move: 'lane', lane: [[0, r3(s0 - 20)], [0, r3(s1 + 20)]], collideHeight: stature };
  // (with a co-star the J key says both ways it plays: the hero's and the co-star's)
  const controls = `A / D  run · Space  jump${written?.dash ? ' · F  dash' : ''}${costar && heroRef ? ' · J  fire or cut (hold: charge)' : written?.buster ? ' · J  fire (hold: charge)' : ''}${!(costar && heroRef) && written?.moveset && written?.strike === 'melee' ? ' · J  saber (press again: the string)' : ''}${L.ladders.length ? ' · W / S  climb' : ''}${mechanics?.legend ? ` · ${mechanics.legend}` : ''}`;
  // (the hero's own jumps, where the feel plays its takes: the figure carries the clips its rule's takes play, the card's
  // over feel/lower.js TAKES; without them the page has no clip for a take and the air plays the run)
  const takes = G.feel && readFeel(G.feel).takes ? takesOfCard(feelCard(G.feel)) : null;
  const W0 = playerWorld({ heroRef, ...(heroGaits ? { gaits: heroGaits } : {}), ...(pilot ? { pilot } : {}), walk: false, fit: true, ...(rowRun(G) ? { run: rowRun(G) } : {}), id: 'hero', title: name, controls, rule, ...(takes ? { takes } : {}) });
  const hero0 = { ...W0.entities[0], transform: { pos: P.spawn, heading: Math.PI / 2 } };
  // its FOES (cast.js): the level's bestiary stood on the map's spawners, on the lane's rail, by the stage's extra (the
  // runner's foe cast, foes.js hostileCast); what it gives the hero (its stomp, its hit egg) laid over the hero's own
  // (`foeFrom`: the level's `from`, its bestiary's ids read by levels.js)
  const X = extra ? extra(sideMapEnds(L, foeFrom, { spawn: P.spawn, boss: stage.manifest.sidemap?.boss ?? null })) : null;
  // (a hit off a foe KNOCKS the hero back, a run and gun's: SIDE_KNOCK over the cast's touch)
  // A boss-only stage has no hostile cast to give the pilot a hit volume.
  // A missed-throw arena still needs one or every throw would count as a dodge.
  const recoveryPilot = L.zones.some(z => z.recovery)
    ? { body: { hittable: true, radius: .35, egg: { a: .35, c: stature / 2, cz: stature / 2 }, hpBar: 'none' } }
    : null;
  const XP = X?.pilot ? { ...X.pilot, rule: { ...(X.pilot.rule ?? {}), ...(X.pilot.rule?.stomp?.mercy > 0 ? { mercy: X.pilot.rule.stomp.mercy } : {}), stomp: { ...(X.pilot.rule?.stomp ?? {}), ...SIDE_KNOCK } } } : recoveryPilot;
  const hero1 = XP ? { ...hero0, ...XP, rule: { ...hero0.rule, ...(XP.rule ?? {}), ...(written ?? {}) }, body: { ...hero0.body, ...(XP.body ?? {}) } } : hero0;
  // THE CO-STAR (characters.costar, `costar`: { ref, name, variant? }): a second hero stood where the hero stands, playing
  // the feel's `variant` (its own rule and its own takes), both in the player's seat (`seat: 'player'`, each its rule kept
  // as its `pilotRule`): the page's pick (the flow's `pilot`, params.__picks.pilot) says who goes, the other leaves as the
  // level starts; no pick, the hero goes
  let costarE = null, costarFig = null;
  if (costar && heroRef) {
    const F = { ...(typeof G.feel === 'string' ? { pole: G.feel } : G.feel), ...(costar.variant ? { variant: costar.variant } : {}) };
    const ruleC = { ...feelRule(F), move: 'lane', lane: rule.lane, collideHeight: stature };
    const takesC = readFeel(F).takes ? takesOfCard(feelCard(F)) : null;
    const WC = playerWorld({ heroRef: costar.ref, ...(heroGaits ? { gaits: heroGaits } : {}), walk: false, fit: true, id: 'costar', title: name, controls, rule: ruleC, ...(takesC ? { takes: takesC } : {}) });
    const c0 = { ...WC.entities[0], transform: { pos: P.spawn, heading: Math.PI / 2 } };
    costarE = XP ? { ...c0, ...XP, id: 'costar', rule: { ...c0.rule, ...(XP.rule ?? {}), ...ruleC }, body: { ...c0.body, ...(XP.body ?? {}), figure: 'costar' } } : c0;
    costarE = { ...costarE, seat: 'player', pilotRule: costarE.rule, name: costar.name };
    costarFig = WC.figures;
  }
  const fullEs = [], fullFigs = {};
  for (const who of full && heroRef ? ['hero', ...(costar ? ['costar'] : [])] : []) {
    const hb = herobotOf(who);
    if (!hb || !FULL_POWER[hb]) continue;
    const id = `${who}-full`, H = HEROBOTS[hb], FP = FULL_POWER[hb], saber = H.variant === 'saber';
    const F = { ...(typeof G.feel === 'string' ? { pole: G.feel } : G.feel), ...(H.variant ? { variant: H.variant } : {}) };
    let ruleF = galaxyGearRule({ ...feelRule(F), move: 'lane', lane: rule.lane, collideHeight: stature }, [...FP.gear]);
    if (saber) ruleF = starSaberRule(ruleF, [...STAR_SABER_ORDER]);
    const takesF = { ...(readFeel(F).takes ? takesOfCard(feelCard(F)) : {}), ...(saber ? STAR_SABER_TAKES : {}) };
    const WF = playerWorld({ hero: herobotSpec(hb, { full: true }), ...(heroGaits ? { gaits: heroGaits } : {}), walk: false, id, title: name, controls, rule: ruleF, takes: takesF });
    const f0 = { ...WF.entities[0], transform: { pos: P.spawn, heading: Math.PI / 2 } };
    const fE = XP ? { ...f0, ...XP, id, rule: { ...f0.rule, ...(XP.rule ?? {}), ...ruleF }, body: { ...f0.body, ...(XP.body ?? {}), figure: id } } : f0;
    fullEs.push({ ...fE, seat: 'player', pilotRule: fE.rule, name: `${H.name} · Full Power` });
    const T = herobotGalaxy(hb, { full: true });
    for (const [k, f] of Object.entries(WF.figures ?? {})) fullFigs[k] = T ? { ...f, galaxy: T } : f;
  }
  const hero = costarE || fullEs.length ? { ...hero1, seat: 'player', pilotRule: hero1.rule } : hero1;
  // its bodies in their rail's light (game-bodies.js BODY_LIGHTS: the side scroller's cel); a rail with none, as they were
  const light = bodyLightOf({ feel: G.feel?.pole ?? (typeof G.feel === 'string' ? G.feel : null) });
  // (a cel body's key a zone: its lamps where it is lit by lamps, on the camera's zones the page reads; index.js
  // __toonKeyOf; the land's key where it has none)
  const lampsAt = light === 'cel' ? sideMapLamps(L, M.dress) : [];
  const lamped = lampsAt.length ? { ...P.camera, zones: P.camera.zones.map((z, i) => { const ls = lampsAt.filter((l) => l.zone === i).map((l) => l.at); return ls.length ? { ...z, lamps: ls } : z; }) } : P.camera;
  // (the foes' figures in the same light as the hero's: one register over every body on the map)
  const figures0 = { ...(W0.figures ?? {}), ...(costarFig ?? {}), ...fullFigs, ...(X?.figures ?? {}) };
  const figures = light ? Object.fromEntries(Object.entries(figures0).map(([k, f]) => [k, { ...f, light }])) : figures0;
  // the goal: the last zone's far side; the falls: the catch zone in limbo, a life each where the world keeps lives
  const last = L.zones.at(-1), reach = { kind: 'reach-exit', at: [0, r3(last.rect[1] - 2.5), r3(last.exit[1] + 1)], radius: 2.5, planar: false };
  // (a boss's fall in its place, where the cast stands one: boss-cast.js)
  const goals = X?.mechanics?.some((m) => m.kind === 'defeat-all') ? X.mechanics : [reach, ...(X?.mechanics ?? [])];
  // (a continue at none left where the game draws its screens: its GAME OVER is the HUD's, hud.js)
  // (a hero in ARMOR, Galaxy Gear's chest (gameworld/galaxy-gear.js): a hit takes that share of the ticks)
  const armor = hero.rule?.armor > 0 && hero.rule.armor < 1 ? hero.rule.armor : 1;
  const lives = G.mechanics?.lives ? [{ kind: 'lives', start: G.mechanics.lives, falls: [SIDE_FALL], energy: { ...SIDE_ENERGY, ...(armor < 1 ? { hit: r3(SIDE_ENERGY.hit * armor) } : {}), down: SIDE_DOWN.slice() }, ...(G.ui !== undefined ? { continues: true } : {}) }] : [];
  const ev = W0.events ?? {};
  const events = { ...ev, sources: [...(ev.sources ?? []), P.catch] };
  const grants = Object.fromEntries((G.campaign?.worlds ?? []).filter(w => w.ability).map(w => [w.reward, CAMPAIGN_ABILITIES[w.ability]]));
  const campaignPowers = Object.keys(grants).length ? { consumes: [{ slice: CAMPAIGN_REWARDS }], powers: { slice: CAMPAIGN_REWARDS, target: '$pilot', grants } } : {};
  const manifest = {
    ...manifest0, title: name,
    // (the world's pixel look, as every other level carries it: levels.js; scene/pixel-lens.js)
    ...(G.style?.pixel ? { pixel: G.style.pixel } : {}),
    figures, entities: [hero, ...(costarE ? [costarE] : []), ...fullEs, ...P.ladders, ...(X?.entities ?? []).map((e) => (e.team === 'foes' ? sideTouch(sideFoe(e, stature, L)) : e))], camera: lamped, events, colliders: P.colliders,
    ...(mechanics?.play || X?.play ? { play: mergePlay(mechanics?.play ?? null, X?.play ?? null) } : {}),
    // (a cel body's line round each of its parts, the bodies' alone, CEL_INK px wide on the side map's screen: 720 rows)
    ...(light === 'cel' && !manifest0.toon ? { toon: { ink: { only: 'bodies', color: CEL_INK.color, widthAbs: r3((CEL_INK.px * L.screen.height) / 720), lines: false } } } : {}),
    // (its crates break: the game's own degree where it says one, else `objects`, the action game's, crates.js)
    ...(L.crates?.length && !manifest0.destruction ? { destruction: mechanics?.destruction ?? 'objects' } : {}),
    game: { levelRef: ref, mechanics: [...goals, ...lives], fall: 'none', ...campaignPowers },
    // (its SOUND: the game's sheet and score where it writes them, sound-sheet.js and cue-sheet.js, as every level hears them)
    ...(audio ? { audio } : {}),
    // ITS HUD (hud.js), where the game's screens are the game UI runtime's (its `ui`): the 8-bit action platformer's
    // columns of ticks, the lives and the boss's energy, READY, the keys at first; in the game's look
    ...(G.ui !== undefined ? { manaHud: sideMapHudOf(G, stage, { lives: G.mechanics?.lives ?? 3, energy: G.mechanics?.lives ? SIDE_ENERGY.max : 0, boss: bossOf(X), ...(X?.minis?.length ? { minis: X.minis } : {}), intro: introOf(stage), keys: `${controls}${hero.rule?.crush ? ' · B  Galaxy Crush' : ''} · ${MENU_KEY}  menu`, continues: !!G.mechanics?.lives, ...(hero.rule?.crush ? { crush: Math.max(1, Math.round(hero.rule.crush.hits ?? 8)) } : {}) }) } : {}),
  };
  return { tool: 'create_sketch', args: { title: name, manifest }, laws: M.laws.map((l) => ({ ...l, id: `sidemap:${l.id}` })) };
}
