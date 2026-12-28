// The Survey / The same crater, at four distances.
const words=[
 [5.35,10.36,'IRON ROSE','This rock hits Bloomquarry in eleven days. Find us a burn site.'],
 [10.93,14.02,'VANGUARD','Cole, that’s two kilometres of rock.'],
 [14.4,19.29,'COLE','One centimetre a second, kid. That’s nine kilometres by then.'],
 [19.74,22.34,'VANGUARD','Your daughter still on nights at the yard?'],
 [22.7,25.41,'COLE','She just got home. Let’s keep it quiet.'],
 [25.84,28.85,'COLE','I’ll hold the relay. Check the far side.'],
 [31.08,35.32,'COLE','Three Rock Hydra drones. They’re guarding the claim.'],
 [38.41,42.10,'VANGUARD','Platinum under both pads. We can anchor here.'],
 [42.48,46.55,'COLE','I’ll draw the fast one off. Keep that Rhino off the pads.'],
 [47,50.61,'COLE','Watch his feet. He has to brace to fire.'],
 [55.63,59.02,'VANGUARD','Both pads clear. Rose, send down the candles.'],
 [62.56,66.26,'IRON ROSE','Final approach. Get behind the ridge.'],
 [69.54,74.64,'IRON ROSE','Track confirmed. We’ll clear the yard by nine and a half kilometres.'],
 [74.92,76.79,'VANGUARD','Want to call her?'],
 [77,79.57,'COLE',recipe.closingLine]
]
const runtime=80,shots=[0,6.9,12,17.4,21.8,25.4,29.6,32.4,35.95,39.6,42.42,46.4,49.2,51.6,55.4,59.15,63.72,67,71.2,80]
const droneDeath=[34.11,36.39,38.02]
function pathHero(t){
 let a=ease(t,16.95,23.1),b=ease(t,24.35,29.94),c=ease(t,31.85,40.35),d=ease(t,40.82,45.66),e=ease(t,48.55,50.03),f=ease(t,50.57,52.67)
 let x=-32+52*a-13*b-24*c+22*d-31*e+16*f-13*ease(t,55,58.4)
 let z=251-86*a-60*b-174*c-21*d-4*e-22*f+35*ease(t,55,58.4)
 if(t>=60){x=-21+18*ease(t,60,66.6);z=-81+176*ease(t,60,66.6)}
 return here(x,z,.16+(sin(PI*c)*2+sin(PI*e)*4+sin(PI*f)*2+sin(PI*ease(t,60,66.6))*4))
}
function pathCole(t){
 let a=ease(t,17.6,23.5),b=ease(t,36,43),c=ease(t,42.4,46.1),d=ease(t,51,58),u=ease(t,60,66.8)
 let x=-42+68*a-58*b+158*c-161*d+21*u,z=251-84*a-233*b-6*c-13*d+178*u
 return here(x,z,.12+13*sin(c*PI)+5*sin(b*PI)+3*sin(u*PI))
}
function pathRhino(t){
 let u=ease(t,39,46.89)
 return here(-5+10*u,-270+136*u,.15)
}
function speed(fn,t){return fn(t+.02).distanceTo(fn(t-.02))*25}
// Integrate the same trajectory to give both feet a distance phase after a seek.
const routes=new Map()
function routeAt(path,t){
 if(!routes.has(path)){
   const dist=new Float32Array(4802)
   let v=path(0)
   for(let i=1;i<dist.length;i++){
    const next=path(i/60)
    dist[i]=dist[i-1]+hypot(next.x-v.x,next.z-v.z);v=next
   }
   routes.set(path,dist)
 }
 const i=floor(t*60),a=routes.get(path),v=path(t+.01).sub(path(t-.01))
 return {x:v.x,z:v.z,distance:mix(a[i],a[i+1],t*60-i)}
}
function pilot(t){
 let p=pathHero(t)
 let y=.31-.85*ease(t,15.2,17)+.74*ease(t,23,24)-.06*ease(t,29,32)
 if(t>=32&&t<40){
 let aim=cross(patrol(0,t),patrol(1,t),ease(t,34.11,34.51))
 aim=cross(aim,patrol(2,t),ease(t,36.39,36.78))
 y=mix(face(p,aim),face(p,rForAim()),ease(t,38,40))
 function rForAim(){return pathRhino(t)}
 }
 else if(t>=40&&t<=55.6)y=face(p,pathRhino(t))
 else if(t>55.6)y=-.5+1.34*ease(t,55.6,58.6)+2.24*ease(t,59.2,60.14)+3.18*ease(t,66.25,67.8)
 return y
}
function direct(t){
 t=clamp(t,0,79.999);beginScene(t)
 const p=pathHero(t),q=pathCole(t),r=pathRhino(t),eye=relative(p,0,4.8,0),centre=relative(r,0,6.5,0)
 const drone=patrol(t<34.11?0:t<36.39?1:2,t)
 const shot=shots.findIndex(x=>x>t)-1,start=shots[shot],u=seg(t,start,shots[shot+1]),w=smooth(u)
 const shotAt=(v,d,f,roll=0)=>lens(v,d,f,roll)
 // Cinematography shares the playing field, joints, emitters and landmarks with free control.
 if(shot===0){
   const from=V(930-390*u,1590-300*u,2600-540*u)
   shotAt(from,V(-620+180*u,51,78),45-4*u,-.072+.022*u)
   rose.position.copy(cross(from,V(0,100,0),.142+.11*u)).add(V(-192+385*u,50-u*132,0));rose.rotation.set(.07,-.22,.12)
 }else if(shot===1){
   const k=(exp(-3.35*u)-exp(-3.35))/(1-exp(-3.35))
   let v=V(-24+440*k,16.8+1220*k,271+394*k)
   shotAt(v,V(-36+51*k,6+48*k,245-247*k),54-8*u,.12*(1-u))
 }else if(shot===2){
   shotAt(V(-40+7.5*u,4.34-.7*u,233.4-1.47*u),V(-36.2-1.1*u,5.11,250.8),36.3-4.1*u,.012)
 }else if(shot===3){
   shotAt(relative(p,8.2-1.9*w,3.18+3.7*u,15.3+5*u),relative(p,-4,5.6,-8.4),43+7*u,-.041*sin(u*PI))
 }else if(shot===4){
   shotAt(here(39.7+6*u,140-7*u,3.7+2*u),relative(p,3,5.41,-1.6),31-.5*u,.02)
 }else if(shot===5){
   shotAt(relative(p,-3.43,8.9+5*w,14+3*u),relative(p,-1.43,6.5-6.3*w,-12),50-5*u,-.018)
 }else if(shot===6){
   const v=patrol(1,t)
   shotAt(relative(v,-9.75+13.61*u,3.51-4.31*u,12.45-.779*w),relative(v,-.876+.753*u,.13,-.1),25.61-7.26*u,.062-.102*u)
 }else if(shot===7){
   shotAt(relative(p,-4.96,8.7+2.6*w,14.51+u*2),cross(relative(p,1,5.4,0),patrol(0,t),.205),45+2*u,.055*sin(u*PI))
 }else if(shot===8){
   shotAt(relative(p,14.45+5*u,8.6,14-4*u),cross(eye,patrol(2,t),.41),46+6*u,-.049)
 }else if(shot===9){
   shotAt(relative(p,-19-u*6,14+3*w,23+3*u),V(4,7,-115),47-6*u)
 }else if(shot===10){
   let f=u<.6?u/.6:1
   shotAt(V(-22+58*u,11-4*u,-41-u*10),cross(eye,relative(q,4,-1,-1),.27+.13*f-.395*ease(u,.4,.86)),49+7*u,-.059*sin(PI*u))
 }else if(shot===11){
   shotAt(relative(r,-17+21*u,2.71+.91*u,28.17),relative(r,0,5.93,0),33.3-3.51*u,-.02)
 }else if(shot===12){
   shotAt(relative(p,5,7.1,17.9),cross(eye,centre,.44),43+2*u,.053*sin(PI*u))
 }else if(shot===13){
   shotAt(V(-27+9*u,5+6*u,-105+10*u),cross(eye,centre,.68),44+7*u,-.065+u*.07)
 }else if(shot===14){
   shotAt(V(-28.5+8*u,6.6-2*u,-61),V(-26,6.6,-88),37.5-2*u)
 }else if(shot===15){
   shotAt(V(78-31*u,65+29*u,-34+46*u),V(6,107-77*w,-165),56-8*u,-.078+.092*u)
 }else if(shot===16){
   shotAt(relative(p,-10+4*u,4.6,23),relative(p,-5.5,7,-21),40+5*u,.036)
 }else if(shot===17){
   shotAt(V(9+18*u,39+68*u,125-43*u),V(0,54+36*u,-155),46+4*u,.003*sin(t*52))
 }else{
   const k=(exp(2.8*(u+.24*u*u*(1-u)))-1)/(exp(2.8)-1)
   shotAt(V(27+885*k,107+2121*k,82+3210*k),V(0,76-166*k,-153+151*k),50-9*u,-.097*k)
 }
 let a=pilot(t)
 const cq=-.41-.50*ease(t,15.1,17)+1.14*ease(t,22,23.6)-1.8*ease(t,40.6,42.9)+3.14*ease(t,46,51)-2.69*ease(t,56.6,58.6)-2.09*ease(t,59.12,60.19)-3.13*ease(t,66.1,67.7)
 chassis(hero,p,a,t,speed(pathHero,t),p.y-ground(p.x,p.z),routeAt(pathHero,t))
 chassis(cole,q,cq,t+.43,speed(pathCole,t),q.y-ground(q.x,q.z),routeAt(pathCole,t))
 if(t>38&&t<53.09){
   if(t<=46.4)chassis(rhino,r,face(r,p),t,speed(pathRhino,t),0,routeAt(pathRhino,t))
   if(t>46.4){braceRhino(r,face(r,t<49.56?pathHero(48.45):p),t,47.14,48.67,50.1)
    let v=rhino.muzzle('backR');flash(v,signal,11*ease(t,46.5,48.28)*(1-ease(t,48.67,48.89)),1.7)
   }
 }
 for(let j=0;j<3;j++){
   if(t<droneDeath[j]&&t<39){
    let v=patrol(j,t)
    const cycle=(t*2.5+j*.73)%1,alert=ease(t,30.713+.133*j,31.23+.133*j)
    const charge=t<31.98?ease(t,31.237,31.98):max(1-ease(cycle,0,.28),ease(cycle,.53,1))
    setDrone(j,v,face(v,p),t,alert,charge)
    if(t>31.98&&t<droneDeath[j]&&((t*2.5+j*.73)%1)<.28){
      let d=relative(p,7*sin(j*43+floor(t*2.5)*5),0,5)
      ray(v,d,signal,.57);flashAt(d,.35)
    }
   }else if(t<droneDeath[j]+3.6)boom(patrol(j,droneDeath[j]),t-droneDeath[j],.86)
 }
 if(t>32.45&&t<38.02&&!(t>34.11&&t<34.51||t>36.39&&t<36.78)&&((t*6)%1<.54)){
  let v=hero.muzzle();ray(v,drone,cold,1.34);flashAt(v,.27)
 }
 if(t>37.56&&t<42.3)waypoint(rigs[2].p.position,t)
 if(t>41.83&&t<46.37){
   let d=relative(q,20,4,-18+5*sin(t*3))
   setDrone(1,d,-PI/2,t)
   if((t*6)%1<.57)ray(cole.muzzle(),d,hot,1.39)
 }
 if(t>=47.14&&t<50.32){
   let center=pathHero(48.45);ring(center,9+2*sin(17*t),signal,.8)
   if(t>=48.67&&t<49.56){
    let f=seg(t,48.67,49.56),v=cross(rhino.muzzle('backR'),center,f);v.y+=sin(PI*f)*11
    flash(v,hot,18,3);beam(v,relative(v,0,1.3,-4),0xffc748,.61)
   }
 }
 boom(pathHero(48.45),t-49.56,1.6)
 if(t>50.94&&t<53.1){
  let v=hero.muzzle();ray(v,relative(centre,0,.24*sin(48*t),0),0x27cfff,2.97);flashAt(centre,.91)
 }
 boom(relative(pathRhino(53.09),0,6,0),t-53.09,2.22)
 lightEngines(t-58.66)
 if(t>71.2)stones.rotation.y+=.038*ease(t,71,79.8)
 let sub=words.find(([a,b])=>t>=a&&t<b)
 return {sub,shot}
}
