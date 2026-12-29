vec3 filmLook(vec3 c,vec3 halo,vec3 raw,float lum,float edge,float heat,float cloud,vec2 px,vec2 rel,float age,float visibility){
    const vec3 Y=vec3(.2126,.7152,.0722);
    float body=visibility*cloud;
    float hot=visibility*heat;

    // Restore some of the color separation lost in the scene's shoulder.
    // As all three emulsions saturate, let the brightest core run to white.
    float peak=max(raw.r,max(raw.g,raw.b));
    float floorLight=min(raw.r,min(raw.g,raw.b));
    vec3 hue=sqrt(raw/max(peak,.0001));
    float shoulder=smoothstep(.60,.96,lum)*smoothstep(.8,4.,peak);
    float restore=shoulder*(.17+.17*hot)/(1.+.14*floorLight);
    vec3 x=mix(c,hue*max(c.r,max(c.g,c.b)),restore);

    // A shallow print toe, with a little extra density in the smoke.
    float y=dot(x,Y);
    float density=.235+.095*body*(1.-heat);
    float printY=mix(y,y*y*(3.-2.*y),density);
    vec3 dye=(x-y)*mix(.96,1.055,smoothstep(.05,.40,y));
    dye*=1.-.08*smoothstep(.70,1.,y);
    float shade=1.-smoothstep(.04,.52,y);
    vec3 base=mix(vec3(.011,.013,.016),vec3(.991,.989,.979),printY);
    base+=vec3(-.040,.008,.047)*shade*y;
    base+=vec3(.010,.002,-.012)*y*(1.-y);

    // Compress chroma together close to the limits of the print.
    vec3 room=mix(base,1.-base,step(vec3(0.),dye));
    vec3 ratio=abs(dye)/max(room,vec3(.0001));
    float demand=max(ratio.r,max(ratio.g,ratio.b));
    float over=max(demand-.84,0.);
    x=base+dye*(1.-over*over/((over+.16)*max(.84,demand)));

    // Red backscatter in the dense side of illuminated edges.
    float spill=max(halo.r-c.r,0.)*smoothstep(.12,.72,halo.r);
    x+=visibility*vec3(.070,.016,.006)*spill*(1.-x)*(1.-.35*edge);

    // Fine, stationary grain. Keep the toe and hot whites clean.
    vec2 p=floor(px);
    float grain=hash(p)+hash(p+vec2(71.,137.))-1.;
    x+=grain*(.004+.046*y*(1.-y))*(1.-.45*edge);
    return clamp(x,0.,1.);
}
