import {expect,it} from 'vitest';
import {joinedSurface} from './surface.js';
import {joinedPage,joinedData} from './joined.js';
import {heroRecord} from '../../../mcp/tools/layered.js';

it('persists the skin choice and leaves the groom on the realistic hero',()=>{
  const face={seed:553,age:54,ethnicity:'western',scalp:'short'};
  const hero=heroRecord({cast:'male',form:'realistic',face,sandSurface:{plate:'erik',grain:false}});
  expect(hero.sandSurface).toEqual({version:1,plate:'erik',grain:false,quality:'portrait'});
  expect(hero.face.scalp).toBe('short');
  expect(heroRecord({cast:'male',form:'realistic'}).sandSurface).toBeUndefined();
});

it('refuses unsupported plate and groom overrides',()=>{
  for(const plate of ['../../plate','local-'+'a'.repeat(64),'missing'])
    expect(()=>joinedSurface({plate})).toThrow();
  expect(()=>joinedSurface({plate:'erik',hair:'crop'})).toThrow(/hero face/);
  expect(()=>heroRecord({cast:'male',head:'anime',sandSurface:{plate:'erik'}})).toThrow(/realistic/);
});

it('requires an outfit before compiling a body',async()=>{
  await expect(joinedData({hero:{outfit:'none'}})).rejects.toThrow(/outfit/);
});

it('escapes embedded values and keeps the standalone player offline',()=>{
  const page=joinedPage({name:'</script><script>break()'});
  expect(page).not.toContain('</script><script>');
  expect(page).not.toContain('/*PAYLOAD*/');
  expect(page).not.toContain('https://');
});

it('keeps registered and custom fitted portraits available to the standalone Sand export',()=>{
  const plate='local-'+'a'.repeat(64);
  const hero=heroRecord({cast:'female',form:'realistic',head:'landmark',sandSurface:{plate,seed:0,hair:'bob'}});
  expect(hero.sandSurface).toMatchObject({version:1,plate,seed:0,hair:'bob'});
  expect(()=>joinedSurface(hero.sandSurface)).toThrow(/built-in/);
});
