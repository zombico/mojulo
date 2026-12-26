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
export function manifestHarbour(d){
  validateShrine(d)
  const {at,to,water,material,cargo}=d.shrine
  const people=Object.values(d.inhabitants)
  const count=id=>Math.min(5,people.filter(p=>p.at===id).length)
  const guarded=d.laws.some(l=>l.at===to&&l.on==='enter')
  const {answers}=machine(rules)({hands:count(at),watch:count(to),water,material,guarded})
  const {crossing:length,width,frontage,span,height,berths,beacon}=answers
  const blocks=[],round=n=>Math.round(n*1000)/1000+0
  function box(tone,paint,x,y,z,w,depth,h){
    const b={tone,paint,at:[x,y,z].map(round),size:[w,depth,h].map(round)}
    blocks.push(b)
    return b
  }
  const deck=material==='cedar'?'#ac704a':'#929da0',trim='#303d48',white='#f7e6c4'
  const red='#b74730',gold='#ffbd52',sea='#247e8b',wood='#704633'
  const start=-.5,end=start+length,tower=end+1.9
  box('floor',deck,0,-2,-.6,frontage,3,.6)
  box('floor',deck,0,(start+end)/2,-.32,width,length,.32)
  box('floor',deck,0,end+1.6,-.6,5,3.2,.6)
  // Reserve a clear central passage except during unloading.
  if(cargo!=='clear'){
    const x=cargo==='moored'?-frontage/2+1:0
    Object.assign(box('prop','#cc8642',x,cargo==='moored'?-2:0,0,1,1,1),{movable:true,massKg:18})
  }
  box('edge',sea,0,end,-1.25,96,96,.25)
  for(const side of [-1,1]){
    const x=side*width/2
    for(const y of divide(start,end,span)){
      box('edge',wood,x,y,-1.1,.16,.16,1.86)
      box('edge',white,x,y,.76,.19,.19,.08)
    }
    box('edge',trim,x,start+length/2,.58,.09,length,.09)
    box('edge',trim,x,start+length/2,.24,.07,length,.06)
    box('edge',wood,side*1.82,end+.55,0,.12,.12,1.8)
    box('prop',gold,side*1.82,end+.55,1.8,.32,.32,.43)
    box('edge',trim,side*1.82,end+.55,2.23,.41,.41,.1)
  }
  // A staffed or regulated destination needs a visible signal station.
  box('wall',white,0,tower,0,2,2,height)
  box('wall',wood,0,tower-1.03,0,.84,.08,1.93)
  box('edge',trim,0,tower-1.1,1.93,1.1,.3,.13)
  for(const side of [-1,1])box('prop',gold,side*.71,tower-1.04,1.18,.3,.1,.52)
  box('edge',trim,0,tower,height,2.55,2.55,.18)
  if(beacon){
    box('edge',red,0,tower,height*.73,2.04,2.04,.38)
    box('prop',gold,0,tower,height+.18,1.3,1.3,1)
    for(const x of [-.65,0,.65])box('edge',trim,x,tower-.67,height+.18,.08,.08,1)
    for(let i=0;i<4;i++)box('edge',red,0,tower,height+1.18+i*.14,2-i*.42,2-i*.42,.14)
    box('edge',trim,0,tower,height+1.74,.055,.055,.9)
    box('prop',red,.38,tower,height+2.24,.76,.05,.4)
  }
  // Shore frontage follows occupancy. Fit sheds outside the landing.
  const colours=['#317078','#be6340','#d29843','#5d708b']
  for(let i=0;i<berths;i++){
    const side=i%2?1:-1,x=side*(3.95+Math.floor(i/2)*2.75)
    const h=1.9+(i%3)*.47,y=tower+1.2
    box('edge',wood,x,y-.65,-1.1,2.75,3.8,1.1)
    box('wall',colours[i%4],x,y,0,2.56,2.4,h)
    box('edge',trim,x,y,h,2.7,2.65,.22)
    box('wall',wood,x,y-1.23,0,.68,.1,1.55)
    for(const dx of [-.8,.8]){
      box('edge',white,x+dx,y-1.23,.72,.54,.1,.86)
      box('prop',gold,x+dx,y-1.3,.8,.4,.06,.68)
    }
  }
  const manifest={kind:'greybox',title:at+' to '+to,background:'#ffcc99',blocks}
  readGreybox(manifest)
  return {ref:'shrine:'+at,manifest}
}
