// Ordered portal chain of gothic-stone. Never discard a room when the eye
// straddles an aperture. Keep the shadow casters separate from view culling.
let spans=[],prune=false
function portalVisible(i){
 let [x,y,j]=doors[i],r=rooms[j],axis=r[0]==x||r[2]==x
 if(hypot(px-x,py-y)<1.65)return true
 let left=true,right=true,behind=true
 for(let s of [-1,1])for(let z of [-3.54,3.54]){
 let dx=x-px+(axis?0:s*1.12),dy=y-py+(axis?s*1.12:0)
 let lateral=(cos(yaw)*dx-sin(yaw)*dy)*1.48
 let depth=cos(pitch)*(sin(yaw)*dx+cos(yaw)*dy)+sin(pitch)*(z-1.72-bob)
 if(lateral>=-1.02*depth)left=false
 if(lateral<=1.02*depth)right=false
 if(depth>-.04)behind=false
 }
 return !(left||right||behind)
}
function visible(){
 let i=here()
 if(i<0||!prune||theme!=4)return [0,total]
 let a=i,b=i
 while(a>0&&portalVisible(a-1))a--
 while(b<rooms.length-1&&portalVisible(b))b++
 return [spans[a],spans[b+1]-spans[a]]
}
