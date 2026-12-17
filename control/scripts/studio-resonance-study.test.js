import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { cosmosInventoryMd, PAGE } from './studio-resonance-study.mjs';

// (built as the file loads: the registries' first import is the slow part, and a load is not on the test's clock)
const md = await cosmosInventoryMd();

// The Cosmos inventory is generated from the registries. A change to the resonances, the concerns, the facets or the
// genre presets that is not regenerated fails here: `npm run cosmos-inventory`, then commit the page with the change.
describe('the Cosmos inventory is current', () => {
  it('docs/cosmos-inventory.md', () => {
    expect(readFileSync(PAGE, 'utf8') === md, 'stale: npm run cosmos-inventory').toBe(true);
  });
});
