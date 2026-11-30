// FALLEN ANGEL'S CAMPAIGN (fallen-angel.js): the rail lays the Devil's Neon before its citadel, linked, the game started in
// the bar; the bar's opening binds on the building's places, its people stood along the taproom's walls, and turns the
// patrons into the brawl's first wave, the brawl begun as the scene ends, its foes woken where the scene left them
import { describe, it, expect } from 'vitest';
import { pitchStart } from './pitch-start.js';
import { runSteps, storyReport } from './runner.js';
import { readGameworld } from './world.js';
import { BAR_CAST, BAR_FORMS, BAR_FIGHT, BAR_TEACH, BAR_ROOM, barFoeId, barStory } from './fallen-angel.js';

const { world: W0, laid } = pitchStart({ rail: { from: 'fallen-angel', locked: true } }, { title: 'Fallen Angel' });
const W = { ...W0, id: 'fallen-angel' };

describe('Fallen Angel\'s campaign', () => {
  it('lays the bar before the citadel, linked, the game started in the bar; the creator\'s keys win', () => {
    expect(laid).toMatchObject({ by: 'action', levels: ['devils-neon', 'citadel'] });
    expect(W).toMatchObject({ start: 'devils-neon', links: [{ from: 'devils-neon', to: 'citadel' }], fights: { brawl: BAR_FIGHT } });
    // (the bar its own kit, the dive bar, era/style/dive-bar.js; its taproom sized for the brawl)
    expect(W.levels['devils-neon'].building).toEqual({ use: 'tavern', kit: 'dive-bar', rooms: { taproom: { ...BAR_ROOM } } });
    expect(W.levels['devils-neon'].goal.tasks).toEqual([{ fight: 'brawl', at: 'taproom', after: 'walk-in', teach: [...BAR_TEACH.teach], holding: 'fist' }]);
    expect(Object.keys(W.characters.cast)).toEqual(Object.keys(BAR_CAST));
    expect(() => readGameworld(W)).not.toThrow();
    const own = pitchStart({ story: [], foes: { fiend: { class: 'walker' } }, rail: { from: 'fallen-angel', locked: true } }).world;
    expect(own.story).toEqual([]);
    expect(own.foes.fiend).toEqual({ class: 'walker' });
    expect(JSON.stringify(pitchStart({ rail: { from: 'fallen-angel', locked: true } }, { title: 'Fallen Angel' }).world)).toBe(JSON.stringify(W0));
  });

  it('each changing patron becomes one of the brawl\'s first wave', () => {
    const first = Object.entries(BAR_FIGHT.waves[0]).flatMap(([eid, n]) => Array.from({ length: n }, (_, k) => barFoeId(eid, k + 1)));
    expect(Object.values(BAR_FORMS).sort()).toEqual(first.sort());
    const into = JSON.stringify(barStory()).match(/"into":"[^"]+"/g).map((s) => s.slice(8, -1));
    expect(into.sort()).toEqual(first.sort());
  });

  it('its opening binds in the taproom, its people stood along its walls', () => {
    const R = storyReport(W);
    expect(R.unplaced).toEqual([]);
    expect(R.bound).toEqual([{ id: 'walk-in', level: 'devils-neon', node: 'building', place: 'taproom' }]);
  });

  it('the bar\'s page: the scene, the patrons standing, the brawl begun as the scene ends with its first wave woken where it stands', () => {
    const S = runSteps(W, { ref: 'fa' }), M = S.find((s) => s.key === 'level-devils-neon-0').order.manifest;
    expect(M.play.scenes.map((s) => s.id)).toEqual(['walk-in']);
    const ids = M.entities.map((e) => e.id);
    for (const c of Object.keys(BAR_CAST)) expect(ids).toContain(c);
    for (const f of Object.values(BAR_FORMS)) expect(M.entities.find((e) => e.id === f)).toMatchObject({ dormant: true });
    const G = M.level.mechanics.find((m) => m.kind === 'wave-gauntlet'), [A] = G.arenas;
    expect(A.enter).toEqual({ on: 'scene-end:walk-in' });
    expect(A.waves[0].foes.every((f) => f.at === undefined)).toBe(true);
    expect(A.waves[1].foes.every((f) => Array.isArray(f.at))).toBe(true);
    // (the brawl teaches as it is fought: its lessons on the guide, the first waiting for the brawl under way, which its
    // arena says as it begins; the kick named as the fist names it)
    expect(M.guide).toMatchObject({ steps: [], strict: true, mana: true });
    expect(M.guide.lessons.map((l) => l.fact)).toEqual(['light', 'string', 'heavy', 'mH', 'switch', 'launch', 'air']);
    expect(M.guide.lessons[0].when).toEqual({ var: A.begun, gte: 1 });
    expect(M.guide.lessons[3].keys).toMatch(/Push kick$/);
    // (the citadel's first fight teaches what the bar did not)
    expect(W.levels.citadel.goal.tasks[0].teach).toEqual(['guns', 'dodge', 'lock']);
    // (the kick is the pilot's own: the scene names the page's pilot, whose kit holds the move it names)
    const pilot = M.entities[0], strike = JSON.stringify(M.play.scenes[0]).match(/"strike":\{[^}]*\}/)[0];
    expect(strike).toContain(`"who":"${pilot.id}"`);
    expect(pilot.rule.weapons.some((W) => W.moveset.moves.kick)).toBe(true);
    // (a dive smaller than a melee asks: every wave of the brawl stands in the taproom, those its layout had no ground
    // for come in by its doorways, tasks.js)
    for (const e of M.entities.filter((x) => /^foe-/.test(x.id) && /-t1f/.test(x.id))) {
      const [x, y] = e.transform.pos;
      expect(x > 0 && x < BAR_ROOM.w && y > 0 && y < BAR_ROOM.d, e.id).toBe(true);
    }
    // (the bartender behind the bar, at the back; the one who comes up behind him by the door)
    const at = (id) => M.entities.find((e) => e.id === id).transform.pos;
    expect(at('barkeep')[1]).toBeGreaterThan(at('creeper')[1]);
  }, 120_000);
});
