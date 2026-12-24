# 1. Static site, no build step

**Context.** The game must be easy to open, edit and host for free, by anyone.

**Decision.** Plain scripts, no bundler, no transpiler, no npm dependency. The game also works by double-clicking `index.html`. Chrome refuses ES modules on `file://`, so every script the game needs is a classic script that shares globals on `window`.

**Consequence.** What you read is what runs. Load order is data (`src/data/map-assets.js`), not imports. Script names are unique in the whole repo, so a stack trace or a search gives one file.
