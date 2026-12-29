// Focused Prime World suite. Run from any directory. Keep the wider
// research replays and the control dependency tier explicit.
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {worldSuites} from './suites.mjs'
const root=fileURLToPath(new URL('../',import.meta.url))
const suites=worldSuites({control:process.argv.includes('--control'),pcb:process.argv.includes('--pcb')})
for(const suite of suites){
  const args=['world/audit','world/game-audit'].includes(suite)&&process.argv.includes('--history')?['--history']:[]
  console.log('Running',suite)
  execFileSync(process.execPath,[suite+'.mjs',...args],{cwd:root,stdio:'inherit'})
}
console.log('PASS',suites.length,'Prime World checks')
