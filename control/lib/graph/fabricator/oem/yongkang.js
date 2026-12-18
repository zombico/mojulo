// Reference weights and interfaces only. A module includes its internal hardware.
export function build() {
  const groups = {}, parts = [], instances = [];
  function add(group, id, label, parent, massG, strategy = 'buy', powerRole) {
    (groups[group] ??= []).push(id);
    parts.push({ id, label, strategy, massG, powerRole,
      basis: strategy === 'buy' ? 'unselected module, assumed mass' : 'proposed geometry, assumed mass' });
    instances.push({ id, part: id, ...(parent && { parent }) });
  }
  add('housing','shell','Split nylon housing',null,138,'make');
  add('housing','grip','Grip overmould','shell',37,'make');
  add('housing','screws','Housing fastener set','shell',18);
  add('power','dock','Slide rails and contact block','shell',33,'make');
  add('power','pack','Removable pack with protection','dock',425,'buy','source');
  add('controls','trigger','Variable trigger and reverse switch','shell',28);
  add('controls','drive','Brushless controller','shell',59,'buy','load');
  add('drive','motor','Brushless motor and fan','shell',244);
  instances.at(-1).drivenBy = 'drive';
  add('drive','gears','Two-speed planetary gearbox','motor',212);
  add('drive','clutch','Torque limiter','gears',69);
  add('drive','bearing','Spindle bearing set','gears',26);
  add('tool','chuck','Keyless chuck','clutch',186);
  add('tool','bit','10 mm wood bit','chuck',34);
  const power = { basis:'Assumed equivalent DC input at full charge',
    source:{id:'pack',openV:21,internalOhm:.075,maxA:24},
    branches:[{id:'drive',loopOhm:.025,minV:12,maxV:22,maxA:22}] };
  return { product:{id:'D18',version:1,units:'mm',parts,instances,power},groups,
    hardware:['washer','socket-bolt'],review:['Pack retention and protection','Runout and bearing loads',
      'Reaction torque and grip','Clutch calibration','Physical tests and independent safety review required'] };
}
function task(parts, first, second, failure, check) {
  return {parts:parts.split(' '),sequence:[first,second],failure,check};
}
export const knowledge = {
  assembly:task('shell motor gears bearing clutch chuck bit','Establish spindle datum','Stack motor to chuck','Binding or runout','Check concentricity and bearing seats'),
  materials:task('shell grip motor','Map warm and contact zones','Select compatible substrates','Grip delamination','Test adhesion after heat cycles'),
  tooling:task('shell grip screws dock','Choose split and pull direction','Check bosses and rail access','Trapped slide feature','Inspect draft and available tool access'),
  service:task('pack dock shell screws drive','Define pack removal path','Map fastener access','Pinched leads','Review clearance through disassembly'),
  power:task('pack dock drive trigger motor','Bound pack sag','Compare controller and motor curves','Current limit reached','Verify protection and measured load curves'),
  sourcing:task('motor gears clutch chuck bearing','Match shaft and flange','Check interface drawings','Mismatched spindle','Request supplier fit and torque evidence'),
  validation:task('pack motor clutch bit grip','Compare reference loads','Identify unresolved hazards','Unexpected reaction torque','Require independent guarded testing and safety review'),
};
