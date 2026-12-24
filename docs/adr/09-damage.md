# 9. What damage does to driving depends on the mode

**Context.** Hits should matter, without ruining a race for a beginner or falsifying records.

**Decision.** Three levels, computed by the simulation:
- time trial and drift: none, so records, medals and ghosts stay comparable;
- race, elimination and Tour: light. A battered car loses a little top speed and pulls to one side, is never put out, and is repaired for the next race;
- CASSE: full. Power, grip and steering go, tyres burst, and a car can be put out.

**Consequence.** What is seen (dents, lost parts, smoke, fallen walls) is a separate model in `src/engine/damage-*.js` and `destruction.js`. The simulation never reads it, so a car may look worse than it drives.
