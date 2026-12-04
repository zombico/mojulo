### Work carries to the next session: recipes as files, and the database restored by a command

A box (Claude Code on the web, a ChatGPT Work box, any sandbox) forgets its data when the session ends. Two ways now
carry it, both on the CLI as `npx mojulo script …`:

- **`recipes --out <dir>`** writes each sketch as `<dir>/<ref>.json` (its title, the version that minted it, its
  recipe); `--ref <ref>` takes one sketch and every ref it made, so a game is its world, its levels and the game.
  **`recipes --in <dir>`** mints them under their own refs on the next machine: one already there with the same recipe
  is unchanged, one with another recipe is reported and left unless `--replace`. A designed game with five levels is
  seven files and 76 KB, and its export from the restored recipes matches the original byte for byte. Folders, uploads,
  bound meshes and the other tables are not carried (pack-data carries them).
- **`unpack-data <file>`** is pack-data's reverse: it checks the file (gzip, SQLite's integrity check, a sketches
  table), moves the database it replaces aside with its log, and puts the packed one in place. A database with a log
  in use refuses (a server may have it open) unless `--force`. pack-data's `--out` is now read from where the command
  was typed, not from the package's folder, and its result names unpack-data.
