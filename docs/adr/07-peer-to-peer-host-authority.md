# 7. Online is peer-to-peer, one player hosts

**Context.** The project has no server and no budget for one.

**Decision.** Only the Race mode is played online. Browsers talk directly over WebRTC (PeerJS). Free public servers only help them meet and, when needed, relay. One player is the host and their race is the reference. Each guest runs the same race locally, applies its own input at once, and is corrected by the states of the host. When the host is lost, another player takes over.

**Consequence.** No guarantee: some networks cannot connect, and the game says so. The host is trusted, so this is not built for cheating strangers. All players need the same version: bump `V` in `network.js` when a message changes meaning, or when the same race no longer runs the same.
