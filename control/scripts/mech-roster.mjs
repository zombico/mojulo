// JSON on stdout, advisory notes on stderr. No DB, rendering or external model.
import { readFileSync } from 'node:fs';
import { styleMechLevel, reviewMechLevel } from '../lib/graph/assault-frame/roster.js';
import { FRAME_LIVERIES, FRAME_PROFILES } from '../lib/graph/assault-frame/identity.js';

const args = process.argv.slice(2);
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const emit = value => console.log(JSON.stringify(value, null, 2));
if (args.length === 1 && args[0] === '--list') {
  emit({ profiles: FRAME_PROFILES, liveries: FRAME_LIVERIES, kit: ['survey'], direction: ['cinematic', 'another-rock'], allyWear: ['factory', 'used', 'battered'] });
} else if (args.length === 2 || (args.length === 1 && args[0] === '--example')) {
  const example = args.length === 1;
  const level = example ? (await import('../lib/graph/gameworld/warlords-campaign.js')).CAMPAIGN_LEVELS[0][1] : read(args[0]);
  const cast = example ? read(new URL('../lib/graph/assault-frame/survey-cast.json', import.meta.url)) : read(args[1]);
  const out = styleMechLevel(level, cast);
  for (const warning of reviewMechLevel(out)) console.error(warning);
  emit(out);
} else {
  console.error('Usage: node scripts/mech-roster.mjs --list | --example | level.json cast.json');
  process.exitCode = 2;
}
