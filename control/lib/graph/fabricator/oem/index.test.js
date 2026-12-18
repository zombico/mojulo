import { expect, it, vi } from 'vitest';
import { openOemShelf, oemDirectory, INVENTORY } from '../index.js';

it('opens a cooker without evaluating the drone shelf', async () => {
  vi.doMock('../../craft-shelf/drone-odm.js', () => { throw Error('Unexpected drone import'); });
  try {
    expect(oemDirectory().map(x => x.city)).toEqual(['Lianjiang', 'Shenzhen']);
    const cooker = await openOemShelf('Rice Cooker');
    expect(cooker.city).toBe('Lianjiang');
    expect(cooker.groups.heating).toContain('plate');
    expect(cooker.groups.protection).toContain('cutoff');
    expect(cooker.product.parts.every(p => !p.candidate)).toBe(true);
    expect(cooker.bom.map(r => r.part)).not.toContain('esc');
    expect(cooker.options.map(p => p.id)).toEqual(['washer', 'socket-bolt']);
  } finally {
    vi.doUnmock('../../craft-shelf/drone-odm.js');
  }
});

it('shares stock identity while keeping same-named specialist modules separate', async () => {
  const a = await openOemShelf('电饭煲'), b = await openOemShelf('D4 Pro');
  expect(b.city).toBe('Shenzhen');
  expect(b.bom).toContainEqual({ part: 'esc', quantity: 4 });
  expect(b.product.parts.find(p => p.id === 'controller').candidate.maker).toBe('Holybro');
  expect(a.options[0]).toBe(INVENTORY.washer);
  expect(a.options[0]).toBe(b.options[0]);
  expect(a.bom.some(row => row.part === 'washer')).toBe(false);
  b.product.parts.find(p => p.id === 'controller').candidate.maker = 'edited';
  const next = await openOemShelf('drone');
  expect(next.product.parts.find(p => p.id === 'controller').candidate.maker).toBe('Holybro');
});

it('never falls through to unrelated parts', async () => {
  await expect(openOemShelf('pressure cooker')).rejects.toThrow('Unknown OEM');
});
