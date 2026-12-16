/**
 * schemes.js — the control schemes: what a player means, and the controls of each device that say it.
 *
 * A SCHEME is one paradigm of play (a 3D pilot, a falling-block board, a grid puzzle, a point-and-click
 * scene, a menu). Its ACTIONS are intents ("jump", "rotate clockwise"), never keys; the runtime reads the
 * intent and the scheme says which controls serve it. Defaults follow the conventions each genre's players
 * already carry (WASD + mouse, the guideline falling-block layout, arrows + Enter + Esc for menus, left stick
 * moves and right stick turns in VR), so a new game asks nothing of its player the genre has not taught them.
 *
 * Plain data, JSON all the way down: the page embeds a scheme as is (controls-kernel.js reads it in the
 * browser and in Node alike), and a remap is an override over the same ids.
 *
 *   action: {
 *     id, label,                 // the intent and how a menu names it
 *     group,                     // the remap menu's section
 *     bind: { <family>: [primary, secondary] },   // controls of each device family (devices.js), at most two
 *     also?: { <family>: [control…] },   // the conventions every player carries past the two slots (a menu's keypad,
 *                                // Tab, the Page keys): never remapped and never listed, a slot's binding on the same
 *                                // control wins; a keyboard control may say 'Shift+<code>'
 *     hold?: true,               // read held, not on the press edge (the legend says "(hold)")
 *     in: [context],             // where it is live; two actions may share a control only in different contexts
 *   }
 *
 * A family missing from `bind` simply cannot do that action; adding a device family is a devices.js entry plus
 * bindings here, never a new field. `legend` holds the pause sheet's rows per family, read off the live
 * bindings (controls-kernel.js#legend), so a remapped control relabels itself.
 */

const MOVE = ['ground', 'space', 'glide', 'vehicle'];
const ARMED = ['ground', 'space'];

// a move row of four directions, used by every family's legend
const MOVE4 = ['moveForward', 'turnLeft', 'moveBack', 'turnRight'];
const LOOK4 = ['lookUp', 'lookLeft', 'lookDown', 'lookRight'];

const PILOT = {
  id: 'pilot',
  label: '3D pilot: walk, platform, suit, glide, drive, fly',
  // `reach`: standing somewhere usable (a cue's use place); an overlay on the others, where interact takes its controls
  // `melee`: a hero with a moveset (gameworld/combos.js): its light, heavy and special beats, the action game's layout
  contexts: ['ground', 'space', 'glide', 'vehicle', 'spectate', 'reach', 'melee'],
  actions: [
    // a pad's left stick X turns in a tank-turn world and strafes under a mouselook camera (the runtime picks);
    // in VR the left thumbstick walks and strafes and the right one turns, the comfort convention
    { id: 'moveForward', label: 'forward', group: 'move', in: [...MOVE, 'spectate'],
      bind: { keyboard: ['KeyW', 'ArrowUp'], gamepad: ['leftY-'], xr: ['left.thumbstickY-'], sim: ['accelerator'] } },
    { id: 'moveBack', label: 'back', group: 'move', in: [...MOVE, 'spectate'],
      bind: { keyboard: ['KeyS', 'ArrowDown'], gamepad: ['leftY+'], xr: ['left.thumbstickY+'], sim: ['brake'] } },
    { id: 'turnLeft', label: 'turn left', group: 'move', in: [...MOVE, 'spectate'],
      bind: { keyboard: ['KeyA', 'ArrowLeft'], gamepad: ['leftX-'], xr: ['right.thumbstickX-'], sim: ['steering-'] } },
    { id: 'turnRight', label: 'turn right', group: 'move', in: [...MOVE, 'spectate'],
      bind: { keyboard: ['KeyD', 'ArrowRight'], gamepad: ['leftX+'], xr: ['right.thumbstickX+'], sim: ['steering+'] } },
    { id: 'strafeLeft', label: 'strafe left', group: 'move', in: MOVE, bind: { keyboard: ['KeyQ'], xr: ['left.thumbstickX-'] } },
    { id: 'strafeRight', label: 'strafe right', group: 'move', in: MOVE, bind: { keyboard: ['KeyE'], xr: ['left.thumbstickX+'] } },
    // look keys are unbound by default (the mouse looks); binding them gives a keyboard-only player the camera
    { id: 'lookUp', label: 'look up', group: 'camera', in: [...MOVE, 'spectate'], bind: { keyboard: [], gamepad: ['rightY-'] } },
    { id: 'lookDown', label: 'look down', group: 'camera', in: [...MOVE, 'spectate'], bind: { keyboard: [], gamepad: ['rightY+'] } },
    { id: 'lookLeft', label: 'look left', group: 'camera', in: [...MOVE, 'spectate'], bind: { keyboard: [], gamepad: ['rightX-'] } },
    { id: 'lookRight', label: 'look right', group: 'camera', in: [...MOVE, 'spectate'], bind: { keyboard: [], gamepad: ['rightX+'] } },
    { id: 'jump', label: 'jump / ascend', group: 'move', in: MOVE, bind: { keyboard: ['Space'], gamepad: ['south'], xr: ['right.primary'] } },
    { id: 'descend', label: 'descend (glide)', group: 'move', in: ['glide'], bind: { keyboard: ['Shift'] } },
    { id: 'kneel', label: 'kneel / descend', group: 'move', hold: true, in: ARMED, bind: { keyboard: ['KeyX'], gamepad: ['east', 'lb'], xr: ['right.secondary'] } },
    { id: 'boost', label: 'boost thrusters', group: 'move', hold: true, in: ARMED, bind: { keyboard: ['KeyF'], gamepad: ['lt'], xr: ['left.trigger'] } },
    // a person's walk (the platform rule's walkSpeed): a key runs, so the walk is held; a pad walks by the stick's travel
    { id: 'walk', label: 'walk', group: 'move', hold: true, in: ['ground'], bind: { keyboard: ['KeyZ'] } },
    { id: 'tackle', label: 'tackle', group: 'combat', in: ['ground'], bind: { keyboard: ['Shift'], gamepad: ['north'], xr: ['left.primary'] } },
    { id: 'fire', label: 'fire', group: 'combat', hold: true, in: ARMED, bind: { mouse: ['left'], gamepad: ['rt'], xr: ['right.trigger'], sim: ['button1'] } },
    // an action game's three attacks (a hero with a moveset): light the left click and the pad's left face, heavy the
    // right click and the top face, special the mouse's forward button and the right face (and Q, and K beside the attack's
    // J for a run and gun's saber hero, gameworld/star-saber.js Moondragon: not every mouse has a
    // forward button, and a hero with a moveset strafes on A and D, so Q is free of the strafe); the bottom face jumps
    { id: 'light', label: 'light attack', group: 'combat', in: ['melee'], bind: { mouse: ['left'], gamepad: ['west'] } },
    { id: 'heavy', label: 'heavy attack', group: 'combat', in: ['melee'], bind: { mouse: ['right'], gamepad: ['north'] } },
    { id: 'special', label: 'special', group: 'combat', in: ['melee'], bind: { keyboard: ['KeyQ', 'KeyK'], mouse: ['forward'], gamepad: ['east'] } },
    // the guard, held (a hero with a feel's guard: combat-melee.js stepGuard): Shift, the pad's left shoulder (block on L1)
    { id: 'guard', label: 'guard', group: 'combat', hold: true, in: ['melee'], bind: { keyboard: ['Shift'], gamepad: ['lb'] } },
    // the MODIFIER, held (a moveset's specials, gameworld/combos.js mL mH mS): a face pressed with it is that face's
    // special; the right trigger (a sword's hero fires nothing on it: its sidearm is the special's button), left Ctrl
    { id: 'modifier', label: 'special (hold, with an attack)', group: 'combat', hold: true, in: ['melee'], bind: { keyboard: ['ControlLeft'], gamepad: ['rt'] } },
    { id: 'cycleWeapon', label: 'next weapon', group: 'combat', in: ARMED, bind: { keyboard: ['KeyR'], mouse: ['back'], gamepad: ['rb'], xr: ['right.squeeze'] } },
    { id: 'weapon1', label: 'weapon 1', group: 'combat', in: ARMED, bind: { keyboard: ['Digit1'] } },
    { id: 'weapon2', label: 'weapon 2', group: 'combat', in: ARMED, bind: { keyboard: ['Digit2'] } },
    { id: 'weapon3', label: 'weapon 3', group: 'combat', in: ARMED, bind: { keyboard: ['Digit3'] } },
    { id: 'weapon4', label: 'weapon 4', group: 'combat', in: ARMED, bind: { keyboard: ['Digit4'] } },
    { id: 'weapon5', label: 'weapon 5', group: 'combat', in: ARMED, bind: { keyboard: ['Digit5'] } },
    // a craft's (the fly rule's missiles: combat-ranged.js stepMissiles): a homing missile on the lock, a flare to break one
    { id: 'missile', label: 'missile', group: 'combat', in: ['vehicle'], bind: { keyboard: ['KeyR'], mouse: ['right'], gamepad: ['rb'] } },
    { id: 'flare', label: 'flare', group: 'combat', in: ['vehicle'], bind: { keyboard: ['KeyX'], gamepad: ['lb'] } },
    { id: 'lock', label: 'target lock', group: 'combat', in: ARMED, bind: { keyboard: ['KeyC'], mouse: ['middle'], gamepad: ['rs'], xr: ['right.thumbstick'] } },
    { id: 'swapSuit', label: 'switch suit', group: 'world', in: MOVE, bind: { keyboard: ['KeyT'], gamepad: ['up'], xr: ['left.secondary'] } },
    // a body with forms (controllable/forms.js): robot ↔ vehicle, on the press
    { id: 'transform', label: 'transform', group: 'move', in: MOVE, bind: { keyboard: ['KeyB'], gamepad: ['ls'] } },
    { id: 'aiToggle', label: 'AI attack on / off', group: 'world', in: MOVE, bind: { keyboard: ['KeyG'], gamepad: ['select'] } },
    // (a pad's: D-pad down swings the chase camera; watching, RB or D-pad right is the next fighter, A locks)
    { id: 'reverseView', label: 'reverse view', group: 'camera', in: MOVE, bind: { keyboard: ['KeyV'], gamepad: ['down'] } },
    { id: 'spectateNext', label: 'watch next fighter', group: 'camera', in: ['spectate'], bind: { keyboard: ['Tab'], gamepad: ['rb', 'right'] } },
    { id: 'spectateLock', label: 'lock / free camera', group: 'camera', in: ['spectate'], bind: { keyboard: ['KeyF'], gamepad: ['south'] } },
    { id: 'pause', label: 'pause', group: 'system', in: [...MOVE, 'spectate'], bind: { keyboard: ['Escape'], gamepad: ['start'] } },
    // a race's item (roads/kart-items.js: what a box handed the kart), used in a vehicle: F (the thrusters' key on foot, free
    // in a vehicle, whose Q and E strafe), right Shift, the pad's left face
    { id: 'useItem', label: 'use item', group: 'combat', in: ['vehicle'], bind: { keyboard: ['KeyF', 'ShiftRight'], gamepad: ['west'] } },
    // use / talk / open, live only in reach: E strafes anywhere else, and the runtime keeps it from strafing in reach
    { id: 'interact', label: 'use / talk', group: 'world', in: ['reach'], bind: { keyboard: ['KeyE'], gamepad: ['west'], xr: ['left.squeeze'] } },
  ],
  // the pause sheet, one row list per family (keyboard always, the others once that device has spoken).
  // `ids` joins each action's primary control with ' / ' (or `sep`); `dev` reads another family (the mouse)
  // and `with` appends one; `quad` reads four directions (W A S D, "arrows", "left stick"); `range` reads a
  // run of digits as 1–5; `chord` is a held button with the face buttons it deals; `text` is a fixed word.
  // `label` may vary by live flag ({ _, space, vehicle }); `when` / `unless` name live world flags (`unless` one or a list).
  legend: {
    keyboard: [
      { quad: MOVE4, label: { _: 'move & turn', space: 'thrust & turn', vehicle: 'throttle & steer' } },
      { text: { _: 'mouse drag', mouselook: 'mouse · click to capture' }, label: 'look / aim' },
      { ids: ['strafeRight', 'strafeLeft'], label: 'strafe', unless: 'moveset' },
      { ids: ['jump', 'kneel'], label: 'ascend / descend', when: 'space' },
      { ids: ['jump'], label: 'jump', unless: 'space' },
      // (the thrusters are a body's on foot or in space, never a vehicle's: in a kart its F is the item's)
      { ids: ['boost'], label: 'boost thrusters', unless: ['walker', 'dash', 'sprint', 'vehicle'] },
      { ids: ['boost'], label: 'dash', when: 'dash' },
      { ids: ['boost'], label: 'run (hold)', when: 'sprint' },
      { ids: ['walk'], label: 'walk (hold)', when: 'walker', unless: 'space' },
      { ids: ['kneel'], label: 'kneel', when: 'kneel', unless: 'space' },
      { ids: ['tackle'], label: 'tackle', when: 'tackle', unless: 'space' },
      { ids: ['fire'], dev: 'mouse', label: 'fire', when: 'armed', unless: 'moveset' },
      // (a hero with a MOVESET, gameworld/combos.js: its three attacks on the mouse, the guard and the specials' modifier
      // held; `sidearm` where its special is a sidearm, a bow or guns, held to draw or to fire)
      { ids: ['light'], dev: 'mouse', label: 'light attack', when: 'moveset' },
      { ids: ['heavy'], dev: 'mouse', label: 'heavy attack', when: 'moveset' },
      { ids: ['special'], with: 'mouse', label: { _: 'special', sidearm: 'sidearm (hold)' }, when: 'moveset' },
      { ids: ['modifier'], label: 'specials, with an attack', when: 'moveset' },
      { ids: ['guard'], label: 'guard', when: 'moveset' },
      { ids: ['cycleWeapon'], range: ['weapon1', 'weapon2', 'weapon3', 'weapon4', 'weapon5'], label: 'cycle · select weapon', when: 'armed' },
      { ids: ['lock'], with: 'mouse', label: 'target lock', when: 'lock' },
      { ids: ['transform'], label: 'transform', when: 'forms' },
      { ids: ['swapSuit'], label: 'switch suit', when: 'suits' },
      { ids: ['aiToggle'], label: 'AI attack on / off', when: 'ai' },
      { ids: ['reverseView'], label: 'reverse view', when: 'follow' },
      { ids: ['interact'], label: 'use / talk', when: 'interact' },
      { ids: ['useItem'], label: 'use item', when: 'items' },
    ],
    gamepad: [
      { quad: MOVE4, prefix: '🎮 ', label: { _: 'move', space: 'thrust & strafe', vehicle: 'steer', walker: 'move: tilt to walk, push to run' } },
      { quad: LOOK4, label: 'look / aim' },
      { ids: ['fire', 'boost'], label: { _: 'fire / boost (tap-tap: dodge)', vehicle: 'throttle / brake' } },
      { ids: ['cycleWeapon'], label: 'tap: next weapon · hold: selector', when: 'armed' },
      { ids: ['light', 'heavy', 'special'], sep: ' · ', label: { _: 'light · heavy · special', sidearm: 'light · heavy · sidearm (hold)' }, when: 'moveset' },
      { ids: ['modifier'], label: 'specials (hold, with an attack)', when: 'moveset' },
      { ids: ['guard'], label: 'guard (hold)', when: 'moveset' },
      { chord: 'cycleWeapon', faces: ['west', 'north'], label: 'main weapon / main melee', when: 'armed' },
      { ids: ['jump', 'kneel'], label: 'ascend / descend', when: 'space' },
      { ids: ['jump', 'tackle'], sep: ' · ', label: 'jump · tackle', unless: 'space' },
      { ids: ['boost'], label: 'dash', when: 'dash' },
      { ids: ['boost'], label: 'run (hold)', when: 'sprint' },
      { ids: ['swapSuit', 'aiToggle'], sep: ' · ', label: 'switch suit · AI toggle' },
      { ids: ['lock'], label: 'target lock', when: 'lock' },
      { ids: ['transform'], label: 'transform', when: 'forms' },
      { ids: ['interact'], label: 'use / talk', when: 'interact' },
      { ids: ['useItem'], label: 'use item', when: 'items' },
      { ids: ['reverseView'], label: 'reverse view', when: 'follow' },
      { ids: ['pause'], label: 'pause' },
    ],
    xr: [
      { quad: ['moveForward', 'strafeLeft', 'moveBack', 'strafeRight'], label: 'move' },
      { ids: ['turnLeft', 'turnRight'], label: 'turn' },
      { ids: ['jump', 'kneel'], sep: ' · ', label: 'jump · kneel' },
      { ids: ['fire'], label: 'fire', when: 'armed' },
      { ids: ['cycleWeapon'], label: 'next weapon', when: 'armed' },
    ],
    sim: [
      { ids: ['moveForward', 'moveBack'], label: 'throttle / brake', when: 'vehicle' },
      { ids: ['turnLeft', 'turnRight'], label: 'steer', when: 'vehicle' },
    ],
  },
};

// The guideline layout every falling-block player knows: arrows move and soft-drop, Up / X rotate
// clockwise, Z / Ctrl counter-clockwise, Space hard-drops, C / Shift hold.
const FALLING_BLOCK = {
  id: 'falling-block',
  label: 'falling-block board',
  contexts: ['play'],
  actions: [
    { id: 'left', label: 'move left', group: 'move', in: ['play'], bind: { keyboard: ['ArrowLeft'], gamepad: ['left', 'leftX-'] } },
    { id: 'right', label: 'move right', group: 'move', in: ['play'], bind: { keyboard: ['ArrowRight'], gamepad: ['right', 'leftX+'] } },
    { id: 'softDrop', label: 'soft drop', group: 'move', in: ['play'], bind: { keyboard: ['ArrowDown'], gamepad: ['down', 'leftY+'] } },
    { id: 'hardDrop', label: 'hard drop', group: 'move', in: ['play'], bind: { keyboard: ['Space'], gamepad: ['up'] } },
    { id: 'cw', label: 'rotate clockwise', group: 'rotate', in: ['play'], bind: { keyboard: ['ArrowUp', 'KeyX'], gamepad: ['east'] } },
    { id: 'ccw', label: 'rotate counter-clockwise', group: 'rotate', in: ['play'], bind: { keyboard: ['KeyZ', 'Control'], gamepad: ['south'] } },
    { id: 'hold', label: 'hold piece', group: 'rotate', in: ['play'], bind: { keyboard: ['KeyC', 'Shift'], gamepad: ['lb', 'rb'] } },
    { id: 'restart', label: 'restart', group: 'system', in: ['play'], bind: { keyboard: ['Enter'], gamepad: ['start'] } },
  ],
  legend: {
    keyboard: [
      { ids: ['left', 'right'], label: 'move' },
      { ids: ['softDrop'], label: 'soft drop' },
      { ids: ['hardDrop'], label: 'hard drop' },
      { all: ['ccw', 'cw'], label: 'rotate' },
      { ids: ['hold'], label: 'hold' },
      { ids: ['restart'], label: 'restart' },
    ],
    gamepad: [
      { ids: ['left', 'right'], label: 'move' },
      { ids: ['softDrop', 'hardDrop'], label: 'soft / hard drop' },
      { ids: ['ccw', 'cw'], label: 'rotate' },
      { ids: ['hold'], label: 'hold' },
      { ids: ['restart'], label: 'restart' },
    ],
  },
};

// Grid and turn-based puzzles: one step per press, confirm and back, undo.
const GRID = {
  id: 'grid',
  label: 'grid / turn-based puzzle',
  contexts: ['play'],
  actions: [
    { id: 'up', label: 'up', group: 'move', in: ['play'], bind: { keyboard: ['ArrowUp', 'KeyW'], gamepad: ['up', 'leftY-'], xr: ['left.thumbstickY-'] } },
    { id: 'down', label: 'down', group: 'move', in: ['play'], bind: { keyboard: ['ArrowDown', 'KeyS'], gamepad: ['down', 'leftY+'], xr: ['left.thumbstickY+'] } },
    { id: 'left', label: 'left', group: 'move', in: ['play'], bind: { keyboard: ['ArrowLeft', 'KeyA'], gamepad: ['left', 'leftX-'], xr: ['left.thumbstickX-'] } },
    { id: 'right', label: 'right', group: 'move', in: ['play'], bind: { keyboard: ['ArrowRight', 'KeyD'], gamepad: ['right', 'leftX+'], xr: ['left.thumbstickX+'] } },
    { id: 'confirm', label: 'select / act', group: 'act', in: ['play'], bind: { keyboard: ['Enter', 'Space'], mouse: ['left'], gamepad: ['confirm'], xr: ['right.trigger'] } },
    { id: 'back', label: 'back / cancel', group: 'act', in: ['play'], bind: { keyboard: ['Escape', 'Backspace'], mouse: ['right'], gamepad: ['cancel'], xr: ['right.secondary'] } },
    { id: 'undo', label: 'undo', group: 'act', in: ['play'], bind: { keyboard: ['KeyZ', 'KeyU'], gamepad: ['west'], xr: ['left.primary'] } },
    { id: 'restart', label: 'restart', group: 'system', in: ['play'], bind: { keyboard: ['KeyR'], gamepad: ['select'] } },
  ],
  legend: {
    keyboard: [
      { quad: ['up', 'left', 'down', 'right'], label: 'move' },
      { ids: ['confirm'], label: 'select' },
      { ids: ['back'], label: 'back' },
      { ids: ['undo'], label: 'undo' },
      { ids: ['restart'], label: 'restart' },
    ],
    gamepad: [
      { quad: ['up', 'left', 'down', 'right'], label: 'move' },
      { ids: ['confirm', 'back'], label: 'select / back' },
      { ids: ['undo'], label: 'undo' },
    ],
    xr: [
      { quad: ['up', 'left', 'down', 'right'], label: 'move' },
      { ids: ['confirm', 'back'], label: 'select / back' },
      { ids: ['undo'], label: 'undo' },
    ],
  },
};

// A tactics board (lib/graph/board): the cursor steps a spot a press the way the screen shows it, whichever quarter
// the view is turned to; the view turns, zooms and tilts by stops; confirm selects and moves, back lets go.
const BOARD = {
  id: 'board',
  label: 'tactics board',
  contexts: ['play'],
  actions: [
    { id: 'up', label: 'cursor up', group: 'move', in: ['play'], bind: { keyboard: ['ArrowUp', 'KeyW'], gamepad: ['up', 'leftY-'], xr: ['left.thumbstickY-'] } },
    { id: 'down', label: 'cursor down', group: 'move', in: ['play'], bind: { keyboard: ['ArrowDown', 'KeyS'], gamepad: ['down', 'leftY+'], xr: ['left.thumbstickY+'] } },
    { id: 'left', label: 'cursor left', group: 'move', in: ['play'], bind: { keyboard: ['ArrowLeft', 'KeyA'], gamepad: ['left', 'leftX-'], xr: ['left.thumbstickX-'] } },
    { id: 'right', label: 'cursor right', group: 'move', in: ['play'], bind: { keyboard: ['ArrowRight', 'KeyD'], gamepad: ['right', 'leftX+'], xr: ['left.thumbstickX+'] } },
    { id: 'confirm', label: 'select / move', group: 'act', in: ['play'], bind: { keyboard: ['Enter', 'Space'], mouse: ['left'], gamepad: ['confirm'], xr: ['right.trigger'] } },
    { id: 'back', label: 'back', group: 'act', in: ['play'], bind: { keyboard: ['Escape', 'Backspace'], gamepad: ['cancel'], xr: ['right.secondary'] } },
    { id: 'turnLeft', label: 'turn the view', group: 'view', in: ['play'], bind: { keyboard: ['KeyQ'], gamepad: ['lb'], xr: ['right.thumbstickX-'] } },
    { id: 'turnRight', label: 'turn the view back', group: 'view', in: ['play'], bind: { keyboard: ['KeyE'], gamepad: ['rb'], xr: ['right.thumbstickX+'] } },
    { id: 'zoomIn', label: 'zoom in', group: 'view', in: ['play'], bind: { keyboard: ['KeyZ', 'Equal'], gamepad: ['north'], xr: ['right.thumbstickY-'] } },
    { id: 'zoomOut', label: 'zoom out', group: 'view', in: ['play'], bind: { keyboard: ['KeyX', 'Minus'], gamepad: ['west'], xr: ['right.thumbstickY+'] } },
    { id: 'tilt', label: 'tilt', group: 'view', in: ['play'], bind: { keyboard: ['KeyV'], gamepad: ['select'], xr: ['right.thumbstick'] } },
  ],
  legend: {
    keyboard: [
      { quad: ['up', 'left', 'down', 'right'], label: 'cursor' },
      { ids: ['confirm'], label: 'select / move' },
      { ids: ['back'], label: 'back' },
      { all: ['turnLeft', 'turnRight'], label: 'turn' },
      { all: ['zoomIn', 'zoomOut'], label: 'zoom' },
      { ids: ['tilt'], label: 'tilt' },
    ],
    gamepad: [
      { quad: ['up', 'left', 'down', 'right'], label: 'cursor' },
      { ids: ['confirm', 'back'], label: 'select / back' },
      { ids: ['turnLeft', 'turnRight'], label: 'turn' },
      { ids: ['zoomIn', 'zoomOut'], label: 'zoom' },
    ],
    xr: [
      { quad: ['up', 'left', 'down', 'right'], label: 'cursor' },
      { ids: ['confirm', 'back'], label: 'select / back' },
      { ids: ['turnLeft', 'turnRight'], label: 'turn' },
      { ids: ['zoomIn', 'zoomOut'], label: 'zoom' },
      { ids: ['tilt'], label: 'tilt' },
    ],
  },
};

// Point-and-click and fixed-camera (walkmesh) scenes: the pointer is the verb, the keyboard walks the
// hotspots in order so nothing is pointer-only; in VR the pointer is the controller's ray.
const POINT = {
  id: 'point',
  label: 'point-and-click / fixed camera',
  contexts: ['play'],
  actions: [
    { id: 'interact', label: 'walk to / interact', group: 'act', in: ['play'], bind: { keyboard: ['Enter', 'Space'], mouse: ['left'], gamepad: ['confirm'], xr: ['right.trigger', 'left.trigger'] } },
    { id: 'nextHotspot', label: 'next hotspot', group: 'act', in: ['play'], bind: { keyboard: ['Tab'], gamepad: ['rb'] } },
    { id: 'prevHotspot', label: 'previous hotspot', group: 'act', in: ['play'], bind: { keyboard: [], gamepad: ['lb'] } },
    { id: 'back', label: 'back / cancel', group: 'act', in: ['play'], bind: { keyboard: ['Escape'], mouse: ['right'], gamepad: ['cancel'], xr: ['right.secondary'] } },
    { id: 'inventory', label: 'inventory', group: 'act', in: ['play'], bind: { keyboard: ['KeyI'], gamepad: ['north'], xr: ['left.secondary'] } },
  ],
  legend: {
    keyboard: [
      { ids: ['interact'], with: 'mouse', label: 'walk to / interact' },
      { text: { _: 'Tab / Shift+Tab' }, label: 'next / previous hotspot' },
      { ids: ['back'], label: 'back' },
      { ids: ['inventory'], label: 'inventory' },
    ],
    gamepad: [
      { ids: ['interact', 'back'], label: 'interact / back' },
      { ids: ['nextHotspot', 'prevHotspot'], label: 'next / previous hotspot' },
    ],
  },
};

// Menus everywhere: arrows (or W A S D) to move, Enter / Space to accept, Esc to go back, [ ] to turn the tabs; past those
// two slots, what a player reaches for anyway (`also`): the keypad (8 4 6 2 move, 5 and its Enter accept, 0 backs out,
// + and − turn the tabs), Tab and Shift+Tab to move down and up, Page Down and Page Up to turn the tabs. On a pad accept and back
// are roles, not positions: the bottom button accepts on Xbox and PlayStation, A on the right does on Nintendo.
// In a headset the controllers are a game's controllers still: either stick moves, A (or the trigger) accepts, B goes
// back, the grips turn the tabs (the right one on, the left one back).
const MENU = {
  id: 'menu',
  label: 'menus and overlays',
  contexts: ['menu'],
  actions: [
    { id: 'up', label: 'up', group: 'navigate', in: ['menu'], bind: { keyboard: ['ArrowUp', 'KeyW'], gamepad: ['up', 'leftY-'], xr: ['right.thumbstickY-', 'left.thumbstickY-'] }, also: { keyboard: ['Numpad8', 'Shift+Tab'] } },
    { id: 'down', label: 'down', group: 'navigate', in: ['menu'], bind: { keyboard: ['ArrowDown', 'KeyS'], gamepad: ['down', 'leftY+'], xr: ['right.thumbstickY+', 'left.thumbstickY+'] }, also: { keyboard: ['Numpad2', 'Tab'] } },
    { id: 'left', label: 'left', group: 'navigate', in: ['menu'], bind: { keyboard: ['ArrowLeft', 'KeyA'], gamepad: ['left', 'leftX-'], xr: ['right.thumbstickX-', 'left.thumbstickX-'] }, also: { keyboard: ['Numpad4'] } },
    { id: 'right', label: 'right', group: 'navigate', in: ['menu'], bind: { keyboard: ['ArrowRight', 'KeyD'], gamepad: ['right', 'leftX+'], xr: ['right.thumbstickX+', 'left.thumbstickX+'] }, also: { keyboard: ['Numpad6'] } },
    { id: 'accept', label: 'accept', group: 'navigate', in: ['menu'], bind: { keyboard: ['Enter', 'Space'], gamepad: ['confirm'], xr: ['right.primary', 'right.trigger'] }, also: { keyboard: ['NumpadEnter', 'Numpad5'] } },
    { id: 'back', label: 'back', group: 'navigate', in: ['menu'], bind: { keyboard: ['Escape', 'Backspace'], gamepad: ['cancel'], xr: ['right.secondary'] }, also: { keyboard: ['Numpad0'] } },
    { id: 'tabNext', label: 'next tab', group: 'navigate', in: ['menu'], bind: { keyboard: ['BracketRight'], gamepad: ['rb'], xr: ['right.squeeze'] }, also: { keyboard: ['PageDown', 'NumpadAdd'] } },
    { id: 'tabPrev', label: 'previous tab', group: 'navigate', in: ['menu'], bind: { keyboard: ['BracketLeft'], gamepad: ['lb'], xr: ['left.squeeze'] }, also: { keyboard: ['PageUp', 'NumpadSubtract'] } },
  ],
  legend: {
    keyboard: [
      { text: { _: 'arrows / Tab' }, label: 'move' },
      { ids: ['accept'], label: 'accept' },
      { ids: ['back'], label: 'back' },
    ],
    gamepad: [
      { ids: ['accept', 'back'], label: 'accept / back' },
    ],
  },
};

// The game shell around every level: its own system actions, read by the shell page itself. Keys belong to the
// level frame (it has focus while a level runs), so the shell binds the pad only.
const SHELL = {
  id: 'shell',
  label: 'game shell',
  contexts: ['level'],
  actions: [
    { id: 'pause', label: 'pause / resume', group: 'system', in: ['level'], bind: { gamepad: ['start'] } },
  ],
  legend: { gamepad: [{ ids: ['pause'], label: 'pause' }] },
};

// THE VERSUS FIGHTER (lib/graph/versus): a stick and the five buttons of the versus input grammar (versus-input.js:
// L, M, H light, medium and heavy, S the special, T the throw), read the same in a fight and in its menus. Each player
// is a controller (controls/seats-kernel.js): the keyboard is one, its directions WASD or the arrows; a pad another, the
// D-pad or the left stick, A light, X medium, Y heavy, B special, either bumper the throw.
const VS_IN = ['fight'];
const VERSUS = {
  id: 'versus',
  label: 'versus fighter: a stick and five buttons',
  contexts: VS_IN,
  actions: [
    { id: 'up', label: 'up / jump', group: 'move', in: VS_IN, bind: { keyboard: ['KeyW', 'ArrowUp'], gamepad: ['up', 'leftY-'] } },
    { id: 'down', label: 'down / crouch', group: 'move', in: VS_IN, bind: { keyboard: ['KeyS', 'ArrowDown'], gamepad: ['down', 'leftY+'] } },
    { id: 'left', label: 'left', group: 'move', in: VS_IN, bind: { keyboard: ['KeyA', 'ArrowLeft'], gamepad: ['left', 'leftX-'] } },
    { id: 'right', label: 'right', group: 'move', in: VS_IN, bind: { keyboard: ['KeyD', 'ArrowRight'], gamepad: ['right', 'leftX+'] } },
    { id: 'light', label: 'light', group: 'attack', in: VS_IN, bind: { keyboard: ['KeyJ'], gamepad: ['south'] } },
    { id: 'medium', label: 'medium', group: 'attack', in: VS_IN, bind: { keyboard: ['KeyK'], gamepad: ['west'] } },
    { id: 'heavy', label: 'heavy', group: 'attack', in: VS_IN, bind: { keyboard: ['KeyL'], gamepad: ['north'] } },
    { id: 'special', label: 'special', group: 'attack', in: VS_IN, bind: { keyboard: ['KeyU'], gamepad: ['east'] } },
    { id: 'throw', label: 'throw', group: 'attack', in: VS_IN, bind: { keyboard: ['KeyI'], gamepad: ['rb', 'lb'] } },
    { id: 'start', label: 'start / pause', group: 'system', in: VS_IN, bind: { keyboard: ['Enter'], gamepad: ['start'] } },
    { id: 'back', label: 'back', group: 'system', in: VS_IN, bind: { keyboard: ['Escape'], gamepad: ['select'] } },
  ],
  legend: {
    keyboard: [{ quad: ['up', 'left', 'down', 'right'], label: 'move' }, { ids: ['light', 'medium', 'heavy', 'special', 'throw'], label: 'light / medium / heavy / special / throw' }, { ids: ['start'], label: 'pause' }],
    gamepad: [{ quad: ['up', 'left', 'down', 'right'], label: 'move' }, { ids: ['light', 'medium', 'heavy', 'special', 'throw'], label: 'light / medium / heavy / special / throw' }, { ids: ['start'], label: 'pause' }],
  },
};
// THE BRAWLER (lib/graph/brawl): a stick and four buttons, Final Fight's three and a strong: attack, strong, jump and
// special (attack and jump together the desperation). The stick walks along the street and across it (up is away from
// the camera, down toward it), never a jump or a crouch: the jump is a button. The buttons on the face's diamond
// (north, west, south, east), the jump on its WEST, the strong on its NORTH: a pad's X jumps, A attacks, Y the strong,
// B the special; the keyboard's diamond under the right hand the same (I north, J west, K south, L east), so J jumps,
// K attacks, I the strong, L the special. Each player a controller
// (controls/seats-kernel.js): the keyboard one, WASD or the arrows; a pad another, the D-pad or the left stick.
const BR_IN = ['brawl'];
const BRAWL = {
  id: 'brawl',
  label: 'brawler: a stick and four buttons',
  contexts: BR_IN,
  actions: [
    { id: 'up', label: 'away (across the street)', group: 'move', in: BR_IN, bind: { keyboard: ['KeyW', 'ArrowUp'], gamepad: ['up', 'leftY-'] } },
    { id: 'down', label: 'near (across the street)', group: 'move', in: BR_IN, bind: { keyboard: ['KeyS', 'ArrowDown'], gamepad: ['down', 'leftY+'] } },
    { id: 'left', label: 'left', group: 'move', in: BR_IN, bind: { keyboard: ['KeyA', 'ArrowLeft'], gamepad: ['left', 'leftX-'] } },
    { id: 'right', label: 'right', group: 'move', in: BR_IN, bind: { keyboard: ['KeyD', 'ArrowRight'], gamepad: ['right', 'leftX+'] } },
    { id: 'attack', label: 'attack', group: 'attack', in: BR_IN, bind: { keyboard: ['KeyK'], gamepad: ['south'] } },
    { id: 'strong', label: 'strong', group: 'attack', in: BR_IN, bind: { keyboard: ['KeyI'], gamepad: ['north'] } },
    { id: 'jump', label: 'jump', group: 'move', in: BR_IN, bind: { keyboard: ['KeyJ'], gamepad: ['west'] } },
    { id: 'special', label: 'special', group: 'attack', in: BR_IN, bind: { keyboard: ['KeyL'], gamepad: ['east'] } },
    { id: 'start', label: 'start / pause', group: 'system', in: BR_IN, bind: { keyboard: ['Enter'], gamepad: ['start'] } },
    { id: 'back', label: 'back', group: 'system', in: BR_IN, bind: { keyboard: ['Escape'], gamepad: ['select'] } },
  ],
  legend: {
    keyboard: [{ quad: ['up', 'left', 'down', 'right'], label: 'move' }, { ids: ['jump', 'attack', 'strong', 'special'], label: 'jump / attack / strong / special' }, { ids: ['start'], label: 'pause' }],
    gamepad: [{ quad: ['up', 'left', 'down', 'right'], label: 'move' }, { ids: ['jump', 'attack', 'strong', 'special'], label: 'jump / attack / strong / special' }, { ids: ['start'], label: 'pause' }],
  },
};
// THE ACTION VERBS (gameworld/feel: the action lab and its kernel's buttons, kernel.js BTN): move, jump, attack, dodge,
// dash, lock, guard, shoot, switch, sprint. A direction's first pad control is the D-pad, its second the left stick, so
// `axis` reads the stick analog and the D-pad wins while pressed. On a Quest's Touch pair, the same verb on the same
// control as the pilot's: the left stick moves (click sprints), the triggers hold the held verbs (attack right, guard
// left), A jumps, B dodges, X dashes (the pilot's tackle, the rush move), Y switches, the right grip shoots (a second
// attack) and the right stick's click locks; the left grip is the hands' use / talk (the pilot's interact). The menu
// buttons are the system's.
const ACT_IN = ['play'];
const ACTION = {
  id: 'action',
  label: 'action game: move, jump, attack, dodge, guard',
  contexts: ACT_IN,
  actions: [
    { id: 'up', label: 'up', group: 'move', in: ACT_IN, bind: { keyboard: ['KeyW', 'ArrowUp'], gamepad: ['up', 'leftY-'], xr: ['left.thumbstickY-'] } },
    { id: 'down', label: 'down', group: 'move', in: ACT_IN, bind: { keyboard: ['KeyS', 'ArrowDown'], gamepad: ['down', 'leftY+'], xr: ['left.thumbstickY+'] } },
    { id: 'left', label: 'left', group: 'move', in: ACT_IN, bind: { keyboard: ['KeyA', 'ArrowLeft'], gamepad: ['left', 'leftX-'], xr: ['left.thumbstickX-'] } },
    { id: 'right', label: 'right', group: 'move', in: ACT_IN, bind: { keyboard: ['KeyD', 'ArrowRight'], gamepad: ['right', 'leftX+'], xr: ['left.thumbstickX+'] } },
    { id: 'jump', label: 'jump', group: 'move', in: ACT_IN, bind: { keyboard: ['Space'], gamepad: ['south'], xr: ['right.primary'] } },
    { id: 'sprint', label: 'sprint', group: 'move', hold: true, in: ACT_IN, bind: { keyboard: ['Shift'], gamepad: ['lt', 'ls'], xr: ['left.thumbstick'] } },
    { id: 'dodge', label: 'dodge', group: 'move', in: ACT_IN, bind: { keyboard: ['KeyK'], gamepad: ['east'], xr: ['right.secondary'] } },
    { id: 'dash', label: 'dash', group: 'move', in: ACT_IN, bind: { keyboard: ['KeyL'], gamepad: ['rb'], xr: ['left.primary'] } },
    { id: 'attack', label: 'attack', group: 'combat', in: ACT_IN, bind: { keyboard: ['KeyJ'], gamepad: ['west'], xr: ['right.trigger'] } },
    { id: 'guard', label: 'guard', group: 'combat', hold: true, in: ACT_IN, bind: { keyboard: ['KeyU'], gamepad: ['rt'], xr: ['left.trigger'] } },
    { id: 'shoot', label: 'shoot', group: 'combat', in: ACT_IN, bind: { keyboard: ['KeyF'], gamepad: ['north'], xr: ['right.squeeze'] } },
    { id: 'lock', label: 'target lock', group: 'combat', in: ACT_IN, bind: { keyboard: ['KeyI', 'KeyQ'], gamepad: ['lb', 'rs'], xr: ['right.thumbstick'] } },
    { id: 'switch', label: 'switch weapon', group: 'combat', in: ACT_IN, bind: { keyboard: ['KeyZ'], gamepad: ['select'], xr: ['left.secondary'] } },
  ],
  legend: {
    keyboard: [{ quad: ['up', 'left', 'down', 'right'], label: 'move' }, { ids: ['jump', 'attack', 'dodge', 'guard'], label: 'jump / attack / dodge / guard' }, { ids: ['dash', 'lock', 'shoot', 'sprint'], label: 'dash / lock / shoot / sprint' }],
    gamepad: [{ quad: ['up', 'left', 'down', 'right'], label: 'move' }, { ids: ['jump', 'attack', 'dodge', 'guard'], label: 'jump / attack / dodge / guard' }, { ids: ['dash', 'lock', 'shoot', 'sprint'], label: 'dash / lock / shoot / sprint' }],
    xr: [{ quad: ['up', 'left', 'down', 'right'], label: 'move' }, { ids: ['jump', 'attack', 'dodge', 'guard'], label: 'jump / attack / dodge / guard' }, { ids: ['dash', 'lock', 'shoot', 'sprint'], label: 'dash / lock / shoot / sprint' }],
  },
};

// THE OPERATIVE: the pilot's actions laid out as a stealth action game lays them (the principles of the tactical
// espionage pad): the aim is HELD on the left trigger and the right trigger fires only then; from the aim, the right
// shoulder goes to the eye and the right stick's click to the other shoulder; the stick's push is the run (there is no
// sprint); the south face is the stance (a press down to a crouch and up again, held down to lying), as is the stick's
// click; the west face is the action (use, open, pick up), the east reloads, the north dives; the D-pad's up HELD is
// the weapon menu and its left HELD the item menu (worlds/controllable/carry.js: the look steps, letting go chooses). A page whose pilot aims this way (worlds/controllable/aim-view.js) reads this
// scheme in the pilot's place. The binoculars, the radio and the item slots have no action yet: their buttons are left
// free for them.
const OPERATIVE_BIND = {
  boost: { keyboard: ['KeyF'] }, kneel: { keyboard: ['KeyX'] }, guard: { keyboard: ['Shift'] },
  strafeLeft: { xr: ['left.thumbstickX-'] }, tackle: {},
  // (the jump's action is the dive's on this pilot, aim-view-view.js: Space, and the north face; south is the stance's)
  jump: { keyboard: ['Space'], gamepad: ['north'], xr: ['right.primary'] },
  cycleWeapon: {}, lock: {}, swapSuit: { keyboard: ['KeyT'] }, transform: { keyboard: ['KeyB'] },
  aiToggle: {}, reverseView: {}, pause: { keyboard: ['Escape'], gamepad: ['start', 'select'] },
};
const OPERATIVE = {
  ...PILOT, id: 'operative', label: 'the operative: a third-person stealth action pilot, the aim held',
  actions: [
    ...PILOT.actions.map((a) => (OPERATIVE_BIND[a.id] ? { ...a, bind: OPERATIVE_BIND[a.id] } : a)),
    { id: 'aim', label: 'aim (hold)', group: 'combat', hold: true, in: ['ground'], bind: { mouse: ['right'], gamepad: ['lt'] } },
    { id: 'view', label: 'first-person view (while aiming)', group: 'camera', in: ['ground'], bind: { keyboard: ['Tab'], gamepad: ['rb'] } },
    { id: 'shoulder', label: 'the other shoulder (while aiming)', group: 'camera', in: ['ground'], bind: { keyboard: ['KeyQ'], gamepad: ['rs'] } },
    { id: 'reload', label: 'reload', group: 'combat', in: ['ground'], bind: { keyboard: ['KeyR'], gamepad: ['east'] } },
    { id: 'crouch', label: 'crouch / stand (hold: lie down)', group: 'move', in: ['ground'], bind: { keyboard: ['KeyC'], gamepad: ['south', 'ls'] } },
    { id: 'equip', label: 'tap to put away / restore · hold to select', group: 'combat', hold: true, in: ['ground'], bind: { keyboard: ['KeyG'], gamepad: ['up'] } },
    { id: 'item', label: 'item menu (hold, look to step)', group: 'world', hold: true, in: ['ground'], bind: { keyboard: ['KeyH'], gamepad: ['left'] } },
  ],
  legend: {
    ...PILOT.legend,
    keyboard: [...PILOT.legend.keyboard, { ids: ['crouch'], label: 'crouch (hold: lie down)' }, { ids: ['aim'], dev: 'mouse', label: 'aim (hold)' }, { ids: ['view', 'shoulder'], sep: ' · ', label: 'first person · other shoulder (aiming)' }, { ids: ['reload'], label: 'reload' }, { ids: ['equip'], label: 'tap to stow / restore' }, { ids: ['equip', 'item'], sep: ' · ', label: 'hold for equipment / items · arrows or wheel' }],
    gamepad: [...PILOT.legend.gamepad, { ids: ['crouch'], label: 'crouch (hold: lie down)' }, { ids: ['aim'], label: 'aim (hold)' }, { ids: ['view', 'shoulder'], sep: ' · ', label: 'first person · other shoulder (aiming)' }, { ids: ['reload'], label: 'reload' }, { ids: ['equip'], label: 'tap to stow / restore' }, { ids: ['equip', 'item'], sep: ' · ', label: 'hold for equipment / items · right stick' }],
  },
};

// THE COCKPIT: the pilot's actions laid out as the 90s space-combat sims laid them (worlds/controllable/rules-starfighter.js):
// the mouse flies (pitch and yaw, the pointer captured), A / D roll, W / S move the throttle's setting and the row above
// the Enter key sets it (Backspace stop, \\ full, [ a third, ] two thirds, Enter the target's speed); the targeting
// computer on T, Y, R, E, U (next, previous, nearest foe, the one attacking you, the mission's), the cannons linked on
// X, the power on 1 to 4 (lasers, shields, engines, even), a transfer on 5 and 6 (to lasers, to shields), the
// shields' recharge set on G, the warhead on the right button or Space, the cockpit and the chase swapped on C. A page whose pilot is a starfighter reads this scheme in the
// pilot's place.
const COCKPIT_BIND = {
  moveForward: { keyboard: ['KeyW'], gamepad: ['rt'] }, moveBack: { keyboard: ['KeyS'], gamepad: ['lt'] },
  turnLeft: { keyboard: ['KeyA'], gamepad: ['lb'] }, turnRight: { keyboard: ['KeyD'], gamepad: ['rb'] },
  strafeLeft: {}, strafeRight: {}, jump: {}, descend: {}, kneel: {}, boost: {}, walk: {}, tackle: {},
  cycleWeapon: {}, weapon1: {}, weapon2: {}, weapon3: {}, weapon4: {}, weapon5: {}, lock: {}, swapSuit: {}, transform: {},
  aiToggle: {}, flare: {}, useItem: {}, interact: {},
  reverseView: { keyboard: ['KeyV'] }, spectateNext: { keyboard: ['Tab'], gamepad: ['right'] },
  missile: { keyboard: ['Space'], mouse: ['right'], gamepad: ['west'] },
  fire: { mouse: ['left'], keyboard: ['ControlLeft'], gamepad: ['south'] },
};
const COCKPIT = {
  ...PILOT, id: 'cockpit', label: 'the cockpit: a starfighter flown in the 90s space-combat register',
  actions: [
    ...PILOT.actions.map((a) => (COCKPIT_BIND[a.id] ? { ...a, bind: COCKPIT_BIND[a.id] } : a)),
    { id: 'pitchUp', label: 'nose up', group: 'move', in: ['vehicle'], bind: { keyboard: ['ArrowDown'], gamepad: ['leftY+'] } },
    { id: 'pitchDown', label: 'nose down', group: 'move', in: ['vehicle'], bind: { keyboard: ['ArrowUp'], gamepad: ['leftY-'] } },
    { id: 'yawLeft', label: 'yaw left', group: 'move', in: ['vehicle'], bind: { keyboard: ['ArrowLeft'], gamepad: ['leftX-'] } },
    { id: 'yawRight', label: 'yaw right', group: 'move', in: ['vehicle'], bind: { keyboard: ['ArrowRight'], gamepad: ['leftX+'] } },
    { id: 'thrZero', label: 'throttle: stop', group: 'move', in: ['vehicle'], bind: { keyboard: ['Backspace'] } },
    { id: 'thrFull', label: 'throttle: full', group: 'move', in: ['vehicle'], bind: { keyboard: ['Backslash'] } },
    { id: 'thrThird', label: 'throttle: a third', group: 'move', in: ['vehicle'], bind: { keyboard: ['BracketLeft'] } },
    { id: 'thrTwoThirds', label: 'throttle: two thirds', group: 'move', in: ['vehicle'], bind: { keyboard: ['BracketRight'] } },
    { id: 'matchSpeed', label: 'match the target\'s speed', group: 'move', in: ['vehicle'], bind: { keyboard: ['Enter'], gamepad: ['east'] } },
    { id: 'tgtNext', label: 'target: next', group: 'combat', in: ['vehicle'], bind: { keyboard: ['KeyT'], gamepad: ['right'] } },
    { id: 'tgtPrev', label: 'target: previous', group: 'combat', in: ['vehicle'], bind: { keyboard: ['KeyY'], gamepad: ['left'] } },
    { id: 'tgtNear', label: 'target: nearest foe', group: 'combat', in: ['vehicle'], bind: { keyboard: ['KeyR'], gamepad: ['north'] } },
    { id: 'tgtAtk', label: 'target: the one attacking you', group: 'combat', in: ['vehicle'], bind: { keyboard: ['KeyE'], gamepad: ['down'] } },
    { id: 'tgtGoal', label: 'target: the mission\'s', group: 'combat', in: ['vehicle'], bind: { keyboard: ['KeyU'], gamepad: ['up'] } },
    { id: 'linkFire', label: 'link the cannons', group: 'combat', in: ['vehicle'], bind: { keyboard: ['KeyX'], gamepad: ['rs'] } },
    { id: 'powLasers', label: 'power to lasers', group: 'combat', in: ['vehicle'], bind: { keyboard: ['Digit1'] } },
    { id: 'powShields', label: 'power to shields', group: 'combat', in: ['vehicle'], bind: { keyboard: ['Digit2'] } },
    { id: 'powEngines', label: 'power to engines', group: 'combat', in: ['vehicle'], bind: { keyboard: ['Digit3'] } },
    { id: 'powEven', label: 'power even', group: 'combat', in: ['vehicle'], bind: { keyboard: ['Digit4'] } },
    { id: 'xferLasers', label: 'transfer: shields to lasers', group: 'combat', in: ['vehicle'], bind: { keyboard: ['Digit5'] } },
    { id: 'xferShields', label: 'transfer: lasers to shields', group: 'combat', in: ['vehicle'], bind: { keyboard: ['Digit6'] } },
    { id: 'shieldSet', label: 'shields: even, fore, aft', group: 'combat', in: ['vehicle'], bind: { keyboard: ['KeyG'] } },
    { id: 'cockpitView', label: 'cockpit / chase view', group: 'camera', in: ['vehicle'], bind: { keyboard: ['KeyC'], gamepad: ['ls'] } },
  ],
  legend: {
    keyboard: [
      { text: 'mouse · click to capture', label: 'fly: pitch & yaw' },
      { ids: ['turnLeft', 'turnRight'], label: 'roll' },
      { ids: ['moveForward', 'moveBack'], label: 'throttle up / down' },
      { ids: ['thrZero', 'thrThird', 'thrTwoThirds', 'thrFull'], sep: ' ', label: 'throttle: stop, a third, two thirds, full' },
      { ids: ['matchSpeed'], label: 'match the target\'s speed' },
      { ids: ['fire'], dev: 'mouse', label: 'lasers' },
      { ids: ['missile'], label: 'warhead' },
      { ids: ['linkFire'], label: 'link the cannons' },
      { ids: ['tgtNext', 'tgtPrev', 'tgtNear', 'tgtAtk', 'tgtGoal'], sep: ' ', label: 'target: next, previous, nearest, attacker, mission' },
      { ids: ['powLasers', 'powShields', 'powEngines', 'powEven'], sep: ' ', label: 'power: lasers, shields, engines, even' },
      { ids: ['xferLasers', 'xferShields'], sep: ' ', label: 'transfer: to lasers, to shields' },
      { ids: ['shieldSet'], label: 'shields: even, fore, aft' },
      { ids: ['cockpitView'], label: 'cockpit / chase' },
      { ids: ['reverseView'], label: 'look back', when: 'follow' },
    ],
    gamepad: [
      { ids: ['pitchDown', 'pitchUp', 'yawLeft', 'yawRight'], sep: ' ', label: 'fly' },
      { ids: ['turnLeft', 'turnRight'], label: 'roll' },
      { ids: ['moveForward', 'moveBack'], label: 'throttle up / down' },
      { ids: ['fire', 'missile'], sep: ' · ', label: 'lasers · warhead' },
      { ids: ['tgtNear', 'tgtNext'], sep: ' · ', label: 'target: nearest · next' },
      { ids: ['matchSpeed'], label: 'match speed' },
      { ids: ['cockpitView'], label: 'cockpit / chase' },
      { ids: ['pause'], label: 'pause' },
    ],
    xr: [], sim: [],
  },
};

// THE FRAME: an assault frame's pilot (worlds/controllable/rules-frame.js), laid out as the boost-and-gun mech games lay
// it: the mouse turns it and aims, W / S / A / D walk it and point its boosts, Shift held skates on the booster, C (or the
// mouse's thumb button) quick-boosts, X assault-boosts (a toggle), F kicks, Space jumps and, held in the air, climbs; the
// right hand's gun on the left mouse, the left hand's on the right, the shoulders' on Q (left) and E (right). A page whose pilot is a frame reads this
// scheme in the pilot's place.
const FRAME_BIND = {
  moveForward: { keyboard: ['KeyW'], gamepad: ['leftY-'] }, moveBack: { keyboard: ['KeyS'], gamepad: ['leftY+'] },
  strafeLeft: { keyboard: ['KeyA'], gamepad: ['leftX-'] }, strafeRight: { keyboard: ['KeyD'], gamepad: ['leftX+'] },
  turnLeft: { keyboard: ['ArrowLeft'] }, turnRight: { keyboard: ['ArrowRight'] },
  jump: { keyboard: ['Space'], gamepad: ['south'] }, boost: { keyboard: ['Shift'], gamepad: ['ls'] },
  descend: {}, kneel: {}, walk: {}, tackle: {}, guard: {}, special: {}, heavy: {}, light: {}, modifier: {}, cycleWeapon: {},
  missile: {}, flare: {}, lock: {}, swapSuit: {}, transform: {}, interact: {}, useItem: {}, spectateLock: {},
  fire: { mouse: ['left'], gamepad: ['rt'] },
};
const FRAME = {
  ...PILOT, id: 'frame', label: 'the frame: an assault frame boosted and fought in the mech games\' register',
  actions: [
    ...PILOT.actions.map((a) => (FRAME_BIND[a.id] ? { ...a, bind: FRAME_BIND[a.id] } : a)),
    { id: 'quickBoost', label: 'quick boost', group: 'move', in: ['vehicle'], bind: { keyboard: ['KeyC'], mouse: ['back'], gamepad: ['east'] } },
    { id: 'assaultBoost', label: 'assault boost', group: 'move', in: ['vehicle'], bind: { keyboard: ['KeyX'], gamepad: ['north'] } },
    { id: 'frameKick', label: 'boost kick', group: 'combat', in: ['vehicle'], bind: { keyboard: ['KeyF'], gamepad: ['rs'] } },
    { id: 'frameSlash', label: 'blade', group: 'combat', in: ['vehicle'], bind: { keyboard: ['KeyR'], gamepad: ['west'] } },
    { id: 'fireLeft', label: 'left hand', group: 'combat', in: ['vehicle'], bind: { mouse: ['right'], gamepad: ['lt'] } },
    { id: 'fireBackLeft', label: 'left shoulder', group: 'combat', in: ['vehicle'], bind: { keyboard: ['KeyQ'], gamepad: ['lb'] } },
    { id: 'fireBackRight', label: 'right shoulder', group: 'combat', in: ['vehicle'], bind: { keyboard: ['KeyE'], gamepad: ['rb'] } },
  ],
  legend: {
    keyboard: [
      { text: 'mouse · click to capture', label: 'turn and aim' },
      { ids: ['moveForward', 'strafeLeft', 'moveBack', 'strafeRight'], sep: ' ', label: 'move' },
      { ids: ['boost'], label: 'boost (held)' },
      { ids: ['quickBoost'], label: 'quick boost' },
      { ids: ['assaultBoost'], label: 'assault boost' },
      { ids: ['frameKick'], label: 'kick' },
      { ids: ['frameSlash'], label: 'blade' },
      { ids: ['jump'], label: 'jump · hold to climb' },
      { ids: ['fire'], dev: 'mouse', label: 'right hand' },
      { ids: ['fireLeft'], dev: 'mouse', label: 'left hand' },
      { ids: ['fireBackLeft', 'fireBackRight'], sep: ' ', label: 'shoulders: left, right' },
      { ids: ['reverseView'], label: 'look back', when: 'follow' },
    ],
    gamepad: [
      { ids: ['moveForward', 'moveBack', 'strafeLeft', 'strafeRight'], sep: ' ', label: 'move' },
      { ids: ['jump', 'quickBoost', 'boost'], sep: ' · ', label: 'jump · quick boost · boost' },
      { ids: ['assaultBoost', 'frameKick', 'frameSlash'], sep: ' · ', label: 'assault boost · kick · blade' },
      { ids: ['fire', 'fireLeft'], sep: ' · ', label: 'right hand · left hand' },
      { ids: ['fireBackLeft', 'fireBackRight'], sep: ' · ', label: 'shoulders' },
      { ids: ['pause'], label: 'pause' },
    ],
    xr: [], sim: [],
  },
};
// THE FLASK'S DRINK (worlds/controllable/flask.js, the knight's heal): its own action, laid on the pilot's scheme only on a
// page whose hero carries a flask (withDrink), so every other page's scheme keeps its bytes. H on the keyboard, the D-pad's
// left on a pad: the Souls games' item on the pad's cross, free in the pilot's melee layout.
export const DRINK = Object.freeze({ id: 'drink', label: 'drink a flask', group: 'combat', in: ['melee'], bind: { keyboard: ['KeyH'], gamepad: ['left'] } });
export const withDrink = (scheme) => ({ ...scheme, actions: [...scheme.actions, DRINK] });
export const SCHEMES = { pilot: PILOT, operative: OPERATIVE, cockpit: COCKPIT, frame: FRAME, 'falling-block': FALLING_BLOCK, grid: GRID, board: BOARD, point: POINT, menu: MENU, shell: SHELL, versus: VERSUS, brawl: BRAWL, action: ACTION };
export const SCHEME_IDS = Object.keys(SCHEMES);
