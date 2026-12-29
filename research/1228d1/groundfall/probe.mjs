import {fairJaw} from './band.mjs'
import {readFileSync as read} from 'node:fs'
import {inflateSync as inflate} from 'node:zlib'
import {pattern06,pose06} from './surface.mjs'
import {performance08} from './performance.mjs'
import {fitFrame07} from './shape.mjs'
import {adaptSkull07,join07,finish07} from './join.mjs'
const people=JSON.parse(read('subjects.json','utf8')).people
const actor=JSON.parse(read('Anika-06.html','utf8').split('\n').find(x=>x.startsWith('const {actor,track')).split('=').slice(1).join('=').slice(0,-1)).actor
const src=read('Character-14.html','utf8')
const split=new Function('actors',src.slice(src.indexOf('const lips=actors.map'),src.indexOf('async function load(i)'))+';return splitLips')([actor,...people])
export function build(who,step=1){
 const a=[actor,...people][who]
 const raw=inflate(Buffer.from(a.mesh[0],'base64')),vals=Float32Array.from(new Int16Array(raw.buffer,raw.byteOffset,raw.length/2),(v,i)=>v/(i%10<3?64:i%10===9?1:250))
 const rawf=inflate(Buffer.from(a.mesh[1],'base64')),idx=new Uint16Array(rawf.buffer,rawf.byteOffset,rawf.length/2)
 const v=new Float32Array(vals.length+320000);v.set(vals)
 const [count,f]=split(v,idx,vals.length/10,who)
 const skull=adaptSkull07({v,f:f.filter(i=>v[i*10+9]<1.5),n:count})
 const joined=join07(skull,fitFrame07(pattern06(step),who))
 fairJaw(joined,a.marks,who)
 return joined
}
