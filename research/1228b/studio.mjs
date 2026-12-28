// Local source checkout entry for the first 1228b level. Node 24, no installation.
import {readFileSync, writeFileSync, mkdirSync, readdirSync, renameSync, rmSync, mkdtempSync} from 'node:fs'
import {join, resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {actors} from './src/prepare.mjs'
import {createMission} from './src/mission.mjs'
import {surfaceBudget} from '../../world/render/surface-budget.mjs'

const read=(name,enc='utf8')=>readFileSync(new URL(name,import.meta.url),enc)
const digest=bytes=>createHash('sha256').update(bytes).digest('hex')
const json=x=>JSON.stringify(x,null,2)+'\n'
const inline=value=>JSON.stringify(value).replaceAll('<','\\u003c')
const original=JSON.parse(read('survey.json'))
const format='mojulo.survey/1'
const numbers={coreSeconds:[.5,12],boostSpeed:[16,60],droneHull:[1,48],rhinoArmour:[10,160],mortarDamage:[1,100],pages:[0,72]}
const text={title:16,brief:140,closingLine:52}
const keys=Object.keys(original)
const ensure=(ok,message)=>{if(!ok)throw Error(message)}
export function recipeFor(patch={},base=original) {
  ensure(patch && Object.getPrototypeOf(patch)===Object.prototype,'Expected a JSON object')
  for(const key of Object.keys(patch))ensure(keys.includes(key),'Unknown field '+key)
  const result={...base,...patch}
  for(const [key,max] of Object.entries(text)){
    const s=result[key]
    ensure(typeof s==='string' && s.trim() && s.length<=max && !/[\x00-\x1f]/.test(s),key+' must be 1–'+max+' printable characters')
  }
  for(const [key,[a,b]] of Object.entries(numbers)){
    const n=result[key]
    ensure((key==='coreSeconds'?Number.isFinite(n):Number.isSafeInteger(n))&&n>=a&&n<=b,key+' outside '+a+'–'+b)
  }
  return Object.fromEntries(keys.map(k=>[k,result[k]]))
}
export function build(recipe=original) {
  const rules=recipeFor(recipe)
  const vendor='../../control/public/vendor/three/'
  const data={module:read(vendor+'three.module.min.js'),core:read(vendor+'three.core.min.js')}
  for(const f of ['height.bin','relief.bin','land.jpg','field.jpg','stone.jpg','mars.jpg','score.mp3','effects.mp3'])
    data[f]=read('data/'+f,'base64')
  data['actors.gz']=actors().toString('base64')
  const license=[vendor+'LICENSE','../../NOTICE','../../LICENSE'].map(n=>read(n)).join('\n')
  const code=['const recipe='+inline(rules),createMission.toString(),surfaceBudget.toString(),
    ...['render','terrain-view','action','flight','play','audio','start','main'].map(id=>read('src/'+id+'.js'))].join('\n')
  const visit='<script type="application/json" id="mojulo-visit-data"></script>\n'+
    '<script id="mojulo-visit-code">\n'+read('../../packages/visit/kit/visit.js')+'\n</script>\n'
  return read('src/page.htm')
    .replace('<html lang=en>',()=>'<html lang=en>\n<!--\n'+license+'\n-->')
    .replace('<script type=module>',()=>read('src/interface.txt')+visit+'<script type=module>')
    .replace('__DATA__',()=>inline(data)).replace('__CODE__',()=>code)
}
const folder=revision=>'rev-'+String(revision).padStart(4,'0')
const page='The-Survey.html'
function load(dir,revision) {
  const path=join(dir,folder(revision))
  const raw=readFileSync(join(path,'level.json'),'utf8')
  const receipt=JSON.parse(readFileSync(join(path,'receipt.json'),'utf8'))
  const html=readFileSync(join(path,page),'utf8')
  ensure(receipt.format===format && receipt.revision===revision && receipt.recipeHash===digest(raw) &&
    receipt.pageHash===digest(html),'Damaged revision '+revision)
  return {recipe:recipeFor(JSON.parse(raw)),receipt,html}
}
export function project(op,root,expected,value) {
  ensure(typeof root==='string' && root, 'Give a destination directory')
  const dir=resolve(root)
  let revision=0, recipe=recipeFor(), html, restoredFrom=null
  if(op==='new'){
    recipe=recipeFor(value)
    mkdirSync(dir)
  }else{
    const list=readdirSync(dir).filter(n=>/^rev-\d+$/.test(n)).map(n=>Number(n.slice(4))).sort((a,b)=>a-b)
    ensure(list.length && list.every((n,i)=>n===i+1),'No continuous Survey revision history')
    revision=list.length
    const current=load(dir,revision)
    recipe=current.recipe
    if(op==='inspect')return {revision,recipe,receipt:current.receipt,html:join(dir,folder(revision),page)}
    ensure(expected===revision,'Stale revision. Inspect the project first')
    if(op==='restore'){
      ensure(Number.isSafeInteger(value) && value>=1 && value<revision,'Choose a previous revision')
      const prior=load(dir,value)
      html=prior.html;recipe=prior.recipe;restoredFrom=value
    }else if(op==='revise'){
      recipe=recipeFor(value,recipe)
      ensure(json(recipe)!==json(current.recipe),'No change')
    }else throw Error('Use new, inspect, revise or restore')
  }
  // Publish all three files in one rename. Another writer taking the same
  // nonempty target wins cleanly. A failed build cannot mutate an older level.
  const next=revision+1, target=join(dir,folder(next))
  const work=mkdtempSync(join(dir,'.building-'))
  try{
    html??=build(recipe)
    const receipt={format,revision:next,parent:revision||null,restoredFrom,
      recipeHash:digest(json(recipe)),pageHash:digest(html)}
    writeFileSync(join(work,'level.json'),json(recipe))
    writeFileSync(join(work,page),html)
    writeFileSync(join(work,'receipt.json'),json(receipt))
    renameSync(work,target)
    return {revision:next,recipe,receipt,html:join(target,page)}
  }finally{rmSync(work,{recursive:true,force:true})}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const [op,dir,num,value,...more]=process.argv.slice(2)
  try{
    if(!op||op==='help'||op==='--help'){
      console.log('node research/1228b/studio.mjs new DIR [JSON] | inspect DIR | revise DIR CURRENT JSON | restore DIR CURRENT PRIOR')
    }else{
      ensure(!more.length && ['new','inspect','revise','restore'].includes(op),'Use --help')
      if(op==='new'||op==='inspect')ensure(value===undefined&&(op==='new'||num===undefined),'Unexpected argument')
      const patch=op==='new'?(num?JSON.parse(num):{}):op==='revise'?JSON.parse(value):Number(value)
      console.log(json(project(op,dir,Number(num),patch)))
    }
  }catch(e){console.error(e.message);process.exitCode=1}
}
