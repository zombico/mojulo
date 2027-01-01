// Harbour v1. Pure, bounded construction in metres. No graphics device,
// sketch lookup, clock or authored block list participates in this pass.
import {machine} from '../research/rendering-24a/kit/engine.mjs'
import {readGreybox} from '../control/lib/graph/level/greybox-scene.js'

const rules={
  crossing:r=>r('water')==='inlet'?5:9,
  lanes:r=>r('hands')>2?2:1,
  // Leave room for a .85 m slide, half a crate and the rail post.
  width:r=>2.2+r('lanes')*.85,
  frontage:r=>Math.max(8,4+2*r('hands')),
  span:r=>r('material')==='cedar'?2.6:1.7,
  height:r=>2.6+.18*r('crossing')+(r('guarded') ? .65 : 0),
  berths:r=>r('hands')+r('watch'),
  beacon:r=>r('guarded')||r('watch')>0
}
export function validateShrine(d){
  if(!Object.hasOwn(d,'shrine'))return
  const s=d.shrine
  if(s?.kind==='pass-v1'){
    if(Object.keys(s).sort().join()!=='at,kind,offering,season,span,to'||
      !['snow','autumn'].includes(s.season)||!['high','short'].includes(s.span)||
      !['crossing','side','none'].includes(s.offering)||
      ![s.at,s.to].every(id=>typeof id==='string'&&d.regions[id]==='place')||
      !d.links.some(link=>link.includes(s.at)&&link.includes(s.to)&&s.at!==s.to)||
      (d.recipes?.[s.at]&&d.recipes[s.at].ref!=='shrine:'+s.at))throw Error('Invalid mountain pass intent')
    return
  }
  if(!s||s.kind!=='harbour-v1'||Object.keys(s).sort().join()!=='at,cargo,kind,material,to,water'||
    !['inlet','channel'].includes(s.water)||!['cedar','stone'].includes(s.material)||
    !['clear','moored','unloading'].includes(s.cargo)||
    ![s.at,s.to].every(id=>typeof id==='string'&&d.regions[id]==='place')||
    !d.links.some(link=>link.includes(s.at)&&link.includes(s.to)&&s.at!==s.to))
    throw Error('Shrine requires a linked harbour and destination, water, material and cargo')
  const pin=d.recipes?.[s.at]
  if(pin&&pin.ref!=='shrine:'+s.at)throw Error('Choose either Shrine or an authored harbour at '+s.at)
}

// Partition a run until each child can carry its own load. Shared
// boundaries appear once, so neighbouring bays share trestles.
function divide(a,b,limit,points=[a]){
  if(b-a<=limit)points.push(b)
  else{
    const mid=(a+b)/2
    divide(a,mid,limit,points)
    divide(mid,b,limit,points)
  }
  return points
}
// Semantic slots are a pure consequence of the persisted v1 intent. Keep
// them beside the immutable validated definition, outside the 3.3 manifest.
const addresses=new WeakMap()
export function harbourParts(d){
  if(!addresses.has(d))manifestHarbour(d)
  return addresses.get(d).slice()
}
// Retain the original public entry point for existing hosts.
export const manifestHarbour=d=>manifestShrine(d)
export function manifestShrine(d){
  validateShrine(d)
  if(d.shrine.kind==='pass-v1')return mountainPass(d)
  const {at,to,water,material,cargo}=d.shrine
  const people=Object.values(d.inhabitants)
  const count=id=>Math.min(5,people.filter(p=>p.at===id).length)
  const guarded=d.laws.some(l=>l.at===to&&l.on==='enter')
  const {answers}=machine(rules)({hands:count(at),watch:count(to),water,material,guarded})
  const {crossing:length,width,frontage,span,height,berths,beacon}=answers
  const parts=[],blocks=[],round=n=>Math.round(n*1000)/1000+0
  function box(role,tone,paint,x,y,z,w,depth,h){
    const b={tone,paint,at:[x,y,z].map(round),size:[w,depth,h].map(round)}
    parts.push(role)
    blocks.push(b)
    return b
  }
  const deck=material==='cedar'?'#ac704a':'#929da0',trim='#303d48',white='#f7e6c4'
  const red='#b74730',gold='#ffbd52',sea='#247e8b',wood='#704633'
  const start=-.5,end=start+length,tower=end+1.9
  box('quay','floor',deck,0,-2,-.6,frontage,3,.6)
  box('pier','floor',deck,0,(start+end)/2,-.32,width,length,.32)
  box('landing','floor',deck,0,end+1.6,-.6,5,3.2,.6)
  // Reserve a clear central passage except during unloading.
  if(cargo!=='clear'){
    const x=cargo==='moored'?-frontage/2+1:0
    Object.assign(box('cargo','prop','#cc8642',x,cargo==='moored'?-2:0,0,1,1,1),{movable:true,massKg:18})
  }
  box('water','edge',sea,0,end,-1.25,96,96,.25)
  for(const side of [-1,1]){
    const rail='pier/'+(side<0?'west':'east')
    const x=side*width/2
    for(const y of divide(start,end,span)){
      // Dyadic fractions survive subdivision when extra supports appear.
      const post=rail+'/post/'+((y-start)/length)
      box(post,'edge',wood,x,y,-1.1,.16,.16,1.86)
      box(post+'/cap','edge',white,x,y,.76,.19,.19,.08)
    }
    box(rail+'/high','edge',trim,x,start+length/2,.58,.09,length,.09)
    box(rail+'/low','edge',trim,x,start+length/2,.24,.07,length,.06)
    box(rail+'/lamp/post','edge',wood,side*1.82,end+.55,0,.12,.12,1.8)
    box(rail+'/lamp/light','prop',gold,side*1.82,end+.55,1.8,.32,.32,.43)
    box(rail+'/lamp/top','edge',trim,side*1.82,end+.55,2.23,.41,.41,.1)
  }
  // A staffed or regulated destination needs a visible signal station.
  box('station','wall',white,0,tower,0,2,2,height)
  box('station/door','wall',wood,0,tower-1.03,0,.84,.08,1.93)
  box('station/lintel','edge',trim,0,tower-1.1,1.93,1.1,.3,.13)
  for(const side of [-1,1])box('station/window/'+side,'prop',gold,side*.71,tower-1.04,1.18,.3,.1,.52)
  box('station/gallery','edge',trim,0,tower,height,2.55,2.55,.18)
  if(beacon){
    box('beacon/band','edge',red,0,tower,height*.73,2.04,2.04,.38)
    box('beacon/lens','prop',gold,0,tower,height+.18,1.3,1.3,1)
    for(const x of [-.65,0,.65])box('beacon/bar/'+x,'edge',trim,x,tower-.67,height+.18,.08,.08,1)
    for(let i=0;i<4;i++)box('beacon/roof/'+i,'edge',red,0,tower,height+1.18+i*.14,2-i*.42,2-i*.42,.14)
    box('beacon/mast','edge',trim,0,tower,height+1.74,.055,.055,.9)
    box('beacon/flag','prop',red,.38,tower,height+2.24,.76,.05,.4)
  }
  // Shore frontage follows occupancy. Fit sheds outside the landing.
  const colours=['#317078','#be6340','#d29843','#5d708b']
  for(let i=0;i<berths;i++){
    const shed='shore/'+i
    const side=i%2?1:-1,x=side*(3.95+Math.floor(i/2)*2.75)
    const h=1.9+(i%3)*.47,y=tower+1.2
    box(shed+'/deck','edge',wood,x,y-.65,-1.1,2.75,3.8,1.1)
    box(shed,'wall',colours[i%4],x,y,0,2.56,2.4,h)
    box(shed+'/roof','edge',trim,x,y,h,2.7,2.65,.22)
    box(shed+'/door','wall',wood,x,y-1.23,0,.68,.1,1.55)
    for(const dx of [-.8,.8]){
      box(shed+'/frame/'+dx,'edge',white,x+dx,y-1.23,.72,.54,.1,.86)
      box(shed+'/glass/'+dx,'prop',gold,x+dx,y-1.3,.8,.4,.06,.68)
    }
  }
  const manifest={kind:'greybox',title:at+' to '+to,background:'#ffcc99',blocks}
  readGreybox(manifest)
  if(new Set(parts).size!==blocks.length)throw Error('Duplicate Shrine part')
  addresses.set(d,parts)
  return {ref:'shrine:'+at,manifest}
}

// The crossing and the approach are the first two walkable surfaces.
// Keep the centre line free except for the movable offering.
function mountainPass(d){
  const {at,to,span,season,offering}=d.shrine
  const snow=season==='snow',end=span==='high'?10:7
  const guarded=d.laws.some(l=>l.at===to&&l.on==='enter')
  const count=where=>Object.values(d.inhabitants).filter(p=>p.at===where).length
  const width=count(at)>2?4.4:3.8,levels=Math.min(4,2+count(to))
  const parts=[],blocks=[],round=n=>Math.round(n*1000)/1000
  function b(id,paint,x,y,z,w,l,h,tone='edge',turn=0){
    parts.push('pass-v1/'+id)
    const block={paint,tone,at:[x,y,z].map(round),size:[w,l,h].map(round)}
    if(turn)block.turn=turn
    blocks.push(block)
    return block
  }
  const roof='#1c2c44',beam='#602c32',red='#bc4327',gold='#ed9b43',light='#ffe493'
  const dust=snow?'#e2edf9':'#db7338',pine=snow?'#204151':'#793429',rock='#414966'
  b('court','#696682',0,-2,-1,8,3,1,'floor')
  b('walk','#97573c',0,(end-.5)/2,-.4,width,end+.5,.4,'floor')
  b('landing',rock,0,end+2,-.7,8,4,.7,'floor')
  if(offering!=='none')Object.assign(b('offering','#b54025',offering==='side'?-2.8:0,
    offering==='side'?-2:1,0,1,1,.86,'prop'),{movable:true,massKg:18})
  b('mist','#9389a1',0,15,-6,120,120,.2)
  const gate=end-.75
  for(const side of [-1,1]){
    const k=side<0?'west':'east',x=side*width/2
    b(k+'/sill',beam,x,(end-.5)/2,0,.2,end+.5,.17)
    b(k+'/rail',red,x,(end-.5)/2,.59,.16,end+.5,.11)
    b(k+'/cap',dust,x,(end-.5)/2,.7,.17,end+.5,.038)
    const posts=span==='high'?4:3
    for(let i=0;i<=posts;i++){
      const y=-.32+(end+.2)*i/posts,u=k+'/lamp/'+i
      b(u,beam,x,y,-.55,.22,.22,1.48)
      b(u+'/brass',gold,x,y,.83,.29,.29,.12)
      b(u+'/paper',light,x,y,.95,.25,.25,.4,'prop')
      b(u+'/lid',roof,x,y,1.35,.42,.42,.1)
      b(u+'/finial',dust,x,y,1.45,.27,.27,.08)
    }
    const gx=side*1.48
    b(k+'/plinth',rock,gx,gate,0,.66,.67,.5)
    b(k+'/column',red,gx,gate,.5,.41,.45,3.98)
    for(const z of [.5,3.24,4.14])b(k+'/collar/'+z,gold,gx,gate,z,.47,.5,.14)
    b(k+'/bracket',beam,gx,gate,4.26,1.15,.72,.25)
    b(k+'/banner',red,side*2.29,gate,1.55,.63,.12,2.75)
    for(const z of [1.7,3.54])b(k+'/stripe/'+z,gold,side*2.29,gate-.07,z,.63,.04,.095)
    b(k+'/seal',light,side*2.29,gate-.08,2.75,.29,.05,.39)
    b(k+'/mountain',rock,side*10,4,-6,8,13,5.5,'wall',side*13)
    b(k+'/ledge',dust,side*10,4,-.5,8.1,13.1,.23,'edge',side*13)
    for(let i=0;i<4;i++){
      const p=k+'/fir/'+i,tx=side*(i===0?3.56:6.8+(i%2)*2),y=i===0?1:1+i*2.8
      const h=[4.2,7,4.9,6.7][i]+(side>0?.4:0)
      b(p+'/trunk',beam,tx,y,-5.8,.42,.42,6+h*.55)
      for(let j=0;j<3;j++){
        const w=h*(.5-j*.13),z=h*(.26+j*.23)
        b(p+'/'+j,pine,tx,y,z,w,w,h*.23,'wall',35)
        b(p+'/tip/'+j,dust,tx,y,z+h*.23,w*.96,w*.96,.13,'edge',35)
      }
    }
  }
  b('lintel',red,0,gate,3.53,5.7,.4,.28)
  b('canopy',roof,0,gate,4.51,6.4,1.68,.25)
  b('cornice',dust,0,gate,4.76,6.5,1.73,.12)
  b('crest',red,0,gate,4.88,5.35,.87,.26)
  if(guarded){
    b('tablet',gold,0,gate-.25,3.39,.81,.17,1.09)
    b('ink',roof,0,gate-.35,3.48,.66,.08,.91)
    for(let i=0;i<3;i++)b('glyph/'+i,light,0,gate-.4,3.65+i*.22,i===1?.2:.37,.04,.08)
  }
  for(let i=0;i<levels;i++){
    const z=i*2.22,w=4.25-i*.67,y=end+4,u='hall/'+i
    b(u,red,0,y,z,w,3,1.9,'wall')
    b(u+'/paper',light,0,y-1.54,z+.28,w*.8,.11,1.3)
    for(let j=-2;j<=2;j++)b(u+'/screen/'+j,beam,j*w*.18,y-1.62,z+.22,.085,.12,1.45)
    b(u+'/eave',roof,0,y,z+1.9,w+1.75,4.5,.21)
    b(u+'/cap',dust,0,y,z+2.11,w+1.79,4.6,.11)
  }
  b('spire',gold,0,end+4,levels*2.22,.22,.22,1.55)
  for(let i=-4;i<=4;i++){
    const x=i*5.6,y=end+18+Math.abs(i%3)*2,h=5.2+Math.cos(i*2.4)*2.1
    const tint=i%2?'#655976':'#806886'
    for(let j=0;j<3;j++)b('ridge/'+i+'/'+j,j===2?dust:tint,x,y,-6+j*(h+6)/3,
      9-j*2.5,7-j*2,(h+6)/3,'wall',31)
  }
  // A second ridge carries a lookout. Its height follows the number of
  // occupied floors at the sanctuary, independent of the camera.
  const tx=-8,ty=end+7
  b('watch/crag','#55506d',tx,ty,-6,5.7,5.8,9.5,'wall',23)
  for(let i=0;i<levels;i++){
    const z=3.5+i*1.7,w=3-i*.52,k='watch/'+i
    b(k,beam,tx,ty,z,w,w,1.37,'wall')
    b(k+'/lit',gold,tx,ty-w/2-.04,z+.36,w*.69,.1,.7)
    b(k+'/roof',roof,tx,ty,z+1.37,w+1.5,w+1.5,.2)
    b(k+'/snow',dust,tx,ty,z+1.57,w+1.5,w+1.5,.13)
  }
  b('watch/vane',gold,tx,ty,3.5+levels*1.7,.16,.16,1.2)
  // Stepped silhouette of the setting sun and a bank of high clouds.
  for(let i=-5;i<=5;i++){
    const w=2*Math.sqrt(5.6**2-i*i)
    b('sun/'+i,'#ffed9c',23,55,22+i,w,.4,1.01,'prop')
  }
  for(const [i,x] of [-35,-23,16,30,38,-42].entries())
    b('cloud/'+i,'#ffcb9e',x,48,13+i%3*2.5,8+i*1.83,.5,.38+i*.07)
  for(const side of [-1,1]){
    const k='gate/'+side
    b(k+'/wing',roof,side*3,gate,4.84,.74,1.64,.22)
    b(k+'/tip',dust,side*3,gate,5.06,.79,1.67,.1)
    b(k+'/chain',beam,side*2.91,gate,3.56,.045,.06,1)
    b(k+'/shade',gold,side*2.91,gate,3.08,.38,.4,.54)
    b(k+'/tassel',red,side*2.91,gate,2.72,.055,.07,.36)
  }
  const manifest={kind:'greybox',title:'Ember Pass',background:snow?'#eb957f':'#fcaa64',blocks}
  readGreybox(manifest)
  if(new Set(parts).size!==blocks.length)throw Error('Duplicate pass part')
  addresses.set(d,parts)
  return {ref:'shrine:'+at,manifest}
}

// Bounded stage form. The room emitter remains responsible for geometry.
// A finish may have a Rupa analogue. It cannot establish structural strength.
export function stageForms(props,bounds,rooms,matter){
  if(rooms?.status!=='built'||rooms.lowers!=='lib/graph/era/stage.js')throw Error('Unknown room lowering')
  return props.map(({id,kind,room,finish='kit'},i)=>{
    const box=bounds[i]
    if(box?.id!==id)throw Error('Stage bounds lost ownership')
    const key=finish==='oak'?'timber':finish==='steel'?'steel':null
    if(key&&!matter[key]?.label)throw Error('Unknown finish analogue')
    return {id,kind,room,finish,group:'stage:prop:'+id,min:box.min,max:box.max,
      cosmos:'space.levelForm=rooms',lowering:rooms.lowers,
      analogue:key?{key,label:matter[key].label}:null}
  })
}
