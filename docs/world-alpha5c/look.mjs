import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {openBellwater} from '../world-alpha5b/capture.mjs'
import {pose} from './pose.mjs'
const queries=JSON.parse(process.argv[2])
const file='requests.json'
const record=existsSync(file)?JSON.parse(readFileSync(file)):[]
if(!Array.isArray(queries)||!queries.length||record.length+queries.length>12)throw Error('expected 1–12 pairs total')
const poses=queries.map(pose)
const {bot}=await openBellwater()
try{
 for(const [i,p] of poses.entries()){
  const id=record.length+1, meta={}
  for(const [label,mode] of [['A','draft'],['B','show']]){
   const {jpg,eye,calls,triangles}=await bot.teleport({...p,mode})
   if(!jpg)throw Error('No ground. Try pos instead.')
   const bytes=Buffer.from(jpg.split(',')[1],'base64')
   writeFileSync(id+label+'.jpg',bytes)
   meta[label]={eye,calls,triangles,bytes:bytes.length}
  }
  record.push({query:queries[i],...meta})
  writeFileSync(file,JSON.stringify(record,null,1)+'\n')
  console.log(id+'A.jpg',id+'B.jpg',12-id,'pairs left')
 }
}finally{await bot.close()}
