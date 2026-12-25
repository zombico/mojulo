import {readFileSync,writeFileSync} from 'node:fs'
import {createWorld,openWorld} from './index.mjs'
import {createInterface} from 'node:readline/promises'
const [save,...args]=process.argv.slice(2)
const help=`node world/cli.mjs SAVE COMMAND
render NEW.svg [EXIT] | init [FILE.json] | look | play | walk REGION | learn FROM SKILL | review | step DESTINATION | pilot
offer W|E | accept W|E | turn W|E | report NAME 0|1
In play, type help or quit. B Bellwater / V Violet Channel / R RIVER`
function command([op,x,y],s){
 const n={learn:2,walk:1,step:1,review:0,pilot:0,offer:1,accept:1,turn:1,report:2}
 if(!Object.hasOwn(n,op)||n[op]!==Number(x!==undefined)+Number(y!==undefined)) throw Error(help)
 const tick=s.tick
 if(op==='learn')return {op,tick,from:x,skill:y}
 if(['offer','accept','turn','report'].includes(op)){
  if(s.context.kind!=='river') throw Error('Travel to RIVER first')
  if(op==='report'&&!['0','1'].includes(y)) throw Error(help)
  const fields=op==='report'?{who:x,value:y==='1'}:op==='accept'?{by:x}:{to:x}
  return {op:'river',tick,cmd:{op,rev:s.local.rev,...fields}}
 }
 return x?{op,tick,to:x}:{op,tick}
}
async function main(){
 if(!save||save==='--help'||!args.length)return console.log(help)
 const init=args[0]==='init'
 if(init && args.length>2) throw Error(help)
 const world=init?createWorld(save,args[1]?JSON.parse(readFileSync(args[1],'utf8')):undefined):openWorld(save)
 async function render([,file,focus,...extra]){
  if(!file?.endsWith('.svg')||extra.length)throw Error(help)
  const {svg}=await world.render({focus})
  writeFileSync(file,svg,{flag:'wx'})
  console.log(JSON.stringify({file,tick:world.current.tick}))
 }
 if(args[0]==='render') return render(args)
 let s=world.current
 function act(words){
  if(words.length>3)throw Error(help)
  if(words.length===1&&words[0]==='look')s=world.look()
  else s=world.act(command(words,s))
 }
 if(args[0]!=='play'){
  if(!init && (args.length!==1||args[0]!=='look'))act(args)
  return console.log(JSON.stringify(s))
 }
 const rl=createInterface({input:process.stdin,output:process.stdout})
 console.log(help)
 try{
  for(;;){
   console.log(s.at, '· turn',s.tick,'· gas',s.gas)
   console.dir(s.context)
   console.dir(s.local,{depth:null})
   const line=(await rl.question('world > ')).trim()
   if(line==='quit')break
   if(line==='help'){console.log(help);continue}
   try{const words=line.split(/\s+/); if(words[0]==='render')await render(words);else act(words)}catch(e){console.error(e.message)}
  }
 }finally{rl.close()}
}
main().catch(e=>{console.error(JSON.stringify({ok:false,error:e.message}));process.exitCode=1})
