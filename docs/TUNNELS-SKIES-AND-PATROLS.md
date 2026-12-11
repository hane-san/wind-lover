# Tunnel lining, changing skies and varied patrols

11 December 2026. This follows the Central Asian surface/cover audit. The owner asks for careful tunnel texture mapping, more distinctive enemy behaviour, slightly more frequent encounters and more beautiful skies. Current riding, bow input, saved cameras, connected worlds and the soundtrack remain the baseline.

## Concrete that follows the road

The Osh-inspired shelters previously used independent wall and ceiling boxes, extended slightly beyond each road segment. Their overlaps and level undersides could create untidy joins on a climbing curve.

`world/tunnel-lining.js` builds continuous spans from the road's shared endpoint positions, lateral normals and heights. Walls and ceiling slabs meet at the same height. Continuous spans omit internal end faces; genuine openings retain their caps. At a gallery/full-tunnel transition, only the exposed roof overhang is capped. Gallery daylight gaps and the broad existing riding corridor remain. Solid cover bounds are calculated from every curved/sloping span corner, including the lateral endpoint normals. Using only the centre-line length missed roof corners by up to approximately 0.50m in the new continuous geometry; the corner-derived bounds close that gap.

The shared Lambert lining material adds pale aged concrete, mineral streaks, faint aggregate and formwork bands. Its coordinates are measured in world metres, so adjacent pieces share their pattern and it needs no image UVs, texture download or per-segment repeat value. Fine grain and thin bands fade with the screen-space footprint, preventing distant details turning into moiré stripes. The material requests standard derivatives for WebGL 1; the same shader also runs under WebGL 2. It uses the existing lighting and fog. Lining is merged per loaded chunk, without another full-screen pass or dynamic light.

The browser audit checks all 110 shelter segments at three positions and three lateral lanes: 990 upward ray tests, including 309 covered points and 681 open points. It checks the underside's winding, slope agreement, missing roofs, daylight openings, finite attributes and duplicate triangles in the published meshes. Separate close views cover forward/reverse travel in portrait and landscape, and confirm the compiled material uses the metric pattern rather than an image map.

## A sky with changing depth and colour

`world/central-sky.js` supplies five continuous regional palettes: dry desert gold/blue, mountain blue/silver, clear lake light, warm urban light and open steppe skies. Position, altitude and a slow weather phase blend colour, cloud coverage and cloud shape without random frame changes or palette jumps.

Central Asia now has analytic wisps and soft billowing clouds inside the existing sky shader, with warm light near the sun and a clear horizon for distant architecture and incoming missiles. The fog follows the resulting horizon colour. The existing sampler sky branch retains its regional treatment.

The lake's travel-led clear day, western sunset and stars keep priority over the new palette. Night clouds darken, and cloud opacity softens stars behind them. The new shader adds no sky mesh, screen pass, particle pool or light.

## Six different patrols

The Central Asian patrol planner selects a regional starting profile and advances through six silhouettes. The original 6–7-body patrol budget, safe ground-emplacement fallback and single interceptor remain.

| Profile | Silhouette and slow manoeuvre |
| --- | --- |
| Echelon | Staggered high and low targets with a gentle lateral drift |
| Crescent | A curved fan that opens and gathers slowly |
| Chevron | A V shape whose wings pulse in depth |
| Stair | A stepped formation with a travelling vertical wave |
| Split wings | Two groups swaying in opposing directions |
| High arc | A high arc with a rolling height/depth wave |

The shape changes affect the actual target positions. Motion remains bounded below 4m/s in the tested 15-second profile windows. The formation's closing pace varies slightly, from 22 to 24.5m/s relative closing policy, around the previous 23m/s. The caller freezes the manoeuvre clock during an attack cue, retaining readable launch sources. Portrait/landscape scaling, terrain/building clearance and forward-only approach remain.

The 12 geometric missile patterns, committed launch-time aim, three separated salvos, close machine-gun range, bow response and hit/graze sizes keep their current rules. Easy unarmed scouts and the diving interceptor still provide different target roles. The sampler continues using its original patrol layout and cadence.

## Slightly more encounters, with room for scenery

Central Asia divides the regional scenic rest by 1.22, with a nine-second minimum. Opening sightline checks, sharp-turn suppression, 2.6-second warnings, three-salvo limits and the bow-answer windows remain. Low health still earns extra respite. Shelter and attack-off cancellation remain immediate.

In a controlled 20-minute simulation where each fight is cleared after ten seconds, warning counts change as follows:

| Region | Previous cadence | New cadence | Scenic time in the new run |
| --- | ---: | ---: | ---: |
| Desert | 34 | 38 | 559s |
| Mountain | 30 | 33 | 631s |
| Lake | 37 | 41 | 505s |
| City | 33 | 37 | 574s |
| Steppe | 32 | 36 | 588s |

This is approximately 10–13% more encounters in that fixture, with 42–53% of its time still scenic. Natural timing depends on riding, sightlines, cover and how quickly the patrol is defeated.

## Verification

The unit suite includes continuous/sloping span geometry, face winding, shared boundaries, partial caps, regional weather continuity, lake-night clouds, all six motion profiles, unchanged baseline layouts and denser encounter pacing with low-health respite. Browser checks cover actual WebGL 1/2 shaders, all shelter panels, forward/reverse portraits and landscapes, six regional skies, lake stars and six patrol profiles across three viewport sizes.

Full mountain/lake horse drives, six-departure ordinary-health archery, geometric/direct/ballistic/cruise dodges, interceptor recovery, projectile cover and the live shared-context music audit accompany the new tests. Music remains continuous during load/switch/cancellation and a deliberate 1.6-second main-thread stall. Encoded music and saved track IDs are unchanged.

These are controlled Chromium/software-WebGL regressions and inspected screenshots. They do not establish physical-phone frame rates or human difficulty preferences.

The final unit run passes 118 tests. Both WebGL versions pass all 990 shelter rays and the metric-material compilation checks; the final WebGL 2 run also checks that every covered test ray stops a projectile. Six patrol profiles remain visible and targetable in all three tested viewports (390×844, 844×390 and 320×568). Full horse drives finish approximately 17.1km on the mountain road and 36.0km around the lake at normal health. All six 90-second riding/archery runs survive with three health in this fixture; this is a scripted control policy, not a human difficulty assessment. The live music audit records 25.86 seconds, with minimum 100ms RMS 0.0164 and maximum adjacent-sample step 0.0474.
