import {expect,test} from 'vitest';
import {bindReactions,flight,reactionField} from './reactions.js';

test('a routed event takes the source position at emission and the target at delivery',()=>{
 const nodes={a:{x:0,y:0,z:1},b:{x:20,y:0,z:1,v:0}};
 const rule={from:'a',on:'hit',to:'b',range:.75,effect:'move'};
 const bound=bindReactions(nodes,[rule],{move:(b,e,emit)=>{b.v+=e.value;emit('moved','b')}});
 const f=reactionField(nodes,bound,()=>{});
 f.emit('hit','a',5);
 nodes.a.x=12;nodes.b.x=.5;
 f.advance(0);
 expect(nodes.b.v).toBe(5);
 expect(f.history.map(e=>e.kind)).toEqual(['hit','moved']);
 f.emit('hit','a',9);f.advance(0);
 expect(nodes.b.v).toBe(5);
});

test('projectiles land at the floor and dissipate speed',()=>{
 const p={x:0,y:0,z:1.6,vx:1,vy:-1,vz:.56};
 let landed=false;
 for(let i=0;i<360&&!landed;i++)landed=flight(p,1/120,.1);
 expect(landed).toBe(true);
 expect(p.x).toBeGreaterThan(.5);
 expect(p.y).toBeCloseTo(-p.x);
 expect([p.z,p.vx,p.vy,p.vz]).toEqual([.1,0,0,0]);
});

test('invalid rates and intervals never enter the fixed step loop',()=>{
 expect(()=>reactionField({},[],()=>{},0)).toThrow(RangeError);
 const f=reactionField({},[],()=>{});
 expect(()=>f.advance(Infinity)).toThrow(RangeError);
 expect(()=>f.advance(-1)).toThrow(RangeError);
});
