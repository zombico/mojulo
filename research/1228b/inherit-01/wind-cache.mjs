import {windField} from './wind.mjs'
import fs from 'node:fs'
const {at}=windField({seed:17,speed:3.5,dir:0,scale:1.45,z0:.045,evolve:8,veer:.4,gust:1.12})
const frames=new Float32Array(600*24)
for(let i=0;i<600;i++)for(let j=0;j<24;j++)frames[i*24+j]=at((j%6-2.5)*3,(Math.floor(j/6)-1.5)*3,2,i/30)[0]
fs.writeFileSync('wind.bin',Buffer.from(frames.buffer))
const cost=process.cpuUsage();console.log((cost.user+cost.system)/1e6)
