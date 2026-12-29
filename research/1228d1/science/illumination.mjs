import {plume,atmosphere,seconds} from '../glassworks/medium.mjs'
import {investigate} from './investigate.mjs'

export const vault={
  revision:'vault/1',source:'glassworks/medium.mjs',frame:'central bay, east and west ducts',
  units:{time:'s',transmission:'fraction',waiting:'parcels',hall:'parcels',duct:'parcels',east:'parcels',west:'parcels'},
  assumptions:['4096 equal parcels, seed 1228, wind 0.12, opening time 3.5 s.',
    'Mean simulated transmission below the central pane. No photometric calibration.'],
  observe(input){
    const {time,mode}=input
    if(Object.keys(input).length!==2||!Number.isFinite(time)||time<0||time>seconds||![0,1,2,3].includes(mode))
      throw RangeError('Invalid time or shutter setting')
    const {transmission,waiting,hall,duct,east,west}=atmosphere(plume(mode),time)
    return {transmission,waiting,hall,duct,east,west}
  }
}
export const vaultPair=(time=4.5,mode=1)=>investigate(vault,{time,mode:0},{mode},
  'The opening may darken the receiver while smoke passes under the pane.')
