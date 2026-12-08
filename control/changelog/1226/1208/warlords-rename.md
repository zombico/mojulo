### The mech campaign is Warlords of Mars

- The campaign on the Warlords of Mars rail is named **Warlords of Mars** alone: the game's title, its front, each
  chapter's card and the rail's row (`gameworld/rails.js`). The earlier title shared a word with a registered game.
- Its chapter cards carry no kicker over the title, only the title and the chapter.
- The campaign's files and names follow: `gameworld/warlords-campaign.js` (`warlordsCampaign`, `CAMPAIGN_LOOK`,
  `CAMPAIGN_FRONT`, `CAMPAIGN_LEVELS`) and `gameworld/warlords-portraits.js`. The old name is no longer among the
  rail's words.
- A game minted from the rail before this keeps the title it was minted with; a fresh mint takes the new one. An
  exported game's saves are kept under its title, so a re-exported build starts its players' saves afresh.
