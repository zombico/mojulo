// Illustrative commissions. The author keeps the words and the game supplies the marked blocks.
export const editions = {
  islands: {
    form:'lore-book', title:'The Keeper of Two Flags', subtitle:'Strait Lines • A ferry ledger from the narrow ports',
    by:'Mira Pell, night clerk', parchment:{stock:'laid',seed:32,wear:0.37}, ink:{medium:'gall',exposure:0.11},
    chapters:[
      { title:'The toll at C3',blocks:[
        {p:'My first week at the port I charged a man twice to cross the same plank. He paid both times, tipped his hat and asked me to look up.',drop:true},
        {p:'Someone had changed the flag above my desk. I had been working for Coral since noon.'},
        {props:['candle','tome'],caption:'The night ledger. A thumbprint in red wax still marks the page.'},
        {margin:'Leave a second inkpot by the till. You will need it.'},
      ]},
      {title:'The pilot’s chart',blocks:[
        {from:'board'},
        {p:'Put a finger over C3. Now try to walk from the lower islands to the middle ones. The pilots know a second place where one boot can close the whole road.'},
        {note:'Find E5 before you place your next ferry. A chain can break in the middle, even when you own both ends.',label:'Pencil in the margin'},
      ]},
      {title:'The spare coat',blocks:[
        {p:'On the last night of the season a boy came down from E5 with a pay packet and two uniform coats. He asked which company would have him in the morning.'},
        {p:'I showed him the brass buttons. Each had a little screw on the back. The girls at the sail loft had known about the flags for years.'},
        {h:'At the table'}, {from:'how-to-play'},
        {h:'Last crossing'}, {p:'Which port changed hands, and who was stranded?'},
        {lines:3}
      ]}
    ]
  },
  workshops:{
    form:'stat-sheet', title:'Frostwick Lantern Fair', subtitle:'Pine workshop • Stall prices and score ledger',
    chapters:[{title:'Market rates',blocks:[
      {from:'stalls'},
      {note:'Choose one open stall per maker. Each stall closes after one use this round. Supplies carry over. If you cannot place, you are done for the round.',label:'Placement'},
      {h:'The lantern decision'},
      {p:'Market gives you enough to make a lantern on your next turn. Check which supplier Rowan takes first. Can you refill your shelves after you spend both pairs?'},
      {h:'Record your running score'},
      {table:{head:'Round',rows:[['01','Pine _______       Rowan _______       First Bell _______'],['02','Pine _______       Rowan _______       First Bell _______'],['03','Pine _______       Rowan _______       Winner _________']]}},
      {margin:'Count points only. Leftover wax and tin earn nothing.'}
    ]}]
  },
  crossings:{
    form:'manual',title:'Hold the Pass',subtitle:'Ember Pass • Patrol manual for the southern watch',
    chapters:[
      {title:'01   Guard your Beacon',blocks:[
        {from:'board'}, {from:'pieces'}, {from:'how-to-play'},
        {h:'Read the ridge'},
        {p:'Ember starts at the bottom. At the narrowest point only B3, C3 and D3 remain. Select a red piece, then a highlighted square. Glacier answers after every move.'},
        {stat:{name:'Ram',pairs:[['Move','1 or 2 squares'],['Direction','Along a row or file'],['Capture','Land on the target']],note:'Cannot jump over a blocker.'}},
        {stat:{name:'Scout',pairs:[['Move','1 square'],['Direction','Any'],['Capture','Diagonal only']]}},
        {note:'Two pieces can take the Scout at D3. Try each opening and watch which defender leaves the back rank.',label:'First patrol'},
      ]},
      {title:'02   The decoy on D3',blocks:[
        {p:'Send the Ram from D1 to take the Scout at D3. If Glacier answers with the Ram on D5, your Scout at C2 can take it in return.'},
        {from:'example',moves:['D1xD3','D5xD3','C2xD3','B5xB3','D3-D4']},
        {h:'Why it works'},
        {p:'The last step looks quiet. From D4 the Scout attacks the Beacon at C5 on a diagonal. A fixed Beacon cannot step away. Neither remaining defender can remove the threat.'},
        {h:'When Glacier changes course'},
        {p:'Glacier can also answer your first capture with its Scout from C4. The Scout on D3 can now take yours at C2. Decide whether to trade or move out of reach.'},
        {note:'A dash marks a move. An x marks a capture. The line shown is one possible reply sequence.',label:'Notation'},
        {h:'Try a different defence'}, {lines:3}
      ]}
    ]
  },
  bestiary:{
    form:'bestiary', title:'The Salt Marsh Census', by:'Survey of the Eastern Reeds',
    manual:{name:'Salt Marsh',polarity:'classical-four',creatures:[
      {id:'wick',name:'Reed Wick',element:'fire',role:'harrier'},
      {id:'sluice',name:'Sluice Keeper',element:'water',role:'elite'}],
      affinity:{wick:{weak:['water'],resist:['fire']},sluice:{weak:['fire'],resist:['water']}},
      levels:{wick:2,sluice:6}}
  },
  grimoire:{
    form:'grimoire',title:'The School of Rain',tree:{id:'rain',name:'Rain',element:'water',
      techniques:[{id:'rill',name:'Silver Rill',does:'bolt'},{id:'squall',name:'Squall',does:'storm'}],
      order:{rill:{at:1},squall:{requires:['rill']}},costs:{rill:{mp:3},squall:{mp:8,points:2}}}
  }
};
