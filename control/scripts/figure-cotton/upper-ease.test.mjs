import test from 'node:test';
import assert from 'node:assert/strict';
import {fitOutfit} from '../../lib/graph/outfit/fit.js';
import {upperRoute,upperTarget,fitUpper} from '../../lib/graph/outfit/upper-ease.js';

test('separate authored clothing systems keep their own joins',()=>{
  for(const style of ['suit','sundress','tracksuit','streetwear','athleisure','studio']) {
    assert.notEqual(upperRoute(fitOutfit(style).language),'candidate',style);
  }
  for(const style of ['casual','office','blouse','yoga']) {
    assert.equal(upperRoute(fitOutfit(style).language),'candidate',style);
  }
});

test('upper grade increases with the fit dial and accounts for the fabric family',()=>{
  for(const key of ['bust','waist','arm']) {
    const body=key==='arm'?35:95;
    const range=['slim','regular','relaxed'].map(fit=>{
      const p=fitOutfit('casual',fit);
      return upperTarget(p.language.top,p.value,key,body);
    });
    assert.ok(range[0]<range[1] && range[1]<range[2]);
    assert.ok(upperTarget({family:'woven'},.5,key,body)>range[1]);
    assert.ok(upperTarget({family:'knit',fit:'skin'},.5,key,body)<range[1]);
  }
});

test('absent measurements and partial joins leave the original mesh intact',()=>{
  const mesh={sleeveJoins:[{trunk:'top_body',side:'R'}]};
  const profile=fitOutfit('casual');
  assert.equal(fitUpper(mesh,mesh,{},profile,null),mesh);
  assert.equal(fitUpper(mesh,mesh,{},profile,{}),mesh);
  assert.equal(fitUpper(mesh,mesh,{},fitOutfit('suit'),{}),mesh);
});
