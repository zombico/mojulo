// Creator history for trusted local projects. A game supplies the rules and
// compiles its own bytes. Player state belongs to its independent Visit.
import {readFileSync,writeFileSync,mkdirSync,readdirSync,renameSync,rmSync,mkdtempSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {createHash} from 'node:crypto'

const digest=bytes=>createHash('sha256').update(bytes).digest('hex')
const json=value=>JSON.stringify(value,null,2)+'\n'
const ensure=(ok,why)=>{if(!ok)throw Error(why)}
const folder=n=>'rev-'+String(n).padStart(4,'0')

export function revisionProject({format,page,recipeFor,build}) {
  ensure(typeof format==='string'&&format&&typeof page==='string'&&/^[\w.-]+\.html$/.test(page),'Expected a format and a plain HTML filename')
  ensure(typeof recipeFor==='function'&&typeof build==='function','Expected recipeFor and build')
  function load(dir,revision) {
    const path=join(dir,folder(revision))
    const receipt=JSON.parse(readFileSync(join(path,'receipt.json'),'utf8'))
    const raw=readFileSync(join(path,'level.json'),'utf8')
    ensure(receipt.format===format,'Different project format')
    const html=readFileSync(join(path,page),'utf8')
    ensure(receipt.revision===revision && receipt.parent===(revision-1||null) &&
      receipt.recipeHash===digest(raw) && receipt.pageHash===digest(html),'Damaged revision '+revision)
    const recipe=recipeFor(JSON.parse(raw))
    ensure(json(recipe)===raw,'Cannot reinterpret an archived recipe')
    return {recipe,receipt,html}
  }
  return function project(op,root,expected,value) {
    ensure(typeof root==='string'&&root,'Give a destination directory')
    const dir=resolve(root)
    let revision=0,recipe,html,restoredFrom=null
    if(op==='new'){
      recipe=recipeFor(value)
      // A failed first compile must leave the path available for retry.
      html=build(recipe)
      ensure(typeof html==='string'&&html,'Expected an HTML document')
      mkdirSync(dir)
    }else{
      const list=readdirSync(dir).filter(n=>/^rev-\d+$/.test(n)).sort((a,b)=>Number(a.slice(4))-Number(b.slice(4)))
      ensure(list.length&&list.every((n,i)=>n===folder(i+1)),'No continuous revision history')
      revision=list.length
      const current=load(dir,revision)
      recipe=current.recipe
      if(op==='inspect')return {revision,recipe,receipt:current.receipt,html:join(dir,folder(revision),page)}
      ensure(expected===revision,'Stale revision. Inspect the project first')
      if(op==='restore'){
        ensure(Number.isSafeInteger(value)&&value>=1&&value<revision,'Choose a previous revision')
        const prior=load(dir,value)
        html=prior.html;recipe=prior.recipe;restoredFrom=value
      }else if(op==='revise'){
        recipe=recipeFor(value,recipe)
        ensure(json(recipe)!==json(current.recipe),'No change')
      }else throw Error('Use new, inspect, revise or restore')
    }
    const next=revision+1,target=join(dir,folder(next))
    const work=mkdtempSync(join(dir,'.building-'))
    try{
      // A restore republishes the prior bytes, even after a compiler change.
      html??=build(recipe)
      ensure(typeof html==='string'&&html,'Expected an HTML document')
      const receipt={format,revision:next,parent:revision||null,restoredFrom,
        recipeHash:digest(json(recipe)),pageHash:digest(html)}
      writeFileSync(join(work,'level.json'),json(recipe))
      writeFileSync(join(work,page),html)
      writeFileSync(join(work,'receipt.json'),json(receipt))
      renameSync(work,target)
      return {revision:next,recipe,receipt,html:join(target,page)}
    }finally{rmSync(work,{recursive:true,force:true})}
  }
}

export function projectCLI(project,argv=process.argv.slice(2)) {
  const [op,dir,num,value,...more]=argv
  try{
    if(!op||op==='help'||op==='--help'){
      console.log('node '+process.argv[1]+' new DIR [JSON] | inspect DIR | revise DIR CURRENT JSON | restore DIR CURRENT PRIOR')
    }else{
      ensure(!more.length&&['new','inspect','revise','restore'].includes(op),'Use --help')
      if(op==='new'||op==='inspect')ensure(value===undefined&&(op==='new'||num===undefined),'Unexpected argument')
      const patch=op==='new'?(num?JSON.parse(num):{}):op==='revise'?JSON.parse(value):Number(value)
      console.log(json(project(op,dir,Number(num),patch)))
    }
  }catch(e){console.error(e.message);process.exitCode=1}
}
