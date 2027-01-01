import {lib} from '../fighter-02/setup.mjs'
import {marks,yard} from '../brawl-01/street.mjs'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const {openingOf}=await lib('brawl/brawl-contact')
export const {compileStreetPlan,rehearseGroup,withStreetGroups}=await lib('brawl/brawl-plan')
export const authors=['oak','elm','ash']
export const players=await Promise.all(authors.map(async name=>({name,...(await import('../brawl-01/'+name+'.mjs')).default})))
const starts=new Map()
export function start(i){
 if(!starts.has(i))starts.set(i,openingOf(yard,marks,i))
 return starts.get(i)
}
export const compile=spec=>spec?compileStreetPlan(start(1),spec):null
export function match(player,plan,fixed,observer){
 return rehearseGroup(start(player.fighter),player,plan,720,fixed,observer)
}
export function score(spec){
 const plan=compile(spec)
 return players.map(p=>{
  const r=match(p,plan)
  return {player:p.name,hp:r.hp,loss:r.loss[0],clear:r.clear,changes:r.changes,
    incoming:r.contacts.filter(c=>c.to===0).map(c=>[c.frame,c.from,c.damage]),
    doubles:r.contacts.filter((c,k,a)=>c.from===0&&a[k-1]?.frame===c.frame&&a[k-1]?.from===0).map(c=>c.frame)}
 })
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
 for(const path of process.argv.slice(2)){
  const spec=path==='base'?null:JSON.parse(readFileSync(path))
  console.log(path)
  for(const row of score(spec))console.log(JSON.stringify(row))
 }
}
