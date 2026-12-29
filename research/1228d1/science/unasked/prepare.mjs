import {photograph,preview} from './world.mjs'
import {writeFileSync,copyFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
const target=process.argv[2]
mkdirSync(target,{recursive:true})
copyFileSync(new URL('brief.md',import.meta.url),join(target,'brief.md'))
for(const k of [0,1,10,24])writeFileSync(join(target,'preview'+k+'.rgba'),photograph(preview,k).data)
