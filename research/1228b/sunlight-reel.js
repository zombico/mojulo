// Repeat a directed ride and then the same 60 Hz play input three times.
// The label is confined to this offline capture.
if(capture){
 const boostFrame=window.special
 const out=document.createElement('canvas');out.width=W;out.height=H
 const c=out.getContext('2d')
 function tag(c){
  const look=daylight.looks[daylight.index],sc=H/620,A=W/sc
  c.save();c.setTransform(sc,0,0,sc,0,0)
  const x=A-24,y=24,tint=['','#ebefff','#ffc181','#97d5ff'][daylight.index]
  const veil=c.createLinearGradient(x-234,0,x+14,0)
  veil.addColorStop(0,'#03081300');veil.addColorStop(.44,'#040a15d2');veil.addColorStop(1,'#050914ea')
  c.fillStyle=veil;c.fillRect(x-234,y-9,236,49)
  c.fillStyle=tint;c.fillRect(x-1,y-9,3,49)
  text2(c,look.name.toUpperCase(),x-12,y+11,16,'#f9f8f3','right',700,1.5)
  text2(c,'SUN   '+look.el+'°',x-12,y+30,11,tint,'right',700,1.2)
  c.restore()
 }
 window.special=t=>{
  const u=t%6
  daylight.select([1,3,2][floor(t/6)])
  if(u>=2.75)return boostFrame(2.46+(u-2.75),tag)
  const {shot}=direct(19+u)
  present(shot)
  c.drawImage(canvas,0,0)
  tag(c)
  return out.toDataURL('image/jpeg',.965).split(',')[1]
 }
}
