// Run the trusted standalone player's own client, labels, buttons and canvas
// in Node 24. Use one process per isolated visit. No browser storage.
import {registerHooks,createRequire} from 'node:module'
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const [studio,html,variant,history,target,selection,prediction] = process.argv.slice(2)
const root=resolve(studio,'node_modules')
const {JSDOM}=createRequire(import.meta.url)(join(root,'mojulo-ui/standalone/node_modules/jsdom'))
const {png}=await import(pathToFileURL(join(root,'@mojulo/world-runtime/world/virtual-gpu.mjs')))
const content=readFileSync(html,'utf8')
const payload=JSON.parse(content.match(/id="payload">(.+?)<\/script>/)[1])
const {bundle,checkpoint}=payload
assert.ok(['original','later'].includes(variant))
if(variant==='later'){
  const until=checkpoint.definition.presentation.fog.until
  assert.deepEqual(until,{who:'Iva',skill:'soundings'})
  until.skill='dispatch'
}
const {window}=new JSDOM(bundle.shell)
const {document,Option}=window
Object.assign(globalThis,{window,document,Option,mojuloFile:payload})
registerHooks({
  resolve(s,c,next){
    return s.startsWith('@embedded/')?{url:'visit://file/'+s.slice(10),shortCircuit:true}:next(s,c)
  },
  load(s,c,next){
    if(!s.startsWith('visit://file/'))return next(s,c)
    const source=bundle.modules[new URL(s).pathname.slice(1)]
    assert.ok(source)
    return {source,format:'module',shortCircuit:true}
  }
})
const el=id=>document.getElementById(id)
let frame
el('frame').getContext=()=>({
  createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),
  putImageData({width,height,data}){
    const rows=Buffer.alloc((width*3+1)*height)
    for(let p=0,i=0,y=0;y<height;y++){
      p++
      for(let x=0;x<width;x++){
        for(let c=0;c<3;c++)rows[p++]=data[i++]
        i++
      }
    }
    frame=png(width,height,rows)
  }
})
await import('@embedded/world/browser/client.mjs')
const label=id=>el(id).textContent
assert.ok(frame,label('status'))
function choices(){
  const items=[...el('actions').children].map(b=>({label:b.textContent,disabled:b.disabled,run:()=>b.onclick()}))
  const focus=el('focus')
  for(const o of focus.options)if(o.value!==focus.value)items.push({
    label:o.textContent,run:()=>{focus.value=o.value;return focus.onchange()}
  })
  items.push({label:label('rotate'),run:()=>el('rotate').onclick()})
  return items
}
function screen(){
  return {
    lines:['place','time','resident','skills','detail','captions','status'].map(label).filter(Boolean),
    looking:el('focus').selectedOptions[0]?.textContent??'',
    choices:choices().map((b,i)=>(i+1)+'. '+b.label+(b.disabled?' [disabled]':'')),
    image:createHash('sha256').update(frame).digest('hex')
  }
}
const records=JSON.parse(readFileSync(history,'utf8'))
async function press(n){
  const button=choices()[n-1]
  if(!button||button.disabled)return 'Unavailable'
  await button.run()
  assert.ok(!document.body.classList.contains('busy'))
  return button.label
}
if(!records.length)records.push({screen:screen()})
else assert.deepEqual(screen(),records[0].screen)
for(const r of records.slice(1)){
  assert.equal(await press(r.n),r.chosen)
  assert.deepEqual(screen(),r.screen)
}
if(selection==='--check'){
  assert.equal(records.length,1)
  for(const n of JSON.parse(prediction)){
    assert.ok(records.length<=6)
    const chosen=await press(n)
    assert.notEqual(chosen,'Unavailable')
    records.push({n,chosen,screen:screen()})
  }
}else if(selection!==undefined){
  assert.ok(records.length<=6 && prediction && /^\d+$/.test(selection))
  const n=Number(selection)
  records.push({n,prediction,chosen:await press(n),screen:screen()})
}
const {lines,looking,choices:menu}=records.at(-1).screen
console.log([...lines,looking,...menu,'Selections left: '+(7-records.length)].join('\n'))
writeFileSync(history,JSON.stringify(records,null,2)+'\n')
writeFileSync(target,frame)
window.close()
