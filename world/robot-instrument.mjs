import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {Script,createContext} from 'node:vm'
import {lab,designs} from './instrument-files.mjs'
import {jobs,simulate} from '../research/1228d1/robotics/01/world.mjs'

const read=name=>readFileSync(new URL('../'+lab+name,import.meta.url),'utf8')
const digest=s=>createHash('sha256').update(s).digest('hex')
function checked(name,manifest){
  const text=read(name)
  if(!read(manifest).split('\n').includes(digest(text)+'  '+name))throw Error('Changed Willowmere source '+name)
  return text
}
const protocol=JSON.parse(checked('protocol.json','lock.txt'))
for(const name of ['field.md','world.mjs','bench.mjs'])checked(name,'lock.txt')

const tasks={
  laundry:['Deliver five folded packets within the stack and extension limits.','item done ready depth tick',{depth:'mm',item:'packet'}],
  leaves:['Collect all 60 units across six strips.','bound loose row collected mode fresh tick',{collected:'model units'}],
  grove:['Read and report the target on a clear sight line.','x z cells fresh tick code',{x:'cell',z:'cell',range:'cells',view:'cells',cell:'4 m'}]
}

// Only reviewed package files supply code. An observation supplies catalogue IDs.
// Preserve the original bench's JSON boundary and reset both functions for every run.
function program(id){
  if(!designs.includes(id))throw Error('Choose a bundled design, e.g. before/a or after/c')
  const source=checked(id+'/design.js',id.split('/')[0]+'.sha256')
  return {id,source,hash:digest(source)}
}
function bind(program,name){
  const context=createContext({},{codeGeneration:{strings:false,wasm:false}})
  const run=script=>new Script(script).runInContext(context,{timeout:1000})
  run('"use strict";\n'+program.source)
  return (...args)=>JSON.parse(run('JSON.stringify('+name+'(...'+JSON.stringify(args)+'))'))
}

export function robotInstrument(job,body,controller){
  const j=jobs.indexOf(job)
  if(j<0||protocol.jobs[j]!==job)throw Error('Unknown Willowmere task')
  const hardware=program(body),policy=program(controller)
  const [objective,fields,units]=tasks[job]
  const design=bind(hardware,'build')(job)
  const identity={body:{id:body,source:hardware.hash,kit:design.kit,revision:digest(JSON.stringify(design))},
    controller:{id:controller,revision:policy.hash},sensors:fields.split(' '),objective,
    tickLimit:protocol.ticks[j],buildLimit:protocol.build,units:{tick:'decision',points:'assembly points',...units},
    intervention:protocol.changes[j]}
  const traces=[]
  const model={revision:protocol.revision,source:body===controller?hardware.hash:digest(hardware.hash+policy.hash),
    frame:job,units:{time:'decision ticks',cost:'assembly points'},assumptions:protocol.limits,
    observe({changed}){
      const act=bind(policy,'act'),observations=[]
      traces.push(observations)
      const result=simulate(job,structuredClone(design),(name,kit,obs,memory)=>{
        observations.push(structuredClone(obs))
        return act(name,kit,obs,memory)
      },changed)
      // A rejected move or a HOLD is a measured outcome. Never turn it into a pass.
      return {design,...result}
    }}
  return {model,identity,traces}
}
