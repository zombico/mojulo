export const help = 'node pcb.mjs run escape REV < storm.json | {"people":{"Mara":"quay"},"refuges":["well","smokehouse"],"forecast":[0,2,4,7,10]}. Use point IDs from show. Bell indices begin at 0. Nonempty forecast in metres, -10 to 100, at most 64 distinct levels. itinerary[t] is the point at bell t. paths[t] is the zero-based path taken then, null for a wait. departure is the latest possible first move, arrival begins the final stay at a refuge.';
export function run({site, revision, input, observe}) {
  const {people, refuges, forecast} = input ?? {};
  const ids = site.points.map(p => p.id);
  if (!people || typeof people !== 'object' || Array.isArray(people) ||
      Object.entries(people).some(([name,id]) => !name.trim() || !ids.includes(id)))
    throw Error('people must map nonempty names to point IDs');
  if (!Array.isArray(refuges) || refuges.some(id => !ids.includes(id)))
    throw Error('refuges must be an array of point IDs');
  if (!Array.isArray(forecast) || !forecast.length ||
      forecast.some(x => !Number.isFinite(x) || x < -10 || x > 100) ||
      new Set(forecast).size > 64)
    throw Error('forecast needs one or more levels from -10 to 100, at most 64 distinct');
  const levels = new Map();
  const bells = forecast.map(x => {
    if (!levels.has(x)) levels.set(x, observe(x));
    return levels.get(x);
  });
  const last = bells.length - 1;
  // A suffix ends at a dry refuge. Each link preserves dryness at both bells.
  // Break ties by fewer walks, then earlier final arrival.
  const policy = [];
  policy[last] = new Map(refuges.filter(id => bells[last].dry[id])
    .map(id => [id, {moves:0, arrival:last}]));
  for (let t = last - 1; t >= 0; --t) {
    const row = policy[t] = new Map();
    function offer(from, to, path) {
      const next = policy[t+1].get(to);
      if (!next || !bells[t].dry[from]) return;
      const moves = next.moves + Number(path !== null);
      const arrival = moves ? next.arrival : t;
      const old = row.get(from);
      if (!old || moves < old.moves || (moves === old.moves && arrival < old.arrival))
        row.set(from, {to, path, moves, arrival});
    }
    for (const id of ids) offer(id,id,null);
    site.paths.forEach(([a,b],i) => {
      if (bells[t].open[i]) { offer(a,b,i); offer(b,a,i); }
    });
  }
  const results = Object.entries(people).map(([name,start]) => {
    const firstWet = bells.findIndex(b => !b.dry[start]);
    const base = {name,start,firstWet:firstWet < 0 ? null : firstWet};
    if (firstWet < 0) return {...base,status:'stay',departure:null,
      itinerary:forecast.map(() => start),paths:Array(last).fill(null)};
    // A dry prefix is required even if the water later recedes.
    let departure = firstWet-1;
    while (departure >= 0 && !policy[departure].has(start)) --departure;
    if (departure < 0) return {...base,status:'no escape',departure:null};
    const itinerary = Array(departure+1).fill(start);
    const paths = Array(departure).fill(null);
    let point = start;
    for (let t=departure; t<last; ++t) {
      const step = policy[t].get(point);
      paths.push(step.path);
      point = step.to;
      itinerary.push(point);
    }
    return {...base,status:'leave',departure,arrival:policy[departure].get(start).arrival,
      refuge:point,itinerary,paths};
  });
  return {revision,forecast,refuges,results};
}
