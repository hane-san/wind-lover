# The island crossing

27 December 2026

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

The Central and Tokyo selections are unchanged. In the other thirteen districts the first theme leads into a new piece and a third arrangement. When moving, a change of district can start a fade after 14 seconds of the current track. Staying in the same district permits a change after 38 seconds. Crossfades last three seconds. Manual choices survive crossings.

| New piece | Districts | Musical cue |
| --- | --- | --- |
| 渡し舟の灯が消えるまで | Edo | Reed and zither in triple time |
| 北の湖を渡る光 | Kanazawa, northern lake | Spaced keyboard phrases and sustained replies |
| 帆を張れ、南の風 | Ryukyu, Okinawa, Malay coast | Plucked lead and offbeat bass |
| 石段に星が降る | Both temple districts | Wooden percussion and a reed answer |
| 滑走路の向こうの夜市 | Khao San, Don Mueang, river town | Bright synthesiser and syncopated drums |
| 雲の峰を越える旗 | Shikoku, Hà Giang | Fiddle and horn in a fast triple metre |

All six scores are original. The recorded loops and the offline fallback use the same scores. The mobile player still needs only two concurrent music voices during a fade.

## Checks and limits

- The combined Node suite passed 142 tests. The browser lap passed all twelve main-road districts, crossed the seam after 45.1 km and finished its 45.3 km run with three health points. The three separate ordinary-health combat runs landed 10, 8 and 14 shots in the outer port, Angkor and Khao San.
- The network simulation covered the ten links in both directions, six held turns and two deliberate departures from the road. The bridge simulation covered both directions and both island approaches. It checked 1,215 rendered deck positions and four overlapping lower-road samples. The bay lap recorded no gaps.
- All 47 recordings passed the loop and level checks. Two captured rides exercised fourteen district changes and manual selection. A third recording switched through all six new songs and both maps. No 100 ms measurement window in those recordings fell below 0.015 RMS.
- Browser checks use Chromium with software WebGL and scripted input. They do not measure real handset frame rates, the feel of a long play session or the sound of different speakers. Inspect the compressed shore, narrow turns after the galleries and large menu on small phones during the next device pass.
