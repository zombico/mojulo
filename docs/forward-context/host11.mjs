import {readFileSync,appendFileSync,existsSync} from 'node:fs';
import {readPCB,openPCB} from './pcb.mjs';
import {forwardContext} from './forward.mjs';
import {cases} from './cases09.mjs';
import {fileURLToPath} from 'node:url';
const read=p=>readFileSync(p,'utf8');
const guide={
  courier:'Delivery credit belongs to either courier or the lead only. Check each alone, mixed (3 vs 2 receipts), and stranger (0). Find the game errand mechanic and its importer.',
  radio:'The world event bus handles scheduled cues. Find an importing simulation or proof. Scan completes at 6/11/20. Active cues survive only before completion. Persistent dialogue keeps both.',
  coast:'A sole contact can leave a wet transfer or a dent. Soil affects the dent. Check strength and softness separately. A strong unchanged mark of the required kind satisfies both possible strength and preservation policies.'
};
export function host(arm,root,{historic=false}={}) {
  const board=readPCB(read(root+'/Mojulo-PCB.html')),pcb=openPCB(board);
  const doc=read('../catalyst-studies-33-36.md');
  const groups=cases(doc,JSON.parse(read(root+'/fixture07.json')));
  const draw=JSON.parse(read('draw10.json'));
  const open=new Set(draw.keys()),counts=draw.map(()=>0);
  let route=false;
  return function run([op,...args]) {
    if(op==='start') {
      const paging=historic?'':' To page PCB results append --offset N using next.';
      const common='Find three directed edges. Sunset Post: importer -> runtime game module implementing parcel delivery mechanics. Survey: importer -> world runtime module dispatching delayed events. Mandala: sole contact -> resulting marks. Use pcb for games and coast for Mandala. Submit numeric PCB IDs then coastal names, in that order. No execution is implied by imports.'+paging;
      if(arm==='A') return [common,read(root+'/create-level.md'),doc.split('```json\n')[1].split('```')[0],read(root+'/smart-clone.md'),read(root+'/Mandala.html').split('id="handoff">')[1].split('</script>')[0]].join('\n');
      if(arm==='B') return [common,...Object.values(guide)].join('\n');
      if(arm==='C') return common+' Additional drawers available via drawer courier, drawer radio, drawer coast.';
      return common;
    }
    if(op==='drawer'&&arm==='C') return guide[args[0]]??'unknown drawer';
    if(op==='pcb'||op==='coast') {
      let offset=0;
      if(!historic&&op==='pcb') {
        if(args.at(-2)==='--offset') offset=Number(args.splice(-2)[1]);
        else if(['in','out','locate'].includes(args[0])&&args.length>2&&/^\d+$/.test(args.at(-1)))
          offset=Number(args.pop());
      }
      const [call,id,to]=args;
      const query=op==='pcb'?pcb:forwardContext;
      try{return query({op:call,id,to,offset,text:args.slice(1).join(' '),budget:1000});}
      catch(e){return e.message;}
    }
    if(op==='route'&&!route&&args.length===6) {route=true;return 'Recorded without feedback.';}
    if(!route) return 'Submit route first.';
    if(op==='briefs') return ['Pick a zero-based index or -1 only if no option qualifies. Ask one field per case per round as needed, up to three. No guessing. Sunset lead, second, mixed, stranger [receipts,remaining,wins]. Survey immediate, interrupted, delayed find times then reminder arrays (original cues at 6,12). Other controls passed. Mandala [kind,strength,softness change], null means no mark. Fields shared (either can deliver), active (expire upon completion), kind (either/transfer/impression), strong (minimum 0.65), preserve (unchanged softness).',...draw.map(({brief,menu},i)=>JSON.stringify([i,brief,menu]))].join('\n');
    if(op==='turn') {
      const todo=new Set(open),actions=[];
      for(const entry of args) {
        const [n,v]=entry.split('='),i=Number(n);
        if(!todo.delete(i)) return 'Invalid ID '+n;
        const d=draw[i],g=groups.find(x=>x.domain===d.domain&&x.world===d.world);
        if(g.keys.includes(v)&&counts[i]<3) actions.push([i,v,g.rows.find(x=>x.id===d.id).answers[v]]);
        else if(/^(-1|[0-9]+)$/.test(v)&&+v<d.menu.length) actions.push([i]);
        else return 'Invalid command '+entry;
      }
      if(todo.size) return 'Missing IDs '+[...todo];
      for(const [i,key] of actions) if(key) counts[i]++;else open.delete(i);
      return {answers:actions.filter(x=>x.length>1),remaining:open.size};
    }
    return 'Unknown command';
  };
}
if(process.argv[1]===fileURLToPath(import.meta.url)) {
  const [arm,...cmd]=process.argv.slice(2);
  const root=process.env.STUDY11??'/tmp/p11';
  const run=host(arm,root),log=root+'/'+arm+'/log.jsonl';
  if(existsSync(log)) for(const line of read(log).trim().split('\n')) run(JSON.parse(line).cmd);
  const result=run(cmd),reply=typeof result==='string'?result:JSON.stringify(result);
  appendFileSync(log,JSON.stringify({cmd,reply})+'\n');
  console.log(reply);
}
