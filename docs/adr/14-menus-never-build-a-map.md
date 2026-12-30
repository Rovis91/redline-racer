# 14. Menus never build a map

**Context.** Building a map takes seconds. Doing it while browsing froze the menu.

**Decision.** Menus show prepared pictures, videos and cards, on their own canvas. The title opens on an empty stand-in, with no map behind it: only starting a race or the next round of a tournament downloads and builds one. A challenge link, a draft and the tools build their map while the page loads. The last two shown stay in memory and are resumed; an older one is freed.

**Consequence.** Cards, pictures and videos are generated: rebuild them after a change of layout or scenery. A map on standby must neither run, sound nor show anything over the next one.
