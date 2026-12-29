// Keep one list of Prime World checks. The E runner adds evidence and prerequisites.
import {worldSuites} from '../../world/suites.mjs'

const e='research/1228e/', b='research/1228b/'
const check=(id,group,path,claim,evidence='current',needs=[])=>({id,group,path,claim,evidence,needs})
const focused=[
  check('routing','engineering',e+'checks.test.mjs','Selection, failure isolation and evidence boundaries'),
  check('controls','engineering',e+'controls.mjs','Hydro, inference limits, preview and planted feet','mixed'),
  check('adapt','engineering',e+'adapt/check.mjs','Recount 18 saved encounters. No new participants.','archive'),
  check('permission','engineering',e+'adapt/guard-test.mjs','Scoped preview permission and reserve'),
  check('guidance','engineering','world/guidance.test.mjs','Route cost, body limits and stale permission'),
  check('view','engineering','world/render/view.test.mjs','Resident view and Ember Pass surface budget'),
  check('instruments','engineering','world/instruments.test.mjs','Instrument replay with saved robotics readings','mixed'),
  check('games','games',e+'games.test.mjs','Edition and Visit compatibility across releases'),
  check('crossing','engineering',e+'crossing/check.mjs','Matched observations on the same bridge'),
  check('survey','games',b+'verify.mjs','Terrain, mission and project revisions'),
  check('pilots','games',b+'check-handoff.mjs','Saved pilot commitments under current rules','mixed'),
  check('input','games',e+'survey/input.test.mjs','Event ordering, reset and late delivery'),
  check('calibrate','games',e+'survey/calibrate.mjs','Recreate heavy shell launch and one-step boundary'),
  check('clock','games',e+'survey/clock.mjs','456 schedules with the old model and the current input clock','current',['calibrate']),
  check('matrix','games',e+'survey/verify.py','24 stored render configurations, 72 trajectories and four continuations against fresh calibration','mixed',['calibrate','clock']),
  check('preservation','export','packages/world-runtime/preservation.test.mjs','Trace packed dependencies, public language and the offline player'),
  check('handoff','export','world/handoff.test.mjs','Public export, matched files, owner recovery and return'),
  check('harbour','export',e+'harbour/check.mjs','Build Harbour and run the offline script in a VM')
]
function prime(path){
  const id=path.replace(/\.test$/,'')
  const group=id.startsWith('packages/')?'package':id.startsWith('world/browser/')?'player':
    id.startsWith('world/render/')?'renderer':['world/agents','world/creator'].includes(id)?'studio':'runtime'
  const claim={
    'world/browser/standalone':'Standalone player in an isolated Node VM',
    'world/browser/test':'Browser runtime in Node',
    'packages/world-runtime/test':'Pack and install the runtime in isolation',
    'packages/world-runtime/cli':'Invoke the installed command',
    'world/agents':'MCP, discovery and Studio permissions',
    'world/creator':'Studio workflow and world editing'
  }[id]||id.split('/').at(-1).replaceAll('-',' ')
  return check(id,group,path+'.mjs',claim)
}
const browser=check('chromium','browser',e+'survey/browser.py','Offline Chromium, WebGL 2, scheduled input and a downloaded Visit','software',['calibrate'])
const harbourBrowser=check('harbour-browser','browser',e+'harbour/browser.mjs','Chromium, local subpath, autosave, offline download and native return','software')
const product=check('control','product','control/scripts/test-changed.mjs','Product tests selected by the control import graph')
export const catalog=[...focused,...worldSuites({control:true}).map(prime),product,browser,harbourBrowser]

// Route conservatively. Shared sources and unknown paths get the wider pass.
export function select({files,full=false,chromium=false}={}){
  const groups=new Set()
  let wide=full
  for(const path of files||[]){
    if(path.startsWith('control/'))groups.add('product')
    if(path.startsWith(b)||path.startsWith(e+'survey/')||path.startsWith('packages/visit/')){
      groups.add('games')
      groups.add('export')
    }else if(path.startsWith(e+'adapt/')||path.startsWith(e+'crossing/'))groups.add('engineering')
    else if(path.startsWith(e+'harbour/'))groups.add('export')
    else if(!path.startsWith('control/changelog/'))wide=true
  }
  const ids=new Set()
  if(wide||!files)for(const row of focused)ids.add(row.id)
  for(const row of catalog){
    if(groups.has(row.group)||(wide&&!['browser','product'].includes(row.group)))ids.add(row.id)
  }
  if(chromium){ids.add(browser.id);ids.add(harbourBrowser.id)}
  if(ids.size)ids.add('routing')
  for(const id of ids)for(const need of catalog.find(c=>c.id===id).needs)ids.add(need)
  return catalog.filter(row=>ids.has(row.id))
}

export function blockedBy(row,status){
  return row.needs.filter(id=>status.get(id)!=='passed')
}
export const outstanding=[
  ['device','Run on a physical GPU and measure frame pacing and real input latency.'],
  ['human','Check perceived response, touch controls and readability with a pilot.'],
  ['target','Launch the packaged desktop client and check a deployed web host.']
]
