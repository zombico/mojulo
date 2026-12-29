# First encounters · 29 December 2026

The sentences below were recorded before any follow-up commands. Notes after each quote summarize the reader's report. Command lists omit the common environment setup and initial read. The installed kit came from Mojulo-4.0.0-rc.3.zip. SHA-256 values identify the archive and the initial text presented to each reader, with trailing newline. See [the protocol](README.md).

```text
kit  b8c1fc29b71a5bdb28707b97c1ec4ba0403ef250ccc5ad28019af285d8e635ce
A    b075e6306fea6fab596300f4555738ba7d6ad3ef3b5570663f4eb9e4a390da49
B    e43a9dcbc98bd80819162f706ed0ac5f1b273ff0af840cba40d0b0acd8450491
C    4a5657e05fa76a9ea8036818b9c3fda1f5afdbe4790f5f1ce9095deff9959613
E    1f3df506ca84bb4d8bd543f12fb9b0461c6569e9e8fbbf0fc7d00976d6e7ed68
P    5ddffab2c29032e6cb98e57fcc4b394b8f4efc89189d9fea63837159914b258d
```

## A · Kit

> Mojulo is a local studio for playing and continuing named turn-based worlds across a browser, command line, and AI agent.

Looked for creation without a backup. Found the named harbour in the agent listing, taught Iva signals and saw the change from the CLI. Discovered the wider studio on the last command. Withheld physical scale guarantees.

```sh
mojulo-world --help
mojulo-world --studio trial create harbour
mojulo call prime_world --json '{"op":"list"}'
mojulo call prime_world --json '{"op":"act","ref":"trial","tick":0,"revision":0,"action":{"op":"learn","from":"Ren","skill":"signals"}}'
mojulo-world --studio trial look
mojulo orient
```

## B · Orientation

> Mojulo is a local 3D compiler that lets an agent turn conversation into playable games, printable objects and other media by storing reproducible recipes.

Investigated starting a level. Both design calls returned questions with stored false. Read about measured modeling and withheld a one-session playable level promise.

```sh
mojulo help design_game
mojulo pack_game design_game --json '{"world":{"name":"Moonlit Couriers"},"readout":"studio"}'
mojulo help mint_solid
mojulo call get_solid_vocab --id workbench
mojulo call get_solid_vocab --id scad
mojulo pack_game design_game --json '{"world":{"name":"Moonlit Couriers","intake":"none"},"readout":"studio"}'
```

## C · Routing index

> Mojulo is an agent-operated creative toolkit that stores projects as reproducible recipes for making, revising and exporting 3D objects, interactive worlds and other media.

Looked for product guidance. Recovered from a positional JSON error, found a publication walkthrough and read the workbench manual. Suggested a measured desk tray. No output created and printability unverified.

```sh
mojulo --help
mojulo call get_substrate
mojulo call get_worked_example '{"paradigm":"media"}'
mojulo call get_worked_example --json '{"paradigm":"media"}'
mojulo help mint_solid
mojulo call get_solid_vocab --json '{"id":"workbench"}'
```

## E · Candidate opening

> Mojulo is a 3D workspace where an agent builds, shows and revises models, scenes and playable worlds from natural-language requests.

The reader's first suggestions were “Model a small wooden footbridge over a stream and show me the scene” and “Reopen the bridge, widen the deck while keeping the piers fixed, and show the dimensions.” In exploration the reader created a 1,800 mm sofa and found the saved reference. The tool reported a display model with a junction warning. The reader withheld automatic preservation of leg positions during resizing.

```sh
mojulo --help
mojulo orient
mojulo help mint_solid
mojulo call get_solid_vocab --id furniture
mojulo call mint_solid --kind furniture --spec '{"like":"chesterfield","size":[1800,850,780]}' --title "Quay sofa"
mojulo script recipes --list
```

## P · Package description

> Mojulo gives an existing AI agent a local 3D studio to make objects, scenes and games for play, printing or editing.

Looked for creation and export. Recovered from the same positional JSON error as C. Reached game intake without building a level. Withheld a blanket key-free guarantee after seeing an optional external prompt mode.

```sh
mojulo --help
mojulo orient
mojulo help mint_solid
mojulo call get_solid_vocab '{"id":"workbench"}'
mojulo call get_solid_vocab --json '{"id":"workbench"}'
mojulo call design_game --json '{"world":{"name":"Star Island"}}'
```
