// A side-map workbot's waist shutter. The world owns the timer and payout.
export function workbotConduit(T, scene, e, rig, time) {
  const cfg=e.rule?.foe?.rock?.conduit;
  if (!cfg) return;
  if (!rig.hatch) {
    const root=new T.Group(), box=new T.BoxGeometry(1,1,1);
    root.name='conduit-'+e.id;
    scene.add(root);
    function bar(y,z,w,h,color,x=0) {
      const m=new T.Mesh(box,new T.MeshBasicMaterial({color,toneMapped:false}));
      m.scale.set(.035,w,h);m.position.set(x,y,z);
      m.raycast=()=>{};root.add(m);return m;
    }
    bar(0,0,1.65,.42,0x101934);
    bar(0,0,1.45,.25,0x15567a,.03);
    const cells=Array.from({length:7},(_,i)=>bar((i-3)*.19,0,.147,.178,0xaaffff,.06));
    const shutters=[-1,1].map(sign=>{
      const group=new T.Group();root.add(group);
      for(const m of [bar(0,0,.79,.39,0x263451,.1),bar(0,.025,.69,.24,0xe67920,.13),
        bar(0,.12,.71,.05,0xffd862,.16),bar(-sign*.28,0,.06,.31,0x11152c,.17)]){
        group.add(m);
      }
      return {sign,group};
    });
    const arcs=Array.from({length:12},(_,i)=>bar(0,0,.12,.029,i%2?0xffffff:0x58f8ff,.21));
    rig.hatch={root,shutters,cells,arcs,last:-1};
  }
  const {root,shutters,cells,arcs}=rig.hatch;
  root.visible=!e.gone && !e.downed && !e.dormant;
  const [x,y,z]=e.transform.pos;
  root.position.set(x+1.18,y,z+1.27);
  const c=e.conduit, age=c?cfg.seconds-c.left:0;
  const u=c?Math.max(0,Math.min(1,age/.115,c.left/.14)):0;
  const open=u*u*(3-2*u);
  for(const {sign,group} of shutters){
    group.position.y=sign*(.4+.56*open);
    group.rotation.x=sign*.28*open;
  }
  for (let i=0;i<cells.length;i++)cells[i].material.color.setHex(c && c.left<.28 ? 0xff982b : !c?.bonus ? 0x2b8391 :
    (c.left/cfg.seconds>i/7?0x97ffff:0x15567a));
  const last=rig.hatch.last;
  if(c && last>0 && !c.bonus)rig.hatch.pop=time;
  rig.hatch.last=c?c.bonus:-1;
  const burst=time-(rig.hatch.pop??-10);
  for(let i=0;i<arcs.length;i++){
    const m=arcs[i], sign=i%2?1:-1;
    m.visible=open>.3 && (!!c?.bonus || burst<.23);
    if(!m.visible)continue;
    const f=burst<.23?burst/.23:(time*3+i*.31)%1;
    const a=sign*(i*.84+.25);
    m.position.y=sign*.52+Math.sin(a)*f*.59;
    m.position.z=Math.cos(a)*f*.62;
    m.rotation.x=Math.PI/2-a;
    m.scale.y=(burst<.23?.38:.18)*(1-f);
  }
}
