vec3 modernLook(vec3 c,vec3 halo,vec3 raw,float lum,float edge,float heat,float cloud,vec2 px,vec2 rel,float age,float visibility){
    // A deep toe, a clear middle register and room for speculars.
    float y = sat(lum);
    float mid = y*(1.0-y);
    float density = y + mid*(0.98*y-0.49);
    float brass = smoothstep(0.005,0.22,c.r-c.b);
    float sea = smoothstep(-0.035,0.18,c.b-c.r);
    float shadow = 1.0-smoothstep(0.14,0.68,y);
    vec3 base = vec3(density)+(c-y)*(1.0+mid*(0.56+0.25*sea));
    base += shadow*vec3(0.011,0.022,0.046);
    base += mid*mix(vec3(-0.085,0.054,0.069),vec3(0.115,0.022,-0.099),brass);
    base += mid*sea*vec3(-0.075,0.11,0.067);

    // Keep the darkest rolling smoke distinct from the green stone.
    float ash = visibility*cloud*(1.0-smoothstep(0.02,0.38,heat));
    float spent = smoothstep(0.32,2.2,age);
    vec3 soot = vec3(density)*vec3(1.06,0.97,1.02)+vec3(0.024,0.021,0.041);
    base = mix(base,soot,ash*shadow*(0.44+0.32*spent));
    base += edge*mid*(0.17*smoothstep(0.17,0.67,y)-0.062);

    // Use the radiance still present above display white to separate
    // the tangerine folds from the incandescent threads inside them.
    float peak = max(max(raw.r,raw.g),raw.b);
    float ev = log2(1.0+peak);
    float ember = smoothstep(0.03,0.56,(raw.r-raw.b)/(peak+0.025));
    float hot = smoothstep(0.01,0.58,heat);
    float activeLight = visibility*max(hot,ember*smoothstep(0.95,3.4,ev));
    float t = 0.47*c.g + 0.24*c.b + 0.13*heat + 0.21*smoothstep(0.7,6.4,ev);
    vec3 fire = mix(vec3(0.93,0.155,0.025),vec3(1.0,0.615,0.078),smoothstep(0.07,0.54,t));
    fire = mix(fire,vec3(1.0,0.915,0.49),smoothstep(0.44,0.81,t));
    fire = mix(fire,vec3(1.0,0.997,0.954),smoothstep(0.69,1.02,t));
    base = mix(base,fire,activeLight*smoothstep(0.32,0.93,c.r)*(0.37+0.42*hot));

    float veil = visibility*sat(halo.r-halo.b)*smoothstep(0.045,0.4,halo.r);
    base += (1.0-clamp(base,0.0,1.0))*vec3(0.162,0.056,0.013)*veil*(1.0-0.54*edge);
    base += (hash(floor(px))-0.5)*(0.003+0.013*mid);
    return clamp(base,0.0,1.0);
}
