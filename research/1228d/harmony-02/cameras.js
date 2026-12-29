function quarryPlate(i,u=.5){
 direct(48)
 const [x,z,y,dx,dy,dz,f]=[
 [-115,-216,-.7,19,4.5,9,40],
 [-99,-160,15,33,-8,28,53],
 [88,-146,1.0,-6,1.8,12,38]
 ][i]
 const aim=site(x,z,y)
 lens(aim.clone().add(V(dx,dy,dz+5*(u-.5))),aim,f,0)
 present('seam'+i)
}
