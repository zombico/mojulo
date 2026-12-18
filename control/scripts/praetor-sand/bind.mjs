// Convert a built two-stance plan in place alongside its existing Sand assets.
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {equipment,drill} from './equipment.mjs';
const file=resolve(process.argv[2]??'first.json');
const plan=JSON.parse(readFileSync(file,'utf8'));
plan.equipment=equipment;
plan.performanceRig.attacks['Brace and thrust']=drill(plan.performanceRig.stances);
writeFileSync(resolve(dirname(file),'drill.json'),JSON.stringify(plan,null,2));
