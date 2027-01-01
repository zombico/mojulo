import {lib} from '../fighter-02/setup.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
const {heroRecord}=await lib('../mcp/tools/layered')
const {characterBody}=await lib('versus/versus-character')
const out=process.argv[2]||'/tmp/b01'
mkdirSync(out,{recursive:true})
for(const [id,cast,hair,Skin,Top,Bottom] of [
 ['knife','female','swept','#bc7b60','#218278','#141928'],
 ['heavy','male','crew','#734133','#d58825','#37243a'],
 ['charger','male','swept','#c68f6c','#81418a','#222542']
]){
 const spec={cast,target:{resolution:'720p',framing:0.55},head:'landmark',hair,outfit:[id==='heavy'?'gi':'fittedTee','martialPants','shoes'],palette:{Skin,Top,Bottom,Shoes:'#151422'},gesture:'guard'}
 const row={kind:'layered',hero:{...heroRecord(spec),grade:'play'}}
 const skin=await characterBody(row,{fight:['guard'],register:'western'})
 writeFileSync(out+'/'+id+'.json',JSON.stringify(skin))
 console.log(id,skin.bones.length)
}
