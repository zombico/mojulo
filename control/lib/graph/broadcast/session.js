import {boardCall,matchCall,onAir,trackCalls} from './commentary.js';
import {raceEdit,raceFrame,screenAt} from '../stadium/race-director.js';
import {audienceResponse} from '../stadium/audience.js';

export function resetFeed(slot){

 slot.cue=null;
 slot.feed=[];
 slot.cursor=slot.event.type==='holo'?slot.api.seen.length:slot.api.state?.calls?.length||0;
}
export function sessionCue(slot,clip){
 const {event,api,edit,tape}=slot;
 const names=event.cfg.broadcast?.names;

 let time=slot.elapsed;
 if(tape){
  time=slot.sample.t;
  if(slot.callEdit!==edit){
   slot.callEdit=edit;
   slot.feed=trackCalls(tape,names,edit.highlight);
  }
 }else{
  const board=event.type==='holo',history=board?api.seen:api.state.calls;
  if(slot.cursor>history.length){slot.cursor=0;slot.feed=[]}
  while(slot.cursor<history.length){
   const item=history[slot.cursor++];
   if(!board&&clip&&item.f!==clip.frame)continue;
   const call=board?boardCall(item,time,api.line.at(-1),api.resultReason()):
    matchCall(item,names,time-(api.state.f-item.f)/60);
   if(call)slot.feed.push(call);
  }
 }
 const start=tape?(clip?.start??edit.span[0]):0;
 return slot.cue=onAir(slot.feed,time,start);
}

export function cueHighlight(reel,active,style,reduced){
 const r=reel,c=r.clips[r.index];
 r.age=0;r.revealed=false;active.live=null;
 if(active.tape){
  active.edit=raceEdit(active.tape,style,!!c.highlight,reduced);
  active.elapsed=screenAt(active.edit,c.start);
  active.sample=raceFrame(active.tape,active.edit,active.elapsed);
  r.duration=screenAt(active.edit,c.out)-active.elapsed;
 }else if(active.api.cue){
  active.api.cue(c);r.duration=c.duration;
 }else{
  const delta=Math.round(c.start*60)-active.api.state.f;
  if(delta>0)active.api.run(delta/60);
  active.step(active.elapsed);
  active.response=audienceResponse();
  r.duration=c.out-c.start;
 }
}

// A replay never owns a result. Only the primary simulation speaks to the shell.
export async function connectLevel(event,win){
 const {wire}=event.cfg;
 const init=await new Promise(resolve=>{
  const finish=data=>{clearTimeout(timer);win.removeEventListener('message',receive);resolve(data)};
  const timer=setTimeout(()=>finish(null),1500);
  function receive({source,data}){
   if(source===win.parent&&data?.moj===wire.init&&data.contractVersion===wire.version)finish(data);
  }
  win.addEventListener('message',receive);
  win.parent.postMessage({moj:wire.ready,contractVersion:wire.version,levelRef:event.type},'*');
 });
 if(!init)return null;
 // A directed export always has computer seats, including when a shell
 // supplies a default player count. Keep the simulation and tape identical.
 const params={...init.params?.[event.type],players:0};
 init.params={...init.params,[event.type]:params};
 for(const k of ['seed','level','register']){
  if(params[k]!=null&&params[k]!==event.cfg[k]){
   event.cfg[k]=params[k];
   event.clips=[];
  }
 }
 let sent=false;
 return {init,parent:{postMessage(msg){
  if(!sent&&msg.moj===wire.outcome){sent=true;win.parent.postMessage(msg,'*')}
 }}};
}
