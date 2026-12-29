import {Script,createContext} from 'node:vm'
import {simulate,jobs} from './world.mjs'
// For reviewed local research submissions. The VM resets state between jobs.
export function evaluate(source,job,changed=false){
  try{
    if(!jobs.includes(job))throw Error('unknown job')
    const context=createContext({}, {codeGeneration:{strings:false,wasm:false}})
    function call(s){
      return new Script(s).runInContext(context,{timeout:1000})
    }
    call('"use strict";\n'+source)
    const invoke=(name,...args)=>JSON.parse(call('JSON.stringify('+name+'('+args.map(a=>JSON.stringify(a)).join(',')+'))'))
    const design=invoke('build',job)
    const run=simulate(job,design,(...args)=>invoke('act',...args),changed)
    return {design,...run}
  }catch(e){return {pass:false,why:e.message,ticks:0,steps:[]}}
}
