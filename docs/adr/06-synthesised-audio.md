# 6. Most music is synthesised, blows and crowds are recorded

**Context.** Every map has several radio stations, and the music must follow the race. Recorded tracks would be heavy and fixed. Synthesised blows, on the other hand, never sounded like bodywork, and synthesised crowds like people.

**Decision.** Most music, engines and the ambience of the places are computed live with Web Audio. Some stations are finished mixes (`src/audio/tracks/`, packed by `tools/music.py`): they allow recorded instruments, and follow the race only through filters and the last-lap speed-up. Stations are data in `src/data/maps.js`. Drums, waveforms, a set of notes, the blows, the tyres, the nitro and the crowds are samples, stored as base64 in scripts so that they load from `file://`. A recorded effect enters only from the public domain, with its source in `assets/samples/CREDITS.md`.

**Consequence.** Every note costs audio nodes, and too many at once is heard as a dropout: sound counts in the performance budget. The note samples are large, so they load after the start. The recorded effects too, and the crowds only with a map that has some: no race waits for them, and one that does not come is a silence. A packed track weighs about 1.2 MB: only those of the chosen map are loaded.
