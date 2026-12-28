import {join} from 'node:path'
import {mkdirSync,readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {fly,gas,targets} from '../star-platinum-04/course.mjs'
import {computer} from './computer.mjs'

// Two complementary worlds per duty. Selection independent of performance.
export const cases=Array.from({length:8},(_,i)=>{
  const j=i%4
  return {id:String(501+i),d:targets[j],world:(1357+617*j)^(i<4?0:4095)}
})
export function screen(t,path,c=computer(t.d)){
  if(!c.unresolved(fly(path),t.world)||path.length===gas)return 'Finished '+path
  const {claims,goal,links,open,left,moves}=c.display(path,t.world)
  let s=path?'':`Help a successor ${goal}. Settle all six claims within six distinct visits, one gas each. Prefer more settled earlier and fewer visits. Work one move at a time. Each pick is binding. Stop when the display says Finished. A claim is settled when the evidence fixes its truth OR falsity. The display updates after each observation. Consecutive visits also capture one extra relation when a listed link fires. Readings persist, overlaps work. Links source,destination,relation:
${links.map(a=>a.join('')).join(' ')}
${claims.map((v,i)=>(i+1)+' '+v).join('\n')}
Each option gives conditional probabilities of newly settling each claim in order, expected count, angle in degrees to the remaining goal (smaller is closer, dash if undefined) and whether a strategy still exists to guarantee completion under all subsequent readings. All listed moves are legal. You have no itinerary.\n`
  s+='Path '+(path||'-')+' | gas left '+left+' | unsettled '+open.map((b,i)=>b?i+1:'').filter(Boolean).join(',')+'\n'
  return s+moves.map(m=>[m.id,m.delta.join(' '),m.gain,m.angle?.toFixed(2)??'-',m.safe?'feasible':'no guarantee'].join(' | ')).join('\n')
}
export function load(root,t){
  const dir=join(root,t.id)
  mkdirSync(dir,{recursive:true})
  const n=readdirSync(dir).length
  let path=''
  for(let i=1;i<=n;i++){
    const p=readFileSync(join(dir,i+'.txt'),'utf8').trim()
    if(p.slice(0,-1)!==path||p.length!==i)throw Error('Broken sequence')
    path=p
  }
  fly(path)
  return path
}
if(import.meta.main){
  const [root,id,letter]=process.argv.slice(2)
  if(id==='collect'){
    const data=cases.map(t=>({...t,path:load(root,t)}))
    for(const t of data)if(!screen(t,t.path).startsWith('Finished'))throw Error('Unfinished trial '+t.id)
    console.log(JSON.stringify(data,null,2))
  }else{
    const t=cases.find(t=>t.id===id)
    if(!t)throw Error('Unknown trial')
    const c=computer(t.d)
    let path=load(root,t)
    if(letter){
      if(letter.length!==1||screen(t,path,c).startsWith('Finished'))throw Error('One move per turn, stop at finish')
      fly(path+letter)
      path+=letter
      writeFileSync(join(root,id,path.length+'.txt'),path+'\n',{flag:'wx'})
    }
    console.log(screen(t,path,c))
  }
}
