// One local project per working directory. No installation or running server.
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {createWorld} from './control/lib/world/contracts.js'
import {createClocks} from './control/lib/world/clocks.js'
import {machine} from './docs/pcb-04/engine.mjs'
import {validate,evaluateSite} from './research/pcb-integration-01/site.mjs'
import {draw} from './research/pcb-integration-01/map.mjs'

const file='settlement.json', lock='.settlement.lock'
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
const version=hash(['./pcb.mjs','./research/pcb-integration-01/site.mjs','./docs/pcb-04/engine.mjs',
  './control/lib/world/contracts.js','./control/lib/world/clocks.js'].map(p=>fs.readFileSync(new URL(p,import.meta.url),'utf8')))
const menu={
  purpose:'Local coastal map editor. JSON input on standard input. Coordinates in grid cells, elevations in metres. This is fictional terrain.',
  create:'node pcb.mjs create < site.json  | saves the initial local project and writes map-1.svg',
  schema:{name:'text up to 48',story:'text up to 220',tide:'number',points:'2..20 objects {id,label,x,y,z}. Unique lowercase slug id up to 20, label up to 30. Unique integer cells x=0..12 west to east, y=0..8 shore to inland. z is elevation.',
    paths:'arrays [id,id,interior elevation]. Undirected. A path and both endpoints must be strictly above tide. Crossings do not connect.',trip:'[startId,endId]. Route minimizes number of paths. All heights -10..100.'},
  show:'node pcb.mjs show  | current project, revision, route and last evidence',
  preview:'node pcb.mjs preview REV < patch.json  | temporary change, writes a separate forecast SVG',
  edit:'node pcb.mjs edit REV < patch.json  | commit to this local project only',
  patch:'Object with any of tide, trip, story, heights (object by point id), decks (object by zero-based path index). REV is current integer revision.',
  render:'node pcb.mjs render  | regenerate saved map',
  history:'node pcb.mjs history  | accepted edits and causes',
  limits:'Fixed graph after creation. Each request allows at most 71 rule calls. No live weather or physical safety claims.'}
function read(){
  if(!fs.existsSync(file))return null
  const {data,checksum}=JSON.parse(fs.readFileSync(file))
  if(checksum!==hash(data)||data.version!==version)throw Error('Unverified project or changed program. Restore matching source and project.')
  return data
}
function patch(site,p){
  const s=structuredClone(site)
  for(const [k,v] of Object.entries(p)){
    if(['tide','trip','story'].includes(k))s[k]=v
    else if(['heights','decks'].includes(k)&&v&&typeof v==='object'&&!Array.isArray(v)){
      for(const [id,n] of Object.entries(v)){
        if(k==='heights'){
          const point=s.points.find(q=>q.id===id)
          if(!point)throw Error('Unknown point '+id)
          point.z=n
        }else{
          if(!/^\d+$/.test(id)||!Object.hasOwn(s.paths,id))throw Error('Unknown path '+id)
          s.paths[id][2]=n
        }
      }
    }else throw Error('Unsupported edit '+k)
  }
  validate(s)
  return s
}
function run(command,rev,input){
  const old=read(), base=old?.revision??0
  if(!command||command==='help')return {revision:base,...menu}
  if(command==='create'&&old)throw Error('Project already exists')
  if(command!=='create'&&!old)throw Error('No local project. Run node pcb.mjs for help.')
  if(command==='history')return old.history
  if(command==='show')return old
  if(command==='render')return render(old,false)
  if(!['create','edit','preview'].includes(command))throw Error('Unknown command')
  if(old&&String(base)!==rev)throw Error('Stale revision. Current '+base)
  const site=old?patch(old.site,input):input
  validate(site)
  if(old&&hash(site)===hash(old.site))return {...render(old,command==='preview'),unchanged:true,ran:[]}
  const owner=createWorld({world:site.name,epoch:String(base),resources:{project:{site:old?.site??null}},
    validate:r=>validate(r.project.site)})
  const view=owner.fork([{resource:'project',field:'site',value:site}])
  const clock=createClocks({owner,spacing:0,initial:null,step:(_,tick,resources)=>resources.project.site.tide})
  clock.open()
  const handle=clock.branch(view), privateRun=command==='preview'
  const next=owner.preview(view).project.site
  const {rules,facts}=evaluateSite(next)
  const {answers,trace}=machine(rules,old?.trace)(facts)
  const ran=trace.filter(x=>x.ran).map(x=>x.key)
  if(ran.length>71)throw Error('Budget exhausted')
  clock.think(ran.length)
  if(privateRun){clock.forecast(handle,1);clock.close()}
  else if(!clock.commit(handle).receipt.ok)throw Error('Rejected by owner')
  const revision=base+owner.snapshot().revision
  const {world,cognitive,speculative}=clock.status()
  const event={revision,base,change:old?input:'created',ran,reused:trace.length-ran.length,
    clocks:{world,cognitive,speculative},causes:trace.filter(x=>x.trigger).map(x=>[x.key,x.trigger])}
  const data={version,revision,site:next,answers,trace,history:[...old?.history??[],event]}
  if(!privateRun){
    fs.writeFileSync(lock+'.tmp',JSON.stringify({data,checksum:hash(data)}))
    fs.renameSync(lock+'.tmp',file)
  }
  return {...render(data,privateRun),...event}
}
function render(data,preview){
  const {site,revision,answers}=data
  const map=preview?'forecast-'+revision+'-'+hash(site).slice(0,8)+'.svg':'map-'+revision+'.svg'
  fs.writeFileSync(map,draw(site,answers,revision,preview))
  return {map,revision,preview,tide:site.tide,route:JSON.parse(answers.route),
    closed:site.paths.filter((_,i)=>!answers['open:'+i]),wet:site.points.filter(p=>!answers['dry:'+p.id]).map(p=>p.id)}
}
const [command,rev]=process.argv.slice(2)
let held=false, input
try{
  if(['create','edit','preview'].includes(command))input=JSON.parse(fs.readFileSync(0,'utf8'))
  if(['create','edit'].includes(command)){fs.closeSync(fs.openSync(lock,'wx'));held=true}
  console.log(JSON.stringify(run(command,rev,input),null,2))
}catch(e){console.error(JSON.stringify({error:e.message,help:'node pcb.mjs'}));process.exitCode=1}
finally{if(held&&fs.existsSync(lock))fs.unlinkSync(lock)}
