// Keep the original Sand facial shader and expression track, and draw the actor
// in its depth buffer. Positions in the studio are metres and Sand uses mm.
export function rehearsalPage(html,data){
 function hook(a,b){
   if(!html.includes(a))throw Error('Missing player hook '+a);
   html=html.replace(a,()=>b);
 }
 if(data.originalKeys){
   hook('<select aria-label="View"', '<select id=stance aria-label="Stance"><option>Listening</option><option>Original</option></select><select aria-label="View"');
   hook("seek(0);", "$('stance').oninput=render;seek(0);");
 }
 hook('<option>Portrait</option><option>Eyes</option><option>Mouth</option><option>Face</option>',
      '<option>Tracking</option><option>Full body</option><option>Portrait</option>');
 hook("portrait[0].toUpperCase()+portrait.slice(1)+' / '+take","'First light   /   Lin'");
 hook("'MOJULO · SAND / '+source.toUpperCase()","'MOJULO    /    FILM STUDIO   +   SAND'");
 hook("uniform vec4 ctrl;uniform float dots;out", "uniform vec4 framing;uniform vec3 anchor;uniform float bodyYaw;uniform vec4 ctrl;uniform float dots;out");
 hook('rest=p;P=p;',`rest=p;P=p;
 if(kind>10.5){
   K=kind;C=rgb;N=n;J=0.;
   if(kind>11.5){gl_Position=vec4(p.xy,.999,1.);return;}
   vec3 b=vec3(cos(bodyYaw)*p.x+sin(bodyYaw)*p.y,p.z,cos(bodyYaw)*p.y-sin(bodyYaw)*p.x);
   gl_Position=vec4((b.xy+framing.xy)*framing.z/vec2(960./690.,1.),-b.z*.55,1.);
   P=b;N=vec3(cos(bodyYaw)*n.x+sin(bodyYaw)*n.y,n.z,cos(bodyYaw)*n.y-sin(bodyYaw)*n.x);return;
 }
 if(kind>=1.5&&kind<3.5){gl_Position=vec4(2.,2.,2.,1.);return;}`);
 hook('gl_Position=vec4((q.xy+shift)/vec2(480.,345.)*scale,-q.z/360.-dots*.00073,1.);',
 `q=q*.001+anchor;
 gl_Position=vec4((q.xy+framing.xy)*framing.z/vec2(960./690.,1.),-q.z*.55-dots*.00025,1.);
 scale=framing.z*.345;`);
 hook('in vec3 P,N,C,rest;', 'uniform vec4 framing;in vec3 P,N,C,rest;');
 hook('if(dots>.5&&K<.5',`if(K>11.5){
   vec2 st=gl_FragCoord.xy/vec2(960.,690.);
   vec2 world=P.xy*vec2(960./690.,1.)/framing.z-framing.xy;
   float light=exp(-3.*pow(abs(st.x-.22),2.)-2.*pow(abs(st.y-.76),2.));
   vec3 bg=mix(vec3(.068,.088,.102),vec3(.34,.39,.40),light);
   float window=(1.-smoothstep(0.,.01,abs(st.x-.16)-.095))*smoothstep(.20,.23,st.y);
   bg+=window*vec3(.19,.155,.11);
   if(world.y<.06){
     bg=mix(vec3(.12,.115,.115),vec3(.27,.25,.22),st.x);
     bg*=1.-.68*exp(-world.x*world.x*7.-world.y*world.y*350.);
   }
   outColor=vec4(bg,1.);return;
 }
 if(K>10.5){
   vec3 normal=length(N)>.01?normalize(N):normalize(cross(dFdx(P),dFdy(P)));
   if(normal.z<0.)normal=-normal;
   float nd=max(0.,dot(normal,normalize(vec3(sin(ctrl.y),.57,cos(ctrl.y)))));
   vec3 col=clay>.5?vec3(.78,.72,.65):C;
   outColor=vec4(col*(.49+.62*nd)+.045*pow(1.-abs(normal.z),3.),1.);return;
 }
 if(dots>.5&&K<.5`);
 hook('let activeState,headAngles,regarding;',`
 const rig=${JSON.stringify(data)};
 cues.splice(0,cues.length,...rig.cues);
 const raw=async (key,Type)=>new Type(await decode(rig[key]));
 const positions=await raw('pos',Float32Array), weights=await raw('weights',Float32Array), joints=await raw('joints',Uint16Array);
 const colors=await raw('colors',Uint8Array), listening=await raw('keys',Float32Array);
 const old=rig.originalKeys?await raw('originalKeys',Float32Array):null;
 const stage=buffer(),body=buffer(),verts=new Float32Array(positions.length/3*10);
 const plane=[];
 for(const [x,y] of [[-1,-1],[3,-1],[-1,3]])plane.push(x,y,0,0,0,1,0,0,0,12);
 upload(stage,new Float32Array(plane),new Uint32Array([0,1,2]));
 for(let i=0;i<positions.length/3;i++){
   for(let c=0;c<3;c++)verts[i*10+6+c]=colors[3*i+c]/255;
   verts[i*10+9]=11;
 }
 const triangles=await raw('indices',Uint32Array);upload(body,verts,triangles);
 const stride=rig.bones*12,matrix=new Float32Array(stride);
 function block(t,orbit){
   const original=old&&$('stance').selectedIndex===1;
   const roots=original?rig.originalRoots:rig.roots,keys=original?old:listening;
   const at=min(t*rig.hz,roots.length-1),i=Math.floor(at),j=Math.ceil(at),u=at-i;
   const [x,y,yaw,hx,hy,hz]=roots[i].map((a,k)=>a+(roots[j][k]-a)*u);
   for(let k=0;k<stride;k++)matrix[k]=keys[i*stride+k]*(1-u)+keys[j*stride+k]*u;
   for(let v=0;v<positions.length/3;v++){
     const a=positions[3*v],b=positions[3*v+1],c=positions[3*v+2];
     let X=0,Y=0,Z=0;
     for(let n=4*v;n<4*v+4;n++){
       const w=weights[n];if(!w)continue;
       const k=joints[n]*12;
       X+=w*(matrix[k]*a+matrix[k+1]*b+matrix[k+2]*c+matrix[k+3]);
       Y+=w*(matrix[k+4]*a+matrix[k+5]*b+matrix[k+6]*c+matrix[k+7]);
       Z+=w*(matrix[k+8]*a+matrix[k+9]*b+matrix[k+10]*c+matrix[k+11]);
     }
     verts[v*10+3]=verts[v*10+4]=verts[v*10+5]=0;verts[v*10]=X;verts[v*10+1]=Y;verts[v*10+2]=Z;
   }
   // Average adjacent face normals after skinning. Palette seams split vertices.
   for(let h=0;h<triangles.length;h+=3){
     const a=10*triangles[h],b=10*triangles[h+1],c=10*triangles[h+2];
     const x=verts[b]-verts[a],y=verts[b+1]-verts[a+1],z=verts[b+2]-verts[a+2];
     const l=verts[c]-verts[a],m=verts[c+1]-verts[a+1],n=verts[c+2]-verts[a+2];
     for(let k=h;k<h+3;k++){
       const r=10*triangles[k];
       verts[r+3]+=y*n-z*m;verts[r+4]+=z*l-x*n;verts[r+5]+=x*m-y*l;
     }
   }
   for(let k=3;k<verts.length;k+=10){
     const norm=hypot(verts[k],verts[k+1],verts[k+2])||1;
     verts[k]/=norm;verts[k+1]/=norm;verts[k+2]/=norm;
   }
   gl.bindBuffer(gl.ARRAY_BUFFER,body.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,verts);
   const angle=(yaw+orbit)*pi/180, mode=$('zoom').selectedIndex;
   const f=mode===2?1:mode===1?0:min(1,max(0,(t-2.68)/2.75)),push=f*f*(3-2*f);
   const east=hx*cos(angle)+hy*sin(angle),depth=hy*cos(angle)-hx*sin(angle);
   gl.uniform1f(loc('bodyYaw'),angle);
   gl.uniform3f(loc('anchor'),east,hz+.056,depth);
   const scale=1/((1-.16*y)*(1-push)/.99+push/4.1);
   gl.uniform4f(loc('framing'),.39*x*(1-push)-east*push,-.86*(1-push)-(hz+.006)*push,scale,t);
   return yaw+orbit;
 }
 let activeState,headAngles,regarding;`);
 hook('gl.uniform4f(ctrl,(yaw-', 'yaw=block(seconds,yaw);gl.uniform4f(ctrl,(yaw-');
 hook('const key=[...values',"const key=[seconds,$('stance')?.selectedIndex,...values");
 hook('for(let m of [person.mesh])','for(const part of [stage,body]){gl.bindVertexArray(part.va);gl.drawElements(gl.TRIANGLES,part.size,gl.UNSIGNED_INT,0)}\n for(let m of [person.mesh])');
 hook("!$('clay').checked&&$('zoom').selectedIndex===0","!$('clay').checked");
 hook('seek(0);','window.rehearsal={seek,gl,rig};seek(0);');
 return html;
}
