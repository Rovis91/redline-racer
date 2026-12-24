# 13. Maps are data, loaded on demand

**Context.** Each map has its own road, car, radio and scenery. Loading them all would be slow, and one engine per map could not be maintained.

**Decision.** A map is an entry in `src/data/maps.js` plus a folder of textures, shapes and scenery. Only the selected map is downloaded, with the few files it borrows from others. The engine is shared: something new for one map is an option of its entry, off by default.

**Consequence.** A map that does not set an option must run and look exactly as before. Fix a map in its own folder first.
