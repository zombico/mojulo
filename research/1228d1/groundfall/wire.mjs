export function wire(js,read){
 const change=(a,b)=>{if(!js.includes(a))throw Error(a);js=js.replace(a,()=>b)}
 const cut=(a,b,c)=>{const i=js.indexOf(a),j=js.indexOf(b,i);if(i<0||j<i)throw Error(a);js=js.slice(0,i)+c+js.slice(j)}
 cut('const {pattern06,pose06}=(()=>{','return {pattern06,pose06}})();',read('hip.mjs').split('\n').slice(1).join('\n').replaceAll('export function','function')+'\n'+read('waist.mjs').replaceAll('export function','function')+'\n'+read('shoulder.mjs').replaceAll('export function','function')+'\n'+['axes.mjs','foot.mjs','step.mjs','ground.mjs','leg.mjs','performance.mjs'].map(f=>read(f).replace(/^import .*\n/,'').replace('export {g12}','').replace('export const g12','const g12')).join('\n').replaceAll('export function','function')+'\nconst {pattern06,pose06}=(()=>{'+read('surface.mjs').split('\n').slice(1).join('\n').replaceAll('export function','function'))
 cut(' if(grid06>.5){','\n}\n\nfloat id=ctrl.w;',read('lower.glsl')+'\n'+read('fabric.glsl'))
 change("gl.uniform1f(loc('local03'),+(['glance','look'].includes(cfg.clip)))","gl.uniform1f(loc('local03'),1)")
 change('function perform04(t){return cfg.clip===\'glance\'?glance04(t,cfg.gain):reading03(cfg.clip,t,cfg.gain)}','function perform04(t){return performance08({...cfg,t}).h}')
 change('cfg.relief,cfg.finish','cfg.relief,cfg.finish,cfg.ribs,cfg.hips,cfg.lock,cfg.travel,cfg.lift,cfg.version,cfg.link,cfg.turnAmount,cfg.bendAmount,cfg.form,cfg.depth11,cfg.pivot,cfg.stance,cfg.lift12,cfg.toe,cfg.response,cfg.mirror,cfg.pressure,cfg.release,cfg.extension,cfg.stride,cfg.outward,cfg.shift14,cfg.clear14,cfg.yield14')
 change('const {v,f}=finish07(mesh)','shared07.measures=mesh.body.measures;shared07.girdle=mesh.body.girdle;shared07.paths=mesh.body.paths;shared07.bridge=mesh.body.bridge;const {v,f}=finish07(mesh)')
 change('if(ctrl.z==7.){shift=vec2(-5.*sin(ctrl.x),135.);scale=1.09;}','if(ctrl.z==7.){shift=vec2(0.,500.);scale=.545;}')
 change('if(ctrl.z==8.){shift=vec2(-5.*sin(ctrl.x),156.);scale=1.81;}','if(ctrl.z==8.){shift=vec2(0.,483.+follow11.z);scale=1.71;}if(ctrl.z==9.){shift=vec2(-.55*(cos(ctrl.x)*follow11.x+sin(ctrl.x)*follow11.y),716.+follow11.z);scale=1.26;}')
 change('shift=vec2(-8.*sin(ctrl.x),99.);scale=1.37;', 'shift=vec2(0.,188.);scale=1.015;')
 change('cv.width=960;cv.height=690;', 'cv.width=960;cv.height=690;')
 change("antialias:true","antialias:false")
 change("+(cfg.finish==='grid')","cfg.finish==='leg'?5:cfg.finish==='bridge'?4:cfg.finish==='paths'?3:cfg.finish==='map'?2:+(cfg.finish==='grid')")
 change("!['clay','grid'].includes(cfg.finish)","!['clay','grid','map','paths','bridge','leg'].includes(cfg.finish)")
 change("shift=vec2(-5.*sin(ctrl.x),93.);scale=2.83;","shift=vec2(0.,197.);scale=1.53;")
 change('uniform vec4 framing;in vec3 projected;', 'uniform vec2 crossRatio10;uniform vec4 framing;in vec3 projected;')
 change('for(let m of ([weld07(revised),auricle05()])){',`for(let m of ([weld07(revised),auricle05()])){
  if(m.paths)gl.uniform2f(loc('crossRatio10'),m.paths[0].reverse,m.paths[1].reverse)`)
 change('uniform float chinBlend;', 'uniform vec3 follow11;uniform float chinBlend;')
 change('const m=motion04\n const remodel=true',`const m=motion04
 gl.uniform3f(loc('follow11'),m.dx,m.dy,m.dip)
 const remodel=true`)
 change('gl.drawElements(gl.TRIANGLES,m.size,gl.UNSIGNED_SHORT,0)','gl.drawElements(gl.TRIANGLES,m.size,m.bridge?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT,0)')
 change('uniform vec3 follow11;', 'uniform float stepY14;uniform vec3 focus13;uniform float groundZ12;uniform vec3 follow11;')
 change("gl.uniform3f(loc('follow11'),m.dx,m.dy,m.dip)","gl.uniform3f(loc('follow11'),m.dx,m.dy,m.dip);gl.uniform1f(loc('groundZ12'),m.ground.base);const q13=m.ground.legs[+cfg.mirror];const f13=g12.sum(q13.origin,q13.F,73);if(m.walk)f13[2]=m.ground.base;gl.uniform3fv(loc('focus13'),f13);gl.uniform1f(loc('stepY14'),m.walk?.centre||0)")
 change('if(ctrl.z==7.){shift=vec2(0.,500.);scale=.545;}',`if(ctrl.z==11.){
   float a13=ctrl.x+headAngles.x;
   float x13=cos(a13)*focus13.x+sin(a13)*focus13.y,z13=cos(a13)*focus13.y-sin(a13)*focus13.x;
   q.x-=x13;
   q.y=.99*(q.y-focus13.z)-.141*(q.z-z13);
   scale=1.64;shift=vec2(0.,-210./scale);
  }
  if(ctrl.z==7.||ctrl.z==10.){
   float a14=ctrl.x+headAngles.x;
   q.x-=stepY14*sin(a14);
   q.y=.99*(q.y-groundZ12)-.141*(q.z-stepY14*cos(a14));
   scale=ctrl.z==7.?.327:.516;
   shift=vec2(0.,(ctrl.z==7.?-270.:-262.)/scale);
  }`)
 change('if(kind>10.5){',`if(kind>13.5){
    float a12=ctrl.x+headAngles.x;
    vec3 r12=vec3(cos(a12)*p.x+sin(a12)*p.y,p.z,cos(a12)*p.y-sin(a12)*p.x);
    float k12=ctrl.z==7.?.327:ctrl.z==11.?1.64:.516;
    if(ctrl.z==11.){
     r12.x-=cos(a12)*focus13.x+sin(a12)*focus13.y;
     r12.y+=groundZ12-focus13.z+.141/.99*(cos(a12)*focus13.y-sin(a12)*focus13.x);
    }
    r12.y=.99*(r12.y-groundZ12)-.141*r12.z;
    K=kind;
    gl_Position=vec4(r12.x*k12/480.,(r12.y*k12-(ctrl.z==7.?270.:ctrl.z==11.?210.:262.))/345.,-clamp(r12.z,-300.,300.)/360.-(r12.z-clamp(r12.z,-300.,300.))/2600.,1.);
    return;
   }
   if(kind>10.5){`)
 change(' if(K>11.5){',' if(K>13.5){outColor=vec4(0.);return;}\n if(K>11.5){')
 change(' beginPass(depth)\n for(let m of', ' beginPass(depth)\n if(!depth)floorDepth12(m.ground)\n for(let m of')
 return js
}
