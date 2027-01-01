import {mkdirSync,writeFileSync,existsSync} from 'node:fs'
import {createInterface} from 'node:readline'
import {join} from 'node:path'
import {engine,turns} from './duel.mjs'
import {ask,calls} from './study.mjs'

const [root,folder]=process.argv.slice(2)
mkdirSync(folder,{recursive:true})
if(existsSync(join(folder,'1.request')))throw Error('Visit already started. Use a fresh folder.')
const api=await engine(root)
const previous={}
let i=0
for await(const question of createInterface({input:process.stdin})){
  if(i>=6)throw Error('Call budget exhausted')
  writeFileSync(join(folder,++i+'.request'),question,{flag:'wx'})
  if(question!==calls[i-1])throw Error('Unexpected question')
  const a=ask(api,question,previous)
  previous[question]=a.data
  writeFileSync(join(folder,i+'.json'),JSON.stringify({turns,...a})+'\n',{flag:'wx'})
  console.log(i,question,a.trials,a.data.best??a.data.lead??a.data.common??a.data.filter(r=>r.pass).length)
}
if(i!==6)throw Error('Incomplete visit')
