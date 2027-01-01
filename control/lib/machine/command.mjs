// Optional local inspector. No MCP startup, network, database or live-world access.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { brotliDecompressSync } from 'node:zlib';
import { operations } from './operations.mjs';
import { M, routes, names, scenarios, steps, original, owner } from './model.mjs';

const ids = names.map(n => n.toLowerCase().replace('virtual ', ''));
const traces = ['', 'commission', 'wake', 'quay', 'feedback'];
const read = name => readFileSync(new URL(name, import.meta.url), 'utf8');
const recording = () => JSON.parse(read('execution.json'));
const proposals = 'Alpha 4J proposed architecture. Recorded links are the Study 00.5 snapshot, not live telemetry.';
const signal = ([a,b,message], i) => ({ signal:i+1, from:ids[a], to:ids[b], message });
const catalog = {
  components: ids,
  recordings: recording().map((r,i)=>[i+1,r.title]),
  traces: Object.fromEntries(traces.slice(1).map((t,i)=>[t,scenarios[i+1][1].length])),
  groups: original.map(([name],i)=>[i+1,name]),
  usage: [
    'mojulo machine [pcb|atlas|links] [component|all]',
    'mojulo machine manual  (local bins, scripts and the live tool index)',
    'mojulo machine execution [recording] [event]  (captured Bellwater run)',
    'mojulo machine trace <name> [step]',
    'mojulo machine signal <number>',
    'mojulo machine ring [group number]',
    'mojulo machine file <snapshot index or exact path> [ring|atlas]',
    'mojulo machine case [step]',
    'mojulo machine run [--memory-mib N]  (one model, inherit, resume, play, gameplay or guarded JSON request per line on stdin)',
    'Append --out <file.html> to export. Add --force to replace an existing HTML file.'
  ]
};
function number(value, max, min=1) {
  if (!/^\d+$/.test(value) || +value < min || +value > max) throw Error('Expected a number from '+min+' to '+max);
  return +value;
}
function select([kind='pcb', arg, next], inventory) {
  if (['pcb','atlas','links'].includes(kind)) {
    const id = arg ?? 'all';
    if (id === 'all') return [[kind,id], catalog];
    const i=ids.indexOf(id);
    if (i<0) throw Error('Unknown component. Choose '+ids.join(', '));
    const [,,name,question,receives,returns,limit,evidence,...parts]=M[i];
    const summary={name,question,receives,returns,limit,evidence,parts,
      exchanges:routes.map(signal).filter(s=>s.from===id||s.to===id)};
    if(kind==='links'){
      const [files,edges]=inventory(), groups=files.map(owner);
      summary.recorded={internal:0,outgoing:0,incoming:0};
      for(const [a,b] of edges) {
        if(groups[a]===i) summary.recorded[groups[b]===i?'internal':'outgoing']++;
        else if(groups[b]===i) summary.recorded.incoming++;
      }
    }
    return [[kind,id],summary];
  }
  if (kind==='execution') {
    const runs=recording(), i=number(arg??3,runs.length), r=runs[i-1];
    const events=r.events.map(({op,count},j)=>({
      step:j+1, component:ids[operations[op][0]], operation:op, count
    }));
    const n=next===undefined?0:number(next,events.length);
    const summary={
      title:r.title, case:r.case, attempted:r.revision, publishedHead:r.head, active:r.active,
      expired:r.expired, lookups:r.lookups, hits:r.hits, evaluated:r.evaluated,
      staged:r.writes, published:r.changed.length, replayDifferences:r.parity.length,
      wrong:r.wrong.length, open:r.unresolved, permissionErrors:r.menuErrors
    };
    if(n) return [[kind,i,n],{...summary,event:events[n-1],source:operations[events[n-1].operation][2]}];
    return [[kind,i],{...summary,events}];
  }
  if (kind==='trace') {
    const i=traces.indexOf(arg);
    if(i<1) throw Error('Choose a trace from '+traces.slice(1).join(', '));
    const [name,seq,notes]=scenarios[i], n=number(next??1,seq.length), j=seq[n-1];
    return [[kind,arg,n],{name,step:n,total:seq.length,...signal(routes[j],j),explanation:notes[n-1]}];
  }
  if (kind==='signal') {
    const n=number(arg,routes.length);
    return [[kind,n],signal(routes[n-1],n-1)];
  }
  if(kind==='case'){
    const n=number(arg??1,steps.length), [i,title,detail,status]=steps[n-1];
    return [[kind,n],{component:ids[i],title,detail,status}];
  }
  if(kind==='ring'){
    const n=number(arg??0,original.length,0), [files,edges]=inventory();
    const member=files.map(f=>!n||original.findIndex(g=>g[2].test(f))===n-1);
    return [[kind,n],{group:n?original[n-1][0]:'All files',files:member.filter(Boolean).length,
      records:edges.filter(([a,b])=>member[a]||member[b]).length}];
  }
  if(kind==='file'){
    const [files,edges,added]=inventory(), all=files.concat(added);
    const i=/^\d+$/.test(arg)?number(arg,all.length-1,0):all.indexOf(arg);
    if(i<0) throw Error('File absent from the 4J atlas');
    const scanned=i<files.length, view=next??(scanned?'ring':'atlas');
    if(view!=='atlas'&&!(view==='ring'&&scanned))throw Error('Choose atlas for additions or ring for historical files');
    return [[kind,i,view],{path:all[i],component:ids[owner(all[i])],scanned,
      records:scanned?edges.filter(([a,b])=>a===i||b===i).length:null}];
  }
  throw Error('Unknown view. Run mojulo machine for usage.');
}
function html(initial, inventory) {
  const model=read('model.mjs').replace(/^export \{.*$/m,'');
  const view=name=>read(name+'.html').replace('/*model*/',()=>model);
  const payload={
    initial,ids,ends:routes,owners:inventory[0].concat(inventory[2]).map(owner),
    pcb:view('pcb').replace('/*operations*/',()=>read('operations.mjs').replace(/^export .*$/m,''))
      .replace('/*recordings*/',()=>JSON.stringify(recording()).replaceAll('<','\\u003c'))
      .replace('/*inspector*/',()=>read('inspector.js')),
    atlas:view('atlas').replace('/*inventory*/',()=>JSON.stringify(inventory).replaceAll('<','\\u003c'))
  };
  const targets=Object.fromEntries(traces.slice(1).map((name,i)=>[name,scenarios[i+1][1].map(j=>routes[j][1])]));
  return read('shell.html').replace('/*traces*/',()=>JSON.stringify(targets))
    .replace('/*payload*/',()=>JSON.stringify(payload).replaceAll('<','\\u003c'));
}
export function machine(args=[]) {
  const {values,positionals}=parseArgs({args,allowPositionals:true,options:{
    out:{type:'string'},force:{type:'boolean'},help:{type:'boolean',short:'h'}
  }});
  if(values.help) return catalog;
  if(positionals.length>(['file','trace','execution'].includes(positionals[0])?3:2))throw Error('Unexpected arguments');
  let data;
  const inventory=()=> data??=JSON.parse(brotliDecompressSync(Buffer.from(read('snapshot.br.txt'),'base64')).toString());
  const [selection,summary]=select(positionals,inventory);
  const result={scope:selection[0]==='execution'
    ? 'Recorded 4M SQLite and Python execution with 4N validation. Logical chip labels. No live model or renderer.'
    :proposals,selection,...summary};
  if(values.out!==undefined){
    if(!/\.html$/i.test(values.out))throw Error('Expected an .html output path');
    result.out=resolve(values.out);
    writeFileSync(result.out,html(selection,inventory()),{flag:values.force?'w':'wx'});
  }
  return result;
}
