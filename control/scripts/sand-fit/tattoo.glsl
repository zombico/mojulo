float grainInk(vec3 q,float part){
 float turn=.5+atan(q.x,q.y)/6.283185307;
 vec2 at=vec2(1024.*turn,256.+q.z*2.);
 if(part>1.5)at=vec2(640.*turn,518.+(q.z+145.)*2.);
 else if(part>.5)at=vec2((q.x<0.?736.:928.)+q.y*2.,640.+q.z*2.);
 return texture(tattooMap,at/vec2(1024.,768.)).r-128./255.;
}
