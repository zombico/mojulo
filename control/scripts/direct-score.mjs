// node control/scripts/direct-score.mjs source.json plan.json new-directory [state|adaptive]
import {readFileSync, mkdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {directAdaptive, directScore} from '../lib/graph/beats/direct-score.js';
const [source, plan, out, state='combat'] = process.argv.slice(2);
if (!out) throw Error('Expected score.json plan.json new-directory [soundtrack|combat|boss|adaptive]');
const read = file => JSON.parse(readFileSync(file,'utf8'));
const result = (state==='adaptive' ? directAdaptive : directScore)(read(source),read(plan),state);
mkdirSync(out);
for (const [key,value] of Object.entries(result)) {
  writeFileSync(join(out,key+'.json'),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
}
