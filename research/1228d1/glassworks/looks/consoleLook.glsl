vec3 consoleLook(vec3 c,vec3 halo,vec3 raw,float lum,float edge,float heat,float cloud,vec2 px,vec2 rel,float age,float visibility){
    // Silver retention: dense midtones, cool lifted toe, hard brass glints.
    float y=lum;
    float body=visibility*cloud;
    float ember=visibility*heat;
    float metal=smoothstep(.36,.88,y)*(1.0-body);
    float foil=smoothstep(.68,3.4,max(raw.r,max(raw.g,raw.b)));
    float mid=4.0*y*(1.0-y);
    float l=y+mid*(.225*y-.089)+.027*foil*(1.0-y);
    vec3 tone=vec3(l)+(c-vec3(y))*(.83+.18*mid-.21*metal+.11*ember);

    vec3 steel=vec3(-.049,.014,.051);
    vec3 straw=vec3(.075,.026,-.075);
    tone+=mid*mix(steel,straw,smoothstep(.17,.61,y))*(1.0-.76*ember);
    tone+=vec3(.009,.018,.025)*(1.0-y)*(1.0-y);

    // Bite on the lit face of a bevel, occlusion on its dark side.
    float bevel=edge*(1.0-.83*body);
    tone+=bevel*mid*mix(-.085,.095,smoothstep(.20,.57,y));
    tone+=vec3(1.0,.86,.62)*foil*bevel*.042;

    // Dirty amber lens bloom. Only scatter light present in the halo.
    float veil=dot(halo,vec3(.30,.58,.12));
    float flare=visibility*smoothstep(0.0,.09,age)*exp(-2.7*max(age-.09,0.0));
    float nearLight=flare/(1.0+.21*dot(rel,rel));
    vec3 scatter=mix(halo,vec3(veil),.42)*vec3(1.0,.83,.57);
    tone+=scatter*(.104+.18*nearLight)*(1.0-.77*y);

    // Keep the white-hot knots small and the soot around them dense.
    float soot=body*(1.0-heat)*(1.0-smoothstep(.28,.69,y));
    tone*=1.0-.135*soot;
    tone=mix(tone,vec3(1.0,.959,.812),.38*ember*foil*smoothstep(.70,.98,y));

    // Fine monochrome grain with a faint coarser component.
    vec2 p=floor(px);
    float grit=hash(p)-.5+.45*(hash(floor(p*.5)+vec2(53.0,17.0))-.5);
    tone+=grit*(.012+.029*mid)*(1.0-.72*ember);
    return clamp(tone,0.0,1.0);
}
