import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {copyFileSync,existsSync,mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {tmpdir} from 'node:os'
import {heightField} from '../../world/height-field.mjs'
import {revisionProject} from '../../world/level/project.mjs'
import {makeSound,passage} from './tide.mjs'
import {build,recipeFor,project} from './studio.mjs'
import {measure} from './census.mjs'

const f=heightField([1,4,2,9],{width:2,depth:2,x:1,z:-1,step:2,divisor:2})
assert.equal(f.height(1.5,-.5),1)
assert.equal(f.height(2.5,.5),3)
assert.equal(f.height(3,1),4.5)
assert.equal(f.height(-8,9),1)
assert(!f.contains(3,1))
assert.throws(()=>f.tile(0,0,1,1))
assert.throws(()=>heightField([],{width:2,depth:2}))
const bed=makeSound(heightField)
for(const stride of [2,4,8]){
 const tile=bed.tile(96,80,16,24,stride)
 const seen=new Set(tile.coarse)
 for(let i=0;i<17;i++)for(let j=0;j<25;j++){
  const k=j*17+i,[x,y,z]=tile.positions.slice(3*k,3*k+3)
  if(i===0||i===16||j===0||j===24)assert(seen.has(k))
  assert.equal(bed.height(x,z),y)
 }
 for(const k of tile.coarse)assert(k>=0&&k<17*25)
}
console.log('PASS both triangle halves, outer clamp, all four seams on rectangular tiles at three strides')

const sail=passage(bed,recipeFor())
function route(points){
 let result
 for(const point of points){
  sail.steer(point)
  for(let j=0;j<1200;j++){result=sail.step();if(result!=='sailing')break}
  if(result==='shoal')break
 }
 return result
}
assert.equal(route([sail.finish]),'shoal')
const blocked=sail.capture()
assert.equal(blocked.clock,167)
sail.setTide(1.3)
assert.equal(route([sail.finish]),'delivered')
const high=sail.capture()
sail.reset();sail.setTide(1.3)
assert.equal(route([sail.finish]),'delivered')
assert.deepEqual(sail.capture(),high)
sail.restore(blocked)
assert.equal(sail.step(),'shoal')
assert.deepEqual(sail.capture(),blocked)
sail.reset()
assert.equal(route([[-6,-6],[6,-6],sail.finish]),'delivered')
assert(sail.state.log>high.state.log)
assert.equal(sail.state.tide,blocked.state.tide)
console.log('PASS low water grounded at step',blocked.clock,'high water delivered at',high.clock,'low route around the bar delivered at',sail.state.tick)

const root=fileURLToPath(new URL('../../',import.meta.url)),tmp=mkdtempSync(join(tmpdir(),'wick-'))
try{
 // Only the two licenses, notices, vendor, instruments and this world's files.
 // The second build cannot read the asteroid, 3.3 frame library or npm modules.
 const copy=f=>{
  mkdirSync(dirname(join(tmp,f)),{recursive:true})
  copyFileSync(join(root,f),join(tmp,f))
 }
 for(const asset of ['LICENSE','NOTICE','world/height-field.mjs','world/level/motion.mjs','world/level/project.mjs','world/level/portable.mjs',
  'world/render/surface-budget.mjs','world/render/static-sun.mjs','packages/visit/kit/visit.js'])copy(asset)
 for(const asset of ['LICENSE','three.core.min.js','three.module.min.js'])copy('control/public/vendor/three/'+asset)
 for(const part of ['studio.mjs','chart.js','tide.mjs','coast.htm','helm.js'])copy('research/harvest-01/'+part)
 assert(!existsSync(join(tmp,'research/1228b')))
 const projectDir=join(tmp,'port')
 function cli(...args){
  return JSON.parse(execFileSync(process.execPath,['research/harvest-01/studio.mjs',...args],{cwd:tmp,encoding:'utf8'}))
 }
 const a=cli('new','port')
 const html=readFileSync(a.html,'utf8')
 assert.equal(html,build())
 const metrics=measure(html)
 assert.deepEqual(Object.keys(metrics.byModule),['visit','surfaceBudget','heightField','staticSun','planarRate','twoLinks','composeView','resourceMargin'])
 assert(!/Rock Hydra|Bloomquarry|Vanguard|The-Survey|mojulo-survey|actors\.gz/.test(html))
 const b=cli('revise','port','1','{"tide":1.3}')
 assert.notEqual(a.receipt.pageHash,b.receipt.pageHash)
 const prior=revisionProject({format:a.receipt.format,page:'Low-Water.html',recipeFor,build(){throw Error('Do not recompile')}})
 const c=prior('restore',projectDir,2,1)
 assert.equal(readFileSync(c.html,'utf8'),html)
 assert.equal(c.receipt.restoredFrom,1)
 assert.equal(cli('inspect','port').revision,3)
 assert.throws(()=>project('revise',projectDir,2,{draft:.31}),/Stale/)
 assert.throws(()=>project('revise',projectDir,3,{tide:100}),/Invalid/)
 assert.throws(()=>project('revise',projectDir,3,{tide:.16}),/No change/)
 assert.throws(()=>prior('revise',projectDir,3,{draft:.31}),/Do not recompile/)
 const other=revisionProject({format:'other',page:'Low-Water.html',recipeFor,build})
 assert.throws(()=>other('inspect',projectDir),/Different project/)
 writeFileSync(b.html,'damaged')
 assert.throws(()=>project('restore',projectDir,3,2),/Damaged/)
 assert.equal(project('inspect',projectDir).revision,3)
 console.log('PASS second build without Survey, exact rebuild, edit, rollback without compiler, invalid and stale revisions')
}finally{rmSync(tmp,{force:true,recursive:true})}
