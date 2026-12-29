// Run ONLY on a disposable archive, after npm ci in control/. The registry and
// plugin manifests in the source tree continue to describe the published stable release.
import {entries} from '../world-runtime/preservation.mjs'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../../',import.meta.url))
if (fs.existsSync(path.join(root,'.git')) || process.argv[2]!=='--staging-copy') throw Error('Use the build script in a separate staging tree.')
const version='4.0.0-rc.2'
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
// Package readers should see the candidate's instructions and version first.
const guide=fs.readFileSync(path.join(root,'packages/recovery-candidate/README.md'),'utf8')
for(const sub of ['control','control/ui-package']) {
 const p=path.join(root,sub,'README.md')
 fs.writeFileSync(p,guide+'\n## Earlier stable reference\n\nThe following describes the published 3.3 product. Use the local candidate instructions above for installation and recovery.\n\n'+fs.readFileSync(p,'utf8'))
}
