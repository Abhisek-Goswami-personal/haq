#!/bin/sh
# Haq attack simulation. Needs Python 3, Node 18+ and Playwright (npm i -D playwright).
# Run from the repository root:  sh security/run.sh
set -e
node scripts/build.mjs >/dev/null
python3 security/prepare.py
S=security
python3 $S/serve.py dist 8801 prod & python3 $S/serve.py dist 8802 none & python3 $S/serve.py $S/evil 8803 none &
python3 $S/serve.py $S/distevil 8804 prod & python3 $S/serve.py $S/distevil 8805 none & python3 $S/serve.py $S/disttamper 8806 prod &
trap 'kill $(jobs -p) 2>/dev/null' EXIT
sleep 1
node $S/attack.mjs 8802 nocsp
node $S/attack.mjs 8801 prod
node $S/attack2.mjs
node $S/attack3.mjs
node $S/mt.mjs
node $S/proto.mjs
node $S/attack4.mjs 8801
