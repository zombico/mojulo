// FALLEN ANGEL'S CAMPAIGN (fallen-angel.js): the rail lays the Devil's Neon before its citadel, linked, the game started in
// the bar; the bar's opening binds on the building's places, its people stood along the taproom's walls, and turns the
// patrons into the brawl's first wave, the brawl begun as the scene ends, its foes woken where the scene left them
import { describe, it, expect } from 'vitest';
import { pitchStart } from './pitch-start.js';
import { runSteps, storyReport } from './runner.js';
import { readGameworld } from './world.js';
import { withScripts, scriptStage } from '../playscape/ui/scene-script.js';
import { heroCombat } from './levels.js';
import { cueSheet, levelScore } from './cue-sheet.js';
import { targetRimOf } from './foes.js';
import { resolveFoe } from '../foes/resolve.js';
import { CLOTHED_H } from '../egocube/plan.js';
import { MEADOWMARK_HERO } from './index.js';
import { BAR_FOES, BAR_CAMERA, BAR_OPENING, withBarOpening, BAR_CAST, LUCIEN, BAR_FORMS, BAR_FIGHT, BAR_TEACH, BAR_ROOM, barFoeId, barStory } from './fallen-angel.js';

const { world: W0, laid } = pitchStart({ rail: { from: 'fallen-angel', locked: true } }, { title: 'Fallen Angel' });
// (the opening held back for now, BAR_OPENING: the campaign as it ships, and the opening laid back on it as it will be)
const W1 = { ...W0, id: 'fallen-angel' }, W = withBarOpening(W1);

describe('Fallen Angel\'s campaign', () => {
  it('holds its opening back for now: the bar is the brawl from the first step, no patrons, no scene', () => {
    expect(BAR_OPENING).toBe(false);
    expect(W1.story).toBeUndefined();
    expect(W1.characters.cast).toBeUndefined();
    expect(W1.levels['devils-neon'].goal.tasks).toEqual([{ fight: 'brawl', at: 'taproom', teach: [...BAR_TEACH.teach], holding: 'fist' }]);
    // (its ceiling over any jump the hero has, and its camera further back and higher, looking down on the brawl)
    expect(BAR_ROOM.h).toBeGreaterThan(6);
    const S = runSteps(W1, { ref: 'fa' }), M = S.find((s) => s.key === 'level-devils-neon-0').order.manifest;
    expect(M.play?.scenes ?? []).toEqual([]);
    // (one fixed angle, high over the street door, looking down the room to the bar)
    expect(M.camera).toMatchObject({ rule: 'fixed', target: 'hero', stations: [{ at: BAR_CAMERA.fixed.at, focus: BAR_CAMERA.fixed.focus }], track: BAR_CAMERA.fixed.track });
    expect(() => readGameworld({ ...W1, levels: { ...W1.levels, 'devils-neon': { ...W1.levels['devils-neon'], camera: { fixed: { at: [0, 0, 1] } } } } })).toThrow(/camera.fixed is/);
    expect(() => readGameworld({ ...W1, levels: { ...W1.levels, 'devils-neon': { ...W1.levels['devils-neon'], camera: { zoom: 2 } } } })).toThrow(/camera.zoom is not a camera setting/);
    expect(M.entities.some((e) => e.dormant && /^foe-/.test(e.id) && /-t1f/.test(e.id) && M.level.mechanics.find((m) => m.kind === 'wave-gauntlet').arenas[0].waves[0].foes.some((f) => f.id === e.id && f.at === undefined))).toBe(false);
  }, 120_000);

  it('lays the bar before the citadel, linked, the game started in the bar; the creator\'s keys win', () => {
    expect(laid).toMatchObject({ by: 'action', levels: ['devils-neon', 'citadel'] });
    expect(W).toMatchObject({ start: 'devils-neon', links: [{ from: 'devils-neon', to: 'citadel' }], fights: { brawl: BAR_FIGHT } });
    // (the bar its own kit, the dive bar, era/style/dive-bar.js; its taproom sized for the brawl)
    expect(W.levels['devils-neon'].building).toEqual({ use: 'tavern', kit: 'dive-bar', rooms: { taproom: { ...BAR_ROOM } } });
    expect(W.levels['devils-neon'].goal.tasks).toEqual([{ fight: 'brawl', at: 'taproom', after: 'walk-in', teach: [...BAR_TEACH.teach], holding: 'fist' }]);
    expect(Object.keys(W.characters.cast)).toEqual(Object.keys(BAR_CAST));
    // (Lucien the rail's hero, the worked example's; the bar's people in a city bar's clothes; the game's people speaking
    // as subtitles over the room)
    expect(W.characters.hero.looks).toEqual(LUCIEN.looks);
    expect(W.characters.direction).toMatchObject(LUCIEN.direction);
    expect(W.ui.talk).toBe('line');
    expect(W.characters.cast.barkeep.looks.underlayer.style).toBe('office');
    expect(pitchStart({ characters: { hero: { looks: { body: { cast: 'female' } } } }, rail: { from: 'fallen-angel', locked: true } }).world.characters.hero.looks.body.cast).toBe('female');
    expect(() => readGameworld(W)).not.toThrow();
    const own = pitchStart({ story: [], foes: { fiend: { class: 'walker' } }, rail: { from: 'fallen-angel', locked: true } }).world;
    expect(own.story).toEqual([]);
    expect(own.foes.fiend).toEqual({ class: 'walker' });
    expect(JSON.stringify(pitchStart({ rail: { from: 'fallen-angel', locked: true } }, { title: 'Fallen Angel' }).world)).toBe(JSON.stringify(W0));
  });

  it('each changing patron becomes one of the brawl\'s first wave', () => {
    // (the bartender the brawl's own, a man who changes as he is struck down, never a patron the scene changes)
    const first = Object.entries(BAR_FIGHT.waves[0]).filter(([eid]) => eid !== 'barkeep').flatMap(([eid, n]) => Array.from({ length: n }, (_, k) => barFoeId(eid, k + 1)));
    expect(Object.values(BAR_FORMS).sort()).toEqual(first.sort());
    const into = JSON.stringify(barStory()).match(/"into":"[^"]+"/g).map((s) => s.slice(8, -1));
    expect(into.sort()).toEqual(first.sort());
  });

  it('its opening binds in the taproom, its people stood along its walls', () => {
    const R = storyReport(W);
    expect(R.unplaced).toEqual([]);
    expect(R.bound).toEqual([{ id: 'walk-in', level: 'devils-neon', node: 'building', place: 'taproom' }]);
    // (blocked as written, the director has no notes: each line said to whom it faces, a conversation apart, no take held)
    expect(R.notes).toBeUndefined();
  });

  it('the bar\'s page: the scene, the patrons standing, the brawl begun as the scene ends with its first wave woken where it stands', () => {
    const S = runSteps(W, { ref: 'fa' }), M = S.find((s) => s.key === 'level-devils-neon-0').order.manifest;
    expect(M.play.scenes.map((s) => s.id)).toEqual(['walk-in']);
    // (lowered as its page lowers it, on the page's places: the building's own, the bartender's way to the kitchen among them)
    expect(M.play.spots.map((s) => s.id)).toEqual(expect.arrayContaining(['taproom', 'taproom-back', 'kitchen']));
    expect(() => withScripts(M.play, scriptStage(M, M.play, [], M.entities[0].id))).not.toThrow();
    expect(M.play.talk).toBe('line');
    // (his lines named his own)
    expect(M.play.scenes[0].names).toMatchObject({ hero: 'Lucien', barkeep: 'Bartender' });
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
    expect(M.guide.lessons.every((l) => l.until.var === A.begun && l.until.gte === 2)).toBe(true);   // (let go with the brawl won)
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

describe('Fallen Angel\'s hero in a fight', () => {
  // (offense first: he runs his fights with the blade low, and his blades never lock with a foe's, combat-melee.js
  // `clash`: a swing that meets a swing lands. Another game's hero clashes as it did)
  it('runs and never clashes; a game of another feel, as it was', () => {
    expect(heroCombat(readGameworld(W))).toEqual({ run: true, clash: false, solid: true });
    expect(heroCombat({ feel: 'ebon-spirits' })).toEqual({});
  });
});

describe('Fallen Angel\'s foes', () => {
  // (the patrons' true forms are monsters on two legs, each a kin held below the door, never a person's body; none is
  // lit by a rim as the hero targets it, the target read off its health bar; and none stuffs his swing with a charge,
  // the counter whose takedown took the camera)
  it('are kin below the door, about a man\'s height, never counter his swing, and carry no target rim; another game\'s keep theirs', () => {
    const G = readGameworld(W);
    for (const id of Object.keys(BAR_FOES).filter((x) => x !== 'barkeep')) {
      const { becomes: _b, ...e } = JSON.parse(JSON.stringify(G.foes[id])), r = resolveFoe(e);
      // (below the door, and below the clothed line: bare, a monster's body and no folk's clothes)
      expect(G.foes[id].skin.facets.humanity, id).toBeLessThan(CLOTHED_H); expect(r.stature, id).toBeLessThan(2.3);
    }
    expect(targetRimOf(G)).toBeNull();
    const S = runSteps(W, { ref: 'fa' }), M = S.find((s) => s.key === 'level-devils-neon-0').order.manifest;
    // (each lumbers on its own hulking walk: minted into it, played over the library's)
    // (solid, the hero and every foe: he runs into them and stops, never through; core.js stepBodyCollisions)
    const hero = M.entities.find((e) => e.id === 'hero');
    expect(hero.body.collide).toEqual({ a: hero.rule.collideRadius, c: hero.rule.collideHeight / 2, cz: hero.rule.collideHeight / 2 });
    for (const e of M.entities.filter((x) => x.team === 'foes')) expect(e.body.collide && e.body.collide.a, e.id).toBeLessThan(e.body.egg.a);
    // (the bartender a man until struck down; what he becomes, a bear-kin, the brawl's own)
    expect(G.foes.barkeep).toMatchObject({ skin: { people: 'human' }, becomes: 'butcher' });
    expect(G.foes.butcher.skin.people).toBe('ursine');
    for (const id of Object.keys(BAR_FOES).filter((x) => x !== 'barkeep')) {
      expect(G.foes[id].skin.walk, id).toBe('hulking');
      expect(S.find((s) => s.key === `foes-${id}`).order.spec.motion.walk.lurch, id).toBeGreaterThan(0);
      expect(M.figures[`foe-${id}`].clips, id).toMatchObject({ walk: 'walk', forward: 'walk' });
    }
    const foes = M.entities.filter((e) => e.team === 'foes' && e.rule?.mind);
    expect(foes.length).toBeGreaterThan(0);
    for (const e of foes) expect(e.rule.mind.tune?.tackleGuard, e.id).toBe(false);
    expect(targetRimOf(readGameworld(MEADOWMARK_HERO))).toEqual(expect.any(Array));
  });
});

describe('Fallen Angel\'s sound', () => {
  it('the bar is scored: its shady club night under it, its brawl\'s fight coming in with the tension, realistic sounds in a room', () => {
    const S = cueSheet(W1);
    expect(S.requests.some((r) => r.id === 'fight:devils-neon')).toBe(true);
    const score = levelScore(W1, 'devils-neon');
    expect(score.soundtrack.score).toMatchObject({ mood: 'shady', style: 'club' });
    expect(score.combat).toBeTruthy();
    const G = readGameworld(W1);
    expect(G.music.direction).toMatchObject({ sfx: 'realistic', space: 'interior' });
  });
});
