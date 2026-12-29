// An inspection reads data only. Never evaluate a returned page or desktop program.
import {hash} from 'node:crypto'
import {isDeepStrictEqual} from 'node:util'
import {join} from 'node:path'
import {lstatSync,mkdirSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs'
import {desktopMainJs,desktopPackageJson,DESKTOP_GITIGNORE} from '../control/lib/graph/game/desktop-shell.js'
import {ENGINES} from '../control/lib/graph/scene/engines/registry.js'
import {receiptStart} from '../control/lib/world/game-tag.mjs'
import {inspectGame} from './level/entrance.mjs'
import {separateOutput} from './destinations.mjs'
import {constitute} from './constitution.mjs'
import {verified} from './recipe-node.mjs'
import {readCheckpoint,validate,format} from './checkpoint.mjs'

const describe=(kind,recipient,progress,next)=>({kind,recipient,progress,next})
const options={
  definition:describe('definition','creator',false,'Start at turn zero with mojulo-world NEW create FILE.json'),
  checkpoint:describe('checkpoint','operator',true,'Continue with mojulo-world NEW import FILE.json'),
  html:describe('html','player',true,'Open a trusted page offline or use mojulo-world NEW import FILE.html'),
  game:describe('game','player',false,'Play the fresh release with its own rules'),
  visit:describe('visit','player',true,'Use mojulo-world --game resume RELEASE.html VISIT.html NEW.html with the matching trusted release'),
  private:describe('private','owner',true,'Keep local. Use mojulo-world --handoff recover TRUSTED_DIRECTORY NEW_DIRECTORY'),
  web:describe('web','player',true,'Open index.html or serve the complete folder under a static site path'),
  desktop:describe('desktop','builder',true,'Electron source. Run npm install then npm start in a trusted copy. No installer included.')
}
export function handoffOptions(){
  return {formats:structuredClone(options),engines:Object.values(ENGINES).map(({id,name,handoff})=>({
    id,name,folder:handoff,progress:false,next:'Use export_model with engine '+id+' for supported scene assets. Gameplay stays in the player.'
  }))}
}
const ensure=(ok,reason)=>{if(!ok)throw Error(reason)}
const same=(a,b,reason)=>ensure(isDeepStrictEqual(a,b),reason)
const digest=bytes=>hash('sha256',bytes)
const json=x=>JSON.stringify(x,null,2)+'\n'
const notices=['LICENSE','NOTICE','THREE-LICENSE']
const moment=data=>({tick:data.tick,revision:data.authorRevision,at:data.at})
function checked(data){
  validate(data)
  verified(data.definition)
  return data
}
function file(path){
  const stat=lstatSync(path)
  ensure(stat.isFile()&&stat.size<=16*1024*1024,'Expected a regular file up to 16 MiB')
  return readFileSync(path)
}
function names(dir){
  ensure(lstatSync(dir).isDirectory(),'Expected a real directory')
  return readdirSync(dir).sort()
}
function exact(dir,list){
  same(names(dir),list.sort(),'Unexpected or missing handoff files')
}

function targetFiles(kind,project,player,data,licenses,recipe){
  const desktop=kind==='desktop'
  const entry=desktop?'game.html':'index.html'
  const files={
    [entry]:player,
    ['recipe/'+recipe]:json(data),
    'recipe/definition.json':json(data.definition),
    ...Object.fromEntries(notices.map((name,i)=>[name,licenses[i]])),
    ...(desktop?{'main.js':desktopMainJs(project),'package.json':desktopPackageJson(project),'.gitignore':DESKTOP_GITIGNORE}:{'.nojekyll':''})
  }
  const receipt={format:'mojulo.handoff/1',...options[kind],...moment(data),entry,project,checkpoint:'recipe/'+recipe,
    definition:'recipe/definition.json',sha256:Object.fromEntries(Object.entries(files).map(([name,bytes])=>[name,digest(bytes)]))}
  return {files,receipt}
}

// Neither path names nor a directory walk of the save supply public content.
export function writeTargets(dest,{player,data,licenses,target='handoff',project={title:'Mojulo World',ref:digest(json(data.definition)).slice(0,12)},subpath='',recipe='checkpoint.json'}){
  ensure(['web','desktop','handoff'].includes(target),'Choose web, desktop or handoff')
  ensure(!subpath||/^[a-z][a-z0-9-]*$/.test(subpath),'Invalid web subdirectory')
  ensure(/^[a-z][a-z0-9-]*\.json$/.test(recipe)&&recipe!=='definition.json','Invalid checkpoint name')
  same(checked(readCheckpoint(player)),data,'Player and checkpoint differ')
  separateOutput(dest)
  const both=target==='handoff'
  mkdirSync(dest)
  try{
    const result={}
    for(const kind of both?['web','desktop']:[target]){
      const dir=both?join(dest,kind,kind==='web'?subpath:''):dest
      mkdirSync(join(dir,'recipe'),{recursive:true})
      const {files,receipt}=targetFiles(kind,project,player,data,licenses,recipe)
      for(const [name,value] of Object.entries({...files,'handoff.json':json(receipt)}))
        writeFileSync(join(dir,name),value,{flag:'wx'})
      result[kind]=dir
    }
    return result
  }catch(error){rmSync(dest,{recursive:true,force:true});throw error}
}

// Re-derive every permitted name. A receipt is a consistency check, not a signature.
function inspectTarget(dir){
  const receipt=JSON.parse(file(join(dir,'handoff.json')))
  const {kind,project,checkpoint}=receipt
  ensure(['web','desktop'].includes(kind)&&typeof project?.title==='string'&&typeof project.ref==='string','Invalid target')
  ensure(typeof checkpoint==='string'&&/^recipe\/[a-z][a-z0-9-]*\.json$/.test(checkpoint)&&checkpoint!=='recipe/definition.json','Invalid checkpoint name')
  const recipe=checkpoint.slice(7)
  exact(join(dir,'recipe'),['definition.json',recipe])
  const player=file(join(dir,kind==='web'?'index.html':'game.html')).toString()
  const data=checked(readCheckpoint(player))
  const {files,receipt:expected}=targetFiles(kind,{title:project.title,ref:project.ref},player,data,
    notices.map(name=>file(join(dir,name))),recipe)
  exact(dir,['handoff.json','recipe',...Object.keys(files).filter(name=>!name.includes('/'))])
  same(receipt,expected,'Handoff receipt or player changed')
  for(const [name,bytes] of Object.entries(files))
    ensure(file(join(dir,name)).equals(Buffer.from(bytes)),'Changed handoff file '+name)
  return receipt
}

export function inspectHandoff(path){
  if(lstatSync(path).isDirectory()){
    const entries=names(path)
    if(entries.includes('handoff.json')&&entries.includes('recipe'))return inspectTarget(path)
    if(entries.includes('delta.sqlite'))return {...options.private,checked:false}
    exact(path,['desktop','web'])
    let root=join(path,'web')
    const children=names(root)
    if(children.length===1&&/^[a-z][a-z0-9-]*$/.test(children[0]))root=join(root,children[0])
    const web=inspectTarget(root),desktop=inspectTarget(join(path,'desktop'))
    ensure(web.kind==='web'&&desktop.kind==='desktop'&&web.sha256['index.html']===desktop.sha256['game.html'],'Different players')
    same(web.project,desktop.project,'Different projects')
    return {kind:'handoff',web,desktop}
  }
  const text=file(path).toString()
  if(text.includes(receiptStart)){
    const {game,revision,visit,entrance}=inspectGame(text)
    return {...options[visit?'visit':'game'],game,revision,visit,entrance}
  }
  const data=readCheckpoint(text)
  // A model record describes a scene. It never authorizes a world import.
  if(data?.version){
    const adapter=handoffOptions().engines.find(e=>data.version==='handoff-'+e.id+'/0')
    if(adapter&&Array.isArray(data.instanced)&&Array.isArray(data.glows)&&Object.hasOwn(data,'ledger'))
      return {...adapter,kind:'scene',recipient:'artist',version:data.version,checked:false}
  }
  if(data?.format===format){
    const kind=text.trimStart().startsWith('{')?'checkpoint':'html'
    return {...options[kind],...moment(checked(data))}
  }
  constitute(data)
  return {...options.definition}
}
