# 2. three.js is vendored and patched

**Context.** The game must work offline and behave the same tomorrow. three.js ships as ES modules only, and re-sent our light arrays to the GPU when nothing had changed.

**Decision.** Keep a pinned copy in `vendor/three/`. Our changes in `three.module.js` are marked `// vpr`. `tools/three-classic.js` turns it into the classic script that the page loads.

**Consequence.** An update means redoing the marked patches and rebuilding the classic copy; a test checks that the copy is current.
