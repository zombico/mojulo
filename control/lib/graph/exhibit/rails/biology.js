export const nodes={
 animal:{recipe:{id:'life/cellular',params:{cell_type:'animal',seed:5}}},
 plant:{recipe:{id:'life/cellular',params:{cell_type:'plant',seed:5}}},
 energy:{recipe:{id:'life/energy-cycle',params:{}}},
 dna:{recipe:{id:'life/dna',params:{sequence:'ATGCTAGCATCGTACGATCGATGCTACG'}}}
};
for(const node of Object.values(nodes))node.atlas=true;
nodes.leaf={atlas:true};
nodes.alveoli={illustration:true};
nodes.exchange={};
nodes.transport={};
nodes.blood={};
nodes.mirror={};
const describe=(id,name,scale,type,prompt,limit)=>Object.assign(nodes[id],{name,scale,type,prompt,limit});
describe('leaf','Leaf exchange','micro','Diffusion model',
 'Keep inside CO₂ at 0.5×. Double open area from 50% to 100%. Record both rates. What happens at 1× and above?',
 'The opening represents a fraction of available area. The diagram is illustrative. Diffusion alone cannot determine a photosynthesis rate.');
describe('alveoli','Air sacs','micro','Anatomical cutaway',
 'Trace the branching airway to an air sac. Open the cutaway and rotate it. Which surface separates the air space from the capillaries?',
 'The cutaway is schematic. Vessel colour distinguishes blood from the airway. It does not indicate saturation.');
describe('exchange','Oxygen exchange','micro','Diffusion model',
 'Record the starting rate. Double the area and record again. Now double the thickness too. What cancels out? Try equal pressures, then reset before moving on.',
 'Fixed pressures on both sides. The rate is relative to the starting model. Blood flow, binding to hemoglobin and tissue demand are outside this calculation.');
describe('transport','Oxygen budget','micro','Transport model',
 'At step 40, record the trial. Set flow to zero and record again. How can tissue still use a little oxygen? Replay to see when the reserve runs out.',
 'Two well-mixed stores, simplified binding and one-way tissue delivery. The amounts are model units. There is no ATP calculation or clinical calibration.');
describe('blood','Bloodstream','micro','Geometry experiment',
 'Open Compare. Predict which shape has more surface, then measure both. What stayed fixed?',
 'The geometry is measured. The motion is illustrative. Oxygen transfer is outside this model.');
describe('animal','Animal cell','micro','Structure',
 'Rotate the cell. Locate the large nucleus and the smaller mitochondria. What can you infer from their positions?',
 'This is a generalized animal cell. A mature human red blood cell lacks both a nucleus and mitochondria.');
describe('plant','Leaf cell','micro','Structure',
 'Find the green chloroplasts and the mitochondria. Which structures can you also find in the animal cell?',
 'This is a model of a photosynthetic plant cell. Other plant cells may lack chloroplasts.');
describe('energy','Energy cycle','micro','Process',
 'Watch one cycle. Which organelle receives oxygen during respiration? Which releases it during photosynthesis?',
 'The animation summarizes inputs and outputs. It does not measure reaction rates or track individual atoms.');
describe('dna','DNA','atomic','Structure',
 'Orbit the model and select a base pair. Describe how the two strands wind around a shared axis.',
 'This is a schematic sequence. The ladder simplifies chemical bonds and groove geometry.');
describe('mirror','Mirror currents','atomic','Geometry experiment',
 'Overlay the paths. Compare the gap after rotation and after reflection. Try zero turns as a control.',
 'This is a geometric analogy for handedness. The mirrored path is not a model of a particular DNA form.');
export const links={
 'alveoli-exchange':'Unroll a small patch of the curved air sac into a flat barrier. Keep the air above it and blood below.',
 'exchange-transport':'Keep your latest exchange settings. Blood now has a finite store, so its oxygen pressure and the transfer rate can change.',
 'transport-blood':'Look inside the carrier. Your budget is shown alongside the scene. Playback speed controls only the illustration.',
 'transport-animal':'Move from the tissue store to a cell that consumes oxygen. The model tracks use across the tissue as a whole.',
 'exchange-blood':'Move from diffusion across the wall to transport inside a vessel. Oxygen can bind to hemoglobin in red cells. The animation does not use the calculated rate.',
 'blood-animal':'Switch from the oxygen carrier to a different cell that can use oxygen. This is a change of cell, not a zoom into the red cell.',
 'animal-energy':'Follow the mitochondrion into a diagram of respiration. The chloroplast belongs to the plant side of the diagram.',
 'animal-plant':'Compare a generalized animal cell with a photosynthetic leaf cell. Look for structures they share.',
 'plant-animal':'Return to an animal cell. Which organelle of respiration is present in both cells?',
 'plant-leaf':'Move from a photosynthetic cell to the leaf surface. Two specialized guard cells flank a pore into the leaf air spaces.',
 'leaf-energy':'CO₂ entering a leaf can reach photosynthetic cells. The cycle diagram shows the roles of the organelles without converting diffusion into sugar yield.',
 'plant-energy':'Follow the chloroplast and mitochondrion into a simplified exchange of molecules.',
 'animal-dna':'Change scale from a nucleus to a short example of the DNA it contains.',
 'plant-dna':'Look inside the nucleus of a leaf cell at a short illustrative segment of DNA.',
 'dna-mirror':'Keep the idea of winding. Replace the molecule with two mathematical paths to test handedness.'
};
export const routes=[
 {title:'Journey of a Breath',question:'Does more oxygen entering blood mean more oxygen used?',steps:['alveoli','exchange','transport','blood','animal','energy'],minutes:40},
 {title:'Oxygen',question:'How does carrying oxygen differ from using it?',steps:['blood','animal','energy'],minutes:30},
 {title:'Plant life',question:'Why does a leaf cell need both chloroplasts and mitochondria?',steps:['animal','plant','energy'],minutes:24},
 {title:'Leaf exchange',question:'When can carbon dioxide move out through a leaf pore?',steps:['plant','leaf','energy'],minutes:22},
 {title:'Handedness',question:'Can a rotation turn a helix into its mirror image?',steps:['animal','dna','mirror'],minutes:18}
];
export function planBiology({question,steps,minutes}={}){
 if(typeof question!=='string'||!question.trim()||question.length>160||/[\r\n]/.test(question))throw Error('Write a question of 1–160 characters.');
 if(!Number.isInteger(minutes)||minutes<10||minutes>120)throw Error('Choose 10–120 whole minutes.');
 if(!Array.isArray(steps)||steps.length<2||steps.length>6||new Set(steps).size!==steps.length||
    !steps.every(id=>typeof id==='string'&&Object.hasOwn(nodes,id)))throw Error('Choose two or more distinct studies.');
 const stops=steps.map((id,i)=>{
  const bridge=i?links[steps[i-1]+'-'+id]:'';
  if(i&&!bridge)throw Error('Missing teaching connection to '+nodes[id].name);
  const allowance=minutes-4;
  return {id,bridge,minutes:Math.floor(allowance/steps.length)+Number(i<allowance%steps.length)};
 });
 return {question:question.trim(),minutes,steps:[...steps],stops};
}
