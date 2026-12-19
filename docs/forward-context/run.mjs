import {readFileSync,writeFileSync} from 'node:fs';
import {readPCB} from './pcb.mjs';
import {simulator} from './simulator.mjs';
import {navigation,storm,digest} from './trials.mjs';
import assert from 'node:assert/strict';

const board=readPCB(readFileSync(process.env.PCB,'utf8'));
const fresh=simulator(process.argv[2]);
const traces=[];
const summary={rev:board.rev,board:digest(board),navigation:navigation(board,traces),storm:storm(fresh,traces)};
summary.trials=traces.length;
summary.replay=digest(traces);
const run={summary,traces};
if (process.argv[3]==='--replay') {
  assert.equal(digest(JSON.parse(readFileSync(process.argv[4],'utf8'))),digest(run),'Replay mismatch');
} else if (process.argv[3]==='--record') {
  writeFileSync(process.argv[4],JSON.stringify(run)+'\n',{flag:'wx'});
}
console.log(JSON.stringify(summary,null,2));
