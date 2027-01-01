// Optional export pass for the gen-7 emitter. All inputs are ordinary fresh
// renders. Refuse an unknown difference before discarding any fallback.
import {hash} from 'node:crypto'
import {gzipSync,gunzipSync} from 'node:zlib'
import {stageGem} from './render/stage.mjs'

const requireMatch=(ok,what)=>{if(!ok)throw Error('Cannot share '+what)}
const same=(a,b,what)=>requireMatch(JSON.stringify(a)===JSON.stringify(b),what)
const bytes=s=>Buffer.from(s,'base64')
const encode=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64')
function once(page,marker,replacement){
  const i=page.indexOf(marker)
  requireMatch(i>=0&&page.lastIndexOf(marker)===i,'stage layout')
  return page.slice(0,i)+replacement+page.slice(i+marker.length)
}
function split(page){
  const lines=page.split('\n')
  function extract(prefix,suffix=';'){
    const i=lines.findIndex(l=>l.startsWith(prefix))
    requireMatch(i>=0,'channel '+prefix)
    const end=lines[i].lastIndexOf(suffix)
    requireMatch(end>prefix.length,'channel boundary')
    const value=lines[i].slice(prefix.length,end)
    lines[i]=prefix+lines[i].slice(end)
    return value
  }
  const groups=JSON.parse(extract('const GROUPS = '))
  const form=JSON.parse(extract('  const F = ',', keep = new Set(F.keep)'))
  const flames=JSON.parse(extract('  const FL = '))
  const glow=JSON.parse(extract('const GLOW = '))
  const walk=JSON.parse(extract('const WALK_CENTER = '))
  const hot=['position','color'].map(k=>extract("  g.setAttribute('"+k+"', new THREE.BufferAttribute(decodeF32(\"",'\"), 3));'))
  const {lights,...fixed}=form
  return {groups,layer:{lights,flames,glow,walk,hot,lit:[],paint:{}},fixed,code:hash('sha256',lines.join('\n'))}
}

// A light seam can split an indexed vertex. Share two corners only if they
// share a vertex in every state. Compare position, UV and material binding bytewise.
function weave(rows,stats){
  const attr={pos:12,uv:8,c8:3,lt:12}
  const inputs=rows.map(({idx,wide,pos,uv,c8,lt,...rest})=>{
    requireMatch(idx&&pos&&uv&&c8&&lt,'indexed mesh')
    const index=bytes(idx),stride=wide?4:2
    const data={pos:bytes(pos),uv:bytes(uv),c8:bytes(c8),lt:bytes(lt)}
    const count=data.pos.length/12
    requireMatch(Number.isInteger(count)&&index.length%(stride*3)===0,'corner count')
    for(const k in attr)requireMatch(data[k].length===count*attr[k],'attribute length')
    return {rest,index,stride,data,count}
  })
  const first=inputs[0],n=first.index.length/first.stride
  for(const input of inputs){
    same(input.rest,first.rest,'material')
    requireMatch(input.index.length===n*input.stride,'topology')
  }
  const seen=new Map(),indices=[],slots=[]
  for(let j=0;j<n;j++){
    const ids=inputs.map(({index,stride,count})=>{
      const id=index.readUIntLE(j*stride,stride)
      requireMatch(id<count,'index')
      return id
    })
    const key=ids.join('/')
    if(!seen.has(key)){
      for(const k of ['pos','uv']){
        const w=attr[k],p=ids[0]*w
        for(let i=1;i<inputs.length;i++){
          const q=ids[i]*w
          requireMatch(!first.data[k].compare(inputs[i].data[k],q,q+w,p,p+w),'corner '+k)
        }
      }
      seen.set(key,slots.length)
      slots.push(ids)
    }
    indices.push(seen.get(key))
  }
  const gather=(k,i)=>{
    const w=attr[k],out=Buffer.alloc(slots.length*w)
    slots.forEach((ids,j)=>inputs[i].data[k].copy(out,j*w,ids[i]*w,(ids[i]+1)*w))
    return out.toString('base64')
  }
  const wide=slots.length>=65536
  stats.corners+=n
  stats.originalVertices+=first.count
  stats.sharedVertices+=slots.length
  const mesh={...first.rest,pos:gather('pos',0),uv:gather('uv',0),c8:gather('c8',0),
    idx:encode(wide?new Uint32Array(indices):new Uint16Array(indices)),wide}
  return {mesh,lit:inputs.map((_,i)=>gather('lt',i)),paint:inputs.map((_,i)=>gather('c8',i))}
}

function assemble(states){
  const base=states[0],layers=states.map(s=>s.layer)
  const stats={corners:0,originalVertices:0,sharedVertices:0,groups:base.groups.length,receivers:0}
  for(const s of states){
    same(s.code,base.code,'renderer or texture')
    same(s.fixed,base.fixed,'form settings')
    same(s.groups.map(g=>g.name),base.groups.map(g=>g.name),'groups')
    same(s.layer.lights.map(l=>l.live),base.layer.lights.map(l=>l.live),'live set')
    same(s.layer.flames.map(l=>[l.w,l.h,l.s]),base.layer.flames.map(l=>[l.w,l.h,l.s]),'flames')
    same(s.layer.glow.length,base.layer.glow.length,'glow')
    same(s.layer.hot.map(x=>bytes(x).length),base.layer.hot.map(x=>bytes(x).length),'emitters')
  }
  const groups=base.groups.map((g,i)=>{
    const rows=states.map(s=>s.groups[i])
    const plain=rows.map(({tex,lt,...rest},j)=>{
      if(g.name==='stage:fixture'){
        requireMatch(rest.q&&rest.o&&rest.center&&!tex.length,'fixture')
        layers[j].fixture={o:rest.o,center:rest.center}
        delete rest.o
        delete rest.center
      }
      same(tex.length,g.tex.length,'material count')
      if(g.lt){
        requireMatch(lt&&lt.length===g.lt.length,'light buffer')
        layers[j].lit.push(lt)
      }else requireMatch(!lt,'light channel')
      return rest
    })
    for(const a of plain)same(a,plain[0],'group geometry or paint')
    if(g.lt||g.tex.length)stats.receivers++
    const tex=g.tex.map((_,k)=>{
      const {mesh,lit,paint}=weave(rows.map(r=>r.tex[k]),stats)
      if(paint.some(c=>c!==paint[0])){
        stats.paintStreams=(stats.paintStreams??0)+1
        layers.forEach((l,j)=>{l.paint[l.lit.length]=paint[j]})
      }
      layers.forEach((l,j)=>l.lit.push(lit[j]))
      return {...mesh,lt:lit[0]}
    })
    return {...g,tex}
  })
  requireMatch(layers.every(l=>l.fixture),'lamp fixture')
  return {groups,layers,stats}
}

// Inserted only into trusted compiled pages. Keep geometry, indices, materials,
// and GPU buffer identities alive. Only the fixture and emitter positions move.
function installMatter(layers,links){
  const refs=links.lit.map(geo=>[geo,geo.getAttribute('position'),geo.getAttribute('uv'),geo.index])
  const fixture=GROUPS.find(g=>g.name==='stage:fixture')
  const mesh=meshes[fixture.name]
  let current=0
  function apply(index){
    const t=performance.now(),next=layers[index],old=layers[current]
    if(!next||refs.some(([g,p,u,i])=>g.attributes.position!==p||g.attributes.uv!==u||g.index!==i))
      throw Error('Stale resident geometry')
    let bytes=0,writes=0
    function update(geo,name,data){
      const attr=geo.attributes[name]
      attr.array.set(data)
      attr.needsUpdate=true
      bytes+=attr.array.byteLength
      writes++
      if(name==='position')geo.computeBoundingSphere()
    }
    next.lit.forEach((src,i)=>{
      if(src!==old.lit[i])update(links.lit[i],'aLit',decodeF32(src))
    })
    for(const [i,encoded] of Object.entries(next.paint)){
      if(encoded!==old.paint[i])update(links.lit[i],'color',Float32Array.from(decodeU8(encoded),v=>__SRGB_LIN[v]))
    }
    if(String(next.fixture.o)!==String(old.fixture.o)){
      Object.assign(fixture,next.fixture)
      update(mesh.geometry,'position',__grpPos(fixture))
    }
    next.hot.forEach((src,i)=>{
      if(src!==old.hot[i])update(window.__mojHot.geometry,i?'color':'position',decodeF32(src))
    })
    for(const [key,name] of [['at','aAt'],['c','aTint']]){
      if(next.flames.some((f,i)=>String(f[key])!==String(old.flames[i][key])))
        update(links.flames,name,next.flames.flatMap(f=>f[key]))
    }
    links.glow.forEach((sprite,i)=>{
      const {pos,color,size}=next.glow[i]
      sprite.position.fromArray(pos)
      sprite.material.color.setRGB(...color.map(c=>12*c))
      sprite.scale.set(size*.32,size*.32,1)
    })
    links.relight(next.lights)
    WALK_CENTER.splice(0,3,...next.walk)
    current=index
    return {index,writes,bytes,retained:refs.length,applyMs:performance.now()-t}
  }
  return apply
}

export function shareMatter(assets,selectLighting){
  const start=performance.now()
  const pages=assets.map(a=>{
    const page=gunzipSync(bytes(a.gzip)).toString()
    requireMatch(hash('sha256',page)===a.sha,'source digest')
    return page
  })
  const {groups,layers,stats}=assemble(pages.map(split))
  // Assembly already verified the same renderer, settings and live set
  // across every choice. Decide once, before compressing the shared body.
  const plan=selectLighting?.(pages[0])
  let page=plan?.page??pages[0]
  const line=page.split('\n').find(l=>l.startsWith('const GROUPS = '))
  page=once(page,line,'const __links={lit:[],glow:[]};\nconst GROUPS = '+JSON.stringify(groups)+';')
  page=once(page,'  const translucent = typeof grp.alpha',"  if(geo.attributes.aLit)__links.lit.push(geo); const translucent = typeof grp.alpha")
  page=once(page,'    tg.computeBoundingSphere();','    __links.lit.push(tg); tg.computeBoundingSphere();')
  page=once(page,'  g.instanceCount = FL.length;','  __links.flames=g; g.instanceCount = FL.length;')
  page=once(page,'  scene.add(sp);','  __links.glow.push(sp); scene.add(sp);')
  page=once(page,'  probe.light = { U, K };',`  probe.light = { U, K };
  __links.relight=lights=>{
    for(const l of lamps){
      const next=lights[l.i]
      l.at.fromArray(next.at); l.key.fromArray(next.key); l.r=next.radius
    }
    for(const s of slots){s.lamp=s.next=null;s.w=0}
    lastPick=-Infinity; probe.first=false
  };`)
  const end=page.lastIndexOf('</script>')
  requireMatch(end>0,'module boundary')
  page=page.slice(0,end)+'\nconst __applyMatter=('+installMatter.toString()+')('+JSON.stringify(layers)+',__links);\n'+page.slice(end)
  const sha=hash('sha256',page),gzip=gzipSync(page,{level:5}).toString('base64')
  stats.fullBytes=assets.reduce((n,a)=>n+a.gzip.length,0)
  stats.sharedBytes=gzip.length
  stats.compileMs=performance.now()-start
  requireMatch(stats.sharedBytes<stats.fullBytes,'unprofitable family')
  assets.forEach((a,i)=>{
    if(plan)a.lighting=plan.rule
    a.matter={base:assets[0].id,sha,index:i}
    a.gem=stageGem(a.id,true)
    delete a.gzip
  })
  assets[0].body={gzip,sha,stats}
  return stats
}
