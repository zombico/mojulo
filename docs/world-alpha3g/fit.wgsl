// Each workgroup references one commission and its lane offset. A lane evaluates one south/middle/north triple.
@group(0) @binding(0) var<storage,read> data: array<u32>;
@group(0) @binding(1) var<storage,read_write> scores: array<f32>;
fn val(i:u32)->f32 { return bitcast<f32>(data[i]); }

@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) id:vec3u) {
  let block = (id.x/64u)*2u;
  let h = data[block];
  let lane = data[block+1u]+id.x%64u;
  if (lane >= data[h]) { return; }
  let q = lane/data[h+2u];
  let a = data[h+3u]+6u*(q/data[h+1u]);
  let b = data[h+4u]+6u*(q%data[h+1u]);
  let c = data[h+5u]+6u*(lane%data[h+2u]);
  let dest = data[h+6u]+lane;
  for (var k=3u; k<6u; k++) {
    if (countOneBits(data[a+k]|data[b+k]|data[c+k])>2u) {
      scores[dest] = -1.0;
      return;
    }
  }
  let area = val(a)+val(b)+val(c)-val(h+7u);
  let x = val(a+1u);
  let y = val(b+1u);
  let z = val(c+1u);
  let hem = max(x,max(y,z))-min(x,min(y,z))-0.55;
  let margin = max(area,hem);
  if (abs(margin)<=0.00001) {
    scores[dest] = -2.0;
  } else if (margin>0.0) {
    scores[dest] = -1.0;
  } else {
    scores[dest] = val(a+2u)+val(b+2u)+val(c+2u);
  }
}
