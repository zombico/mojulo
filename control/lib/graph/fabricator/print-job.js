import { fabricationPlan } from './plan.js';

// The legacy flat JSON request is shorthand for one explicit fabricator need.
// Mixed plans are exported one tooling job at a time to keep other needs visible.
export function latchPlan(input) {
  if (input?.units !== 'mm') throw Error('Expected explicit mm');
  const spec = input.needs === undefined ? {host:'printed',needs:[
    {...input,id:input.id ?? 'latch',function:'catch',tags:[...new Set([...(input.tags ?? []),'quarter-turn','print-only'])]}
  ]} : input;
  const plan = fabricationPlan(spec);
  if (plan.needs.length !== 1 || plan.tooling?.length !== 1 || plan.tooling[0].strategy !== 'quarter-turn')
    throw Error('Expected one printable quarter-turn catch. Export each tooling request separately.');
  const job = plan.tooling[0];
  return {plan,job};
}

export function componentGraph(plan,job) {
  const parts=[],instances=[];
  for (const {id,part,quantity} of job.components) {
    parts.push({id,inventory:part,source:id+'.stl'});
    for(let i=1;i<=quantity;i++)instances.push({part:id,id:quantity===1?id:id+'-'+i});
  }
  return {version:1,units:'mm',parts,instances,fabrication:{version:plan.version,job}};
}
