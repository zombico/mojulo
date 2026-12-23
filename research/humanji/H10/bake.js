import {articulate,LIMITS} from './vendor/graph/polygonizer/figure-vajra.js'
import {CANONICAL_MUSCULATURE} from './vendor/graph/polygonizer/figure-musculature.js'
import fs from 'node:fs'
let scale=1.65/.93
const rig=[0,.17,.34].map(sagittal=>Object.fromEntries(Object.entries(articulate({spine:{sagittal}})).map(([k,v])=>[k,[v.x*scale,v.y*scale,v.z*scale-.04]])))
fs.writeFileSync('rig.json',JSON.stringify({rig,upperRatio:CANONICAL_MUSCULATURE.ratios.upperArm,limit:LIMITS.elbow}))
