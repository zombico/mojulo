import { paint as original } from './paint.js';
import { paintingOps, edge } from '../../lib/graph/paint-2d/operations.js';
import { mulberry32 } from '../../lib/graph/city/plan/dice.js';

export function paint(canvas,save){
 original(canvas,()=>{});
 save();
 const ctx=canvas.getContext('2d');
 ctx.setTransform(2,0,0,2,0,0);
 const rnd=mulberry32(7131), R=(a,b)=>a+(b-a)*rnd(), pick=a=>a[Math.floor(rnd()*a.length)];
 const {fleck,within,mass,wash}=paintingOps(ctx,rnd);
 const broken=(p,k=.09)=>edge(p,k,rnd,1);
 // Fracture the bank into interlocking shelves with a narrow wet edge.
 function slab(x,y,w,h,s){
  const pt=(u,v)=>[x+w*u,y+h*v];
  const rim=broken([pt(0,.33),pt(.46,.02),pt(.71,0),pt(1,.31)],.085);
  const lip=broken([rim[0],pt(s,.45),pt(.84,.36),rim.at(-1)],.07);
  const side=[...lip,...broken([pt(.94,.83),pt(.73,.92),pt(.28,1),pt(.08,.81),rim[0]])];
  mass(side,wash(x,y,x+w*.12,y+h,'#6b5755','#2c3540','#0c2430'));
  within(side,()=>{
   mass([pt(s,.45),pt(1,.26),pt(.87,.8),pt(s+.1,.89)],'#9e6c52',.37);
   for(let i=0;i<w*h*.08;i++)fleck(...pt(rnd(),rnd()),R(-4,9),R(-2,2),R(.2,2),pick(['#c78e66','#071c26','#41606b']),R(.15,.55));
   for(let i=0;i<5;i++){
    const u=rnd();
    mass(broken([pt(u,.32),pt(u+.04,.7),pt(u-.12,1),pt(u+.08,.69)]),'#101d27',.8);
   }
  });
  const top=[...rim,...lip.reverse()];
  mass(top,wash(x,y,x+w,y,'#464347','#946451','#e9a660'));
  within(top,()=>{
   for(let i=0;i<w*h*.13;i++)fleck(...pt(rnd(),rnd()*.5),R(-6,10),R(-3,2),R(.2,2),pick(['#ffe796','#96553a','#202d37']),R(.13,.68));
  });
  for(const [u,v] of rim) if(rnd()<.35)fleck(u,v,3,-.6,.55,'#ffd48b',.8);
 }
 for(const rock of [[-21,483,112,45,.64],[52,499,102,41,.36],[135,484,94,48,.54],[205,506,69,27,.32],[258,493,69,37,.52],[306,509,56,21,.59],[342,515,68,15,.28],[121,520,51,19,.49],[13,516,72,18,.36],[192,519,45,17,.6]])slab(...rock);
 for(let i=0;i<52;i++){
  const x=R(0,414),y=532+4*Math.sin(x/77)+R(-5,2);
  slab(x,y,R(4,31),R(2,10),rnd()*.5+.2);
 }
 for(let i=0;i<630;i++){
  const x=R(0,455),y=538+4*Math.sin(x/77)+R(-2,15);
  fleck(x,y,R(3,38),R(-.6,.6),R(.2,1.3),pick(['#081e29','#103342','#56828a','#ffcd83']),R(.18,.76));
 }
 save();
 // Draw long connected folds under the snowfields, splitting at outcrops.
 function fold(x,y,dx,dy,w,hot,alpha){
  const a=R(.24,.54), bend=R(-.22,.22)*w;
  const ridge=broken([[x,y],[x+dx*a+bend,y+dy*a],[x+dx*.75-bend,y+dy*.75],[x+dx,y+dy]],.055);
  for(const dir of [-1,1]){
   const c=hot?(dir<0?'#823e41':'#fff4bb'):(dir<0?'#323454':'#c4d3ea');
   const face=[...ridge,...broken([[x+dx*.67+w*dir*.6,y+dy*.69],[x+dx*a+w*dir,y+dy*a],[x,y]],.09)];
   mass(face,wash(x,y,x+dx,y+dy,c,c,c+'00'),alpha);
   within(face,()=>{
    for(let i=0;i<42;i++){
     const t=rnd(),u=x+dx*t+R(-w,w),v=y+dy*t;
     fleck(u,v,dx*.19+R(-2,2),dy*.16,R(.2,2.2),pick([c,'#ffedcd','#5d5066']),alpha*rnd()*(1-t));
    }
   });
  }
 }
 const bank=ctx.getImageData(0,0,canvas.width,canvas.height);
 function ridgeStudy(trial){
 for(let [x,y,u,v,w,light] of [[508,154,-34,100,21,0],[514,170,-8,104,18,0],[446,180,36,79,9,1],[552,105,-29,139,18,0],[557,113,60,157,14,1],[574,168,27,103,16,1],[660,176,59,146,17,1],[673,225,14,121,20,0],[706,223,48,111,12,1],[1087,203,-16,71,12,0],[267,235,-28,63,10,0]]){
  if(!trial&&x===673){u=-29;v=75}
  fold(x,y,u,v,w,light,.66);
  for(let j=0;j<14;j++){
   const t=R(.11,.75);
   fold(x+u*t+R(-w,w)*t,y+v*t,u*R(.24,.64),v*R(.28,.65),R(1,w*.58),light,R(.16,.65));
  }
 }
 }
 ridgeStudy(true);
 save();
 ctx.putImageData(bank,0,0);
 ridgeStudy(false);
 const edited=ctx.getImageData(0,0,canvas.width,canvas.height);
 for(let i=0;i<edited.data.length;i+=4){
  const y=Math.floor(i/4/canvas.width)/2;
  const weight=.54*Math.min(1,Math.max(0,(313-y)/91));
  for(let k=i;k<i+3;k++)edited.data[k]=bank.data[k]+weight*(edited.data[k]-bank.data[k]);
 }
 ctx.putImageData(edited,0,0);
 save();
 // A dark meniscus under the keel, broken by foam at the bow.
 mass(broken([[765,576],[793,577],[858,574],[852,582],[817,586],[790,584]]), '#172b36',.88);
 for(let i=0;i<330;i++){
  const t=rnd(),x=R(770,851);
  fleck(x,580+t*11+1.4*Math.sin(x*.23),R(3,17),R(-1.1,.35),R(.3,1.5),pick(['#0c2934','#193745','#9b4831']),.85*(1-t));
 }
 for(const [x,y,len,rise] of [[864,576,184,19],[864,576,115,7],[780,580,137,6],[867,577,90,16]]){
  for(let j=0;j<300;j++){
   const t=rnd(),a=1-t;
   const u=x-len*t,v=y+rise*t+Math.sin(t*17)+R(-1.3,1.3)*(1+t);
   fleck(u,v,R(1,16),R(-1,0),R(.18,.95),pick(['#ffefbc','#ffffec','#fffcde','#6196a2']),a*.81);
  }
 }
 for(let i=0;i<58;i++){
  const t=rnd();
  fleck(860+13*t,576-3*Math.sin(t*3.14)+R(-2,2),R(1,4),R(-1,1),R(.1,.65),'#fffce5',rnd());
 }
 // A narrow lit rail and two ports provide a scale cue.
 fleck(759,567,59,4,.68,'#ffe6a0');
 fleck(812,571,56,-7,.74,'#fff6cd');
 for(const x of [794,802,810])mass([[x,569],[x+1.5,567],[x+6,566.7],[x+6.5,569]],'#e3b074',.89);
 fleck(824,438,0,130,.81,'#562d29');
 fleck(825,438,.6,124,.5,'#ffde8e');
 fleck(829,457,36,94,.45,'#ffefbf');
 fleck(768,550,54,9,1.15,'#673932');
 save();
 // Feather the cut edge of the high clouds. Keep clear sky over the summit.
 const skyBefore=ctx.getImageData(0,0,canvas.width,400);
 for(const [x,y,w,h] of [[-31,123,212,19],[43,113,137,22],[122,110,187,27],[177,94,101,24],[232,106,112,21],[294,108,87,10],[29,187,181,11],[131,183,127,13],[927,87,189,18],[1048,69,183,28],[1120,37,169,20]]){
  for(let i=0;i<28;i++){
   const t=rnd(),u=x+t*w,v=y-h*Math.sin(t*3.14)*R(.35,1.16),r=R(.06,.32)*w,b=R(.1,.5)*h;
   const shade=wash(u,v-b,u,v+b,'#fff5c7','#ffc591','#c28687','#91809a00');
   mass(broken([[u-r,v+b*.7],[u-r*.3,v-b*.4],[u,v-b],[u+r*.45,v-b*.69],[u+r,v],[u+r*2,v+b*.12],[u,v+b]],.14),shade,R(.08,.34));
   for(let j=0;j<5;j++)fleck(u+R(-r,r),v+R(-b,b),R(3,42),R(-3,.5),R(.1,1.5),pick(['#ffe3a2','#fff9cb','#886883']),R(.08,.36));
  }
 }
 save();
 // Reflect only the change in cloud colour. Use broken horizontal strips
 // and leave the near bank, wake and sail untouched.
 const sky=ctx.getImageData(0,0,canvas.width,400);
 const water=ctx.getImageData(0,1360,canvas.width,140);
 for(let row=0;row<140;row++){
  const shift=Math.round(R(-72,72)),source=Math.min(399,Math.round(386-row*1.58+R(-20,10)));
  for(let x=0;x<canvas.width;x++){
   const u=x+shift;
   if(u<0||u>=canvas.width||x>1410&&x<1820)continue;
   const i=(source*canvas.width+u)*4,j=(row*canvas.width+x)*4;
   for(let k=0;k<3;k++)water.data[j+k]+=.42*(sky.data[i+k]-skyBefore.data[i+k]);
  }
 }
 ctx.putImageData(water,0,1360);
 for(let i=0;i<450;i++){
  const x=R(897,1080),t=(x-897)/183;
  const h=R(1,7+21*t*t), y=436+5*t;
  const ink=pick(['#213844','#23414a','#284552','#47515a']);
  mass([[x-1.9,y],[x,y-h],[x+1.8,y+.4]],ink,.25+t*.49);
  fleck(x,y,7,0,.44,'#ebbf83',.27);
 }
 save();
}
