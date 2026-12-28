// A local edition has one owner and a finite set of legal settings.
// Calls are synchronous. Only the local copy can be edited.
export const limit=6
export const books={
  street:{
    request:"A courier who pulls the cord during the inspection should be exposed. Reading the keeper's turn and waiting for it should let the very same courier cross safely.",
    receipt:{course:'99',inspection:'short',banner:'blue'},
    values:{course:'10 40 90 99 180 198 360',inspection:'short long',banner:'blue gold'},
    events:['early','late'],want:['exposed','safe']
  },
  yard:{
    request:'Distrust should leave the job unfinished. With ordinary trust, I want the two workers to install the load together.',
    receipt:{kg:'80',roster:'free',banner:'blue'},
    values:{kg:'30 42 50 51 60 80 100 101 115',roster:'free watch',banner:'blue gold'},
    events:['distrust','ordinary'],want:['unfinished','joint']
  }
}
export function episode(kind,mask,patch={}){
  const {receipt,values}=books[kind]
  const keys=Object.keys(receipt)
  if(!Number.isInteger(mask)||mask<0||mask>7)throw Error('Invalid access')
  const access=keys.filter((k,i)=>mask&(1<<i))
  const initial={...receipt,...patch}
  for(const [k,v] of Object.entries(patch))
    if(!access.includes(k)||!values[k].split(' ').includes(v))throw Error('Invalid maintenance')
  return {kind,mask,access,initial}
}
export function editions(kind,mask){
  const {access}=episode(kind,mask)
  let rows=[{}]
  for(const key of access)rows=rows.flatMap(p=>books[kind].values[key].split(' ').map(v=>({...p,[key]:v})))
  return rows.map(p=>episode(kind,mask,p))
}
export function open(t,play){
  const {kind,initial,access}=t,{receipt,values,events,request}=books[kind]
  const save={...initial},log=[]
  let shipped=false
  function view(){
    return structuredClone({kind,request,receipt,access,log,gas:limit-log.length})
  }
  function send(cmd){
    if(shipped||log.length>=limit)throw Error('Closed')
    if(typeof cmd!=='string')throw Error('Expected command')
    const [op,k,v,...extra]=cmd.split(' ')
    if(extra.length)throw Error('Extra arguments')
    let result
    if(cmd==='ship'){shipped=true;result='saved'}
    else if(op==='get'&&v===undefined&&Object.hasOwn(values,k))result=save[k]
    else if(op==='set'&&Object.hasOwn(values,k)&&values[k].split(' ').includes(v)){
      save[k]=v
      result='ok'
    }else if(op==='play'&&v===undefined&&events.includes(k)){
      result=play(kind,{...save},events.indexOf(k))
    }else throw Error('Invalid command '+cmd)
    log.push({cmd,result})
    return result
  }
  function close(){
    return structuredClone({log,shipped,save})
  }
  return {view,send,close,active:()=>!shipped&&log.length<limit}
}
export function execute(t,act,play){
  const w=open(t,play)
  while(w.active())w.send(act(w.view()))
  return w.close()
}
