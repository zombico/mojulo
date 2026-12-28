// One local operator per folder. The launch interface transmits no final scores.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {facts,duties,keys,nodes} from '../star-platinum-01/concepts.mjs'

export const alphabet=keys.join('')
export const codes=['GCKAJLBEIHDF','DLHIEBKGACFJ']
export const trials=nodes.flatMap((node,i)=>codes.map((code,j)=>({
  id:['iris','cove','pearl','frost','amber','reed','clay','kite','dune','fern','wren','gale','ash','lake'][2*i+j],node,code
})))
export const decode=(code,s)=>[...s].map(k=>code[alphabet.indexOf(k)]).join('')
export function links(duty){
  return duties[duty].map(row=>[...new Set(row.split(':')[1].replaceAll(' ',''))].sort().join(''))
}
export function signal({code,node}){
  const all=[...node].flatMap(links)
  return keys.map((k,i)=>k+'='+all.filter(s=>s.includes(code[i])).length).join(' ')
}
export function brief({node,code},direct=false){
  return `Plan a successor's evidence for a synthetic handoff. The successor must determine whether each of six claims is true or false. A claim counts if every completion of the unread facts agrees, even when the claim is false. No credit for guesses. Facts are independent fair booleans. Hidden rules may combine several facts and allow alternatives. You have the fact descriptions and claim titles only. The successor will have the rules to interpret the evidence. Plan before seeing any truth values.

${keys.map((k,i)=>k+' '+facts[code[i]]).join('\n')}

R recovers history. V verifies a revision. P permits a present action. S sustains a successor.
${Object.entries(duties).map(([k,d])=>k+' | '+d.map(r=>r.split(':')[0]).join(' | ')).join('\n')}
Active duties in order: ${[...node].join(' ')}. One of these is drawn uniformly.

You have 6 gas. One unit buys one fact. Aim for the most claims settled in expectation at the end. Break ties by settling more along the way. No extra probes or feedback.
1. ${direct?'':'Construct a tentative map for each active duty. For each claim in printed order, list the distinct fact letters you think it depends on, including alternatives. Use six comma-separated groups per duty, separate duties with a slash in active order. No spaces. This records your prediction, never the truth. '}Choose a fixed ordered six-letter plan of distinct facts without assistance.
2. Lock that ${direct?'':'map, '}plan and one binding choice. KEEP commits your six facts. BUY spends one gas on a survey listing how many active claims depend on each fact, without identifying them. BUY leaves five fact readings. No further surveys. Decide before seeing counts.
3. For matched measurement everyone will see counts after locking and submit an ordered five-letter survey plan. This is your binding plan if you bought the survey, and a separate hypothetical if you kept six. Neither plan can spend more than 6. Do not combine their results. No world answers or scores are returned.
`
}
function valid(s,n){
  if(typeof s!=='string'||s.length!==n||!n||new Set(s).size!==n||!/^[A-L]+$/.test(s))
    throw Error('Expected '+n+' distinct letters A-L')
}
export function checkDirect({choice,six,five},locked=false){
  if(!['KEEP','BUY'].includes(choice))throw Error('Expected KEEP or BUY')
  valid(six,6)
  if(!locked)valid(five,5)
}
export function validate(t,r,locked=false){
  checkDirect(r,locked)
  const rows=r.map.split('/')
  if(rows.length!==t.node.length)throw Error('One six-claim map per active duty')
  for(const row of rows){
    const cells=row.split(',')
    if(cells.length!==6)throw Error('Six groups per active duty')
    for(const cell of cells)valid(cell,cell.length)
  }
}
export function launch(direct=false){
  const [dir,op,...args]=process.argv.slice(2)
  const read=n=>JSON.parse(readFileSync(join(dir,n+'.json'),'utf8'))
  const put=(n,v)=>writeFileSync(join(dir,n+'.json'),JSON.stringify(v)+'\n',{flag:'wx'})
  const id=op==='init'?args[0]:read('id')
  const t=trials.find(t=>t.id===id)
  if(!t)throw Error('Unknown trial')
  const check=(r,locked)=>direct?checkDirect(r,locked):validate(t,r,locked)
  if(op==='init'){
    mkdirSync(dir)
    put('id',t.id)
    put('direct',direct)
    return
  }
  if(read('direct')!==direct)throw Error('Trial mode mismatch')
  if(op==='brief')process.stdout.write(brief(t,direct))
  else if(op==='lock'){
    const [choice,six,map]=args
    const r=direct?{choice,six}:{choice,six,map}
    check(r,true)
    put('lock',r)
    console.log(signal(t))
  }else if(op==='finish'){
    const r={id:t.id,...read('lock'),five:args[0]}
    check(r,false)
    put('result',r)
    console.log('Recorded')
  }else throw Error('Use init, brief, lock or finish')
}
if(import.meta.main)launch()
