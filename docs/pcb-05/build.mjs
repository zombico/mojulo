import {readFileSync,writeFileSync} from 'node:fs'
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8')
const js=['../../control/lib/world/contracts.js','../pcb-04/engine.mjs','../pcb-04/tour.mjs','acquired/instrument.mjs','host.mjs','cases.mjs'].map(p=>read(p)
 .replace(/^import .*|^export \{.*$/gm,'').replace(/^export /gm,'')).join('\n')
writeFileSync(new URL('PCB-05.html',import.meta.url),read('viewer.html').replace('/*PROGRAM*/',()=>js))
