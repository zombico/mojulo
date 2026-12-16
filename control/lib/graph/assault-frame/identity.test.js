import { describe, it } from 'vitest';
import assert from 'node:assert/strict';
import { frameBody } from './body.js';
import { buildFrameKernel } from './kernel.js';
import { FRAME_PROFILES, unitLivery } from './identity.js';
import { styleMechLevel, reviewMechLevel } from './roster.js';
import { sceneThings } from '../gameworld/radar.js';

const level = {
  airspace: { frame: { build: 'vanguard' } },
  goal: { operation: {
    allies: [{ id: 'mentor', name: 'Mentor', build: 'vanguard' }],
    groups: [{ id: 'scout', kind: 'gnat', at: [0, 0.2] }, { id: 'hunter', kind: 'frame', at: [0.4, 0.7] }],
    tasks: [{ down: true }],
  } },
};

describe('mech identity', () => {
  it('keeps the rig and equipment while changing the silhouette in the page kernel', () => {
    const k = buildFrameKernel(), build = 'vanguard', stock = frameBody(build);
    for (const profile of Object.keys(FRAME_PROFILES)) {
      const body = frameBody(build, { profile });
      for (const key of ['mounts', 'bones', 'thrusters', 'rig']) assert.deepEqual(body[key], stock[key]);
      assert.equal(k.frameFigure({ build, profile, palette: 'signal' }, {}).frame.profile, profile);
    }
    assert.ok(frameBody(build, { profile: 'bulwark' }).footprint.W > frameBody(build, { profile: 'pursuit' }).footprint.W);
  });
  it('supports inheritance and repaints without changing the operation', () => {
    const a = styleMechLevel(level, { player: { profile: 'command' }, groups: { scout: { livery: 'cobalt' } } });
    const b = styleMechLevel(a, { player: { palette: 'cobalt' } });
    assert.deepEqual(b.airspace.frame, { build: 'vanguard', profile: 'command', palette: 'cobalt' });
    assert.equal(a.airspace.frame.palette, undefined);
    assert.equal(level.goal.operation.groups[0].livery, undefined);
    assert.deepEqual(b.goal.operation.tasks, level.goal.operation.tasks);
    assert.ok(reviewMechLevel(b).some(w => w.includes('scout')));
    assert.equal(unitLivery('cobalt').sensor, '#ffb52d');
  });
  it('carries an ally finish and camera direction without changing the original roster', () => {
    const b = styleMechLevel(level, { player: { direction: 'cinematic' }, allies: { mentor: { wear: 'battered' } } });
    assert.equal(b.goal.operation.allies[0].wear, 'battered');
    assert.equal(b.airspace.frame.direction, 'cinematic');
    assert.equal(level.goal.operation.allies[0].wear, undefined);
    assert.throws(() => styleMechLevel(level, { allies: { mentor: { wear: 'invalid' } } }));
    assert.throws(() => styleMechLevel(level, { player: { direction: 'invalid' } }));
  });
  it('rejects unknown IDs, wrong channels and changes to gameplay', () => {
    for (const cast of [{ player: { profile: 'constructor' } }, { allies: { missing: { profile: 'survey' } } },
      { groups: { hunter: { livery: 'cobalt' } } }, { groups: { scout: { profile: 'command' } } }, { player: { ap: 5 } }]) {
      assert.throws(() => styleMechLevel(level, cast));
    }
  });
  it('distinguishes wingmen from opposing teams even in identical paint', () => {
    const me = { rule: { type: 'frame' }, team: 'a' };
    const wing = { rule: { type: 'frame', mind: { ally: true } }, body: { hittable: true }, transform: { pos: [1, 2, 0] } };
    const entities = [me, wing, { ...wing, team: 'b' }, { ...wing, downed: true }];
    assert.deepEqual(sceneThings({ entities }, me).map(t => t.kind), ['ally', 'foe']);
  });
});
