import { it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { validateOutfitBuild, languageOf } from '../outfit/expand.js';
import { SEEDED_OUTFITS, validateOutfitCard } from '../outfit/styles.js';
import { headgearOf } from '../headgear/wear.js';

const { garrison } = JSON.parse(readFileSync(new URL('../../../scripts/spikes/jericho/cast.json', import.meta.url)));
it('dresses the Jericho garrison as one unit and keeps Krait bareheaded', () => {
  for (const role of ['sentry', 'rifleman', 'breacher', 'commander']) {
    const { outfit, headgear } = garrison[role].mint.spec;
    expect(validateOutfitBuild(outfit)).toEqual([]);
    const card = SEEDED_OUTFITS[outfit.style];
    expect(validateOutfitCard(card)).toEqual([]);
    expect(languageOf(card, outfit.language)).toMatchObject({
      top: { sleeve: 'long', pattern: 'multicam' },
      bottom: { pockets: 'cargo', into: 'boots', pattern: 'multicam' },
      feet: 'desertBoots',
    });
    if (role === 'commander') expect(headgear).toBeUndefined();
    else expect(headgearOf(headgear).fits).toContain('realistic');
  }
});
