// Print a portable command description for this installation. Never modify
// the operator's host configuration or fetch the package behind a registry tag.
import {readFileSync} from 'node:fs'
import {resolve,join,isAbsolute} from 'node:path'
import {version} from './version.mjs'

if(process.argv.length!==3)throw Error('Pass the installed studio directory')
if(process.versions.node.split('.')[0]!=='24')throw Error('Use Node.js 24')
if(!isAbsolute(process.env.MOJULO_HOME||''))throw Error('Set an absolute MOJULO_HOME for this workspace')
const modules=resolve(process.argv[2],'node_modules')
for(const name of ['mojulo','mojulo-ui','@mojulo/world-runtime']){
  const meta=JSON.parse(readFileSync(join(modules,name,'package.json'),'utf8'))
  if(meta.name!==name||meta.version!==version)throw Error('Expected '+name+'@'+version)
}
console.log(JSON.stringify({
  command:process.execPath,
  args:[join(modules,'mojulo/scripts/mcp-stdio.mjs')],
  env:{MOJULO_HOME:process.env.MOJULO_HOME}
},null,2))
