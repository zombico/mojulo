import { paint as soft } from './soft.js';
import { softBrush } from '../../lib/graph/paint-2d/soft-brush.js';
import { mulberry32 } from '../../lib/graph/city/plan/dice.js';

export function paint(canvas,save){
 soft(canvas,()=>{});
 save();
 const ctx=canvas.getContext('2d'),layer=ctx.getImageData(0,0,canvas.width,canvas.height);
 const {dab}=softBrush(layer,2);
 const {sample}=softBrush({width:layer.width,height:layer.height,data:layer.data.slice()},2);
 const rnd=mulberry32(7113),R=(a,b)=>a+rnd()*(b-a);
 const mix=(a,b,t)=>a.slice(0,3).map((c,i)=>c+(b[i]-c)*t);
 const pearl=[255,244,207],peach=[255,209,155],blue=[73,81,116];
 // Leave some tooth in newly worked areas.
 function checkpoint(){
  const paper=ctx.getImageData(0,0,canvas.width,canvas.height).data;
  for(let k=0;k<paper.length;k+=4){
   if(layer.data[k]===paper[k]&&layer.data[k+1]===paper[k+1]&&layer.data[k+2]===paper[k+2])continue;
   const grain=(rnd()+rnd()-1)*9;
   for(let i=k;i<k+3;i++)layer.data[i]+=grain;
  }
  ctx.putImageData(layer,0,0);
  save();
 }
 // Lay a common half-tone over both sides of part of a contour.
 function lose(x,y,u,v,w,colour,flow=.7){
  const angle=Math.atan2(v-y,u-x),len=Math.hypot(v-y,u-x);
  for(let i=0;i<2.3*len/w*20;i++){
   const t=rnd(),d=R(-.64,.64)*w,fade=Math.sin(t*Math.PI);
   const px=x+(u-x)*t-Math.sin(angle)*d,py=y+(v-y)*t+Math.cos(angle)*d;
   dab(px,py,w*R(.48,1.65),mix(colour,sample(px,py),.09),{flow:flow*fade*.25,angle:angle+R(-.37,.37),aspect:R(.26,.68)});
  }
 }
 // Snow dissolves in the sun, shaded saddles turn into the same blue as the rock.
 for(const a of [[554,98,604,158,14,[255,232,187]],[580,134,638,199,12,[253,217,166]],
  [434,172,484,199,10,[248,214,171]],[663,170,724,207,18,[255,225,177]],
  [984,242,1032,220,12,[255,215,162]],[1082,206,1139,232,15,[255,216,173]],
  [192,222,227,250,10,[248,202,156]],[242,247,290,245,12,[239,199,166]],
  [837,257,905,271,11,[255,217,164]],[474,193,520,221,10,[164,154,156],.28],
  [512,148,522,211,10,[133,143,164]],[415,203,457,244,10,[138,130,148]],
  [548,162,567,237,11,[121,113,143]],[620,213,659,256,12,[157,140,153],.21]])lose(...a);
 // Thread cloud through the saddles, passing both behind and in front of rock.
 function vapour(x,y,w,h,colour,alpha){
  for(let i=0;i<145;i++){
   const t=R(-1,1),d=1-t*t;
   dab(x+t*w,y-t*h*.6+R(-h,h)*d,w*R(.08,.48),colour,{aspect:R(.4,1.6)*h/w,angle:R(-.14,.025),flow:alpha*d*R(.07,.24)});
  }
 }
 vapour(330,233,119,13,[251,205,171],.40);
 vapour(452,213,91,8,[255,223,184],.25);
 vapour(593,149,59,5,pearl,.42);
 vapour(754,235,139,12,[255,223,179],.52);
 vapour(948,268,95,9,[255,209,169],.4);
 vapour(1052,238,58,5,pearl,.29);
 checkpoint();
 // Recover a few crags with broken touches across the grain.
 function catchLight(x,y,u,v,r,colour,strength){
  const angle=Math.atan2(v-y,u-x);
  for(let i=0;i<Math.hypot(v-y,u-x)*2;i++){
   const t=rnd(),q=R(-r,r),f=Math.sin(t*Math.PI);
   if(Math.sin(t*23+x)<-.48)continue;
   const px=x+(u-x)*t+q,py=y+(v-y)*t+R(-r,r);
   dab(px,py,R(.45,2.6)*r,colour,{flow:R(.25,.95)*strength*f,angle:angle+R(-.42,.43),aspect:R(.13,.46)});
  }
 }
 for(const [x,y,dx,dy,size] of [[552,99,-17,29,1],[532,128,-20,14,.78],[435,172,-14,25,.8],[660,169,-21,24,.93],[386,214,-24,12,.72],[1010,220,-28,25,.57],[192,223,-16,21,.7],[849,249,-13,10,.53],[1091,201,-8,13,.67]]){
  catchLight(x,y,x+dx,y+dy,1.55*size,blue,.88);
  catchLight(x+1,y,x+dx*.42+1,y+dy*.42,1.24*size,pearl,.97);
  for(let i=0;i<27;i++){
   const t=R(.13,1.3),u=x+dx*t+R(-3,12)*size,v=y+dy*t+R(0,11)*size;
   catchLight(u,v,u+R(-12,3)*size,v+R(2,18)*size,R(.45,1.35)*size,rnd()<.4?[203,207,221]:blue,.62);
  }
 }
 for(const [x,y,dx,dy] of [[559,112,9,21],[582,151,15,23],[440,183,12,18],[486,201,24,10],[672,199,17,26],[708,215,10,15],[1018,238,14,14],[203,239,13,11]]){
  for(let i=0;i<29;i++){
   const t=rnd(),u=x+dx*t+R(-6,5),v=y+dy*t+R(-6,10);
   catchLight(u,v,u+R(-2,6),v+R(2,10),R(.43,1.25),rnd()<.72?pearl:[184,99,67],.8);
  }
 }
 vapour(510,204,90,5,[243,200,174],.28);
 vapour(705,218,105,4,peach,.26);
 checkpoint();
 // Pull lake glare through the canvas. Break the straight stay in two places.
 lose(815,455,791,511,5,[239,208,166],1);
 lose(789,504,766,550,6.5,[255,237,188],1);
 lose(760,550,794,555,5,[252,218,155],.88);
 lose(813,458,825,443,4,[255,230,177],.83);
 lose(834,463,851,517,5,[241,194,139],.87);
 lose(849,516,867,557,4,[249,184,110],.89);
 lose(823,559,857,552,4,[253,201,128],.94);
 lose(825,474,826,496,3,[235,179,122],.65);
 lose(824,530,824,548,2.5,[223,143,81],.83);
 lose(783,442,815,432,3,[244,188,131],.75);
 vapour(767,539,37,4,pearl,.59);
 vapour(846,509,32,2.2,pearl,.42);
 for(let i=0;i<155;i++){
  const a=rnd(),x=821-43*a,y=455+90*a;
  dab(x+R(-4,6),y,R(1,9),pearl,{flow:.13,angle:-1.2,aspect:.64});
 }
 dab(781,535,36,pearl,{flow:.34});
 checkpoint();
 // The edge returns in separated stretches. Bow the strokes with the wind.
 const umber=[120,68,49], rust=[196,66,25],cream=[255,251,214];
 function thread(points,colour,r,flow){
  for(let i=1;i<points.length;i++){
   const [x,y]=points[i-1],[u,v]=points[i],n=Math.ceil(Math.hypot(u-x,v-y)*1.35);
   for(let j=0;j<n;j++){
    const t=j/n,pressure=Math.sin(Math.PI*(i-1+t)/(points.length-1));
    const a=x+(u-x)*t+R(-.31,.31),b=y+(v-y)*t+R(-.33,.33);
    dab(a,b,r*R(1.05,1.95),colour,{flow:flow*pressure*R(.19,.63),angle:Math.atan2(v-y,u-x),aspect:R(.41,.94)});
   }
  }
 }
 thread([[830,461],[835,477],[840,491],[849,511]],rust,2.1,.42);
 thread([[832,470],[837,488],[842,499]],umber,.87,.62);
 thread([[831,463],[835,478],[843,496]],peach,.67,.87);
 for(let i=0;i<60;i++){
  const t=rnd(),y=515+35*t,x=846+14*t+3*Math.sin(t*Math.PI);
  dab(x+R(-6,2),y,R(2,6),[228,91,28],{flow:.36,angle:1.2,aspect:.63});
 }
 thread([[853,520],[858,535],[864,549],[859,549.7],[844,552]],rust,1.28,.61);
 thread([[858,532],[864.5,549],[853,551]],cream,.68,.95);
 thread([[831,542],[848,539],[857,536]],pearl,.86,.52);
 thread([[829,556],[838,553],[851,551]],umber,.72,.57);
 thread([[823.5,440],[819,455],[813,471]],umber,.78,.73);
 thread([[806,486],[798,502],[793,512]],umber,.86,.57);
 thread([[797,504],[790,515],[786,521]],cream,1.7,.51);
 thread([[767,548],[774,552],[793,554]],peach,1.65,.66);
 thread([[781,553],[808,558],[824,559]],umber,1.19,.68);
 thread([[799,554],[817,557],[821,556]],pearl,.81,.87);
 thread([[823,486],[821,511],[823,530]],umber,1.06,.47);
 thread([[825,548],[825,562]],umber,.93,.55);
 // Curved bands of shade and reflected light sweep out from the mast.
 for(const [x,y,w] of [[821,477,9],[821,507,22],[820,529,34],[819,548,34]]){
  for(let i=0;i<12;i++){
   const v=y+R(-1.5,1.5),d=w*R(.52,1.16);
   thread([[x,v],[x-d*.5,v-.024*d],[x-d,v-.24*d]],i<6?[163,87,49]:pearl,R(.7,2.2),.048);
  }
  thread([[x,y-1.5],[x-w*.4,y-2],[x-w*.95,y-.24*w-1]],cream,.8,.39);
 }
 thread([[823,439],[819,443],[807,462]],cream,1.1,.68);
 thread([[792,438],[801,434],[809,433],[817,436],[824,435]],rust,1.8,.84);
 thread([[802,435],[812,433],[823,434]],umber,.64,.92);
 thread([[813,432],[820,433],[824,433]],pearl,.56,.84);
 for(const [x,y] of [[774,538],[757,548],[792,515],[837,488],[855,515],[868,548],[810,482],[831,552],[846,543]]){
  catchLight(x-4,y,x+4,y-.4,.83,cream,.94);
 }
 checkpoint();
}
