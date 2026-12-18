import {splitBase,dropOrder} from '../lib/graph/tooling/split-base.js';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {loadManifold} from '../lib/graph/scene/manifold-union.js';
import {facesTo3mf} from '../lib/graph/scene/scene-3mf.js';
import {facesToStl} from '../lib/graph/scene/scene-stl.js';
import {solidFaces,readMaster} from '../lib/graph/tooling/mould-io.js';
import {partsIndex} from '../lib/graph/tooling/parts.js';
import {packBed,composeParts} from '../lib/graph/tooling/print-bed.js';
import {splitPlate} from '../lib/graph/tooling/split-plate.js';

const args=process.argv.slice(2);
if(args.length!==2||args.includes('--help')){
  console.log('mojulo script print-bed REQUEST.json NEW_DIR — supply units:mm, bed:[x,y,z], and either source (flat STL or raised STL with floor thickness) or design (parts JSON). See lib/graph/tooling/print-bed.md');
  process.exit(args.includes('--help')?0:2);
}
const [file,out]=args.map(a=>resolve(process.env.MOJULO_INVOKE_CWD||process.cwd(),a));
const digest=data=>createHash('sha256').update(data).digest('hex');
const notice='Digital layout only. Verify the slice, printer envelope, joint fit and material independently before use.';
try {
  const opts=JSON.parse(readFileSync(file,'utf8'));
  if(opts.units!=='mm'||!!opts.source===!!opts.design)throw Error('Specify mm and exactly one source or design');
  const wasm=await loadManifold();
  if(!wasm)throw Error('Install manifold-3d to plan a print bed');
  const outputs=new Map(), sources=[];
  function read(base,path,expected){
    const bytes=readFileSync(resolve(dirname(base),path)),sha256=digest(bytes);
    if(expected!==undefined&&sha256!==expected)throw Error('Changed input '+path);
    sources.push({path,sha256});
    return readMaster(wasm,bytes);
  }
  let job;
  if(opts.source){
    job=(opts.floor===undefined?splitPlate:splitBase)(wasm.Manifold,read(file,opts.source,opts.sha256),opts);
  }else{
    const path=resolve(dirname(file),opts.design),design=JSON.parse(readFileSync(path,'utf8'));
    const bodies=new Map();
    for(const {id,source,sha256} of partsIndex(design).definitions.values())bodies.set(id,read(path,source,sha256));
    design.layouts={...design.layouts,print:packBed(design,bodies,opts)};
    job={design,bodies,joints:design.joints??[]};
  }
  const {bodies,design,...report}=job;
  const faces=new Map(),decoded=new Map();
  for(const [i,p] of design.parts.entries()){
    const geo=solidFaces(bodies.get(p.id));
    faces.set(p.id,geo);
    const bytes=facesToStl({faces:geo},{generator:'Mojulo print study. Verify independently.'}).bytes;
    decoded.set(p.id,readMaster(wasm,bytes));
    p.source='part-'+String(i+1).padStart(2,'0')+'.stl';
    p.sha256=digest(bytes);
    outputs.set(p.source,bytes);
  }
  if(design.layouts.assembly?.order && design.joints?.every(j=>j.insert==='-Z')){
    const assembled=composeParts(design,decoded,design.layouts.assembly);
    report.stlDropCheck=dropOrder(assembled,design.joints);
  }
  const layout=design.layouts.print;
  for(let i=1;i<=layout.plateCount;i++){
    const repeats=layout.placements.filter(p=>p.plate===i).map(({id,part,at,yaw})=>({
      group:id,template:faces.get(part),transforms:[{pos:at,rotZ:yaw*Math.PI/180,scale:1}]
    }));
    const mf=facesTo3mf({repeats},{title:'Plate '+i, generator:'Mojulo print-bed'});
    if(mf.itemCount!==repeats.length)throw Error('Missing build items');
    outputs.set('plate-'+i+'.3mf',mf.bytes);
  }
  const audit={notice,sources,request:opts,fabrication:design.fabrication,...report,bom:partsIndex(design).bom};
  mkdirSync(out);
  for(const [name,bytes] of outputs)writeFileSync(resolve(out,name),bytes);
  for(const [name,data] of Object.entries({design,report:audit}))writeFileSync(resolve(out,name+'.json'),JSON.stringify(data,null,2)+'\n');
  console.log(JSON.stringify({out,plates:layout.plateCount,parts:design.instances.length,seams:job.joints.map(j=>j.station),notice}));
} catch(e){console.error('print-bed: '+e.message);process.exitCode=1;}
