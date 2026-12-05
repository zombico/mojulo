/**
 * REALITY: how it looks and how its assets are made. The geocube's facet.
 *
 * A facet is data. Each setting either names a SOURCE (a table in the tree whose keys are the values; the registry
 * reads it live, read-sources.js) or lists its VALUES by hand, each with a status and a note. Statuses:
 *   built    a general module makes it today
 *   local    it exists inside one game only: a mine, not a capability
 *   partial  part of it exists; the note says what is missing
 *   absent   nothing makes it yet
 * `lowers` names the module that makes a value. See ../cosmos.js for how a cosmos cube reads a facet.
 */
import { ERAS, ERA_IDS, eraCastConventions } from '../../era/eras.js';
import { FILLS } from '../../gameworld/side-map/fills.js';

function castStatus(id) {
  const planned = eraCastConventions(id).filter((c) => c.status === 'planned').map((c) => c.id);
  // (a convention made for part of the cast says which, after the planned ones)
  const partial = eraCastConventions(id).filter((c) => c.status === 'partial').map((c) => `${c.id} (${c.note})`);
  // (priced 11-10: the cast's conventions still planned are one large piece of work, and no cast is drawn in an era its
  // world is not: the sweep builds the era's world with it)
  return planned.length || partial.length
    ? { status: 'partial', effort: 'L', requires: [`reality.era=${id}`], lowers: 'lib/graph/era/cast-density.js', note: `the body is built, its density set by the target${planned.length ? `; planned: ${planned.join(', ')}` : ''}${partial.length ? `; partial: ${partial.join('; ')}` : ''}` }
    : { status: 'built', lowers: 'lib/graph/era/cast-density.js', note: 'its density set by the target' };
}

export const REALITY = Object.freeze({
  id: 'reality',
  asks: 'how does it look, and how are its assets made?',
  settings: {
    // the look's generation (era/eras.js), drawn at the target's resolution; how dense is the target's, not the era's
    // (priced 11-10: an era short of built is the form render reaching every surface a level draws: large)
    era: { values: Object.fromEntries(ERA_IDS.map((id) => [id, ERAS[id].world.status === 'built' ? ERAS[id].world : { ...ERAS[id].world, effort: 'L' }])) },
    // the cast in the same era (era/cast-density.js): built where its body is, partial while conventions are planned
    cast: { values: Object.fromEntries(ERA_IDS.map((id) => [id, castStatus(id)])) },
    look: {
      source: { module: 'lib/graph/era/sixth-gen.js', table: 'SIXTH_GEN_LOOKS' },
      // priced 10-25 (the comic hero pack): the comic page as a look. The parts exist and no look names them: the geocube's
      // `cel` register (colour-register.js: three bands, an outline, inked creases), effect-style's ink and echoes, the
      // color theorist's palette; a look row that composes them is the gap, by day and by night
      planned: {
        'comic-day': { status: 'absent', effort: 'M', pkg: 'comic-look', note: 'a sixth-gen look on the cel register: an ink outline, three bands, a bold two-ramp palette, a flat noon sky; the halftone is not promised' },
        'comic-night': { status: 'absent', effort: 'S', pkg: 'comic-look', requires: ['reality.look=comic-day'], note: 'the comic look by night: the same ink and bands, a city-night palette, rim light on the cast' },
      },
    },
    // (11-24, the city museum: its gallery wings' kit)
    kit: { source: { module: 'lib/graph/era/stage.js', table: 'STAGE_KITS', since: { 'gothic-ashlar': '2026-11-11', 'bay-gallery': '2026-11-24' } } },
    medium: {
      values: {
        '3d': { status: 'built', lowers: 'lib/graph/scene/scene-three.js' },
        // built 10-12: a world's `pixel` (a gameworld's style.pixel) draws the page small and blows it up unsmoothed
        // built 12-05: its lens (style.pixel { … }, scene/pixel-lens.js): whole-number scale, one held palette, bodies outlined
        pixel: { status: 'built', lowers: 'lib/graph/scene/scene-three.js', note: 'the World page drawn small and blown up without smoothing (style.pixel: 2 to 8); its lens (style.pixel: {}) at about 180 lines scaled by a whole number, one palette held (the set\'s and the bodies\' read apart), the bodies outlined, the camera in whole pixels; true 2D sprite levels are another thing' },
        // built 10-19 (mobile genres): a 2D board game on a pixelizer reducer (create_pixelizer_game): one page, no world
        board: { status: 'built', lowers: 'lib/graph/pixelizer/pixelizer-games.js', note: 'a 2D board or falling-blocks game on a pixelizer reducer (falling blocks, match-3, the match-3 saga): one page, no world or level audit' },
      },
    },
    climate: { source: { module: 'lib/graph/weather/weather.js', table: 'CLIMATES' } },
    // how the effects are drawn and timed (gameworld/juice.js, scene/juice-style.js: a world's `juice`): the register the
    // attacks, blasts, puffs and a battle's beats are composed in, by the game type's flavor. Absent, nothing is laid
    juice: { source: { module: 'lib/graph/scene/juice-style.js', table: 'JUICE_REGISTERS', since: { anime: '2026-11-03', western: '2026-11-03' } } },
    // the look laid over every frame of a game's levels (11-02 the impact cam and the grade; gameworld/grade.js: a world's
    // `grade`), the base its moments' looks push from and return to
    grade: {
      values: {
        none: { status: 'built', note: 'the frames as the renderer draws them' },
        graded: { status: 'built', since: '2026-11-02', lowers: 'lib/graph/gameworld/grade.js', note: 'a world\'s grade over every level: a word (film, noir, bleach, vivid, pastel, cold, warm, night), dials, or the register\'s own (anime drawn vivid, western on film); a tempo moment\'s look pushes from it and returns' },
      },
    },
    // the game's own screens (the interface department; its runtime is mana-ui, lib/mana-ui: one runtime every game's UI
    // is to run on, greybox first, a theme a layer over it). What runs on it today, and what is still its old DOM
    interface: {
      multi: true,
      values: {
        hud: { status: 'built', lowers: 'lib/graph/scene/channels/events.js', note: 'a level\'s HUD, its talk menus, quest log and pause, drawn by the page as they always were' },
        // built 11-07 (a HUD that reads as a game): a mana-ui theme laid over the level\'s HUD as a sheet
        'hud-look': { status: 'built', since: '2026-11-07', lowers: 'lib/mana-ui/theme.js', note: 'a world\'s hud: a mana-ui theme preset its levels\' HUD wears (a bare HUD\'s parts on the scene itself, no cards); a sheet over the old HUD, not mana-ui components' },
        // built 11-05 (the front): the game's title over its cover, its menu, options, credits and end
        front: { status: 'built', since: '2026-11-05', lowers: 'lib/graph/game/play-front.js', note: 'a world\'s front: the title over a cover, the menu, options, credits and the end card' },
        // built 11-09 (the shell on mana-ui): the shell's screens as mana-ui compositions in the world's look
        themed: { status: 'built', since: '2026-11-09', requires: ['reality.interface=front'], lowers: 'lib/graph/game/play-shell-mana.js', note: 'a world\'s ui: the shell\'s attract, title, level list, options, results and loading screens on mana-ui, in the world\'s look (its guide lowered to a theme: type on a frame sized by the screen and the seat, a halo over the world, a legend bar, lean, transitions, sound cues), in its languages' },
        // partial 11-06 (the RPG on mana-ui; 11-09 the brawl yard, the fighter\'s lab): some games\' own screens run on
        // mana-ui; a level\'s HUD, talk, quest log and pause do not yet
        'in-game': { status: 'partial', effort: 'M', pkg: 'game-ui', lowers: 'lib/graph/playscape/rpg/rpg-ui.js', note: 'screens inside play on mana-ui: the RPG\'s battles, party menu, shops and inn, the brawler\'s readouts, the fighter\'s select and lab, a broadcast\'s menus, a mission\'s briefing, HUD, pause and debrief (gameworld/mission-mana.js), the strategy boards, the board-game tables and the holo arena (11-10), the practice, work and game rooms\' menu (the shell\'s pause, 11-13); since 11-13 a level\'s own HUD rows on a world that says `ui` (game/hud-mana.js, one host a level page), a course\'s HUD, the pause button and the touch pad (11-14), a turn\'s picks; a metroidvania box\'s and a side map\'s HUD, banners, minimap and pause map in their looks, heard (11-24, 11-25), a frame\'s hangar (11-24); a level\'s talk menus and its quest log are still the page\'s own DOM, and a world with no `ui` keeps the page\'s HUD' },
      },
    },
    // what a game sounds like. A quick game says its music and its effects; a gameworld's `sound` (11-13) lays the sound
    // sheet on every level it builds, the SFX shelf read by word, and its `music` (11-13) scores every level, fight, boss
    // and cinematic from the cue sheet on one identity; a played city's streets on ambient beats (11-16)
    sound: {
      multi: true,
      values: {
        none: { status: 'built', note: 'silent, as a world is until it says otherwise' },
        score: { status: 'built', since: '2026-11-13', lowers: 'lib/graph/gameworld/cue-sheet.js', note: 'the score by request (a gameworld\'s `music`): the title, the menus, each level\'s place, a level\'s fights and its boss, each cinematic and the outcomes answered with a cue on the game\'s one identity (beats/field-score.js scoreIdentity) in the audio direction\'s style and cast (audio-direction.js); a played city on ambient beats and a chase as the law comes (cityScore, 11-16); a quick game\'s field score by its place and play (beats/score-suggest.js). The generators have no title theme and no cue that ends yet: those requests take stand-ins' },
        sfx: { status: 'built', since: '2026-11-13', lowers: 'lib/graph/gameworld/sound-sheet.js', note: 'the sound sheet (a gameworld\'s `sound`): every weapon of the arsenal by the move\'s weight, the guard\'s block, parry and break, guns by cartridge on the shooter levels, each foe\'s attack, hurt and fall in its voice, a ride\'s engine by its speed, a played city\'s car (11-16); a quick game\'s palette (beats/sfx-palettes.js). Not on the sheet yet: a dogfight\'s craft, guns picked up off the floor, the bots\' guns, a rocket\'s blast' },
        shelf: { status: 'built', since: '2026-11-13', lowers: 'lib/graph/sfx-shelf/roster.js', note: 'the SFX shelf: a sound a row under the words people say, built from gesture layers and held voices, a realistic style, a mixer that places a cue by distance in one space; read by the practice, platform and combat rooms, the mount lane and the fighter, and by every level of a game on the sound sheet (gameworld/sound-sheet.js levelSheet), the stage\'s bed with it' },
      },
    },
    // the game's colour (11-13, gameworld/colour.js, docs/colour.md): the bridge from a game to the colour theorist. The
    // cast is read as FIGURES on the ground they stand on and solved clear of it (color-theorist/figures.js); the land is
    // oriented by a DIRECTION (color-theorist/directions.js COLOUR_DIRECTIONS: where value and chroma are spent, never a
    // hue). Each is a patch the colour book offers (/bible?book=colour); the pick is the eyes gate's. Absent, the kit's or
    // the look's own colours, or the palette the world names (style.palette).
    // (The directions are hand values, not a source: their table loads the palette solver, whose imports come back round
    // to this registry. registry.test.js holds them to the table, so a new direction is a row there and a value here)
    colour: {
      multi: true,
      values: {
        figures: { status: 'built', since: '2026-11-13', lowers: 'lib/graph/gameworld/colour.js', note: 'the cast painted clear of the ground it stands on and of each other, for every eye: the hero\'s garment in the world\'s accent, a kin foe\'s coat moved in value and chroma inside its hue family, a pack\'s mark in the second accent; measured for any gameworld (design_game\'s colour step), written as a patch, laid once when the sentence door stores a game; a crew\'s dress, a beast\'s coat and a quick game\'s rolled people are not read yet' },
        'quiet-land': { status: 'built', since: '2026-11-13', lowers: 'lib/graph/color-theorist/directions.js', note: 'a colour direction: the land grouped into three bands of value and taken down in chroma, so colour is spent on who walks it, the cast solved against the land that makes; a patch on the palette\'s spec, never a hue; the action RPG\'s from a sentence' },
        'kit-card': { status: 'built', since: '2026-11-14', lowers: 'lib/graph/color-theorist/directions.js', note: 'a colour direction: the land given back to its kit\'s card, the card\'s own colours as the palette the theorist solves the cast against; a patch on the palette\'s spec; a world whose kit has a card' },
        dusk: { status: 'built', since: '2026-11-13', lowers: 'lib/graph/color-theorist/directions.js', note: 'a colour direction: a colour script across the levels, day into night, each place its own light and the last the darkest; a world of two levels or more' },
      },
    },
    // the frame finished over the baked light (11-11 the World page's light, scene/page-light.js: a world recipe's
    // `light.finish`, opt-in on a painted page and no byte where it is not asked; a page drawn as form takes it unless it
    // says otherwise): one light record every lit channel reads, the sky in a specular face, bloom over a frame with
    // headroom, emitters drawn past white. The grade is laid over it as before. Priced whole: what the theme left open
    // (exposure that adapts, water under the finish) and the word a designed gameworld lacks
    finish: {
      values: {
        none: { status: 'built', note: 'the frame as the bake draws it' },
        finished: { status: 'partial', effort: 'M', lowers: 'lib/graph/scene/page-light.js', note: 'a world\'s light.finish: a specular face reflects the page\'s sky beside its highlight, what is past white blooms, and a lit window, a lamp\'s face, a sign, the sun\'s disc and a fire are drawn past white; a level drawn as form takes it by default, a painted one only where its own recipe asks: a designed gameworld has no word that lays it on its levels; exposure that adapts and water under the finish are not built (a room\'s own capture and a wet floor are the form render\'s: reality.era=gen-7)' },
      },
    },
    // partial 11-12 (a room's condition, era/condition.js): a place's state of repair as the word people say for it. One
    // word sets together what has come down and lies where it rests (era/skandart.js), how far its surfaces have
    // weathered, whether anyone still sweeps, and how far a kit's own story of decay went. A stage recipe's word: no key
    // of a designed game's level carries it, nor a place's wetness (era/wetness.js) or a room's own daylight, the join
    // the board names, priced as one package
    // absent 11-17 (the traditional side-scroller map): what a side map's closed parts are painted as, by place: the look
    // the cube owns (a level form's look is reality's, through its geocube). Named and read; the painting is the gap
    fill: {
      values: {
        // (most worlds paint no side map: none, built, so the sweep's other worlds are never held up by a fill)
        none: { status: 'built' },
        ...Object.fromEntries(Object.entries(FILLS).map(([id, F]) => [id, { status: 'built', since: '2026-11-18', requires: ['space.levelForm=side-map'], lowers: 'lib/graph/gameworld/side-map/paint.js',
          note: `a side map's closed parts painted as ${F.says} (docs/side-map-principles.md): named and read (side-map/zones.js), painted on the map's build (side-map/paint.js: the fill, its slices' motifs, a big mass's middle, the edges and breaks, the threads)` }])),
      },
    },
    condition: {
      source: {
        module: 'lib/graph/era/condition.js', table: 'CONDITIONS', status: 'partial', effort: 'M', pkg: 'condition',
        note: 'a room\'s state of repair in one word (a stage recipe\'s condition), setting its debris, its weathering, its sweeping and its kit\'s decay together (a kit that answers no debris question takes the weathering alone); a world recipe\'s word: no key of a designed game\'s level carries it',
      },
    },
  },
});
