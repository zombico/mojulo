// In world coordinates, +x faces the player. Source and posts share the
// simulation's phase. Keep the middle open until contact can actually hurt.
export function mountRelay(T,scene,world,width,portable=false) {
  const group=new T.Group();
  group.name='gantry-relay';
  scene.add(group);
  function bar(color,opacity=1) {
    const m=new T.Mesh(box,new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:opacity===1}));
    m.raycast=()=>{};
    group.add(m);
    return m;
  }
  function line(m,x,y,z,b,h,r) {
    m.scale.set(.035,Math.hypot(b-y,h-z)+.006,r);
    m.position.set(x,(y+b)/2,(z+h)/2);
    m.rotation.x=Math.atan2(h-z,b-y);
  }
  const box=new T.BoxGeometry(1,1,1);
  const cable=bar(0x142641), feed=bar(0xff9625), lead=bar(0xfff4ac);
  const sockets=[-1,1].map(sign=>{
    const y=sign*width/2;
    const rim=bar(0x122139), glow=bar(0xffba4e);
    line(rim,-.08,y,0,y,.5,.21);
    line(glow,-.045,y,.06,y,.46,.104);
    return glow;
  });
  const floor=bar(0xffbf42), fill=bar(0xff8431,.23);
  line(floor,.11,-width/2,.044,width/2,.044,.074);
  line(fill,.09,-width/2,.23,width/2,.23,.42);
  // One continuous jagged ribbon with a hot core and a softer outer edge.
  const ribbons=[.155,.066,.026].map((radius,i)=>{
    const geo=new T.BufferGeometry(),points=new T.BufferAttribute(new Float32Array(34*3),3);
    geo.setAttribute('position',points);
    const idx=[];
    for(let j=0;j<32;j+=2)idx.push(j,j+1,j+2,j+2,j+1,j+3);
    geo.setIndex(idx);
    const bolt=new T.Mesh(geo,new T.MeshBasicMaterial({color:[0xff3428,0xff7a34,0xfffdf1][i],
      transparent:true,opacity:[.32,.78,1][i],side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}));
    bolt.frustumCulled=false;bolt.raycast=()=>{};group.add(bolt);
    return {radius,points,bolt};
  });
  const sparks=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color:0xffec97}));
  const streak=new T.BufferAttribute(new Float32Array(16*6),3);
  sparks.geometry.setAttribute('position',streak);
  sparks.frustumCulled=false;sparks.raycast=()=>{};group.add(sparks);
  let last;
  return (phase,q,y,z,source,high)=>{
    group.visible=!!phase;
    if(!phase){last=null;return;}
    const near=Math.abs(world.byId[world.pilotId]?.transform.pos[1]-y)<18;
    if(!near){group.visible=false;last=null;return;}
    group.position.set(0,y,z);
    const warn=phase==='warning',live=phase==='active',cool=phase==='cool';
    const a=source-y,b=high-z,end=Math.sign(a)*width/2;
    const t=world.time,frame=Math.floor(t*32);
    const f=warn?Math.min(1,q*1.7):live?1:cool?1-q:0;

    if((last || portable) && phase!==last && typeof __beatsCue==='function'){
      if(warn)__beatsCue([{type:'sweep',wave:'triangle',from:'A3',to:'E5',at:0,dur:.84,vol:.13}],.65);
      if(live)__beatsCue([{type:'sweep',wave:'square',from:'C6',to:'G2',at:0,dur:.066,vol:.16}],.7);
    }
    last=phase;
    for(const m of [cable,feed,lead])m.visible=(!portable||warn||live)&&Math.abs(a-end)>.2;
    line(cable,-1.09,a,b,end,.16,.116);
    line(feed,-1.04,a,b,a+(end-a)*f,b+(.16-b)*f,.05);
    feed.visible=feed.visible&&f>0;
    lead.visible=lead.visible&&warn&&f<1;
    line(lead,-1,a+(end-a)*f,b+(.16-b)*f,a+(end-a)*(f+.04),b+(.16-b)*(f+.04),.09);
    const tint=live?0xff4621:warn?0xffb626:cool?0x6df5f9:0x506a85;
    for(const m of sockets)m.material.color.setHex(tint);
    floor.material.color.setHex(tint);
    fill.visible=warn||live;
    fill.material.opacity=live?.48:.12+.17*q;
    fill.material.color.setHex(tint);
    sparks.visible=live||warn;
    if(sparks.visible){
      for(let i=0;i<16;i++){
        const sign=i%2?1:-1,u=(i*.317+t*3.1)%1;
        const reach=live?.55:q*.38,dy=sign*width*(.5-u*reach);
        const h=.36+Math.sin(i*25)*u*.27;
        streak.setXYZ(2*i,.27,dy,h);
        streak.setXYZ(2*i+1,.27,dy+sign*.09,h+.055*Math.sin(i*13+frame));
      }
      streak.needsUpdate=true;
    }
    for(const {points,radius,bolt} of ribbons){
      bolt.visible=live;
      if(live)points.needsUpdate=true;
      if(!live)continue;
      for(let i=0;i<=16;i++){
        const u=i/16,h=.4+Math.sin(u*Math.PI)*(.17*Math.sin(43*i+frame*17)-.12);
        for(let j=0;j<2;j++)points.setXYZ(2*i+j,.24,width*(u-.5),h+(j?radius:-radius));
      }
    }

  };
}
