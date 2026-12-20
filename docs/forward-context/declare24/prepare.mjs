import fs from 'node:fs';
const [root,phase]=process.argv.slice(2);
const declarations=JSON.parse(fs.readFileSync('declarations.json'));
for(const [i,[name,intent]] of Object.entries(declarations).entries()){
 const d=root+'/'+phase+i+'/';fs.mkdirSync(d,{recursive:true});
 for(const file of phase==='author'?['api.txt','author.txt','history.json']:['operator.txt','api.txt'])fs.copyFileSync(file,d+file);
 if(phase==='author')fs.writeFileSync(d+'intent.txt',intent+'\n');
 else if(phase==='direct'){fs.copyFileSync('history.json',d+'history.json');fs.writeFileSync(d+'intent.txt',intent+'\n');}
 else for(const file of ['contract.json','SKILL.md'])fs.copyFileSync(root+'/author'+i+'/'+file,d+file);
}
