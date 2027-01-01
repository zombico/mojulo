import { MATCH_SPORT_IDS, TEAM_SPORT_IDS, TURN_SPORT_IDS, INNINGS_SPORT_IDS } from './sports.js';

export function competitionCard() {
  const body = [
    'Start with the decision. Who controls each seat? What counts as a win or tie? Let the referee call it. Compare one changed input under the same seed.',
    'Track practice · design_game({rehearse:{study:"competition",competition:{event:"sprint",lanes:4,seed:68}}}). One offline timing desk, no stored game. The exhibition gives all lanes to the computer. To coach lane 1 add plan:{delay:8,stride:true}. Delay is 0–36 full frames after the gun. early:true tests disqualification.',
    'For hurdles or longJump use plan:{cadence:8,takeoff:160}. Cadence is 5–14 frames per press. Takeoff is −40 to 260 cm before each hurdle or the board. Negative is late. Long jump has one attempt. look:"day" or "night" changes only the monitor. Check report.verified and keep the button log. Pass the returned sheet to publish_game_book for the recorded standings.',
    'Board practice · design_game({ref,rehearse:{study:"competition",competition:{moves:[]}}}). Use a saved untimed two-seat move game. Choose up to 24 exact move names. Find openings with get_game_vocab({id:"game-publications",ref}). A finished line restores the last real choice. Private and round games keep their native page. No game is edited.',
    'The returned quick is a separate full-game starting point for design_game({quick}). Choose your own quick.world.id. A board becomes a hologram arena from its opening. A track plan becomes a human seat. Practice controls are confined to the monitor.',
    'For a venue or complete game read get_game_vocab with id gameworld-quick-meet, gameworld-quick-contest or gameworld-quick-tabletop. For modular sports read contest-arcade. These are separate from track and board practice.',
    'Contest cards · net: '+MATCH_SPORT_IDS.join(', ')+' / team: '+TEAM_SPORT_IDS.join(', ')+' / turns: '+TURN_SPORT_IDS.join(', ')+' / innings: '+INNINGS_SPORT_IDS.join(', '),
    'Use Review race for live results and replay controls. The timing desk keeps the coaching inputs. Read get_play_vocab with id game-interface to try a different menu or HUD on a disposable state.',
    'Reserve broadcast.direction, commentary, highlights and crowd direction for players:0 with a supported venue and bowl. Directed coverage supports track, tennis, soccer and holographic chess. Never mix standings across different sports by default.',
  ].join('\n');
  return {id:'battle-city', name:'Competition, practice and broadcast', body};
}
