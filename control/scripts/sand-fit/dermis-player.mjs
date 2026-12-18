import fs from 'node:fs';
import sharp from 'sharp';
import {skinRecipe,seedNeck} from './skin-recipe.mjs';
const [input,output,report]=process.argv.slice(2);
let html=fs.readFileSync(input,'utf8');
const {actors}=JSON.parse(html.split('const {actors,track,cues}=')[1].split(';\n')[0]);
const png=Buffer.from(html.split("img.src='data:image/png;base64,")[1].split("'")[0],'base64');
const {data,info}=await sharp(png).removeAlpha().raw().toBuffer({resolveWithObject:true});
const recipes=actors.map(a=>({name:a.name,...skinRecipe(data,info.width,a.ref)}));
if(report)fs.writeFileSync(report,JSON.stringify(recipes,null,2));
function patch(a,b){
 if(!html.includes(a))throw Error('Missing hook '+a);
 html=html.replace(a,()=>b);
}
patch('uniform float painted;', 'uniform vec3 cheekTone,skinStats;uniform float dermis;uniform float painted;');
patch('base*=(1.+dots',fs.readFileSync('dermis.glsl','utf8')+'\n base*=(1.+dots');
patch('const cast=[];',seedNeck.toString()+'\nconst skinRecipes='+JSON.stringify(recipes)+';const cast=[];');
patch('new Float32Array((n+145000)', 'new Float32Array((n+205000)');
patch('let mesh=buffer();upload(mesh,v.subarray(0,k*10),f);cast[i]=({v,f,mesh,n,k,',`let end=seedNeck(v,f,k,900+i);
 let mesh=buffer();upload(mesh,v.subarray(0,end*10),f);cast[i]=({v,f,mesh,n,k,end,`);
patch("gl.uniform1f(loc('wrapAmount'),blend);",`gl.uniform1f(loc('wrapAmount'),1);
 gl.uniform1f(loc('dermis'),blend);
 const skin=skinRecipes[subject];
 gl.uniform3fv(loc('cheekTone'),skin.tone);
 gl.uniform3f(loc('skinStats'),.038+skin.fine*4,skin.broad*1.15,skin.flush*1.6);`);
patch('person.k-person.n);gl.uniform1f(dots,0)',`person.k-person.n);
 if(blend>0)gl.drawArrays(gl.POINTS,person.k,person.end-person.k);
 gl.uniform1f(dots,0)`);
patch('vec2(-53.*sin(a),22.);scale=3.57;', 'vec2(-33.*sin(a),46.);scale=2.92;');
patch('CHIN FIT','PORTRAIT FIT');patch('FITTED MOUTH','EXTENDED SKIN');
patch('Mouth wrap','Skin transfer');patch('ORBIT 02','DERMIS 01');
// Match both materials to the lid perimeter. The baked player replaces
// the constant with an A/B control and enables grain lookup at the join.
const glsl=name=>fs.readFileSync(name+'.glsl','utf8');
patch('uniform float clay;uniform sampler2D img;', 'const float eyeGuard=1.;uniform float clay;uniform sampler2D img;');
patch('float field=max(side,temple);','float field=max(side,temple);\n'+glsl('eye-guard'));
patch('c*=1.-.15*upper*seam*arch;', 'c*=1.-.15*upper*seam*arch;'+glsl('lid-edge'));
fs.writeFileSync(output,html);
