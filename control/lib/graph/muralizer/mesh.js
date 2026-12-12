import { paintMural } from './paint.js';

export function muralFaces(items=[]) {
  if (!Array.isArray(items) || items.length>24) throw new Error('murals: expected up to 24 designs');
  const seen=new Set(), faces=[];
  for (const [index,spec] of items.entries()) {
    const stamps=paintMural(spec);
    const {id,at=[0,0,0],width=12,yaw=0}=spec;
    if (id!==undefined && (typeof id!=='string' || !id.trim())) throw new Error('murals: invalid id');
    const group='mural:'+(id??index);
    if (seen.has(group)) throw new Error('murals: duplicate '+group);
    seen.add(group);
    if (!Array.isArray(at) || at.length!==3 || !Array.from(at).every(v=>Number.isFinite(v)&&Math.abs(v)<=1e9) ||
        !Number.isFinite(width) || width<.001 || width>1e6 || !Number.isFinite(yaw) || Math.abs(yaw)>1e6)
      throw new Error('murals: expected at [x,y,z], positive width and yaw in degrees');
    const angle=yaw*Math.PI/180, c=Math.cos(angle), s=Math.sin(angle), normal=[s,-c,0];
    const scale=width/1200;
    stamps.forEach(({fill,points},i)=>{
      // Keep the entire stack within a tenth of a percent of wall width.
      const depth=scale*(.1+i/stamps.length);
      const corners=points.map(([u,v])=>{
        const x=(u-600)*scale;
        return [at[0]+x*c+depth*s,at[1]+x*s-depth*c,at[2]+(500-v)*scale];
      });
      const [x,y]=points[0];
      for(let j=2;j<points.length;j++){
        const [a,b]=points[j-1],[u,v]=points[j];
        const turn=(a-x)*(v-y)-(b-y)*(u-x);
        if (!turn) continue;
        const tri=[corners[0],corners[j-1],corners[j]];
        faces.push({group,fill,normal,outNormal:normal,corners:turn>0?tri.reverse():tri});
      }
    });
  }
  return faces;
}
