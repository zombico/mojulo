import fs from 'node:fs';
import {open,tasks,state,inspect,advance,replay,depth} from './driver.mjs';
const emit=o=>console.log(JSON.stringify(o,null,2));
const dir='.forward';
const path=n=>dir+'/'+n+'.json';
function latest(){
 if(!fs.existsSync(dir))return null;
 const ids=fs.readdirSync(dir).filter(k=>/^\d+\.json$/.test(k)).map(k=>Number(k.split('.')[0]));
 if(!ids.length)return null;
 const n=Math.max(...ids);
 if(n!==ids.length-1)throw Error('Missing checkpoint');
 return {n,s:JSON.parse(fs.readFileSync(path(n)))};
}
function save(n,s){
 fs.mkdirSync(dir,{recursive:true});
 const tmp=dir+'/'+process.pid+'.tmp';
 fs.writeFileSync(tmp,JSON.stringify(s,null,2)+'\n',{flag:'wx'});
 try{fs.linkSync(tmp,path(n))}finally{fs.unlinkSync(tmp)}
}
function boot(){
 const [cmd='boot',arg,choice,...extra]=process.argv.slice(2);
 const prior=latest();
 const provider=process.env.FC_PROVIDER??prior?.s.provider??'columns';
 const m=open(provider);
 const base={interface:'forward_context/4-preview',provider,core:m.description.value.core};
 const routes=Object.fromEntries(Object.entries(m.plans).map(([k,v])=>[k,v.ok?'available':v.missing??v.detail??v.error]));
 const blocked=()=>{process.exitCode=2;emit({...base,status:'blocked',goal:tasks.rain.goal,reason:m.plans.rain,next:['map',...(m.plans.depth.ok?['depth']:[])]})};
 if(extra.length||(!['decide','auto'].includes(cmd)&&arg!==undefined)||(cmd==='auto'&&choice!==undefined))throw Error('Unexpected arguments');
 if(cmd==='map')return emit({...base,description:m.description,tasks,plans:m.plans});
 if(cmd==='skill')return emit({file:'../start/skill.mjs',entry:'choose(packet)',input:'Current strategy followed by four flip counts, oldest first, each over 4 ticks.',output:{S:'Follow previous rain',F:'Predict the opposite'},scope:'Trusted local JS. Six calls maximum. Only auto loads decisions from this rule.',boundaries:tasks.rain.limit});
 if(cmd==='depth'){
  if(!m.plans.depth.ok)throw Error('Depth unavailable');
  return emit({...base,scope:'Fresh isolated world',address:[5,3],receipt:depth(m),limit:tasks.depth.limit});
 }
 if(!['boot','rain','decide','auto','verify'].includes(cmd))throw Error('Run node fc.mjs to discover actions');
 if(!prior&&cmd==='boot')return emit({...base,status:'idle',goals:Object.entries(tasks).map(([id,x])=>({id,goal:x.goal,route:routes[id]})),evidence:'No observations',next:[...Object.keys(tasks).filter(k=>m.plans[k].ok),'map','skill'],usage:'node fc.mjs <action>'});
 if(!m.plans.rain.ok)return blocked();
 if(prior&&cmd==='rain')throw Error('Existing session. Use boot.');
 if(!prior&&cmd!=='rain')throw Error('No session. Use rain.');
 let n=prior?.n??0,s=prior?.s??state(m);
 inspect(m,s);
 if(cmd==='rain')save(0,s);
 if(['decide','auto'].includes(cmd)){
  if(arg!==String(n))throw Error('Stale decision. Reopen boot.');
  if(cmd==='decide'&&!['S','F'].includes(choice))throw Error('Choose S or F');
  s=advance(m,s,choice,cmd==='auto');save(++n,s);
 }
 if(cmd==='verify'){
  if(!s.take)throw Error('Pending decisions');
  replay(m,s);
 }
 const r=inspect(m,s);
 const header={...base,goal:tasks.rain.goal,checkpoint:n};
 if(s.take)return emit({...header,status:'complete',evidence:cmd==='verify'?'Replayed successfully':'Saved recording. Use verify for live replay.',protected:s.take.hits,ticks:s.take.trace.length,worldRevision:s.take.revision,record:path(n),next:['verify','map']});
 emit({...header,status:'pending',lastDecision:s.calls.at(-1)??null,evidence:'Planning only. World replay follows the final decision.',packet:r.packet,rule:r.packet[0],flipsPerFourTicks:[...r.packet.slice(1)].map(Number),choice:{S:'Follow previous rain',F:'Predict opposite'},next:['decide '+n+' S','decide '+n+' F','auto '+n,'skill','map'],auto:'Delegate all remaining decisions to the installed rule.'});
}
try{boot()}catch(e){process.exitCode=1;emit({status:'stopped',reason:e.message})}
