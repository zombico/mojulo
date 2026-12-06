// The bots (gameworld/bots.js, bot-spec.js, foes/bot.js): the run and gun's foes as machines of one language. The
// concepts: a bot's face is shut metal with its eyes in the signal, one lens or two, never a person's window; its role
// colour is warm, never the heroes' blue; a gunner's cannon is FIXED (the suit's, no buster swap puts it away) while a
// hero's stays a buster; a drone is its groundforce card drawn in the side map's cel at its span, its eye the signal;
// the foe shelf stands a bot on two legs and a drone on wings, and refuses a skin it does not know.
import { describe, it, expect } from 'vitest';
import { BOTS, BOT_IDS, BOT_FACE_IDS, DRONES, DRONE_IDS, BOT_SIGNAL } from './bots.js';
import { botSpec, botHelm, botFaceFaults, droneUnit, machinePattern } from './bot-spec.js';
import { toySuit } from '../armor/toy.js';
import { unitFigure } from '../groundforce/index.js';
import { resolveFoe } from '../foes/resolve.js';
import { rgbToOklab, hexToRgb } from '../color-theorist/oklab.js';

// one bot per face, picked from the roster
const byFace = BOT_FACE_IDS.map((f) => BOT_IDS.find((id) => BOTS[id].face === f));

describe('the bots', () => {
  it('a bot\'s face is a shut metal helm, its eyes one lens or two in the signal', () => {
    for (const id of byFace) {
      const S = botHelm(id).signature;
      expect(S.window).toBeUndefined();
      expect(S.visor).toBe(BOTS[id].face === 'mono' ? 'mono' : 'lenses');
      expect(botFaceFaults(botSpec(id))).toEqual([]);
    }
    // (a helm with a window is refused: a person's face would show)
    const open = botSpec(byFace[0]), helm = open.adorn.with[0];
    expect(botFaceFaults({ ...open, adorn: { ...open.adorn, with: [{ ...helm, signature: { ...helm.signature, window: {} } }] } }).join(' ')).toMatch(/window/);
  });
  it('wears the livery: a warm role colour on its plates, its eyes lit in the signal', () => {
    const id = byFace[0], P = botSpec(id).palette, [, a, b] = rgbToOklab(hexToRgb(P.Armor));
    expect(P[BOT_SIGNAL]).toBe(BOTS[id].signal);
    // (warm: its hue on the red-yellow side, a > 0 or b > 0 and never the heroes' blue, b < 0 with a <= 0)
    expect(b > 0 || a > 0).toBe(true);
  });
  it('one bot\'s shape differs from another\'s beside its colour: its pieces, its bulk, its helm', () => {
    // (one bot per class, its colours taken off: what is left must still tell them apart)
    const ids = [...new Set(BOT_IDS.filter((id) => !BOTS[id].heavy).map((id) => BOTS[id].class))].map((c) => BOT_IDS.find((id) => BOTS[id].class === c && !BOTS[id].heavy));
    const shapeOf = (id) => { const S = botSpec(id), { visorGroup: _v, ...helm } = S.adorn.with[0].signature; return JSON.stringify({ language: S.adorn.language, dials: S.adorn.dials, helm }); };
    expect(new Set(ids.map(shapeOf)).size).toBe(ids.length);
    // (and the brief: a walker wears one, unless its shape says a skirt)
    expect(botSpec(ids.find((id) => BOTS[id].class === 'walker')).adorn.language.brief).toBeUndefined();
  });
  it('fights in its own pattern: its move\'s words over its class\'s, its gun\'s over its class\'s or its own', () => {
    const at = (cls) => BOT_IDS.find((id) => BOTS[id].class === cls && !BOTS[id].heavy);
    const stood = (id) => { const entry = { class: BOTS[id].class, skin: { bot: id } }; return machinePattern(entry, resolveFoe(entry)); };
    // (a walker that fires as it walks: a gun of its own, its move told to fire)
    const W = stood(at('walker'));
    expect(W.rule.foe).toMatchObject({ move: 'pace', fire: true }); expect(W.weapon.fireClass).toBe('sight'); expect(W.weapon.damage).toBeGreaterThan(0);
    // (a hopper's hop higher, its other words its class's)
    const H = stood(at('hopper')), base = resolveFoe({ class: 'hopper', skin: { bot: at('hopper') } }).entity.rule.foe.hop;
    expect(H.rule.foe.hop.height).toBeGreaterThan(base.height); expect(Object.keys(H.rule.foe.hop).sort()).toEqual(Object.keys({ ...base, ...BOTS[at('hopper')].pattern.foe.hop }).sort());
    // (a turret's burst over its class's gun)
    expect(stood(at('turret')).weapon).toMatchObject({ burst: 3 });
    // (no pattern for a body that is no machine)
    expect(machinePattern({ class: 'walker', skin: { species: 'frog' } }, resolveFoe({ class: 'walker' }))).toBeNull();
  });
  it('a gunner\'s cannon is fixed: the suit\'s own piece, not a buster', () => {
    const fixed = toySuit({ ornament: 1 }, {}, { gun: 'R' }).kit.map((k) => k.id), buster = toySuit({ ornament: 1 }, {}, { cannon: 'R' }).kit.map((k) => k.id);
    expect(fixed).toContain('gunR'); expect(fixed).not.toContain('busterR');
    expect(buster).toContain('busterR');
    expect(toySuit({ ornament: 1 }, {}, {}).kit.some((k) => /^(gun|buster)/.test(k.id))).toBe(false);
    const gunner = BOT_IDS.find((id) => BOTS[id].class === 'turret');
    expect(botSpec(gunner).adorn.language.gun).toBe('R');
  });
  it('a drone is its card in the cel at its span, its eye the signal', () => {
    const id = DRONE_IDS[0], U = droneUnit(id), F = unitFigure(U.kind, U);
    expect(F.toon).toBe(true);
    expect(F.groundforce).toMatchObject({ kind: DRONES[id].unit, cel: true, span: DRONES[id].span });
    const parts = F.parts.filter(Boolean);
    expect(parts.every((p) => typeof p.colS === 'string')).toBe(true);
    expect(parts.some((p) => p.sigM)).toBe(true);
    // (and the same card's own figure as it was, with no cel asked)
    expect(unitFigure(U.kind).toon).toBeUndefined();
  });
  it('the foe shelf stands a bot on two legs and a drone on wings, and refuses what it does not know', () => {
    const bot = BOT_IDS[0], drone = DRONE_IDS[0];
    expect(resolveFoe({ class: BOTS[bot].class, skin: { bot } }).measured).toMatchObject({ topology: 'person', support: 'two' });
    expect(resolveFoe({ class: DRONES[drone].class, skin: { drone } }).measured).toMatchObject({ topology: 'winged', wings: true });
    expect(() => resolveFoe({ class: 'walker', skin: { bot: 'nobody' } })).toThrow(/no bot 'nobody'/);
    expect(() => resolveFoe({ class: 'walker', skin: { bot, species: 'frog' } })).toThrow(/alone/);
    // (a drone does not walk a floor's charge: a charger asks legs)
    expect(() => resolveFoe({ class: 'charger', skin: { drone } })).toThrow(/does not fit/);
  });
});
