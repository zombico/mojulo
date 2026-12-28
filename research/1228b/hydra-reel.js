// Camera study. The pair stands at the ridge for scale, the rest samples the mission.
if(capture){
 window.special=function(t){
  let shot
  rose.visible=true
  if(t<3.25){
    shot=0
    const u=t/3.25,p=site(16,106,.12),q=relative(p,-10.86+.88*u,4.27+.291*sin(t*2.7),4.76+1.08*u)
    beginScene(12+t)
    rose.visible=false
    lens(relative(p,-5.323+4.477*u,6.473-3.38*u,26.38-.633*u),relative(p,-3.547+.379*u,6.221+.26*u,-.21),34.587+.452*u,-.034+.012*u)
    chassis(rhino,p,2.542+.112*u,t)
    setDrone(0,q,3.932+.052*u,t)
    drones[0].rotateX(-.183+.066*u)
  }else if(t<5.5){
    shot=1
    const u=(t-3.25)/2.25,now=29.7+2.449*u
    direct(now)
    const q=patrol(1,now)
    lens(relative(q,7.08-7.626*u,2.311-2.01*u,8.431-.41*u),relative(q,.055,.025,0),22.58-2.2*u,.055-.047*u)
  }else if(t<8.5){
    shot=2
    const u=(t-5.5)/3,now=46.493+.89*u
    direct(now)
    const p=pathRhino(now)
    lens(relative(p,-6.146+5.789*u,1.537+.47*u,12.363-.482*u),relative(p,-.967+.733*u,2.07-.426*u,-.116),28.822-2.6*u,.011)
  }else if(t<10.75){
    shot=3
    const u=(t-8.5)/2.25,now=46.858+1.333*u
    direct(now)
    const p=pathRhino(now)
    lens(relative(p,4.776-4.023*u,7.114+.677*u,13.021-.817*u),relative(p,-.583+.381*u,7.577-.716*ease(u,0,.282),1.4),31.423-4.626*u,-.074+.051*u)
  }else if(t<13.5){
    shot=4
    const u=(t-10.75)/2.75,now=48.191+1.329*u
    direct(now)
    const p=pathRhino(now)
    lens(relative(p,-11.34+10.545*u,2.592+1.693*u,27.35+1.44*u),relative(p,-.33,6.041,.3),32.3-1.8*u,-.022)
  }else{
    shot=5
    const u=(t-13.5)/2.5,now=49.526+2.639*u
    direct(now)
    const p=pathHero(now),r=pathRhino(now)
    lens(relative(p,4.441+4.128*u,6.119+1.734*u,12.392+1.706*u),cross(relative(p,1.432,4.074,0),relative(r,0,6.38,0),.298+.13*u),40.326+3.281*u,-.042+.026*u)
  }
  present(shot+50)
  return canvas.toDataURL('image/jpeg',.966).split(',')[1]
 }
}
