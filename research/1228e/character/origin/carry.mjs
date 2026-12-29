// Minimal event-by-event use. This module uses no viewer, DOM, cast, costumes or job names.
import {history03,settle03} from './memory.mjs'
import {tidePose} from './littoral.mjs'
const channels=['watch','range','pitch','down','forward','yieldMm','bend','roll','swing','shoulders','brow','narrow','jaw','smile','smileL','twist','air']
export function afterCrossing(record,measurement){
 const sample=Object.fromEntries(channels.map(k=>[k,measurement[k]]))
 return history03([0],[sample],record)
}
export function atRest(record,t){
 return settle03(record,t,1)
}
export function onShell(record,t,pairs){
 if(![2,3,4,5].includes(pairs))throw Error('Use two through five pairs')
 return tidePose(record,t,1,pairs)
}
