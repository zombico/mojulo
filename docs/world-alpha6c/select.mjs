import {scope,plan,authorize} from './scope.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
assert.throws(()=>authorize(['rail'],[]))
assert.throws(()=>authorize([],['lampPower']))
assert.deepEqual(plan('E',{gallery:9,facade:2,paving:1,supports:3}),{parts:['gallery','supports'],maps:['far']})
writeFileSync('scope.json',JSON.stringify(scope))
