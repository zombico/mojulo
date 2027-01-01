// Authoring only. Read the saved, expanded recipe directly. Do not regenerate the body.
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {readFileSync,writeFileSync} from 'node:fs'
import {hash} from 'node:crypto'
import assert from 'node:assert/strict'
const dir=resolve(process.argv[2])
const file=n=>resolve(dir,n)
const load=name=>import(pathToFileURL(file('studio/node_modules/mojulo/'+name)))
const {registerMojuloLoader}=await load('scripts/register-loader.mjs')
await registerMojuloLoader()
const surface=n=>load('lib/graph/polygonizer/'+n+'.js')
const {bindLayered,validateRig,rigNodesAt,boneFrames,layeredClip}=await surface('station-loft-rig')
const {compileLayered}=await surface('station-loft')
const {gearMounts,gearPackParts,gripCentre,gearReadout}=await surface('hero-gear')
const {swingClipKeys}=await surface('hero-swing')
const {DEFAULT_LIGHT}=await surface('vexar')
const {sandPerformance}=await load('lib/graph/face-acting/sand.js')
const {deform,streams}=await import(pathToFileURL(file('studio/node_modules/@mojulo/world-runtime/world/motion/layered.mjs')))
const raw=readFileSync(file('hero.json')),sources=JSON.parse(readFileSync(file('sources.json')))
assert.equal(hash('sha256',raw),sources.manifest)
const record=JSON.parse(raw),{recipe,hero,dials}=record
assert.equal(record.kind,'layered')
assert.equal(hero.gear.right.item,'sword')
const R=validateRig(recipe.rig),mounts=gearMounts(hero,R)
const [weapon]=gearPackParts(mounts,{light:DEFAULT_LIGHT})
const readout=gearReadout(mounts,R).right
const {track}=sandPerformance(record,{portrait:'fitted'})
console.log(readout,track.fps,Object.keys(track.curves),Object.keys(track.head))
const expression=JSON.parse(readFileSync(file('expressions.json')))
assert.equal(expression.source,sources.manifest)
assert.equal(expression.frames.length,97)
const cloth=expression.targets.length
const mesh=compileLayered(recipe,dials)
const skin=bindLayered(mesh,recipe,R)
const packed=(Type,v)=>Buffer.from(new Type(v).buffer).toString('base64')
function batch(name){
  const xyz=[],colors=[],joints=[],weights=[],index=[],seen=new Map()
  const morphs=new Map()
  function offset(channel,delta){
    if(!delta.some(x=>Math.abs(x)>1e-8))return
    if(!morphs.has(channel))morphs.set(channel,{ids:[],delta:[]})
    morphs.get(channel).ids.push(xyz.length/3)
    morphs.get(channel).delta.push(...delta)
  }
  function vertex(key,p,c,j,w,original,part){
    if(!seen.has(key)){
      const row=expression.deltas[original]
      if(row)for(let i=0;i<cloth;i++)offset(i,row.slice(i*3,i*3+3))
      // The source skirt rides the pelvis. Give its front room for both
      // planted knees. Lift the hem as the pelvis descends. Retain every leg.
      if(/^wizardRobe(_pelvis|Hem)/.test(part)){
        const [x,y,z]=p,unit=v=>Math.max(0,Math.min(1,v))
        const below=unit((1.02-z)/.38),front=unit((y+.12)/.22)
        const flare=front*below*(.58+.42*unit((z-.12)/.23))
        offset(cloth,[.32*x*below,flare,0])
        offset(cloth+1,[0,0,unit((.94-z)/.64)])
      }
      seen.set(key,xyz.length/3)
      xyz.push(...p)
      colors.push(...c)
      joints.push(...j)
      weights.push(...w)
    }
    index.push(seen.get(key))
  }
  function finish(){
    const shapes=Array.from(morphs,([channel,m])=>({channel,points:packed(Uint32Array,m.ids),offsets:packed(Float32Array,m.delta)}))
    return {name,shapes,...(name==='sword'?{metal:true}:{}),xyz:packed(Float32Array,xyz),colors:packed(Uint8Array,colors),
      joints:packed(Uint8Array,joints),weights:packed(Float32Array,weights),index:packed(Uint32Array,index)}
  }
  return {vertex,finish}
}
const parts=new Map(['body','face','hair','bootL','bootR','sword'].map(key=>[key,batch(key)]))
for(const [i,tri] of mesh.faces.entries()){
  const part=mesh.provenance[tri[0]].part
  const name=part.startsWith('shoes')?'boot'+part.slice(-1):
    /^hairCap/.test(part)?'hair':/^(headSkin|globe|mouth|teeth|tongue|ear|hairLashes|jewel)/.test(part)?'face':'body'
  const group=mesh.groups[i],hex=recipe.palette[group]??'#bbb5a4'
  const col=hex.slice(1).match(/../g).map(x=>parseInt(x,16))
  for(const v of tri)parts.get(name).vertex(v+'/'+group,mesh.vertices[v],col,skin.joints[v],skin.weights[v],v,part)
}
for(const {p,col} of weapon.tris){
  const color=col.map(x=>Math.round(255*Math.sqrt(Math.min(1,Math.max(0,x)))))
  for(const v of p)parts.get('sword').vertex(v.join('/')+'#'+color.join('/'),v,color,[weapon.bone,0,0,0],[1,0,0,0])
}
const body={kind:'layered',name:'layered',ref:sources.hero,source:'sha256:'+sources.manifest,
  equipment:readout,emote:hero.emote,surface:hero.sandSurface,bones:R.bones.length,
  parts:[...parts.values()].map(p=>p.finish())}
const buffers=Object.fromEntries(body.parts.map(part=>[part.name,streams(part,body.bones)]))
const clip=layeredClip(swingClipKeys('chop','normal',{grip:['fingersR']}),R)
const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
const grip=gripCentre(R,'R')
const blade=buffers.sword.xyz
let tip=0
for(let i=0;i<blade.length;i+=3)if(distance(grip,blade.subarray(i,i+3))>distance(grip,blade.subarray(tip,tip+3)))tip=i
const transform=(point,f)=>f.m.map((row,k)=>f.head[k]+row.reduce((s,x,i)=>s+x*(point[i]-f.restHead[i]),0))
const height=v=>{
  let min=Infinity
  for(let i=2;i<v.length;i+=3)min=Math.min(min,v[i])
  return min
}
const notes=[],frames=[],stride=4
for(let t=0;t<=24*stride;t++){
  const phase=(t%24)/24,pose=clip(phase)
  for(const [axis,curve] of Object.entries(expression.head)){
    pose.head={...pose.head,[axis]:(pose.head?.[axis]??0)+curve[t]}
  }
  const {nodes,report}=rigNodesAt(R,pose)
  const forward=Math.max(...['R','L'].map(s=>nodes['knee'+s][1]-R.joints['knee'+s][1]))
  const drop=R.joints.pelvisHub[2]-nodes.pelvisHub[2]
  const channels=[...expression.frames[t],Math.max(.05,forward*1.25+.038),Math.max(0,drop)]
  const bones=boneFrames(R,R.joints,nodes)
  const matrix=Array.from(new Float32Array(bones.flatMap(f=>f.m.flatMap((row,i)=>
    [...row,f.head[i]-row.reduce((s,x,j)=>s+x*f.restHead[j],0)]))))
  const ground=['L','R'].map(s=>height(deform(buffers['boot'+s],matrix)))
  const dz=-Math.min(...ground)
  const feet=Object.fromEntries(['L','R'].map((s,i)=>[s,{at:nodes['ankle'+s].slice(0,2),
    down:report.legs[s].planted&&ground[i]+dz<.003}]))
  const hand=bones[weapon.bone],sword=deform(buffers.sword,matrix)
  const tipAt=Array.from(sword.subarray(tip,tip+3))
  const centre=transform(grip,hand)
  const err=distance(tipAt,transform(blade.subarray(tip,tip+3),hand))
  const gap=distance(centre,transform(mounts[0].t,hand))
  notes.push({t,ground,seat:dz,tipError:err,gripError:gap,swordGap:height(sword)+dz,
    planted:Object.values(report.legs).every(l=>l.planted&&l.reach==='ok')})
  frames.push({channels,expression:hero.emote,at:[3.06,2.97,dz],yaw:Math.PI-.56,feet,matrix,wrists:[nodes.wristL,nodes.wristR],tip:tipAt,
    action:['ready','coil','raise','strike','follow','recover'][Math.floor(6*phase)]})
}
const motion={region:'Quay',stride,actors:[{id:'Iva',body,frames}],
  camera:{pos:[2.95,.43,1.29],target:[3.09,2.94,1.06],vfov:50}}
const face=buffers.face
const rest=deform(face,frames[0].matrix).slice()
let changed=0,maxExpression=0
for(const frame of frames){
  const v=deform(face,frames[0].matrix,frame.channels)
  let peak=0
  for(let i=0;i<v.length;i++)peak=Math.max(peak,Math.abs(v[i]-rest[i]))
  if(peak>1e-6)changed++
  maxExpression=Math.max(maxExpression,peak)
}
const proof={expression:{targets:expression.targets,unmapped:expression.gaps,changed,maxExpression},
  ankleDrift:Math.max(...frames.flatMap(f=>['L','R'].map(s=>distance(f.feet[s].at,frames[0].feet[s].at)))),
  seating:frames[0].at[2],vertices:mesh.vertices.length,triangles:mesh.faces.length,gear:weapon.tris.length,readout,
  bones:body.bones,frames:frames.length,face:hash('sha256',JSON.stringify(body.parts.find(p=>p.name==='face'))),
  source:body.source,emote:body.emote,head:hero.head,
  reachFailures:notes.filter(v=>!v.planted).length,peakLift:Math.max(...notes.map(v=>Math.abs(v.ground[0]-v.ground[1]))),
  maxTipError:Math.max(...notes.map(v=>v.tipError)),maxGripError:Math.max(...notes.map(v=>v.gripError)),
  minSwordGap:Math.min(...notes.map(v=>v.swordGap))}
console.log(proof)
writeFileSync(file('geometry.json'),JSON.stringify(proof,null,2)+'\n')
writeFileSync(file('motion.json'),JSON.stringify(motion))
writeFileSync(file('poses.json'),JSON.stringify(notes))
