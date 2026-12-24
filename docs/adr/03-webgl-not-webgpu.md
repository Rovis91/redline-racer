# 3. WebGL, not WebGPU

**Context.** The dynamic lights, the wet road, the indoor mask and the final pass are GLSL, added to three.js materials through `onBeforeCompile` or written as our own `ShaderMaterial`.

**Decision.** Stay on `WebGLRenderer`. `WebGPURenderer` does not accept this code.

**Consequence.** Moving to WebGPU means rewriting all the custom lighting, not changing a renderer.
