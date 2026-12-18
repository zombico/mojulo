import { DRONE_ODM } from '../craft-shelf/drone-odm.js';
import { studyProduct } from './product.js';

function shelf(id, strategy, powerRole) {
  const { label, dims, mass, mount } = DRONE_ODM[id];
  return { id, label, strategy, powerRole, basis: 'DRONE_ODM concept', mount,
    sizeMm: Object.fromEntries(Object.entries(dims).map(([k,v]) => [k, v * 1000])),
    // The shelf shell already depicts electronics and a battery cover.
    // Its aggregate 420 g is not an independently weighed empty casing.
    massG: id === 'frame-shell-camera' ? null : mass * 1000 };
}

export function d4Pro() {
  const parts = [
    shelf('frame-shell-camera','make'), shelf('arm-fold-camera-front','make'),
    shelf('arm-fold-camera-rear','make'), shelf('motor-1806','buy'),
    shelf('rotor-2-9in-cw','buy'), shelf('rotor-2-9in-ccw','buy'),
    shelf('gimbal-3axis-camera','buy','load'),
    ...[['pack','source'],['controller','load'],['esc','load'],['harness'],['regulator']].map(
      ([id,powerRole]) => ({ id, strategy:'buy', powerRole, basis:'unselected placeholder' })),
  ];
  const instances = [{id:'body',part:'frame-shell-camera'},
    ...['pack','controller','harness','regulator'].map(id => ({id,part:id,parent:'body'})),
    {id:'camera',part:'gimbal-3axis-camera',parent:'body'}];
  const branches = [], drives = [];
  for (const [i,corner] of ['front-left','front-right','rear-right','rear-left'].entries()) {
    const drive = 'esc-' + corner, motor = 'motor-' + corner;
    instances.push({id:corner,part:'arm-fold-camera-'+corner.split('-')[0],parent:'body'},
      {id:drive,part:'esc',parent:corner}, {id:motor,part:'motor-1806',parent:corner,drivenBy:drive},
      {id:'blade-'+corner,part:i%2 ? 'rotor-2-9in-ccw' : 'rotor-2-9in-cw',parent:motor});
    drives.push(drive);
    // Boundary at ESC output. Do not add the motor as a second DC load.
    branches.push({id:drive,loopOhm:.02,efficiency:.94,minV:11,maxV:17,maxA:10});
  }
  branches.push({id:'controller',via:'regulator',loopOhm:.06,efficiency:.9,minV:12,maxV:17,maxA:2},
    {id:'camera',loopOhm:.12,efficiency:.88,minV:13.5,maxV:17,maxA:2});
  const power = { basis:'Synthetic bench inputs only', source:{id:'pack',openV:15,internalOhm:.08,maxA:24}, branches };
  const stages = [['idle',60,0],['steady',120,35],['peak',2,68]].map(([name,seconds,watts]) =>
    ({name,seconds,outputW:{controller:5,camera:10,...Object.fromEntries(drives.map(id=>[id,watts]))}}));
  return { product:{id:'D4 Pro',version:1,units:'mm',parts,instances,power}, stages };
}

export function runD4() {
  const {product,stages} = d4Pro();
  return { notice:'Concept simulation only. All electrical inputs are assumptions. Independent component and bench validation required.',
    product, stages, report:studyProduct(product,stages) };
}
