import assert from 'node:assert/strict';
import { stitchSleeves, visibleSleeves } from '@/lib/graph/polygonizer/sleeve-stitch.js';

// Check the final mesh before omitting the hidden faces of a fixed outfit.
export function fittedSleeves(mesh,recipe,expected=recipe.parts.outer_body ? 4 : 2) {
  const joined=stitchSleeves(mesh,recipe);
  assert.equal(joined.sleeveJoins?.length,expected);
  const edges=new Map();
  function visit(f,fn) {
    f.forEach((a,i)=>{
      const b=f[(i+1)%3];
      fn(Math.min(a,b)+'/'+Math.max(a,b),a<b?1:-1);
    });
  }
  const start=joined.faces.length-joined.sleeveJoins.reduce((s,x)=>s+x.count,0);
  for(const f of joined.faces.slice(start)) {
    assert.equal(new Set(f).size,3);
    visit(f,id=>edges.set(id,{count:0,winding:0}));
  }
  for(const f of joined.faces) visit(f,(id,w)=>{
    const edge=edges.get(id);
    if(edge){ edge.count++; edge.winding+=w; }
  });
  for(const [id,edge] of edges) {
    assert.equal(edge.count,2,'open or non-manifold sleeve edge '+id);
    assert.equal(edge.winding,0,'reversed sleeve edge '+id);
  }
  console.log('Checked',expected,'shoulders and',edges.size,'seam edges');
  return visibleSleeves(joined);
}
