# 15. One kart-like handling for all cars

**Context.** A realistic tyre model is hard to drive with a keyboard, and hard to tune for many cars.

**Decision.** The wheel commands a rate of turn that depends little on speed. The rule is the same on every map; cars differ by their engine, gearbox, mass, drag, grip and steering lock, and roads by their surface.

**Consequence.** What is learned on one map serves on the others. A map that is too hard is fixed in its layout or its car, not in the handling.
