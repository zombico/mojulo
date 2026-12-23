import fs from 'node:fs'
import {centreOfMass,SEGMENT_MASS} from './vendor/graph/versus/versus-balance.js'
import {groundfall} from './vendor/graph/versus/groundfall.js'
export const read=f=>fs.readFileSync(f,'utf8')
export const kernel='const {rig,limit,upperRatio}='+read('rig.json')+';\nconst SEGMENT_MASS='+JSON.stringify(SEGMENT_MASS)+';\n'+centreOfMass.toString()+'\nconst groundfall=(()=>{\n'+read('vendor/graph/versus/groundfall.js').replace('export function','function')+'\nreturn groundfall})();\n'+read('contact.js')+'\n'+read('solve.js')+'\n'+read('pcb.js')
