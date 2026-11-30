// A scene's shot indoors (controllable/index.js, `shotWalls`: a page whose world plays scenes among walls): the eye of a
// shot is drawn in short of the first wall between it and what it frames, as a follow camera's is. Emitted only where a
// world's scenes shoot and it has walls, so every other page carries none of it.
import { describe, expect, it } from 'vitest';
import { controllableChannelScript } from './index.js';
import { emitThreeWorld } from '../../scene-three.js';

const ents = [{ id: 'h', pilotable: true, rule: { type: 'walk' }, body: { type: 'figure-rig', figure: 'h' }, transform: { pos: [0, 0, 0], heading: 0 } }];
const figure = { rig: true, clips: {} };
const MARK = 'A SCENE\'S SHOT INDOORS';

describe('a scene\'s shot indoors', () => {
  it('is emitted with shotWalls, and adds nothing without', () => {
    const plain = controllableChannelScript(ents, null, { h: figure }), walled = controllableChannelScript(ents, null, { h: figure }, { shotWalls: true });
    expect(plain).toBe(controllableChannelScript(ents, null, { h: figure }, { shotWalls: false }));
    expect(plain).not.toContain(MARK);
    expect(walled).toContain(MARK);
    expect(walled).toContain("c.rule.type === 'shot'");
  });

  it('the page asks it where its scenes shoot and it has walls; a page without either is as it was', () => {
    const walls = [{ min: [-5, -5, 0], max: [5, -4.8, 3] }];
    const shot = { reactions: [{ on: 'scene:x', do: 'cast', ops: [{ op: 'shot', shot: { frame: 'wide', on: ['h'] } }] }] };
    const page = (o) => emitThreeWorld({ entities: ents, figures: { h: figure }, inline: true, ...o });
    expect(page({ colliders: walls, events: shot })).toContain(MARK);
    // (a scene's own beats, as the page carries them: a shot among its beats)
    expect(page({ colliders: walls, events: { reactions: [{ on: 'go', do: 'emit', type: 'scene:s' }], scenes: [{ id: 's', beats: [{ kind: 'shot', shot: { frame: 'wide', on: ['h'] } }] }] } })).toContain(MARK);
    expect(page({ events: shot })).not.toContain(MARK);
    expect(page({ colliders: walls, events: { reactions: [] } })).not.toContain(MARK);
  });
});
