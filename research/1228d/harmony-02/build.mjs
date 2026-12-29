import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
const [input,output,artist='slate']=process.argv.slice(2)
if(!input||!output||resolve(input)===resolve(output)||!['iron','ochre','slate'].includes(artist))throw Error('Use input H01, distinct output and optional artist')
const part=name=>readFileSync(new URL(name,import.meta.url),'utf8')
let html=readFileSync(input,'utf8')
function swap(text,a,b){
 if(text.split(a).length!==2)throw Error('Survey source changed at '+a.slice(0,56))
 return text.replace(a,()=>b)
}
function edit(a,b){html=swap(html,a,b)}
function before(a,b){edit(a,b+'\n'+a)}
const materials=html.match(/^const nativeMaterials=(.*)$/m)
if(!materials)throw Error('Expected the 1228b WebGPU handoff')
const shaders=JSON.parse(materials[1])
let w=shaders.world
const inject=(a,b)=>{w=swap(w,a,b)}
const art=part('artists/'+artist+'/rock.wgsl')
const shape=part('artists/'+artist+'/relief.js')
if(Buffer.byteLength(art+shape)>5600)throw Error('Artist budget')
// After the blind trial, only soften the baked footprint. Keep the direct shadow.
const footprint=artist==='slate'&&!process.argv.includes('--trial')?'mix(1.,ao,.34)':'ao'
const sign='@fragment fn terrain'
inject(sign,part('common.wgsl')+'\n'+art+'\n'+sign)
const end=' return air(c,p);\n}\n@fragment fn alloy'
inject(end,` if(s.spare.y>.5){
  let ao=textureSample(marks,edgeS,p.xz*vec2f(.002441406,.001220703)+.5).r;
  c=stoneField(p,dpdx(strataUV(p)),dpdy(strataUV(p)),survey,n,c,albedo,albedo,0.,1.,wideShadow(p,n),${footprint});
 }
`+end)
const start=' if(bodies[v.id].props.w>0.&&fract'
inject('let base=select(tint,tint*mineral(textureSample(ore,edgeS,p.xz/3072.+.5).rgb),stone);',
 'let soil=mineral(textureSample(ore,edgeS,p.xz/3072.+.5).rgb);let base=select(tint,tint*soil,stone);')
inject(start,` let big=role < -0.5;
 let dx=dpdx(strataUV(p));let dy=dpdy(strataUV(p));
 if(s.spare.y>.5 && (big||stone)){
  let sm=normalize(select(n,mix(n,v.stamp,.72),big));
  c=stoneField(p,dx,dy,sm,n,c,soil,tint,select(-1.,v.uv.x,big),select(1.,v.uv.y,big),lit,1.);
 }
`+start)
shaders.world=w
edit(materials[0],'const nativeMaterials='+JSON.stringify(shaders))
before('const shadows=[];let debris=group()',shape+'\n'+part('stratum.js'))
edit('a.add(peb,[x,ground(x,z)-.45*h,z]','deposit(a,peb,[x,ground(x,z)-.45*h,z]')
before('const stones=group()','geology()')
edit('frame[120]=treatment','frame[120]=treatment;frame[121]=+highRung')
edit('return {u,library,update,select,looks,get index()', 'return {u,library,update,select,looks,invalidate:atlas.invalidate,get index()')
before('function foundryPlate(view,t,u=.5)',part('cameras.js'))
edit("['Anchor',48]]","['Anchor',48],['Talus',48],['Quarry',48],['Ridge',48]]")
edit("if(plate>=5)return foundryPlate", "if(plate>=8)return quarryPlate(plate-8)\n if(plate>=5)return foundryPlate")
edit("let plate=5","let plate=8")
edit("'0'+(plate+1)+'  /  '+name","String(plate+1).padStart(2,'0')+'  /  '+name")
edit('<div id="tools"><button id="art"','<div id="tools"><button id="rock" style="font-size:10px;background:#09131ed9;color:#a9ebdf;padding:7px 10px;border:1px solid #76b6ac80" aria-label="Toggle geology"></button><button hidden id="art"')
before('const returned=MojuloVisit.register',part('control.js'))
for(const prefix of ['#tools ','#tools:not(.inFlight) ','#tools.inFlight '])edit(prefix+'#art{',prefix+'#rock{')
writeFileSync(output,html)
