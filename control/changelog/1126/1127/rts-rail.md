### The first RTS rail: three factions of Sol

- The skirmish's economy, chess mode's first piece (`rts.economy`, opt in; a board without it reads, plays and emits
  as before). One mined resource under its word (`ore`), the base smelting it and a Smelter for an expansion; battery
  depots that hold the unit cap and fill the side's charge, made by what stands, never mined; third-party exchanges
  laid fair between the bases, struck by nobody, selling battery cells, a survey, mercenaries and stims to a side with
  a unit beside one. `board/board-rts.js`; `board/board-rts-economy.test.js`.
- The commanders of Sol (`rts.commander`, `RTS_COMMANDERS`): one a faction, told apart by what they spend the charge
  on. Earth Sphere: an orbital strike, an airdrop, a scan. Vulcan (Venus): a storm cell, lightning, overcharge. Free
  Mars: a meteor that leaves a crater patch to mine, a rally, entrench. A power is a kind the kernel lands (strike,
  meteor, status, reveal, drop), paid in charge, on a cooldown, its delay telegraphed. A match's lobby picks each
  side's commander.
- The plain mind plays all of it: depots to its cap, a power where three foes or more stand in its reach, a trader
  posted at an exchange and goods bought there from what is spare.
- The page: ore and charge in the purse, the powers on J, K and N on the command card, an exchange drawn and
  selectable with its goods on the train keys; mana-ui draws them with the parts it had.
- On live ground: a skirmish laid over a level's own land (a geocube's: Mars, the Moon) shows the board's grid only
  while a building is being placed, so the ground reads as ground.
- The door: `design_game` quick `conquer` takes `economy` and `commander` (a commander brings the economy).
