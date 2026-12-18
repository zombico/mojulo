import { it, expect } from 'vitest';
import { studioReadout } from './studio-readout.js';

const current = { ref: 'book', mode: 'autonomous', made: { game: 'game' },
  compile: { ready: true, make: 0, waiting: 0 } };

it('keeps the human question distinct from readiness and retains review identifiers', () => {
  const producer = { step: 'lock', ask: 'Keep the design?' };
  expect(studioReadout({ producer })).toMatchObject({ stored: false, producer, stage: 'book' });
  const view = studioReadout({ ...current, mode: 'gated', producer, next: [{ step: 'review', parts: ['world'] }] });
  expect(view).toMatchObject({ mode: 'gated', producer, review: ['world'], machine: { ready: true } });
});

it('distinguishes stored output from the current game on resume', () => {
  expect(studioReadout(current)).toMatchObject({ stage: 'play', gameRef: 'game' });
  for (const change of [{ make: 1 }, { waiting: 1 }, { held: { hero: 'edited' } }, { ready: false, blockers: [{ says: 'missing' }] }]) {
    const view = studioReadout({ ...current, compile: { ...current.compile, ...change } });
    expect(view.previousGameRef).toBe('game');
    expect(view.gameRef).toBeUndefined();
    expect(view.stage).toBe('build');
  }
  expect(studioReadout({ ...current, next: [{ step: 'run', pending: 2 }] })).toMatchObject({ pending: 2, stage: 'build' });
});

it('keeps a missing handoff or missing guide visible after compilation', () => {
  for (const delivery of [{ bound: false }, { bound: true, guided: false }]) {
    const view = studioReadout({ ...current, compile: { ...current.compile, delivery } });
    expect(view).toMatchObject({ delivery, stage: 'delivery' });
  }
});

it('keeps context for a new session and avoids repeating the brief on a run', () => {
  const world = { brief: { text: 'Deliver before dusk' } };
  expect(studioReadout(current, world).brief).toBe(world.brief.text);
  expect(studioReadout(current, world, { ran: true }).brief).toBeUndefined();
  const workshop = { step: 'workshop', why: 'page limit' };
  expect(studioReadout({ ...current, next: [workshop] }).workshop).toEqual(workshop);
});

it('offers a credit replay without replacing review or claiming a partial build is playable', () => {
  const delivery = { bound: true, guided: true, checkCredit: true };
  const full = { ref: 'post', next: [{ step: 'review', parts: ['level'] }] };
  const view = compile => studioReadout({ ...full, compile: { delivery, ...compile } });
  expect(view({ make: 1 })).toMatchObject({ stage: 'build', review: ['level'],
    suggestion: { id: 'create-level', stage: 'consequence' } });
  for (const change of [{ held: { level: 'edited' } }, { blockers: [{ says: 'missing' }] },
    { delivery: { bound: true, guided: true } }]) {
    expect(view(change).suggestion).toBeUndefined();
  }
});
