# Marked patrols and optional roads

25 December 2026 · Central Asia · compared with `d5ec937`

## The decision at bow range

On a desert ride without firing, the third missile cue started 318 m ahead at 27.80 s and ended at 28.40 s. A 300 ms reaction and a half-second draw could not answer it even before arrow flight. A whole formation also used to light up before the nearest gunner was selected. Shooting the expected source could leave a neighbour ready to fire immediately.

The first two figures retain their timing. The last figure can now have a marked coordinator, and a close burst has one marked gunner on horseback in Central Asia. A gold diamond identifies that machine throughout the warning. A shot that lands in time breaks the mark, spends that attack and can earn the next wind return. The normal 2.4 s window does not stack. Losing the source cancels preparation. Each delayed gun row checks its source and plays its report when emitted. A previous missile or round remains live.

The marked-only riding check uses the reactive route seeds with 0.30 s reaction, 0.46 s requested draw, 10 px pointing variation and 50 ms input steps. Each route runs for 40 s with normal health and a second finger on the reins. With 1.32 s missile and 1.05 s gun warnings, 5 of 12 releases prevented the attack. A 140 m forward distance could still mean an arrow flight of over 220 m to a high gunner. At 1.42 s and 1.23 s, 11 of 12 releases prevented the attack across all six routes. One shot on Charyn did not stop the attack. These are scripted opportunities. Check thumb reach and perceived urgency on a phone.

## The next quiet stretch

The flock follows a fixed flight in the landscape. A mounted rider sees the crossing under clear conditions, just before the scout pair or after defeating a patrol. The local notebook records a sighting when a visible bird passes the camera and cover tests. A separate entry records an interrupted attack in each region. Neither requires an extra button during play. A detour stamp requires reaching its middle fifth, from either end. Browser storage is optional. The current session still works if storage is blocked.

The six birds are regional motifs. The wing beats, spans, banks and group spacing distinguish lake gulls, golden eagles, sandgrouse, white storks, demoiselle cranes and saker falcons. One shared mesh holds at most twelve birds. Three.js r128 sizes the first colour allocation from the current instance count. Both the bird and impact pools allocate their colours before hiding the empty mesh.

## Repeatable checks

Use the [development guide](DEVELOPMENT.md) for Chromium and the local Three.js r128 file.

- `central-journey-browser.py --suite marked --seconds 40` repeats the focused six-road ride. `--suite passage` checks portrait, landscape and small-screen gestures at 390×844, 844×390 and 320×568. It checks the earlier round, the reserve, impact plates, route change, flock colours, aiming and notebook entries.
- `central-journey-browser.py --suite all --seconds 60` includes six departures with eager, delayed and sightseeing inputs. In 18 minutes of simulated travel both revisions produced 35 warnings and about 519 s of scenic time. The earlier run landed 173 of 175 arrows with 22 successful returns. The revised run landed 172 of 174 with 25 returns. Both completed all rides without death or stuck input. These scripts use target coordinates, so their accuracy cannot estimate human accuracy.
- `central-guidance-browser.py` includes 64 entries. Start at 39 m/s, 100 m before each fork, turn at 0 or 40 m past the split, hold for 1.35, 1.65, 2 or 2.4 s and inspect the occupied road after 12 s. In the earlier run 57 entries remained on the intended road. All 64 did so after easing the committed turn. Starting much earlier or after the paths separate can still miss, particularly on the short Osh branch.
- `central-surface-browser.py` checked 80 deck positions across 16 views and 48 far/detail mask samples at mobile and desktop resolutions. The smallest tested clearance above terrain was 0.586 m. Paving joints, drains, sand and kerbs are part of the same material. They add no obstacles. `sky-rhythm-browser.py` uses protected health to inspect three salvos, ground targets and overlapping archery. `projectile-cover-browser.py` checks cover order and missing sources.

Chromium with SwiftShader exercises game logic and rendering. Real touch latency, vibration, sustained frame rate and subjective sound balance still need device play.
