import {readFileSync} from 'node:fs'
import {isDeepStrictEqual} from 'node:util'
import {catalog} from './studies.mjs'
import {read,report} from './tools.mjs'

const [command,arg,index,a,b]=process.argv.slice(2)
const json=()=>JSON.parse(readFileSync(arg||0,'utf8'))
function run(){
  if(command==='measure'){
    const {trace,start,end}=json()
    return read(trace,start,end)
  }
  const studies=catalog()
  if(command==='list')return studies.map(({id,title,runs})=>({id,title,tool:runs[0].tool,
    settings:runs.map(r=>r.setting),samples:runs[0].x.length}))
  if(command==='replay'){
    const saved=json()
    const study=studies.find(t=>t.id===saved.id)
    if(!study||saved.format!=='science-rulers/1')throw Error('Unsupported reading')
    const checked=report(study,saved.index,saved.a,saved.b)
    if(!isDeepStrictEqual(saved,checked))throw Error('Reading or source changed. Review original before comparison.')
    return checked
  }
  if(command==='read'||command==='trace'){
    const study=studies.find(t=>t.id===arg)
    const j=Number(index??1)
    if(!study||!Number.isInteger(j)||!study.runs[j])throw Error('Choose a listed study and setting')
    const start=Number(a??0),end=Number(b??study.runs[j].x.length-1)
    return command==='trace'?{trace:study.runs[j],start,end}:report(study,j,start,end)
  }
  throw Error('Use list, read ID [setting [start end]], trace ID [setting [start end]], measure [file] or replay [file]')
}
console.log(JSON.stringify(run(),null,2))
