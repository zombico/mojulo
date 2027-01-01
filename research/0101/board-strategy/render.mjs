import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { load } from './load.mjs'
const {buildTabletopGameManifest, emitTabletopGame} = await load('tabletop-manifest')
const dir = process.argv[2]
if (!dir) throw Error('Choose an output directory')
mkdirSync(dir, {recursive:true})
for (const [name, file] of Object.entries({islands:'Strait-Lines',workshops:'Frostwick-Lantern-Fair',crossings:'Ember-Pass'})) {
  const request = JSON.parse(readFileSync(new URL(name + '/game.json', import.meta.url)))
  writeFileSync(join(dir, file + '.html'), emitTabletopGame(buildTabletopGameManifest(request)))
}
