const fs=require('node:fs'), assert=require('node:assert/strict'),canvas=require('@napi-rs/canvas')
const html=fs.readFileSync('HC16.html','utf8')
const script=html.split('<script>')[1].split('</script>')[0]
const nothing=()=>{}
function element(tag='div'){
 let el=tag==='canvas'?canvas.createCanvas(900,510):{}
 if(tag==='canvas'){let get=el.getContext.bind(el);el.getContext=k=>k==='webgl'?null:get(k)}
 return Object.assign(el,{hidden:true,dataset:{},listeners:{},style:{},classList:{toggle:nothing,remove:nothing},value:'',append:nothing,replaceChildren:nothing,focus:nothing,addEventListener(k,fn){this.listeners[k]=fn}})
}
const elements=Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(m=>[m[1],element(['hc3scene','hc3sky','hc3hud','hc3board'].includes(m[1])?'canvas':'div')]))
let window=element(),document={getElementById:id=>elements[id],createElement:element}
elements.hc3.querySelector=k=>elements[k.slice(1)]
Object.assign(elements.hc3view,{clientWidth:900,clientHeight:510})
let go=new Function('window','document','requestAnimationFrame','return '+script.replace('\nplay();','\nreturn play();'))
const m=go(window,document,nothing)
let g=m.state()
function snap(id){
 m.frame()
 const c=canvas.createCanvas(900,510)
 for(const k of ['sky','scene','hud'])c.getContext('2d').drawImage(elements['hc3'+k],0,0)
 fs.writeFileSync(id+'.png',c.toBuffer('image/png'))
}
const press=key=>window.listeners.keydown({key,preventDefault:nothing})
function run(seconds){for(let i=0;i<Math.round(seconds*50);i++)m.tick(.02)}
function start(){m.reset();g=m.state()}
function walk(){press('f');run(35)}
function driveTo(z){
 m.drive('forward',true)
 for(let n=0;n<1000&&g.actor.z<z-1.9;n++)m.tick(.02)
 m.drive('forward',false);m.drive('brake',true);run(.55);m.drive('brake',false)
 assert(Math.abs(g.actor.z-z)<2,JSON.stringify([z,g.actor]))
}
function enter(k){
 press(k);walk()
 assert(m.actionName().startsWith('Enter'),m.actionName()+' '+JSON.stringify([g.foot,g.target()]))
 press('e');assert(g.driving)
}
function haul(){
 enter('2');driveTo(50);assert(g.canUnload());press('e');assert(g.paid);assert(!g.unload())
}
function photo(){
 press('3');walk();assert.equal(g.problem(),'');press('c');press('e')
 assert(g.book.photos.at(-1).image.startsWith('data:image/jpeg'))
}
function file(){
 press('3');walk();assert.equal(m.actionName(),'File report');press('e')
 elements.hc3note.value='OK';m.submit();assert(!g.filed)
 elements.hc3note.value='Frame surveyed';m.submit();assert(g.filed)
 assert.equal(g.file('Repeat report'),'No open report')
}
function collect(start,end){
 enter('1');let c=g.collection
 for(let i=start;i<end;i++){
  driveTo([12,26,40,54][i])
  assert.equal(m.actionName(),'Collect')
  press('e');run(1.72);assert.equal(c.load,i);run(.12);assert.equal(c.load,i+1)
  assert.equal(c.stock(c.piles[i]),0);assert(!c.begin())
 }
 if(end===4){
  driveTo(82);assert.equal(m.actionName(),'Tip load');press('e');assert(c.paid);assert(!c.tip())
 }else press('x')
}
function leg(){
 let t=g.transit,i=t.target.i
 assert(g.onBus)
 if(!t.ready)press('f')
 for(let n=0;n<1000&&t.auto;n++)m.tick(.02)
 assert(t.ready,'failed leg '+JSON.stringify([i,g.coach,t.target]))
 assert.equal(m.actionName(),'Open doors')
 press('e');assert(t.busy);run(1.48);assert.equal(t.target.i,i)
 run(.04);assert.equal(t.target.i,(i+1)%8);assert(!t.busy)
}
function lap(){
 enter('4')
 for(let i=0;i<8;i++)leg()
 assert.equal(g.transit.riders,0);press('x');assert(!g.onBus)
}
module.exports={m,start,press,run,snap,walk,enter,driveTo,haul,photo,file,collect,leg,lap,elements,get state(){return g}}
module.exports.release=key=>window.listeners.keyup({key})
module.exports.refresh=()=>g=m.state()
module.exports.window=window
