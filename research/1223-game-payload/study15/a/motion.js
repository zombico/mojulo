// The cormorant. Gather the legs under the chest, then drive.
function move(s,x,y,b,limit){
 const n=Math.hypot(x,y), u=Math.min(1,Math.max(0,(n-.05)/.95))
 const v=Math.hypot(s.vx,s.vy)
 const speed=(b?2.25:6.34)*u, scale=speed/(n||1)
 const dx=x*scale-s.vx,dy=y*scale-s.vy,d=Math.hypot(dx,dy)
 // Short steps let the runner change direction under a low centre.
 // A push peaks just after each catch, then fades as the leg trails.
 const p=s.phase*2%1
 const push=.84+.32*Math.sin(Math.PI*(2*p+.08))
 const gathering=b&&v<3
 s.coil=Math.min(1,Math.max(0,(s.coil||0)+(gathering?.085:b?0:-.063)))
 const braking=dx*s.vx+dy*s.vy<0
 const force=b?25:braking?16.5:13.6+12*s.coil
 const fraction=Math.min(.6,force*push/(60*(d||1)))
 s.vx+=dx*fraction
 s.vy+=dy*fraction
 const r=Math.hypot(s.vx,s.vy)
 if(r>.09){
   const da=Math.atan2(s.vx,s.vy)-s.a
   const turn=Math.atan2(Math.sin(da),Math.cos(da))
   s.a+=Math.sign(turn)*Math.min(Math.abs(turn)*.44,b?.24:.17)
 }
 // At rest finish the last transfer, bringing the trailing foot home.
 const beat=r>.09?Math.min(6.3,(b?2.95:1.95)+r*.66):p>.00001?3:0
 const step=Math.min(beat/60,r<=.09?1-p:1)
 s.phase=(s.phase+step/2)%1
 s.support=Math.floor(s.phase*2)
 const catchLoad=Math.sin(Math.PI*(s.phase*2%1+.19))**4
 const flex=(b?.56:0)+Math.min(1,r/4)*(.06+.29*catchLoad)+Math.min(.14,d*.04)
 s.load+=(Math.min(1,flex)-s.load)*.34
}
