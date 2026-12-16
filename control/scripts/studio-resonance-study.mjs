// Run from control with node scripts/studio-resonance-study.mjs > ../docs/cosmos-inventory.md
// Pure registry sweep. Only the bundled fixtures are read, never project files or the user's store.
import { registerMojuloLoader } from './register-loader.mjs';
await registerMojuloLoader();
const { FIXTURES } = await import('../lib/graph/cosmos/fixtures.js');
const { FACETS } = await import('../lib/graph/cosmos/facets/index.js');
const { dryRun } = await import('../lib/graph/cosmos/cosmos.js');
const { CONCERNS, concernsOf } = await import('../lib/graph/gameworld/concerns.js');
const { RESONANCES, latentOf, resonancesOf } = await import('../lib/graph/gameworld/resonance.js');

const line = console.log;
const fmt = xs => xs.length ? xs.map(x => '`' + x + '`').join(', ') : '—';
const fixtures = FIXTURES.map(({ id, cube }) => ({
  id, verdict: dryRun(cube).verdict, concerns: concernsOf(cube),
  open: resonancesOf(cube), near: latentOf(cube),
}));
line('# Cosmos inventory');
line('\nRebuild from `control` with `node scripts/studio-resonance-study.mjs > ../docs/cosmos-inventory.md`. See [the interpretation and play checks](cosmos-resonances.md).');
line('\n## Registered combinations\n');
line(`Across ${fixtures.length} unmodified genre presets, ${fixtures.filter(f => f.open.length).length} open a row and ${fixtures.filter(f => f.near.length).length} are one facet away from at least one row. There are ${fixtures.flatMap(f => f.near).length} such preset–row pairs. These are matches on declared settings. No level runs here.\n`);
for (const r of RESONANCES) {
  line('### ' + r.id + '\n');
  line(r.outcome + '.\n');
  line('- All required (vertical bar means either) ' + fmt(r.when));
  line('- Example requests ' + fmt(r.voiced ?? []));
  line('- Open in ' + fmt(fixtures.filter(f => f.open.includes(r)).map(f => f.id)));
  const groups = new Map();
  for (const f of fixtures) {
    const near = f.near.find(n => n.id === r.id);
    if (!near) continue;
    const key = fmt(near.missing);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(f.id);
  }
  for (const [key, ids] of groups) line('- Missing ' + key + ' in ' + fmt(ids));
  line('- Implementation paths under control ' + fmt(r.lowers) + '\n');
}
line('## Other Cube rules\n');
line('Facet advice ' + fmt(FACETS.flatMap(f => (f.laws ?? []).map(l => l.id))) + '.\n');
line(`Each of the ${CONCERNS.length} concerns can fire on **any** listed condition. The last two columns report registered support as seen in the presets. A dash means no preset raised it.\n`);
line('| Concern | Any trigger | Presets | Layout | Check |\n|---|---|---:|---|---|');
for (const c of CONCERNS) {
  const hits = fixtures.flatMap(f => f.concerns.filter(x => x.id === c.id));
  const flag = key => hits.length ? (hits[0][key] ? 'yes' : 'no') : '—';
  line(`| ${c.id} | ${fmt(c.when).replaceAll('|', '\\|')} | ${hits.length} | ${flag('laid')} | ${flag('checked')} |`);
}
line('\n## Preset index\n');
line('Verdict checks individual values. Open checks combinations. Nearby means all unsatisfied conditions are in one facet and at least one condition already holds. An existing value may have to change.\n');
line('| Preset | Verdict | Open | Nearby |\n|---|---|---|---|');
for (const f of fixtures) line(`| ${f.id} | ${f.verdict} | ${fmt(f.open.map(x => x.id))} | ${fmt(f.near.map(x => x.id))} |`);
