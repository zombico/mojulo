import fs from 'node:fs';
import {measureOrbit} from './orbital-fit.mjs';
import {inflateSync} from 'node:zlib';
const [input,output]=process.argv.slice(2);
const wrap=process.argv.includes('--mouth');
const chin=wrap||process.argv.includes('--chin');
const cheek=chin||process.argv.includes('--cheek');
const lid=cheek||process.argv.includes('--lid');
let s=fs.readFileSync(input,'utf8');
const actors=JSON.parse(s.split('const {actors,track,cues}=')[1].split(';\n')[0]).actors;
const params=actors.map(a=>{
  if(a.orbitalFit)throw Error('Comparison requires unadjusted heads');
  const b=inflateSync(Buffer.from(a.mesh[0],'base64'));
  const pts=[];
  for(let j=0;j<b.length;j+=20) if(b.readInt16LE(j+18)===0)
    pts.push([0,2,4].map(h=>b.readInt16LE(j+h)/64));
  return measureOrbit(pts,a.profile.cx);
});
console.log(params);
function patch(a,b){
 if(!s.includes(a))throw Error('Missing player hook '+a);
 s=s.replace(a,()=>b);
}
patch('uniform float painted;', 'uniform float painted;uniform float fairing;uniform float cleanTemple;uniform float chinBlend;uniform float wrapAmount;');
patch('float f=r<8.7',fs.readFileSync('mouth-teeth.glsl','utf8')+'float f=r<8.7');
patch('enamel*=.72','enamel*=1.-wrapAmount*.41*smoothstep(.32,.88,u);enamel*=.72');
patch('vec3 pigment=fitted(rest);','vec3 pigment=fitted(rest);'+fs.readFileSync('temple.glsl','utf8')+fs.readFileSync('chin-tone.glsl','utf8'));
patch('c=mix(c,face,matchSkin);','c=mix(c,face,matchSkin);'+fs.readFileSync('lid-tone.glsl','utf8'));
patch('q,to,0,kind);','q,to,kind===7 ? grid[ix][0][0]*(1-a)+grid[ix+1][0][0]*a : 0,kind);');
patch('void main(){',fs.readFileSync('orbit.glsl','utf8')+'\nuniform float wrapAmount,lipCentre;'+'\nvoid main(){');
patch('vec3 q=R*P;',fs.readFileSync('deform.glsl','utf8')+fs.readFileSync('mouth-wrap.glsl','utf8')+'\nvec3 q=R*P;');
patch('let subject=0,packed;', 'const orbit='+JSON.stringify(params)+';let subject=0,packed;');
patch("gl.uniform1f(loc('painted'),side);",`gl.uniform1f(loc('painted'),1);
 const blend=side*(+$('relief').value/100);
 gl.uniform1f(loc('fairing'),${cheek?'1':lid?'blend':'0'});
 gl.uniform1f(loc('wrapAmount'),${wrap?'blend':'0'});
 gl.uniform1f(loc('lipCentre'),marks.sto[1]);
 gl.uniform1f(loc('chinBlend'),${wrap?'1':chin?'blend':'0'});
 gl.uniform2f(loc('chinCentre'),71,marks.me[2]+19);
 gl.uniform1f(loc('contour'),${chin?'1':cheek?'blend':'0'});
 gl.uniform1f(loc('cleanTemple'),${chin?'1':cheek?"side*Number($('clean').checked)":'0'});
 const mm=${lid?'1':'blend'}*orbit[subject].setback;
 gl.uniform1f(loc('setback'),mm);
 $('depth').textContent=${lid} ? $('relief').value+'%' : mm.toFixed(1)+' mm';`);
patch('if(side&&m===person.mesh','if(m===person.mesh');
patch('BASE MATERIAL',wrap?'CHIN FIT':chin?'CHEEK FIT':cheek?'LID FIT':lid?'PRIOR FIT':'ORIGINAL');
patch('FITTED SAND',wrap?'FITTED MOUTH':chin?'ROUNDED CHIN':cheek?'CHEEK + TEMPLE':lid?'LID BLEND':'CHEEK SETBACK');
patch('FITTING 01','ORBIT 02');
patch('value=0 id=yaw','value=-66 id=yaw');
patch('<option>Face</option>', '<option selected>Face</option>');
patch('<footer>', '<nav><label>Setback <input type=range id=relief value=100 min=0 max=100></label><span id=depth></span><span>Both views use the same Sand material</span></nav><footer>');
patch("['yaw','light','zoom','grain','clay']","['yaw','light','zoom','grain','clay','relief']");
patch('seconds=1.0333333333333334;await choose(0);', "seconds=1.0333333333333334;await choose(3);");
if(lid)patch('<label>Setback ', '<label>Lid blend ');
if(wrap){
 patch('<label>Lid blend ', '<label>Mouth wrap ');
 patch('Both views use the same Sand material','Same acting track');
 const stops=[['Rounded',47],['Open',62],['Pressed',70],['Smile',227]];
 patch('<footer>', '<nav>Speech frames '+stops.map(([label,i])=>'<button data-frame="'+i+'">'+label+'</button>').join('')+'</nav><footer>');
 patch('window.study={choose,seek,gl,track};', `document.querySelectorAll('[data-frame]').forEach(btn=>btn.onclick=()=>{pause();seek(+btn.dataset.frame/track.fps)});
 window.study={choose,seek,gl,track};`);
}else if(chin){
 patch('<label>Lid blend ', '<label>Chin rounding ');
 patch("Both views use the same Sand material","Cheek and temple corrections locked");
}else if(cheek){
 patch('<label>Lid blend ', '<label><input id=clean type=checkbox checked>Clean temples</label><label>Cheek setback ');
 patch("'clay','relief'", "'clay','relief','clean'");
 patch("Both views use the same Sand material","100% = up to 4.5 mm");
}
fs.writeFileSync(output,s);
