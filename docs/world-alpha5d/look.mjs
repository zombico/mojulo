import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {openBellwater} from '../world-alpha5b/capture.mjs'
import {pose} from '../world-alpha5c/pose.mjs'
import {resolveStyle} from './style.mjs'
const read=f=>JSON.parse(readFileSync(f))
const queries=JSON.parse(process.argv[2]),file='requests.json'
const log=existsSync(file)?read(file):[]
if(!Array.isArray(queries)||!queries.length||queries.length+log.length>32)throw Error('Budget 32 frames')
const poses=queries.map(q=>{
 if(q.style&&!/^v[0-9]+$/.test(q.style))throw Error('Expected v1, v2 etc')
 const light=q.style?resolveStyle(read(q.style+'.json'),q.view,q.beat):{}
 return {...pose(q),light}
})
const {bot}=await openBellwater()
try{
 for(const [i,p] of poses.entries()){
  const {eye,jpg,calls,triangles}=await bot.teleport(p)
  if(!jpg)throw Error('No ground at point, use pos')
  const image=Buffer.from(jpg.split(',')[1],'base64'),name=(log.length+1)+'.jpg'
  writeFileSync(name,image)
  log.push({query:queries[i],eye,calls,triangles,bytes:image.length})
  writeFileSync(file,JSON.stringify(log,null,1)+'\n')
  console.log(name,32-log.length,'left')
 }
}finally{await bot.close()}
