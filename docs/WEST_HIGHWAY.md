# West Highway survey
The original airport / hospital / west bridge road stays unchanged. The new surveyed road meets its western endpoint at (-540, -15).

- Exactly 632 permanent surveyed lots, IDs 001–632, with unchanged coordinates and 1–1.5 virtual kilometres between markers along the road. Public access ends just past Lot 612; 613–632 remain reserved and their markers/pavement are not rendered yet.
- Three mountain passes crest near Lots 105, 210 and 420. The descents drop 88 terrain units over 850 horizontal units; maximum sampled road grade is about 16.2%. The second descent opens into a prairie agricultural valley with pasture, cows, planted rows and barn/silo. Lake basins and trees are suppressed in the farm valley.
- Each open lot has a two-sided roadside number, gravel driveway, cleared graded pad and corner stakes. No houses, property purchases or rewards are connected yet.
- Alternating approximately 35 virtual-kilometre weather regions smoothly transition among sunshine, clouds and light rain. The original southern mountain storm remains localized; western sky is rendered behind terrain even when clouds appear low on the horizon.
- Only nearby road/terrain chunks are mounted; detailed trees, driveways and signs mount in a smaller camera-relative window. The original postcard landing page still loads its backdrop first.
- The north ridge trail remains closed at its prior terminus, with additional nearby forest reserved for future extension.
- Supercar and rescue helicopter maximum speeds use the existing cockpit speedometer convention (3.6 times movement units per second): 220 and 280 km/h. The geography has a compressed distance scale, so travel time is shorter than the road-sign distances would imply in reality. The rescue helicopter has a 45-minute demo fuel budget, and rentals consume fuel more slowly on the new corridor to permit long-distance trips.
- Preview-only shortcuts are restricted to open lots, disabled in Vercel production. The west flight corridor extends beyond the original world with side scenery.
- Use westLotById(id) for stable future home placement. Do not alter route seed/geometry or existing lot coordinates after assigning properties.

Survey regression:
```sh
npx tsc --module commonjs --target es2022 --skipLibCheck --esModuleInterop --outDir /tmp/loogans-west-check scripts/check-west-highway.ts
node /tmp/loogans-west-check/scripts/check-west-highway.js
```

## Helicopter cockpit and lake variety
- The public-air-ambulance cockpit has a separate two low, slender rounded two-instrument clusters (speed and compass on the left, altitude and fuel on the right), an independent message strip and a small red exterior nose, connected rounded canopy supports, and yellow-tipped animated overhead blades without a visible hub or mast. The gyrocopter view remains unchanged.
- The rescue helicopter translates three times as far per second and the supercar twice as far at the same dashboard readings; the sports car translates 1.5 times as far. Swept collision and flight warnings use actual velocity. The medical flight frame step retains elapsed time through short rendering stalls (up to 250 ms). Reverse speed and other vehicles remain unchanged.
- 69 varied lakes alternate sides of the westbound road; 39 raised islands are included. Lake geometry and water collision share the same shore survey, and the agricultural valley and property sites are protected. The farm scenery streams at longer view distance for airborne exploration.
- Preview-only: append flight=1 to a westLot query to start the air ambulance parked on that lot, facing west (e.g. lot 215 in the farm valley). The optional flightDebug=1 query displays measured horizontal world displacement in virtual km/min on the normal flight status strip. These shortcuts do not run in production.

## West Highway lightning
- Rain bands keep distinct orange, blue, violet, gold and turquoise lightning palettes. Jagged forked strikes are anchored in the world, followed by a fading coloured cabin/sky glow and thunder. Three strikes occur just inside the rain, in the middle and near the outgoing edge, in either direction. Minimum intervals are 3.35 and 3.65 seconds; geographic spacing may extend them for moving players. Hovering aircraft still get the timed burst. Airborne helicopters experience twice the previous visual-only shudder (disabled for reduced-motion users). Flight position, speed, collision and controls are unchanged.
