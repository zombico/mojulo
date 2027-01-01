import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {harbourWorld,createWorld,previewRecipe,bindRecipe} from '../../../world/index.mjs'
import {exportHTMLFile} from '../../../world/standalone.mjs'
import {stageStats} from '../../../world/stage-node.mjs'
import {room,moves,camera,position} from './scene.mjs'
const [dir,input]=process.argv.slice(2)
const save=join(dir,'world')
const def=harbourWorld()
for(const id of ['Ira','Tavi'])def.inhabitants[id]={at:'Quay',has:[]}
def.time={sun:{phases:['day','dusk'],every:12},moons:{},duties:{},wake:{}}
const game=createWorld(save,def)
const row={ref:'sk_15archive0',manifest:room}
const {pin,review}=previewRecipe(game.constitution,'Quay',row,{camera})
console.log(review.status,review.findings)
bindRecipe(game,'Quay',row,pin.digest)
const stageMotion=position(JSON.parse(readFileSync(input)))
const file=join(dir,'base','player.html')
const t=performance.now()
exportHTMLFile(save,file,{stageMoves:moves,stageMotion,stageMatter:true})
const ms=performance.now()-t
const {bundle}=JSON.parse(readFileSync(file,'utf8').split('id="payload">')[1].split('</script>')[0])
const assets=Object.values(bundle.stages)
console.log(stageStats(),ms,assets[0].body?.stats)
writeFileSync(join(dir,'base','stage.html'),gunzipSync(Buffer.from(assets[0].body.gzip,'base64')))
writeFileSync(join(dir,'create.json'),JSON.stringify({review,ms,stats:stageStats(),pin:pin.digest},null,2))
