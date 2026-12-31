import {readFileSync} from 'node:fs'
import {hash} from 'node:crypto'
import {gzipSync,gunzipSync} from 'node:zlib'
import {planMotion} from '../golden.mjs'
import {stageGem} from '../render/stage.mjs'

// A closed set of trusted modules. Actor input is always JSON data.
export const playerFiles=['math','pelvic-bridge','articulation','skin','mesh','trim','wardrobe','player']
function source(){
  const urls=new Map()
  for(const file of playerFiles){
    const raw=readFileSync(new URL('./'+file+'.mjs',import.meta.url),'utf8')
    const code=raw.replace(/from '\.\/(\S+)\.mjs'/g,(_,dep)=>{
      if(!urls.has(dep))throw Error('Unexpected motion dependency '+dep)
      return "from '"+urls.get(dep)+"'"
    })
    urls.set(file,'data:text/javascript;base64,'+Buffer.from(code).toString('base64'))
  }
  return urls.get('player')
}
const point=(v,n=3)=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite)
const valid=ok=>{if(!ok)throw Error('Invalid stage motion')}
export function addMotion(stages,definition,{region,actors,stride,camera},policy){
  const values=Object.values(stages??{}),base=values.find(a=>a.body)??values[0]
  valid(base&&values.every(a=>a.choices?.[region]&&a.choices[region].every(c=>c.lights.length>=1&&c.lights.length<=2))&&
    (values.length===1||values.every(a=>a.matter?.base===base.id)))
  valid(Array.isArray(actors)&&actors.length>0&&actors.length<=4&&Number.isInteger(stride)&&stride>=1&&stride<=12)
  valid(point(camera?.pos)&&point(camera?.target)&&camera.vfov>=15&&camera.vfov<=100&&Number.isFinite(camera.vfov))
  const ids=actors.map(a=>a.id)
  valid(new Set(ids).size===actors.length)
  for(const {id,body,frames} of actors){
    valid(Object.hasOwn(definition.inhabitants,id)&&definition.inhabitants[id].at===region&&
      typeof id==='string'&&body.joints&&body.views?.length===1&&body.rest&&
      Array.isArray(frames)&&frames.length===24*stride+1)
    for(const f of frames)valid(point(f.at)&&Number.isFinite(f.yaw)&&Object.keys(body.rest).every(k=>point(f.pose[k]))&&
      ['L','R'].every(s=>point(f.feet[s].at,2)&&typeof f.feet[s].down==='boolean'))
  }
  const target=base.body??base
  let page=gunzipSync(Buffer.from(target.gzip,'base64')).toString()
  valid(hash('sha256',page)===target.sha)
  // The native Spawn button must also return to the motion camera.
  const line=page.split('\n').find(row=>row.startsWith('const CAMS = '))
  valid(line?.endsWith(';'))
  const cameras=JSON.parse(line.slice(13,-1))
  const {pos,target:look,vfov}=camera
  cameras[0]={name:'spawn',pos,target:look,vfov}
  page=page.replace(line,()=> 'const CAMS = '+JSON.stringify(cameras)+';')
  const plan=policy&&planMotion(page,stride,policy)
  if(plan)page=plan.page
  const end=page.lastIndexOf('</script>')
  valid(end>0)
  const json=JSON.stringify(actors).replaceAll('<','\\u003c')
  const js="\nimport {mount as __mount} from '"+source()+"';\n"+(plan?.setup??'')+"const __motion=__mount(THREE,scene,JSON.parse("+JSON.stringify(json)+")"+(plan?.rule.share?",__turnGate":"")+");\n"
  page=page.slice(0,end)+js+page.slice(end)
  target.sha=hash('sha256',page)
  target.gzip=gzipSync(page,{level:5}).toString('base64')
  for(const a of values){
    if(a.matter)a.matter.sha=target.sha
    a.motion={ids,stride,sha:target.sha}
    if(plan)a.defaults={...plan.rule,source:target.sha,room:a.matter?'shared':'single'}
    a.camera=camera
    a.gem=stageGem(a.id,!!a.matter,true)
  }
}
