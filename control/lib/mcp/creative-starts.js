// Shared by generated skills and the local CLI/MCP manual. Keep the entry
// coupled to the leading routing card. A projection covers only the named facts.
export const creativeStarts = {
  'make-character': ['create_character', 'Character',
    'Keep the existing body and edit its design with update_character. For an existing resident use character with change {op:"hero",ref,revision,recipeRef} to adopt a saved hero name. Check identity separately from fit. Sample an approved take with performance before judging movement.'],
  'design-game': ['design_game', 'Game',
    'Match action, target and victory before using a quick game. Otherwise ask one design question at a time and use supplied plans. Inspect progress before continuing play. For a new collection projection use inherit with recipeRef and change {required}. Check distinct pickups and preserve progress on refresh. The player judges the level.'],
  'design-object': ['mint_solid', 'Object',
    'Keep the intended use and units. Edit the same solid with edit_solid and check dimensions with measure_solid. For a mounted workbench object read object with region, then use reviseObject with its own revision and the world clocks. Check the anchor and unchanged dimensions as well as the edit.'],
  'make-exhibit': ['create_exhibit', 'Exhibit',
    'Use the creator’s material and audience. Never invent claims or sources. Make a simple demonstration directly. Confirm a commissioned exhibit before building. For a new pendulum projection use inherit with recipeRef and change {secondsPerTurn}. Check the period against the source. Leave the presentation to the viewer to judge.'],
  'design-building': ['mint_building', 'Building',
    'Use supplied plans and dimensions. Make an explicit building directly. For a personal home confirm the brief before building. For a new floorplan projection use inherit with recipeRef and change {}. Check shared walls and reachable rooms with guide. Keep the original plans for construction details.'],
  'design-interior': ['design_interior', 'Interior',
    'Keep the named room, openings and piece IDs. Revise with design_interior and report refused placements. For a resident view use previewStudy with a supported stage or greybox interpretation. Check the actual view separately from physical fit. Keep the original room for further edits.'],
}

export const continuation = 'For local 4.0 work in a saved world, use prime_world list, check runtime.available and the advertised operations, then inspect the matching ref before creating anything. Use current tick and revision for writes. For a linked projection check previewRefresh before refresh. Keep ordinary studio edits on the original design ref. For inspection only, stop before writes. If examples help, forward_context path study covers optional borrowing. Preserve the requested result even when you change the method.'
