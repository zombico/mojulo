import {freeze,scopeOf} from './core/roots.mjs'
import {aggregate,focus} from './core/aggregate.mjs'

// One authored present. A millimetre is a world unit. No elapsed ticks.
export const base=freeze({gate:920,planter:270,cart:710,personWidth:440,lowGap:92,
  bakeryKey:true,agreement:true,postedOpen:false,correctionRead:false,
  fold:true,plumeEast:true,windowOpen:true,pianoSound:true,lessonPaid:true,
  reserve:12,loaves:12,shopClosed:true})
export const people=freeze({
  sol:['Sol','shop','Keep a promise without writing off tonight’s wages.'],
  leila:['Leila','lane','Complete one paid cart trip before her other shift.'],
  june:['June','flat','Keep the basil and the shared supper going.'],
  dev:['Dev','room','Get one difficult passage right on a borrowed piano.'],
  ruth:['Ruth','upstairs','Sleep before an early shift without losing the music altogether.'],
  vic:['Vic','depot','Keep tomorrow’s collection route clear.'],
  patch:['Patch','east','Attend to reachable food and cover.'],
  pip:['Pip','flat','Stay close to the familiar player and away from sharp sound.']
})
export const places=freeze({
 city:'Toronto',block:'Foxglove Cut',house:'Rear house',court:'Shared court',shop:'The bakery',flat:'June’s rented kitchen',upstairs:'Ruth’s bedroom',room:'Co-op music room',lane:'Service lane',east:'East hedge',depot:'Off-site depot',
 opening:'West passage',leaf:'Gate',stop:'Stop',lip:'Impact edge',paint:'Blue enamel',pot:'Basil planter',trolley:'Bread cart',batch:'Twelve loaves',list:'Supper ledger',bin:'Locked bin',rim:'Exposed fold',upright:'Piano',pane:'Sash',paper:'Old paper rota',rota:'Current rota',route:'Morning work order',roof:'Shared eaves',yard:'Laundry yard',shopfront:'Front counter',drain:'Paving seam',kitty:'Care envelope'
})
export const links=freeze([
 ['city','contains','block'],['block','contains','house'],['house','opens onto','court'],['court','has assembly','opening'],['opening','has moving object','leaf'],['leaf','bears component','stop'],['stop','has detail','lip'],['lip','has surface','paint'],
 ['house','contains','flat'],['house','contains','upstairs'],['house','has','roof'],['block','contains','lane'],['block','contains','shop'],['block','contains','room'],['room','holds','upright'],['upstairs','has','pane'],['room','faces','pane'],['court','shares air with','room'],['lane','ends at','east'],['opening','connects','lane'],['opening','constricted by','pot'],['flat','tends','pot'],['shop','holds','batch'],['shop','has','shopfront'],['shopfront','displays','paper'],['batch','committed by','list'],['list','served via','trolley'],['trolley','requires','opening'],['rota','supersedes','paper'],['lane','contains','bin'],['bin','has rim condition','rim'],['bin','assigned to','route'],['depot','issues','route'],['yard','abuts','court'],['yard','drains to','drain'],['drain','runs under','leaf'],['kitty','pays for','upright'],
 ...Object.entries(people).map(([k,v])=>[k,'located at',v[1]]),
 ['june','tends','pot'],['sol','signed','list'],['leila','controls','trolley'],['dev','plays','upright'],['ruth','helped fund','kitty'],['vic','assigned','route'],['patch','downwind site','east'],['pip','recognizes','dev'],['june','responsible for','bin']
])
export function manifest(patch={}){
 for(const k of Object.keys(patch))if(!(Object.hasOwn(base,k))||typeof patch[k]!==typeof base[k])throw Error('invalid field '+k)
 const s=freeze({...base,...patch})
 for(const [k,v] of Object.entries(s))if(typeof v==='number'&&(!Number.isInteger(v)||v<0))throw Error(k)
 // Clearance is measured independently from permissions, bookings and beliefs.
 const clearance=Math.max(0,s.gate-s.planter)
 const facts=freeze({clearance,margin:clearance-s.cart,personFits:clearance>=s.personWidth,cartFits:clearance>=s.cart,
  allowed:s.agreement,singleCartHandoffPossible:s.agreement&&s.bakeryKey&&clearance>=s.cart&&s.loaves>=s.reserve,
  bulkHeld:Math.min(s.reserve,s.loaves),freeLoaves:Math.max(0,s.loaves-s.reserve),
  soundOutside:s.pianoSound,soundUpstairs:s.pianoSound&&s.windowOpen,
  atHedge:s.fold&&s.plumeEast,locked:true,gapBelow:s.lowGap})
 const scope=scopeOf({world:'Foxglove Cut',revision:'22:30/'+JSON.stringify(Object.values(s)),boundary:'block plus named dependencies',obligation:'one present • no actions committed'})
 const entities={...places,...Object.fromEntries(Object.entries(people).map(([k,v])=>[k,v[0]]))}
 Object.assign(entities,{opening:{name:places.opening,clearance},trolley:{name:places.trolley,width:s.cart},rim:{exposed:s.fold},rota:{authorization:s.agreement},batch:{count:s.loaves},pane:{open:s.windowOpen}})
 const w=freeze({revision:scope.revision,entities})
 const group=aggregate(w,'block',Object.keys(entities),links)
 const read=k=>focus(w,group,k).value
 // The following records are a whitelist of percepts and documents. No global state is returned.
 const evidence={
 sol:{order:read('batch').count,reserved:s.reserve,contract:read('rota').authorization,frontClosed:s.shopClosed},
 leila:{cart:read('trolley').width,hasKey:s.bakeryKey,oldNotice:s.postedOpen,estimate:'a person-sized opening',...s.correctionRead?{update:s.agreement}:{}},
 june:{leaves:'drooping',ownPassage:facts.personFits,assignment:'bin',smell:'basil'},
 dev:{tone:s.pianoSound,paid:s.lessonPaid,room:'booked',instrument:'upright'},
 ruth:{audible:facts.soundUpstairs,shift:'early',contribution:'piano fund'},
 vic:{address:'west collection point',assignment:'tomorrow',reported:'normal'},
 patch:{odor:facts.atHedge,cover:'dense',metalMemory:'hard edge resisted'},
 pip:{tone:facts.soundOutside,pattern:s.pianoSound?'familiar':'absent',cover:'under table'}
 }
 const permissions={
 sol:['order','reserved','contract','frontClosed'],leila:['cart','hasKey','oldNotice','estimate','update'],june:['leaves','ownPassage','assignment','smell'],dev:['tone','paid','room','instrument'],ruth:['audible','shift','contribution'],vic:['address','assignment','reported'],patch:['odor','cover','metalMemory'],pip:['tone','pattern','cover']
 }
 // A local inference is computed only from that inhabitant's evidence.
 const views={}
 for(const [id,o] of Object.entries(evidence)){
 if(Object.keys(o).some(k=>!permissions[id].includes(k)))throw Error('unscoped evidence')
 const account={
 sol:()=>[o.contract?'Handoff authorized':'Handoff suspended',Math.max(0,o.order-o.reserved)+' loaves free for sale','clearance'],
 leila:()=>[(o.update??o.oldNotice)?'I have permission':'I lack permission',o.hasKey?'I can operate the gate':'No key on me','exact width'],
 june:()=>[o.ownPassage?'I can get through':'I cannot get through','The basil needs attention','cart width'],
 dev:()=>[o.paid?'The lesson is paid':'Payment unresolved',o.tone?'I can hear the passage':'The keys are quiet','bedroom sound'],
 ruth:()=>[o.audible?'I hear the piano':'I hear no piano','An early start matters','room occupancy'],
 vic:()=>['No obstruction reported','Collection is assigned','current lane condition'],
 patch:()=>[o.odor?'Localized food cue':'No food cue here','Cover available','lid and contents'],
 pip:()=>[o.tone?'Familiar phrase':'No phrase here','Shelter available','player identity from sound alone']
 }[id]()
 views[id]={place:people[id][1],concern:people[id][2],evidence:o,account}
 }
 return freeze({scope,s,facts,views,world:w,group})
}
