// Coordinates stay in the unposed head frame. Blend two cheek residuals
// at different orientations to avoid carrying the reference light around the jaw.
if(dermis>0. && K>=0. && K<2.5){
 float throat=step(1.5,K);
 float lateral=smoothstep(39.,66.,abs(rest.x));
 float side=max(lateral,1.-front);
 float field=max(side,temple);
 vec2 seed=vec2(rest.x+.62*rest.y,rest.z+.33*rest.y);
 vec2 alt=vec2(rest.y-.47*rest.z,rest.x-.78*rest.z);
 seed+=3.7*sin(alt.yx*.17)+1.9*cos(seed.yx*.26);
 alt+=2.4*cos(seed*.21);
 vec2 offset=vec2(1.08*sourceEye.z,.58*(sourceEye.w-sourceEye.y));
 vec2 uv1=sourceEye.xy+offset+vec2(15.,14.)*tri(seed*.076);
 vec2 uv2=sourceEye.xy+offset*vec2(-1.,1.)+vec2(15.,14.)*tri(alt*.113);
 vec3 tex=.56*sampleRef(uv1)+.44*sampleRef(uv2);
 float grain=hash(floor(rest*2.7))-.5;
 float patchiness=hash(floor(rest*.49))-.5;
 vec3 colour=mix(skinTone,cheekTone,.58);
 vec3 detail=clamp(tex-cheekTone,vec3(-.12),vec3(.12));
 colour+=detail*.49+grain*skinStats.x*.7+patchiness*skinStats.y*.64;
 colour+=vec3(1.,-.4,-.45)*skinStats.z*patchiness;
 float contact=1.-smoothstep(23.,60.,rest.y);
 colour*=1.-throat*(.13+.19*smoothstep(-129.,-68.,rest.z)+.07*contact+.09*smoothstep(-122.,-87.,rest.z+.36*rest.y));
 colour*=1.-.11*(1.-throat)*smoothstep(74.,104.,-rest.z);
 colour+=ear*vec3(.014,-.012,-.015);
 base=mix(base,colour,field*dermis*.94);
}
