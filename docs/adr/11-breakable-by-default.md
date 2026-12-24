# 11. Scenery breaks by default

**Context.** Declaring what breaks, map by map, would be long and always out of date.

**Decision.** The engine finds walls, objects and car parts from the shapes that are drawn, and their material from their names. People and animals are recognised by name too, and never break. A map declares only exceptions: `userData.keep = 1` for what must hold, `h.breakable` for loose things the car scatters.

**Consequence.** Names of shapes, zones and textures have an effect. After a scenery change, `node tools/plan.js <map> inventory` says what breaks and why the rest does not.
