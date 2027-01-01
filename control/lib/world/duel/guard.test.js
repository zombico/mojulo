import {it,expect} from 'vitest';
import {ironGuard} from './guard.mjs';
import {inheritMaple} from './inherit.mjs';

it('defers before reading a page under pressure and refuses unrelated input',()=>{
  const decision=inheritMaple(null,{budget:64,measure:()=>({rss:40,available:4096})});
  expect(decision.status).toBe('deferred');
  expect(decision.html).toBeUndefined();
  expect(()=>inheritMaple('<html></html>',{measure:()=>({rss:40,available:4096})})).toThrow('unmodified');
});

it('opens only on an evaded contact and does not move or damage the underlying target',()=>{
  for (const [rolling,immune,contact,damaged] of [
    [true,true,true,false],[false,true,true,false],[true,false,true,false],
    [true,true,false,false],[true,true,true,true]
  ]){
    const hero={body:{hp:21},rule:{},invincible:immune,dodgeT:rolling?.5:null};
    const foe={body:{hp:6},rule:{},swingT:.52,strikeParams:{from:.5}};
    const start=()=>({world:{byId:{hero,foe}},step:()=>{if(damaged)hero.body.hp-=10;return 'open'},read:()=>({})});
    const engine={
      meleeContacts:(attacker,[target])=>{
        expect(target.invincible).toBe(false);
        expect(target).not.toBe(hero);
        return contact?[{kind:'hit'}]:[];
      },
      armReaction:tg=>{tg.staggerT=0}
    };
    const game=ironGuard(start,engine,{});
    game.step();
    const earned=rolling&&immune&&contact&&!damaged;
    expect(game.read().evades).toBe(Number(earned));
    expect(foe.guarding).toBe(!earned);
    expect(hero.invincible).toBe(immune);
    expect(foe.body.hp).toBe(6);
    if (earned){
      foe.staggerT=.5;game.step();expect(game.read().remaining).toBe(48);
      foe.staggerT=null;game.step();expect(foe.guarding).toBe(true);
    }
  }
});
