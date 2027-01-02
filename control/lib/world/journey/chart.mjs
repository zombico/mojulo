// A plan drawing from the measured state, with independently editable layers.
import {paintingEdition} from '../../graph/visual-development/edition.js';
export async function chart({season,world},{route,state},verifyFile){
  const winter=season==='winter',w=640,h=384;
  const X=x=>Math.round(52+x*524/(route.exit+3)),Y=y=>Math.round(190+y*30);
  const layers=[];
  function layer(id){layers.push({id,marks:[]})}
  function mark(points,color,width){layers.at(-1).marks.push({tool:width?'brush':'fill',color,points,...(width?{width}:{})})}
  function diamond(x,y,r,c){mark([[x-r,y],[x,y-r],[x+r,y],[x,y+r]],c)}
  const ink='#172e3f',snow='#e2ebdc',sun='#f6c758';
  layer('banks');
  for(const side of [0,1]){
    const bank=X(side?route.exit:route.entry),edge=side?w:0;
    mark([[edge,0],[bank-10,0],[bank+7,67],[bank,134],[bank,243],[bank-8,302],[bank+9,h],[edge,h]],winter?snow:'#adbe94');
    for(let i=0;i<8;i++)diamond(side?602:28,24+i*46,13,ink);
  }
  layer('current');
  for(let i=0;i<30;i++){
    const x=X(6)+(37*i)%(X(route.exit)-X(6)-18),y=(57*i)%365;
    mark([[x,y],[x-2,y+14],[x+2,y+18]],'#86bdc4',2);
  }
  layer('bridge');
  for(const d of [-1,1])mark([[X(5),190+d*54],[X(route.exit),190+d*54]],ink,6);
  for(let x=5;x<route.exit;x+=.5)mark([[X(x),141],[X(x),239]],'#c28c56',8);
  layer('shrine');
  const [x,y]=route.shrine;
  diamond(X(x),Y(y),20,ink);diamond(X(x),Y(y),14,state.discovery?sun:'#a03922');
  layer('guards');
  for(const g of route.stations){
    const done=state.cleared.includes(g.name);
    diamond(X(g.x),190,13,ink);diamond(X(g.x),190,9,done?'#98c8b0':'#d44025');
  }
  layer('traveller');
  const [a,b]=state.position;
  diamond(X(a),Y(b),11,ink);diamond(X(a),Y(b),8,'#fff5d4');
  return paintingEdition({rehearse:{study:'painting',painting:{w,h,finish:0,paper:winter?'#477792':'#28616b',layers}}},undefined,verifyFile);
}
