import { it } from 'vitest';

// The catalyst studies' check scripts assert as they load (node scripts/<name>). Run here so a change to the ledger's
// tables or to an exported game's recipe layout that breaks a study's reader fails in CI and not on the next reader.
it('the decision lookup reads a synthetic ledger (studio-metacontext-check)', async () => {
  await import('./studio-metacontext-check.mjs');
});

it('the export indexer reads a synthetic recipe folder (studio-smart-clone-check)', async () => {
  await import('./studio-smart-clone-check.mjs');
});
