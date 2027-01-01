import { it, expect } from 'vitest';
import { exportDuel } from './export.mjs';

const ample = () => ({rss:40,available:4096});
it('checks the process budget and host headroom before loading any graphics code', async () => {
  for(const options of [{measure:ample,budget:110},{measure:()=>({rss:38,available:320})}]){
    const page=await exportDuel(null,options);
    expect(page.status).toBe('deferred');
    expect(page.decision.fits).toBe(false);
    expect(page).not.toHaveProperty('html');
  }
});
it('rejects unsupported practice speeds before compiling',async()=>{
  await expect(exportDuel(null,{measure:ample,pace:0})).rejects.toThrow('practice');
});
