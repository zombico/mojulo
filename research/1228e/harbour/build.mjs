// Build the existing studio runtime once. Both shells receive the same game.
import {copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join, resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createWorld, harbourWorld} from '../../../world/index.mjs'
import {checkpoint} from '../../../world/host.mjs'
import {standalone} from '../../../world/browser/portable.mjs'
import {desktopMainJs, desktopPackageJson, DESKTOP_GITIGNORE} from '../../../control/lib/graph/game/desktop-shell.js'

const source = name => new URL(name, import.meta.url)
const read = name => readFileSync(source(name), 'utf8')

export function buildHarbour(dest, work) {
  const runtime = join(work, 'runtime')
  const native = join(work, 'native')
  execFileSync(process.execPath, [fileURLToPath(source('../../../world/browser/build.mjs')), runtime, '--no-bell'])
  createWorld(native, harbourWorld())
  const seed = checkpoint(native)
  const bundle = JSON.parse(readFileSync(join(runtime, 'player.json'), 'utf8'))
  bundle.shell = read('port.html')
  bundle.modules['world/browser/client.mjs'] = [
    "import {openFile} from '@embedded/world/browser/runtime.mjs'", read('actions.mjs'), read('ui.mjs')
  ].join('\n')
  const player = standalone(bundle, seed)
  mkdirSync(dest)
  const desktop = join(dest, 'desktop')
  const web = join(dest, 'web', 'estuary')
  for (const [dir, file] of [[desktop, 'game.html'], [web, 'index.html']]) {
    mkdirSync(join(dir, 'recipe'), {recursive:true})
    writeFileSync(join(dir, file), player)
    writeFileSync(join(dir, 'recipe', 'harbour.json'), JSON.stringify(seed, null, 2))
    for (const name of ['LICENSE', 'NOTICE', 'THREE-LICENSE'])
      copyFileSync(join(runtime, name), join(dir, name))
  }
  writeFileSync(join(web, '.nojekyll'), '')
  const project = {title:'Westward Harbour', ref:'1228e-03'}
  writeFileSync(join(desktop, 'main.js'), desktopMainJs(project))
  writeFileSync(join(desktop, 'package.json'), desktopPackageJson(project))
  writeFileSync(join(desktop, '.gitignore'), DESKTOP_GITIGNORE)
  return {runtime, native, seed, player, web, desktop, bundle}
}

if (import.meta.main) {
  if (process.argv.length !== 3) throw Error('Supply a new destination folder')
  const work = mkdtempSync(join(tmpdir(), 'harbour-'))
  try { buildHarbour(resolve(process.argv[2]), work) }
  finally { rmSync(work, {recursive:true, force:true}) }
}
