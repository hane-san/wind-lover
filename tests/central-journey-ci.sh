#!/usr/bin/env bash
set -euo pipefail
mkdir -p /tmp/wind-journey-ci
python tests/music-browser.py --browser "$WIND_BROWSER" --three /tmp/three.min.js --out /tmp/wind-journey-ci/music | tee /tmp/wind-journey-ci/music.log
node --test --test-isolation=none tests/*.test.mjs | tee /tmp/wind-journey-ci/units.log
python tests/central-journey-browser.py --suite wind --browser "$WIND_BROWSER" --three /tmp/three.min.js --out /tmp/wind-journey-ci/wind | tee /tmp/wind-journey-ci/wind.log
python tests/central-journey-browser.py --suite passage --browser "$WIND_BROWSER" --three /tmp/three.min.js --out /tmp/wind-journey-ci/passage | tee /tmp/wind-journey-ci/passage.log
python tests/central-journey-browser.py --suite marked --seconds 40 --browser "$WIND_BROWSER" --three /tmp/three.min.js --out /tmp/wind-journey-ci/marked | tee /tmp/wind-journey-ci/marked.log
python tests/central-journey-browser.py --suite exploration --browser "$WIND_BROWSER" --three /tmp/three.min.js --out /tmp/wind-journey-ci/exploration | tee /tmp/wind-journey-ci/exploration.log
python tests/central-journey-browser.py --suite culture --browser "$WIND_BROWSER" --three /tmp/three.min.js --out /tmp/wind-journey-ci/culture | tee /tmp/wind-journey-ci/culture.log
python tests/central-journey-browser.py --suite combat --seconds 60 --browser "$WIND_BROWSER" --three /tmp/three.min.js --out /tmp/wind-journey-ci/after | tee /tmp/wind-journey-ci/after.log
git worktree add --detach /tmp/wind-journey-baseline 0cc97dbc5877f440b0db306456f43f9902a19b77
cp tests/central-journey-browser.py /tmp/wind-journey-baseline/tests/central-journey-browser.py
python /tmp/wind-journey-baseline/tests/central-journey-browser.py --suite exploration --baseline --browser "$WIND_BROWSER" --three /tmp/three.min.js --out /tmp/wind-journey-ci/before-exploration | tee /tmp/wind-journey-ci/before-exploration.log
python /tmp/wind-journey-baseline/tests/central-journey-browser.py --suite combat --seconds 60 --baseline --browser "$WIND_BROWSER" --three /tmp/three.min.js --out /tmp/wind-journey-ci/before | tee /tmp/wind-journey-ci/before.log
python tests/featured-browser.py --full-only --vehicle horse --browser "$WIND_BROWSER" --three /tmp/three.min.js --out /tmp/wind-journey-ci/drives | tee /tmp/wind-journey-ci/drives.log
python tests/tunnel-sky-patrol-browser.py --browser "$WIND_BROWSER" --three /tmp/three.min.js --out /tmp/wind-journey-ci/tunnels | tee /tmp/wind-journey-ci/tunnels.log
python tests/monsoon-browser.py --browser "$WIND_BROWSER" --three /tmp/three.min.js --out /tmp/wind-journey-ci/sampler | tee /tmp/wind-journey-ci/sampler.log
python tests/projectile-cover-browser.py --browser "$WIND_BROWSER" --three /tmp/three.min.js --out /tmp/wind-journey-ci/cover | tee /tmp/wind-journey-ci/cover.log
python - <<'PY'
import json
from pathlib import Path
root=Path('/tmp/wind-journey-ci');a=json.loads((root/'after/result.json').read_text());b=json.loads((root/'before/result.json').read_text())
for after,before in zip(a['runs'],b['runs']):
 assert (after['route'],after['policy'])==(before['route'],before['policy'])
 assert after['minHull']>=before['minHull']-1,(before,after)
 assert after['hits']>=max(3,before['hits']*.7),(before,after)
print('WIND_QA_SUMMARY:'+json.dumps({'before':b['runs'],'after':a['runs']}))
PY
