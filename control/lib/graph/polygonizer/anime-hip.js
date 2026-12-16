import { hipArc } from './hip-rotor.js';
import { bridge } from './hip-stitch.js';

const ease = x => {
  const t = Math.max(0, Math.min(1,x));
  return t*t*(3-2*t);
};

// Sample the same socket arc on the finished skin and its fitted layers.
// The rear takes a longer path, with the fold carrying the lower seat.
export function hipWeights(p, part, prior, R) {
  const match = /^(?:[^/]+_)?(?:pelvis|thigh([RL]))$/.exec(part);
  if (!match || !R.joints.hipR || !R.joints.hipL) return prior;
  const side = match[1] || (p[0]<0?'L':'R');
  const hip = R.joints['hip'+side], span = 2*Math.abs(hip[0]);
  const { pelvis } = R.boneIndex, fold = R.boneIndex['hipFold'+side], thigh = R.boneIndex['thigh'+side];
  if (!(span>0) || fold === undefined || thigh === undefined || pelvis === undefined) return prior;
  const { down:d, rear, influence, back, arc } = hipArc(p,hip,span);
  if (d<=-.48 || d>=1.32) return prior;
  const lateral = ease(Math.abs(p[0])/(.48*span));
  const front = ease((.13-rear)/.36);
  const inner = ease((d-.26+.15*front)/(.94-.24*front));
  const share = Math.max(0,arc*lateral + inner*(1-lateral) - .084*front*ease(d/.39)*ease((1.2-d)/.81));
  const hinge = Math.min(2*share,2*(1-share),2*share*(1-share)*(1.63-.58*back));
  const glute = ease((rear-.23)/.43)*ease(Math.abs(p[0])/(.4*span))*ease((d+.48)/.58)*ease((.82-d)/.68);
  const carry = Math.min(1-share-hinge/2,.33*glute);
  const w = Math.max(glute,influence,ease((d+.12)/.25))*ease((1.32-d)/.32);
  if (!w) return prior;
  const acc = new Map(prior.map(([b,v])=>[b,v*(1-w)]));
  for (const [b,v] of [[pelvis,1-share-hinge/2-carry],[fold,hinge+carry],[thigh,share-hinge/2]])
    acc.set(b,(acc.get(b)||0)+w*v);
  const result = [...acc].filter(([,v])=>v>0);
  return result.length>4 ? prior : result;
}

// Replace overlapping fitted shorts caps before the normal smoothing pass.
export function joinShorts(mesh, parts, index) {
  const seat = 'bottomSeat_pelvis', legs = ['bottomLeg_thighR','bottomLeg_thighL'];
  const names = [seat,...legs];
  if (!names.every(name=>parts[name]?.stations) || Object.values(parts).some(p=>names.includes(p.pin?.parent))) return mesh;
  const cuts = names.map((name,i)=>parts[name].stations.findIndex(row=>row.id===(i?'st1_st2_g500':'st2_st3_g500')));
  if (cuts.some(i=>i<1) || index[seat+'/st1.back']===undefined || index[seat+'/st1.front']===undefined ||
      !legs.every(name=>parts[name].stations.at(-1).id==='st1_st2_g800' &&
        parts[name].stations[1]?.id==='st0_st1_g500' && parts[name].stations[2]?.id==='st1' &&
        parts[name].slots.length===16)) return mesh;
  const ring = (name,row)=>parts[name].slots.map(slot=>index[name+'/'+parts[name].stations[row].id+'.'+slot]);
  const top = ring(seat,cuts[0]), half = top.length/2;
  const vertices = mesh.vertices.slice();
  const omit = new Set();
  names.forEach((name,i)=>{
    omit.add(index[name+'/back']);
    for(let j=0;j<cuts[i];j++) for(const v of ring(name,j)) omit.add(v);
  });
  const faces=[],faceIds=[],groups=[];
  mesh.faces.forEach((tri,i)=>{
    if (tri.some(v=>omit.has(v))) return;
    faces.push(tri); faceIds.push(mesh.faceIds[i]); groups.push(mesh.groups[i]);
  });
  const emit = tri => {
    faces.push(tri); faceIds.push(seat+'/seam.'+faces.length); groups.push(parts[seat].group);
  };
  const middle = [index[seat+'/st1.back'],index[seat+'/back'],index[seat+'/st1.front']];
  legs.forEach((name,i)=>{
    const rim = i ? [top[0],...middle.slice().reverse(),...top.slice(half)] : [...top.slice(0,half+1),...middle];
    const leg = ring(name,2), upper = ring(name,1);
    const lower = ring(name,cuts[i+1]);
    // The old overlap allowance flares just above the cuff. Once the
    // seat is joined, follow the fitted thigh panel at the adjacent cut,
    // retaining a little clearance and the original station heights.
    const panel = parts[name].stations.findIndex(s=>s.id==='st1_st2_g475');
    if (panel >= 0 && panel < cuts[i+1]) {
      ring(name,panel).forEach((v,j)=>{
        const p = vertices[v], q = vertices[lower[j]];
        const room = q[1] > p[1] ? .23 : .48;
        vertices[lower[j]] = [p[0]+.52*(q[0]-p[0]),p[1]+room*(q[1]-p[1]),q[2]];
      });
    }
    const width = Math.abs(vertices[leg[0]][0]);
    // Keep the rounded outer seat. Drop the inner edge toward the crotch
    // and clear the opposite leg before the two panels separate.
    leg.forEach((v,j)=>{
      const [x,y,z] = vertices[v], q = vertices[lower[j]];
      const inner = ease(1-Math.abs(x)/width);
      const amount = .68*inner;
      vertices[v] = [(i?-1:1)*Math.max(width*.075,Math.abs(x)+amount*(Math.abs(q[0])-Math.abs(x))),
        y+amount*(q[1]-y),z+amount*(q[2]-z)];
      const k = (j+1)%leg.length;
      emit([v,leg[k],lower[j]]);
      emit([leg[k],lower[k],lower[j]]);
    });
    // Retain the full lateral arc. The medial half has no room for a
    // second row, so converge onto the first exposed row at the inseam.
    const contour = leg.map((v,j)=>Math.abs(vertices[upper[j]][0])>.4*width ? upper[j] : v);
    contour.forEach((v,j)=>{
      const k = (j+1)%leg.length;
      if (v!==leg[j]) emit([v,contour[k],leg[j]]);
      if (contour[k]!==leg[k]) emit([contour[k],leg[k],leg[j]]);
    });
    const start = i ? rim.length-1 : 1;
    for (const tri of bridge(vertices,rim.slice(start).concat(rim.slice(0,start)),contour)) emit(tri);
  });
  return { ...mesh,vertices,faces,faceIds,groups };
}
