### Galaxy Boy's character select: two halves, the power in a popup, a techier look that fades

The run and gun's character select (Galaxy Boy and Astro Girl) read as a form: two small faces in a box, a detail panel
beside them, then a second screen with two words for the power.

- **The screen is halved between the heroes.** A pick of two options that each have a picture, one to take, now lays
  them side by side, each half its picture whole with its name and words; left and right choose, the side in focus lit
  and glowing, the other dimmed (mana-ui's grid `variant: 'halves'`; the pick screen's `halves`, set by the play shell).
- **The power is asked in a popup.** A turn's pick may say `as: 'popup'`: it is asked in a modal over the pick before
  it, that pick drawn behind still with its choice marked, and back closes it onto the hero picked. The run and gun's
  power pick is one, said in as few words as it can: **Select Mode**, **Regular** (as the hero starts, powers earned)
  or **Fully Powered** (every ability unlocked). A window's new `popup` variant draws it.
- **The galaxy look is techier and fades.** The `galaxy` theme card: plates cut at the corners and lined in cyan, a fine
  grid in them and tech crests on their rims, the focus bracketed and glowing, a starfield behind the menus, the title
  tracking in, and screens that fade one into the next where they shuttered.
- **Regular Galaxy Boy has no air dash.** Where the game stands his full power form, the Regular hero goes in without
  Galaxy Gear (`galaxyGearRule(rule, [])`): the ground dash and the dash jump are his, the boots' air dash is Fully
  Powered's alone.
