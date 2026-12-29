import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {resolve} from 'node:path'
import {gzipSync} from 'node:zlib'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const out=resolve(process.argv[2]||'Iris-Vesper-02.html')
const input=process.argv[3]&&resolve(process.argv[3])
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
if(!input)execFileSync(process.execPath,['../docs/examples/iris-vesper/dress.mjs',resolve('cache'),'Vesper'],{cwd:'../../../control',stdio:'inherit'})
const orig=read(input||'cache/Vesper.html','utf8')
const line=orig.split('\n').find(l=>l.startsWith('const RBANK = '))
const rig=JSON.parse(line.slice(line.indexOf('{'),-1)).body
assert.equal(rig.bones[4].id,'head')
assert.equal(rig.parts.length,rig.bones.length)
for(const clip of Object.values(rig.clips))assert.equal(clip.b.length,clip.k*rig.bones.length*7)
console.log(rig.bones.length,'bones',rig.parts.reduce((a,p)=>a+(p?.faces||0),0),'export faces')
const data=gzipSync(JSON.stringify(rig),{level:5}).toString('base64')
const imports=orig.match(/<script type="importmap">.*?<\/script>/)[0]
const doc=read('index.tpl','utf8').replace('<!--imports-->',()=>imports).replace('<!--license-->',()=>'<!--'+read('../../../control/public/vendor/three/LICENSE','utf8')+'-->').replace('/*source*/',()=>['../runtime.js','../portrait.js','../terrace.js','acting.js','shape.js','tresses.js','stage.js'].map(f=>read(f,'utf8')).join('\n')).replace('__RIG__',()=>data)
write(out,doc)
