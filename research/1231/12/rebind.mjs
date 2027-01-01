// Isolation test, not a change to the installed renderer. Assign exactly
// the same temporary name to the one verified unchanged floor in both copies.
import {readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {hash} from 'node:crypto'
import assert from 'node:assert/strict'
const root=resolve('studio/node_modules/@mojulo/world-runtime/world')
const load=f=>import(pathToFileURL(join(root,f+'.mjs')))
const {createProjection,createMaterials,retainedCPU,cpuFrame}=await load('render/frame')
const {stillwater}=await load('render/stillwater')
const {png}=await load('virtual-gpu')
const {x,radius}=JSON.parse(readFileSync('controls.json'))
const start=JSON.parse(readFileSync('check/start.json')).state
const end=JSON.parse(readFileSync('check/end-1.json')).final.state
const reach=JSON.parse(readFileSync('check/end-9.json')).final.state
const materials=createMaterials(stillwater()),summary={}
for(const [edit,target,proof] of [['x',end,x],['radius',reach,radius]]){
  const recipe=start.context.recipe
  assert.deepEqual(recipe.blocks.map(b=>b.tone),['floor'])
  assert.equal(recipe.ref,target.context.recipe.ref)
  assert.deepEqual(recipe.blocks,target.context.recipe.blocks)
  for(const [name,lens] of Object.entries({resident:{},down:{pitch:-72},inspection:proof.screen.lens})){
    const plan={}
    for(const stable of [false,true]){
      const session=retainedCPU(),project=createProjection()
      for(const [side,source] of [['before',start],['after',target]]){
        const s=structuredClone(source)
        if(lens.eye){
          const space=s.context.space
          space.position=lens.eye.slice()
          space.position[2]-=.91*space.body.height
          space.paths=[]
        }
        if(stable)s.context.recipe.parts=['trial-floor']
        const frame=project(s,lens)
        frame.packet.viewBox={width:proof.screen.width,height:proof.screen.height}
        const cold=cpuFrame(frame,materials)
        const result=session.draw(frame,materials)
        assert.deepEqual(result.rgb,cold.rgb)
        assert.equal(hash('sha256',png(cold.w,cold.h,cold.rgb)),proof.screen.views[name][side].image)
        const {reason,redraw,reuse}=result.changes
        if(side==='after'){
          if(!stable)assert.deepEqual({reason,redraw,reuse},proof.screen.views[name].plan)
          plan[stable?'named':'default']={reason,redraw,reuse}
        }
      }
    }
    summary[edit+'-'+name]=plan
    console.log(edit,name,plan.default.redraw,plan.named.redraw,plan.named.reason)
  }
}
writeFileSync('rebind.json',JSON.stringify(summary,null,2))
