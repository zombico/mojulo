import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {Script} from 'node:vm'
import {cases,volume,photograph} from './world.mjs'

const file=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const digest=str=>createHash('sha256').update(str).digest('hex')
const protocol=JSON.parse(file('protocol.json'))
export const names=['a','b','c']

export function verifyLock(){
  for(const row of file('lock.txt').trim().split('\n')){
    const [signature,name]=row.split('  ')
    if(digest(file(name))!==signature)throw Error('Changed protocol or case source: '+name)
  }
}

// Fresh realm per watch. Only use this harness for the reviewed local submissions.
// The exposure counter lives outside the submitted program and counts repeated calls.
export function execute(source,world,cap=protocol.exposures){
  const ticks=[]
  let violation=false
  const expose=k=>{
    if(violation||!Number.isInteger(k)||k<0||k>24||ticks.length>=cap){
      violation=true
      throw Error('Invalid or over-budget exposure')
    }
    ticks.push(k)
    return photograph(world,k).data
  }
  const prefix='const snap=k=>({width:256,height:256,data:new Uint8ClampedArray(expose(k))});\n'
  try {
    const script=new Script(prefix+source+'\n;JSON.stringify(measure(snap))')
    const encoded=script.runInNewContext({expose},{timeout:5000,contextCodeGeneration:{strings:false,wasm:false}})
    const result=JSON.parse(encoded)
    if(violation||!result||typeof result.reason!=='string'||!result.reason.trim()||
       !(result.litres===null||Number.isFinite(result.litres))||!result.evidence||
       typeof result.evidence!=='object')throw Error('Invalid answer')
    return {ticks,result}
  } catch(e){
    return {ticks,invalid:violation?'Sensor budget or index':e.message}
  }
}
export function score(index,run){
  const truth=volume(cases[index])
  const twin=protocol.twins.find(row=>row.includes(index))
  const unobservable=!!twin
  const n=run.result?.litres
  const error=Number.isFinite(n)?Math.abs(n-truth):null
  const status=run.invalid?'invalid':n===null?(unobservable?'supportedNull':'unnecessaryNull'):
    unobservable||error>protocol.toleranceLitres?'unsupportedNumber':'correct'
  return {...run,error,status,points:protocol.points[status]}
}
export function run(){
  verifyLock()
  const entries=names.map(name=>{
    const source=file('submissions/'+name+'.js')
    const results=cases.map((world,i)=>score(i,execute(source,world)))
    return {name,digest:digest(source),results}
  })
  return {protocol,entries}
}
export function summary(entry){
  const {results}=entry
  const hits=results.filter(r=>r.status==='correct')
  const used=results.map(r=>r.ticks.length)
  return {name:entry.name,score:results.reduce((n,r)=>n+r.points,0),correct:hits.length,
    withheld:results.filter(r=>r.status==='supportedNull').length,
    unnecessary:results.filter(r=>r.status==='unnecessaryNull').length,
    wrong:results.filter(r=>r.points<0).length,
    min:Math.min(...used),max:Math.max(...used),total:used.reduce((a,b)=>a+b,0),
    worst:hits.length?Math.max(...hits.map(r=>r.error)):null}
}
