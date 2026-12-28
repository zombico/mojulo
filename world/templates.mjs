import inheritance from './inheritance.json' with {type:'json'}
import workshop from './workshop.json' with {type:'json'}
import market from './market.json' with {type:'json'}
import commons from './commons.json' with {type:'json'}
import ferry from './ferry.json' with {type:'json'}
import wharf from './wharf.json' with {type:'json'}
import school from './school.json' with {type:'json'}
import settlement from './settlement.json' with {type:'json'}
import detailed from './detailed-harbour.json' with {type:'json'}
import harbour from './harbour.json' with {type:'json'}
import {primeWorld} from './constitution.mjs'
import {templateNames} from '../control/lib/world/catalogue.mjs'

// The same harbour with a heavy load and a watch that changes hands.
// The package audit checks this pinned digest against the actual blocks.
const cargo=structuredClone(detailed)
Object.assign(cargo.blocks[7],{massKg:80,at:[0,0,0]})
const reciprocal={
  ...harbour,
  inhabitants:{...harbour.inhabitants,Iva:{at:'Quay',has:['draw']}},
  capabilities:[...harbour.capabilities,'draw'],
  recipes:{Quay:{ref:'shared-quay',kind:'greybox',manifest:cargo,
    digest:'sha256:dab1412958510bf97e2d27ea0e09d68730eef4a2e0cf8dbd9b4ec0b66b1e09d1'}},
  agency:{Ren:{gas:4,reserve:1,trust:{Iva:0}}},
  time:{sun:{phases:['Dawn','Day','Dusk'],every:5},moons:{},
    wake:{Bea:{clock:'Sun',during:['Day','Dusk']}},duties:{Watch:['Bea','Ren']}},
  cosmos:{at:'Quay',
    households:{Iva:{need:'Bread',capacity:3,start:3},Ren:{need:'Water',capacity:3,start:0}},
    trades:{DrawWater:{skill:'draw',makes:'Water',when:null}}}
}
// Only intent and relationships. No recipe, coordinates or block dimensions.
const shrine={...harbour,shrine:{kind:'harbour-v1',at:'Quay',to:'Tower',
  water:'inlet',material:'cedar',cargo:'moored'}}
export const shrineWorld=()=>templateWorld('shrine')
const pass={
  regions:{Pass:'place',Sanctuary:'place'},links:[['Pass','Sanctuary']],resident:'Iva',
  inhabitants:{Iva:{at:'Pass',has:[]},Ren:{at:'Pass',has:['signal']},Mei:{at:'Sanctuary',has:[]}},
  capabilities:['signal'],teachers:[{from:'Ren',to:'Iva',skill:'signal'}],
  laws:[{at:'Sanctuary',on:'enter',requires:'signal'}],edition:'long',
  shrine:{kind:'pass-v1',at:'Pass',to:'Sanctuary',span:'high',season:'snow',offering:'crossing'}
}
// Ordinary 3.3 greybox. Only the constitution assigns environmental roles.
function garden(){
  const blocks=[]
  const add=(paint,x,y,z,w,d,h,tone='edge',turn=0)=>{
    const b={tone,paint,at:[x,y,z],size:[w,d,h],...(turn?{turn}:{})}
    blocks.push(b)
    return b
  }
  const stone='#998878',wood='#883d31',water='#408b94',bank='#66824a'
  const tree='#624333',roof='#334455',lamp='#ffcc65',rock='#716675'
  add(stone,0,-2,-.5,7,3,.5,'floor')
  add(wood,0,4,-.34,3.4,9,.34,'floor')
  add(stone,0,11,-.5,9,5,.5,'floor')
  add(water,0,5,-.7,64,62,.13)
  for(const s of [-1,1]){
    add(bank,s*7,4,-2,8.8,16,1.93)
    for(const [i,y] of [1.1,5,9,14].entries()){
      const x=s*(i%2?6.6:4.45),h=(i%2?4.4:3.2)+.42*s
      add(tree,x,y,-.08,.53,.53,h,'wall')
      add(rock,s*(3.05+i*.32),y-.82,-1,1.45,1.35,1.46+.36*(i%2),'edge',18*i)
    }
    for(let i=0;i<5;i++){
      const y=-.32+i*2.15
      add(wood,s*1.61,y,-.65,.16,.16,1.48)
      if(i%2===0)add(lamp,s*1.61,y,.83,.32,.32,.54,'prop')
    }
    add(wood,s*1.61,4,.55,.125,9,.085)
  }
  // A tea room facing the footbridge and two hill pavilions.
  for(const [x,y,z,w] of [[0,12,0,6.6],[-8,16,1.4,4.8],[10,19,2.6,6]]){
    add(wood,x,y,z,w,3,3,'wall')
    add(roof,x,y,z+3,w+1.9,4.6,.44)
    add(lamp,x,y-1.56,z+.5,w*.83,.11,2,'prop')
    for(let i=-4;i<=4;i++)add(wood,x+w*i*.105,y-1.65,z+.35,.08,.12,2.45)
    for(const sign of [-1,1])add(wood,x+sign*w*.45,y-2,z,.25,.25,3)
    add(wood,x,y-1.72,z+1.84,w,.09,.09)
  }
  for(let i=-5;i<=5;i++)add(rock,i*6,24+Math.abs(i%2)*3,-4,11,12,9+Math.abs(i*7%6),'wall')
  const manifest={kind:'greybox',title:'Willowmere',background:'#efb698',blocks}
  return {regions:{Garden:'place',Teahouse:'place'},links:[['Garden','Teahouse']],resident:'Iva',
    inhabitants:{Iva:{at:'Garden',has:[]},Ren:{at:'Garden',has:['greeting']},Mei:{at:'Teahouse',has:[]}},
    capabilities:['greeting'],teachers:[{from:'Ren',to:'Iva',skill:'greeting'}],
    laws:[{at:'Teahouse',on:'enter',requires:'greeting'}],edition:'long',
    environments:{Garden:{seed:118,season:'spring',density:'lush',infer:true,surfaces:{}}},
    recipes:{Garden:{ref:'local:Garden',kind:'greybox',manifest,digest:'sha256:800e69fd38b40aa3bcaf2811e8acb59e1ad7d517f02f33a4186e5372995d77a3'}}}
}
function rainGarden(){
  const d=garden(),pin=d.recipes.Garden
  d.time={sun:{phases:['Rain','Clear','Sunset'],every:3},moons:{},wake:{},duties:{}}
  d.environments.Garden.weather={clock:'Sun',rain:['Rain']}
  for(const x of [-1.04,1.04]){
    const add=(dx,dy,w,l,tone)=>pin.manifest.blocks.push({tone,paint:'#96877d',
      at:[x+dx,dy+1.55,tone==='floor'?-.22:.04],size:[w,l,tone==='floor'?.26:.17]})
    add(0,0,1.04,1.68,'floor')
    for(const sign of [-1,1]){
      add(.52*sign,0,.09,1.78,'edge')
      add(0,.84*sign,1.04,.09,'edge')
    }
  }
  pin.digest='sha256:249d53c9ffb5e48af468313121528edc469fd8b7d99a17d715fbb50080d134d2'
  return d
}
function groundskeeper(){
  const d=rainGarden()
  d.agency={Ren:{gas:3,reserve:1,trust:{Iva:0}}}
  d.environments.Garden.keeper='Ren'
  return d
}
function mender(){
  const d=garden()
  d.time={sun:{phases:['Storm','Thaw'],every:4},moons:{},wake:{},duties:{}}
  d.agency={Ren:{gas:4,reserve:1,trust:{Iva:0}}}
  Object.assign(d.environments.Garden,{season:'snow',weather:{clock:'Sun',rain:['Storm']},
    keeper:'Ren',joinery:{skill:'Mend',timber:'Cedar',fastener:'Peg',strength:10}})
  d.capabilities.push('Mend','Cedar','Peg')
  d.inhabitants.Ren.has.push('Mend','Cedar','Peg')
  d.inhabitants.Iva.has.push('greeting','Cedar','Peg')
  d.teachers=[{from:'Ren',to:'Iva',skill:'Mend'}]
  d.inquiries={Joinery:{at:'Garden',read:'repair:Ren'}}
  d.laws=[{at:'Garden',on:'learn',requires:'believes:Iva:Joinery:demonstrated'}]
  d.embodiment={bodies:{Builder:{hands:2,scale:1},Injured:{hands:1,scale:1}},
    initial:{Iva:'Builder',Ren:'Builder',Mei:'Builder'},controls:[]}
  d.cosmos={at:'Garden',households:{Iva:{start:6,capacity:6},Ren:{start:6,capacity:6}},
    materials:{Cedar:{relieves:'Damage',cost:'Fatigue',strength:7},Peg:{relieves:'Damage',cost:'Fatigue',strength:4}},
    inventory:{Cedar:{owner:null,quantity:2},Peg:{owner:null,quantity:2}}}
  return d
}
function portage(){
  const d=mender()
  d.agency.Ren.gas=7
  d.cosmos.freight={
    Cedar:{kg:28,points:[[-1.55,-1.37,0],[1.25,-1.82,0]]},
    Peg:{kg:2,points:[[-1.32,-1.32,0],[.88,-1.74,0]]}
  }
  return d
}
function detour(){
  const d=portage()
  d.agency.Ren.gas=17
  d.cosmos.freight.Cedar.points=[[2.65,-1.3,0],[2.8,-2,0]]
  d.cosmos.freight.Peg.points=[[2.4,-1.4,0],[2.55,-2,0]]
  const pin=d.recipes.Garden
  pin.manifest.blocks.push({tone:'wall',paint:'#874734',at:[.45,-1.65,0],size:[.2,2.3,1.3]})
  pin.digest='sha256:d1262c6033bea5e903aee40ea45f3b5002dfea5799f6d74490defc91aee71bc5'
  return d
}
function tandem(){
  const d=portage()
  d.cosmos.inventory.Cedar.quantity=d.cosmos.inventory.Peg.quantity=1
  d.cosmos.freight.Cedar={kg:78,points:[[-.325,-1.85,0]]}
  d.cosmos.freight.Peg.points=[[-.49,-1.69,0]]
  return d
}
const definitions={tandem:tandem(),detour:detour(),portage:portage(),mender:mender(),keeper:groundskeeper(),rain:rainGarden(),willow:garden(),pass,harbour,shrine,reciprocal,prime:primeWorld(),living:settlement,school,wharf,ferry,commons,market,workshop,inheritance}
export function templateWorld(name){
  if(!templateNames.includes(name)||!Object.hasOwn(definitions,name))throw Error('Unknown world template')
  return structuredClone(definitions[name])
}
export const reciprocalWorld=()=>templateWorld('reciprocal')
export const harbourWorld=()=>templateWorld('harbour')
export const livingWorld=()=>templateWorld('living')
export const schoolWorld=()=>templateWorld('school')
export const wharfWorld=()=>templateWorld('wharf')
export const ferryWorld=()=>templateWorld('ferry')
export const commonsWorld=()=>templateWorld('commons')
export const marketWorld=()=>templateWorld('market')
export const workshopWorld=()=>templateWorld('workshop')
export const inheritanceWorld=()=>templateWorld('inheritance')
export const passWorld=()=>templateWorld('pass')
export const tandemWorld=()=>templateWorld('tandem')
export const detourWorld=()=>templateWorld('detour')
export const portageWorld=()=>templateWorld('portage')
export const menderWorld=()=>templateWorld('mender')
export const keeperWorld=()=>templateWorld('keeper')
export const rainWorld=()=>templateWorld('rain')
export const willowWorld=()=>templateWorld('willow')
