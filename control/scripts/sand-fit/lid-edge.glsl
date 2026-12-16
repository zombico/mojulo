// Use the adjacent face's UVs and diffuse light at the perimeter of the lid.
float join=eyeGuard*max(smoothstep(15.,19.5,abs(x)),smoothstep(8.,12.5,abs(z)));
vec3 atRest=vec3(rest.xy,z+socket.y);
vec2 aa=vec2(P.x+.81*P.y,P.z+.39*P.y)*.019;
vec2 bb=vec2(P.y-.68*P.x,P.z-.52*P.x)*.019;
vec3 under=.53*pic(vec2(210.,432.)+vec2(31.,23.)*tri(aa))+.47*pic(vec2(446.,430.)+vec2(31.,22.)*tri(bb));
float frontEdge=smoothstep(28.,67.,P.y)*(1.-smoothstep(56.,68.,abs(P.x)));
vec3 skinEdge=mix(under,fitted(atRest),frontEdge);
// GRAIN_EDGE
c=mix(c,skinEdge*(.54+.59*max(vec3(0.),(dot(facial,L)+wrap)/(1.+wrap))),join);
