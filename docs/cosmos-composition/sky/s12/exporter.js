// Physical export is a separate invocation of the construction program.
// No camera, click labels, draw buffers or cutaway flags are inputs.
function physical({modules=4,panels='intact'}={}){
 if(![2,3,4].includes(modules)||!['intact','removed'].includes(panels))throw RangeError('Unknown physical revision')
 const prefix='ochre/04/',revision=prefix+'cargo-'+modules+'/'+panels
 const patches=[],ids=new Set(),counts={}
 const clean=a=>a.map(n=>Math.round(n*1e9)/1e9)
 function emit(id,points,role='occluder',materialRef='masonry',parent='envelope',kind='solidBoundary'){
  const corners=points.map(clean),[a,b,,d]=corners
  let u=V(...b).sub(V(...a)),v=V(...(d||corners[2])).sub(V(...a)),n=V().crossVectors(u,v)
  let area=n.length()*(d?1:.5)
  if(!area||ids.has(id))throw Error('Invalid or duplicate patch '+id)
  ids.add(id)
  const mutable=/^(rack|bench)/.test(id)
  patches.push({id:prefix+id,parentClaim:prefix+parent,substrate:prefix+id.split('/').slice(0,-1).join('/'),kind,role,materialRef,
   origin:a,u:clean(u.toArray()),v:clean(v.toArray()),corners,outward:clean(n.normalize().toArray()),areaM2:+area.toFixed(9),
   stateKey:prefix+id+(mutable?'@cargo-'+modules:''),storageChargeM2:/^(rack\/tier-\d|bench\/worktop)\/top$/.test(id)?+area.toFixed(9):0})
 }
 function floorPatch(id,x,z,w,d,y,parent){
  emit(id+'/top',[[x,y,z+d],[x+w,y,z+d],[x+w,y,z],[x,y,z]],'receiver','floor-finish',parent,'exposedFinish')
 }
 floorPatch('slab/passage',112,78.18,2,5.64,3.412,'through-passage')
 for(let [n,z] of [['street',78],['quay',83.82]])floorPatch('slab/threshold-'+n,112,z,2,.18,3.4,'through-passage')
 for(let [n,x] of [['west',109.18],['east',114]])floorPatch('slab/'+n,x,78.18,2.82,5.64,3.412,'side-bays')
 floorPatch('quay',109,84,8,4,3.4,'exterior')
 floorPatch('street',109,72,8,6,3.4,'exterior')
 const faces=[
 ['top',[0,1,0],[1,0,0],[0,0,-1]],['bottom',[0,-1,0],[1,0,0],[0,0,1]],
 ['west',[-1,0,0],[0,0,1],[0,1,0]],['east',[1,0,0],[0,0,-1],[0,1,0]],
 ['north',[0,0,-1],[-1,0,0],[0,1,0]],['south',[0,0,1],[1,0,0],[0,1,0]]]
 function boxFaces(id,m,role,mat,parent){
  for(let [side,c,u,v] of faces){
   let points=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>V(...c.map((n,i)=>(n+u[i]*a+v[i]*b)/2)).applyMatrix4(m).toArray())
   emit(id+'/'+side,points,role,mat,parent)
  }
 }
 const sink={
  gables(x,y){for(let z of [78,84]){
   let a=[[x-4,y,z],[x+4,y,z],[x,y+2.08,z]]
   emit('gable/'+(z===78?'north':'south'),z===78?a.reverse():a)
  }},
  crate(id,x,y,z){
   const m=new T.Matrix4().makeScale(.7,.5,.7).setPosition(x,y+.25,z)
   boxFaces(id,m,'receiver','crate','rack')
  },
  solid(part,isBox,m,g){
   if(part==='omit')return
   let k=counts[part]=(counts[part]||0)+1
   let role=part==='structure'||part==='frame'?'occluder':'receiver'
   let parent=part.startsWith('rack')?'rack':part.startsWith('bench')?'bench':part.startsWith('roof')?'roof':'envelope'
   let mat=part==='structure'?'masonry':parent==='roof'?'roof-panel':part.includes('tray')?'tray':'timber'
   let id=part==='structure'||part==='frame'?part+'/'+k:part.includes('tray')?part+(isBox?'/piece-'+k:'/fruit-'+(k-5)):part
   if(isBox)boxFaces(id,m,role,mat,parent)
   else{
    const p=g.attributes.position
    for(let i=0;i<p.count;i+=3){
     let pts=[0,1,2].map(j=>V().fromBufferAttribute(p,i+j).applyMatrix4(m).toArray())
     emit(id+'/facet-'+(i/3),pts,'occluder','fruit',parent)
    }
   }
  }
 }
 const restore=[step,cut,bays,roofRemoved,recorder,xyz,rgb,labels,blocks,claims,ledgers,tag,hue,part,cc]
 let reservations
 try{
  step=4;cut=false;bays=modules;roofRemoved=panels==='removed';recorder=sink
  xyz=[];rgb=[];labels=[];blocks=[]
  allocate();reservations=claims;house(113,3)
 }finally{[step,cut,bays,roofRemoved,recorder,xyz,rgb,labels,blocks,claims,ledgers,tag,hue,part,cc]=restore}
 patches.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0)
 const z=81-(modules-1)/2+.04
 return {schema:'sky.physical/1',physicalRevision:revision,modules,panels,frame:{units:'m',axes:['east','up','south'],toEarth:'[x,-z,y]',gravity:[0,-1,0]},
 scope:'S11 Cargo warehouse 04 and two adjacent exterior controls. Fixed vertical first contact.',
 materials:'Semantic references only. No response coefficients supplied.',
 reservations,patches,probes:{passage:[113.23,80.67],shelfGap:[110.28,z],crate:[109.90,z],coveredBench:[116.12,z],clearBench:[115.80,modules===3?80.5:80],quay:[113.23,86.2],street:[113.23,75],frame:[113,81]},
 exclusions:['cut faces','route pigment','underlying deck beneath floor finish','crate trim merged into one outer envelope'],
 statePolicy:'Keep stateKey unless geometry changes. Reset moved or resized fixture patches. Recompute visibility on physical revision. Ignore camera and tint.'}
}
