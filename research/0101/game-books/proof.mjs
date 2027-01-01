import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {load} from '../board-strategy/load.mjs'
import {editions} from './editions.mjs'
import {join} from 'node:path'
const {gameEditions,gameBookCard}=await load('../publication/game-book')
const {buildTabletopGameManifest}=await load('tabletop-manifest')
const dir=process.argv[2]
for(const [key,input] of Object.entries(editions)){
  if (process.argv[3] && key !== process.argv[3]) continue
  const manifest = input.chapters && buildTabletopGameManifest(JSON.parse(readFileSync(new URL('../board-strategy/'+key+'/game.json',import.meta.url))))
  console.log(key,gameBookCard(manifest).sources?.blocks)
  const {book,linked,html,reader}=gameEditions(input,manifest)
  const out=join(dir,key)
  mkdirSync(out,{recursive:true})
  writeFileSync(join(out,'book.html'),html)
  writeFileSync(join(out,'reader.html'),reader)
  writeFileSync(join(out,'book.json'),JSON.stringify(book,null,2))
  console.log(key,linked,html.length,reader.length)
}
