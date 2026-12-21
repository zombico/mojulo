import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolveStyle} from './style.mjs'
import {openBellwater} from '../world-alpha5b/capture.mjs'
import {pose} from '../world-alpha5c/pose.mjs'
import assert from 'node:assert/strict'
const read=name=>JSON.parse(readFileSync(new URL(name+'.json',import.meta.url)))
const plan=read('final'),style=read(plan.style),checks=read('holdout')
const {bot,ledger}=await openBellwater({seatPosts:true})
const frames=[],hidden=[],views=['game','camera']
const frozen=JSON.stringify(ledger)
mkdirSync('shots',{recursive:true})
async function shoot(q,layer,probe=false){
 const light=layer==='base'?{}:resolveStyle(style,layer,q.beat)
 const result=await bot.teleport({...pose(q),light,probe})
 assert(result.jpg,'pose has no ground')
 return {...result,jpg:Buffer.from(result.jpg.split(',')[1],'base64')}
}
function save(name,result){
 const {jpg,eye,calls,triangles}=result
 writeFileSync('shots/'+name+'.jpg',jpg)
 return {name,eye,calls,triangles,bytes:jpg.length}
}
try{
 for(const view of views){
  assert.equal(plan[view].length,5)
  for(const [i,q] of plan[view].entries()){
   assert.equal(q.beat,i+1)
   const record={view,beat:q.beat,shots:{}}
   for(const layer of ['base','shared','game','camera']){
    const shot=await shoot(q,layer,layer===view)
    record.shots[layer]=save(view+q.beat+layer,shot)
    if(layer===view)record.visible=shot.visible
   }
   frames.push(record)
  }
 }
 for(const [i,point] of checks.entries()){
  for(let beat=1;beat<=5;beat++){
   const q={...point,beat}
   assert(!views.some(key=>plan[key].some(p=>JSON.stringify(p.at??p.pos)===JSON.stringify(q.at??q.pos))))
   const a=await shoot(q,'game',true)
   const b=await shoot(q,'camera')
   const again=await shoot(q,'game')
   assert(a.jpg.equals(again.jpg),'presentation state leaked')
   assert.deepEqual(a.eye,b.eye)
   const signal='WHLCR'[beat-1]
   const active=ledger.show[beat-1][signal][2]==='F'
   hidden.push({i,beat,active,visible:active&&a.visible.includes(signal),
     distinct:!a.jpg.equals(b.jpg),game:save('test'+i+beat+'game',a),camera:save('test'+i+beat+'camera',b)})
  }
  console.log('checked position',i)
 }
 assert.equal(await bot.page.evaluate(()=>window.__mojCapture.readLedger()),frozen)
 writeFileSync('audit.json',JSON.stringify({frames,hidden},null,1)+'\n')
 console.log('checked',frames.length,'directed frames and',hidden.length,'held-out poses')
}finally{await bot.close()}
