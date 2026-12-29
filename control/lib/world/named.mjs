// Node-only. Shared by Studio, the agent worker and mojulo-world --studio.
// The host chooses the root. A request can only name a direct child.
import {lstatSync,readdirSync} from 'node:fs'
import {homedir} from 'node:os'
import {join,resolve} from 'node:path'

export function studioRoot() {
  const home=process.env.MOJULO_HOME || join(homedir(),'.mojulo')
  const data=process.env.MOJULO_DATA_DIR || join(home,'data')
  return resolve(process.env.SQLITE_PATH || join(data,'mojulo-lite.db'))+'.prime-world'
}

const valid=ref=>typeof ref==='string' && /^[a-z][a-z0-9-]{0,39}$/.test(ref)
function local(path) {
  const stat=lstatSync(path,{throwIfNoEntry:false})
  if(stat?.isSymbolicLink())throw Error('Use a local unlinked save.')
  return stat
}
export function saveDirectory(root,ref) {
  if(!valid(ref))throw Error('Use a lowercase Studio save name of at most 40 letters, digits and hyphens.')
  local(root)
  const dir=join(root,ref)
  const stat=local(dir)
  if(stat && !stat.isDirectory())throw Error('Invalid world directory')
  local(join(dir,'delta.sqlite'))
  return dir
}

export function listSaves(root) {
  if(!local(root))return []
  return readdirSync(root,{withFileTypes:true})
    .filter(f=>f.isDirectory() && valid(f.name) &&
      lstatSync(join(root,f.name,'delta.sqlite'),{throwIfNoEntry:false})?.isFile())
    .map(f=>f.name).sort()
}

// The transaction in the world store still checks both clocks at commit.
export function checkVersion(world,{tick,revision}) {
  if(tick!==world.current.tick)throw Error('Stale tick. Reload the world before continuing.')
  if(revision!==world.revision)throw Error('Stale revision. Reload the world before continuing.')
}
