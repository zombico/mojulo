import {freeze,scopeOf} from './core/roots.mjs'
import {aggregate,focus} from './core/aggregate.mjs'
// Positions are discrete lane sites. Zero is the door. The bin lies between 5 and 6.
// Both observers read revision t. Only settle writes revision t+1.
const options={human:true,animal:true,window:true,fold:true,delay:0,hunger:6}
const pick=xs=>xs.filter(x=>x.score>0).sort((a,b)=>b.score-a.score)[0]
const bid=(score,id,why)=>({score,id,why})
function sense(w,c){
 const world={revision:w.rev,entities:{rim:w.food,latch:w.locked,door:w.x>=0,sound:w.noise,air:w.food?1:0,sign:w.track,place:w.r}}
 const view=aggregate(world,'one lane',Object.keys(world.entities),[['latch','vibrates into','sound'],['rim','conditions','air'],['place','disturbs','sign']])
 const get=k=>focus(world,view,k).value
 const h=freeze({here:w.x,heard:w.x<0&&get('sound')*(c.window?1:.18)>.5,see:w.x>=0&&w.r>=6&&w.r<10&&!w.gone,
  snag:w.x===5&&get('rim'),sign:w.x===5&&get('sign'),busy:w.busy,alert:w.alert,done:w.done,carrying:w.carry})
 const r=freeze({here:w.r,smell:get('air')?12-w.r:0,near:w.r===6,food:w.r===6&&get('rim'),resists:w.feedback,
  light:get('door'),approach:w.x>=0?Math.max(0,8-(w.r-w.x)):0,knows:w.knows,edge:w.edge,pulled:w.pulled,reward:w.reward,gone:w.gone,drive:c.hunger})
 return {h,r}
}
function resident(o){
 let actions=[bid(1,'read','The lane is quiet from inside. No reason to leave the kitchen.')]
 if(o.heard||o.alert){
 actions.push(bid(o.busy?14:0,'finish','The pan is still on the stove. Finish first.'),
 bid(10,'check','A metal knock outside. Check for another spill before collection.'))}
 if(o.here>=0){
 actions.push(bid(6,'return',o.carrying?'Take the stained strip indoors.':'The inspection is over. Go back inside.'))
 if(!o.done)actions.push(bid(o.see?16:0,'wait','Movement near the bin. Give it room to leave.'),
 bid(o.here<5?8:0,'walk','No movement in sight. Inspect the rim up close.'),
 bid(o.snag?12:0,'clean','Food is caught outside the seal. Remove the strip and tuck the next liner fully inside.'),
 bid(o.here===5?7:0,'inspect',o.sign?'Scuffs, but no exposed food. The latch held.':'No exposed food. The latch held.'))
 }
 return pick(actions)
}
function forage(o){
 if(o.gone)return bid(1,'gone','The lane is behind me.')
 let risk=o.light?11+o.approach*2:0
 let choices=[bid(2,'leave',o.reward?'Carry the scrap to cover.':'No useful scent. Continue down the lane.'),
 bid(risk,'hide',o.here>=10?'Stay in cover while the doorway is bright.':'Light and movement. Put distance between us.'),
 bid(o.smell&&!o.near&&!o.reward?o.drive+o.smell*.36:0,'follow','The smell strengthens toward the post.')]
 if(o.near&&o.food&&!o.reward){
 choices.push(bid(o.knows||o.resists?0:o.drive+3,'test','Try lifting the edge where the smell is strongest.'),
 bid(o.edge||o.pulled?0:o.drive+1,'probe',o.resists?'The hard edge held. Feel along the softer edge.':'Skip the hard edge. Find the loose fold.'),
 bid(o.edge||o.pulled?o.drive+3:0,'pull',o.pulled?'One more pull on the loose strip.':'The fold gives under a paw. Pull it.'))
 }
 return pick(choices)
}
function settle(w,h,r,c){
 const n={...w,t:w.t+1,noise:0,feedback:false},e=[]
 const H=h.id,R=r.id
 if(H==='finish'){n.alert=true;n.busy--}
 if(H==='check'){n.alert=false;n.x=0;e.push('The door opens. Light reaches the lane.')}
 if(H==='walk')n.x++
 if(H==='clean'){n.done=true;n.carry=true;n.prevent=true;e.push('The resident learns where the liner caught.')}
 if(H==='inspect')n.done=true
 if(H==='return'){n.x--;if(n.x<0){n.carry=false;e.push('The door closes. The lane darkens.')}} 
 if(R==='follow')n.r--
 if(R==='hide'){n.r=Math.min(10,n.r+2);if(w.r<10&&w.r+2>=10)e.push('The raccoon reaches cover.')}
 if(R==='test'){n.noise=1;n.feedback=w.locked;n.knows=w.locked;n.track=true;e.push('The latch rattles. The lid holds.')}
 if(R==='probe'){n.edge=true;n.track=true;e.push('A soft fold gives under a paw.')}
 if(R==='pull'){n.pulled=true;if(w.pulled)n.reward=true;else e.push('The strip starts to tear.')}
 if(H==='clean'&&n.reward&&!w.reward)throw Error('conflicting claims')
 if(H==='clean'){n.food=false;n.owner='kitchen';e.push('The food-stained strip leaves the rim.')}
 if(n.reward&&!w.reward){n.food=false;n.owner='raccoon';e.push('The scrap comes free. Nothing inside was taken.')}
 if(R==='leave'){n.r=Math.min(12,w.r+1);n.gone=n.r===12;if(n.gone)e.push('The raccoon leaves the lane.')}
 return {n,e}
}
export function run(settings={}){
 let c={...options,...settings},nights=[],memory={knows:false,prevent:false}
 for(let day=1;day<=2;day++){
 let food=c.fold&&!(c.human&&memory.prevent)
 let w={t:0,day,x:-1,r:10,food,owner:food?'rim':'inside',locked:true,noise:0,track:false,feedback:false,busy:c.delay,alert:false,done:false,carry:false,edge:false,pulled:false,reward:false,gone:!c.animal,...memory}
 let log=[]
 for(let i=0;i<36;i++){
 w.rev='lane/'+day+'/'+i;freeze(w)
 let obs=sense(w,c),h=c.human?resident(obs.h):bid(0,'absent','Nobody is home.'),r=c.animal?forage(obs.r):bid(0,'absent','No visitor tonight.')
 let {n,e}=settle(w,h,r,c)
 log.push({w,h,r,e,obs});w=n
 if(w.x<0&&!w.alert&&!w.noise&&w.gone){log.push({w:{...w,rev:'lane/'+day+'/'+w.t},h:bid(0,'end',w.prevent?'The next liner will be tucked inside.':'No further reason to act.'),r:bid(0,'end',w.reward?'The scrap went into cover.':w.gone?'The lane is empty.':'No food scent draws an approach.'),e:[]});break}
 }
 memory={knows:settings.rememberR!==false&&w.knows,prevent:settings.rememberH!==false&&w.prevent}
 nights.push(log)
 }
 return freeze({scope:scopeOf({world:'Midgard 01',revision:'1',boundary:'two evenings at one bin',obligation:'one outside scrap, no access through the lid'}),settings:c,nights})
}
