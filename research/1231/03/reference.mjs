// Compile controls directly from core, without the World Tree or resident adapter.
import {writeFileSync} from 'node:fs'
import {hash} from 'node:crypto'
import {join} from 'node:path'
import {registerMojuloLoader} from '../../../control/scripts/register-loader.mjs'
import original from './chamber.json' with {type:'json'}
await registerMojuloLoader()
const {resolveWorldScene}=await import('../../../control/lib/graph/worlds/world-scene.js')
const {emitThreeWorld}=await import('../../../control/lib/graph/scene/scene-three.js')
for(const [index,x] of [3,5].entries()){
  const manifest=structuredClone(original)
  manifest.lights[0].at[0]=x
  const {payload}=await resolveWorldScene({title:'The Lantern Chamber',manifest})
  const html=emitThreeWorld({...payload,walk:typeof payload.walk==='object'?payload.walk:true,inline:true,cdn:false})
  if(index===0&&hash('sha256',html)!=='9c980b5eadfef14caf0f4314c9148c1f46a70b43f9c7b3ae40de61b514132d86')
    throw Error('Control has drifted from the archived F07C page')
  writeFileSync(join(process.argv[2],'ref'+index+'.html'),html)
}
