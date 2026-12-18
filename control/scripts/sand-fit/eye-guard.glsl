// The lid island reaches 20 mm laterally and 13 mm vertically.
// Leave that entire join in the same material as the lid, then ease out.
vec2 border=max(abs(vec2(abs(rest.x)-socket.x,rest.z-socket.y))-vec2(20.,13.),vec2(0.));
float protect=(1.-smoothstep(0.,11.,length(border)))*smoothstep(40.,54.,rest.y);
field*=1.-eyeGuard*protect;
