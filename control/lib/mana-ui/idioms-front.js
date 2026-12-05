/**
 * THE FRONT AND THE MENUS — the screens around play every game shares: the attract screen and the title, loading, mode,
 * a choice before a level, character and arena select, pause, options, controls, a confirm, results and save slots. Each is a def (data) over
 * the components; its `example` binds into the sample state (samples.js). A row's `then` is its effect: the game says
 * what a pick does, the idiom only where it sits.
 */
const P = (name) => ({ param: name });
const I = (field) => ({ item: field });
const txt = (value, role) => ({ use: 'text', props: { value, ...(role ? { role } : {}) } });
const screen = (props, children, extra = {}) => ({ use: 'screen', props, children, ...extra });
const thenList = (rows, more = {}) => ({ use: 'list', props: { rows, ...more }, on: { accept: I('then') } });
const back = { use: 'button', props: { label: { word: 'back' } }, on: { accept: { back: true } } };
// what the buttons do here, printed in the glyphs of the controls in hand (the runtime's glyphs)
// (each label one of the runtime's words, so the legend is translated)
const LEGEND_WORD = { pick: 'select', back: 'back', resume: 'resume', rebind: 'rebind', change: 'change', tabs: 'tabs' };
const legend = (...rows) => ({ use: 'legend', props: { rows: rows.map(([action, label]) => { const w = { word: LEGEND_WORD[label] || label }; return Array.isArray(action) ? { actions: action, label: w } : { action, label: w }; }) } });

export const FRONT_IDIOMS = {
  'attract-screen': {
    kind: 'screen', about: 'before the title: the key art, the game\'s name and a press-start that breathes while it waits; any face or shoulder button starts, the seat that pressed in the effect (the player who binds)',
    reads: 'title, prompt; then: what pressing does', emits: 'then (usually { open: <the title screen> }, its seat the one that pressed)',
    params: ['title', 'prompt', 'then', 'letters'],
    node: screen({ layer: 'overlay', place: 'center', press: 'any' }, [
      { use: 'image', props: { label: { word: 'keyArt' }, ratio: 'backdrop' } },
      { use: 'stack', props: { align: 'center', gap: 'loose' }, children: [
        { use: 'text', props: { value: P('title'), role: 'display', letters: P('letters') } },
        { use: 'button', props: { label: P('prompt') }, on: { accept: P('then') } },
      ] },
    ]),
    example: { title: { bind: 'game.title' }, prompt: 'Press start', then: { emit: 'start', seat: { seat: true } }, letters: 'rise' },
  },
  'title-screen': {
    kind: 'screen', about: 'the title: the key art behind, the name and its line over the main menu in the left third (continue, new, load, options, quit), the build\'s version in the corner; `letters` the name entering letter by letter (rise, slam, wipe, track), `bare` the menu as words with no window behind (a start screen drawn as a picture: its stage is the window)',
    reads: 'title, subtitle, items: [{ label, then, disabled? }], version', emits: 'each item\'s then',
    params: ['title', 'subtitle', 'items', 'version', 'letters', 'bare'],
    node: screen({ layer: 'overlay', place: 'left' }, [
      { use: 'image', props: { label: { word: 'keyArt' }, ratio: 'backdrop' } },
      { use: 'stack', props: { gap: 'loose', align: 'start' }, children: [
        { use: 'stack', props: { gap: 'tight', align: 'start' }, children: [{ use: 'text', props: { value: P('title'), role: 'display', letters: P('letters') } }, txt(P('subtitle'), 'label')] },
        { use: 'window', props: { variant: 'ghost' }, unless: P('bare'), children: [thenList(P('items'), { variant: 'menu' })] },
        { ...thenList(P('items'), { variant: 'menu' }), when: P('bare') },
      ] },
      { use: 'region', props: { at: 'bottom-left' }, children: [{ use: 'window', props: { variant: 'ghost' }, children: [txt(P('version'), 'caption')] }] },
    ]),
    example: { title: { bind: 'game.title' }, subtitle: { bind: 'game.subtitle' }, version: { bind: 'game.version' }, letters: 'rise', items: [{ label: 'Continue', then: { emit: 'continue' } }, { label: 'New game', then: { emit: 'new-game' } }, { label: 'Load', then: { open: 'load' } }, { label: 'Options', then: { open: 'options' } }, { label: 'Quit', then: { emit: 'quit' } }] },
  },
  'loading-screen': {
    kind: 'screen', waits: 'ready',
    about: 'loading: where you are going, the progress (never back; a sweep when not known), the step it is on, an activity mark that moves however the load stands, tips that turn, a still-loading line once nothing has moved; once ready it goes on by itself (auto) or waits for a press made after it showed; a failure says so and offers retry and the title; back does nothing unless the game gives the load a way out (cancel)',
    reads: 'place, progress (0..100, null when not known), step, tips (or one tip), ready, error, auto', emits: 'then once ready (pressed, or by itself), retry and quit on a failure, cancel on back',
    params: ['place', 'progress', 'step', 'tips', 'tip', 'ready', 'error', 'auto', 'then', 'retry', 'quit', 'cancel'],
    node: screen({ layer: 'overlay', place: 'full' }, [{ use: 'stack', props: { gap: 'loose' }, children: [
      { use: 'image', props: { label: { word: 'keyArtPlace' }, ratio: 'banner' } },
      { use: 'stack', props: { gap: 'tight' }, children: [txt({ word: 'loading' }, 'heading'), txt(P('place'), 'title')] },
      { use: 'loader', props: { progress: P('progress'), step: P('step'), tips: P('tips'), tip: P('tip'), ready: P('ready'), error: P('error'), auto: P('auto') }, on: { done: P('then') } },
      { use: 'stack', props: { dir: 'row', gap: 'normal' }, unless: P('error'), children: [{ use: 'stack', unless: P('auto'), children: [{ use: 'button', props: { label: { word: 'continue' } }, when: P('ready'), on: { accept: P('then') } }] }] },
      { use: 'stack', props: { dir: 'row', gap: 'normal' }, when: P('error'), children: [
        { use: 'button', props: { label: { word: 'retry' } }, on: { accept: P('retry') } },
        { use: 'button', props: { label: { word: 'quitToTitle' } }, on: { accept: P('quit') } },
      ] },
    ] }], { on: { back: [P('cancel')] } }),
    example: { place: { bind: 'load.place' }, progress: { bind: 'load.progress' }, step: { bind: 'load.step' }, tips: { bind: 'load.tips' }, ready: { bind: 'load.ready' }, error: { bind: 'load.error' }, then: { emit: 'enter' }, retry: { emit: 'retry' }, quit: { emit: 'quit' } },
  },
  'mode-select': {
    kind: 'screen', about: 'pick a way to play: the modes beside the one in focus (its art, words and players)',
    reads: 'modes: [{ id, name, about, players, then, disabled? }]', emits: 'the picked mode\'s then',
    params: ['title', 'modes'],
    node: screen({ title: P('title'), place: 'full' }, [{ use: 'split', children: [
      { use: 'window', props: { title: { word: 'modes' } }, children: [{ use: 'list', id: 'modes', props: { rows: P('modes'), row: { use: 'stack', props: { dir: 'row', align: 'apart' }, children: [txt(I('name'), 'heading'), { use: 'badge', props: { value: I('players') } }] } }, on: { accept: I('then') } }] },
      { use: 'window', children: [{ use: 'stack', children: [{ use: 'image', props: { label: { pick: 'modes.name' } } }, txt({ pick: 'modes.name' }, 'title'), txt({ pick: 'modes.about' }), { use: 'stat', props: { label: { word: 'players' }, value: { pick: 'modes.players' } } }] }] },
    ] }, back]),
    example: { title: 'Play', modes: { bind: 'modes' } },
  },
  'pick-screen': {
    kind: 'screen', about: 'one choice before a level (a difficulty, a character, a squad, a kit), one screen a choice: what is asked and how far along the choices it is, what was chosen before it, the rows beside the one in focus (its words, its figures); `faces` lays the rows as a grid of faces (`columns` of them), a row with `art` its picture, large; a row that cannot be taken says why; a choice of several marks its rows and is confirmed; `halves` a choice of two with pictures (a hero or a co-star): the frame shared between them, each side its picture whole with its name and words, chosen by its side; `popup` the question of a pick asked in a modal over the pick before it (`under`: that pick\'s rows, its choice marked, drawn behind and not to be moved through), its rows the modal\'s',
    reads: 'title, ask, hint, step, steps, chosen: [{ label, value }], rows: [{ id, name, tag?, gun? (drawn as its wireframe), art? (its picture, an image address), about?, stats?: [{ label, value, max }], mark?, disabled?, why?, then }], faces, halves, columns, many, short, shortWhy, why, popup, popupHint, under: [{ name, art?, mark? }], confirm', emits: 'a row\'s then; confirm on continue (a choice of several)',
    params: ['title', 'ask', 'hint', 'step', 'steps', 'chosen', 'rows', 'faces', 'halves', 'columns', 'many', 'short', 'shortWhy', 'why', 'popup', 'popupHint', 'under', 'confirm'],
    node: screen({ title: P('title'), place: 'full' }, [{ use: 'stack', props: { gap: 'loose' }, children: [
      // what is asked, and how far along the choices this one is
      { use: 'stack', props: { dir: 'row', align: 'apart', fit: 'wrap' }, children: [
        { use: 'stack', props: { gap: 'tight', align: 'start' }, children: [txt(P('ask'), 'title'), { use: 'text', props: { value: P('hint'), role: 'label' }, when: P('hint') }] },
        { use: 'pips', props: { value: P('step'), max: P('steps'), label: { word: 'choices' } }, when: P('steps') },
      ] },
      // what was chosen before it
      { use: 'each', props: { dir: 'row', rows: P('chosen'), row: { use: 'badge', props: { value: { format: '{label} · {value}' }, variant: 'muted' } } } },
      // why the game sent the player back here (a load that failed, a choice that cannot stand)
      { use: 'text', props: { value: P('why'), role: 'label', tone: 'miss' }, when: P('why') },
      // (behind a popup: the pick before it as it was, its choice marked, still and not moved through)
      { use: 'each', when: P('popup'), props: { dir: 'row', rows: P('under'), row: { use: 'window', children: [{ use: 'stack', props: { align: 'center', gap: 'normal' }, children: [
        { use: 'portrait', props: { name: I('name'), size: 'xl', src: I('art'), caption: false }, when: I('art') },
        txt(I('name'), 'display'),
        { use: 'badge', props: { value: I('mark'), variant: 'strong' }, when: I('mark') },
      ] }] } } },
      // (a choice of two halves the frame: each side its picture, its name and its words, taken by its side)
      { use: 'grid', id: 'rows', when: P('halves'), props: { variant: 'halves', cells: P('rows'), columns: 2, cell: { use: 'stack', props: { align: 'center', gap: 'normal' }, children: [
        { use: 'portrait', props: { name: I('name'), size: 'xl', src: I('art'), caption: false } },
        txt(I('name'), 'display'),
        { use: 'text', props: { value: I('about') }, when: I('about') },
      ] } }, on: { accept: I('then') } },
      { use: 'stack', unless: P('popup'), children: [{ use: 'split', unless: P('halves'), props: { ratio: 'even' }, children: [
        { use: 'window', props: { title: { word: 'choose' } }, children: [
          { use: 'list', id: 'rows', unless: P('faces'), props: { rows: P('rows'), row: { use: 'stack', props: { dir: 'row', align: 'apart' }, children: [
            // (a row that is a gun is drawn as its wireframe beside its name: a picture before a word)
            { use: 'stack', props: { dir: 'row', gap: 'normal', align: 'center' }, children: [
              { use: 'magazine', props: { gun: I('gun'), rounds: 0 }, when: I('gun') },
              { use: 'stack', props: { gap: 'tight', align: 'start' }, children: [txt(I('name'), 'heading'), { use: 'text', props: { value: I('tag'), role: 'caption' }, when: I('tag') }] },
            ] },
            { use: 'badge', props: { value: I('mark'), variant: 'strong' }, when: I('mark') },
          ] } }, on: { accept: I('then') } },
          { use: 'grid', id: 'rows', when: P('faces'), props: { cells: P('rows'), columns: P('columns'), cell: { use: 'stack', props: { align: 'center', gap: 'tight' }, children: [
            { use: 'portrait', props: { name: I('name'), size: 'm' }, unless: I('art') },
            // (a face with its picture: large, the picture in it)
            { use: 'portrait', props: { name: I('name'), size: 'l', src: I('art') }, when: I('art') },
            { use: 'badge', props: { value: I('mark'), variant: 'strong' }, when: I('mark') },
          ] } }, on: { accept: I('then') } },
        ] },
        // the one in focus: who or what it is, its words, its figures
        { use: 'window', children: [{ use: 'stack', children: [
          // (a tall frame has no room for the face twice, nor for the figures: the grid's is the face, the words say it)
          // (nor where its face is its picture, drawn large in the grid already)
          { use: 'stack', unless: { pick: 'rows.art' }, children: [{ use: 'portrait', props: { name: { pick: 'rows.name' }, size: 'l', caption: false }, when: P('faces'), unless: { frame: 'portrait' } }] },
          txt({ pick: 'rows.name' }, 'title'),
          { use: 'text', props: { value: { pick: 'rows.tag' }, role: 'label' }, when: { pick: 'rows.tag' } },
          { use: 'text', props: { value: { pick: 'rows.about' } }, when: { pick: 'rows.about' } },
          { use: 'each', props: { rows: { pick: 'rows.stats' }, row: { use: 'bar', props: { label: I('label'), value: I('value'), max: I('max') } } }, when: { pick: 'rows.stats' }, unless: { frame: 'portrait' } },
        ] }] },
      ] }] },
      { use: 'stack', props: { dir: 'row' }, unless: P('popup'), children: [{ use: 'button', props: { label: { word: 'continue' }, disabled: P('short'), why: P('shortWhy') }, when: P('many'), on: { accept: P('confirm') } }, back] },
    ] },
    // THE POPUP: a pick asked over the one before it, its question, its rows (each its name and what it means); back
    // closes it onto the pick under it
    { use: 'window', props: { variant: 'popup' }, when: P('popup'), children: [{ use: 'stack', props: { gap: 'normal' }, children: [
      txt(P('popup'), 'title'),
      { use: 'text', props: { value: P('popupHint'), role: 'label' }, when: P('popupHint') },
      { use: 'list', id: 'rows', props: { rows: P('rows'), row: { use: 'stack', props: { gap: 'tight', align: 'start' }, children: [txt(I('name'), 'heading'), { use: 'text', props: { value: I('about'), role: 'caption' }, when: I('about') }] } }, on: { accept: I('then') } },
    ] }] }]),
    example: { title: 'The Vale', ask: 'Choose your squad', hint: 'Two go in. The rest hold the gate.', step: 2, steps: 3, chosen: [{ label: 'Difficulty', value: 'Hard' }], rows: { bind: 'pick.rows' }, faces: true, many: true, short: { bind: 'pick.short' }, shortWhy: 'Pick at least one', why: '', confirm: { emit: 'pick:confirm' } },
  },
  'character-select': {
    kind: 'screen', about: 'pick a fighter: the roster as a grid, each couch seat with its own cursor (P1, P2…) and its own panel showing the fighter it is on',
    reads: 'roster: [{ id, name, role, stats: [{ label, value, max }] }], seats, players: [{ seat, label }] (a panel each)', emits: '{ emit: pick, seat, id } as a seat accepts',
    params: ['title', 'roster', 'seats', 'players'],
    node: screen({ title: P('title'), place: 'full', seats: P('seats') }, [{ use: 'split', props: { ratio: 'even' }, children: [
      { use: 'window', props: { title: { word: 'roster' } }, children: [{ use: 'grid', id: 'roster', props: { cells: P('roster'), columns: 3, cell: { use: 'stack', props: { align: 'center', gap: 'tight' }, children: [{ use: 'portrait', props: { name: I('name'), size: 'm' } }, txt(I('role'), 'caption')] } }, on: { accept: { emit: 'pick', seat: { seat: true }, id: I('id') } } }] },
      { use: 'each', props: { dir: 'row', rows: P('players'), row: { use: 'window', props: { title: I('label') }, children: [{ use: 'stack', children: [
        { use: 'portrait', props: { name: { pick: { format: 'roster@{seat}.name' } }, size: 'l' } }, txt({ pick: { format: 'roster@{seat}.role' } }, 'label'),
        { use: 'each', props: { rows: { pick: { format: 'roster@{seat}.stats' } }, row: { use: 'bar', props: { label: I('label'), value: I('value'), max: I('max') } } } },
      ] }] } } },
    ] }, legend(['accept', 'pick'], ['back', 'back'])]),
    example: { title: 'Choose your fighter', roster: { bind: 'roster' }, seats: 2, players: [{ seat: 1, label: 'Player 1' }, { seat: 2, label: 'Player 2' }] },
  },
  'arena-select': {
    kind: 'screen', about: 'pick where to play: one arena at a time (left and right), its preview and figures, or a random one',
    reads: 'arenas: [{ id, name, about, size, players, then }], value (the arena chosen, set by left and right)', emits: '{ set: <value>, to: id } as it turns; the arena\'s then on accept',
    params: ['title', 'arenas', 'value'],
    node: screen({ title: P('title'), place: 'center' }, [{ use: 'window', children: [{ use: 'stack', children: [
      { use: 'carousel', id: 'arena', props: { items: P('arenas'), value: P('value'), item: { use: 'stack', children: [
        { use: 'image', props: { label: I('name') } }, txt(I('name'), 'title'), txt(I('about')),
        { use: 'stack', props: { dir: 'row', gap: 'tight' }, children: [{ use: 'badge', props: { value: I('size') } }, { use: 'badge', props: { value: { format: '{players} {@playersCount}' } } }] },
      ] } }, on: { accept: I('then') } },
      { use: 'stack', props: { dir: 'row' }, children: [{ use: 'button', props: { label: { word: 'random' } }, on: { accept: { emit: 'arena:random' } } }, back] },
    ] }] }]),
    example: { title: 'Choose an arena', arenas: { bind: 'arenas' }, value: { bind: 'arena' } },
  },
  'pause-menu': {
    kind: 'screen', about: 'the pause over the held game, read as a game\'s and not a dialog: the world veiled behind (the theme\'s backdrop), PAUSED large at the left with where you are under it, the menu at a title\'s size (resume, then what the game offers: party, options, quit), and what the run stands at, bare at the right (the level, the time, the task); back resumes',
    reads: 'title, sub (where you are), items: [{ label, then, disabled? }], aside?: [{ label, value }] (what the run stands at; none, no column)', emits: 'each item\'s then (back resumes: the stack closes)',
    params: ['title', 'sub', 'items', 'aside'],
    node: screen({ title: P('title'), layer: 'modal', place: 'left' }, [
      { use: 'window', props: { variant: 'ghost' }, children: [{ use: 'stack', children: [
        { use: 'text', props: { value: P('sub'), role: 'label' }, when: P('sub') },
        { use: 'list', id: 'pause', props: { rows: P('items'), variant: 'menu' }, on: { accept: I('then') } },
      ] }] },
      { use: 'region', props: { at: 'right', variant: 'bare' }, when: P('aside'), children: [{ use: 'stack', props: { gap: 'loose', align: 'end' }, children: [{ use: 'each', props: { rows: P('aside'), row: { use: 'stack', props: { gap: 'tight', align: 'end' }, children: [{ use: 'text', props: { value: I('label'), role: 'caption' } }, { use: 'text', props: { value: I('value'), role: 'heading' } }] } } }] }] },
      legend(['accept', 'pick'], ['back', 'resume']),
    ]),
    example: { title: 'Paused', sub: 'Level 2 · The Lane', aside: [{ label: 'Time', value: '4:12' }, { label: 'Objective', value: 'Clear the lane' }], items: [{ label: 'Resume', then: { close: true } }, { label: 'Party', then: { open: 'party' } }, { label: 'Options', then: { open: 'options' } }, { label: 'Save', disabled: true }, { label: 'Quit to title', then: { emit: 'quit' } }] },
  },
  'options-screen': {
    kind: 'screen', about: 'options in sections (video, audio, controls, gameplay, accessibility): each field a toggle, cycler, slider or keybind bound to the var it sets; the game\'s language picked under them when it ships more than one',
    reads: 'sections: [{ label, fields: [{ kind, label, var, options?, min?, max?, step?, keys? }] }]', emits: '{ set: <var>, to } on each change; reset',
    params: ['title', 'sections'],
    node: screen({ title: P('title'), layer: 'modal', place: 'center' }, [{ use: 'window', children: [{ use: 'stack', children: [
      { use: 'tabs', props: { pages: P('sections'), page: { use: 'each', props: { rows: I('fields'), row: { use: 'field', props: { kind: I('kind'), label: I('label'), value: { bind: I('var') }, options: I('options'), min: I('min'), max: I('max'), step: I('step'), keys: I('keys') } } } } } },
      // the game's language, when it ships more than one (the picker draws nothing for one)
      { use: 'language' },
      { use: 'stack', props: { dir: 'row' }, children: [{ use: 'button', props: { label: { word: 'resetDefaults' } }, on: { accept: { emit: 'options:reset' } } }, back] },
    ] }] }, legend([['left', 'right'], 'change'], [['tabPrev', 'tabNext'], 'tabs'], ['back', 'back'])]),
    example: { title: 'Options', sections: [
      { label: 'Audio', fields: [{ kind: 'toggle', label: 'Sound', var: 'settings.sound' }, { kind: 'toggle', label: 'Music', var: 'settings.music' }, { kind: 'slider', label: 'Volume', var: 'settings.volume', min: 0, max: 10, step: 1 }] },
      { label: 'Video', fields: [{ kind: 'slider', label: 'Field of view', var: 'settings.fov', min: 60, max: 110, step: 5 }, { kind: 'toggle', label: 'Screen shake', var: 'settings.shake' }] },
      { label: 'Gameplay', fields: [{ kind: 'cycler', label: 'Difficulty', var: 'settings.difficulty', options: ['Easy', 'Normal', 'Hard'] }] },
      { label: 'Access', fields: [{ kind: 'toggle', label: 'Subtitles', var: 'settings.subtitles' }, { kind: 'cycler', label: 'Text size', var: 'settings.text', options: ['Small', 'Medium', 'Large'] }] },
    ] },
  },
  'controls-screen': {
    kind: 'screen', about: 'what each action is bound to, keys and pad, a clash marked; accept asks the host to capture a new binding',
    reads: 'actions: [{ action, label, keys, conflict? }] (controls/mana-controls.js controlsRows: a scheme as the controls kernel labels it)', emits: '{ remap: <action> } on accept; controls:reset',
    params: ['title', 'actions'],
    node: screen({ title: P('title'), layer: 'modal', place: 'center' }, [{ use: 'window', children: [{ use: 'stack', children: [
      { use: 'stack', props: { dir: 'row', align: 'apart' }, children: [txt({ word: 'action' }, 'heading'), txt({ word: 'keysPad' }, 'heading')] },
      { use: 'each', props: { rows: P('actions'), row: { use: 'keybind', props: { label: I('label'), keys: I('keys'), conflict: I('conflict') }, on: { accept: { remap: I('action') } } } } },
      { use: 'stack', props: { dir: 'row' }, children: [{ use: 'button', props: { label: { word: 'resetDefaults' } }, on: { accept: { emit: 'controls:reset' } } }, back] },
    ] }] }, legend(['accept', 'rebind'], ['back', 'back'])]),
    example: { title: 'Controls', actions: { bind: 'controls' } },
  },
  'confirm-dialog': {
    kind: 'screen', about: 'a question and its answers (quit without saving? overwrite?): a destructive answer is never the first',
    reads: 'ask, choices: [{ label, then }]', emits: 'the answer\'s then',
    params: ['title', 'ask', 'choices'],
    node: screen({ layer: 'modal', place: 'center' }, [{ use: 'window', props: { title: P('title') }, children: [{ use: 'stack', children: [txt(P('ask')), thenList(P('choices'))] }] }]),
    example: { title: 'Quit to title', ask: 'Progress since the last save will be lost.', choices: [{ label: 'Keep playing', then: { back: true } }, { label: 'Quit', then: { emit: 'quit' } }] },
  },
  'results-screen': {
    kind: 'screen', about: 'the end of a run (victory, defeat, a level cleared), in sequence: the outcome slams in, its figures rise and count up one after another, the rank is stamped on, then what next; accept while it counts lands every figure at once',
    reads: 'outcome, stats: [{ label, value }], rank, items: [{ label, then }], bare (no figures and no rank: no window for them)', emits: 'each item\'s then',
    params: ['outcome', 'stats', 'rank', 'items', 'bare'],
    node: screen({ layer: 'modal', place: 'center' }, [{ use: 'stack', props: { align: 'center', gap: 'loose' }, children: [
      { use: 'banner', props: { value: P('outcome') } },
      { use: 'window', unless: P('bare'), children: [{ use: 'stack', children: [{ use: 'each', props: { rows: P('stats'), row: { use: 'stat', props: { label: I('label'), value: I('value'), count: true } } } }, { use: 'divider', when: P('rank') }, { use: 'stack', props: { dir: 'row', align: 'apart' }, when: P('rank'), children: [txt({ word: 'rank' }, 'heading'), { use: 'badge', props: { value: P('rank'), variant: 'stamp' } }] }] }] },
      { use: 'window', props: { variant: 'ghost' }, children: [thenList(P('items'), { variant: 'menu' })] },
    ] }]),
    example: { outcome: { bind: 'results.outcome' }, stats: { bind: 'results.stats' }, rank: { bind: 'results.rank' }, items: [{ label: 'Continue', then: { emit: 'continue' } }, { label: 'Retry', then: { emit: 'retry' } }, { label: 'Quit', then: { emit: 'quit' } }] },
  },
  'save-screen': {
    kind: 'screen', about: 'save or load slots: each slot\'s place, time played and level',
    reads: 'slots: [{ name, place, time, level, then }]', emits: 'the slot\'s then (save:<n> / load:<n>)',
    params: ['title', 'slots'],
    node: screen({ title: P('title'), layer: 'modal', place: 'center' }, [{ use: 'window', children: [{ use: 'stack', children: [
      { use: 'list', props: { rows: P('slots'), row: { use: 'stack', props: { dir: 'row', align: 'apart' }, children: [{ use: 'stack', props: { gap: 'tight' }, children: [txt(I('name'), 'heading'), txt({ format: '{place} · {time}' }, 'caption')] }, { use: 'badge', props: { value: { format: '{@lv} {level}' } } }] } }, on: { accept: I('then') } },
      back,
    ] }] }]),
    example: { title: 'Load', slots: { bind: 'saves' } },
  },
};
