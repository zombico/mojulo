const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k),norm=a=>Math.hypot(...a),dist=(a,b)=>norm(sub(a,b)),mix=(a,b,f)=>add(a,mul(sub(b,a),f))
const palette={bone:'#eddbb2',joint:'#b3cdc1',ivory:'#f8eac6',muscle:'#bb5341',light:'#d47050',deep:'#923d3c',tendon:'#e6b796',artery:'#ff4a3c',vein:'#488ed4',nerve:'#ffcf56',heart:'#a73442',lung:'#cf8479',gut:'#be7454',liver:'#954444',brain:'#deac93',air:'#7dbbbb',socket:'#584739'}
function sample(a,b,n){return Array.from({length:n+1},(_,i)=>mix(a,b,i/n))}
function chain(path,n){return path.slice(1).flatMap((p,i)=>sample(path[i],p,n).slice(i?1:0))}
function arm(side,bend,offset=0,follow=0){
 const rad=bend*Math.PI/180,co=Math.cos(rad),si=Math.sin(rad),u=side
 const shoulder=[u*180,294,0],elbow=[u*252,596,0]
 const F=(x,y,z)=>add(elbow,[u*(x*.972+y*.235),y*.972-x*.235,z]).map((v,i)=>i===0?v:i===1?596+(v-596)*co-z*si:(y*.972-x*.235)*si+z*co)
 const radius=[F(12,10,0),F(17,105,2),F(18,246,1)],ulna=[F(-11,1,-6),F(-16,100,-7),F(-14,246,-3)],wrist=F(0,250,0)
 const bump=[u*(-.235),.972,0],shaft=mix(shoulder,elbow,.5)
 const fork=F(-7,42,29)
 const artery=[[0,306,-14],[u*124,284,19],add(shoulder,[-u*22,33,22]),add(shaft,[-u*offset,0,6]),add(elbow,[-u*20,-42,23]),add(elbow,[-u*(8+follow*si),-8-follow*si,32]),fork]
 const radial=[fork,F(13,112,26),F(21,195,22),F(22,248,23)],ulnar=[fork,F(-25,105,23),F(-24,245,20)]
 const origin=[u*155,274,31],insert=F(12,35,12),olecranon=F(-10,0,-15)
 const flex=[origin,add(shoulder,[u*6,50,31]),add(shaft,[u*5,5,37+si*7]),add(elbow,[u*3,-57,28]),add(elbow,[u*10,-9,30]),insert]
 return {shoulder,elbow,F,radius,ulna,wrist,fork,artery,radial,ulnar,origin,insert,olecranon,flex}
}
function build(bend=12,offset=28,follow=16){
 let parts=[],layer=0
 function blob(name,p,r,col='bone'){parts.push({layer,name,col,p,r:Array.isArray(r)?r:[r,r,r]})}
 function tube(name,path,rr,col='bone'){
 let widths=typeof rr==='number'?path.map(()=>rr):rr
 if(widths.length!==path.length)throw Error(name)
 for(let i=1;i<path.length;i++){
 let a=path[i-1],b=path[i],ra=widths[i-1],rb=widths[i],n=Math.max(1,Math.ceil(dist(a,b)/Math.max(1,(ra+rb)*.19)))
 for(let j=0;j<=n;j++){let t=j/n;blob(name,mix(a,b,t),ra+(rb-ra)*t,col)}
 }}
 function bone(n,a,b,w){tube(n,[a,mix(a,b,.18),mix(a,b,.73),b],[w*1.53,w,w*.87,w*1.38])}
 function belly(n,a,b,w,col='muscle',bias=[0,0,0]){
 const ts=[0,.1,.28,.49,.64,.82,.94,1],rr=[.13,.45,.86,1,.92,.62,.23,.1]
 let path=ts.map(t=>add(mix(a,b,t),mul(bias,Math.sin(t*Math.PI))))
 tube(n,path,rr.map(v=>v*w),col)
 for(let i of [0,6])tube(n,path.slice(i,i+2),[w*rr[i]*1.04,w*rr[i+1]*1.04],'tendon')
 }
 layer=0
 blob('cranium',[0,99,-8],[83,98,93]);blob('midface',[0,145,40],[67,49,46])
 tube('mandible',[[-59,150,24],[-46,190,38],[-21,206,61],[0,210,67],[21,206,61],[46,190,38],[59,150,24]],12)
 blob('teeth',[0,181,78],[32,13,10],'ivory');blob('nasal opening',[0,152,86],[10,15,7],'socket')
 for(let i=0;i<24;i++){let y=185+i*21,z=-34-41*Math.sin(i/23*Math.PI)+10*Math.sin(i*.5);blob('vertebral column',[0,y,z],[17+i*.37,12,18]);blob('spinous processes',[0,y,z-18],9)}
 tube('lumbar link',[[0,662,-31],[0,705,-53]],23);blob('sacrum',[0,713,-62],[44,71,32])
 tube('sternum',[[0,298,58],[0,363,90],[0,443,101],[0,487,94]],[16,12,14,6])
 layer=1
 blob('brain',[0,89,-6],[76,75,83],'brain')
 tube('trachea',[[0,179,26],[0,274,16],[0,357,-3]],12,'air')
 blob('heart',[24,431,54],[51,66,40],'heart')
 blob('liver',[-43,535,24],[94,47,69],'liver')
 blob('stomach',[71,562,32],[44,67,38],'gut')
 for(let i=0;i<5;i++){let y=628+i*25;tube('bowel coils',Array.from({length:14},(_,j)=>[(j-6.5)*12,y+9*Math.sin(j*.7+i*2),35+15*Math.cos(j*.7+i)]),13,i%2?'gut':'brain')}
 tube('colon',[[-98,719,34],[-105,626,25],[-93,602,37],[0,616,52],[96,591,28],[94,699,25],[55,749,33],[0,764,0]],19,'gut')
 layer=2
 tube('aortic axis',[[28,410,45],[24,341,36],[10,305,12],[0,306,-14],[7,377,-32],[9,555,-27],[7,657,-25]],[13,14,15,15,12,10,9],'artery')
 tube('venous axis',[[-12,660,-14],[-15,493,-15],[-10,408,23],[-27,304,5]],10,'vein')
 layer=3
 tube('cord and roots',[[0,138,-27],[0,212,-29],[0,409,-69],[0,600,-60],[0,719,-38]],8,'nerve')
 for(let u of [-1,1]){
 const P=(x,y,z=0)=>[u*x,y,z],A=arm(u,u===-1?bend:8,offset,follow)
 const {shoulder:S,elbow:E,F,wrist:W}=A
 layer=0
 tube('rib margin',[P(1,486,95),P(33,506,86),P(69,520,77),P(102,525,60)],6,'joint')
 blob('orbit',P(32,124,82),[23,21,10],'socket')
 tube('brow',[P(8,106,82),P(32,99,80),P(57,109,67)],7)
 tube('clavicle',[P(6,298,61),P(66,289,54),P(119,274,26),P(176,278,0)],10)
 for(let k=0;k<5;k++)tube('scapula',[P(169-k*17,282,-31),P(129-k*12,344,-65),P(99,432,-88)],10)
 tube('coracoid proxy',[P(154,288,-25),A.origin],10)
 for(let i=0;i<12;i++){
 let y=288+18*i,w=82+62*Math.sin((i+1)/14*Math.PI),a=[]
 for(let j=0;j<=22;j++){let t=(i<7?Math.PI:Math.PI-(i-6)*.34)*j/22
 a.push(P(15+(w-15)*Math.sin(t)-15*t/Math.PI,y+25*Math.sin(t*.73)+i*2*t/Math.PI,-79*Math.cos(t)+9-10*Math.cos(t)))}
 tube('rib '+(i+1),a,5.6)
 }
 blob('ilium',P(91,705,-28),[60,76,32]);tube('pelvic ring',[P(23,695,-62),P(103,727,-27),P(108,795,7),P(64,835,25),P(0,809,49)],19)
 bone('humerus',S,E,14);tube('radius',A.radius,[12,9,14]);tube('ulna',A.ulna,[15,10,9]);blob('carpals',W,19,'joint')
 for(let i=0;i<5;i++){
 let x=[40,22,4,-15,-32][i],len=[50,71,78,70,55][i],q=(y,k=1)=>F(x*k,y,4)
 let b=i?330:292
 bone('metacarpal',F(x*.36,257,0),q(b),5.3)
 let p=q(b);for(let k of (i?[.43,.75,1]:[.52,1])){let z=q(b+len*k,1+k*(i?.21:.65));bone('digit',p,z,4.3);p=z}
 }
 let hip=P(106,794),knee=P(83,1194,7),ankle=P(100,1592,-11)
 bone('femur',hip,knee,19);blob('patella',P(83,1196,39),[24,28,12])
 bone('tibia',knee,ankle,16);bone('fibula',P(113,1219,3),P(128,1594,-10),8)
 blob('heel',P(100,1622,-23),[28,32,35]);tube('arch',[ankle,P(99,1613,44),P(105,1635,93)],[22,23,14])
 for(let i=0;i<5;i++)bone('foot rays',P(98,1619,30),P(74+i*18,1641,147-i*8),8)
 layer=1
 tube('bronchus',[[0,357,-3],P(59,386,0)],9,'air')
 blob('lung',P(78,409,-2),[54,95,69],'lung');blob('apex',P(63,355,-4),[42,55,51],'lung')
 blob('kidney',P(63,567,-42),[25,43,22],'heart')
 layer=2
 tube('arm supply',A.artery,[6,6,5,5,5,5,5],'artery')
 for(let r of [A.radial,A.ulnar])tube(r===A.radial?'radial branch':'ulnar branch',r,3.7,'artery')
 tube('palm arc',[F(22,248,23),F(29,290,12),F(0,311,12),F(-25,290,12),F(-24,245,20)],3,'artery')
 for(let i=-2;i<3;i++)tube('palmar branches',[F(0,311,12),F(i*16,335,10),F(i*18,354-Math.abs(i)*9,8)],1.8,'artery')
 tube('arm return',[F(29,246,-11),F(24,112,-13),P(278,585,11),P(248,409,10),P(192,295,27),P(82,292,36),[-27,304,5]],4,'vein')
 for(let j=0;j<2;j++)tube(j?'leg return':'leg supply',[j?[-12,660,-14]:[7,657,-25],P(55+j*13,749,20),P(81+j*13,837,36),P(63+j*14,1010,15),P(69+j*14,1181,-32),P(73+j*14,1310,-14),P(84+j*12,1584,19),P(91+j*15,1612,92)],[8,7,7,6,5,4,3,2],j?'vein':'artery')
 tube('neck supply',[[0,306,-14],P(36,262,18),P(39,184,10),P(26,127,7)],5,'artery')
 tube('renal branch',[[9,555,-27],P(62,566,-35)],4,'artery')
 layer=3
 tube('arm nerve',[[0,243,-35],P(97,265,5),P(171,305,25),P(204,455,24),P(228,586,28),F(-14,55,25),F(0,239,19),F(0,313,16)],3.7,'nerve')
 for(let i=-2;i<3;i++)tube('digital routes',[F(0,313,16),F(i*16,337,14),F(i*18,354-Math.abs(i)*9,11)],2.1,'nerve')
 tube('leg nerve',[[0,669,-45],P(93,785,-64),P(113,946,-37),P(88,1190,-42),P(99,1450,-31),P(111,1601,-22)],5,'nerve')
 for(let i=0;i<10;i++)tube('intercostal route',[[0,308+i*18,-64],P(74,320+i*18,-71),P(120,338+i*18,-12)],2,'nerve')
 layer=4
 belly('neck',P(56,170,-14),P(12,297,64),14,'light');belly('trapezius',P(13,202,-54),P(170,287,-25),25)
 belly('deltoid',P(147,270,6),P(207,407,4),48,'light',P(32,-10,0))
 tube('biceps',A.flex,[6,18,32,20,8,6],'muscle')
 tube('distal tendon',A.flex.slice(-2),[8.5,6.4],'tendon')
 belly('triceps',P(175,322,-26),A.olecranon,32,'deep',P(5,4,-16))
 belly('upper arm',P(198,347,2),P(249,586,-3),29,'muscle')
 for(let i=-1;i<=1;i++)belly('forearm',F(i*17,8,4),F(i*14,252,7),19,'light',P(i*10,0,16))
 belly('extensor mass',F(20,0,-9),F(4,241,-10),25,'deep',P(9,0,-8))
 for(let i=0;i<6;i++){
 belly('chest fan',P(10,316+i*24,80+i*5),P(181,337+i*5,32),18,i%2?'muscle':'light',P(0,6,29))
 belly('back fan',P(18,377+i*43,-92),P(171,362,-40),25,'deep',P(15,5,-22))
 }
 belly('flank',P(127,454,43),P(92,736,52),36,'muscle',P(-4,0,21))
 for(let i=0;i<5;i++)belly('abdominal wall',P(31,469+i*55,111-i*4),P(30,535+i*55,108-i*4),30,i%2?'muscle':'light')
 blob('gluteal mass',P(82,801,-61),[82,109,66],'muscle')
 for(let i=-1;i<=1;i++){belly('thigh',P(107+i*41,804,39),P(83+i*15,1182,32),37,i===0?'light':'muscle',P(i*15,0,23))
 belly('hamstrings',P(100+i*24,839,-49),P(90+i*22,1208,-29),29,'deep',P(i*12,0,-4))}
 belly('sartorius',P(147,753,41),P(47,1201,18),14,'light',P(-11,0,63))
 for(let i of [-1,1])belly('calf',P(90+i*21,1195,-28),P(103+i*8,1514,-37),31,'muscle',P(i*9,-53,-17))
 belly('shin',P(110,1228,25),P(103,1581,12),23,'light',P(9,-40,8))
 belly('Achilles',P(100,1430,-47),P(100,1626,-42),12,'tendon')
 belly('temporal fan',P(65,53,27),P(59,147,41),21,'muscle',P(6,0,7))
 belly('frontalis',P(19,26,51),P(22,101,78),22,'light',P(7,0,8))
 belly('cheek band',P(53,132,66),P(21,172,93),9,'light')
 tube('orbital ring',Array.from({length:23},(_,i)=>P(32+24*Math.cos(i*Math.PI/11),124+17*Math.sin(i*Math.PI/11),85)),5,'deep')
 tube('mouth ring',Array.from({length:13},(_,i)=>P(30*Math.sin(i*Math.PI/12),181+10*Math.cos(i*Math.PI/12),89)),5,'muscle')
 belly('jaw',P(62,120,39),P(43,198,47),17,'deep')
 }
 return parts
}
