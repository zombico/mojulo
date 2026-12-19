import fs from 'node:fs'
import {pack} from './pack.mjs'
import {fitHead} from '../../lib/graph/face-acting/sand/fit-head.js'
import {sandPage} from '../../lib/graph/face-acting/sand.js'
// Input plate calibration: iris midpoint, half span, nose base, lip centre,
// lip half width, chin, nostril half span. All target positions come from the field.
const cast=[
 ['Ama','female','african',32,171,0,[260,220,64,300,262,356,53,443,36],[126,80,63],[37,28,26]],
 ['Erik','male','western',54,553,3,[772,202,65,285,773,342,54,437,32],[202,147,120],[126,113,99]],
 ['Ren','male','east-asian',27,386,3,[1294,207,62,295,1296,348,47,431,30],[218,166,144],[32,27,29]],
 ['Leela','female','dravidian',44,795,2,[262,720,63,801,264,853,53,933,35],[171,115,87],[38,29,29]],
 ['Nora','female','western',65,482,1,[774,717,65,805,776,859,54,944,32],[219,172,150],[167,155,143]],
 ['Rafi','male','southeast-asian',37,627,0,[1289,713,64,802,1291,860,52,944,35],[185,128,103],[34,27,28]]
]
const [atlas,out,cache]=process.argv.slice(2)
const actors=cast.map(([name,sex,bucket,age,seed,hair,ref,tone,tint])=>{
 const d=cache?JSON.parse(fs.readFileSync(cache+'/'+name+'.json')):fitHead({sex,bucket,age,seed})
 return {name,hair,ref,tone,tint,...pack(d)}
})
const persona={register:'speech',style:'thespian',reads:{lights:{script:'Look up. The lights are back.',seed:41}}}
let page=sandPage({persona},{portrait:'lin'}).html
const {track,cues}=JSON.parse(page.match(/source}=(.*);/)[1])
function swap(a,b,s){
 const i=page.indexOf(a),j=page.indexOf(b,i+1)
 if(i<0||j<0)throw Error(a+' -> '+b)
 page=page.slice(0,i)+s+page.slice(j)
}
swap('const {subject,portrait','const unpack=',`
const {actors,track,cues}=${JSON.stringify({actors,track,cues})};
let subject=0,packed;
actors.forEach((a,i)=>$('actor').add(new Option(a.name+'   /   '+a.spec.age,i)));
const img=new Image();img.src='data:image/png;base64,${fs.readFileSync(atlas).toString('base64')}';await img.decode();
`)
page=page.replace('max-width:860px','max-width:1080px').replace('<h1 id="title">Performance</h1>','<h1 id="title">Six faces</h1> <select aria-label="Actor" id="actor"></select>').replace('MOJULO / SAND','SAND    /    FITTING 01')
.replace('<canvas width=960 height=690>','<header style="margin:0 0 10px"><small>01　 BASE MATERIAL</small><small>02　 FITTED SAND</small></header><canvas width=1120 height=560>')
.replace('vec2(480.,345.)','vec2(345.,345.)').replace('scale=2.55','scale=2.28').replace('vec2(0.,4.)','vec2(0.,-4.)')
swap('vec3 pic(', 'vec2 contours(',fs.readFileSync('surface.glsl','utf8'))
swap(' vec2 center=id','   vec2 uv=', ' vec2 center=vec2(329.+side*socket.x*2.9,365.);\n')
page=page.replace('vec3 ref=pic(center+uv*2.78);','vec3 ref=sampleRef(sourceEye.xy+vec2(side*sourceEye.z,0.)+uv*sourceEye.z/socket.x);')
.replace(/vec3 col=id<[^;]+;/,'vec3 col=hairTone;')
.replace('vec3(.066,.045,.036)','hairTone*.75')
.replace('vec3 pigment=pic(px);',`
 vec3 pigment=fitted(rest);
 float xx=abs(rest.x);
 float lip=exp(-pow(abs((rest.z-baseLine)/5.8),2.))*(1.-smoothstep(.76,1.04,xx/mouth.w));
 float brow=bell((rest.z-31.+.018*(xx-33.)*(xx-33.))/3.)*bell((xx-32.)/15.);
 vec3 neutral=mix(skinTone,skinTone*vec3(.91,.64,.71),lip);
 neutral=mix(neutral,hairTone,brow*.86);
 neutral*=1.-.48*bell((rest.z-baseLine)/.85)*lip;
 pigment=mix(neutral,pigment,painted);`)
.replace('float edgeMask=smoothstep(62.,106.,-rest.z);','float edgeMask=smoothstep(70.,103.,-rest.z);')
.replace('if(id>.5)front','if(false)front')
.replace('base=mix(base,pigment,front);','base=mix(base,pigment,front);')
swap('const lips=', 'function splitLips',`
const lips=actors.map(a=>[a.marks.chR[0]]);
function seam(i,x){return actors[i].marks.sto[2]}
`)
page=page.replace('await load(subject);','').replace('cast.push','cast.push')
.replace('const x=(a*96','const x=(a*96')
.replace('r*sin(e)+37','r*sin(e)+10').replace('vz+37','vz+10').replace('37+Z*R','10+Z*R').replace('zz=37+R*sin(e)+(end-37)','zz=10+R*sin(e)+(end-10)').replace('zz=z*r+37','zz=z*r+10')
.replace('if(v[a+9]!==0||v[a+1]<48','if(v[a+9]!==0||v[a+1]<40')
swap('const profiles=', 'function fit(', 'const profiles=actors.map(a=>a.profile);\n')
page=page.replace('cast[subject].patch=fit(cast[subject],profiles[subject]);','')
swap('const fb=gl.createFramebuffer()', '// Head-local', '')
swap(' gl.viewport(0,0,960',' gl.uniform4f(ctrl',`
 const actor=actors[subject],{ref,marks}=actor;
 gl.uniform4fv(loc('sourceEye'),ref.slice(0,4));
 gl.uniform4fv(loc('sourceLip'),ref.slice(4,8));
 gl.uniform4f(loc('rails'),marks.sn[2],marks.me[2],marks.alR[0],ref[8]);
 gl.uniform3fv(loc('skinTone'),actor.tone.map(v=>v/255));
 gl.uniform3fv(loc('hairTone'),actor.tint.map(v=>v/255));
 gl.clearColor(.135,.135,.145,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
`)
page=page.replace("selectedIndex,subject);","selectedIndex,1);").replace('gl.uniform1i(style,subject)','gl.uniform1i(style,actor.hair)')
swap(' const key=[...values',' for(let m of [person.mesh]',`
 for(let side=0;side<2;side++){
 gl.viewport(side*560,0,560,560);
 gl.uniform1f(loc('painted'),side);
`)
page=page.replace("if(m===person.mesh&&","if(side&&m===person.mesh&&").replace('groom(subject,subject)','groom(subject,actor.hair)')
swap(' cacheKey=key;', ' if(!orig){','')
page=page.replace('seek(0);',`
async function choose(i){
 pause();$('actor').disabled=true;
 $('status').textContent='Fitting portrait…';
 packed=actors[i].mesh;
 if(!cast[i]){
   await load(i);cast[i].patch=fit(cast[i],profiles[i]);
   delete cast[i].v;delete cast[i].f;
 }
 subject=i;$('actor').value=i;seek(seconds);$('actor').disabled=false;
}
$('actor').onchange=()=>choose(+$('actor').value)
await choose(0);
seek(1.0333333333333334);
window.study={choose,seek,gl,track};
`)
// Index the two socket neighbourhoods once instead of scanning the head for each sample.
page=page.replace('function depth(x,z){',`
const near=[];
for(let j=0;j<person.f.length;j+=3){
 const a=10*person.f[j],v=person.v;
 if(v[a+9]===0&&v[a+1]>40&&Math.abs(Math.abs(v[a])-cx)<30&&Math.abs(v[a+2]-cz)<24)near.push(j);
}
function depth(x,z){`)
.replace('for(let j=0;j<f.length;j+=3){\n  let a=10*f[j]', 'for(let j of near){\n  let a=10*f[j]')
.replace('await choose(0);\nseek(1.0333333333333334);','seconds=1.0333333333333334;await choose(0);')
.replace('float edge=68.+3.', 'float edge=68.+1.65*sin(.22*P.x)+.8*sin(.89*P.x)+3.')
page=page.replace('let frame=0,seconds=0;', '}\nlet frame=0,seconds=0;')
fs.writeFileSync(out,page)
