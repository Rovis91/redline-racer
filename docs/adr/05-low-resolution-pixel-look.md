# 5. Low resolution pixel look

**Context.** The game wants the look of a late 1990s console racer, and must run on a laptop without a graphics card.

**Decision.** Low internal resolution, nearest filtering, few colours, ordered dithering, scanlines. The menus keep the pixels and the few colours, without dithering: on a still screen it reads as noise. Textures are drawn in code. Shapes are too, or are sculpted by a Blender script in the repo that writes a plain `.js` file: no image or model file is loaded. Colour management is off: colours are tuned by eye.

**Consequence.** Pixel cost and download stay small. Detail smaller than a pixel at that resolution is wasted. Turning colour management on would change every colour of the game. The rules are in [ART-STYLE.md](../ART-STYLE.md).
