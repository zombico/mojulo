import { describe, expect, it } from 'vitest';
import { composeSign, signboardFaces } from './compose.js';

describe('signboards', () => {
  it('turns the back copy toward its reader and keeps the mounting point fixed', () => {
    const board = { text:'Exit 8', both:true, yaw:90, at:[3,5,7], mount:'hanging', rise:1 };
    const faces = composeSign(board);
    const letters = faces.filter(f => f.fill === '#fff9ea');
    const front = letters.filter(f => f.normal[0] > .99);
    const rear = letters.filter(f => f.normal[0] < -.99);
    expect(front.length).toBeGreaterThan(3);
    expect(rear).toHaveLength(front.length);
    expect(front[0].corners[0][1] + rear[0].corners[0][1]).toBeCloseTo(10);
    expect(Math.max(...faces.flatMap(f=>f.corners.map(p=>p[2])))).toBe(9);
    expect(composeSign({...board,text:'EXIT 8'})).toEqual(faces);
  });
  it('composes ordered artwork and rejects malformed recipes', () => {
    const spec = { layers: [{kind:'ellipse',box:[0,0,1,1]}, {kind:'text',text:'A',box:[.2,.2,.6,.6]}] };
    const faces = composeSign(spec);
    expect(faces.at(-1).corners[0][1]).toBeLessThan(faces[7].corners[0][1]);
    expect(() => composeSign({text:'🚌'})).toThrow(/letters/);
    expect(() => composeSign({text:'EXIT',yaw:NaN})).toThrow(/yaw/);
    expect(() => composeSign({layers:[{kind:'rect',box:[0,0,1.2,1]}]})).toThrow(/box/);
    expect(() => signboardFaces([{...spec,id:'a'},{...spec,id:'a'}])).toThrow(/duplicate/);
    expect(signboardFaces(undefined)).toEqual([]);
  });
});

it('reuses earlier designs without inheriting placement or mutating the source', () => {
  const first = { id:'west', at:[9,0,0], yaw:90, text:'WEST', style:'warning' };
  const both = signboardFaces([first,{id:'east',use:'west',text:'EAST'}]);
  expect(both.filter(f=>f.group==='signboard:east')).toEqual(composeSign({id:'east',style:'warning',text:'EAST'}));
  expect(first.text).toBe('WEST');
  expect(() => signboardFaces([{use:'missing'}])).toThrow(/earlier/);
});
