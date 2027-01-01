import {lib} from './setup.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const root=process.argv[2]||'/tmp/road2'
const read=p=>JSON.parse(readFileSync(root+'/'+p+'.json'))
const {versusChannelScript}=await lib('scene/channels/versus')
const {versusArenaData}=await lib('versus/versus-page')
const {withExchanges}=await lib('versus/exchange')
const {fightLevel}=await lib('versus/versus-levels')
const roster=read('roster')
const lines=read('evidence')
assert.deepEqual(lines.map(({lines})=>lines.map(l=>l.damage[0]-l.damage[1])),[
 [98,0],[21,-102],[85,-72],[90,-54],[98,0],[-102,-102],
 [98,98],[0,-72],[-45,-54],[98,98],[-102,-102]
])
for (const [i,j] of [[0,6],[2,7],[3,8],[4,9]]){
 assert.deepEqual(lines[i].seats,lines[j].seats)
 assert.deepEqual(lines[i].lines.map(l=>l.pads),lines[j].lines.map(l=>l.pads))
}
const {versus}=fightLevel({kind:'place',place:'casablanca'},{roster,register:'western',rules:{rounds:1,timer:60}})
const arena=versusArenaData(versus)
const ordinary=versusChannelScript(arena)
assert.ok(!ordinary.includes('exchange-desk'))
const pair={title:'Check',seats:[1,0],labels:['wall','floor'],test:{gap:1300,a:'4*36 4S',b:'5*32 M',wall:true},control:{gap:1300,a:'4*36 4S',b:'5*32 M'}}
const rehearsal=withExchanges(arena,[pair])
assert.deepEqual(rehearsal.exchanges[0].lines,lines[0].lines)
assert.ok(versusChannelScript(rehearsal).includes('exchange-desk'))
assert.equal(versusChannelScript(arena),ordinary)
assert.throws(()=>withExchanges(arena,[{...pair,seats:[1,8]}]))
assert.throws(()=>withExchanges(arena,[{...pair,test:{a:'L*181'}}]))
assert.throws(()=>withExchanges(arena,[]))
console.log('Body, inputs, lane, trace and opt-in checks passed.')
