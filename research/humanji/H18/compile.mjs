import fs from 'node:fs'
import {createExecutor} from './executor.js'
const [file='iva.json',dest='Iva.glb',physique]=process.argv.slice(2)
const raw=JSON.parse(fs.readFileSync(file,'utf8'))
const input=raw.traits??raw,episode=raw.compiled?.exp?.id??13,distance=raw.distance??.66
if(physique)input.body.physique=physique
const job=createExecutor(),{receipt}=job.compile(input,episode)
fs.writeFileSync(dest,job.exportGLB(distance))
console.log(receipt,job.sample(.5,distance))
