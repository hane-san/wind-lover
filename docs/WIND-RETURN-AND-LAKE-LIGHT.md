# Wind Return and the westward shore

12 December 2026 · Central Asia · baseline `a8d4050`

## The ride

A near miss already had a sound and a spark. It now changes the next decision. While galloping, a graze offers 2.4 seconds to draw a faster answer. Keeping the reins in motion through that draw matters because incoming rounds still travel. The small pair of feathers and the gold string carry the timing. The menu explains the gesture under 馬上の弓と風返し.

A return hit holds the launcher clock for 0.65 seconds, capped at one window. The target of the last visible lock is checked again at release. Moving through the valley, watching a crossing interceptor and recognising the next formation all remain relevant. The six opening motifs and timing rules are in [the current design](DESIGN.md).

## What changed in the landscape

- Issyk-Kul uses one surface across the fine/coarse terrain boundary. Sun direction, horizon, phase and time are shared with the sky. Weather blends by distance from the lake even when a rider leaves the road. A little moonlit fill keeps the saddle visible on dark tarmac.
- Cloud folds, road wear and lake ripples sample one deterministic 256-pixel square texture with mipmaps. The Japanese and South-East Asian skies retain their existing treatment.
- The old range could terminate vertically at the camera limit. Lowering distant silhouettes before that limit, varying snow and shade on each face and tapering the ends restores a receding skyline. The pass and Charyn banks also have variations in their physical height fields.
- The caravan detour raised the ground along the Astana boulevard. The city plain now grades down from this bank with a separate protected shoulder for the higher route. On the desert railway, flush sleepers follow the actual rail bed. The rectangular patches beyond the line have been removed. Large tiled panels skip steep sites.

## Evidence

Each 60-second run used ordinary initial health, one of three input policies and one of six departures. The browser injected pointer events for steering and drawing and stepped the game's actual physics, encounter and camera code. These are controlled rides at a 20 Hz input cadence.

| Measurement across 18 rides | Baseline | Revised |
| --- | ---: | ---: |
| Completed rides | 18 | 18 |
| Rides with damage | 1 | 1 |
| Shots / hits | 174 / 172 | 175 / 173 |
| Grazes | 79 | 68 |
| Return hits | 0 | 22 |
| Warnings | 35 | 35 |
| Mean scenic seconds per minute | 28.83 | 28.84 |
| Largest distance from road centre, m | 8.01 | 7.68 |

The encounter count and rest time are stable. The shot policy selects visible targets from game state, so its high accuracy cannot establish difficulty for a person. The timing of chunk publication can vary slightly between runs.

- The wind fixture in both orientations confirmed two grazes earned one shot, a cancelled draw kept the reserve, a 315 m shot arrived in 18 frames at 60 Hz and a separate incoming round advanced throughout the delay. Expiry, damage, injury immunity, a roof, input reset and travel cleared or blocked the reserve.
- Six additional 90-second rides with held draws exercised the bow response. The sky-rhythm and projectile-cover probes exercised the launch sequence, a stationary sentry, cover ordering and removal of the last launcher.
- Both WebGL versions passed 990 cover rays across 110 pass segments, forward and reverse shelter views, six regional skies, three lake phases and six patrol profiles in three viewports. The suite checks that water and sky share uniforms. Fixed phase views are visual fixtures, separate from the travel-led climate test.
- The 125 Node tests include clearance on both terrain grids, all twelve scheduled figures and deterministic texture generation. Browser checks also covered city/station passages and five kinds of cultural stops.
- Offline Web Audio exercised all 30 cached variants, scheduled cancellation and six rapid returns. Peak absolute amplitude was 0.646 in the rapid test. The voice cap stays at 24.

For reproduction see [development and validation](DEVELOPMENT.md). No physical phone frame-rate measurement or human play study was made. A useful next observation is whether a new rider notices the feathers while concentrating on the road.
