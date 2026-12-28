import {readFileSync} from 'node:fs'
import {instruments} from '../star-platinum-06/instruments.mjs'
import {books} from './host.mjs'

function locate(kind,s,decks){
  const street=kind==='street'
  const name=street?(s.inspection==='short'?'Slate-0.6':'Slate-1.2'):(s.roster==='free'?'Off':'Watch')
  const d=decks.find(x=>x.name===name)
  const i=d.fields.findIndex(f=>String(street?f.ticks:f.kg)===(street?s.course:s.kg))
  if(i<0)throw Error('Missing seed')
  return [d,i]
}
const prior=JSON.parse(readFileSync(new URL('../star-platinum-06/worlds.json',import.meta.url)))
export function lookup(kind,s,side){
  const [d,i]=locate(kind,s,prior)
  return d.evidence[i][side]
}
let real
export function native(kind,s,side){
  real??=Array.from(instruments())
  const [d,i]=locate(kind,s,real)
  const x=d.read(i,side)
  if(!x.invariant)throw Error('Invalid run')
  return x.run.outcome
}
export function passes(kind,s,play=lookup){
  return books[kind].want.every((outcome,i)=>play(kind,s,i)===outcome)
}
