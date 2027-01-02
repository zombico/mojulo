import {describe,it,expect} from 'vitest';
import {journeyGame} from './game.mjs';
import {settings} from './contract.mjs';
import {startSwordGame} from '../sword-game.js';
import {discernIntent} from '../../mcp/intention.js';
const make=(world={})=>journeyGame(settings({world}).world,'known',startSwordGame);
const find=['W40','A60','D60'];
describe('A journey is a recording in the controller',()=>{
  it('treats entering a shrine and walking past it differently',()=>{
    const walk=make(),ward=make();
    ward.apply(find);walk.apply(['W40']);
    for(const g of [walk,ward])g.apply(['W90','.40']);
    expect(ward.read().hp).toBe(22);
    expect(walk.read().hp).toBe(14);
    expect(walk.read().discovery).toBeNull();
  });
  it('replays an unfinished encounter, resumes through all named guards and crosses',()=>{
    const first=make(),next=make();
    first.apply([...find,'W90','F18']);
    next.restore(first.checkpoint());
    expect(next.read()).toEqual(first.read());
    for(const g of [first,next])g.apply(['F100','W80','F100','W80','F100','W140']);
    expect(next.events).toEqual(first.events);
    expect(next.read()).toMatchObject({mode:'won',cleared:['Reed','Fox','Wolf'],remaining:[]});
  });
  it('rejects foreign saves, invented inventory, noncanonical tapes and oversized requests',()=>{
    for(const save of [{identity:'foreign',inputs:[]},{identity:'known',inputs:[],discovery:'x'},
      {identity:'known',inputs:['W1','W2']},{identity:'known',inputs:['F10']},{identity:'known',inputs:['W99999']}])
      expect(()=>make().restore(save)).toThrow();
    for(const world of [{guards:['A','A']},{guards:[]},{title:'</script>'},{id:'../'},{spacing:30},{toughness:0}]){
      expect(()=>settings({world})).toThrow();
    }
  });
  it('keeps right and left separate and allows one guard and the edge reward',()=>{
    const g=make({side:'right',guards:['Fox'],power:'edge'});
    g.apply(find);expect(g.read().discovery).toBeNull();
    g.apply(['D60','A60','W90']);
    expect(g.read().duel.enemy).toBe(3);
    g.apply(['F150','W140']);expect(g.read().mode).toBe('won');
  });
  it('routes the commission without claiming illustrations or read-only requests',()=>{
    const brief='Make a third-person adventure about a travelling swordsman entering a mountain village after rain. Three bandits guard the bridge. Give me a reason to explore before crossing.';
    expect(discernIntent(brief).mode).toBe('journey');
    for(const text of ['Make a poster about a third-person swordsman at a bridge.',
      'Inspect only. '+brief, 'Make a third-person bridge crossing with no swordsman.'])
      expect(discernIntent(text).mode).not.toBe('journey');
  });
});
