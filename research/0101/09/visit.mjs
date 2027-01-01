import {mkdirSync,writeFileSync,existsSync} from 'node:fs'
import {load,stamp,revision} from './geo.mjs'
import {questions,search} from './shape.mjs'
import {createInterface} from 'node:readline'

const [root,folder]=process.argv.slice(2)
mkdirSync(folder,{recursive:true})
const api=await load(root)
for await(const name of createInterface({input:process.stdin})){
  let i=1
  while(existsSync(folder+'/'+i+'.request'))i++
  if(i>6)throw Error('Call budget exhausted')
  writeFileSync(folder+'/'+i+'.request',name,{flag:'wx'})
  if(!Object.hasOwn(questions,name))throw Error('Unknown question')
  const q=questions[name]
  const answer={name,q,revision,style:api.style,source:stamp(api.source),...search(api,q)}
  writeFileSync(folder+'/'+i+'.json',JSON.stringify(answer)+'\n',{flag:'wx'})
  console.log(i,name,answer.counts,answer.best?.patch,answer.best?.ticks)
}
