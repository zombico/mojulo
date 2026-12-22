// Joint-local armour. Metres. The knight faces -Z, the camera sees +Z.
// Vertex layout = xyz, normal, uv, frame, finish. Build once per page.
export function forgeKnight(hero) {
 const {PI,sin,cos,hypot}=Math, tau=2*PI, vertices=[],bones=[];
 const steel=0,brass=1,iron=2,cloth=3,hide=4,mail=5,crest=6,black=7,edge=8;
 let bone;
 function joint(id){bone=bones.push(id)-1}
 function tri(a,b,c,mat){
   const [x,y,z]=b.map((q,i)=>q-a[i]),[u,v,w]=c.map((q,i)=>q-a[i]);
   const n=[y*w-z*v,z*u-x*w,x*v-y*u],len=hypot(...n);
   if(len<1e-8)return;
   for(const p of [a,b,c])vertices.push(...p.slice(0,3),...n.map(q=>q/len),p[3]??.5,p[4]??.5,bone,mat);
 }
 function quad(a,b,c,d,m){tri(a,b,c,m);tri(a,c,d,m)}
 function shell(rows,mat=steel,N=16,ox=0,oz=0,start=0,end=tau){
   const point=(i,j)=>{
     const [y,r,d=r,z=0,drop=0]=rows[j],a=start+(end-start)*i/N;
     return [ox+sin(a)*r,y-drop*Math.abs(cos(a)),oz+cos(a)*d+z,i/N,1-j/(rows.length-1)];
   };
   for(let j=0;j<rows.length-1;j++)for(let i=0;i<N;i++)
     quad(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),mat);
 }
 function band(y,r,d,h,mat=brass,x=0,z=0,n=16){
   shell([[y,r*.96,d*.96],[y+h*.17,r,d],[y+h*.84,r,d],[y+h,r*.96,d*.96]],mat,n,x,z);
 }
 function orb(x,y,z,r,h,d,m=brass,n=8){
   shell([[-1,0],[-.58,.84],[0,1],[.58,.84],[1,0]].map(([l,f])=>[y+l*h,r*f,d*f]),m,n,x,z);
 }
 function studRing(y,r,d,z=0,n=12){
   for(let i=0;i<n;i++)orb(r*sin(tau*i/n),y,z+d*cos(tau*i/n),.007,.007,.007,brass,5);
 }
 joint('body');
 shell([[-.04,.164,.118],[.14,.151,.116],[.39,.218,.153],[.52,.225,.135],[.57,.128,.112]],mail);
 shell([[.135,.162,.122],[.21,.176,.132],[.355,.221,.166,-.01],[.44,.236,.17,-.01],[.495,.24,.15],[.552,.155,.11]],steel,20);
 // A shallow, curved badge follows the breastplate. Sample the shield
 // tile in the same orientation, with the metal lip proud of the engraving.
 const badge=(a,r,lip=0)=>{
   const u=r*sin(a),v=r*cos(a),x=.146*u,y=.37+.13*v;
   const depth=.183+Math.min(0,y-.36)*.22-Math.max(0,y-.44)*.45;
   return [x,y,-depth*Math.sqrt(1-(x/.208)**2)-.008-lip,.5-.46*u,.5-.45*v];
 };
 for(let i=0;i<32;i++){
   const a=tau*i/32,b=tau*(i+1)/32;
   for(let j=0;j<6;j++){
     const u=j/6,v=(j+1)/6;
     quad(badge(a,u),badge(b,u),badge(b,v),badge(a,v),crest);
   }
   quad(badge(a,.96,.002),badge(b,.96,.002),badge(b,1),badge(a,1),brass);
   if(i%4===0)orb(...badge(a,.97,.003).slice(0,3),.005,.005,.005);
 }
 for(let i=0;i<4;i++){
   const y=.044+.044*i,r=.179+i*.004;
   shell([[y,r,.139,0,.022],[y+.056,r-.014,.128,0,.022]],i%2?steel:iron);
   shell([[y,r+.002,.14,0,.022],[y+.006,r+.002,.14,0,.022]],brass);
 }
 band(.005,.196,.153,.069,hide);band(.063,.196,.151,.008,brass);
 studRing(.039,.194,.152);
 for(let j=0;j<12;j++){
   const a=tau*j/12;
   shell([[-.245,.24,.195],[-.09,.209,.162],[.01,.188,.14]],j%3?mail:iron,3,0,0,a,a+.5);
   shell([[-.245,.241,.196],[-.233,.24,.195]],brass,3,0,0,a,a+.5);
 }
 for(let i=0;i<3;i++){
   const r=.196-i*.022;
   band(.495+.032*i,r,r*.89,.045,steel);
   band(.496+.032*i,r+.004,r*.89+.005,.009);
 }
 // A fluted great helm with a horizontal eye slit and a raised central comb.
 joint('helm');
 shell([[-.13,.118,.13],[-.075,.13,.153,-.013],[.017,.124,.16,-.012]],steel,20);
 shell([[.014,.119,.15],[.05,.119,.15]],black,20);
 shell([[.042,.133,.164,-.008],[.124,.126,.147],[.166,.087,.108],[.182,0,0]],steel,20);
 band(-.124,.123,.14,.014);band(.04,.137,.17,.014,brass,0,-.008,20);
 band(.009,.129,.165,.009,iron,0,-.01,20);
 band(.117,.131,.154,.01,iron,0,0,20);
 studRing(.074,.131,.162,-.008);
 for(const sign of [-1,1]){
   if(sign<0)for(let i=-3;i<=3;i++)orb(i*.021,-.046,sign*.151*Math.sqrt(1-(i*.021/.132)**2)-.014,.005,.033,.008,black,5);
   shell([[-.123,.018,.009,sign*.134],[.036,.014,.01,sign*.164],[.119,.015,.009,sign*.149],[.188,.011,.009,0]],brass,6,0,-.009);
 }
 orb(0,.17,0,.018,.032,.112,brass);
 // A folded cloth grid with an asymmetric hem and a short split.
 joint('cloak');
 const cloak=(i,j)=>{
   const u=i/28,v=j/26,q=u*2-1,crease=cos(q*15+v*1.7);
   return [(q*(.22+.105*v)+.028*v*v),.551-v*(.967-.13*q*q)-v**8*(.018*sin(i*8)+.017*cos(i*2.1)),
     .179+.188*v+.036*crease*(.45+v)+.014*sin(q*27)-q*q*.071,u,v];
 };
 for(let i=0;i<28;i++)for(let j=0;j<26;j++){
   if(j>=23&&[4,18,24].includes(i)&&j>23+i%2)continue;
   quad(cloak(i,j),cloak(i+1,j),cloak(i+1,j+1),cloak(i,j+1),cloth);
 }
 for(const s of [-1,1]){
   joint('thigh'+s);
   shell([[0,.085,.087],[.45,.107,.102]],mail);
   shell([[.085,.093,.099],[.19,.1,.104],[.36,.114,.108]],iron);
   joint('leg'+s);
   shell([[0,.064,.067],[.106,.069,.084],[.28,.099,.107],[.398,.089,.09]],steel);
   for(const y of [.075,.124,.29])band(y,y>.15?.103:.078,y>.15?.109:.088,.024,hide);
   orb(0,.405,-.044,.101,.11,.095,steel,10);
   band(.38,.101,.12,.014,brass,0,-.028);
   joint('boot'+s);
   orb(0,-.035,-.05,.082,.065,.162,hide);
   for(let i=0;i<4;i++)orb(0,-.035,-.049-i*.037,.086-i*.004,.067-.006*i,.067,iron);
   joint('arm'+s);
   shell([[0,.071],[.324,.089]],mail,12);
   orb(0,0,0,.079,.087,.087,iron);
   for(let i=0;i<3;i++){
     const y=.099+i*.051,r=.099+.013*i;
     shell([[y,r,r*1.14],[y+.067,r-.006,r*1.13]],steel,12);
     band(y,r+.002,r*1.16,.009,brass,0,0,12);
   }
   joint('cap'+s);
   shell([[-.086,.154,.181],[-.006,.152,.174],[.069,.12,.144],[.098,.078,.09],[.108,0,0]],steel);
   band(-.08,.16,.184,.014);band(-.047,.159,.18,.01,iron);
   studRing(-.026,.154,.177,0,10);
   orb(0,.071,0,.09,.047,.103,iron);
   orb(0,.103,0,.05,.022,.064,brass);
   joint('wrist'+s);
   shell([[0,.053],[.15,.074],[.265,.079]],steel,12);
   band(.025,.066,.066,.022);band(.224,.084,.084,.015);
   for(let i=0;i<3;i++)band(.073+i*.031,.07+i*.004,.07+i*.004,.018,iron);
   joint('fist'+s);
   orb(0,0,0,.061,.075,.066,iron);
   for(let i=0;i<4;i++)orb(.035*s,-.045+i*.025,-.023,.041,.016,.046,steel,7);
   orb(-s*.041,.024,-.032,.026,.048,.032,hide);
 }
 joint('sword');
 band(-.153,.021,.021,.285,hide);
 orb(0,-.152,0,.043,.05,.043,brass);
 for(let i=-4;i<=4;i++)band(i*.023,.022,.022,.005,brass);
 for(const s of [-1,1]){
   orb(s*.078,.117,0,.112,.017,.025,brass);
   orb(s*.17,.122,0,.024,.029,.024,brass);
 }
 shell([[.118,.062,.031],[.16,.039,.018],[.2,.037,.013]],brass,8);
 const blade=hero.blade;
 for(const s of [-1,1])for(const f of [-1,1]){
   const base=[0,.16,.013*f],tip=[0,.16+blade,0];
   quad(base,[.037*s,.16,0],[.023*s,blade-.01,0],[0,blade-.01,.009*f],s>0?edge:steel);
   tri([0,blade-.01,.009*f],[.023*s,blade-.01,0],tip,edge);
 }
 joint('shield');
 const rim=(a,r,back=0)=>[.365*sin(a)*r,.405*cos(a)*r-.114*r*Math.max(0,-cos(a))**4,
   -.157+.088*r*r+back,.5-.48*sin(a)*r,.5-.48*cos(a)*r];
 for(let i=0;i<36;i++){
   const a=tau*i/36,b=tau*(i+1)/36;
   for(let j=0;j<7;j++){
     const l=j/7,r=(j+1)/7;
     quad(rim(a,l),rim(b,l),rim(b,r),rim(a,r),crest);
     quad(rim(a,l,.04),rim(b,l,.04),rim(b,r,.04),rim(a,r,.04),hide);
   }
   quad(rim(a,1),rim(b,1),rim(b,1,.04),rim(a,1,.04),brass);
   for(const z of [-.003,.043])quad(rim(a,.94,z),rim(b,.94,z),rim(b,1,z),rim(a,1,z),brass);
   if(i%3===0)orb(...rim(a,.955,.047).slice(0,3),.012,.012,.012);
 }
 band(-.175,.025,.025,.32,iron);
 return {bones,vertices:new Float32Array(vertices)};
}

// Solve hips and shoulders against foot and grip targets. Limb meshes have
// their pivot at the distal end, with Y running back up toward the parent.
export function knightPose(g,bones){
 const p=g.player,style=g.soul?.motion;
 const {sin,cos,PI,max,min,hypot,sqrt,abs}=Math;
 const plus=(a,b)=>a.map((x,i)=>x+b[i]),times=(a,f)=>a.map(x=>x*f);
 const minus=(a,b)=>plus(a,times(b,-1));
 const mix=(a,b,f)=>plus(times(a,1-f),times(b,f));
 const norm=v=>times(v,1/max(.0001,hypot(...v)));
 const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
 const X=[1,0,0],Y=[0,1,0],Z=[0,0,1];
 const rotate=(u,a,v)=>plus(plus(times(v,cos(a)),times(cross(u,v),sin(a))),times(u,u.reduce((s,k,i)=>s+k*v[i],0)*(1-cos(a))));
 const sat=x=>min(1,max(0,x)),ease=t=>sat(t)**2*(3-2*sat(t));
 const phase=p.duration?sat(p.age/p.duration):0;
 const rolling=p.action==='roll',tuck=rolling?sin(PI*phase)**.72:0;
 const heavy=p.action==='heavy',strike=heavy||p.action==='cut';
 const hit=heavy?.56:.42;
 const load=strike?ease(phase/(hit-.21))*(1-ease((phase-hit+.21)/.22)):0;
 const slash=strike?ease((phase-hit+.21)/.29)*(1-ease((phase-hit-.13)/.35)):0;
 const stunned=p.action==='hurt'?sin(phase*PI):0,heal=p.action==='heal'?sin(phase*PI):0;
 const sign=p.combo?1:-1;
 const stride=p.stride,feet=rolling?null:stride?.feet;
 const walk=p.moving*(1-tuck);
 const transfer=feet?stride.transfer:0;
 const bank=feet?stride.bank:0,push=feet?stride.push:0;
 const brace=feet?stride.landing:0;
 const breath=sin(g.time*2.65);
 const weave=feet?clampSwing(feet[1].localZ-feet[0].localZ-.26*(1-walk)):0;
 function clampSwing(x){return min(1,max(-1,x*1.55))}
 const twist=(p.guard*(style?-.75*style.shieldLead:.59)+.21-.14*weave+.22*p.side+sign*(load*.73-slash*.91))*(1-tuck);
 const lean=-.12+.39*stunned-.18*slash-.18*p.guard-.96*tuck-.19*p.forward-.13*push-.3*brace+.015*breath;
 const bankAngle=-.105*p.side-.14*bank+.88*transfer;
 // Finish a crossing roll facing the lock target, even behind a boss.
 const heading=rolling?Math.atan2(p.x-g.boss.x,p.z-g.boss.z)-p.yaw:0;
 const facing=p.yaw+Math.atan2(sin(heading),cos(heading))*ease((phase-.58)/.42);
 const rot=v=>rotate(Y,facing,v);
 const axis=rolling?[p.roll[1],0,-p.roll[0]]:X;
 const spin=v=>rotate(axis,rolling?2*PI*ease(phase):0,rot(v));
 const top=v=>rotate(Z,bankAngle,rotate(Y,twist,rotate(X,lean,v)));
 const h=.886-.057*p.guard-.09*load-.045*slash-.12*brace+.006*breath
   -(feet?stride.drop:0)-.036*walk-.035*abs(push)+.022*walk*cos(2*p.gait);
 const sway=transfer-.027*p.guard+.027*load+.008*sin(g.time*1.42);
 const world=[p.x+sway*cos(p.yaw),h*(1-tuck)+.59*tuck,p.z-sway*sin(p.yaw)];
 const centre=v=>plus(world,spin(plus(v,[0,-.13*tuck,.125*tuck])));
 const out={};
 function mount(name,at,fn=v=>v){
   const x=spin(fn(X)),y=spin(fn(Y)),z=spin(fn(Z)),t=centre(at);
   out[name]=[0,1,2].flatMap(i=>[x[i],y[i],z[i],t[i]*1000]).concat([0,0,0,0,0,0,0,0]);
 }
 function segment(name,a,b,ref){
   const d=minus(a,b),y=norm(d),z=norm(cross(ref,y)),x=cross(y,z);
   const len=name.startsWith('thigh')?.45:name.startsWith('leg')?.4:name.startsWith('arm')?.324:.265;
   mount(name,b,([u,v,w])=>plus(plus(times(x,u),times(d,v/len)),times(z,w)));
 }
 function joint(a,b,pole,l1,l2){
   const d=minus(b,a),n=norm(d),l=max(.04,hypot(...d)),t=(l*l+l1*l1-l2*l2)/(2*l);
   return plus(plus(a,times(n,t)),times(norm(cross(n,cross(pole,n))),sqrt(max(.001,l1*l1-t*t))));
 }
 mount('body',[0,0,0],top);
 // Keep the mantle pinned across the shoulders while the hem trails turns.
 const trailing=feet?stride.trail:0;
 const cape=v=>top(rotate(Z,-trailing*.42,rotate(X,-.15*max(0,p.forward),v)));
 const yoke=[0,.55,.17];
 mount('cloak',minus(top(yoke),cape(yoke)),cape);
 mount('helm',top([0,.688,-.02]),v=>rotate(Y,twist*.27,rotate(X,-.05-.44*tuck+stunned*.25,v)));
 for(const side of [-1,1]){
   const left=side<0;
   const boot=feet?.[left?0:1],step=left?weave:-weave;
   const hip=[side*.108,0,0];
   const plant=boot?[boot.localX-sway,-h+.103+boot.lift,boot.localZ]:[side*.184,-h+.103,side*.135];
   const ankle=mix(plant,[side*.158,-.21,.15],tuck);
   const knee=joint(hip,ankle,[side*.32,0,-1],.432,.405);
   segment('thigh'+side,hip,knee,X);segment('leg'+side,knee,ankle,X);
   mount('boot'+side,ankle,v=>rotate(Y,boot?boot.yaw-p.yaw:-side*.19,rotate(X,(boot?.pitch??0)-.7*tuck,v)));
   const shoulder=top([side*.232,.46,0]);
   let hand=[side*(.355+.035*walk),.112+.055*walk+.025*breath-.054*step,
     -.314+.185*step-.07*walk];
   if(style){
     hand[0]-=side*style.tuck*.074;
     hand[1]+=(left?.067:.042)*style.shieldLead;
     hand[2]-=(left?.14:.038)*style.shieldLead;
   }
   if(left){
     hand=mix(hand,style?[-.046,.36,-.47-.08*style.shieldLead]:[.005,.367,-.554],p.guard);
     hand=mix(hand,[-.44,.18,.086],slash);
   }else{
     hand=mix(hand,heavy?[.172,.914,-.14]:style?(sign<0?[-.16,.535,-.49]:[.49,.47,-.21]):[sign*.51,.506,.044],load);
     hand=mix(hand,[-.21*sign,.22,-.534],slash);
     hand=mix(hand,[.13,.656,-.23],heal);
   }
   hand=mix(hand,[side*.204,.368,-.438],tuck);
   // Route the wrist in front of the shoulder through the high cut.
   if(style)hand[2]=min(hand[2],shoulder[2]-.16-.12*load);
   const delta=minus(hand,shoulder);
   const reach=style ? .605-.048*style.reserve*(1-slash):.605;
   if(hypot(...delta)>reach)hand=plus(shoulder,times(norm(delta),reach));
   let pole=[side*.72,-.8,1];
   if(style){
     // Transport a rest bend from -Z to the shoulder-hand direction.
     // The wrist clearance above keeps the antipodal singularity out of reach.
     const n=norm(delta),outward=.75-.58*style.tuck+.97*load+.35*slash;
     const rest=[side*outward,-1,0];
     pole=minus(rest,times(minus(n,Z),(rest[0]*n[0]-n[1])/(1-n[2])));
   }
   const elbow=joint(shoulder,hand,pole,.322,.29);
   segment('arm'+side,shoulder,elbow,Z);segment('wrist'+side,elbow,hand,X);
   mount('cap'+side,shoulder,v=>rotate(Z,side*.17,v));
   mount('fist'+side,hand);
   if(left)mount('shield',hand,v=>rotate(Y,.81*(1-p.guard)+tuck*.45,rotate(X,.05,v)));
   else{
     const arc=sign*(1.14*slash-.82*load);
     const pitch=-1.07+.24*step-.26*walk+(heavy?2.17:.64)*load-.56*slash+1.5*heal+1.86*tuck;
     // Cross the centre line at the contact beat from either side.
     const beat=p.age-(heavy?.585:.28);
     const blend=strike?ease((beat+.138)/.12)*(1-ease((beat-.018)/.14)):0;
     const aim=norm([-hand[0]-sign*beat*7,.22-hand[1]-beat*(heavy?6:2),-1.7-hand[2]]);
     const edge=norm(cross(Y,aim)),face=cross(edge,aim);
     mount('sword',hand,v=>{
       const rest=rotate(Y,arc-.32,rotate(X,pitch,rotate(Z,-.21,v)));
       const y=norm(mix(rotate(Y,arc-.32,rotate(X,pitch,rotate(Z,-.21,Y))),aim,blend));
       const x=norm(cross(y,mix(rotate(Y,arc-.32,rotate(X,pitch,rotate(Z,-.21,Z))),face,blend)));
       return !blend?rest:v===Y?y:v===X?x:cross(x,y);
     });
   }
 }
 if(rolling){
   // Inverted armour supplies the floor support. Translate the whole pose
   // before rotating the wrist to clear the blade, preserving its hand socket.
   let floor=0;
   const support=(m,x,y,z)=>{
     floor=min(floor,m[7]*.001+m[4]*x+m[5]*y+m[6]*z);
   };
   for(let i=0;i<36;i++){
     const a=i*PI/18;
     for(const z of [-.074,-.021])support(out.shield,.365*sin(a),.405*cos(a)-.114*max(0,-cos(a))**4,z);
     support(out.helm,.133*sin(a),.124,.156*cos(a));
     support(out.helm,.087*sin(a),.166,.108*cos(a));
   }
   support(out.helm,0,.204,0);
   support(out.shield,0,0,-.157);
   if(floor<0)for(const m of Object.values(out))m[7]-=floor*1000;
   const blade=out.sword,dir=[blade[1],blade[5],blade[9]];
   const limit=max(-1,min(1,(.038-blade[7]*.001)/1.16));
   if(dir[1]<limit){
     const axis=norm(cross(dir,Y));
     const angle=Math.asin(limit)-Math.asin(max(-1,min(1,dir[1])));
     for(let i=0;i<3;i++){
       const v=rotate(axis,angle,[blade[i],blade[i+4],blade[i+8]]);
       for(let j=0;j<3;j++)blade[j*4+i]=v[j];
     }
   }
 }
 return new Float32Array(bones.flatMap(id=>out[id]));
}
