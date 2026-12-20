import {readFileSync,appendFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {readPCB,openPCB} from './pcb.mjs';
import {host} from './host11.mjs';
import {cases} from './cases09.mjs';

const read=f=>readFileSync(f,'utf8');
export const draw=JSON.parse(read('draw10.json'));
export const domains=['Sunset','Survey','Expanded'];
export const arms={K1:'names',F1:'checks',V1:'both',V2:'names',K2:'checks',F2:'both'};
const names='Sunset Post → errand-mechanics.js. Survey → event-bus.js. Mandala → life.contact, surface.marks.';
const checks='Sunset Post: Either courier or just the lead may deliver. Compare each alone, mixed (3 vs 2 receipts) and stranger (0). Survey: scan ends at 6/11/20. Active cues survive only before completion. Persistent dialogue keeps both. Mandala: wet transfers and dents differ. Check strength and softness independently. A strong unchanged mark of the requested kind satisfies both possible strength and preservation policies.';
export const groups=root=>cases(read('../catalyst-studies-33-36.md'),JSON.parse(read(root+'/fixture07.json')));
export function host12(arm,root) {
  if(!arms[arm]) throw Error('Unknown session');
  const board=readPCB(read(root+'/Mojulo-PCB.html')),pcb=openPCB(board);
  const base=host('D',root),all=groups(root);
  const counts=draw.map(()=>0);
  let open=null,calls=0;
  function incoming(a,b,target) {
    return board.files[b]===target&&pcb({op:'in',id:b,budget:1e6}).rows.some(([id])=>String(id)===a);
  }
  return ([op,...args])=>{
    if(op==='start') return [base(['start']),...({names:[names],checks:[checks],both:[names,checks]})[arms[arm]]].join('\n');
    if(op==='pcb'||op==='coast') {
      if(open||calls>=18) return 'Discovery closed';
      calls++;
      return base([op,...args]);
    }
    if(op==='route'&&!open&&args.length===6) {
      const [a,b,c,d,e,f]=args;
      const hits=[incoming(a,b,'control/lib/graph/game/errand-mechanics.js'),
        incoming(c,d,'control/lib/graph/worlds/event-bus.js'),
        e==='life.contact'&&f==='surface.marks'&&base(['coast','trace',e,f]).path.length===1];
      open=new Set(draw.flatMap((r,i)=>hits[domains.indexOf(r.domain)]?[i]:[]));
      base([op,...args]);
      return {unlocked:domains.filter((_,i)=>hits[i]),remaining:open.size};
    }
    if(!open) return 'Submit route first';
    if(op==='briefs') return base(['briefs']).split('\n').filter((s,i)=>!i||open.has(i-1)).join('\n');
    if(op!=='turn') return 'Route locked';
    const todo=new Set(open),actions=[];
    for(const entry of args) {
      const [n,v]=entry.split('='),i=Number(n);
      if(!todo.delete(i)) return 'Invalid or locked ID '+n;
      const d=draw[i],g=all.find(x=>x.domain===d.domain&&x.world===d.world);
      if(g.keys.includes(v)&&counts[i]<3) actions.push([i,v,g.rows.find(x=>x.id===d.id).answers[v]]);
      else if(/^(-1|[0-9]+)$/.test(v)&&+v<d.menu.length) actions.push([i]);
      else return 'Invalid command '+entry;
    }
    if(todo.size) return 'Missing IDs '+[...todo];
    for(const [i,key] of actions) if(key) counts[i]++;else open.delete(i);
    return {answers:actions.filter(x=>x.length>1),remaining:open.size};
  };
}
if(process.argv[1]===fileURLToPath(import.meta.url)) {
  const [arm,...cmd]=process.argv.slice(2);
  const root=process.env.STUDY12??'/tmp/p12';
  const run=host12(arm,root),log=root+'/'+arm+'.jsonl';
  if(existsSync(log)) for(const line of read(log).trim().split('\n')) run(JSON.parse(line).cmd);
  const result=run(cmd),reply=typeof result==='string'?result:JSON.stringify(result);
  appendFileSync(log,JSON.stringify({cmd,reply})+'\n');
  console.log(reply);
}
