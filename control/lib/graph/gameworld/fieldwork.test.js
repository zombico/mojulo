import { it, expect } from 'vitest';
import { assessPhoto, fieldBriefs } from './fieldwork.js';

it('binds the inspection to the actual shell and checks sight, framing, range and angular separation', () => {
  const desk = { kind:'shift', mode:'desk', id:'office-temp', depot:[1,2,3] };
  const site = { id:'A', key:'service-haul-1', width:12, depth:10, at:[20,30,15], floor:3 };
  const { briefs:[b] } = fieldBriefs([desk],[site]);
  expect(fieldBriefs([], [site])).toBeNull();
  expect(b.key).toBe(site.key);
  const shot = { id:b.id, range:20, angle:3.1, clear:true, centered:true };
  expect(assessPhoto(b,shot,[])).toBe('');
  for (const bad of [{id:'B'},{clear:false},{centered:false},{range:500},{range:1}])
    expect(assessPhoto(b,{...shot,...bad},[])).toBeTruthy();
  expect(assessPhoto(b,shot,[{angle:-3.1}])).toContain('35');
  expect(assessPhoto(b,shot,[{angle:1}])).toBe('');
});

it('composes role, target, view count and pay and omits an absent subject',async () => {
  const { readPhoneUi } = await import('./phone-ui.js');
  const fieldwork = [{target:'Property', role:'Scout', title:'New location', views:2, pay:70},{target:'Construction'}];
  expect(readPhoneUi({ roles:true, fieldwork })).toEqual([]);
  expect(readPhoneUi({ roles:true, fieldwork:[{target:'Transit', views:0}] })).not.toEqual([]);
  const jobs = [{kind:'shift',mode:'desk',id:'office-temp',depot:[0,0,0]}, {service:'courier',stops:[{at:[3,4,0],N:[0,1]}]}];
  const { briefs } = fieldBriefs(jobs,[],fieldwork);
  expect(briefs).toHaveLength(1);
  expect(briefs[0]).toMatchObject({ role:'Scout', views:2, pay:70, category:'Property' });
});
