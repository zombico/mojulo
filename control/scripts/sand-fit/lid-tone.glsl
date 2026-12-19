// Blend the normal response and the source skin across the lower join.
// The damped rim stays attached to the lashes throughout the blink.
if(K>6.5 && K<7.5){
 float band=smoothstep(.45,2.6,s)*(1.-smoothstep(10.,13.,-z))*(1.-smoothstep(10.,18.,abs(x)));
 vec3 tone=mix(pic(vec2(texX,texY+23.)),base,.68);
 float lit=.64+.44*max(0.,dot(normalize(mix(facial,n,.34)),L));
 c=mix(c,tone*lit,fairing*band*.73);
}
