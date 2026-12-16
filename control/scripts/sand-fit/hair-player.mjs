import fs from 'node:fs';
import {hairVolume,hairline,latitude} from './hair-mass.mjs';
const [input,out]=process.argv.slice(2);
let html=fs.readFileSync(input,'utf8');
// Keep the portrait atlas and mesh payloads out of the source edits.
const payloads=[];
html=html.replace(/^[^\n]{100000,}/gm,s=>{payloads.push(s);return '@@payload'+(payloads.length-1)+'@@'});
function patch(a,b){
 if(!html.includes(a))throw Error('Missing hook '+a);
 html=html.replace(a,()=>b);
}
patch('function boundary(a)',[hairline,latitude,hairVolume].join('\n')+'\nfunction boundary(a)');
patch('function groom(i,mode){',`function groom(i,mode,cheap){
 let original=cast[i];
 if(cheap&&!original.reduced)original.reduced={hair:buffer(),r:original.r,style:-1};
 const spec=actors[i].spec;
 const line=a=>cheap?hairline(a,mode,spec):boundary(a);
 let strands=0;`);
patch('let person=cast[i];if(person.style==mode)return;', 'let person=cheap?original.reduced:original;if(person.style==mode)return person;');
patch('dz,w,g,t){','dz,w,g,t,root=false){');
patch('arr[k++]=0;arr[k++]=4','arr[k++]=root?-1:0;arr[k++]=4');
patch('let h=k/10;', 'if(!j)strands++;let h=k/10;');
patch('if(mode!=5)for(let h=0;h<14200;h++){',`
 function vertex(...data){const h=k/10;arr.set(data,k);k+=9;arr[k++]=4;return h}
 function triangle(a,b,c){indices[idx++]=a;indices[idx++]=b;indices[idx++]=c}
 if(cheap&&mode!==5)hairVolume(mode,spec,scalp,rand,vertex,triangle,point,()=>{person.massCount=idx});
 else person.massCount=0;
 if(mode!=5)for(let h=0;h<(cheap?(mode===0?5050:3850):14200);h++){`);
patch('lim=boundary(a)','lim=line(a)');
patch('let len=(.34', 'if(cheap&&abs(a)>1.05&&abs(a)<1.8&&dist<6)continue;let len=(.34');
patch('let r=scalp(a,e)+(10+depth*10)', 'let r=scalp(a,e)+(cheap?6*min(1,t*10)*(1-t):0)+(10+depth*10)');
patch('length*=.13+.87*fade;', 'length*=.13+.87*fade;if(cheap)length=length*1.05+2.2*fade;');
patch('h<3350','h<(cheap?720:3350)');
patch('h<1190','h<(cheap?520:1190)');
patch('a0=.28+m*.96','a0=cheap?.58+m*.76:.28+m*.96');
patch('upload(person.hair,arr.subarray(0,k),indices.subarray(0,idx));',`upload(person.hair,arr.subarray(0,k),indices.subarray(0,idx));
 person.strands=strands;person.triangles=idx/3;return person;`);
patch('const tex=gl.createTexture();',`for(let j=0;j<n;j++){
 const h=j*10;if(v[h+9]===0)v[h+8]=v[h+2]-hairline(Math.atan2(v[h],v[h+1]),actors[i].hair,actors[i].spec);
 }
 const tex=gl.createTexture();`);
patch('uniform sampler2D tattooMap;', 'uniform float massed;uniform sampler2D tattooMap;');
patch('base=mix(base,hairTone*.75,smoothstep(edge+1.,edge+10.,P.z));',`if(massed>.5){
   float jitter=hash(floor(rest*1.85))-.5;
   float edgeMix=smoothstep(-5.5,7.,C.z+2.6*jitter);
   base=mix(base,hairTone*(.57+.18*jitter),edgeMix);
 }else base=mix(base,hairTone*.75,smoothstep(edge+1.,edge+10.,P.z));`);
patch('float g=C.x; if(style==0',`float g=C.x;
 if(massed>.5&&style==3&&C.z==0.&&abs(P.x)>48.&&P.y>-4.&&P.y<40.&&P.z<23.-.27*P.y)discard;
 if(massed>.5 && C.z>.5){
   float az=atan(P.x,P.y);
   float flow=C.z>1.5?az*124.+.032*P.z:(style==1||style==2)?
     (P.z+.006*P.x*P.x+.14*P.y)*2.2:(P.x-.34*P.z+.23*P.y)*1.7;
   float flicker=hash(floor(P*1.75))-.5;
   if(style==0||style==4){
     float curl=sin(P.x*1.45+sin(P.z)+.77*P.y+3.*flicker)*cos(P.z*1.21+.55*P.y+flicker);
     g*=1.08+.29*curl+.56*flicker+.17*sin(.59*P.x+.61*P.z);
   }else{
     flow+=.55*sin(P.x*.27+P.z*.38)+1.2*flicker;
     g*=1.09+.085*sin(flow)+.074*sin(2.34*flow)+.36*flicker+.095*sin(flow*.23);
   }
 }
 if(style==0`);
patch("gl.uniform1f(loc('eyeGuard'),side);","gl.uniform1f(loc('eyeGuard'),1);gl.uniform1f(loc('massed'),side);");
patch("if(!$('clay').checked&&$('zoom').selectedIndex===0){", "if(!$('clay').checked&&[0,4].includes($('zoom').selectedIndex)){");
patch('groom(subject,actor.hair);gl.bindVertexArray(person.hair.va);',`const groomed=groom(subject,actor.hair,side);
  gl.bindVertexArray(groomed.hair.va);
  const count=side&&$('massOnly').checked?groomed.massCount:groomed.hair.size;
  $('stats'+side).textContent=(count===groomed.massCount?0:groomed.strands)+' strands · '+(count/3)+' triangles';`);
patch('j<person.hair.size','j<count');
patch('person.hair.size-j','count-j');
patch('))*g;\n}else if(K>2.5)', '))*g;\n if(massed>.5&&C.z<-.5)c=mix(c,skinTone*(.54+.49*nd),.58*(1.-smoothstep(.03,.86,C.y)));\n}else if(K>2.5)');
patch('gl_Position=vec4((q.xy+shift)', 'if(ctrl.z==4.){shift=vec2(-35.*sin(a),-67.);scale=3.68;}\ngl_Position=vec4((q.xy+shift)');
patch('<option selected>Eyes','<option>Eyes');
patch('<option>Portrait</option>','<option selected>Portrait</option>');
patch('<option>Face</option>', '<option>Face</option><option>Hairline</option>');
patch('OLD EYE JOIN','ORIGINAL　<span id=stats0></span>');
patch('SOFT EYE JOIN','HAIR MASSES　<span id=stats1></span>');
patch('for(let m of [person.mesh])', "if(![0,4].includes($('zoom').selectedIndex)||$('clay').checked)$('stats'+side).textContent='Hair hidden';for(let m of [person.mesh])");
patch('SAND TATTOO','HAIR STUDY');
patch('Same acting track','<label><input type=checkbox id=massOnly>Masses only on right</label>');
patch("'clay','relief'","'clay','relief','massOnly'");
patch('await choose(3);','await choose(2);');
if(process.argv.includes('--single')){
 patch('width=1120 height=560','width=560 height=560');
 patch("for(let side=0;side<2;side++){\n gl.uniform1f(loc('eyeGuard')", "for(let side=1;side<2;side++){\n gl.uniform1f(loc('eyeGuard')");
 patch('gl.viewport(side*560,0,560,560)','gl.viewport(0,0,560,560)');
 patch('<small>01　 ORIGINAL　<span id=stats0></span></small>', '');
 patch('02　 HAIR MASSES','HAIR MASSES');
 patch('Masses only on right','Masses only');
 patch('main{max-width:1080px}', 'main{max-width:710px}');
 patch('4100000','1300000');patch('1250000','400000');
}
html=html.replace(/@@payload(\d+)@@/g,(_,i)=>payloads[+i]);
fs.writeFileSync(out,html)
