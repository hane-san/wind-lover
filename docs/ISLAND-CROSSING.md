# The island crossing

29 December 2026

## One continuous ride

The two maps on the start screen are Central Asia and Japan/SE Asia. Leaving the harbour used to mean giving up the ride and choosing a different trip. From Toyosu the rider can now hold left on the signed Odaiba approach for 潮風大橋. Keeping the reins neutral continues towards Rainbow Bridge. The same mounted camera and movement carry through the fork and across the water. A short sidestep remains available for dodging.

The map in the menu shows the rider and sixteen selectable places. The bay also has its six local starts and buttons to face either way across the strait. **出発地点に戻る** restores the chosen start and heading. **中央アジアの旅に戻る** retains the earlier Central ride when there was one.

| Road | Length |
| --- | ---: |
| [Tokyo waterfront](TOKYO-BAY.md) | 14.934 km |
| Island circuit | 45.088 km |
| Ten links including the 4.537 km strait bridge | 25.345 km |
| Total road length | 85.367 km |

Only the Tokyo shore uses the processed GSI water boundaries. Island positions, bridges, regional architecture and routes are fictional and deliberately compressed. The former miniature harbour is the outer port. Twelve districts are on the main loop. The inner temple galleries and Thai waterways form two junctions between the coast and the highlands. Try the crossing from Okinawa through the galleries, then turn towards Hà Giang or continue to the river town.

The physical deck follows the full path, including the first angled metres beside the Tokyo road and the final approach into the port. At the northern flyover, the lower road shapes the ground. Height-aware queries keep riders travelling below the bridge on the lower deck. Nearby relief streams separately from the decks. Spatial batches keep distant trees, buildings and mountain faces out of the draw list.

## Light and music

The sky blends the nearest landscapes and their changing light. The bay sunset recedes over the crossing. The post road has a low sun and crows, the northern lake has a band of green light, and the southern coast has broken cloud banks over a blue-green sea. Amber shop fronts lead into Kanazawa, tree roots cross old masonry in the temple district, and the road on the west side of the peninsula looks down onto the inlet.

Both shores use one periodic noise texture. Two layers of moving cloud and a high veil share the direction of the sun with the sea, canals and paddies. The decks carry transverse and longitudinal metre coordinates. The markings and rails remain separate from the wear pattern, even when they share a mesh. Roadside grasses are culled in short groups after the tips disappear at 174 m. The Khao San windows and Edo screens face the road. The new lights use the existing lantern batches.

The Tokyo waterfront and outer port open with the same theme and have a second selection. The crossing has its own opening piece in both directions. Each of the other thirteen districts also rotates three pieces. A moving rider can hear a new district after a minimum track age of 14 seconds. Staying in the district permits a change after 38 seconds. A three-second transition hands playback from one source to the next on the same audio clock. Manual choices survive crossings.

| New piece | Districts | Musical cue |
| --- | --- | --- |
| 渡し舟の灯が消えるまで | Edo | Reed and zither in triple time |
| 北の湖を渡る光 | Kanazawa, northern lake | Spaced keyboard phrases and sustained replies |
| 帆を張れ、南の風 | Shiokaze crossing, Ryukyu, Malay coast | Plucked lead and offbeat bass |
| 石段に星が降る | Inner Angkor | Wooden percussion and a reed answer |
| 滑走路の向こうの夜市 | Don Mueang, river town | Bright synthesiser and syncopated drums |
| 雲の峰を越える旗 | Shikoku, Hà Giang | Fiddle and horn in a fast triple metre |
| 最後の埠頭放送 | Tokyo Bay, outer port | Electric piano and distant brass |
| 潮風大橋、翼をひらけ | Shiokaze crossing | Fiddle and answering horn at 142 BPM |
| 野火と一番星 | Edo | Reed and lute in triple time |
| 雨季の石門 | Angkor and Inner Angkor | Wooden percussion and a low drum |
| 運河を走るネオン | Khao San, river town | Offbeat bass and synthesiser |
| 水平線を縫う舟 | Malay coast, Okinawa, Shiokaze crossing | Plucked phrases over two groups of three |

The twelve pieces above use original scores. The same scores drive the recorded loops and the offline fallback. The [audio clock](FRAME-PACING.md) allows two scheduled sources and one audible melody.

## Shores and gateways, 29 December

Watch the low sun over the bay, the verges on the Edo post road and the fork above the Malay inlet. Bright cloud retains its colour around the sun. Soil, gravel and grass now blend across the shoulder and into the fork. The ruts follow metre coordinates on one central strip flanked by two verges. This replaces seven strips per road segment without narrowing the playable deck.

The island water uses one cached 536 × 328 texture. Each 40 m sample measures distance from the same coastline used by the terrain. The shallow band and breaking waves fade out at the surveyed harbour. The offshore stacks have a cut at the waterline, the hills of Shikoku have broad crowns and the Hà Giang peaks narrow to ridges. The red gate in Ryukyu has one upswept tiled roof. Three stepped towers mark the approach to the inner galleries. Both gates retain 33.5 m of headroom.

The browser checks cover the painted verges and junctions, the 45.3 km lap, both approaches to the bridge and three ordinary-health fights. The wide coastal views in `tests/monsoon-browser.py` turn the test camera to inspect the cliffs and sea. The game keeps its usual mounted view. Check distant ripples and the bright edges of the sun on a phone in daylight during the next device pass.

## Light and music checks, 28 December

The 149 Node tests include a return to the harbour before the queued crossing song can begin. The browser deck checks cover metre coordinates, all fourteen departures, the bay lap and 1,215 ray samples on the two-way crossing. Inspect the warm windows in Edo and Khao San from the road, then check that a street sign, reed or stone joint never acts as an obstacle. Use the two render paths in `tests/monsoon-browser.py` to compare WebGL 1 and 2.

Chromium decoded all 53 recordings. The highest absolute sample was 0.605 or less and the largest loop boundary step was below 0.006. A separate 70-second recording of menu selections and map changes included the twelve pieces above, the automatic bridge theme and the return to Central Asia. The quietest 100 ms window measured 0.005 RMS. These are scripted software-renderer and audio capture checks. They cannot establish sustained handset performance.

## Checks on the original crossing, 27 December

- The combined Node suite passed 142 tests. The browser lap passed all twelve main-road districts, crossed the seam after 45.1 km and finished its 45.3 km run with three health points. The three separate ordinary-health combat runs landed 10, 8 and 14 shots in the outer port, Angkor and Khao San.
- The network simulation covered the ten links in both directions, six held turns and two deliberate departures from the road. The bridge simulation covered both directions and both island approaches. It checked 1,215 rendered deck positions and four overlapping lower-road samples. The bay lap recorded no gaps.
- All 47 recordings passed the loop and level checks. Two captured rides exercised fourteen district changes and manual selection. A third recording switched through all six new songs and both maps. No 100 ms measurement window in those recordings fell below 0.015 RMS.
- Browser checks use Chromium with software WebGL and scripted input. They do not measure real handset frame rates, the feel of a long play session or the sound of different speakers. Inspect the compressed shore, narrow turns after the galleries and large menu on small phones during the next device pass.
