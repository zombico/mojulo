import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {load} from '../board-strategy/load.mjs'
import {intentionGuide} from '../../../control/lib/mcp/machine-guide.js'
import {editions} from './editions.mjs'
const {gamePublication,gameEditions,gameBookCard} = await load('../publication/game-book')
const {readLibrary,libraryProgram,libraryView} = await load('../playscape/ui/library')
const {buildTabletopGameManifest} = await load('tabletop-manifest')
const game = name => buildTabletopGameManifest(JSON.parse(readFileSync(new URL('../board-strategy/'+name+'/game.json',import.meta.url))))
const lookup = () => ({schema:{}})
for(const prompt of ['Write a lore-book for my game.', 'Make a character stat sheet.', 'Create a player’s manual.', 'Create a manual for my board game.', 'Give me a bestiary.', 'Draft a grimoire.']){
  const text=intentionGuide(prompt,lookup)
  assert.match(text,/game-publications/)
  assert.match(text,/publish_game_book/)
  assert.doesNotMatch(text,/create_game|design_game/)
  assert.match(intentionGuide(prompt,()=>null),/unavailable/)
}
for(const prompt of ['Inspect the manual for a game.', 'Write a lore book. No changes.', 'Do not write a bestiary.',
  'Write a lore-book and build a game.', 'Design a board game with a manual.', 'Make a game without a stat sheet.',
  'Create a game book.', 'Write a manual for my dishwasher.', 'Make a tabletop RPG.', 'Write a stat sheet or create a portrait.'])
  assert.doesNotMatch(intentionGuide(prompt,lookup),/publish_game_book/,prompt)

const ferry=game('islands'),fair=game('workshops'),pass=game('crossings')
const before=JSON.stringify([pass,fair,ferry,editions])
const manual=gamePublication(editions.crossings,pass)
assert.deepEqual(manual.linked,['board','pieces','how-to-play','example'])
assert.ok(manual.book.chapters[1].blocks.some(b=>b.note==='Ember · mate'))
const chart=gamePublication(editions.islands,ferry).book.chapters[1].blocks[0].figure
assert.match(chart,/#008f86/)
assert.match(chart,/>E5</)
assert.doesNotMatch(chart,/>G1</)
assert.deepEqual(readLibrary({library:[{id:'patrol',book:manual.book}]}).map(b=>b.id),['patrol'])
const shelf=libraryProgram({library:[{id:'patrol',book:manual.book,found:'pass'}]})
assert.equal(libraryView(shelf,{}).length,0)
assert.equal(libraryView(shelf,{'flag-pass':true}).length,1)
const chapter = blocks=>({title:'Cards',form:'stat-sheet',chapters:[{blocks}]})
const line = moves=>chapter([{from:'example',moves}])
assert.throws(()=>gamePublication(line(['BAD']),pass),/step 1/)
assert.throws(()=>gamePublication(line(['D1xD3','D5xD3','C2xD3','B5xB3','D3-D4','C5-C4']),pass),/after the game/)
assert.throws(()=>gamePublication(chapter([{from:'board'}])),/ref/)
assert.throws(()=>gamePublication(chapter([{from:'stalls'}]),pass),/Unavailable/)
assert.throws(()=>gamePublication(chapter([{figure:'<svg></svg>'}])),/Choose/)
assert.throws(()=>gamePublication({...chapter([{p:'x'}]),title:'</style>'}),/title/)
assert.throws(()=>gamePublication(chapter([{props:['unknown']}])),/props/)
const sale=gamePublication(line(['place Market','place Foundry','place Lantern']),fair)
assert.match(JSON.stringify(sale.book),/9 pts/)
const changed=structuredClone(fair)
changed.tabletop.game.round.spaces.Lantern.gives[0].points=7
changed.tabletop.game.round.spaces.Lantern.cost.wax=3
assert.throws(()=>gamePublication(line(['place Market','place Foundry','place Lantern']),changed),/step 3/)
const rates = m=>JSON.stringify(gamePublication(editions.workshops,m).book)
assert.match(rates(fair),/9 points/)
assert.match(rates(changed),/3 wax, 2 tin → 7 points/)
assert.doesNotMatch(rates(changed),/9 points/)
const partial=structuredClone(editions.bestiary)
delete partial.manual.levels
assert.doesNotMatch(JSON.stringify(gamePublication(partial).book),/Measure/)
assert.match(JSON.stringify(gamePublication(editions.bestiary).book),/Measure/)
assert.match(JSON.stringify(gamePublication(editions.grimoire).book),/earned after Silver Rill/)
const {workerGame,auctionGame}=await load('fixtures/rounds')
const manifest = game=>buildTabletopGameManifest({tabletop:{game}})
assert.match(JSON.stringify(gamePublication(chapter([{from:'stalls'}]),manifest(workerGame())).book),/1 worker/)
assert.deepEqual(gameBookCard(manifest(auctionGame())).sources.blocks,[])
const sample=chapter([{stat:{name:'River <guard>',pairs:[['Guard',0]]}},{lines:2}])
const a=gameEditions(sample)
assert.deepEqual(a,gameEditions(sample))
assert.match(a.html,/River &lt;guard&gt;/)
assert.equal(JSON.stringify([pass,fair,ferry,editions]),before)
console.log('PASS · routing, replay, changed costs and points, incomplete lore, flagged library, deterministic editions, rejection and source preservation')
