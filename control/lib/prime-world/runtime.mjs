// Resolve from the unbundled core, never from the invoking project or a request.
// The UI launcher and the isolated worker use the same selection and checks.
import {existsSync,readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {dirname,join,sep} from 'node:path'
import {pathToFileURL} from 'node:url'
import {moduleDir} from '../module-dir.js'
import {actionNames,templateNames} from '../world/catalogue.mjs'

const control=join(moduleDir(import.meta.url,'lib/prime-world'),'../..')
const metadata=file=>JSON.parse(readFileSync(file,'utf8'))
const includes=(actual,expected)=>Array.isArray(actual) && expected.every(name=>actual.includes(name))
const load=file=>import(/* webpackIgnore: true */ /* @vite-ignore */ pathToFileURL(file).href)

export async function loadRuntime() {
  const checkout=join(control,'..')
  const source=!control.split(sep).includes('node_modules') && existsSync(join(checkout,'world/index.mjs'))
  const info={available:false,source:source?'checkout':'package',version:null}
  const fail=(status,error)=>({info:{...info,status,error}})
  if(Number(process.versions.node.split('.')[0])<24)
    return fail('incompatible','Prime World requires Node 24 or later.')
  try {
    const core=metadata(join(control,'package.json'))
    let manifest
    if(source)manifest=join(checkout,'packages/world-runtime/package.template.json')
    else if (existsSync(join(control,'prime-runtime/package.json'))) manifest=join(control,'prime-runtime/package.json')
    else {
      try { manifest=createRequire(join(control,'package.json')).resolve('@mojulo/world-runtime/package.json') }
      catch(error) {
        if(error.code==='MODULE_NOT_FOUND')
          return fail('missing','Prime World requires @mojulo/world-runtime alongside mojulo. Install the matching candidate packages together.')
        throw error
      }
    }
    const {name,version}=metadata(manifest)
    if(name!=='@mojulo/world-runtime'||typeof version!=='string'||!/^\d+\.\d+\.\d+[\w.+-]*$/.test(version))
      return fail('incompatible','Invalid Mojulo world runtime manifest.')
    info.version=version
    const root=source?checkout:dirname(manifest)
    // The stable core has an optional runtime. A staged 4.0 install is a unit.
    if((core.version.startsWith('4.') || core.dependencies?.[name]) && core.version!==version)
      return fail('incompatible','Mojulo '+core.version+' requires the matching world runtime. Found '+version+'.')
    const api=await load(join(root,source?'world/index.mjs':'index.mjs'))
    if((!source && api.version!==version) ||
      !['createWorld','openWorld','templateWorld','bindRecipe','previewRecipe','reciprocity','characterCheckpoint','performancePlayer','measureObject','guideRoute'].every(key=>typeof api[key]==='function') ||
      !includes(api.actionNames,actionNames) || !includes(api.templateNames,templateNames))
      return fail('incompatible','World runtime '+version+' does not support this Studio catalogue.')
    const session=join(root,'world/studio-session.mjs')
    if(!existsSync(session))return fail('incompatible','World runtime '+version+' needs the matching Studio worker.')
    const {studio}=await load(session)
    if(typeof studio!=='function')return fail('incompatible','World runtime '+version+' needs the matching Studio worker.')
    return {api,studio,root,info:{...info,available:true,status:'ready',actions:actionNames,templates:templateNames}}
  } catch {
    return fail('load-failed','The Mojulo world runtime could not initialize. Check the local installation.')
  }
}
