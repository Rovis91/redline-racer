# 14. Menus never build a map

**Context.** Building a map takes seconds. Doing it while browsing froze the menu.

**Decision.** Menus show prepared pictures, videos and cards, on their own canvas. The first map (that of the link, otherwise the last one selected) is built while the page loads. After that, only starting a race or the next round of the Tour downloads and builds one. One already visited stays in memory and is resumed.

**Consequence.** Cards, pictures and videos are generated: rebuild them after a change of layout or scenery. A map on standby must neither run, sound nor show anything over the next one.
