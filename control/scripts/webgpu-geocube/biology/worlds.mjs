// Export the reusable native examples in an isolated sketchbook.
import {mkdtempSync,rmSync,copyFileSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {registerMojuloLoader} from '../../register-loader.mjs';
const dir=process.argv[2];
mkdirSync(dir,{recursive:true});
const home=mkdtempSync(join(tmpdir(),'bio-worlds-'));
Object.assign(process.env,{SQLITE_PATH:':memory:',MOJULO_HOME:home,MOJULO_OUTCOMES_DIR:home,MOJULO_SEMANTIC_INDEX_DISABLED:'1'});
try{
 await registerMojuloLoader();
 const {createExhibitHandler}=await import('../../../lib/mcp/tools/create-exhibit.js');
 const {exportModelHandler}=await import('../../../lib/mcp/tools/sketch-model-export.js');
 const {nodes}=await import('../../../lib/graph/exhibit/rails/biology.js');
 for(const [key,{recipe}] of Object.entries(nodes)){
  if(!recipe)continue;
  const {ref}=await createExhibitHandler(recipe);
  const result=await exportModelHandler({ref,format:'html',cdn:false});
  if(!result.ok||!result.path)throw Error('Missing export for '+key);
  copyFileSync(result.path,join(dir,key+'.html'));
  console.log(key,result.bytes);
 }
}finally{rmSync(home,{recursive:true,force:true})}
