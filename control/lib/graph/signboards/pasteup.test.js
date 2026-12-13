import {expect,it} from 'vitest';
import {pasteupSheets,pasteupSvg} from './pasteup.js';

it('makes repeatable and separately editable sheets with optional wear',()=>{
  const design={text:'LIVE',graphic:'burst',seed:34,columns:3};
  const clean={...design,wear:0};
  const svg=pasteupSvg(design);
  expect(svg.match(/<g data-design/g)).toHaveLength(3);
  expect(svg).toBe(pasteupSvg(design));
  expect(svg).not.toBe(pasteupSvg({...design,seed:35}));
  expect(pasteupSvg(clean)).toBe(pasteupSvg({...clean,seed:35}));
  const {sheets}=pasteupSheets(clean);
  for(let i=1;i<3;i++) expect(sheets[i].faces[0].depth).toBeGreaterThan(Math.max(...sheets[i-1].faces.map(f=>f.depth)));
});
