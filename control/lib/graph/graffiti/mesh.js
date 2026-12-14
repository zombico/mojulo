// Expand a round SVG pen into strips with round outside joins. One depth
// per paint pass keeps outlines legible without a browser or texture atlas.
import { paintGraffiti } from './paint.js';

export function graffitiFaces(items) {
  if (items === undefined) return [];
  if (!Array.isArray(items) || items.length > 24) throw new Error('graffiti: expected up to 24 designs');
  const faces = [], seen = new Set();
  for (const [index,spec] of items.entries()) {
    const {paths,viewBox:[left,top,w,h]} = paintGraffiti(spec);
    const { id, at=[0,0,0], width=3, yaw=0 } = spec;
    if (id !== undefined && (typeof id !== 'string' || !id.trim())) throw new Error('graffiti: id must be a nonempty string');
    const group = 'graffiti:'+(id ?? index);
    if (seen.has(group)) throw new Error('graffiti: duplicate '+group);
    seen.add(group);
    if (!Array.isArray(at) || at.length!==3 || !at.every(v=>Number.isFinite(v) && Math.abs(v)<=1e9)
      || !Number.isFinite(width) || width < .001 || width>1e6 || !Number.isFinite(yaw) || Math.abs(yaw)>1e6)
      throw new Error('graffiti: expected at [x,y,z], positive width and yaw in degrees');
    const angle=yaw*Math.PI/180, c=Math.cos(angle), s=Math.sin(angle), scale=width/w;
    const normal=[s,-c,0];
    let pass=0, last;
    for (const path of paths) {
      if (path.color!==last) pass++;
      last=path.color;
      const z = scale*(.18+pass*.04);
      const place = ([u,v]) => {
        const x = (u-left-w/2)*scale;
        return [at[0]+x*c+z*s,at[1]+x*s-z*c,at[2]+(top+h-v)*scale];
      };
      function face(points) {
        const [a,b,d]=points;
        const turn=(b[0]-a[0])*(d[1]-a[1])-(b[1]-a[1])*(d[0]-a[0]);
        if (Math.abs(turn)<1e-9) return;
        faces.push({group,fill:path.color,normal,outNormal:normal,corners:(turn>0?points.reverse():points).map(place)});
      }
      const r=path.width/2, pts=path.points.filter(([x,y],i,p)=> !i || x!==p[i-1][0] || y!==p[i-1][1]);
      const rim = ([x,y],a) => [x+r*Math.cos(a),y+r*Math.sin(a)];
      function arc(center,start,delta) {
        const n=Math.ceil(Math.abs(delta)*5/Math.PI);
        for (let i=0;i<n;i++) face([center,rim(center,start+delta*i/n),rim(center,start+delta*(i+1)/n)]);
      }
      if (pts.length===1 || (pts.length===2 && Math.hypot(pts[1][0]-pts[0][0],pts[1][1]-pts[0][1])<.03)) {
        arc(pts[0],0,2*Math.PI);
        continue;
      }
      let previous;
      for (let i=1;i<pts.length;i++) {
        const a=pts[i-1], b=pts[i], dir=Math.atan2(b[1]-a[1],b[0]-a[0]), l=dir-Math.PI/2, right=dir+Math.PI/2;
        face([rim(a,l),rim(b,l),rim(b,right),rim(a,right)]);
        if (i===1) arc(a,right,Math.PI);
        else {
          const delta=Math.atan2(Math.sin(dir-previous),Math.cos(dir-previous));
          arc(a,previous+(delta>0?-1:1)*Math.PI/2,delta);
        }
        if (i===pts.length-1) arc(b,l,Math.PI);
        previous=dir;
      }
    }
  }
  return faces;
}
