function text2(c,str,x,y,size=15,color='#fff',align='left',weight=500,track=0,style='Arial, sans-serif'){
 c.save();c.font=weight+' '+size+'px '+style;c.letterSpacing=track+'px';c.fillStyle=color;c.textAlign=align;c.fillText(str,x,y);c.restore()
}
const linen='#fff6e5',amber='#ffb366',ice='#91ebff'
function paint(sub,t,film=true){
 let c=ctx,sc=hud.height/620,A=hud.width/sc
 c.setTransform(sc,0,0,sc,0,0);c.clearRect(0,0,A,620)
 const grad=c.createRadialGradient(A*.5,288,120,A*.5,295,A*.58)
 grad.addColorStop(0,'#080c1700');grad.addColorStop(.75,'#0b0b1621');grad.addColorStop(1,'#0609119f')
 c.fillStyle=grad;c.fillRect(0,0,A,620)
 if(film&&t<5.72){
  c.save();c.globalAlpha=ease(t,.27,1.34)*(1-ease(t,4.4,5.4))
  let left=A*.087
  c.shadowColor='#090b12';c.shadowBlur=10
  text2(c,'WARLORDS OF MARS',left+4,275,15,amber,'left',700,5.5)
  text2(c,recipe.title.toUpperCase(),left,345,min(65,670/recipe.title.length),linen,'left',700,1)
  c.fillStyle=amber;c.fillRect(left+5,376,49,3)
  text2(c,'BLOOMQUARRY   /   T − 11 DAYS',left+73,382,13,linen,'left',600,2)
  c.restore()
 }
 if(sub){
  let [a,b,name,line]=sub;c.save()
  let y=film?566:503
  c.globalAlpha=film?min(ease(t,a,a+.16),ease(t,b,b-.18)):1
  let s=min(23,(A-40)/(.522*line.length))
  let grad=c.createLinearGradient(0,y-99,0,620)
  grad.addColorStop(0,'#03071300');grad.addColorStop(.62,'#040812ad');grad.addColorStop(1,'#040813cf')
  c.fillStyle=grad;c.fillRect(0,y-99,A,730-y)
  c.shadowColor='#050712';c.shadowBlur=6;c.shadowOffsetY=2
  text2(c,name,A*.5,y-32,14,name==='VANGUARD'?ice:amber,'center',700,3)
  text2(c,line,A*.5,y,s,linen,'center',600,.03)
  c.restore()
 }
 if(film){
  c.fillStyle='rgba(3,5,11,'+max(1-ease(t,0,.64),ease(t,79.2,80))+')';c.fillRect(0,0,A,620)
 }
}
const frameDraw=t=>{
 let {sub,shot}=direct(t);present(shot);paint(sub,t)
}
if(capture){
 const g2=document.createElement('canvas');g2.width=W;g2.height=H;const cc=g2.getContext('2d',{alpha:false,willReadFrequently:true})
 window.show=t=>{frameDraw(t);cc.drawImage(canvas,0,0);cc.drawImage(hud,0,0);return g2.toDataURL('image/jpeg',.955).split(',')[1]}
}
document.querySelector('#loading').style.display='none'
if(capture)window.ready=true
