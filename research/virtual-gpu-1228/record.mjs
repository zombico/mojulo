// Record the actual 08 policy. Only decision masks and view parameters cross
// the boundary. Neither colour targets nor temporal history enter the tape.
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {lens,rotationMap} from '../../world/render/subpixel.mjs'
import {coarseLayers,adaptiveMerit,retainBackground} from '../../world/render/unified-merit.mjs'
const source=readFileSync(new URL('./merit.mjs',import.meta.url),'utf8')
const W=512,H=288,dir=process.argv[2],input={rgb:readFileSync(join(dir,'source')),fov:103}
// Reuse the two unexported analytic fixture functions without running the CLI.
const scene=Function('input','lens','rotationMap','W','H','rad',source.slice(source.indexOf('const {sin,'),source.indexOf('function measure()'))+'\nreturn scene')(input,lens,rotationMap,W,H,Math.PI/180)
const tape=[]
for(let section=0;section<5;section++){
  const learn=adaptiveMerit(),retain=retainBackground(),history=[]
  for(let i=0;i<36;i++){
    const t=i/35,{samplers,cam}=scene(section,t)
    const plan=coarseLayers(W,H,samplers)
    retain(plan,cam,section)
    const {counts,rgb,spent}=learn(plan,samplers,9216)
    if(spent!==9216)throw Error('Incomplete frame')
    const tiles=counts.flatMap((n,l)=>plan.queues[l].slice(0,n).map(q=>l*2304+q.y*8+q.x/8))
    history.unshift(cam)
    history.length=Math.min(8,history.length)
    const data=[section,t,section<2?1:history.length,i%8,...rotationMap(cam,lens(0,0,103*Math.PI/180),W,1600)]
    const a=Math.sin(t*Math.PI*4-.65)
    for(const angle of [.56+.52*a,-.57-.5*a])data.push(Math.cos(angle),Math.sin(angle))
    data.push(a)
    for(const old of history)data.push(...rotationMap(cam,old,W,W/2),...rotationMap(old,cam,W/2,W))
    tape.push({tiles,data})
    if(i===18)writeFileSync(join(dir,'cpu'+section),rgb)
  }
  console.log(section)
}
writeFileSync(join(dir,'tape.json'),JSON.stringify(tape))
