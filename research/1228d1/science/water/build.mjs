import { readFileSync, writeFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const read = path => readFileSync(resolve(here,path),'utf8')
const vendor = '../../../../control/public/vendor/three/'
const imports = {}
function pack(path, key=path) {
  if(imports[key]) return
  const src = read(path)
    .replace(/^import .* from 'node:util'.*$/m,'') // only the CLI uses strict object replay
    .replace(/export function replay\(instrument, pair\)[\s\S]*$/,'')
    .replace(/\bfrom\s*['"](\.[^'"]+)['"]/g,(_,name)=>{
      const dep=resolve(here,dirname(path),name)
      const label='water/'+dep.split('/').at(-1)
      pack(dep,label)
      return 'from "'+label+'"'
    })
  imports[key]='data:text/javascript;base64,'+Buffer.from(src).toString('base64')
}
pack(vendor+'three.module.min.js','three')
pack('lab.mjs','lab')
const page=read('index.html').replace('<!--modules-->',()=>
  '<!-- Three.js\n'+read(vendor+'LICENSE')+'-->\n<script type="importmap">'+JSON.stringify({imports})+'</script>')
writeFileSync(process.argv[2]||'Water-Lab.html',page)
