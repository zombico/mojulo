import {readFileSync} from 'node:fs'
import {nodes} from './concepts.mjs'
import {groups,frontier,mean,sets,score,mask,budget,assess} from './frontier.mjs'
export const plans=JSON.parse(readFileSync(new URL('plans.json',import.meta.url)))
const show=n=>Number(n.toFixed(6))
export function report(){
  const lines=[]
  const print=(...items)=>lines.push(items.join(' '))
  print('Expected claims settled out of 6, balanced over duties. Fixed probe sets.')
  print('gas  unsignalled  family  exact')
  for(let g=0;g<=12;g++)print(g,...budget(g))
  print('\nSix probes | best set, within 95%, expectation and submitted orders')
  for(const n of nodes){
    const {best,top,near}=frontier(n,6)
    print(n,best.join('/'),near,top)
    for(const plan of plans[n])print(' ',plan,...assess(n,plan).slice(1))
  }
  print('\nprecision_bits  random  observed  optimum  distinct_orders  distinct_sets')
  for(const [i,group] of groups.entries()){
    const paths=group.flatMap(n=>plans[n])
    const achieved=mean(group.map(n=>mean(plans[n].map(p=>assess(n,p)[6]))))
    const random=mean(group.map(n=>mean(sets[6].map(m=>score(n,m)))))
    print(i,show(random),show(achieved),budget(6)[i],new Set(paths).size,new Set(paths.map(mask)).size)
  }
  print('\nOne bit, all balanced partitions | optimal and swapped signal')
  for(const pair of [['RV','PS'],['RP','VS'],['RS','VP']]){
    const swapped=mean(pair.map((n,i)=>mean(frontier(pair[1-i],6).best.map(p=>score(n,mask(p))))))
    print(pair.join('/'),mean(pair.map(n=>frontier(n,6).top)),swapped)
  }
  print('\nOne bit per clarification, price in probes | optimum at six total gas')
  print('cost  unsignalled  family  exact')
  for(let price=0;price<=3;price++)print(price,...groups.map((_,i)=>budget(6-price*i)[i]))
  return lines.join('\n')+'\n'
}
if(import.meta.main)process.stdout.write(report())
