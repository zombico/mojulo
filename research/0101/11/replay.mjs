// The visitor's final rules run without the Studio catalogue or the research loader.
import {readFileSync} from 'node:fs'
import {prepare} from './play.mjs'
import {fileURLToPath} from 'node:url'

export const visit=JSON.parse(readFileSync(new URL('visit.json',import.meta.url)))
export const book=visit.reduce((b,{request:q,reply:r})=>{
  if(r.error)return b
  return q.op==='draft'?q.book:q.op==='revise'?{...b,...q.set}:b
},null)
export const game=await prepare(book)

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const [at='millDoor',keys='..GC']=process.argv.slice(2)
  const r=game.play({at,keys})
  console.log(book.title,at)
  console.log(book.promise)
  console.log('B step back · . wait · G guard · C cut')
  for(const [i,row] of r.trace.entries()){
    const visible=r.see.flatMap((name,j)=>typeof row[j]==='number'?[name+'='+row[j]]:row[j]?[name]:[])
    console.log(i,keys[i-1]??'start',visible.join(' '))
  }
  console.log(r.outcome)
}
