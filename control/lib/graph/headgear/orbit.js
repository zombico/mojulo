// Flight equipment is measured from the shell, in head-height units.
// X across the face, +Y forward. Keep the face itself free of solid glass.
export function flightKit({ at, uE, height, rx, shell, powered, sweep, disc }) {
  const parts=[], h=height, front=Math.PI/2;
  const add=(mesh,group)=>parts.push({...mesh,group});
  const tube=(points,radii,group,flat=[1,1])=>add(sweep(points,radii,10,{squash:flat}),group);
  const brow=uE+.19;
  // Rounded short peak. A second dark layer shadows the fringe.
  for (const [offset,group] of [[-.025,shell],[0,'Cuff']]) {
    const points=Array.from({length:19},(_,i)=>{
      const t=i/18*2-1;
      const p=at(brow+offset+.06-.061*t*t,front+t*1.15);
      p[1]+=h*.112*(1-t*t);
      return p;
    });
    tube(points,points.slice(0,-1).map((_,i)=>h*(.04+.065*Math.sin(i*Math.PI/18))),group,[1,.48]);
  }
  for(const side of [-1,1]) {
    const normal=[side,0,0], ear=at(uE,side===1?0:Math.PI);
    const point=(x,y,z)=>[side*(rx+x*h),ear[1]+h*y,ear[2]+h*z];
    const pod=(x,r,g)=>tube([point(x,-.22,.015),point(x,-.17,.015),point(x,-.01,.015),point(x,.04,.015)],
      [r*.66,r,r],g,[.43,1]);
    pod(-.012,.085*h,shell);
    pod(.012,.067*h,'Seal');
    for(const y of [-.151,-.086,-.021]) {
      tube([point(.043,y,-.013),point(.043,y,.038),point(.043,y,.058)],[.016*h,.016*h],'Light');
    }
    add(disc(point(-.04,.117,-.117),normal,.067*h,.065*h,4,.92),'Gem');
    if(powered) for(const z of [-.125,.09]) {
      const path=(x)=>[point(x,.01,z),point(x,-.31,z),point(x,-.54,z),point(x,-.599,z),point(x,-.624,z)];
      tube(path(-.155),[.084*h,.096*h,.072*h,.047*h],shell,[.73,1]);
      tube([point(-.077,-.26,z),point(-.083,-.36,z),point(-.104,-.54,z)],[.018*h,.017*h],'Light');
    }
  }
  // A few large tapered locks carry the silhouette at gameplay scale.
  for(const [a,b,c] of [[-.81,-.88,-.111],[.81,.88,-.108],[-.58,-.32,-.038],[.47,.58,-.056],[-.29,.13,-.059],[.05,.43,-.01]]) {
    const root=at(uE+.178,front+a,.002), mid=at(uE+.085,front+(a+b)*.5,.007);
    const tip=at(uE+c,front+b,.004);
    tube([root,mid,tip],[.09*h,.085*h],'Fringe',[1,.62]);
  }
  return parts;
}

// The shield is clear glass on a moving rigid head. Build it separately
// from opaque cel triangles so the eyes still render through it.
export function mountVisor(THREE,rig) {
  const i=rig.fig.bones.findIndex(b=>b.id==='head');
  const bone=rig.fig.bones[i], head=rig.boneMeshes[i];
  if (!head || rig.visor) return;
  const unit=(bone.tail[2]-bone.head[2])/.135;
  const pos=[], rgba=[], indices=[];
  const rows=[[0,.85],[.048,.36],[.78,.16],[.96,.27],[1,.9]];
  for (let j=0;j<=32;j++) {
    const u=j/16-1, a=u*1.16;
    const y=.025+.188*Math.cos(a), x=.205*Math.sin(a);
    const bottom=.105+.032*u*u+.016*Math.exp(-Math.abs(u)*25);
    for (const [v,opacity] of rows) {
      const n=pos.length/3;
      pos.push(unit*x,unit*y,bone.head[2]+unit*(bottom+(.2-bottom)*v));
      rgba.push(v===0 ? .36 : .025,.88-.63*v,1-.62*v,opacity);
      if (j>0 && v>0) indices.push(n-6,n-5,n,n-6,n,n-1);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(rgba,4));
  geo.setIndex(indices);
  const lens=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:THREE.DoubleSide}));
  lens.material.forceSinglePass=true;
  lens.raycast=()=>{};
  lens.name='flight-visor';
  head.add(lens);
  rig.visor=lens;
}
