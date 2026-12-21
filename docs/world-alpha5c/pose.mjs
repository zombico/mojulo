export function pose(q){
 const vec=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite)
 if(!Number.isInteger(q.beat)||q.beat<1||q.beat>5||
    (q.at!=null) === (q.pos!=null)||!(vec(q.at,2)||vec(q.pos,3))||
    (q.look!=null?!vec(q.look,3):!Number.isFinite(q.heading))||
    !Number.isFinite(q.pitch??0)||!Number.isFinite(q.height??1.7)||
    !Number.isFinite(q.vfov??58)||(q.vfov??58)<15||(q.vfov??58)>110)throw Error('invalid camera or beat')
 return {at:q.at,pos:q.pos,height:q.height,look:q.look,heading:(q.heading??0)*Math.PI/180,
  pitch:(q.pitch??-4)*Math.PI/180,vfov:q.vfov,beat:q.beat-1}
}
