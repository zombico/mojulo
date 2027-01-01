import {lib} from './setup.mjs'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const root=process.argv[2]||'/tmp/road2'
mkdirSync(root,{recursive:true})
const {heroRecord}=await lib('../mcp/tools/layered')
const {characterBody,resolveCharacters}=await lib('versus/versus-character')
const {rosterEntry}=await lib('versus/versus-page')
const {compileFighter}=await lib('versus/versus-compile')
const {playExchange}=await lib('versus/exchange')
const doc=['a','b','c'].map(id=>JSON.parse(readFileSync(new URL('../fighter-01/'+id+'/revised.json',import.meta.url))))
const look=[
 ['male','crew','#ac7052','gi','#e7e4d5','#173354'],
 ['female','bun','#d79970','fittedTee','#ab251c','#24212c'],
 ['male','swept','#835137','fittedTee','#223050','#ae873f']
]
const rows={}
for(const [i,[cast,hair,Skin,top,Top,Bottom]] of look.entries()){
 const spec={cast,target:{resolution:'720p',framing:0.55},head:'landmark',hair,outfit:[top,'martialPants','shoes'],palette:{Skin,Top,Bottom,Shoes:'#191921'},gesture:'guard'}
 const id=doc[i].intent.id
 rows[id]={kind:'layered',hero:{...heroRecord(spec),grade:'play'}}
}
console.log('Created three hero records')
const roster=await resolveCharacters(doc.map(({intent:{archetype,...d}})=>({...d,style:archetype,hero:{ref:d.id}})),id=>rows[id])
console.log(roster.map(r=>[r.id,r.body]))
writeFileSync(root+'/roster.json',JSON.stringify(roster,null,2))
const fighters=roster.map((r,i)=>compileFighter(rosterEntry(r,i).recipe))
for(const [i,k] of [[0,1],[0,2],[1,0],[1,2],[2,0],[2,1]]){
 const d=doc[i]
 const tests=[d.test,d.control,...(i===0?[{...d.control,a:'M 5*30 M'}]:[])]
 console.log(i,k,tests.map(t=>playExchange([fighters[i],fighters[k]],t).damage))
}
for(const [id,r] of Object.entries(rows)){
 console.log('packing',id);const b=await characterBody(r,{fight:['guard'],register:'western'})
 const raw=JSON.stringify(b)
 console.log(id,b?.bones.length,b?.parts.length,raw.length)
 writeFileSync(root+'/'+id+'.json',raw)
}
