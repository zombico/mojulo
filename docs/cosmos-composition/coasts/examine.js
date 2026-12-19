// Browser-side checks. No access to the original implementation or project source.
// The Node examiner supplies only recorded inputs and responses.
async ({ cases, roomX }) => {
  const api = window.coast;
  const fail = (message) => {
    throw new Error(message);
  };
  const check = (p, msg) => {
    if (!p) fail(msg);
  };
  const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const near = (a, b) => Number.isFinite(a) && Math.abs(a - b) < 1e-8;
  api.pause(true);
  const initial = clone(api.state());
  const results = {};
  for (const { name, actions, expected } of cases) {
    const s = api.fresh();
    actions.forEach((a, k) => {
      if (Array.isArray(a)) s.tick(...a);
      else s.step(a);
      const [wet, marks] = expected[k];
      check(near(s.wet, wet), name + ' wetness at ' + k);
      check(marks.length === s.marks.length, name + ' mark count at ' + k);
      marks.forEach(([value, transfer, left], j) => {
        const m = s.marks[j];
        check(
          near(m.strength, value) && m.transfer === transfer && near(m.left, left),
          name + ' mark ' + j + ' at ' + k + ' ' + JSON.stringify(m),
        );
      });
    });
    results[name] = actions.length;
  }
  const s = api.fresh();
  s.tick(0.5, 'downpour');
  check(near(s.wet, 0.48), 'downpour flux');
  const floor = { soft: 1, clay: 1, water: false, covered: true };
  s.step(floor);
  check(s.marks.length === 0, 'shelter rejects direct rainfall');
  s.step({ ...floor, water: true, covered: false });
  s.step({ ...floor, soft: 0 });
  check(
    s.marks.length === 1 && s.marks[0].transfer && near(s.marks[0].strength, 0.7),
    'wet boot crosses threshold',
  );
  s.tick(9.1, 'clear');
  check(!s.marks.length, 'tracked moisture expires');
  const before = api.state();
  api.tune({ softness: 0.33, weather: 'downpour' });
  const modified = api.state();
  check(modified.softness === 0.33 && modified.weather === 'downpour', 'scoped tuning');
  for (const key of ['x', 'z', 'time', 'yaw', 'pitch', 'seed', 'marks', 'wet'])
    check(equal(before[key], modified[key]), 'unrelated change ' + key);
  api.undo();
  check(
    api.state().softness === before.softness && api.state().weather === before.weather,
    'tuning undo',
  );
  // Route in metres. A different doorway coordinate is supplied per creation.
  api.view('threshold');
  const door = clone(api.state());
  Object.assign(door, { x: roomX, z: -0.8, yaw: 0, marks: [], wet: 0.95, T: 0, weather: 'downpour' });
  api.load(door);
  api.advance(102, 'KeyW');
  const inside = clone(api.state());
  check(inside.z < -2.95, 'failed to enter shelter ' + inside.z);
  api.advance(102, 'KeyS');
  const outside = api.state();
  check(near(outside.z, door.z), 'doorway return ' + outside.z);
  api.load({ ...door, x: roomX, z: -3.2, T: 0, marks: [] });
  api.advance(23, 'KeyW');
  check(api.state().marks.length === 0, 'dry shelter generated a mark');
  api.load({ ...door, x: roomX, z: -3.2, T: 1, marks: [] });
  api.advance(23, 'KeyW');
  check(
    api.state().marks.some((m) => m.transfer),
    'no carried mark on the floor',
  );
  // A fixed walk on dry-footed, wetted sand. Turn parameter changes into an observable edit.
  const start = { ...door, x: -1.3, z: 7, T: 0, marks: [], wet: 0.95 };
  function walk(softness) {
    api.load(clone(start));
    api.tune({ softness });
    api.advance(90, 'KeyW');
    return clone(api.state());
  }
  const hard = walk(0),
    soft = walk(0.9);
  check(hard.marks.length === 0 && soft.marks.length >= 3, 'softness did not propagate');
  check(equal(walk(0.9), soft), 'accepted fixed-tick replay differs');
  const marks = soft.marks;
  for (let j = 1; j < marks.length; j++) {
    check(near(marks[j - 1].z - marks[j].z, 0.57), 'stride drift');
    check(near(Math.abs(marks[j - 1].x - marks[j].x), 0.21), 'left/right alternation');
  }
  api.load(clone(soft));
  check(equal(api.state(), soft), 'JSON round trip');
  // Continuous walk from open water onto the local stone causeway.
  const isA = initial.seed === 73613;
  const beach = {
    ...door,
    x: isA ? -5.6 : -5,
    z: isA ? -2.14 : -0.59,
    yaw: Math.PI / 2,
    weather: 'clear',
    wet: 0,
    marks: [],
    T: 0,
  };
  function crossings(softness) {
    api.load({ ...beach, softness });
    api.advance(isA ? 132 : 160, 'KeyW');
    const m = api.state().marks.filter((m) => m.x > (isA ? -2.48 : -2.69) && m.x < -0.1);
    check(
      m.length >= 2 && m.every((mark) => mark.transfer),
      'water to stone failed ' + JSON.stringify(m),
    );
    check(m[0].strength > m.at(-1).strength, 'carried water must fade');
    return m.map((mark) => mark.strength);
  }
  const crossing = crossings(0);
  check(equal(crossing, crossings(1)), 'stone responds to sand tuning');
  api.load(clone(initial));
  return {
    crossing,
    reference: results,
    downpourAndShelter: true,
    tuningUndo: true,
    walkAndReload: true,
    route: [door.z, inside.z, outside.z],
    hardMarks: hard.marks.length,
    softMarks: marks.length,
    save: soft,
  };
}
