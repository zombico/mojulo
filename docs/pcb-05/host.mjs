import {machine,full} from '../pcb-04/engine.mjs'
import {rules,tour,places} from '../pcb-04/tour.mjs'

// No case labels, expected answers or prior records cross this interface.
export function install(instrument){
 const program=rules()
 if(instrument)for(const town of places){
   const key=town+'.go', original=program[key]
   program[town+'.extra']=read=>{
     const v=instrument(town,read)
     if(!['pass','hold','unknown'].includes(v))throw Error('Invalid inspection verdict')
     return v
   }
   program[key]=read=>{
     const base=original(read),v=read(town+'.extra')
     return base!=='Play'?base:v==='pass'?base:v==='hold'?'Hold · early cue':'Hold · unknown'
   }
 }
 const evaluate=machine(program)
 return facts=>{
   const row=evaluate(facts)
   const check=full(program,facts)
   for(const key of Object.keys(check))if(!Object.is(row.answers[key],check[key]))throw Error('Mismatch on '+key)
   return row
 }
}
export function performance(){
 const step=tour()
 let last
 return (feeds,beat,lag)=>{
   const patch={}
   if(!last||beat!==last)patch['shared.beat']=beat
   if(!last)patch['B.fixed']=null
   const row=step(['performance',{'B.lag':lag},Object.keys(patch).length?patch:null])
   last=beat
   const facts={...row.facts,feeds:JSON.stringify(feeds.map(f=>f.id))}
   for(const f of feeds)for(const field of ['venue','destination','active','medium','samples']){
     facts['feed.'+f.id+'.'+field]=field==='samples'?JSON.stringify(f.samples):f[field]
   }
   return {revision:row.revision,facts}
 }
}

// Coordinator adapter for the old Boolean fixture. An early channel exists,
// but the old data contains no words. Keep its content unknown.
export function connectFlag(facts,town){
 const id='legacy-'+town
 if(!facts[town+'.sideCaption'])return facts
 const prefix='feed.'+id+'.'
 return {...facts,feeds:JSON.stringify([...JSON.parse(facts.feeds),id]),
   [prefix+'venue']:town,[prefix+'active']:true,[prefix+'destination']:'public',
   [prefix+'medium']:'caption',[prefix+'samples']:JSON.stringify([[0,null]])}
}
