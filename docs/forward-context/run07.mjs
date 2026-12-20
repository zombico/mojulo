import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {simulator} from './simulator.mjs';
import {compile07} from './fixture07.mjs';
import {run} from './study07.mjs';

const [input,flag,path]=process.argv.slice(2);
const data=input.endsWith('.json')?JSON.parse(readFileSync(input,'utf8')):compile07(simulator(input));
const result=run(data);
if(flag==='--record') writeFileSync(path,JSON.stringify(result)+'\n',{flag:'wx'});
else if(flag==='--replay') assert.ok(readFileSync(path,'utf8').trim()===JSON.stringify(result),'Replay mismatch');
else if(flag) throw Error('Use --record or --replay and a filename');
if(process.env.TABLES) {
  mkdirSync(process.env.TABLES,{recursive:true});
  writeFileSync(join(process.env.TABLES,'fixture07.json'),JSON.stringify(data)+'\n');
  const table=result.rows.map(r=>{
    const {site,ticks,softness,loaded}=data[r.world];
    return {...r,site,ticks,softness,loaded};
  });
  const keys=Object.keys(table[0]);
  writeFileSync(join(process.env.TABLES,'episodes.csv'),
    [keys.join(','),...table.map(r=>keys.map(k=>JSON.stringify(r[k])).join(','))].join('\n')+'\n');
}
console.log(JSON.stringify(result.summary,null,2));
