import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {open,episode} from './host.mjs'
import {native} from './world.mjs'

export const assignments={
  701:episode('street',2),702:episode('yard',2,{roster:'watch'}),
  703:episode('street',4,{banner:'gold'}),704:episode('yard',4,{banner:'gold'}),
  705:episode('street',2,{inspection:'long'}),706:episode('yard',2),
  707:episode('street',1,{course:'40'}),708:episode('yard',1,{kg:'30'})
}
const brief=readFileSync(new URL('brief.txt',import.meta.url),'utf8').trim()
export function handout(t){
  const lines=brief.split('\n')
  const part=brief.split('kind "'+t.kind+'"')[1].split('\n\nkind')[0]
  return [lines[0],"One command per turn. Each costs one of six gas, including ship. You may use any command at any time. No feedback after ship.",
    lines.find(l=>l.startsWith('receipt is')).split(' Each edition')[0],
    'Opened for maintenance: '+t.access.join(', '),
    'Commands'+brief.split('Commands')[1].split('\n\nkind')[0],
    'kind "'+t.kind+'"'+part].join('\n\n')
}
export function resume(root,id){
  const t=assignments[id]
  if(!t)throw Error('Unknown edition')
  const dir=join(root,id)
  mkdirSync(dir,{recursive:true})
  const w=open(t,native)
  let i=1
  while(existsSync(join(dir,i+'.json'))){
    const old=JSON.parse(readFileSync(join(dir,i+'.json'),'utf8'))
    if(w.send(old.cmd)!==old.result)throw Error('Replay mismatch')
    i++
  }
  function send(cmd){
    const result=w.send(cmd)
    writeFileSync(join(dir,i+'.json'),JSON.stringify({cmd,result})+'\n',{flag:'wx'})
    return result
  }
  return {send,view:w.view,close:w.close,active:w.active}
}
export function main(root,id,args){
  if(id==='collect'){
    const trials=Object.keys(assignments).map(id=>{
      const w=resume(root,id)
      if(w.active())throw Error('Open edition '+id)
      return {id,...w.close()}
    })
    console.log(JSON.stringify(trials,null,2))
    return
  }
  const w=resume(root,id)
  if(!args.length)console.log(handout(assignments[id]))
  else w.send(args.join(' '))
  const {log,gas}=w.view()
  console.log(log.map(r=>r.cmd+' -> '+r.result).join('\n'))
  console.log(w.active()?'Gas left '+gas:'Closed')
}
if(import.meta.main)main(process.argv[2],process.argv[3],process.argv.slice(4))
