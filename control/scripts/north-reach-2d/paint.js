// North Reach, evening passage. Hand-directed shapes in a 1200 x 750 plane.
import { paintingOps, edge, chargeLayer } from '../../lib/graph/paint-2d/operations.js';
import { newBrush, paperGrain } from '../../lib/graph/paint-2d/index.js';
import { mulberry32 } from '../../lib/graph/city/plan/dice.js';

export function paint(canvas,save){
 const W=1200,H=750,Y=443,S=2;
 canvas.width=W*S;canvas.height=H*S;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 ctx.scale(S,S);
 const rnd=mulberry32(1938), R=(a,b)=>a+rnd()*(b-a), pick=a=>a[Math.floor(rnd()*a.length)];
 const {mass,within,wash,drag,fleck,scatter,glaze,lift}=paintingOps(ctx,rnd);
 const rough=(pts,n=.1,t=2)=>edge(pts,n,rnd,t);
 const rect=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
 const below=(p,y=Y)=>[...p,[p.at(-1)[0],y],[p[0][0],y]];
 const field=(p,c,a=1,k=.08)=>mass(rough([...p,p[0]],k),c,a);
 const sky=rect(0,0,W,Y+1), water=rect(0,Y,W,H-Y);
 const silhouette=[[0,273],[65,243],[130,282],[192,222],[239,251],[268,231],[318,278],[388,212],[415,206],[435,172],[475,191],[510,139],[534,127],[553,97],[575,114],[595,153],[632,197],[661,166],[686,202],[706,194],[750,249],[778,253],[801,286],[851,248],[873,267],[890,255],[924,294],[1012,219],[1048,237],[1090,198],[1145,243],[1200,222]];
 const far=below(silhouette);
 const west=[[0,205],[60,233],[88,259],[141,273],[164,302],[233,319],[292,353],[351,368],[425,397],[506,427],[600,442]];
 const east=[[752,442],[815,414],[902,386],[964,344],[1003,326],[1084,289],[1107,262],[1200,230]];
 const isle=[[0,413],[60,423],[108,431],[148,452],[211,457],[252,475],[301,477],[347,489],[368,508],[408,512],[434,528],[394,532],[297,532],[227,539],[147,538],[93,546],[0,545]];
 const leftMass=[[0,322],[53,354],[112,363],[194,393],[234,432],[274,412],[337,479],[387,517],[0,533]];
 const pineDark='#112f38';
 // I. Keep the silhouette readable with a handful of unbroken values.
 mass(sky,'#efd7b1');mass(water,'#528f96');mass(far,'#978b9e');
 mass(below(west),'#526a80');mass(below(east),'#647788');mass(leftMass,pineDark);mass(isle,pineDark);
 save();
 // II. A blue vault opens into a thin band of apricot light.
 mass(sky,wash(160,-40,310,390,'#285e82','#6c9eb2','#f6cfaf','#ffd889'));
 const bloom=ctx.createRadialGradient(929,237,5,929,237,455);
 bloom.addColorStop(0,'#ffedb3');bloom.addColorStop(.42,'#ffdaa38c');bloom.addColorStop(1,'#ffdc9b00');
 mass(sky,bloom);
 within(sky,()=>{
   scatter(1500,()=>[R(-150,1200),R(0,345),R(12,260),R(-11,4),R(.3,5),pick(['#ffeac5','#fffcec','#437193']),R(.015,.083)]);
   // Swept cloud banks and their warm underside.
   for(const [x,y,w,h] of [[-120,125,547,64],[-88,193,438,28],[688,108,660,69],[862,43,497,47],[390,57,261,12],[665,200,366,19],[947,226,385,24]]){
     const p=rough([[x,y],[x+w*.18,y-h*.17],[x+w*.32,y-h*.29],[x+w*.4,y-h*.59],[x+w*.53,y-h*.52],[x+w*.57,y-h*.88],[x+w*.68,y-h],[x+w*.82,y-h*.64],[x+w,y-h*.36],[x+w*.89,y-h*.15],[x+w*.5,y],[x+w*.25,y+4],[x,y]],.097);
     mass(p,wash(x,y-h,x,y,'#ece3d5','#efb7a5','#ffe5af'),.84);
     within(p,()=>scatter(320,()=>[R(x-w*.15,x+w),R(y-h,y+7),R(.04,.38)*w,R(-7,2),R(1,8),pick(['#a5869f','#fff5cc','#ffbb88','#fff0db']),R(.06,.35)]));
     scatter(66,()=>[R(x-w*.12,x+w*.84),y+R(-7,15),R(5,w*.24),R(-4,0),R(.3,2),pick(['#ffedbf','#ffdfa3','#ffbc92']),R(.14,.72)]);
   }
 });
 const outline=below(rough(silhouette,.122,1));
 const base=wash(520,96,540,431,'#4f5979','#797793','#bd9da2','#ffc8a0');
 mass(outline,base);
 const lit=[
 [[553,94],[565,159],[582,184],[571,218],[621,287],[645,275],[632,190],[604,125]],
 [[658,158],[651,199],[677,244],[676,265],[745,305],[707,174]],
 [[440,163],[431,216],[465,258],[481,211],[476,157]],
 [[523,99],[493,186],[502,224],[527,178]],
 [[197,208],[175,254],[235,311],[267,276],[251,203]],
 [[851,237],[851,286],[905,336],[941,304],[898,231]],
 [[1010,208],[990,253],[1024,277],[1098,322],[1048,203]],
 [[1090,190],[1104,274],[1181,305],[1172,180]]];
 within(outline,()=>{
   for(const p of lit)field(p,wash(540,88,531,305,'#fff4ce','#ffca8b','#e2866e','#c88986'),1,.095);
 });
 mass(below(west),'#526a80');mass(below(east),'#647788');mass(leftMass,pineDark);mass(isle,pineDark);
 save();
 // III. Split the faces into stone, snow and shadow. Striations change direction across ridges.
 within(outline,()=>{
   const dark=['#434e70','#394e6c','#625f80','#867991','#a3a1b6'];
   const light=['#ffeabc','#f39371','#ffb074','#fff8db','#bb6862'];
   for(const p of [
     [[552,95],[528,187],[509,208],[511,241],[449,311],[476,225],[459,194]],
     [[552,101],[548,162],[556,219],[578,291],[531,251],[527,211]],
     [[433,164],[393,255],[399,282],[353,325],[368,252]],
     [[663,160],[618,288],[647,264],[646,240]],
     [[194,212],[92,334],[158,301]],[[1010,207],[932,328],[972,291]]]){
     field(p,wash(0,145,0,338,'#344461','#5b6084','#857b96'),.86,.115);
   }
   for(const [x,y,dx,dy,breadth] of [[554,102,-125,175,57],[530,132,-50,160,37],[545,149,17,137,32],[609,248,-65,65,33],[435,165,-87,108,32],[660,169,-49,132,35],[192,222,-70,86,48],[1014,210,-89,125,59],[850,242,-53,69,28]]){
     for(let i=0;i<300;i++){
       const u=rnd(),x0=x+u*dx+R(-1,1)*breadth*(u+.15),y0=y+u*dy;
       const len=R(.02,.33);
       fleck(x0,y0,dx*len*R(.52,1.2),dy*len,R(.4,5.5),pick(dark),R(.12,.58));
     }
   }
   for(const p of lit){
     const [x,y]=p[0];
     within(rough([...p,p[0]],.04),()=>{
       for(let i=0;i<340;i++){
         const x0=x+R(-30,110),y0=y+R(-6,159);
         fleck(x0,y0,R(2,19),R(6,35),R(.3,3.2),pick(light),R(.18,.85));
       }
     });
   }
   for(const p of [
    [[553,94],[544,151],[548,164],[524,193],[539,157],[523,166],[510,187],[517,155],[484,204],[503,157]],
    [[435,163],[426,202],[410,212],[394,237],[400,218],[370,245],[401,195]],
    [[661,160],[643,205],[630,215],[609,251],[627,204]],[[190,214],[175,247],[154,258],[187,221]],
    [[1012,208],[985,251],[958,270],[992,228]]]){
     field(p,'#bdc6d6',.88,.092);
   }
   for(const [i,p] of lit.entries()){
     const [x,y]=p[0];
     if(i===3)continue;
     field([[x-2,y],[x+9,y+39],[x+21,y+49],[x+17,y+28],[x+49,y+66],[x+33,y+25],[x+77,y+55],[x+64,y-18]],'#ffe8ae',.98,.09);
   }
   for(let i=0;i<420;i++){
     const [x,y]=pick(silhouette),z=R(0,38);
     fleck(x-z*.4+R(-21,18),y+z,-R(2,20),R(4,26),R(.3,1.3),pick(['#f2e1d5','#a4b5ca','#ffe0a6']),R(.15,.75));
   }
   glaze(wash(0,216,0,399,'#ffd69e00','#fbb8a846','#ffd7a3ec'));
 });
 mass(below(west),'#526a80');mass(below(east),'#647788');mass(leftMass,pineDark);mass(isle,pineDark);
 save();
 // IV. Interleave banks. Short vertical strokes shrink to a few pixels near the horizon.
 const folds=[
  [[[100,298],[260,300],[342,328],[391,325],[472,368],[507,371],[654,414],[769,427],[883,446]],'#99899a','#efb995',1.5],
  [[[424,443],[522,421],[637,407],[756,364],[796,362],[872,334],[1003,302],[1200,300]],'#7a788f','#efb899',2],
  [[[0,267],[282,349],[377,347],[487,394],[569,409],[630,432],[805,446]],'#686b86','#d69b87',2],
  [[[483,445],[625,426],[690,410],[812,386],[854,369],[989,333],[1122,310],[1200,219]],'#606d83','#bf938d',3],
  [east,'#415373','#848495',6],
  [west,'#314b69','#858399',5],
  [[[0,282],[106,305],[177,345],[212,343],[286,396],[359,412],[430,431],[512,443]],'#1f435b','#576b80',9],
  [[[841,444],[952,426],[1000,412],[1048,407],[1129,373],[1202,329]],'#284457','#4c6374',9],
  [[[983,444],[1043,432],[1092,424],[1130,412],[1202,394]],'#173b48','#304d59',15]];
 within(sky,()=>{
   for(const [line,c,d,size] of folds){
     const bank=below(rough(line,.075,1),447);
     const top=Math.min(...line.map(p=>p[1]));
     const pigment=wash(0,top,0,445,c,d);
     mass(bank,pigment);
     within(bank,()=>{
       scatter(890,()=>[R(line[0][0],line.at(-1)[0]),R(top,450),R(-18,10),R(3,32),R(.5,4),pick([c,d,'#e7af88']),R(.02,.12)]);
     });
     for(let i=1;i<line.length;i++){
       const [x,y]=line[i-1],[u,v]=line[i];
       for(let k=0;k<u-x;k+=R(.45,1.5)){
         const h=R(.4,1.8)*size;
         const foot=y+(v-y)*k/(u-x)+size*.36;
         fleck(x+k,foot-h,.4,h*1.6,h*R(.09,.24),pigment,.87);
       }
     }
   }
   for(let i=0;i<24;i++)drag([[R(120,340),R(423,449)],[555,R(427,446)],[R(780,1100),R(432,452)]],R(1,6),'#ffcb99',R(.12,.38));
 });
 for(let i=0;i<100;i++){
   const x=R(405,830);
   fleck(x,439-R(1,9),R(3,135),0,R(.3,1.3),'#fff1c5',R(.2,.55));
 }
 // The distant silhouette is a group of flecks on a shared horizontal.
 for(let i=0;i<100;i++){
   const x=R(627,742), h=R(2,10)*Math.sin((x-627)*.027);
   fleck(x,442-h,-.3,h+3,1.3,'#826879',.72);
 }
 mass(water,wash(0,Y,0,H,'#ebbd97','#8ca9a0','#337f88','#16516a'));
 const reflected=document.createElement('canvas');
 reflected.width=canvas.width;reflected.height=canvas.height;
 reflected.getContext('2d').drawImage(canvas,0,0);
 const under=ctx.getImageData(0,0,450*S,560*S);
 mass(leftMass,pineDark);mass(isle,pineDark);
 save();
 ctx.putImageData(under,0,0);
 // V. Pull down a broken mirror of the already painted pigments.
 within(water,()=>{
   for(let row=0;row<(H-Y)*S;row++){
     const z=row/S, distance=z/(H-Y);
     const offset=Math.sin(z*.42)*distance*9+R(-.5,.5)*(3+distance*52);
     ctx.globalAlpha=.66-.42*distance;
     ctx.drawImage(reflected,0,Math.floor((Y-z*1.13-2)*S),W*S,1,offset-28,Y+z,W+56,1/S);
   }
   ctx.globalAlpha=1;
   const path=wash(605,0,1075,0,'#ffd59400','#ffc87682','#ffda9a','#fcb96861','#ffc78900');
   mass(water,path,.37);
   for(let i=0;i<5000;i++){
     const d=rnd(),y=Y+307*d,x=R(-40,W);
     const warm=Math.abs(x-837+R(-130,130))<92;
     const length=R(3,44)*(.25+2*d);
     const palette=warm?['#fff2b3','#ffcca0','#ffe1a7','#ac9d99']:d<.21?['#e7c4a5','#fcdba5','#878498','#667b8b']:['#bbd0bb','#36808c','#669ea0','#1c5e72','#325774'];
     fleck(x,y,length,R(-1,1)*(d+.1),R(.15,1.6)*(.35+1.65*d),pick(palette),R(.16,.66));
   }
   for(let i=0;i<155;i++){
     const d=rnd(),y=Y+290*d,x=R(-40,1140);
     drag([[x,y],[x+R(15,37),y-1],[x+R(42,148),y+R(-2,1)]],R(.6,4)*(d+.1),pick(['#19566b','#7bb4ae','#fff1bf']),R(.15,.52));
   }
   for(let i=0;i<250;i++){
     const d=rnd(), x=R(747,953)+R(-130,130)*d;
     fleck(x,445+258*d,R(3,15)*(1+d),0,R(.25,1.8),'#ffe2a2',R(.22,.76));
   }
   // The near bank and its descending reflection.
   for(let i=0;i<220;i++){
     const z=i*.85, x=421*Math.exp(-z/84)+R(-52,38);
     fleck(-80,530+z,x+80,0,R(.8,4),'#0c2c40',.84*(1-z/200));
   }
   for(let i=0;i<1700;i++){
     const x=R(-65,425),d=rnd(),y=526+d*(192-.4*x);
     fleck(x,y,R(6,94),R(-1.6,1.6),R(.3,3.8),pick(['#102f43','#204658','#0c3342','#519499','#799c9a']),R(.16,.77)*(1-d*.75));
   }
 });
 const clean=ctx.getImageData(0,0,450*S,560*S);
 mass(leftMass,pineDark);mass(isle,pineDark);
 save();
 ctx.putImageData(clean,0,0);
 // VI. Near shore. Stacked, uneven gestures imply the branches.
 const ink=['#112e39','#143845','#0e2934','#163e43'];
 function crown(x,y,h,w,tint,lit){
   const lean=R(-.036,.036)*h;
   const top=x+lean;
   mass([[top,y-h-1],[x-h*.016,y],[x+h*.016,y]],tint);
   for(let k=0;k<h*.32+8;k++){
     const t=R(.008,.94),cx=top-lean*t,cy=y-h+t*h;
     const side=pick([-1,1]), len=side*w*(.05+.94*Math.pow(t,.74))*R(.38,1.18);
     const drop=R(.08,.53)*Math.abs(len)+h*.009, r=Math.abs(len)*.17+.58;
     const col=rnd()<.6?tint:pick(ink);
     mass([[cx-side,cy-h*.035],[cx+len*.42,cy+drop*.21],[cx+len*.79,cy+drop*.87],[cx+len,cy+drop*.72],[cx+len*.67,cy+drop+r],[cx,cy+r*1.7]],col);
     for(let f=0;f<8;f++){
       const u=rnd(),xx=cx+len*u,yy=cy+drop*u;
       fleck(xx,yy,side*R(.3,1.9)*r,R(-1.3,1.5)*r,r*.44,col,.95);
     }
     if(side>0 && lit && rnd()<.37){
       fleck(cx+len*.65,cy+drop*.74,len*.39,R(-1,2),r*.45,pick(['#dda053','#97a065','#51816a']),R(.45,.94));
     }
   }
 }
 // Dark cluster first, larger individual trees later.
 for(let i=0;i<60;i++){
   const x=R(-20,360),h=(145-.31*x)*R(.4,1.06);
   crown(x,453+x*.185,h,h*.21,'#29464a',false);
 }
 for(const [x,y,h,w] of [[-8,453,295,51],[35,469,204,42],[87,475,273,44],[157,490,162,38],[192,485,221,36],[229,497,94,23],[277,504,131,23],[306,505,88,15],[330,511,70,13],[356,517,37,11]]){
   crown(x,y,h,w,pick(ink),true);
 }
 mass(rough(isle,.06),wash(0,422,0,545,'#14343b','#192934','#0c2633'));
 for(const [x,y,w,h] of [[0,483,94,46],[58,499,92,41],[137,485,89,48],[208,502,76,30],[257,493,58,36],[297,508,60,21],[344,514,62,15],[397,524,42,8],[99,531,70,14],[181,535,26,8],[466,534,24,4],[443,530,18,6]]){
   const p=[[x,y+h],[x+w*.12,y+h*.26],[x+w*.59,y],[x+w*.95,y+h*.29],[x+w,y+h*.94]];
   field(p,'#142933',1,.07);
   field([p[1],p[2],p[3],[x+w*.42,y+h*.45]],pick(['#af7350','#bb8663','#7f5c55','#655758']),1,.075);
   field([p[3],p[4],[x+w*.6,y+h*.78],[x+w*.42,y+h*.45]],'#5d5151',.9,.08);
   fleck(x+w*.1,y+h*1.15,w,0,.8,'#db9a6c',.68);
 }
 // Russet and ochre notes on the rim of the island.
 for(const [x,y,w,h] of [[26,463,65,32],[89,445,41,32],[123,454,19,15],[162,472,34,19],[239,473,30,22],[283,484,18,11],[327,492,22,10],[363,507,9,4]]){
   for(let i=0;i<460;i++){
     const a=R(0,6.283),r=Math.sqrt(rnd()),u=Math.cos(a)*r,v=Math.sin(a)*r;
     const colors=u-v>1?['#e78e30','#ffc669','#f3aa46']:u-v>.4?['#d76a28','#ae4922','#bd5a23']:['#492e30','#774029','#653e32','#293b37'];
     fleck(x+u*w,y+v*h,R(-.15,.19)*w,R(-.2,.22)*h,R(.5,3.4),pick(colors),R(.4,1));
   }
 }
 save();
 // VII. A small number of sharp edges set the scale of the whole inlet.
 const hull=[[757,567],[786,571],[828,570],[869,564],[858,578],[840,582],[783,581],[769,577]];
 const foresail=[[829,452],[837,489],[865,551],[831,556]];
 const mainsail=[[824,437],[814,467],[798,498],[780,528],[766,550],[787,554],[823,560]];
 // Broken colour below the sail, narrowed by foreshortening.
 for(let i=0;i<820;i++){
   const z=rnd(),x=R(768,858),a=1-z;
   const c=z<.1?'#263847':x>827?pick(['#ad5634','#cf7549','#edaa56']):pick(['#ffebbb','#fff4ca','#fba85c']);
   fleck(819+(x-819)*(1-z*.68)+R(-22,22)*z,581+z*126,R(3,32),R(-1,1),R(.4,2),c,R(.13,.69)*a);
 }
 for(let i=0;i<85;i++){
   const z=rnd();fleck(768-z*144+R(-12,10),576+11*z+R(-3,3),R(6,42),-1,R(.3,1.1),'#ffeab4',(1-z)*.8);
 }
 const rope=(a,b,r=.65,c='#483436')=>fleck(...a,b[0]-a[0],b[1]-a[1],r,c);
 rope([824,433],[863,569]);rope([824,433],[761,569]);rope([824,433],[824,573],1.9);
 mass(mainsail,wash(768,479,826,512,'#ffdda2','#fff7cf','#ffebaf','#f8bc6c'));
 within(mainsail,()=>{
   for(let i=0;i<6;i++){
     const y=478+14*i;
     field([[760,y-15],[826,y],[804,y],[776,y-9]],'#c88251',.43,.02);
   }
   lift([[823,437],[819,509],[770,552],[755,547]],'#fff6db',.44);
   mass([[818,468],[821,551],[792,549],[823,561],[826,425]],'#d67546',.68);
 });
 mass(foresail,wash(826,491,858,508,'#8b3528','#cf4920','#f67d2d'));
 within(foresail,()=>{
   for(let i=0;i<5;i++)rope([828,498+i*13],[868,490+i*13],.95,'#ffa94f');
 });
 rope([766,550],[824,560],1.25);rope([823,433],[793,436],1,'#da481e');
 mass([[824,433],[807,431],[789,438],[809,435],[824,440]],'#bf3d1f');
 mass([[786,572],[795,564],[817,563],[821,571]],'#303438');
 mass([[790,566],[795,563],[817,562],[818,565]],'#ffe1a4');
 mass(hull,'#112837');
 mass([[762,569],[791,572],[828,571],[868,565],[859,571],[817,576],[782,575]],'#a03b20');
 fleck(757,568,111,-4,1.1,'#fff3c0');
 for(let i=0;i<66;i++){
   fleck(R(731,869),R(579,585),R(1,24),R(-1,.5),R(.35,1.2),pick(['#163b48','#ffedb4','#fffbe4']),.88);
 }
 for(const [x,y,w] of [[829,174,9],[857,150,7],[883,166,5.4],[905,143,4],[933,151,3]]){
   drag([[x-w,y-4],[x-w*.32,y-2],[x,y],[x+w*.42,y-4],[x+w,y-5]],w*.25,'#584b50',.93);
 }
 save();
 // VIII. Dry highlights. Start each batch charged; the marks within it share a brush.
 const stock=paperGrain({seed:38,stock:'coldpress',wear:.25});
 const surface={w:W,h:H,capacity:new Float32Array(W*H),relief:new Float32Array(W*H)};
 for(let i=0;i<W*H;i++){
   const x=i%W,y=Math.floor(i/W),k=(y%stock.h)*stock.w+x%stock.w;
   surface.capacity[i]=stock.capacity[k];surface.relief[i]=stock.relief[k];
 }
 function scumble(strokes,color,amount,seed,capacity){
   const layer=new Float64Array(W*H);
   chargeLayer(layer,newBrush({seed,count:11,capacity}),surface,strokes);
   ctx.fillStyle=color;
   for(let i=0;i<layer.length;i++)if(layer[i]>0){
     ctx.globalAlpha=amount*Math.min(1,layer[i]);ctx.fillRect(i%W,Math.floor(i/W),1,1);
   }
   ctx.globalAlpha=1;
 }
 within(outline,()=>{
   for(const [x,y,l] of [[555,101,88],[440,174,53],[661,173,52],[1016,223,62],[195,223,41]]){
     const strokes=[];
     for(let k=0;k<17;k++){
       const u=R(0,1)*l,x0=x+u*.42+R(-6,12),y0=y+u,ext=R(.09,.53)*l;
       strokes.push({points:[[x0,y0],[x0+ext*.42,y0+ext*.65],[x0+ext*.8,y0+ext]],width:R(2,11),pressure:R(.18,.69),seed:k});
     }
     scumble(strokes,'#fff3c8',.87,x,600);
   }
 });
 for(let k=0;k<4;k++){
   const strokes=[];
   for(let j=0;j<45;j++){
     const x=R(670,958),y=R(456,717);
     if(y>485&&y<581&&x>755&&x<875)continue;
     strokes.push({points:[[x,y],[x+R(7,39),y+R(-1,1)]],width:R(1,3.6),pressure:R(.26,.77),seed:j});
   }
   scumble(strokes,'#ffeeb7',.96,k,730);
 }
 for(let i=0;i<1800;i++){
   const d=rnd(),x=831+R(-1,1)*R(5,150+140*d),y=444+306*d;
   if(y>462&&y<582&&x>759&&x<871)continue;
   fleck(x,y,R(1,6)*(d+.25),0,R(.2,1.15),pick(['#fff4b4','#ffe0a0','#ffffd9']),R(.32,1));
 }
 for(const [x,y] of [[87,446],[143,447],[173,472],[264,469],[339,492]]){
   scatter(170,()=>[x+R(-24,14),y+R(-12,9),R(-4,5),R(-3,3),R(.3,1.5),pick(['#ec7b29','#f4be5d','#ffdf82']),R(.26,.82)]);
 }
 // A few chipped edges, guided by the marks already on the page.
 const before=ctx.getImageData(0,0,canvas.width,canvas.height).data;
 const sample=(x,y,c)=>before[(Math.floor(y*S)*W*S+Math.floor(x*S))*4+c];
 for(let i=0;i<24000;i++){
   const x=R(0,423),y=R(205,543),r=sample(x,y,0),g=sample(x,y,1),b=sample(x,y,2);
   if(b>85||r<12)continue;
   if(r>g*1.23&&g>65){
     fleck(x,y,R(-6,5),R(-2,3),R(.3,1.4),pick(['#ffd48d','#ef965c','#5a3228']),R(.2,.7));
   }else if(r<49&&b>30&&g>34){
     const bright=sample(x+2,y-2,0)>104;
     fleck(x,y,R(1,6),R(-2,3),R(.2,1.3),bright?'#e7b967':pick(['#4f7771','#1f4043','#101d2a']),bright ? .76 : .32);
   }
 }
 for(let i=0;i<220;i++){
   const x=R(0,435),y=534+Math.sin(x*.013)*5+R(-1,8);
   fleck(x,y,R(3,45),R(-.6,.6),R(.2,1.5),pick(['#ffc489','#418c9c','#133444']),R(.24,.77));
 }
 for(const [x,y] of [[917,478],[864,602],[740,625],[805,655],[700,518],[963,544],[747,702],[955,674]]){
   const a=R(2,5);
   fleck(x-a*2,y,a*4,0,1.1,'#fff9ce');
   fleck(x,y-a,0,2*a,.65,'#fffff4',.9);
 }
 // A unifying glaze, then a paper-tooth modulation. The paint is still flat.
 glaze(wash(0,0,0,750,'#4f92a1','#ffaf74','#317779'),.13,'soft-light');
 const pix=ctx.getImageData(0,0,W*S,H*S),rgba=pix.data;
 for(let i=0;i<W*H*S*S;i++){
   const x=i%(W*S),y=Math.floor(i/(W*S));
   const at=(y%stock.h)*stock.w+x%stock.w;
   const tooth=stock.relief[at], n=tooth*4.7+(rnd()-.5)*9;
   for(let j=0;j<3;j++)rgba[4*i+j]+=n;
 }
 ctx.putImageData(pix,0,0);
 save();
}
