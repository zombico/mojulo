// Called after the rig has written fresh bind-space matrices. The simulation
// owns the target, lift and shot times. Only render state lives on the rig.
export function syncWorkbot(THREE,e,rig) {
  const {bones,workbot}=rig.fig;
  if (!workbot || e.downed || e.gone) return;
  const y=e.transform.pos[1];
  if (!rig.mechanism) {
    const meshes=Object.fromEntries(bones.map((b,i)=>[b.id,rig.boneMeshes[i]]));
    const angle=workbot.glance || 0;
    rig.mechanism={meshes,y,roll:0,turn:new THREE.Matrix4(),offset:new THREE.Matrix4(),
      axis:new THREE.Vector3(1,0,0),hinge:new THREE.Vector3(Math.cos(angle),Math.sin(angle),0)};
  }
  const state=rig.mechanism, {meshes,turn,offset,axis,hinge}=state;
  function rotate(mat,[x,y,z],angle,around=axis) {
    if (!angle) return;
    turn.makeRotationAxis(around,angle);
    turn.setPosition(x,y,z).multiply(offset.makeTranslation(-x,-y,-z));
    mat.multiply(turn);
  }
  const smooth=v=>{const k=Math.max(0,Math.min(1,v));return k*k*(3-2*k);};
  const r=e.foeRock, spec=e.rule?.foe?.rock;
  const t=r?.t || 0, lift=r?.lift || spec?.lift || 1;
  const gap=spec?.gap ?? .3, end=lift+((spec?.count || 1)-1)*gap;
  const u=t/lift, settle=1-smooth((t-end)/(spec?.hold || .35));
  const drake=workbot.card==='drake';
  // The tread touches the ground at radius .42, including body scale.
  state.roll-=(y-state.y)*Math.sin(e.transform.heading)/(.42*(e.body.scale || 1));
  state.y=y;
  const last=r?.n ? lift+(r.n-1)*gap : -1;
  const pulse=r?.n ? 1-smooth((t-last)/.22) : 0;
  // The floor charge travels down to the tread. Keep the jaws shut until
  // the fireball tell, and bow over the front foot during the opening.
  const ground=r?.relay;
  const bowed=ground ? smooth(u/.55)*(ground.phase==='cool' ? 1-smooth((ground.progress-.62)/.38) : 1) : 0;
  const open=ground ? 0 : smooth((u-.56)/.44)*settle;
  const reach=smooth(u/.32), raise=smooth((u-.35)/.65);
  for (const {id,head,mount} of bones) {
    const mesh=meshes[id];
    if (!mesh) continue;
    const mat=mesh.matrix;
    if (mount) mat.copy(meshes[mount].matrix);
    if (id.startsWith('axle')) rotate(mat,head,state.roll);
    else if (e.conduit && !drake && !mount && id.startsWith('arm')) {
      rotate(mat,head,.9*smooth(Math.min(e.conduit.left, e.rule.foe.rock.conduit.seconds-e.conduit.left)/.16));
    }
    else if (id==='head' && drake) rotate(mat,head,.095*open+.05*pulse-.37*bowed,hinge);
    else if (id==='jaw') rotate(mat,head,-.39*open-.18*pulse,hinge);
    else if (id.startsWith('fin')) {
      // Light the low vane first and chase up toward the mouth.
      const delay=(ground ? Number(id.at(-1)) : 2-Number(id.at(-1)))*.26;
      const heat=smooth((u-delay)/.28)*(ground ? (ground.phase==='cool'?0:1) : settle);
      mesh.material.color.setRGB(1+heat*3,1+heat*(12+pulse*14),1+heat*pulse*2);
    } else if (id.startsWith('arm') && !drake) {
      const lag=id.startsWith('armL') ? .045 : 0;
      if (!mount) {
        // Lower into the pickup, then swing through as the rock rises.
        rotate(mat,head,(-.90*reach+2.49*raise)*settle);
        mat.elements[13]+=.48*reach*(1-raise);
        mat.elements[12]+=(id==='armL'?1:-1)*.39*reach*(1-smooth((u-.94)/.11));
      } else {
        const grip=smooth((u-lag)/.19)-smooth((u-.23-lag)/.15);
        const release=smooth((u-.92)/.08);
        rotate(mat,head,(id.endsWith('Upper')?1:-1)*(.37*grip-.08*raise+.55*release)*settle);
      }
    }
    mesh.matrixWorldNeedsUpdate=true;
  }
}
