import { makeWorldTaiji, readWorldTaiji } from '../../../lib/graph/effects/world-taiji.js';
import { packCompiledTaiji } from '../../../lib/graph/effects/taiji-webgpu.js';

export const sizes = [1,2,4,8,16,32,64,128].map(n=>1024*n);
export const names = ['Straight','One fork','Two forks'];
export const paths = ['CPU + upload','GPU × 8','GPU × 1','CPU + draw','GPU + draw'];

export function scenario(count, depth) {
  if (!sizes.includes(count) || !names[depth]) throw Error('Invalid scaling scenario');
  const n = count / 8;
  // Keep the same total route length, radial profile and initial phase at every depth.
  function branch(level, sign) {
    const node = {axis:[sign * .48,0,1],height:6/(depth+1),chirality:sign<0?'left':'right'};
    if (level < depth) node.branches = [-1,1].map(s=>branch(level+1,s));
    return node;
  }
  return packCompiledTaiji(Array.from({length:8},(_,i)=>{
    const [field] = readWorldTaiji([{ ...branch(0,0), id:'current'+i, seed:234+i,
      at:[(i-3.5)*2.8,0,0],radius:.61, turns:.41, shear:.74, lift:1.4 }]);
    // Stress only the compiler. World recipe budgets stay in readWorldTaiji.
    field.dust = n;
    return {field, compiled:makeWorldTaiji(field)};
  }));
}

// Only report a sustained advantage when at least two consecutive sizes
// through the last tested size clear a 10 percent time saving.
export function crossover(rows, cpu, gpu) {
  let first = rows.length;
  while (first && rows[first-1].valid && rows[first-1].ms[gpu] <= .9*rows[first-1].ms[cpu]) first--;
  return rows.length-first >= 2 ? rows[first].count : null;
}
