import { paint as reviewed } from './review.js';
import { softBrush } from '../../lib/graph/paint-2d/soft-brush.js';
import { mulberry32 } from '../../lib/graph/city/plan/dice.js';

export function paint(canvas,save){
 reviewed(canvas,()=>{});
 save();
 const ctx=canvas.getContext('2d'),layer=ctx.getImageData(0,0,canvas.width,canvas.height);
 const base=layer.data.slice();
 function recover(weight){
  for(let k=0;k<base.length;k+=4){
   const a=weight((k/4%canvas.width)/2,Math.floor(k/4/canvas.width)/2);
   for(let i=k;i<k+3;i++)layer.data[i]+=a*(base[i]-layer.data[i]);
  }
 }
 const {dab,stroke,sample}=softBrush(layer,2);
 const checkpoint=()=>{ctx.putImageData(layer,0,0);save()};
 const rnd=mulberry32(552), R=(a,b)=>a+(b-a)*rnd();
 function blend(n,x0,y0,x1,y1,tip){
  for(let i=0;i<n;i++){
   const x=R(x0,x1),y=R(y0,y1),p=tip(x,y);
   if(!p)continue;
   const [dx,dy,r,flow,aspect=1]=p;
   stroke([[x,y],[x+dx*.5+R(-1,1),y+dy*.5+R(-1,1)],[x+dx,y+dy]],r,{flow,aspect,angle:Math.atan2(dy,dx),pickup:.16});
  }
 }
 // Scumble across the sky, following wind. Leave the birds alone.
 blend(4200,0,0,1200,228,(x,y)=>{
  if(x>808&&x<950&&y>130&&y<185 || y>202-Math.max(0,106-Math.abs(x-552)*1.3))return;
  return [R(-35,35),R(-6,5),R(4,16),.24,.66];
 });
 const sun=[255,220,162],ice=[255,247,216];
 for(const [x,y,w,h] of [[203,89,185,24],[133,177,139,10],[1067,68,196,26],[915,201,152,9]]){
  for(let j=0;j<105;j++){
   const t=R(-1,1),v=y+R(-1,1)*h*(1-t*t);
   dab(x+t*w,v,R(12,57),v<y?ice:[204,136,130],{aspect:R(.12,.48),flow:R(.03,.11),angle:-.06});
  }
 }
 dab(790,189,267,sun,{flow:.16});
 checkpoint();
 // Fold sky colour into selected ridges and pull the snow downwards.
 const peaks=[193,268,435,553,659,851,1010,1090];
 blend(11800,124,94,1170,333,(x,y)=>{
  const peak=peaks.reduce((a,b)=>Math.abs(a-x)<Math.abs(b-x)?a:b);
  if(y<Math.min(peak===553?101:peak===659||peak===435?170:212,210)-6 || x<226&&y>250||x<298&&y>325 || x<300&&y<211)return;
  const c=sample(x,y);
  if(c[0]>242&&c[2]>160&&c[1]>201&&y<195 || x>800&&x<960&&y<200)return;
  const length=R(-9,21);
  return [length*Math.min(.77,Math.max(-.77,(x-peak)/52))+R(-4,4),length,R(2,7),R(.12,.31),.73];
 });
 for(const [x,y,w,h] of [[548,103,38,63],[437,174,24,32],[657,174,31,28],[1009,225,26,27],[190,225,14,19]]){
  dab(x+w*.55,y+h*.66,h,sun,{flow:.27,angle:1,aspect:.47});
  for(let i=0;i<58;i++){
   const t=rnd(),u=x+t*w+R(-7,6),v=y+t*h+R(0,13);
   dab(u,v,R(2,12),ice,{angle:R(.65,1.5),aspect:.55,flow:R(.09,.36)});
  }
 }
 blend(5700,0,265,1200,421,(x,y)=>{
  if(x<208+(y-265)*.55||x<299&&y>350||x>1090&&y>388)return;
  return [R(-20,20),R(-8,6),R(4,14),.22,.65];
 });
 for(let j=0;j<220;j++){
  const x=R(255,1020),y=R(302,409)-.11*Math.abs(x-599);
  dab(x,y,R(25,110),[255,209,172],{flow:R(.025,.094),aspect:R(.08,.31),angle:R(-.11,.08)});
 }
 dab(623,389,231,[255,223,182],{flow:.22,aspect:.31});
 recover((x,y)=>y>415?0:y<90?.08:y<270?.33+.11*Math.sin(.032*x):.17);
 checkpoint();
 // Broken foliage with larger lost edges under the boughs.
 blend(2300,0,207,366,523,(x,y)=>{
  if(y<Math.min(282+Math.abs(x-190)*2,208+Math.abs(x-90)*1.8,374+Math.abs(x-278)*1.45,238+x*1.62))return;
  return [R(-8,8),R(-3,8),R(1,5),.31,.91];
 });
 for(const [x,y,w] of [[87,442,46],[155,477,22],[237,474,25],[283,483,22],[325,494,15]]){
  for(let i=0;i<210;i++){
   const t=R(-1,1),h=R(-1,1),u=x+w*t,v=y+w*(.36*h+.26*t*t);
   dab(u,v,R(.9,6),h<-.3?[255,183,68]:[142,63,24],{flow:R(.05,.43),aspect:R(.45,1.2),angle:R(-2,2)});
  }
 }
 blend(1350,0,491,461,544,()=>[R(-8,9),R(-4,4),R(1,4),.25,.72]);
 checkpoint();
 // Broken horizontal colour in the lake. Preserve the sail and its wake.
 blend(11200,0,445,1200,750,(x,y)=>{
  if(x<450&&y<538 || x>745&&x<880&&y<590)return;
  return [R(-32,32),R(-2,2),R(4,16),R(.14,.34),R(.21,.53)];
 });
 for(let i=0;i<1140;i++){
  const t=rnd(),x=R(804,906)+R(-109,109)*t,y=450+t*296;
  if(x>759&&x<873&&y<581)continue;
  dab(x,y,R(3,27),ice,{aspect:R(.06,.35),flow:R(.05,.31)});
 }
 for(let i=0;i<220;i++){
  const x=R(785,880),y=R(586,730);
  dab(x,y,R(2,15),x<828?ice:[247,133,64],{aspect:R(.08,.25),flow:R(.12,.49)});
 }
 recover((x,y)=>y<425?0:y>550?.24:.19);
 checkpoint();
 // Model the cloth with reflected warmth, leaving a few taut edges.
 blend(920,762,444,866,559,(x,y)=>{
  const a=(y-439)/119;
  if(x<825-61*a || x>831+34*a || Math.abs(x-825)<2)return;
  return [R(-4,5),R(-6,5),R(1,4),.31,.83];
 });
 for(let i=0;i<180;i++){
  const a=rnd(),x=821-41*a+R(-3,4),y=457+a*91;
  dab(x,y,2+a*9,ice,{flow:.14,angle:-1.1,aspect:.49});
  dab(821-6*a+R(-3,3),y,2+9*a,[199,111,65],{flow:.034,angle:1.61,aspect:.51});
  dab(831+a*17+R(-4,4),y,1+a*10,[255,179,65],{flow:.058,angle:1.3,aspect:.48});
 }
 dab(811,511,67,[255,207,124],{flow:.11});
 blend(255,753,561,875,586,()=>[R(-6,6),R(-2,2),R(1,3),.25,.72]);
 for(let i=0;i<145;i++){
  const x=R(697,957),y=R(580,744);
  dab(x,y,R(1,6),[255,252,213],{aspect:R(.13,.51),flow:R(.35,.93)});
 }
 // Restore the tooth of the support over areas worked with wet colour.
 for(let i=0;i<layer.data.length;i+=4){
  const d=(rnd()+rnd()-1)*8;
  for(let k=i;k<i+3;k++)layer.data[k]+=d;
 }
 checkpoint();
}
