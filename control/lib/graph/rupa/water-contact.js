// Local connectivity for the radial Vayo response. A wet neighbour belongs
// to the same body regardless of the source that filled it. Four neighbours
// prevent a pulse slipping diagonally between touching dry corners.
// 32 rows, two 16-bit halves per row, fit the unused wake sample lanes.
export function waterContact(at,reach,wet){
  const stride=reach/15,rows=new Uint16Array(64);
  const todo=[15+15*32],seen=new Uint8Array(1024);
  while(todo.length){
    const k=todo.pop();
    if(seen[k])continue;
    seen[k]=1;
    const x=k%32,y=k>>5;
    if((x-15)**2+(y-15)**2>240.25)continue;
    if(!wet(at[0]+(x-15)*stride,at[1]+(y-15)*stride))continue;
    rows[y*2+(x>>4)]|=1<<(x&15);
    if(x>0)todo.push(k-1);
    if(x<31)todo.push(k+1);
    if(y>0)todo.push(k-32);
    if(y<31)todo.push(k+32);
  }
  return rows;
}

// Trace the straight +X trail outlet once. A dry sill stops the signal.
// The fall is directional: pool disturbances never trigger a release.
export function spillReach(landing,mouths,cell,wet){
  const [x,y]=landing;
  const mouth=mouths?.find(([,b,v])=>Math.abs(v-y)<.001&&x<b);
  if(!mouth||!(cell>0))return 0;
  const length=mouth[1]-x;
  const n=Math.ceil(length/(cell*.5));
  for(let i=0;i<=n;i++)if(!wet(x+i*length/n,y))return 0;
  return length;
}
