import {sceneryActors} from '../../rupa/actors.js';
import {mountMemoryRuntime,mountStride} from '../../rupa/material-memory.js';

// One lazy batch of horizontal, non-interactive marks. Snow, sand, grass and
// authored scars keep their existing geometry and recovery logic.
export function mountMarkView(THREE,scene,memory){
  let mesh,attr,clip,model;
  function init(){
    const geo=new THREE.PlaneGeometry(2,2);
    attr=new THREE.InstancedBufferAttribute(new Float32Array(96*3),3);
    geo.setAttribute('aResidue',attr);
    clip=new THREE.InstancedBufferAttribute(new Float32Array(96*4),4);
    geo.setAttribute('aBank',clip);
    const mat=new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
    mat.onBeforeCompile=sh=>{
      sh.vertexShader='attribute vec4 aBank; varying vec4 bank; varying vec2 markXY; attribute vec3 aResidue; varying vec3 residue; varying vec2 sole;\n'+sh.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nresidue=aResidue;sole=position.xy;bank=aBank;markXY=(instanceMatrix*vec4(position,1.)).xy;');
      sh.fragmentShader='varying vec4 bank; varying vec2 markXY; varying vec3 residue; varying vec2 sole;\n'+sh.fragmentShader.replace('#include <color_fragment>',`
        vec2 p=sole;
        float age=residue.y, a=residue.z;
        float grain=sin(p.x*18.+cos(13.*p.y))*sin(19.*p.y)+.6*sin(32.*p.x+15.*p.y);
        if(residue.x<.5){
          float toe=length((p-vec2(.34,0.))*vec2(1.72,2.35));
          float heel=length((p+vec2(.58,0.))*vec2(3.5,2.9));
          a*=1.-smoothstep(.72,1.,min(toe,heel)+grain*.06);
          a*=.81+.19*smoothstep(-.4,.4,sin(28.*p.x+abs(p.y)*6.));
          diffuseColor.rgb=vec3(.009,.049,.083);
        }else if(residue.x<1.5){
          if(any(lessThan(markXY,bank.xy)) || any(greaterThan(markXY,bank.zw)))discard;
          a*=1.-smoothstep(.05,.97,length(p)+.105*grain);
          diffuseColor.rgb=mix(vec3(.33,.19,.068),vec3(.69,.53,.26),age);
        }else if(residue.x>2.5){
          if(residue.x<3.5){
            float pad=length((p+vec2(.28,0.))*vec2(2.3,1.85));
            for(int j=0;j<4;j++){
              float y=(float(j)-1.5)*.36;
              pad=min(pad,length((p-vec2(.49-.69*y*y,y))*vec2(4.4,6.)));
            }
            a*=1.-smoothstep(.76,1.,pad);
          }else if(residue.x<4.5){
            a*=(1.-smoothstep(.5,.66,abs(p.y)))*(.62+.38*step(0.,cos(12.*p.x-6.*abs(p.y))));
          }else{
            a*=(1.-smoothstep(.62,.96,abs(p.y)))*(.64+.21*sin(37.*p.y)+grain*.07);
          }
          diffuseColor.rgb=vec3(.009,.049,.083);
        }else{
          a*=1.-smoothstep(.18,.95,length(p)+grain*.095);
          diffuseColor.rgb=vec3(.023,.012,.009);
        }
        diffuseColor.a*=a;`);
    };
    model=new THREE.Object3D();
    mesh=new THREE.InstancedMesh(geo,mat,96);
    mesh.raycast = function () {};
    mesh.frustumCulled=false;mesh.renderOrder=2;
    scene.add(mesh);
  }
  function tick(now,world){
    const marks=memory.tick(now,world);
    if(!mesh && !marks.length)return;
    if(!mesh)init();
    let i=0;
    for(const m of marks){
      const age=(now-m.born)/m.life;
      if(age<0)continue;
      const kind={wet:0,silt:1,scorch:2,paw:3,wheel:4,slide:5}[m.kind];
      const r=m.r*(kind===1 ? .42+age*1.24 : 1);
      model.position.set(m.x,m.y,m.z+.008);
      model.rotation.z=m.heading;
      model.scale.set(r,kind===1?r*.78:m.width||r,1);model.updateMatrix();
      mesh.setMatrixAt(i,model.matrix);
      const fade=kind===2?Math.min(1,age*24):1;
      if(m.clip)clip.setXYZW(i,...m.clip);
      attr.setXYZ(i++,kind,age,m.strength*fade*(1-age)*(kind===1 ? 1 : 1-age));
    }
    mesh.visible=!!i;mesh.count=i;
    if(i){clip.needsUpdate=true;attr.needsUpdate=true;mesh.instanceMatrix.needsUpdate=true;}
  }
  return {tick,scorch:memory.scorch,marks:memory.marks};
}

export function memoryScript(animals=[]){
  return 'window.__mojMemory=('+mountMarkView.toString()+')(THREE,scene,('+mountMemoryRuntime.toString()+')('+mountStride.toString()+',window,'+sceneryActors.toString()+','+JSON.stringify(animals).replaceAll('<','\\u003c')+'));\n';
}
