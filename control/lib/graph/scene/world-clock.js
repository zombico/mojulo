import {createWorld,fits} from './participant-world.js';
import {apronRuntime} from '../rupa/apron.js';
import {mountMemoryRuntime,mountStride} from '../rupa/material-memory.js';
import {sceneryActors} from '../rupa/actors.js';

// Export-time dimensions are retained. Meshes, optical presets and instance
// addresses never enter the running world.
export function worldDefinition(scene){
  const {participants,participantWorld:w}=structuredClone({
    participants:scene.participants,participantWorld:scene.participantWorld
  });
  delete w.floor;
  delete w.gate.rows;
  if(w.apron){
    for(const p of w.apron.panels)delete p.rows;
    for(const l of w.apron.liquids)delete l.look;
  }
  return {participantWorld:w,participants:participants.map(({id,role,at,heading,support})=>({id,role,at,heading,support}))};
}

// A revision is a detached observation, not a checkpoint. The live solver keeps
// its stride, wet soles and flux history throughout attach and detach.
export function tickClock(world,onTick){
  let tick=0,fraction=0;
  function read(audit=false){
    const water=world.water;
    const r={tick,time:world.time,pilot:world.pilot,gate:world.gate,panels:world.panels,
      people:world.people,marks:world.marks};
    if(water){
      r.report=water.report();
      r.depth=water.state.field.fluid.d;
      if(water.state.held)r.held=water.state.held;
      if(audit)r.field=water.state.field;
    }
    return structuredClone(r);
  }
  function advance(count,input){
    if(!Number.isSafeInteger(count)||count<0)throw Error('Expected a nonnegative tick count');
    let changed=false;
    for(let i=0;i<count;i++){
      const {x=0,y=0,switchPilot,toggleGate,addDepth,drainTray}=input?.(tick)??{};
      if(drainTray!==undefined){
        if(drainTray!==true||!world.water||addDepth!==undefined)throw Error('Invalid tray drain');
        world.water.drainAll();
      }
      if(addDepth!==undefined&&!world.water?.fill(addDepth))throw Error('Invalid tray addition');
      if(switchPilot)world.switch();
      if(toggleGate)world.toggle();
      changed=world.step(1/60,x,y)||changed;
      tick++;
      if(onTick)onTick(read(true));
    }
    return changed;
  }
  function elapsed(seconds,input){
    if(!Number.isFinite(seconds)||seconds<0)throw Error('Invalid elapsed time');
    const total=fraction+seconds*60,whole=Math.floor(total+1e-9);
    fraction=total-whole;
    return advance(whole,input);
  }
  function restart(options,extra=0){
    world.restart(options);
    if(extra)world.water.fill(extra);
    tick=0;fraction=0;
  }
  return {read,advance,elapsed,restart,get tick(){return tick;},
    toggle:world.toggle,switch:world.switch};
}

export function runWorld(scene,onTick){
  return tickClock(createWorld(worldDefinition(scene),mountMemoryRuntime,mountStride,sceneryActors,fits,apronRuntime),onTick);
}
