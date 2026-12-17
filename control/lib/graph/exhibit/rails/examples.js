// Exact review scope. A changed model or a new alias needs its own binding.
export const examples = [
  {"card": "earth/atmosphere", "manifest": "atmosphere-view", "params": {"scenario": "sunset"}, "capabilities": ["single-scattering"]},
  {"card": "earth/lightning-storm", "manifest": "lightning-storm-view", "params": {"scenario": "cloud-to-ground"}, "capabilities": ["storm-channels"]},
  {"card": "science/classical", "manifest": "classical-view", "params": {"model": {"bodies": [{"id": "bob", "mass": 1, "radius": 0.05, "at": [0.866, 0, 0.5]}], "laws": [{"law": "gravity-uniform"}, {"law": "rod", "between": ["bob", [0, 0, 1]]}], "duration": 6}}, "capabilities": ["rod-period"]},
  {"card": "science/eht-shadow", "manifest": "black-hole-view", "params": {"scenario": "eht", "beta": 0.6}, "capabilities": ["legacy-disk"]},
  {"card": "science/plasma-globe", "manifest": "plasma-globe-view", "params": {"scenario": "neon-argon", "inclination": 32, "exposure": 1.9}, "capabilities": ["streamers"]},
  {"card": "science/relativistic", "manifest": "relativistic-view", "params": {"model": {"system": "light", "laws": [{"law": "schwarzschild", "mass": "10 M☉"}, {"law": "observer", "distance": "30 Rs", "inclination": "80°"}, {"law": "disk", "inner": "3 Rs", "outer": "12 Rs"}]}, "dress": {"sky": "stars", "hottest": 7600, "exposure": 1.45}}, "capabilities": ["null-rays"]},
  {"card": "space/galaxy", "manifest": "galaxy-view", "params": {"scenario": "oblique", "inclination": 60, "exposure": 1.5}, "capabilities": ["spiral-dust"]},
  {"card": "space/pulsar", "manifest": "pulsar-view", "params": {"scenario": "oblique"}, "capabilities": ["rotating-beam"]},
  {"card": "space/saturn", "manifest": "saturn-view", "params": {"planet": "saturn", "scenario": "classic"}, "capabilities": ["ring-occlusion"]},
  {"card": "space/star-birth", "manifest": "star-birth-view", "params": {"scenario": "protostar", "inclination": 80, "exposure": 1.7}, "capabilities": ["polar-jets"]}
];
