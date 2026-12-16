import fs from 'node:fs';
import {deflateSync} from 'node:zlib';
import {bakeActor} from './tattoo.mjs';
const [input,output,atlasDir]=process.argv.slice(2);
let s=fs.readFileSync(input,'utf8');
const {actors}=JSON.parse(s.split('const {actors,track,cues}=')[1].split(';\n')[0]);
function patch(a,b){
 if(!s.includes(a))throw Error('Missing skin player hook '+a);
 s=s.replace(a,()=>b);
}
function cut(a,b,replacement){
 const start=s.indexOf(a),end=s.indexOf(b,start);
 if(start<0||end<0)throw Error('Missing section '+a);
 s=s.slice(0,start)+replacement+s.slice(end);
}
const maps=actors.map((a,i)=>{
 const pixels=bakeActor(a,i);
 if(atlasDir)fs.writeFileSync(atlasDir+'/'+i+'.raw',pixels);
 return deflateSync(pixels).toString('base64');
});
const file=n=>fs.readFileSync(new URL(n+'.glsl',import.meta.url),'utf8');
patch('const float eyeGuard=1.;uniform float clay;uniform sampler2D img;', 'uniform sampler2D tattooMap;uniform float eyeGuard,ink;\nuniform float clay;uniform sampler2D img;');
patch('void main(){\nif(dots',file('tattoo')+'void main(){\nif(dots');
patch('// GRAIN_EDGE','skinEdge*=1.+ink*.105*grainInk(atRest,0.);');
patch('base*=(1.+dots','if(ink>0. && K>=0. && K<2.5 && !(K<.5 && abs(rest.z-baseLine)<2.4 && abs(rest.x)<mouth.w+2. && rest.y>50.))base*=1.+ink*.105*grainInk(rest,K);\n base*=(1.+dots');
cut('function seedNeck(', 'const skinRecipes=', 'const maps='+JSON.stringify(maps)+';\n');
patch('n+205000','n+32000');
cut('k=n;\n for(let j=0;j<f.length;j+=3){','let mesh=buffer();upload(mesh,v.subarray',`const tex=gl.createTexture();
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tex);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,1024,768,0,gl.RED,gl.UNSIGNED_BYTE,new Uint8Array(await decode(maps[i])));
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_NEAREST);
 gl.generateMipmap(gl.TEXTURE_2D);gl.activeTexture(gl.TEXTURE0);
 `);
patch('0,end*10),f);cast[i]=({v,f,mesh,n,k,end,','0,n*10),f);cast[i]=({v,f,mesh,n,tex,');
cut('  if(m===person.mesh&&', " if(!$('clay')", ' }\n');
patch('for(let side=0;side<2;side++){\n gl.viewport',`gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,person.tex);gl.activeTexture(gl.TEXTURE0);
 gl.uniform1i(loc('tattooMap'),1);
 gl.uniform1f(loc('ink'),+$('grain').checked);
 for(let side=0;side<2;side++){
 gl.uniform1f(loc('eyeGuard'),side);
 gl.viewport`);
patch("const blend=side*","const blend=");
patch('PORTRAIT FIT','OLD EYE JOIN');patch('EXTENDED SKIN','SOFT EYE JOIN');
patch('DERMIS 01','SAND TATTOO');patch('Grains','Baked grains');
patch('value=-66 id=yaw','value=0 id=yaw');
patch('<option>Eyes</option><option>Mouth</option><option selected>Face','<option selected>Eyes</option><option>Mouth</option><option>Face');
fs.writeFileSync(output,s);
