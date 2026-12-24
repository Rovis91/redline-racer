# 8. Ghosts and challenge links carry positions, never inputs

**Context.** Replaying inputs is compact, but floating-point results differ slightly between browsers, and a replay would drift off the road.

**Decision.** Ghosts, gold laps and challenge links store where the car was.

**Consequence.** A ghost plays the same everywhere, even after a small physics change. A link still names a version, because a time is only fair against the same physics.
