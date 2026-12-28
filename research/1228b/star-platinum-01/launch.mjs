// Local operator tool. The blind pilot sees only its brief, telemetry and optional image.
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {opening,play,measure,validate} from './world.mjs'
import {levels,chart} from './map.mjs'
const [dir,input,arm]=process.argv.slice(2)
if(!dir||!input)throw Error('Supply a fresh directory and init [A|B|C|D], or a JSON schedule')
const root=resolve(dir), path=name=>join(root,name)
const read=name=>JSON.parse(readFileSync(path(name),'utf8'))
function put(name,data){writeFileSync(path(name),data,{flag:'wx'})}
const visit=opening()
const brief=`You control the Vanguard from the instant the core scan ends. Your commission follows.

@goal

The site is (12,-98). You start at (12.001,-97.882), nearly still. Controls run at 60 Hz. Tick t applies at age (t+1)/60 seconds. Rhino has 65 armour. Its repeating cycle is age modulo 6.3 s. Auto-aim hits from anywhere. A shot does 1.89 during [2.25,5.58) of each cycle or 0.18 otherwise. Hold fire for one shot every 8 ticks. Start ready. Every shot adds .057 heat. On ticks with fire released heat falls .39/s. At 1 heat, lock for 1.43 s, cooling .64/s. No cooling while holding between shots outside lockout.

Just after cycle 2.25 s the mortar marks your position. At cycle >4.04 s it launches there, landing .94 s later. Inside 12.8 m costs 53 of your 100 HP. Movement is independent of firing. x,z stick capped to unit length, walk 14 m/s, boost 37 m/s. Velocity approaches requested velocity exponentially at 7.3/s. Boost starts full, drains .29/s, regains .23/s when unused. X limits ±75, Z from -125 to 283. Mast centred at (20,-110) has exclusion radius 6.3 m. Encounter stops immediately at clearance, death or 1134 ticks. Clearance cancels outstanding shells.

Each schedule uses up to 16 rows [firstTick,endExclusive,x,z,boost,fire]. Integer bounds 0..1134, stick components -1..1, switches 0 or 1. Gaps idle. Overlap combines fire by OR, last active nonzero stick supplies motion and boost. Clocks restart from the identical checkpoint for each attempt. Your first two schedules are rehearsals. Your third alone commits, with no retry. Judge your own path. All telemetry describes the end of a run. @chart`
let a,n=0
if(input==='init'){
  if(!['A','B','C','D'].includes(arm))throw Error('Invalid arm')
  mkdirSync(root,{recursive:false})
  put('arm.json',JSON.stringify(arm))
  a=arm
}else{
  a=read('arm.json')
  while(existsSync(path(n+'.json')))n++
  if(n>3)throw Error('Already committed')
}
const level=Math.min('ABCD'.indexOf(a),2), visual=a!=='D'
if(!n)put('brief.txt',brief.replace('@goal',levels[level]).replace('@chart',visual?'The diagram overlays observed values with aspirational bearings. Qualitative bearings indicate directions only.':''))
const rows=n?validate(JSON.parse(input)):null
const {actual,events}=n?play(visit,rows):{actual:measure(visit.state.run),events:[]}
const data={rows,actual,events}
put(n+'.json',JSON.stringify(data))
const caption=['Opening','Rehearsal 1','Rehearsal 2','Committed'][n]
if(visual)put(n+'.svg',chart(actual,level,caption))
console.log(caption,JSON.stringify({actual,events},(k,v)=>typeof v==='number'?+v.toFixed(5):v))
