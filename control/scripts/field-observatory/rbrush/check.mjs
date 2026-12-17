import assert from 'node:assert/strict';
import {FORM_LOADS,formBrush,brushSolid} from '../../../lib/graph/effects/rbrush-form.js';
import {latheField} from '../../../lib/graph/polygonizer/field-terms.js';
const base=latheField({axisFrom:[0,0,0],axisTo:[0,0,2],profile:[{t:0,radius:1},{t:1,radius:1}]});
assert.equal(brushSolid(base,{pressure:0}),base);
for (const invalid of [{pressure:-1},{turns:NaN},{load:'invalid'},{hand:0},{variation:2}])
  assert.throws(()=>formBrush(invalid));
for(const load of Object.keys(FORM_LOADS)){
  const a=formBrush({load}), b=formBrush({load,hand:-1}), c=formBrush({load,seed:28});
  const copy=formBrush({load}), solid=brushSolid(base,{load}), mirrored=brushSolid(base,{load,hand:-1});
  let changes=0;
  for(let j=0;j<=64;j++)for(let i=0;i<128;i++){
    const x=Math.cos(i/64*Math.PI),y=Math.sin(i/64*Math.PI),t=j/64;
    const d=a(x,y,t);
    assert.ok(Math.abs(d)<=.12 && (j%64!==0 || d===0));
    assert.equal(d,copy(x,y,t));assert.equal(d,b(x,-y,t));
    assert.equal(solid.d({x,y,z:t*2}),mirrored.d({x,y:-y,z:t*2}));
    if(Math.abs(d-c(x,y,t))>.0001)changes++;
    assert.ok(Math.abs(solid.d({x:x*(1+d),y:y*(1+d),z:t*2}))<1e-10);
  }
  assert.ok(changes>7000);
  console.log(load,'pass',changes);
}
