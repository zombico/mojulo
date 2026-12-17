import {LIVE} from '../era/water-live.js';

// Place one north-first patch on the native grid, aligned to a welded ford.
// Coordinates are sample centres. Keep the falling sheet outside the clip.
export function localWaterPlan(field,settings){
  const motion=field?.dressing?.motion,fall=motion?.fall;
  const mouth=motion?.mouths?.find(m=>!fall||Math.abs(m[2]-fall.landing[1])<.001);
  if(!motion?.line?.length)throw Error('Local water requires a connected GeoCube river');
  const {dx:cell,x0,y0}=field;
  if(!(cell>=.125&&cell<=2))throw Error('Unsupported water grid spacing');
  const rowNorth=motion.line.at(-1)[1]>motion.line[0][1];
  const nearest=v=>motion.line.reduce((a,b)=>Math.abs(a[1]-v)<Math.abs(b[1]-v)?a:b);
  // Sample the authored slope in grid order even when the river runs north.
  function connect(plan){
    const rows=[];
    for(let j=0;j<plan.ny;j++){
      const y=plan.north-j*cell;
      let [x,,z]=nearest(y);
      for(let n=1;n<motion.line.length;n++){
        const a=motion.line[n-1],b=motion.line[n];
        if(a[1]===b[1]||(y-a[1])*(y-b[1])>0)continue;
        const t=(y-a[1])/(b[1]-a[1]);
        x=a[0]+t*(b[0]-a[0]);z=a[2]+t*(b[2]-a[2]);break;
      }
      rows.push([x,z]);
    }
    const half=Math.max(cell,motion.half??plan.width);
    const upstream=rowNorth?plan.ny-1:0;
    const [x]=rows[upstream];
    if(x<plan.west||x>plan.east)throw Error('River inlet exceeds local water budget');
    plan.river={rows,half,upstream,speed:Math.min(1.4,(motion.speed??3)*.25)};
    plan.drain=[rows[plan.drain[1]][0],plan.drain[1],half];
    return plan;
  }
  // River-only reaches use the same bed and source budget as a ford.
  function river(){
    // On a two-point reach both endpoints may lie outside the grid.
    const mid=motion.line.length>>1;
    const a=motion.line[mid],b=motion.line[(motion.line.length-1)>>1];
    const [x,y,level]=a.map((v,k)=>(v+b[k])*.5);
    const nx=Math.min(80,field.nx),ny=Math.min(45,field.ny);
    const i=Math.max(0,Math.min(field.nx-nx,Math.round((x-x0)/cell)-(nx>>1)));
    const j=Math.min(field.ny-1,Math.max(ny-1,Math.round((y-y0)/cell)+(ny>>1)));
    const west=x0+i*cell,north=y0+j*cell,east=west+(nx-1)*cell,south=north-(ny-1)*cell;
    const inletY=rowNorth?south+cell:north-cell;
    const inlet=nearest(inletY),outlet=nearest(rowNorth?north:south);
    if(nx<6||ny<6||[inlet[0],outlet[0],x].some(v=>v<west||v>=east)||y<south||y>=north)
      throw Error('River exceeds local water budget');
    const width=Math.max(cell,motion.half??cell*2);
    return connect({i,j,nx,ny,cell,west,north,east,south,at:west,source:[inlet[0],inletY,width],
      drain:[outlet[0],rowNorth?0:ny-1,width],level,rate:0,
      width,fall:false,strike:[x,y],settings});
  }
  if(!mouth)return river();
  const [start,bank,y,half]=mouth,at=fall?.landing[0]??start;
  const i=Math.max(0,Math.floor((at-x0)/cell)-1);
  const nx=Math.min(88,field.nx-i,Math.ceil((bank+14-x0)/cell)-i+1);
  const ny=Math.min(45,field.ny),j=Math.min(field.ny-1,Math.max(ny-1,Math.round((y-y0)/cell)+(ny>>1)));
  const west=x0+i*cell,north=y0+j*cell,east=west+(nx-1)*cell,south=north-(ny-1)*cell;
  const row=rowNorth?0:ny-1;
  const outlet=nearest(north-row*cell);
  if(nx<6||ny<6||y<=south+cell||y>=north-cell||bank>east-cell||outlet[0]<west||outlet[0]>east)
    return river();
  const width=fall?.half??half;
  return connect({i,j,nx,ny,cell,west,north,east,south,at,source:[at+cell,y,Math.max(cell,width*.76)],
    drain:[outlet[0],row,Math.max(cell*2,half)],level:fall?.landing[2]??nearest(y)[2],
    rate:Math.min(12,2*width*LIVE.discharge),width,fall:!!fall,
    strike:fall?.pool??[(start+bank)*.5,y],settings});
}
