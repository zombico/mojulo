import fs from 'node:fs'
import {sculpt} from './clay.js'
import {encode} from './glb.js'
const [file='iva.json',dest='Iva.glb']=process.argv.slice(2)
const raw=JSON.parse(fs.readFileSync(file,'utf8'))
const input=raw.traits??raw,episode=raw.compiled?.exp?.id??13,distance=raw.distance??.66
if(input.fiction?.deliberateRealPersonBasis!==false)throw Error('Expected fictional trait card')
const a=sculpt(input,episode)
const bytes=encode(a,distance)
fs.writeFileSync(dest,bytes)
console.log(a.bones.length,'bones',a.pose(.5,distance))
