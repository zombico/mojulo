// Standalone page functions. A staged advance borrows the drive visuals without
// changing a route's arrival, the actor's energy or the next simulation tick.
export function stagedFrame(e, cinematic) {
  if (!cinematic || !e.rule?.mind?.ally || e.rule.type !== 'frame' || !e.moving || (!e.route && !e.glide)) return e;
  const h = e.transform.heading, fast = (e.route?.speed || 0) > 15;
  return { ...e, locomotion: 'boost', boosting: true, thrust: fast ? .96 : .67,
    driveBurn: { x: Math.cos(h), y: Math.sin(h), z: 0, rate: fast ? 340 : 260, quick: false, assault: false, ignition: 0 } };
}

export function mountRearView(buttonEl, world, padNow, controls, bindings, devices, paused) {
  // Momentary rear view. Never latch a transient shot rule or a disconnected pad.
  let key=false,button=false,blocked=false;
  function rear(on){
    const c=world.camera;
    const rule=c.heldRule||c.rule;
    rule.reverse=!!on;
    buttonEl.classList.toggle('on',!!on);
  }
  function release(){ key=button=false;blocked=true;rear(false); }
  buttonEl.textContent='hold to look back';
  buttonEl.onpointerdown=ev=>{buttonEl.setPointerCapture(ev.pointerId);button=true;};
  buttonEl.onlostpointercapture=buttonEl.onpointerup=buttonEl.onpointercancel=()=>{button=false;};
  window.addEventListener('blur',release);
  window.addEventListener('keydown',ev=>{
    if(!world.cinematic&&!ev.repeat&&controls.is(bindings(),'reverseView','keyboard',ev.code))key=true;
  });
  window.addEventListener('keyup',ev=>{if(controls.is(bindings(),'reverseView','keyboard',ev.code))key=false;});
  requestAnimationFrame(function pollRear(){
    requestAnimationFrame(pollRear);
    if(world.cinematic||document.hidden||paused()){release();return;}
    const g=padNow();
    const down=!!g&&controls.held(bindings(),'reverseView','gamepad',controls.gamepadRead(g,devices));
    if(!down)blocked=false;
    rear(key||button||(down&&!blocked));
  });
}
