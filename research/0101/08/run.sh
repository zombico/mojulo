#!/bin/sh
set -eu
for ask in bridge kiln exit gather move repair
do
  node research/0101/08/visit.mjs "$1" "$2" "$ask"
done
