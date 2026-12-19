// Print one compact CSV row per episode, preserving the distinction between a
// correct selection, an unattempted edit and a verified physical consequence.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {digest} from './trials.mjs';
const {summary,log}=JSON.parse(readFileSync(process.argv[2],'utf8'));
assert.equal(digest(log),summary.replay);
const row=values=>console.log(values.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(','));
row(['course','policy','task','brief','toolReference','toolChosen','minimumActions','actions',
  'success','calls','previewCount','replyBytes','stop']);
for(const t of log) {
  const {events,spent,stop}=t.record;
  const moves=t.actions?.map(({op,x,z})=>op+'('+x+' '+z+')').join(' ');
  row([t.set??'coast',t.method??t.mode,t.key??t.task,t.brief,t.reference,t.pick?.tool,
    t.task ? summary.coast.minima[t.task]??'unreachable' : '',moves,
    t.ok??(t.pick?.tool===t.reference), events.length,events.filter(e=>e.request.op==='preview').length,spent,stop]);
}
