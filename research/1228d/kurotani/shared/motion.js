// A read-only motion layer. Units are metres, radians and 60 Hz simulation ticks.
const {sin,cos,min,max,abs,hypot,PI,exp}=Math
const sat=x=>min(1,max(0,x)),ease=x=>(x=sat(x),x*x*(3-2*x))
function mix(a,b,x){return a.map((v,i)=>v+(b[i]-v)*x)}
function path(keys,x){
 for(let i=1;i<keys.length;i++){
  let [a,u]=keys[i-1],[b,v]=keys[i]
  if(x<=b)return mix(u,v,ease((x-a)/(b-a)))
 }
 return [...keys.at(-1)[1]]
}
// Grip, blade direction, lowered hips, forward lean, axial turn, lead step, arc intensity.
const ready=[-.115,1.1,.392,.36,.32,1,0,.06,.08,.1,0]
const high=[-.35,1.673,.164,-.53,.87,-.56,.105,-.012,-.81,.05,0]
const low=[-.347,.945,.148,-.086,.122,1,.115,.22,-.64,.24,0]
const cross=[.435,.995,.363,.91,-.40,.13,.143,.32,.88,.82,0]
const guard=[-.231,1.178,.425,.77,.68,.19,.078,.158,-.16,.34,0]
const down=[-.37,1.13,.33,-.95,-.265,.22,.089,.245,-.72,.64,0]
const heavy=[.08,1.10,.68,.19,-.095,1,.18,.389,.50,1,1]
const thrust=[-.096,1.173,.746,.05,.02,1,.19,.492,-.27,1,0]
function form(a,t,beat){
 const {act,age,strike,duration}=a,u=age-strike,phase=age/max(1,duration)
 let q=[...ready],breath=sin(t*.046+(a.id==='e'?2:0))
 q[1]+=.021*breath;q[3]+=.047*breath
 if(act==='guard')q=mix(q,guard,ease(age/4))
 if(act==='parry')q=path([[0,guard],[6,[-.16,1.31,.51,.81,.52,.28,.093,.151,.24,.4,0]],[11,[.31,1.408,.46,.96,.31,-.125,.06,.19,.63,.64,.5]],[18,[.26,1.185,.35,.92,.21,.32,.095,.22,.34,.4,0]],[28,guard]],age)
 if(act==='attack'||act==='cut'){
  // Rotation starts in the hips. The point trails until the wrists turn over.
  let load=act==='attack'?-.33:-.62
  const gather=[load,1.445,.24,-.628,.74,-.16,.094,-.046,-.705,.05,0]
  q=path([[0,q],[max(1,(strike-9)*.46),gather],[strike-8,high],
   [strike-4,[-.247,1.584,.41,-.64,.76,.25,.178,.23,-.23,.59,.39]],
   [strike,heavy],[strike+5,cross],[strike+10,[.402,.96,.24,.78,-.375,-.219,.119,.255,.89,.60,0]],
   [duration-1,act==='cut'?cross:ready]],age)
  q[10]=sat(1-abs(u)/6)
 }
 if(act==='return'){
  q=path([[0,cross],[12,[.43,1.096,.20,1,.02,-.21,.126,.13,.99,.23,0]],
  [20,[.39,1.164,.252,1,.17,-.26,.158,.12,.74,.35,0]],
  [24,[.295,1.254,.45,.95,.24,.19,.162,.28,.39,.64,0]],
  [27,[-.067,1.213,.66,-.19,.032,1,.146,.31,-.36,.89,1]],
  [32,down],[37,down],[45,ready]],age)
  q[10]=sat(1-abs(u)/6)
 }
 if(act==='thrust'){
  q=path([[0,ready],[14,low],[27,[-.32,1.025,.089,.042,.055,1,.172,.204,-.92,.24,0]],
  [30,[-.341,1.002,.042,.041,.048,1,.202,.28,-.89,.25,0]],
  [38,[-.335,1.01,.061,.051,.069,1,.212,.30,-.894,.30,0]],
  [43,[-.26,1.072,.345,.17,.078,1,.179,.369,-.24,.76,0]],
  [50,thrust],[55,[-.111,1.04,.73,.12,-.08,1,.216,.57,-.26,1,0]],
  [69,a.shots?[.21,.895,.49,.62,-.523,.51,.202,.545,.34,.89,0]:ready]],age)
 }
 if(act==='open')q=mix([.21,.895,.49,.62,-.523,.51,.202,.545,.34,.89,0],ready,ease((phase-.59)/.41))
 if(act==='dodge')q=path([[0,guard],[4,[.109,.93,.283,.867,.31,.27,.268,.583,.12,.24,0]],[13,[.367,.785,.249,.653,-.184,-.75,.324,.599,.648,.68,0]],[21,[.28,.897,.328,.969,-.14,-.115,.156,.36,.54,.32,0]],[29,ready]],age)
 if(act==='hit'||act==='recoil')q=path([[0,ready],[5,[-.44,1.26,.14,-.91,.44,.02,.081,-.21,-.64,.14,0]],[11,[-.29,1.1,.242,-.79,.355,.435,.157,-.14,-.34,.68,0]],[max(15,duration),ready]],age)
 if(act==='dead')q=[.23,.568,.36,.76,-.37,.361,.481,.86,.24,0,0]
 const b=beat
 if(b&&b.pair[a.id]){
  let dt=t-b.t
  let init=b.pair[a.id]
  const defender=a.id===b.who
  if(dt<14&&dt>=0){
   const ex=mix(init,q,ease(dt/(a.act==='recoil'&&duration<=7?7:14)))
   const drive=sin(min(1,dt/12)*PI)*exp(-dt*.095)
   const kick=(b.type==='parry'?1.2:b.type==='block'?.66:1)
   ex[2]-=drive*.156*kick
   ex[7]-=drive*(defender?.16:.093)*kick
   ex[6]+=drive*.094*kick
   ex[3]+=drive*(defender?.29:-.235)*kick
   ex[4]+=drive*(defender?.15:.91)*kick
   ex[8]+=drive*(defender?.255:-.36)*kick
   if(!defender)ex[10]=sat(1-dt/4)*init[10]
   q=ex
  }
 }
 return q
}
function toWorld(a,[x,y,z]){
 return [a.x+cos(a.yaw)*x+sin(a.yaw)*z,y,a.z+cos(a.yaw)*z-sin(a.yaw)*x]
}
function aim(a,q,target){
 const x=target[0]-a.x,z=target[2]-a.z
 const d=[x*cos(a.yaw)-z*sin(a.yaw)-q[0],target[1]-.012-q[1],x*sin(a.yaw)+z*cos(a.yaw)-q[2]]
 return [...q.slice(0,3),...d.map(k=>k/hypot(...d)),...q.slice(6)]
}
export const impact=v=>['parry','hit','block'].includes(v.type)
export function hold(v,weighted){
 return weighted?({block:2,parry:6,hit:v.act==='thrust'?6:4}[v.type]||0)/60:({parry:.058,hit:.048}[v.type]||0)
}
export function contact(s,v){
 const a=s[v.who],b=a===s.p?s.e:s.p
 let pair={},target
 if(v.type==='block'||v.type==='parry'){
  const d=hypot(a.x-b.x,a.z-b.z),slant=v.act==='return'?-1:1
  target=[(a.x+b.x)/2+.067*slant*(b.z-a.z)/d,1.455,(a.z+b.z)/2-.067*slant*(b.x-a.x)/d]
  pair[a.id]=aim(a,[-.216*slant,1.017,.405,0,0,1,.124,.144,-.32*slant,.43,0],target)
  pair[b.id]=aim(b,[-.374*slant,1.231,.271,0,0,1,.15,.234,.052,.86,.91],target)
 }else{
  const d=hypot(a.x-b.x,a.z-b.z)
  const cut=v.act!=='thrust'
  target=[a.x+(b.x-a.x)*.128/d,cut?1.315:1.129,a.z+(b.z-a.z)*.128/d]
  pair[b.id]=aim(b,cut?[.124,1.215,.585,0,0,1,.153,.314,.31,.915,1]:thrust,target)
  pair[a.id]=[.014,1.035,.384,.56,.44,.85,.071,-.046,.216,.341,0]
 }
 return {type:v.type,t:s.t,who:a.id,act:v.act,point:target,pair}
}
export function blade(a,q){
 return [toWorld(a,[q[0],q[1]+.012,q[2]]),toWorld(a,q.slice(0,3).map((x,i)=>x+(i===1?.012:0)+1.29*q[i+3]/hypot(...q.slice(3,6))))]
}
export function advance(s,old){
 const hit=s.events.find(impact),beat=hit?contact(s,hit):old&&s.t-old.beat?.t<=24?old.beat:null
 let out={t:s.t,beat}
 for(let k of ['p','e']){
  let a=s[k],q=form(a,s.t,beat),prev=old?.[k]
  // The last four ticks of a visible defense can shape the approach.
  // No collision is awarded here. It may still miss or be interrupted.
  if(!hit){
   for(let striker of [s.e,s.p]){
    const receiver=striker===s.p?s.e:s.p, gap=striker.strike-striker.age
    if(gap<1||gap>4||!striker.strike||striker.spent)continue
    if(hypot(striker.x-receiver.x,striker.z-receiver.z)>2.16)continue
    if(receiver.act==='parry'||receiver.act==='guard'&&striker.act!=='thrust'){
     const meet=contact(s,{who:receiver.id,type:'block',act:striker.act})
     let power=sat(1-gap/5)
     q=mix(q,meet.pair[k],(k===receiver.id?.95:.82)*power**1.46)
     if(k===striker.id)q[10]=sat(1-gap/6)
    }
   }
  }
  if(prev&&!hit&&prev.act!==a.act&&a.act!=='dead')q=mix(prev.q,q,.22)
  if(prev&&!hit&&a.age>0&&a.age<=3&&!beat&&['guard','run','idle','thrust','attack'].includes(a.act))q=mix(prev.q,q,.26+.18*a.age)
  const [base,tip]=blade(a,q)
  let trail=q[10]>.001?[[base,tip],...(prev?.trail||[]).slice(0,5)]:[]
  if(q[10]>0&&prev&&!prev.trail.length)trail.push([prev.base,prev.tip])
  out[k]={q,act:a.act,trail,base,tip}
 }
 return out
}
