// node scripts/webgpu-geocube/experiment-designer.mjs OUT [design.json]
// A design file uses the same {design: {...}} envelope as run_experiment_sweep.
import { mkdirSync,readFileSync,writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { registerMojuloLoader } from '../register-loader.mjs';
const [dir,file] = process.argv.slice(2);
if (!dir) throw Error('Supply an output directory.');
mkdirSync(dir,{recursive:true});
process.env.SQLITE_PATH = ':memory:';
process.env.MOJULO_SEMANTIC_INDEX_DISABLED = '1';
await registerMojuloLoader();
const {buildNotebook} = await import('../../lib/mcp/tools/experiment-notebook.js');
const {planExperiment} = await import('../../lib/graph/exhibit/rails/experiments.js');
const template = readFileSync(new URL('../../lib/outcomes/template/experiment-designer.html',import.meta.url),'utf8');
const requests = file ? [JSON.parse(readFileSync(file,'utf8')).design] :
  planExperiment({}).catalog.reverse().map(p=>({lab:p.lab,baseline:p.lab==='projectile'?30:p.values[0]}));
const labs = [];
function save(name,body){writeFileSync(join(dir,name),body);}
function html(data){
  return template.replace('{{STUDIES}}',()=>JSON.stringify(data).replaceAll('<','\\u003c'));
}
for(const request of requests){
  const out = await buildNotebook(request);
  if(!out.verified) throw Error('Use a lab design with preview omitted to generate a notebook.');
  const {plan,archive,rows}=out;
  if(out.lesson){
    const {cpSync}=await import('node:fs');
    cpSync(out.lesson.outcome_dir,join(dir,'lesson'),{recursive:true,errorOnExist:true,force:false});
  }
  const paths = plan.lab==='projectile' ? archive.runs.map(({result})=>
    result.series[0].samples.map(s=>[s.pos[0],s.pos[2],s.t])) : null;
  const lab = {plan,rows,paths};
  labs.push(lab);
  save(plan.lab+'.json',JSON.stringify(archive,null,2));
  save(plan.lab+'.md',out.report_md);
  const {lesson,...visible}=plan;
  const studentLab=lesson?{...lab,plan:{...visible,prediction:''}}:lab;
  save(plan.lab+'-Notebook.html',html({labs:[studentLab],student:true}));
  console.log(plan.lab,rows.map(r=>r.measured));
}
save('Experiment-Designer.html',html({labs,student:false}));
