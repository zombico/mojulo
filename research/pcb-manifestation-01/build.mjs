// Reuse the package source in a single offline file. No downloaded scripts.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {crossingGem} from '../../world/crossing.mjs'
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const src=name=>read('bellwater/'+name)
const dest=process.argv[2]||'.'
mkdirSync(dest,{recursive:true})
const save=(name,data)=>writeFileSync(join(dest,name),data)
const shared=read('../../world/light.mjs').replaceAll('export function ','function ')
const adapter=read('../../world/crossing.mjs').replace(/^import .*$/m,'').replaceAll('export function ','function ')
const gem=crossingGem()
const init=`
const gem=${JSON.stringify(gem)}
const {manifest,bifrost,indra,witness,facts,homeSpan,CCA,staging,survey,placement,grid,address,
   seed,dependencies,binding,math:{sin,cos,sqrt,floor,ceil,abs,max,min,PI,pow,TAU,clamp,mix,add,sub,mul,lerp,dot,len,unit,cross,river,clock,offsets}}=openCrossing(gem)
`
const library=shared+'\nconst openCrossing=(()=>{\n'+adapter+'\nreturn crossing})()\n'+init
const gpu=read('../../world/browser/crossing-view.mjs').split('// Begin GPU source')[1].split('// End GPU source')[0]
const code=library+"\nconst $=id=>document.getElementById(id),txt=(id,s)=>$(id).textContent=s;\nconst canvas=$('scene');\n"+gpu+"\nfunction fail(e){console.error(String(e.message||e));$('wait').hidden=false;txt('wait',e.message||String(e));ready=false}\n"
const html=js=>src('page.html').replace('/*CODE*/',()=>code+'\n'+src(js))
save('The-Inheritance-of-Light.html',html('ui.js'))
save('proof.html',html('proof.js'))
save('bench.cjs',library+'\n'+src('bench.js'))
save('crossing.gem.json',JSON.stringify(gem,null,2))

// A real local world and player. Learning a skill controls the pair's emission.
import {createWorld,harbourWorld} from '../../world/index.mjs'
import {exportHTML} from '../../world/standalone.mjs'
import {tmpdir} from 'node:os'
import {mkdtempSync,rmSync} from 'node:fs'
const seed=harbourWorld()
seed.presentation={crossing:{at:'Quay',span:11.875,shift:0,until:'signals'}}
const root=mkdtempSync(join(tmpdir(),'mojulo-crossing-'))
try{
  const path=join(root,'quay')
  createWorld(path,seed)
  save('Bellwater-4.0.html',exportHTML(path))
  save('Bellwater.seed.json',JSON.stringify(seed,null,2))
}finally{rmSync(root,{recursive:true,force:true})}
