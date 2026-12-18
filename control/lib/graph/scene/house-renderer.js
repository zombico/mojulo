import { vexarRegister } from './vexar-recipe.js';
import { packPortrait } from './portrait-settings.js';
import { celsWGSL } from './cels-wgsl.js';
import { portraitWGSL } from './anime-portrait-wgsl.js';
import { worldToSand } from '../polygonizer/house-light.js';
import { animeWGSL } from './anime-wgsl.js';
import { depictionWGSL } from './depiction-wgsl.js';
import { packDepiction } from './depiction.js';
import { worldWGSL, packWorld } from './house-world-wgsl.js';

import { createRegisterPass } from './house-register-wgsl.js';
import { eventWGSL } from './event-light-wgsl.js';
import { packEventLights } from './event-light.js';
import { FX_LIGHT } from './effect-light.js';
import { liveRoomGrid } from './room-grid.js';
import { fieldWGSL, fieldResponse } from './house-field.js';

import { houseWGSL, packHouseFrame } from './house-webgpu.js';
import { plankWGSL } from '../finishes/vexar-plank.js';

export function houseShader(vistaWGSL, offset) {
  if (offset.length !== 3 || !offset.every(Number.isFinite)) throw Error('Invalid Sand origin');
  return (
    houseWGSL +
    fieldWGSL +
    worldWGSL +
    depictionWGSL +
    animeWGSL +
    portraitWGSL +
    celsWGSL +
    vistaWGSL +
    fieldResponse('mix(sky*.52,worldSky(r),horizon)') +
    eventWGSL +
    plankWGSL +
    `
struct Sample { p:vec4f, n:vec4f, pigment:vec4f, uv:vec4f }
struct Joint {x:vec4f,y:vec4f,z:vec4f}
@group(0) @binding(1) var<storage,read> points:array<Sample>;
@group(0) @binding(2) var<storage,read> joints:array<Joint>;
@group(0) @binding(3) var depth:texture_depth_2d;
@group(0) @binding(4) var comparison:sampler_comparison;
struct Vertex {
 @builtin(position) pos:vec4f,
 @location(0) p:vec3f,
 @location(1) n:vec3f,
 @location(2) pigment:vec4f,
 @location(3) uv:vec4f,
 @location(4) mark:vec3f,
 @location(5) rest:vec3f,
 @location(6) @interpolate(flat) role:i32,
}
fn transform(j:Joint,p:vec4f)->vec3f{return vec3f(dot(j.x,p),dot(j.y,p),dot(j.z,p));}
fn build(i:u32,id:u32,shadow:bool)->Vertex{
 var s=points[select(id,i,id==0u)];
 let mark=s.p.xyz;let rest=s.n.xyz;
 if(id!=0u){
   let j=joints[u32(s.p.w)];
   let n=normalize(transform(j,vec4f(s.n.xyz,0.)));
   let t=normalize(cross(n,select(vec3f(0,1,0),vec3f(1,0,0),abs(n.y)>.95)));
   let q=vec2f(f32(i&1u),f32(i>>1u))*2.-1.;
   let centre=transform(j,vec4f(s.p.xyz,1.))+vec3f(${offset.join(',')});
   s.p=vec4f(centre+.011*(q.x*t+q.y*cross(n,t)),1.);
   s.n=vec4f(n,0.);s.uv.w=-1.;
 }
 var clip=u.camera*vec4f(s.p.xyz,1.);
 // Match the cast to the focus plane. Keep perspective depth for occlusion.
 if(s.uv.w<0. && u.source.w>0.){
    clip=vec4f(clip.xy*(clip.w/u.source.w),clip.zw);
 }
 let screen=vec4f(clip.xy,.5*(clip.z+clip.w),clip.w);
 return Vertex(select(screen,fromLight(s.p.xyz),shadow),s.p.xyz,s.n.xyz,s.pigment,s.uv,mark,rest,select(i32(s.n.w),0,id!=0u));
}
@vertex fn camera(@builtin(vertex_index)i:u32,@builtin(instance_index)id:u32)->Vertex{return build(i,id,false);}
@vertex fn shadow(@builtin(vertex_index)i:u32,@builtin(instance_index)id:u32)->@builtin(position) vec4f{return build(i,id,true).pos;}
@fragment fn shade(v:Vertex)->@location(0) vec4f{
 let eye=normalize(u.eye.xyz-v.p);
 var n=normalize(v.n);
 if(dot(n,eye)<0.){n=-n;}
 let pixel=max(length(dpdx(v.p)),length(dpdy(v.p)));
 let enhanced=v.pos.x>=field.settings.x;
 var base=v.pigment.rgb;
 var rough=v.uv.z;
 let st=v.uv.xy*vec2f(5,-4);
 let wood=widePlank(st,fwidth(st),10709314.,14066537.);
 let a=cross(dpdy(v.p),n);
 let b=cross(n,dpdx(v.p));
 let det=dot(dpdx(v.p),a);
 let perturb=dpdx(wood.w)*a+dpdy(wood.w)*b;
 if(v.uv.w>.5 && v.uv.w<1.5){
   base=clamp(base*wood.rgb/vec3f(.33,.16,.065),vec3f(0),vec3f(1));
   n=normalize(max(1e-10,abs(det))*n-sign(det)*perturb);
   rough=clamp(.44+(.0075-wood.w)*80.,.35,.8);
 }
 if(enhanced && v.uv.w>1.5 && v.uv.w<3.5){
   let wear=field.settings.y;
   if(v.uv.w<2.5){
     let stone=sandstone(v.p.xzy,pixel);
     let damp=(1.-smoothstep(.0,.45,v.p.y))*(.35+.65*stone.y);
     base*=mix(vec3f(1.),vec3f(1.08,.98,.85)*max(.22,stone.x)*(1.-.55*damp),wear);
     rough=clamp(rough+wear*(.25*stone.y-.42*damp),.28,.98);
     n=normalize(n+wear*vec3f(stone.y-.5,stone.z*35.,.5-stone.y)*.18);
   }else{
     let pile=fibreNoise(v.p*72.);
     let grain=(fibreNoise(v.p*427.)-.5)*(1.-smoothstep(.001,.009,pixel));
     base*=.78+.42*pile+.32*grain;
     rough=.65+.3*pile;
   }
 }
 let lp=fromLight(v.p+n*.0035);
 let uv=lp.xy*vec2f(.5,-.5)+.5;
 var vis=0.;
 for(var x=-1;x<=1;x++){
  for(var y=-1;y<=1;y++){
   vis+=textureSampleCompareLevel(depth,comparison,uv+vec2f(f32(x),f32(y))/vec2f(textureDimensions(depth)),lp.z-.00022)/9.;
  }
 }
 if(any(abs(lp.xy)>vec2f(1))){vis=1.;}
 var rgb=vec3f(0);var event=vec3f(0);
 if(enhanced){rgb=fieldColour(v.p,n,base,rough,v.pigment.w,vis);}
 else{rgb=houseColour(v.p,n,base,rough,v.pigment.w,vis);}
 if(v.uv.w>4.5){rgb=select(vec3f(0),vista(-eye),u.eye.w==0.);}
 else if(v.uv.w>3.5){rgb=select(base,vec3f(0),i32(u.eye.w)==11);}
 else if(i32(u.eye.w)==0||i32(u.eye.w)==11){
   let added=eventRadiance(v.p,n,base,rough,v.pigment.w);
   event=added; if(i32(u.eye.w)==11){rgb=added;}else{rgb=worldFinish(rgb*field.settings.w+added,v.p,n,v.uv.w<0.);}
 }
 var alpha=select(max(.01,sqrt(dot(base,vec3f(.25,.65,.1)))),0.,v.uv.w>3.5);
 if(u.eye.w==0. && treatment.wipe.y>0.){
   alpha=0.;
   if(v.pos.x>=treatment.wipe.x){
    let role=select(v.role,3,v.uv.w>4.5);
    if((u32(treatment.wipe.z)&(16u<<u32(role)))!=0u){
      if(v.uv.w<3.5||role==3){
        let cel=celPaint(rgb,v.pigment.rgb,n,eye,vis,event,v.p,v.uv,role,v.mark);
        rgb=cel.rgb;alpha=cel.a;
      }
    }else if(animeRole(role)){
     alpha=1.-f32(role)*2./255.;
     if(v.uv.w>3.5&&v.uv.w<4.5){alpha=247./255.;}
     else if(v.uv.w< -1.5){
      rgb=portraitPaint(rgb,v.pigment.rgb,n,eye,vis,event,v.p,v.uv);
      if(v.uv.w<=-3.5&&v.uv.w> -8.5){alpha=0.;}
     }
     else{rgb=animePaint(rgb,v.pigment.rgb,n,eye,vis,v.pigment.w,event,role,select(v.mark,-eye*3.,role==3));}
    }else if(v.uv.w>4.5){
      let layer=treatment.planes[3];
      let skyPaint=paintD(rgb,-eye*3.,vec3f(0,0,1),.006);
      let flat=floor(sqrt(rgb)*7.+.5)/7.;
      rgb=mix(mix(rgb,flat*flat,layer.x*.76),skyPaint,layer.y);
      rgb=chroma(rgb,1.+layer.z*.4);
    }else if(v.uv.w<3.5){

     let result=depict(rgb,v.pigment.rgb,n,eye,vis,rough,v.pigment.w,event,v.mark,v.rest,pixel,v.role);
     rgb=result.rgb;alpha=select(result.a,min(result.a,238./255.),treatment.wipe.z>=16.);
    }
   }
 }
 return vec4f(select(1.055*pow(max(rgb,vec3f(0)),vec3f(1./2.4))-.055,12.92*rgb,rgb<=vec3f(.0031308)),alpha);
}
`
  );
}
export function packHouseGeometry(T, scene, grains) {
  const verts = [];
  scene.updateMatrixWorld();
  for (const obj of scene.children) {
    if (!obj.isMesh || !obj.visible) continue;
    const g = obj.geometry,
      m = obj.material,
      { position, normal, uv } = g.attributes;
    const matrix = new T.Matrix3().getNormalMatrix(obj.matrixWorld);
    const p = new T.Vector3(),
      n = new T.Vector3();
    for (let j = 0; j < (g.index?.count ?? position.count); j++) {
      const i = g.index ? g.index.getX(j) : j;
      p.fromBufferAttribute(position, i).applyMatrix4(obj.matrixWorld);
      n.fromBufferAttribute(normal, i).applyNormalMatrix(matrix);
      verts.push(
        ...p,
        1,
        ...n,
        m.userData.depictionRole === 'room' ? 2 : m.userData.depictionRole === 'cast' ? 0 : 1,
        ...m.color,
        m.metalness,
        uv?.getX(i) ?? 0,
        uv?.getY(i) ?? 0,
        m.roughness,
        m.defines?.USE_UV !== undefined ? 1 : (m.userData.fieldKind ?? 0),
      );
    }
  }
  const result = new Float32Array(verts.length + grains.length);
  result.set(verts);
  result.set(grains, verts.length);
  return { result, count: verts.length / 16 };
}
export async function createHouseRenderer(
  T,
  canvas,
  scene,
  grains,
  rows,
  {
    sandOrigin = [0, 0, 0],
    wear = 0,
    vexar,
    onError = console.error,
    vista = 'fn vista(ray:vec3f)->vec3f{return worldSky(ray);}',
  } = {},
) {
  // A serialized World can supply drawing direction once. Explicit draw
  // arguments still win, including null for a comparison without drawing.
  const drawingDefaults = vexar?.depiction
    ? vexarRegister(
        {
          steps: 0,
          key: 0.5,
          line: 0,
          wash: 0,
          brush: false,
          ink: [0.06, 0.05, 0.12],
          outline: [0.06, 0.05, 0.12],
        },
        vexar,
      )
    : null;
  const code = houseShader(vista, sandOrigin);
  const adapter = await navigator.gpu?.requestAdapter();
  if (!adapter) throw Error('WebGPU unavailable');
  const device = await adapter.requestDevice();
  device.pushErrorScope('validation');
  const format = navigator.gpu.getPreferredCanvasFormat();
  const module = device.createShaderModule({ code });
  const info = await module.getCompilationInfo();
  for (const x of info.messages) if (x.type === 'error') throw Error(x.lineNum + ' ' + x.message);
  const { result, count } = packHouseGeometry(T, scene, grains);
  function buffer(size, usage) {
    return device.createBuffer({ size, usage: usage | GPUBufferUsage.COPY_DST });
  }
  const data = buffer(result.byteLength + 2 * 1024 * 1024, GPUBufferUsage.STORAGE),
    pose = buffer(rows.byteLength, GPUBufferUsage.STORAGE),
    frame = buffer(144, GPUBufferUsage.UNIFORM);
  device.queue.writeBuffer(data, 0, result);
  const makeDepth = (w, h) =>
    device.createTexture({
      size: [w, h],
      format: 'depth32float',
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
    });
  const makeRoom = (vertices, floor) =>
    liveRoomGrid(vertices, count, grains, {
      offset: sandOrigin,
      diffuseTints: { 1: floor.map((v) => Math.round(v * 255)) },
    });
  let room, previousPalette;
  const treatment = buffer(144, GPUBufferUsage.UNIFORM);
  const atmosphere = buffer(80, GPUBufferUsage.UNIFORM);
  const backdrop = new T.Scene();
  const sky = new T.Mesh(new T.BoxGeometry(44, 30, 44), new T.MeshBasicMaterial());
  sky.material.userData.fieldKind = 5;
  backdrop.add(sky);
  const horizon = packHouseGeometry(T, backdrop, new Float32Array(0));
  device.queue.writeBuffer(data, result.byteLength, horizon.result);
  const offset = result.byteLength + horizon.result.byteLength;
  const volume = device.createTexture({
    dimension: '3d',
    size: [128, 64, 96],
    format: 'rgba8unorm',
    mipLevelCount: 5,
    usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
  });
  const roomSampler = device.createSampler({ minFilter: 'linear', magFilter: 'linear', mipmapFilter: 'linear' });
  const settings = buffer(32, GPUBufferUsage.UNIFORM),
    emitters = buffer(FX_LIGHT.max * 32, GPUBufferUsage.UNIFORM);
  const shadow = makeDepth(2048, 2048).createView();
  const sampler = device.createSampler({ compare: 'less-equal', magFilter: 'linear', minFilter: 'linear' });
  const passes = [true, false].map((isShadow) => {
    const resources = [{ buffer: frame }, { buffer: data }, { buffer: pose }];
    if (!isShadow)
      resources.push(
        shadow,
        sampler,
        volume.createView(),
        roomSampler,
        { buffer: settings },
        { buffer: emitters },
        { buffer: atmosphere },
        { buffer: treatment },
      );
    return ['triangle-list', 'triangle-strip'].map((topology) => {
      const pipeline = device.createRenderPipeline({
        layout: 'auto',
        vertex: { module, entryPoint: isShadow ? 'shadow' : 'camera' },
        primitive: { topology },
        depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'less' },
        ...(!isShadow ? { fragment: { module, entryPoint: 'shade', targets: [{ format }] } } : {}),
      });
      const bind = device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: resources.map((resource, binding) => ({ binding, resource })),
      });
      return { pipeline, bind };
    });
  });
  const drawing = await createRegisterPass(device, format);
  const err = await device.popErrorScope();
  if (err) throw Error(err.message);
  const ctx = canvas.getContext('webgpu');
  ctx.configure({ device, format, alphaMode: 'opaque' });
  let depth;
  device.onuncapturederror = (e) => onError(e.error.message);
  return (camera, light, channel, split = 0, fx, register = drawingDefaults, cut = 0) => {
    const active = channel === 0 && register && cut < 1;
    const terms = packDepiction(
      active && register.depiction ? register.depiction : 'continuous',
      cut * canvas.width,
      register?.separation,
      register?.portrait?.jaw ?? register?.jaw,
    );
    terms[17] = active && register.depiction ? 1 : 0;
    device.queue.writeBuffer(treatment, 0, terms);
    if (terms[18] & 16) device.queue.writeBuffer(treatment, terms.byteLength, packPortrait(register?.portrait));
    if (terms[18]) {
      const dir = new T.Vector3(...worldToSand(light.toLight)).applyQuaternion(camera.quaternion.clone().invert());
      const [r, , b] = light.house.key;
      register = {
        ...register,
        cels: terms[18] >= 16,
        jawInk: terms[2],
        anime: [dir.x, -dir.y, r / (r + b + 0.0001), +light.rimOn],
      };
    }
    if (previousPalette !== light.paint) {
      const vertices = packHouseGeometry(T, scene, new Float32Array(0)).result;
      device.queue.writeBuffer(data, 0, vertices);
      room = makeRoom(vertices, light.paint.floor);
      previousPalette = light.paint;
    }
    device.queue.writeBuffer(atmosphere, 0, packWorld(light.world, light.airOn, light.rimOn));
    const extra = packHouseGeometry(T, fx.scene, new Float32Array(0));
    if (extra.result.byteLength > data.size - offset) throw Error('Event geometry exceeds draw budget');
    if (extra.count) device.queue.writeBuffer(data, offset, extra.result);
    device.queue.writeBuffer(emitters, 0, packEventLights(fx.lights));
    if ((split < 1 || fx.lights.length) && room.update(rows))
      room.levels.forEach((bytes, mipLevel) => {
        const size = room.size.map((x) => x >> mipLevel);
        device.queue.writeTexture(
          { texture: volume, mipLevel },
          bytes,
          { bytesPerRow: size[0] * 4, rowsPerImage: size[1] },
          size,
        );
      });
    device.queue.writeBuffer(
      settings,
      0,
      new Float32Array([...room.origin, room.cell, split * canvas.width, wear, 0, fx.exposure]),
    );
    if (depth?.width !== canvas.width || depth?.height !== canvas.height) {
      depth?.destroy();
      depth = makeDepth(canvas.width, canvas.height);
    }
    camera.updateMatrixWorld();
    const matrix = new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const frameData = packHouseFrame(matrix.elements, camera.position, light, channel);
    frameData[23] = camera.userData.castDistance ?? 0;
    device.queue.writeBuffer(frame, 0, frameData);
    device.queue.writeBuffer(pose, 0, rows);
    const enc = device.createCommandEncoder();
    passes.forEach((pair, k) => {
      const pass = enc.beginRenderPass({
        colorAttachments: k
          ? [
              {
                view: active ? drawing.target(depth, camera, register, cut) : ctx.getCurrentTexture().createView(),
                loadOp: 'clear',
                storeOp: 'store',
                clearValue: [0.07, 0.08, 0.09, 1],
              },
            ]
          : [],
        depthStencilAttachment: {
          view: k ? depth.createView() : shadow,
          depthClearValue: 1,
          depthLoadOp: 'clear',
          depthStoreOp: 'store',
        },
      });
      pair.forEach(({ pipeline, bind }, i) => {
        pass.setPipeline(pipeline);
        pass.setBindGroup(0, bind);
        if (i) {
          if (grains.length) pass.draw(4, grains.length / 16, 0, count);
        } else {
          pass.draw(count);
          if (k) pass.draw(horizon.count + extra.count, 1, result.length / 16);
        }
      });
      pass.end();
    });
    if (active) drawing.resolve(enc, ctx.getCurrentTexture().createView());
    device.queue.submit([enc.finish()]);
    return device.queue.onSubmittedWorkDone();
  };
}
