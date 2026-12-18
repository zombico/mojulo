import { it, expect } from 'vitest';
import { balanceRibsAndHips, fitChestWall, softenLowerChest, fitObliques } from './chest-wall.js';

function fixture(span) {
  const stations = [1.05, .67].map((down,i) => ({
    id:'row'+i,
    points:{ R:[span*(i ? .61 : .79),0,1-down*span], L:[-span*(i ? .61 : .79),0,1-down*span],
      front:[.38*span,.96*span,1-down*span], fold:[.62*span,.275*span,1-down*span] }
  }));
  return { parts:{torso:{sockets:{L:{},R:{}}, stations}},rig:{joints:{shoulderR:{at:[span,0,1]}}},
    correctives:['LevelR','LevelL','OverheadR','OverheadL'].map(key=>({id:'shoulder'+key,d:{}})) };
}

it.each([.133,.159,.21])('supports each rib side independently at shoulder span %s', span => {
  const input = fixture(span), before = structuredClone(input);
  const out = fitChestWall(input);
  expect(input).toEqual(before);
  const p = out.parts.torso.stations[1].points;
  expect(p.R[0]).toBeGreaterThan(.73*span);
  expect(p.R[0]).toBe(-p.L[0]);
  expect(p.front).toEqual(input.parts.torso.stations[1].points.front);
  const [r,l,over] = out.correctives;
  expect(r.d['torso/row1.L']).toBeUndefined();
  expect(r.d['torso/row1.R'][0]).toBe(-l.d['torso/row1.L'][0]);
  const crease = r.d['torso/row1.fold'][1];
  expect(crease).toBeLessThan(0);
  expect(Math.abs(crease+over.d['torso/row1.fold'][1])).toBeLessThan(.4*Math.abs(crease));
});

it('rounds the lower turn symmetrically while keeping projection and attachment points', () => {
  const slots = Array.from({length:64}, (_,j) => j);
  const rows = Array.from({length:49}, (_,i) => {
    const y = i<18 ? .08 : Math.min(.13, .08+(i-17)*.0125);
    const points = slots.map(j => {
      const t = j*Math.PI/32;
      return [.13*Math.sin(t), y*Math.cos(t), i*.01];
    });
    return { points:{ ...points } };
  });
  const before = structuredClone(rows);
  const result = softenLowerChest(rows, slots, .16);
  expect(rows).toEqual(before);
  expect(result[17].points[5][1]).toBeGreaterThan(rows[17].points[5][1]);
  result.forEach(({points:p},i) => {
    for (const key of [0,16,32,48]) expect(p[key]).toEqual(rows[i].points[key]);
    for (let k=0;k<3;k++) expect(p[5][k]).toBeCloseTo(p[59][k]*(k===0 ? -1 : 1),6);
    if (i<=12 || i>=22) expect(p).toEqual(rows[i].points);
  });
});

it('grades oblique relief by mass and holds the lower attachment and breast fold', () => {
  const slots = Array.from({length:64}, (_,j) => j);
  const rows = Array.from({length:49}, (_,i) => ({points: Object.fromEntries(slots.map(j =>
    [j, [.12*Math.sin(j*Math.PI/32), .09*Math.cos(j*Math.PI/32), 1+i*.01]]))}));
  const lean = fitObliques(rows, slots, .16);
  const heavy = fitObliques(rows, slots, .16, 1);
  const depth = grid => grid[10].points[7][1];
  expect(depth(lean)).toBeGreaterThan(depth(heavy));
  lean.forEach((row,i) => {
    if (i<=3 || i>=18) expect(row).toEqual(rows[i]);
    expect(row.points[7][0]).toBeCloseTo(-row.points[57][0],6);
    expect(row.points[7][1]).toBeCloseTo(row.points[57][1],6);
  });
});

it('balances the lower ribs and pelvis without pulling apart the hip or waist rings', () => {
  const row = (x,z) => ({points:{R:[x,.015,z],L:[-x,.015,z]}});
  const hip = row(.17,.85), waist = row(.115,1.01), knee = row(.10,.45);
  const torso = Array.from({length:49}, (_,i) => row(.12,1.01+i*.007));
  torso[0] = waist;
  const recipe = {
    rig:{joints:{hipR:{at:[.1,0,.85]},navel:{at:[0,0,1.06]},kneeR:{at:[.06,0,.45]}}},
    parts:{torso:{stations:torso},pelvis:{stations:[hip,waist]},
      thighR:{stations:[hip,knee]},thighL:{stations:[hip,knee]}},
  };
  const before = structuredClone(recipe);
  const {parts:p,rig} = balanceRibsAndHips(recipe);
  expect(recipe).toEqual(before);
  expect(rig).toBe(recipe.rig);
  expect(p.torso.stations[15].points.R[0]).toBeCloseTo(.12*1.04,5);
  expect(p.pelvis.stations[0].points.R[0]).toBeCloseTo(.17*.97,4);
  expect(p.pelvis.stations[1]).toEqual(p.torso.stations[0]);
  for (const leg of [p.thighR,p.thighL]) {
    expect(leg.stations[0]).toEqual(p.pelvis.stations[0]);
    expect(leg.stations[1]).toEqual(knee);
  }
  expect(p.torso.stations.at(-1)).toEqual(torso.at(-1));
});
