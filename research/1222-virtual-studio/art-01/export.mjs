import fs from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
let path='base/',src=fs.readFileSync(path+'world.mjs','utf8')
src=src.replaceAll(';tones.push(t)',';tones.push(t);tags.push(group)')
src='export const tags=[];'+src
fs.writeFileSync(path+'render-temp.mjs',src)
const {triangles:t,tones,tags}=await import('./'+path+'render-temp.mjs')
fs.unlinkSync(path+'render-temp.mjs')
assert.equal(createHash('sha256').update(Buffer.from(new Float64Array(t).buffer)).digest('hex'),JSON.parse(fs.readFileSync('reference.json')).mesh)
console.log(t.length/9,tags.length,new Set(tags))
const palette={ground:'6c856b',karst:'71827b',maple:'cb6440',river:'377e82',cascade:'b4dfd0',bank:'8f9067',cultivation:'9da562',roof:'354d59',bridge:'c69f72',market:'dfa66e',belfry:'c88a55',arcade:'9d7158',stock:'99573c',trail:'d5b88c',lip:'bb8152',scapeshift:'698269',terrace:'b2a083',plaza:'d2b489'}
const names=[...new Set(tags)]
fs.writeFileSync("ids.bin",Buffer.from(tags.map(t=>names.indexOf(t)+1)));fs.writeFileSync("names.json",JSON.stringify(["sky",...new Set(tags)]))
let bin=new Float32Array(t.length/9*12)
for(let i=0;i<tags.length;i++){
 bin.set(t.slice(9*i,9*i+9),12*i)
 bin.set((palette[tags[i]]||'bb9b79').match(/../g).map(x=>parseInt(x,16)*(tones[i]||1)),12*i+9)
}
fs.writeFileSync('mesh.bin',Buffer.from(bin.buffer))
