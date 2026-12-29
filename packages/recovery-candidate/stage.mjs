// Run ONLY on a disposable archive, after npm ci in control/. The registry and
// plugin manifests in the source tree continue to describe the published stable release.
import {entries} from '../world-runtime/preservation.mjs'
import fs from 'node:fs'
import {version} from './version.mjs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../../',import.meta.url))
if (fs.existsSync(path.join(root,'.git')) || process.argv[2]!=='--staging-copy') throw Error('Use the build script in a separate staging tree.')
function update(file, change) {
  const target=path.join(root,file)
  const data=JSON.parse(fs.readFileSync(target,'utf8'))
  change(data)
  fs.writeFileSync(target,JSON.stringify(data,null,2)+'\n')
}
update('packages/world-runtime/package.template.json', p=>{ p.version=version })
update('control/package.json', p=>{
  p.version=version
  p.engines.node='>=24'
  p.dependencies['@mojulo/world-runtime']=version
})
update('control/ui-package/package.json', p=>{
  p.version=version
  p.engines.node='>=24'
  p.dependencies.mojulo=version
})
const readme=path.join(root,'packages/world-runtime',entries['README.md'])
fs.writeFileSync(readme,fs.readFileSync(readme,'utf8').replace(/mojulo-world-runtime-4\.0\.0-[\w.]+\.tgz/g,'mojulo-world-runtime-'+version+'.tgz'))
console.log('Staged matching Mojulo core, dashboard and runtime',version)
// Ship one install path. The stable instructions stay in the development tree.
const guide=fs.readFileSync(path.join(root,'packages/recovery-candidate/README.md'),'utf8')
if(!guide.startsWith('# Mojulo '+version+' '))throw Error('Update the candidate guide version')
for(const sub of ['control','control/ui-package'])fs.writeFileSync(path.join(root,sub,'README.md'),guide)

// Registry setup may start the stable release. Only in the evaluation copy,
// keep the host's detection and capabilities but give it a local launch path.
const hosts=path.join(root,'control/lib/mcp/hosts')
for(const file of fs.readdirSync(hosts).filter(f=>f.endsWith('.json'))){
  update('control/lib/mcp/hosts/'+file,host=>{
    host.wire={format:'manual'}
    host.manual=['muse','grok-chat'].includes(host.id)?
      'Use the installed studio/node_modules/.bin/mojulo with Node.js 24. Set MOJULO_HOST='+host.id+' and run mojulo orient.':
      'From the extracted kit with MOJULO_HOME set, run node connect.mjs studio. Use its local command, arguments and environment in your MCP client.'
  })
}
const cards=path.join(root,'control/lib/mcp/adapters')
for(const file of fs.readdirSync(cards).filter(f=>f.endsWith('.md'))){
  const source=path.join(cards,file)
  const text=fs.readFileSync(source,'utf8')
    .replaceAll(/(?:>=|≥)22\.14/g,'24')
    .replace(/^npm i mojulo .*$/m,'# Use the kit with studio/node_modules/.bin on PATH.')
    .replaceAll(/npx (?:-y |--no-install )?mojulo\b(?:@<ver>)?/g,'mojulo')
  fs.writeFileSync(source,text)
}
