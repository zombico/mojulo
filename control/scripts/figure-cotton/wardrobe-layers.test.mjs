import assert from 'node:assert/strict';
import test from 'node:test';
import { wardrobeLayer, differences, restore, printUV } from './wardrobe-layers.js';

test('signed and unsigned 16-bit streams wrap without losing values', () => {
  for (const Type of [Int16Array, Uint16Array]) for (const stride of [1,3,4]) {
    const a = Type.from([65535,0,32767,-32768,65534,32768,0,1,-1]);
    assert.deepEqual(restore(differences(a.slice(),stride),stride),a);
  }
});

test('use visible fabric, preserving trim and separating painted suit openings', () => {
  const recipe={parts:{outer_body:{garment:true,group:'Outer'},skirt_pelvis:{garment:true,group:'Top'},torso:{}}};
  const mesh={faces:[[0],[0],[0],[0],[1],[2]], groups:['Outer','Top','Bottom','Trim','Top','Top'],
    provenance:[{part:'outer_body'},{part:'skirt_pelvis'},{part:'torso'}]};
  assert.deepEqual(mesh.faces.map((_,i)=>wardrobeLayer(mesh,recipe,i)),['outer','top','bottom','body','top','body']);
});

test('left and right print panels have mirrored horizontal grain and equal height', () => {
  const rig={joints:{hipR:{at:[.09,0,.9]},shoulderR:{at:[.18,0,1.4]}}};
  for(const panel of [0,1,2]) {
    const [u,v]=printUV([.14,.03,1.15],rig,panel);
    assert.ok(Number.isFinite(u) && Number.isFinite(v));
    assert.deepEqual(printUV([-.14,.03,1.15],rig,panel),[-u,v]);
  }
});

test('sleeve and torso share print coordinates at the shoulder seam', () => {
  const rig={joints:{hipR:{at:[.09,0,.9]},shoulderR:{at:[.18,0,1.4]}}};
  for(const x of [-.16,.16]) {
    const p=[x,.08,1.39];
    assert.deepEqual(printUV(p,rig,0),printUV(p,rig,1));
  }
});
