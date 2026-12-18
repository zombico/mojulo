import { readStlTriangles } from '../scene/scad-gate.js';
import { facesToStl } from '../scene/scene-stl.js';

// STL carries no units. The caller must explicitly select mm in the plan.
export function readMaster(wasm, bytes) {
  const triangles = readStlTriangles(bytes);
  if (!triangles?.length) throw Error('No STL triangles');
  const xyz = new Float32Array(triangles.length * 9);
  let i = 0;
  for (const triangle of triangles) for (const point of triangle) {
    xyz.set(point, i);
    i += 3;
  }
  if (!xyz.every(Number.isFinite)) throw Error('Non-finite STL coordinate');
  const mesh = new wasm.Mesh({ numProp:3, vertProperties:xyz, triVerts:Uint32Array.from({length:xyz.length/3}, (_,j)=>j) });
  mesh.merge();
  const solid = new wasm.Manifold(mesh);
  if (solid.status() !== 'NoError' || !(solid.volume() > 0)) throw Error('Expected an outward closed STL');
  const pieces = solid.decompose();
  pieces.forEach(piece => piece.delete());
  if (pieces.length !== 1) throw Error('Supply one connected master per part');
  return solid;
}

export function solidFaces(body) {
  const {vertProperties:v,triVerts:t,numProp:n}=body.getMesh();
  const faces=[];
  for(let i=0;i<t.length;i+=3){
    const corners=[0,1,2,2].map(j=>Array.from(v.slice(n*t[i+j],n*t[i+j]+3)));
    faces.push({corners,fill:'#cccccc'});
  }
  return faces;
}

export function toolingStl(body) {
  return facesToStl({faces:solidFaces(body)},{scale:1,generator:'Mojulo simulation only. Untested. Independent testing required.'}).bytes;
}
