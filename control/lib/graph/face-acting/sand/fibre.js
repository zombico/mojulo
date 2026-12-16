// One repeatable two-channel tile. Red stores curved fibres, green stores
// the length of the small bundles that form the edge of a lock.
export function bakeFibres(seed=31){
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const tau=2*Math.PI, result=new Uint8Array(512*256*2);
 const tone=Array.from({length:512},()=>rand());
 for(let y=0;y<256;y++)for(let x=0;x<512;x++){
  const u=tau*x/512,v=tau*y/256;
  const path=x+4*Math.sin(v+2*u)+1.6*Math.cos(2*v+5*u)+.6*Math.sin(4*v+13*u);
  const k=Math.floor(path),f=path-k,h=path*tau/512;
  const line=tone[k&511]*(1-f)+tone[(k+1)&511]*f;
  const tuft=.5+.22*Math.sin(13*h)+.17*Math.cos(25*h+.8)+.11*Math.sin(42*h);
  const highlight=Math.pow(.5+.5*Math.sin(5*h+v*2),4);
  const j=2*(y*512+x);
  result[j]=Math.round(24+139*line+40*tuft+34*highlight+12*rand());
  result[j+1]=Math.round(255*(.64*tuft+.36*line));
 }
 return result;
}
