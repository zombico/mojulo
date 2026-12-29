import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {investigate,replay} from '../../science/investigate.mjs'
import {disciplines,compute,revise} from './model.mjs'
export const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
export const get=f=>JSON.parse(read(f+'.json'))
const sum=s=>createHash('sha256').update(s).digest('hex')
export function verify(){
  for(const file of ['lock','baseline','revision'])for(const row of read(file+(file==='lock'?'.txt':'.sha256')).trim().split('\n')){
    const [hash,path]=row.split('  ')
    if(hash!==sum(read(path)))throw Error('Changed trial input '+path)
  }
}
export const products=get('products'),changes=get('changes'),questions=get('questions'),protocol=get('protocol')
export const pairFor=id=>{
  const base=products[id],original=compute(id,base)
  const instrument={revision:'object/1',frame:id,source:sum(read('model.mjs')+JSON.stringify(base)),
    units:{distance:'mm unless stated',power:'W',time:'s',mass:'g'},assumptions:base.sources,
    observe:({edit})=>edit?compute(id,revise(base,edit),original):original}
  const pair=investigate(instrument,{edit:null},{edit:changes[id]},'Changing one module can affect more than one discipline.')
  replay(instrument,pair)
  return pair
}
export function study(){
  verify()
  const pairs=Object.fromEntries(Object.keys(products).map(id=>[id,pairFor(id)]))
  const reviewers=disciplines.map(role=>({role,baseline:get('baseline/'+role),revision:get('revision/'+role)}))
  const tally={retain:0,revise:0,open:0,baseline:0,revision:0,status:0}
  const discrepancies=[]
  reviewers.forEach((review,i)=>{
    for(const [id,pair] of Object.entries(pairs)){
      const a=review.baseline[id],b=review.revision[id]
      for(const [j,rule] of pair.trial.result[i].entries()){
        const test=(key,actual,expected)=>{
          if(actual===expected||Number.isFinite(actual)&&Number.isFinite(expected)&&Math.abs(actual-expected)<=protocol.absoluteTolerance)tally[key]++
          else discrepancies.push({id,role:review.role,j,key,actual,expected})
        }
        test('baseline',a.values[j],pair.reference.result[i][j].value)
        test('revision',b.values[j],rule.value)
        test('status',b.status[j],rule.status)
        tally[rule.status]++
      }
    }
  })
  return {protocol,products,changes,questions,pairs,reviewers,tally,discrepancies}
}
