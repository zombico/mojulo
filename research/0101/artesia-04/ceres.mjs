// The atlas advances authored changes in the kingdom. Looking never advances it.
export const order=['cove','harbour','ruins','town','reef','athlan','letzo','khabar','city']
export const outer=['athlan','letzo','khabar']
export const chapters=['ramba','storm',...outer,'crown']
export const names={ramba:'Ramba',storm:'Storm',athlan:'Venom',letzo:'Rime',khabar:'Ember',crown:'Casval'}
export const site={ramba:'ruins',storm:'reef',athlan:'athlan',letzo:'letzo',khabar:'khabar',crown:'city'}
export const at=Object.fromEntries(Object.entries(site).map(([k,v])=>[v,k]))
export const locations={
 cove:['The landing','Lagoona   /   South coast',196,844,'A skiff. A familiar skyline.','When Artesia last stood here, she could ride from this beach to the palace in a day. The old post road disappears into the sea. Across the water, the windows of her brother’s tower are lit.','A winged compass is cut into the dry side of a waystone. Its twin is visible underwater. The mark on her cape is a direction a player can learn to read.','A drowned road'],
 harbour:['Salt Gull Quay','Lagoona   /   Harbour village',337,648,'A sailor who cannot sail.','Carys is caulking a boat already tight enough to float. She has seen a blue light moving between the columns at low water. She will lend you a sounding pole if you help turn the boat.','The pole tests depth. Or skip the favour, watch where the herons walk and find the same ford. Neither route needs a quest marker.','The ferry'],
 ruins:['The drowned ruins','Lagoona   /   Old watch',592,809,'The lantern knows her name.','The captain swings a blue lantern from his left hand. On the seaward stair two escorts hold the high ground. Cut the rope of a wrecked sail to divide them, or meet all three on the temple floor.','When the band falls, stop and listen. A white-haired fairy calls her Commander. The ward returns only when he finishes. In travel the old soldier becomes a blue light.','Ramba’s ward'],
 town:['Lagoon Town','Lagoona   /   Canal market',1109,501,'An empty slipway.','Morwen has finished a hull and cannot launch it. A reef surge hits the sea gate every nine beats. In the boatyard a working model shows how the old gate took the force.','Hold the ward against a surge, then let the wave turn the paddle. Open the sea gate from inside to leave a permanent short way home. A risky ledge bypasses the lesson.','The sea gate'],
 reef:['Storm Reef','Lagoona   /   The first lair',1203,714,'There is a chain in the thunder.','Survive the cave mouth and trace three lightning strikes along brass moorings. Catch the drake’s breath on the ward, turn it down each chain and cut the exposed Amber knot.','The drake stops attacking when the last tether breaks. Lower the sword. It swims out through the arch and takes the storm with it. The first boats are already putting out when you return.','The storm drake'],
 athlan:['Athlan','High terraces   /   Venom',245,139,'Listen for the missing frogs.','Pia’s sheep refuse the fen. Borrow Ottavia’s lamp and follow the glow of venom under the reed beds. Turn the aqueduct sluices to separate the clean spring from the poisoned channel.','In the dark cistern the dragon has three false reflections. Spill lamp oil on the still pool. Only the real tether casts a shadow. Slice it and the valley starts singing again.','The fen lamp'],
 letzo:['Letzo','Pine country   /   Rime',826,115,'A bell that rings underfoot.','Mila hears a bell beneath the lake. Tap a sword against the ice and follow the answering rings to Amara, the fairy who kept Artesia’s magic. Her echo can repeat a sound at a distance.','Stand between two ice bells. Let Amara answer the third while you guard against the drake’s cry. The three notes crack the crystal collar. The high pass hears its first peal in years.','Amara’s echo'],
 khabar:['Khabar','The salt road   /   Ember',1347,242,'Water travels under the sand.','Nadira still carries water from the deep cistern. In Farida’s forge, temper a copper vane and set it in a vent. Its angle steers the hot draft that drives the well lifts.','Descend into the crater. Divert the updraft beneath the drake’s pinioned wing, then climb the newly exposed stair and sever the harness. Watch the well ropes start to rise.','The copper vane'],
 city:['Imperial City','Ceres   /   The royal seat',731,256,'The order carries her own seal.','The prince on the balcony commands the gates to close. The guard commander who wrote the order is standing outside. Somewhere under the palace the real Casval is caught in crystal.','Four free dragons restore the Royal Amber. Enter through the people’s gate. In Olric’s spire, reveal the hydra’s true neck with the lamp, answer its cry with Amara and turn its breath with the vane. Break the prison, then let Casval open the gates himself.','The false prince']
}
// A regional lesson has a local source and a use outside its home.
// Optional imports can shorten an approach but never unlock the source itself.
export const lessons={
 ramba:{gift:'ward',local:'Hear Ramba out',returnTo:'town',use:'Turn the sea gate with the surge.'},
 storm:{gift:'ferry',local:'Earth the chains through the ward',returnTo:'harbour',use:'Look for Carys on the water instead of on the quay.'},
 athlan:{gift:'lamp',local:'Light the cistern',returnTo:'ruins',use:'Read the submerged watch signs.',shortcut:'echo'},
 letzo:{gift:'echo',local:'Sound the ice bells',returnTo:'reef',use:'Raise the maintenance stair.',shortcut:'vane'},
 khabar:{gift:'vane',local:'Turn the well vents',returnTo:'cove',use:'Rig the skiff for the drowned post road.',shortcut:'lamp'}
}
export function read(history=[]){
 const has=id=>history.includes(id)
 const count=['storm',...outer].filter(has).length
 const gifts=history.map(i=>lessons[i]?.gift).filter(Boolean)
 const requires={ramba:[],storm:['ward'],athlan:['ferry'],letzo:['ferry'],khabar:['ferry'],crown:['ward','ferry','lamp','echo','vane']}
 const next=chapters.filter(id=>!has(id)&&requires[id].every(k=>gifts.includes(k)))
 const shortcuts=outer.filter(id=>!has(id)&&gifts.includes(lessons[id].shortcut))
 const revisits=history.filter(id=>lessons[id]).map(id=>lessons[id].returnTo)
 const state=id=>!at[id]?'road':has(at[id])?'done':next.includes(at[id])?'open':'far'
 const changes={
  cove:has('khabar')?'Fit the vane to the stranded skiff. The sea breeze pulls it through the drowned post road to the palace mail landing. A dispatch there bears the false prince’s seal.':has('storm')?'The water is clear enough to see the whole submerged road. The skiff still needs a sail. Its mast has a curious copper socket.':'A winged stone points into the bay. There is an empty socket cut into the mast of the skiff.',
  harbour:has('storm')?'Carys takes the dawn ferry to Lagoon Town. Her bench is empty, her boat is gone and the village inn is full. You can board her boat for the return trip.':has('ramba')?'Carys sees that the blue light has gone out in the ruins. She knows nothing yet about the ward.':'No boat has left the harbour all week. Every hull points inland.',
  ruins:has('athlan')?'The fen lamp brings up a line of old watch signs beneath the arch. Follow them to the captain’s sealed chart room and the first sketch of the imperial prison.':has('ramba')?'The lantern is cold. A blue light follows your left shoulder. On the way out you can guard a sentry’s blow for the first time. Faint writing remains under the arch.':'The keeper of the ward is still in the lantern. The sentry’s blow has to be dodged.',
  town:has('storm')?'Carys ties up beside Morwen’s new hull. The gate is quiet. A copper weather vane is missing from a skiff on the beach where you landed.':has('ramba')?'The gate can be worked with the ward. The inward current offers a faster, riskier route than the ledge.':'The gate is taking a beating. The dry ledge above it is passable.',
  reef:has('letzo')?'Amara repeats the submerged bell tone. A maintenance stair rises from the reef and leads to the disused lighthouse lens. From there you see the prison window.':has('storm')?'The water is still. One bell beneath the arch keeps ringing. Nothing on this coast can answer it yet.':has('ramba')?'The ward can carry a strike. Three brass moorings still hold the drake.':'You can reach the mouth at low tide, but the first discharge drives you back.',
  athlan:has('athlan')?'Frogs return to the terraces. The lamp now reveals the missing watch signs on Lagoona’s ruined arch.':has('letzo')?'Echo the waterwheel to trip the upper sluice from below. The ordinary climb remains open.':'The aqueduct flows green. The village lamp and the sluices suffice to solve the cistern.',
  letzo:has('letzo')?'The bell marks the hours again. Take Amara to the still-ringing sea arch on Storm Reef.':has('khabar')?'Turn a steam vent with the vane to clear a ridge path. The sword can still sound the lake.':'The pass is quiet. A blade tapped on ice can locate the bell without another relic.',
  khabar:has('khabar')?'Nadira leaves the second bucket at home. The vane fits the strange socket on the wreck at Artesia’s landing.':has('athlan')?'The lamp reveals the old vent marks. Bypass the caravan climb by following the cooling tunnel.':'The wells are still. Farida will lend you her tools even if you arrive here first.',
  city:has('crown')?'The balcony is empty. Casval opens the lower gate on foot. The road you saw from the beach carries ordinary traffic again.':count===4?'The Amber is whole. The road from Athlan reaches the public gate. Olric’s hydra still guards Casval.':'The false prince still holds the city. The palace can be seen from the cove even while the road is shut.'
 }
 return {count,next,state,changes,gifts,shortcuts,revisits}
}
export function advance(history,id){
 if(!read(history).next.includes(id))throw Error('Unavailable change '+id)
 return [...history,id]
}
