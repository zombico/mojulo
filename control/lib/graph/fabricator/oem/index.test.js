import { expect, it, vi } from 'vitest';
import { openOemShelf, oemDirectory, INVENTORY, primeOem, OEM_TOPICS } from '../index.js';

it('opens a cooker without evaluating the drone shelf', async () => {
  vi.doMock('../../craft-shelf/drone-odm.js', () => { throw Error('Unexpected drone import'); });
  try {
    expect(oemDirectory().map(x => x.city)).toEqual(['Yongkang', 'Lianjiang', 'Shenzhen']);
    const cooker = await openOemShelf('Rice Cooker');
    expect(cooker.city).toBe('Lianjiang');
    const brief = await primeOem({ product: 'rice cooker', topics: ['materials', 'tooling'] });
    expect(JSON.stringify(brief)).not.toMatch(/drone|esc-|Holybro|Shenzhen/i);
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

it.each(['drone', 'rice-cooker', 'cordless-drill'])('bounds and grounds each %s task in its own graph', async product => {
  const shelf = await openOemShelf(product);
  for (const topic of OEM_TOPICS) {
    const brief = await primeOem({ product, topics: [topic] });
    expect(brief.tasks).toHaveLength(1);
    const [task] = brief.tasks;
    expect(task.sequence.length).toBeGreaterThan(1);
    expect(task.failure && task.check).toBeTruthy();
    expect(brief.parts.map(p => p.id).sort()).toEqual([...task.parts].sort());
    for (const p of brief.parts) {
      expect(shelf.bom).toContainEqual({ part: p.id, quantity: p.quantity });
    }
  }
});

it('keeps the brief separate from supplier data and other requests', async () => {
  const request = { product: 'D4 Pro', topics: ['power', 'service'] };
  const a = await primeOem(request);
  expect(a.parts.filter(p => p.id === 'pack')).toHaveLength(1);
  expect(a.parts.find(p => p.id === 'esc').quantity).toBe(4);
  expect(a.parts.find(p => p.id === 'controller').candidate).toContain('Pixhawk');
  a.tasks[0].parts.length = 0;
  expect((await primeOem(request)).tasks[0].parts).toContain('pack');
  expect((await primeOem({ product: 'rice cooker' })).tasks[0].topic).toBe('assembly');
});

it('rejects unsupported or unbounded context requests', async () => {
  for (const topics of [[], 'power', ['unknown'], ['power', 'power'], OEM_TOPICS]) {
    await expect(primeOem({ product: 'drone', topics })).rejects.toThrow();
  }
  await expect(primeOem({ product: 'pressure cooker' })).rejects.toThrow('Unknown OEM');
});
