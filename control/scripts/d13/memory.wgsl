@group(0) @binding(29) var<storage,read> stateD:array<u32>;
fn heldD(uv:vec2f)->vec2f{
 let slot=u32(uv.x);
 if(slot==0u){return vec2f(0.);}
 let j=4u+(slot-1u)*3u;
 let w=stateD[j+1u];let h=stateD[j+2u];
 let x=min(w-1u,u32(max(0.,(fract(uv.x)-.125)*2.)*f32(w)));
 let y=min(h-1u,u32(max(0.,uv.y)*f32(h)));
 let i=stateD[0]+stateD[j]+x+w*y;
 let b=stateD[256u+i/4u]>>((i%4u)*8u);
 return vec2f(f32(b&3u),f32((b>>2u)&1u));
}
