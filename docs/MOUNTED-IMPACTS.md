# Mounted impacts and near misses

29 December 2026

## What to look for

- On either map, watch the amber brackets on ordinary launchers. Each missile follows its course after launch. The preferred opening alternates sides and favours the inside of the road near the verge. The centre of a hollow figure now has a threat at saddle height.
- Slip past a round at a gallop. A short turquoise stroke and stereo cue mark its passing side. Fire before the two feathers expire. The gold diamond indicates a different opportunity. Hitting that machine before it fires cancels the signalled attack and earns the same counter.
- Release, impact and break-up have distinct timings. The centre clears as torn plates and sparks spread. A second flash follows after 94 ms. The last machine or the giant bird’s core has a heavier collapse. The burst pool is capped at 120 sprites. The weapon cache holds 33 clips with a limit of 24 simultaneous voices.

## Regression checks

The previous position buffer rounded every physics step to single precision. At the bay’s 180 km offset a component of 0.72 m/s could disappear at 120 Hz. After three seconds a nominal centre hit could miss by 2.16 m. Keep the double-precision accumulator separate from the GPU buffer.

- `sky-rhythm-browser.py` checks direct, lofted and cruising arrivals. At two world offsets it also checks direct hits and passes 47 cm to either side at 20, 60 and 120 Hz. All 18 close-range cases agreed. A closing round cannot award a premature counter.
- `archery-browser.py` checks the full warning band. In a 180 s invulnerable ride, missile cues spanned 249–502 m and gun cues reached 141 m. The final sample alone can be a third volley. In separate ordinary-health rides the rider survived on all four roads.
- `monsoon-browser.py --webgl1` exercised Toyosu, Angkor and Khaosan for 90 s each and recorded 31 hits in 32 releases. The Angkor check also tests the reserve and map transfer.
- `weapon-audio-browser.py` renders the strike, collapse, fragments and passing side at 44.1 and 48 kHz. Six shots 210 ms apart with a heavy final hit peaked at 0.612 in the isolated effects test. Check the balance against wind, hooves and music on phone speakers.

These are scripted Chromium checks. The screenshots at 320, 390 and 844 CSS pixels help judge clutter. Software rendering times do not predict mobile frame rates. See [the current design](DESIGN.md) for the live settings.
