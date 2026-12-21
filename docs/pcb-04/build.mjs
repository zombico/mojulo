import {readFileSync,writeFileSync} from 'node:fs'
const source=p=>readFileSync(new URL(p,import.meta.url),'utf8')
const js=['../../control/lib/world/contracts.js','engine.mjs','tour.mjs'].map(p=>source(p)
 .replace(/^import .*|^export \{.*$/gm,'').replace(/^export /gm,'')).join('\n')
writeFileSync(new URL('PCB-04.html',import.meta.url),source('viewer.html').replace('/*PROGRAM*/',()=>js))
