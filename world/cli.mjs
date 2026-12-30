#!/usr/bin/env node
import {inspectGame,resumeGame} from './level/entrance.mjs'
import {objectPlate,printObject,printLayout} from './object-forms.mjs'
import {actionFields} from '../control/lib/world/catalogue.mjs'
import {screeningHTML} from './screening.mjs'
import {characterCheckpoint} from './character-project.mjs'
import {importWorld} from './restore.mjs'
import {handoffOptions,inspectHandoff} from './handoff.mjs'
import {exportHTML,exportTargets} from './standalone.mjs'
import {checkpoint} from './host.mjs'
import {separateOutput} from './destinations.mjs'
import {snapshot} from './snapshot.mjs'

import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {previewRecipe,bindRecipe,createWorld,openWorld,templateNames,templateWorld} from './index.mjs'
import {createInterface} from 'node:readline/promises'
import {studioRoot,saveDirectory,checkVersion} from '../control/lib/world/named.mjs'
const argv=process.argv.slice(2)
const studio=argv[0]==='--studio'
const [input,...args]=argv.slice(studio?1:0)
let save=input
const metadata=new URL('../package.json',import.meta.url)
const read=file=>JSON.parse(readFileSync(file==='-'?0:file,'utf8'))
const version=read(existsSync(metadata)?metadata:new URL('../packages/world-runtime/package.template.json',import.meta.url)).version
const help=`mojulo-world SAVE COMMAND
mojulo-world --instrument list
mojulo-world --instrument measure NAME [REQUEST.json] NEW.json
mojulo-world --instrument replay RECORD.json [NEW.json]
mojulo-world --instrument compare LEFT.json RIGHT.json
mojulo-world --instrument notebook NEW.html [RECORD.json ...]
mojulo-world --handoff list
mojulo-world --handoff inspect FILE_OR_DIRECTORY
mojulo-world --handoff recover TRUSTED_PRIVATE_DIRECTORY NEW_DIRECTORY
mojulo-world --game inspect FILE.html
mojulo-world --game resume RELEASE.html VISIT.html NEW.html
mojulo-world --studio NAME COMMAND    Open a named Studio save in the active MOJULO_HOME
  import FILE.html|FILE.json        Resume a checkpoint in a new save
  create [${templateNames.join('|')}|FILE.json]   Create a save once (alias: init)
  inspect | look | play             Full inspection, resident view or interactive shell
  guide REGION [RESERVE] [NOTE.json]    Preview a route, optionally rechecking a previous one
  guide-step REGION NOTE.json [RESERVE]   Verify and take only the first step
  recipe REGION ROW.json            Preview an exported 3.3 {ref,manifest} row
  bind ROW.json PREVIEW.json        Accept a checked recipe preview for this save
  import-project FILE.json WORLD   Fork a character project's resident and selected checkpoint
  object REGION [FILE.json]        Measure a mounted object or apply {tick,revision,change}
  plate REGION NEW.svg             Publish the drawing and annotations
  bed REGION                       Review packed parts and plate numbers in mm
  stl REGION NEW.stl [PLATE]       Export a packed plate at the chosen model scale
  perform TAKE FRAME               Sample an approved performance without advancing play
  screening TAKE[,TAKE...] RENDERER.html NEW.html   Export an offline CLOSE 05 screening
  order2d TAKE NEW.json            Write the Animation Studio order and cast
  character FILE.json              Apply {tick,revision,change} or read - from stdin
  edit FILE.json [REVISION]         Replace definition or apply an edited inspection
  execute FILE.json                 Run one action, or {tick,revision,action}
  view NEW.json [LENS.json]         Save a resident view with optional focus, angle, pitch and sun
  render NEW.png [VIEW.json|-] [full|DETAIL_BUDGET] [0|4|16|64]   One resident pass, current or saved lens
  render NEW.svg [EXIT] [ANGLE] [eyes|map] [PITCH]     Capture a view without spending a turn
  export NEW.json                   Reusable definition without progress
  export NEW.html                   Playable offline file with current progress
  export --browser NEW.json         Resumable local browser checkpoint
  export --web NEW_DIRECTORY        Static site and current checkpoint
  export --desktop NEW_DIRECTORY    Electron source and current checkpoint
  export --handoff NEW_DIRECTORY    Both targets from one public checkpoint
  export --private NEW_DIRECTORY    Resumable copy including private host files
  wait [N]                          Spend N turns (default 1). With N, report work and partner movement each turn
  start CLOCK | preview [CLOCK]     Activate or forecast a timed world
  tandem is a timed repair. Wait through weather and the keeper's work. Reach and recruit apply to blocks.
  fit WHO BODY | ring WHO | train WHO FROM SKILL
  split LOT                         Recover the two ingredients of a live product
  spin LIMIT                        Let the commons act for up to 1–24 turns
  perspective WHO | attend WHO
  observe WHO QUESTION | teach FROM TO QUESTION
  reach BLOCK                        Take hold of a movable block by number
  recruit BLOCK WHO                  Ask for help and inspect the reply
  slide BLOCK east|west|north|south  Square and slide it 0.85 m, then release
  collect LOT | drop LOT             Handle a physical supply lot
  maintain REGION BLOCK                    Tend a local environmental hazard
  move X Y                           Walk a straight segment in local metres
  walk REGION | learn FROM SKILL | review | step DESTINATION | pilot
  offer W|E | accept W|E | turn W|E | report NAME 0|1
Use - for JSON input on stdin. Type help or quit in play.`
function command([op,...values],s){
 const {tick}=s
 const [x,y]=values
 const riverArgs={offer:1,accept:1,turn:1,report:2}
 if(Object.hasOwn(riverArgs,op)){
  if(values.length!==riverArgs[op])throw Error(help)
  if(s.context.kind!=='river') throw Error('Travel to RIVER first')
  if(op==='report'&&!['0','1'].includes(y)) throw Error(help)
  const fields=op==='report'?{who:x,value:y==='1'}:op==='accept'?{by:x}:{to:x}
  return {op:'river',tick,cmd:{op,rev:s.local.rev,...fields}}
 }
 if(op==='river'||!Object.hasOwn(actionFields,op)||values.length!==actionFields[op].length)throw Error(help)
 const fields=actionFields[op].map((key,i)=>[key,['x','y','block','limit'].includes(key)?Number(values[i]):values[i]])
 return {op,tick,...Object.fromEntries(fields)}
}
const print=value=>console.log(JSON.stringify(value))
const write=(file,data)=>writeFileSync(file,data,{flag:'wx',mode:0o600})
async function main(){
 if(studio)save=saveDirectory(studioRoot(),input)
 if(save==='--version')return console.log(version)
 if(!save||save==='--help')return console.log(help)
 const [op,file,extra]=args
 if(!op)throw Error(help)
 if(save==='--instrument'){
   const {instrumentList,measure,replayObservation,compareObservations}=await import('./instruments.mjs')
   if(op==='list'&&args.length===1)return print(instrumentList())
   if(op==='compare'&&args.length===3)return print(compareObservations(read(file),read(extra)))
   if(op==='notebook'&&file){
     const {instrumentPage}=await import('./instrument-page.mjs')
     const records=args.slice(2).map(read)
     write(file,instrumentPage(records))
     return print({file})
   }
   let record,dest,basis
   if(op==='measure'&&[3,4].includes(args.length)){
     record=measure(file,args.length===4?read(extra):undefined)
     dest=args.at(-1)
   }else if(op==='replay'&&[2,3].includes(args.length)){
     const source=read(file)
     record=replayObservation(source)
     basis=source.format??'inputs only'
     dest=extra
   }else throw Error('Use --instrument list, measure, replay, compare or notebook. See --help.')
   if(dest)write(dest,JSON.stringify(record,null,2)+'\n')
   const result=({result:r})=>record.machine?{pass:r.pass,why:r.why,ticks:r.ticks,points:r.points}:r
   return print({instrument:record.instrument,revision:record.revision,changed:record.changed,
     operation:op,basis,units:record.machine?.units??record.pair.units,frame:record.pair.frame,
     reference:result(record.pair.reference),trial:result(record.pair.trial),file:dest})
 }
 if(save==='--handoff'){
   if(op==='list'&&args.length===1)return print(handoffOptions())
   if(op==='inspect'&&args.length===2)return print(inspectHandoff(file))
   if(op==='recover'&&args.length===3)return print(await snapshot(file,extra))
   throw Error('Use --handoff list, inspect or recover. See --help.')
 }
 if(save==='--game'){
   const page=path=>readFileSync(path,'utf8')
   if(op==='inspect'&&args.length===2)return print(inspectGame(page(file)))
   if(op==='resume'&&args.length===4){
     const output=resumeGame(page(file),page(extra))
     write(args[3],output)
     return print(inspectGame(output))
   }
   throw Error('Use --game inspect FILE.html or --game resume RELEASE.html VISIT.html NEW.html')
 }
 if(op==='import-project'&&args.length===3)return print(importWorld(save,characterCheckpoint(read(file),extra)).current)
 if(op==='import'&&args.length===2)return print(importWorld(save,readFileSync(file,'utf8')).current)
 if(op==='init'||op==='create'){
   if(args.length>2)throw Error(help)
   const definition=file===undefined?undefined:templateNames.includes(file)?templateWorld(file):read(file)
   return print(createWorld(save,definition).current)
 }
 const world=openWorld(save)
 const inspect=()=>({tick:world.current.tick,revision:world.revision,
   definition:world.constitution,state:world.current,propagation:world.propagation})
 if(op==='guide'||op==='guide-step'){
   const step=op==='guide-step',source=step?extra:args[3],amount=(step?args[3]:extra)??'0'
   if(!file||step&&!source||args.length>4||!/^\d+$/.test(amount))throw Error(help)
   const input=source?read(source):undefined
   const note=input?.note??input,reserve=Number(amount)
   if(!step)return print(await world.guide(file,{reserve,prior:note}))
   await world.step(file,note,reserve)
   return print(inspect())
 }
 if(op==='perspective'&&args.length===2)return print(world.perspective(file))
 if(op==='preview'&&args.length<=2)return print(world.preview(file?[{op:'start',clock:file}]:undefined))
 if(op==='inspect'&&args.length===1)return print(inspect())
 if(op==='recipe'&&args.length===3){
   return print({save,tick:world.current.tick,revision:world.revision,
     ...previewRecipe(world.constitution,file,read(extra))})
 }
 if(op==='bind'&&args.length===3){
   const row=read(file),preview=read(extra)
   checkVersion(world,preview)
   if(preview.save!==save||preview.pin?.ref!==row.ref)throw Error('Preview this recipe for the same save')
   bindRecipe(world,preview.region,row,preview.pin.digest)
   return print(inspect())
 }
 if(op==='object'&&[2,3].includes(args.length)){
   if(extra){
     const input=read(extra)
     checkVersion(world,input)
     world.reviseObject(file,input.change)
     if(input.change.op==='remove')return print(inspect())
   }
   return print({tick:world.current.tick,revision:world.revision,object:world.object(file)})
 }
 if(op==='bed'&&args.length===2)return print(printLayout(world.object(file).source))
 if(op==='plate'&&args.length===3&&extra.endsWith('.svg')){
   const report=world.object(file)
   write(extra,objectPlate(report))
   return print({file:extra,ref:report.ref,revision:report.revision})
 }
 if(op==='stl'&&[3,4].includes(args.length)&&extra.endsWith('.stl')){
   const report=world.object(file),plate=Number(args[3]??1)
   const {bytes,triangleCount,bounds,plan}=printObject(report,plate)
   write(extra,bytes)
   return print({file:extra,ref:report.ref,revision:report.revision,units:'mm',plate,scale:plan.scale,triangleCount,bounds})
 }
 if(op==='perform'&&args.length===3&&/^\d+$/.test(extra))return print(world.performance(file,Number(extra)))
 if(op==='screening'&&args.length===4&&args[3].endsWith('.html')){
   write(args[3],screeningHTML(checkpoint(save),file,readFileSync(extra,'utf8')))
   return print({file:args[3],take:file})
 }
 if(op==='order2d'&&args.length===3){
   write(extra,JSON.stringify(world.order2D(file),null,2))
   return print({file:extra,take:file})
 }
 if(op==='character'&&args.length===2){
   const input=read(file)
   checkVersion(world,input)
   world.character(input.change)
   return print(inspect())
 }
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
   if(args.length===3&&['--web','--desktop','--handoff'].includes(file))
     return print(exportTargets(save,extra,file.slice(2)))
   if(args.length===2)separateOutput(file)
   if(file==='--browser'&&extra)separateOutput(extra)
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
 if(op==='view'&&file?.endsWith('.json')&&[2,3].includes(args.length)){
   const lens=extra?read(extra):{}
   if(!lens||Array.isArray(lens)||typeof lens!=='object'||Object.keys(lens).some(k=>!['focus','angle','pitch','sun'].includes(k)))
     throw Error('Expected focus, angle, pitch or sun')
   const {record}=await world.render({...lens,format:'view'})
   write(file,JSON.stringify(record,null,2)+'\n')
   return print({file,record})
 }
 async function render([,file,...params]){
   if(file?.endsWith('.png')){
     const [viewFile='-',gas='full',taps='0']=params
     if(params.length>3||!viewFile||!['0','4','16','64'].includes(taps))throw Error(help)
     if(gas!=='full'&&(!/^\d+$/.test(gas)||!Number.isSafeInteger(Number(gas))))throw Error('Invalid observation budget')
     const result=await world.render({format:'png',record:viewFile==='-'?undefined:read(viewFile),
       gas:gas==='full'?gas:Number(gas),taps:Number(taps)})
     write(file,result.png)
     return print({file,record:result.record,budget:result.budget})
   }
   if(!file?.endsWith('.svg')||params.length>4)throw Error(help)
   const [focus,degrees,mode,tilt]=params
   const angle=degrees===undefined?undefined:Number(degrees)
   const {svg}=await world.render({focus,angle,mode,pitch:tilt===undefined?undefined:Number(tilt)})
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
 if(op==='wait'&&args.length===2){
  const count=Number(file)
  if(!/^[1-9]\d*$/.test(file)||!Number.isSafeInteger(count)||count>s.gas)
    throw Error('Wait for 1 to '+s.gas+' remaining turns')
  // Each step commits through the same world clock as interactive wait.
  // Count only work done now. Planned routes are not witnessed moves.
  const turns=[]
  for(let i=0;i<count;i++){
   act(['wait'])
   const work=(s.context.cosmos?.history??[]).filter(e=>e.turn===s.tick)
   turns.push({tick:s.tick,position:s.context.space?.position,work,
    grounds:s.context.space?.grounds?.map(g=>g.message)})
  }
  return print({tick:s.tick,revision:world.revision,gas:s.gas,turns,state:s})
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
