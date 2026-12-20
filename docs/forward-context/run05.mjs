import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {simulator} from './simulator.mjs';
import {compile} from './environment05.mjs';
import {sweep,controls,curve} from './compare05.mjs';
import {digest} from './trials.mjs';

const [html,flag,path]=process.argv.slice(2);
const envs=compile(simulator(html));
const {summary,rows}=sweep(envs);
const caps=curve(envs);
summary.replyCount=envs.reduce((sum,e)=>sum+Object.keys(e.replies).length,0);
summary.groupControl=controls(envs);
summary.curveDigest=digest(caps);

function csv(items) {
  const keys=Object.keys(items[0]).filter(k=>k!=='trace');
  return [keys.join(','),...items.map(r=>keys.map(k=>JSON.stringify(r[k])).join(','))].join('\n')+'\n';
}
const result={summary,rows,envs,caps};
if(flag==='--record') writeFileSync(path,JSON.stringify(result)+'\n',{flag:'wx'});
else if(flag==='--replay') assert.ok(readFileSync(path,'utf8').trim()===JSON.stringify(result),'Transcript bytes changed');
else if(flag) throw Error('Use --record or --replay and a log filename');
if(process.env.TABLES) {
  writeFileSync(process.env.TABLES+'/episodes.csv',csv(rows));
  writeFileSync(process.env.TABLES+'/curve.csv',csv(caps));
}
console.log(JSON.stringify(summary,null,2));
