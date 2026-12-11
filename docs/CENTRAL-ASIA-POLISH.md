# Central Asian riding and combat polish

11 December 2026. This pass audits the current game rather than returning to an earlier prototype. The six Central Asian departures, open road network, free reins, fixed-grip bow, small mounted hit area, saved camera settings and 38-track soundtrack remain the baseline.

## Road surfaces and distant terrain

Some mountain and canyon road verges were covered by terrain triangles even though the analytical road centre was clear. At the mobile grid resolution, confirmed examples protruded approximately 1.68m on the Osh-inspired road and 2.05m on the canyon road. A nearest-road query could also choose a higher adjacent road and conceal the lower road's required clearance.

The cut-and-fill terrain now reserves the complete road footprint plus an 18m shoulder, with the terrain 0.45m below the analytical deck. Where footprints overlap it uses the lowest eligible deck. The existing bridge eligibility rule still preserves valleys beneath genuinely elevated roads. Both physics and rendered terrain use this same field. Road UVs and upward triangle winding were checked; neither required changing.

Coarse terrain previously omitted only quads whose four corners belonged to loaded detail chunks. Partial triangles could remain beneath a newly loaded chunk, and the snapshot became stale as detail streamed. `world/terrain-mask.js` provides a live 16×16 nearest-filtered mask of published 480m chunks. Both coarse ground and distant railway fragments discard precisely inside that footprint. Publishing or removing a chunk updates the same texture and origin together; unchanged footprints do not upload again. Coarse geometry stays available outside the footprint, including after detail unloads. This adds no render pass.

## Dodges, junctions and physical decks

A short dodge on the mountain road could select `mountain-roam` simply because the narrower branch became slightly closer. Short or gentle reins now retain the preferred Central Asian corridor, as they already did in the sampler. A strong held gesture can still choose a branch or leave the road. Existing legacy railway and highway preferences receive the same protection while the rider remains on that deck and faces along it.

Physical road selection considers every occupied corridor and the deck beneath the feet, independently of steering intent. The final ground choice also compares legacy road/rail decks. This prevents nearby higher branches lifting the horse at a shallow junction and preserves separate levels at bridges.

Paused impact shake no longer generates a new random camera offset on every rendered frame. Lens tuning still responds while the rider is paused.

## Attacks obey cover

Previously, hostile rounds could hit or reward a graze before checking terrain, and in-flight rounds ignored solid building and tunnel boxes. `world/projectile-cover.js` indexes the published colliders into 128m cells and sweeps each projectile segment through exact rotated boxes and ramp wedges. Vertical rays, thin walls and partially intersected segments are included. The index rebuilds when the published collection changes; explicit invalidation is available for in-place edits.

Main rounds clip their relative rider sweep at the earliest obstruction. Cover before the rider stops a hit or graze; cover after the rider still permits the earlier contact. Terrain checks sweep the elapsed ballistic/analytic path, using two chords and samples at most 4m apart. Distant work remains staggered at approximately 0.14s, with immediate checks near the rider. The legacy guided missile pool uses the same cover callback. Existing finite projectile, trail and smoke pools remain bounded. Flyby stereo follows the rider's direction rather than the world's Z axis.

Hidden launchers no longer create empty warnings or consume a geometric salvo without firing. Visibility readiness is checked at a bounded cadence and checked again at launch. Killing the last launcher clears its orphan warning so the remaining interceptor can finish its attack/recovery cycle. Volley timing, frozen launch aim, bow gesture and one-hit feedback retain their current design.

## Regression checks

The added checks cover distinct failure modes:

- `central-terrain.test.mjs`: more than 65,000 actual triangle-height comparisons across all eleven prepared Central Asian roads, five lanes and both 12m/8.57m grids; separate upper/lower bridge checks.
- `central-surface-browser.py`: actual rendered terrain/road ray intersections at seven sites in both mobile and desktop configurations; shader compilation and pixel assertions for coarse ground and railway mask additions, removals and origin shifts.
- `central-guidance-browser.py`: short mountain-road dodges, both travel directions and three legacy railway junctions at 20/60/120Hz; a deliberately held turn must still enter the roaming road; paused impact camera and paused lens tuning.
- `projectile-cover-browser.py`: live kinetic/missile contact order around thin, rotated and overhead cover, terrain before/after the rider, grazing, guided missiles, hidden launchers and an orphan warning after the last launcher is shot.
- Pure cover tests also compare the spatial index against a rotated-box/ramp oracle and verify that a local query among 5,001 separated boxes tests only its local candidate.

Full mountain/lake drives, four roaming roads, northern links, six-departure riding/archery, attack choreography, the optional sampler, and audio regressions accompany these checks. Browser fixtures use Chromium with software WebGL and controlled timesteps. They verify geometry, state and output; they do not establish real-phone frame rates or human difficulty preferences. The music tests check real decoded loops and shared-context playback, rather than assuming unchanged music is safe.

The complete unit run passes 110 tests. Full scripted horse drives finish approximately 17.1km of the mountain road and 36.0km around the lake with ordinary health. Six 90-second mounted combat runs retain normal health checks; all three native bow viewports and 20/60/120Hz aim response pass. The sampler retains fourteen native departures, its complete circuit, both portals and three ordinary-health combat runs. The legacy smoke test samples the feet at the rendered railway deck (`railY + 0.16m`) rather than 16cm below it; its water, missing-deck, burial, broken-span and lower-road guards remain in force.

All 38 encoded music loops decode and pass the existing level, seam and tail checks. The live shared-context audio audit includes loop wraps, manual switching, automatic quiet-phase rotation, persistent off/on settings and an intentional 1.6-second main-thread stall. Its recorded 27.18 seconds have a minimum 100ms RMS of 0.0145 and maximum adjacent-sample step of 0.0476. These are scripted output measurements, not a guarantee for every playback device.
