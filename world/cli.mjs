#!/usr/bin/env node
import {importWorld} from './restore.mjs'
import {exportHTML} from './standalone.mjs'
import {checkpoint} from './host.mjs'
import {snapshot} from './snapshot.mjs'

import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {createWorld,openWorld,inheritanceWorld,workshopWorld,marketWorld,commonsWorld,ferryWorld,wharfWorld,schoolWorld,livingWorld} from './index.mjs'
import {createInterface} from 'node:readline/promises'
const [save,...args]=process.argv.slice(2)
const metadata=new URL('../package.json',import.meta.url)
const read=file=>JSON.parse(readFileSync(file==='-'?0:file,'utf8'))
const version=read(existsSync(metadata)?metadata:new URL('../packages/world-runtime/package.template.json',import.meta.url)).version
const help=`mojulo-world SAVE COMMAND
  import FILE.html|FILE.json        Resume a checkpoint in a new save
  create [harbour|prime|living|school|wharf|ferry|commons|market|workshop|inheritance|FILE.json]   Create a save once (alias: init)
  inspect | look | play             Full inspection, resident view or interactive shell
  edit FILE.json [REVISION]         Replace definition or apply an edited inspection
  execute FILE.json                 Run one action, or {tick,revision,action}
  render NEW.svg [EXIT] [ANGLE]     Capture a view without spending a turn
  export NEW.json                   Reusable definition without progress
  export NEW.html                   Playable offline file with current progress
  export --browser NEW.json         Resumable local browser checkpoint
  export --private NEW_DIRECTORY    Resumable copy including private host files
  wait | start CLOCK | preview [CLOCK]  Advance, activate or forecast a timed world
  fit WHO BODY | ring WHO | train WHO FROM SKILL
  split LOT                         Recover the two ingredients of a live product
  spin LIMIT                        Let the commons act for up to 1–24 turns
  perspective WHO | attend WHO
  observe WHO QUESTION | teach FROM TO QUESTION
  walk REGION | learn FROM SKILL | review | step DESTINATION | pilot
  offer W|E | accept W|E | turn W|E | report NAME 0|1
Use - for JSON input on stdin. Type help or quit in play.`
function command([op,x,y,z],s){
 if(op==='train'&&z)return {op,who:x,from:y,skill:z,tick:s.tick}
 if(op==='teach'&&z)return {op,from:x,to:y,question:z,tick:s.tick}
 if(z!==undefined)throw Error(help)
 const n={split:1,spin:1,attend:1,fit:2,ring:1,observe:2,wait:0,start:1,learn:2,walk:1,step:1,review:0,pilot:0,offer:1,accept:1,turn:1,report:2}
 if(!Object.hasOwn(n,op)||n[op]!==Number(x!==undefined)+Number(y!==undefined)) throw Error(help)
 const tick=s.tick
 if(op==='fit')return {op,who:x,body:y,tick}
 if(op==='ring')return {op,who:x,tick}
 if(op==='split')return {op,lot:x,tick}
 if(op==='spin')return {op,limit:Number(x),tick}
 if(op==='attend')return {op,who:x,tick}
 if(op==='observe')return {op,who:x,question:y,tick}
 if(op==='start')return {op,clock:x,tick}
 if(op==='learn')return {op,tick,from:x,skill:y}
 if(['offer','accept','turn','report'].includes(op)){
  if(s.context.kind!=='river') throw Error('Travel to RIVER first')
  if(op==='report'&&!['0','1'].includes(y)) throw Error(help)
  const fields=op==='report'?{who:x,value:y==='1'}:op==='accept'?{by:x}:{to:x}
  return {op:'river',tick,cmd:{op,rev:s.local.rev,...fields}}
 }
 return x?{op,tick,to:x}:{op,tick}
}
function checkVersion(world,input) {
  if(input.tick!==world.current.tick)throw Error('Stale tick')
  if(input.revision!==world.revision)throw Error('Stale revision')
}
const print=value=>console.log(JSON.stringify(value))
const write=(file,data)=>writeFileSync(file,data,{flag:'wx',mode:0o600})
async function main(){
 if(save==='--version')return console.log(version)
 if(!save||save==='--help')return console.log(help)
 const [op,file,extra]=args
 if(!op)throw Error(help)
 if(op==='import'&&args.length===2)return print(importWorld(save,readFileSync(file,'utf8')).current)
 if(op==='init'||op==='create'){
   if(args.length>2)throw Error(help)
   const definition=file==='inheritance'?inheritanceWorld():file==='workshop'?workshopWorld():file==='market'?marketWorld():file==='commons'?commonsWorld():file==='ferry'?ferryWorld():file==='wharf'?wharfWorld():file==='school'?schoolWorld():file==='living'?livingWorld():file==='harbour'?read(new URL('./harbour.json',import.meta.url)):
     file===undefined||file==='prime'?undefined:read(file)
   return print(createWorld(save,definition).current)
 }
 const world=openWorld(save)
 if(op==='perspective'&&args.length===2)return print(world.perspective(file))
 if(op==='preview'&&args.length<=2)return print(world.preview(file?[{op:'start',clock:file}]:undefined))
 const inspect=()=>({tick:world.current.tick,revision:world.revision,
   definition:world.constitution,state:world.current,propagation:world.propagation})
 if(op==='inspect'&&args.length===1)return print(inspect())
 if(op==='edit'&&file&&args.length<=3){
   const input=read(file)
   if(input?.definition)checkVersion(world,input)
   if(extra!==undefined&&extra!==String(world.revision))throw Error('Stale revision')
   world.edit(input?.definition??input)
   return print(inspect())
 }
 if(op==='execute'&&args.length===2){
   const input=read(file)
   if(input?.action)checkVersion(world,input)
   world.act(input?.action??input)
   return print(inspect())
 }
 if(op==='export'){
   if(args.length===2&&file.endsWith('.html')){
     write(file,exportHTML(save))
     return print({file,format:'html'})
   }
   if(file==='--browser'&&args.length===3&&extra.endsWith('.json')){
     const data=checkpoint(save)
     write(extra,JSON.stringify(data))
     return print({file:extra,tick:data.tick,revision:data.authorRevision})
   }
   if(file==='--private'&&args.length===3)return print(await snapshot(save,extra))
   if(args.length!==2||!file.endsWith('.json'))throw Error(help)
   write(file,JSON.stringify(world.constitution,null,2)+'\n')
   return print({file,revision:world.revision})
 }
 async function render([,file,focus,degrees,...more]){
   if(!file?.endsWith('.svg')||more.length)throw Error(help)
   const angle=degrees===undefined?undefined:Number(degrees)
   const {svg}=await world.render({focus,angle})
   write(file,svg)
   print({file,tick:world.current.tick})
 }
 if(op==='render')return render(args)
 let s=world.current
 function act(words){
  if(words.length>4)throw Error(help)
  if(words.length===1&&words[0]==='look')s=world.look()
  else s=world.act(command(words,s))
 }
 if(args[0]!=='play'){
  if(args.length!==1||op!=='look')act(args)
  return console.log(JSON.stringify(s))
 }
 if(args.length!==1)throw Error(help)
 const rl=createInterface({input:process.stdin,output:process.stdout})
 console.log(help)
 try{
  for(;;){
   console.log(s.at, '· turn',s.tick,'· gas',s.gas)
   console.dir(s.context)
   console.dir(s.local,{depth:null})
   const line=(await rl.question('world > ')).trim()
   if(line==='quit')break
   if(line==='inspect'){print(inspect());continue}
   if(line==='help'){console.log(help);continue}
   try{const words=line.split(/\s+/); if(words[0]==='render')await render(words);else act(words)}catch(e){console.error(e.message)}
  }
 }finally{rl.close()}
}
main().catch(e=>{console.error(JSON.stringify({ok:false,error:e.message}));process.exitCode=1})
