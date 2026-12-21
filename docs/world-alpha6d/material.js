// Experimental response to the follow-up, limited to the near course loop.
// Shared boundaries keep adjacent stones together. Aperture cutting stays in 6C.
const rowEdge=i=>.005+i*.29+(i===0||i===15?0:.073*sin(i*3.78)+.021*cos(i*1.34))
const endShift=(i,j)=>j===9||j===18?0:.134*sin(i*2.121+j*3.54)+.066*cos(j*1.61-i*.91)
function faces(i,j,z,block){
 const l=z-.312+endShift(i,j),r=z+.312+endShift(i,j+1)
 const m=(l+r)/2+.042*sin(i+j*5.31)
 if((i*31+j*13)%7<3&&r-l>.48){
  block(l,m-.009,.89)
  block(m+.009,r,1.13)
 }else block(l,r,1)
}
