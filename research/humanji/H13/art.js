function paint(c,take,t,mass,trails){
 const {target:j,released,expansion}=take.clip(t/take.seconds)
 const ink='#162d37',hair='#142c38',skin='#f4b385',shade='#c87857',sleeve='#2e686a',light='#6a9a8c',brass='#ffc669'
 const P=([x,y,z])=>[157+y*.54+x*.072,143-(z-1344)*.54+x*.038]
 const fill=(col,d)=>{c.fillStyle=col;c.fill(new Path2D(d))}
 function line(col,w,...pts){c.strokeStyle=col;c.lineWidth=w;c.beginPath();for(let q of pts)c.lineTo(...q);c.stroke()}
 function dot(col,[x,y],r){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
 function box(col,x,y,w,h,r=0){c.fillStyle=col;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
 c.lineCap='round';c.lineJoin='round'
 const bg=c.createLinearGradient(0,0,500,346);bg.addColorStop(0,'#173744');bg.addColorStop(1,'#265058')
 box(bg,0,0,500,346)
 for(let x=24;x<500;x+=36)line('#ffffff0b',1,[x,0],[x,346])
 for(let y=14;y<346;y+=36)line('#ffffff0b',1,[0,y],[500,y])
 c.save();c.translate(0,26)
 let W=P(j.wristR),F=P(j.wristL),home=P(take.sample(0).target.wristR)
 c.setLineDash([4,6]);line('#e3f2e483',1,[272,home[1]],[478,home[1]]);c.setLineDash([])
 for(let i=-3;i<4;i++)line('#bdd3cc88',1,[474,home[1]+i*27],[480,home[1]+i*27])
 function arm(s,far){
 const A=P(j['shoulder'+s]),B=P(j['elbow'+s]),D=P(j['wrist'+s])
 const mid=(p,q,u)=>p.map((v,i)=>v+(q[i]-v)*u)
 const elbow=mid(A,B,.78)
 line(ink,41,A,B);line(ink,30,B,D)
 line(far?'#a76450':shade,35,A,B);line(far?'#aa6e59':skin,25,B,D)
 line(far?'#1d494f':sleeve,47,A,elbow)
 if(!far){
 line('#548a81',6,mid(A,B,.15),mid(A,B,.61))
 line('#23565c',45,mid(A,B,.71),mid(A,B,.76))
 line('#76a599',5,mid(A,B,.72),mid(A,B,.77))
 line('#ffd3a5',5,mid(B,D,.22),mid(B,D,.85))
 }
 dot(far?'#bb795f':skin,D,15)
 }
 arm('L',true)
 const lift=expansion*9
 c.save()
 c.translate(157,440);c.rotate(.032*expansion);c.translate(-157,-440)
 fill('#102a34',`M84 340 Q109 244 ${98-lift*.3} 190 Q93 152 130 122 L177 123 Q207 148 ${213+lift} 196 L${200+lift*.45} 256 L220 341 Z`)
 fill(sleeve,`M89 340 Q107 251 ${103-lift*.3} 187 Q97 157 128 126 L174 127 Q202 144 ${210+lift} 196 L${196+lift*.45} 262 L214 340Z`)
 fill('#20515a','M90 340 L105 222 L137 262 L120 251 L135 340Z')
 fill(shade,'M136 79 L169 87 L169 130 L184 147 Q141 149 122 125 Q142 112 136 79Z')
 fill(light,'M115 131 L126 115 Q145 133 177 128 L183 138 Q141 153 115 131')
 dot(hair,[111,64],30);dot('#37535a',[104,56],16);dot(hair,[110,62],19)
 line('#e89958',5,[128,46],[127,75])
 fill(skin,'M133 56 Q155 19 188 49 L196 70 L207 85 L198 88 Q197 116 183 115 L150 102 Q129 92 133 56')
 fill(hair,'M128 96 Q92 51 139 28 Q181 10 201 51 Q171 42 160 61 L151 86 L140 105Z')
 fill('#34515b','M121 61 Q128 27 169 32 Q141 37 121 61')
 fill('#223e4b','M159 38 Q183 36 199 65 Q170 51 161 58Z')
 dot(shade,[150,82],10);dot(skin,[153,82],8);dot(brass,[148,94],3)
 line(hair,3,[176,66],[190,66]);line(hair,2,[180,75],[190,75]);dot(hair,[188,77],2.8)
 line('#934e46',1.8,[187,99],[195,98])
 c.restore()
 const mx=(W[0]+F[0])/2,my=(W[1]+F[1])/2
 let x=released?157+420*.54:mx,y=released?143-16*.54+2648.7*(t-take.at)**2:my
 box('#102933',x-50,y+18,100,65,9);box('#da8247',x-47,y+20,94,59,7)
 box(brass,x-47,y+20,94,12,4);box('#9e5034',x-47,y+37,94,3)
 for(let o of [-34,27])box('#693f36',x+o,y+21,7,57,2)
 c.fillStyle='#362f29';c.font='bold 15px monospace';c.textAlign='center';c.fillText(mass+' KG',x,y+64)
 line(ink,9,[mx-24,my+18],[mx-24,my-5],[mx+24,my+5],[mx+24,my+18])
 line(brass,4,[mx-24,my+18],[mx-24,my-5],[mx+24,my+5],[mx+24,my+18])
 arm('R',false)
 line('#7f4536',4,[W[0]-6,W[1]+8],[W[0]+8,W[1]+9])
 for(let i=0;i<3;i++)line('#ffd3a5',4,[W[0]+4+i*4,W[1]-6+i*2],[W[0]+4+i*4,W[1]+i*2])
 if(trails&&released){
 let pts=[];for(let u=take.at;u<t;u+=1/100)pts.push(P(take.sample(u).target.wristR))
 line('#fff1ab',2,...pts,W);dot('#fff1ab',W,4)
 }
 c.restore()
}
