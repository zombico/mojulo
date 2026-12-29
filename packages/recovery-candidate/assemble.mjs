// Build offline install media from an ordinary locked smoke install.
// Copy only the registry tarballs named in its lock, never npm credentials or cache metadata.
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
const here=path.dirname(fileURLToPath(import.meta.url))
const [source,destination,cache]=process.argv.slice(2).map(p=>path.resolve(p))
const read=name=>JSON.parse(fs.readFileSync(path.join(source,name),'utf8'))
const lock=read('package-lock.json')
const pkg=read('package.json')
pkg.name=lock.name=lock.packages[''].name='mojulo-recovery-install'
pkg.private=true
const write=(name,obj)=>fs.writeFileSync(path.join(destination,name),JSON.stringify(obj,null,2)+'\n')
fs.mkdirSync(destination)
for(const d of ['vendor','packages'])fs.mkdirSync(path.join(destination,d))
write('project.json',pkg)
write('registry-lock.json',lock)
for(const [rel,info] of Object.entries(lock.packages)){
 if(!rel) continue
 const [algorithm,base64]=info.integrity.split('-')
 const hex=Buffer.from(base64,'base64').toString('hex')
 const local=info.resolved.startsWith('file:')
 const file=local?path.resolve(source,info.resolved.slice(5)):path.join(cache,'_cacache','content-v2',algorithm,hex.slice(0,2),hex.slice(2,4),hex.slice(4))
 if(!local&&!fs.existsSync(path.join(source,rel))) {
  if(!info.optional)throw Error('Missing required package '+rel)
  continue
 }
 const raw=fs.readFileSync(file)
 if(createHash(algorithm).update(raw).digest('hex')!==hex)throw Error('Mismatched package '+rel)
 const name=local?'packages/'+path.basename(file):'vendor/'+hex+'.tgz'
 fs.writeFileSync(path.join(destination,name),raw)
 info.resolved='file:../'+name
}
write('offline-lock.json',lock)
for(const name of ['version.mjs','connect.mjs','install.mjs','world.test.mjs','adapters.test.mjs','recovery-tests.py','README.md'])fs.copyFileSync(path.join(here,name),path.join(destination,name))
for(const name of ['LICENSE','NOTICE'])fs.copyFileSync(path.resolve(here,'../..',name),path.join(destination,name))
