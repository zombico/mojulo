// Rock Hydra • Claim Authority. Both scales use the same foundry tools.
// Local axes are +X across, +Y forward and +Z up. Distances in metres.
function forgeHydra(rig,bone,{quad,slab,rod,rail,fasten,vent,stripe,detail,basis}){
 const id=bone.id,s=id.endsWith('L')?-1:1
 const wine=0x691426,claret=0x460c16,red=0x842134,ivory=0xe4d3b5,ash=0xa89884
 const seam=0x0d0e16,coal=0x23212a,gun=0x363641,steel=0x796e64,bright=0xb2ac9b,brass=0xc67914
 const sides=[-1,1]
 const axis=(x,y,z,a,b,r,c,k=2,f=r,n=12)=>rod([x,y+a,z],[x,y+b,z],r,c,k,f,n)
 // Extrude across the eight flats. Inset returns catch the sun at glancing angles.
 function shell(x,y,z,w,d,h,col,ch=.22,tip=1,drop=0,k=0){
  const lip=min(.05,.12*d,.067*h,.059*w)
  function ring(t,shrink){
   const a=w*.5*mix(1,tip,t)-shrink,b=h*.5*mix(1,tip,t)-shrink
   const j=min(ch,a*.87,b*.87)
   return [[-a+j,-b],[a-j,-b],[a,-b+j],[a,b-j],[a-j,b],[-a+j,b],[-a,b-j],[-a,-b+j]]
     .map(([u,v])=>V(x+u,y+(t-.5)*d,z+v+t*drop))
  }
  const R=[ring(0,lip),ring(lip/d,0),ring(1-lip/d,0),ring(1,lip)]
  for(let i=0;i<8;i++){
   const j=(i+1)%8
   for(let t=0;t<3;t++)quad(R[t][i],R[t+1][i],R[t+1][j],R[t][j],col,t===1||k?k:6)
  }
  for(let i=1;i<7;i++){
   quad(R[0][0],R[0][i],R[0][i+1],null,col,k)
   quad(R[3][0],R[3][i+1],R[3][i],null,col,k)
  }
 }
 // A turned lip, deep socket or lamp bezel. Each step is [axial, radius, finish, material].
 function turned(x,y,z,steps,n=8){
  let last
  for(let [t,r,c,k=2] of steps){
   const ring=Array.from({length:n},(_,i)=>V(x+r*cos(tau*(i+.5)/n),y+t,z+r*sin(tau*(i+.5)/n)))
   if(last)for(let i=0;i<n;i++){
    const j=(i+1)%n
    quad(last[i],ring[i],ring[j],last[j],c,k)
   }
   last=ring
  }
 }
 // Three jaws of a coring chuck. This stamp can be struck on any planar face.
 function mark(at,R,color){
  for(let i=0;i<3;i++){
   const a=tau*i/3,u=cos(a),v=sin(a),f=(x,y)=>at(R*(x*u+y*v),R*(y*u-x*v))
   quad(f(.154,.136),f(.154,.86),f(0,1.05),f(-.154,.86),color)
   quad(f(.154,.136),f(-.154,.86),f(-.154,.136),null,color)
  }
 }
 function socket(end){
  const y=2.165*end
  const turns=[[-.025,.999],[.09,1.003,ash,0],[.142,.96,ivory,6],[.142,.873,ivory,0],[.075,.84,gun],[.068,.706,seam],[.179,.68,coal],[.204,.634,steel,1],[.204,.576,gun],[.15,.546,seam],[.074,.51,coal]]
  if(end<0)turns.reverse()
  turned(0,y,0,turns.map(([d,...p])=>[d*end,...p]))
  axis(0,y,0,0,.076*end,.504,seam,0,.504,8)
  detail(1)
  for(let i=0;i<8;i++){
   const a=tau*i/8
   fasten(.712*cos(a),y+.083*end,.712*sin(a),end,.039)
  }
  for(let j=-3;j<=3;j++){
   const z=j*.106
   slab(0,y+.081*end,z,sqrt(.19-z*z)*2,.018,.019,coal,.004)
  }
  detail(0)
 }
 function cassette(out){
  // Dark gasket remains in each panel gap. The longitudinal stripes fold onto the outer wall.
  shell(0,0,0,1.806,4.367,1.806,seam,.5)
  for(let [lo,hi] of [[-2.168,-1.95],[-1.928,-.16],[-.138,1.686],[1.703,2.167]]){
   const mid=(hi+lo)/2,d=hi-lo
   shell(0,mid,0,1.862,d,1.862,ivory,.548)
   if(lo<-2||lo>1.7)continue
   stripe(0,mid,.932,.439,d-.048,.019,wine)
   for(const sign of sides){
    const p=(q,y)=>V(sign*(.383+q),mid+y*sign,.932-q)
    const a=d*.5-.048
    quad(p(.095,-a),p(.333,-a),p(.333,a),p(.095,a),wine)
    slab(sign*.932,mid,-.242,.018,d-.038,.209,wine,.006)
   }
  }
  for(let end of sides)socket(end)
  // Radiator pack. Separate slopes leave a narrow dark recess around the louvers.
  slab(out*.929,-1.146,-.094,.153,1.486,.774,gun,.092)
  slab(out*1.009,-1.146,-.094,.068,1.36,.617,seam,.033)
  for(let i=0;i<4;i++)slab(out*1.053,-1.146,-.284+i*.128,.049,1.171,.057,0xf17622,.012,0,0,1,10)
  detail(1)
  const face=(u,v)=>V(out*.946,1.182+u*out,.079+v)
  mark(face,.248,claret)
  for(let e of sides){
   const f=(u,v)=>V(e*.947,.47+e*u,.105+v)
   quad(f(-.401,-.21),f(.401,-.21),f(.401,.21),f(-.401,.21),claret,5,true)
   for(let u of [-1.815,-.287,-.007,1.535,1.917]){
    for(let v of [-.292,.295])
     rod([e*.929,u,v],[e*.954,u,v],.026,steel,2,.025,6)
    rod([.308*e,u,.925],[.308*e,u,.955],.03,gun,2,.027,6)
   }
   for(let y of [-1.37,.024,1.572]){
    slab(e*.518,y,.789,.294,.3,.22,seam,.045)
    slab(e*.471,y,.887,.237,.214,.124,steel,.03)
    rod([e*.44,y,.937],[e*.44,y,1.007],.074,coal,2,.064,6)
   }
   for(let y of [-1.752,-.636,.712,1.677])
    slab(e*.278,y,.945,.066,.169,.026,ash,.008)
  }
  for(let y of [-.206,1.818]){
   slab(out*.954,y,-.334,.174,.222,.541,coal,.04)
   slab(out*1.035,y,-.334,.069,.151,.422,steel,.017)
   slab(out*1.069,y,-.334,.047,.111,.289,gun,.012)
  }
  detail(0)
 }
 function eye(){
  shell(0,-.4,0,2.392,1.38,1.553,claret,.395,.812,-.09)
  shell(0,.22,0,1.972,.43,1.073,seam,.295,.96,-.047)
  shell(0,.26,.519,1.791,.682,.222,red,.094,.832,-.043)
  shell(0,.14,-.581,1.207,.823,.209,wine,.092,.811,.028)
  for(const e of sides){
   const x=.699*e
   turned(x,.449,-.1,[[0,.211],[.096,.213,gun],[.123,.17,steel,1],[.074,.138,seam]],12)
   axis(x,.449,-.1,-.018,.106,.146,0x340c56,4,.131)
   axis(x,.449,-.1,.105,.126,.104,0xad53f2,9,.072)
   axis(x,.449,-.1,.126,.141,.044,0xffdbff,3,.033)
   slab(e*.889,.192,.29,.232,.548,.575,wine,.052,-e*.318,.035)
  }
  const front=.462
  turned(0,front,0,[[-.081,.492],[.08,.494,coal],[.138,.447,steel,1],[.13,.414,gun],[.067,.392,seam],[.074,.366,brass,2],[.124,.348,steel,1],[.124,.312,0xff7211,8],[.081,.299,seam]],24)
  axis(0,front,0,.04,.101,.301,0x682500,4,.292,24)
  axis(0,front,0,.105,.127,.216,0xe14002,8,.187,24)
  axis(0,front,0,.126,.137,.154,0x651006,0,.14,24)
  axis(0,front,0,.137,.153,.111,0xff8c1a,8,.098,20)
  axis(0,front,0,.154,.157,.058,0xffd68a,3,.053,12)
  detail(1)
  for(const e of sides){
   fasten(e*.543,.598,.487,1,.034)
   for(let j=0;j<3;j++)fasten(e*(.2+.086*j),.545,-.567,1,.016)
  }
  axis(-.147,.58,.156,.008,.019,.029,0xffdc8f,3)
  detail(0)
 }

 if(id==='gnat'){
  // The drone has no pilot or lifting surfaces. Two trusses suspend its survey head.
  for(let e of sides){
   basis(p=>p.clone().multiplyScalar(.706).add(V(e*2.193,-.192,.105)))
   cassette(e);basis(null)
   for(const y of [-.987,.713]){
    for(const h of [-.288,.443])slab(1.18*e,y,h,1.284,.141,.121,gun,.028)
    for(const i of [0,1])
     rod([e*(.631+i*.488),y,-.27],[e*(1.014+i*.488),y,.443],.056,steel,2,.062,5)
    rod([e*1.127,y,.45],[e*1.51,y,-.269],.053,gun,2,.061,5)
   }
   for(const y of [-1.197,.809]){
    const x=2.193*e
    slab(x,y,-.53,.739,.714,.247,seam,.114)
    rod([x,y,-.619],[x,y,-.795],.243,gun,2,.322,12)
    rod([x,y,-.797],[x,y,-.806],.227,0x894cee,3,.227,12)
   }
  }
  shell(0,-.42,.02,1.479,2.217,1.085,coal,.181)
  for(const e of sides){
   shell(e*.344,-.41,.612,.603,1.427,.421,ivory,.107,.91,-.09)
   shell(e*.344,.303,.515,.371,.056,.236,gun,.054)
   stripe(e*.344,.336,.516,.131,.039,.065,brass)
   detail(1)
   for(let j=0;j<5;j++)stripe(e*.34,-.923+.111*j,.805-.0067*j,.32,.063,.039,gun)
   rail([e*.546,-1.21,.185],[e*.849,-1.217,.916],.03,steel)
   detail(0)
  }
  basis(p=>p.clone().multiplyScalar(.819).add(V(0,.993,-.062)))
  eye()
  basis(null)
 }else if(id.startsWith('cell')){
  cassette(s)
 }else if(id==='head'){
  eye()
 }else if(id==='core'){
  // A single short load path from the cells to the waist. The brow is part of the torso.
  slab(0,.09,1.12,2.414,1.967,2.66,coal,.299,0,.12,1.32)
  shell(0,.352,1.559,3.764,2.212,2.621,claret,.57,.855,-.019)
  shell(0,1.346,1.598,3.446,1.095,2.302,wine,.566,.779,-.26)
  shell(0,1.803,2.232,2.2,.779,1.089,wine,.228,.79,-.224)
  slab(0,1.519,2.649,1.75,1.249,.282,red,.082,0,-.143,.714)
  shell(0,1.61,.398,1.284,.901,.542,claret,.171,.704,.083)
  shell(0,1.976,2.072,1.94,.536,.36,red,.094,.838,-.16)
  mark((u,v)=>V(-u,2.207,2.293+v),.234,ivory)
  // Recessed vanes under the two split cheek shields.
  for(let e of sides){
   rod([e*1.32,0,1.91],[e*2.872,0,1.91],.882,gun,2,.873,12)
   for(const x of [1.691,1.87,2.163,2.325])rod([e*x,0,1.91],[e*(x+.102),0,1.91],.917,x<2?seam:steel,2,.917,12)
   shell(e*1.048,.497,2.386,.824,2.625,.904,ivory,.162,.857,-.153)
   shell(e*1.326,1.789,1.256,.909,.53,1.579,coal,.161,.84,-.102)
   for(let j=0;j<7;j++)slab(e*1.33,2.072,.749+.143*j,.604,.083,.058,brass,.014,0,0,1,7)
   slab(e*.842,.19,2.839,.765,1.639,.17,ash,.047)
   rail([e*.717,-.28,2.813],[e*.717,-.28,3.184],.035,brass)
   rail([e*.717,-.28,3.184],[e*.717,.629,3.184],.035,brass)
   rail([e*.717,.629,3.184],[e*.717,.629,2.766],.035,brass)
   detail(1)
   for(let j=0;j<5;j++)stripe(e*1.035,.276+.204*j,2.811-.012*j,.553,.1,.064,gun)
   for(let j=0;j<3;j++)fasten(e*(.356+.11*j),2.184,2.374,1,.032)
   for(let j=0;j<2;j++){
    const a=1.79+.208*j
    const points=[[e*a,-.412,1.57],[e*(a+.241),-.628,.391],[e*(a+.494),-.5,.142],[e*(a+.769),-.185,.36],[e*(a+.991),-.152,1.484]]
    for(let i=1;i<points.length;i++)rail(points[i-1],points[i],.087,seam)
   }
   detail(0)
  }
  slab(0,.817,2.929,.91,1.085,.209,gun,.052)
  for(let i=0;i<3;i++)stripe(0,.519+.228*i,3.027,.56,.113,.036,seam)
 }else if(id.startsWith('cheek')){
  // These cheeks physically separate when the leg locks engage.
  shell(0,-.331,0,1.141,1.68,1.846,claret,.27,.771,-.203)
  shell(0,.087,.052,1.081,.913,1.703,wine,.21,.771,-.19)
  slab(s*.007,.485,.057,.727,.289,1.372,red,.101,-s*.356,-.364,.865)
  detail(1)
  for(const e of sides){
   fasten(e*.184*s-s*.12,.603,.42,1,.04)
   fasten(e*.183*s+s*.145,.781,-.423,1,.04)
  }
 }else if(id==='root'){
  slab(0,0,-.029,2.411,1.535,1.112,seam,.18)
  slab(0,.685,-.135,.978,.682,1.127,gun,.14,0,.103,1.232)
  slab(0,.973,-.11,.549,.231,1.097,wine,.096,0,.107,1.377)
  for(let e of sides){
   const x=e*.842
   slab(x,.097,.113,.999,1.53,1.079,coal,.155,0,-.1,.923)
   rod([x*.373,-.16,.14],[x*1.58,-.16,.14],.454,steel,2,.422)
   detail(1)
   vent(x,.836,.081,.56,.58,1,4)
   fasten(e*.151,1.136,.197)
   detail(0)
  }
 }else if(id==='booster'){
  for(let e of sides){
   const x=e*.866
   shell(x,-.396,.363,1.284,1.218,2.173,gun,.269)
   shell(x,-.627,.637,1.359,1.003,1.777,ivory,.217)
   stripe(x,-1.141,.54,.257,.04,1.328,claret)
   vent(x,-1.167,.263,.857,.784,-1,6)
   rod([x,-.932,-.457],[x,-.983,-1.168],.351,coal,2,.457,12)
   rod([x,-.983,-1.173],[x,-.983,-1.194],.374,0x29162c,4)
  }
 }else if(id==='backR'){
  // Recessed pipe ends at the actual backR attachment, including recoil.
  const z=rig.mounts.backR.at[2]-bone.head[2],y=rig.mounts.backR.at[1]-bone.head[1]
  axis(0,y,z,-3.842,-1.819,.612,coal,2,.578,12)
  axis(0,y,z,-2.259,-.127,.441,gun,2,.408,24)
  for(let t of [-2.777,-2.47,-1.825,-1.711,-1.065])axis(0,y,z,t-.08,t,.479,steel,2,.502,20)
  turned(0,y,z,[[-.197,.433],[-.194,.498,coal],[-.035,.498,gun],[-.012,.453,steel,1],[0,.361,bright,1],[-.573,.346,seam]],20)
  axis(0,y,z,-.87,-.56,.369,seam,0,.35,20)
  detail(1)
  for(const e of sides){
   rail([e*.416,y-2.901,z-.238],[e*.419,y-1.032,z-.235],.046,ash)
   rail([e*.435,y-2.037,z+.183],[e*.433,y-.227,z+.161],.03,coal)
  }

 }else if(id.startsWith('armUp')){
  const x=s*1.234
  rod([s*.45,-.07,.186],[x,.359,-1.687],.679,coal,2,.55,10)
  slab(s*.887,.197,-.553,1.283,1.462,1.492,ivory,.207,-s*.486,-.491,.85)
  rod([x-s*.622,.374,-1.511],[x+s*.658,.374,-1.511],.584,gun,2,.55,12)
  rod([x+s*.614,.374,-1.511],[x+s*.724,.374,-1.511],.431,steel,2,.401,12)
  for(const e of sides){
   rod([s*.667+e*.427,.489,.106],[x+e*.371,.83,-1.642],.129,coal)
   rod([s*.959+e*.4,.632,-.719],[x+e*.371,.83,-1.642],.136,bright,1)
  }
  detail(1)
  for(let j=0;j<3;j++)slab(s*1.492,.081+j*.275,-.603,.143,.11,.57,coal,.03,-s*.21,-.235)
 }else if(id.startsWith('armLow')){
  const x=0
  shell(x,.385,-.11,1.41,1.539,1.475,coal,.321)
  for(const e of sides)axis(e*.491,0,.111,-.126,1.684,.168,steel,1)
  shell(0,.529,.164,1.648,1.29,1.409,ivory,.335,.934,-.084)
  slab(0,.537,.887,.956,1.104,.148,wine,.053)
  for(let y of [.283,.926])rail([-.282,y,.902],[.282,y,.902],.036,brass)
  if(s===1){
   const [a,b,c]=V(...rig.mounts.armR.at).sub(V(...bone.head)).toArray()
   axis(a,b,c,-3.254,-.966,.873,gun,2,.968,12)
   for(let i=0;i<8;i++){
    const p=tau*i/8,u=cos(p)*.807,v=sin(p)*.807+c
    axis(u,b,v,-2.907,-1.111,.108,i%2?steel:coal,1)
   }
   shell(0,1.802,c,2.032,.981,1.968,ivory,.449)
   shell(0,2.724,c,1.941,.665,1.906,ivory,.413)
   slab(s*.962,2.038,c,.221,1.469,.854,claret,.083)
   slab(0,1.913,.819,.771,2.184,.377,ash,.141)
   for(const e of sides){
    axis(e*.494,0,.679,.776,2.808,.139,coal)
    axis(e*.494,0,.679,1.066,2.412,.116,bright,1)
    slab(e*.999,2.036,c,.209,1.057,.562,gun,.054)
    for(let j=0;j<4;j++)slab(e*1.101,1.661+j*.248,c,.054,.113,.39,seam,.016,0,.102)
    for(let j=0;j<3;j++)slab(e*.45,1.494+j*.495,.682,.213,.125,.271,gun,.029)
   }
   for(let j=0;j<4;j++)stripe(0,1.524+j*.271,1.015,.482,.131,.065,coal)
   axis(a,b,c,-1.15,-.419,.928,coal,2,.827,12)
   axis(a,b,c,-.477,-.296,.591,gun,2,.546,12)
   for(let i=0;i<10;i++){
    const p=tau*i/10,u=cos(p)*.676,v=sin(p)*.676+c
    axis(u,b,v,-.911,-.309,.165,i%2?steel:gun,2,.154,6)
    axis(u,b,v,-.331,-.14,.161,bright,1,.115,6)
    axis(u,b,v,-.14,-.086,.111,coal,2,.095,6)
   }
   turned(0,b,c,[[-.331,.503],[-.17,.471,steel],[-.094,.369,gun],[-.063,.277,ash,1],[-.33,.243,seam]],10)
   axis(0,b,c,-.308,-.267,.217,seam,0)
   axis(0,b,c,-.288,-.236,.107,brass,7)
   detail(1)
   for(let y of [1.419,2.15,2.877])for(const e of sides)fasten(e*.452,y,.633)
  }else{
   shell(0,1.552,-.061,1.604,1.218,1.507,wine,.247,.877,-.095)
   slab(-.53,1.346,.437,.49,1.49,.591,red,.079)
   for(let i=0;i<3;i++){
    const x=.322*(i-1)
    rod([x,1.936,-.037],[x,2.428,.006],.188,gun,2,.192,6)
    rod([x,2.416,.007],[x,2.788,-.331],.186,steel,2,.188,6)
    rod([x,2.781,-.325],[x,2.625,-.732],.179,coal,2,.118,6)
   }
   rod([.401,1.92,-.55],[.219,2.264,-.944],.234,gun)
   rod([.22,2.254,-.938],[.18,2.525,-.801],.197,steel,2,.105)
  }
 }else if(id.startsWith('thigh')){
  const y=rig.leg.knee[1],z=rig.leg.knee[2]-rig.leg.hip[2]
  rod([0,0,.042],[0,y,z],.528,gun,2,.456)
  slab(0,.186,-.617,1.462,1.387,1.644,ivory,.261,s*.105,-.536,.962)
  slab(s*.52,.17,-.682,.653,1.582,1.238,ash,.194,s*.148,-.482,1.14)
  slab(0,.82,-.796,.962,.269,1.394,coal,.114,0,-.445)
  rod([0,.59,-.638],[0,y+.578,z+.087],.367,seam,2,.342,12)
  rod([0,.76,-.866],[0,y+.578,z+.079],.286,bright,1,.29,14)
  rod([0,1.051,-1.708],[0,1.085,-1.872],.354,steel)
  for(let i of sides)rod([i*.499,.38,-.623],[i*.551,y,z],.105,steel,1)
  detail(1)
  for(let j=0;j<3;j++)slab(s*.859,.47-j*.233,-.613,.052,.085,.461,coal,.015,s*.076,-.171)
 }else if(id.startsWith('shin')){
  const z=rig.leg.ankle[2]-rig.leg.knee[2],y=rig.leg.ankle[1]-rig.leg.knee[1]
  rod([0,0,.053],[0,y,z],.594,gun,2,.481)
  rod([-s*.627,0,0],[s*.806,0,0],.589,coal,2,.589,12)
  rod([s*.777,0,0],[s*.859,0,0],.407,steel,2,.427,12)
  rod([s*.821,0,0],[s*.924,0,0],.259,seam,2,.244,8)
  slab(0,-.023,-.986,1.814,1.889,2.212,claret,.302,0,.421,.783)
  slab(0,.467,-.737,1.512,1.231,2.184,wine,.172,0,.55,.761)
  for(let e of sides){
   slab(e*.636,.35,-.862,.376,1.563,2.143,wine,.088,-e*.124,.453,.86)
   rod([e*.682,-.268,-.853],[e*.701,y,z],.11,bright,1)
   rod([e*.682,-.268,-.853],[e*.69,-.389,-1.86],.164,coal)
  }
  // Guides, a sliding strut and the outside cover come down to the ankle.
  const wall=s*.913
  slab(wall,-.009,-.986,.192,1.028,1.731,coal,.074,-s*.128,.375,.949)
  slab(wall+s*.095,-.084,-.941,.189,.748,1.18,red,.075,-s*.051,.242)
  rod([wall,.559,-.254],[wall+s*.034,.212,-1.919],.118,gun)
  rod([wall+s*.034,.212,-1.907],[wall,.145,-2.25],.099,bright,1)
  rod([wall,.59,-.292],[wall+s*.057,.371,-1.357],.14,steel)
  detail(1)
  for(let j=0;j<5;j++){
   const h=-.612-j*.151,q=-.018-j*.028
   slab(wall+s*.18,q,h,.055,.385,.052,seam,.01,0,.07)
  }
  for(let e of sides){
   slab(e*.536,.936,-1.426,.162,.336,.677,claret,.046,e*.057,.227)
   fasten(e*.524,1.162,-1.226,1,.047)
  }
  detail(0)
  for(let j=0;j<3;j++){
   const y=1.037+j*.107,z=-.989+j*.409
   slab(0,y,z,.982-j*.078,.191,.378,j===0?claret:wine,.05,0,.1)
   detail(1)
   for(let e of sides)fasten(e*(.376-j*.034),y+.107,z,1,.035)
   detail(0)
  }
 }else if(id.startsWith('foot')){
  const z=-rig.leg.ankle[2]
  slab(0,.249,z+.166,1.816,2.529,.332,seam,.16)
  slab(0,.086,z+.589,1.711,2.214,.974,gun,.192,0,-.304,.727)
  slab(0,.924,z+.399,1.112,1.679,.773,ash,.16,0,-.371,.801)
  slab(0,1.586,z+.344,.925,.602,.609,gun,.095,0,-.374,.861)
  slab(0,1.195,z+.701,.941,1.176,.26,ash,.085,0,-.424,.807)
  slab(0,1.656,z+.53,.753,.537,.271,coal,.057,0,-.234,.939)
  slab(0,1.881,z+.231,.821,.168,.259,seam,.051,0,-.111,.845)
  slab(0,1.368,z+.867,.737,.224,.142,coal,.048)
  for(const e of sides){
   rail([e*.243,1.285,z+.849],[e*.243,1.248,z+1.039],.038,brass)
   slab(e*.69,.406,z+.401,.584,1.836,.664,coal,.119,-e*.056,-.175,.814)
   slab(e*.734,.519,z+.544,.476,1.045,.451,steel,.094,-e*.043,-.381,.716)
  }
  rail([-.244,1.248,z+1.039],[.244,1.248,z+1.039],.044,brass)
  detail(1)
  for(let i=-2;i<=2;i++){
   slab(i*.142,1.889,z+.208,.071,.136,.203,steel,.018,0,-.042)
   slab(i*.124,1.932,z+.451,.056,.079,.093,seam,.009)
  }
  for(let j=0;j<3;j++)stripe(0,.678+j*.155,z+.866,.437,.071,.026,seam)
  detail(0)
  for(let e of sides){
   slab(e*.68,.639,z+.311,.527,1.951,.622,steel,.121,-e*.112,-.361,.836)
   slab(e*.681,1.724,z+.316,.362,.179,.29,coal,.054,0,-.129)
   slab(e*.681,1.824,z+.334,.236,.067,.071,brass,.017,0,0,1,7)
   rail([e*.314,.873,z+.72],[e*.314,.873,z+.918],.038,brass)
   detail(1)
   for(let i=0;i<9;i++){
    const y=-.841+i*.278
    slab(e*.947,y,z+.143,.254,.209,.286,coal,.038)
    slab(e*1.065,y,z+.148,.074,.133,.161,steel,.017)
    rod([e*1.103,y,z+.146],[e*1.126,y,z+.148],.035,seam,2,.038,6)
   }
   for(let j=0;j<2;j++){
    fasten(e*.659,1.789,z+.221+j*.203)
    fasten(e*.316,1.926,z+.185+j*.169)
    rod([e*.851,-.05+j*.667,z+.651],[e*1.001,-.05+j*.667,z+.651],.082,steel,2,.081,6)
   }
   detail(0)
  }
  rail([-.314,.873,z+.918],[.314,.873,z+.918],.041,brass)
 }
}


// A cell or cheek is a child of the moving torso. The campaign still owns the bones.
function castPart(rig,id,parent,rest){
 const g=geometry([],[],[],[])
 attr(g,'stamp',[])
 const e=mesh(g,rig.style.base,parent)
 e.name=id
 const shell=armour(rig,{id},e)
 rig.extra.push(shell)
 rig.fittings.push({e,rest})
 return e
}
function sightLights(e){
 const centre=glow(e,0xff841a,2.384,[0,.772,0],.573)
 const side=[-1,1].map(i=>glow(e,0x9446ff,1.04,[i*.699,.631,-.1],.48))
 return (threat,charge)=>{
  centre.material.color.setHex(0xff8f14).lerp(col(0xff1404),threat)
  centre.material.opacity=.485+threat*.548
  centre.scale.setScalar(2.35+1.16*threat)
  for(const l of side){
   l.material.opacity=.46+charge*1.042
   l.scale.setScalar(1.03+charge*2.746)
  }
 }
}
function fitHydra(rig){
 const {by}=rig,core=by.core.e,sensor=by.head.e,mortar=by.backR.e
 const lights=sightLights(sensor)
 function add(id,x,y,z){
  const m=castPart(rig,id,core,V(x,y,z).add(by.core.rest))
  m.layers.enable(4);m.position.set(x,y,z)
  return m
 }
 const flanks=[-1,1].map(s=>{
  const suffix=s===1?'R':'L'
  return {s,cell:add('cell'+suffix,s*3.209,.081,2.758),
          cheek:add('cheek'+suffix,s*1.428,1.712,1.496),tool:by['armLow'+suffix].e}
 })
 function track(part,x,y,z){
  part.position.set(x,y,z).applyQuaternion(core.quaternion).add(core.position)
  part.quaternion.copy(core.quaternion)
 }
 rig.deploy=({brace=0,kick=0,open=0,charge=0})=>{
  const heat=rig.style.uniforms
  heat.warning.value=open;heat.charge.value=charge
  track(sensor,0,2.033,1.228)
  sensor.rotateX(.041+.199*brace)
  lights(open,charge)
  track(mortar,.713,-1.172,3.466-.32*kick)
  mortar.rotateX(1.169+.119*brace)
  for(const {s,cell,cheek,tool} of flanks){
   tool.position.x+=1.341*s
   tool.rotateX(s>0?-.841+brace*.535:-1.279+.31*brace)
   tool.rotateZ(s*.175)
   cell.position.x=s*(3.209+.242*brace)
   cell.position.z=2.758+.148*brace
   cell.rotation.set(-.085+.256*brace,-s*(.059+.152*brace),s*.054)
   cheek.position.x=s*(1.428+.676*open)
   cheek.rotation.y=-s*(.119+.218*open)
  }
 }
}
function makeGnat(i){
 const parent=group(),body=group(parent)
 body.rotation.x=-PI/2
 const style=sun.finish(2,markings(2,7+i)),u=style.uniforms
 const rig=parent.hull={id:2,designation:'gnat'+i,bones:[],by:{},style,extra:[],fittings:[],span:5.78,base:parent.position,aerial:true}
 const casework=castPart(rig,'gnat',body,V(0,0,5))
 shadeRecesses(rig)
 const nose=group(casework)
 nose.position.set(0,.993,-.062);nose.scale.setScalar(.819)
 const lights=sightLights(nose)
 const ion=shader(`
  varying vec2 U;
  void main(){
   U=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`,`varying vec2 U;uniform float clock;
  void main(){
   vec3 c=mix(vec3(1.,.8,1.),vec3(.43,.143,.937),smoothstep(0.,.37,U.y));
   float w=.77+.23*sin(U.y*27.-24.*clock);
   gl_FragColor=vec4(c,w*.48*pow(1.-U.y,2.61));
  }`,{transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 ion.name="ion"
 const jets=[]
 for(const s of [-1,1])for(const y of [-1.197,.809]){
  const mount=group(casework)
  mount.position.set(s*2.193,y,-.831)
  glow(mount,0x9353ff,2.12,[0,0,-.05],.748)
  const torch=mesh(plumeBody,ion,mount)
  torch.rotation.x=-PI/2;torch.position.z=-.499;torch.scale.set(.749,.222,.749)
  jets.push(mount)
 }
 parent.observe=(t,alert,charge)=>{
  u.anchor.value.copy(parent.position);u.warning.value=alert;u.charge.value=charge
  lights(alert,charge)
  for(let j=0;j<jets.length;j++)jets[j].scale.z=.811+.328*sin(t*16+2*i+j)+.395*charge
 }
 return parent
}
