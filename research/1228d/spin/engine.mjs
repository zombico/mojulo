import {readFileSync} from 'node:fs'
export const requests=JSON.parse(readFileSync(new URL('./requests.json',import.meta.url)))
export const ids=Array.from({length:9},(_,i)=>i)
export const groups={P:[[0,1,2],[3,4,5],[6,7,8]],S:[[0,3,6],[1,4,7],[2,5,8]]}
export function build(batches){
 const w={feed:[],trim:[],adjust:[]}
 for (const batch of batches) {
  const bus=w.adjust.push(0)-1
  for(const i of batch) {
   if(w.feed[i]!==undefined)throw Error('duplicate approach')
   w.feed[i]=bus
   w.trim[i]=0
  }
 }
 if(ids.some(i=>w.feed[i]===undefined))throw Error('missing approach')
 return w
}
export function leads(w){return ids.map(i=>4+w.trim[i]+w.adjust[w.feed[i]])}
export function fly(w,i,landing,reaction){
 const flare=landing-leads(w)[i], ready=flare+reaction
 return Array.from({length:landing+1},(_,t)=>[t,landing-t,+(t>=flare),+(t>=ready),t===landing?(ready<=t?'caught':'missed'):'falling'])
}
export function apply(w,cmd){
 if(cmd==='ship')return 'sealed'
 if(cmd==='play')return leads(w)
 if(typeof cmd!=='string'||! /^(trace [0-8]|(trim|push) [0-8] [+-]?[0-4])$/.test(cmd))return 'invalid'
 const [op,k,d]=cmd.split(' '), i=Number(k)
 if(op==='trim'){w.trim[i]+=Number(d);return [i]}
 if(op==='push')w.adjust[w.feed[i]]+=Number(d)
 return ids.filter(j=>w.feed[i]===w.feed[j])
}
export function play(act,batches,[name,targets,lead],budget){
 const w=build(batches),log=[]
 let sealed=false
 while(log.length<budget&&!sealed){
  const cmd=act(structuredClone({targets,lead,gas:budget-log.length,log}))
  const result=apply(w,cmd)
  log.push({cmd,result});sealed=cmd==='ship'
 }
 const got=leads(w)
 const ok=sealed&&ids.every(i=>got[i]===(targets.includes(i)?lead:4))
 return {name,budget,ok,sealed,gas:log.length,log,got}
}
