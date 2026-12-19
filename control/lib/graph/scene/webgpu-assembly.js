// Static, metre-scale parts already in the GeoCube vertex format. Keep their
// local positions and let the same instance rows drive colour and depth.
import {mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'

const roles = ['shell','sign','lamp','enamel','stencil','aggregate','alloy']
const zero = [0,0,0,0]
function check(ok, what) {
  if (!ok) throw Error('Invalid WebGPU assembly: '+what)
}
function vector(v,n=3) {
  check(Array.isArray(v) && v.length===n && v.every(x=>Number.isFinite(x)&&Math.abs(x)<1e5),'vector')
  return v
}
function rows(list,n,width=3) {
  check(Array.isArray(list) && list.length===n,'rig size')
  return list.map(v=>vector(v,width))
}
function decode(data) {
  check(typeof data==='string' && data.length>0 && data.length<=64*1024*1024,'binary size')
  const bytes=Buffer.from(data,'base64')
  check(bytes.toString('base64')===data,'base64')
  return bytes
}
function name(id) {
  check(typeof id==='string' && /^[a-zA-Z0-9_-]{1,64}$/.test(id),'name')
  return id
}

// A three-bay aisle. The light ordering also indexes the depth array.
function aisle(rig,frames) {
  check(rig && Number.isFinite(rig.time) && Math.abs(rig.time)<1e5,'inspection time')
  const {cool,warm}=rig
  const positions=[...rows(rig.overhead,3),...rows(rig.sides,6),...rows(rig.rear,3),vector(rig.sweep)]
  const lights=positions.map((at,i)=>({at,range:24,color:vector(i<3||i===12?cool:warm),intensity:1}))
  const walk=rig.walk && {bounds:vector(rig.walk.bounds,4),height:rig.walk.height,blocks:[]}
  if (walk) check(Number.isFinite(walk.height)&&walk.height>0&&walk.height<100,'eye height')
  function barriers(blocks=[],[x,y]=zero) {
    if (!walk) return
    check(Array.isArray(blocks)&&walk.blocks.length+blocks.length<=256,'walk barriers')
    for (const [a,b,c,d] of rows(blocks,blocks.length,4)) {
      check(a<b&&c<d,'barrier bounds')
      walk.blocks.push([a+x,b+x,c+y,d+y])
    }
  }
  barriers(rig.walk?.blocks)
  const footprints=[...(rig.footprints??[])]
  for (const {at,footprint,blocks} of Object.values(frames)) {
    vector(at)
    barriers(blocks,at)
    if (footprint) {
      const [x,y,w,h]=vector(footprint,4)
      footprints.push([x+at[0],y+at[1],w,h])
    }
  }
  check(footprints.length<=8,'footprint count')
  const areas=rows(footprints,footprints.length,4)
  while (areas.length<8) areas.push(zero)
  return {lights,inspection:{walk,time:rig.time,aisle:vector(rig.aisle,4),areas}}
}

export async function bakeAssembly(m,root) {
  const {parts,frames,cameras}=m
  check(m.version===1 && Array.isArray(parts) && parts.length>0 && parts.length<=256,'parts or version')
  check(frames && typeof frames==='object' && !Array.isArray(frames),'frames')
  check(Array.isArray(cameras)&&cameras.length>0 && cameras.length<=64,'cameras')
  const {lights,inspection}=aisle(m.inspection,frames)
  const views=cameras.map(({name:id,at,look,yfov})=>{
    vector(at); vector(look)
    check(Number.isFinite(yfov)&&yfov>.05&&yfov<3&&Math.hypot(at[0]-look[0],at[1]-look[1])>1e-6,'camera')
    return {name:name(id),at,look,yfov}
  })
  check(new Set(views.map(v=>v.name)).size===views.length,'duplicate camera')
  const path=join(root,'packs','World')
  await mkdir(path,{recursive:true})
  const vertices=[],indices=[],instances=[],materials=[],meshes=[],draws=[],ids=new Set()
  const min=[Infinity,Infinity,Infinity],max=min.map(x=>-x)
  let vertexBytes=0,indexBytes=0,stamps=0
  for (const [i,p] of parts.entries()) {
    check(!ids.has(name(p.id)) && Object.hasOwn(frames,name(p.frame)),'part or frame')
    ids.add(p.id)
    const {at,flange,pads}=frames[p.frame]
    const role=roles.indexOf(p.role)+1
    check(role>0,'finish role')
    check(p.normalW==='unused'||(role>=4 && p.normalW==='contact'),'normal W ownership')
    const vb=decode(p.vertices),ib=decode(p.indices)
    check(vb.length%28===0 && ib.length%12===0,'stride or triangle')
    const radius=[0,0,0]
    for (let j=0;j<vb.length;j+=28) {
      for (let k=0;k<3;k++) {
        const x=vb.readFloatLE(j+4*k)+at[k]
        check(Math.abs(x)<1e5,'position')
        radius[k]=Math.max(radius[k],Math.abs(x-at[k]))
        min[k]=Math.min(min[k],x)
        max[k]=Math.max(max[k],x)
      }
      check(Number.isFinite(vb.readFloatLE(j+20)) && Number.isFinite(vb.readFloatLE(j+24)),'UV')
      check(p.normalW==='contact'?vb.readInt8(j+15)>=0:vb[j+15]===0,'normal W value')
    }
    for (let j=0;j<ib.length;j+=4) check(ib.readUInt32LE(j)<vb.length/28,'index')
    let tex=null
    if (p.stamp) {
      const png=decode(p.stamp)
      check(png.length>32 && png.subarray(0,8).toString('hex')==='89504e470d0a1a0a' &&
        png.readUInt32BE(16)<=8192 && png.readUInt32BE(20)<=8192,'stamp')
      tex='m'+i+'.png'
      await writeFile(join(path,tex),png)
      stamps++
    }
    check((role===2||role===5)===!!tex,'stamp role')
    const detail=[...at,role,...vector(flange??zero,4),...rows(pads??[zero,zero,zero],3,4).flat()]
    materials.push({name:p.id,inspection:detail,tex,alpha:1,blend:false,cutoff:0,water:false,
      castsLocal:role!==3,surface:{version:1,metallic:.14,roughness:.61}})
    meshes.push({name:p.id,material:i,r:Math.hypot(...radius),
      vertices:vb.length/28,indexCount:ib.length/4,baseVertex:vertexBytes/28,firstIndex:indexBytes/4,far:false})
    draws.push({first:i,count:1,mesh:i})
    instances.push(...at,0,0,0,0,1,1,1,1,0)
    vertices.push(vb);indices.push(ib)
    vertexBytes+=vb.length
    indexBytes+=ib.length
  }
  const environment={key:'moon',shadowSize:2048,
    sun:{direction:[-.41,1,.41],color:[.43,.62,.88],intensity:1.28},
    ambient:[.192,.264,.365],sky:{zenith:'#071126',horizon:'#4c6b80'},haze:{density:.0039,color:'#3d5b70'}}
  const scene={title:'Inspection',instances:parts.length,instanceBytes:instances.length*4,
    vertexBytes,indexBytes,draws,meshes,materials,lights,aisleRig:inspection,bounds:{min,max},
    field:null,environment,cameras:views,particleStyle:{density:0}}
  await writeFile(join(path,'scene.json'),JSON.stringify(scene))
  await writeFile(join(path,'scene.bin'),Buffer.concat([...vertices,...indices,Buffer.from(new Float32Array(instances).buffer)]))
  return {meshes:parts.length,vertices:vertexBytes/28,triangles:indexBytes/12,stamps,
    views:views.map(v=>v.name),localLights:lights.length,contact:parts.filter(p=>p.normalW==='contact').length}
}
