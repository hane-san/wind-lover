# Wind Lover — development and validation

Read [AGENTS.md](../AGENTS.md), [the project brief](PROJECT-INSTRUCTIONS.md) and [the current design](DESIGN.md). This guide locates the implementation and helps choose useful checks; it is not another source of gameplay tuning.

## Start from the current game

Inspect branch/status and the latest authorised upstream revision. Preserve concurrent work. Reproduce the concrete shortcoming before changing an old-looking constant or rebuilding a subsystem. Historical feature notes and harnesses can explain a decision without defining the current specification.

There is no build step. Serve the **repository root**, not the prototype directory, so scripts, music and assets resolve correctly:

```sh
python -m http.server 3000
```

Open `http://localhost:3000/`; the root entry opens `prototype/`. Use a free permitted port in a managed environment, following its runtime guidance. Three.js is the pinned r128 UMD bundle from cdnjs; fonts also use a CDN. Game browser harnesses generally accept `--three /absolute/path/three.min.js` for a local r128 copy and `--browser /usr/bin/chromium`. Inspect a harness's `--help` before assuming its flags.

The tests use Python Playwright and Chromium. Recorded-output checks also need NumPy and FFmpeg. Current unit runs use Node 24 with `--test-isolation=none`; do not copy obsolete scratchpad paths to a different environment.

## Source map

| Area | Entry points |
| --- | --- |
| Main loop, settings, player, UI | `prototype/index.html`; search its section headers and named functions. `index.html` is the Pages entry. |
| Physical terrain and streaming | Core `heightAt`, `ground`, `chunkSteps`, `updateChunks`, `rebuildGlobals`, `world/terrain-mask.js` and `world/nearby-solids.js`. |
| Central route graph and landscape | `world/featured-routes.js`, core network preparation, `world/route-guidance.js`, `world/scenic-journey.js`, `world/regional-culture.js`; core `buildCultureStops` and visible-component vista solids. |
| Mounted handling and appearance | `world/horse-riding.js`, `horse-gait.js`, `horse-sound.js`, `horse-wake.js`, `flow-effects.js`; core model/physics. |
| Bow/input/target identity | `world/horse-archery.js`; core pointer routing, `bowTargets`, `updateArchery`, bow drawing and arrows. |
| Encounter cadence, formations, attacks | `world/encounter-director.js`, `patrol-score.js`, `sweeper.js`, `projectile-cover.js`, `missiles.js`; core spawn/update/volley code. |
| Camera | `world/travel-camera.js`; core presets, `applyLens`, `updateVisuals` and obstruction protection. |
| Tunnels, seasons and sky | `world/tunnel-lining.js`, `central-sky.js`, `central-panorama.js`, `journey-climate.js`; core builders, sky shader and `updatePalette`. |
| Roadside journey | `world/road-relics.js` holds sight locations, solid/visual construction and slow fork choice. The core owns `updateSites`, ride styles, the notebook, camera and reins. |
| Mechanical birds | `world/sky-warden.js` owns the shared rig, articulated target positions and regional patterns. The core owns airspace, scheduling, projectiles, damage and interruption. |
| Central birds and discoveries | `world/central-passage.js`, `route-guidance.js`, core `updateWaymark`, `journeyLog` and `updateVisuals`. |
| [Tokyo Bay](TOKYO-BAY.md) | `world/tokyo-coast.js` contains processed GSI rings. `tokyo-bay.js` owns the circuit, deck queries and camera limits. `tokyo-vista.js` builds the harbour and controls light, water and signs. |
| [Japan/SE Asia](ISLAND-CROSSING.md) | `world/archipelago.js` defines island shores, roads and the bay connection. `sea-roads.js` builds decks and towers. `monsoon-atlas.js` handles departures, navigation and heights. `monsoon-world.js`, `island-vista.js` and `regional-atmosphere.js` build the districts and skies. `coastal-light.js` shades clouds, canals, buildings and road surfaces. The regional scores include `music/island-score.mjs` and `music/coastal-score.mjs`. |
| Music and effects | `music/game-music.mjs`, `journey-music.mjs`, related playlist/score modules, `assets/music/quiet/`, `world/weapon-audio.js` and core `sfx`. |

## Implementation contracts

- Use metres, seconds and m/s internally; the HUD converts speed to km/h. Inspect the current vehicle defaults and saved-setting migrations before tuning.
- Generation is deterministic by position. Geometry and colliders publish together; cancel pending generation on travel/world changes. A streaming time budget is a target, not proof that a single builder/GC slice cannot overrun it.
- Register chunk colliders through the existing builder context (`CUR`/`addCollider`). Permanent content uses the existing home/landmark publication path. Reserve **all** occupied road corridors and meaningful turning spaces when placing props.
- Riding preference is state; physical terrain is not. Consider overlapping road widths and deck heights. Respect cache invalidation when indexing routes.
- Update the far/detail mask when chunks actually publish or unload. Rebuild/invalidate the projectile index when its collider collection changes. Check collision order, source cancellation and physical geometry together.
- Keep particles, missiles, fragments, arrows and audio resources pooled/bounded. Effects, settings and queued sound must clear or pause correctly across menu, blur, hidden tab, death and travel.
- Extend existing modules and render passes where they fit. Extract a focused module when it clarifies a real responsibility; avoid a broad rewrite to make a small improvement.
- Debug hooks include `window.__wl`, `__wl.performance`, `__wl.combat`, `__wlMusic` and the scripted camera hook. Prefer isolated harness probes over product UI/debug additions. Inspect current exported fields rather than assuming an older probe remains valid.

## Choose checks for the change

Do not run every historical harness automatically. Start with relevant units and actual affected behaviour. Broaden when shared code, a failure or a remaining concern justifies it. Documentation-only work needs links, consistency, provenance and an unchanged-runtime scope check.

| Change | Useful checked-in coverage |
| --- | --- |
| Start and pause menus | `menu-browser.py` checks four viewport sizes, touch scrolling, a saved landscape, audio controls, Escape, camera return and the atlas. |
| Reins, branch choice, deck selection | `central-guidance-browser.py`, `free-reins-browser.py`, `horse-riding-browser.py`; route/horse units. |
| Bow gesture, aim, hit feedback | `bow-response-browser.py`, `bow-feel-browser.py`, relevant `sweeper-browser.py`/audio checks; archery units. Include native touch and 390×844, 844×390, 320×568 views. |
| Enemy frequency, motion, missiles | Encounter/patrol/sweeper/cover units; `bow-response-browser.py`, `sky-rhythm-browser.py`, `sweeper-browser.py`, `projectile-cover-browser.py`. Check ordinary-health rides, timings, sources and committed gaps. |
| Terrain, tunnel, cover, shader | `central-terrain.test.mjs`, tunnel/mask/cover units; `central-surface-browser.py`, `tunnel-sky-patrol-browser.py` (also `--webgl1`), `regional-browser.py`, cover checks. Inspect actual screenshots, both directions, slopes and openings. |
| Road styles, monuments and wardens | `road-trip.test.mjs`, `road-trip-browser.py` and `central-guidance-browser.py` for both riding speeds. Check the two real arch passages, three-hit order, target clearance and stored visits. |
| Marked attacks, bird sightings and forks | `central-passage.test.mjs`, `central-journey-browser.py --suite passage` and `central-guidance-browser.py`. Check both hands, earlier rounds, instance colours, local records and both approaches. |
| Cultural stops and skyline passages | `regional-culture.test.mjs`, `central-journey-browser.py --suite exploration` / `--suite culture`; check rendered gaps, centre lanes, ground support and deliberate scenic inspection. |
| Road graph or collision corridors | `featured-browser.py --full-only --vehicle horse`, `roaming-browser.py`, `northern-road-browser.py`, relevant network checks and `world-smoke.py`. |
| Camera | `journey-camera-browser.py`, `camera-panorama-browser.py`, current paused-camera/guidance coverage and relevant tunnel/native-aim checks. |
| Tokyo Bay | `tokyo-bay.test.mjs` and `tokyo-bay-browser.py` cover the mapped shoreline, both spiral levels, full lap, combat, steering, looking around and transfers. Inspect the skyline, shop signs and the underpass in the saved frames. |
| Shared input and islands | Run `monsoon-browser.py` (also with `--webgl1` after shader changes) for regional departures, the loop, portals and combat. Use `atlas-network-browser.py` for links, `islands-browser.py` for two-way bridge travel, junctions and physical decks, and the three regional, atlas and monsoon music browser checks for district handovers. |
| Sound/music/scheduling | Run the score and playlist units, `weapon-audio-browser.py` and `music-browser.py`. The last check records PCM and checks source start and stop times. Use `quiet-music-browser.py --recordings` for changed recordings and the atlas and regional checks for automatic selection. |
| Streaming or original vehicle/world compatibility | `world-smoke.py`, relevant `dodge-browser.py` and terrain/mask checks. Use `frame-pacing-browser.py` for six repeated approaches. Report simulation work separately from software rendering. |

For a substantial shared gameplay change, the current unit suite is:

```sh
node --test --test-isolation=none tests/*.test.mjs
```

Examples of focused browser runs:

```sh
python tests/frame-pacing-browser.py --three /absolute/path/three.min.js
python tests/music-browser.py --three /absolute/path/three.min.js
python tests/tokyo-bay-browser.py --three /absolute/path/three.min.js
python tests/road-trip-browser.py --three /absolute/path/three.min.js
python tests/central-journey-browser.py --suite wind --three /absolute/path/three.min.js
python tests/central-journey-browser.py --suite marked --seconds 40 --three /absolute/path/three.min.js
python tests/weapon-audio-browser.py
python tests/bow-response-browser.py --browser /usr/bin/chromium --three /absolute/path/three.min.js
python tests/tunnel-sky-patrol-browser.py --three /absolute/path/three.min.js
python tests/tunnel-sky-patrol-browser.py --webgl1 --three /absolute/path/three.min.js
python tests/featured-browser.py --full-only --vehicle horse --three /absolute/path/three.min.js
```

For matched native riding comparisons, `tests/central-journey-ci.sh` runs six departures under three delayed-input policies before and after the historical baseline, plus the shared scenery/cover/atlas/music checks. The isolated `central-journey.yml` workflow retains JSON and rendered frames. See [cultural detours and repeated riding](CULTURAL-DETOURS-AND-RIDING.md) for what the policies establish. It is a focused evidence suite for this shared placement change, not a requirement to run every harness for future small fixes.

Use the committed harnesses directly. They serve the root and inject narrowly scoped probes; recreating an old ad-hoc HTML wrapper is unnecessary. Native gesture tests matter because directly calling a helper can miss pointer capture, role assignment, cancellation or menu bugs.

## Assess whether the change is more enjoyable

Pair correctness with a before/after ride through the situation being improved. Observe what the player can read, choose and execute. For encounter changes, compare warning intervals, available exits, view/aim demand, quiet time and reasons for damage as well as targets destroyed. For scenery, inspect moving approaches, near/far views, reverse travel, transitions and the combat reading area.

Use the [project brief's questions](PROJECT-INSTRUCTIONS.md) to assess a short ride and a few-minute loop. An efficient scripted controller surviving is a regression result, not proof that a first-time player understands the attack or enjoys it. Invulnerable density runs measure counts/pressure, not fairness. Recordings check the captured output, not all playback hardware. Software WebGL establishes correctness under that configuration, not phone FPS.

When human/real-device feedback is available, use it to refine the result. Do not manufacture a study or block routine authorised work waiting for a formal playtest. State what was actually observed and what remains uncertain.

## Finish and hand off

Update the current design if behaviour/tuning changes; keep detailed observations in the relevant dated feature note. Include the user benefit, source of the problem, final behaviour, evidence, meaningful trade-offs and remaining questions. Avoid presenting abandoned approaches as current requirements.

Follow the current session's integration/publication authorisation. Preserve upstream changes and use normal forward history; the established working branch is `claude/hoverboard-prototype`, and Pages serves `main`. Check again before integration rather than overwriting work completed elsewhere.

After a runtime publication, confirm the expected Pages commit, compare public files and exercise the changed live behaviour. `tests/published-atlas-browser.py` is the current full runtime publication harness; update its dependency list/probes when appropriate. The read-only `published-journey.yml` workflow can exercise the isolated publication-check branch against a local server. On `main`, it waits for the pushed runtime bytes before exercising the actual public game, including native passages through every accepted cultural stop; it ignores unrelated documentation-only pushes. For a documentation-only publication, check the changed public documents and unchanged game scope instead of repeating unrelated WebGL/audio runs.
