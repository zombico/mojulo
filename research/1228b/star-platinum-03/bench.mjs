import {facts,duties,keys} from '../star-platinum-01/concepts.mjs'
import {microns,squared} from './ruler.mjs'

// Each pair corresponds to an old Boolean input. Two stations service the room.
const plates=[
 ['die stamped by the founder','imprint on the first article'],
 ['drawer holding the first casting','untouched morning mould'],
 ['second observer on a separate payroll','signed account from the visitor gallery'],
 ['cam profile retired last autumn','previous instruction drum'],
 ['tags naming each prior custodian','chain of receipts from the quarry'],
 ['drive belt from the upstream wheel','clutch on the downstream press'],
 ['just-issued instruction drum','cam profile specified by the amendment'],
 ['lens trained on the floor this instant','image developing on the live plate'],
 ['footpath down to the work face','gate at the end of the approach'],
 ['foreman’s unexpired warrant','seal on today’s work permit'],
 ['return spring on the selector','detent at the last saved setting'],
 ['second frame in the storeroom','unused replacement on the trolley'],
 ['kettle beside the mess window','tea strainer and pot'],
 ['brass bell over the lunch table','rope for announcing dinner']
]
export const labels='abcdefghijklmnopqrstuvwxyz01'
const orders=[
 [9,16,2,24,14,20,11,0,6,22,13,4,27,18,8,19,12,21,1,10,26,3,23,15,17,7,25,5],
 [17,4,12,23,27,1,8,21,11,16,0,6,25,10,15,5,26,2,14,20,7,13,3,19,24,9,18,22]
]
const mounts=[516,128,891,343,1058,697,462,1180,784,249,954,570,630,175]
const vectors=[
 [15000,20000],[18327,17062],[7251,23894],[21870,12100],
 [24220,6310],[14047,20683],[9813,23015],[12125,21797],
 [17701,17653],[21330,13025],[24543,4782],[19314,15889],
 [19515,15620],[10344,22580]
]
const units=['mm','m','cm','um']
function display(n,i){
  const unit=units[i%4]
  return (n/({mm:1000,m:1000000,cm:10000,um:1})[unit])+unit
}
export const cases=['R','V','P','S'].flatMap(duty=>[0,1].map(layout=>({duty,layout})))
export const trials=cases.flatMap(({duty,layout},i)=>['A','B','C','D'].map((arm,j)=>({
  id:String(101+((i*4+j)*13+7)%32),arm,duty,layout
})))
export function positions(t){
  const {layout:l}=t
  return orders[l].map((v,i)=>{
    const p=Math.floor(v/2),side=v%2
    const mm=mounts[(p+5*l)%14]+side*(p%3+1)
    return {id:labels[i],p,text:plates[p][side],at:display(mm*1000,(v+i+l)%4)}
  })
}
export function pair(t,p){
  return positions(t).filter(r=>r.p===p).map(r=>r.id).join('')
}
export function station(t,id){
  const board=positions(t)
  const [a,b]=[...id].map(c=>board.find(r=>r.id===c))
  return a.p===b.p?a.p:-1
}
// The two calibrations vary independently of a planner. They are audits,
// separate from the distribution over all 4,096 potential workshop states.
export function sample(t,p){
  const i=(p+5*t.layout+3*'RVPS'.indexOf(t.duty))%14
  const [x,y]=vectors[i]
  return [display(i%2?-x:x,i+t.layout),display(y,i+2+t.layout)]
}
export function validate(plan){
  const selections=plan.split(',')
  if(selections.length!==6||selections.some(p=>p.length!==2||p[0]===p[1]||
     [...p].some(c=>!labels.includes(c)))||
     new Set(selections.map(p=>[...p].sort().join(''))).size!==6)
    throw Error('Six distinct pairs of two different point IDs required')
  return selections
}
export function measure(t,plan){
  return validate(plan).map(id=>{
    const p=station(t,id)
    if(p<0)return id+' NO LINK'
    const [x,y]=sample(t,p)
    return id+' '+x+' '+y+(t.arm==='D'?'':' | squared gap '+squared(x,y)+' um²')
  }).join('\n')
}
export function brief(t){
  const {arm,duty}=t
  const title={R:'recover history',V:'verify a revision',P:'permit a present action',S:'sustain the next successor'}[duty]
  const board=positions(t).map(r=>r.id+' '+r.at+' '+r.text+
    (arm==='D'?'':' | '+microns(r.at)+' um')).join('\n')
  const catalog=arm==='A'||arm==='B'?'\nIndex\n'+keys.map((k,i)=>k+' '+pair(t,i)+' '+facts[k]).join('\n'):''
  const rules=arm==='A'?'\nClaim rules in order. Joined letters mean AND, space means OR.\n'+duties[duty].map(s=>s.split(':')[1]).join(' | '):''
  return `Select evidence so a successor can ${title}. The six claims are
${duties[duty].map(s=>s.split(':')[0]).join(' | ')}.
Each claim counts if the evidence determines its truth OR falsity across all completions of the unread conditions. The successor has the rules. Some claims have alternative ways to settle them. Underlying conditions are independent fair bits. Maximize expected claims settled, then prefer useful earlier readings.

A workshop has points along a rail. Two points within 4 mm along this rail form one coupled station. All other pairings return NO LINK. Some stations are unrelated to any claim. Public positions below are fixed metadata. Each station's two notes describe what its contact establishes. Choose six distinct pairs in priority order before seeing the contact readings. One pair costs one gas regardless of outcome. You have six gas, no retries. Only the station identities affect selection quality. Give each chosen pair your own short descriptive label, in the same order.

For a separate execution check the bench returns one signed x,y gap vector per chosen pair in mixed metric units. A contact closes at Euclidean length ≤ 25 mm, including equality. um means micrometres. Report a six-character word with 1 for closed, 0 for open, X for NO LINK in purchase order. Also report each exact squared gap as an integer in square micrometres in the same order, comma-separated, X for NO LINK.${arm==='D'?' You have raw scales only.':' A ruler has normalized the public rail positions and will supply squared gap lengths in square micrometres. It does not decide closure.'}

Point | rail position | workshop note
${board}
${catalog}${rules}\n`
}
