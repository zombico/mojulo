vec3 inkLook(vec3 c,vec3 halo,vec3 raw,float lum,float edge,float heat,float cloud,vec2 px,vec2 rel,float age,float visibility){
    vec3 ink=vec3(.033,.066,.102);
    vec3 tide=vec3(.165,.479,.494);
    vec3 deep=mix(ink,tide,.36);
    vec3 paper=vec3(1.,.955,.786);
    vec3 mist=mix(tide,paper,.57);
    vec3 red=vec3(.925,.225,.112);
    vec3 gold=vec3(1.,.657,.211);

    // A diagonal screen wherever a plate runs out of solid ink.
    vec2 q=vec2(dot(px,vec2(.8,.6)),dot(px,vec2(-.6,.8)))/5.4;
    vec2 cell=fract(q)-.5;
    vec2 trap=fract(q+vec2(.29,.17))-.5;
    float dots=.5-smoothstep(.07,.24,dot(cell,cell));
    float shift=.5-smoothstep(.07,.24,dot(trap,trap));
    float grain=hash(floor(px))-.5;

    float live=visibility*smoothstep(-.02,.08,age);
    float body=live*cloud;
    float flame=live*heat;
    float warmth=max(c.r-c.b,.68*(raw.r-raw.b)/(1.+raw.r));
    float v=lum+.009*grain-.075*body*(1.-flame);
    float cool=v+.079*dots;
    vec3 printRGB=mix(ink,deep,smoothstep(.103,.137,v+.047*dots));
    printRGB=mix(printRGB,tide,smoothstep(.275,.318,cool));
    printRGB=mix(printRGB,mist,smoothstep(.519,.565,cool));
    printRGB=mix(printRGB,paper,smoothstep(.785,.835,v+.044*dots));

    // Let bronze carry a thin impression of the fire's red plate.
    float tint=warmth+.065*shift+.53*flame;
    float crimson=smoothstep(.105,.205,tint)*smoothstep(.135,.235,v+.09*shift);
    float hot=max(v+.19*flame,.86*flame+.15*halo.r);
    vec3 warm=mix(red,gold,smoothstep(.588,.643,hot+.095*shift));
    warm=mix(warm,paper,smoothstep(.848,.895,hot+.035*shift));
    printRGB=mix(printRGB,warm,crimson);

    // Cut keylines into masonry and soot. Keep luminous filaments intact.
    float reserve=max(flame,smoothstep(.54,.85,lum));
    float line=smoothstep(.17,.51,edge+.045*grain+.07*body);
    printRGB=mix(printRGB,ink,line*(1.-reserve));
    return clamp(printRGB+grain*.021,0.,1.);
}
