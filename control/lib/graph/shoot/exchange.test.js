import { it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { planExchange, directLevelScene } from './exchange.js';
import { readGameworld } from '../gameworld/world.js';
import { sceneProgram } from '../playscape/ui/scenes.js';
import { buildSceneRunner } from '../playscape/ui/scene-runner.js';
import { readCastEffect, lowerCastEffect } from '../playscape/ui/cast.js';
import { composeLive } from '../worlds/controllable/compose.js';
const W = JSON.parse(readFileSync(new URL('../../../scripts/spikes/jericho/world.json', import.meta.url)));
const lab = W.levels['engineering-lab'];
const raw = lab.scenes.find((s) => s.id === 'hold-up');
const spec = raw.beats.find((b) => b.exchange).exchange;
const live = directLevelScene(raw, W.seed);
it('keeps the authored scene hook and dialogue while compiling every game level', () => {
  const g = readGameworld(W);
  expect(g.scenes['engineering-lab'].at(-1)).toEqual(live);
  expect(JSON.stringify(lab)).not.toContain('field-cap');
  const recovery = live.beats.findIndex(b => b.do?.[0]?.glide?.clip === 'recover');
  expect(live.beats[recovery + 2].shot.on).toEqual(['krait']);
  expect(live.when.on).toBe('scene-end:terminal-3');
  expect(live.beats.filter((b) => b.line)).toHaveLength(7);
  expect(live.beats.some((b) => b.exchange)).toBe(false);
  expect(
    live.beats
      .flatMap((b) => b.do ?? [])
      .map((o) => o.pin)
      .filter(Boolean),
  ).toContainEqual({ who: 'keycard', target: 'krait', bone: 'handL' });
});
it('uses stable seeded coverage with a fixed crossing and a readable ownership change', () => {
  const p = planExchange(spec, 11);
  expect(p).toEqual(planExchange(spec, 11));
  expect(p.beats).not.toEqual(planExchange(spec, 12).beats);
  expect(p.cues.map((c) => c.id)).toEqual([
    'release',
    'anticipation',
    'commitment',
    'contact',
    'reversal',
    'separation',
    'reveal',
  ]);
  for (const treatment of ['suspense', 'espionage', 'impact']) {
    const q = planExchange({ ...spec, treatment }, 19);
    expect(q.cues[5].at - q.cues[2].at).toBeCloseTo(2.8, 3);
    expect(q.beats[0].for).toBeUndefined();
    expect(q.beats[1].do[1].glide.who).toBe(spec.prop);
    expect(q.beats.flatMap((b) => b.do ?? []).filter((op) => op.glide?.clip === 'rollForward')).toHaveLength(2);
  }
  expect(() => planExchange({ ...spec, cast: ['a', 'a'] })).toThrow(/distinct/);
  expect(() => planExchange({ ...spec, duration: 0 })).toThrow(/exchange/);
});
const E = composeLive();
function run(skip) {
  const scene = {
    id: 'test',
    when: { start: true },
    beats: [
      { do: [{ spawn: 'field-cap' }, { pin: { who: 'field-cap', target: 'krait', bone: 'head' } }] },
      ...planExchange({ ...spec, headgear: 'field-cap' }, 11).beats,
    ],
  };
  const program = sceneProgram({ scenes: [scene] });
  const R = buildSceneRunner(),
    state = R.create(program);
  const world = E.createWorld({
    entities: ['hero', 'krait', 'keycard', 'field-cap'].map((id, i) => ({
      id,
      rule: { type: 'static' },
      transform: {
        pos: [
          [102.7, 53.2, 0],
          [102.7, 49, 0],
          [102.7, 52.7, 0.02],
          [0, 0, 0],
        ][i],
        heading: 0,
      },
    })),
  });
  const ops = scene.beats.map((b) =>
    [b.do]
      .flat()
      .filter(Boolean)
      .map((o) => {
        const frag = { reactions: [] };
        lowerCastEffect(readCastEffect(Object.keys(o)[0], o, 'exchange'), 'cue', frag);
        return frag.reactions[0];
      }),
  );
  const byFire = new Map(program[0].beats.flatMap((b, i) => (b.kind === 'fire' ? [[b.event, ops[i]]] : [])));
  R.hear(state, ['scene:test']);
  let crossing = false;
  for (let tick = 0; tick < 700; tick++) {
    const result = R.step(state, 1 / 60, { skip: tick === skip });
    E.castOps(
      world,
      result.fire.flatMap((f) => byFire.get(f) ?? []),
    );
    E.castOps(world, result.ops);
    E.stepWorld(world, {}, 1 / 60, { ground: () => 0 });
    if (world.byId.hero.glide?.clip === 'rollForward' && world.byId.krait.glide?.clip === 'rollForward') crossing = true;
    if (result.ended.length) {
      expect(world.byId.keycard.pin).toEqual({ target: 'krait', bone: 'handL' });
      if (skip === null) expect(crossing).toBe(true);
      return ['hero', 'krait', 'field-cap'].map((id) => world.byId[id].transform.pos);
    }
  }
  throw Error('scene never finished');
}
it('lands the same actors, dropped accessory and card on normal play and skip', () => {
  const played = run(null);
  expect(played[0].slice(0, 2)).toEqual(spec.departure[0]);
  for (const tick of [2, 115, 198, 280]) expect(run(tick)).toEqual(played);
});

it('keeps the full lab exit and the lift doors intact on skip', () => {
  const scene = { ...live, when: { start: true } };
  const R = buildSceneRunner(),
    program = sceneProgram({ scenes: [scene] });
  const ids = ['hero', 'krait', 'keycard', 'lift-leaf-a', 'lift-leaf-b'];
  const effects = new Map(
    program[0].beats.flatMap((beat, i) => {
      if (beat.kind !== 'fire') return [];
      const ops = [scene.beats[i].do]
        .flat()
        .filter(Boolean)
        .flatMap((o) => {
          const key = Object.keys(o)[0];
          if (!['walk', 'glide', 'pin', 'spawn', 'vanish'].includes(key)) return [];
          const frag = { reactions: [] };
          lowerCastEffect(readCastEffect(key, o, 'lab'), 'cue', frag);
          return frag.reactions;
        });
      return [[beat.event, ops]];
    }),
  );
  function play(skip) {
    const state = R.create(program);
    const world = E.createWorld({
      entities: ids.map((id) => ({ id, rule: { type: 'static' }, transform: { pos: [96.7, 53.3, 0], heading: 0 } })),
    });
    R.hear(state, ['scene:hold-up']);
    for (let i = 0; i < 2400; i++) {
      const result = R.step(state, 1 / 60, { next: i % 12 === 0, skip: i === skip });
      E.castOps(
        world,
        result.fire.flatMap((f) => effects.get(f) ?? []),
      );
      E.castOps(world, result.ops);
      E.stepWorld(world, {}, 1 / 60, { ground: () => 0 });
      if (result.ended.length) {
        expect(world.byId.keycard.pin).toBeFalsy();
        expect(world.byId.keycard.gone).toBe(true);
        expect(world.byId.krait.gone).toBe(true);
        return ['hero', 'lift-leaf-a', 'lift-leaf-b'].map((id) => world.byId[id].transform.pos);
      }
    }
    throw Error('lab exit missing');
  }
  const final = play(null);
  expect(final[0].slice(0, 2)).toEqual(spec.departure[0]);
  for (const tick of [1, 300, 750, 925]) expect(play(tick)).toEqual(final);
});

it('keeps Krait’s combed-back blond hair in both cast grades', async () => {
  const { readScalp } = await import('../epidermis/dermal-hair.js');
  const { resolveHair } = await import('../polygonizer/humanoid-hair.js');
  const cast = JSON.parse(readFileSync(new URL('../../../scripts/spikes/jericho/cast.json', import.meta.url)));
  const krait = cast.garrison.commander.mint.spec;
  expect(krait.face).toMatchObject({ seed: 11, age: 39 });
  expect(krait.hair.length).toBeGreaterThan(1);
  const scalp = readScalp(krait.face.scalp);
  expect(scalp.length * scalp.front).toBeCloseTo(0.105);
  expect(scalp.cut?.shelf).toBeUndefined();
  expect(krait.headgear).toBeUndefined();
  expect(krait.gear).toEqual({});
  expect(resolveHair(krait.hair).style).toBe('slick-back');
  expect(krait.face.scalp.style).toBe(krait.hair.style);
  expect(readScalp(krait.face.scalp)).toMatchObject({ type: 'straight', fringe: false, tousle: 0, frizz: 0 });
  expect(krait.skin.hairColour).toBe(krait.palette.Hair);
});
