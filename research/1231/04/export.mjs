import {createWorld,harbourWorld,bindRecipe,previewRecipe} from '../../../world/index.mjs'
import {exportHTML} from '../../../world/standalone.mjs'
import {writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import fixture from '../03/chamber.json' with {type:'json'}
import assert from 'node:assert/strict'
const out=process.argv[2],dir=mkdtempSync(join(out,'game-'))
try{
  const game=createWorld(dir,harbourWorld()),row={ref:'lantern',manifest:fixture}
  bindRecipe(game,'Quay',row,previewRecipe(game.constitution,'Quay',row).pin.digest)
  const t=performance.now()
  const stageMoves=[{at:[5,4.6,2.4]},{cast:'authored'},{cast:'authored',color:'#428fff'}]
    .map(edit=>({region:'Quay',index:0,...edit}))
  const html=exportHTML(dir,{stageMoves,stageMatter:true})
  const exportMs=performance.now()-t
  const {bundle}=JSON.parse(html.split('id="payload">')[1].split('</script>')[0])
  const assets=Object.values(bundle.stages)
  assert.equal(assets.length,4)
  assert.ok(assets[0].body,assets[0].fallback)
  assert.equal(assets.filter(a=>a.gzip).length,0)
  const result={exportMs,htmlBytes:Buffer.byteLength(html),...assets[0].body.stats}
  writeFileSync(join(out,'export.json'),JSON.stringify(result,null,2)+'\n')
  writeFileSync(join(out,'demo.html'),html)
  console.log(result)
}finally{rmSync(dir,{recursive:true,force:true})}
