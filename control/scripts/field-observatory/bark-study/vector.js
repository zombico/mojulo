export const size=512,diameter=.87;
export function random(){
  let x=41;
  return ()=>((x=Math.imul(x,1664525)+1013904223>>>0)/4294967296);
}
function drawnCracks(){
  const lines=[],rand=random();
  for(let j=0;j<198;j++){
    let x=rand()*size,y=rand()*(size+160)-160;
    const points=[],len=8+Math.floor(rand()*35),drift=rand()*.8-.32;
    for(let i=0;i<len;i++){
      x+=drift+1.8*(rand()-.5)+.8*Math.sin(i*.28+j);y+=4+rand()*3;
      points.push([x,y]);
    }
    lines.push({points,width:.9+rand()*4.3});
  }
  return lines;
}
// Render ridge shoulders, narrow cuts and hairline checks into one SVG mask.
// Duplicate only paths that cross the cylindrical seam.
export function vector(lines,hybrid){
  const rand=random();
  let paths='',fibre='';
  const strokes=new Map();
  for(const {points,width} of lines){
    const pts=points.filter((p,i)=>!hybrid||i%3===0||i===points.length-1);
    const low=Math.min(...pts.map(p=>p[0])),high=Math.max(...pts.map(p=>p[0]));
    for(const shift of [0,...(low<10?[size]:[]),...(high>size-10?[-size]:[])]){
      const d='M'+pts.map(([x,y])=>Math.round(x+shift)+' '+Math.round(y)).join(' ');
      const key=Math.max(.75,Math.round(width*4)/4);
      strokes.set(key,(strokes.get(key)||'')+d);
    }
  }
  for(const [w,d] of strokes)paths+='<path stroke-width="'+w+'" d="'+d+'"/>';
  for(let i=0;i<2800;i++){
    const x=rand()*size|0,y=rand()*size|0;
    fibre+='M'+x+' '+y+'l'+(rand()*4-2).toFixed(1)+' '+(2+rand()*23|0);
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" fill="none" stroke-linecap="round" stroke-linejoin="round">'+
    '<defs><g id="cracks">'+paths+'</g></defs><rect width="512" height="512" fill="#dfdfdf"/>'+
    '<use href="#cracks" x="2" stroke="white"/><use href="#cracks" x="-1" stroke="#777"/><use href="#cracks" stroke="#252525"/>'+
    '<path stroke="#353535" opacity=".21" stroke-width=".72" d="'+fibre+'"/></svg>';
}
export async function readMask(svg){
  const img=new Image(),url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
  try{
    img.src=url;await img.decode();
    const c=document.createElement('canvas');c.width=c.height=size;
    const g=c.getContext('2d');g.drawImage(img,0,0);
    return g.getImageData(0,0,size,size).data;
  }finally{URL.revokeObjectURL(url);}
}
export function noise(x,y){
  const hash=(i,j)=>{let n=Math.imul(i,1597334677)^Math.imul(j,3812015801);n=Math.imul(n^(n>>>16),2246822519);return ((n^(n>>>13))>>>0)/4294967296;};
  const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;
  const a=u*u*(3-2*u),b=v*v*(3-2*v);
  return (1-b)*((1-a)*hash(i,j)+a*hash(i+1,j))+b*((1-a)*hash(i,j+1)+a*hash(i+1,j+1));
}
export async function vectorBark(){
  const svg=vector(drawnCracks(),false),p=await readMask(svg);
  for(let i=0;i<p.length;i+=4){
    const x=i/4%size,y=Math.floor(i/4/size);
    const h=p[i]/255,l=.59+.47*noise(x/13,y/36)+.27*noise(x/2.7,y/8);

    p[i]=(57+103*h)*l;p[i+1]=(43+97*h)*l;p[i+2]=(33+81*h)*l;p[i+3]=255*h;
  }
  return {pixels:p,svgBytes:svg.length};
}
