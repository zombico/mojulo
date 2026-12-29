// Build the existing studio runtime once. Both shells receive the same game.
import {mkdtempSync, readFileSync, rmSync} from 'node:fs'
import {isDeepStrictEqual} from 'node:util'
import {execFileSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join, resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createWorld, harbourWorld} from '../../../world/index.mjs'
import {checkpoint} from '../../../world/host.mjs'
import {standalone} from '../../../world/browser/portable.mjs'
import {writeTargets} from '../../../world/handoff.mjs'

const source = name => new URL(name, import.meta.url)
const read = name => readFileSync(source(name), 'utf8')

export function buildHarbour(dest, work, from) {
  const runtime = join(work, 'runtime')
  const native = from ?? join(work, 'native')
  if (!from) createWorld(native, harbourWorld())
  const seed = checkpoint(native)
  if (!isDeepStrictEqual(seed.definition, harbourWorld()))
    throw Error('Westward requires the Harbour definition. Use export --handoff for another world.')
  execFileSync(process.execPath, [fileURLToPath(source('../../../world/browser/build.mjs')), runtime, '--no-bell'])
  const bundle = JSON.parse(readFileSync(join(runtime, 'player.json'), 'utf8'))
  bundle.shell = read('port.html')
  bundle.modules['world/browser/client.mjs'] = [
    "import {openFile} from '@embedded/world/browser/runtime.mjs'", read('actions.mjs'), read('ui.mjs')
  ].join('\n')
  const player = standalone(bundle, seed)
  const {web,desktop}=writeTargets(dest,{player,data:seed,licenses:bundle.notices,
    project:{title:'Westward Harbour',ref:'1228e-03'},subpath:'estuary',recipe:'harbour.json'})
  return {runtime, native, seed, player, web, desktop, bundle}
}

if (import.meta.main) {
  if (process.argv.length !== 3 && !(process.argv.length === 5 && process.argv[3] === '--from'))
    throw Error('Supply a new destination folder and optionally --from SAVE')
  const work = mkdtempSync(join(tmpdir(), 'harbour-'))
  try { buildHarbour(resolve(process.argv[2]), work, process.argv[4]) }
  finally { rmSync(work, {recursive:true, force:true}) }
}
