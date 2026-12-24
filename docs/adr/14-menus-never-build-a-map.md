# 14. Menus never build a map

**Context.** Building a map takes seconds. Doing it while browsing froze the menu.

**Decision.** Menus show prepared pictures, videos and cards, on their own canvas. The first map, the last one played, is built while the page loads. After that, only START downloads and builds a map. One already visited stays in memory and is resumed.

**Consequence.** Cards, pictures and videos are generated: rebuild them after a change of layout or scenery. Everything a map adds to the page must be undone when it stops.
