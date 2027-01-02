// The order matrix runs simulation steps only. Other tests use the full renderer.
const assert=require('node:assert/strict'),fs=require('node:fs')
let code=fs.readFileSync('run.cjs','utf8').replace("const script=html","const script=html.replace('function frame(){','function frame(){return;')")
// The order suite needs saveable JPEG attachments but never displays the mesh.
code=code.replace('const script=html.replace','const script=html.replace(" district(r,g)"," ").replace("function rezone(draw,key){","function rezone(draw,key){return;").replace').replace('canvas.createCanvas(900,510)','canvas.createCanvas(32,32)')
const box={exports:{}}
new Function('module','require',code)(box,require)
const {m,press,run,enter,leg,lap,collect,photo,file,walk,haul,start,refresh}=box.exports
function orders(s){return !s?['']:[...s].flatMap(k=>orders(s.replace(k,'')).map(v=>k+v))}
const record=()=>JSON.parse(m.snapshot()).data
let count=0
function reopen(){
 const state=record();m.reopen(m.snapshot());refresh()
 assert.deepEqual(record(),state);count++
}
function post(){
 press('6');walk();assert.equal(m.actionName(),'Take satchel');press('e')
 for(let i=1;i<=3;i++){
   walk();assert.equal(m.actionName(),'Post letter')
   for(let q=0;q<3&&m.state().mail.selected!==i;q++)press('q')
   press('e');run(.52);assert(m.state().mail.busy);reopen();run(.7)
   assert.equal(m.state().mail.count,i%3)
 }
 assert.equal(m.state().mail.pay,35)
}
function dispatch(k){
 const fire=k==='r'
 enter(fire?'7':'8')
 for(let i=0;i<(fire?3:2);i++){
   press('f');run(9);assert(m.state().unit.ready,m.actionName()+' '+JSON.stringify(m.state().actor))
   press('e')
   if(fire)for(let j=0;j<3;j++){
     const u=m.state().unit
     while(u.aim!==u.sector)press(u.aim<u.sector?'d':'a')
     run(.48);if(!j)reopen();run(.54)
   }
   else{run(.84);reopen();run(1.18)}
   assert(!m.state().unit.busy)
 }
 assert.equal(m.state().unit.pay,fire?65:55)
 press('x')
}
let serial=0
for(let base of orders('bhcim')){
 let order=[...base]
 order.splice(serial%6,0,serial%2?'r':'a')
 order.splice(Math.floor(serial/6)%7,0,serial%2?'a':'r')
 order.splice((serial*5+Math.floor(serial/8))%8,0,'o')
 serial++
 if(serial<=Number(process.argv[2])||serial>Number(process.argv[2])+5)continue
 global.gc?.()
 start();press('e');press('e');press('b');press('f');run(6);press('x')
 const trip=record().trip;assert.equal(trip.fare.stage,'aboard')
 for(let k of order){
  if(k==='o'){
    press('9');walk();assert.equal(m.actionName(),'Enter tower');press('e');walk();press('e');walk();press('e');press('e')
    assert(m.state().temp.screen)
    for(let i=0;i<35&&!m.state().temp.game.over;i++){
       const o=m.state().temp,q=o.waiting[0]
       if(!q){m.pcInput('wait');continue}
       m.pcInput('open-'+q.id);m.pcInput('answer-'+q.steps[q.on].answer)
       if(q.id===2&&q.on===1)reopen()
    }
    assert.equal(m.state().temp.pay,70);press('x');press('x')
  }
  if(k==='c'){collect(0,2);reopen();collect(2,4)}
  if(k==='b'){enter('4');for(let j=0;j<8;j++){leg();if(j===2)reopen()}press('x')}
  if(k==='h')haul()
  if(k==='i'){photo();reopen();photo();file()}
  if(k==='m')post()
  if(k==='r'||k==='a')dispatch(k)
  reopen();assert.deepEqual(record().trip,trip)
 }
 assert(m.state().complete);assert.equal(m.state().balance,665)
 enter('5');press('f');run(8);press('e');reopen()
 assert.equal(m.state().balance,700)
 console.log(order.join(''),700)
}
assert.equal(count,process.argv[2]?105:2520);console.log('Batch passed, '+count+' simulated reopens. Each trip finished for 700 coins.')
