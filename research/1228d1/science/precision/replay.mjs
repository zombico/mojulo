import {readFileSync} from 'node:fs'
import {isDeepStrictEqual} from 'node:util'
import {catalog} from '../rulers/studies.mjs'
import {plan} from './protocol.mjs'
import {collect,invoice,results} from './experiment.mjs'
const input=JSON.parse(readFileSync(process.argv[2]??0,'utf8'))
const {pages,factor,frames,phase,strategy,selected}=input
const data=collect(catalog())
const scored=results(data,pages,factor)
if(!plan.multipliers.includes(factor)||!Object.hasOwn(scored,strategy)||!Number.isInteger(phase)||
    phase<0||phase>=plan.withheld.length||!data.test.some(s=>s.id===selected))
  throw Error('Invalid selection')
const checked={version:plan.version,pages,factor,scored,quote:invoice(data.pilot,pages,factor,frames),
  frames,selected,strategy,phase,
  studies:data.test.map(({id,setting,unit,tolerance,reference})=>({id,setting,unit,tolerance:tolerance*factor,value:reference.value}))}
if(!isDeepStrictEqual(input,checked))throw Error('Changed source or comparison')
console.log(JSON.stringify(checked,null,2))
