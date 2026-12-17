import assert from 'node:assert/strict';
import { clothChart } from '@/lib/graph/epidermis/cloth-relief.js';
import { correctiveRest } from '@/lib/graph/polygonizer/body-relational-correctives.js';
import { validateRig, bindLayered, rigNodesAt, boneFrames, skinLayered } from '@/lib/graph/polygonizer/station-loft-rig.js';

// Inspect the final triangles, since the loft audit runs before the garment cut.
export function checkScoop(mesh, recipe, language) {
  assert.ok(mesh.tankPins?.length);
  assert.ok(!recipe.parts.topRib_neck);
  const chart = clothChart(mesh, recipe, { language });
  const edges = new Map(), points = new Set();
  mesh.faces.forEach((tri, fi) => {
    if (mesh.provenance[tri[0]].part !== 'top_body') return;
    assert.ok(chart.faceOf(fi)?.uv?.flat().every(Number.isFinite), 'missing cloth chart');
    tri.forEach((a, k) => {
      points.add(a);
      const b = tri[(k+1)%3];
      const key = [Math.min(a,b), Math.max(a,b)].join('/');
      edges.set(key, (edges.get(key) ?? 0) + 1);
    });
  });
  const rim = new Map();
  for (const [key, count] of edges) {
    if (count === 2) continue;
    assert.equal(count, 1);
    const [a,b] = key.split('/').map(Number);
    rim.set(a, [...(rim.get(a) ?? []), b]);
    rim.set(b, [...(rim.get(b) ?? []), a]);
  }
  let loops = 0;
  while (rim.size) {
    loops++;
    const queue = [rim.keys().next().value];
    while (queue.length) {
      const i = queue.pop();
      if (!rim.has(i)) continue;
      assert.equal(rim.get(i).length, 2, 'branched rim');
      queue.push(...rim.get(i));
      rim.delete(i);
    }
  }
  assert.equal(loops, 4, 'neck, hem and two armholes');
  const rig = validateRig(recipe.rig), skin = bindLayered(mesh, recipe, rig);
  for (const i of points) assert.ok(Math.abs(skin.weights[i].reduce((a,b)=>a+b,0)-1) < 1e-6);
  for (const [raise, hinge] of [[0,0],[65,0],[135,0],[20,28]]) {
    const { nodes } = rigNodesAt(rig, { shR:{yaw:-raise}, shL:{yaw:raise}, hinge, twist:.6*hinge });
    const rest = correctiveRest(mesh, recipe, nodes);
    const posed = skinLayered({...mesh, vertices:rest}, skin, boneFrames(rig,rig.joints,nodes));
    for (const i of points) assert.ok(posed[i].every(Number.isFinite));
  }
  console.log('Scoop fit checked', points.size, 'vertices, four rims and four poses');
}
