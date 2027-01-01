import {readFileSync as read,writeFileSync as write,mkdirSync,existsSync,renameSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {discernIntent} from '../../../control/lib/mcp/intention.js'
import {prepare,check,fields} from './play.mjs'

// Keep Studio studies off the path for replaying a saved decision.
const catalogue=()=>import('../../../control/lib/graph/gameworld/intent.js')

const folder=resolve(process.argv[2]),file=name=>join(folder,name)
const local=name=>read(new URL(name,import.meta.url),'utf8').trim()
const text=s=>typeof s==='string'&&s.trim()
const quote=s=>"'"+s.replaceAll("'","'\\''")+"'"
async function orient(){
  const {FACETS}=await import('../../../control/lib/graph/cosmos/facets/index.js')
  const {suggestGenres,GENRES}=await catalogue()
  const brief=local('brief.txt')
  const {path,mode}=discernIntent(brief)
  const card=local('../../../control/lib/mcp/catalysts/shape-game.md')
  const excerpt=stage=>card.split('## @'+stage+'\n\n')[1].split('. ').slice(0,2).join('. ')+'.'
  const studies=suggestGenres(brief).map(g=>g.id+' ('+g.matched.join(', ')+') — '+g.why)
  const lines=[brief,'Studio · '+path+' / '+mode,excerpt('start'),excerpt('prove'),
    'Cube questions · '+FACETS.map(f=>f.id+' '+f.asks).join(' / '),
    'Keyword suggestions only · '+(studies.join('\n')||'none'),
    'All available study IDs · '+Object.keys(GENRES).join(', '),local('guide.md')]
  mkdirSync(folder,{recursive:true})
  write(file('ORIENTATION.md'),lines.join('\n\n')+'\n',{flag:'wx'})
  write(file('call'),['#!/bin/sh','set -eu','cd '+quote(process.cwd()),
    'export MOJULO_KEPT=off MOJULO_SEMANTIC_INDEX_DISABLED=1 MOJULO_UI_NO_FETCH=1',
    'export MOJULO_HOME='+quote(file('.home')),
    'exec node research/0101/11/start.mjs '+quote(folder),''].join('\n'),{flag:'wx',mode:0o755})
}

async function handle(q){
  const save=file('save.json')
  const old=existsSync(save)?JSON.parse(read(save)):null
  const ops={draft:['book','trials'],revise:['set','trials'],play:['trials'],keep:['trials','note'],read:[]}
  check(Object.hasOwn(ops,q?.op),'Unknown operation')
  const op=q.op
  fields(q,['op',...ops[op]])
  check(op==='draft'?!old:old,'Check whether a book already exists')
  const edit=op==='draft'||op==='revise'
  if(edit||op==='keep')check(!old?.kept,'Book is frozen')
  if(op==='revise')check(fields(q.set).length,'Empty revision')
  const book=op==='draft'?q.book:op==='revise'?{...old.book,...q.set}:old.book
  check(text(book.title)&&text(book.promise)&&text(book.from),'Check title, promise and study ID')
  const {places,controls,play}=await prepare(book)
  const rev=(old?.rev??0)+Number(edit)
  const reply={rev,controls,places}
  if(edit){
    const {GENRES,cubeOfWorld}=await catalogue()
    check(Object.hasOwn(GENRES,book.from),'Unknown study ID')
    const {concernsOf}=await import('../../../control/lib/graph/gameworld/concerns.js')
    const {cube}=cubeOfWorld({intent:{from:book.from,why:book.promise}})
    reply.study={cube,concerns:concernsOf(cube).map(c=>c.asks)}
  }
  if(op==='read')reply.source=old
  if(q.trials!==undefined||op==='play'||op==='keep'){
    check(Array.isArray(q.trials)&&q.trials.length&&q.trials.length<=12,'Expected 1–12 trials')
    reply.results=q.trials.map(play)
  }
  const next={rev,book}
  if(op==='keep'){
    check(text(q.note),'Supply a note')
    Object.assign(next,{kept:true,note:q.note,trials:q.trials})
    reply.kept=true
  }
  if(edit||op==='keep'){
    write(file('next.json'),JSON.stringify(next))
    renameSync(file('next.json'),save)
  }
  return reply
}

async function visit(){
  let n=1
  while(existsSync(file(n+'.request')))n++
  if(n>6)throw Error('Visit exhausted')
  if(n>1&&!existsSync(file((n-1)+'.reply')))throw Error('Wait for the prior response')
  const raw=read(0,'utf8')
  write(file(n+'.request'),raw,{flag:'wx'})
  const reply={call:n,left:6-n}
  try{Object.assign(reply,await handle(JSON.parse(raw)))}
  catch(error){reply.error=error.message}
  const output=JSON.stringify(reply)
  write(file(n+'.reply'),output,{flag:'wx'})
  console.log(output)
}
if(process.argv[3]==='orient')await orient()
else await visit()
