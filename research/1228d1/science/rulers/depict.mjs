// Specific drawings consume records. Nothing in this file can edit a reading.
function depict(c,s,k,measure){
  const w=c.canvas.width,h=c.canvas.height,pi=Math.PI,teal='#78f1d4',gold='#f9c07c'
  c.setTransform(1,0,0,1,0,0)
  c.fillStyle='#07141a';c.fillRect(0,0,w,h)
  const scale=Math.min(w/860,h/358)
  c.translate(w/2,h/2-5*scale);c.scale(scale,scale)
  const W=w/scale,H=h/scale
  const line=(x,y,X,Y,color,width=1)=>{
    c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=color;c.lineWidth=width;c.stroke()
  }
  const circle=(x,y,r,color,stroke=0)=>{
    c.beginPath();c.arc(x,y,r,0,2*pi)
    if(stroke){c.lineWidth=stroke;c.strokeStyle=color;c.stroke()}
    else {c.fillStyle=color;c.fill()}
  }
  function halo(x,y,R,a,b='transparent'){
    const g=c.createRadialGradient(x,y,0,x,y,R)
    g.addColorStop(0,a);g.addColorStop(1,b);circle(x,y,R,g)
  }
  function label(x,y,msg,color='#cadbdd',size=15){
    c.textAlign='center';c.font='500 '+size+'px monospace';c.fillStyle=color;c.fillText(msg,x,y)
  }
  function span(x,y,X,msg,col){
    line(x,y,X,y,col,1.6)
    for(const j of [x,X])line(j,y-7,j,y+7,col,2)
    label((x+X)/2,y-11,msg,col,16)
  }
  function bead(x,y,r,col){
    halo(x,y,2*r,col+'77')
    circle(x,y,r,col);halo(x-.24*r,y-.35*r,r*.85,'#ffffffe3')
    circle(x,y,r,'#ffffff98',1)
  }
  const v=s.y[k],phase=s.x[k]
  const space=['shadow','star'].includes(s.id)
  let seed=17
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  if(space){
    halo(-100,25,520,'#17405a')
    for(let j=0;j<610;j++){
      const px=(rand()-.5)*W,py=(rand()-.5)*H
      circle(px,py,rand()*1.05+.2,j%6?'#cbdef080':'#efddae')
    }
  }else{
    halo(0,0,480,'#113340')
    for(let i=-20;i<=20;i++){
      line(32*i,-H,32*i,H,'#a3ddff0a')
      line(-W,32*i,W,32*i,'#a3ddff0a')
    }
  }
  if(s.id==='shadow'){
    // A radial profile by symmetry. Highlighting the edge is illustrative.
    const r=read(s).value*8.6
    halo(0,0,r*2.35,'#ffa649c7')
    for(let j=0;j<460;j++){
      const a=rand()*pi*2,R=r+rand()**3*66
      c.beginPath();c.arc(0,0,R,a,a+.03+rand()*.63)
      c.lineWidth=.55+rand()*1.9
      c.strokeStyle='rgba(255,'+(137+rand()*115)+',115,'+(.36*Math.exp(-(R-r)*.084))+')'
      c.stroke()
    }
    circle(0,0,r+1,'#ffeab3',3);circle(0,0,r,'#010709')
    span(-r,0,r,fmt(r/8.6)+'°',gold)
    line(phase*17.2,-132,phase*17.2,130,'#9bfae894')
    circle(phase*17.2,0,4,teal)
    label(296,-30,'RAY AT '+fmt(phase)+'°',teal)
    label(296,2,v?'Captured':'Escaped','#ecf5f4',22)
    label(-300,0,s.setting,'#e9d7b9',18)
    label(-300,26,'No disk','#92b3be',15)
  }else if(s.id==='star'){
    const p=phase*pi/180,i=s.inc*pi/180,b=s.tilt*pi/180
    const dx=Math.cos(p)*Math.sin(b),dy=-(Math.cos(b)*Math.sin(i)-Math.sin(p)*Math.sin(b)*Math.cos(i))
    const d=Math.hypot(dx,dy)
    halo(0,0,190,'#3387b899')
    for(let j=0;j<12;j++){
      c.beginPath();c.ellipse(0,0,64+j*13,16+j*4,.04,0,pi*2)
      c.strokeStyle='#80ccf536';c.lineWidth=1;c.stroke()
    }
    line(0,-140*Math.sin(i),0,140*Math.sin(i),'#a0b9c4',2)
    for(let side of [-1,1]){
      c.save();c.rotate(Math.atan2(side*dy,side*dx))
      const g=c.createLinearGradient(0,0,300*d+1,0)
      g.addColorStop(0,'#e9ffff');g.addColorStop(.4,'#5caeffbb');g.addColorStop(1,'#368dff00')
      c.fillStyle=g;c.beginPath();c.moveTo(0,-6);c.lineTo(310*d,-31);c.lineTo(310*d,31);c.lineTo(0,6);c.fill()
      c.restore()
    }
    halo(0,0,98+v*50,'#4eddfb')
    bead(0,0,36,'#92eaff')
    label(-296,-5,'PHASE  '+fmt(phase%360)+'°',gold)
    label(290,0,fmt(v,3),'#cdfbff',25)
    label(290,24,'ALIGNMENT',teal)
  }else if(s.id==='swing'){
    const L=s.L*102,x=v*102,y=-106+Math.sqrt(L*L-x*x)
    for(let a=-24;a<=24;a++){
      const f=a*.02
      line(L*Math.sin(f),-106+L*Math.cos(f),(L+6)*Math.sin(f),-106+(L+6)*Math.cos(f),'#669fa5')
    }
    line(-122,-110,122,-110,'#6d949d',8);line(0,-104,0,116,'#a5cfd858')
    line(0,-106,x,y,'#ebdbb1',3);circle(0,-106,7,gold);bead(x,y,17,teal)
    span(0,99,x,'',gold)
    label(238,4,fmt(v)+' m',teal,24);label(238,30,'OFFSET')
    label(-244,4,s.L+' m',gold,24);label(-244,30,'ROD LENGTH')
  }else if(s.id==='flight'){
    const pos=j=>[-314+628*j/(s.x.length-1),108-14*s.total[j]]
    line(-366,108,366,108,'#68858c',2)
    for(let j=0;j<s.x.length;j+=4)circle(...pos(j),j<=k?2.7:1.7,j<=k?teal:'#6999ab')
    const [x,y]=pos(k)
    bead(x,y,10,gold)
    line(x,y,x,y-v*5,gold,2);line(x-5,y-v*5,x+5,y-v*5,gold,2)
    label(182,-64,'VELOCITY  '+fmt(v)+' m/s',gold,16)
    label(-235,-64,'HEIGHT  '+fmt(s.total[k])+' m',teal,16)
  }else if(s.id==='calculus'){
    for(const [series,X,txt,color] of [[s.y,-366,'f(x)',teal],[s.total,34,'F(x)',gold]]){
      const plot=j=>[X+324*j/(series.length-1),105-series[j]*52]
      line(X,-116,X,105,'#819499');line(X,105,X+340,105,'#819499')
      for(let j=1;j<series.length;j++){
        const [x,y]=plot(j)
        if(X<0&&j<=k)line(x,105,x,y,'#48c8b64a',3)
        line(...plot(j-1),x,y,color,2.4)
      }
      bead(...plot(k),6,color);label(X+95,-70,txt+' = '+fmt(series[k]),color,17)
    }
  }else if(s.id==='slit'){
    const step=736/s.x.length
    s.colors.forEach((col,i)=>{
      c.fillStyle=col;c.fillRect(-368+step*i,-81,step+.5,162)
    })
    const x=-368+step*(k+.5)
    line(x,-92,x,93,teal,2)
    label(0,-103,'SCREEN  /  RED CODE  '+v,teal)
    if(measure.marks)span(measure.marks[0]*736/96,118,measure.marks[1]*736/96,fmt(measure.value),gold)
  }else{
    const dam=s.id==='hydro',top=dam?6900:12,level=111-v/top*210
    const fill=c.createLinearGradient(0,level,0,119)
    fill.addColorStop(0,dam?'#36bfcc':'#ed8e72');fill.addColorStop(1,dam?'#0c425a':'#762c42')
    c.fillStyle=fill;c.fillRect(-140,level,280,111-level)
    if(!dam){
      const y=111-s.tissue[k]/top*210
      c.fillStyle='#614b92';c.fillRect(-140,y,280,111-y)
    }
    for(const side of [-1,1]){
      line(side*140,-116,side*140,111,'#abc1c5',3)
      for(let j=0;j<11;j++)line(side*140,111-j*21,side*129,111-j*21,'#c1dbdb',1)
      const amount=side<0?s.entered[k]:s.left[k]
      label(276*side,-34,side<0?'NET ENTRY':dam?'RELEASED':'USED',side<0?teal:gold)
      label(276*side,-3,fmt(amount),side<0?teal:gold,22)
      line(276*side-46,31,276*side+46,31,'#557785',2)
      for(let j=0;j<4;j++)circle(side*276-46+((amount/(dam?300:.4)+j)%4)*23,31,4,side<0?teal:gold)
    }
    line(-140,111,140,111,'#abc1c5',3);line(-140,level,140,level,'#ecffff',2)
    label(0,7,fmt(v), '#fff',26);label(0,30,s.yu)
    label(0,-112,dam?fmt(s.MW,3)+' MW':'BLOOD + TISSUE',gold,16)
  }
}
