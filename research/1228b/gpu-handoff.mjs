// Construct control results with the original Star Platinum pilot and the
// shared mission. Do not expose the answers or trace to the browser pilots.
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {opening,play,ticks} from './star-platinum-01/world.mjs'
import {verdict} from './star-platinum-01/map.mjs'
import {build,recipeFor} from './studio.mjs'
import {checkHandoff} from './check-handoff.mjs'
const dest=process.argv[2]
const pilots=JSON.parse(readFileSync(new URL('./star-platinum-01/flights.json',import.meta.url)))
for(const {rhinoArmour,pages,clear,ready} of checkHandoff()){
 const recipe=recipeFor({rhinoArmour,pages})
 const visit=opening(recipe)
 const runs=pilots.map(({id,attempts})=>{
  const rows=attempts[2].rows,reference=play(visit,rows)
  return {id,rows,reference,ready:verdict(reference.actual).meets}
 })
 const name=join(dest,'rhino-'+rhinoArmour+'-'+pages)
 writeFileSync(name+'.html',build(recipe))
 writeFileSync(name+'.json',JSON.stringify({rhinoArmour,pages,clear,ready,runs,ticks}))
}
