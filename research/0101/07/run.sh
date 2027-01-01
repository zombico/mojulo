#!/bin/sh
set -eu
d=research/0101/07
root=$1
session=$2
node "$d/call.mjs" "$root" "$session" open '{"goal":"sneak","guards":1,"alarms":3,"dt":0.125}'
node "$d/call.mjs" "$root" "$session" study '{"outcome":"failure time"}'
node "$d/call.mjs" "$root" "$session" compose '{"want":"crossing","goal":18}'
node "$d/call.mjs" "$root" "$session" compose '{"want":"glass","goal":12}'
node "$d/call.mjs" "$root" "$session" revise '{"goal":15}'
node "$d/call.mjs" "$root" "$session" export '{}'
