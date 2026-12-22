import {scene,fast,read} from './setup.mjs'
import {play} from './core.mjs'
import fs from 'node:fs'
const study={}
for(let v of ['base',null,...new Set(['reed','briar','larch'].map(x=>read(x).J.value))]){
 let {c,w}=scene(2,v==='base',typeof v==='number'?v:null)
 let open=[]
 for(let d=0;d<300;d++)if(play(c,w,0,{delay:d},fast).ok)open.push(d)
 let roll=[]
 for(let t=50;t<300;t++)if(play(c,w,0,{delay:50,roll:t},fast).ok)roll.push(t)
 console.log(v,open,roll.length,roll[0],roll.at(-1));study[v]={open,roll}
}
fs.writeFileSync('stress.json',JSON.stringify(study))
