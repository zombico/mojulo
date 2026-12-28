import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {brief,validate,measure,trials} from './bench.mjs'

export function checkLabels(s){
  if(typeof s!=='string'||s.split(',').length!==6||s.split(',').some(k=>!k.trim()||k.length>90))
    throw Error('Provide six short comma-separated labels')
}
export function checkAudit(bits,squares){
  if(!/^[01X]{6}$/.test(bits)||!/^([0-9]+|X)(,([0-9]+|X)){5}$/.test(squares))
    throw Error('Supply six decisions and six comma-separated integer squares or X')
}
if(import.meta.main){
  const [root,id,op,a,b]=process.argv.slice(2)
  const t=trials.find(t=>t.id===id)
  if(!t)throw Error('Unknown trial')
  const dir=join(root,id)
  const put=(name,r)=>writeFileSync(join(dir,name+'.json'),JSON.stringify(r)+'\n',{flag:'wx'})
  if(op==='brief')process.stdout.write(brief(t))
  else if(op==='lock'){
    validate(a)
    checkLabels(b)
    mkdirSync(dir)
    put('plan',{plan:a,labels:b})
    console.log(measure(t,a))
  }else if(op==='finish'){
    const plan=JSON.parse(readFileSync(join(dir,'plan.json'),'utf8'))
    checkAudit(a,b)
    put('result',{id,...plan,bits:a,squares:b})
    console.log('Recorded')
  }else throw Error('Use brief, lock or finish')
}
