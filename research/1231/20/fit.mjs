// Operator-only diagnostic after an export, separate from the scored public tools.
import {readFileSync} from 'node:fs'
import {reviewStage} from '../../../world/stage-review.mjs'
const x=reviewStage(JSON.parse(readFileSync(process.argv[2])))
console.log(JSON.stringify({status:x.status,reason:x.reason,findings:x.findings,
  objects:x.objects?.map(({id,kind,finish,wallMm,ceilingMm,sample})=>({id,kind,finish,wallMm,ceilingMm,sample:sample.status}))},null,2))
