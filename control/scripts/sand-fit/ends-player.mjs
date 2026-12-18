import fs from 'node:fs';
import {deflateSync} from 'node:zlib';
import {bakeFibres,finishLocks} from './strand-tattoo.mjs';
const [input,output]=process.argv.slice(2);
const single=process.argv.includes('--single');
const payloads=[];
let s=fs.readFileSync(input,'utf8').replace(/^[^\n]{100000,}/gm,row=>{
 payloads.push(row);return '@@payload'+(payloads.length-1)+'@@';
});
function patch(a,b){
 if(!s.includes(a))throw Error('Missing hair study hook '+a);
 s=s.replace(a,()=>b);
}
const tile=deflateSync(bakeFibres()).toString('base64');
patch('function boundary(a)',finishLocks.toString()+'\nfunction boundary(a)');
patch('function groom(i,mode,cheap){','function groom(i,mode,tips){const cheap=true;');
patch('if(cheap&&!original.reduced)','if(tips&&!original.reduced)');
patch('let person=cheap?original.reduced:original;', 'let person=tips?original.reduced:original;');
patch('if(!j)strands++;','if(tips)w*=(mode===0||mode===4)?1.12-.87*Math.pow(t,10):1-.93*Math.pow(t,5);if(!j)strands++;');
patch('cheap?(mode===0?5050:3850):14200','tips?(mode===0?3910:mode===4?3050:1480):(mode===0?5050:3850)');
patch('cheap?720:3350','tips?285:720');
patch('cheap?520:1190','tips?202:520');
patch('if(k>arr.length','if(tips&&mode!==5)finishLocks(mode,spec,scalp,point,rand);\n if(k>arr.length');
patch('uniform float massed;', 'uniform sampler2D fibreMap;uniform float finishHair;uniform float massed;');
patch('if(massed>.5 && C.z>.5){',fs.readFileSync(new URL('strand-tattoo.glsl',import.meta.url),'utf8')+'if(massed>.5 && C.z>.5 && (finishHair<.5||style==0||style==4)){');
patch('gl.enable(gl.DEPTH_TEST);',`gl.enable(gl.DEPTH_TEST);
gl.activeTexture(gl.TEXTURE2);
gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
gl.texImage2D(gl.TEXTURE_2D,0,gl.RG8,512,256,0,gl.RG,gl.UNSIGNED_BYTE,new Uint8Array(await decode('${tile}')));
gl.generateMipmap(gl.TEXTURE_2D);gl.uniform1i(gl.getUniformLocation(pg,'fibreMap'),2);
gl.activeTexture(gl.TEXTURE0);`);
patch("gl.uniform1f(loc('massed'),side);","gl.uniform1f(loc('massed'),1);gl.uniform1f(loc('finishHair'),side);");
patch('layout(location=0)in vec3 p;', 'uniform mediump int style;layout(location=0)in vec3 p;');
patch('if(ctrl.z==4.)','if(ctrl.z==5.){shift=vec2(0.,style==2?148.:60.);scale=3.15;}\nif(ctrl.z==4.)');
patch('<option>Hairline</option>','<option>Hairline</option><option>Ends</option>');
s=s.replaceAll('[0,4].includes','[0,4,5].includes');
patch('HAIR STUDY','STRAND TATTOO');
patch('4100000','1150000');patch('1250000','350000');
patch('await choose(2);','await choose(4);');
if(single){
 patch('width=1120 height=560','width=560 height=560');
 patch("for(let side=0;side<2;side++){\n gl.uniform1f(loc('eyeGuard')", "for(let side=1;side<2;side++){\n gl.uniform1f(loc('eyeGuard')");
 patch('gl.viewport(side*560,0,560,560)','gl.viewport(0,0,560,560)');
 patch('<small>01　 ORIGINAL　<span id=stats0></span></small>', '');
 patch('02　 HAIR MASSES','TATTOO + TIPS');
 patch('Masses only on right','Masses only');
 patch('main{max-width:1080px}', 'main{max-width:710px}');
}else{
 patch('01　 ORIGINAL','01　 HAIR MASSES');
 patch('02　 HAIR MASSES','02　 TATTOO + TIPS');
}
fs.writeFileSync(output,s.replace(/@@payload(\d+)@@/g,(_,i)=>payloads[+i]));
