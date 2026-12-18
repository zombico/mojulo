// Small experiments using existing solvers. No shader or observation data is
// inferred from an image. Both controls and their units travel with the result.
import { solveClassical } from '../../science-worlds/classical/solve.js';
import { traceRay } from '../../science-worlds/relativistic/geodesic.js';
import { examples } from './examples.js';

export function bobProbe(mass) {
  const params = structuredClone(examples.find(e => e.card === 'science/classical').params);
  params.model.bodies[0].mass = mass;
  params.model.observe = [{quantity:'period',of:'bob',axis:[1,0,0]}];
  const run = solveClassical(params);
  return {params, massKg:mass, periodSeconds:run.observed['period:bob'].value,
    held:run.held, gates:run.gates.map(({id,ok}) => ({id,ok}))};
}

export function skyProbe(offsetDeg) {
  if (!Number.isFinite(offsetDeg) || offsetDeg < 0 || offsetDeg >= 90) throw Error('Expected an inward angle in [0,90)');
  const a = offsetDeg * Math.PI / 180;
  const straight = [-Math.cos(a), Math.sin(a), 0];
  const ray = traceRay([30,0,0],straight);
  const result = {offsetDeg,straight,fate:ray.fate};
  if (ray.fate !== 'escaped') return result;
  const dot = straight.reduce((sum,x,i) => sum+x*ray.dir[i],0);
  return {...result,escaped:ray.dir,separationDeg:Math.acos(Math.max(-1,Math.min(1,dot)))*180/Math.PI};
}
