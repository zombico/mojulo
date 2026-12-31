// Import from a local Game Studio C17 checkout only during authoring.
// Keep the controller's solved skeleton and support anchors, never posed meshes.
import {readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {prepare} from '../../../world/motion/common.mjs'
import assert from 'node:assert/strict'
const root=resolve(process.argv[2]),out=resolve(process.argv[3])
const {create,tick}=await import(pathToFileURL(join(root,'wind/motion.mjs')))
const actors=[]
for(const [id,file,lane] of [['Ira','shapes',5.88],['Tavi','tavi',6.99]]){
  const model=JSON.parse(readFileSync(join(root,'return',file+'.json')))[2]
  assert.equal(model.name,'strong')
  const body=structuredClone({...model,views:[model.views[0]]})
  const g=create(prepare(model)),frames=[]
  for(let i=0;i<=144;i++){
    if(i)tick(g,i<=82?{y:1}:{})
    const feet={}
    for(const s of ['L','R']){
      const f=g.feet[s]
      feet[s]={down:f.down,at:[2.25+f.y+5,lane-f.x]}
    }
    frames.push(structuredClone({at:[2.25+g.y+5,lane-g.x,0],yaw:g.yaw+Math.PI/2,pose:g.p,feet}))
  }
  actors.push({id,body,frames})
  console.log(id,model.ref,frames.at(-1).at,frames[0].feet)
}
const motion={region:'Quay',stride:6,actors,camera:{pos:[6.94,6.24,1.43],target:[3.55,6.42,1.01],vfov:41}}
writeFileSync(join(out,'motion.json'),JSON.stringify(motion))
