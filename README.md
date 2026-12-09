# Session for Herdr

A Herdr panel with live stats for the Claude Code session in the focused tab.

## Install

Paste this into Claude Code running in Herdr:

```text
Read ~/.config/herdr-app/AGENTS.md, then add this mod, doing every install step in its RECIPE.md: https://github.com/BoazBaaz/herdr-session
```

Or by hand: run the copy command from [RECIPE.md](RECIPE.md#watch-out), then add this to
`~/.claude/settings.json` with your own path, in forward slashes:

```json
"statusLine": { "type": "command", "command": "node \"/home/you/.config/herdr-app/mods/session/statusline.js\"" }
```

Needs Node on the PATH.

## Uninstall

Delete `~/.config/herdr-app/mods/session/` and the `statusLine` entry.
