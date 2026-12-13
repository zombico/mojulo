/**
 * GET /api/sketches/[ref]/bible[?book=world|characters|feel|practice|foes|atlas|combat|sound|score|map] — serve a stored gameworld as its bible: the world bible
 * (its map, its land, its civilizations' towns and castles, each level) by default, the character bible with
 * `book=characters` when the world has a character book, the feel book with `book=feel` when it writes a feel (the stick
 * view of its controls to sample, lib/graph/gameworld/feel/book.js; `cast=female` for the other body), the practice room
 * with `book=practice` when its feel fights hand to hand (lib/graph/gameworld/practice-room-page.js: its hero and a foe
 * on its template's stage, its arsenal on the runtime the game ships; the run's own hero and foes once made, stand-ins
 * before; `cast=female` for the stand-in), the cast sheet
 * with `book=foes` when it fields foes or fights something a casting call could cast for (lib/graph/gameworld/
 * foe-cast-html.js: each made foe photographed, lib/mcp/tools/foe-portraits.js, a download included)., the sound book
 * with `book=sound` (lib/graph/gameworld/sound-book.js: the game's sound sheet, each sound a button), the score
 * book with `book=score` (lib/graph/gameworld/score-book.js: its cue sheet, each cue a button), a mission designed whole
 * with `book=briefing&mission=<id>` (its holo briefing; `edit=1` the table it is edited and approved on,
 * lib/graph/campaign/designer.js). All are drawn
 * from the recipe and kept in memory per revision (lib/sheet-cache.js), never stored. `?download=1` flips the
 * Content-Disposition.
 *
 * A building (a house, kind 'floorplan', or a store, restaurant or mall) is served as its structure book (lib/graph/structure/book-html.js): the sheets, the
 * schedules and the checks read from the recipe, the row's World framed in its Walk tab. A downloaded book leaves the
 * World out (its frame would point back at this dashboard) and says how to export one. A city plan (kind 'city') is
 * served as its plan book (lib/graph/city/plan/book-html.js). A historic scene (kind 'historic') is served as its field guide
 * (lib/graph/historic/field-guide.js): what the solver chose, the record it stands on, and the knob for each. A table game
 * (a game row, engine 'table-rpg') is served as its game book (lib/graph/table-rpg/table-rpg-book.js), in its own style or
 * `?style=<preset>`, the whole book or `?parts=party` (its characters' sheets alone; parts a comma list), its party's
 * characters photographed into it when a browser is at hand. An exhibit's catalogue (lib/graph/exhibit/catalogue.js: its
 * aims, its stops in every audience's words, its claims with their sources and the expert's sign-off) is a gallery's book,
 * and any toured or briefed exhibit's with `book=exhibit` (or when it has no other book). A film (kind 'film') is served as
 * its book (lib/graph/film/book.js: its departments, its scenes and their boards, its advice), read live.
 */

import { gameworldMapHtml, plannedMaps } from '@/lib/graph/gameworld/map-designer';
import { NextResponse } from 'next/server';

import { SketchRepository } from '@/lib/db/repositories/sketches';
import { isGameworldKind, gameworldOf } from '@/lib/graph/gameworld/gameworld-kind';
import { gameworldBibleHtml, characterBibleHtml, foeCastHtml, castable, castingCall } from '@/lib/graph/gameworld/index';
import { feelBookHtml, BOOK_CASTS } from '@/lib/graph/gameworld/feel/book';
import { combatBookHtml, BOOK_VIEWS } from '@/lib/graph/gameworld/combat/book';
import { resolveWorldScene } from '@/lib/graph/worlds/world-scene';
import { gameworldAtlasHtml, ATLAS_LOOK_IDS } from '@/lib/graph/gameworld/atlas-html';
import { colourBookHtml } from '@/lib/graph/gameworld/colour-book';
import { structureBookHtml } from '@/lib/graph/structure/book-html';
import { occupancyOf } from '@/lib/graph/structure/programs';
import { cityBookHtml } from '@/lib/graph/city/plan/book-html';
import { withSiteEdifices } from '@/lib/graph/city/plan/ref';
import { cachedPage } from '@/lib/sheet-cache';
import { historicGuideHtml } from '@/lib/graph/historic/field-guide';
import { catalogueHtml } from '@/lib/graph/exhibit/catalogue';
import { galleryRooms } from '@/lib/graph/exhibit/gallery';

/** An exhibit's or a gallery's catalogue, read from the store as it stands. */
async function catalogueOf(sketch) {
  const { exhibitLabel } = await import('@/lib/mcp/tools/create-exhibit');
  const get = (r) => SketchRepository.getByRef(r);
  const m = sketch.manifest;
  const rooms = m.kind === 'gallery'
    ? galleryRooms(m, get, { describe: exhibitLabel }).map((r) => ({ ...r, tour: get(r.ref)?.manifest?.tour ?? null, brief: get(r.ref)?.manifest?.curation ?? null }))
    : [{ title: m.tour?.title || sketch.title, label: exhibitLabel(sketch), tour: m.tour ?? null, brief: m.curation ?? null }];
  return catalogueHtml({ title: m.title || sketch.title, intro: m.intro, brief: m.curation ?? null, rooms });
}

export async function GET(request, { params }) {
  try {
    const { ref } = await params;
    const sketch = SketchRepository.getByRef(ref);
    if (!sketch) {
      return NextResponse.json({ error: `Sketch '${ref}' not found` }, { status: 404 });
    }
    const download = ['1', 'true'].includes(request.nextUrl.searchParams.get('download'));
    let html, base;
    const askedExhibit = request.nextUrl.searchParams.get('book') === 'exhibit';
    if (sketch.manifest?.kind === 'film') {
      // a film's book (lib/graph/film/book.js): its departments, its scenes with their boards, its advice, read live
      const { filmBook } = await import('@/lib/mcp/tools/film');
      html = await filmBook(sketch);
      base = `${(sketch.title || ref).trim().replace(/[^a-z0-9._-]+/gi, '-').replace(/^-+|-+$/g, '') || 'film'}-book`;
    } else if (sketch.manifest?.kind === 'gallery' || (askedExhibit && (sketch.manifest?.tour || sketch.manifest?.curation))) {
      html = await catalogueOf(sketch);
      base = `${(sketch.title || ref).trim().replace(/[^a-z0-9._-]+/gi, '-').replace(/^-+|-+$/g, '') || 'exhibit'}-catalogue`;
    } else if (occupancyOf(sketch.manifest)) {
      const lookup = (r) => { const row = SketchRepository.getByRef(r); return row ? { title: row.title } : null; };
      html = structureBookHtml({ ...sketch.manifest, title: sketch.title || sketch.manifest.title }, {
        ref, lookup, world: download ? null : { src: `/api/sketches/${encodeURIComponent(ref)}/world` },
      });
      base = (sketch.title || ref).trim().replace(/[^a-z0-9._-]+/gi, '-').replace(/^-+|-+$/g, '') || 'structure-book';
    } else if (sketch.manifest?.kind === 'city') {
      html = cityBookHtml(withSiteEdifices({ ...sketch.manifest, title: sketch.title || sketch.manifest.title }, (r) => SketchRepository.getByRef(r)?.manifest), {
        ref, world: download ? null : { src: `/api/sketches/${encodeURIComponent(ref)}/world` },
      });
      base = (sketch.title || ref).trim().replace(/[^a-z0-9._-]+/gi, '-').replace(/^-+|-+$/g, '') || 'city-plan';
    } else if (sketch.manifest?.kind === 'historic') {
      html = await cachedPage(`guide:${ref}:${sketch.updatedAt}`, () => historicGuideHtml({ ...sketch.manifest, title: sketch.title || sketch.manifest.title }, { ref }));
      base = `${(sketch.title || ref).trim().replace(/[^a-z0-9._-]+/gi, '-').replace(/^-+|-+$/g, '') || 'historic'}-field-guide`;
    } else if (sketch.manifest?.kind === 'game' && sketch.manifest.engine === 'table-rpg') {
      const { tableRpgBookOf, tableRpgPaper } = await import('@/lib/graph/table-rpg/table-rpg-manifest');
      const { tableRpgPortraits } = await import('@/lib/mcp/tools/table-rpg-portraits');
      const parts = request.nextUrl.searchParams.get('parts'), style = request.nextUrl.searchParams.get('style');
      try {
        // the party's and the cast's characters photographed on the book's paper (kept per character revision; none
        // without a browser)
        const { portraits, foes: foePortraits, items: itemPortraits } = await tableRpgPortraits(sketch.manifest, { paper: tableRpgPaper(sketch.manifest, style ? { style } : {}) });
        html = tableRpgBookOf(sketch.manifest, { title: sketch.title, portraits, foePortraits, itemPortraits, ...(parts ? { parts: parts.split(',') } : {}), ...(style ? { style } : {}) }).html;
      } catch (err) {
        return NextResponse.json({ error: err.message }, { status: 400 });
      }
      base = `${(sketch.title || ref).trim().replace(/[^a-z0-9._-]+/gi, '-').replace(/^-+|-+$/g, '') || 'table-game'}${parts ? `-${parts.replace(/,/g, '-')}` : '-book'}`;
    } else if (isGameworldKind(sketch.manifest?.kind)) {
      const world = gameworldOf(sketch.manifest);
      const book = request.nextUrl.searchParams.get('book') ?? 'world';
      if (!['world', 'characters', 'feel', 'practice', 'foes', 'atlas', 'combat', 'colour', 'sound', 'score', 'map', 'facilities', 'briefing', 'script'].includes(book)) return NextResponse.json({ error: "book is 'world', 'characters', 'feel', 'practice', 'foes', 'atlas', 'combat', 'colour', 'sound', 'score', 'map', 'facilities', 'briefing' or 'script'" }, { status: 400 });
      // the practice room (lib/graph/gameworld/practice-room-page.js): its feel played on the runtime the game ships
      if (book === 'practice') {
        // (which rooms the world has, practice.js: the action room, the platform room, the mount lane; `room` picks one,
        // the first by default)
        const { practiceFor, PRACTICE_ROOMS } = await import('@/lib/graph/gameworld/practice');
        const door = practiceFor(world);
        if (!door.rooms.length) return NextResponse.json({ eligible: false, reason: door.why }, { status: 422 });
        const room = request.nextUrl.searchParams.get('room') ?? door.rooms[0];
        if (!PRACTICE_ROOMS[room]) return NextResponse.json({ error: `room is ${Object.keys(PRACTICE_ROOMS).join(', ')}` }, { status: 400 });
        if (!door.rooms.includes(room)) return NextResponse.json({ eligible: false, reason: `this world has no ${PRACTICE_ROOMS[room].name.replace(/^The /, '').toLowerCase()} (it has ${door.rooms.join(', ')})` }, { status: 422 });
        // (the work room's and the game room's worker is a mascot, its cast a mascot form: work-room.js WORK_CASTS; the
        // other rooms' a body)
        const W = room === 'work' || room === 'room' ? await import('@/lib/graph/gameworld/work-room') : null;
        const casts = W ? W.WORK_CASTS : ['male', 'female'];
        const cast = request.nextUrl.searchParams.get('cast') ?? (W ? W.WORK_CAST : 'male');
        if (!casts.includes(cast)) return NextResponse.json({ error: `cast is ${casts.join(' or ')}` }, { status: 400 });
        // (the work room's movement: a feel template from the presets, the world's own by default)
        const feel = room === 'work' || room === 'room' ? request.nextUrl.searchParams.get('feel') : null;
        if (feel !== null) { const { POLES } = await import('@/lib/graph/gameworld/feel/cards'); if (!POLES[feel]) return NextResponse.json({ error: `feel is one of ${Object.keys(POLES).join(', ')}` }, { status: 400 }); }
        // (and their dress: a trade, gameroom/dress.js DRESSES, or 'none' for the greybox)
        const dressAsked = room === 'work' || room === 'room' ? request.nextUrl.searchParams.get('dress') : null;
        if (dressAsked !== null && dressAsked !== 'none') { const { DRESSES } = await import('@/lib/graph/gameroom/dress'); if (!DRESSES[dressAsked]) return NextResponse.json({ error: `dress is one of ${Object.keys(DRESSES).join(', ')}, or none` }, { status: 400 }); }
        const dress = dressAsked === null ? null : dressAsked === 'none' ? false : dressAsked;
        // (and their area: a trade's, gameroom/area.js AREAS, or 'none' for the conceptual plane)
        const areaAsked = room === 'work' || room === 'room' ? request.nextUrl.searchParams.get('area') : null;
        if (areaAsked !== null && areaAsked !== 'none') { const { AREAS } = await import('@/lib/graph/gameroom/area'); if (!AREAS[areaAsked]) return NextResponse.json({ error: `area is one of ${Object.keys(AREAS).join(', ')}, or none` }, { status: 400 }); }
        const area = areaAsked === null ? undefined : areaAsked === 'none' ? false : areaAsked;
        // (the game room composed for one fight: one the world keeps by name, a kind of gameroom/fight.js FIGHT_KINDS, or
        // 'none' for the room as it is; its seed)
        const fightAsked = room === 'room' ? request.nextUrl.searchParams.get('fight') : null;
        if (fightAsked !== null && fightAsked !== 'none') { const { FIGHT_KINDS } = await import('@/lib/graph/gameroom/fight'); const kept = Object.keys(world.fights ?? {}); if (!FIGHT_KINDS[fightAsked] && !kept.includes(fightAsked)) return NextResponse.json({ error: `fight is one of ${[...kept, ...Object.keys(FIGHT_KINDS)].join(', ')}, or none` }, { status: 400 }); }
        const fight = fightAsked === null || fightAsked === 'none' ? null : fightAsked;
        const seedAsked = room === 'room' ? request.nextUrl.searchParams.get('seed') : null;
        if (seedAsked !== null && !(Number.isInteger(Number(seedAsked)) && Number(seedAsked) > 0)) return NextResponse.json({ error: 'seed is a whole number, from 1' }, { status: 400 });
        const roomSeed = seedAsked === null ? null : Number(seedAsked);
        const link = (q) => `?${new URLSearchParams({ book: 'practice', room, ...Object.fromEntries(Object.entries(q).filter(([, v]) => v != null)) })}`;
        const { practiceHtml, roomRefs } = await import('@/lib/graph/gameworld/practice-room-page');
        const refs = await roomRefs(world, ref, (r) => !!SketchRepository.getByRef(r));
        // (`view=map`: the roll room's course as the book's course map, gameworld/course-map.js; `view=sheet`: its
        // course sheet, gameworld/course-sheet.js)
        const view = request.nextUrl.searchParams.get('view');
        if (view !== null && view !== 'map' && view !== 'sheet') return NextResponse.json({ error: "view is 'map' (the roll room's course map) or 'sheet' (its course sheet: the way, the asks, the walls and the backdrop as one)" }, { status: 400 });
        // (`level=<id>`: the course level whose dress the room wears; the world's first course level unsaid)
        const level = request.nextUrl.searchParams.get('level');
        try {
          html = await cachedPage(`bible:${ref}:${sketch.updatedAt}:practice:${room}:${cast}:${view ?? ''}:${level ?? ''}:${feel ?? ''}:${dressAsked ?? ''}:${areaAsked ?? ''}:${fight ?? ''}:${roomSeed ?? ''}:${JSON.stringify(refs)}`, async () => (await practiceHtml(world, room, { refs, cast, ...(view ? { view } : {}), ...(level ? { level } : {}), ...(room === 'work' || room === 'room' ? { feel, link, dress, area } : {}), ...(fight ? { fight } : {}), ...(roomSeed !== null ? { seed: roomSeed } : {}) })).html);
        } catch (e) { if (view || level) return NextResponse.json({ eligible: false, reason: e.message.replace(/^practice: /, '') }, { status: 422 }); throw e; }
        base = `${(sketch.title || world.name || ref).trim().replace(/[^a-z0-9._-]+/gi, '-').replace(/^-+|-+$/g, '') || 'gameworld'}-${room === 'practice' ? 'practice' : room}`;
      // the combat book (lib/graph/gameworld/combat/book.js): the made game's first level's player and foe, measured on
      // its runtime and set in the gym laid from those numbers; `view` its own camera or the other one
      } else if (book === 'briefing') {
        // a mission designed whole (lib/graph/campaign/designer.js), on the holo table: its briefing as the pilot will see
        // it, or (`edit=1`) the table the person moves its things on and changes what it says and does, saved or approved
        // through the missions route
        const id = request.nextUrl.searchParams.get('mission'), D = id && world.missions?.[id];
        if (!D) return NextResponse.json({ error: `mission is one of the game's missions (${Object.keys(world.missions ?? {}).join(', ') || 'none yet: design_game writes them to /missions/<id>'})` }, { status: 404 });
        const { readMission } = await import('@/lib/graph/campaign/mission');
        const { briefingPage } = await import('@/lib/graph/campaign/briefing-page');
        const { designKind } = await import('@/lib/graph/campaign/designer');
        const post = `/api/sketches/${encodeURIComponent(ref)}/missions`, at = `/api/sketches/${encodeURIComponent(ref)}/bible?book=briefing&mission=${encodeURIComponent(id)}`;
        if (designKind(D) === 'stage') {
          // (an arcade stage's: its table drawn from its route and its waves, approved from its briefing, never moved about)
          const { readStage, stageBriefingData } = await import('@/lib/graph/campaign/stage');
          const S = readStage({ ...D, id });
          // (on its real ground once its level is built: the built level's own map, ground, way and seed)
          const { stageGround } = await import('@/lib/graph/campaign/stage-ground');
          const L = get(`${ref}-level-${id}-0`)?.manifest, ground = L && L.kind === 'airspace' ? stageGround(L, { seed: L.seed ?? 1 }) : null;
          html = briefingPage(null, { data: stageBriefingData(S, { ground }), editor: { ref, mission: id, design: { ...D, id }, edit: false, fixed: true, post, at } });
        } else {
          const edit = request.nextUrl.searchParams.get('edit') === '1';
          html = briefingPage(readMission({ ...D, id }), { editor: { ref, mission: id, design: { ...D, id }, edit, post, at } });
        }
        base = `${(sketch.title || world.name || ref).trim().replace(/[^a-z0-9._-]+/gi, '-').replace(/^-+|-+$/g, '') || 'gameworld'}-${id}-briefing`;
      } else if (book === 'combat') {
        const view = request.nextUrl.searchParams.get('view') ?? 'own';
        if (!BOOK_VIEWS.includes(view)) return NextResponse.json({ error: `view is one of ${BOOK_VIEWS.join(', ')}` }, { status: 400 });
        const game = world.made?.game?.ref ? SketchRepository.getByRef(world.made.game.ref) : null;
        const levelRef = game?.manifest?.levels?.[0]?.ref, level = levelRef ? SketchRepository.getByRef(levelRef) : null;
        if (!level) return NextResponse.json({ eligible: false, reason: 'this world is not made yet: design_game runs it, and the combat book plays its first level' }, { status: 422 });
        try {
          html = await cachedPage(`bible:${ref}:${sketch.updatedAt}:combat:${levelRef}:${level.updatedAt}:${view}`, async () => {
            const { payload } = await resolveWorldScene(level);
            const page = combatBookHtml(payload, world, { view });
            if (!page) throw Object.assign(new Error(view === 'other' ? 'its first level has no other camera to see it from (a first person with no body)' : 'its first level\'s player carries no gun (a shooter\'s goal, or arms)'), { ineligible: true });
            return page;
          });
        } catch (err) {
          if (err.ineligible) return NextResponse.json({ eligible: false, reason: err.message }, { status: 422 });
          throw err;
        }
        base = `${(sketch.title || world.name || ref).trim().replace(/[^a-z0-9._-]+/gi, '-').replace(/^-+|-+$/g, '') || 'gameworld'}-combat${view === 'own' ? '' : `-${view}`}`;
      } else if (book === 'colour') {
        // the colour book (lib/graph/gameworld/colour-book.js): what the game's colour is now and the ways it could be
        // oriented, each painted into the same landscape with its cast on its ground, measured, and each a patch
        try { html = await cachedPage(`bible:${ref}:${sketch.updatedAt}:colour`, () => colourBookHtml(world)); } catch (err) {
          if (/no ground to read/.test(err.message)) return NextResponse.json({ eligible: false, reason: err.message }, { status: 422 });
          throw err;
        }
        base = `${(sketch.title || world.name || ref).trim().replace(/[^a-z0-9._-]+/gi, '-').replace(/^-+|-+$/g, '') || 'gameworld'}-colour`;
      } else if (book === 'map') {
        // the map designer (lib/graph/gameworld/map-designer.js): a planned map in miniature from its recipe, looked at
        // before any of it is built; `level` picks one where the world has several
        const level = request.nextUrl.searchParams.get('level') ?? undefined;
        if (!plannedMaps(world).length) return NextResponse.json({ eligible: false, reason: 'no level of this world is a planned map (levels.<id>.glyphs.plan)' }, { status: 422 });
        try { html = await cachedPage(`bible:${ref}:${sketch.updatedAt}:map:${level ?? ''}`, () => gameworldMapHtml(world, { level })); } catch (err) { return NextResponse.json({ error: err.message }, { status: 400 }); }
        base = `${(sketch.title || world.name || ref).trim().replace(/[^a-z0-9._-]+/gi, '-').replace(/^-+|-+$/g, '') || 'gameworld'}-map`;
      // the facility maps (lib/graph/gameworld/facility-maps.js): this game's buildings and the facilities shelf drawn
      // from above, each laid room's laws beside its map: the maps a stealth or action game's interiors are built of
      // the script book (lib/graph/gameworld/script-book.js): every spoken line by its id, level by level, for its voices
      } else if (book === 'script') {
        const { scriptBookHtml } = await import('@/lib/graph/gameworld/script-book');
        try { html = await cachedPage(`bible:${ref}:${sketch.updatedAt}:script`, () => scriptBookHtml(world)); } catch (err) { return NextResponse.json({ error: err.message }, { status: 400 }); }
        base = `${(sketch.title || world.name || ref).trim().replace(/[^a-z0-9._-]+/gi, '-').replace(/^-+|-+$/g, '') || 'gameworld'}-script`;
      } else if (book === 'facilities') {
        const { facilityBookHtml } = await import('@/lib/graph/gameworld/facility-maps');
        try { html = await cachedPage(`bible:${ref}:${sketch.updatedAt}:facilities`, () => facilityBookHtml(world)); } catch (err) { return NextResponse.json({ error: err.message }, { status: 400 }); }
        base = `${(sketch.title || world.name || ref).trim().replace(/[^a-z0-9._-]+/gi, '-').replace(/^-+|-+$/g, '') || 'gameworld'}-facilities`;
      // the sound book (lib/graph/gameworld/sound-book.js): the game's sound sheet read and heard, each sound a button
      } else if (book === 'sound') {
        const { soundBookHtml } = await import('@/lib/graph/gameworld/sound-book');
        html = await cachedPage(`bible:${ref}:${sketch.updatedAt}:sound`, () => soundBookHtml(world));
        base = `${(sketch.title || world.name || ref).trim().replace(/[^a-z0-9._-]+/gi, '-').replace(/^-+|-+$/g, '') || 'gameworld'}-sound`;
      // the score book (lib/graph/gameworld/score-book.js): the game's cue sheet read and heard, each cue a button
      } else if (book === 'score') {
        const { scoreBookHtml } = await import('@/lib/graph/gameworld/score-book');
        html = await cachedPage(`bible:${ref}:${sketch.updatedAt}:score`, () => scoreBookHtml(world, { ref }));
        base = `${(sketch.title || world.name || ref).trim().replace(/[^a-z0-9._-]+/gi, '-').replace(/^-+|-+$/g, '') || 'gameworld'}-score`;
      } else if (book === 'atlas') {
      // the atlas (lib/graph/gameworld/atlas-html.js): the world's levels, trails and ways drawn as a map, in a look
        const look = request.nextUrl.searchParams.get('look') ?? 'painted';
        if (!ATLAS_LOOK_IDS.includes(look)) return NextResponse.json({ error: `look is one of ${ATLAS_LOOK_IDS.join(', ')}` }, { status: 400 });
        html = await cachedPage(`bible:${ref}:${sketch.updatedAt}:atlas:${look}`, () => gameworldAtlasHtml(world, { look }));
        base = `${(sketch.title || world.name || ref).trim().replace(/[^a-z0-9._-]+/gi, '-').replace(/^-+|-+$/g, '') || 'gameworld'}-atlas`;
      } else {
        if (book === 'characters' && !world.characters) {
          return NextResponse.json({ eligible: false, reason: 'this world has no character book (characters: { direction, hero? })' }, { status: 422 });
        }
        if (book === 'feel' && (world.feel === undefined || world.feel === null)) {
          return NextResponse.json({ eligible: false, reason: "this world writes no feel (feel: '<template>' | { pole, … }): design_game's readout suggests one" }, { status: 422 });
        }
        if (book === 'foes' && !castable(world) && !castingCall(world)) {
          return NextResponse.json({ eligible: false, reason: 'this world fields no foe and fights nothing a casting call could cast for (foes: { <id>: { class, … } }, levels.<id>.foes, or an intent that fights)' }, { status: 422 });
        }
        // (each made foe photographed for the cast sheet and the world bible's Foes section, a download included: the
        // photographs are data; none without a browser, each foe its silhouette)
        const { foePortraits } = await import('@/lib/mcp/tools/foe-portraits');
        const shots = (book === 'foes' || book === 'world') && castable(world) ? await foePortraits(world) : { portraits: {}, key: '' };
        // (each member in each armour it may wear, photographed for the world bible's battles section: wardrobe.js)
        const { wardrobePortraits } = await import('@/lib/mcp/tools/wardrobe-portraits');
        const worn = book === 'world' && world.battles?.wardrobe ? await wardrobePortraits(world) : { portraits: {}, key: '' };
        const cast = request.nextUrl.searchParams.get('cast') ?? 'male';
        if (book === 'feel' && !BOOK_CASTS.includes(cast)) return NextResponse.json({ error: `cast is one of ${BOOK_CASTS.join(', ')}` }, { status: 400 });
        // (the character book shows the hero the run made and pinned live, through its World; a download carries none)
        const pinned = book === 'characters' && !download ? world.characters?.hero?.looks?.base?.ref : null;
        const heroLive = pinned && SketchRepository.getByRef(pinned) ? { worldSrc: `/api/sketches/${encodeURIComponent(pinned)}/world` } : {};
        html = await cachedPage(`bible:${ref}:${sketch.updatedAt}:${book}${book === 'feel' ? `:${cast}` : ''}${heroLive.worldSrc ? ':live' : ''}${shots.key ? `:${shots.key}` : ''}${worn.key ? `:${worn.key}` : ''}${book === 'world' && world.book?.layout === 'studio' && !download ? ':live-books' : ''}`, () => (book === 'characters' ? characterBibleHtml(world, { renders: heroLive }) : book === 'feel' ? feelBookHtml(world, { cast }) : book === 'foes' ? foeCastHtml(world, { portraits: shots.portraits }) : gameworldBibleHtml(world, { foePortraits: shots.portraits, lookPortraits: worn.portraits, liveBooks: !download })));
        base = `${(sketch.title || world.name || ref).trim().replace(/[^a-z0-9._-]+/gi, '-').replace(/^-+|-+$/g, '') || 'gameworld'}${book === 'world' ? '' : `-${book}`}`;
      }
    } else if (sketch.manifest?.tour || sketch.manifest?.curation) {
      html = await catalogueOf(sketch);
      base = `${(sketch.title || ref).trim().replace(/[^a-z0-9._-]+/gi, '-').replace(/^-+|-+$/g, '') || 'exhibit'}-catalogue`;
    } else {
      return NextResponse.json({
        eligible: false,
        reason: `'/bible' serves a gameworld, a building (floorplan, store, restaurant, mall), a city plan, a historic scene, a table game or an exhibit with a tour or a brief (its catalogue) only (this sketch is '${sketch.manifest?.kind}').`,
      }, { status: 422 });
    }
    return new Response(html, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Disposition': download ? `attachment; filename="${base}.html"` : 'inline',
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
