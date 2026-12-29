import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {catalog} from './studies.mjs'
import {read,compare,scan,witness,report} from './tools.mjs'
import {period} from '../../../../control/lib/graph/science-worlds/classical/measure.js'
import {B_CRIT} from '../../../../control/lib/graph/science-worlds/relativistic/geodesic.js'

const studies=catalog()
const get=(id,i=1)=>studies.find(t=>t.id===id).runs[i]
const near=(a,b,e=1e-9)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<e,a+' vs '+b)
let count=0
for(const study of studies)for(const [i,s] of study.runs.entries()){
  const full=read(s)
  const copy=JSON.parse(JSON.stringify(report(study,i,0,s.x.length-1)))
  assert.deepEqual(copy.current,full)
  if(s.tool==='spacing'){
    const direct=period(s.y,s.x)
    if(direct===null)assert.equal(full.value,null)
    else near(full.value,direct)
  }
  if(s.tool==='balance'){
    for(let a=0;a<s.x.length-1;a++)for(let b=a+1;b<s.x.length;b++)
      near(read(s,a,b).residual,0)
  }
  if(s.id==='shadow'){
    const exact=360/Math.PI*Math.asin(B_CRIT*Math.sqrt(1-1/s.D)/s.D)
    assert.ok(full.min<exact&&full.max>exact)
    assert.equal(read(s,0,s.center).value,null)
  }
  count++
}
assert.equal(count,17)
near(read(get('swing')).value/read(get('swing',0)).value,Math.SQRT2,1e-5)
assert.equal(read(get('star',2)).value,null)
assert.ok(read(get('star')).max-read(get('star')).min>13)
near(read(get('flight',0)).value,0)
near(read(get('flight')).value,9.81)
near(read(get('calculus')).value,8/3,.0002)
near(read(get('hydro')).value,-1200)
near(read(get('breath')).value,3.25348,.00001)
assert.ok(read(get('slit')).max<read(get('slit',0)).min)
const h=get('hydro')
assert.throws(()=>read({...h,x:h.x.map(()=>1)}))
assert.throws(()=>read({...h,y:[NaN,...h.y.slice(1)]}))
assert.throws(()=>read({...h,entered:[]}))
assert.throws(()=>read({...h,xu:'°'}))
assert.throws(()=>read(h,5,5))
assert.throws(()=>compare(h,get('breath'),0,10))
assert.throws(()=>compare(h,{...h,frame:'Different boundary'},0,10))
const shifted=witness(h,h.y.map(v=>v+18),2,0,60)
assert.equal(shifted.ok,false)
assert.equal(shifted.value,read(h).value)
const pixels=new Uint8ClampedArray(4*3*5)
for(const [x,y] of [[0,1],[2,1],[2,4]])pixels.set([95,247,204,255],4*(x+3*y))
assert.deepEqual(scan(pixels,3,5,[0,1,2],0,5),[3.5,null,null])
const here=new URL('.',import.meta.url)
const cli=(args,input)=>JSON.parse(execFileSync(process.execPath,['rulers.mjs',...args],{
  cwd:here,encoding:'utf8',input:JSON.stringify(input),stdio:['pipe','pipe','pipe']
}))
const archived=cli(['read','shadow','1','40','360'])
assert.deepEqual(archived,cli(['replay'],archived))
archived.current.value++
assert.throws(()=>cli(['replay'],archived))
assert.deepEqual(cli(['measure'],cli(['trace','flight'])),read(get('flight')))
const tmp=mkdtempSync(join(tmpdir(),'science-rulers-'))
try{
  const page=join(tmp,'rulers.html')
  execFileSync(process.execPath,['build.mjs',page],{cwd:here})
  const script=readFileSync(page,'utf8').split('<script type="module">')[1].split('</script>')[0]
  execFileSync(process.execPath,['--input-type=module','--check'],{input:script})
}finally{rmSync(tmp,{recursive:true,force:true})}
console.log('Science rulers · 8 studies, 17 traces, 5,300 balance intervals, calibration faults and replay passed.')
