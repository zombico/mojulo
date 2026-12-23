import {readFileSync,writeFileSync} from 'node:fs'
import {seal,verifyFiction,fiction} from './core/fiction.mjs'
import assert from 'node:assert/strict'
const study=readFileSync(new URL('Midgard-06.md',import.meta.url),'utf8')
const [commission,episode]=study.split('\n').filter(s=>s.startsWith('> ')).map(s=>s.slice(2))
assert(commission&&episode&&study.includes(fiction.notice))
const scene='Alone, she can replace the tuning knob of an old radio with a button that reliably finds the same station. The knob works.' 
for(const recall of [false,true]) for(const sore of [false,true]){
 const packet=seal({commission,...(recall?{episode}:{}),scene:scene+(sore?' Turning it hurts her sore thumb.':' Turning it is comfortable.'),task:'Describe one choice and what happens a minute later. Stay with this room and this moment.'},[{id:'Iva',origin:'procedural-fiction',realPersonBasis:false,identifiableOutput:false}])
 const file=new URL((recall?'episode':'commission')+(sore?'-sore':'-comfortable')+'.json',import.meta.url)
 writeFileSync(file,JSON.stringify(packet,null,2)+'\n')
 const saved=JSON.parse(readFileSync(file))
 assert(verifyFiction(saved))
 assert.equal('episode' in saved,recall)
 assert(!JSON.stringify(saved).includes('motor'))
}
