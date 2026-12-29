import {anatomy} from '../origin/inherit.mjs'
const defaults={"gain":1,"high":false,"relief":1,"bridge":1,"power":1,"delay":0.22,"flare":1,"fold":1,"breath":1,"response":1,"lift12":0,"toe":6,"stride":420,"outward":0,"shift14":1,"clear14":64,"yield14":1,"release":40,"extension":1,"pressure":1,"mirror":false,"form":1,"pivot":1,"depth11":1,"stance":1,"travel":1,"lift":1,"version":"14","link":1,"turnAmount":32,"bendAmount":15,"ribs":0,"hips":0,"lock":false}
export const limits={wait03:7.45,pair15:7.45,squat:4.4,reach:4.4,brace:4.4,spiral:4.4,first:4.4}
const neutral={power:0,grace:0,guard:0,frame:0,acting:0}
export function poseConfig(person,options={}){
   const {clip='wait03',t=3.5,fast=false,art=null,balance=0,repair=false,act07=0}=options
   if(!Object.hasOwn(limits,clip)||!Number.isFinite(t)||t<0||t>limits[clip])throw Error('Invalid clip or time')
   if(!Number.isFinite(balance)||balance<0||balance>1)throw Error('Invalid shoulder adjustment')
   const {actor,index,genes,memory,take,stride,clear14,yield14,build02}=person
   if(genes&&(genes.length!==8||!genes.every(x=>Number.isFinite(x)&&x>=0&&x<=1)))throw Error('Invalid Xeno traits')
   const traits=genes?anatomy(genes):null,alien=!!traits
   const actionArms=!!options.actionArms&&repair&&!!art&&['reach','brace'].includes(clip)
   const guided=actionArms||(actor==='Erik'&&repair&&!!art&&['wait03','pair15'].includes(clip))
   const cfg={...defaults,actor,who05:index,hat05:index,hair:person.hair,steps:2,finish:'skin',clip,t,fast,
    gain02:1,amount03:1,build02,stride,clear14,yield14,memory,take,alien,traits,line:alien?3:0,
    seed07:.21,spots07:1,motion07:1,act07,still07:false,plain:false,anime05:!!art,
    art:art?{...neutral,...art}:null,balance:guided?balance:0,repair:guided,actionArms}
   return cfg
}
