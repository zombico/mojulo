// Bind roles to real features of the district. A brief travels with its photos
// so the office never has to reconstruct the street layout.
export function fieldErrors(list, where) {
  if (!Array.isArray(list) || list.length > 8) return [where + ' expects up to eight briefs'];
  const errors = [];
  for (const [i,b] of list.entries()) {
    const path = where + '[' + i + ']';
    if (!b || typeof b !== 'object' || !['Construction','Transit','Property'].includes(b.target)) {
      errors.push(path + '.target must be Construction, Transit or Property');
      continue;
    }
    for (const [key,value] of Object.entries(b)) {
      if (key === 'target') continue;
      if (['title','role','goal'].includes(key) && typeof value === 'string' && value.trim() && value.length <= 100) continue;
      if (key === 'views' && [1,2].includes(value)) continue;
      if (key === 'pay' && Number.isInteger(value) && value >= 0 && value <= 9999) continue;
      if (key === 'index' && Number.isInteger(value) && value >= 0) continue;
      errors.push(path + '.' + key + ' is not a valid field assignment setting');
    }
  }
  return errors;
}

export function fieldBriefs(mechanics, sites, recipes) {
  const office = mechanics.find(m => m.kind === 'shift' && m.mode === 'desk' && m.yard !== 'house' && m.id === 'office-temp');
  if (!office?.depot) return null;
  const home = office.depot, briefs = [];
  for (const [i, site] of sites.entries()) {
    const [x,y,z] = site.at;
    briefs.push({ id:'inspect-' + site.id, role:'Building inspector', title:'Site ' + (i+1) + ' · progress review',
      goal:'Photograph the upper frame from two sides at least 35° apart', at:[x,y,z], key: site.key,
      span: Math.max(site.width,site.depth), half:[site.width/2,site.depth/2], floor:site.floor,
      category:'Construction', action:'Approve stage', views:2, pay:120 });
  }
  const route = mechanics.find(m => m.service === 'bus');
  if (route?.stops.length) {
    const stop = route.stops.find(q => q.customer) ?? route.stops[0];
    const [x,y,z] = stop.at, [nx,ny] = stop.N ?? [0,1];
    briefs.push({ id:'transit', role:'Local journalist', title:'On the morning route',
      goal:'Photograph the blue stop sign for the transit column', at:[x-ny*1.4,y+nx*1.4,z+2.45],
      span:2.6, category:'Transit', action:'Publish story', views:1, pay:55 });
  }
  const shop = mechanics.find(m => m.service === 'courier')?.stops[0];
  if (shop) {
    const [x,y,z] = shop.at, [nx,ny] = shop.N ?? [0,1];
    briefs.push({ id:'listing', role:'Property agent', title:'Retail frontage · ' + (shop.place ?? 'shop'),
      goal:'Photograph the storefront from across the street', at:[x-nx*2,y-ny*2,z+1.8], span:7,
      category:'Property', action:'File listing', views:1, pay:65 });
  }
  if (!recipes) return briefs.length ? { home, briefs } : null;
  // A custom list selects from resolved district targets. Never manufacture
  // a waypoint at the origin when a procedural district lacks that subject.
  const selected = [];
  for (const [i, recipe] of recipes.entries()) {
    const subject = briefs.filter(b => b.category === recipe.target)[recipe.index ?? 0];
    if (!subject) continue;
    const { target, index, ...overrides } = recipe;
    const b = { ...subject, ...overrides, id:'brief-' + i };
    if (recipe.views && !recipe.goal) b.goal = recipe.views === 2 ?
      'Photograph the subject from two sides at least 35° apart' : 'Take one clear photograph of the subject';
    selected.push(b);
  }
  return selected.length ? { home, briefs:selected } : null;
}

// Both pages use the same acceptance rules. Angles are radians around the
// subject, independent of the direction the photographer is looking.
export function assessPhoto(brief, shot, previous) {
  if (!shot || shot.id !== brief.id) return 'Choose a photo of this assignment';
  if (shot.range < brief.span*.65) return 'Step back to include more of the subject';
  if (shot.range > brief.span*6) return 'Move closer to the subject';
  if (!shot.centered) return 'Centre the subject inside the viewfinder';
  if (!shot.clear) return 'View blocked · try another angle';
  if (previous.some(p => Math.cos(p.angle-shot.angle) > Math.cos(35*Math.PI/180))) return 'Walk around to another side · 35° apart';
  return '';
}

// In-memory only. One active brief, at most two JPEGs per report. The game shell
// survives the level iframe being replaced, including on file and blob URLs.
export function fieldSession() {
  let data = { active:null, photos:[], filed:[], stages:{} }, ready = window.parent === window, linked = false;
  function load(e) {
    if (e.source !== window.parent || e.data?.moj !== 'field:album' || ready) return;
    linked = true;
    if (e.data.album) data = e.data.album;
    ready = true;
    window.removeEventListener('message', load);
  }
  if (!ready) {
    window.addEventListener('message', load);
    // A standalone preview may be embedded without the game shell.
    let attempts = 0;
    const read = () => {
      if (ready) return;
      if (++attempts > 8) { ready = true; window.removeEventListener('message', load); return; }
      window.parent.postMessage({ moj:'field:read' }, '*');
      setTimeout(read, 800);
    };
    read();
  }
  return {
    get data() { return data; }, get ready() { return ready; },
    save() { if (linked) window.parent.postMessage({ moj:'field:save', album:data }, '*'); },
  };
}
