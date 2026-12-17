// Source review is independent of register generation. Units describe the named
// output, including when it is internal to a shader rather than a measurement.
const worlds = 'lib/graph/science-worlds/';
const ray = worlds + 'relativistic/';
const stellar = worlds + 'stellar/';
const view = 'lib/graph/views/science/';
const port = (quantity, unit, frame, provenance, access) => ({ quantity, unit, frame, provenance, access });
const image = (quantity, frame) => port(quantity, 'relative RGB', frame, 'illustrative', 'display');
const shader = (name, plan, module) => [view + name + '-view.js#' + plan, stellar + 'page.js#stellarPage', stellar + module];
const light = [ray + 'black-hole-page.js#lightSettings', ray + 'black-hole-wgsl.js#trace'];
const camera = ['camera', 'field of view', 'resolution', 'exposure', 'time'];
const toggle = name => ({ quantity: name, unit: 'toggle', values: ['off','on'] });

export const capabilities = [
  {
    id:'null-rays', field:'Gravitational optics', principle:'Static observer in a Schwarzschild light world',
    selector:'model.system = light, with Schwarzschild and observer laws',
    change:{quantity:'observer-direction',unit:'unit vector',values:['central','off-axis']},
    fixed:['mass','observer distance in Rs','disk boundaries','sky orientation'],
    outputs:[port('ray-fate','category','observer','computed','probe'),
      port('escape-direction','unit vector','world Z up','computed','ray buffer'),
      port('frequency-ratio','dimensionless','disk to observer','computed','first disk hit')],
    compare:'Inspect the center and an off-axis ray. Only escaped rays supply a sky direction.',
    technique:'Cache the first crossing or escape per pixel. Reuse it for a grid and a star field.',
    limit:'No spin. The opaque disk stops the visible path. Unfinished rays are a separate outcome.',
    art:'Illustrative panorama sampled after escape. Keep the angular grid for calibration.',
    next:'Replace the procedural sky while preserving the ray map.',
    sources:[ray+'world.js#planRelativisticWorld',ray+'geodesic.js#traceRay',...light,ray+'sky-comparison.js#projection','scripts/webgpu-geocube/check-black-hole.mjs']
  },
  {
    id:'legacy-disk',field:'Gravitational optics',principle:'Approximate orbital speed controls the apparent disk shift',
    selector:'legacy black-hole-view, eht preset',change:{quantity:'speed-factor',unit:'dimensionless',values:[0.4,0.6]},
    fixed:[...camera,'disk boundaries'],outputs:[port('apparent-shift','dimensionless','legacy disk','illustrative','probe')],
    compare:'Compare opposite disk edges as the speed factor changes.',
    technique:'Use the shared ray map with the legacy beta branch.',
    limit:'This preset is an illustration. Its apparent shift is neither a measured EHT spectrum nor the solved light-world ratio.',
    art:'Decorative stars outside the disk.',next:'Compare the two shift prescriptions with matched disk radii and viewing angle.',
    sources:[view+'black-hole-view.js#planBlackHoleScene',...light]
  },
  {
    id:'spiral-dust',field:'Radiative transfer',principle:'A foreground dust layer attenuates light behind it',
    selector:'galaxy, oblique',change:toggle('dust-absorption'),fixed:[...camera,'arm pitch','density field'],
    outputs:[image('disk-intensity','galaxy Y up')],compare:'Keep the angle fixed. Look for lanes that darken against the central bulge.',
    technique:'Accumulate emissivity and transmittance through a spiral density field.',
    limit:'Prescribed rotation and density cannot predict gravitational evolution.',
    art:'Illustrative star clusters, separate from extinction.',next:'Expose transmittance before tone mapping for a quantitative comparison.',
    sources:shader('galaxy','planGalaxyScene','shaders.js#spiral')
  },
  {
    id:'polar-jets',field:'Stellar formation',principle:'Polar outflows and illuminated cavity walls occupy different regions',
    selector:'star-birth, protostar',change:toggle('polar-jets'),fixed:[...camera,'stage','cavity','disk'],
    outputs:[image('outflow-appearance','star Y up')],compare:'Hide the jets. Check which illuminated cavity walls remain.',
    technique:'Integrate cloud density and extinction, then resolve the narrow jet near the axis.',
    limit:'Separate stage presets do not integrate collapse over time.',
    art:'Illustrative cloud texture outside the jet mask.',next:'Add a time-dependent gas model before predicting evolution.',
    sources:shader('star-birth','planStarBirthScene','shaders.js#birth')
  },
  {
    id:'streamers',field:'Electrical discharge',principle:'Distinguish primary streamers from forks',
    selector:'plasma-globe, neon-argon',change:toggle('streamer-forks'),fixed:[...camera,'gas preset'],
    outputs:[image('streamer-pattern','globe Y up')],compare:'Count primary paths with and without the secondary forks.',
    technique:'Closest approach to animated segments with a glass reflection.',
    limit:'The color palette is illustrative. No spectral or current calibration.',
    art:'Decorative laboratory reflections.',next:'A physical spectrum needs emission data and a calibrated color transform.',
    sources:shader('plasma-globe','planPlasmaGlobeScene','shaders.js#globe')
  },
  {
    id:'ring-occlusion',field:'Planetary illumination',principle:'Occlusion between an oblate globe and its rings',
    selector:'saturn, single Saturn only, classic',change:toggle('rings'),fixed:[...camera,'sun vector','ring radii in equatorial radii'],
    outputs:[port('ring-opacity','dimensionless','Saturn equatorial radii','computed','internal shader'),
      image('ring-shadow','Saturn equatorial radii')],
    compare:'Toggle the rings at a fixed solar direction and inspect the cloud tops.',
    technique:'Intersect a plane and an ellipsoid and evaluate ring opacity along the solar ray.',
    limit:'Procedural ringlets. No local ground observer, other planets or gallery in this export.',
    art:'Illustrative cloud map without baked shadows.',next:'Pass a per-sample solar visibility field into the atmosphere.',
    sources:shader('saturn','planSaturnScene','sky.js#rings')
  },
  {
    id:'rotating-beam',field:'Rotating radiation',principle:'Magnetic alignment varies with rotation and viewing angle',
    selector:'pulsar, oblique',change:{quantity:'inclination',unit:'deg',values:[35,74]},
    fixed:['obliquity','spin','phase interval','exposure','beam width'],
    outputs:[port('alignment','dimensionless','spin axis Y','computed','WebGPU phase plot and get_exhibit'),image('pulse-appearance','spin axis Y')],
    compare:'Compare peakAlignment over a rotation using run_experiment_sweep with base.kind pulsar-view and param inclination.',
    technique:'Rotating direction, line-of-sight dot product and a stylized beam integral.',
    limit:'Display time and brightness have no physical calibration. Presets change multiple inputs.',
    art:'Decorative remnant background.',next:'Use a calibrated beam profile before comparing with observed flux.',
    sources:[...shader('pulsar','planPulsarScene','sky.js#pulsar'),stellar+'pulse.js#alignment',stellar+'pulse-samples.js#samplePulsar']
  },
  {
    id:'storm-channels',field:'Electrical discharge',principle:'Branch topology and cloud illumination',
    selector:'lightning-storm, cloud-to-ground',change:toggle('bolt-branches'),fixed:[...camera,'strike mode','primary channel'],
    outputs:[image('bolt-glow','storm Y up')],compare:'Remove branches from the same flash and follow the primary path to the ground.',
    technique:'Compute procedural vertices once and reuse them for camera rays and glow.',
    limit:'No electrical transport or radiometric calibration. Pixel brightness cannot yield amperes.',
    art:'Decorative terrain behind the strike.',next:'Supply measured current data or a validated discharge model.',
    sources:shader('lightning-storm','planLightningStormScene','sky.js#storm')
  },
  {
    id:'single-scattering',field:'Radiative transfer',principle:'Attenuation and single scattering along solar and camera paths',
    selector:'atmosphere, sunset',change:toggle('air'),fixed:[...camera,'sun direction','sun intensity','ground'],
    outputs:[port('optical-depth','dimensionless','scaled atmosphere radii','computed','internal shader'),
      image('sky-color','scaled atmosphere radii')],
    compare:'Remove the atmosphere while holding the sun fixed. Compare the limb with the interior.',
    technique:'Integrate scaled Rayleigh and Mie terms along viewing and solar paths.',
    limit:'No ring input. Scaled coefficients do not yield calibrated terrestrial radiance.',
    art:'Illustrative surface texture without baked haze.',next:'Share a solar ray, scale and visibility function with ring occlusion.',
    sources:['lib/graph/landscape/atmosphere-view.js#planAtmosphereScene',stellar+'page.js#stellarPage',stellar+'sky.js#air']
  },
  {
    id:'rod-period',field:'Classical mechanics',principle:'Uniform gravity with a rigid rod and a single bob',
    selector:'classical, gravity-uniform and rod, period observation added to the register example',
    change:{quantity:'bob-mass',unit:'kg',values:[1,4]},fixed:['rod length','release position','initial velocity','gravity','duration','sampling'],
    outputs:[port('period','s','bob horizontal position','computed','solver observation')],
    compare:'Estimate the period for each mass over the same run. Check for a difference at the reported precision.',
    technique:'Mean spacing between upward midline crossings of the same position component.',
    limit:'A short run can return no period. This comparison excludes drag and moving pivots.',
    art:'Decorative classroom background with a separate scale overlay.',next:'Use the classroom catalyst for a prediction and the notebook for a sweep.',
    sources:[worlds+'classical/solve.js#solveClassical',worlds+'classical/measure.js#period','lib/mcp/tools/classical-view.test.js']
  },
  {
    id:'electron-interference', field:'Wave interference', principle:'Coherent transmission through two apertures',
    selector:'quantum-view, plane with two slits, fixed packet and seed',
    change:{quantity:'slit-separation',unit:'nm',values:[3,3.75,4.5,5.25,6,6.75]},
    fixed:['2 eV electron packet','1 nm apertures','128 × 128 grid','13 fs duration','seed 17'],
    outputs:[port('fringe-spacing','dimensionless','sin θ','computed','get_exhibit observed.fringes.spacing'),
      port('angular-density','per rad','far field','computed','get_exhibit series')],
    compare:'Sweep separation with quantum-view scenario double-slit. Compare 3 and 6 nm.',
    technique:'Split-step Fourier propagation and far-field peak spacing in the central band.',
    limit:'The detection angles are simulated. The ideal λ/d estimate assumes a thin screen.',
    art:'False color for wave density. Vertical scatter separates simulated hits.',
    next:'Read the fringe gate, then compare simulated spacing with λ/d.',
    sources:[worlds+'quantum/interference.js#slitModel',worlds+'quantum/plane.js#fringeSpacing',
      worlds+'quantum/solve.js#solveQuantum','scripts/webgpu-geocube/interference-notebook.mjs']
  }
];
