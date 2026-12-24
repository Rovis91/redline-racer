# Redline Racer

three.js racing game, static site with no build step. Everything written is in English.

- **Before changing code**: `CONTRIBUTING.md` (commands, rules, performance).
- **Docs**: `docs/ARCHITECTURE.md` (where things live), `docs/ART-STYLE.md`, `docs/MAKING-A-MAP.md`, `docs/adr/` (decisions, 20 at most).
- **Tests**: `sh tools/check.sh`. Once per clone: `git config core.hooksPath tools/hooks`.
- **See a spot on a map**: `node tools/plan.js <map> <shot>`, before and after. Image critics read contact sheets, one critic per zone.
- **Run the game for the author**: the `jeu` configuration in `.claude/launch.json`. It serves the copy the session runs in; state the branch, the commit and the map opened.
- **Docs say only what the code cannot**: no list, count, constant or line number. No feedback logs, specs or dated reports in the repo: feedback stays in the conversation.
