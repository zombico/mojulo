import {readFileSync} from 'node:fs'
import {cpus} from 'node:os'
import {createMaterials} from './frame.mjs'
import {runAdaptive} from './crossover.mjs'
const materials=createMaterials(readFileSync(process.argv[2]))
const result=await runAdaptive({backend:'cpu',compact:process.argv[4]==='sparse',fusion:process.argv[4]==='fused',materials,taps:Number(process.argv[3]??64),
  progress:({pair,pairs})=>console.error(pair,'/',pairs)})
result.environment={runtime:process.version,platform:process.platform,processor:cpus()[0].model}
console.log(JSON.stringify(result,null,2))
