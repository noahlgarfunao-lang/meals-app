#!/usr/bin/env bash
cd "$(dirname "$0")"
command -v node >/dev/null || { echo "Instala Node.js (LTS): https://nodejs.org"; exit 1; }
[ -d node_modules ] || npm install
[ -f data/leanmeals.db ] || node --disable-warning=ExperimentalWarning seed.js
(sleep 2; (open http://localhost:3000 || xdg-open http://localhost:3000) >/dev/null 2>&1) &
node --disable-warning=ExperimentalWarning server.js
