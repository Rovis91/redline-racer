# 6. Sound is synthesised

**Context.** Every map has several radio stations, and the music must follow the race. Recorded tracks would be heavy and fixed.

**Decision.** Music, engines, ambience and most effects are computed live with Web Audio. Stations are data in `src/data/maps.js`. Only drums, waveforms and a set of notes are samples, stored as base64 in scripts so that they load from `file://`.

**Consequence.** Every note costs audio nodes, and too many at once is heard as a dropout: sound counts in the performance budget. The note samples are large, so they load after the start.
