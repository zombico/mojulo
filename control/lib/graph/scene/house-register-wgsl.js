import { celsFinishWGSL } from './cels-wgsl.js';
import { animeFinishWGSL } from './anime-wgsl.js';
// Post-lighting pass. RGB holds the display colour, alpha encodes pigment
// value (zero reserves emissive sources). Negative near marks orthographic depth.
export function packRegister(r, near, far, cut = 0) {
  return new Float32Array([
    ...(r.anime ?? [r.steps, r.key, r.width, +r.brush]),
    ...r.outline,
    r.line,
    ...r.ink,
    r.cels ? (r.jawInk ?? 0.22) : r.wash,
    near,
    far,
    cut,
    r.cels ? 3 : r.anime ? 2 : r.depiction ? 1 : 0,
  ]);
}
export const registerWGSL = `
struct Drawing { terms:vec4f, outline:vec4f, ink:vec4f, lens:vec4f }
@group(0) @binding(0) var paint:texture_2d<f32>;
@group(0) @binding(1) var zmap:texture_depth_2d;
@group(0) @binding(2) var<uniform> style:Drawing;
@vertex fn paper(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
 return vec4f(f32(i&1u)*4.-1.,f32(i>>1u)*4.-1.,0.,1.);
}
fn inside(p:vec2i)->vec2i{
 return clamp(p,vec2i(0),vec2i(textureDimensions(paint))-1);
}
fn colour(p:vec2i)->vec4f{return textureLoad(paint,inside(p),0);}
fn metres(p:vec2i)->f32{
 let z=textureLoad(zmap,inside(p),0);
 if(style.lens.x<0.){return mix(-style.lens.x,style.lens.y,z);}
 return style.lens.x/mix(1.,style.lens.x/style.lens.y,z);
}
fn value(c:vec3f)->f32{return dot(c,vec3f(.25,.65,.1));}
fn noise(q:vec2f)->f32{return fract(52.982*fract(dot(q,vec2f(.06711,.005837))));}
// Choose the most coherent of four neighbourhoods, preserving strong edges.
fn wash(p:vec2i,c:vec3f)->vec3f{
 var best=1.;
 var stroke=c;
 for(var k=0;k<4;k++){
   let d=vec2i(1-2*(k&1),1-2*(k>>1));
   var sum=vec3f(0);var square=0.;
   for(var y=0;y<3;y++){for(var x=0;x<3;x++){
     let col=colour(p+d*vec2i(x+y,y)).rgb;
     sum+=col;square+=value(col)*value(col);
   }}
   let avg=sum/9.;
   let score=square/9.-value(avg)*value(avg);
   if(score<best){best=score;stroke=avg;}
 }
 let q=vec2f(p);
 let tooth=noise(floor(vec2f(q.x*.17,q.y+.38*q.x)))-.5;
 let raw=mix(c,stroke,.79);
 let tone=value(raw);
 let warmth=smoothstep(.16,.69,tone);
 let pigment=mix(vec3f(.81,.87,1.07),vec3f(1.16,1.02,.81),warmth);
 return max(vec3f(0),raw* pigment*1.15 +vec3f(.055,.037,.021)*(1.-tone)+.042*tooth+.024*(noise(q)-.5));
}
fn bands(c:vec3f,base:f32)->vec3f{
 let lum=max(value(c),.001);
 let ratio=lum/max(.13,base);
 let count=max(1.,style.terms.x-1.);
 let t=clamp(ratio*.94+(.5-style.terms.y)*.65,0.,1.)*count;
 let level=(floor(t)+smoothstep(.46,.54,fract(t)))/count;
 let tone=base*(.36+.72*level)+max(0.,lum-base)*.82;
 let tint=mix(vec3f(.75,.85,1.2),vec3f(1.09,1.02,.94),level);
 let pigment=mix(vec3f(lum),c,1.20);
 return max(vec3f(0),pigment*mix(1.,tone/lum,.78)*tint+vec3f(.027,.018,.061)*(1.-level));
}
${animeFinishWGSL}
${celsFinishWGSL}
@fragment fn draw(@builtin(position) xy:vec4f)->@location(0) vec4f{
 let p=vec2i(xy.xy);
 let src=colour(p);
 if(xy.x<style.lens.z||src.a==0.){return vec4f(src.rgb,1.);}
 let z=metres(p);
 if(style.lens.w==3. && src.a>=238.5/255. && src.a<246.5/255.){return vec4f(celsFinish(p,src,z),1.);}
 if(style.lens.w>=2. && src.a>=246.5/255.){return vec4f(animeFinish(p,src,z),1.);}
 var c=src.rgb;
 if(style.terms.x>0.||style.lens.w>0.){
   // Average the pigment and its illumination together across a small
   // patch of the same surface. Exclude luminous geometry.
   let radiusD=select(1,2,style.lens.w>0.&&src.a>.22);
   var localPaint=src*3.;
   var weight=3.;
   for(var j=-radiusD;j<=radiusD;j++){for(var i=-radiusD;i<=radiusD;i++){
     let q=p+vec2i(i,j);
     let v=colour(q);
     let w=select(0.,1.-smoothstep(.018,.091,abs(metres(q)-z)),v.a>0.);
     localPaint+=v*w;
     weight+=w;
   }}
   if(style.lens.w>0.){
     c=mix(c,localPaint.rgb/weight,select(.28,.84,src.a>.22));
     if(src.a>.22){
       let brightness=value(c);
       let group=floor(brightness*8.+.5)/8.;
       c*=mix(1.,(group+.05)/(brightness+.05),.56);
     }
   }
   else{c=bands(localPaint.rgb/weight,localPaint.a/weight);}
 }
 if(style.lens.w==0.&&style.terms.w>0.){c=wash(p,c);}
 var edge=0.;var crease=0.;
 let radius=max(1,i32(round(style.terms.z)));
 for(var i=0;i<4;i++){
   let stepDir=array<vec2i,4>(vec2i(1,0),vec2i(0,1),vec2i(1,1),vec2i(1,-1))[i];
   let a=metres(p+stepDir*radius)-z;
   let b=metres(p-stepDir*radius)-z;
   edge=max(edge,smoothstep(.018,.052,max(a,b)/z));
   crease=max(crease,smoothstep(.004,.026,-(a+b)/z));
 }
 if(style.lens.w>0.){
  c=mix(c,style.ink.rgb,src.a*.34*crease);
  return vec4f(mix(c,style.outline.rgb,src.a*edge),1.);
 }
 c=mix(c,style.ink.rgb,crease*style.ink.w*.54);
 if(style.terms.z>0.){c=mix(c,style.outline.rgb,edge*(.33+.62*style.outline.w));}
 return vec4f(c,1.);
}
`;

// One instance per view. Render opaque display RGB and pigment value to
// target(), then resolve into the final canvas in the same command encoder.
export async function createRegisterPass(device, format) {
  const art = device.createShaderModule({ code: registerWGSL });
  for (const msg of (await art.getCompilationInfo()).messages)
    if (msg.type === 'error') throw Error(msg.lineNum + ' ' + msg.message);
  const styleBuffer = device.createBuffer({ size: 64, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const stylize = device.createRenderPipeline({
    layout: 'auto',
    vertex: { module: art, entryPoint: 'paper' },
    fragment: { module: art, entryPoint: 'draw', targets: [{ format }] },
  });
  let paint, bindings, previousDepth;
  return {
    target(depth, camera, register, cut = 0) {
      if (depth !== previousDepth) {
        paint?.destroy();
        paint = device.createTexture({
          size: [depth.width, depth.height],
          format,
          usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
        });
        bindings = device.createBindGroup({
          layout: stylize.getBindGroupLayout(0),
          entries: [paint.createView(), depth.createView(), { buffer: styleBuffer }].map((resource, binding) => ({
            binding,
            resource,
          })),
        });
        previousDepth = depth;
      }
      device.queue.writeBuffer(
        styleBuffer,
        0,
        packRegister(
          register,
          camera.isOrthographicCamera ? -camera.near : camera.near,
          camera.far,
          cut * depth.width,
        ),
      );
      return paint.createView();
    },
    resolve(enc, view) {
      const finish = enc.beginRenderPass({ colorAttachments: [{ view, loadOp: 'clear', storeOp: 'store' }] });
      finish.setPipeline(stylize);
      finish.setBindGroup(0, bindings);
      finish.draw(3);
      finish.end();
    },
    destroy() {
      paint?.destroy();
      styleBuffer.destroy();
    },
  };
}
