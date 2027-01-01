#!/usr/bin/env node
import {guideFields,guideStyles} from '../../control/lib/world/route-guide.mjs'
import {objectStyles} from './object-editor.mjs'
import {characterStyles,characterFields} from '../../control/lib/world/character-editor.mjs'
import {shrineFields} from '../../control/lib/world/shrine-editor.mjs'
import {templateOptions} from '../../control/lib/world/catalogue.mjs'
// Static, allowlisted client distribution. No save files or supervisor credentials.
import {copyFileSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs'
import {dirname, join, resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
import {gzipSync} from 'node:zlib'
import {stillwater} from '../render/stillwater.mjs'
const bell=!process.argv.includes('--no-bell')

const root=fileURLToPath(new URL('../../',import.meta.url))
const dest=resolve(process.argv[2]||'prime-browser')
const base='docs/4.0/world-engine/'
const read=name=>JSON.parse(readFileSync(join(root,base,name)))
const seed=read('seed.json')
const {screen,weather,training,codes,minimum}=seed
const distance=v=>v.reduce((a,n,i)=>a+((n-weather[i])/[.55,28,.24][i])**2,0)
const cell=training.map(distance).indexOf(Math.min(...training.map(distance)))
const samples=read('archive.json')[cell]
const score=x=>.35*Math.min(...x.slice(0,3))/117+.25*x[3]/1320+.4*x[4]/234
const candidates=codes.map((_,i)=>i).sort((a,b)=>score(samples[b])-score(samples[a])).slice(0,8).map(i=>codes[i])
const masks=!bell?[]:JSON.parse(execFileSync(process.execPath,[join(root,base,'geometry/live.mjs')],{
  input:JSON.stringify({weather:[weather]})
}))
import {objectFiles} from '../object-files.mjs'
import {characterFiles} from '../character-files.mjs'
const files=['world/render/stage.mjs','world/browser/stage-view.mjs',...objectFiles,...characterFiles,'control/lib/world/shrine-editor.mjs','control/lib/world/route-guide.mjs','world/guidance.mjs','world/light.mjs','world/crossing.mjs','world/render/view.mjs','world/render/ember.mjs','world/render/ember-light.mjs','world/render/frame.mjs','world/render/pickups.mjs','world/render/changes.mjs','world/render/illumination.mjs','world/render/observation.mjs','world/render/merit.mjs','world/render/resident-merit.mjs','world/render/manifestation.mjs','world/render/crossover.mjs','world/render/shadow-knowledge.mjs','world/browser/crossover-panel.mjs','world/render/webgpu.mjs','world/browser/display.mjs','world/browser/crossing-view.mjs',
  'control/lib/graph/color-theorist/light.js','research/rendering-24a/harbour.mjs',
  ...['engine','contracts','rill'].map(n=>'research/rendering-24a/kit/'+n+'.mjs'),
  'LICENSE','NOTICE','docs/pcb-04/engine.mjs','control/lib/world/contracts.js',
  'research/cascade/start/settlement.json','research/cascade/violet.mjs','research/pcb-integration-01/site.mjs',
  'control/lib/graph/level/greybox-scene.js','world/eyes.mjs','world/detailed-harbour.json','world/harbour-recipe.json','world/harbour.json','world/inheritance.json','world/workshop.json','world/market.json','world/commons.json','world/ferry.json','world/wharf.json','world/school.json','world/settlement.json','control/lib/world/catalogue.mjs',...['shrine','agency','spatial','participation','recipes','templates','production','cosmos','attention','stand','humanji','sati','time','bifrost','checkpoint','constitution','earth','indra','pixels','river-rules','scene','sky','turn',
  'browser/portable','browser/runtime','browser/client','browser/bell'].map(file=>'world/'+file+'.mjs')]
mkdirSync(dest)
for(const name of files){
  mkdirSync(dirname(join(dest,name)),{recursive:true})
  copyFileSync(join(root,name),join(dest,name))
}
writeFileSync(join(dest,'index.html'),readFileSync(join(root,'world/browser/index.html'),'utf8')
  .replace('<!--route-guide-->',guideFields)
  .replace('</style>',characterStyles+objectStyles+guideStyles+'</style>')
  .replace('<!--world-templates-->',templateOptions).replace('<!--shrine-->',shrineFields).replace('<!--character-->',characterFields))
copyFileSync(join(root,'world/browser/README.md'),join(dest,'README.md'))
copyFileSync(join(root,base,'geometry/fixtures/base/LICENSE'),join(dest,'THREE-LICENSE'))
writeFileSync(join(dest,'package.json'),'{"type":"module","private":true}')
writeFileSync(join(dest,'world/browser/inputs.mjs'),'export default '+JSON.stringify({screen,candidates,minimum,masks}))
// Preserve all the coordinates, including the precision used by the CPU depth test.
const {t,c}=bell?(await import('../../docs/4.0/world-engine/geometry/fixtures/engine.mjs')).make([]):{t:[],c:[]}
writeFileSync(join(dest,'world/browser/stillwater.mjs'),'export default '+JSON.stringify(stillwater().toString('base64')))
const bytes=Buffer.concat([Buffer.from(new Float64Array(t).buffer),Buffer.from(new Float64Array(c).buffer)])
writeFileSync(join(dest,'world/browser/mesh.mjs'),'export const count='+t.length+';export const data="'+gzipSync(bytes).toString('base64')+'"')
console.log(dest)

// Resolve the closed module graph once. The file loader only substitutes local
// blob URLs and leaves ESM parsing and module identity to the browser.
function bundle(){
  const read=file=>readFileSync(join(dest,file),'utf8')
  const modules={}
  function visit(name){
    if(Object.hasOwn(modules,name))return
    const raw=read(name)
    modules[name]=null
    if(name.endsWith('.json')){
      modules[name]='export default JSON.parse('+JSON.stringify(raw)+')'
      return
    }
    modules[name]=raw.replace(/(\bfrom\s*|\bimport\s*\(\s*)['"](\.[^'"]+)['"](?: with \{type:'json'\})?/g,(_,prefix,path)=>{
      const dep=new URL(path,'https://local/'+name).pathname.slice(1)
      visit(dep)
      return prefix+"'@embedded/"+dep+"'"
    })
  }
  visit('world/browser/client.mjs')
  const shell=read('index.html').replace('<script type="module" src="./world/browser/client.mjs"></script>','<!--entry-->')
  if(!shell.includes('<!--entry-->'))throw Error('Missing player entry')
  const notices=['LICENSE','NOTICE','THREE-LICENSE'].map(read)
  return {shell,modules,notices}
}
writeFileSync(join(dest,'player.json'),JSON.stringify(bundle()))
