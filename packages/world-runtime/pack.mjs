import {checkRelease,entries} from './preservation.mjs'
import { execFileSync } from 'node:child_process'
import { cpSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '../..')
const bundle = process.argv[2] === '--studio-bundle'
const dest = bundle ? join(root,'control/prime-runtime') : resolve(process.argv[2] || '.')
const stage = mkdtempSync(join(tmpdir(), 'mojulo-pack-'))
const engine = 'docs/4.0/world-engine/'
const geometry = engine+'geometry/'
const fixtures = geometry+'fixtures/'

// Never walk the working tree for publication. Geometry identity includes fixture code.
import {objectFiles} from '../../world/object-files.mjs'
import {characterFiles} from '../../world/character-files.mjs'
import {instrumentFiles} from '../../world/instrument-files.mjs'
import {playerFiles} from '../../world/motion/bake.mjs'
const files = [
  ...[...playerFiles,'bake','common','proportions'].map(n=>'world/motion/'+n+'.mjs'),
  'world/golden.mjs','world/stage-compiler.mjs','world/stage-node.mjs','world/stage-review.mjs','world/stage-checks.mjs','world/stage-matter.mjs','world/render/stage.mjs','world/browser/stage-view.mjs',
  'world/destinations.mjs','world/handoff.mjs','world/EXPORTS.md','control/lib/graph/game/desktop-shell.js',
  'control/lib/graph/game/screen.js','control/lib/graph/scene/engines/registry.js',
  'world/level/entrance.mjs','world/GAMES.md','control/lib/world/game-tag.mjs',
  ...objectFiles,...characterFiles,'world/object-files.mjs','world/CHARACTERS.md','world/PERFORMANCES.md','world/OBJECTS.md','world/screening.mjs','world/character-files.mjs','world/character-project.mjs','research/1228e/character/identity/project.mjs',
  'world/GUIDANCE.md','world/MANIFESTATIONS.md','control/lib/world/route-guide.mjs','world/guidance.mjs','world/light.mjs','world/crossing.mjs','world/render/view.mjs','world/render/capture.mjs','world/render/stillwater.mjs',
  'world/render/ember.mjs','world/render/ember-light.mjs','world/render/frame.mjs','world/render/pickups.mjs','world/render/witness.mjs','world/render/changes.mjs','world/render/illumination.mjs','world/render/observation.mjs','world/render/merit.mjs','world/render/resident-merit.mjs','world/render/manifestation.mjs','world/render/crossover.mjs','world/render/shadow-knowledge.mjs','world/browser/crossover-panel.mjs','world/render/webgpu.mjs','world/browser/display.mjs','world/browser/crossing-view.mjs',
  'control/lib/graph/color-theorist/light.js','research/rendering-24a/harbour.mjs',
  ...['engine','contracts','rill'].map(n=>'research/rendering-24a/kit/'+n+'.mjs'),
  'research/rendering-24a/bake.mjs','control/lib/graph/city/plan/dice.js','control/lib/graph/color-theorist/oklab.js',
  ...['sand','form','raster'].map(n=>'control/lib/graph/paint-2d/'+n+'.js'),
  'LICENSE', 'NOTICE', 'world/studio.mjs', 'world/studio-session.mjs', 'research/rendering-24a/guard.mjs', 'river.mjs', 'world/harbour-recipe.json','world/harbour.json','world/inheritance.json','world/workshop.json','world/market.json','world/commons.json','world/ferry.json','world/wharf.json','world/school.json','world/settlement.json', 'world/resident.py',
  ...['build.mjs','portable.mjs','runtime.mjs','bell.mjs','client.mjs','index.html','README.md'].map(n=>'world/browser/'+n),
  ...'index cli shrine eyes agency spatial participation recipes recipe-node templates production cosmos attention stand humanji sati time checkpoint restore standalone snapshot pixels turn river-rules bifrost constitution earth host indra manifest scene sky store virtual-gpu'.split(' ').map(n=>'world/'+n+'.mjs'),
  'world/detailed-harbour.json','control/lib/graph/level/greybox-scene.js','control/lib/world/catalogue.mjs','control/lib/world/named.mjs','control/lib/world/shrine-editor.mjs','control/lib/world/contracts.js', 'control/lib/world/session-memory.js',
  'docs/pcb-04/engine.mjs', 'research/pcb-integration-01/site.mjs',
  'research/cascade/violet.mjs', 'research/cascade/start/settlement.json',
  ...['runtime.py','stand.py','bellwater.py','archive.json','seed.json'].map(n=>engine+n),
  ...['live','open','shelter','sound'].map(n=>geometry+n+'.mjs'),
  ...['engine.mjs','loom.mjs','rays.json','base/LICENSE','base/world.mjs','base/three.core.min.js',
    ...['open','shelter','sound'].flatMap(n=>[n+'/test.mjs',n+'/ideal.mjs'])].map(n=>fixtures+n)
]
for (const name of instrumentFiles) if (!files.includes(name)) files.push(name)
try {
  if(!bundle) mkdirSync(dest,{recursive:true})
  for (const name of files) {
    mkdirSync(dirname(join(stage,name)),{recursive:true})
    copyFileSync(join(root,name),join(stage,name))
  }
  for (const [name,source] of Object.entries(entries)) {
    copyFileSync(join(here,source),join(stage,name))
  }
  const expected=[...files,...Object.keys(entries)].sort()
  checkRelease(stage,expected)
  const meta=JSON.parse(readFileSync(join(stage,'package.json'),'utf8'))
  if (bundle) {
    const core=JSON.parse(readFileSync(join(root,'control/package.json'),'utf8'))
    if (core.version!==meta.version) throw Error('Core and bundled runtime must match.')
    mkdirSync(dest)
    try { cpSync(stage,dest,{recursive:true}) }
    catch (error) { rmSync(dest,{recursive:true,force:true}); throw error }
  } else {
    const [info]=JSON.parse(execFileSync('npm',['pack','--offline','--ignore-scripts','--json','--pack-destination',dest],
      {cwd:stage,encoding:'utf8'}))
    if (info.name!==meta.name || info.version!==meta.version ||
        JSON.stringify(info.files.map(f=>f.path).sort())!==JSON.stringify(expected))
      throw Error('Unexpected package contents')
    console.log(JSON.stringify({archive:join(dest,info.filename),version:info.version,
      bytes:info.size,files:info.entryCount,integrity:info.integrity}))
  }
} finally {
  rmSync(stage,{recursive:true,force:true})
}
