// Measure producer work only. Use the exact previous reporter with the same
// state and lighting kernels, in a temp directory outside the source tree.
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {createWorld,passWorld,shrineWorld} from '../../world/index.mjs'
import {createProjection} from '../../world/render/frame.mjs'
const root=mkdtempSync(join(tmpdir(),'projection-'))
const base='d5fcd758ae2029ef911dbfb36b9e6dbd21060547'
const source=execFileSync('git',['show',base+':world/render/frame.mjs'],{encoding:'utf8'})
const file=join(root,'reference.mjs')
writeFileSync(file,source.replace(/from '(\.[^']+)'/g,(_,path)=>"from '"+new URL(path,new URL('../../world/render/frame.mjs',import.meta.url)).href+"'"))
try{
  const ref=await import(pathToFileURL(file))
  const rows=[]
  for(const [scene,make] of [['harbour',shrineWorld],['pass',passWorld]]){
    const state=createWorld(join(root,scene),make()).current
    const old=ref.createProjection(),current=createProjection()
    for(let i=-6;i<24;i++){
      const options={angle:i*2,pitch:-24},row={scene,i,angle:options.angle}
      function once(fn,key){
        const start=performance.now(),result=fn(state,options)
        row[key]=performance.now()-start
        return result
      }
      let a,b
      if(i%2){a=once(old,'oldMs');b=once(current,'newMs')}
      else{b=once(current,'newMs');a=once(old,'oldMs')}
      assert.deepEqual(a.packet,b.packet)
      assert.deepEqual(a.changes,b.changes)
      if(i>=0)rows.push(row)
    }
    const median=k=>{
      const a=rows.filter(x=>x.scene===scene).map(x=>x[k]).sort((a,b)=>a-b)
      return (a[11]+a[12])/2
    }
    console.log(scene,median('oldMs'),median('newMs'))
  }
  writeFileSync(process.argv[2]||'projection.json',JSON.stringify({base,runtime:process.version,rows},null,2))
}finally{rmSync(root,{recursive:true,force:true})}
