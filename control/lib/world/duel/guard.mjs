// This pure function is also emitted into the offline controller.
// Keep its dependencies explicit so Node and the browser adjudicate one rule.
export function ironGuard(start, engine, recipe) {
  const game = start(recipe);
  const {hero, foe} = game.world.byId;
  const duration = 96;
  hero.rule.topple=false;  // A missed read should allow recovery on the next cut.
  let remaining = 0, evades = 0, blocked = 0, boundary = 'guard';
  // Use the ordinary frontal block. A strike from behind can still land.
  foe.rule.guard = {parry:0, stun:0, push:0};
  foe.guarding = true;
  function read() {
    return {...game.read(), phase:boundary, remaining, duration, evades, blocked};
  }
  function step(input={}) {
    if (hero.body.hp<=0 || foe.body.hp<=0) return game.step(input);
    foe.guarding = remaining===0;
    const hp = hero.body.hp;
    const outcome = game.step(input);
    blocked = foe.blocks || 0;
    if (outcome !== 'open') {
      boundary=outcome;
      return outcome;
    }
    if (remaining>0) remaining=foe.staggerT==null?0:Math.max(1,Math.ceil((1-foe.staggerT)*duration));
    // Ask the same contact query with ONLY the roll's immunity removed.
    // This respects facing, range, the contact arc and already-spent strikes.
    if (!remaining && hero.dodgeT!=null && hero.invincible && hero.body.hp===hp &&
        foe.swingT!=null && foe.staggerT==null &&
        engine.meleeContacts(foe,[{...hero,invincible:false}]).some(c=>c.kind==='hit')) {
      evades++;
      remaining=duration;
      foe.guarding=false;
      foe.swingT=null;
      engine.armReaction(foe,'stagger',true);
      foe.reactDur=duration/60;
    }
    foe.guarding=remaining===0;
    boundary=remaining>0?'open':foe.swingT!=null&&foe.swingT<foe.strikeParams?.from?'windup':'guard';
    return outcome;
  }
  return {world:game.world,step,read,restart:()=>ironGuard(start,engine,recipe)};
}
