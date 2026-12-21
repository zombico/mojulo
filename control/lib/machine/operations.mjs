// Responsibility, label, observed boundary, meaning. Only the first two are used by the CLI.
const operations = {
  head:[7,'Read world revision','SQLite · base','Check the expected head and provider versions before accepting a batch.'],
  expiry:[2,'Check releases','SQLite · policies.end','Find the rules that stop governing with this edit. The count measures queries, not expired rules.'],
  validate:[2,'Validate instruction','store.check','Check scope, eligible instruction type and lifetime. This does not establish artistic correctness.'],
  index:[3,'Follow dependencies','SQLite · posting','Look up sites and time ranges that can read the changed or retired rule. Counted by index query.'],
  install:[2,'Stage policy','SQLite · policies','Record an authority with its own lifetime inside the pending transaction.'],
  active:[2,'Read active rules','SQLite · policies','Select only current policies in publication order. An expired preference cannot win by itself.'],
  probe:[3,'Look up decisions','SQLite · memo','Look up each candidate using the current readings and applicable rules. Cached results carry no independent authority.'],
  compute:[5,'Evaluate misses','store.compute','Evaluate the rows absent from the cache. This is a serial CPU batch.'],
  rank:[5,'Rank legal accents','reviser.predict','Apply inherited preferences to permitted menus. This is the same batch as the preceding evaluation, not additional rows.'],
  save:[3,'Stage cached results','SQLite · memo','These new values persist only after a successful publication.'],
  write:[7,'Stage changed rows','SQLite · leaves','Update each changed menu, passage duty or accent inside the transaction.'],
  commit:[7,'Commit revision','store.advance returned','The transaction finished. The recorder checked its journal entry and read the committed state.'],
  rollback:[7,'Rollback','SQLite · injected abort','The journal write failed. All staged changes were discarded. The full database dump was checked against the prior state.'],
  replay:[11,'Check execution','After transaction · full replay','Run the active submitted policy on every row without using the cache. Compare all three output fields.'],
  creator:[11,'Check intention','After transaction · 4I creator + scripted changes','Compare choices with the simulated creator. Count open choices separately. This checks an independent criterion.']
};
export { operations };
