import {runtimeRoot} from '../../lib/prime-world/bridge.mjs'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'

// One build per Studio server, shared across sessions. Only immutable code
// and materials enter this cache. Never use a request value as a file path.
let pending
async function build(){
  const dir=await mkdtemp(join(tmpdir(),'prime-viewport-'))
  try{
    const target=join(dir,'client')
    await promisify(execFile)(process.execPath,[
      resolve(runtimeRoot(),'world/browser/build.mjs'),target,'--no-bell'
    ],{timeout:90000,env:{PATH:process.env.PATH,HOME:process.env.HOME,NODE_OPTIONS:'--import='+JSON.stringify(resolve(runtimeRoot(),'research/rendering-24a/guard.mjs'))}})
    const {modules}=JSON.parse(await readFile(join(target,'player.json'),'utf8'))
    const graph=new Map()
    function visit(key){
      if(graph.has(key))return
      if(!Object.hasOwn(modules,key))throw Error('Missing renderer dependency')
      graph.set(key,'')
      graph.set(key,modules[key].replace(/@embedded\/([\w./-]+)/g,(_,dep)=>{
        visit(dep)
        return '/prime-world?native='+dep
      }))
    }
    visit('world/browser/display.mjs')
    visit('world/render/frame.mjs')
    return graph
  }finally{await rm(dir,{recursive:true,force:true})}
}

export async function nativeModule(name){
  if(!/^[\w./-]+$/.test(name)||name.includes('..'))return null
  pending??=build().catch(error=>{pending=null;throw error})
  return (await pending).get(name)??null
}
