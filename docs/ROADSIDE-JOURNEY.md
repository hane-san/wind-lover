# Roadside journey and mechanical birds

26 December 2026 · Starting point `7b38b33`

## Why this ride

The six departures already had dedicated roads, distant silhouettes, birds and cultural stops. At normal speed, the rider passed a 300 m view in roughly seven seconds. Turning attacks off still left the upper finger drawing a bow. The notebook recorded achievements without offering a way back to a particular view. Repeated assaults used the same body scale even when their flight patterns changed.

The goal was to spend longer looking across a valley while following a road, then have a reason to ride it again with the bow. The three mounted choices preserve the standard fast journey, offer a quieter canter with manual looking and let a rider seek a much larger opponent. The existing attacks switch still works. A stored off choice alone preserves the previous fast ride.

## Land and architecture

The ten sites are original low-poly interpretations placed for the approach view. The locations, sizes and sequence serve a compressed fictional journey. No map service, mesh downloads or runtime dependencies were added.

| Road | Visual research and interpretation |
| --- | --- |
| Desert | [Ayaz-Kala](https://en.wikipedia.org/wiki/Ayaz-Kala) inspired stepped mud ramparts and eroded bastions. The freight loop has a disused gantry and stranded wagons. |
| Pass | A fictional red cable lift marks the climb towards [Too Ashuu](https://en.wikipedia.org/wiki/Too_Ashuu). The side valley borrows domed stone halls from [Tash Rabat](https://en.wikipedia.org/wiki/Tash_Rabat) in Naryn. |
| Issyk-Kul | [Jeti-Ögüz](https://en.wikipedia.org/wiki/Jeti-%C3%96g%C3%BCz_Rocks) inspired seven red rock fins opposite the water. The lakeside valley enlarges the crossed roof crown of a [yurt](https://en.wikipedia.org/wiki/Yurt) into an open sculpture. |
| Caravan road | The colours, arches and flanking towers of the [Registan](https://en.wikipedia.org/wiki/Registan) inspired the main courtyard. [Kalyan Minaret](https://en.wikipedia.org/wiki/Kalyan_Minaret) informed the banded brick tower on the old road. |
| Astana | The [Baiterek](https://en.wikipedia.org/wiki/Bayterek_Tower) motif becomes a golden sphere held high in a branching white frame beside the boulevard. |
| Charyn | The Valley of Castles in [Charyn Canyon](https://en.wikipedia.org/wiki/Charyn_Canyon) informed staggered sandstone towers and lighter sediment seams. |

A single merged mesh per sight shares the existing daylight material. A 67 m placement check keeps the site clear of roads, rails, water and established stops. The two gatehouses use separate piers, lintels and side halls. The original approach hid much of the stone inn behind a knoll. Sampling intervening terrain and checking the rendered approach moved it 450 m further along the detour. Splitting the rear halls also opened a visible and rideable passage.

## Travel and combat decisions

- The notebook returns to the appropriate deck about 520 m upstream. A nearby visit is recorded whether the rider is looking, fighting or passing. Names and side hints yield to battle. Selecting a site starts a fresh approach just like selecting a departure.
- Slow travel made the original 40 m shared tangent last longer than a normal held turn. In the first 96 canter trials, 29 missed the intended branch. The canter now accepts a sustained choice while the branch is still underfoot and gives more time to release the rein. Height, direction, turn side and current road must agree. Physical ground selection is unchanged.
- The upper pointer controls the camera in the explicit sightseeing mode only. The bow canvas is cleared and hidden to avoid a stale signal when changing modes. Releasing or cancelling the pointer recentres the camera. Opening the menu or travelling resets the input.
- A shared articulated airframe takes a patrol slot. Its colour, crest, wing sweep, folding and volley order vary by region. A wing socket is both the launch source and the arrow target. Removing a wing cancels its pending launches. Committed projectiles continue under the usual cover and graze rules. Two wings unlock the chest. This gives three distinct one-hit decisions without a health bar. Low health and unsuitable openings fall back to ordinary patrols.

## Evidence

- `node --test --test-isolation=none tests/*.test.mjs` passed 134 tests.
- `tests/central-guidance-browser.py` passed 64 gallop and 96 canter fork combinations, including both ends of all four branches, as well as the earlier short-dodge, coasting and paused camera checks.
- `tests/road-trip-browser.py` exercised the six hunts with canvas pointer events at 390 × 844. All six went through both wing sockets and the chest with three hits, and switching a live hunt to sightseeing removed the rig and ammunition. The ten notebook visits showed no hostile formation or rounds. The observed quiet speed was 18.8–19.8 m/s, rising to 40.6–42.8 with forward input and dropping below 0.1 under a held brake. Both gate runs advanced over 45 m at full health. Stored visits and mode survived reload.
- `tests/central-journey-browser.py --suite all --seconds 60` exercised ordinary health under three delayed-input policies at six departures. The earlier build recorded 35 warnings, 172 hits from 174 shots and four interruptions. This iteration recorded 35 warnings, 161 hits from 164 shots and seven interruptions. Neither set had a death or stuck pointer. The smaller target count reflects some three-shot encounters replacing full patrols. The suite also checks ordinary cultural corridors, cover and interrupted attacks.
- Software WebGL and scripted controls support repeatable regression checks. They cannot establish real-device frame rate, first-time difficulty or every possible off-road approach. Further human play should focus on wing readability at dusk and whether players recognise the first shared tangent.
