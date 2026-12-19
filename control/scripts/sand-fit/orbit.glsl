// Portrait space in millimetres. At the eye centre the correction is zero.
// Outer cheek receives a longer falloff than the medial edge beside the nose.
uniform float setback;
float retreat(vec3 pt) {
 float x=abs(pt.x), d=socket.y-pt.z;
 float medial=smoothstep(6.,socket.x*.96,x);
 float lateral=1.-smoothstep(socket.x+4.,socket.x+34.,x);
 float rim=smoothstep(5.,22.,d)*(1.-.39*smoothstep(22.,54.,d));
 float lower=smoothstep(34.,65.,d);
 float width=mix(medial,smoothstep(mouth.w*.67,mouth.w+10.,x),lower);
 return setback*width*lateral*rim*(1.-smoothstep(53.,83.,d))*smoothstep(37.,80.,pt.y);
}
uniform float fairing;
// Ease the abrupt shoulder where the lower lid rejoins the skin.
float smoothRetreat(vec3 pt) {
 float x=abs(pt.x), d=socket.y-pt.z;
 float medial=smoothstep(3.,socket.x-1.,x);
 float lateral=1.-smoothstep(socket.x+4.,socket.x+34.,x);
 float ramp=smoothstep(1.,19.,d);
 float old=smoothstep(5.,22.,d);
 float pad=mix(ramp,old,smoothstep(15.,26.,d));
 float width=medial*lateral*(1.-.39*smoothstep(22.,54.,d));
 float amount=setback*width*pad*smoothstep(37.,80.,pt.y);
 float local=(1.-smoothstep(22.,36.,d))*smoothstep(2.,7.,d);
 return mix(retreat(pt),amount,local*fairing);
}

// Recede the lower pad beside the mouth. Leave the centreline, chin and
// socket alone. Reuse the finite differences for the displaced normals.
uniform float contour;
float faceShift(vec3 pt){
 float x=abs(pt.x), dz=pt.z-baseLine;
 float pad=smoothstep(-39.,-7.,dz)*(1.-smoothstep(-6.,34.,dz));
 float flank=smoothstep(.28,.91,x/mouth.w)*(1.-smoothstep(39.,65.,x));
 return smoothRetreat(pt)+contour*4.5*pad*flank*smoothstep(30.,76.,pt.y);
}
uniform float chinBlend;
uniform vec2 chinCentre;
