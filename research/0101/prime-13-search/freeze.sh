#!/bin/bash
set -eu
cd "$(dirname "$0")"/../../../control
sha256sum lib/mcp/server.js lib/mcp/dependencies.js lib/mcp/relationships/index.js lib/mcp/relationships/*.md ../research/0101/prime-13-search/{tasks.json,hint.txt,setup.py}
