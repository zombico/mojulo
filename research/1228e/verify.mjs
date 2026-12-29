// Run the original focused checks by default. Broader checks are opt-in.
import {execFile,execFileSync} from 'node:child_process'
import {promisify,parseArgs} from 'node:util'
import {existsSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {availableParallelism,tmpdir} from 'node:os'
import {join,dirname} from 'node:path'
import assert from 'node:assert/strict'
import {catalog,select,blockedBy,outstanding} from './checks.mjs'

const root=fileURLToPath(new URL('../../',import.meta.url))
const exec=promisify(execFile)
const flag={type:'boolean'},value={type:'string'}
const {values:args}=parseArgs({options:{full:flag,changed:flag,since:value,plan:flag,chromium:flag,report:value}})
if(args.since==='')throw Error('Supply a Git revision')
if(args.report!==undefined&&(!args.report||existsSync(args.report)))throw Error('Choose a new report file')
const git=(...cmd)=>execFileSync('git',cmd,{cwd:root,encoding:'utf8',stdio:['ignore','pipe','pipe']})
function source(){
  try{
    return {tree:git('rev-parse','HEAD^{tree}').trim(),dirty:!!git('status','--porcelain','-z')}
  }catch{return {tree:null,dirty:null}}
}
const start=source()
const since=args.since===undefined?null:git('rev-parse','--verify','--end-of-options',args.since+'^{commit}').trim()
function changes(){
  const base=since?git('merge-base',since,'HEAD').trim():'HEAD'
  return [...new Set([git('diff','--no-renames','--name-only','-z',base,'--'),
    git('ls-files','--others','--exclude-standard','-z')].flatMap(s=>s.split('\0')).filter(Boolean))].sort()
}
const files=args.changed||since?changes():undefined
const selected=select({files,full:args.full,chromium:args.chromium})
const rows=catalog.map(c=>({...c,status:selected.includes(c)?'planned':'not selected'}))
const cwd=mkdtempSync(join(tmpdir(),'engineering-'))
const json=name=>JSON.parse(readFileSync(join(cwd,name+'.json'),'utf8'))
const status=new Map()

async function run(row){
  const path=join(root,row.path),python=path.endsWith('.py')
  const binary=python?process.env.PYTHON||'python3':process.execPath
  const argv=python?['-E','-B',path]:row.id==='harbour'?['--experimental-vm-modules',path]:[path]
  let dir=cwd
  if(row.id==='controls')argv.push(root,join(root,'research/1228d1/groundfall'))
  if(['adapt','permission'].includes(row.id))dir=dirname(path)
  if(row.id==='control'){
    dir=join(root,'control')
    const paths=files.filter(p=>p.startsWith('control/')).map(p=>p.slice(8))
    if(paths.some(p=>p.includes(',')))throw Error('Comma in product path. Run control/scripts/test-changed.mjs directly.')
    argv.push('--files',paths.join(','))
  }else if(!['engineering','export','games','browser'].includes(row.group))dir=root
  const {stdout,stderr}=await exec(binary,argv,{cwd:dir,maxBuffer:16*1024*1024,env:{...process.env,MOJULO_NODE:process.execPath}})
  if(row.id==='controls'){
    const report=JSON.parse(stdout)
    assert.equal(report.motion.pairs,24)
    assert.deepEqual(report.motion.passingLateralMm,[0,97.03])
  }else console.log(stdout.trim())
  if(stderr)console.error(stderr.trim())
  if(row.id==='control'&&/no test reaches the change|prose only: no tests/.test(stdout))return 'no tests selected'
  if(row.evidence==='software')row.observations=stdout.trim().split('\n')
  if(row.id==='calibrate'){
    row.hull=json('calibration').all.filter(t=>t.x===1&&[28,29].includes(t.delay)).map(t=>t.hull)
    assert.deepEqual(row.hull,[100,47])
  }
  if(row.id==='clock'){
    const {summary,outcomes}=json('clock')
    row.divergentOffsets=summary
    row.schedules=outcomes.length
  }
  return 'passed'
}
async function series(list){
  for(const row of list){
    const missing=blockedBy(row,status)
    if(missing.length){
      row.status='blocked'
      row.blockedBy=missing
    }else{
      console.log('Running',row.id)
      try{row.status=await run(row)}
      catch(error){
        console.error(row.path,error.stderr||error.message)
        row.status='failed'
        row.error=String(error.code||error.signal||'check failed')
      }
    }
    status.set(row.id,row.status)
    console.log(row.status,row.id)
  }
}
try{
  const active=rows.filter(r=>r.status==='planned')
  if(args.plan)for(const row of active)console.log(row.evidence,row.path)
  else{
    // Group the expensive isolated players separately. Keep shared fixtures in order.
    const queues=new Map(['standalone','engineering','runtime','render','studio'].map(k=>[k,[]]))
    for(const row of active){
      const lane=row.id==='world/browser/standalone'?'standalone':
        ['engineering','games','export','browser'].includes(row.group)?'engineering':
        ['studio','product','package'].includes(row.group)?'studio':
        row.group==='renderer'||row.id==='world/viewport'?'render':'runtime'
      queues.get(lane).push(row)
    }
    const pending=[...queues.values()].filter(list=>list.length)
    async function worker(){while(pending.length)await series(pending.shift())}
    await Promise.all(Array.from({length:Math.min(availableParallelism(),pending.length)},worker))
  }
  const counts={}
  for(const row of rows)counts[row.status]=(counts[row.status]||0)+1
  const changedDuringRun=JSON.stringify(source())!==JSON.stringify(start)
  const result=counts.failed||counts.blocked||changedDuringRun?'failed':args.plan?'plan':counts.passed?'passed':'no checks'
  const report={format:'mojulo.verification/1',source:start,changedDuringRun,node:process.version,platform:process.platform,
    scope:args.full?'full':files?'changed':'focused',since,changedFiles:files?.length,chromium:!!args.chromium,
    result,counts,checks:rows,outstanding}
  if(args.report)writeFileSync(args.report,JSON.stringify(report,null,2)+'\n',{flag:'wx'})
  console.log('1228e',result,counts)
  if(changedDuringRun)console.error('Source status changed during verification')
  if(result==='failed')process.exitCode=1
}finally{
  rmSync(cwd,{recursive:true,force:true})
}
