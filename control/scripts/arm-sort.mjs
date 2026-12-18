import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {armSorter} from '../lib/graph/fabricator/articulated.js';
const args=process.argv.slice(2);
if(args.length!==2||args.includes('--help')){
  console.log('mojulo script arm-sort JOB.json NEW_PLAN.json');
  process.exit(args.includes('--help')?0:2);
}
const [job,out]=args.map(x=>resolve(process.env.MOJULO_INVOKE_CWD||process.cwd(),x));
const plan=armSorter(JSON.parse(readFileSync(job,'utf8')));
writeFileSync(out,JSON.stringify(plan,null,2)+'\n',{flag:'wx'});
console.log(plan.cycles.map(c=>[c.id,c.bin]));
