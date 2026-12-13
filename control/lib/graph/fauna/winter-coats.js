import { winterWolfPlan } from './winter-wolf.js';
import { sculptedPlan } from './heads/sculpt.js';
import { roundedPaws } from './heads/paws.js';
import { wearPelage } from './pelage.js';

// Bind-pose landmarks in millimetres. A row gives root, tip, width, depth,
// arch and colour. Mirror at the midline, as for the wolf.
const side = [1,0,0], top = [0,0,1], front = [0,1,-.3];
const coats = {
  fox: {
    family: 'canine', colours: ['#372324','#8a321d','#c8511c','#d46424','#e88b3f','#f4d7aa','#fff5df'],
    fields: [
      ['ruff','cranium',side,[
        [49,386,465,101,286,454,24,15,10,'Guard'],
        [48,391,442,112,282,423,24,16,11,'Silver'],
        [44,403,429,113,300,391,25,17,15,'Frost'],
        [41,398,423,95,302,365,24,16,12,'Ivory']]],
      ['collar','neck',side,[
        [30,331,433,83,205,407,42,26,14,'Guard'],
        [36,333,414,94,217,348,46,25,17,'Silver'],
        [35,318,386,87,226,292,36,26,17,'Mist'],
        [28,307,362,75,226,261,31,18,17,'Frost']]],
      ['bib','neck',front,[
        [0,361,395,0,264,218,51,41,28,'Ivory'],
        [19,339,381,54,251,245,31,29,28,'Frost'],
        [0,373,405,0,305,295,39,26,24,'Ivory']]],
      ['mantle','neck',top,[[0,355,452,0,124,381,56,28,14,'Guard'],[24,328,436,62,166,378,29,24,15,'Silver']]],
      ['brush','tail',side,[
        [35,-336,296,104,-519,257,74,37,24,'Silver'],
        [49,-388,272,101,-569,202,69,33,27,'Guard'],
        [46,-423,245,81,-563,168,46,30,23,'Mist'],
        [43,-492,248,79,-651,218,55,31,28,'Frost']]],
      ['crest','tail',top,[[0,-319,342,0,-561,332,76,39,37,'Guard'],[33,-385,317,73,-567,298,43,32,39,'Silver']]],
      ['plume','tail',[0,0,-1],[[0,-367,237,0,-571,153,72,34,35,'Silver'],[0,-478,202,0,-657,193,68,31,39,'Frost']]],
      ['snow','tailTip',top,[[0,-511,270,0,-707,251,76,48,39,'Ivory'],[26,-539,240,54,-681,208,52,34,26,'Frost']]],
    ],
  },
  lynx: {
    family: 'feline', colours: ['#281f1e','#594231','#916849','#b58b60','#d8b78a','#f0debe','#fff6e3'],
    fields: [
      ['ruff','cranium',side,[
        [66,435,685,152,344,644,36,24,21,'Silver'],
        [69,435,669,169,355,597,39,24,24,'Mist'],
        [65,446,650,153,375,552,38,23,25,'Frost'],
        [56,443,633,127,382,531,27,22,22,'Ivory'],
        [72,418,664,155,328,571,25,16,29,'Slate'],
        [64,455,647,135,407,577,24,18,20,'Ivory']]],
      ['collar','neck',side,[
        [54,364,638,122,207,598,61,34,19,'Guard'],
        [58,356,603,129,237,521,56,36,23,'Silver'],
        [49,359,570,117,252,445,48,29,23,'Mist']]],
      ['bib','neck',front,[[0,429,602,0,312,409,77,49,29,'Ivory'],[33,410,595,73,314,449,43,37,36,'Frost']]],
      ['mantle','neck',top,[[0,354,661,0,113,645,84,35,26,'Guard'],[38,332,632,92,176,614,44,40,27,'Silver']]],
      ['elbow','upperArm$',side,[[86,201,436,109,126,310,39,22,11,'Silver']]],
      ['haunch','thigh$',side,[[91,-253,479,116,-335,351,66,27,18,'Silver'],[77,-264,438,105,-345,315,52,26,20,'Mist']]],
    ],
  },
  brownBear: {
    family: 'ursine', colours: ['#251918','#412821','#65402c','#885637','#b18052','#c79b6b','#e0bb8a'],
    fields: [
      ['ruff','cranium',side,[
        [151,838,900,258,610,833,88,50,28,'Silver'],
        [159,825,846,271,605,734,89,52,41,'Guard'],
        [143,818,798,235,626,645,77,50,36,'Slate']]],
      ['mantle','neck',top,[
        [0,624,988,0,60,1061,203,91,100,'Silver'],
        [91,594,947,198,83,982,121,78,112,'Mist'],
        [0,461,1053,0,-114,1023,156,58,54,'Guard']]],
      ['collar','neck',side,[
        [145,582,961,310,239,893,139,74,44,'Silver'],
        [168,580,878,333,267,766,129,68,49,'Guard'],
        [154,586,785,308,338,620,128,64,57,'Slate']]],
      ['bib','neck',front,[[0,611,737,0,432,460,162,109,26,'Slate'],[71,609,723,163,458,484,112,84,23,'Guard']]],
      ['shoulder','upperArm$',side,[
        [232,345,878,361,70,666,122,67,32,'Silver'],
        [243,327,798,377,109,536,125,61,46,'Silver'],
        [254,305,683,357,116,394,105,59,51,'Guard']]],
      ['haunch','thigh$',side,[[260,-528,800,351,-813,579,146,64,33,'Silver'],[276,-568,710,355,-789,412,131,64,39,'Guard']]],
    ],
  },
};

export const hasWinterCoat = id => id === 'wolf' || Object.hasOwn(coats, id);

export function winterPlan(id, shapeBody, pose) {
  if (id === 'wolf') return winterWolfPlan(shapeBody, pose);
  if (!hasWinterCoat(id)) throw new Error('Unknown winter coat');
  const { family, colours, fields } = coats[id];
  const plan = sculptedPlan(id, undefined, pose);
  const [Coal, Slate, Guard, Silver, Mist, Frost, Ivory] = colours;
  Object.assign(plan.palette, { Coal, Slate, Guard, Silver, Mist, Frost, Ivory, Coat: Silver, Belly: Frost });
  Object.assign(plan.heads[0].plan.palette, {
    Skull: Silver, Snout: Mist, Cheek: Frost, Jowl: Frost, Jaw: Ivory,
    Ears: id === 'brownBear' ? Guard : Coal, Pad: Silver, Lids: Guard, Brow: Slate,
  });
  shapeBody?.(plan, family);
  roundedPaws(plan, family);
  return wearPelage(plan, fields.map(([name, parent, normal, rows]) => [
    name, parent, normal, rows.map(row => {
      const v = row.slice(0,9).map(x => x / 1000);
      return [v.slice(0,3), v.slice(3,6), ...v.slice(6), row[9]];
    }),
  ]));
}
