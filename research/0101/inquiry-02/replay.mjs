// Re-run the visitor's world with verified report data and the real Mojulo
// calculator. The second independent calculation uses hours from dispatch.
import {inquire} from '../../../control/lib/world/inquiry.js'
import {readDelivery,comparison} from './verify.mjs'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const world=JSON.parse(read('world.json'))

export function project(rows) {
  const [prev,now]=rows.slice(-2)
  const pair=(key,source)=>[prev.source[key],now.source[key],source]
  const study={
    ...world,synthetic:true,reported:pair('contribution','accounts.csv contribution'),
    inputs:{
      orders:pair('orders_shipped','dispatch.csv orders_shipped'),
      bundleShare:pair('share','sales.csv bundle orders / shipped orders'),
      lateCredits:pair('late_dispatch_credits','service.csv late_dispatch_credits'),
      hardwareCredits:pair('hardware_credits','service.csv hardware_credits'),
      otherCredits:pair('other_credits','service.csv other_credits'),
    },
  }
  const models=Object.fromEntries(['summary','actions','causes'].map(view=>[view,inquire({study,view})]))
  const expected=comparison(prev,now)
  assert.deepEqual(models.summary.reportedMinusModel,[0,0])
  assert.equal(models.summary.change,expected.change)
  for(const [i,{action,delta}] of models.actions.effects.entries()) {
    assert.equal(delta,expected.effects[i].delta)
    const pair=inquire({study,view:'test',input:'bundleShare',action})
    assert.equal(pair.current.acted-pair.current.unchanged,delta)
    models[action==='prep'?'test':'test_'+action]=pair
  }
  return models
}

function fontKit() {
  const dir=process.env.DM_SANS_DIR||'/usr/share/fonts/truetype/artifacts/dm-sans'
  if (!existsSync(dir)) return {css:'',license:''}
  const css=[['400Regular',400],['700Bold',700]].map(([name,weight])=>{
    const bytes=readFileSync(join(dir,'DMSans_'+name+'.ttf')).toString('base64')
    return '@font-face{font-family:DM;src:url(data:font/ttf;base64,'+bytes+') format("truetype");font-weight:'+weight+';}'
  }).join('')
  return {css,license:readFileSync(join(dir,'OFL.txt'),'utf8')}
}

export function build(folder,template,output) {
  const rows=readDelivery(folder)
  const models=rows.slice(5).map((_,i)=>project(rows.slice(0,6+i)))
  const fonts=fontKit()
  const solver=read('../../../control/lib/world/concept.js').replace('export function simulateConcept', 'function simulateConcept')
  const tokens={CONCEPT:solver,WORLD:JSON.stringify(world),FONTS:fonts.css,LICENSE:fonts.license,RAW:JSON.stringify(rows.map(r=>r.source)),SIM:JSON.stringify(template==='visit/template.html'?models.at(-1):models)}
  const html=read(template).replace(/@(CONCEPT|WORLD|FONTS|LICENSE|RAW|SIM)\b/g,(_,id)=>tokens[id])
  writeFileSync(output,html)
}
if (import.meta.main) {
  const [folder,output]=process.argv.slice(2)
  if (!['june','july'].includes(folder)||!output?.endsWith('.html')) throw Error('Supply june or july and an output .html path.')
  build(folder,process.argv.includes('--original')?'visit/template.html':'template.html',output)
}
