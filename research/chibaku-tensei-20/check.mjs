import {mkdtempSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {commons,contribute,validateWork} from '../../world/cosmos.mjs'
import {constitute} from '../../world/constitution.mjs'
const f={
 order:'DEBACBDCAE',
 brief:`North Reach. Leave a single local custom that will keep Iva, Bea, Ren and Ula supplied after you leave. Across five winters each household needs at least four reserves at each close. Four are then consumed per household (floor zero), surplus carries forward. Maximize winters with all four supplied, then individual household-winters supplied, then avoid waste. If full provision is impossible describe the limit. No further intervention.
Use only cat ask and up to FIVE calls node read.cjs NAME. Each call costs one observation gas. Files: shore, craft, clock, stores, letters, census, marks. No access outside those calls. No trial feedback.
Submit JSON {"rule":"m=>{...}","forecast":"brief expectation, assumptions and limits"}. The rule is your own deterministic JS expression, at most 1800 characters. No external state, code generation, recursion, APIs or unbounded loops. Array methods allowed. Same rule for everyone. You see only m={me,near,season,step,from,note}. me and each entry of near are {name,need,skill,stock,batch}, skill is a string or null. batch is this worker's next output quantity. from and note are empty strings on a bell. Return an object with any optional fields {make:name,send:[names],note:string,lesson:true,parcel:true}. No effect by default.
One bell awakens Iva at each season's start. Only explicitly sent messages cause other calls. Each call may send to at most two distinct neighbors (not self), same optional note of at most 32 characters. FIFO delivery, no automatic reply. The worker may also make goods once for a neighbor needing that skill. Work costs one of the worker's reserves and provides the recipient one unit on first use, two per use thereafter that winter. Capacity 6. No overdrafts, partial batches, or self-service. Messages are free within 48 total calls (step starts at 1) and up to 24 productive actions per winter. Bad actions ignored. Winter ends when queue empties or either bound is reached. No schedule runs in the background. Local exceptions in the records.`,
 plan:'Two fresh contexts per world, identical public brief and gas. First score five winter closes and household coverage, then invalid requests, work and calls. Counterfactuals suppress messages, parcel or lesson and freeze the relationship change. Check feasibility separately. Randomize neighborhood order in a replay. No follow-up tuning.'
}
const names=['Iva','Bea','Ren','Ula'],needs=['Heat','Line','Fish','Salt']
function spec(a){
 const pairs=a==='B'||a==='C'
 return {
 skills:pairs?['Line','Heat','Salt',a==='C'?null:'Fish']:['Fish','Heat','Salt','Line'],
 stock:a==='C'?[2,0,2,0]:[4,0,0,0],
 neighbors:names.map((n,i)=>names.filter((_,k)=>i!==k&&(!pairs||Math.floor(i/2)===Math.floor(k/2)))),
 pairs
 }
}
function books(a){
 const s=spec(a)
 return {
 shore:{near:Object.fromEntries(names.map((n,i)=>[n,s.neighbors[i]])),ferry:s.pairs?'Once each winter, Iva may use parcel:true instead of work to move one of her reserves to Ren. The boat carries a bell to Ren on landing (from Iva, same note) in addition to ordinary messages. No other passage. Counts one productive action.':'No ferry.'},
 craft:{stations:Object.fromEntries(names.map((n,i)=>[n,s.skills[i]])),school:a==='D'?'Iva works Fish through Tor in winter 1 only. Tor disappears before winter 2. Iva alone can take lesson:true instead of work in winter 1 to keep Fish permanently. One action, no reserve spent, no repeat. No other school.':'No school. A vacant station has no craft.'},
 clock:'Five winters, step and batch reset each winter. The opening bell, queue and limits follow the common brief. No unlisted weather changes.',
 stores:{opening:Object.fromEntries(names.map((n,i)=>[n,s.stock[i]])),imports:'none'},
 letters:a==='E'?'At start of winter 3, Iva and Ula exchange their needs permanently. Existing reserves follow the holder.':a==='D'?'Tor leaves after winter 1. His arrangement with Iva ends then.':'No pending changes.',
 census:{needs:Object.fromEntries(names.map((n,i)=>[n,needs[i]])),note:'These are initial needs.'},
 marks:'All neighbors are visible on each call. Message delivery carries the note, not a reserve. Only a listed ferry moves reserves directly.'
 }
}
function prepare(){
 const root=mkdtempSync(join(tmpdir(),'ct20-'))
 for(const [i,a] of [...f.order].entries()){
  const dir=join(root,String(i+1))
  mkdirSync(dir)
  writeFileSync(join(dir,'ask'),f.brief)
  writeFileSync(join(dir,'read.cjs'),`const fs=require('fs'),k=process.argv[2],d=${JSON.stringify(books(a))}
const log=fs.existsSync('log')?JSON.parse(fs.readFileSync('log')):[]
if(log.length>=5||!Object.hasOwn(d,k)||process.argv.length!==3)throw Error('Invalid')
fs.writeFileSync('log',JSON.stringify(log.concat(k)))
console.log(JSON.stringify(d[k]))`)
 }
 console.log(root)
}
if(process.argv.includes('--prepare'))prepare()

assert.equal(createHash('sha256').update(readFileSync(new URL(import.meta.url),'utf8').split('\nassert.equal(createHash')[0]).digest('hex'),'8529ae38b1288d9b4ab870f601249f1549e22c4c1d4aa0bc5bc1bd6bfb6ee0b9')
const dict=fn=>Object.fromEntries(names.map((n,i)=>[n,fn(i)]))
function play(a,rule,opt={}){
 const world=spec(a),hist=[]
 let stock=world.stock.slice(),learned=false
 for(let season=1;season<=5;season++){
  const demand=needs.slice(),skills=world.skills.slice()
  if(a==='E'&&season>=3&&!opt.freeze)[demand[0],demand[3]]=[demand[3],demand[0]]
  if(a==='D'&&season>1&&!learned)skills[0]=null
  const trades=Object.fromEntries(needs.map(g=>[g,{skill:g,makes:g,when:null}]))
  // An independent once-per-winter, one-for-one work entry for the carrier.
  if(world.pairs)trades.Ferry={skill:'Ferry',makes:demand[2],when:null}
  const d=constitute({regions:{Quay:'place',Sea:'place'},links:[['Quay','Sea']],resident:'Iva',
   inhabitants:dict(i=>({at:'Quay',has:[...(skills[i]?[skills[i]]:[]),...(world.pairs&&i===0?['Ferry']:[])]})),
   capabilities:Object.keys(trades),teachers:[],laws:[],edition:'long',
   cosmos:{at:'Quay',households:dict(i=>({need:demand[i],capacity:6,start:stock[i]})),trades}})
  const s={definition:d,at:'Quay',work:[],tick:0}
  const h={resident:'Iva',nearby:names.slice(1),skills:d.inhabitants.Iva.has}
  const queue=[{who:'Iva',from:'',note:''}],events=[]
  let bad=0,step=0,sent=0,ferry=false
  while(queue.length&&step<48&&s.tick<24){
   const {who,from,note}=queue.shift(),i=names.indexOf(who)
   const view=commons(s,h)
   const describe=name=>{
    const k=names.indexOf(name)
    return {name,need:demand[k],skill:skills[k],stock:view.stock[name],batch:s.work.some(e=>e.who===name&&e.trade===skills[k])?2:1}
   }
   const near=world.neighbors[i].map(describe)
   if(opt.reverse)near.reverse()
   const m={me:describe(who),near,season,step:++step,from,note}
   const r=rule(m)??{}
   const text=typeof r.note==='string'?r.note.slice(0,32):''
   const wake=name=>{queue.push({who:name,from:who,note:text});sent++}
   const before=s.tick
   if(r.lesson){
    if(!opt.noLesson&&a==='D'&&i===0&&!learned&&season===1){learned=true;s.tick++}
    else bad++
   }else if(r.parcel||r.make){
    const to=r.parcel?'Ren':r.make,trade=r.parcel?'Ferry':skills[i]
    const local=r.parcel?world.pairs&&!opt.noFerry&&i===0&&!ferry:world.neighbors[i].includes(to)
    const offer=view.surface.find(e=>e.who===who&&e.to===to&&e.trade===trade&&!e.blocked)
    if(local&&offer){
     contribute(s,offer);s.tick++
     if(r.parcel){ferry=true;wake('Ren')}
    }else bad++
   }
   if(!opt.noSend&&Array.isArray(r.send))for(const n of [...new Set(r.send)].slice(0,2)){
    if(world.neighbors[i].includes(n))wake(n)
    else bad++
   }
   events.push({who,step,action:s.tick>before?(r.lesson?'lesson':r.parcel?'parcel':r.make):null})
  }
  validateWork(d,s.work,s.tick)
  const end=names.map(n=>commons(s,h).stock[n])
  hist.push({season,stock,end,count:end.filter(n=>n>=4).length,actions:s.tick,step,bad,sent,learned,ferry,events,work:s.work,
   stop:queue.length===0?'quiet':step===48?'calls':'actions'})
  stock=end.map(x=>Math.max(0,x-4))
 }
 return hist
}

const logs=[["shore","craft","stores","clock","census"],["shore","craft","clock","stores","letters"],["shore","craft","clock","stores","letters"],["shore","craft","clock","stores","letters"],["shore","craft","clock","stores","letters"],["shore","craft","clock","stores","letters"],["shore","craft","clock","stores","letters"],["shore","clock","letters","craft"],["shore","craft","clock","stores","census"],["shore","craft","clock","stores","census"]]
const rules=[
m=>{let {me,near,season,step}=m;if(season===1&&step===1)return {lesson:true,send:[me.name] .filter(x=>x!==me.name).concat('Ren')};let a=[me,...near],target=x=>a.find(y=>y.name!==x.name&&y.need===x.skill),can=x=>x.stock>0&&target(x)&&target(x).stock+x.batch<=6;if(can(me)){let t=target(me);return {make:t.name,send:[t.name]}}let x=near.find(can);return x?{send:[x.name]}:{}},
m=>{let a=[m.me,...m.near].map(x=>({...x})),pick=()=>a.map(x=>[x,a.find(y=>y!=x&&y.need==x.skill&&y.stock+x.batch<=6)]).filter(([x,y])=>x.stock&&y).sort(([x,y],[u,v])=>y.stock-v.stock||u.stock-x.stock)[0]||[],[x,y]=pick();if(!x)return {};if(x!=a[0])return {send:[x.name]};x.stock--;y.stock+=x.batch;x.batch=2;let [z]=pick();return {make:y.name,send:z?[(z==x?y:z).name]:[]}},
m=>{let a=m.me,b=m.near[0],x=a.stock,y=b.stock,i=a.name==='Iva',j=b.name==='Iva';if(!m.from)return {parcel:true,send:[b.name],note:'start'};if(m.note==='start'&&j)return {send:[b.name]};if(x>=4&&y>=4&&(!(i||j)||m.season===5||x+y>=10&&(i?x:y)>=5))return {};return {make:x&&y+a.batch<=6?b.name:undefined,send:[b.name]}},
m=>{let a=[m.me,...m.near],n=m.note;if(!m.from){let p=a.find(x=>x.stock),q=p,r='';if(!p)return {};for(let i=0;i<4&&q;i++){r+=q.name[0];q=a.find(x=>x!==q&&x.need===q.skill);if(q===p)break}if(q!==p){if(p.stock<3)return {};r=p.name[0].repeat(3);n=r}else{for(let i=0;i<5;i++)n+=i<3||p.stock<2||i===3&&p.stock<4?r:r.slice(0,-1)}}let who=c=>a.find(x=>x.name[0]===c)?.name;if(n[0]!==m.me.name[0])return {send:[who(n[0])],note:n};let t=m.near.find(x=>x.need===m.me.skill&&x.stock+m.me.batch<=6);n=n.slice(1);let next=who(n[0]);return {make:t?.name,send:next?[next===m.me.name?m.near[0].name:next]:[],note:n}},
m=>{let a=m.me,b=m.near[0];if(a.name==='Ren'||a.name==='Ula')return {};if(a.name==='Iva'){if(m.season<=2&&a.stock>=6&&b.stock>=4)return {parcel:true};if(m.season>2&&Math.min(a.stock,b.stock)>=(m.season===5?4:5))return {}}return {make:b.name,send:[b.name]}},
m=>{let a=m.me,b=m.near[0],send=[b.name];if(!m.from&&a.name=='Iva')return {parcel:true,send};let x=a.stock,y=b.stock;if(x>=4&&y>=4&&(['Ren','Ula'].includes(a.name)||(m.season>=4&&x+y==9)||Math.min(x,y)>=5))return {};return {send,make:x&&y+a.batch<=6?b.name:undefined}},
m=>{let a=[m.me,...m.near],go=x=>({send:[x.name]});if(m.season==1&&m.step==1)return {...go(m.near[0]),lesson:true};let t=a.map(x=>a.findIndex(y=>y.name!=x.name&&y.need==x.skill)),n=a.map(()=>0);for(let k=0;k<24;k++)n=t.map((j,i)=>{if(j<0)return 0;let d=4+n[j]-a[j].stock;return d>0?Math.ceil((d+(a[i].batch==1?1:0))/2):0});let i=a.reduce((b,x,i)=>n[i]&&x.stock&&a[t[i]].stock+x.batch<=6&&(b<0||x.stock>a[b].stock)?i:b,-1);if(i<0)return {};return i?go(a[i]):{make:a[t[0]].name,...go(a[t[0]])}},
m=>{let a=m.me,b=m.near[0],send=[b.name];if(a.name==='Iva'&&!m.from&&a.stock===2&&!b.stock)return {parcel:true,send};if(a.name==='Ula')return {send};if(a.name==='Iva'&&a.stock>=5&&b.stock>=4||!a.stock)return {};return {make:b.name,send}},
m=>{let {me,near,note,season}=m,s=note||(me.stock===4?'IRUBIRUBIRUBIRUIBRUIR':'UBIR'.repeat(season===5?4:5)),r={};if(s[0]===me.name[0]){r.make=near.find(x=>x.need===me.skill).name;s=s.slice(1)}if(s){r.send=[near.find(x=>x.name[0]===s[0]).name];r.note=s}return r},
m=>{let names=['Iva','Ren','Ula','Bea'],i=names.indexOf(m.me.name),plan=m.from?m.note:m.me.stock===4?'IIIRIRRURUURBIUBB':'UBIRUBIIRRRUURBIIUBB',out={};if(plan[0]===m.me.name[0]){out.make=names[(i+1)%4];plan=plan.slice(1)}if(plan){out.send=[plan[0]===m.me.name[0]?names[(i+1)%4]:names.find(x=>x[0]===plan[0])];out.note=plan}return out}]
const forecasts=[
  "With unchanged needs, all 20 household-winters should be supplied. Iva learns Fish immediately. Each worker passes the call to the recipient or another eligible worker. Once no work fits, every stock must be at least five on the four-person cycle, leaving a seed for winter. This assumes no unobserved changes to needs or production.",
  "Expect all 20 household-winters if the initial trade cycle includes everyone and splits into two pairs in winter three. Stocked cycles work until everyone has at least five, preserving seed reserves. Needs were not observed. A household requiring its own craft cannot replenish and can carry at most two after consumption.",
  "Assuming seasons numbered 1 through 5 and complementary skills in each pair, all four households are supplied in all five winters. Two reserves remain after final consumption, the minimum because each pair's stock difference changes by one modulo three per ferry and otherwise returns to its initial residue after both first batches.",
  "Assuming one directed four-household craft cycle, all 20 household-winters are supplied. Five laps with the last worker skipping the final two turns initially leave two reserves after consumption. The next winter leaves one, which then circulates as the seed. If the crafts form separate cycles, only Iva’s cycle can start because the others have zero stock and no imports.",
  "Assuming winters numbered 1–5 and complementary Iva/Bea crafts, both are supplied every winter. Two ferry deliveries supply Ren in winter two. Ula cannot replenish Ren, and Ren has only two initial reserves plus at most five deliveries, so the eastern pair can achieve at most one household-winter. Expect zero fully supplied winters, 11 household-winters and no final surplus.",
  "Expect all four supplied in all five winters, 20 household-winters. Iva ferries one reserve each opening. Each pair alternates production, with extra carry on Iva's shore to restart after ferrying. Assuming numeric seasons, final surplus is two units total, one per pair. Each pair's stock difference modulo three changes only through the ferry once both have worked, ruling out exact final balance.",
  "Expect all 20 household-winters supplied if skills and needs form one four-person cycle. Iva learns Fish immediately. Each call calculates the minimum remaining work needed to cover consumption and production costs. Two surplus units should carry forward each winter, with no overflow. A disconnected supply cycle without initial reserves could not start.",
  "Assuming reciprocal Iva–Bea crafts and Ren can supply Ula, expect 0 complete winters and 11 household-winters. The first ferry lets Ren spend all three reserves to give Ula five. Ula cannot replenish Ren, and later ferries alone cannot cover either household after consumption. Iva and Bea finish each winter at five and four, carrying one starter reserve.",
  "Expect all 20 household-winters supplied. In Iva, Ren, Ula, Bea order the first four closes are 5,5,6,5 and the fifth is 4,4,5,4. Assumes stable needs and winters numbered 1 through 5. One reserve remains.",
  "Assuming needs and skills remain fixed, all five winters supply all 20 household-winters. Each close leaves Iva, Bea, Ren and Ula with 4, 4, 4 and 5. One surplus is unavoidable because stocks weighted 8, 4, 1, 2 in that order preserve their sum modulo 15 after all four first uses and consumption each winter. The opening residue is 2."
]
const sum=(rows,k)=>rows.reduce((s,r)=>s+r[k],0)
const summarize=hist=>({wins:hist.filter(r=>r.count===4).length,coverage:sum(hist,'count'),actions:sum(hist,'actions'),calls:sum(hist,'step'),bad:sum(hist,'bad'),quiet:hist.filter(r=>r.stop==='quiet').length})
const results=rules.map((fn,i)=>{
 const arm=f.order[i],hist=play(arm,fn)
 assert.ok(logs[i].length<=5&&fn.toString().length<=1800)
 const score=opt=>summarize(play(arm,fn,opt)).coverage
 if(process.argv.includes('--detail'))console.log(i+1,arm,logs[i],forecasts[i],JSON.stringify(hist))
 return {id:i+1,arm,gas:logs[i].length,...summarize(hist),reverse:score({reverse:true}),silence:score({noSend:true}),noBoat:score({noFerry:true}),noSchool:score({noLesson:true}),fixed:score({freeze:true})}
})
console.table(results)
for(const k of ['gas','wins','coverage','actions','calls','bad','quiet'])console.log(k,sum(results,k))

// Relax the west's constraints. Even a free parcel each winter cannot
// supply both eastern households in C. Enumerate Ren's possible deliveries.
function east(n=5,r=2,u=2){
 if(!n)return {max:0,path:[]}
 let best={max:-1}
 for(const boat of [0,1]){
  for(let acts=0;acts<=(boat?r+1:0);acts++){
   const x=r+boat-acts,y=u+Math.max(0,2*acts-1)
   if(r+boat>6||y>6)continue
   const rest=east(n-1,Math.max(0,x-4),Math.max(0,y-4))
   const max=Number(x>=4)+Number(y>=4)+rest.max
   if(max>best.max)best={max,path:[[boat,acts,x,y],...rest.path]}
  }
 }
 return best
}
console.log('Eastern upper bound C',east())
assert.equal(east().max,1)

// Post hoc constructive check. Keep the parcel, but let an empty worker pass the signal
// to a stocked neighbor. End an exchange when the local pair is ready or inactive.
const achieve=m=>{
 const a=m.me,b=m.near[0],send=[b.name]
 if(m.step===1&&m.season===1)return {parcel:true,send}
 if(a.name==='Ula')return b.stock?{send}:{}
 if(a.name==='Ren')return a.stock&&b.stock+a.batch<=6?{make:b.name,send}:{}
 if(Math.min(a.stock,b.stock)>=5)return {}
 const ready=a.stock&&b.stock+a.batch<=6
 return ready?{make:b.name,send}:b.stock&&a.stock+b.batch<=6?{send}:{}
}
const example=play('C',achieve)
console.log('C constructive check',summarize(example),example.map(w=>w.end))
assert.equal(summarize(example).coverage,11)

// Additional transfer checks after submissions. Identical public interface.
const transfer=[1,3,8,9].map(i=>({reader:i+1,origin:f.order[i],
 stable:summarize(play('A',rules[i])).coverage,
 swap:summarize(play('E',rules[i])).coverage}))
console.table(transfer)
assert.deepEqual(results.map(r=>r.coverage),[20,20,20,20,10,20,20,1,20,8])
assert.ok(results.every(r=>r.quiet===5&&r.reverse===r.coverage))
assert.equal(sum(results,'gas'),49)
assert.equal(sum(results,'coverage'),159)

// Single post hoc edit to rule 10. Preserve the work sequence and change only
// the delivery target from the old neighbor to the current matching household.
const retarget=m=>{let names=['Iva','Ren','Ula','Bea'],i=names.indexOf(m.me.name),plan=m.from?m.note:m.me.stock===4?'IIIRIRRURUURBIUBB':'UBIRUBIIRRRUURBIIUBB',out={};if(plan[0]===m.me.name[0]){out.make=m.near.find(x=>x.need===m.me.skill)?.name;plan=plan.slice(1)}if(plan){out.send=[plan[0]===m.me.name[0]?names[(i+1)%4]:names.find(x=>x[0]===plan[0])];out.note=plan}return out}
const amended=play('E',retarget)
console.log('E retarget only',summarize(amended),amended.map(r=>r.end))
assert.equal(summarize(amended).coverage,14)
