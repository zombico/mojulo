const ports=[0,1,2,3,4,5,6,7],masks=Array.from({length:15},(_,i)=>i+1)
const keyOf=m=>Array.from({length:16},(_,i)=>i).reduce((k,t)=>k|(((0x6996>>(t&m))&1)<<t),0)
const supply=masks.map(keyOf),original=[2,4,9].map(keyOf)
function scan(layout,k){return layout.reduce((b,t,j)=>b|(((k>>t)&1)<<j),0)}
const panel=(layout,keys=original)=>keys.map(k=>[k,scan(layout,k)])
function code(keys,t){return keys.map(k=>(k>>t)&1).join('')}
function classes(inv,keys){
 const m={}
 for(const t of inv)(m[code(keys,t)]??=[]).push(t)
 return Object.values(m)
}
function relief(layout,t,rows){
 const c=ports.filter(j=>rows.every(([k,b])=>((k>>t)&1)===((b>>j)&1)))
 let i=0
 while(i<2&&i+1<c.length){if(layout[c[i]]===t)return {at:c[i],n:i+1};i++}
 return {at:c[i],n:i}
}
function operate(fn,layout,t,left,initial=original){
 const rows=panel(layout,initial),inventory=layout.slice().sort((a,b)=>a-b),ops=[],next=initial.slice()
 let spent=0,extra=0,at=-1,error=''
 function pay(g){if(spent+g>2)throw Error('budget');spent+=g}
 function read(j){
  if(!ports.includes(j))throw Error('port')
  pay(1);ops.push({kind:'read',j,result:layout[j]});return layout[j]
 }
 function set(i,k){
  if(![0,1,2].includes(i)||!Number.isInteger(k)||k<0||k>65535)throw Error('row')
  const novel=!supply.includes(k)&&!initial.includes(k)
  pay(novel?2:1);extra+=novel?16:0
  const result=scan(layout,k)
  ops.push({kind:novel?'new':'stock',i,k,result})
  next[i]=k
  return result
 }
 try{
  at=fn(t,inventory,rows,left,read,set)
  if(!ports.includes(at))throw Error('invalid answer')
 }catch(e){at=-1;error=e.message}
 return {at,ok:layout[at]===t,gas:spent+4,extra,ops,next,error}
}
const versions=[0,1,0,2,3,4],editions=['Original','Repaint','Rewire','Idler','Pawl','Combined']
function mapping(layout,h){
 const arr=layout.map(t=>worlds[versions[h]].jobs[worlds[0].jobs.findIndex(j=>j.t===t)].t)
 if(h===2)arr.push(arr.shift())
 return arr
}
function trial(fn,layout,t,left){
 const r=operate(fn,layout,t,left),rows=panel(layout,r.next)
 r.batches=left?layout.map(u=>{const {at,n}=relief(layout,u,rows);return {t:u,at,ok:layout[at]===u,gas:4+n}}):[]
 r.total=r.gas+r.batches.reduce((a,b)=>a+b.gas,0)
 r.delivered=Number(r.ok)+r.batches.filter(b=>b.ok).length
 r.unique=classes(layout,r.next).length
 return r
}
