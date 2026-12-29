vec3 celLook(vec3 c,vec3 halo,vec3 raw,float lum,float edge,float heat,float cloud,vec2 px,vec2 rel,float age,float visibility){
    // Gouache background. Pool the half-tones, keeping local colour.
    float value=.51*lum+.026
        +.072*smoothstep(.095,.146,lum)
        +.102*smoothstep(.253,.300,lum)
        +.134*smoothstep(.46,.525,lum)
        +.125*smoothstep(.735,.77,lum);
    vec3 paper=mix(vec3(.026,.044,.10),vec3(.052,.078,.098),smoothstep(.045,.29,lum));
    vec3 col=vec3(value)+1.12*(c-vec3(lum))+paper*(1.-lum);
    col+=vec3(.06,.014,-.044)*smoothstep(.49,.86,lum);
    // Umber and indigo key lines, broken where the light catches.
    float nib=smoothstep(.125,.53,edge);
    vec3 ink=mix(vec3(.028,.023,.082),vec3(.26,.055,.091),sat(c.r-c.b));
    col=mix(col,ink,nib*.77*(1.-smoothstep(.44,.86,lum)));

    // Overlapping banks of ash on the animation cel.
    float body=visibility*smoothstep(.06,.68,cloud);
    vec3 ash=mix(vec3(.074,.056,.135),vec3(.209,.188,.30),smoothstep(.12,.167,lum));
    ash=mix(ash,vec3(.407,.388,.501),smoothstep(.285,.318,lum));
    ash=mix(ash,vec3(.715,.645,.66),smoothstep(.487,.531,lum));
    ash+=.32*(c-vec3(lum));
    col=mix(col,ash,body*.69*(1.-smoothstep(.48,.79,lum)));

    // Scarlet, tangerine, lemon and ivory, exposed from the fire pass.
    float rad=sat(.23*log2(1.+raw.r+.75*raw.g));
    float fire=visibility*sat(heat*5.+body*smoothstep(.035,.31,c.r-c.b)*1.33);
    float f=.37*lum+.33*rad+.30*sqrt(sat(heat));
    vec3 paint=mix(vec3(.48,.067,.142),vec3(.985,.176,.082),smoothstep(.166,.205,f));
    paint=mix(paint,vec3(1.,.466,.046),smoothstep(.324,.348,f));
    paint=mix(paint,vec3(1.,.786,.128),smoothstep(.475,.504,f));
    paint=mix(paint,vec3(1.,.956,.57),smoothstep(.624,.645,f));
    paint=mix(paint,vec3(1.,1.,.965),smoothstep(.81,.837,f));
    col=mix(col,paint,fire*smoothstep(.096,.195,f));
    col+=vec3(.06,.22,.31)*fire*nib*smoothstep(.41,.63,f);
    col+=.062*halo*vec3(1.,.58,.43);
    return clamp(col,0.,1.);
}
