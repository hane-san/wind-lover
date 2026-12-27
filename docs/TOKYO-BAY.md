# Tokyo Bay in the afterglow

26 December 2026

## The ride

Since 27 December the [island crossing](ISLAND-CROSSING.md) connects this circuit to the outer port, previously the small Toyosu vignette. The **東京湾岸　残照の廃都** trip has enough space for a rider to recognise a place, approach it and look back across the water. From the start sheet or the in-game menu, take the market road through Ariake, turn at the beach, cross Rainbow Bridge towards the setting sun and descend the Shibaura spiral. A fictional reconstruction road by Harumi closes the 14.934 km circuit.

The menu offers six approaches and a return to the previous Central Asian journey. The compass follows the road ahead. The Japanese rider, mounted controls, draw, standard patrols and existing bay music selection carry across. The central hunt remains regional. Choose **風景を巡る** to look around without attacks. In **旅と戦い**, the beach turn and the long bridge approach through the spiral clear hostile fire. The worn markings, edges and gaps in the parapet lights remain visible in both modes.

## Place and invention

海岸線の出典　国土地理院「[地理院地図Vector提供実験](https://github.com/gsi-cyberjapan/gsimaps-vector-experiment)」の水域データを加工。道路・建物・廃墟はゲーム用の創作です。

The [GSI data terms](https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html) apply to the source data. We used the waterarea layer from 25 [experimental_bvmap tiles](https://cyberjapandata.gsi.go.jp/xyz/experimental_bvmap/14/14552/6453.pbf) at zoom 14, x 14551–14555 and y 6452–6456. Coordinates use the local Web Mercator ground scale at 35.64° N, relative to 139.76° E, 35.64° N. Subtract the merged water areas from the local bounding box, close gaps under four metres, simplify at eight metres and round to metres. Small fragments are omitted. The same rings give the visible seawalls and land tests. There is no live map request.

The bridge follows the crossing's approximate alignment. Reference dimensions include a 570 m central span, 126 m towers and a 52 m upper deck. See the [bridge description and dimensions](https://en.wikipedia.org/wiki/Rainbow_Bridge_(Tokyo)). A 31 m clear carriageway, continuous links, grades and the elevated return route serve the game. The arbitrary alignment of individual streets, approach heights, building placement and sky timing make the route unsuitable for navigation.

The suspended globe, market sheds, gas holder and planted fort islands provide bearings. Showa shop fascias, a stranded train, rusted gantries, the broken wheel and skeletal concrete blocks evoke different moments in the city's past. The orbital relays are imagined civic monuments. The sky and reflected light change with distance and return to their initial colours at the seam.

## Checks and limits

- Each of the 2,074 segments was sampled on the centre line and at both riding margins. At the Shibaura crossing the lower deck is about 17 m high and the upper one about 50 m. A local segment index ranks nearby decks by horizontal distance and foot height. Camera ground queries use the rider's height as well.
- A seeded Chromium run with the ordinary hull completed one lap in about 343 simulated seconds. The largest deviation without steering was 1.62 m or less. No sampled carriageway collider overlaps, deck drops or firing ticks in quiet sections were observed. A separate pointer sequence registered three bow hits from three draws.
- Repeated two-finger steering and looking from all six approaches reached lateral offsets of 13.6–14.7 m. The largest vertical camera step on the bridge in this sequence fell from 2.78 m to 0.073 m per 50 ms after keeping the camera inside the cables. The test includes the descending underpass, returning to Central Asia and entering the atlas.
- Inspect the screenshots from the browser test at 390 × 844 and 1120 × 660. The test uses software WebGL, seeded encounters and scripted input. It cannot measure sustained phone frame rate, touch comfort or difficulty for a human rider. Detailed props beyond the barriers are scenery. The city is a road journey with a continuous horizon, without a traversable street network.
