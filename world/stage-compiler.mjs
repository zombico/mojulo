import {stageForms} from './shrine.mjs'
// Creation only. Resolve the ordinary stage emitter in an isolated process.
// No compiler or authoring service is needed in the exported player.
import {readFileSync,existsSync,writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {dirname,join} from 'node:path'
const local=fileURLToPath(new URL('../control',import.meta.url))
function corePath(){
  if(existsSync(join(local,'scripts/register-loader.mjs')))return local
  try{return dirname(createRequire(import.meta.url).resolve('mojulo/package.json'))}
  catch{throw Error('Preparing a stage requires the Mojulo core package next to the world runtime.')}
}
const core=corePath()
const load=name=>import(pathToFileURL(join(core,name)))
const {registerMojuloLoader}=await load('scripts/register-loader.mjs')
await registerMojuloLoader()
const {resolveWorldScene,WALK_KINDS}=await load('lib/graph/worlds/world-scene.js')
const {emitThreeWorld}=await load('lib/graph/scene/scene-three.js')
async function emit(manifest,formsFile){
  if(manifest.lights.some(l=>l.cast==='authored')){
    const {AUTHORED_STAGE_CAST}=await load('lib/graph/era/stage.js')
    if(AUTHORED_STAGE_CAST!==1)throw Error('Authored lamp color needs a core with stage cast support.')
  }
  if(manifest.props?.length){
    const {stagePropFit}=await load('lib/graph/era/stage.js')
    if(!stagePropFit)throw Error('Furnishing a resident stage needs a core with prop support.')
    const {issues,bounds}=stagePropFit(manifest)
    if(issues.length)throw Error('Stage fit: '+issues.map(p=>p.id+' overlaps '+p.against+' by '+p.overlapMm+' mm').join(', '))
    if(formsFile){
      const {SPACE}=await load('lib/graph/cosmos/facets/space.js')
      const {MATTER}=await load('lib/graph/rupa/matter.js')
      const forms=stageForms(manifest.props,bounds,SPACE.settings.levelForm.values.rooms,MATTER)
      writeFileSync(formsFile,JSON.stringify(forms),{flag:'wx',mode:0o600})
    }
    // Name each prop on its faces without changing the saved recipe.
    manifest={...manifest,props:manifest.props.map(p=>({finish:'kit',...p}))}
  }
  const {payload,kind}=await resolveWorldScene({title:'Mojulo stage',manifest})
  if(!payload||kind!=='stage')throw Error('Expected an offline stage')
  const walk=payload.walk&&typeof payload.walk==='object'?payload.walk:Boolean(payload.walk||WALK_KINDS.has(kind))
  return emitThreeWorld({...payload,walk,inline:true,cdn:false})
}
const input=JSON.parse(readFileSync(0,'utf8'))
if(Array.isArray(input)){
  // Only the parent supplies this private directory. Keep one page at a
  // time in the compiler, with the same size limit as the single-page pipe.
  if(!process.argv[2]||input.length>4)throw Error('Invalid stage batch')
  for(const [i,manifest] of input.entries()){
    const page=await emit(manifest,join(process.argv[2],i+".forms"))
    if(Buffer.byteLength(page)>48*1024*1024)throw Error('Stage page exceeds 48 MiB')
    writeFileSync(join(process.argv[2],String(i)),page,{flag:'wx',mode:0o600})
  }
}else process.stdout.write(await emit(input))
