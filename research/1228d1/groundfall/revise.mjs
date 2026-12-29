export function revise(sw,read){
const band=read('band.mjs').replace('export function','function')
sw('let shared07',band+'\nconst pair07=[]')
sw('function weld07(){',`function weld07(fair){
 let shared07=pair07[+fair]`)
sw('if(!shared07)shared07=buffer()','if(!shared07)shared07=pair07[+fair]=buffer()')
sw('let mesh=person.join07[lod]', 'const index=lod+2*fair;let mesh=person.join07[index]')
sw('if(!mesh)mesh=person.join07[lod]=join07(person.skull07,fitFrame07(pattern06(lod),subject))',`if(!mesh){
    mesh=person.join07[index]=join07(person.skull07,fitFrame07(pattern06(lod),subject))
    if(fair) fairJaw(mesh,actors[subject].marks,subject)
  }`)
sw('upload(shared07,v,f);shared07.key=key',`upload(shared07,v,f)
  if(fair&&shared07.last!==mesh){
   shared07.last=mesh
   if(!shared07.aux)shared07.aux=gl.createBuffer()
   gl.bindBuffer(gl.ARRAY_BUFFER,shared07.aux)
   gl.bufferData(gl.ARRAY_BUFFER,mesh.aux,gl.STATIC_DRAW)
   gl.enableVertexAttribArray(5);gl.vertexAttribPointer(5,4,gl.FLOAT,false,16,0)
  }
  shared07.key=key`)
sw('revised?[weld07(),auricle05()]:[person.face05,auricle05(),form06()]','[weld07(revised),auricle05()]')
sw('const girdle=s(93,159,d)','const rootB=mesh.faired?s(0,23,k):1,girdle=rootB*s(93,159,d)')
sw('const breathe=s(90,198,d)','const breathe=rootB*s(90,198,d)')
sw('layout(location=4)in vec3 flow02;', 'layout(location=5)in vec4 seamBand;out float ringB;layout(location=4)in vec3 flow02;')
sw('rest=p;P=p;',`rest=p;P=p;
 // Disabled attribute 5 supplies (0,0,0,1) on the 07 and accessory VAOs.
 ringB=seamBand.w>8.?seamBand.w-32.:-13.;
 if(kind==2. && seamBand.w>8.)rest=seamBand.xyz;`)
sw('vec3 q=R*P;',`if(kind==0.&&ringB> -12.){
  float band=smoothstep(-11.,-5.,ringB);
  P=mix(P,seamBand.xyz,band);
  N=normalize(mix(N,R*n,band));
  rest=mix(rest,seamBand.xyz,band);
 }
vec3 q=R*P;`)
sw('projected=q;if(shadowPass', 'if(kind==2.&&seamBand.w>8.)P=rest;projected=q;if(shadowPass')
sw('flat in float K;', 'in float ringB;flat in float K;')
sw('float front=(K<.5?1.:0.)*',`bool sharedB=ringB> -12.;
 float toNeck=sharedB?smoothstep(-5.,14.,ringB):step(1.5,K);
 float front=(K<.5?1.:0.)*(1.-smoothstep(-7.,-.5,ringB))*`)
sw('if(K>1.5)base*=.92-.21*smoothstep(-135.,-75.,P.z);',`base*=mix(1.,.92-.21*smoothstep(-135.,-75.,rest.z),toNeck);`)
sw('float throat=step(1.5,K);','float throat=toNeck;')
sw('colour*=1.-throat*(.028+', 'colour*=1.-throat*((sharedB?.018:.028)+')
sw('+.075*smoothstep(-126.,-86.,rest.z+.36*rest.y)', '+(sharedB?.037:.075)*smoothstep(-126.,-86.,rest.z+.36*rest.y)')
sw('*.105*grainInk(rest,K);','*.105*(sharedB?mix(grainInk(rest,0.),grainInk(rest,2.),toNeck):grainInk(rest,K));')
sw('if(C.x>0.&&clay<.5){','if(C.x>0.&&clay<.5&&(ringB< -12.||ringB>34.)){')
sw('float tr=.29+ear*.37;',`if(sharedB){
   float shelter=exp(-pow(abs((ringB-2.5)/5.6),2.))*smoothstep(-43.,7.,rest.y);
   base*=1.-.058*shelter;
 }
 float tr=.29+ear*.37;`)
sw('float edgeMix=smoothstep(-5.5,7.,C.z+2.6*jitter);','float edgeMix=smoothstep(-5.5,7.,C.z+2.6*jitter)*(1.-smoothstep(-5.,-.5,ringB));')
}
