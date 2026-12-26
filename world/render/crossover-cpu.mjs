// Standalone CPU control, intentionally ineligible for hardware conclusions.
import {readFileSync} from 'node:fs'
import {cpus} from 'node:os'
import {createMaterials} from './frame.mjs'
import {runCrossover} from './crossover.mjs'
const field=readFileSync(process.argv[2])
const report=await runCrossover({backend:'cpu',reuse:process.argv[5]==='reuse',workload:process.argv[3],gas:Number(process.argv[4]??512),materials:createMaterials(field),
  progress:({level,phase,pair})=>console.error(level,phase,pair??'')})
report.environment={runtime:process.version,platform:process.platform,processor:cpus()[0].model}
console.log(JSON.stringify(report,null,2))
