import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {readPCB} from './pcb.mjs';
import {simulator} from './simulator.mjs';
import {digest} from './trials.mjs';
import {rankings} from './ranking.mjs';
import {runCourse} from './course04.mjs';

const board=readPCB(readFileSync(process.env.PCB,'utf8'));
const log=[];
const summary={board:digest(board),ranking:rankings(board,log),
  coast:runCourse(simulator(process.argv[2]),log),episodes:log.length,replay:digest(log)};
const [flag,path]=process.argv.slice(3);
if (flag==='--record') writeFileSync(path,JSON.stringify({summary,log})+'\n',{flag:'wx'});
else if (flag==='--replay') assert.deepEqual(JSON.parse(readFileSync(path,'utf8')),{summary,log});
else if (flag) throw Error('Use --record or --replay with a filename');
console.log(JSON.stringify(summary,null,2));
