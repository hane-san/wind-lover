# Central Asian cultural detours and repeated riding checks

11 December 2026. This pass makes the existing journey more rewarding to approach and explore, using the owner's shared brief as the design reference. The mounted bow, core riding pace, six main departures, enemy budget and 38-song soundtrack remain the starting point.

## Actual shortcomings found

The first exploration probe traced a clear rendered lane between skyline buildings, then rode it at normal health. A generic 180m-wide solid still covered the gaps: the city passage cost one health despite zero visible building intersections. The station group also contained an invisible solid across its visible gap.

Three skyline families now build rendering and collision from the same component descriptions: city blocks, station wings/tower and domed architecture. Windows and thin ornament stay on the visible bodies; open spaces between buildings remain open. A permanent-solid spatial reservation keeps generated props out of their buildings and passages without copying the whole collider collection on every placement attempt.

The former near-rail desert scenic sequence included orchard-like rows. It now uses low, irregular saxaul-inspired growth. Mountain sequences gain tiered Schrenk-spruce-inspired silhouettes, with snow/treeline gating. Fruit trees remain in cultivated lakeside/caravan-road settings.

## Close places to discover

Original small compositions give the roadside cultural scale alongside the older monumental ruins:

- Felt camps with low round shelters, restrained red bands, a wooden frame and open crown/rafters.
- Caravan courtyards with broad front/back gateways, side arcades, weathered stone and muted blue accents.
- Cultivated fruit-tree enclosures with open central riding lanes.
- Steppe wells and canyon windbreaks with sparse dryland shrubs.

The current terrain accepts thirteen stops across all six departures. Candidates come from the existing routes and railway, and are accepted only on suitable terrain outside every road and existing permanent solid. Courtyard supports extend into the ground while their roofs stay level. The camps use the local soil height; alpine snow excludes unsuitable felt-camp sites. Generation is deterministic and independent of transient chunk state. Existing scenic props and new large landmarks reserve their space.

There is no added quest HUD, currency, forced warp or interaction button. The reward is finding a locally distinctive place, riding through it, seeing its details and continuing the connected journey.

## Room to look without pausing a fight

Deliberately brake below 12m/s near a cultural stop during a scenic interval and new encounter preparation waits. Releasing the brake, galloping away or drawing the bow resumes the normal clock. This does not freeze an active fight, cancel existing missiles or grant immunity. It gives an intentional sightseeing stop some quiet while preserving the slightly lively normal riding cadence.

The original world/atlas controls and off/manual music settings are unchanged. No terrain floor or extra road surface is placed over the existing mesh.

## Repeated control policies

The new native-pointer harness uses two independent fingers, real input capture/cancellation, live wind and ordinary health. It compares six departures under three repeatable policies:

| Policy | Reaction | Draw | Aim offset | Behaviour |
| --- | ---: | ---: | ---: | --- |
| Eager | 0.18s | 0.36s | up to 3px | Frequent shots and early lateral responses |
| Reactive | 0.42s | 0.55s | up to 10px | Slower selection and incoming-fire response |
| Touring | 0.65s | 0.70s | up to 14px | Limited firing windows and brief braking |

These are deliberate simulated policies, not measurements of people. The same seeds, viewport, wind updates and controller are used before and after. The policies are repeatable inputs rather than frame-exact replays; rendering/start-up timing can still change individual shots or contacts. Counts, health, cancelled candidates, travel, lateral excursions and quiet intervals are recorded, without inventing a player study.

The publication harness also drives every accepted cultural stop using native reins whilst the normal rendering loop runs, recording each passage's health, progress and lateral excursion.

Additional probes ride actual building gaps and cultural centre lanes, compare visible/physical blockers, check quiet inspection and active-combat clocks, inspect rendered frames and retain full mountain/lake, tunnel, cover, sampler and recorded-audio regressions.

## References and interpretation

- [UNESCO — Western Tien-Shan](https://whc.unesco.org/en/list/1490/): varied landscapes, forest communities and the importance of cultivated fruit diversity inform the contrast between mountain vegetation and cultivated orchards.
- [UNESCO — Chang'an–Tianshan Silk Roads corridor](https://whc.unesco.org/en/list/1442/): caravanserais, way stations and connected routes inform the courtyard/stop vocabulary, without claiming a measured reconstruction of a particular inn.
- [Yurt construction overview](https://en.wikipedia.org/wiki/Yurt): felt covering, timber wall structures, roof ribs and a crown inform the small original camp silhouettes.
- [Schrenk's spruce](https://en.wikipedia.org/wiki/Picea_schrenkiana): native Central Asian mountain context informs the narrow conifer silhouette.
- [Saxaul](https://en.wikipedia.org/wiki/Haloxylon_ammodendron): drought-adapted shrub/tree growth informs the lower, irregular desert vegetation.

The world compresses geography, elevation and time. Motifs, dimensions and compositions are original game interpretations, not ethnographic or geographic replicas.

## Reproducible evidence

[All 123 unit checks and the complete riding/audio suite passed](https://github.com/hane-san/wind-lover/actions/runs/48809693966). The matched run contains 36 one-minute rides: 18 before and 18 after. All 18 revised rides survived, with start-to-finish displacements totalling 44.75km and 171 hits from 174 releases. Their maximum lateral offset was 7.95m, and all revised rides retained full health in this run. An earlier matched pass included one brief health loss and recovery for the touring policy in the canyon; all revised rides survived that pass as well. Both skyline gaps changed from one invisible physical blocker to none; the city gap changed from losing one health to a full-health pass. Five different cultural centre-lane visits passed at ordinary health, and the braked scenic clock held while an actual active patrol continued. The normal-rendering pre-publication run then traversed all thirteen accepted stops at full health, with at most 0.35m of lateral excursion. It also verified 75 served files, the six Central departures, fourteen atlas destinations, both portals, the tunnel lining and default-on music, without a page error. Its base was an isolated local server on the runner; the same harness separately checks the actual Pages URL after integration.

Recorded music checks include loop wrap, quiet-journey rotation, a 2.4s fade, outgoing playback during loading, saved settings, one shared context and a deliberately introduced 1.6s main-thread stall. The captured 37.74s output passed the existing continuity bounds; this is not a claim about every playback device.

The shared Cloud executor disconnected during this pass after the initial local baseline runs. Implementation and further checks continued on an isolated GitHub branch using a read-only GitHub Actions runner, with generated frames and JSON/log artefacts. Production is integrated only after the relevant checks pass. [The normal-rendering pre-publication evidence](https://github.com/hane-san/wind-lover/actions/runs/48810929517) and the workflow artefacts distinguish the isolated server from the public site. The workflow can be run manually for the recorded comparison; update the historical baseline when intentionally changing the control specification.

Software-WebGL checks establish behaviour in that environment. Scripted survival and screenshots do not establish human difficulty or physical-phone FPS.
