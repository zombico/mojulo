// Standalone CPU control, intentionally ineligible for hardware conclusions.
import {readFileSync} from 'node:fs'
import {cpus} from 'node:os'
import {createMaterials} from './frame.mjs'
import {runCrossover} from './crossover.mjs'
const field=readFileSync(process.argv[2])
const report=await runCrossover({backend:'cpu',materials:createMaterials(field),
  progress:({bays,phase,pair})=>console.error(bays,phase,pair??'')})
report.environment={runtime:process.version,platform:process.platform,processor:cpus()[0].model}
console.log(JSON.stringify(report,null,2))
