// Appearance is independent of performance and never contains executable markup.
export const isRegistered=x=>typeof x==='string' && /^local-[a-f0-9]{64}$/.test(x);
export const plates = ['ama','erik','ren','leela','nora','rafi'];
export const grooms = ['coils','bob','long','crop'];
const keys = ['version','plate','seed','age','hair','tint','grain','quality','hairPeak','hairRecession'];
export function surfaceRecipe(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw Error('sandSurface needs a registered plate');
  for (const k of Object.keys(input)) if (!keys.includes(k)) throw Error('Unknown sandSurface field '+k);
  const {plate,version=1,seed,age,hair,tint,grain=true,quality='portrait',hairPeak,hairRecession}=input;
  if(version!==1 || (!plates.includes(plate)&&!isRegistered(plate))) throw Error('sandSurface.plate must be '+plates.join(', ')+' or a registered ID at version 1');
  for(const [k,v,min,max] of [['seed',seed,0,2147483647],['age',age,18,95],['hairPeak',hairPeak,0,24],['hairRecession',hairRecession,0,1]]) {
    if(v!==undefined && (!Number.isFinite(v)||v<min||v>max||(['seed','age'].includes(k)&&!Number.isInteger(v)))) throw Error('Invalid sandSurface.'+k);
  }
  if(hair!==undefined&&!grooms.includes(hair)) throw Error('Choose hair from '+grooms.join(', '));
  if(tint!==undefined && (typeof tint!=='string'||!/^#[0-9a-f]{6}$/i.test(tint))) throw Error('Use #rrggbb for sandSurface.tint');
  if(typeof grain!=='boolean'||!['preview','portrait'].includes(quality)) throw Error('Use boolean grain and preview or portrait quality');
  return {version,plate,...Object.fromEntries(keys.filter(k=>input[k]!==undefined).map(k=>[k,input[k]])),grain,quality};
}

// The joined viewer takes its anatomy and hair from the saved hero.
export function joinedSurface(input) {
  const surface = surfaceRecipe(input);
  if (!plates.includes(surface.plate)) throw Error('Choose a built-in Sand plate from ' + plates.join(', '));
  for (const key of Object.keys(surface)) {
    if (!['version','plate','quality','grain'].includes(key))
      throw Error('Set ' + key + ' on the hero face or palette, outside sandSurface');
  }
  return surface;
}
