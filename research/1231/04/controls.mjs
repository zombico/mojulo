// Independent ordinary stage exports. No resident renderer or patch code.
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {registerMojuloLoader} from '../../../control/scripts/register-loader.mjs'
import original from '../03/chamber.json' with {type:'json'}
await registerMojuloLoader()
const {resolveWorldScene}=await import('../../../control/lib/graph/worlds/world-scene.js')
const {emitThreeWorld}=await import('../../../control/lib/graph/scene/scene-three.js')
for(const [i,edit] of [{},{at:[5,4.6,2.4]},{cast:'authored'},{cast:'authored',color:'#428fff'}].entries()){
  const manifest=structuredClone(original)
  Object.assign(manifest.lights[0],edit)
  const {payload}=await resolveWorldScene({title:'Mojulo stage',manifest})
  const html=emitThreeWorld({...payload,walk:typeof payload.walk==='object'?payload.walk:true,inline:true,cdn:false})
  writeFileSync(join(process.argv[2],'ref'+i+'.html'),html)
  writeFileSync(join(process.argv[2],'pin'+i+'.json'),JSON.stringify(manifest))
  console.log(i,html.length)
}
