// Atlas hair can project onto bare skin ahead of the procedural hairline.
// Feather back to the same actor's skin before the separate hair pass.
float temple=smoothstep(24.,44.,abs(rest.x))*smoothstep(32.,47.,rest.z);
pigment=mix(pigment,skinTone,temple*cleanTemple);
