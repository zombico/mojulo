import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import catalogue from '../07/inventory.json' with {type:'json'}

// Only read the short header for ranking. The inventory is a frozen list of
// released ids, not a list of the implementations the study knows how to bind.
const tokens=s=>new Set(s.toLowerCase().match(/[a-z]{3,}/g)?.filter(w=>
  !['the','and','when','for','with','from','into','that','this','your','you','are','its','has'].includes(w))||[])
export function index(root){
  const cards=catalogue.mechanics.map(id=>{
    const file=join(root,'lib/graph/game/mechanic-cards',id+'.md')
    const head=JSON.parse(readFileSync(file,'utf8').split('---')[1])
    if(head.id!==id)throw Error('Unexpected card')
    return {id,words:tokens(head.name+' '+head.when)}
  })
  const counts=new Map()
  for(const {words} of cards)for(const w of words)counts.set(w,1+(counts.get(w)||0))
  return {size:cards.length,select(ask){
    const terms=[...tokens(ask)]
    const ranked=cards.map(({id,words})=>{
      const hits=terms.filter(w=>words.has(w))
      return {id,hits,score:hits.reduce((s,w)=>s+Math.log(1+cards.length/counts.get(w)),0)}
    }).sort((a,b)=>b.score-a.score)
    const [best,next]=ranked
    if(best.hits.length<2||best.score<=next.score*1.1)throw Error('Clarify '+ask)
    return {ask,id:best.id,hits:best.hits,runnerUp:next.id}
  }}
}
