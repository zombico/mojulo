// A fight's lessons on the guide (gameworld/combat-lessons.js): taught in the fight, so a foe come close never puts them
// away; each kept up until the hero does it, read off its own state (a press the moveset took, its beat; the string's
// count; a press taken in the air; the sidearm's rounds; a dodge; the weapon changed; the lock held); the first waiting
// for its fight under way (its arena's `begun`). Run against a stub page: the script's own clock and frames.
import { describe, expect, it } from 'vitest';
import { guideScript, FIGHT_FACTS } from './guide.js';
import { combatLessons, COMBAT_FACTS, TEACH_WORDS } from '../../gameworld/combat-lessons.js';

function page(guide) {
  const el = () => ({ className: '', innerHTML: '', textContent: '', style: {}, appendChild() {} });
  let now = 0, frame = null, seq = 0;
  const P = { id: 'p', pilotable: true, team: 'hero', transform: { pos: [0, 0, 0], heading: 0 }, rule: { type: 'platform' }, grounded: true, weapon: { shots: 0 }, weaponIdx: 0 };
  const F = { id: 'f', team: 'foes', transform: { pos: [1.5, 0, 0], heading: 0 } };
  const W = { pilotId: 'p', byId: { p: P, f: F }, entities: [P, F], lock: null };
  const win = { __mojCtrl: { world: W }, __mojBus: { state: { vars: { 'task-1-begun': 0 } } } };
  const doc = { createElement: el, head: { appendChild() {} }, body: el() };
  const queue = [];
  new Function('window', 'document', 'performance', 'requestAnimationFrame', '__inputQueue', guideScript(guide))(win, doc, { now: () => now }, (f) => { frame = f; }, queue);
  const step = (dt = 0.05, n = 1) => { for (let i = 0; i < n; i++) { now += dt * 1000; const f = frame; frame = null; f(); } };
  // (a press the moveset took: its beat, as combat-melee.js says it)
  const press = (beat, verdict = 'taken') => { P.mvPress = { seq: ++seq, beat, verdict, t: now / 1000 }; step(0.05, 30); };
  return { P, W, win, step, press, queue, at: () => win.__mojGuide.lesson(), showing: () => win.__mojGuide.showing() };
}

describe('a fight\'s lessons', () => {
  const lessons = combatLessons(['light', 'string', 'heavy', 'launch', 'air', 'special-heavy', 'guns', 'dodge', 'switch', 'lock'], { when: { var: 'task-1-begun', gte: 1 } });
  const guide = { steps: [], lessons, strict: true, done: '' };

  it('the guide reads every fact the lessons teach', () => {
    for (const f of COMBAT_FACTS) expect(FIGHT_FACTS.has(f), f).toBe(true);
    expect(TEACH_WORDS.length).toBe(Object.keys(lessons).length + 2);
  });

  it('wait for the fight under way, then each is kept up in the fight until the hero does it', () => {
    const G = page(guide);
    G.press('L');
    expect(G.at()).toBe(0);
    expect(G.showing()).not.toBe('keys');                 // (the fight not begun: nothing of it shown, a press not counted)
    G.win.__mojBus.state.vars['task-1-begun'] = 1;
    G.step(0.05, 30);
    expect(G.showing()).toBe('keys');                     // (a foe a step away: the lesson stays up all the same)
    G.press('H', 'dropped');
    expect(G.at()).toBe(0);
    G.press('L');
    expect(G.at()).toBe(1);
    G.P.mvHit = 2; G.press('L');
    expect(G.at()).toBe(1);                               // (two in the string: not yet)
    G.P.mvHit = 3; G.press('L');
    expect(G.at()).toBe(2);
    G.press('H'); expect(G.at()).toBe(3);
    G.press('bH'); expect(G.at()).toBe(4);
    G.press('L'); expect(G.at()).toBe(4);                 // (on the ground: not the air)
    G.P.grounded = false; G.press('L'); G.P.grounded = true;
    expect(G.at()).toBe(5);
    G.press('mH'); expect(G.at()).toBe(6);
    G.P.weapon.shots = 4; G.step(0.05, 30); expect(G.at()).toBe(7);
    G.P.dodgeCount = 1; G.step(0.05, 30); expect(G.at()).toBe(8);
    G.P.weaponIdx = 1; G.step(0.05, 30); expect(G.at()).toBe(9);
    G.W.lock = { pilot: 'p', target: 'f' }; G.step(0.05, 30);
    expect(G.showing()).not.toBe('keys');
    // (each done said on the level's bus)
    expect(G.queue.map((e) => e.type)).toEqual(lessons.map((l) => `lesson:${l.fact}`));
  });

  it('let go with the fight won: a lesson left untaught has nothing to be done on', () => {
    const L = combatLessons(['light', 'string', 'heavy'], { when: { var: 'task-1-begun', gte: 1 }, until: { var: 'task-1-begun', gte: 2 } });
    expect(L.every((l) => l.until.gte === 2)).toBe(true);
    const G = page({ steps: [], lessons: L, strict: true, done: '' });
    G.win.__mojBus.state.vars['task-1-begun'] = 1;
    G.step(0.05, 30);
    G.press('L'); expect(G.at()).toBe(1);
    G.win.__mojBus.state.vars['task-1-begun'] = 2;
    G.step(0.05, 2);
    expect(G.showing()).not.toBe('keys');
    // (only the lesson done is said on the bus: those let go were not)
    expect(G.queue.map((e) => e.type)).toEqual(['lesson:light']);
    expect(guideScript(guide)).not.toContain('let go on its');
  });

  it('a guide with no fight lesson is as it was: its lessons still give way to a fight', () => {
    const walk = guideScript({ steps: [], lessons: [{ keys: 'W A S D  move', fact: 'move' }], done: '' });
    expect(walk).toContain('the lessons give way to a fight');
    expect(walk).not.toContain('fightDone');
    expect(guideScript(guide)).not.toContain('the lessons give way to a fight');
  });
});
