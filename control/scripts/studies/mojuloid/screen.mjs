import { readFileSync } from 'node:fs';
import { screenJoint } from '../../../lib/graph/fabricator/joint-fit.js';
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const part=JSON.parse(read('rs04.json'));
const [header,...lines]=read('duty.csv').trim().split(/\r?\n/);
const keys=header.split(',');
const rows=lines.map(line=>Object.fromEntries(line.split(',').map((s,i)=>
  [keys[i],keys[i]==='axis'?s:s===''?null:Number(s)])));
console.log(JSON.stringify(screenJoint(part,rows.filter(x=>/^knee[LR]$/.test(x.axis)),86),null,2));
