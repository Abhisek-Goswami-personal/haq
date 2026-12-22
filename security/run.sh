#!/bin/sh
# Haq attack simulation. Needs Python 3, Node 18+ and Playwright (npm i -D playwright).
# Run from the repository root:  sh security/run.sh
set -e
node scripts/build.mjs >/dev/null
python3 security/prepare.py
S=security
PIDS=""
start() { python3 $S/serve.py "$1" "$2" "$3" & PIDS="$PIDS $!"; }
start dist 8801 prod; start dist 8802 none; start $S/evil 8803 none
start $S/distevil 8804 prod; start $S/distevil 8805 none; start $S/disttamper 8806 prod
# Stop only our own servers, and keep the result of the attacks: stopping a server must not turn a pass into a fail, or a fail into a pass.
trap 'code=$?; kill $PIDS 2>/dev/null || true; exit $code' EXIT
sleep 1
node $S/attack.mjs 8802 nocsp
node $S/attack.mjs 8801 prod
node $S/attack2.mjs
node $S/attack3.mjs
node $S/mt.mjs
node $S/proto.mjs
node $S/attack4.mjs 8801
