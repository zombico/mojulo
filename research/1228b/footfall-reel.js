// Camera-only comparison harness for the original and revised Survey renderers.
// In an offline capture copy, insert before the module's final catch.
if(capture){
 window.special=function(t){
  // Identical camera paths and mission samples in both takes.
  let shot
  if(t<3.25){
    shot=0
    const u=t/3.25
    beginScene(13+t)
    const p=site(5,106,.13),q=site(15.5,95,.12)
    lens(relative(p,1.37-4.26*u,1.38+.92*u,16.88-.67*u),relative(p,2.82-.63*u,3.72+.176*u,-.64),33.46+1.81*u,-.035+.024*u)
    chassis(hero,p,2.52+.12*ease(t,1,2.86),t)
    chassis(cole,q,2.53,t+.21)
    hero.bones[1].rotation.x+=.034*sin(t*2.44)
  }else if(t<5.5){
    shot=1
    const u=(t-3.25)/2.25
    beginScene(t+10)
    const p=site(5,106,.13),q=site(15.5,95,.12)
    lens(relative(p,-6.86+3.17*u,5.64-2.32*u,7.28+1.55*u),relative(p,-1.04,5.99-.28*u,1.2),25.61+2.2*u,.031-.037*u)
    chassis(hero,p,2.64+.12*ease(t,3.2,5.3),t)
    chassis(cole,q,2.53,t+.21)
    hero.bones[1].rotation.x+=.034*sin(t*2.44)
  }else if(t<8.5){
    shot=2
    const u=(t-5.5)/3,now=18.16+u*2.14
    direct(now)
    const p=pathHero(now)
    lens(relative(p,12.9+2.83*u,3.1+1.74*u,6.5+9.4*u),relative(p,-2.39,3.37,-1.04),38-8.1*u,-.072+.038*u)
  }else if(t<10.75){
    shot=3
    const u=(t-8.5)/2.25,now=46.61+u*1.14
    direct(now)
    const p=pathRhino(now)
    lens(relative(p,-6.77+2.17*u,1.31-.25*u,8.04+1.19*u),relative(p,0,1.418-.31*u,.13),28-3*u,.027-.027*u)
  }else if(t<13.5){
    shot=4
    const u=(t-10.75)/2.75,now=47.75+u*1.39
    direct(now)
    const p=pathRhino(now)
    lens(relative(p,-12.35+6*u,1.86+1.57*u,23+3*u),relative(p,-.33,5.026,.3),32.3-2*u,-.01)
  }else{
    shot=5
    const u=(t-13.5)/2.5,now=66.88+u*1.46
    direct(now)
    const p=pathHero(now)
    const eye=relative(p,-6.68+5.25*u,4.96+1.12*u,15.93+6.75*u)
    eye.y=max(eye.y,ground(eye.x,eye.z)+2.7)
    lens(eye,relative(p,-4.12,5.66+3.62*u,-10),44.19+4.61*u,.032-.021*u)
  }
  present(shot+40)
  return canvas.toDataURL('image/jpeg',.965).split(',')[1]
 }
}
