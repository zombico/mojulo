// A contact sheet of four direct WebGL renders, no grading between frames.
if(capture){
 window.special=function(){
  const board=document.createElement('canvas')
  const band=Math.round(H*.106),gutter=Math.ceil(W*.006)
  board.width=2*W+gutter;board.height=2*(H+band)+gutter
  const c=board.getContext('2d',{alpha:false})
  c.fillStyle='#080e17';c.fillRect(0,0,board.width,board.height)
  for(const [i,look] of daylight.looks.entries()){
   daylight.select(i)
   const {shot}=direct(21)
   present(shot)
   const x=(i%2)*(W+gutter),y=(i>>1)*(H+band+gutter)
   c.drawImage(canvas,x,y+band)
   const color=['#aab1c1','#edeff5','#ffc283','#96d7fa'][i]
   c.fillStyle=color;c.fillRect(x+.024*W,y+.33*band,.007*W,.38*band)
   text2(c,look.name.toUpperCase(),x+.05*W,y+band*.68,band*.421,color,'left',700,1.36)
   text2(c,i?'SUN    '+look.el+'°':'BAKED LIGHT',x+.973*W,y+band*.649,band*.319,'#b3bfce','right',600,1.85)
  }
  return board.toDataURL('image/jpeg',.962).split(',')[1]
 }
}
