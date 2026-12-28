# One melody and a steadier crossing

28 December 2026 • Baseline `9bda545`

## What the rider hears

The departing song used to overlap the incoming arrangement for up to three seconds. An interrupted fade could also leave a third source alive. Menu gestures and regional selection both tried to start playback on departure.

The gesture now resumes the shared audio clock. The departure event chooses the music. A superseded download is cancelled, with a generation check for work already decoding. The old song keeps looping until its replacement is ready. Both source events use the same Web Audio timestamp. The outgoing voice ramps to zero over at most 620 ms and the incoming voice rises from zero with a 55 ms shoulder. Manual, Central and island fades keep their respective 0.9, 2.4 and 3 second envelopes. Dwell starts when the new source actually starts.

An interrupted transition cancels future starts and retires remaining audio before another source can play. A background tab pauses music and mutes the effects bus. Returning before departure leaves the player idle. A menu keeps music running and fades the effects bus independently. Songs, controls and saved settings are unchanged.

## What the renderer does

- The connected island world publishes 5,890 fixed colliders. Loading relief used to republish them and rebuild projectile cover. Relief now updates only the detailed terrain footprint. Central tiles still publish their meshes and solids together.
- A local index preserves collider order for ground, steering, camera and enemy queries. A long sweep falls back to all solids. Replace a published list when editing static geometry. Merely moving a collider in place cannot invalidate the index.
- Terrain sampling reuses temporary district weights. Public weather snapshots keep independent copies. Fixed terrain topology shares CPU arrays. Air currents and thermal particles retain their phases and reusable point buffers when neighbouring tiles change.
- Stationary scenery is culled only beyond opaque fog along the view axis. Smaller bay batches allow normal frustum rejection. The sea, unfogged sky and fading road signs retain their own rules.
- Tile work yields between smaller groups of buildings, road segments and trees. The 2 ms budget falls to 1.25 ms during sustained slow frames. The resolution controller smooths by elapsed time. Static menu backgrounds redraw at most four times per second outside the camera editor.

## Evidence

The Chromium music check observed 18 played intervals, zero overlap and a single surviving source. This included a delayed download, rapid requests, interruption during a scheduled change and repeated OFF/ON. A separate recording of eight road approaches checked the local themes and retained manual selection. The minimum measured 100 ms RMS was 0.0053 in the menu and stall run and 0.0049 on the approaches. These measurements cover the tested browser and sequences.

The bridge run checked 1,215 road samples and crossed both ways. The bay lap and 14 island departures passed. The terrain probe in the cover test now verifies that it intercepts the current surface function. The dodge harness covers the three newer figures alongside the original nine and accounts for launch delay and gravity.

## Measuring frame work

Use `tests/frame-pacing-browser.py` with the same local Three.js r128 bundle and an idle host. Supply `--root` to point at an earlier checkout. Each 16 second sightseeing simulation discards its first 60 updates and samples the next 900. It measures simulation and visual updates, excluding explicit draws. Two separate WebGL draws per route report geometry counts and flush before timing resumes. Music and combat are off for these comparisons.

One paired Chromium run on the two-core cloud host yielded the following results. Timings are milliseconds per update. Builds count projectile-cover index publications after departure.

| Approach | Mean before | Mean after | p95 before | p95 after | Builds before | Builds after |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Issyk-Kul | 4.96 | 2.54 | 13.1 | 6.3 | 11 | 11 |
| Osh pass | 3.76 | 2.37 | 7.6 | 6.5 | 6 | 6 |
| Toyosu | 3.28 | 0.45 | 5.4 | 1.8 | 1 | 1 |
| Shiokaze crossing | 5.70 | 0.95 | 16.8 | 3.1 | 51 | 0 |
| Khaosan | 6.52 | 1.31 | 13.4 | 3.4 | 32 | 0 |
| Inner Angkor | 6.79 | 0.99 | 12.9 | 2.9 | 31 | 0 |

The first bridge draw submitted 163,794 triangles, down from 493,922. The rides covered the same distances to the nearest metre. All six p99 values also fell. Individual outliers remain. The slowest Khaosan update rose from 50.8 to 83.3 ms and the slowest mountain update from 30 to 38.7 ms. Neither a cooperative budget nor this short run establishes a worst-case limit. A long ride with a hardware GPU and a phone thermal trace would help separate rendering, scheduling and garbage collection.

The separate dodge check held 800 live rounds for 120 updates. It verified atomic publication, cancellation of stale work and resolution recovery. The camera check covered a blocking wall, recovery, enemy approach and tunnel clearance. These checks measure scripted behaviour and do not establish phone FPS.
