# Wind Lover — current design

Updated 29 December 2026. This is the playable baseline for future development. [The owner's project brief](PROJECT-INSTRUCTIONS.md) defines the intended experience. [AGENTS.md](../AGENTS.md) and [the development guide](DEVELOPMENT.md) describe how to work on it.

**A melancholy, beautiful riding journey: read incoming missile geometry, dodge with the reins, draw a forgiving bow, land a satisfying hit and carry the gallop into the next landscape.**

## Design decisions

| Player experience | Development decision |
| --- | --- |
| Travelling is enjoyable by itself | Give each stretch foreground motion, layered distance, a meaningful skyline and a comfortable riding line. Use sky, surface, sound and terrain together. |
| The player chooses where to ride | Connect roads and useful detours. Distinguish a brief dodge from a held branch/departure; let assistance yield to intent. |
| Threats are demanding but learnable | Show a visible source and preparation, commit the attack, leave reachable gaps, then allow the answering bow. Use roles and terrain to create variety. |
| Every arrow feels worthwhile | Keep a stable supporting hand, intelligible draw/aim/release, forgiving visible locks and a distinct, forceful impact on standard one-arrow enemies. |
| Combat and scenery strengthen each other | Let pressure rise and fall. Clearing enemies earns a scenic interval; low health earns room to recover. |
| Beauty stays comfortable | Keep the panorama stable, the centre readable, surfaces continuous and music uninterrupted. Effects support the action rather than hiding it. |

Tuning below is a measured starting point, not a prohibition on improving the game. Change a parameter for a clear player benefit, compare the relevant situation and record the new baseline when the improvement holds up. Preserve saved deliberate choices during migrations.

## World and presentation

Central Asia is the main journey: approximately 120km of abandoned-line world with basins, passes, highways, connected scenic roads and roaming alternatives. Six neutral departure icons provide accessible starts.

| Departure | Character and play opportunity |
| --- | --- |
| Uzbek desert railway | Open approaches, blue-tiled ruins, long sightlines and broad room to read missile figures. |
| Bishkek–Osh-inspired pass | About 17.7km of climbing road; spring/early-summer valleys become snowy at altitude. Cut galleries, a short full tunnel, daylight openings and the Chychkan-inspired descent give changing views. |
| Issyk-Kul | About 35.9km around the lake; mountain distance, shores and rock/vegetation changes. The first departure is clear, with sunset progressing after sustained westward travel, then stars. |
| Dushanbe–Samarkand-inspired caravan road | About 24.9km of mountain/settlement transitions, orchards and blue urban landmarks. |
| Steppe to Astana-inspired city | About 9.7km of broad connected boulevard, with a futuristic skyline emerging from open grassland. |
| Charyn-inspired canyon | About 29.8km of red rock, river and cliffs, physically connecting the lake/pass side to the city. |

Four broad roaming roads add approximately 20km of optional travel. The road graph, the lower/upper decks and the visible terrain must agree. A landmark or obstacle belongs to its setting and leaves an understandable way to continue.

Mounted riders see the name, direction and distance of each of the four detours from 235 m out, from either end. A short dodge still holds the current line. A committed turn into the branch eases for up to 1.4 s to let the rider release the rein. Countersteering, braking or releasing immediately ends the assistance. Drawing the bow hides the sign.

The menu's **中央アジアの旅手帳** records regional bird sightings, reaching the middle fifth of a detour and intercepting a marked attack in each region. These are optional discoveries stored locally under `windlover.passages.v1`. Daylight flights cross the road on departure and during quiet travel. Clearing the armed formation with the bow brings the next crossing forward. Flocks withdraw on aiming, threat, night or shelter. Reduced motion leaves the birds' names in the notebook and omits the animated flights and sighting counter.

The [roadside journey](ROADSIDE-JOURNEY.md) adds ten named sights, one on each departure and one on each optional loop. Each notebook entry starts a new approach about 520 game metres upstream on that road. The name and direction appear once on approach during calm travel. Proximity records the visit, even during combat. A rider can complete the set by staying on the roads. Each of the six regions also records a separate warden victory.

The two maps are Central Asia and [Japan/SE Asia](ISLAND-CROSSING.md). The second map joins a 45.088 km island circuit to the 14.934 km Tokyo waterfront. Ten links including the 4.537 km 潮風大橋 bring the total to 85.367 km. Twelve of fourteen island destinations lie on the main circuit. Inner Angkor and the Thai waterways are on connecting roads. The map shows these fourteen places, Tokyo and the bridge. A trip through the gate retains the previous Central journey and clears old attacks and input.

[Tokyo Bay](TOKYO-BAY.md) has six local entry points. From Toyosu, going straight at Odaiba keeps the Rainbow Bridge and Shibaura spiral ride. Hold left for the crossing to the outer port. Riding either way across the strait keeps the world, horse, rein input and camera running. The flyover and coastal road have separate decks. The bridge and junctions give the rider space to look ahead and choose a line.

Small felt camps, caravan courtyards, cultivated orchards, wells and canyon windbreaks give the connected routes close places to approach. Their open centre lanes and skyline gaps have physical clearance, and deterministic placement reserves their ground. Deliberate low-speed braking near a cultural stop holds only the scenic encounter clock; active combat continues normally. See [cultural detours and repeated riding checks](CULTURAL-DETOURS-AND-RIDING.md).

The fiction is a world after civilisation, with autonomous machinery still guarding forgotten routes. Regional references inform original silhouettes and ornament rather than geographic replicas. Invented defence-network insignia fit this fiction; local decorative geometry and star patterns remain part of the visual vocabulary.

## Departure and pause menus

A named destination starts the ride in one tap, including after a single landscape was saved. The gold departure button names the default or saved world. Keep the six Central Asian choices neutral until departure. Green indicates an active setting.

The pause menu keeps the region and resume button visible above one scrolling list. Shortcuts jump to settings, departures and either the Central notebook or the island atlas. Camera adjustments can return to the paused menu. Escape steps back from the full preview to the editor, from the editor to the menu and from there to the ride. On the road it pauses the game. The music and effects switches remain independent.

## Riding, input and camera

- The horse is the default. Cruise is 22m/s, base maximum 38m/s, acceleration 22m/s² and tailwind contribution 1.8. Flow, slopes and a soft speed cap affect measured travel. Gentle corner speed changes and a willing exit support the gallop.
- Immediate road-relative sidesteps coexist with a slower deliberate heading change. A short dodge retains the current corridor and lateral line. A held strong rein can choose a junction or leave the road; braking can release guidance. Soft verge support prevents accidental exits without a hard invisible boundary.
- Terrain/deck queries are independent of road preference. At overlapping paths, select the physical deck beneath the feet; keep upper bridges distinct from roads below them.
- Mounted touch roles are assigned at pointer-down relative to the projected saddle. A lower touch steers, an upper touch draws; independent fingers remain independent. Keyboard and mouse remain usable.
- The default horse panorama is 17m behind, with camera height 20m, FOV tuning 46, pitch −5° and framing +.08. These are game tuning fields, not a universal physical camera specification. Preserve explicit saved settings, reversible presets and small-phone/landscape usability.
- Keep heading-led, level framing through a sidestep. Obstruction and tunnel protection take precedence. The current calm lakeside glance moves the look target very slightly and yields to input, aim or danger. Pause freezes motion and impact shake while lens tuning remains responsive.
- Ground contact, gathered bounds, quiet speed-related hooves, dust/snow and peripheral wind threads support the horse. Feedback must keep the forward reading area clear.
- The rider pivots around the saddle in pitch, roll and yaw. Boots follow the stirrups and the head partially compensates for lean. The white felt hat and the atlas straw hat share the head transform. Rigid details batch within each joint. The camera settles lateral offsets faster under cover, during jumps and on enemy approaches.

The default mounted mode is **旅と戦い**. **風景を巡る** switches off attacks and lowers the automatic target to at most 17 m/s before wind and road acceleration. Holding forwards restores a gallop. Pulling back allows a stop. An upper drag turns the mounted view by up to 1.38 radians either way, with a small pitch adjustment. It returns on release and respects the same camera obstruction checks. A second finger can still steer. At a slow fork, a sustained 1.2 s choice can select a shared detour deck before the surfaces diverge. The ordinary combat view and short-dodge rules remain intact. The previous attacks-off preference alone still permits fast riding.

## Mounted archery

`world/horse-archery.js` owns gesture/selection state; the core owns the visible bow, targets, arrows and feedback.

- A nearby visible hostile can receive a small lock. The white composite-bow guide has a fixed supporting hand for the gesture. A saddle-directed or sideways draw loads it; nock steering turns the visible aim predictably in the opposite direction.
- Full draw length is currently 110–170 CSS pixels, fitted to the viewport; readiness requires 80% after 3px slack, with no extra holding timer. Recovery is 0.21s, selection range 420m and aim smoothing 32/s. These describe the current implementation, rather than historic bow measurements.
- Selection favours a deliberate direct touch and visible ray alignment, with dwell/hysteresis against flicker. Hidden, rearward, withdrawing and already reserved targets are ineligible.
- Release validates the last displayed target identity. If it has gone, shoot along the last visible aim; do not silently choose a different enemy at pointer-up. Pointer cancellation, menu, blur, death and travel clear gesture/reservation state.
- One arrow destroys a standard target. The string snaps on release. The wake follows the shaft. A metallic strike, a heavier collapse and scattering fragments follow on contact. Torn plates and sparks fan away from the impact so the next target remains visible. The last machine or the giant bird's core gets a deeper second burst. The horse keeps moving throughout. See the [impact and near-miss checks](MOUNTED-IMPACTS.md).

A mounted rider on either map can earn **風返し** by grazing during combat at 14m/s or more. The round must reach its closest approach without hitting. A short turquoise stroke and a panned sound mark the passing side. Two gold feathers shorten over 2.4 seconds. A further graze refreshes the window. The next actual release spends it, including a free shot. A cancelled draw leaves the window running. A hit, injury immunity, cover in a tunnel, leaving combat, opening the menu or travelling clears the opportunity.

The returning arrow travels at 1,080 game units/s against the ordinary 860, under the same lock, range, recovery and hit rules. Its impact briefly checks the surviving formation's launch clock for 0.65s. Committed rounds, the interceptor and the horse keep moving. Gilt ink, a short diamond at contact and a rising fifth identify the return.

**射止め** gives another route to the same single 2.4 s reserve. A broken gold diamond contracts around the coordinator of the third missile figure or the gunner of a close burst. Hit that machine before release to spend that attack and break the mark into turquoise corners. Already launched rounds and the diving interceptor stay dangerous. The gunner cannot transfer its preparation to another machine. The reserve requires active combat and no injury immunity.

## Encounters and enemy roles

The normal loop is scenic travel with an easy unarmed scout pair, a 2.6s warning, an engagement, a 4.5s release and regional scenic rest. An engagement lasts up to 32s, less at low health or after victory. An unreadable approach delays a warning; sharp turns suppress new fire. Roofs, attack-off, death and travel cancel threats appropriately.

Central Asian rests currently divide the regional value by 1.22 with a 9s minimum; low health still adds recovery. In the documented controlled fixture this yields approximately 10–13% more encounters than the preceding cadence. It is not a fixed encounter-per-minute promise. The sampler keeps its own preceding cadence/layout policy.

On a clear mounted approach with at least two health points, a mechanical bird can take the entire armed slot. **旅と戦い** offers it on encounters 2, 5, 8 and so on. **巨鳥に挑む** shortens the opening calm to eight seconds and prioritises encounters 1, 3, 5 and so on. The latter skips the opening scouts on those beats. Tight bends, closed sightlines near pass shelters and low health favour ordinary patrols. Each region draws on one of three airframes and missile sequences. Two moving wing sockets are the only initial bow targets. Destroying one removes its share of future launches. The last wing opens a single chest socket. One more hit clears the encounter, leaving committed missiles in flight. The same cover, signal, dodge, draw and interruption rules apply throughout.

An ordinary armed patrol has six or seven bodies, including a single crossing/diving interceptor and, where the site is safe, a ground sentry. Six Central Asian silhouettes have distinct slow manoeuvres: echelon, opening crescent, depth-pulsing chevron, travelling stair, opposing split wings and rolling high arc. Regions start at different profiles; the warning freezes the manoeuvre clock. Unsafe ground sites use an aerial alternative.

Patrols approach from ahead along the road, initially around 690m away. Twelve geometric physical-missile figures, lofted/cruising trajectories, ground launchers and the committed interceptor create variation within the same readable rules.

Amber brackets contract beside visible launchers during ordinary preparation. A gold diamond identifies the attack that can be interrupted. Each mounted figure leaves a low opening about 7 m from the projected riding line. The preferred side alternates and turns inwards near the verge. At launch the aim can follow a gentle bend, then remains committed even if the rider changes direction.

The opening figure on horseback follows the road beneath the rider. The railway starts with a lattice, the pass with ridges, Issyk-Kul with twin waves, the caravan road with a woven zigzag, Charyn with steps and Astana with a hexagon. Roaming branches inherit their parent road. Four successive patrols on a route schedule all twelve figures. Destroying a formation early can prevent later figures from launching.

| Situation | Current rule |
| --- | --- |
| Missile launch band | Group is 220–515m ahead, at most three salvos; the answering bow overlaps this pressure. |
| Salvo preparation | A visible source gives a 0.72 s cue, extended to 1.42 s for a marked coordinator. The normal gap is 1.36 s. Aim freezes on launch. |
| Incoming missile pace | Relative closing parameter 124m/s; actual flight follows the launch trajectory. |
| Close survivors | Below roughly 155 m the marked gunner gives 1.23 s of warning. Each of its three rows sounds as it fires. |
| Passing the rider | Disengage; do not turn and fire from behind. |
| Vulnerability | A 0.32m swept rider core, with once-per-round grazes rewarding flow. Both maps accumulate projectile positions in double precision and upload single-precision positions for display. Solid riding collision is a separate system. |
| Cover | Sweep before the later rider contact. A prior wall/ridge stops the round; contact before a later wall still counts. |
| Resources | 256 physical missile bodies, twelve arrow slots and bounded effects. No invisible overflow may damage the rider. |

Invisible sources cannot spend salvos or produce empty warnings. Removing the last launcher clears its orphan warning, allowing the interceptor to finish. Existing missiles remain real when their source is destroyed unless a shelter/off/travel cancellation applies.

## Surface, sky and audio quality

- Central cut-and-fill reserves every eligible road footprint and its terrain-grid shoulder, considering overlapping roads. Coarse ground and distant railway use a live mask of published detail chunks, including unloads.
- The visible asphalt is 8.8 m wide at Issyk-Kul and 8.3 m on the Osh road, with edge lines 0.52 m inside each verge. Astana has six 3.5 m lanes. Patch repairs, wheel marks and granular shoulders use road or world coordinates. Gravel, grass and snow shoulders preserve the full 42 m and 56 m available for dodges. Charyn and the caravan route have unpainted earth and wheel marks. Wear and faded paint share one continuous surface. Bridge undersides follow the deck triangles 1.65 m below the surface. Each pier meets the ground at its own position.
- Viaduct panel joints, recessed drains, sand between ruts and boulevard paving share the road shader. These details leave the physical riding margin open. The four riding loops take the parent road's grade near their junctions. Across the overlap, show the nearer carriageway so that a returning verge cannot cut across the rider. Check the highest visible deck and both riding directions on the Osh approach.
- Cultivated plots and worn footpaths follow the terrain grid at both resolutions. Steep ground shortens a path or rules out a bed. Small rocks, tussocks, cultivated rows and railway sleepers stay low and decorative. Only nearby tiles render individual crops and wayside plants. Furrows and soil colours keep plots visible further away.
- Tunnel walls/ceilings follow shared road endpoints and slopes. Continuous joins omit internal caps; width transitions cap only exposed overhangs. Solid cover bounds enclose every span corner. Metric concrete detail needs no image UVs and fades fine patterns with screen footprint; test both WebGL 1 and 2.
- Five Central palette families colour layered clouds in the existing sky pass. Roads, clouds and ripples share one periodic mipmapped texture. Issyk-Kul spans near and far terrain in one surface with a moving path of sunlight or moonlight. The pass and the city use the physical terrain field for spurs and the boulevard plain. Fog follows the horizon colour. The lake's travel-led sunset/night has priority; night clouds darken and soften stars behind them. Preserve the sampler's distinct regional treatment.
- Issyk-Kul has turquoise shallows, a broken foam line, poplar groves and a dry meadow verge. The Osh pass has layered spruce, snow-capped stones and rock cut through the snow on steeper slopes. Both terrain resolutions share world-space shading. The atmospheric tint on the distant Tian Shan follows the horizon. Seeded trunks have physical bounds and preserve at least 16 m beyond each featured road edge. Small vegetation follows the actual terrain triangles.
- Roadside hamlets in the lake basin, the lower Osh valleys and the Silk Road sit on sampled terrain with clear verges. Pitched roofs use matching inclined cover. The city blocks and station wings have independent foundations, with a wide approach between the first two station buildings for downhill travel. Light and shade share the terrain texture across Central Asia. Ground colours carry local contact shade, and sparse flowers, branched spruce and fractured rock break up the grassland.
- Village cottages have 1 m by 2.06 m doors in 2.20 m frames relative to a mounted height of 3.515. Small fittings and shutters share the nearby planting batch. Railway cottages rest on their own ground. The abandoned coaches are about 24 m long and 3.1 m wide on 1.52 m gauge sidings. The lower Osh valley has steep pitched roofs, the lake a shallower pitch and the caravan road flat earthen roofs. Felt shelters use the same scale at a distance and nearby. Avoid isolated concrete decks away from transport corridors. Orchard canopies spread low, windbreak poplars grow tall and narrow, and the spruce thin out in the snow. Central scenery uses shared mipmapped grain for foliage and weathering.
- Central patrols share faded ivory enamel, copper and blue-green panels. Open rotor rings, upswept wings and low tracked bodies distinguish the three roles. The lens follows the body transform, preserving the warning and release colours. The visual geometry does not drive target acquisition.
- Between Toyosu and the peninsula, follow the change in light across the water and the shoulders. Cloud drift is anchored to the world. On the road, grains, joints and ruts follow the direction of travel. The verge tufts and canal reflections are purely visual. Keep the centre line of sight open through the brightest stretch of the night market.
- Music has 53 original tracks. The first automatic Central departure favours a regional riding theme, avoiding the last saved piece. A quieter piece follows. The three Central departure themes use different metres or accents and thin out for four bars before rebuilding. Default-on playback starts with the departure gesture. Explicit off, manual selection and volume persist.
- A playing track continues while the next is prepared. The outgoing source stops at the instant its replacement starts on the shared audio clock. Only one melody plays at a time. Central rotation respects phrases and quiet intervals, currently using 2.4s fades. On the second map, a change of district queues its theme after a minimum track age of 14 s. While moving in the same district a track can change after 38 s with a 3 s fade. The port alternates between two pieces. The crossing and thirteen other districts rotate three pieces each. Two source nodes can coexist during scheduling. A superseded request cannot start another voice. The menu fades riding sounds independently of music.
- Keep attack, wind, hooves and music distinct in the mix. Static island solids survive terrain updates. Local queries preserve publication order and use the full list for long sweeps. See [audio and frame pacing](FRAME-PACING.md) for the measurements and their limits.

## Next development opportunities

Choose a coherent next step under the current request, rather than treating this list as a batch implementation order.

1. Give each main route recognisable short encounters and scenic reveals, using its sightlines, bends and landmarks.
2. Strengthen the decision between dodging again, taking a shot and choosing a different line; assess the transition into dangerous close range.
3. Make branches and short detours worth choosing through views, local encounters and a natural return to the journey.
4. Refine hit/victory feedback and recovery so a successful fight feels complete without exhausting the camera or audio.
5. Deepen replayable local variation and brief narrative traces where they add travel interest, alongside real-device input/performance work when available.

Evaluate a convincing short ride before expanding content. The early prototype's hangar-upgrade/metroidvania loop and automatic turret are historical experiments, not required next milestones. A future system earns its place through the new choices and feelings it adds to the current riding game.

## References and evidence

- [Roadside journey and mechanical birds](ROADSIDE-JOURNEY.md)

Use [DEVELOPMENT.md](DEVELOPMENT.md) to select checks. See the [25 December riding and archery measurements](MARKED-PATROLS-AND-DETOURS.md). Recent implementation details live in [tunnels/skies/patrols](TUNNELS-SKIES-AND-PATROLS.md), [Central surface/cover polish](CENTRAL-ASIA-POLISH.md), [free reins and regional skies](FREE-REINS-AND-REGIONAL-SKIES.md), [bow response](BOW-RESPONSE.md), [fixed grip/interceptor](GRIP-AND-SWEEPER.md) and [the compact atlas](COMPACT-ATLAS.md). Dated feature notes explain their own snapshots; the current code and later changes determine exact live values.

The previous cumulative design is preserved in [the historical snapshot](history/DESIGN-2026-12-11.md). Keep historical results labelled. Correctness tests, scripted ordinary-health survival, invulnerable density probes, recorded audio and human/real-device play each establish different things.
