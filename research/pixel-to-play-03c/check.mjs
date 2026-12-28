import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {decide,median} from './probe.mjs'
import {verdict} from './verify.mjs'
const load=name=>JSON.parse(readFileSync(new URL(name+'.json',import.meta.url)))
for(const name of ['cedar','slate']){
 const result=load(name),rows=load(name+'-720')
 const decision=decide(result.rows)
 assert.equal(decision.choice,'cull')
 const v=verdict(rows,'cull')
 assert.equal(v.use,true)
 console.log(name,decision.dominant,v,median(result.rows.map(row=>row.submit.normal)))
 for(const [i,row] of rows.entries()) console.log(i,(100-100*row.cull.ms/row.normal.ms).toFixed(1),row.changed)
 const bad=structuredClone(rows);bad[0].changed=1
 assert.equal(verdict(bad,'cull').use,false)
 const fail=structuredClone(result.rows)
 fail[0].errors.cull=1
 assert.equal(decide(fail).choice,'normal')
 const marginal=structuredClone(rows)
 for(const row of marginal)row.cull.ms=row.normal.ms*.96
 assert.equal(verdict(marginal,'cull').use,false)
}
