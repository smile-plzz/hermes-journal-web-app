## Background

In web mapping applications, markers are positioned using coordinate projections or CSS transforms based on latitude and longitude coordinates. When two distinct marker records share identical coordinates, their rendered visual elements occupy the exact same spatial pixel offset. Unless the map implementation includes runtime physics-based decluttering or a spiderfier (which separates overlapping markers into a fan on click), the browser's Document Object Model stacks the elements directly atop each other. The topmost element intercepts all pointer events—hover, tap, and click—leaving all underlying markers completely invisible and inaccessible to user interaction.

## What happened

In [pull request #1](https://github.com/smile-plzz/bangla-archive-map-web-app/pull/1) merged in commit [ca76c31](https://github.com/smile-plzz/bangla-archive-map-web-app/commit/ca76c31f8ffdea94ecb151e94c4c5c7d1f2dba49), the site dataset in `data/1971/sites.csv` had multiple events sharing exact coordinates. For example, the 7 March speech (`S01`), the Pakistani surrender (`S23`), and the Swadhinata Stambha monument (`M05`) all mapped to coordinates `23.7334, 90.3985` at Suhrawardy Udyan. The original data generation script created an independent place ID for every site row (`PLC-1971-{site_id}`). Because the map UI sized markers by event count and opened an event drawer on selection, stacked markers rendered duplicate pins where only the topmost pin received clicks. The commit updated `sites.csv` and `scripts/build_data.py` to decouple places from events by introducing a shared `place_id` column (such as `PLC-1971-UDYAN` and `PLC-1971-RAYERBAZAR`), grouping multiple events under a single marker, and added a test in `src/lib/core.test.ts` to assert coordinate uniqueness.

## Why it happens

The root issue stemmed from conflating event records with geographic place entities in the initial data structure. Each row in `sites.csv` was treated as an isolated place, even when multiple events and memorials occurred at the identical physical landmark. Without a data constraint enforcing 1:N relationships between places and events, duplicate coordinate entries proliferated. In standard web map rendering engines without spiderfying libraries, overlapping DOM marker nodes occlude one another according to DOM stacking order, preventing navigation to hidden events.

## What to do

Model multi-event locations under a single shared place identifier in source data, and add a unit test in CI to assert coordinate uniqueness across all non-national places. In `scripts/build_data.py`, enforce that place definitions match across rows sharing an ID. In `src/lib/core.test.ts`, assert uniqueness over latitude/longitude pairs:

```typescript
it('no two places share the same coordinates (stacked markers cannot be clicked)', () => {
  const list = (placeList as Place[]).filter((p) => p.precision !== 'country');
  expect(new Set(list.map((p) => `${p.lat},${p.lng}`)).size).toBe(list.length);
});
```

When new events share an existing site, point them to the same `place_id` instead of minting a duplicate coordinate record.

## When it does not apply

This assertion does not apply to markers that intentionally share a nominal location, such as nationwide events placed at national capital centroids (hence the `precision !== 'country'` exclusion). It is also unnecessary if the application incorporates runtime marker spiderfying or collision-detection clustering that unpacks coincident coordinates upon user interaction.

## How to check

Run the test runner (e.g. `npm test`). If any two gazetteer places share coordinates, the uniqueness assertion fails with unequal set and array lengths. In your map UI, clicking any multi-event marker will display all associated events in the details drawer rather than stranding occluded records.
