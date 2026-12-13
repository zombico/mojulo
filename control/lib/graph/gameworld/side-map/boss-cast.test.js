// The side map's boss (side-map/boss-cast.js, a chain's `boss`). The concepts: a chain names its boss only in a last room
// that teaches the boss, and a world only one of the roster; the boss stands in that room, in from its far wall on its
// floor, facing the way in, on the lane's rail, at its tier's height, in the hero's cel light; its fall is the level's end
// in place of the far side's reach; no figure, no boss (the level as it was); the run mints it through the hero door, in
// the hue its level's map holds back for its boss.
import { describe, it, expect } from 'vitest';
import { sideMapBossCast } from './boss-cast.js';
import { bossPlace, BOSS_BACK, FACING_IN } from './cast.js';
import { readSideMap } from './zones.js';
import { sideMapOf } from './scene.js';
import { BOSSES } from '../bosses.js';
import { bossFaceFaults, bossSpec } from '../boss-spec.js';
import { workbotHeight } from '../../workbots/index.js';
import { platformerGame } from '../platformer-game.js';
import { gameStages, stageLevelOrder } from '../levels.js';
import { readGameworld } from '../world.js';
import { runSteps } from '../runner.js';
import { MEADOWMARK_HERO } from '../index.js';

const galaxy = () => readGameworld({ id: 'gb', name: 'Galaxy Boy', ...platformerGame({ pole: 'galaxy-boy' }).words });

describe('the side map\'s boss', () => {
  it('a chain names its boss in a last room that teaches it; a world, one of the roster', () => {
    const zones = [{ run: 'across', screens: 2, beat: 'rest' }, { room: [1, 1], teach: 'boss' }];
    expect(readSideMap({ zones, boss: 'crucible' }).boss).toBe('crucible');
    expect(() => readSideMap({ zones: zones.slice(0, 1), boss: 'crucible' })).toThrow(/last zone, a room/);
    const W = { id: 'gb', ...platformerGame({ pole: 'galaxy-boy' }).words };
    expect(() => readGameworld({ ...W, levels: { first: { ...W.levels.first, sidemap: { ...W.levels.first.sidemap, boss: 'nobody' } } } })).toThrow(/a boss of the roster/);
  });
  it('carries opt-in recovery through the map and cast, without changing the stock boss', () => {
    const base = { id: 'relay', ...platformerGame({ pole: 'galaxy-boy' }).words };
    const recovery = { on: 'missed-throw', seconds: 2.6, bonus: 28 };
    const room = { room: [1, 1], teach: 'boss' };
    const make = (extra) => ({ boss: 'bulwark', zones: [{ run: 'across', screens: 1 }, { ...room, ...extra }] });
    const lower = (map, id) => {
      const w = { ...base, levels: { first: { sidemap: map } } };
      const G = readGameworld(w), [stage] = gameStages(G);
      const extras = (ends) => sideMapBossCast(G, ends);
      return stageLevelOrder(G, stage, { ref: 'lvl', heroRef: 'hero-ref', extra: extras }).args.manifest.entities.find(e => e.id === id);
    };
    expect(lower(make({}), 'hero').body.hittable).toBeUndefined();
    expect(lower(make({ recovery }), 'hero').body.hittable).toBe(true);
    expect(lower(make({}), 'boss-bulwark').rule.foe.rock.conduit).toBeUndefined();
    expect(lower(make({ recovery }), 'boss-bulwark').rule.foe.rock.conduit).toEqual({ seconds: 2.6, bonus: 28 });
    expect(lower({ zones: [{ run: 'across', screens: 1 }, { room: [1, 1], mini: 'bulwark', recovery }, { run: 'across', screens: 1 }] }, 'mini-bulwark').rule.foe.rock.conduit.bonus).toBe(28);
    expect(() => readSideMap({ ...make({ recovery }), boss: 'drake' })).toThrow(/single rock throw/);
    expect(() => readSideMap(make({ recovery: { ...recovery, seconds: 0 } }))).toThrow(/0.75/);
    expect(() => readSideMap({ zones: [{ run: 'across', screens: 1, recovery }] })).toThrow(/boss or mini-boss room/);
    expect(() => readSideMap({ zones: [room, { ...room, recovery }] })).toThrow(/single rock throw/);
  });
  it('stood in its room, on the rail at its tier, in the hero\'s light; its fall the level\'s end', () => {
    const G = galaxy(), [stage] = gameStages(G), id = G.levels.first.sidemap.boss, B = BOSSES[id];
    const { layout } = sideMapOf({ ...stage.manifest, feel: G.feel, stature: 1.67 }), place = bossPlace(layout, id), Z = layout.zones.at(-1);
    expect(place.at[1]).toBeCloseTo(Z.rect[1] - BOSS_BACK, 3);
    expect(place.heading).toBe(FACING_IN);
    const extra = (ends) => sideMapBossCast(G, ends, { refs: { [id]: 'gb-foe-boss' } });
    const m = stageLevelOrder(G, stage, { heroRef: 'hero-ref', heroStature: 1.67, ref: 'lvl', extra }).args.manifest;
    const boss = m.entities.find((e) => e.id === `boss-${id}`);
    expect(boss.transform.pos).toEqual(place.at);
    expect(boss.rule.rail.join).toEqual(place.at);
    expect(boss.rule.collideHeight).toBeCloseTo(1.67 * B.tier, 2);
    // (its figure the hero door's by its ref, or a worker bot's its card's rig; in the hero's light either way)
    expect(m.figures[boss.body.figure]).toMatchObject({ ...(B.workbot ? { workbot: { card: B.workbot } } : { heroRef: 'gb-foe-boss' }), light: 'cel' });
    expect(m.game.mechanics.find((x) => x.kind === 'defeat-all')).toMatchObject({ who: `boss-${id}*`, count: 1, bar: { of: `boss-${id}`, hp: boss.body.hp, label: B.name } });
    // (its health the HUD's, never a bar over its head)
    expect(boss.body.hpBar).toBe('none');
    expect(m.game.mechanics.some((x) => x.kind === 'reach-exit')).toBe(false);
    // (no figure, no boss: the far side's reach, as it was; a worker bot needs none, its card its figure)
    const bare = stageLevelOrder(G, stage, { heroRef: 'hero-ref', heroStature: 1.67, ref: 'lvl', extra: (ends) => sideMapBossCast(G, ends, { refs: {} }) }).args.manifest;
    expect(bare.game.mechanics.some((x) => x.kind === 'reach-exit')).toBe(!B.workbot);
  });
  it('the run mints it through the hero door, in its own face', () => {
    // (a world with a character book: the hero's, its levels the side scroller's)
    const W0 = { ...MEADOWMARK_HERO }; for (const k of ['links', 'start', 'hub', 'levels', 'review']) delete W0[k];
    const words = platformerGame({ pole: 'galaxy-boy' }).words;
    // (a worker bot, level 0's Bulwark, is its card's rig: nothing minted for it)
    expect(runSteps({ ...W0, ...words }, { ref: 'gb', lookup: { stature: 1.67 } }).some((x) => x.key.startsWith('foe-bulwark'))).toBe(false);
    // (a boss of the hero's family, Crucible, on the same map: minted through the hero door)
    const crucible = { ...words, levels: { first: { ...words.levels.first, sidemap: { ...words.levels.first.sidemap, boss: 'crucible' } } } };
    const S = runSteps({ ...W0, ...crucible }, { ref: 'gb', lookup: { stature: 1.67 } });
    const step = S.find((x) => x.key === 'foe-crucible');
    expect(step).toBeDefined();
    expect(step.order.mint).toMatchObject({ kind: 'layered', via: 'hero' });
    expect(step.order.spec.adorn.with[0].signature.window).toBeUndefined();
    // (its identity the hue its level's map holds back for its boss: the room's mark and the boss in one colour)
    const G = readGameworld({ id: 'gb', name: 'Galaxy Boy', ...crucible }), [stage] = gameStages(G), { dress } = sideMapOf({ ...stage.manifest, feel: G.feel });
    expect(step.order.spec.palette.Pec).toBe(dress.palette.boss);
    expect(bossFaceFaults(step.order.spec)).toEqual([]);
  });
  it('level 0\'s MINI BOSS is a GIANT WORKER BOT (a workbot card, not the hero\'s family), gives nothing, a short fight: one shot low across the room', () => {
    const G = galaxy(), [stage] = gameStages(G), B = BOSSES.bulwark;
    expect(G.levels.first.sidemap.zones.some((z) => z.mini === 'bulwark')).toBe(true);
    expect(B.tier).toBeGreaterThanOrEqual(2);
    expect(B.weapon).toBeNull();
    const extra = (ends) => sideMapBossCast(G, ends, { refs: { bulwark: 'gb-foe-bulwark' }, stature: 1.67 });
    const m = stageLevelOrder(G, stage, { heroRef: 'hero-ref', heroStature: 1.67, ref: 'lvl', extra }).args.manifest;
    const boss = m.entities.find((e) => e.id === 'mini-bulwark');
    // (its body its card's rig at the tier's height: nothing minted, the hero door refuses it)
    expect(m.figures[boss.body.figure].workbot).toEqual({ card: B.workbot });
    expect(boss.body.scale * workbotHeight({ card: B.workbot })).toBeCloseTo(1.67 * B.tier, 2);
    expect(() => bossSpec('bulwark')).toThrow(/worker bot/);
    // (it ROLLS its room on its treads: from where it stands toward the way in, turning at the near side, firing ahead
    // of it, its touch a blow; it never reaches the doorway; its exhausts steam)
    const L0 = sideMapOf({ ...stage.manifest, feel: G.feel, stature: 1.67 }).layout, place = bossPlace(L0, 'bulwark', L0.zones.find((Z) => Z.mini === 'bulwark'));
    expect(boss.rule.foe).toMatchObject({ move: 'pace', fire: true, touch: B.roll.touch });
    const [far, near] = boss.rule.foe.ends;
    expect(far[1]).toBeGreaterThan(near[1]);
    expect(near[1]).toBeGreaterThan(place.span[0]);
    expect(boss.rule.speed).toBe(B.roll.speed);
    expect(boss.body.steam.vents.length).toBeGreaterThan(0);
    // (and every few seconds a rock off the floor, thrown in an arc)
    expect(boss.rule.foe.rock).toMatchObject({ every: B.roll.rock.every, angle: B.roll.rock.angle });
    expect(boss.rule.collideHeight).toBeCloseTo(1.67 * B.tier, 2);
    expect(boss.body.hp).toBe(B.hp);
    // (its round low across the room, under the hero's head, so a jump clears it; and it travels)
    expect(boss.weapon).toMatchObject({ fireClass: 'lob', lobAngle: 0, foeRound: true, cooldown: B.shot.cooldown });
    expect(boss.weapon.eye).toBeLessThan(1.67 * 0.8);
    // (a robot: it comes apart as it falls)
    expect(boss.body.vanish).toMatchObject({ die: 'dismantle', sever: 'all' });
  });
  it('level 0 ENDS on the DRAKE: Bulwark a mini boss whose fall opens its gate, the Drake the last room\'s; the intro only its start', () => {
    const G = galaxy(), [stage] = gameStages(G), M = G.levels.first.sidemap, D = BOSSES.drake;
    expect(M.boss).toBe('drake'); expect(M.start).toBe('Mission Start');
    const extra = (ends) => sideMapBossCast(G, ends, { refs: {}, stature: 1.67 });
    const m = stageLevelOrder(G, stage, { heroRef: 'hero-ref', heroStature: 1.67, ref: 'lvl', extra }).args.manifest;
    const L = sideMapOf({ ...stage.manifest, feel: G.feel, stature: 1.67 }).layout, room = L.zones.find((Z) => Z.mini === 'bulwark');
    const mini = m.entities.find((e) => e.id === 'mini-bulwark'), boss = m.entities.find((e) => e.id === 'boss-drake');
    // (each in its own room: the mini boss's before the last, the Drake's the last; the Drake taller, its fall the end)
    expect(mini.transform.pos[1]).toBeGreaterThan(room.rect[0]); expect(mini.transform.pos[1]).toBeLessThan(room.rect[1]);
    expect(boss.transform.pos[1]).toBeGreaterThan(L.zones.at(-1).rect[0]);
    expect(boss.rule.collideHeight).toBeGreaterThan(mini.rule.collideHeight);
    expect(m.game.mechanics.filter((x) => x.kind === 'defeat-all').map((x) => x.who)).toEqual(['boss-drake*']);
    // (its breath a fire volley off its rock throw: aimed, apart, wound up by its lift; no gun)
    expect(boss.weapon ?? null).toBeNull();
    expect(boss.rule.foe.rock).toMatchObject({ fire: true, count: D.roll.rock.count, gap: D.roll.rock.gap });
    // (the HUD: Mission Start, no boss words; the mini boss its bar while it stands)
    const F = m.manaHud.feed.sidemap;
    expect(F.intro).toMatchObject({ name: 'Mission Start' }); expect(F.intro.world).toBeFalsy();
    expect(F.minis).toEqual([{ id: 'mini-bulwark', name: BOSSES.bulwark.name, hp: BOSSES.bulwark.hp }]);
    expect(F.boss).toMatchObject({ name: D.name, hp: D.hp });
  });
});
