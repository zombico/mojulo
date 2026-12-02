// COMPANION LIGHTS (lights.js): a solo hero's fairies, never a party: their own list, their own cues, their flags carried,
// in no battle.
import { describe, it, expect } from 'vitest';
import { readLights, lightFlags, lightCues, withLightCues } from './lights.js';
import { partyCues } from './party.js';
import { sceneContract } from './scenes.js';
import { battleParty } from '../../gameworld/battles.js';

const play = { lights: [{ who: 'ramba', leaves: 'ramba-falls' }, { who: 'amara', joins: 'freed-amara' }] };

describe('companion lights', () => {
  it('their own cues, named as lights, never a party\'s; their flags carried in the story slice', () => {
    const cues = lightCues(play);
    expect(cues.every((c) => c.id.startsWith('light-'))).toBe(true);
    expect(cues.find((c) => c.id === 'light-ramba-start')).toMatchObject({ when: { start: true }, then: { spawn: 'ramba' } });
    expect(cues.find((c) => c.id === 'light-ramba-leaves')).toMatchObject({ when: { on: 'flag:ramba-falls' }, then: { vanish: 'ramba' } });
    expect(cues.find((c) => c.id === 'light-amara-joins')).toMatchObject({ when: { on: 'flag:freed-amara' }, then: { spawn: 'amara' } });
    expect(partyCues(play)).toEqual([]);
    expect(lightFlags(play)).toEqual(['freed-amara', 'ramba-falls']);
    expect(sceneContract({ levelRef: 'l', produces: { events: [] } }, { carry: 'story', ...play }).flags.names).toEqual(['freed-amara', 'ramba-falls']);
    expect(withLightCues({ cues: [] }).cues).toEqual([]);
  });
  it('teaches a bad light under its own name', () => {
    expect(() => readLights({ lights: {} })).toThrow(/play\.lights is a list of .*: the companions that go beside the hero as lights/);
    expect(() => readLights({ lights: [{ who: 'ramba', joins: 'x', leaves: 'x' }] })).toThrow(/play\.lights\[0\]\.leaves is another flag/);
  });
  it('a glow member is in no battle, though it joins on a flag', () => {
    const G = { battles: {}, characters: { cast: { amara: { name: 'Amara', joins: 'freed-amara', glow: { colour: '#ffb43c', size: 0.08 } }, teo: { name: 'Teo', joins: 'joined-teo' } } } };
    expect(battleParty(G).map((m) => m.id)).toEqual(['hero', 'teo']);
  });
});
