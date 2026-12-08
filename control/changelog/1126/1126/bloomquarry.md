### Bloomquarry: the dock, the pay and the shop

- Warlords of Mars's third chapter, Bloomquarry (gameworld/warlords-campaign.js): the company's station outside Mars's orbit. No
  fight: the Iron Rose docks while the yard's mass driver throws a chunk of rock down to Mars, the quartermaster says
  the pay is in and the shelf is open, and the hangar opens with the yard's shop. Sortie ends it. The campaign is now
  the Survey, the Escort and Bloomquarry, linked.
- Pay (gameworld/frame-goal.js `operation.pay`): an operation's dollars go into the save's `wallet` as it is won
  (assault-frame/hangar.js `WALLET_SLICE`, `MONEY`), garage or none. The Survey pays $40,000, the Escort $65,000. The
  results screen reads money as money (+$65,000).
- Prices (assault-frame/parts.js): every part has a `price` in dollars; `partPrice(id)`.
- The yard's shop (`airspace.frame.shop`, only in a garage; frame-garage.js): a slot's list shows the shop's parts beside
  the player's own, one not yet owned with its price. Choosing it buys it from the wallet (its price consumed and the
  part granted, on the level's events) and fits it; one the funds cannot cover is said, and nothing is spent. Funds on
  the frame's sheet and the parts screen's title.
- A hangar in a level that opens on a scene waits for that scene's end; Sortie is said on the level's bus
  (`garage:sortie`), an objective's to wait for. An operation may have no groups when every task is an `act`.
- Bloomquarry's props (groundforce/index.js): the mass driver, a docking cradle, a breaker gantry, a hauler, the station
  hub and an ore chunk. Its ground, the `quarry` field form (assault-frame/field.js, geocubes.js `bloomquarry`): the
  belt's rock with Mars large and red in its sky.
- A scene's shot can stand on a bearing (playscape/ui/scenes.js `yaw`, degrees from east round to north, the sky's
  azimuth): what it looks at past its subjects chosen, Mars over the yard.
