function craft(t,fx,glyph,k,read) {
  const candidates = [];
  for (let j = 0; j < 8; j++) {
    let match = true;
    for (const [mask,byte] of glyph) {
      let p = t & mask;
      p ^= p >> 2;
      p ^= p >> 1;
      if ((p & 1) !== ((byte >> j) & 1)) {
        match = false;
        break;
      }
    }
    if (match) candidates.push(j);
  }
  let i = 0;
  while (i < k && i + 1 < candidates.length) {
    if (read(candidates[i]) === t) break;
    i++;
  }
  const at = candidates[i];
  if (fx === "cool") return {
    at,
    label: "Vent the frost manifold",
    parts: [
      ["fin","249AD6",0,0.1,0.24,1.4,1.22,0.2,0],
      ["fin","A4F6FF",0,-0.1,0.46,1.4,1.22,0.2,180]
    ]
  };
  if (fx === "charge") return {
    at,
    label: "Prime the arc coil",
    parts: [
      ["halo","FFB928",0,0,0.24,1.48,1.48,0.18,0],
      ["diamond","FFF398",0,0,0.43,0.62,1.1,0.28,-12]
    ]
  };
  return {
    at,
    label: "Clamp the flywheel brake",
    parts: [
      ["disk","D92E38",0,0,0.25,1.44,1.44,0.28,0],
      ["box","FFF1D2",0,0,0.48,1.06,0.26,0.16,0]
    ]
  };
}
