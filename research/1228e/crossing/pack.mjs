import {mkdirSync,copyFileSync,writeFileSync,readFileSync} from 'node:fs'
import {dirname,join} from 'node:path'

const [dest,...extra]=process.argv.slice(2)
if(!dest||extra.length) throw Error('Supply a new output directory')
const root=new URL('../../../',import.meta.url)
mkdirSync(dest)
for(const path of [
  'control/lib/graph/rupa/bearing.js',
  'research/1228d1/aqueduct/section.mjs',
  'research/1228d1/science/investigate.mjs',
  'research/1228d1/science/bridge.mjs',
  'research/1228e/crossing/compare.mjs',
  'LICENSE',
  'NOTICE'
]) {
  const target=join(dest,path)
  mkdirSync(dirname(target),{recursive:true})
  copyFileSync(new URL(path,root),target)
}
writeFileSync(join(dest,'package.json'),'{"private":true,"type":"module"}\n')
const landing=new URL('../../1228d1/landing/',import.meta.url)
copyFileSync(new URL('centre.json',landing),join(dest,'centre.json'))
const brief=readFileSync(new URL('Brief.md',landing),'utf8')
writeFileSync(join(dest,'Brief.md'),brief.replaceAll('research/1228d1/science/compare.mjs','research/1228e/crossing/compare.mjs')
  .replace('repository root','folder containing this brief (Node 24)'))
