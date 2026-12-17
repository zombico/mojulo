// Unit spray. Local x crosses the midrib, t travels from stalk to tip.
export const leaves=Array.from({length:14},(_,i)=>{
  const side=i%2?1:-1,rank=Math.floor(i/2),a=side*(1.31-.106*rank+.05*Math.sin(i*5));
  const L=.435-.004*rank*rank, W=.225*L;
  const s=Math.sin(a),c=Math.cos(a),y=.046+.046*i,tone=.81+.17*Math.cos(i*13.7);
  const lift=.118*Math.sin(i*2.3);
  const run=Math.sqrt(1-(lift/L)**2);
  return {s,c,L,W,y,tone,lift,run,point:(x,t)=>[.5+x*W*c+t*L*s,y-x*W*s+t*L*c]};
});
export async function texture(){
  const size=384,canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  const layers=1,pixels=new Uint8Array(layers*size*size*4);
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  // R/G hold coverage for slots 0..13, B/A hold the corresponding midribs.
  for(const [j,{point}] of leaves.entries()){
    let svg='<svg xmlns="http://www.w3.org/2000/svg" width="384" height="384" viewBox="0 0 1 1">';
    const pts=[];
    for(const sign of [1,-1])for(let i=0;i<=80;i++){
      const t=sign>0?i/80:1-i/80;
      pts.push(point(sign*Math.sqrt(4*t*(1-t))*(.78+.20*Math.cos(31.416*t)),t));
    }
    svg+='<polygon points="'+pts.join(' ')+'" fill="black"/><polyline points="'+[point(0,0),point(0,.94)].join(' ')+'" stroke="white" stroke-width=".005"/>';
    const img=new Image();
    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg+'</svg>');
    await img.decode();
    ctx.clearRect(0,0,size,size);
    ctx.drawImage(img,0,0);
    const data=ctx.getImageData(0,0,size,size).data;
    for(let i=0;i<data.length;i+=4){
      if(data[i+3]<128)continue;
      const offset=i+(j>>3),bit=1<<(j&7);
      pixels[offset]|=bit;
      if(data[i]>127)pixels[offset+2]|=bit;
    }
  }
  return {size,layers,pixels};
}
export function mesh(mode){
  const v=[];
  for(const [j,l] of (mode===1?leaves:[null]).entries())for(const i of [0,1,2,0,2,3]){
    const x=i===0||i===3?-1:1,t=i>=2?1:0;
    if(mode===1){
        const [a,b]=l.point(x,t*l.run);
        v.push(a-.5,b,t*l.lift+x*.022*Math.cos(j),1,x,t,l.tone,j);
    }else if(mode===4)v.push(.225*x,t-.5,0,4,x,t,1,0);
    else v.push(x*.5,t,0,mode,.5+x*.5,t,1,0);
  }
  return new Float32Array(v);
}
