import { posePortrait } from './heads/expression.js';
import { sculptedPlan } from './heads/sculpt.js';
import { wearPelage } from './pelage.js';

// Coat fields follow the wolf's landmarks. Width, depth and outward
// curvature are half-extents in metres. Overlapping locks run with the coat.
const fields = [
  ['whisker', 'cranium', [1, .55, 0], [
    [[.092,.766,.782],[.204,.563,.733],.034,.027,.027,'Frost'],
    [[.11,.711,.76],[.192,.548,.683],.034,.027,.039,'Ivory'],
    [[.108,.741,.825],[.196,.58,.801],.027,.028,.023,'Silver'],
    [[.106,.702,.838],[.17,.542,.826],.024,.023,.027,'Slate'],
    [[.093,.699,.759],[.168,.548,.629],.03,.028,.027,'Mist'],
  ]],
  ['collar', 'neck', [1,.18,0], [
    [[.114,.525,.789],[.216,.296,.701],.056,.036,.035,'Guard'],
    [[.133,.491,.754],[.208,.315,.631],.046,.037,.031,'Silver'],
    [[.107,.484,.702],[.18,.347,.535],.04,.039,.034,'Frost'],
    [[.08,.516,.668],[.144,.373,.464],.039,.033,.038,'Ivory'],
    [[.084,.484,.842],[.184,.241,.809],.055,.057,.039,'Slate'],
  ]],
  ['fringe', 'neck', [0,1,0], [
    [[.039,.556,.656],[.073,.458,.391],.058,.045,.049,'Frost'],
    [[0,.553,.649],[0,.464,.357],.053,.048,.038,'Ivory'],
  ]],
  ['elbow', 'upperArm$', [1,0,0], [
    [[.136,.254,.55],[.146,.107,.376],.045,.031,.019,'Guard'],
    [[.121,.243,.51],[.134,.129,.342],.035,.027,.023,'Mist'],
  ]],
  ['breeches', 'thigh$', [1,0,0], [
    [[.116,-.326,.683],[.132,-.501,.479],.082,.047,.014,'Guard'],
    [[.114,-.335,.616],[.123,-.445,.418],.061,.04,.024,'Mist'],
  ]],
  ['plume', 'tail', [1,0,0], [
    [[.071,-.596,.551],[.143,-.784,.361],.067,.047,.022,'Guard'],
    [[.082,-.641,.467],[.118,-.772,.245],.077,.038,.028,'Slate'],
    [[.06,-.592,.459],[.087,-.595,.247],.054,.037,.022,'Mist'],
  ]],
  ['cheek', 'cranium', [1, 0, 0], [
    [[.096,.764,.811],[.172,.576,.764],.045,.032,.016,'Silver'],
    [[.091,.752,.786],[.166,.556,.701],.048,.029,.021,'Frost'],
    [[.083,.734,.757],[.139,.581,.654],.031,.021,.016,'Ivory'],
    [[.115,.706,.841],[.166,.533,.814],.05,.028,.018,'Guard'],
    [[.111,.713,.819],[.186,.547,.749],.036,.025,.025,'Mist'],
  ]],
  ['ruff', 'neck', [1, 0, 0], [
    [[.08,.629,.823],[.167,.36,.766],.088,.063,.035,'Slate'],
    [[.087,.604,.779],[.183,.414,.665],.086,.065,.046,'Silver'],
    [[.076,.588,.739],[.165,.39,.575],.073,.058,.05,'Mist'],
    [[.058,.586,.716],[.129,.399,.505],.058,.048,.041,'Frost'],
    [[.081,.496,.782],[.192,.225,.696],.103,.063,.047,'Guard'],
    [[.097,.441,.741],[.202,.258,.579],.084,.05,.051,'Silver'],
    [[.09,.444,.702],[.157,.3,.487],.063,.053,.041,'Mist'],
  ]],
  ['bib', 'neck', [0, 1, -.48], [
    [[0,.586,.725],[0,.442,.418],.096,.071,.033,'Frost'],
    [[.05,.559,.706],[.095,.409,.451],.062,.048,.048,'Ivory'],
    [[0,.605,.711],[0,.508,.539],.079,.048,.028,'Ivory'],
    [[.04,.605,.714],[.08,.505,.556],.042,.033,.021,'Frost'],
  ]],
  ['mantle', 'neck', [0, 0, 1], [
    [[0,.632,.849],[0,.181,.854],.12,.064,.024,'Slate'],
    [[.064,.582,.825],[.135,.231,.804],.078,.063,.049,'Guard'],
    [[.038,.485,.856],[.066,.138,.855],.056,.042,.031,'Coal'],
    [[0,.561,.853],[0,.269,.927],.063,.038,.024,'Guard'],
  ]],
  ['shoulder', 'upperArm$', [1, 0, 0], [
    [[.133,.338,.756],[.168,.161,.522],.093,.045,.021,'Guard'],
    [[.131,.37,.737],[.152,.246,.439],.082,.045,.03,'Silver'],
    [[.125,.347,.652],[.138,.278,.427],.06,.036,.034,'Mist'],
  ]],
  ['saddle', 'torso', [0, 0, 1], [
    [[0,.295,.794],[0,.038,.796],.105,.054,.007,'Slate'],
    [[.055,.243,.771],[.096,.015,.73],.058,.053,.016,'Guard'],
    [[.03,.246,.819],[.052,.038,.806],.056,.033,.016,'Coal'],
  ]],
  ['flank', 'thigh$', [1, 0, 0], [
    [[.111,-.229,.739],[.14,-.405,.485],.107,.047,.023,'Guard'],
    [[.109,-.212,.696],[.145,-.326,.436],.104,.045,.032,'Silver'],
  ]],
  ['brush', 'tail', [1, 0, 0], [
    [[.048,-.499,.689],[.14,-.683,.434],.094,.053,.03,'Guard'],
    [[.084,-.558,.608],[.123,-.732,.351],.109,.052,.028,'Silver'],
    [[.089,-.608,.506],[.117,-.691,.245],.094,.052,.03,'Mist'],
    [[.062,-.62,.423],[.079,-.661,.211],.08,.041,.041,'Guard'],
  ]],
  ['crest', 'tail', [0,-1,.25], [
    [[0,-.506,.708],[0,-.752,.475],.1,.046,.038,'Slate'],
    [[0,-.663,.586],[0,-.789,.303],.116,.051,.046,'Coal'],
    [[0,-.715,.47],[0,-.746,.196],.09,.055,.042,'Slate'],
  ]],
];

export function winterWolfPlan(shapeBody, pose) {
  const plan = sculptedPlan('wolf'), head = plan.heads[0].plan;
  const colors = { Coal: '#343b45', Slate: '#454d58', Guard: '#606a75', Silver: '#818b94', Mist: '#a6acb0',
    Frost: '#d5d6cf', Ivory: '#efe8da', Ink: '#242632' };
  const { Coal, Slate, Guard, Silver, Mist, Frost, Ivory, Ink } = colors;
  Object.assign(plan.palette, colors, { Coat: Silver, Sock: Mist, Tip: Coal, Belly: Ivory, Ash: Frost });
  Object.assign(head.palette, { Skull: Guard, Snout: Silver, Cheek: Ivory, Jowl: Frost, Jaw: Ivory,
    Ears: Coal, EarInner: '#ad9487', Brow: Frost, Pad: Silver, Lids: Slate, LidRim: Ink,
    Iris: '#e6a743', Limbus: '#a86228', NosePad: '#232631', Nostrils: '#090b10' });
  head.regions.tiles = [];
  delete plan.body;
  const bands = head.parts.cranium.bandGroups;
  bands['st1-st2'] = ['Coal','Slate','Guard','Mist','Jowl','Palate'];
  bands['st2-st3'] = ['Coal','Guard','Ink','Cheek','Jowl','Palate'];
  bands['st3-st4'] = ['Guard','Silver','Mist','Cheek','Jowl','Palate'];
  // A tapered upper lip follows the snout edge above the jaw's arc.
  head.ornaments.push({ kind: 'sweep', name: 'lipEdge', group: 'Lip', space: 'head', at: [4.5, 4.9],
    spine: head.parts.cranium.rows.slice(2).map(([, y, { lip: [x, z] }]) => [x, y, z]),
    radii: [.002, .0045, .004, .003], m: 6 });
  head.eye.gaze = [19, 0];
  head.eye.pupilAngle = 25;
  head.regions.brow.h *= 1.25;
  head.regions.orbit.open = [.56, .42];
  if (pose) posePortrait(plan, pose);
  const byName = Object.fromEntries(plan.segments.map(s => [s.name, s]));
  const { torso, neck, tail } = byName;
  byName.foreArmR.rMid = [.052, .05];
  byName.shinR.rMid = [.051, .054];
  byName.thighR.rMid = [.091, .139];
  byName.upperArmR.rMid = [.079, .105];
  torso.stations[1].r = [.133, .135];
  torso.stations[3].r = [.127, .144];
  torso.stations[2].r = [.103, .114];
  neck.rMid = [.136, .15];
  torso.bandGroups = Object.fromEntries(torso.stations.slice(1).map((_, i) =>
    ['st' + i + '-st' + (i + 1), ['Slate','Guard','Silver','Silver','Mist','Frost']]));
  tail.stations.forEach(row => { row.r *= .86; });
  // Paired central toes lead the smaller outer toes. Keep their underside
  // above the existing contact surface so planted heights stay unchanged.
  const paws = ['fore', 'hind'].map(end => {
    const [x, y] = plan.joints[end + 'Toe'];
    return [end + 'Toes', end + 'Paw$', [0, 0, 1], [-1.5, -.5, .5, 1.5].map(j => {
      const middle = Math.abs(j) < 1;
      return [[x + j * .023, y - .032, .031], [x + j * .03, y + (middle ? .063 : .049), .024],
        .021, middle ? .034 : .03, .005, middle ? 'Frost' : 'Mist', true];
    })];
  });
  for (const s of plan.segments) {
    if (/PawR$/.test(s.name)) { s.rB = [.05, .029484]; }
    if (['pasternR', 'metaR'].includes(s.name)) s.group = 'Frost';
    if (['foreArmR','shinR'].includes(s.name)) s.group = 'Mist';
  }
  shapeBody?.(plan, "canine");
  return wearPelage(plan, [...fields, ...paws]);
}
