// CLOSE 04. Measure the performed surface in millimetres, independently of the view.
function must(value,message){if(!value)throw Error(message)}
export function readAction(frame){
 const {carrier:{step,fork,v},body,cfg}=frame
 const n=32/step
 function point(side,row){
  const base=fork.base-(side>0?2:1)*108/step*n+(row/step-1)*n
  const p=[0,0,0]
  for(let k=0;k<n;k++)for(let j=0;j<3;j++)p[j]+=v[(base+k)*10+j]/n
  must(p.every(Number.isFinite),'Invalid arm surface')
  return p
 }
 const arms=[1,-1].map(side=>({side,root:point(side,2),elbow:point(side,32),wrist:point(side,76)}))
 const guard=Math.min(...arms.map(a=>a.wrist[2]-a.elbow[2]))
 const right=arms[1],across=right.wrist[0]-(right.root[0]+arms[0].root[0])*.5
 const ahead=right.wrist[1]-right.root[1]
 const height=right.wrist[2]-right.root[2]
 const held=cfg.clip==='brace'&&guard>=84&&body.ground.legs.every(l=>l.bend>12)
 const signal=cfg.clip==='reach'&&across>=110&&ahead>=62&&height>=-210
 const feet=body.walk?.feet
 return {arms,guard,across,ahead,height,held,signal,clip:cfg.clip,t:cfg.t,
  feet:feet?.map(f=>({gap:f.gap,contact:f.contact,load:f.load})),phase:body.walk?.phase}
}
