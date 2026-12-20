// Post-run lexical diagnostic. No change to the board or live sessions.
import {readPCB,openPCB} from './pcb.mjs';
import {readFileSync} from 'node:fs';
const pcb=openPCB(readPCB(readFileSync(process.argv[2],'utf8')));
const results=[];
for(const [target,terms] of [[2821,['parcel','delivery','sunset post','errand']],
  [8103,['delayed events','radio','reminder','survey','event bus']]]) {
  for(const text of terms) {
    const {rows,total}=pcb({op:'locate',text,budget:1e6});
    const i=rows.findIndex(([id])=>id===target);
    results.push({text,target,total,rank:i<0?null:i+1,first:rows[0]?.[1]??null});
  }
}
console.log(JSON.stringify(results,null,2));
