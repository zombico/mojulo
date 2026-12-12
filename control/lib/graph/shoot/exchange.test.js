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
const split = raw.beats.find((b) => b.exchange).exchange;
const { looseProp, ...spec } = split;
const live = directLevelScene(raw, W.seed);
it('keeps the authored scene hook and dialogue while compiling every game level', () => {
  const g = readGameworld(W);
  expect(g.scenes['engineering-lab'].at(-1)).toEqual(live);
  expect(JSON.stringify(lab)).not.toContain('field-cap');
  const handoff = live.beats.findIndex(b => b.do?.[0]?.spawn?.who === split.prop);
  expect(handoff).toBeGreaterThan(0);
  expect(live.beats.slice(handoff).some(b => b.line)).toBe(false);
  expect(live.beats.slice(0, handoff).some(b => b.line?.say.includes('walker bay'))).toBe(true);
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
    expect(q.beats[1].do[1].pin).toEqual({ who: spec.prop, target: spec.cast[0], bone: 'handR' });
    expect(q.beats[4].do[0].glide.who).toBe(spec.prop);
    expect(q.beats.flatMap((b) => b.do ?? []).filter((op) => op.glide?.clip === 'rollForward')).toHaveLength(2);
  }
  expect(() => planExchange({ ...spec, cast: ['a', 'a'] })).toThrow(/distinct/);
  expect(() => planExchange({ ...spec, duration: 0 })).toThrow(/exchange/);
});
it('stages the decision during the last step and takes the card at the landing', () => {
  for (const treatment of ['espionage', 'suspense', 'impact']) {
    const plan = planExchange({ ...spec, treatment }, 23);
    let at = 0;
    const actions = plan.beats.flatMap((b) => {
      at += b.wait || 0;
      return (b.do || []).map((op) => ({ at, ...op }));
    });
    const take = (clip) => actions.find((a) => a.glide?.clip === clip);
    const step = actions.find((a) => a.glide?.walk === 'paced');
    expect(step.glide).toMatchObject({ who: 'krait', seconds: 2.25 });
    expect(take('gather').at).toBeGreaterThan(step.at);
    expect(take('gather').at).toBeLessThan(step.at + step.glide.seconds);
    expect(take('reach').at).toBeCloseTo(step.at + step.glide.seconds);
    expect(take('rush').at).toBeCloseTo(take('gather').at + take('gather').glide.seconds);
    const grip = actions.find((a) => a.pin?.target === 'krait').at;
    for (const clip of ['reach', 'rush']) expect(take(clip).at + take(clip).glide.seconds).toBeCloseTo(grip);
    expect(take('snatch').at).toBe(grip);
    expect(grip).toBeCloseTo(plan.cues.find((c) => c.id === 'contact').at);
  }
  expect(() => planExchange({ ...spec, approach: 0 })).toThrow(/approach/);
});
it('keeps the two props on separate hands and frames the small card more tightly', () => {
  const card = lab.infiltration.things.find((t) => t.id === spec.prop);
  expect(card.detail).toBe('access-pass');
  expect(card.size).toEqual([0.086, 0.054, 0.006]);
  expect(card.size[0]).toBe(spec.propWidth);
  const pins = live.beats.flatMap((b) => b.do ?? []).map((op) => op.pin).filter((p) => p?.target === 'krait');
  expect(pins).toEqual([
    { who: 'krait-prop', target: 'krait', bone: 'handR' },
    { who: 'keycard', target: 'krait', bone: 'handL' },
  ]);
  const reveal = (width) => planExchange({ ...spec, propWidth: width }).beats.find((b) => b.shot?.frame === 'close' && b.shot.on[0] === spec.prop);
  expect(reveal(spec.propWidth).shot.far).toBeLessThan(reveal(undefined).shot.far);
  expect(reveal(0.04).shot.far).toBe(0.5);
  expect(() => reveal(-1)).toThrow(/propWidth/);
});
it('lets the two objects fall free before either actor claims one', () => {
  for (const treatment of ['espionage', 'suspense', 'impact']) {
    const p = planExchange({ ...split, treatment }, 11);
    expect(p.cues.map(c => c.id)).toEqual(['release','anticipation','commitment','contact','drop','reversal','choice','reveal','separation']);
    const ops = p.beats.flatMap(b => b.do ?? []);
    const drop = ops.findIndex(o => o.glide?.who === looseProp);
    const cross = ops.findIndex(o => o.glide?.clip === 'rollForward');
    const claim = ops.findIndex(o => o.pin?.who === looseProp && o.pin.target === 'hero');
    expect(drop).toBeGreaterThan(0);
    expect(cross).toBeGreaterThan(drop);
    expect(claim).toBeGreaterThan(cross);
    expect(ops.findIndex(o => o.pin?.target === 'krait')).toBeGreaterThan(claim);
  }
  expect(() => planExchange({ ...split, looseProp: split.prop })).toThrow(/looseProp/);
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
  const ids = ['hero', 'krait', 'krait-prop', 'keycard', 'lift-leaf-a', 'lift-leaf-b'];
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
    let loose = false, claimed = false;
    for (let i = 0; i < 2400; i++) {
      const result = R.step(state, 1 / 60, { next: i % 12 === 0, skip: i === skip });
      E.castOps(
        world,
        result.fire.flatMap((f) => effects.get(f) ?? []),
      );
      E.castOps(world, result.ops);
      E.stepWorld(world, {}, 1 / 60, { ground: () => 0 });
      const secondary = world.byId[looseProp];
      if (secondary.glide && !secondary.pin && !world.byId.keycard.pin) loose = true;
      if (secondary.pin?.target === 'hero' && world.byId.keycard.pin?.target === 'krait') claimed = true;
      if (result.ended.length) {
        if (skip === null) expect([loose, claimed]).toEqual([true, true]);
        expect(world.byId.keycard.pin).toBeFalsy();
        expect(world.byId.keycard.gone).toBe(true);
        expect(world.byId['krait-prop'].gone).toBe(true);
        expect(world.byId['krait-prop'].pin).toBeFalsy();
        expect(world.byId.krait.gone).toBe(true);
        return ['hero', 'lift-leaf-a', 'lift-leaf-b'].map((id) => world.byId[id].transform.pos);
      }
    }
    throw Error('lab exit missing');
  }
  const final = play(null);
  expect(final[0].slice(0, 2)).toEqual(spec.departure[0]);
  for (const tick of [1, 300, 750, 925, 1120, 1180, 1260, 1350]) expect(play(tick)).toEqual(final);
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
