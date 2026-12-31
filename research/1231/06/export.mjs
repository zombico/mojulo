import {createWorld,harbourWorld,bindRecipe,previewRecipe} from '../../../world/index.mjs'
import {exportHTML} from '../../../world/standalone.mjs'
import {writeFileSync,mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import fixture from '../03/chamber.json' with {type:'json'}
import assert from 'node:assert/strict'

const out=process.argv[2],dir=mkdtempSync(join(out,'game-'))
try{
  const definition=harbourWorld()
  for(const id of ['Ira','Tavi'])definition.inhabitants[id]={at:'Quay',has:[]}
  definition.time={sun:{phases:['day','dusk'],every:12},moons:{},duties:{},wake:{}}
  const game=createWorld(dir,definition),row={ref:'lantern',manifest:fixture}
  bindRecipe(game,'Quay',row,previewRecipe(game.constitution,'Quay',row).pin.digest)
  const stageMoves=[{at:[5,4.6,2.4]},{cast:'authored'},{cast:'authored',color:'#428fff'}]
    .map(edit=>({region:'Quay',index:0,...edit}))
  const stageMotion=JSON.parse(readFileSync(join(out,'motion.json')))
  const html=exportHTML(dir,{stageMoves,goldenDefaults:true,stageMotion})
  const {bundle}=JSON.parse(html.split('id="payload">')[1].split('</script>')[0])
  const assets=Object.values(bundle.stages)
  assert.equal(assets.length,4)
  assert(assets.every(a=>a.matter.sha===assets[0].body.sha&&a.motion.sha===a.matter.sha))
  writeFileSync(join(out,'player.html'),html)
  console.log('Exported',Buffer.byteLength(html),assets[0].motion)
}finally{rmSync(dir,{recursive:true,force:true})}
