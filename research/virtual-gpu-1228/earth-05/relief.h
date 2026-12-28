float ripple(float x,float z,float a){
 return 1.86f*(x-1152)+4.6f*z+.84f*a+sample((x-1152)*1.3f,z*1.65f).grit*2.3f;}
float relief(int k,float x,float z,float a){
 if(k==2)return .094f*sinf(ripple(x,z,a));
 if(k==3||k==4)return .15f*sample(x*17,z*17).grit;
 Field f=sample(x*7+z*5,a*10-z*2);
 float b=(a+f.grit*.45f)*(k==5?1.4f:2.2f)+x*.12f+z*.23f;
 float layer=b-floorf(b);
 return .55f*f.grit-.44f*f.fault+.25f*(sm(layer*6)-layer)+.12f*f.grain;}
