# West Highway survey (preview)
The original airport / hospital / west bridge road stays unchanged. The new surveyed road meets its western endpoint at (-540, -15).

- Exactly 632 permanent lots, IDs 001–632. Positions are reproducible from the deterministic survey in `src/lib/westHighway.ts`, with 1–1.5 virtual kilometres measured along the road.
- Each has a two-sided roadside number, gravel driveway, cleared graded pad and corner stakes. No houses, property purchases or rewards are connected yet.
- The corridor has variable hills, valleys, rocky ridges, wooded verges, and repeating irregular lake basins with their own shorelines. Adjacent terrain chunks share samples and the collision height uses the same triangle interpolation.
- Only nearby road/terrain chunks are mounted; detailed trees, driveways and signs mount in a smaller camera-relative window. The original postcard landing page still loads its backdrop first.
- The north ridge trail remains closed at its prior terminus, with additional nearby forest reserved for future extension.
- Test deployment only: `?westLot=1` through `?westLot=632` open the corresponding plot on foot. Append `&drive=1` to start in a rental supercar on the road. Preview highway fuel is replenished automatically for the long test; decide on a production fueling plan before release. These shortcuts are disabled in the production Vercel environment.
- The west flight corridor extends beyond the original world with side scenery; flight remains bounded to the surveyed strip (no unrestricted new north/south flight map).
- Use `westLotById(id)` for stable future home placement. Do not alter route seed/geometry or existing lot coordinates after assigning properties.

Survey regression:
```sh
npx tsc --module commonjs --target es2022 --skipLibCheck --esModuleInterop --outDir /tmp/loogans-west-check scripts/check-west-highway.ts
node /tmp/loogans-west-check/scripts/check-west-highway.js
```
