import {ids,probe,scene} from './setup.mjs'
import fs from 'node:fs'
let [id,...vs]=process.argv.slice(2)
if(!id){
 const packet={}
 for(let n of [2,6,3,1,4,7,0,5]){
 const {i,c,w}=scene(n)
 packet[ids[n]]={yard:['Steel','Artesia','Ebon','Angel','Vault'][i],jump:c.jump.none?0:c.jump.height,airJumps:c.air?.jumps||0,obstacle:[w.gaps[0].y,w.shelters[0].y,w.sentries[1],w.blocks[0].h,w.gaps[0].y][i],wins:probe(n,null,false,2)}
 }
 fs.writeFileSync('packet.json',JSON.stringify(packet,null,2))
}else for(let v of vs)console.log(v,JSON.stringify(probe(ids.indexOf(id),+v,false,2)))
