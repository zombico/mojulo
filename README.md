# Mojulo 3D Studio · 4.0 RC for Claude

This is a skills-only evaluation package for a terminal-enabled host. It retains the existing plugin identity. Use a separate test session with the production copy disabled. There is no installation step for the agent and no MCP dependency.

## Creator setup

Use the matching [F06B kit](https://github.com/zombico/mojulo/tree/5551997ba1e06695fc2b4670eaec024ed29cc924/research/1228f/last-mile) supplied separately. Verify `Mojulo-4.0.0-rc.3.f06b.1.zip` against SHA-256 `276f8612f40afc4b1862ff2bf74d2c2627f1605686c32ef7cf045ec7e6d1f295` and extract it into a fresh directory. Use Node 24, npm and Python 3.12. In the extracted kit directory on Linux x64 with glibc run `node install.mjs` once. On other supported POSIX systems the kit's documented `node install.mjs --registry` option needs npm access for dependencies. Only the offline Linux path was checked locally.

In the kit directory, prepare the shell that launches the test session.

```bash
unset SQLITE_PATH MOJULO_DATA_DIR
export PATH="$PWD/studio/node_modules/.bin:$PATH"
export MOJULO_HOME="$PWD/my-rc-work"
export MOJULO_HOST=claude-code
mojulo --version
mojulo-world --version
mojulo orient
```

Both versions must be `4.0.0-rc.3.f06b.1`. Use the same exports when returning to the project. Normal CLI installations and the default home remain separate. The CLI runs on the creator's computer. Keep private saves and logs in the test home. Check network requirements before requesting optional downloads.

## Test and continue

Ask for a walkable courtyard, a lamp and three steps. In another session move the lamp while keeping the steps visible. Inspect the same recipe ref before and after. Check the actual exported file. For a named playable save, export its current progress as HTML and verify it in a new home. Record the host, plugin and CLI versions separately.

The local marketplace points to [the plugin folder](plugins/mojulo-3d-studio/README.md). Use this branch's checkout for evaluation. Avoid pointing a test installer at the tracked release branch.
