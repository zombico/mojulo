import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {propFaces} from '../../../control/lib/graph/era/compose-dress.js'
import {cases,camera} from './cases.mjs'
const [dir,path]=process.argv.slice(2)
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const photos=Object.fromEntries(Object.keys(cases).map(k=>[k,readFileSync(join(dir,k+'.png'),'base64')]))
const mesh=Object.fromEntries(['control','blocked'].map(k=>{
  const m=cases[k]
  return [k,m.props.map(p=>propFaces(m,[p],()=>({scale:1})).faces.map(f=>f.corners))]
}))
const data={cases,camera,mesh,photos,...JSON.parse(readFileSync(join(dir,'results.json')))}
writeFileSync(path,read('viewer.html')
  .replace('/*ROOM*/',()=>read('../../../world/stage-checks.mjs').replaceAll('export ',''))
  .replace('/*DATA*/',()=>JSON.stringify(data).replaceAll('<','\\u003c')))
