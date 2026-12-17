import {readDermis} from '../../lib/graph/epidermis/dermal-map.js'
import {dermalPages,paintIsland} from '../../lib/graph/epidermis/dermal-texture.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
// Isolated UV windows, millimetres. The companion samples share seeds, tone, site and texel size.
const regions=[
 ['finger',55,74,.5,.865,19],['finger',56,76,0,.68,24],
 ['hand',202,106,0,.52,92],['shank',248,386,0,.965,26],
 ['forearm',266,284,.5,.045,25],['thigh',387,400,0,.958,33],
 ['trunk',866,554,0,.31,53],['trunk',920,540,.108,.706,60],
 ['forearm',240,266,.37,.47,58],['forearm',240,266,.37,.47,58],
 ['pelvis',900,200,0,.5,45]]
const N=144
for(const [i,[part,G,L,center,pos,mm]] of regions.entries()){
 if(process.argv[3] && !process.argv[3].split(",").includes(String(i)))continue
 const D=readDermis({from:i===9?'female':'male',body:i===9?.32:1.15,seed:21,tone:5})
 const at=(x,y)=>({key:part,part,girth:G/1000,length:L/1000,around:(1+center+(x/N-.5)*mm/G)%1,along:Math.max(0,Math.min(1,pos+(.5-y/N)*mm/L))})
 const pair=[false,true].map(sand=>{
  const P=dermalPages({page:N},D)
  paintIsland(P,{x:0,y:0,w:N,h:N},D,mm/N,{grid:at,texel:at,scalp:false,bodyFinish:true,sand})
  const raw=Buffer.from(P.albedo);fs.writeFileSync(process.argv[2]+'/'+i+'-'+Number(sand)+'.rgba',raw);return raw
 })
 const changed=pair[0].reduce((s,c,j)=>s+Number(c!==pair[1][j]),0)
 console.log(i,part,changed);assert.equal(changed>0,part!=='pelvis')
}
