import {readFileSync as read} from 'node:fs'
export const source=name=>read(new URL(name,import.meta.url),'utf8')
const encode=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
export function page(stage=1){
 const vendor=name=>process.env.THREE_BUILD?read(process.env.THREE_BUILD+'/'+name+'.js','utf8').replaceAll('./three.core.js','./three.core.min.js'):source('../../control/public/vendor/three/'+name+'.min.js')
 const imports={core:encode(vendor('three.core')),three:encode(vendor('three.module').replaceAll('./three.core.min.js','core'))}
 return `<!doctype html><body style="margin:0"><script type=importmap>${JSON.stringify({imports})}</script><script type=module>
 import * as T from 'three'
 const stage=${stage}
 ${['primitives.js','horizon.js','railway.js','station.js','capture.js','clearance.js'].map(name=>source((stage===1&&!['capture.js','clearance.js'].includes(name)?'first/':'')+name)).join('\n')}
 </script>`
}
