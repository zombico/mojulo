import {solveBus} from '../../../../../lib/graph/product/electrical.js'
export function rail(current,sensorW=0){
  return solveBus({openV:24,internalOhm:.02,maxA:4.2},[
    {id:'compute',outputW:40,loopOhm:.06,minV:19,maxV:54,maxA:4.2},
    {id:'fans',outputW:2.16,loopOhm:.15,minV:22,maxV:26.4,maxA:1},
    ...(sensorW?[{id:'sensing',outputW:sensorW,loopOhm:.1,minV:21.6,maxV:26.4,maxA:.5}]:[]),
    ...['L','R'].map(id=>({id,outputW:24*current,loopOhm:.08,minV:21.6,maxV:26.4,maxA:1.2}))
  ])
}
export const rated=rail(.4),peak=rail(1)
