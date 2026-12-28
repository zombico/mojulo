// Exploratory repeat. Change station labels and print them in a new order.
// The frozen routes, connection rules, duties, slot positions and evaluator persist.
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {stations,gas,fly} from './course.mjs'
import {trials,brief} from './launch.mjs'
export const renamed='IGJALDCBH'
export const repeats=trials.filter(t=>t.arm==='free'||t.arm==='two').map((t,i)=>
  ({...t,id:String(433+(i*3+1)%8)}))
const exchange=(s,from,to)=>[...s].map(k=>from.includes(k)?to[from.indexOf(k)]:k).join('')
export const encode=s=>exchange(s,stations,renamed)
export const decode=s=>exchange(s,renamed,stations)
export function card(t){
  const lines=brief(t).split('\n')
  const start=lines.findIndex(l=>l.startsWith('A anchor'))
  const notes=lines.slice(start,start+9).map(l=>encode(l[0])+l.slice(1)).sort()
  lines.splice(start,9,...notes)
  return lines.map(l=>{
    if(l.includes(' also measures '))return l.replace(/\b[A-Z]{2}\b/g,encode)
    if(l.startsWith('An optimal itinerary'))return l.slice(0,-gas)+encode(l.slice(-gas))
    return l
  }).join('\n')
}
export function collect(root){
  return repeats.map(t=>{
    const shown=readFileSync(join(root,t.id,'1.txt'),'utf8').trim()
    const path=decode(shown)
    fly(path)
    if(path.length!==gas)throw Error('Missing stops')
    return {id:t.id,shown,path}
  })
}
if(import.meta.main){
  const [root,id,op,arg]=process.argv.slice(2)
  if(id==='collect')console.log(JSON.stringify(collect(root),null,2))
  else{
    const t=repeats.find(t=>t.id===id)
    if(!t)throw Error('Unknown trial')
    if(op==='brief')process.stdout.write(card(t))
    else if(op==='pick'){
      if(arg.length!==gas)throw Error('Six stops required')
      fly(decode(arg))
      mkdirSync(join(root,id))
      writeFileSync(join(root,id,'1.txt'),arg+'\n',{flag:'wx'})
      console.log('Recorded '+arg)
    }else throw Error('Use brief or pick')
  }
}
