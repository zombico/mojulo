import { it, expect } from 'vitest';
import { readFront } from './play-front.js';
import { emitPlayShell } from './play-shell.js';
import { steelMark } from './steel-serpents-mark.js';

it('opts the Steel Serpents title into the vector mark and leaves ordinary titles alone', () => {
  const front = { wordmark: 'steel-serpents' };
  const levels = [{ ref: 'dock', contract: { levelRef: 'dock', consumes: [], produces: { events: [] } } }];
  const manifest = {
    kind: 'game', title: 'Steel Serpents', levels,
    store: { slices: [{ name: 'campaign', kind: 'progression' }] },
    ui: { theme: { from: 'modern', hud: 'field' } },
  };
  expect(readFront(front)).toEqual([]);
  expect(readFront({ wordmark: 'unknown' })).toHaveLength(1);
  const mark = encodeURIComponent(steelMark());
  expect(emitPlayShell({ ...manifest, front }, levels)).toContain(mark);
  expect(emitPlayShell(manifest, levels)).not.toContain(mark);
});
