process.env.SQLITE_PATH = ':memory:';
process.env.MOJULO_SEMANTIC_INDEX_DISABLED = '1';

import { describe, it, expect } from 'vitest';
import { SketchRepository } from '@/lib/db/repositories/sketches';
import { mintWorkbench } from './workbench.js';
import { resolveWorldScene } from '@/lib/graph/worlds/world-scene';
import { signboardFaces } from '@/lib/graph/signboards/compose.js';

describe('physical signs in the studio', () => {
  it('stores editable artwork, measures the mount and emits the board exactly once', async () => {
    const signboards = [{ id: 'pier', style: 'guide', text: 'Pier 7', arrow: 'left', mount: 'pair', width: 6, height: 2, rise: 3 }];
    const { ref, stats } = mintWorkbench({ title: 'Departure', signboards });
    const sketch = SketchRepository.getByRef(ref);
    expect(sketch.manifest.signboards).toEqual(signboards);
    expect(stats.parts[0]).toMatchObject({ id: 'pier', kind: 'signboard', top: 5 });
    expect(stats.ledger.closed).toBe(false);
    const { payload } = await resolveWorldScene(sketch);
    expect(payload.faces.filter(f => f.group === 'signboard:pier')).toHaveLength(signboardFaces(signboards).length);
  });

  it('also adds to a non-workbench mesh world', async () => {
    const signboards = [{ style: 'shop', text: 'OPEN', at: [1,2,3] }];
    const { payload } = await resolveWorldScene({ manifest: { kind: 'restaurant', seed: 1, signboards } });
    expect(payload.faces.some(f => f.group === 'signboard:0')).toBe(true);
  });
});
