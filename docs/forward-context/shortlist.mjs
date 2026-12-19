// Examiner only. How often could a better chooser recover an entry from page one?
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { openPCB, readPCB } from './pcb.mjs';
import { digest } from './trials.mjs';
const board = readPCB(readFileSync(process.env.PCB,'utf8'));
const query = openPCB(board);
const {summary,traces} = JSON.parse(readFileSync(process.argv[2],'utf8'));
assert.equal(digest(board),summary.board);
assert.equal(digest(traces),summary.replay);
const cards = new Map(board.cards.map(([id,key,,tool])=>[id,{key,tool}]));
for (const trial of traces) {
  const {goal,record,mask,compact,course}=trial;
  if (course!=='navigation'||mask||compact||goal.set!=='request'||record.ceiling!==1200) continue;
  const first=record.events[0];
  const page=query({...first.request,budget:record.ceiling});
  assert.equal(digest(page),first.reply);
  const list=page.rows.filter(([,path])=>path.includes('/routing-cards/')).map(([id])=>cards.get(id));
  const rank=list.findIndex(c=>c.tool===goal.tool)+1;
  console.log([goal.key,list[0]?.key,rank||'absent'].join('\t'));
}
