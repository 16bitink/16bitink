#!/bin/sh
# Plays several levels for friends at the same time, each in browsers of its own: dev/bots/many.sh 1 4 5. The reports lie in $SHOTS.
cd "$(dirname "$0")/../.." || exit 1
export SHOTS="${SHOTS:-dev/shots}"
mkdir -p "$SHOTS"
for n in "$@"; do LEVEL=$n node dev/bots/together.mjs > "$SHOTS/level-$n.log" 2>&1 & done
wait
for n in "$@"; do echo "== level $n"; grep -v "^ok" "$SHOTS/level-$n.log"; grep "is won" "$SHOTS/level-$n.log"; done
